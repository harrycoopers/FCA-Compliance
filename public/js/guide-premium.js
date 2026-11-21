/* Guide presentation (2026-11 redesign). Progressive enhancement only: every word, table and FAQ is
   server-rendered and visible without JavaScript. Motion uses transform/opacity and is skipped
   entirely under prefers-reduced-motion. */
(() => {
  'use strict';
  const root = document.querySelector('.gx');
  if (!root || root.dataset.gxReady) return;
  root.dataset.gxReady = 'true';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1024px)');
  const nav = root.querySelector('#guide-navigation');
  const toc = nav && nav.querySelector('details');
  const links = nav ? [...nav.querySelectorAll('a[href^="#"]')] : [];
  const sections = links.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
  const progress = root.querySelector('.gx-progress');
  const article = root.querySelector('.gx-article');

  /* Contents: open on desktop (sticky sidebar), collapsed on mobile. */
  const syncToc = () => { if (toc) toc.open = desktop.matches; };
  syncToc();
  desktop.addEventListener('change', syncToc);
  if (toc) toc.querySelector('summary').addEventListener('click', event => { if (desktop.matches) event.preventDefault(); });

  /* Reading progress and active section. */
  let frame = 0, measure = true, offsets = [], start = 0, end = 1, header = 76, current = -1, last = -1;
  function render() {
    frame = 0;
    if (measure) {
      header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 76;
      offsets = sections.map(section => section.getBoundingClientRect().top + scrollY);
      const box = article.getBoundingClientRect();
      start = box.top + scrollY; end = Math.max(start + 1, box.bottom + scrollY - innerHeight);
      measure = false;
    }
    const fraction = Math.min(1, Math.max(0, (scrollY - start) / (end - start)));
    const percent = Math.round(fraction * 100);
    if (progress) {
      progress.firstElementChild.style.transform = 'scaleX(' + fraction + ')';
      if (percent !== last) { progress.setAttribute('aria-valuenow', String(percent)); last = percent; }
    }
    const line = scrollY + header + 48;
    let active = 0;
    offsets.forEach((top, index) => { if (top <= line) active = index; });
    if (active !== current) {
      links.forEach((link, index) => index === active ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
      current = active;
    }
  }
  const schedule = (remeasure) => { measure = measure || remeasure; if (!frame) frame = requestAnimationFrame(render); };
  if (progress) progress.hidden = false;
  addEventListener('scroll', () => schedule(false), { passive: true });
  addEventListener('resize', () => schedule(true), { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(() => schedule(true)).observe(article);
  if (document.fonts) document.fonts.ready.then(() => schedule(true));
  root.addEventListener('toggle', () => schedule(true), true);
  schedule(true);

  /* Opening a section link inside a closed FAQ or the mobile contents. */
  root.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target || !root.contains(target)) return;
    for (let parent = target.parentElement; parent && parent !== root; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true;
    if (nav && nav.contains(link) && !desktop.matches && toc) toc.open = false;
    schedule(true);
  });

  /* Scroll reveal: only blocks that start below the fold are hidden, and only after JS runs. */
  if (!reduced.matches && 'IntersectionObserver' in window) {
    root.classList.add('gx-motion');
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('gx-pending');
      reveal.unobserve(entry.target);
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    root.querySelectorAll('[data-gx-reveal]').forEach(block => {
      if (block.getBoundingClientRect().top > innerHeight) { block.classList.add('gx-pending'); reveal.observe(block); }
    });
    reduced.addEventListener('change', () => { root.classList.remove('gx-motion'); root.querySelectorAll('.gx-pending').forEach(block => block.classList.remove('gx-pending')); });
  }

  /* Mobile booking bar: appears once the quick answer has scrolled away, hides while a form, the
     end CTA or an offer card is on screen, and stays dismissed for the session. */
  const bar = root.querySelector('[data-gx-sticky]');
  const answer = root.querySelector('#quick-answer');
  if (bar && answer && 'IntersectionObserver' in window) {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('gx-sticky-dismissed') === '1'; } catch (error) { dismissed = false; }
    if (!dismissed) {
      let pastAnswer = false; const blockers = new Set();
      const sync = () => {
        const show = pastAnswer && blockers.size === 0 && !desktop.matches;
        bar.hidden = false;
        bar.classList.toggle('is-away', !show);
        bar.setAttribute('aria-hidden', show ? 'false' : 'true');
        bar.querySelectorAll('a,button').forEach(el => { el.tabIndex = show ? 0 : -1; });
      };
      new IntersectionObserver(entries => { const entry = entries[0]; pastAnswer = !entry.isIntersecting && entry.boundingClientRect.top < 0; sync(); }).observe(answer);
      const blockObserver = new IntersectionObserver(entries => { entries.forEach(entry => entry.isIntersecting ? blockers.add(entry.target) : blockers.delete(entry.target)); sync(); });
      document.querySelectorAll('form, #guide-end-cta, [data-guide-offer], [data-compact-offer], [data-gx-download], footer').forEach(el => blockObserver.observe(el));
      desktop.addEventListener('change', sync);
      bar.querySelector('[data-gx-sticky-close]').addEventListener('click', () => {
        bar.hidden = true;
        try { sessionStorage.setItem('gx-sticky-dismissed', '1'); } catch (error) { /* storage unavailable: dismiss for this page only */ }
      });
      sync();
    }
  }
  addEventListener('pagehide', () => { cancelAnimationFrame(frame); frame = 0; });
})();
