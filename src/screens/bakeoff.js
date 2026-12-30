/* The Pixar 3D bake-off (30 December 2026), a test for Steve: ?try=pixar-bakeoff. Narli and Mosli as they were ("Før") next to the
   new Pixar pictures ("Efter"), on the same rock in the same light of day, moved by the same buttons in the same frame. The third
   page lets the two new ones fight. The pill at the top right measures how smoothly this device draws it.
   Only in the test build (TEST_ONLY in publish.py) and on this Mac (index.html loads it for this one link). Nothing is saved.
   "Før" in 3D wears the light the battle gives it today. "Efter" wears the same light at SOFT strength, or none at all.
   Every creature is one window.Living with a WebGL context of its own: never more than two at a time, and the old ones are
   given back before new ones are made (free). */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;

  var SOFT = 0.16;                    // the new pictures have their golden edge painted in: today's battle light (0.54) would wash it out
  var AUTO_MS = 2600, CYCLE = ['attack', 'hit', 'hop', 'happy'];
  var HURT = { color: [1, 0.78, 0.56], peak: 0.34, dur: 0.18 };   // the battle's own soft flash, and no spin when glad (creatureOpts in film.js)
  var LUNGE = 395, BOUT_MS = 1250;    // how far the attacker runs, and when the next attack may start
  var WHO = {
    narli: { rig: 'narwhal', region: 'bay', kb: 36 },
    mosli: { rig: 'pup', region: 'forest', kb: 64 }
  };
  var PICS = {
    px: function (id) { return 'assets/bakeoff/' + id + '-pixar-v1.webp'; },
    old3d: function (id) { return 'assets/bakeoff/' + id + '-before-3d.webp'; },
    now3d: function (id) { return 'assets/creatures/3d/' + id + '.webp'; },
    '2d': function (id) { return 'assets/creatures/' + id + '.webp'; }
  };
  // Where they stand. Half a screen: the left rock of the arena, 1.28 times as large, the same in both halves (art: the picture's
  // left, top and width). The fight: the two rocks where the battle itself puts them (REGIONS in film.js), 53 px lower.
  var HALF = {
    bay: { art: [-64, 0, 1638], x: 320, y: 597, size: 560 },
    forest: { art: [-64, -108, 1638], x: 320, y: 597, size: 560 }
  };
  var FULL = {
    bay: { art: [0, 0, 1280], size: 484, p: [300, 465], w: [1000, 489] },
    forest: { art: [0, 0, 1280], size: 484, p: [300, 549], w: [1000, 593] }
  };
  var TABS = [['narli', 'Narli · Koralbugten'], ['mosli', 'Mosli · Gammelskoven'], ['kamp', 'Kamp · Pixar']];
  var BEFORE = [['old3d', 'Gammel 3D'], ['now3d', 'Nuværende 3D'], ['2d', '2D']];
  var LIGHTS = [['soft', 'Lys: Blødt'], ['pure', 'Lys: Ren Pixar']];
  var PLACES = [['bay', 'Koralbugten'], ['forest', 'Gammelskoven']];
  var MOVES = [['attack', 'Angreb'], ['hit', 'Ramt'], ['hop', 'Hop'], ['happy', 'Glad']];

  var S = null;

  function el(c, p, h) { var e = G.el('div', c, h); if (p) p.appendChild(e); return e; }
  function button(p, act, cls, text, fn) {
    var b = G.el('button', cls); b.type = 'button'; b.dataset.act = act; b.textContent = text;
    G.tap(b, fn); p.appendChild(b); return b;
  }
  // a row of choices: one is on. pick(value) is called for every tap, also on the one that is on
  function choices(p, name, list, on, pick) {
    var row = el('bk-seg', p);
    list.forEach(function (o) { button(row, name + '-' + o[0], '', o[1], function () { mark(row, name + '-' + o[0]); pick(o[0]); }); });
    mark(row, name + '-' + on); return row;
  }
  function mark(row, act) { [].forEach.call(row.children, function (b) { var on = b.dataset.act === act; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function anim(e, frames, ms) { if (!G.isStill()) try { e.animate(frames, ms); } catch (x) { /* no motion */ } }

  /* ---------- one creature ---------- */
  function lightOf(a) {
    if (a.kind === 'px' && S.light === 'pure') return null;
    var l = G.Film && G.Film.lightFor ? G.Film.lightFor(a.region, a.side, a.flip) : null;
    if (a.kind === '2d') return l;
    if (G.CastLook) l = G.CastLook.light(l, a.region, a.id, a.side, a.flip, !!l);
    return a.kind === 'px' && l ? Object.assign({}, l, { strength: SOFT }) : l;
  }
  function rigOf(a) {
    var cfg = Object.assign({}, window.STARTER_RIGS[WHO[a.id].rig], { noShadow: true, noHappySpin: true, hurtFlash: HURT }), e3 = window.EYES_3D && window.EYES_3D[a.id];
    if (a.kind !== '2d') { cfg.sleepLidsOnly = true; if (e3) { cfg.eyes = e3.eyes; cfg.lash = e3.lash || cfg.lash; } }
    cfg.light = lightOf(a);
    return cfg;
  }
  // o: id, kind (PICS), region, side p or w, flip, and the spot x, y where its feet are
  function add(parent, o, size) {
    var a = Object.assign({ living: null, dead: false }, o), cfg = rigOf(a), off = cfg.offset, g = cfg.ground;
    var gx = 0.5 + (g[0] - 0.5) * cfg.size + off[0], gy = 0.5 + (g[1] - 0.5) * cfg.size + off[1]; if (a.flip) gx = 1 - gx;
    a.el = el('bk-mon', parent); a.el.dataset.id = a.id; a.el.dataset.kind = a.kind;
    a.el.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + (a.x - gx * size) + 'px;top:' + (a.y - gy * size) + 'px';
    // the shadow stays on the ground: a wide soft one, and for the one with paws a dark spot under each
    a.shade = el('bk-shade' + (cfg.hover ? ' is-float' : ''), a.el);
    a.shade.style.transformOrigin = gx * 100 + '% ' + gy * 100 + '%';
    var w = cfg.shadow * cfg.size * 300;   // in % of the box; a little below and to the left of the feet, away from the sun
    el('bk-soft', a.shade).style.cssText = 'left:' + (gx * 100 - w * 0.54) + '%;top:' + (gy * 100 - w * 0.11) + '%;width:' + w + '%;height:' + w * 0.27 + '%';
    if (!cfg.hover && G.CastLook) G.CastLook.feet(a.shade, a.id, cfg, a.flip);
    a.box = el('bk-box' + (a.flip ? ' is-flip' : ''), a.el);
    if (a.flip) mirror(a.box);
    S.mons.push(a);
    G.loadImg(PICS[a.kind](a.id)).then(function (im) {
      if (a.dead) return;
      cfg.light = lightOf(a);   // the light may have been changed while the picture was on its way
      try { a.living = window.Living(a.box, im.src, cfg); } catch (e) { console.error(e); }
      if (!a.living) { loseGL(a.box); im.className = 'bk-still'; a.box.appendChild(im); return; }   // no WebGL on this device: the picture alone
      a.living.on('poke', function () { if (G.cry) G.cry(a.id); });
      a.living.on('impact', function () { if (S && S.bout === a) S.mons.forEach(function (b) { if (b !== a) move(b, 'hit'); }); });
    }, function (e) { console.error('bakeoff: no picture', a.id, a.kind, e); });
    return a;
  }
  // The flipped one is turned round by the stylesheet, and Living reads a finger as if it were not: hand it the finger mirrored.
  function mirror(box) {
    ['pointerdown', 'pointermove', 'pointerup'].forEach(function (n) {
      box.addEventListener(n, function (ev) {
        if (!ev.isTrusted || !box.firstChild) return;
        ev.stopPropagation();
        var r = box.getBoundingClientRect();
        box.firstChild.dispatchEvent(new PointerEvent(n, { clientX: r.left + r.right - ev.clientX, clientY: ev.clientY, pointerId: ev.pointerId }));
      }, true);
    });
  }
  function loseGL(box) {
    [].forEach.call(box.querySelectorAll('canvas'), function (cv) {
      var gl = cv.getContext('webgl'), x = gl && gl.getExtension('WEBGL_lose_context');   // null for the two flat canvases
      if (x) x.loseContext();
      cv.width = cv.height = 0;
    });
  }
  function free(a) {
    if (!a) return;
    a.dead = true;
    if (a.living) a.living.stop();
    a.living = null; loseGL(a.box); a.el.remove();
    var idx = S.mons.indexOf(a);
    if (idx >= 0) S.mons.splice(idx, 1);
  }

  /* ---------- the moves ---------- */
  // the shadow's part of each move, timed after the actions in lib/living.js: it slides with the body and thins while it is in the air
  function shadeMove(a, name) {
    var d = a.flip ? -1 : 1, far = S.mode === 'kamp' ? 0.2 : 1;
    function f(offset, x, k, o) { return { offset: offset, transform: 'translateX(' + x * d + '%) scale(' + k + ')', opacity: o }; }
    if (name === 'attack') anim(a.shade, [f(0, 0, 1, 1), f(0.27, -8, 1, 1), f(0.38, 13, 0.94, far), f(0.54, 13, 0.94, far), f(0.9, 0, 1, 1), f(1, 0, 1, 1)], 1140);
    else if (name === 'hit') anim(a.shade, [f(0, 0, 1, 1), f(0.12, -8, 1, 1), f(0.25, -8, 1, 1), f(0.8, 0, 1, 1), f(1, 0, 1, 1)], 800);
    else if (name === 'hop') anim(a.shade, [f(0, 0, 1, 1), f(0.22, 0, 1, 1), f(0.5, 0, 0.7, 0.4), f(0.78, 0, 1, 1), f(1, 0, 1, 1)], 850);
    else anim(a.shade, [f(0, 0, 1, 1), f(0.09, 0, 1, 1), f(0.22, 0, 0.7, 0.4), f(0.35, 0, 1, 1), f(0.47, 0, 1, 1), f(0.57, 0, 0.8, 0.6), f(0.68, 0, 1, 1), f(1, 0, 1, 1)], 1700);
  }
  function move(a, name) { if (!a.living) return; a.living[name](); shadeMove(a, name); }
  // in the fight they take turns: one runs over and strikes, the other is hit when it lands ('impact' in add)
  function strike() {
    if (S.bout) { S.again = true; return; }   // tapped during an attack: the next one follows it
    var a = S.mons[S.turn % 2]; if (!a || !a.living) return;
    S.turn++; S.bout = a; move(a, 'attack');
    var d = a.flip ? -LUNGE : LUNGE;
    anim(a.el, [{ offset: 0, transform: 'none' }, { offset: 0.24, transform: 'none', easing: 'cubic-bezier(.5,0,.8,.6)' }, { offset: 0.37, transform: 'translateX(' + d + 'px)' },
      { offset: 0.5, transform: 'translateX(' + d + 'px)', easing: 'cubic-bezier(.4,0,.3,1)' }, { offset: 0.94, transform: 'none' }, { offset: 1, transform: 'none' }], 1200);
    a.el.style.zIndex = 3;
    S.boutT = setTimeout(function () { a.el.style.zIndex = ''; S.bout = null; if (S.again) { S.again = false; strike(); } }, BOUT_MS);
  }
  function all(name) {
    if (name === 'attack' && S.mode === 'kamp') strike();
    else S.mons.forEach(function (a) { move(a, name); });
  }
  function auto(on) {
    clearTimeout(S.autoT); S.auto = on; S.autoB.classList.toggle('on', on); S.autoB.setAttribute('aria-pressed', on);
    if (on) (function step() { all(CYCLE[S.step++ % CYCLE.length]); S.autoT = setTimeout(step, AUTO_MS); })();
  }

  /* ---------- how smooth it is ---------- */
  // The time of each of the last frames, in a ring. fps: frames in the last second. min: the lowest fps since this view opened
  // (tap its tab again to start over). p95: 95 of 100 frames took at most this long, over the whole ring (about 4 seconds at 60).
  var RING = 256, WARM = 800;   // WARM: ms after both are drawn before anything counts, so loading is not in the numbers
  function Meter() { this.at = new Float64Array(RING); this.ms = new Float32Array(RING); this.reset(); }
  Meter.prototype.reset = function () { this.n = 0; this.last = 0; this.from = 0; this.shown = 0; this.fps = this.min = this.p95 = 0; };
  Meter.prototype.frame = function (t) {
    if (!this.from) { this.from = t + WARM; }
    if (t < this.from) return;
    if (this.last) { this.at[this.n % RING] = t; this.ms[this.n % RING] = t - this.last; this.n++; }
    this.last = t;
    if (t - this.shown < 250) return;
    this.shown = t;
    var have = Math.min(this.n, RING), sum = 0, k = 0;
    for (; k < have; k++) { var i = (this.n - 1 - k) % RING; if (t - this.at[i] >= 1000) break; sum += this.ms[i]; }
    if (t - this.from < 1000 || !sum) return;   // not a whole second yet
    this.fps = k * 1000 / sum; this.min = this.min ? Math.min(this.min, this.fps) : this.fps;
    this.p95 = this.ms.slice(0, have).sort()[Math.min(have - 1, Math.floor(have * 0.95))];
  };
  function ready() { return S.mons.filter(function (a) { return a.living && a.box.dataset.ready === '1'; }).length; }
  function tick(t) {
    S.raf = requestAnimationFrame(tick);
    var m = S.meter, was = m.shown;
    if (m.from || ready() === S.mons.length) m.frame(t);
    if (m.shown !== was || !m.from) paintMeter();
  }
  function put(e, text) { if (e.textContent !== text) e.textContent = text; }
  function paintMeter() {
    var m = S.meter, f = Math.round(m.fps), h = S.hud;
    put(h.fps, f ? String(f) : '–'); put(h.min, f ? String(Math.round(m.min)) : '–'); put(h.p95, f ? Math.round(m.p95) + ' ms' : '–');
    var grade = !f ? '' : f >= 50 ? 'good' : f >= 35 ? 'fair' : 'poor';
    if (h.el.dataset.grade !== grade) h.el.dataset.grade = grade;
  }
  function hidden() { if (S) S.meter.reset(); }   // the tablet was put away or taken up again: no frames are drawn meanwhile

  /* ---------- the views ---------- */
  function clear() {
    clearTimeout(S.boutT); S.bout = null; S.again = false; S.turn = 0;
    S.mons.slice().forEach(free);
    S.meter.reset();
  }
  function art(parent, region, at) {
    var im = new Image(); im.className = 'bk-art'; im.alt = ''; im.draggable = false; im.src = 'assets/bg/film/' + region + '-day.webp';
    im.style.cssText = 'left:' + at[0] + 'px;top:' + at[1] + 'px;width:' + at[2] + 'px'; parent.appendChild(im);
  }
  function half(id, cls) { var p = el('bk-half ' + cls, S.view), r = WHO[id].region; art(p, r, HALF[r].art); return p; }
  function stand(p, id, kind) { var r = WHO[id].region, h = HALF[r]; add(p, { id: id, kind: kind, region: r, side: 'p', flip: false, x: h.x, y: h.y }, h.size); }
  function relight(v) { S.light = v; show(S.mode); }
  function show(mode) {
    clear(); S.view.innerHTML = ''; S.mode = mode;
    var kb = mode === 'kamp' ? WHO.narli.kb + ' + ' + WHO.mosli.kb : WHO[mode].kb; put(S.hud.kb, kb + ' KB');
    if (mode === 'kamp') {
      var f = FULL[S.arena], v = el('bk-full', S.view); art(v, S.arena, f.art);
      add(v, { id: 'narli', kind: 'px', region: S.arena, side: 'p', flip: false, x: f.p[0], y: f.p[1] }, f.size);
      add(v, { id: 'mosli', kind: 'px', region: S.arena, side: 'w', flip: true, x: f.w[0], y: f.w[1] }, f.size);
      choices(el('bk-head is-l', S.view), 'place', PLACES, S.arena, function (r) { S.arena = r; show('kamp'); });
      choices(el('bk-head is-r', S.view), 'light', LIGHTS, S.light, relight);
      return;
    }
    var left = half(mode, 'is-l'), right = half(mode, 'is-r');
    stand(left, mode, S.before); stand(right, mode, 'px');
    var hl = el('bk-head', left), hr = el('bk-head', right);
    el('bk-name', hl, 'Før'); el('bk-name is-new', hr, 'Efter · Pixar 3D');
    choices(hl, 'before', BEFORE, S.before, function (k) {
      S.before = k; var old = S.mons.filter(function (a) { return a.kind !== 'px'; })[0]; if (old) free(old); S.meter.reset(); stand(left, mode, k);
    });
    choices(hr, 'light', LIGHTS, S.light, relight);
  }

  G.screens.bakeoff = {
    enter: function (root) {
      S = { mode: 'narli', before: 'old3d', light: 'soft', arena: 'bay', auto: false, step: 0, turn: 0, bout: null, again: false, mons: [], meter: new Meter() };
      S.view = el('bk-view', root);
      choices(el('bk-tabs', root), 'mode', TABS, S.mode, show);
      var h = S.hud = { el: el('bk-hud', root, '<b class="num">–</b><i>FPS</i><i>min</i><span class="num">–</span><i>p95</i><span class="num">–</span><span class="num bk-kb"></span>') }, n = h.el.querySelectorAll('.num');
      h.fps = n[0]; h.min = n[1]; h.p95 = n[2]; h.kb = n[3];
      var bar = el('bk-bar', root);
      MOVES.forEach(function (m) { button(bar, 'move-' + m[0], 'btn' + (m[0] === 'attack' ? ' btn-gold' : ''), m[1], function () { all(m[0]); }); });
      S.autoB = button(bar, 'auto', 'btn bk-auto', 'Auto', function () { auto(!S.auto); }); S.autoB.setAttribute('aria-pressed', false);
      show(S.mode);
      document.addEventListener('visibilitychange', hidden);
      S.raf = requestAnimationFrame(tick);
    },
    exit: function () {
      if (!S) return;
      document.removeEventListener('visibilitychange', hidden);
      cancelAnimationFrame(S.raf); clearTimeout(S.autoT); clear(); S = null;
    },
    _state: function () {
      if (!S) return { mode: null, beforeKind: null, lightMode: null, auto: false, fps: 0, minFps: 0, p95Ms: 0, liveCount: 0, readyCount: 0 };
      var m = S.meter;
      return { mode: S.mode, beforeKind: S.before, lightMode: S.light, auto: S.auto, fps: Math.round(m.fps), minFps: Math.round(m.min), p95Ms: +m.p95.toFixed(1),
        liveCount: S.mons.filter(function (a) { return a.living; }).length, readyCount: ready(),
        arena: S.arena, acts: S.mons.map(function (a) { return a.living ? a.living.state().act : null; }) };
    }
  };
})();
