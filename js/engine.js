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

async function getCarImageUrl(car) {
  if (imgCache[car.id] !== undefined) return imgCache[car.id];

  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(car.wikiSearch)}&prop=pageimages&format=json&pithumbsize=600&origin=*`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Network error');
    const data = await res.json();
    const pages = data.query && data.query.pages ? data.query.pages : {};
    const page = Object.values(pages)[0];
    const imgUrl = (page && page.thumbnail && page.thumbnail.source) ? page.thumbnail.source : null;
    imgCache[car.id] = imgUrl;
    return imgUrl;
  } catch (e) {
    imgCache[car.id] = null;
    return null;
  }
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
