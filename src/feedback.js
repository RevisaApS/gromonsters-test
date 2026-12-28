/* The feedback button (night-queue.md line 2; Steve, 2026-12-23: "Simple way of giving feedback", "also give it for the
   kids"). One tap stands the game still (src/clock.js) and opens one card: a thumb up or down, one big microphone (hold
   to talk, let go to stop, hold again to say more) and a small pencil for typing. The green tick keeps the note, the
   cross throws it away, and the game goes on where it was. No text is needed to use it.

   Where a note goes depends on who gives it, and the card's `steve` decides:
     child   the note stays in this browser on this device (IndexedDB, `gmtest-notes`). Nothing here sends it
             anywhere: no server, no play data, no AI. A grown-up plays it back and deletes it on the grown-ups' page,
             tab "Beskeder". Deleting or resetting a player deletes that player's notes too.
     steve   only on localhost: serve.py saves the sound on this Mac in feedback/ and has the words written out.
   On localhost a try link (a made-up child) starts as Steve, and everything else starts as the child, so a boy who plays
   on the Mac is never taken for Steve. The chip on the card says which it is; only a two-second hold changes it, and
   only for that one note.

   Shown on localhost. On the published game it is hidden until a grown-up turns it on for that one tablet (the grown-ups'
   page, tab Test, G.settings.feedback). Hidden for robots and throwaway test players (?fast=1, ?profile=new) unless the
   address says ?feedback=1. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, R = G.clock.real;
  var qs = new URLSearchParams(location.search);
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var MEMORY = !!G.trying || (qs.get('profile') === 'new' && qs.get('keep') !== '1'); // a made-up child's notes are never kept
  var PART_MS = 60000, ALL_MS = 180000; // one hold, and all the holds of one note
  var SHORT_MS = 450;                   // shorter than this is a tap: show him how to hold
  var TAIL_MS = 220;                    // children let go on their last word
  var BARS = 36, TEXT_MAX = 1000;

  G.i18n.add({
    da: { 'fbk.open': 'Sig hvad du synes', 'fbk.up': 'God', 'fbk.down': 'Ikke god', 'fbk.mic': 'Hold inde og tal', 'fbk.pen': 'Skriv', 'fbk.send': 'Gem', 'fbk.close': 'Luk',
      'fbk.play': 'Hør', 'fbk.bin': 'Slet optagelsen', 'fbk.thanks': 'Tak!', 'fbk.whoSteve': 'Steve', 'fbk.whoSteveNote': 'Skrives ud med AI', 'fbk.whoKid': 'Barn', 'fbk.whoKidNote': 'Bliver på denne enhed',
      'fbk.fail': 'Ikke gemt. Prøv igen.', 'fbk.noMic': 'Mikrofonen er slået fra i browseren.', 'fbk.ph': 'Skriv her',
      'gu.t.notes': 'Beskeder', 'gu.h.notes': 'Beskeder fra børnene', 'gu.h2.notes': 'De ligger kun på denne enhed og bliver ikke sendt nogen steder.', 'fbk.none': 'Ingen beskeder endnu.', 'fbk.kids': 'Børnene',
      'fbk.steveNote': 'Dine egne beskeder ligger på denne Mac.', 'fbk.del': 'Slet', 'fbk.delSure': 'Tryk igen', 'fbk.noName': 'Uden navn', 'fbk.broken': 'Beskederne kunne ikke hentes.',
      'fbk.writing': 'Skrives ud nu', 'fbk.noWords': 'Kunne ikke skrives ud', 'fbk.done': 'Klaret',
      'fbk.sw': 'Knap til beskeder', 'fbk.swNote': 'Barnet kan give en tommel, tale eller skrive. Beskederne bliver på denne enhed, og du hører dem under Alle, Beskeder.',
      'fbk.at.title': 'Forsiden', 'fbk.at.setup': 'Ny spiller', 'fbk.at.camp': 'Lejren', 'fbk.at.map': 'Kortet', 'fbk.at.dex': 'Gromodex', 'fbk.at.parent': 'Voksensiden', 'fbk.at.battle': 'Kamp', 'fbk.at.levels': 'Level og stjerner', 'fbk.at.guess': 'Hvem er det?', 'fbk.at.vippe': 'Vippen', 'fbk.at.navn': 'Skriv navnet', 'fbk.at.maal': 'Kort til lang', 'fbk.at.mangler': 'Hvad mangler?', 'fbk.at.chance': 'Den heldige pose',
      'fbk.at.starter': 'Vælg GroMonster', 'fbk.at.friend': 'Ny ven', 'fbk.at.grow': 'Bliver stor', 'fbk.at.line': 'Tallinjen', 'fbk.at.other': 'I spillet' },
    en: { 'fbk.open': 'Say what you think', 'fbk.up': 'Good', 'fbk.down': 'Not good', 'fbk.mic': 'Hold and talk', 'fbk.pen': 'Type', 'fbk.send': 'Keep', 'fbk.close': 'Close',
      'fbk.play': 'Listen', 'fbk.bin': 'Delete the recording', 'fbk.thanks': 'Thanks!', 'fbk.whoSteve': 'Steve', 'fbk.whoSteveNote': 'Written out with AI', 'fbk.whoKid': 'Child', 'fbk.whoKidNote': 'Stays on this device',
      'fbk.fail': 'Not saved. Try again.', 'fbk.noMic': 'The microphone is off in the browser.', 'fbk.ph': 'Type here',
      'gu.t.notes': 'Notes', 'gu.h.notes': 'Notes from the children', 'gu.h2.notes': 'They are on this device only and are not sent anywhere.', 'fbk.none': 'No notes yet.', 'fbk.kids': 'The children',
      'fbk.steveNote': 'Your own notes are on this Mac.', 'fbk.del': 'Delete', 'fbk.delSure': 'Tap again', 'fbk.noName': 'No name', 'fbk.broken': 'The notes could not be read.',
      'fbk.writing': 'Being written out', 'fbk.noWords': 'Could not be written out', 'fbk.done': 'Done',
      'fbk.sw': 'Notes button', 'fbk.swNote': 'The child can give a thumb, talk or type. The notes stay on this device, and you hear them under Everyone, Notes.',
      'fbk.at.title': 'Title', 'fbk.at.setup': 'New player', 'fbk.at.camp': 'Camp', 'fbk.at.map': 'Map', 'fbk.at.dex': 'Gromodex', 'fbk.at.parent': 'Grown-ups\' page', 'fbk.at.battle': 'Battle', 'fbk.at.levels': 'Level and stars', 'fbk.at.guess': 'Who is it?', 'fbk.at.vippe': 'The seesaw', 'fbk.at.navn': 'Write the name', 'fbk.at.maal': 'Short to long', 'fbk.at.mangler': 'What is missing?', 'fbk.at.chance': 'The lucky sack',
      'fbk.at.starter': 'Choosing a GroMonster', 'fbk.at.friend': 'New friend', 'fbk.at.grow': 'Growing up', 'fbk.at.line': 'The number line', 'fbk.at.other': 'In the game' }
  });

  // ---------- pictures ----------
  var THUMB = '<rect x="1.9" y="10.1" width="4.9" height="11" rx="1.7" fill="currentColor"/><path d="M8.3 10.9L12 3.5c.4-.8 1.1-1.2 1.9-1 1.4.2 2.2 1.5 1.9 3l-.7 3.4h4.4c1.6 0 2.7 1.4 2.3 2.9l-1.8 7c-.3 1.3-1.4 2.2-2.7 2.2h-6.6c-1.3 0-2.4-1.1-2.4-2.4z" fill="currentColor"/>';
  var MIC = '<rect x="8.4" y="1.8" width="7.2" height="12.6" rx="3.6" fill="currentColor"/><path d="M4.9 10.8a7.1 7.1 0 0 0 14.2 0M12 18v3.6M8.4 21.8h7.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>';
  var ART = {
    up: THUMB,
    down: '<g transform="matrix(1 0 0 -1 0 24)">' + THUMB + '</g>',
    mic: MIC,
    micOff: '<g opacity=".5">' + MIC + '</g><path d="M4 3.5l16 17" stroke="#ff7a7a" stroke-width="3" stroke-linecap="round"/>',
    pen: '<path d="M4 20l1.2-5L15.9 4.3a2.2 2.2 0 0 1 3.1 0l.7.7a2.2 2.2 0 0 1 0 3.1L9 18.8z" fill="currentColor"/><path d="M14 6.4l3.6 3.6" stroke="rgba(0,0,0,.4)" stroke-width="1.6"/>',
    bin: '<path d="M5.5 8h13l-1 12a1.8 1.8 0 0 1-1.8 1.6H8.3A1.8 1.8 0 0 1 6.5 20z" fill="currentColor"/><path d="M3.8 5.6h16.4M9.3 5.2l.7-2.4h4l.7 2.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 11.5v6.4M14 11.5v6.4" stroke="rgba(0,0,0,.4)" stroke-width="1.7" stroke-linecap="round"/>',
    pause: '<rect x="5.5" y="4" width="4.8" height="16" rx="1.6" fill="currentColor"/><rect x="13.7" y="4" width="4.8" height="16" rx="1.6" fill="currentColor"/>',
    bubble: '<path d="M4.4 2.6h15.2a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-7.4l-5 4.4c-.6.5-1.4.1-1.4-.7v-3.7H4.4a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z" fill="currentColor"/><g transform="translate(6.6 4.5) scale(.45)" style="color:#0b1430">' + THUMB + '</g>',
    hand: '<path d="M9 11V4.2a1.7 1.7 0 0 1 3.4 0v5.2l5 1c1.4.3 2.3 1.6 2.1 3l-.7 4.6a4 4 0 0 1-4 3.4h-2.2a5 5 0 0 1-4-2l-4-5.5c-.7-1 .5-2.4 1.7-1.8z" fill="#fff" stroke="#0b1430" stroke-width="1.5" stroke-linejoin="round"/>'
  };
  function art(n) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ART[n] + '</svg>'; }
  function btn(cls, html, label, act) {
    var b = G.el('button', cls, html);
    b.type = 'button'; b.dataset.act = act; b.dataset.sfx = 'none'; b.setAttribute('aria-label', G.t(label));
    return b;
  }
  function uid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function mins(ms) { var s = Math.max(ms > 0 ? 1 : 0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no motor */ } }

  // ---------- is it on ----------
  function on() {
    if (qs.get('feedback') === '0') return false;
    if (LOCAL && qs.get('feedback') === '1') return true;
    if (G.fast || qs.get('profile') === 'new') return false;
    return LOCAL ? G.settings.feedback !== false : G.settings.feedback === true;
  }

  // ---------- the notes kept on this device ----------
  var mem = [];
  function db() {
    return new Promise(function (res, rej) {
      var q = indexedDB.open('gmtest-notes', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('notes', { keyPath: 'id' }); };
      q.onsuccess = function () { res(q.result); };
      q.onerror = q.onblocked = function () { rej(q.error || new Error('notes are blocked')); };
    });
  }
  // one step on the store; done only when the browser says it is written down
  function tx(mode, work) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('notes', mode), r = work(t.objectStore('notes'));
        t.oncomplete = function () { d.close(); res(r && r.result); };
        t.onerror = t.onabort = function () { d.close(); rej(t.error || new Error('notes: not written')); };
      });
    });
  }
  var store = {
    put: function (n) {
      if (MEMORY) { mem = mem.filter(function (x) { return x.id !== n.id; }).concat(n); return Promise.resolve(); }
      return tx('readwrite', function (s) { return s.put(n); });
    },
    all: function () {
      return (MEMORY ? Promise.resolve(mem.slice()) : tx('readonly', function (s) { return s.getAll(); }))
        .then(function (a) { return a.sort(function (x, y) { return y.at - x.at; }); });
    },
    del: function (id) {
      if (MEMORY) { mem = mem.filter(function (x) { return x.id !== id; }); return Promise.resolve(); }
      return tx('readwrite', function (s) { return s.delete(id); });
    }
  };
  // a deleted or reset player: that player's notes go too
  function forget(p) {
    if (!p || !p.nid) return Promise.resolve();
    return store.all().then(function (a) {
      return Promise.all(a.filter(function (n) { return n.owner === p.nid; }).map(function (n) { return store.del(n.id); }));
    }).catch(function (e) { console.error('notes not deleted', e); });
  }

  // ---------- where he was ----------
  var last = {};      // the screen he is on and what it was opened with
  function where() {
    var w = { screen: G.current(), query: location.search }, s = null, q = last.params || {};
    if (G.profile) { w.grade = G.profile.grade; w.power = G.teamKraft(); }
    if (w.screen === 'battle' && G.Battle && G.Battle.robot) { try { s = G.Battle.robot.state(); } catch (e) { s = null; } }
    if (w.screen === 'battle') { w.wild = q.wildId || null; w.region = q.regionId || (G.creatures[q.wildId] || {}).region || null; }
    if (s) {
      w.phase = s.phase; w.fighter = s.fighter;
      if (s.phase === 'line') w.scene = 'line';
      if (s.task) { w.step = s.task.step; w.task = String(s.task.prompt || ''); w.taskId = s.task.id; }
    }
    // a moment inside a screen that has a name of its own in the list
    var has = function (q) { return !!document.querySelector(q); };
    if (has('.gr-scene, .evolve')) w.scene = 'grow';
    else if (has('.fr-scene, .tier-reveal')) w.scene = 'friend';
    else if (w.screen === 'setup' && has('.step-starter')) w.scene = 'starter';
    return w;
  }
  // never a raw key: a screen without a name of its own is "in the game"
  function atName(k) { return G.t('fbk.at.' + (G.i18n.has('fbk.at.' + k) ? k : 'other')); }
  function placeName(w) {
    w = w || {};
    var t = atName(w.screen || 'title') + (w.scene ? ' · ' + atName(w.scene) : ''), c = w.wild && G.creatures[w.wild], r = w.region && G.regions[w.region];
    if (w.screen === 'battle') t = [t, c && (c.name && typeof c.name === 'object' ? G.tx(c.name) : c.name), r && G.tx(r.name)].filter(Boolean).join(' · ');
    return t;
  }

  // ---------- the microphone ----------
  // It is asked for at the first hold and let go of when the card closes. Only what is said while holding is kept.
  var mic = { stream: null, ac: null, an: null, asking: null };
  function micOpen() {
    if (mic.stream && mic.stream.getAudioTracks().some(function (t) { return t.readyState === 'live'; })) return Promise.resolve(mic.stream);
    if (mic.asking) return mic.asking;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return Promise.reject(new Error('no microphone here'));
    mic.asking = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
      .then(function (st) {
        mic.asking = null;
        if (!P) { st.getTracks().forEach(function (t) { t.stop(); }); throw new Error('closed'); }
        micClose(); // an old one whose track ended
        mic.stream = st;
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          mic.ac = new AC(); mic.an = mic.ac.createAnalyser(); mic.an.fftSize = 1024;
          mic.ac.createMediaStreamSource(st).connect(mic.an); // for the moving bars only; it is not played
          if (mic.ac.state === 'suspended') mic.ac.resume().catch(function () {});
        } catch (e) { mic.an = null; }
        return st;
      }, function (e) { mic.asking = null; throw e; });
    return mic.asking;
  }
  function micClose() {
    if (mic.stream) mic.stream.getTracks().forEach(function (t) { t.stop(); });
    if (mic.ac) mic.ac.close().catch(function () {});
    mic.stream = mic.ac = mic.an = null;
  }
  function level() {
    if (!mic.an) return 0.3;
    var a = new Float32Array(mic.an.fftSize), s = 0;
    mic.an.getFloatTimeDomainData(a);
    for (var i = 0; i < a.length; i++) s += a[i] * a[i];
    return Math.min(1, Math.pow(Math.sqrt(s / a.length) * 3, 0.7));
  }
  function mime() {
    return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].filter(function (m) {
      try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; }
    })[0] || '';
  }
  // many levels to BARS bars
  function toBars(list) {
    var out = [];
    for (var i = 0; i < BARS; i++) {
      var a = Math.floor(i * list.length / BARS), b = Math.max(a + 1, Math.floor((i + 1) * list.length / BARS)), m = 0;
      for (var k = a; k < b && k < list.length; k++) m = Math.max(m, list[k]);
      out.push(Math.round(m * 100) / 100);
    }
    return out;
  }
  function barsHtml(bars) { return bars.map(function (v) { return '<i style="--v:' + Math.max(0.08, Math.min(1, +v || 0)) + '"></i>'; }).join(''); }

  // ---------- playing a note: its parts one after another ----------
  var playing = null;
  function stopPlaying() { var p = playing; playing = null; if (p) p.end(); }
  // parts: [{blob or src, ms}]; b: the play button; bars: the row of bars that fills as it plays
  function playParts(parts, b, bars, onStart) {
    if (playing && playing.b === b) { stopPlaying(); return; }
    stopPlaying();
    var total = parts.reduce(function (a, p) { return a + (p.ms || 0); }, 0) || 1, before = 0, i = -1, au = new Audio(), url = null, raf = 0;
    var me = playing = { b: b, end: function () {
      R.cancelAnimationFrame(raf); au.onended = au.onerror = null; au.pause(); if (url) URL.revokeObjectURL(url);
      b.innerHTML = G.icon('play'); b.classList.remove('is-playing'); fill(0);
    } };
    function fill(f) { [].forEach.call(bars.children, function (x, n) { x.classList.toggle('on', f > 0 && n < f * bars.children.length); }); }
    function frame() { if (playing !== me) return; fill((before + au.currentTime * 1000) / total); raf = R.requestAnimationFrame(frame); }
    function fail(e) { if (e && e.name === 'AbortError') return; if (playing === me) stopPlaying(); console.warn('note could not be played', e); }
    function next() {
      if (playing !== me) return;
      if (i >= 0) before += parts[i].ms || 0;
      if (++i >= parts.length) { stopPlaying(); return; }
      if (url) URL.revokeObjectURL(url);
      url = parts[i].blob ? URL.createObjectURL(parts[i].blob) : null;
      au.src = url || parts[i].src; au.play().catch(fail);
    }
    au.onended = next; au.onerror = fail;
    b.innerHTML = art('pause'); b.classList.add('is-playing');
    next(); frame();
    if (onStart) onStart();
  }

  // ---------- the card ----------
  var P = null;       // the open card
  // the keys while the card is open, wherever the focus is: Escape closes it, and none reaches the game
  function keys(ev) {
    if (!P) return;
    if (ev.type === 'keydown' && ev.key === 'Escape') { ev.stopImmediatePropagation(); close(); }
    else if (!P.root.contains(ev.target)) ev.stopImmediatePropagation();
  }
  function open() {
    if (P) return;
    G.clock.pause();
    var stage = document.getElementById('stage'), root = G.el('div', 'fbk-root');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', G.t('fbk.open'));
    P = { root: root, thumb: null, parts: [], phase: 'idle', want: false, busy: false, steve: LOCAL && !!G.trying, where: where(), timers: [], pid: null };
    var card = P.card = G.el('div', 'fbk-card panel');
    root.appendChild(G.el('div', 'fbk-veil'));
    // his own GroMonster looks over the edge and listens
    P.friend = G.el('div', 'fbk-friend'); P.friend.appendChild(G.picture((G.profile && G.partnerId()) || 'mosli')); root.appendChild(P.friend);
    if (LOCAL) whoChip(card);
    var x = btn('btn btn-round fbk-close', G.icon('close'), 'fbk.close', 'fbk-close'); G.tap(x, close); card.appendChild(x);

    var thumbs = G.el('div', 'fbk-thumbs');
    P.thumbs = ['up', 'down'].map(function (k) {
      var b = btn('btn fbk-thumb is-' + k, art(k), 'fbk.' + k, 'fbk-' + k);
      G.tap(b, function () { if (P.busy) return; P.thumb = P.thumb === k ? null : k; buzz(12); paint(); });
      thumbs.appendChild(b); return b;
    });
    card.appendChild(thumbs);

    var slot = G.el('div', 'fbk-slot');
    P.wave = G.el('div', 'fbk-wave fbk-bars', barsHtml(new Array(BARS).fill(0))); P.wave.setAttribute('aria-hidden', 'true'); slot.appendChild(P.wave);
    P.take = G.el('div', 'fbk-take');
    var play = btn('btn btn-round fbk-play', G.icon('play'), 'fbk.play', 'fbk-play');
    P.takeBars = G.el('div', 'fbk-bars'); P.time = G.el('span', 'fbk-time num');
    var bin = btn('btn btn-round fbk-bin', art('bin'), 'fbk.bin', 'fbk-bin');
    G.tap(play, function () { playParts(P.parts, play, P.takeBars); });
    G.tap(bin, function () { if (P.busy) return; stopPlaying(); P.parts = []; paint(); });
    [play, P.takeBars, P.time, bin].forEach(function (e) { P.take.appendChild(e); });
    slot.appendChild(P.take);
    P.text = G.el('textarea', 'fbk-text'); P.text.maxLength = TEXT_MAX; P.text.rows = 2; P.text.placeholder = G.t('fbk.ph');
    P.text.setAttribute('aria-label', G.t('fbk.pen')); P.text.dataset.act = 'fbk-text';
    P.text.addEventListener('input', paint);
    P.text.addEventListener('focus', function () { root.classList.add('is-typing'); });
    P.text.addEventListener('blur', function () { root.classList.remove('is-typing'); });
    slot.appendChild(P.text);
    card.appendChild(slot);

    var row = G.el('div', 'fbk-row');
    P.pen = btn('btn btn-round fbk-pen', art('pen'), 'fbk.pen', 'fbk-pen');
    G.tap(P.pen, function () { if (P.busy) return; P.typing = !P.typing || !!P.text.value.trim(); paint(); if (P.typing) P.text.focus(); });
    P.micWrap = G.el('div', 'fbk-micwrap');
    P.mic = btn('btn fbk-mic', art('mic'), 'fbk.mic', 'fbk-mic');
    P.ring = G.el('div', 'fbk-ring', '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="93"/></svg>');
    P.hand = G.el('div', 'fbk-hand', art('hand'));
    [P.ring, P.mic, P.hand].forEach(function (e) { P.micWrap.appendChild(e); });
    holdToTalk(P.mic);
    P.send = btn('btn btn-green btn-round fbk-send', G.icon('check'), 'fbk.send', 'fbk-send');
    G.tap(P.send, save);
    [P.pen, P.micWrap, P.send].forEach(function (e) { row.appendChild(e); });
    card.appendChild(row);
    P.note = G.el('div', 'fbk-note'); P.note.setAttribute('role', 'status'); card.appendChild(P.note);

    root.appendChild(card);
    // nothing typed or tapped here reaches the game under it
    ['keydown', 'keyup', 'keypress'].forEach(function (n) {
      root.addEventListener(n, function (ev) { ev.stopPropagation(); });
      window.addEventListener(n, keys, true);
    });
    root.addEventListener('contextmenu', function (ev) { if (!P || ev.target !== P.text) ev.preventDefault(); });
    P.inert = [].filter.call(stage.children, function (e) { return !e.inert; });
    P.inert.forEach(function (e) { e.inert = true; });
    stage.appendChild(root);
    paint();
    P.mic.focus({ preventScroll: true });
  }

  function paint() {
    if (!P) return;
    var rec = P.phase === 'rec' || P.phase === 'tail', any = !!(P.thumb || P.parts.length || P.text.value.trim());
    P.root.dataset.phase = P.phase;
    P.root.dataset.thumb = P.thumb || '';
    ['up', 'down'].forEach(function (k, i) { P.thumbs[i].classList.toggle('on', P.thumb === k); P.thumbs[i].setAttribute('aria-pressed', String(P.thumb === k)); });
    P.wave.hidden = !rec;
    P.take.hidden = rec || !P.parts.length;
    P.text.hidden = !P.typing;
    P.pen.classList.toggle('on', !!P.typing);
    if (P.parts.length && P.painted !== P.parts.length) {
      P.takeBars.innerHTML = barsHtml(toBars(P.parts.reduce(function (a, p) { return a.concat(p.levels); }, [])));
      P.time.textContent = mins(spoken());
    }
    P.painted = P.parts.length;
    var go = any && P.phase === 'idle' && !P.busy;
    P.send.classList.toggle('is-off', !go); P.send.setAttribute('aria-disabled', String(!go));
  }
  function spoken() { return P.parts.reduce(function (a, p) { return a + p.ms; }, 0); }
  function tell(line) { P.note.textContent = line ? G.t(line) : ''; }
  function later(fn, ms) { var p = P, t = R.setTimeout(function () { if (P === p) fn(); }, ms); p.timers.push(t); return t; }

  // who gives this note (only on the Mac). Two seconds of holding changes it: a child does not do that by accident.
  function whoChip(card) {
    var b = G.el('button', 'fbk-who'), t = 0;
    b.type = 'button'; b.dataset.act = 'fbk-who'; b.dataset.sfx = 'none';
    function show() {
      b.classList.toggle('is-steve', P.steve);
      b.innerHTML = '<span class="fbk-fill"></span>' + G.icon(P.steve ? 'star' : 'lock') + '<span class="fbk-whotext"><b></b><small></small></span>';
      b.querySelector('b').textContent = P.steve ? G.t('fbk.whoSteve') : (G.profile && G.profile.name) || G.t('fbk.whoKid');
      b.querySelector('small').textContent = G.t(P.steve ? 'fbk.whoSteveNote' : 'fbk.whoKidNote');
    }
    function off() { R.clearTimeout(t); t = 0; b.classList.remove('holding'); }
    function down() {
      if (t || P.busy || P.phase !== 'idle') return;
      b.classList.add('holding');
      t = later(function () {
        off();
        if (P.busy || P.phase !== 'idle') return;
        // what is already on the card was given by the other one: it is not carried over
        stopPlaying(); P.steve = !P.steve; P.parts = []; P.thumb = null; P.text.value = ''; P.typing = false; P.noteId = null;
        buzz(30); show(); paint();
      }, 2000);
    }
    b.addEventListener('pointerdown', down);
    b.addEventListener('keydown', function (ev) { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) down(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(function (n) { b.addEventListener(n, off); });
    show(); card.appendChild(b);
  }

  // ---------- hold to talk ----------
  function holdToTalk(b) {
    b.addEventListener('pointerdown', function (ev) {
      if (!P || ev.button > 0 || P.pid != null) return;
      ev.preventDefault(); P.pid = ev.pointerId;
      try { b.setPointerCapture(ev.pointerId); } catch (e) { /* the finger may slide off */ }
      press();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
      b.addEventListener(n, function (ev) { if (P && ev.pointerId === P.pid) { P.pid = null; release(); } });
    });
    b.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) press(); } });
    b.addEventListener('keyup', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); release(); } });
  }
  function press() {
    if (mic.ac && mic.ac.state === 'suspended') mic.ac.resume().catch(function () {});
    if (P && !P.busy && P.phase === 'asking') { P.want = true; return; } // let go and held again before the microphone was open
    if (!P || P.busy || P.phase !== 'idle') return;
    if (ALL_MS - spoken() < 1000) { nope(P.micWrap); return; }
    stopPlaying(); tell(null); P.hand.classList.remove('show');
    P.want = true; P.phase = 'asking'; paint();
    var p = P;
    micOpen().then(function (st) {
      if (P !== p) return;
      P.root.classList.remove('no-mic'); P.mic.innerHTML = art('mic');
      // the browser asked for the microphone and he let go to answer: show him to hold again
      if (!P.want) { P.phase = 'idle'; paint(); hint(); return; }
      record(st);
    }).catch(function (e) {
      if (P !== p) return;
      P.want = false; P.phase = 'idle'; P.root.classList.add('no-mic'); P.mic.innerHTML = art('micOff'); tell('fbk.noMic'); nope(P.micWrap); paint();
      console.warn('microphone', e && e.name);
    });
  }
  function record(st) {
    var type = mime(), chunks = [], levels = [], p = P, from = R.now(), max = Math.min(PART_MS, ALL_MS - spoken());
    var rec = new MediaRecorder(st, Object.assign({ audioBitsPerSecond: 48000 }, type ? { mimeType: type } : {}));
    P.rec = rec; P.until = null;
    rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = function () {
      R.cancelAnimationFrame(p.raf);
      if (P !== p) return;                                   // closed meanwhile: nothing is kept
      var end = R.now(), held = (P.until || end) - from;
      P.rec = null; P.phase = 'idle'; P.want = false; P.until = null; P.ring.style.setProperty('--p', 0); P.root.style.setProperty('--lv', 0);
      if (held < SHORT_MS || !chunks.length) hint();
      else P.parts.push({ blob: new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' }), ms: Math.round(end - from), levels: levels });
      paint();
    };
    rec.onerror = function () { if (P === p) stopRec(); };
    rec.start();
    P.phase = 'rec'; buzz(30); paint();
    var bars = P.wave.children, lastBar = 0;
    (function frame() {
      if (P !== p || P.rec !== rec) return;
      var t = R.now() - from, v = level();
      if (t - lastBar > 60) {
        lastBar = t; levels.push(v);
        for (var i = 0; i < bars.length; i++) bars[i].style.setProperty('--v', Math.max(0.08, levels[levels.length - bars.length + i] || 0));
      }
      P.ring.style.setProperty('--p', Math.min(1, t / max));
      P.root.style.setProperty('--lv', v.toFixed(2));
      P.raf = R.requestAnimationFrame(frame);
    })();
    later(function () { if (P.rec === rec) stopRec(); }, max);
  }
  function release() {
    if (!P) return;
    P.want = false;
    if (P.phase !== 'rec') return;
    P.phase = 'tail'; P.until = R.now(); paint();
    var rec = P.rec;
    later(function () { if (P.rec === rec) stopRec(); }, TAIL_MS);
  }
  function stopRec() { if (P && P.rec && P.rec.state !== 'inactive') P.rec.stop(); }
  function hint() { P.hand.classList.remove('show'); void P.hand.offsetWidth; P.hand.classList.add('show'); }
  function nope(e) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); }

  // ---------- keep it ----------
  function b64(blob) {
    return new Promise(function (res, rej) {
      var f = new FileReader();
      f.onload = function () { res(String(f.result).split(',').pop()); }; f.onerror = function () { rej(f.error); };
      f.readAsDataURL(blob);
    });
  }
  function sendToMac(n) {
    return Promise.all(n.parts.map(function (p) { return b64(p.blob).then(function (d) { return { data: d, type: p.blob.type, ms: p.ms, bars: p.bars }; }); })).then(function (parts) {
      return fetch('/__feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: { id: n.id, at: n.at, who: 'steve', thumb: n.thumb, text: n.text, where: n.where, parts: parts } }) });
    }).then(function (r) { if (!r.ok) throw new Error('serve.py answered ' + r.status); });
  }
  function save() {
    if (!P || P.busy || P.phase !== 'idle') return;
    var text = P.text.value.trim();
    if (!P.thumb && !P.parts.length && !text) return;
    stopPlaying(); P.busy = true; tell(null); paint();
    var p = P, pr = G.profile, kept;
    var n = { id: P.noteId || (P.noteId = uid()), at: Date.now(), thumb: P.thumb, text: text.slice(0, TEXT_MAX), where: P.where,
      parts: P.parts.map(function (x) { return { blob: x.blob, ms: x.ms, bars: toBars(x.levels) }; }) };
    if (P.steve) kept = sendToMac(n);
    else {
      if (pr && !pr.nid) { pr.nid = uid(); G.save(); }
      n.who = 'child'; n.owner = pr ? pr.nid : null; n.name = pr ? pr.name || '' : ''; n.pic = pr ? G.partnerId() : null; n.heard = false;
      kept = store.put(n);
      // ask the browser not to clear them when the tablet runs low on room
      if (!MEMORY) try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { /* not offered */ }
    }
    kept.then(function () { if (P === p) thanks(); }, function (e) {
      console.warn('note not saved', e);
      if (P !== p) return;
      P.busy = false; tell('fbk.fail'); nope(P.send); paint();
    });
  }
  function thanks() {
    micClose(); buzz(40);
    P.root.classList.add('is-thanks');
    var t = G.el('div', 'fbk-thanks');
    for (var i = 0; i < 14; i++) {
      var s = G.el('i', 'fbk-star', G.icon('star'));
      s.style.setProperty('--a', (i * 360 / 14) + 'deg'); s.style.setProperty('--d', (230 + (i % 3) * 70) + 'px');
      s.style.setProperty('--h', ['var(--aur-1)', 'var(--aur-3)', 'var(--gold)', 'var(--aur-6)'][i % 4]);
      t.appendChild(s);
    }
    t.appendChild(P.friend);
    t.appendChild(G.el('div', 'title fbk-tak', G.t('fbk.thanks')));
    P.root.appendChild(t);
    later(close, 1500);
  }
  function close() {
    if (!P) return;
    var p = P; P = null;
    ['keydown', 'keyup', 'keypress'].forEach(function (n) { window.removeEventListener(n, keys, true); });
    stopPlaying(); p.timers.forEach(function (t) { R.clearTimeout(t); }); R.cancelAnimationFrame(p.raf);
    if (p.rec && p.rec.state !== 'inactive') { try { p.rec.stop(); } catch (e) { /* stopped already */ } }
    micClose();
    p.inert.forEach(function (e) { e.inert = false; });
    p.root.remove();
    G.clock.resume();
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return;
    if (P) { P.want = false; P.pid = null; stopRec(); }
    stopPlaying();
  });

  // ---------- the button ----------
  var button = null;
  // called by G.go for every screen: each has its own free corner (css/feedback.css)
  function place(screen) {
    if (P) close();       // the game went on by itself: never leave a card over another screen
    stopPlaying();
    if (!on() || screen === 'try') { if (button) { button.remove(); button = null; } return; }
    if (!button) {
      button = btn('btn btn-round fbk-btn', art('bubble'), 'fbk.open', 'feedback');
      G.tap(button, open);
      document.getElementById('stage').appendChild(button);
    }
    button.dataset.on = screen;
  }

  // ---------- the grown-ups' page: listen, and delete ----------
  var side = 'child';    // on the Mac the tab also has 'steve'
  function when(at) {
    try { return new Date(at).toLocaleString(G.LOCALE[G.lang], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return new Date(at).toDateString(); }
  }
  function line(text, cls) { var x = G.el('div', 'fbn-text' + (cls ? ' ' + cls : '')); x.textContent = text; return x; }
  function noteRow(n, steve, rerender) {
    var parts = n.parts || [], r = G.el('div', 'fbn-row' + (!steve && !n.heard ? ' is-new' : '') + (n.done ? ' is-done' : ''));
    r.dataset.note = n.id;
    r.appendChild(n.pic && G.creatures[n.pic] ? G.picture(n.pic, 'fbn-pic') : G.el('div', 'fbn-pic fbn-nopic', G.icon(steve ? 'star' : 'paw')));
    r.appendChild(G.el('div', 'fbn-thumb is-' + (n.thumb === 'up' || n.thumb === 'down' ? n.thumb : 'none'), n.thumb === 'up' || n.thumb === 'down' ? art(n.thumb) : ''));
    var mid = G.el('div', 'fbn-mid'), top = G.el('div', 'fbn-top'), nm = G.el('b'), wh = G.el('span');
    nm.textContent = steve ? 'Steve' : n.name || G.t('fbk.noName'); wh.textContent = when(n.at) + ' · ' + placeName(n.where);
    top.appendChild(nm); top.appendChild(wh); mid.appendChild(top);
    function heard() { if (steve || n.heard) return; n.heard = true; store.put(n).catch(function (e) { console.warn(e); }); }
    if (parts.length) {
      var row = G.el('div', 'fbn-sound'), b = btn('btn btn-round fbk-play', G.icon('play'), 'fbk.play', 'note-play'), bars = G.el('div', 'fbk-bars');
      bars.innerHTML = barsHtml(toBars(parts.reduce(function (a, p) { return a.concat(p.bars || []); }, [])));
      G.tap(b, function () { playParts(parts, b, bars, function () { heard(); r.classList.remove('is-new'); }); });
      row.appendChild(b); row.appendChild(bars); row.appendChild(G.el('span', 'fbk-time num', mins(parts.reduce(function (a, p) { return a + (p.ms || 0); }, 0))));
      mid.appendChild(row);
      if (steve) mid.appendChild(n.words ? line(n.words) : line(G.t(n.words_error ? 'fbk.noWords' : 'fbk.writing'), 'is-wait'));
    } else heard();      // a thumb or a typed note is seen as soon as it is on the page
    if (n.text) mid.appendChild(line(n.text));
    if (n.done) mid.appendChild(line(G.t('fbk.done') + (n.done.what ? ': ' + n.done.what : ''), 'is-wait'));
    r.appendChild(mid);
    if (!steve) {
      var del = btn('btn btn-danger fbn-del', art('bin') + '<span></span>', 'fbk.del', 'note-delete'), lab = del.querySelector('span'), armed = false;
      lab.textContent = G.t('fbk.del');
      G.tap(del, function () {
        if (!armed) {
          armed = true; del.classList.add('armed'); lab.textContent = G.t('fbk.delSure');
          setTimeout(function () { armed = false; del.classList.remove('armed'); lab.textContent = G.t('fbk.del'); }, 4000);
          return;
        }
        stopPlaying(); store.del(n.id).then(rerender, function (e) { console.error(e); rerender(); });
      });
      r.appendChild(del);
    }
    return r;
  }
  function tab(body, rerender) {
    stopPlaying();
    var steve = LOCAL && side === 'steve', head = G.el('div', 'fbn-head');
    if (LOCAL) {
      var seg = G.el('div', 'seg');
      [['child', 'fbk.kids'], ['steve', 'fbk.whoSteve']].forEach(function (o) {
        var b = G.el('button', 'seg-btn' + (o[0] === side ? ' on' : ''), G.t(o[1])); b.type = 'button'; b.dataset.act = 'notes-' + o[0];
        G.tap(b, function () { side = o[0]; rerender(); }); seg.appendChild(b);
      });
      head.appendChild(seg);
    }
    if (steve) head.appendChild(G.el('div', 'set-note', G.t('fbk.steveNote')));
    if (LOCAL) body.appendChild(head);
    var list = G.el('div', 'fbn-list'); body.appendChild(list);
    var got = steve ? fetch('/__feedback-notes', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('serve.py answered ' + r.status); return r.json(); }).then(function (j) { return j.notes; }) : store.all();
    got.then(function (a) {
      if (!list.isConnected) return;
      if (!a.length) { list.appendChild(G.el('div', 'pa-empty', G.t('fbk.none'))); return; }
      a.forEach(function (n) { list.appendChild(noteRow(n, steve, rerender)); });
      // his words are being written out: look again in a moment
      if (steve && a.some(function (n) { return n.parts.length && !n.words && !n.words_error; })) setTimeout(function () { if (list.isConnected && !playing) rerender(); }, 4000);
    }).catch(function (e) { console.warn('notes', e); if (list.isConnected) list.appendChild(G.el('div', 'pa-empty', G.t('fbk.broken'))); });
  }

  G.feedback = {
    on: on, place: place, open: open, close: close, tab: tab, forget: forget, placeName: placeName, where: where,
    // the switch on the Test tab
    setOn: function (v) { G.settings.feedback = !!v; G.save(); place(G.current()); },
    entered: function (name, params) { last = { name: name, params: params || null }; },
    // does the grown-ups' page show the tab: the button is on, or there are notes from when it was
    wanted: function () { return on() ? Promise.resolve(true) : store.all().then(function (a) { return a.length > 0; }, function () { return false; }); },
    // made-up notes for the try link: a recorded game line stands in for a child's voice
    sample: function () {
      if (!MEMORY || mem.length) return Promise.resolve();
      var dir = 'assets/voice/da/';
      return fetch(dir + 'index.json').then(function (r) { return r.json(); }).then(function (ix) {
        var lines = Object.keys(ix).filter(function (s) { return s.length > 20 && s.length < 45 && s.indexOf('[en]') !== 0; }).slice(0, 2);
        return Promise.all(lines.map(function (s) { return fetch(dir + ix[s]).then(function (r) { return r.blob(); }); }));
      }).then(function (blobs) {
        function wave(k) { var a = []; for (var i = 0; i < BARS; i++) a.push(0.15 + 0.7 * Math.abs(Math.sin(i * 0.55 + k) * Math.cos(i * 0.21 + k))); return a; }
        var t = Date.now(), min = 60000;
        mem = [
          { id: 's1', who: 'child', at: t - 9 * min, name: 'Test', pic: 'mosli', thumb: 'up', text: '', heard: false, where: { screen: 'battle', wild: 'crabbi', region: 'bay' }, parts: [{ blob: blobs[0], ms: 2400, bars: wave(1) }] },
          { id: 's2', who: 'child', at: t - 55 * min, name: 'Test', pic: 'mosli', thumb: 'down', text: '', heard: false, where: { screen: 'map' }, parts: [{ blob: blobs[1], ms: 2600, bars: wave(2.2) }] },
          { id: 's3', who: 'child', at: t - 26 * 60 * min, name: 'Test', pic: 'mosli', thumb: 'up', text: 'jeg vil have en drage', heard: true, where: { screen: 'camp' }, parts: [] }
        ];
      });
    },
    _state: function () { return P && { phase: P.phase, thumb: P.thumb, parts: P.parts.length, ms: spoken(), steve: P.steve, busy: P.busy }; }
  };
})();
