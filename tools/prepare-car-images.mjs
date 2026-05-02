import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARS_PATH = path.join(ROOT, 'js', 'cars.js');
const ASSET_DIR = path.join(ROOT, 'assets', 'cars');
const CREDITS_PATH = path.join(ASSET_DIR, 'credits.json');

const COMMONS_API_URL = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'AutoMatchImagePrep/1.0 (local static website image preparation)';
const WEBP_QUALITY = 0.8;
const VARIANTS = [
  { suffix: '480', width: 480, height: 300 },
  { suffix: '960', width: 960, height: 600 },
];

const BLOCKED_IMAGE_TERMS = [
  'logo', 'emblem', 'badge', 'icon', 'symbol', 'wordmark', 'insignia',
  'flag', 'map', 'diagram', 'chart', 'drawing', 'transparent', 'poster',
  'advert', 'brochure', 'manual', 'cover', 'sign', 'billboard', 'license',
  'interior', 'dashboard', 'steering', 'engine', 'motor', 'wheel', 'rim',
  'headlight', 'taillight', 'seat', 'cockpit', 'infotainment', 'museum',
  'factory', 'plant', 'building', 'headquarters', 'dealership', 'showroom',
  'garage', 'people', 'person', 'man', 'woman', 'driver', 'portrait',
  'team', 'owner', 'police', 'ambulance', 'taxi', 'bus stop',
];

const WEAK_MODEL_TOKENS = new Set([
  'competition', 'performance', 'turbo', 'biturbo', 'super', 'sport',
  'coupe', 'cabrio', 'cabriolet', 'sedan', 'avant', 'estate', 'touring',
  'spyder', 'spider', 'roadster', 'class', 'series', 'model', 'xdrive',
  'matic', 'hybrid', 'electric', 'awd', 'rwd', 'fwd', 'tfsi', 'tdi',
  'line', 'edition', 'pro', 'premium', 'platinum', 'prestige', 'gt',
]);

function parseArgs(argv) {
  const args = {
    limit: Infinity,
    start: 0,
    fallbackOnly: false,
    skipExisting: false,
    carId: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--fallback-only') args.fallbackOnly = true;
    if (arg === '--skip-existing') args.skipExisting = true;
    if (arg === '--limit') args.limit = Number(argv[++i] || Infinity);
    if (arg === '--start') args.start = Number(argv[++i] || 0);
    if (arg === '--car-id') args.carId = argv[++i] || null;
  }

  return args;
}

function loadCars() {
  const source = fsSync.readFileSync(CARS_PATH, 'utf8');
  const context = {};
  vm.runInNewContext(`${source}\nthis.CARS = CARS; this.CATEGORY_LABELS = CATEGORY_LABELS;`, context);
  return { cars: context.CARS, labels: context.CATEGORY_LABELS };
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function stripHtml(value) {
  return String(value || '').replace(/<[^>]*>/g, ' ');
}

function tokens(value) {
  return normalizeText(value)
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 1);
}

function identityTokens(car) {
  const brandTokens = tokens(car.brand);
  const modelTokens = tokens(car.model).filter(token => !WEAK_MODEL_TOKENS.has(token));
  const wikiTokens = tokens(car.wikiSearch).filter(token => !WEAK_MODEL_TOKENS.has(token));
  const strongModelTokens = modelTokens.length > 0 ? modelTokens : wikiTokens.slice(0, 4);

  return {
    brandTokens,
    modelTokens: strongModelTokens.length > 0 ? strongModelTokens : tokens(car.model),
  };
}

function searchTerms(car) {
  const compactModel = car.model
    .replace(/\b(competition|performance|turbo|biturbo|super|sport|xdrive|4matic|awd|rwd|fwd)\b/ig, '')
    .replace(/\s+/g, ' ')
    .trim();

  return [
    `${car.brand} ${car.model} car`,
    car.wikiSearch ? `${car.wikiSearch} car` : null,
    compactModel && compactModel !== car.model ? `${car.brand} ${compactModel} car` : null,
  ].filter(Boolean);
}

function buildCommonsUrl(term) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `${term} -logo -emblem -badge -icon -interior -engine`,
    gsrlimit: '18',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '1400',
  });

  return `${COMMONS_API_URL}?${params}`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}

function candidatesFromCommons(data) {
  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];

  return pages
    .map(page => {
      const info = page.imageinfo?.[0];
      if (!info) return null;

      const meta = info.extmetadata || {};
      const title = stripHtml(page.title || '');
      const description = stripHtml(meta.ImageDescription?.value);
      const objectName = stripHtml(meta.ObjectName?.value);
      const artist = stripHtml(meta.Artist?.value || meta.Credit?.value || '').replace(/\s+/g, ' ').trim();
      const license = stripHtml(meta.LicenseShortName?.value || meta.UsageTerms?.value || '').replace(/\s+/g, ' ').trim();
      const licenseUrl = meta.LicenseUrl?.value || '';
      const sourceUrl = meta.AttributionRequired?.value ? info.descriptionurl : (info.descriptionurl || info.url);

      return {
        title,
        description,
        objectName,
        text: `${title} ${objectName} ${description}`,
        url: info.thumburl || info.url,
        sourceUrl,
        mime: info.mime || '',
        width: info.thumbwidth || info.width || 0,
        height: info.thumbheight || info.height || 0,
        artist,
        license,
        licenseUrl,
      };
    })
    .filter(Boolean);
}

function scoreCandidate(candidate, car) {
  if (!candidate.url) return null;
  if (!/^image\/(jpeg|png|webp)$/i.test(candidate.mime)) return null;
  if (candidate.width < 360 || candidate.height < 220) return null;

  const text = normalizeText(candidate.text);
  if (BLOCKED_IMAGE_TERMS.some(term => new RegExp(`\\b${term}\\b`).test(text))) {
    return null;
  }

  const { brandTokens, modelTokens } = identityTokens(car);
  const brandHits = brandTokens.filter(token => text.includes(token)).length;
  const modelHits = modelTokens.filter(token => text.includes(token)).length;
  if (brandHits === 0 || modelHits === 0) return null;

  const vehicleWords = [
    'car', 'auto', 'automobile', 'vehicle', 'coupe', 'suv', 'sedan',
    'cabriolet', 'roadster', 'touring', 'wagon', 'pickup', 'van',
  ];
  const vehicleHits = vehicleWords.filter(word => new RegExp(`\\b${word}\\b`).test(text)).length;
  const landscapeBonus = candidate.width > candidate.height ? 2 : 0;
  const sizeBonus = Math.min(candidate.width / 350, 4);

  return {
    ...candidate,
    score: brandHits * 6 + modelHits * 4 + vehicleHits + landscapeBonus + sizeBonus,
  };
}

async function findCommonsPhoto(car) {
  let best = null;

  for (const term of searchTerms(car)) {
    try {
      const response = await fetchWithTimeout(buildCommonsUrl(term));
      if (!response.ok) continue;

      const data = await response.json();
      const scored = candidatesFromCommons(data)
        .map(candidate => scoreCandidate(candidate, car))
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);

      if (scored[0] && (!best || scored[0].score > best.score)) {
        best = scored[0];
      }
    } catch {
      // Keep trying the remaining search terms, then use the generated fallback.
    }
  }

  return best;
}

async function downloadDataUrl(candidate) {
  const response = await fetchWithTimeout(candidate.url, {}, 15000);
  if (!response.ok) throw new Error(`Image download failed: ${response.status}`);

  const contentType = response.headers.get('content-type') || candidate.mime || 'image/jpeg';
  if (!/^image\/(jpeg|png|webp)$/i.test(contentType)) {
    throw new Error(`Unsupported content type: ${contentType}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  return `data:${contentType};base64,${bytes.toString('base64')}`;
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

function fallbackPalette(car) {
  const palettes = [
    ['#111827', '#2563EB', '#EFF6FF'],
    ['#1F2937', '#16A34A', '#F0FDF4'],
    ['#18181B', '#DC2626', '#FEF2F2'],
    ['#27272A', '#D97706', '#FFF7ED'],
    ['#172554', '#0891B2', '#ECFEFF'],
    ['#111827', '#7C3AED', '#F5F3FF'],
  ];
  const hash = car.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palettes[hash % palettes.length];
}

function fallbackSvgDataUrl(car, labels) {
  const [dark, accent, light] = fallbackPalette(car);
  const brand = escapeSvg(car.brand);
  const model = escapeSvg(car.model);
  const category = escapeSvg(labels[car.categories[0]] || car.categories[0]);
  const hp = escapeSvg(`${car.hp.toLocaleString('de-DE')} PS`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="960" height="600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${dark}"/>
        <stop offset="1" stop-color="${accent}"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${light}" stop-opacity=".1"/>
        <stop offset=".5" stop-color="${light}" stop-opacity=".45"/>
        <stop offset="1" stop-color="${light}" stop-opacity=".1"/>
      </linearGradient>
    </defs>
    <rect width="960" height="600" fill="url(#bg)"/>
    <circle cx="785" cy="95" r="195" fill="${light}" opacity=".08"/>
    <circle cx="140" cy="505" r="230" fill="${light}" opacity=".07"/>
    <text x="58" y="77" fill="${light}" opacity=".78" font-family="Arial, sans-serif" font-size="24" font-weight="800" letter-spacing="3">${category}</text>
    <text x="58" y="135" fill="${light}" font-family="Arial, sans-serif" font-size="42" font-weight="900">${brand}</text>
    <text x="58" y="188" fill="${light}" opacity=".82" font-family="Arial, sans-serif" font-size="34" font-weight="700">${model}</text>
    <path d="M150 404 C243 320 302 282 401 270 L579 270 C666 273 734 323 815 404 Z" fill="${light}" opacity=".92"/>
    <path d="M314 274 C354 212 410 188 490 188 C574 188 636 216 681 274 Z" fill="${light}" opacity=".72"/>
    <path d="M353 277 C382 234 423 217 489 217 L540 217 C583 219 622 238 653 277 Z" fill="${dark}" opacity=".68"/>
    <circle cx="318" cy="407" r="58" fill="${dark}"/>
    <circle cx="318" cy="407" r="26" fill="${light}" opacity=".88"/>
    <circle cx="688" cy="407" r="58" fill="${dark}"/>
    <circle cx="688" cy="407" r="26" fill="${light}" opacity=".88"/>
    <rect x="160" y="465" width="640" height="15" rx="8" fill="url(#floor)"/>
    <text x="900" y="542" fill="${light}" opacity=".75" text-anchor="end" font-family="Arial, sans-serif" font-size="25" font-weight="800">${hp}</text>
  </svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

async function freePort() {
  return await new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => resolve(address.port));
    });
    server.on('error', reject);
  });
}

function findEdgeExecutable() {
  const candidates = [
    process.env.EDGE_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);

  const found = candidates.find(candidate => fsSync.existsSync(candidate));
  if (!found) {
    throw new Error('No Edge/Chrome executable found. Install Edge/Chrome or set EDGE_PATH.');
  }
  return found;
}

async function getJson(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  throw lastError || new Error(`Timed out waiting for ${url}`);
}

class DevToolsClient {
  constructor(url) {
    this.nextId = 1;
    this.pending = new Map();
    this.ws = new WebSocket(url);
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });

    this.ws.addEventListener('message', event => {
      const payload = JSON.parse(String(event.data));
      if (!payload.id || !this.pending.has(payload.id)) return;
      const { resolve, reject } = this.pending.get(payload.id);
      this.pending.delete(payload.id);
      if (payload.error) reject(new Error(payload.error.message));
      else resolve(payload.result);
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    const message = JSON.stringify({ id, method, params });
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(message);
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // Browser process cleanup follows.
    }
  }
}

async function createConverter() {
  const port = await freePort();
  const userDataDir = path.join(ROOT, `.tmp-image-browser-${process.pid}-${Date.now()}`);
  const edge = findEdgeExecutable();
  const browser = spawn(edge, [
    '--headless=new',
    '--disable-gpu',
    '--disable-background-networking',
    '--disable-default-apps',
    '--disable-extensions',
    '--disable-sync',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: 'ignore' });

  const targets = await getJson(`http://127.0.0.1:${port}/json/list`);
  const pageTarget = targets.find(target => target.type === 'page' && target.webSocketDebuggerUrl);
  if (!pageTarget) {
    browser.kill();
    throw new Error('No browser page target was available for image conversion.');
  }

  const client = new DevToolsClient(pageTarget.webSocketDebuggerUrl);
  await client.open();
  await client.send('Runtime.enable');

  return {
    async convert(dataUrl) {
      const expression = `(${browserConvert.toString()})(${JSON.stringify(dataUrl)}, ${JSON.stringify(VARIANTS)}, ${WEBP_QUALITY})`;
      const result = await client.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });

      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.text || 'Browser conversion failed');
      }
      return result.result.value;
    },
    async close() {
      client.close();
      browser.kill();
      await new Promise(resolve => {
        browser.once('exit', resolve);
        setTimeout(resolve, 1500);
      });
      const resolved = path.resolve(userDataDir);
      if (resolved.startsWith(ROOT)) {
        for (let attempt = 0; attempt < 5; attempt++) {
          try {
            await fs.rm(resolved, { recursive: true, force: true });
            break;
          } catch (error) {
            if (attempt === 4) throw error;
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        }
      }
    },
  };
}

async function browserConvert(dataUrl, variants, quality) {
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image could not be decoded'));
    img.src = dataUrl;
  });

  const output = {};
  for (const variant of variants) {
    const canvas = document.createElement('canvas');
    canvas.width = variant.width;
    canvas.height = variant.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(0, 0, variant.width, variant.height);

    const scale = Math.max(variant.width / image.naturalWidth, variant.height / image.naturalHeight);
    const sourceWidth = variant.width / scale;
    const sourceHeight = variant.height / scale;
    const sourceX = Math.max(0, (image.naturalWidth - sourceWidth) / 2);
    const sourceY = Math.max(0, (image.naturalHeight - sourceHeight) / 2);

    ctx.drawImage(
      image,
      sourceX,
      sourceY,
      Math.min(sourceWidth, image.naturalWidth),
      Math.min(sourceHeight, image.naturalHeight),
      0,
      0,
      variant.width,
      variant.height,
    );

    output[variant.suffix] = canvas.toDataURL('image/webp', quality);
  }

  output.sourceWidth = image.naturalWidth;
  output.sourceHeight = image.naturalHeight;
  return output;
}

async function writeWebps(car, webps) {
  for (const variant of VARIANTS) {
    const dataUrl = webps[variant.suffix];
    const base64 = dataUrl.split(',')[1];
    const file = path.join(ASSET_DIR, `${car.id}-${variant.suffix}.webp`);
    await fs.writeFile(file, Buffer.from(base64, 'base64'));
  }
}

async function hasExistingAssets(car) {
  return VARIANTS.every(variant => fsSync.existsSync(path.join(ASSET_DIR, `${car.id}-${variant.suffix}.webp`)));
}

async function patchCarsJs(cars) {
  let creditMap = new Map();
  try {
    const data = JSON.parse(await fs.readFile(CREDITS_PATH, 'utf8'));
    creditMap = new Map((data.credits || []).map(c => [c.id, c]));
  } catch { /* no credits file yet, use defaults */ }

  const updatedCars = cars.map(car => {
    if (car.image?.src?.includes('.webp')) return car;

    const hasWebp = VARIANTS.every(v =>
      fsSync.existsSync(path.join(ASSET_DIR, `${car.id}-${v.suffix}.webp`))
    );
    if (!hasWebp) return car;

    const credit = creditMap.get(car.id);
    const isCommons = credit?.type === 'commons';

    return {
      ...car,
      image: {
        src: `assets/cars/${car.id}-960.webp`,
        srcset: `assets/cars/${car.id}-480.webp 480w, assets/cars/${car.id}-960.webp 960w`,
        width: 960,
        height: 600,
        alt: car.image?.alt || `${car.brand} ${car.model}`,
        credit: isCommons ? (credit.credit || 'Wikimedia Commons') : 'AutoMatch generated local asset',
        licenseUrl: isCommons ? (credit.licenseUrl || '') : 'image-credits.html',
        sourceUrl: isCommons ? (credit.sourceUrl || '') : 'image-credits.html',
      },
    };
  });

  const originalText = await fs.readFile(CARS_PATH, 'utf8');
  const endMatch = originalText.match(/\];\r?\n/);
  if (!endMatch) throw new Error('Could not find end of CARS array in cars.js');
  const footer = originalText.slice(endMatch.index + endMatch[0].length);

  const newText =
    '// AutoMatch - Car Database\n' +
    '// 200 cars with full specs and local image metadata\n\n' +
    `const CARS = ${JSON.stringify(updatedCars, null, 2)};\n` +
    footer;

  await fs.writeFile(CARS_PATH, newText, 'utf8');

  const patchCount = updatedCars.filter((car, i) => car.image?.src !== cars[i].image?.src).length;
  console.log(`Patched cars.js: ${patchCount} image reference(s) updated to WebP`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { cars, labels } = loadCars();
  await fs.mkdir(ASSET_DIR, { recursive: true });

  let selected = args.carId
    ? cars.filter(car => car.id === args.carId)
    : cars.slice(args.start, args.start + args.limit);

  if (args.carId && selected.length === 0) {
    console.error(`No car found with id: ${args.carId}`);
    process.exit(1);
  }

  const converter = await createConverter();
  const credits = [];
  let photoCount = 0;
  let fallbackCount = 0;

  try {
    for (const [index, car] of selected.entries()) {
      if (args.skipExisting && await hasExistingAssets(car)) {
        credits.push({
          id: car.id,
          car: `${car.brand} ${car.model}`,
          credit: 'Vorhandenes lokales Bild',
          licenseUrl: 'image-credits.html',
          sourceUrl: 'image-credits.html',
          type: 'existing',
        });
        console.log(`[${index + 1}/${selected.length}] ${car.id}: skipped`);
        continue;
      }

      let candidate = null;
      let dataUrl = null;
      let type = 'fallback';

      if (!args.fallbackOnly) {
        candidate = await findCommonsPhoto(car);
        if (candidate) {
          try {
            dataUrl = await downloadDataUrl(candidate);
            type = 'commons';
          } catch {
            candidate = null;
          }
        }
      }

      if (!dataUrl) {
        dataUrl = fallbackSvgDataUrl(car, labels);
      }

      const webps = await converter.convert(dataUrl);
      await writeWebps(car, webps);

      if (type === 'commons') photoCount++;
      else fallbackCount++;

      credits.push({
        id: car.id,
        car: `${car.brand} ${car.model}`,
        credit: candidate?.artist || (type === 'commons' ? 'Wikimedia Commons contributor' : 'AutoMatch generated fallback image'),
        title: candidate?.title || '',
        license: candidate?.license || (type === 'commons' ? 'Wikimedia Commons license metadata' : 'Project generated asset'),
        licenseUrl: candidate?.licenseUrl || '',
        sourceUrl: candidate?.sourceUrl || '',
        type,
      });

      console.log(`[${index + 1}/${selected.length}] ${car.id}: ${type}`);
    }
  } finally {
    await converter.close();
  }

  let existingCredits = [];
  try {
    const existing = JSON.parse(await fs.readFile(CREDITS_PATH, 'utf8'));
    existingCredits = existing.credits || [];
  } catch { /* no existing credits to preserve */ }

  const processedIds = new Set(credits.map(c => c.id));
  const mergedCredits = [
    ...existingCredits.filter(c => !processedIds.has(c.id)),
    ...credits,
  ];

  await fs.writeFile(CREDITS_PATH, `${JSON.stringify({
    generatedAt: new Date().toISOString(),
    variants: VARIANTS,
    credits: mergedCredits,
  }, null, 2)}\n`, 'utf8');

  console.log(`Done. Commons photos: ${photoCount}, generated fallbacks: ${fallbackCount}`);

  await patchCarsJs(cars);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
