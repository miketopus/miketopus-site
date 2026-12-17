// "Through the lens" (about.html): fills each photo slot with a random photo
// from @miketopus on Unsplash (from /api/unsplash), different on every visit.
// Each photo links to its page on Unsplash.
// If the API isn't reachable (e.g. local server without Vercel), the
// placeholder photos already in the HTML stay as they are.
(function () {
  // Total views and downloads (from /api/unsplash-stats), e.g. "12.4M VIEWS · 85K DOWNLOADS".
  // The line stays hidden if the API isn't reachable.
  const stats = document.querySelector('[data-unsplash-stats]');
  if (stats) {
    const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
    fetch('/api/unsplash-stats')
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(s => {
        if (!s.views && !s.downloads) return;
        stats.innerHTML =
          `<strong>${short.format(s.views)}</strong> VIEWS · <strong>${short.format(s.downloads)}</strong> DOWNLOADS`;
        stats.title = `${s.views.toLocaleString('en')} views · ${s.downloads.toLocaleString('en')} downloads`;
        stats.hidden = false;
      })
      .catch(() => {});
  }

  const slots = Array.from(document.querySelectorAll('[data-unsplash-slot]'));
  if (!slots.length) return;

  // Fisher–Yates: random order without repeats
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function fill(slot, p) {
    const img = slot.querySelector('img');
    if (p.color) slot.style.backgroundColor = p.color;   // while the photo loads
    img.alt = p.alt;
    img.src = p.image;
    if (p.url) {
      slot.href = p.url;
      slot.setAttribute('aria-label', p.alt ? `${p.alt} — on Unsplash` : 'Photo on Unsplash');
    }
  }

  function render(photos) {
    if (!Array.isArray(photos) || !photos.length) return;
    const picked = shuffle(photos);
    slots.forEach((slot, i) => { if (picked[i % picked.length]) fill(slot, picked[i % picked.length]); });
  }

  window.loadUnsplashLens = function () {
    return fetch('/api/unsplash')
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(render)
      .catch(() => {}); // keep the placeholders
  };
  window.loadUnsplashLens();
})();
