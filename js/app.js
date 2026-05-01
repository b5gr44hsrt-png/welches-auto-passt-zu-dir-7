// AutoMatch - App Controller
function escapeAttribute(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

// Scripts are at bottom of body — DOM is ready when this runs.
// ═══════════════════════════════════════════════════════════════════════════════
// INDEX PAGE
// ═══════════════════════════════════════════════════════════════════════════════

function initIndex() {
  const state = {
    selectedCategories: [...(engine.profile.filters.categories || [])],
    minHP: engine.profile.filters.minHP ?? 0,
    maxHP: engine.profile.filters.maxHP ?? 2000,
    minPrice: engine.profile.filters.minPrice ?? 0,
    maxPrice: engine.profile.filters.maxPrice ?? 5000000,
  };

  // ── Category chips ──────────────────────────────────────────────────────────
  const chipsContainer = document.getElementById('category-chips');
  ALL_CATEGORIES.forEach(cat => {
    const chip = document.createElement('button');
    chip.className = 'chip' + (state.selectedCategories.includes(cat) ? ' chip--active' : '');
    chip.textContent = CATEGORY_LABELS[cat];
    chip.dataset.cat = cat;
    chip.addEventListener('click', () => {
      const idx = state.selectedCategories.indexOf(cat);
      if (idx > -1) {
        state.selectedCategories.splice(idx, 1);
        chip.classList.remove('chip--active');
      } else {
        state.selectedCategories.push(cat);
        chip.classList.add('chip--active');
      }
      updateCount();
    });
    chipsContainer.appendChild(chip);
  });

  const countEl = document.getElementById('filter-count');
  const startBtn = document.getElementById('start-btn');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const resumeStateEl = document.getElementById('resume-state');

  // ── Bubble helper ────────────────────────────────────────────────────────────
  function setBubble(bubble, pct, text) {
    // Correct for thumb radius (10px) so bubble stays centered over thumb at edges
    bubble.style.left = `calc(${pct}% + ${(0.5 - pct / 100) * 20}px)`;
    bubble.textContent = text;
  }

  function showBubble(bubble) { bubble.classList.add('visible'); }
  function hideBubble(bubble) { bubble.classList.remove('visible'); }

  // ── HP slider ───────────────────────────────────────────────────────────────
  const hpSliderMin  = document.getElementById('hp-min');
  const hpSliderMax  = document.getElementById('hp-max');
  const hpMinLabel   = document.getElementById('hp-min-label');
  const hpMaxLabel   = document.getElementById('hp-max-label');
  const hpTrack      = document.getElementById('hp-track-fill');
  const hpBubbleMin  = document.getElementById('hp-bubble-min');
  const hpBubbleMax  = document.getElementById('hp-bubble-max');

  hpSliderMin.value = state.minHP;
  hpSliderMax.value = state.maxHP;

  function updateHPSlider() {
    const min = parseInt(hpSliderMin.value);
    const max = parseInt(hpSliderMax.value);
    if (min > max - 50) { hpSliderMin.value = max - 50; return; }
    state.minHP = min;
    state.maxHP = max;
    hpMinLabel.textContent = min.toLocaleString('de-DE') + ' PS';
    hpMaxLabel.textContent = max === 2000 ? '2.000+ PS' : max.toLocaleString('de-DE') + ' PS';
    const pct1 = (min / 2000) * 100;
    const pct2 = (max / 2000) * 100;
    hpTrack.style.left  = pct1 + '%';
    hpTrack.style.width = (pct2 - pct1) + '%';
    if (hpBubbleMin) setBubble(hpBubbleMin, pct1, min.toLocaleString('de-DE') + ' PS');
    if (hpBubbleMax) setBubble(hpBubbleMax, pct2, max === 2000 ? '2.000+ PS' : max.toLocaleString('de-DE') + ' PS');
    updateCount();
  }

  if (hpBubbleMin && hpBubbleMax) {
    hpSliderMin.addEventListener('mousedown',  () => showBubble(hpBubbleMin));
    hpSliderMin.addEventListener('touchstart', () => showBubble(hpBubbleMin), { passive: true });
    hpSliderMin.addEventListener('mouseup',    () => hideBubble(hpBubbleMin));
    hpSliderMin.addEventListener('touchend',   () => hideBubble(hpBubbleMin));
    hpSliderMax.addEventListener('mousedown',  () => showBubble(hpBubbleMax));
    hpSliderMax.addEventListener('touchstart', () => showBubble(hpBubbleMax), { passive: true });
    hpSliderMax.addEventListener('mouseup',    () => hideBubble(hpBubbleMax));
    hpSliderMax.addEventListener('touchend',   () => hideBubble(hpBubbleMax));
  }

  hpSliderMin.addEventListener('input', updateHPSlider);
  hpSliderMax.addEventListener('input', updateHPSlider);
  updateHPSlider();

  // ── Price slider ─────────────────────────────────────────────────────────────
  const priceSliderMin  = document.getElementById('price-min');
  const priceSliderMax  = document.getElementById('price-max');
  const priceMinLabel   = document.getElementById('price-min-label');
  const priceMaxLabel   = document.getElementById('price-max-label');
  const priceTrack      = document.getElementById('price-track-fill');
  const priceBubbleMin  = document.getElementById('price-bubble-min');
  const priceBubbleMax  = document.getElementById('price-bubble-max');

  // Log scale: slider 0–1000 maps to €20k–€2.5M
  const PRICE_MIN_LOG = Math.log(20000);
  const PRICE_MAX_LOG = Math.log(2500000);

  function sliderToPrice(val) {
    return Math.round(Math.exp(PRICE_MIN_LOG + (val / 1000) * (PRICE_MAX_LOG - PRICE_MIN_LOG)));
  }

  function priceToSlider(price) {
    return Math.round(((Math.log(price) - PRICE_MIN_LOG) / (PRICE_MAX_LOG - PRICE_MIN_LOG)) * 1000);
  }

  priceSliderMin.value = priceToSlider(Math.max(20000, state.minPrice || 20000));
  priceSliderMax.value = priceToSlider(Math.min(2500000, state.maxPrice || 2500000));

  function updatePriceSlider() {
    const rawMin = parseInt(priceSliderMin.value);
    const rawMax = parseInt(priceSliderMax.value);
    if (rawMin > rawMax - 20) { priceSliderMin.value = rawMax - 20; return; }
    state.minPrice = sliderToPrice(rawMin);
    state.maxPrice = sliderToPrice(rawMax);
    const labelMin = formatPrice(state.minPrice);
    const labelMax = state.maxPrice >= 2400000 ? '€ 2.500.000+' : formatPrice(state.maxPrice);
    priceMinLabel.textContent = labelMin;
    priceMaxLabel.textContent = labelMax;
    const pct1 = (rawMin / 1000) * 100;
    const pct2 = (rawMax / 1000) * 100;
    priceTrack.style.left  = pct1 + '%';
    priceTrack.style.width = (pct2 - pct1) + '%';
    if (priceBubbleMin) setBubble(priceBubbleMin, pct1, labelMin);
    if (priceBubbleMax) setBubble(priceBubbleMax, pct2, labelMax);
    updateCount();
  }

  if (priceBubbleMin && priceBubbleMax) {
    priceSliderMin.addEventListener('mousedown',  () => showBubble(priceBubbleMin));
    priceSliderMin.addEventListener('touchstart', () => showBubble(priceBubbleMin), { passive: true });
    priceSliderMin.addEventListener('mouseup',    () => hideBubble(priceBubbleMin));
    priceSliderMin.addEventListener('touchend',   () => hideBubble(priceBubbleMin));
    priceSliderMax.addEventListener('mousedown',  () => showBubble(priceBubbleMax));
    priceSliderMax.addEventListener('touchstart', () => showBubble(priceBubbleMax), { passive: true });
    priceSliderMax.addEventListener('mouseup',    () => hideBubble(priceBubbleMax));
    priceSliderMax.addEventListener('touchend',   () => hideBubble(priceBubbleMax));
  }

  priceSliderMin.addEventListener('input', updatePriceSlider);
  priceSliderMax.addEventListener('input', updatePriceSlider);
  updatePriceSlider();

  // ── Live counter ─────────────────────────────────────────────────────────────
  function updateCount() {
    engine.setFilters({
      categories: state.selectedCategories,
      minHP: state.minHP,
      maxHP: state.maxHP,
      minPrice: state.minPrice,
      maxPrice: state.maxPrice,
    });
    const count = engine.getFilteredCount();
    countEl.textContent = count + (count === 1 ? ' Auto entspricht' : ' Autos entsprechen') + ' deinen Filtern';
    startBtn.disabled = count < 2;
    updateResumeState();
  }

  function updateResumeState() {
    if (!resumeStateEl) return;

    const comparisons = engine.profile.totalComparisons;
    if (comparisons <= 0) {
      resumeStateEl.hidden = true;
      resumeStateEl.textContent = '';
      return;
    }

    resumeStateEl.hidden = false;
    resumeStateEl.innerHTML = `
      <span>Dein Stand ist auf diesem Gerät gespeichert: ${comparisons.toLocaleString('de-DE')} ${comparisons === 1 ? 'Vergleich' : 'Vergleiche'}.</span>
      <a href="profile.html">Profil ansehen</a>
    `;
  }

  updateCount();

  // ── Start button ──────────────────────────────────────────────────────────────
  startBtn.addEventListener('click', () => {
    engine.setFilters({
      categories: state.selectedCategories,
      minHP: state.minHP,
      maxHP: state.maxHP,
      minPrice: state.minPrice,
      maxPrice: state.maxPrice,
    });
    location.href = 'compare.html';
  });

  // ── Reset filters ─────────────────────────────────────────────────────────────
  resetFiltersBtn?.addEventListener('click', () => {
    state.selectedCategories = [];
    state.minHP = 0;
    state.maxHP = 2000;
    state.minPrice = 0;
    state.maxPrice = 5000000;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('chip--active'));
    hpSliderMin.value = 0;
    hpSliderMax.value = 2000;
    priceSliderMin.value = 0;
    priceSliderMax.value = 1000;
    updateHPSlider();
    updatePriceSlider();
    updateCount();
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPARE PAGE
// ═══════════════════════════════════════════════════════════════════════════════

let compareState = {
  currentPair: [],
  isAnimating: false,
};

function initCompare() {
  updateProgressCounter();

  const resultsBtn = document.getElementById('results-btn');
  resultsBtn.addEventListener('click', () => { location.href = 'profile.html'; });
  updateResultsButton();

  document.getElementById('skip-btn').addEventListener('click', skipPair);
  document.getElementById('index-btn')?.addEventListener('click', () => { location.href = 'index.html'; });
  document.getElementById('results-nav-btn')?.addEventListener('click', () => { location.href = 'profile.html'; });

  // Keyboard support
  document.addEventListener('keydown', (e) => {
    if (compareState.isAnimating) return;
    if (e.key === 'ArrowLeft')  chooseCard('left');
    if (e.key === 'ArrowRight') chooseCard('right');
    if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); skipPair(); }
  });

  loadNewPair();
}

function updateProgressCounter() {
  const el = document.getElementById('progress-count');
  if (el) {
    const n = engine.profile.totalComparisons;
    el.textContent = n + (n === 1 ? ' Vergleich' : ' Vergleiche') + ' gemacht';
  }
}

function updateResultsButton() {
  const btn = document.getElementById('results-btn');
  if (!btn) return;
  const n = engine.profile.totalComparisons;
  if (n >= 5) {
    btn.classList.add('results-btn--visible');
    btn.disabled = false;
  } else {
    btn.classList.remove('results-btn--visible');
    btn.disabled = true;
    btn.title = `Noch ${5 - n} Vergleiche bis zu deinen Ergebnissen`;
  }
}

function loadNewPair(animate = false) {
  compareState.currentPair = engine.getRandomPair();
  const [carA, carB] = compareState.currentPair;

  const arena = document.getElementById('compare-arena');

  if (animate) {
    // Slide out current cards
    const existing = arena.querySelectorAll('.car-card');
    existing.forEach((card, i) => {
      card.style.transition = 'transform 0.35s cubic-bezier(0.4,0,1,1), opacity 0.35s ease';
      card.style.transform = `translateX(${i === 0 ? '-120%' : '120%'})`;
      card.style.opacity = '0';
    });

    setTimeout(() => {
      renderPair(carA, carB, arena);
    }, 350);
  } else {
    renderPair(carA, carB, arena);
  }
}

function renderPair(carA, carB, arena) {
  arena.innerHTML = '';

  const cardA = buildCarCard(carA, 'left');
  const cardB = buildCarCard(carB, 'right');

  // Start off-screen
  cardA.style.transform = 'translateX(-60px)';
  cardA.style.opacity = '0';
  cardB.style.transform = 'translateX(60px)';
  cardB.style.opacity = '0';

  arena.appendChild(cardA);
  arena.appendChild(cardB);

  // Trigger slide-in
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      cardA.style.transition = 'transform 0.4s cubic-bezier(0,0,0.2,1), opacity 0.4s ease';
      cardB.style.transition = 'transform 0.4s cubic-bezier(0,0,0.2,1), opacity 0.4s ease';
      cardA.style.transform = '';
      cardA.style.opacity = '1';
      cardB.style.transform = '';
      cardB.style.opacity = '1';
    });
  });

  // Load images async
  loadCardImage(carA, cardA);
  loadCardImage(carB, cardB);

  compareState.isAnimating = false;
}

function buildCarCard(car, side) {
  const card = document.createElement('div');
  card.className = 'car-card';
  card.dataset.carId = car.id;
  card.dataset.side = side;

  const initial = car.brand.charAt(0).toUpperCase();
  const primaryCat = getPrimaryCategory(car);
  const image = getCarImageMeta(car, 'eager');

  card.innerHTML = `
    <div class="car-image-wrap">
      <div class="car-image-skeleton">
        <span class="car-image-initial">${initial}</span>
      </div>
      <img class="car-image"
        src="${escapeAttribute(image.src)}"
        srcset="${escapeAttribute(image.srcset)}"
        sizes="${escapeAttribute(image.sizes)}"
        width="${image.width}"
        height="${image.height}"
        alt="${escapeAttribute(image.alt)}"
        decoding="async"
        loading="eager"
        data-fallback-src="${escapeAttribute(image.fallbackSrc)}">
      <div class="car-category-badge">${primaryCat}</div>
    </div>
    <div class="car-info">
      <div class="car-brand">${car.brand}</div>
      <h2 class="car-name">${car.model}</h2>
      <div class="car-year">${car.year}</div>
      <div class="car-specs">
        <div class="spec-item">
          <span class="spec-label">PS</span>
          <span class="spec-value">${car.hp.toLocaleString('de-DE')}</span>
        </div>
        <div class="spec-item">
          <span class="spec-label">0–100</span>
          <span class="spec-value">${formatAcceleration(car.acceleration)}</span>
        </div>
        <div class="spec-item">
          <span class="spec-label">Vmax</span>
          <span class="spec-value">${car.topSpeed} km/h</span>
        </div>
        <div class="spec-item">
          <span class="spec-label">Neupreis</span>
          <span class="spec-value">${formatPrice(car.price)}</span>
        </div>
      </div>
      <div class="car-engine">${car.engine}</div>
    </div>
    <div class="choose-overlay">
      <div class="choose-icon">✓</div>
    </div>
  `;

  card.addEventListener('click', () => {
    if (!compareState.isAnimating) chooseCard(side);
  });

  // Keyboard hint on hover
  const hint = document.createElement('div');
  hint.className = 'key-hint';
  hint.textContent = side === 'left' ? '← Wählen' : 'Wählen →';
  card.appendChild(hint);

  return card;
}

function revealLoadedImage(img, skeleton) {
  if (!img || img.dataset.loaded === 'true') return;
  img.dataset.loaded = 'true';
  img.style.display = '';
  if (skeleton) {
    skeleton.style.opacity = '0';
    setTimeout(() => skeleton.remove(), 300);
  }
}

function loadCardImage(car, card) {
  const skeleton = card.querySelector('.car-image-skeleton, .rec-image-skeleton');
  const img = card.querySelector('.car-image, .rec-image');
  if (!img) return;

  const fallbackUrl = img.dataset.fallbackSrc || getCarFallbackImageUrl(car);
  img.onload = () => revealLoadedImage(img, skeleton);
  img.onerror = () => {
    if (img.src !== fallbackUrl) {
      img.removeAttribute('srcset');
      img.src = fallbackUrl;
      return;
    }
    revealLoadedImage(img, skeleton);
  };

  if (img.complete) {
    if (img.naturalWidth > 0) {
      revealLoadedImage(img, skeleton);
    } else {
      img.removeAttribute('srcset');
      img.src = fallbackUrl;
    }
  }
}

function chooseCard(side) {
  if (compareState.isAnimating) return;
  compareState.isAnimating = true;

  const [carA, carB] = compareState.currentPair;
  const winnerId = side === 'left' ? carA.id : carB.id;
  const loserId  = side === 'left' ? carB.id : carA.id;

  const arena = document.getElementById('compare-arena');
  const cards = arena.querySelectorAll('.car-card');
  const winCard  = side === 'left' ? cards[0] : cards[1];
  const loseCard = side === 'left' ? cards[1] : cards[0];

  // Record choice
  engine.recordChoice(winnerId, loserId);
  updateProgressCounter();
  updateResultsButton();

  // Winner animation
  winCard.classList.add('car-card--winner');
  winCard.style.transition = 'transform 0.25s cubic-bezier(0,0,0.2,1), box-shadow 0.25s ease';
  winCard.style.transform = 'scale(1.04) translateY(-6px)';
  winCard.style.boxShadow = '0 0 0 3px #22C55E, var(--shadow-lg)';

  // Loser animation
  loseCard.classList.add('car-card--loser');
  loseCard.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
  loseCard.style.opacity = '0.25';
  loseCard.style.transform = 'scale(0.97)';

  // Show overlay on winner
  const overlay = winCard.querySelector('.choose-overlay');
  if (overlay) {
    overlay.style.opacity = '1';
    overlay.style.transform = 'scale(1)';
  }

  setTimeout(() => {
    loadNewPair(true);
  }, 600);
}

function skipPair() {
  if (compareState.isAnimating) return;
  compareState.isAnimating = true;

  const arena = document.getElementById('compare-arena');
  const cards = arena.querySelectorAll('.car-card');
  cards.forEach(card => {
    card.style.transition = 'opacity 0.25s ease';
    card.style.opacity = '0';
  });

  setTimeout(() => {
    loadNewPair(false);
  }, 250);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROFILE PAGE
// ═══════════════════════════════════════════════════════════════════════════════

function initProfile() {
  const stats = engine.getStats();
  const recs  = engine.getRecommendations(12);

  // ── Stats cards ───────────────────────────────────────────────────────────────
  document.getElementById('stat-comparisons').textContent = stats.totalComparisons;

  const topCatEl = document.getElementById('stat-top-category');
  if (stats.topCategories.length > 0) {
    topCatEl.textContent = getCategoryLabel(stats.topCategories[0][0]);
  } else {
    topCatEl.textContent = '–';
  }

  const hpEl = document.getElementById('stat-hp');
  hpEl.textContent = stats.preferredHP ? stats.preferredHP.toLocaleString('de-DE') + ' PS' : '–';

  const priceEl = document.getElementById('stat-price');
  priceEl.textContent = stats.preferredPrice ? formatPrice(stats.preferredPrice) : '–';

  // ── Category bar chart ─────────────────────────────────────────────────────────
  const catBarContainer = document.getElementById('category-bars');
  if (catBarContainer && Object.keys(stats.topCategories).length > 0) {
    const allCats = Object.entries(engine.profile.categories).sort((a, b) => b[1] - a[1]);
    const maxVal = allCats[0]?.[1] || 1;
    allCats.slice(0, 6).forEach(([cat, count]) => {
      const pct = Math.round((count / maxVal) * 100);
      const bar = document.createElement('div');
      bar.className = 'cat-bar-item';
      bar.innerHTML = `
        <div class="cat-bar-label">${getCategoryLabel(cat)}</div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width: 0%" data-target="${pct}%"></div>
        </div>
        <div class="cat-bar-count">${count}×</div>
      `;
      catBarContainer.appendChild(bar);
    });
    // Animate bars
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.querySelectorAll('.cat-bar-fill').forEach(el => {
          el.style.transition = 'width 0.8s cubic-bezier(0,0,0.2,1)';
          el.style.width = el.dataset.target;
        });
      });
    });
  } else if (catBarContainer) {
    catBarContainer.innerHTML = '<p class="no-data-msg">Noch keine Daten – mach mehr Vergleiche!</p>';
  }

  // ── Recommendations grid ──────────────────────────────────────────────────────
  const grid = document.getElementById('recommendations-grid');

  if (engine.profile.totalComparisons < 3) {
    grid.innerHTML = `
      <div class="recs-placeholder">
        <p>Mach mindestens <strong>3 Vergleiche</strong>, um personalisierte Empfehlungen zu erhalten.</p>
        <a href="compare.html" class="btn btn--primary">Jetzt vergleichen →</a>
      </div>
    `;
  } else {
    recs.forEach(({ car, score }, idx) => {
      const card = document.createElement('div');
      const image = getCarImageMeta(car, 'lazy');
      card.className = 'rec-card';
      card.style.animationDelay = (idx * 0.06) + 's';
      card.innerHTML = `
        <div class="rec-image-wrap">
          <div class="rec-image-skeleton">
            <span class="rec-image-initial">${car.brand.charAt(0)}</span>
          </div>
          <img class="rec-image"
            src="${escapeAttribute(image.src)}"
            srcset="${escapeAttribute(image.srcset)}"
            sizes="${escapeAttribute(image.sizes)}"
            width="${image.width}"
            height="${image.height}"
            alt="${escapeAttribute(image.alt)}"
            decoding="async"
            loading="lazy"
            data-fallback-src="${escapeAttribute(image.fallbackSrc)}">
          <div class="match-badge">${score}%</div>
          <div class="rec-category-badge">${getPrimaryCategory(car)}</div>
        </div>
        <div class="rec-info">
          <div class="rec-brand">${car.brand}</div>
          <div class="rec-name">${car.model}</div>
          <div class="rec-specs">
            <span>${car.hp.toLocaleString('de-DE')} PS</span>
            <span>·</span>
            <span>${formatAcceleration(car.acceleration)}</span>
            <span>·</span>
            <span>${formatPrice(car.price)}</span>
          </div>
        </div>
      `;
      grid.appendChild(card);

      loadCardImage(car, card);
    });
  }

  // ── Buttons ────────────────────────────────────────────────────────────────────
  document.getElementById('more-compare-btn')?.addEventListener('click', () => {
    location.href = 'compare.html';
  });

  document.getElementById('reset-btn')?.addEventListener('click', () => {
    if (confirm('Wirklich alles zurücksetzen? Dein Profil wird gelöscht.')) {
      engine.reset();
    }
  });

  document.getElementById('index-btn')?.addEventListener('click', () => {
    location.href = 'index.html';
  });
}

(function() {
  const page = document.body.dataset.page;
  if (page === 'index')   initIndex();
  if (page === 'compare') initCompare();
  if (page === 'profile') initProfile();
})();
