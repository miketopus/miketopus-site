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

  // ── Sky: pixel stars ────────────────────────────────────────────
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


  function initSky(sky) {
    STARS.forEach(function (s, i) {
      var el = document.createElement('i');
      el.className = 'typ-star' + (i % 4 === 0 ? ' is-twinkle' : '');
      el.style.cssText = 'left:' + (s[0] / 14.4) + '%;top:' + (s[1] / 9.28) + '%;width:' + s[2] +
        'px;height:' + s[2] + 'px;background:' + s[3] + ';animation-delay:' + (-Math.random() * 4).toFixed(2) + 's';
      sky.appendChild(el);
    });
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
