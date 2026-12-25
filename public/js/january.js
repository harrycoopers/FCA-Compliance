/* 009 Compliance — site-wide motion polish (progressive enhancement).
   Smooth FAQ panels, varied section entrances, form feedback and a reload when
   a campaign phase begins or ends while a sales page is left open. Nothing
   here is required to read or use the site. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* FAQs and disclosure panels ease open and closed. Keyboard behaviour is the
     browser's own: Enter and Space on the summary arrive here as click events. */
  function initDisclosure() {
    const panels = document.querySelectorAll('.faq details, .more details, .ps-terms details, details.rc-terms, details.auth-document-details');
    panels.forEach((details) => {
      const summary = details.querySelector(':scope > summary');
      const bodies = Array.from(details.children).filter((child) => child !== summary);
      if (!summary || bodies.length !== 1) return;
      const body = bodies[0];
      details.dataset.smooth = '';
      let busy = false;
      const finish = () => { details.classList.remove('is-animating'); body.style.height = ''; body.style.opacity = ''; busy = false; };
      summary.addEventListener('click', (event) => {
        if (reduced.matches || event.defaultPrevented) return;
        event.preventDefault();
        if (busy) return;
        busy = true;
        const opening = !details.open;
        if (opening) details.open = true;
        const full = body.scrollHeight;
        body.style.height = (opening ? 0 : full) + 'px';
        body.style.opacity = opening ? '0' : '1';
        void body.offsetHeight;
        details.classList.add('is-animating');
        body.style.height = (opening ? full : 0) + 'px';
        body.style.opacity = opening ? '1' : '0';
        let ended = false;
        const done = () => {
          if (ended) return;
          ended = true;
          if (!opening) details.open = false;
          finish();
        };
        body.addEventListener('transitionend', (e) => { if (e.propertyName === 'height') done(); }, { once: true });
        window.setTimeout(done, 520);
      });
    });
  }

  /* Section entrances: headings slide in from the left, note cards rise in
     sequence, tables settle with a slight scale. Only elements below the first
     screen are touched, so nothing above the fold waits for JavaScript. */
  function initEntrances() {
    if (reduced.matches || !('IntersectionObserver' in window)) return;
    const groups = [['.sec-head', 'left'], ['.fixed-fee__note', 'rise'], ['.fee-split__wrap', 'scale'], ['.ps-help', 'rise'], ['.auth-important-note', 'scale']];
    const fold = window.innerHeight * 0.9;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const car = entry.target.querySelector('[data-sale-car]');
      if (car) car.classList.add('is-in');
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
    groups.forEach(([selector, kind]) => {
      document.querySelectorAll(selector).forEach((el, index) => {
        if (el.hasAttribute('data-reveal') || el.closest('[data-reveal]') || el.classList.contains('jx-in')) return;
        if (el.getBoundingClientRect().top < fold) return;
        el.dataset.jx = kind;
        if (kind === 'rise') el.style.setProperty('--jx-delay', (index % 3) * 0.09 + 's');
        el.classList.add('jx-in');
        io.observe(el);
      });
    });
  }

  /* Forms: mark a form once the browser reports an invalid field, so the
     field gives a single small nudge next to the browser's own message. */
  function initForms() {
    document.addEventListener('invalid', (event) => {
      const form = event.target && event.target.form;
      if (!form || reduced.matches) return;
      form.classList.remove('was-validated');
      void form.offsetWidth;
      form.classList.add('was-validated');
    }, true);
  }

  /* A sales page left open across the start or end of a campaign reloads once,
     so it shows the price the server would now render. Anchored to the
     server's clock (data-phase-ms), and skipped while a form is being filled in. */
  function initPhaseReload() {
    const ms = Number(document.body.dataset.phaseMs);
    if (!Number.isFinite(ms) || ms <= 0) return;
    const boundary = Date.now() + ms;
    let timer = 0, fired = false;
    const typing = () => Array.from(document.querySelectorAll('input:not([type=hidden]):not([type=range]), textarea')).some((field) => field.value && field.value !== field.defaultValue);
    const check = () => {
      if (fired) return;
      const left = boundary - Date.now();
      if (left > 0) { timer = window.setTimeout(check, Math.min(left, 3600000)); return; }
      if (typing()) { timer = window.setTimeout(check, 60000); return; }
      fired = true;
      window.location.reload();
    };
    check();
    window.addEventListener('pagehide', () => window.clearTimeout(timer));
    window.addEventListener('pageshow', (event) => { if (event.persisted) { window.clearTimeout(timer); check(); } });
  }

  /* Call section: a "copy number" button for visitors on a computer, and the
     phone illustration only animates while it is on screen. */
  function initCall() {
    document.querySelectorAll('[data-copy-number]').forEach((button) => {
      if (!navigator.clipboard || !navigator.clipboard.writeText) return;
      button.hidden = false;
      const label = button.querySelector('[data-copy-label]');
      const original = label ? label.textContent : '';
      let timer = 0;
      button.addEventListener('click', () => {
        navigator.clipboard.writeText(button.dataset.copyNumber).then(() => {
          button.classList.add('is-copied');
          if (label) label.textContent = 'Number copied';
          window.clearTimeout(timer);
          timer = window.setTimeout(() => { button.classList.remove('is-copied'); if (label) label.textContent = original; }, 2400);
        }).catch(() => {});
      });
    });
    const sections = document.querySelectorAll('[data-call-section]');
    if (!sections.length || reduced.matches || !('IntersectionObserver' in window)) return;
    const watch = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle('is-live', entry.isIntersecting)), { rootMargin: '80px' });
    sections.forEach((section) => watch.observe(section));
  }

  /* The side-profile supercar rolls in once when it scrolls into view. */
  function initProfileCar() {
    const cars = document.querySelectorAll('[data-sale-car]');
    if (!cars.length || reduced.matches || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('js-motion');
    const watch = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const car = entry.target.querySelector('[data-sale-car]');
      if (car) car.classList.add('is-in');
      watch.unobserve(entry.target);
    }), { threshold: 0.35 });
    cars.forEach((car) => watch.observe(car.parentElement));
  }

  const ready = () => { initDisclosure(); initEntrances(); initForms(); initPhaseReload(); initCall(); initProfileCar(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
