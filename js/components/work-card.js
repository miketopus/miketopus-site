(function () {
  const ARROW_LG = `<svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="40" cy="40" r="40" fill="white" fill-opacity="0.12"/><path d="M28 40H52M44 32L52 40L44 48" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ARROW_SM = `<svg width="56" height="56" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="28" cy="28" r="28" fill="white" fill-opacity="0.12"/><path d="M18 28H38M31 21L38 28L31 35" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  // Titles can come from Dribbble (js/dribbble-shots.js): escape before injecting
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  class WorkCard extends HTMLElement {
    static get observedAttributes() {
      return ['src', 'title', 'category', 'href', 'variant', 'featured', 'external'];
    }
    connectedCallback()                   { this._render(); }
    attributeChangedCallback(n, old, val) { if (this.isConnected && old !== val) this._render(); }

    _render() {
      const src      = esc(this.getAttribute('src')      || '');
      const title    = esc(this.getAttribute('title')    || 'Name project');
      const category = esc(this.getAttribute('category') || '');
      const href     = esc(this.getAttribute('href')     || '#');
      // external (Dribbble shots): open in a new tab
      const ext      = this.hasAttribute('external') ? ' target="_blank" rel="noopener noreferrer"' : '';
      const variant  = this.getAttribute('variant')  || 'small';
      const featured = this.hasAttribute('featured');

      if (variant === 'big') {
        const cls = featured ? 'big-card big-card--featured' : 'big-card';
        this.innerHTML = `
          <a class="${cls}" href="${href}"${ext} aria-label="View ${title}">
            <img class="card-bg" src="${src}" alt="${title}">
            ${featured ? '<div class="card-overlay" aria-hidden="true"></div>' : ''}
            <div class="card-bar">
              <div class="card-info">
                <h3>${title}</h3>
                <p>${category}</p>
              </div>
            </div>
            <span class="hover-btn" aria-hidden="true">${ARROW_LG}</span>
          </a>`;

      } else if (variant === 'grid') {
        this.innerHTML = `
          <a class="work-small-card" href="${href}"${ext} aria-label="View ${title}">
            <img src="${src}" alt="${title}">
            <div class="work-card-info">
              <h3>${title}</h3>
              <p>${category}</p>
            </div>
            <span class="hover-btn" aria-hidden="true">${ARROW_SM}</span>
          </a>`;

      } else {
        // variant="small" — with optional featured modifier
        const cls = featured ? 'small-card small-card--featured' : 'small-card';
        this.innerHTML = `
          <a class="${cls}" href="${href}"${ext} aria-label="View ${title}">
            <img class="card-img" src="${src}" alt="${title}">
            ${featured ? '<div class="card-overlay" aria-hidden="true"></div>' : ''}
            <div class="${featured ? 'card-content-featured' : 'small-card-info'}">
              <h3>${title}</h3>
              <p>${category}</p>
            </div>
            <span class="hover-btn hover-btn--sm" aria-hidden="true">${ARROW_SM}</span>
          </a>`;
      }
    }
  }

  customElements.define('work-card', WorkCard);
})();
