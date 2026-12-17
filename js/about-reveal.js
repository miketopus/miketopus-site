/* About: los bloques aparecen en cascada al cargar y al hacer scroll.
   Cada lote que entra junto en pantalla se escalona en orden del documento. */
(function () {
  var SELECTOR = [
    '.ab-meta-cell', '.ab-name-word', '.ab-invader', '.ab-role',
    '.ab-mosaic-col > *',
    '.ab-statement .ab-label', '.ab-statement .ab-display', '.ab-paragraphs > *',
    '.ab-tattoo-img', '.ab-ws-logo', '.ab-tattoo-word', '.ab-tattoo-studio', '.ab-tattoo-soon', '.ab-ws-ring',
    '.ab-disciplines > h2', '.ab-disciplines > .ab-label', '.ab-row',
    '.ab-now > .ab-label', '.ab-now-cells > *',
    '.ab-clients > .ab-label', '.ab-clients-intro', '.ab-clients-list',
    '.ab-lens-titles > .ab-label', '.ab-lens-title > *', '.ab-lens-link', '.ab-slot',
    '.ab-xp .ab-label', '.ab-job', '.ab-tool-list > li',
    '.ab-contact > .ab-label', '.ab-email', '.ab-socials > *'
  ].join(',');

  var STEP = 70;      // ms entre elementos del mismo lote
  var MAX_DELAY = 700;

  var root = document.documentElement;
  if (!root.classList.contains('ab-js')) return;

  var items = Array.prototype.slice.call(document.querySelectorAll(SELECTOR));
  items.forEach(function (el) { el.classList.add('ab-reveal'); });

  // Con "reducir movimiento" (Windows: Efectos de animación apagados) la cascada
  // sigue, pero solo como fundido: el CSS quita el desplazamiento y el blur.
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    var batch = entries
      .filter(function (e) { return e.isIntersecting; })
      .map(function (e) { return e.target; })
      .sort(function (a, b) { return items.indexOf(a) - items.indexOf(b); });

    batch.forEach(function (el, i) {
      var fixed = el.getAttribute('data-reveal-delay');
      el.style.transitionDelay = (fixed !== null ? +fixed : Math.min(i * STEP, MAX_DELAY)) + 'ms';
      el.classList.add('is-in');
      io.unobserve(el);
      el.addEventListener('transitionend', function clear() {
        el.style.transitionDelay = '';
        el.removeEventListener('transitionend', clear);
      });
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  // Elementos con data-reveal-delay (fotos del mosaico): arrancan desplazados muy abajo,
  // así que se disparan juntos cuando su sección entra en pantalla, cada uno con su retraso.
  var groups = new Map();
  items.forEach(function (el) {
    if (!el.hasAttribute('data-reveal-delay')) { io.observe(el); return; }
    var sec = el.closest('section') || el.parentElement;
    if (!groups.has(sec)) groups.set(sec, []);
    groups.get(sec).push(el);
  });
  var gio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      groups.get(e.target).forEach(function (el) {
        el.style.transitionDelay = el.getAttribute('data-reveal-delay') + 'ms';
        el.classList.add('is-in');
      });
      gio.unobserve(e.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
  groups.forEach(function (_, sec) { gio.observe(sec); });
})();

/* Anillo "wall space" del banner: gira con el scroll.
   El ángulo sale de la posición del anillo en pantalla, así que
   al bajar gira en un sentido y al subir regresa. */
(function () {
  var ring = document.querySelector('.ab-ws-ring');
  if (!ring) return;   // gira en su sitio y solo con el scroll: se deja también con movimiento reducido

  var DEG_PER_PX = 0.12;   // grados por píxel de scroll
  var queued = false, visible = false;

  function update() {
    queued = false;
    var top = ring.getBoundingClientRect().top;
    ring.style.rotate = (-top * DEG_PER_PX).toFixed(2) + 'deg';
  }
  function onScroll() {
    if (visible && !queued) { queued = true; requestAnimationFrame(update); }
  }

  new IntersectionObserver(function (e) {
    visible = e[0].isIntersecting;
    if (visible) update();
  }, { rootMargin: '200px 0px' }).observe(ring);

  addEventListener('scroll', onScroll, { passive: true });
  update();
})();

/* Parallax del mosaico: cada foto se mueve a su propia velocidad
   (data-parallax). Positivo: se mueve más rápido que el scroll;
   negativo: más lento. Pueden montarse entre sí. Usa `transform`, que se
   suma al `translate` de la entrada en cascada sin pisarlo. */
(function () {
  var els = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  // El parallax sí se apaga con "reducir movimiento": es el efecto que más marea.
  if (!els.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var wide = window.matchMedia('(min-width: 901px)');   // apiladas en móvil: sin parallax
  var queued = false, pos = [];

  // posición de layout (sin transforms ni translate de la cascada)
  function measure() {
    pos = els.map(function (el) {
      var top = 0, n = el;
      while (n) { top += n.offsetTop; n = n.offsetParent; }
      return { top: top, h: el.offsetHeight };
    });
  }
  function update() {
    queued = false;
    var mid = scrollY + innerHeight / 2;
    els.forEach(function (el, i) {
      if (!wide.matches) { el.style.transform = ''; return; }
      var y = (pos[i].top + pos[i].h / 2 - mid) * parseFloat(el.dataset.parallax);
      el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  measure();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () { measure(); queue(); });
  addEventListener('load', function () { measure(); queue(); });
  update();
})();
