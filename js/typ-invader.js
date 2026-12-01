(function () {

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Pixel invader (Figma: _invader-walk) ───────────────────────
  // 11 columns on a 19px pitch. b = blue tile · p = purple tile ·
  // E = eye (white + pupil, spans 2 columns) · . = empty
  var BODY = [
    '...bb.bb...',
    '..bbbbpbb..',
    '.bEbbbEb.',   // each E takes two columns → 11 wide
    'bbbpbbbbpbb',
    'b.bbpbbbb.b',
    '..b.b.b.b..', // tentacle row
  ];
  // The two bottom rows change on every frame of the walk cycle.
  var LEGS = [
    ['.p..b.p..b.', '.b.......b.'], // frame 1
    ['pp..b..p.b.', 'b.....b..b.'], // frame 2 (body bobs down)
    ['.p..b.p..b.', '.b.......b.'], // frame 3
    ['.p.b..p..bb', '.b..b.....b'], // frame 4 (body bobs down)
  ];

  function tileClass(c) {
    return c === '.' ? '' : 'typ-tile' + (c === 'p' ? ' is-purple' : '');
  }

  function build(grid) {
    BODY.forEach(function (row, r) {
      var part = r === BODY.length - 1 ? ' typ-tentacle' : ' typ-body';
      [].forEach.call(row, function (c) {
        var el = document.createElement('div');
        if (c === 'E') {
          el.className = 'typ-eye' + part;
          el.innerHTML = '<span class="typ-pupil"></span>';
        } else {
          el.className = (tileClass(c) + part).trim();
        }
        grid.appendChild(el);
      });
    });

    var legs = [];
    for (var i = 0; i < 22; i++) {
      var el = document.createElement('div');
      grid.appendChild(el);
      legs.push(el);
    }
    return legs;
  }

  function setFrame(grid, legs, f) {
    var rows = LEGS[f][0] + LEGS[f][1];
    legs.forEach(function (el, i) { el.className = tileClass(rows[i]); });
    grid.classList.toggle('is-down', f % 2 === 1);
  }

  function walk(grid, legs) {
    var f = 0;
    setInterval(function () {
      f = (f + 1) % LEGS.length;
      setFrame(grid, legs, f);
    }, 240);
  }

  // ── Eyes ───────────────────────────────────────────────────────
  // Follow the cursor left/right; when it's idle (or on touch), glance around.
  function initEyes(grid) {
    var lookingLeft = false;
    var idleTimer = null;
    var glanceTimer = null;

    function look(left) {
      if (left === lookingLeft) return;
      lookingLeft = left;
      grid.classList.toggle('look-left', left);
    }

    function glance() {
      look(!lookingLeft);
      glanceTimer = setTimeout(glance, 1200 + Math.random() * 1800);
    }

    function startIdle() {
      clearTimeout(glanceTimer);
      glanceTimer = setTimeout(glance, 1200);
    }

    document.addEventListener('mousemove', function (e) {
      clearTimeout(glanceTimer);
      var r = grid.getBoundingClientRect();
      look(e.clientX < r.left + r.width / 2);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(startIdle, 2000);
    });

    startIdle();
  }

  // ── Sky: pixel stars + random falling comets ───────────────────
  // Stars from the Figma frame (1440×928): [x, y, size, rgba]
  var W = 'rgba(255,255,255,', P = 'rgba(139,92,246,', B = 'rgba(124,184,255,';
  var STARS = [
    [1317,260,3,W+'.56)'],[909,735,3,W+'.39)'],[998,48,3,P+'.43)'],[1155,111,5,B+'.66)'],
    [480,753,3,W+'.28)'],[613,265,3,P+'.48)'],[1255,53,3,W+'.48)'],[603,174,3,P+'.23)'],
    [580,255,3,B+'.41)'],[1234,572,3,B+'.46)'],[985,846,3,B+'.55)'],[839,316,3,W+'.4)'],
    [1255,100,3,P+'.24)'],[220,70,3,P+'.31)'],[206,411,3,B+'.27)'],[1265,802,5,P+'.65)'],
    [394,9,3,W+'.24)'],[882,208,3,P+'.44)'],[340,794,3,W+'.39)'],[169,440,5,W+'.66)'],
    [1319,19,3,P+'.29)'],[807,47,3,P+'.55)'],[712,29,3,W+'.66)'],[984,804,3,W+'.64)'],
    [1420,859,5,P+'.41)'],[1041,794,3,B+'.32)'],[1268,503,3,B+'.51)'],[1409,895,3,B+'.64)'],
    [285,581,5,W+'.45)'],[1103,851,3,B+'.29)'],[238,596,3,B+'.48)'],[1083,326,3,P+'.21)'],
    [775,182,3,P+'.35)'],[943,386,3,W+'.59)'],[1309,819,5,P+'.68)'],[1090,541,3,P+'.65)'],
    [194,72,3,W+'.24)'],[865,851,3,W+'.27)'],[965,219,3,B+'.7)']
  ];

  // Comet (Figma: _pixel-comet) on a 10px step: [col, row, color]. Head is
  // bottom-left, the trail fades up and to the right.
  var COMET = [
    [8,0,'rgba(139,92,246,.08)'],[7,1,'rgba(139,92,246,.11)'],[6,2,'rgba(115,92,243,.22)'],
    [5,3,'rgba(139,92,246,.34)'],[4,4,'rgba(91,91,240,.45)'],[3,5,'rgba(139,92,246,.56)'],
    [4,5,'rgba(99,114,244,.31)'],[2,6,'rgba(35,85,244,.68)'],[3,6,'rgba(35,85,244,.37)'],
    [1,7,'#2355f4'],[2,7,'rgba(35,85,244,.43)'],[0,8,'#fff']
  ];

  function initSky(sky) {
    STARS.forEach(function (s, i) {
      var el = document.createElement('i');
      el.className = 'typ-star' + (i % 4 === 0 ? ' is-twinkle' : '');
      el.style.cssText = 'left:' + (s[0] / 14.4) + '%;top:' + (s[1] / 9.28) + '%;width:' + s[2] +
        'px;height:' + s[2] + 'px;background:' + s[3] + ';animation-delay:' + (-Math.random() * 4).toFixed(2) + 's';
      sky.appendChild(el);
    });

    if (REDUCED || !sky.animate) return;

    function comet() {
      var scale = 0.45 + Math.random() * 0.8;            // 0.45×–1.25× the Figma comet
      var step = 10 * scale, size = 8 * scale;
      var el = document.createElement('div');
      el.className = 'typ-comet';
      el.style.width = (8 * step + size) + 'px';
      el.style.height = (8 * step + size) + 'px';
      COMET.forEach(function (p) {
        var px = document.createElement('i');
        px.style.cssText = 'left:' + p[0] * step + 'px;top:' + p[1] * step + 'px;width:' + size +
          'px;height:' + size + 'px;border-radius:' + size / 4 + 'px;background:' + p[2];
        el.appendChild(px);
      });

      var w = sky.clientWidth, h = sky.clientHeight;
      var x = w * (0.15 + Math.random() * 0.95);         // start anywhere across the top/right
      var y = -100 + Math.random() * h * 0.45;
      var dist = 380 + Math.random() * 520;              // falls down-left at 45°
      var dur = 1100 + Math.random() * 1300;
      var alpha = 0.5 + Math.random() * 0.4;
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      sky.appendChild(el);

      el.animate([
        { transform: 'translate(0, 0)', opacity: 0 },
        { opacity: alpha, offset: 0.15 },
        { opacity: alpha, offset: 0.75 },
        { transform: 'translate(' + -dist + 'px, ' + dist + 'px)', opacity: 0 }
      ], { duration: dur, easing: 'cubic-bezier(0.3, 0, 0.7, 1)' }).onfinish = function () {
        el.remove();
      };
    }

    function loop() {
      if (!document.hidden) {
        comet();
        if (Math.random() < 0.25) setTimeout(comet, 250 + Math.random() * 400); // the odd pair
      }
      setTimeout(loop, 1200 + Math.random() * 2800);
    }
    setTimeout(loop, 900);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var sky = document.querySelector('.typ-sky');
    if (sky) initSky(sky);

    var grid = document.querySelector('.typ-invader');
    if (!grid) return;
    var legs = build(grid);
    setFrame(grid, legs, 0);
    if (!REDUCED) {
      walk(grid, legs);
      initEyes(grid);
    }
  });

}());
