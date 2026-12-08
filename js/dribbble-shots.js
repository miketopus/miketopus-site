// Fills the work cards with the latest Dribbble shots (from /api/dribbble).
// If the API isn't reachable (e.g. local server without Vercel), the
// placeholder cards already in the HTML stay as they are.
//
// · index-home.html: fills the 5 cards of the work section in order.
// · work.html: rebuilds the grid with every shot; the filter pills keep
//   working because each card gets the category of its first matching tag.
(function () {
  const FILTERS = ['illustration', '3D', 'web', 'freebie']; // same as work.html pills

  function category(tags) {
    for (const t of tags) {
      const hit = FILTERS.find(f => f.toLowerCase() === String(t).toLowerCase());
      if (hit) return hit;
    }
    return tags[0] || 'design';
  }

  function fill(card, shot) {
    card.setAttribute('src', shot.image);
    card.setAttribute('title', shot.title);
    card.setAttribute('category', category(shot.tags));
    card.setAttribute('href', shot.url);
    card.setAttribute('external', '');
  }

  function render(shots) {
    if (!Array.isArray(shots) || !shots.length) return;

    // Home: fill the existing cards in order (big first, then the small ones)
    document.querySelectorAll('.work-grid work-card').forEach((card, i) => {
      if (shots[i]) fill(card, shots[i]);
    });

    // Work page: one grid card per shot
    const grid = document.querySelector('.work-cards-grid');
    if (grid) {
      grid.replaceChildren(...shots.map(shot => {
        const card = document.createElement('work-card');
        card.setAttribute('variant', 'grid');
        fill(card, shot);
        return card;
      }));
    }
  }

  window.loadDribbbleShots = function () {
    return fetch('/api/dribbble')
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(render)
      .catch(() => {}); // keep the placeholders
  };

  window.loadDribbbleShots();
})();
