// single.html?shot=<id> — fills the project page with a Dribbble shot:
// title, category, description, media (image / GIF / video) and 4 related
// shots. Needs js/dribbble-shots.js (window.dribbble) loaded first.
// The API only returns a shot's main image: extra images for multi-image
// shots are listed by hand in data/shot-gallery.json.
// Without ?shot= or if the API fails, the static content stays.
(function () {
  const id = new URLSearchParams(location.search).get('shot');
  if (!id || !window.dribbble) return;

  // Dribbble descriptions come as HTML: keep only simple formatting tags and
  // safe links, drop everything else (scripts, styles, attributes).
  const ALLOWED = new Set(['P', 'BR', 'A', 'STRONG', 'B', 'EM', 'I', 'UL', 'OL', 'LI']);
  function sanitize(html) {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    const clean = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) return;
        if (child.nodeType !== Node.ELEMENT_NODE || ['SCRIPT', 'STYLE', 'IFRAME'].includes(child.tagName)) {
          child.remove();
          return;
        }
        clean(child);
        if (!ALLOWED.has(child.tagName)) { child.replaceWith(...child.childNodes); return; }
        const href = child.tagName === 'A' ? child.getAttribute('href') : null;
        [...child.attributes].forEach(a => child.removeAttribute(a.name));
        if (href && /^(https?:|mailto:)/i.test(href)) {
          child.setAttribute('href', href);
          child.setAttribute('target', '_blank');
          child.setAttribute('rel', 'noopener noreferrer');
        }
      });
    };
    const root = doc.body.firstChild;
    clean(root);
    return root.innerHTML;
  }

  function mediaEl(m, title, i) {
    const wrap = document.createElement('div');
    wrap.className = 'single-img-wrap single-img-wrap--shot';
    if (m.type === 'video') {
      const v = document.createElement('video');
      Object.assign(v, { src: m.url, autoplay: true, loop: true, muted: true, playsInline: true });
      v.setAttribute('aria-label', `${title} — video`);
      wrap.appendChild(v);
    } else {
      const img = document.createElement('img');
      img.src = m.url;
      img.alt = `${title} — image ${i + 1}`;
      if (m.width && m.height) { img.width = m.width; img.height = m.height; }
      if (i > 0) img.loading = 'lazy';
      wrap.appendChild(img);
    }
    return wrap;
  }

  // Images listed in data/shot-gallery.json replace the API's main image;
  // videos from the API are kept after them.
  function withGallery(s, gallery) {
    const urls = gallery && gallery[String(s.id)];
    if (!Array.isArray(urls) || !urls.length) return s;
    const videos = (s.media || []).filter(m => m.type === 'video');
    return { ...s, media: [...urls.map(url => ({ type: 'image', url })), ...videos] };
  }

  function renderShot(s) {
    const cat = window.dribbble.category(s.tags);
    document.title = `${s.title} — miketopus`;
    document.querySelector('.single-title').textContent = s.title;
    document.querySelector('.single-category').textContent = cat;

    const desc = document.querySelector('.single-description');
    if (s.description) desc.innerHTML = sanitize(s.description);
    else desc.remove();

    const btn = document.querySelector('.single-hero-top .btn-pill');
    btn.textContent = 'view on Dribbble';
    btn.href = s.url;
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';

    const media = s.media && s.media.length ? s.media : [{ type: 'image', url: s.image }];
    document.querySelector('.single-images')
      .replaceChildren(...media.map((m, i) => mediaEl(m, s.title, i)));
    return cat;
  }

  function renderRelated(list, current, cat) {
    const others = list.filter(s => String(s.id) !== String(current));
    const same = others.filter(s => window.dribbble.category(s.tags) === cat);
    const pick = [...same, ...others.filter(s => !same.includes(s))].slice(0, 4);
    const grid = document.querySelector('.single-related-grid');
    if (!grid) return;
    if (!pick.length) { document.querySelector('.single-related').remove(); return; }
    grid.replaceChildren(...pick.map(s => {
      const card = document.createElement('work-card');
      window.dribbble.fill(card, s);
      return card;
    }));
  }

  document.documentElement.classList.add('is-loading-shot');
  const gallery = fetch('data/shot-gallery.json')
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);

  Promise.all([window.dribbble.shot(id), gallery])
    .then(([shot, g]) => {
      const s = withGallery(shot, g);
      const cat = renderShot(s);
      return window.dribbble.list().then(list => renderRelated(list, s.id, cat)).catch(() => {});
    })
    .catch(() => {}) // keep the static page
    .finally(() => document.documentElement.classList.remove('is-loading-shot'));
})();
