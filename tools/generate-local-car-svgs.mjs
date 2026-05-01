import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARS_PATH = path.join(ROOT, 'js', 'cars.js');
const ASSET_DIR = path.join(ROOT, 'assets', 'cars');
const CREDITS_PATH = path.join(ASSET_DIR, 'credits.json');

function loadCars() {
  const source = fs.readFileSync(CARS_PATH, 'utf8');
  const context = {};
  vm.runInNewContext(`${source}\nthis.CARS = CARS; this.CATEGORY_LABELS = CATEGORY_LABELS;`, context);
  return { cars: context.CARS, labels: context.CATEGORY_LABELS };
}

function escapeSvg(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function palette(car) {
  const palettes = [
    ['#0f172a', '#2563eb', '#e0f2fe'],
    ['#111827', '#16a34a', '#dcfce7'],
    ['#18181b', '#dc2626', '#fee2e2'],
    ['#27272a', '#d97706', '#ffedd5'],
    ['#172554', '#0891b2', '#cffafe'],
    ['#1f2937', '#7c3aed', '#f3e8ff'],
    ['#052e16', '#0f766e', '#ccfbf1'],
    ['#312e81', '#db2777', '#fce7f3'],
  ];
  const hash = car.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palettes[hash % palettes.length];
}

function carShape(car) {
  const category = car.categories[0];
  if (category === 'pickup') {
    return {
      body: 'M132 394 L205 331 H493 L555 365 H780 L828 394 Z',
      cabin: 'M275 331 L326 272 H492 L546 365 L480 365 L455 331 Z',
      bed: 'M555 365 H780 L756 330 H570 Z',
    };
  }
  if (category === 'suv' || category === 'van') {
    return {
      body: 'M130 392 C170 323 238 286 345 273 H574 C662 275 754 322 824 392 Z',
      cabin: 'M326 274 C360 213 418 188 506 188 C594 188 660 222 701 274 Z',
      bed: '',
    };
  }
  if (category === 'kombi' || category === 'limousine') {
    return {
      body: 'M126 395 C206 336 285 309 398 304 H630 C714 307 778 340 829 395 Z',
      cabin: 'M330 304 C366 246 421 224 501 224 H585 C637 228 676 257 704 304 Z',
      bed: '',
    };
  }
  return {
    body: 'M136 398 C230 310 301 275 413 266 H540 C636 268 733 319 820 398 Z',
    cabin: 'M334 267 C374 206 433 184 512 184 C596 184 651 216 690 267 Z',
    bed: '',
  };
}

function makeSvg(car, labels) {
  const [dark, accent, light] = palette(car);
  const shape = carShape(car);
  const category = labels[car.categories[0]] || car.categories[0];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="960" height="600" role="img" aria-label="${escapeSvg(car.brand)} ${escapeSvg(car.model)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${dark}"/>
      <stop offset="1" stop-color="${accent}"/>
    </linearGradient>
    <linearGradient id="line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${light}" stop-opacity=".08"/>
      <stop offset=".5" stop-color="${light}" stop-opacity=".5"/>
      <stop offset="1" stop-color="${light}" stop-opacity=".08"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000000" flood-opacity=".22"/>
    </filter>
  </defs>
  <rect width="960" height="600" rx="0" fill="url(#bg)"/>
  <circle cx="772" cy="92" r="188" fill="${light}" opacity=".08"/>
  <circle cx="134" cy="510" r="232" fill="${light}" opacity=".07"/>
  <text x="58" y="78" fill="${light}" opacity=".82" font-family="Arial, sans-serif" font-size="24" font-weight="800" letter-spacing="3">${escapeSvg(category)}</text>
  <text x="58" y="138" fill="${light}" font-family="Arial, sans-serif" font-size="44" font-weight="900">${escapeSvg(car.brand)}</text>
  <text x="58" y="191" fill="${light}" opacity=".84" font-family="Arial, sans-serif" font-size="34" font-weight="700">${escapeSvg(car.model)}</text>
  <g filter="url(#shadow)">
    <path d="${shape.body}" fill="${light}" opacity=".94"/>
    <path d="${shape.cabin}" fill="${light}" opacity=".72"/>
    ${shape.bed ? `<path d="${shape.bed}" fill="${light}" opacity=".55"/>` : ''}
    <path d="M354 271 C384 230 426 211 488 211 H541 C584 213 625 234 658 271 Z" fill="${dark}" opacity=".66"/>
    <circle cx="318" cy="407" r="58" fill="${dark}"/>
    <circle cx="318" cy="407" r="27" fill="${light}" opacity=".9"/>
    <circle cx="690" cy="407" r="58" fill="${dark}"/>
    <circle cx="690" cy="407" r="27" fill="${light}" opacity=".9"/>
  </g>
  <rect x="158" y="468" width="644" height="15" rx="8" fill="url(#line)"/>
  <text x="902" y="542" fill="${light}" opacity=".78" text-anchor="end" font-family="Arial, sans-serif" font-size="25" font-weight="800">${car.hp.toLocaleString('de-DE')} PS</text>
</svg>
`;
}

function imageForCar(car) {
  const webp480 = path.join(ASSET_DIR, `${car.id}-480.webp`);
  const webp960 = path.join(ASSET_DIR, `${car.id}-960.webp`);
  const hasWebp = fs.existsSync(webp480) && fs.existsSync(webp960);

  if (hasWebp) {
    return {
      src: `assets/cars/${car.id}-960.webp`,
      srcset: `assets/cars/${car.id}-480.webp 480w, assets/cars/${car.id}-960.webp 960w`,
      width: 960,
      height: 600,
      alt: `${car.brand} ${car.model}`,
      credit: 'Bildnachweis siehe image-credits.html',
      licenseUrl: 'image-credits.html',
      sourceUrl: 'image-credits.html',
    };
  }

  return {
    src: `assets/cars/${car.id}.svg`,
    srcset: '',
    width: 960,
    height: 600,
    alt: `${car.brand} ${car.model}`,
    credit: 'AutoMatch generated local asset',
    licenseUrl: 'image-credits.html',
    sourceUrl: 'image-credits.html',
  };
}

function updateCarsFile(cars) {
  const merged = cars.map(car => ({
    ...car,
    image: imageForCar(car),
  }));

  const output = `// AutoMatch - Car Database\n// 200 cars with full specs and local image metadata\n\nconst CARS = ${JSON.stringify(merged, null, 2)};\n\n// Category display names (German)\nconst CATEGORY_LABELS = {\n  coupe: 'Coupé',\n  cabrio: 'Cabrio',\n  suv: 'SUV',\n  sportwagen: 'Sportwagen',\n  limousine: 'Limousine',\n  kombi: 'Kombi',\n  elektro: 'Elektro',\n  van: 'Van',\n  pickup: 'Pickup',\n};\n\n// All unique categories\nconst ALL_CATEGORIES = ['coupe', 'cabrio', 'suv', 'sportwagen', 'limousine', 'kombi', 'elektro', 'van', 'pickup'];\n`;
  fs.writeFileSync(CARS_PATH, output, 'utf8');
}

async function main() {
  await fsPromises.mkdir(ASSET_DIR, { recursive: true });
  const { cars, labels } = loadCars();
  let previousCredits = [];

  if (fs.existsSync(CREDITS_PATH)) {
    previousCredits = JSON.parse(fs.readFileSync(CREDITS_PATH, 'utf8')).credits || [];
  }
  const previousById = new Map(previousCredits.map(item => [item.id, item]));

  const credits = [];
  for (const car of cars) {
    const svgPath = path.join(ASSET_DIR, `${car.id}.svg`);
    if (!fs.existsSync(path.join(ASSET_DIR, `${car.id}-960.webp`))) {
      await fsPromises.writeFile(svgPath, makeSvg(car, labels), 'utf8');
    }

    const existing = previousById.get(car.id);
    if (existing && existing.type === 'commons') {
      credits.push(existing);
      continue;
    }

    const hasPreparedWebp = fs.existsSync(path.join(ASSET_DIR, `${car.id}-960.webp`));
    credits.push({
      id: car.id,
      car: `${car.brand} ${car.model}`,
      credit: existing?.credit || 'AutoMatch generated local asset',
      title: existing?.title || '',
      license: existing?.license || 'Project generated asset',
      licenseUrl: existing?.licenseUrl || '',
      sourceUrl: existing?.sourceUrl || '',
      type: existing?.type === 'commons' ? 'commons' : (hasPreparedWebp ? 'generated-webp' : 'generated'),
    });
  }

  updateCarsFile(cars);
  await fsPromises.writeFile(CREDITS_PATH, `${JSON.stringify({
    generatedAt: new Date().toISOString(),
    note: 'Generated SVGs are local placeholders. Commons credits are used for cars with prepared WebP assets.',
    credits,
  }, null, 2)}\n`, 'utf8');

  console.log(`Generated local assets for ${cars.length} cars.`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
