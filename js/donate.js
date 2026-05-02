(function () {
  'use strict';

  /* ── Styles ─────────────────────────────────────────────────────────── */
  const CSS = `
    /* Floating action button */
    .donate-fab {
      position: fixed;
      bottom: 28px;
      right: 28px;
      z-index: 200;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 22px;
      background: #0A0A0A;
      color: #fff;
      border: none;
      border-radius: 999px;
      font-family: 'Inter', -apple-system, sans-serif;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 24px rgba(0,0,0,0.22);
      transition: transform 0.18s ease, box-shadow 0.18s ease;
      letter-spacing: 0.01em;
    }
    .donate-fab:hover {
      transform: translateY(-3px);
      box-shadow: 0 8px 36px rgba(0,0,0,0.28);
    }
    .donate-fab-icon { font-size: 17px; line-height: 1; }

    /* Overlay */
    .donate-overlay {
      position: fixed;
      inset: 0;
      z-index: 300;
      background: rgba(10,10,10,0.55);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      animation: donateOverlayIn 0.18s ease;
    }
    .donate-overlay[hidden] { display: none !important; }
    @keyframes donateOverlayIn {
      from { opacity: 0; }
      to   { opacity: 1; }
    }

    /* Modal card */
    .donate-modal {
      background: #fff;
      border-radius: 24px;
      width: 100%;
      max-width: 420px;
      padding: 32px;
      box-shadow: 0 24px 64px rgba(0,0,0,0.18);
      font-family: 'Inter', -apple-system, sans-serif;
      animation: donateModalIn 0.22s cubic-bezier(0.34,1.56,0.64,1);
    }
    @keyframes donateModalIn {
      from { opacity: 0; transform: scale(0.92) translateY(12px); }
      to   { opacity: 1; transform: scale(1)    translateY(0);    }
    }

    /* Header */
    .donate-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 28px;
    }
    .donate-title {
      font-size: 17px;
      font-weight: 800;
      color: #0A0A0A;
      letter-spacing: -0.01em;
    }
    .donate-close {
      width: 32px;
      height: 32px;
      border: none;
      background: #F2F2F2;
      border-radius: 50%;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      color: #0A0A0A;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s;
      flex-shrink: 0;
    }
    .donate-close:hover { background: #E5E5E5; }

    /* Steps */
    .donate-step[hidden] { display: none !important; }

    .donate-subtitle {
      font-size: 14px;
      color: #6B6B6B;
      margin: 0 0 24px;
      line-height: 1.5;
    }
    .donate-subtitle strong { color: #0A0A0A; }

    /* Amount display */
    .donate-amount-display {
      font-size: 72px;
      font-weight: 900;
      color: #0A0A0A;
      text-align: center;
      line-height: 1;
      margin-bottom: 28px;
      letter-spacing: -4px;
      font-variant-numeric: tabular-nums;
    }

    /* Slider */
    .donate-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 6px;
      border-radius: 999px;
      background: linear-gradient(
        to right,
        #0A0A0A var(--fill-pct, 25%),
        #E5E5E5 var(--fill-pct, 25%)
      );
      outline: none;
      margin: 0 0 12px;
      cursor: pointer;
    }
    .donate-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 26px;
      height: 26px;
      background: #0A0A0A;
      border-radius: 50%;
      border: 3px solid #fff;
      box-shadow: 0 2px 10px rgba(0,0,0,0.22);
      cursor: pointer;
      transition: transform 0.12s;
    }
    .donate-slider::-webkit-slider-thumb:hover { transform: scale(1.18); }
    .donate-slider::-moz-range-thumb {
      width: 26px;
      height: 26px;
      background: #0A0A0A;
      border-radius: 50%;
      border: 3px solid #fff;
      box-shadow: 0 2px 10px rgba(0,0,0,0.22);
      cursor: pointer;
    }
    .donate-slider::-moz-range-progress { background: #0A0A0A; border-radius: 999px; }

    .donate-range-labels {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #A0A0A0;
      font-weight: 500;
      margin-bottom: 32px;
    }

    /* Primary button */
    .donate-btn-primary {
      width: 100%;
      padding: 16px 24px;
      background: #0A0A0A;
      color: #fff;
      border: none;
      border-radius: 16px;
      font-family: 'Inter', -apple-system, sans-serif;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s, transform 0.12s;
      margin-bottom: 10px;
    }
    .donate-btn-primary:hover:not(:disabled) {
      background: #2D2D2D;
      transform: translateY(-1px);
    }
    .donate-btn-primary:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }

    /* Ghost button */
    .donate-btn-ghost {
      width: 100%;
      padding: 12px 24px;
      background: transparent;
      color: #6B6B6B;
      border: none;
      border-radius: 16px;
      font-family: 'Inter', -apple-system, sans-serif;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: color 0.15s, background 0.15s;
    }
    .donate-btn-ghost:hover { color: #0A0A0A; background: #F2F2F2; }

    /* Error */
    .donate-error {
      background: #FEF2F2;
      color: #DC2626;
      border: 1px solid #FCA5A5;
      border-radius: 10px;
      padding: 12px 16px;
      font-size: 13px;
      line-height: 1.5;
      margin-bottom: 16px;
    }
    .donate-error[hidden] { display: none !important; }

    /* Payment element container */
    #donate-payment-element { margin-bottom: 20px; }

    /* Success */
    .donate-success { text-align: center; padding: 8px 0; }
    .donate-success-icon {
      width: 64px;
      height: 64px;
      background: #0A0A0A;
      color: #fff;
      border-radius: 50%;
      font-size: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
    }
    .donate-success h3 {
      font-size: 22px;
      font-weight: 800;
      color: #0A0A0A;
      margin: 0 0 10px;
      letter-spacing: -0.02em;
    }
    .donate-success p {
      font-size: 14px;
      color: #6B6B6B;
      margin: 0 0 28px;
      line-height: 1.6;
    }
  `;

  /* ── HTML ────────────────────────────────────────────────────────────── */
  const HTML = `
    <button class="donate-fab" id="donate-fab" aria-label="AutoMatch unterstützen">
      <span class="donate-fab-icon">☕</span>
      <span>Support</span>
    </button>

    <div class="donate-overlay" id="donate-overlay" hidden role="dialog" aria-modal="true" aria-label="Spende">
      <div class="donate-modal">

        <div class="donate-header">
          <span class="donate-title">☕ AutoMatch unterstützen</span>
          <button class="donate-close" id="donate-close" aria-label="Schließen">✕</button>
        </div>

        <!-- Step 1: Betrag wählen -->
        <div id="donate-step-1" class="donate-step">
          <p class="donate-subtitle">Wie viel möchtest du spenden?</p>
          <div class="donate-amount-display">$<span id="donate-amount-val">5</span></div>
          <input
            type="range"
            id="donate-slider"
            class="donate-slider"
            min="1" max="50" value="5" step="1"
            aria-label="Spendenbetrag in Dollar"
          >
          <div class="donate-range-labels">
            <span>$1</span>
            <span>$50</span>
          </div>
          <button class="donate-btn-primary" id="donate-continue">
            Weiter zur Zahlung →
          </button>
        </div>

        <!-- Step 2: Zahlung -->
        <div id="donate-step-2" class="donate-step" hidden>
          <p class="donate-subtitle" id="donate-confirm-text">Deine Spende: <strong>$5</strong></p>
          <div id="donate-payment-element"></div>
          <div id="donate-error" class="donate-error" hidden></div>
          <button class="donate-btn-primary" id="donate-pay">Jetzt spenden: $5</button>
          <button class="donate-btn-ghost" id="donate-back">← Betrag ändern</button>
        </div>

        <!-- Step 3: Erfolg -->
        <div id="donate-step-3" class="donate-step" hidden>
          <div class="donate-success">
            <div class="donate-success-icon">✓</div>
            <h3>Vielen Dank! ☕</h3>
            <p id="donate-success-msg">Deine Spende wurde erfolgreich verarbeitet.</p>
            <button class="donate-btn-primary" id="donate-success-close">Fertig</button>
          </div>
        </div>

      </div>
    </div>
  `;

  /* ── Inject ──────────────────────────────────────────────────────────── */
  const styleEl = document.createElement('style');
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  const wrapper = document.createElement('div');
  wrapper.innerHTML = HTML;
  document.body.appendChild(wrapper);

  /* ── Refs ────────────────────────────────────────────────────────────── */
  const fab          = document.getElementById('donate-fab');
  const overlay      = document.getElementById('donate-overlay');
  const closeBtn     = document.getElementById('donate-close');
  const slider       = document.getElementById('donate-slider');
  const amountVal    = document.getElementById('donate-amount-val');
  const step1        = document.getElementById('donate-step-1');
  const step2        = document.getElementById('donate-step-2');
  const step3        = document.getElementById('donate-step-3');
  const continueBtn  = document.getElementById('donate-continue');
  const confirmText  = document.getElementById('donate-confirm-text');
  const payEl        = document.getElementById('donate-payment-element');
  const errorEl      = document.getElementById('donate-error');
  const payBtn       = document.getElementById('donate-pay');
  const backBtn      = document.getElementById('donate-back');
  const successMsg   = document.getElementById('donate-success-msg');
  const successClose = document.getElementById('donate-success-close');

  let currentAmount  = 5;
  let stripeObj      = null;
  let elementsObj    = null;

  /* ── Slider ──────────────────────────────────────────────────────────── */
  function updateSlider() {
    const min = Number(slider.min);
    const max = Number(slider.max);
    const pct = ((Number(slider.value) - min) / (max - min)) * 100;
    slider.style.setProperty('--fill-pct', pct + '%');
    amountVal.textContent = slider.value;
  }

  slider.addEventListener('input', updateSlider);
  updateSlider();

  /* ── Open / close ────────────────────────────────────────────────────── */
  fab.addEventListener('click', function () {
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
  });

  function closeModal() {
    overlay.hidden = true;
    document.body.style.overflow = '';
    resetState();
  }

  function resetState() {
    payEl.innerHTML = '';
    elementsObj = null;
    stripeObj = null;
    slider.value = 5;
    updateSlider();
    setStep(1);
    continueBtn.disabled = false;
    continueBtn.textContent = 'Weiter zur Zahlung →';
    payBtn.disabled = false;
    payBtn.textContent = 'Jetzt spenden: $5';
  }

  closeBtn.addEventListener('click', closeModal);
  successClose.addEventListener('click', closeModal);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !overlay.hidden) closeModal();
  });

  /* ── Step management ─────────────────────────────────────────────────── */
  function setStep(n) {
    step1.hidden = n !== 1;
    step2.hidden = n !== 2;
    step3.hidden = n !== 3;
    errorEl.hidden = true;
    errorEl.textContent = '';
  }

  /* ── Step 1 → 2: init Stripe ─────────────────────────────────────────── */
  continueBtn.addEventListener('click', async function () {
    currentAmount = Number(slider.value);

    confirmText.innerHTML = 'Deine Spende: <strong>$' + currentAmount + '</strong>';
    payBtn.textContent    = 'Jetzt spenden: $' + currentAmount;

    continueBtn.disabled    = true;
    continueBtn.textContent = 'Lade Zahlung…';

    try {
      if (!window.Stripe) await loadStripe();

      const cfgRes = await fetch('/api/config');
      if (!cfgRes.ok) {
        throw new Error(
          'Server nicht erreichbar. Starte die App mit: node server.js'
        );
      }
      const { publishableKey } = await cfgRes.json();

      const piRes = await fetch('/api/create-payment-intent', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ amount: currentAmount * 100 }),
      });
      if (!piRes.ok) {
        const body = await piRes.json().catch(function () { return {}; });
        throw new Error(body.error || 'Zahlung konnte nicht initialisiert werden');
      }
      const { clientSecret } = await piRes.json();

      stripeObj   = window.Stripe(publishableKey);
      elementsObj = stripeObj.elements({ clientSecret: clientSecret, locale: 'de' });
      elementsObj.create('payment').mount('#donate-payment-element');

      setStep(2);
    } catch (err) {
      showError(err.message || 'Ein unbekannter Fehler ist aufgetreten');
      continueBtn.disabled    = false;
      continueBtn.textContent = 'Weiter zur Zahlung →';
    }
  });

  /* ── Step 2: pay ─────────────────────────────────────────────────────── */
  payBtn.addEventListener('click', async function () {
    if (!stripeObj || !elementsObj) return;

    const btnLabel    = payBtn.textContent;
    payBtn.disabled   = true;
    payBtn.textContent = 'Verarbeite…';
    errorEl.hidden    = true;

    const result = await stripeObj.confirmPayment({
      elements: elementsObj,
      confirmParams: { return_url: window.location.href },
      redirect: 'if_required',
    });

    if (result.error) {
      showError(result.error.message);
      payBtn.disabled    = false;
      payBtn.textContent = btnLabel;
    } else {
      successMsg.textContent =
        'Deine Spende von $' + currentAmount + ' ist angekommen – danke!';
      setStep(3);
    }
  });

  /* ── Step 2 → 1: back ────────────────────────────────────────────────── */
  backBtn.addEventListener('click', function () {
    payEl.innerHTML = '';
    elementsObj = null;
    stripeObj   = null;
    setStep(1);
  });

  /* ── Helpers ─────────────────────────────────────────────────────────── */
  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  function loadStripe() {
    return new Promise(function (resolve, reject) {
      var s    = document.createElement('script');
      s.src    = 'https://js.stripe.com/v3/';
      s.onload = resolve;
      s.onerror = function () {
        reject(new Error('Stripe.js konnte nicht geladen werden'));
      };
      document.head.appendChild(s);
    });
  }
})();
