/* ASK: "Din tur til at spørge". On some of the opponent's turns the child makes the sum it must work: he picks two number
   cards, it answers, and he says if that is right (src/battle.js, askTurn).
   Pure logic, no screen and no storage. Runs in the browser (G.Ask) and in Node (module.exports).
   Unlike the number cards of 2026-10-25, which did not land, nothing asks him to hit a target: every sum he makes is a
   good one, and the fun is in finding one the opponent gets wrong. It slips most on the sums that are hard for people
   too: past 5, past 10, a carry, two big times numbers. So looking for a sneaky sum is looking at what makes it hard.
   School goal: he makes and works his own sums (class 0 to 3: "tal og algebra", number and calculation strategies). */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};
  var EASY = 0.15, HARD = 0.85;   // how often it is wrong, on a plain sum and on a sneaky one, before the rule of never three alike

  // one kind for each class his maths is at: the groups the cards are drawn from, the sign, and what makes a sum sneaky
  var KINDS = [
    { op: '+', from: [[1, 2, 3, 4, 5]], take: [5], dots: true, hard: function (a, b) { return a + b > 5; } },
    { op: '+', from: [[2, 3, 4, 5], [6, 7, 8, 9]], take: [3, 3], hard: function (a, b) { return a + b > 10; } },
    { op: '+', from: [[10, 20, 30, 40], [12, 13, 14, 21, 23, 32, 34], [16, 17, 18, 19, 26, 27, 28, 37, 38]], take: [2, 2, 2], hard: function (a, b) { return a % 10 + b % 10 >= 10; } },
    { op: '×', from: [[2, 3, 4, 5, 10], [6, 7, 8, 9]], take: [3, 3], hard: function (a, b) { return a >= 6 && b >= 6 && a < 10 && b < 10; } }
  ];
  function kindOf(grade) { return Math.max(0, Math.min(KINDS.length - 1, grade | 0)); }
  function mix(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pair(a, b) { return Math.min(a, b) + '.' + Math.max(a, b); }
  // the cards on the table. used: the pairs he has asked before in this battle; one of the two stays away when it can
  function cards(kind, rnd, used) {
    var k = KINDS[kind], out = [];
    for (var n = 0; n < 60; n++) {
      out = [];
      k.from.forEach(function (g, i) { out = out.concat(mix(g, rnd).slice(0, k.take[i])); });
      if (!(used || []).some(function (u) { var p = u.split('.'); return out.indexOf(+p[0]) >= 0 && out.indexOf(+p[1]) >= 0; })) break;
    }
    return mix(out, rnd);
  }
  function answer(kind, a, b) { return KINDS[kind].op === '+' ? a + b : a * b; }
  // the slips people make on that sum, the most telling first
  function wrongs(kind, a, b) {
    var s = answer(kind, a, b), c = kind === 3 ? [s + a, s - b, s + b, s - a, s + 1] : kind === 2 ? (KINDS[2].hard(a, b) ? [s - 10, s + 1, s - 1] : [s + 10, s - 10, s + 1]) : [s + 1, s - 1, s + 2];
    return c.filter(function (x, i) { return x > 0 && x !== s && x !== a && x !== b && c.indexOf(x) === i; });
  }
  // the sum as a task, in the shape every task in the game has
  function task(kind, a, b, rnd, da) {
    var k = KINDS[kind], s = answer(kind, a, b), q = a + ' ' + k.op + ' ' + b, w = wrongs(kind, a, b).slice(0, 2);
    var order = mix([s].concat(w), rnd), full = q + ' = ' + s, word = k.op === '+' ? 'plus' : da ? 'gange' : 'times', how = [];
    var big = function (x) { return { type: 'big', text: x }; }, step = function (text, visual) { how.push({ text: text, say: text.replace('+', 'plus').replace('×', da ? 'gange' : 'times').replace('=', da ? 'er' : 'is') + '.', visual: visual }); };
    if (kind === 0 || (kind === 1 && s <= 10)) step(full, { type: 'dots', n: s, frame: 10, add: b });
    else if (kind === 1) { var hi = Math.max(a, b), lo = Math.min(a, b), up = 10 - hi; step(hi + ' + ' + up + ' = 10', { type: 'dots', n: 10, frame: 10, add: up }); step('10 + ' + (lo - up) + ' = ' + s, big('10 + ' + (lo - up) + ' = ' + s)); }
    else if (kind === 2) {
      var ao = a % 10, bo = b % 10, t = a - ao + b - bo; step((a - ao) + ' + ' + (b - bo) + ' = ' + t, big((a - ao) + ' + ' + (b - bo) + ' = ' + t));
      if (ao && bo) step(ao + ' + ' + bo + ' = ' + (ao + bo), big(ao + ' + ' + bo + ' = ' + (ao + bo)));
      if (ao + bo) step(t + ' + ' + (ao + bo) + ' = ' + s, big(t + ' + ' + (ao + bo) + ' = ' + s));
    } else step(full, { type: 'dots', n: s, groups: Math.min(a, b) });
    return {
      id: 'tal.ask:' + q, power: 'tal', step: 'ask', grade: kind, ui: 'choice', prompt: da ? 'Hvad giver det?' : 'What does it make?',
      say: (da ? 'Hvad er ' : 'What is ') + a + ' ' + word + ' ' + b + '?', visual: big(q + ' = ▢'),
      choice: { options: order.map(function (x) { return { label: String(x) }; }), correct: order.indexOf(s), cols: order.length },
      how: how, key: { type: 'eq', q: q + ' = ▢' }, hard: k.hard(a, b)
    };
  }
  // is it wrong this time? Never three alike in a row, so he has to look every time. last: the ones before, newest first
  function off(hard, last, roll) { return last.length > 1 && last[0] === last[1] ? !last[0] : roll < (hard ? HARD : EASY); }

  var api = { KINDS: KINDS, kindOf: kindOf, cards: cards, answer: answer, wrongs: wrongs, task: task, off: off, pair: pair };
  G.Ask = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
