/**
 * rappi8.html — scroll reveal + counters on the results numbers.
 * Without JS (or with reduced motion) everything is visible as-is.
 */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduce) return;

  document.documentElement.classList.add('js-reveal');

  const fmt = (n) => n.toLocaleString('en-US');

  function countUp(el) {
    const end = Number(el.dataset.count);
    const start = performance.now();
    const dur = 1400;
    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(Math.round(end * eased)) + '+';
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      e.target.querySelectorAll('[data-count]').forEach(countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  });
})();
