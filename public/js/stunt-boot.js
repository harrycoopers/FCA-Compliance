/* Runs before first paint on pages with a price stage: marks the page so the
   stage opens on the "before" frame instead of flashing the finished one.
   If the stunt script never arrives, the mark is removed and the finished,
   fully readable composition shows. */
(function () {
  var d = document.documentElement;
  if (!window.requestAnimationFrame || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  d.classList.add('js-stunt');
  setTimeout(function () { if (!window.__stunt) d.classList.remove('js-stunt'); }, 5000);
})();
