/**
 * <site-footer>
 *
 * Custom Element that renders the full site footer.
 * The animated space art is mounted by js/components/footer-space.js.
 * No shadow DOM — inherits global styles from css/styles.css.
 */
(function () {

  class SiteFooter extends HTMLElement {
    connectedCallback() { this._render(); }

    _render() {
      this.innerHTML = `
        <footer class="site-footer">
          <div class="footer-space" aria-hidden="true"></div>
          <div class="bar-footer">
            <span>All Rights Reserved  ©2024-2026</span>
            <a href="https://on.soundcloud.com/zjIPXXSSaNaWag25Ld" class="link-soundcloud" target="_blank" rel="noopener" aria-label="now playing: listen to my set on SoundCloud (opens in a new tab)">now playing <span aria-hidden="true">▶</span></a>
          </div>
        </footer>`;
      SiteFooter.mountSpace(this.querySelector('.footer-space'));
    }

    // Monta el arte animado; si footer-space.js aún no está en la página, lo carga una vez
    static mountSpace(el) {
      if (window.FooterSpace) return window.FooterSpace.mount(el);
      if (!document.querySelector('script[data-footer-space]')) {
        const src = (document.currentScript && document.currentScript.src) ||
          [...document.scripts].map(s => s.src).find(s => s.includes('site-footer.js')) || '';
        const s = document.createElement('script');
        s.src = src.replace('site-footer.js', 'footer-space.js') || 'js/components/footer-space.js';
        s.dataset.footerSpace = '';
        document.head.appendChild(s);   // al cargar, monta todos los .footer-space
      }
    }
  }

  customElements.define('site-footer', SiteFooter);

})();
