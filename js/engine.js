// AutoMatch - Preference Engine (ELO-based)

const STORAGE_KEY = 'carProfileV1';
const DEFAULT_K = 32;

class PreferenceEngine {
  constructor() {
    this.profile = {
      elo: {},
      categories: {},
      preferredHP: null,
      preferredPrice: null,
      totalComparisons: 0,
      filters: {
        categories: [],
        minHP: 0,
        maxHP: 2000,
        minPrice: 0,
        maxPrice: 5000000,
      },
      recentPairs: [], // track recently shown car IDs to avoid repetition
    };
    this.load();
  }

  recordChoice(winnerId, loserId) {
    // ELO update
    const wElo = this.profile.elo[winnerId] || 1000;
    const lElo = this.profile.elo[loserId] || 1000;
    const expected = 1 / (1 + Math.pow(10, (lElo - wElo) / 400));
    this.profile.elo[winnerId] = Math.round(wElo + DEFAULT_K * (1 - expected));
    this.profile.elo[loserId]  = Math.round(lElo  + DEFAULT_K * (0 - (1 - expected)));

    const winner = CARS.find(c => c.id === winnerId);
    if (winner) {
      winner.categories.forEach(cat => {
        this.profile.categories[cat] = (this.profile.categories[cat] || 0) + 1;
      });
      const alpha = 0.3;
      this.profile.preferredHP = this.profile.preferredHP === null
        ? winner.hp
        : Math.round(this.profile.preferredHP * (1 - alpha) + winner.hp * alpha);
      this.profile.preferredPrice = this.profile.preferredPrice === null
        ? winner.price
        : Math.round(this.profile.preferredPrice * (1 - alpha) + winner.price * alpha);
    }

    this.profile.totalComparisons++;
    this.save();
  }

  getMatchScore(car) {
    if (this.profile.totalComparisons < 3) return 50;

    let score = 0;

    // Category preference (0–40 pts)
    const catValues = Object.values(this.profile.categories);
    const maxCat = catValues.length > 0 ? Math.max(1, ...catValues) : 1;
    const carCat = car.categories.reduce((s, c) => s + (this.profile.categories[c] || 0), 0);
    score += (carCat / maxCat) * 40;

    // HP preference (0–30 pts)
    if (this.profile.preferredHP !== null) {
      score += Math.max(0, 1 - Math.abs(car.hp - this.profile.preferredHP) / 500) * 30;
    }

    // Price preference (0–30 pts)
    if (this.profile.preferredPrice !== null) {
      score += Math.max(0, 1 - Math.abs(car.price - this.profile.preferredPrice) / 200000) * 30;
    }

    // ELO bonus (±10 pts)
    const elo = this.profile.elo[car.id];
    if (elo !== undefined) {
      score += (elo - 1000) / 100;
    }

    return Math.min(99, Math.max(1, Math.round(score)));
  }

  getRecommendations(count = 12) {
    return [...CARS]
      .map(car => ({ car, score: this.getMatchScore(car) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, count);
  }

  getFilteredCars() {
    const f = this.profile.filters;
    return CARS.filter(car => {
      if (f.categories.length > 0 && !car.categories.some(c => f.categories.includes(c))) return false;
      if (car.hp < f.minHP || car.hp > f.maxHP) return false;
      if (car.price < f.minPrice || car.price > f.maxPrice) return false;
      return true;
    });
  }

  getRandomPair() {
    const pool = this.getFilteredCars();
    if (pool.length < 2) {
      // fallback: return first 2 from full list
      return [CARS[0], CARS[1]];
    }

    // Try to avoid recently shown cars
    const recent = this.profile.recentPairs || [];
    let candidates = pool.filter(c => !recent.includes(c.id));
    if (candidates.length < 2) {
      candidates = pool; // reset if too few
      this.profile.recentPairs = [];
    }

    // Shuffle with slight preference for less-compared cars
    const scored = candidates.map(car => {
      const hasElo = this.profile.elo[car.id] !== undefined;
      return { car, weight: hasElo ? Math.random() * 0.6 : Math.random() };
    });
    scored.sort((a, b) => b.weight - a.weight);

    const carA = scored[0].car;
    // Pick second from different candidates
    const remaining = scored.filter(s => s.car.id !== carA.id);
    const carB = remaining[Math.floor(Math.random() * Math.min(5, remaining.length))].car;

    // Track recent
    this.profile.recentPairs = [...recent.slice(-8), carA.id, carB.id];
    this.save();

    return [carA, carB];
  }

  setFilters(filters) {
    this.profile.filters = { ...this.profile.filters, ...filters };
    this.save();
  }

  getStats() {
    const cats = this.profile.categories;
    const topCat = Object.entries(cats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    return {
      totalComparisons: this.profile.totalComparisons,
      topCategories: topCat,
      preferredHP: this.profile.preferredHP,
      preferredPrice: this.profile.preferredPrice,
    };
  }

  getFilteredCount() {
    return this.getFilteredCars().length;
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch (e) {
      console.warn('Could not save to localStorage:', e);
    }
  }

  load() {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) {
        const parsed = JSON.parse(s);
        this.profile = {
          ...this.profile,
          ...parsed,
          filters: { ...this.profile.filters, ...(parsed.filters || {}) },
        };
      }
    } catch (e) {
      console.warn('Could not load from localStorage:', e);
    }
  }

  reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    location.href = 'index.html';
  }
}

// Singleton
const engine = new PreferenceEngine();

// ─── Wikipedia Image Cache & Loader ──────────────────────────────────────────
const imgCache = {};
const fallbackImgCache = {};
const WIKI_API_URL = 'https://en.wikipedia.org/w/api.php';
const IMAGE_FETCH_TIMEOUT_MS = 3500;

function getWikiThumbnail(data) {
  const pages = data.query && data.query.pages ? Object.values(data.query.pages) : [];
  const page = pages.find(item => item.thumbnail && item.thumbnail.source);
  return page ? normalizeImageUrl(page.thumbnail.source) : null;
}

function normalizeImageUrl(url) {
  if (!url) return null;
  if (url.startsWith('//')) return `https:${url}`;
  return url.replace(/^http:/, 'https:');
}

function buildWikiSearchUrl(term) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrsearch: term,
    gsrlimit: '3',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '900',
  });

  return `${WIKI_API_URL}?${params.toString()}`;
}

async function fetchJsonWithTimeout(url, timeoutMs = IMAGE_FETCH_TIMEOUT_MS) {
  if (typeof AbortController === 'undefined') {
    return fetch(url);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function escapeSvgText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function getFallbackPalette(car) {
  const palettes = [
    ['#0A0A0A', '#3A3A3A', '#F5F5F5'],
    ['#111827', '#2563EB', '#EFF6FF'],
    ['#1F2937', '#16A34A', '#F0FDF4'],
    ['#18181B', '#DC2626', '#FEF2F2'],
    ['#27272A', '#D97706', '#FFF7ED'],
    ['#172554', '#0891B2', '#ECFEFF'],
  ];
  const hash = car.id.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palettes[hash % palettes.length];
}

function createCarFallbackImage(car) {
  const [dark, accent, light] = getFallbackPalette(car);
  const brand = escapeSvgText(car.brand);
  const model = escapeSvgText(car.model);
  const category = escapeSvgText(getPrimaryCategory(car));
  const hp = escapeSvgText(formatHP(car.hp));

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" width="900" height="560">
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
      <rect width="900" height="560" fill="url(#bg)"/>
      <circle cx="730" cy="80" r="180" fill="${light}" opacity=".08"/>
      <circle cx="120" cy="470" r="210" fill="${light}" opacity=".07"/>
      <path d="M135 375 C220 300 270 263 365 250 L535 250 C618 254 681 299 760 374 Z" fill="${light}" opacity=".92"/>
      <path d="M291 254 C326 199 377 174 455 174 C532 174 590 199 632 254 Z" fill="${light}" opacity=".72"/>
      <path d="M330 257 C357 218 394 202 454 202 L500 202 C540 204 574 222 603 257 Z" fill="${dark}" opacity=".68"/>
      <circle cx="294" cy="378" r="54" fill="${dark}"/>
      <circle cx="294" cy="378" r="24" fill="${light}" opacity=".88"/>
      <circle cx="646" cy="378" r="54" fill="${dark}"/>
      <circle cx="646" cy="378" r="24" fill="${light}" opacity=".88"/>
      <rect x="150" y="430" width="600" height="14" rx="7" fill="url(#floor)"/>
      <text x="56" y="74" fill="${light}" opacity=".72" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800" letter-spacing="3">${category}</text>
      <text x="56" y="128" fill="${light}" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="900">${brand}</text>
      <text x="56" y="178" fill="${light}" opacity=".82" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700">${model}</text>
      <text x="844" y="506" fill="${light}" opacity=".72" text-anchor="end" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">${hp}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function getCarFallbackImageUrl(car) {
  if (!fallbackImgCache[car.id]) {
    fallbackImgCache[car.id] = createCarFallbackImage(car);
  }

  return fallbackImgCache[car.id];
}

async function getCarImageUrl(car) {
  if (imgCache[car.id] !== undefined) return imgCache[car.id];

  const searchTerms = [
    car.wikiSearch,
    `${car.brand} ${car.model} ${car.year}`,
    `${car.brand} ${car.model} car`,
  ].filter(Boolean);

  for (const term of searchTerms) {
    try {
      const res = await fetchJsonWithTimeout(buildWikiSearchUrl(term));
      if (!res.ok) continue;
      const data = await res.json();
      const imgUrl = getWikiThumbnail(data);
      if (imgUrl) {
        imgCache[car.id] = imgUrl;
        return imgUrl;
      }
    } catch (e) {
      // Try the next search term, then fall back to a local generated image.
    }
  }

  const fallbackUrl = getCarFallbackImageUrl(car);
  imgCache[car.id] = fallbackUrl;
  return fallbackUrl;
}

// ─── Formatting Helpers ───────────────────────────────────────────────────────
function formatPrice(price) {
  return '€ ' + price.toLocaleString('de-DE');
}

function formatHP(hp) {
  return hp.toLocaleString('de-DE') + ' PS';
}

function formatAcceleration(acc) {
  return acc.toString().replace('.', ',') + 's';
}

function formatTopSpeed(speed) {
  return speed.toLocaleString('de-DE') + ' km/h';
}

function getCategoryLabel(cat) {
  return CATEGORY_LABELS[cat] || cat;
}

function getPrimaryCategory(car) {
  return CATEGORY_LABELS[car.categories[0]] || car.categories[0];
}
