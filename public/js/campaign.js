/* 009 Compliance — referral and reveal behaviour.
   The road-trip car, referral ladder reveals and the referral discount calculator.
   Everything here is progressive: pages read correctly without it. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const once = (elements, onEnter, threshold = 0.35) => {
    if (!elements.length) return;
    if (!('IntersectionObserver' in window)) { elements.forEach(onEnter); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        onEnter(entry.target);
      });
    }, { threshold });
    elements.forEach((el) => io.observe(el));
  };

  function initReveals() {
    once(Array.from(document.querySelectorAll('[data-road]')), (el) => el.classList.add('is-driven'), 0.4);
    once(Array.from(document.querySelectorAll('[data-ladder]')), (el) => el.classList.add('is-revealed'), 0.3);
  }

  function initCalculator() {
    const root = document.querySelector('[data-calc]');
    if (!root) return;
    const range = root.querySelector('[data-calc-range]');
    const count = root.querySelector('[data-calc-count]');
    const pctEl = root.querySelector('[data-calc-pct]');
    const monthlyEl = root.querySelector('[data-calc-monthly]');
    // Optional £ illustrations (config/referral.js). Empty → percentages only.
    const baseMonthly = Number(root.dataset.monthly) || 0;
    const fixedEl = root.querySelector('[data-calc-fixed]');
    const baseFixed = Number(root.dataset.fixed) || 0;
    const result = root.querySelector('[data-calc-result]');
    const note = root.querySelector('[data-calc-note]');
    const announce = root.querySelector('[data-calc-announce]');
    const gifts = Array.from(root.querySelectorAll('[data-gift]'));
    const segs = Array.from(root.querySelectorAll('[data-seg]'));
    const rows = Array.from(document.querySelectorAll('[data-tier-row]'));
    const form = root.querySelector('[data-calc-form]');
    const step = Number(root.dataset.step) || 25;
    const max = Number(range.max) || 4;
    range.value = range.defaultValue;
    let previous = -1;
    let announceTimer = 0;
    let numberFrame = 0;
    let displayedPercent = Number(range.value) * step;
    const paintNumbers = value => {
      displayedPercent = value;
      const rounded = Math.round(value);
      pctEl.textContent = String(rounded);
      if (monthlyEl) monthlyEl.textContent = String(Math.round(baseMonthly * (1 - rounded / 100)));
      if (fixedEl) fixedEl.textContent = String(Math.round(baseFixed * (1 - rounded / 100)));
    };
    const transitionNumbers = (target, animate) => {
      cancelAnimationFrame(numberFrame);
      if (!animate || reduced.matches) { paintNumbers(target); return; }
      const from = displayedPercent;
      const started = performance.now();
      const update = now => {
        const progress = Math.min(1, (now - started) / 420);
        paintNumbers(from + (target - from) * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) numberFrame = requestAnimationFrame(update);
        else paintNumbers(target);
      };
      numberFrame = requestAnimationFrame(update);
    };


    const percentFor = (n) => Math.min(n * step, 100);
    const label = (n) => `${n} active qualifying referral${n === 1 ? '' : 's'}`;
    const noteFor = (n) => n === 0 ? 'Refer a dealer to start building your discount.'
      : n >= max ? '100% off eligible monthly subscription fees.'
      : `${percentFor(n)}% off eligible monthly subscription fees.`;

    const render = (fromUser) => {
      const n = Math.max(0, Math.min(max, Math.round(Number(range.value))));
      if (n === previous) return;
      previous = n;
      const pct = percentFor(n);

      range.style.setProperty('--fill', `${(n / max) * 100}%`);
      range.setAttribute('aria-valuetext', `${label(n)}, ${pct}% off eligible monthly subscription fees`);
      count.textContent = String(n);
      gifts.forEach((g) => g.classList.toggle('is-on', Number(g.dataset.gift) <= n));
      segs.forEach((s) => s.classList.toggle('is-on', Number(s.dataset.seg) <= n));
      rows.forEach((r) => r.classList.toggle('is-current', Number(r.dataset.tierRow) === n));
      note.textContent = noteFor(n);
      transitionNumbers(pct, fromUser);
      if (fromUser && result && !reduced.matches) {
        // A short mechanical "bump" on every change, and a ring when all four are reached.
        result.classList.remove('is-bump'); void result.offsetWidth; result.classList.add('is-bump');
        root.classList.toggle('is-complete', n >= max);
      }
      // The slider's own value text is read as it moves; this polite summary is
      // announced once the visitor pauses, so updates aren't excessive.
      if (fromUser) {
        clearTimeout(announceTimer);
        announceTimer = setTimeout(() => { announce.textContent = `${label(n)}: ${pct}% off eligible monthly subscription fees.`; }, 700);
      }
    };

    range.addEventListener('input', () => render(true));
    window.addEventListener('pageshow', () => { range.value = range.defaultValue; previous = -1; render(false); });
    form?.addEventListener('submit', (event) => { event.preventDefault(); render(true); });
    render(false);
  }

  function initGrowingReward() {
    const el = document.querySelector('[data-growing-reward]');
    if (!el) return;
    const count = el.querySelector('[data-reward-count]');
    const percent = el.querySelector('[data-reward-percent]');
    const noun = el.querySelector('[data-reward-noun]');
    const bars = [...el.querySelectorAll('[data-reward-bar]')];
    let visible = false, frame = 0, elapsed = 0, lastTime = 0, lastStage = -1;
    function show(n) {
      if (n === lastStage) return;
      lastStage = n; count.textContent = n; percent.textContent = n * 25;
      noun.textContent = n === 1 ? 'active qualifying referral' : 'active qualifying referrals';
      bars.forEach((bar, i) => bar.classList.toggle('is-lit', i < n));
    }
    function tick(now) {
      if (!visible || document.hidden) return;
      if (lastTime) elapsed += now - lastTime;
      lastTime = now;
      const phase = elapsed % 9200;
      show(phase < 1800 ? 1 : phase < 3600 ? 2 : phase < 5400 ? 3 : 4);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame); lastTime = 0;
      if (reduced.matches) { show(4); return; }
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, {threshold:.2}).observe(el);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    show(reduced.matches ? 4 : 1);
  }
  const ready = () => { initReveals(); initCalculator(); initGrowingReward(); once(Array.from(document.querySelectorAll('[data-referral-steps]')), el => el.classList.add('is-visible'), 0.2); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
