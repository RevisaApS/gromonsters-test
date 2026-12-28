/* "Den heldige pose": a friend stands at the top, and two or three sacks show who is inside. In which one is the chance biggest that
   this friend is pulled out? He taps it, and then the sacks race: each pulls one at a time, puts it back, and the friend's column
   grows by one each time it is the right one. So he sees what "biggest chance" means, and reads a small bar chart on the way.
   The star is for the right choice, never for the draw: nobody wins or loses here by luck. Now and then a worse sack comes first to
   five. Then the race goes on to ten, and he sees the best one catch up: that is what chance is, over many pulls. The best sack
   stands on a gold ring the whole race. He can tap a sack to pull the next ones himself. A wrong sack only shakes, and then the friend gets a gold ring in every sack, so he can
   count again. No power.
   School goal: FM-MA after class 3 "udtrykke intuitive chancestørrelser" and simple charts (school-levels.md, section 5, point 6).
   Opened from the Gromodex. Check: node test/chance.cjs. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, GOAL = 5, kept = {};
  G.i18n.add({ da: { 'chance.head': 'Hvor er chancen størst?', 'chance.next': 'Videre' }, en: { 'chance.head': 'Where is the chance biggest?', 'chance.next': 'Next' } });
  // the steps. sacks: how many. kind: 'same' as many in each sack, 'part' as many of the friend but not as many others,
  // 'trap' the best sack has fewer of the friend, and far fewer others. gap: how much better the best one is, of 1
  var STEPS = [
    { sacks: 2, kind: 'same', lo: 3, hi: 5, gap: 0.3 }, { sacks: 2, kind: 'same', lo: 4, hi: 5, gap: 0.19 }, { sacks: 3, kind: 'same', lo: 4, hi: 5, gap: 0.19 },
    { sacks: 3, kind: 'same', lo: 5, hi: 6, gap: 0.16 }, { sacks: 2, kind: 'part', lo: 3, hi: 7, gap: 0.24 },
    { sacks: 3, kind: 'part', lo: 3, hi: 6, gap: 0.15 }, { sacks: 2, kind: 'trap', lo: 2, hi: 8, gap: 0.16 }, { sacks: 2, kind: 'trap', lo: 3, hi: 8, gap: 0.12 }
  ];
  var LADDER = [[0, 1, 2], [1, 3, 4], [4, 5, 6], [5, 6, 7]];
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(0, i), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function share(s) { return s.hit / s.all; }
  // the sacks of one round: [{ hit: how many of the friend, all: how many in all }], and which is best
  function make(step) {
    var d = STEPS[step];
    for (var t = 0; t < 4000; t++) {
      var q = [], same = rnd(d.lo, d.hi), k = rnd(2, 3);
      for (var i = 0; i < d.sacks; i++) { var all = d.kind === 'same' ? same : rnd(d.lo, d.hi); q.push({ hit: d.kind === 'part' ? k : rnd(1, all - 1), all: all }); }
      if (q.some(function (s) { return s.hit < 1 || s.hit >= s.all; })) continue;
      var p = q.slice().sort(function (a, b) { return share(b) - share(a); });
      if (share(p[0]) - share(p[1]) < d.gap || (d.sacks > 2 && share(p[1]) - share(p[2]) < 0.05)) continue;
      if (share(p[0]) < 0.5) continue;   // the race stays short
      if (d.kind === 'trap' && p[0].hit >= p[1].hit) continue;
      return { sacks: q, best: q.indexOf(p[0]) };
    }
    return { sacks: [{ hit: 3, all: 4 }, { hit: 1, all: 4 }], best: 0, spare: true };
  }
  function pool() { return G.DEX_ORDER.filter(function (id) { return G.isCaught(id) || (G.profile && id === G.profile.starter); }); }
  function place(id) { return (G.creatures[id] || {}).region; }
  // friends from different places, so they are easy to tell apart
  function cast(done) {
    var all = mix(pool()), a = all.filter(function (id) { return done.indexOf(id) < 0; })[0] || all[0];
    var o = all.filter(function (id) { return id !== a; }).sort(function (x, y) { return (place(x) === place(a)) - (place(y) === place(a)); });
    return { hit: a, other: o[0] };
  }
  G.chance = { make: make, steps: STEPS, ladder: LADDER, ready: function () { return !!G.profile && pool().length > 1; } };
  (G.smallGames = G.smallGames || []).push({ id: 'chance', cls: 'gs-open is-fifth', icon: '<i class="ch-ico"></i>', label: 'chance.head', ready: function () { return G.chance.ready(); } });

  function face(hit) { var s = G.el('span', 'cn-one' + (hit ? ' is-hit' : '')); s.appendChild(G.picture(G.formId(G.profile, hit ? S.who.hit : S.who.other))); return s; }
  function head() { G.say(G.t('chance.head'), { cut: true }); }
  function ask() {
    if (S.done.length >= ROUNDS) { var b = S.back; S.box.remove(); S.sign.remove(); G.playEnd(S.root, S.done, function () { G.go('chance', { back: b }); }); return; }
    var q = S.q = make(LADDER[S.grade][S.step]); S.who = cast(S.done); S.busy = false; S.race = false; S.slip = 0; S.pulls = 0;
    S.pic.innerHTML = ''; S.pic.appendChild(G.picture(G.formId(G.profile, S.who.hit), '', true));
    S.box.innerHTML = ''; S.box.className = 'cn-box is-' + q.sacks.length; S.sign.classList.remove('is-gone');
    S.sacks = q.sacks.map(function (s, i) {
      var lane = G.el('div', 'cn-lane'), col = G.el('div', 'cn-col'), b = G.el('button', 'cn-sack pop-in'), patch = G.el('span', 'cn-patch'), inside = [];
      b.type = 'button'; b.dataset.act = 'chance-' + i; b.setAttribute('aria-label', s.hit + ' / ' + s.all); b.style.animationDelay = i * 0.1 + 's';
      patch.classList.add('has-' + (s.all > 6 ? 4 : s.all > 4 ? 3 : 2));
      for (var k = 0; k < s.all; k++) inside.push(k < s.hit);
      inside = mix(inside); inside.forEach(function (hit) { patch.appendChild(face(hit)); });
      b.appendChild(patch); lane.appendChild(col); lane.appendChild(b); S.box.appendChild(lane);
      G.tap(b, function () { if (S.race) mine(); else pick(i); }, 'none');
      return { lane: lane, b: b, col: col, inside: inside, n: 0 };
    });
    if (!S.done.length) head();
  }
  function pick(i) {
    var b = S.sacks[i].b; if (S.busy || b.disabled) return;
    b.classList.remove('pop-in'); b.style.animationDelay = '';
    if (i !== S.q.best) { 
      S.slip++; S.box.classList.add('is-help'); G.sfx('miss'); b.classList.remove('is-no'); void b.offsetWidth; b.classList.add('is-no');
      var x = S.sacks[i]; clearTimeout(x.t); if (S.sacks.length > 2) b.disabled = true; else x.t = setTimeout(function () { b.classList.remove('is-no'); }, 600);   // of two, both stay open: he counts again
      return;
    }
    S.busy = true; G.sfx('right'); S.done.push(S.who.hit); S.stars.children[S.done.length - 1].classList.add('on');
    // two clean ones in a row make it harder, trying every sack makes it easier
    S.clean = S.slip ? 0 : S.clean + 1;
    if (S.clean > 1) { S.step = Math.min(2, S.step + 1); S.clean = 0; } else if (S.slip > 1 || (S.slip && S.sacks.length < 3)) S.step = Math.max(0, S.step - 1);
    kept[G.profile.id + ':' + S.grade] = S.step;
    S.box.classList.add('is-race', 'is-help'); S.sign.classList.add('is-gone');
    S.goal = GOAL; S.race = true; S.mine = false; S.at = Date.now() + 480; S.sacks.forEach(function (x, k) { clearTimeout(x.t); x.b.classList.remove('pop-in', 'is-no'); x.b.style.animationDelay = ''; x.b.disabled = false; x.lane.classList.toggle('is-best', k === i); });
    S.timer = setTimeout(pull, G.fast ? 20 : 700);
  }
  // a tap on a sack in the race pulls the next ones at once, so the race is his. When he stops, it goes on by itself
  function mine() { if (!S.race || Date.now() - S.at < 210) return; S.mine = true; clearTimeout(S.timer); pull(true); }
  // every sack pulls one and puts it back, until one has five of the friend (ten when a worse one came as far)
  function pull(his) {
    if (his !== true) S.mine = false; S.at = Date.now();
    var top = 0, grew = false, best = S.sacks[S.q.best]; S.pulls++;
    S.sacks.forEach(function (x) {
      var hit = x.inside[rnd(0, x.inside.length - 1)], one = face(hit);
      if (hit) { x.n++; grew = true; x.col.appendChild(one); }
      else { one.classList.add('is-out'); x.b.appendChild(one); setTimeout(function () { one.remove(); }, 600); }
      x.b.classList.remove('is-pull'); top = Math.max(top, x.n);
    });
    void S.box.offsetWidth; S.sacks.forEach(function (x) { x.b.classList.add('is-pull'); });
    G.sfx(grew ? 'snap' : 'whoosh');
    var level = S.sacks.some(function (x) { return x !== best && x.n === top; });   // another one is as tall, or taller
    if (top >= S.goal && level && S.goal === GOAL) { S.goal = GOAL * 2; S.box.classList.add('is-long'); S.at = Date.now() + 500; S.timer = setTimeout(pull, G.fast ? 10 : 900); return; }
    if (top < S.goal) { S.timer = setTimeout(pull, G.fast ? 10 : S.mine ? 1100 : S.goal > GOAL ? 360 : S.pulls < 4 ? 720 : 480); return; }
    S.race = false; S.sacks.forEach(function (x) { x.b.disabled = true; });
    // the end of the race: the best sack's column shines when it is the tallest, and the next round waits for his tap
    if (!level) { best.lane.classList.add('is-top'); G.sfx('win'); }
    var nx = G.el('button', 'ml-next pop-in', G.icon('play')); nx.type = 'button'; nx.dataset.act = 'chance-next'; nx.setAttribute('aria-label', G.t('chance.next')); G.tap(nx, ask, 'tap'); S.box.appendChild(nx);
  }
  G.screens.chance = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'dex';
      if (!G.chance.ready()) { G.go(back); return; }
      var g = Math.max(0, Math.min(3, G.profile.grade | 0));
      S = { root: root, back: back, grade: g, step: kept[G.profile.id + ':' + g] || 0, done: [], clean: 0 };
      G.music('camp'); root.appendChild(G.el('div', 'bg cn-bg'));
      var sg = S.sign = G.el('button', 'cn-sign', G.icon('speaker')); sg.type = 'button'; sg.dataset.act = 'chance-say'; sg.setAttribute('aria-label', G.t('chance.head')); G.tap(sg, head, 'none');
      S.pic = G.el('span', 'cn-who'); sg.insertBefore(S.pic, sg.firstChild); root.appendChild(sg);
      S.box = G.el('div', 'cn-box'); root.appendChild(S.box);
      S.stars = G.playStars(root, ROUNDS);
      G.homeButton(root, function () { G.go(back); });
      ask();
    },
    exit: function () { if (S) clearTimeout(S.timer); S = null; if (G.voice && G.voice.stop) G.voice.stop(); }
  };
})();
