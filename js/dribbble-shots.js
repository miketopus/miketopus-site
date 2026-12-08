// Fills the work cards with the latest Dribbble shots (from /api/dribbble).
// If the API isn't reachable (e.g. local server without Vercel), the
// placeholder cards already in the HTML stay as they are.
//
// · index-home.html: fills the 5 cards of the work section in order.
// · work.html: rebuilds the grid with every shot; the filter pills keep
//   working because each card gets the category of its first matching tag.
// · Each card opens single.html?shot=<id> (see js/dribbble-single.js).
(function () {
  const FILTERS = ['illustration', '3D', 'web', 'freebie']; // same as work.html pills

  function category(tags) {
    for (const t of tags || []) {
      const hit = FILTERS.find(f => f.toLowerCase() === String(t).toLowerCase());
      if (hit) return hit;
    }
    return (tags && tags[0]) || 'design';
  }

  function fill(card, shot) {
    card.setAttribute('src', shot.image);
    card.setAttribute('title', shot.title);
    card.setAttribute('category', category(shot.tags));
    card.setAttribute('href', `single.html?shot=${encodeURIComponent(shot.id)}`);
    card.removeAttribute('external');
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

  let listPromise = null;
  const getJSON = url => fetch(url).then(r => (r.ok ? r.json() : Promise.reject(r.status)));

  // Shared with js/dribbble-single.js
  window.dribbble = {
    category,
    fill,
    list: () => (listPromise = listPromise || getJSON('/api/dribbble')),
    shot: id => getJSON(`/api/dribbble?id=${encodeURIComponent(id)}`),
  };

  window.loadDribbbleShots = function () {
    listPromise = null;
    return window.dribbble.list().then(render).catch(() => {}); // keep the placeholders
  };

  // The single page only needs the list for "related" (js/dribbble-single.js)
  if (document.querySelector('.work-grid, .work-cards-grid')) window.loadDribbbleShots();
})();
