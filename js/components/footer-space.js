/* ═══════════════════════════════════════════════════════════
   Footer space — arte animado del footer (Figma 1239:676)
   Se monta solo en cada .footer-space de la página (también en
   el que crea <site-footer>). Incluye: malla con barrido de color,
   brillos que la recorren, resplandor que respira, invaders de
   fondo que se rearman y el invader que camina.
   ─────────────────────────────────────────────────────────────
   Invader caminante
   Diseño del Figma 2438:5929, colores y tiles del Figma 2435:5678.
   Camina sobre la línea del footer, se da la vuelta en los bordes,
   a veces se detiene a mirar, parpadea y salta al hacer clic.
   ═══════════════════════════════════════════════════════════ */
(() => {
  /* ── Markup del arte (Figma 1239:676) ───────────────────────
     71 líneas verticales (+ extra para pantallas anchas) y 26
     horizontales, en el mismo orden de estilos que en Figma.     */
  const V_LINES = 'AAAAAABAABAAAAAABBBBBABBBBBBBBBBBBAABABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  const H_LINES = 'ccdeeeeeeefegegeeecgccgccg';
  const BG_INVADERS = [[-635.5, 193], [-395.5, 98], [-371.5, 289], [36.5, 193], [876.5, 297], [372.5, 337], [636.5, 193]];

  function markup(walker = true) {
    const v = [...V_LINES].map(c => `<i class="mkf-vl mkf-vl--${c.toLowerCase()}"></i>`).join('');
    const h = [...H_LINES].map(c => `<i class="mkf-hl mkf-hl--${c}"></i>`).join('');
    const inv = BG_INVADERS.map(([x, y]) =>
      `<span class="mkf-invader" data-x="${x}" data-y="${y}" style="left:calc(50% + ${x - 60.5}px);top:${y - 1}px"></span>`).join('');
    return `<div class="mkf-grid"><div class="mkf-vlines">${v}</div><div class="mkf-hlines">${h}</div></div>` +
      `<div class="mkf-effects"><div class="mkf-glow"></div><div class="mkf-glow mkf-glow--boost"></div><div class="mkf-shine"></div></div>` +
      `<div class="mkf-invaders">${inv}</div>` +
      (walker ? `<div class="mkf-walker" data-mkf-walker></div>` : '');
  }

  // Copia exacta del Figma 2438:5929 (_invader-walk naranja).
  // X tile · a tile alterno · W ojo blanco · P pupila · . vacío
  // Mira hacia la derecha; para la izquierda se espeja todo el sprite.
  // El cuerpo (filas 0-4) y los tentáculos (fila 5) son fijos; las dos
  // filas de abajo ("brazos") cambian en cada paso, con el mismo ciclo
  // de 4 pasos que el invader de la página de gracias (js/typ-invader.js).
  const TOP = [
    '...XX.XX...',
    '..XXXXaXX..',
    '.XWPXXXWPX.',
    'XXXaXXXXaXX',
    'X.XXaXXXX.X',
  ];
  // Caras alternas para el salto con la barra espaciadora: mismo contorno
  // que TOP, solo cambian ojos y boca. Cada salto muestra la siguiente.
  const FACES = [
    [ // feliz: ojos ^ ^ y sonrisa
      '...XX.XX...',
      '..XWXXaWX..',
      '.XWXWXWXWX.',
      'XXXaXXXXaXX',
      'X.XXPPPXX.X',
    ],
    [ // sorprendido: ojos abiertos y boca en "o"
      '...XX.XX...',
      '..XXXXaXX..',
      '.XWWXXXWWX.',
      'XXXaXPXXaXX',
      'X.XXaPXXX.X',
    ],
    [ // decidido: cejas y pupilas hacia adentro
      '...XX.XX...',
      '..PXXXaXP..',
      '.XWPXXXPWX.',
      'XXXaXXXXaXX',
      'X.XXaXXXX.X',
    ],
  ];
  const TENTACLES = ['..X.X.X.X..'];
  const LEGS = [
    ['.a..X.a..X.', '.X.......X.'], // paso 1: pose del Figma
    ['aa..X..a.X.', 'X.....X..X.'], // paso 2 (el cuerpo baja)
    ['.a..X.a..X.', '.X.......X.'], // paso 3
    ['.a.X..a..XX', '.X..X.....X'], // paso 4 (el cuerpo baja)
  ];

  const STEP = 11.22;
  const CLASS = { X: '', a: ' mkf-tile--alt', W: ' mkf-tile--eye', P: ' mkf-tile--pupil' };

  function tiles(rows, y0) {
    let html = '';
    rows.forEach((row, r) => {
      [...row].forEach((c, x) => {
        if (c === '.') return;
        // posición en pasos de --mkf-step: el mismo sprite sirve a cualquier tamaño (footer, hero del about)
        html += `<i class="mkf-tile${CLASS[c]}" style="left:calc(var(--mkf-step, ${STEP}px) * ${x});top:calc(var(--mkf-step, ${STEP}px) * ${y0 + r})"></i>`;
      });
    });
    return html;
  }

  function build(el) {
    el.innerHTML =
      `<div class="mkf-walker__flip"><div class="mkf-walker__body">` +
      `<div class="mkf-walker__top">${tiles(TOP, 0)}</div>` +
      `<div class="mkf-walker__tentacles">${tiles(TENTACLES, 5)}</div>` +
      LEGS.map((rows, f) => `<div class="mkf-walker__legs" data-f="${f}">${tiles(rows, 6)}</div>`).join('') +
      `</div></div>`;
    el.dataset.frame = '0';
    el.dataset.dir = '1';
    el.dataset.face = '0';
  }

  // area: el contenedor por el que camina (por defecto, el footer).
  // keys: si la barra espaciadora lo hace saltar (solo el del footer).
  function init(el, area, opts) {
    build(el);
    const footer = area || el.closest('.footer-space');
    const keys = !opts || opts.keys !== false;

    const SPEED = 42;          // px por segundo
    const FRAME_MS = 240;      // un paso del ciclo (igual que typ-invader.js)
    const MARGIN = opts && opts.margin != null ? opts.margin : 24;
    let x = 0, dir = 1, frame = 0, frameT = 0, last = 0;
    let pauseUntil = 0, nextPause = 0, running = false, raf = 0;

    const bounds = () => {
      const w = footer.clientWidth, s = el.offsetWidth;
      return [MARGIN, Math.max(MARGIN, w - s - MARGIN)];
    };
    const place = () => { el.style.transform = `translate3d(${Math.round(x * 2) / 2}px,0,0)`; };
    const setDir = d => { dir = d; el.dataset.dir = String(d); };
    const schedulePause = now => { nextPause = now + 4000 + Math.random() * 7000; };

    // posición inicial: centro
    const [lo0, hi0] = bounds();
    x = (lo0 + hi0) / 2;
    place();


    function tick(now) {
      if (!last) { last = now; schedulePause(now); }
      const dt = Math.min(64, now - last); last = now;
      const [lo, hi] = bounds();

      if (now < pauseUntil) {
        // quieto mirando: frame 0
        if (frame !== 0) { frame = 0; el.dataset.frame = '0'; }
      } else {
        if (now > nextPause) {
          // se detiene, mira atrás y vuelve a mirar al frente
          pauseUntil = now + 900 + Math.random() * 900;
          setTimeout(() => setDir(-dir), 350);
          setTimeout(() => setDir(-dir), 750);
          schedulePause(now);
        }
        x += dir * SPEED * dt / 1000;
        if (x >= hi) { x = hi; setDir(-1); }
        if (x <= lo) { x = lo; setDir(1); }
        frameT += dt;
        if (frameT >= FRAME_MS) { frameT = 0; frame = (frame + 1) % LEGS.length; el.dataset.frame = String(frame); }
        place();
      }
      raf = requestAnimationFrame(tick);
    }

    const start = () => { if (!running) { running = true; last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    // solo anima cuando el footer está en pantalla
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(footer);

    // parpadeo
    (function blink() {
      setTimeout(() => {
        if (el.dataset.face === '0') el.classList.add('is-blink'); // con otra cara no parpadea (pintaría la boca)
        setTimeout(() => { el.classList.remove('is-blink'); blink(); }, 130);
      }, 2200 + Math.random() * 3800);
    })();

    // salto: con clic sobre el invader, o con la barra espaciadora (que
    // además le cambia la cara; vuelve a la normal un rato después de caer)
    let face = 0, faceT = 0;
    // Cambia la cara reemplazando los cuadritos del cuerpo (más confiable que
    // mostrar/ocultar capas: Firefox no siempre repinta eso durante el salto)
    const top = el.querySelector('.mkf-walker__top');
    const setFace = f => {
      el.dataset.face = String(f);
      if (f) el.classList.remove('is-blink');
      top.innerHTML = tiles(f ? FACES[f - 1] : TOP, 0);
    };
    const jump = () => { el.classList.remove('is-jump'); void el.offsetWidth; el.classList.add('is-jump'); };
    el.addEventListener('click', jump);

    // Atajo secreto: 3 toques seguidos (en menos de 1.2 s) al invader llevan a
    // la página de data-secret-href (en el coming soon: el sitio normal)
    const secret = footer.dataset.secretHref;
    if (secret) {
      let taps = [];
      el.addEventListener('click', () => {
        const now = performance.now();
        taps = taps.filter(t => now - t < 1200);
        taps.push(now);
        if (taps.length >= 3) {
          taps = [];
          setFace(1);                                   // cara feliz antes de irse
          setTimeout(() => { location.href = secret; }, 350);
        }
      });
    }
    el.addEventListener('animationend', () => el.classList.remove('is-jump'));

    if (keys) addEventListener('keydown', e => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t.closest && t.closest('input, textarea, select, button, a, [contenteditable]')) return; // no robarle el espacio al form
      const fr = footer.getBoundingClientRect();  // footer fuera de pantalla: el espacio sigue haciendo scroll
      if (fr.bottom <= 0 || fr.top >= innerHeight) return;
      e.preventDefault();
      face = face % FACES.length + 1;
      setFace(face);
      clearTimeout(faceT);
      faceT = setTimeout(() => setFace(0), 1400);
      jump();
    });

    addEventListener('resize', () => { const [lo, hi] = bounds(); x = Math.min(Math.max(x, lo), hi); place(); });
  }

  /* ── Brillos que recorren la malla ─────────────────────────
     Cada pulso nace en un cruce al azar, viaja por las líneas
     (horizontal o vertical), puede girar en los cruces y al
     llegar a su punto B se apaga recogiendo su estela.        */
  function initSparks(footer) {
    const grid = footer.querySelector('.mkf-grid');
    if (!grid) return;
    const cv = document.createElement('canvas');
    cv.className = 'mkf-sparks';
    grid.appendChild(cv);
    const ctx = cv.getContext('2d');

    const CELL = 24;            // paso de la malla (igual que las líneas)
    const MAX = 10;              // pulsos simultáneos
    const HEAD = '21,0,185';    // #1500B9 — cabeza del brillo (antes #B6FBFF/blanco)
    const MID = '102,77,255';   // #664DFF
    const TAIL = '71,43,239';   // #472BEF
    let W = 0, H = 0, dpr = 1, pulses = [], nextSpawn = 0, last = 0, raf = 0, running = false;

    const R = (a, b) => a + Math.random() * (b - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];

    function resize() {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = footer.clientWidth; H = footer.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
    }

    function spawn() {
      const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
      const x = Math.floor(R(1, cols)) * CELL, y = Math.floor(R(1, rows)) * CELL;
      const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      pulses.push({
        x, y, dx, dy,
        speed: R(140, 320),                 // px/s
        tail: R(70, 180),                   // largo de la estela
        cells: Math.floor(R(4, 16)),        // cuántos cruces recorre hasta B
        turn: R(0.1, 0.4),                  // probabilidad de girar en un cruce
        width: R(1.2, 2),
        acc: 0, age: 0, dying: false,
        trail: [[x, y]],
      });
    }

    function step(p, dt) {
      p.age += dt;
      if (p.dying) { p.tail -= p.speed * dt * 1.4; return; }
      let move = p.speed * dt;
      while (move > 0) {
        const toCross = CELL - p.acc;
        const m = Math.min(move, toCross);
        p.x += p.dx * m; p.y += p.dy * m; p.acc += m; move -= m;
        if (p.acc >= CELL) {                 // llegó a un cruce
          p.acc = 0;
          p.trail.push([p.x, p.y]);          // esquina exacta
          if (--p.cells <= 0) { p.dying = true; break; }
          if (Math.random() < p.turn) { const s = Math.random() < .5 ? 1 : -1; [p.dx, p.dy] = [-p.dy * s, p.dx * s]; }
          if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) { p.dying = true; break; }
        }
      }
      p.trail.push([p.x, p.y]);
    }

    function trim(p) {                       // recorta la estela a su largo
      let len = 0;
      for (let i = p.trail.length - 1; i > 0; i--) {
        const [ax, ay] = p.trail[i], [bx, by] = p.trail[i - 1];
        const seg = Math.abs(ax - bx) + Math.abs(ay - by);
        if (len + seg > p.tail) {
          const k = (p.tail - len) / (seg || 1);
          p.trail[i - 1] = [ax + (bx - ax) * k, ay + (by - ay) * k];
          p.trail.splice(0, i - 1);
          return;
        }
        len += seg;
      }
    }

    function draw(p) {
      const n = p.trail.length;
      if (n < 2 || p.tail <= 0) return;
      const fadeIn = Math.min(1, p.age / 0.25);
      const fade = p.dying ? Math.max(0, p.tail / 180) : 1;
      const a = fadeIn * Math.min(1, fade + .35);
      ctx.lineCap = 'round';
      for (let i = 1; i < n; i++) {
        const t = i / (n - 1);               // 0 = cola, 1 = cabeza
        const col = t > .75 ? HEAD : t > .35 ? MID : TAIL;
        ctx.strokeStyle = `rgba(${col},${(Math.pow(t, 1.4) * a).toFixed(3)})`;
        ctx.lineWidth = p.width * (0.6 + t * 0.6);
        ctx.beginPath();
        ctx.moveTo(p.trail[i - 1][0] + .5, p.trail[i - 1][1] + .5);
        ctx.lineTo(p.trail[i][0] + .5, p.trail[i][1] + .5);
        ctx.stroke();
      }
      // cabeza luminosa
      const [hx, hy] = p.trail[n - 1];
      const g = ctx.createRadialGradient(hx + .5, hy + .5, 0, hx + .5, hy + .5, 9);
      g.addColorStop(0, `rgba(${HEAD},${(.9 * a * fade).toFixed(3)})`);
      g.addColorStop(.3, `rgba(${HEAD},${(.55 * a * fade).toFixed(3)})`);
      g.addColorStop(1, `rgba(${MID},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(hx + .5, hy + .5, 9, 0, Math.PI * 2); ctx.fill();
    }

    function tick(now) {
      if (!last) last = now;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (now > nextSpawn && pulses.length < MAX) { spawn(); nextSpawn = now + R(180, 700); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      pulses = pulses.filter(p => { step(p, dt); trim(p); draw(p); return p.tail > 0; });
      raf = requestAnimationFrame(tick);
    }

    const start = () => { if (!running) { running = true; last = 0; raf = requestAnimationFrame(tick); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    resize();
    addEventListener('resize', resize);
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(footer);
  }

  /* ── Invaders de fondo ─────────────────────────────────────
     Igual que en Figma: cuadros de 23px (celda de 24px) unidos,
     relleno lineal, trazo radial de 1px por fuera, 40 % y Color dodge.
     Cada invader se ancla a la malla para que cada cuadro caiga
     exacto en una celda, en cualquier ancho de pantalla. De vez en
     cuando se desarma por pedazos y se vuelve a armar en otra celda. */
  const BG_SHAPE = [
    '.XXX.',
    'XXXXX',
    'X.X.X',
    '.XXX.',
    'XX.XX',
  ];
  const GRID = 24;

  // Cada cuadro va en su propio grupo para poder armarlo/desarmarlo por pedazos.
  // Los degradados son del conjunto (userSpace), así se ve igual que la forma unida.
  function bgInvaderSVG(id) {
    const sq = (x, y, s) => `M${x + s} ${y + s}H${x}V${y}H${x + s}Z`;
    let all = '', cells = '';
    BG_SHAPE.forEach((row, r) => [...row].forEach((c, k) => {
      if (c !== 'X') return;
      const d = sq(1 + k * GRID, 1 + r * GRID, GRID - 1);
      all += d;
      cells += `<g class="mkf-cell"><path d="${d}" fill="url(#${id}-f)"/><path d="${d}" stroke="url(#${id}-s)" stroke-width="2" mask="url(#${id}-m)"/></g>`;
    }));
    return `<svg width="121" height="121" viewBox="0 0 121 121" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="${id}-f" x1="24.5" y1="25" x2="24.5" y2="96" gradientUnits="userSpaceOnUse"><stop stop-color="#835EED" stop-opacity="0.5"/><stop offset="1" stop-color="#272C42"/></linearGradient>
<radialGradient id="${id}-s" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(29 66) rotate(142.206) scale(31.004 20.5238)"><stop stop-color="#B6FBFF"/><stop offset="1" stop-color="#835EED" stop-opacity="0.6"/></radialGradient>
<mask id="${id}-m" maskUnits="userSpaceOnUse" x="-2" y="-2" width="125" height="125"><rect x="-2" y="-2" width="125" height="125" fill="white"/><path d="${all}" fill="black"/></mask>
</defs>
${cells}
</svg>`;
  }

  function initBgInvaders(footer) {
    const items = [...footer.querySelectorAll('.mkf-invader[data-x]')];
    const R = (a, b) => a + Math.random() * (b - a);
    const SIZE = 5;                       // 5×5 celdas
    // Franja vertical donde aparecen (filas 2–14 en el Figma de 585px). En
    // footers más bajos (iPad, móvil) se acorta para que quepan enteros.
    const cols = () => Math.floor(footer.clientWidth / GRID);
    const rowMax = () => Math.max(0, Math.min(14, Math.floor(footer.clientHeight / GRID) - SIZE));
    const rowMin = () => Math.min(2, rowMax());
    const colMax = () => Math.max(0, cols() - SIZE);

    const state = items.map((el, i) => {
      el.innerHTML = bgInvaderSVG(`mkf-inv${i}`);
      const cx = footer.clientWidth / 2;
      return {
        el,
        cells: [...el.querySelectorAll('.mkf-cell')],
        col: Math.round((cx + parseFloat(el.dataset.x) - 60.5) / GRID),
        row: Math.round((parseFloat(el.dataset.y) - 1) / GRID),
        on: true,
      };
    });
    const active = () => state.filter(s => s.on);

    const place = s => { s.el.style.left = s.col * GRID + 'px'; s.el.style.top = s.row * GRID + 'px'; };
    const fits = s => s.col >= 0 && s.col <= colMax() && s.row >= rowMin() && s.row <= rowMax();
    const clash = (s, col, row) => active().some(o => o !== s &&
      Math.abs(o.col - col) < SIZE + 1 && Math.abs(o.row - row) < SIZE + 1);

    // Los que caen fuera del footer (pantallas angostas o bajas) buscan una
    // celda libre adentro; si no hay espacio para todos, los que sobran se ocultan.
    function layout() {
      state.forEach(s => {
        s.on = true;
        if (!fits(s) || clash(s, s.col, s.row)) {
          const spot = freeSpot(s);
          if (spot) { s.col = spot.col; s.row = spot.row; } else s.on = false;
        }
        s.el.style.display = s.on ? '' : 'none';
        place(s);
      });
    }

    // celda libre: dentro del footer y sin pisar a otro invader (1 celda de aire)
    function freeSpot(self) {
      for (let t = 0; t < 40; t++) {
        const col = Math.floor(R(0, colMax() + 1));
        const row = Math.floor(R(rowMin(), rowMax() + 1));
        if (!clash(self, col, row)) return { col, row };
      }
      return null;
    }

    layout();
    let resizeT = 0;
    addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(layout, 150); });

    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    // aparece/desaparece cuadro por cuadro en orden aleatorio
    function pieces(s, on) {
      const order = shuffle([...s.cells]);
      const span = R(500, 900);
      order.forEach((c, i) => setTimeout(() => c.classList.toggle('is-off', !on), (i / order.length) * span + R(0, 60)));
      return span + 300;
    }

    function cycle(s) {
      setTimeout(() => {
        if (!s.on) return cycle(s);                         // oculto: no cabe en este footer
        const out = pieces(s, false);                       // se desarma
        setTimeout(() => {
          const spot = freeSpot(s);
          if (spot) { s.col = spot.col; s.row = spot.row; place(s); }
          setTimeout(() => { pieces(s, true); cycle(s); }, R(250, 900));  // se arma en el nuevo lugar
        }, out);
      }, R(3500, 9000));                                    // tiempo visible
    }

    state.forEach((s, i) => setTimeout(() => cycle(s), i * R(600, 1400)));
  }

  /* Barrido de color en las líneas: ritmo, momento y sentido al azar */
  function initSheen(footer) {
    const R = (a, b) => a + Math.random() * (b - a);
    footer.querySelectorAll('.mkf-vl, .mkf-hl').forEach(line => {
      const d = R(5, 16);
      line.style.setProperty('--sheen-d', d.toFixed(2) + 's');
      line.style.setProperty('--sheen-delay', (-R(0, d)).toFixed(2) + 's');
      line.style.setProperty('--sheen-dir', Math.random() < .5 ? 'normal' : 'reverse');
    });
  }

  function mount(space) {
    if (!space || space.dataset.mkfMounted) return;
    space.dataset.mkfMounted = '1';
    space.innerHTML = markup(space.dataset.walker !== 'off'); // data-walker="off": sin invader caminante
    initBgInvaders(space);
    initSheen(space);
    initSparks(space);
    space.querySelectorAll('[data-mkf-walker]').forEach(init);
  }
  const mountAll = () => document.querySelectorAll('.footer-space').forEach(mount);

  /* ── Invader que camina en su sitio ──────────────────────────
     El mismo sprite del footer, sin desplazarse: solo da pasos,
     parpadea y salta con clic. Lo usa el hero del about (Figma
     2507:6115, interacción "after delay → change to" entre pasos).
     Monta cualquier [data-invader-idle]. */
  function idle(el) {
    if (el.dataset.mkfIdle) return;
    el.dataset.mkfIdle = '1';
    build(el);
    let frame = 0, timer = 0;
    const step = () => { frame = (frame + 1) % LEGS.length; el.dataset.frame = String(frame); };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      new IntersectionObserver(([e]) => {
        clearInterval(timer);
        if (e.isIntersecting) timer = setInterval(step, 240);
      }).observe(el);
    }
    (function blink() {
      setTimeout(() => {
        el.classList.add('is-blink');
        setTimeout(() => { el.classList.remove('is-blink'); blink(); }, 130);
      }, 2200 + Math.random() * 3800);
    })();
    el.addEventListener('click', () => { el.classList.remove('is-jump'); void el.offsetWidth; el.classList.add('is-jump'); });
    el.addEventListener('animationend', () => el.classList.remove('is-jump'));
  }
  const idleAll = () => document.querySelectorAll('[data-invader-idle]').forEach(idle);

  /* ── Invader que cruza su contenedor ─────────────────────────
     Igual al del footer, pero camina dentro del elemento que diga
     data-invader-walk (un selector; por defecto, su padre). Lo usa
     el hero del about. El salto es solo con clic. */
  function walk(el) {
    if (el.dataset.mkfWalk) return;
    el.dataset.mkfWalk = '1';
    const sel = el.dataset.invaderWalk;
    const area = (sel && el.closest(sel)) || el.parentElement;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { idle(el); return; }
    init(el, area, { keys: false, margin: 0 });
  }
  const walkAll = () => document.querySelectorAll('[data-invader-walk]').forEach(walk);

  // <site-footer> puede renderizarse antes o después: se expone mount() y se monta todo al cargar
  window.FooterSpace = { mount, mountAll, idle, walk };
  const boot = () => { mountAll(); idleAll(); walkAll(); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
