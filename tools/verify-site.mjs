import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REQUIRED_FIELDS = [
  'id',
  'brand',
  'model',
  'year',
  'categories',
  'hp',
  'torque',
  'price',
  'engine',
  'acceleration',
  'topSpeed',
  'seats',
  'doors',
  'weight',
  'origin',
  'drive',
  'fuel',
  'wikiSearch',
  'image',
];

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

function loadCars() {
  const context = {};
  vm.runInNewContext(`${read('js/cars.js')}\nthis.CARS = CARS; this.ALL_CATEGORIES = ALL_CATEGORIES;`, context);
  return { cars: context.CARS, categories: new Set(context.ALL_CATEGORIES) };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function validateCars() {
  const { cars, categories } = loadCars();
  const ids = new Set();

  assert(cars.length === 200, `Expected 200 cars, got ${cars.length}`);

  for (const car of cars) {
    for (const field of REQUIRED_FIELDS) {
      assert(car[field] !== undefined && car[field] !== null, `${car.id || '?'} missing ${field}`);
    }

    assert(!ids.has(car.id), `Duplicate id ${car.id}`);
    ids.add(car.id);
    assert(Array.isArray(car.categories) && car.categories.length > 0, `${car.id} has no categories`);
    assert(car.categories.every(category => categories.has(category)), `${car.id} has an unknown category`);

    for (const field of ['year', 'hp', 'torque', 'price', 'acceleration', 'topSpeed', 'seats', 'doors', 'weight']) {
      assert(typeof car[field] === 'number' && Number.isFinite(car[field]) && car[field] > 0, `${car.id} has invalid ${field}`);
    }

    assert(car.image.src, `${car.id} missing image src`);
    assert(fs.existsSync(path.join(ROOT, car.image.src)), `${car.id} missing image asset ${car.image.src}`);
  }

  return cars;
}

function validateNoRuntimeSearch() {
  const runtime = ['js/app.js', 'js/engine.js', 'js/cars.js'].map(read).join('\n').toLowerCase();
  assert(!runtime.includes('commons.wikimedia.org'), 'Runtime JS still references Wikimedia Commons');
  assert(!runtime.includes('wikipedia'), 'Runtime JS still references Wikipedia');
}

function validateEngineFlow() {
  const storage = {};
  const context = {
    localStorage: {
      getItem(key) {
        return storage[key] || null;
      },
      setItem(key, value) {
        storage[key] = String(value);
      },
      removeItem(key) {
        delete storage[key];
      },
    },
    location: { href: '' },
    console,
  };
  vm.createContext(context);
  vm.runInContext(read('js/cars.js'), context);
  vm.runInContext(read('js/engine.js'), context);
  vm.runInContext(`
    for (let i = 0; i < 20; i++) {
      const pair = engine.getRandomPair();
      engine.recordChoice(pair[0].id, pair[1].id);
    }
    const recommendations = engine.getRecommendations(12);
    this.engineResult = {
      total: engine.profile.totalComparisons,
      recommendations: recommendations.length,
      saved: !!localStorage.getItem('carProfileV2'),
      image: getCarImageMeta(recommendations[0].car, 'lazy').src,
    };
  `, context);

  assert(context.engineResult.total === 20, 'Engine did not record 20 comparisons');
  assert(context.engineResult.recommendations === 12, 'Engine did not return 12 recommendations');
  assert(context.engineResult.saved, 'Engine did not persist profile to localStorage');
  assert(fs.existsSync(path.join(ROOT, context.engineResult.image)), 'Recommended image asset does not exist');
}

function contentType(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.json')) return 'application/json; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml; charset=utf-8';
  if (filePath.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
}

async function withServer(callback) {
  const server = http.createServer((request, response) => {
    const requestUrl = new URL(request.url, 'http://127.0.0.1');
    const normalizedPath = requestUrl.pathname === '/' ? '/index.html' : requestUrl.pathname;
    const decoded = decodeURIComponent(normalizedPath.replace(/^\/+/, ''));
    const absolute = path.resolve(ROOT, decoded);

    if (!absolute.startsWith(ROOT) || !fs.existsSync(absolute) || fs.statSync(absolute).isDirectory()) {
      response.writeHead(404);
      response.end('Not found');
      return;
    }

    response.writeHead(200, { 'Content-Type': contentType(absolute) });
    fs.createReadStream(absolute).pipe(response);
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    await callback(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

async function validateHttp(cars) {
  await withServer(async baseUrl => {
    for (const page of ['/', '/compare.html', '/profile.html', '/image-credits.html', '/assets/cars/credits.json']) {
      const response = await fetch(`${baseUrl}${page}`);
      assert(response.ok, `${page} returned HTTP ${response.status}`);
      await response.text();
    }

    let firstPairBytes = 0;
    for (const car of cars.slice(0, 20)) {
      const response = await fetch(`${baseUrl}/${car.image.src}`);
      assert(response.ok, `${car.image.src} returned HTTP ${response.status}`);
      const bytes = Buffer.from(await response.arrayBuffer()).length;
      if (cars.indexOf(car) < 2) firstPairBytes += bytes;
    }
    assert(firstPairBytes < 250000, `First two image assets are too large: ${firstPairBytes} bytes`);
  });
}

async function main() {
  const cars = validateCars();
  validateNoRuntimeSearch();
  validateEngineFlow();
  await validateHttp(cars);

  console.log(JSON.stringify({
    ok: true,
    cars: cars.length,
    localImagesChecked: 20,
    runtimeExternalImageSearch: false,
    profilePersistence: true,
  }, null, 2));
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
