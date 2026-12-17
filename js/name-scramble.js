/* Efecto "hacker" en el nombre del about (idea de Hyperplexed):
   las letras cambian al azar y se van fijando de izquierda a derecha.
   Corre una vez al cargar y otra cada vez que pasas el mouse encima
   (o lo tocas en el celular).
   Opciones por atributo:
   · data-scramble-on=".selector" → escucha el hover/foco en ese ancestro (ej. la marca entera
     en [04], porque el texto vive dentro de la píldora que aparece al pasar el mouse).
   · data-scramble-intro="off"   → sin pasada de entrada al cargar.
   Cada letra va en una caja con el ancho de la letra original (en em,
   así escala con el texto), para que la palabra no se mueva mientras cambia. */
(function () {
  var UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var LOWER = 'abcdefghijklmnopqrstuvwxyz';
  var TICK = 30;          // ms entre cambios
  var PER_LETTER = 3;     // cambios antes de fijar cada letra

  function setup(el) {
    var word = el.textContent.trim();
    el.textContent = '';
    var spans = word.split('').map(function (ch) {
      var s = document.createElement('span');
      s.textContent = ch;
      el.appendChild(s);
      return s;
    });

    // Fija el ancho de cada caja al de su letra original
    function lock() {
      var size = parseFloat(getComputedStyle(el).fontSize) || 1;
      spans.forEach(function (s) { s.style.width = ''; });
      // Si un ancestro está escalado (la píldora oculta va a scale .6), corrige la medida
      var scale = el.offsetHeight ? el.getBoundingClientRect().height / el.offsetHeight : 1;
      var widths = spans.map(function (s) { return s.getBoundingClientRect().width / scale / size; });
      spans.forEach(function (s, i) { s.style.width = widths[i].toFixed(4) + 'em'; });
    }

    var timer = null;
    function run() {
      if (timer) return;              // deja terminar la pasada en curso
      var step = 0;
      timer = setInterval(function () {
        spans.forEach(function (s, i) {
          var ch = word[i];
          if (i < step / PER_LETTER) { s.textContent = ch; return; }
          var set = ch === ch.toUpperCase() ? UPPER : LOWER;
          s.textContent = set[Math.floor(Math.random() * set.length)];
        });
        if (step >= word.length * PER_LETTER) { clearInterval(timer); timer = null; }
        step++;
      }, TICK);
    }

    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      lock();
      if (el.dataset.scrambleIntro !== 'off') setTimeout(run, 300);   // pasada de entrada, junto con la cascada
    });
    var host = (el.dataset.scrambleOn && el.closest(el.dataset.scrambleOn)) || el;
    host.addEventListener('mouseenter', run);
    host.addEventListener('focus', run);
    host.addEventListener('touchstart', run, { passive: true });
  }

  document.querySelectorAll('[data-scramble]').forEach(setup);
})();
