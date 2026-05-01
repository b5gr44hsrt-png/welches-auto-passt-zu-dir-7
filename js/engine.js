// AutoMatch - Preference Engine (ELO-based)

const STORAGE_KEY = 'carProfileV2';
const LEGACY_STORAGE_KEYS = ['carProfileV1'];
const DEFAULT_K = 32;

class PreferenceEngine {
  constructor() {
    this.profile = this.createEmptyProfile();
    this.load();
  }

  createEmptyProfile() {
    return {
      schemaVersion: 2,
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
      recentPairs: [],
      updatedAt: null,
    };
  }

  recordChoice(winnerId, loserId) {
    const wElo = this.profile.elo[winnerId] || 1000;
    const lElo = this.profile.elo[loserId] || 1000;
    const expected = 1 / (1 + Math.pow(10, (lElo - wElo) / 400));
    this.profile.elo[winnerId] = Math.round(wElo + DEFAULT_K * (1 - expected));
    this.profile.elo[loserId] = Math.round(lElo + DEFAULT_K * (0 - (1 - expected)));

    const winner = CARS.find(car => car.id === winnerId);
    if (winner) {
      winner.categories.forEach(category => {
        this.profile.categories[category] = (this.profile.categories[category] || 0) + 1;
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

    const categoryValues = Object.values(this.profile.categories);
    const maxCategory = categoryValues.length > 0 ? Math.max(1, ...categoryValues) : 1;
    const categoryScore = car.categories.reduce((sum, category) => sum + (this.profile.categories[category] || 0), 0);
    score += (categoryScore / maxCategory) * 40;

    if (this.profile.preferredHP !== null) {
      score += Math.max(0, 1 - Math.abs(car.hp - this.profile.preferredHP) / 500) * 30;
    }

    if (this.profile.preferredPrice !== null) {
      score += Math.max(0, 1 - Math.abs(car.price - this.profile.preferredPrice) / 200000) * 30;
    }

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
    const filters = this.profile.filters;
    return CARS.filter(car => {
      if (filters.categories.length > 0 && !car.categories.some(category => filters.categories.includes(category))) return false;
      if (car.hp < filters.minHP || car.hp > filters.maxHP) return false;
      if (car.price < filters.minPrice || car.price > filters.maxPrice) return false;
      return true;
    });
  }

  getRandomPair() {
    const pool = this.getFilteredCars();
    if (pool.length < 2) {
      return [CARS[0], CARS[1]];
    }

    const recent = this.profile.recentPairs || [];
    let candidates = pool.filter(car => !recent.includes(car.id));
    if (candidates.length < 2) {
      candidates = pool;
      this.profile.recentPairs = [];
    }

    const scored = candidates.map(car => {
      const hasElo = this.profile.elo[car.id] !== undefined;
      return { car, weight: hasElo ? Math.random() * 0.6 : Math.random() };
    });
    scored.sort((a, b) => b.weight - a.weight);

    const carA = scored[0].car;
    const remaining = scored.filter(item => item.car.id !== carA.id);
    const carB = remaining[Math.floor(Math.random() * Math.min(5, remaining.length))].car;

    this.profile.recentPairs = [...recent.slice(-8), carA.id, carB.id];
    this.save();

    return [carA, carB];
  }

  setFilters(filters) {
    this.profile.filters = { ...this.profile.filters, ...filters };
    this.save();
  }

  getStats() {
    const topCategories = Object.entries(this.profile.categories)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return {
      totalComparisons: this.profile.totalComparisons,
      topCategories,
      preferredHP: this.profile.preferredHP,
      preferredPrice: this.profile.preferredPrice,
      updatedAt: this.profile.updatedAt,
    };
  }

  getFilteredCount() {
    return this.getFilteredCars().length;
  }

  save() {
    try {
      this.profile.schemaVersion = 2;
      this.profile.updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch (error) {
      console.warn('Could not save to localStorage:', error);
    }
  }

  load() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || LEGACY_STORAGE_KEYS.map(key => localStorage.getItem(key)).find(Boolean);
      if (!stored) return;

      const parsed = JSON.parse(stored);
      const base = this.createEmptyProfile();
      this.profile = {
        ...base,
        ...parsed,
        schemaVersion: 2,
        filters: { ...base.filters, ...(parsed.filters || {}) },
        recentPairs: Array.isArray(parsed.recentPairs) ? parsed.recentPairs : [],
        updatedAt: parsed.updatedAt || null,
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch (error) {
      console.warn('Could not load from localStorage:', error);
    }
  }

  reset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      LEGACY_STORAGE_KEYS.forEach(key => localStorage.removeItem(key));
    } catch (error) {
      console.warn('Could not reset localStorage:', error);
    }
    location.href = 'index.html';
  }
}

const engine = new PreferenceEngine();

const fallbackImgCache = {};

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
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="960" height="600">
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
      <path d="M150 404 C243 320 302 282 401 270 L579 270 C666 273 734 323 815 404 Z" fill="${light}" opacity=".92"/>
      <path d="M314 274 C354 212 410 188 490 188 C574 188 636 216 681 274 Z" fill="${light}" opacity=".72"/>
      <path d="M353 277 C382 234 423 217 489 217 L540 217 C583 219 622 238 653 277 Z" fill="${dark}" opacity=".68"/>
      <circle cx="318" cy="407" r="58" fill="${dark}"/>
      <circle cx="318" cy="407" r="26" fill="${light}" opacity=".88"/>
      <circle cx="688" cy="407" r="58" fill="${dark}"/>
      <circle cx="688" cy="407" r="26" fill="${light}" opacity=".88"/>
      <rect x="160" y="465" width="640" height="15" rx="8" fill="url(#floor)"/>
      <text x="58" y="77" fill="${light}" opacity=".78" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800" letter-spacing="3">${category}</text>
      <text x="58" y="135" fill="${light}" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="900">${brand}</text>
      <text x="58" y="188" fill="${light}" opacity=".82" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700">${model}</text>
      <text x="900" y="542" fill="${light}" opacity=".75" text-anchor="end" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="800">${hp}</text>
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

function getCarImageMeta(car, loading = 'lazy') {
  const image = car.image || {};
  const fallbackSrc = getCarFallbackImageUrl(car);

  return {
    src: image.src || fallbackSrc,
    srcset: image.srcset || '',
    sizes: image.sizes || '(max-width: 768px) 100vw, 440px',
    width: image.width || 960,
    height: image.height || 600,
    alt: image.alt || `${car.brand} ${car.model}`,
    credit: image.credit || '',
    licenseUrl: image.licenseUrl || '',
    sourceUrl: image.sourceUrl || '',
    fallbackSrc,
    loading,
  };
}

function getCarImageUrl(car) {
  return getCarImageMeta(car).src;
}

function formatPrice(price) {
  return '€ ' + price.toLocaleString('de-DE');
}

function formatHP(hp) {
  return hp.toLocaleString('de-DE') + ' PS';
}

function formatAcceleration(acceleration) {
  return acceleration.toString().replace('.', ',') + 's';
}

function formatTopSpeed(speed) {
  return speed.toLocaleString('de-DE') + ' km/h';
}

function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] || category;
}

function getPrimaryCategory(car) {
  return CATEGORY_LABELS[car.categories[0]] || car.categories[0];
}
