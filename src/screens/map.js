/* Map: the island from above, one marker per region, today's sightings in bobbing bubbles. SPEC.md 7, screen 4. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: { 'map.nothing': 'Her er ingen at træne med endnu', 'map.hint': 'Tryk på et GroMonster for at møde det.', 'map.camp': 'Lejren', 'map.train': 'Træn', 'map.team': 'Holdets power', 'map.tough': 'Meget stærk!', 'map.other': 'Vælg en anden', 'map.fight': 'Kæmp alligevel' },
    en: { 'map.nothing': 'Nobody to train with here yet', 'map.hint': 'Tap a GroMonster to meet it.', 'map.camp': 'Camp', 'map.train': 'Train', 'map.team': 'Team power', 'map.tough': 'Very strong!', 'map.other': 'Pick another', 'map.fight': 'Fight anyway' }
  });
  // share of the 1536 x 1024 picture -> stage pixels (cover: 1280 x 853, 26.7 px cut top and bottom)
  function spot(x, y) { return { x: x * 1280, y: y * 853.33 - 26.67 }; }
  // where sighting bubbles sit for each region (stage pixels), chosen to keep names and other markers clear
  var BUBBLES_OLD = {
    bay: [[430, 476], [566, 550], [262, 548]], forest: [[404, 322], [548, 392], [108, 498]], volcano: [[505, 160], [628, 250]],
    snow: [[812, 116], [520, 118]], sky: [[1172, 238], [900, 230]], cave: [[1180, 540], [930, 300]], swamp: [[738, 548], [1030, 520]]
  };
  var PLACES_NEW = {
    bay: { x: 327, y: 690 }, camp: { x: 703, y: 700 }, forest: { x: 1081, y: 682 },
    volcano: { x: 1029, y: 262 }, snow: { x: 737, y: 400 }, swamp: { x: 285, y: 445 },
    cave: { x: 260, y: 235 }, sky: { x: 880, y: 90 }
  };
  var BUBBLES_NEW = {
    bay: [[430, 588], [190, 650], [600, 515]], forest: [[925, 640], [1200, 600], [1060, 540]], volcano: [[1172, 215], [880, 280]],
    snow: [[585, 360], [905, 430]], swamp: [[425, 400], [130, 440]], cave: [[420, 212], [95, 290]], sky: [[715, 125], [1010, 105]]
  };
  var MIST_NEW = {
    forest: [1060, 560, 190, 130], volcano: [1110, 190, 170, 120], snow: [790, 350, 170, 110],
    swamp: [340, 400, 170, 90], cave: [200, 170, 170, 110], sky: [870, 110, 140, 95]
  };
  var ROAD_NEW = {
    bay: [[703, 745], [600, 742], [520, 725], [430, 735], [327, 727]],
    forest: [[703, 745], [830, 755], [960, 740], [1081, 717]],
    fToFork: [[1081, 717], [1100, 690], [1055, 655], [1100, 620], [1112, 560], [1085, 480], [1110, 410]],
    forkToV: [[1110, 410], [1130, 370], [1080, 335], [1000, 325], [1029, 299]],
    forkToSnow: [[1110, 410], [1080, 415], [960, 440], [850, 455], [737, 444]],
    sToSw: [[650, 450], [590, 480], [600, 525], [550, 560], [440, 560], [350, 525], [285, 482]],
    swToC: [[200, 485], [120, 460], [100, 415], [90, 365], [145, 325], [190, 295], [260, 272]],
    cToSky: [[400, 275], [520, 295], [632, 263], [680, 235], [718, 212], [740, 184], [772, 170], [800, 152], [880, 127]]
  };
  function placeOf(id, r) {
    if (G.screensNew && PLACES_NEW[id]) return PLACES_NEW[id];
    return id === 'camp' ? spot(G.CAMP_SPOT.x, G.CAMP_SPOT.y) : spot(r.x, r.y);
  }
  function smoothPath(pts) {
    if (!pts || pts.length < 2) return '';
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    if (pts.length === 2) return d + ' L' + pts[1][0] + ' ' + pts[1][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i > 0 ? i - 1 : i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + p2[0] + ' ' + p2[1];
    }
    return d;
  }
  function roadPath(rid) {
    if (rid === 'bay') return smoothPath(ROAD_NEW.bay);
    if (rid === 'forest') return smoothPath(ROAD_NEW.forest);
    var pts = ROAD_NEW.forest.concat(ROAD_NEW.fToFork.slice(1));
    if (rid === 'volcano') return smoothPath(pts.concat(ROAD_NEW.forkToV.slice(1)));
    pts = pts.concat(ROAD_NEW.forkToSnow.slice(1));
    if (rid === 'swamp' || rid === 'cave' || rid === 'sky') pts = pts.concat(ROAD_NEW.sToSw);
    if (rid === 'cave' || rid === 'sky') pts = pts.concat(ROAD_NEW.swToC);
    if (rid === 'sky') pts = pts.concat(ROAD_NEW.cToSky);
    return smoothPath(pts);
  }
  var S = null;

  function say(el, text, ms) {
    var b = G.el('div', 'map-say pop-in', text);
    el.appendChild(b); G.say(text);
    setTimeout(function () { b.classList.add('out'); setTimeout(function () { b.remove(); }, 300); }, ms || 2400);
  }
  // What a closed place needs: the bolt, the number and its name, for 2.5 seconds. One at a time.
  var TELL_MS = 2500;
  function hush() { if (S && S.told) { clearTimeout(S.told.timer); S.told.mk.classList.remove('is-told'); S.told.el.remove(); S.told = null; } }
  function tell(rid, mk) {
    if (!S || S.tough) return;
    hush();
    var r = G.regions[rid], p = placeOf(rid, r);
    var el = G.el('div', 'mk-need', '<span class="mn-num">' + G.icon('bolt') + '<b class="num">' + r.need + '</b></span><span>' + G.tx(r.name) + '</span>');
    el.setAttribute('aria-hidden', 'true');
    S.root.appendChild(el);
    var half = el.offsetWidth / 2, up = p.y - 52 - el.offsetHeight;
    el.style.left = Math.max(half + 12, Math.min(1268 - half, p.x)) + 'px';
    el.style.top = (up >= 112 ? up : p.y + 52) + 'px';   // the top row belongs to the buttons
    mk.classList.add('is-told');
    S.told = { mk: mk, el: el, timer: setTimeout(hush, TELL_MS) };
  }
  // a friend on the map is there to train with: an even match, as in screens/battle.js
  function isSpar(id) { return !!S && (S.spar || []).indexOf(id) >= 0; }
  function powerOf(id) { return isSpar(id) ? G.fighters()[0].kraft : G.metKraft(id); }
  function odds(id) { return !isSpar(id) && G.Battle && G.Battle.outlook ? G.Battle.outlook(G.fighters(), powerOf(id)) : 'ok'; }
  function oddsPill(id, cls) {
    var o = odds(id), h = G.kraftPill(powerOf(id), cls + ' odds-' + o);
    return o === 'red' ? h.replace(/<svg[\s\S]*?<\/svg>/, G.icon('warn')) : h;
  }
  // one that is far too strong: the two and their power side by side, before the battle. He may still fight it.
  function toughCard(id) {
    closeTough();
    var lead = G.fighters().slice().sort(function (a, b) { return b.kraft - a.kraft; })[0];
    var veil = G.el('div', 'ov-veil'), box = G.el('div', 'tough panel pop-in');
    box.appendChild(G.el('div', 'tough-head title', G.icon('warn') + G.t('map.tough')));
    var vs = G.el('div', 'tough-vs'), me = G.el('div', 'tough-side'), it = G.el('div', 'tough-side is-wild');
    me.appendChild(G.picture(lead.id)); me.insertAdjacentHTML('beforeend', G.kraftPill(lead.kraft));
    it.appendChild(G.picture(id, G.stageOf(id) ? '' : 'shadow')); it.insertAdjacentHTML('beforeend', oddsPill(id, ''));
    vs.appendChild(me); vs.appendChild(it); box.appendChild(vs);
    var row = G.el('div', 'tough-btns');
    var no = G.el('button', 'btn btn-gold', G.icon('map') + G.t('map.other')), yes = G.el('button', 'btn', G.icon('bolt') + G.t('map.fight'));
    no.dataset.act = 'tough-no'; yes.dataset.act = 'tough-yes';
    G.tap(no, closeTough); G.tap(veil, closeTough, 'none'); G.tap(yes, function () { closeTough(); fight(id); });
    row.appendChild(no); row.appendChild(yes); box.appendChild(row);
    S.root.appendChild(veil); S.root.appendChild(box);
    S.tough = function () { veil.remove(); box.remove(); };
  }
  function closeTough() { if (S && S.tough) { S.tough(); S.tough = null; } }
  // new screens: his own one walks there first (at most a second, a tap ends it), then the battle starts.
  // The battle never depends on the walk: an error in it, or 1.5 seconds without an end, starts the battle too
  var WALK_END_MS = 1500;
  function travel(regionId, wildId, params) {
    var my = S;
    function go() {
      if (my) { if (my.gone || S !== my) return; my.gone = true; clearTimeout(my.walkEnd); }
      G.go('battle', params);
    }
    if (!my || !my.life) { go(); return; }
    clearTimeout(my.walkEnd); my.walkEnd = setTimeout(go, WALK_END_MS);
    try { my.life.walk(regionId, wildId, go); } catch (err) { console.warn('map walk', err); go(); }
  }
  function meet(wildId) { if (isSpar(wildId)) travel(G.creatures[wildId].region, wildId, { wildId: wildId, regionId: G.creatures[wildId].region, mode: 'train', even: true }); else if (odds(wildId) === 'red') toughCard(wildId); else fight(wildId); }
  function fight(wildId) {
    travel(G.creatures[wildId].region, wildId, { wildId: wildId, regionId: G.creatures[wildId].region, mode: 'catch' });
  }
  function train(regionId, mk) {
    var friends = G.wildIds().filter(function (id) { return G.creatures[id].region === regionId && G.isCaught(id) && !G.onTeam(id); });
    if (!friends.length) { G.sfx('locked'); say(mk, G.t('map.nothing')); return; }
    travel(regionId, null, { wildId: G.pick(friends), regionId: regionId, mode: 'train' });
  }

  G.screens.map = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      S = { root: root };
      var highlight = params && params.highlight;
      var isNew = !!G.screensNew;
      var BUBBLES = isNew ? BUBBLES_NEW : BUBBLES_OLD;
      G.music('map');
      G.preloadCast();
      root.appendChild(G.el('div', isNew ? 'bg bg-map-new' : 'bg bg-map'));
      var mistLayer = null;
      if (isNew) { mistLayer = G.el('div', 'map-mist'); root.appendChild(mistLayer); }
      else {
        var wc = G.el('canvas', 'weather'); root.appendChild(wc);
        S.weather = G.weather(wc, 'clouds');
      }
      var links = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); links.setAttribute('class', 'map-links'); root.appendChild(links);
      var layer = G.el('div', 'map-layer'); root.appendChild(layer);
      var met = [], shadows = [];   // for the life on the map: the ones he has met, and the shadows
      G.ensureDaily();
      var show = G.mapWild(), wild = show.ids; S.spar = show.spar;
      // the one obvious next adventure: of those he has not beaten today, the one he met least recently, then the
      // weakest (slice 10: the same wild one stops coming back)
      function nextOf(ids) {
        var open = ids.filter(function (id) { return isSpar(id) || !(G.beatenToday(id) || G.legendReady(id)); });
        // one that is far too strong is never the big one while there is another he can meet
        return open.slice().sort(function (a, b) { return (odds(a) === 'red') - (odds(b) === 'red') || G.lostToday(a) - G.lostToday(b) || isSpar(a) - isSpar(b) || G.metOrder(a) - G.metOrder(b) || open.indexOf(a) - open.indexOf(b); })[0] || null;
      }
      var hero = nextOf(wild);
      var tk = G.teamKraft();
      // team power: just the number
      var bar = G.el('div', 'team-bar team-num panel', '<span class="tb-ico">' + G.icon('bolt') + '</span><b class="num">' + tk + '</b>');
      bar.setAttribute('aria-label', G.t('map.team') + ' ' + tk);
      root.appendChild(bar);

      // camp
      var cp = placeOf('camp');
      var camp = G.el('button', 'mk mk-camp', '<span class="mk-ico">' + G.icon('camp') + '</span><span class="mk-name">' + G.t('map.camp') + '</span>');
      camp.style.left = cp.x + 'px'; camp.style.top = cp.y + 'px';
      camp.dataset.act = 'go-camp';
      G.tap(camp, function () { G.go('camp'); });
      layer.appendChild(camp);

      Object.keys(G.regions).forEach(function (rid) {
        var r = G.regions[rid], p = placeOf(rid, r), locked = !G.unlocked(rid), opening = highlight === rid && !locked;
        if (mistLayer && MIST_NEW[rid] && (locked || opening)) {
          var me = MIST_NEW[rid], m = G.el('div', 'mist-cloud mist-' + rid + (opening ? ' is-opening' : ''));
          m.style.left = (me[0] - me[2]) + 'px'; m.style.top = (me[1] - me[3]) + 'px';
          m.style.width = (me[2] * 2) + 'px'; m.style.height = (me[3] * 2) + 'px';
          mistLayer.appendChild(m);
          if (opening) {
            S.mistRaf = requestAnimationFrame(function () {
              S.mistRaf = requestAnimationFrame(function () { if (S) m.classList.add('is-gone'); });
            });
          }
        }
        var mine = wild.filter(function (id) { return G.creatures[id].region === rid; });
        var canTrain = G.wildIds().some(function (id) { return G.creatures[id].region === rid && G.isCaught(id) && !G.onTeam(id); });
        var mk = G.el('button', 'mk mk-region' + (locked ? ' locked' : mine.length ? ' has-sight' : ' quiet') + (opening ? ' highlight' : ''));
        mk.style.left = p.x + 'px'; mk.style.top = p.y + 'px';
        mk.dataset.act = 'region-' + rid;
        // a closed place is only a faint lock, so the open ones stand out. Pointing at it or tapping it tells what it needs
        mk.innerHTML = '<span class="mk-ico">' + G.icon(locked ? 'lock' : rid) + '</span>' +
          (!locked ? '<span class="mk-name">' + G.tx(r.name) + (!mine.length && canTrain ? '<small>' + G.t('map.train') + '</small>' : '') + '</span>' : '');
        G.tap(mk, function () {
          if (locked) { tell(rid, mk); G.sfx('locked'); mk.classList.remove('wobble'); void mk.offsetWidth; mk.classList.add('wobble'); return; }
          if (mine.length) { meet(hero && mine.indexOf(hero) >= 0 ? hero : nextOf(mine) || mine[0]); return; }
          train(rid, mk);
        }, locked ? 'none' : undefined);
        layer.appendChild(mk);
        if (locked) {
          mk.setAttribute('aria-label', G.tx(r.name) + ', ' + G.t('map.team') + ' ' + r.need);
          mk.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') tell(rid, mk); });
        }
        // one bubble per wild one, with its power: he can judge a battle before he starts it
        mine.forEach(function (id, k) {
          var c = G.creatures[id], seen = !!G.stageOf(id), isHero = id === hero, beat = !isSpar(id) && (G.beatenToday(id) || G.legendReady(id));
          var b = G.el('button', 'sight-bubble' + (isHero ? ' hero' : ' second') + (beat ? ' beaten' : '') + ' ' + G.tierClass(id) + (G.tierOf(id) >= 3 && !beat ? ' special' : ''));
          var at = (BUBBLES[rid] || [])[k] || [p.x + 150 * (k + 1), p.y];
          b.style.left = at[0] + 'px'; b.style.top = at[1] + 'px';
          if (!isNew) {
            var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            ln.setAttribute('x1', p.x); ln.setAttribute('y1', p.y); ln.setAttribute('x2', at[0]); ln.setAttribute('y2', at[1]);
            links.appendChild(ln);
          }
          if (isHero) {
            // a glowing dotted trail from camp to today's next adventure
            var d;
            if (isNew) d = roadPath(rid);
            else {
              var mx = (cp.x + at[0]) / 2, my = (cp.y + at[1]) / 2 - 70;
              d = 'M' + cp.x + ' ' + cp.y + ' Q' + mx + ' ' + my + ' ' + at[0] + ' ' + at[1];
            }
            (isNew ? ['trail-glow', 'trail-ink', 'trail', 'trail-b'] : ['trail-glow', 'trail-ink', 'trail']).forEach(function (cls) {
              var pth = document.createElementNS('http://www.w3.org/2000/svg', 'path'); pth.setAttribute('d', d); pth.setAttribute('class', cls); links.appendChild(pth);
            });
          }
          b.style.animationDelay = (-k * 0.7) + 's';
          b.dataset.act = 'sighting-' + id;
          if (G.tierOf(id) >= 3 && !beat) b.appendChild(G.tierRays('sb-rays'));
          var inner = G.el('span', 'sb-in'); b.appendChild(inner);
          inner.appendChild(G.picture(id, seen ? '' : 'shadow'));
          if (G.showsPower(id)) inner.appendChild(G.el('span', 'sb-pow pow-' + c.power, G.powers[c.power].icon));
          inner.insertAdjacentHTML('beforeend', G.tierMark(id, 'sb-tier'));
          if (beat) inner.appendChild(G.el('span', 'sb-beat', G.icon('check')));
          else if (isSpar(id)) inner.appendChild(G.el('span', 'sb-beat', G.icon('paw')));
          // slice 8: once today's friend is picked, one he beat can not be a friend before tomorrow: it sleeps until then
          if (beat && G.friendToday()) G.sleepMark(b);
          b.insertAdjacentHTML('beforeend', oddsPill(id, 'sb-kraft'));
          G.tap(b, function () { meet(id); });
          layer.appendChild(b);
          (seen && !beat ? met : shadows).push({ id: id, inner: inner, x: at[0], y: at[1], big: isHero });
        });
      });
      if (isNew && G.alive) S.life = G.alive.map(root, layer, { bubbles: met, shadows: shadows, before: links, roadPath: roadPath, placeOf: placeOf });
      G.homeButton(root, function () { G.go('camp'); });
      // the guardian of the region at its gate (src/guardian.js, off unless its switch is on): true when it has said what there is to say
      if (G.guardian && G.guardian.onMap(root, layer, { placeOf: placeOf, roadPath: isNew ? roadPath : null, highlight: highlight, won: params && params.guardianWon })) return;
      // from the power at camp: the place that opens next tells what it needs
      if (highlight && G.regions[highlight] && !G.unlocked(highlight)) tell(highlight, layer.querySelector('[data-act="region-' + highlight + '"]'));
      if (highlight && G.regions[highlight]) G.say(G.tx(G.regions[highlight].name));
      else if (hero) G.say(G.t('map.hint'));
    },
    exit: function () {
      if (S && S.mistRaf) cancelAnimationFrame(S.mistRaf);
      if (S && S.weather) S.weather.destroy();
      if (S) clearTimeout(S.walkEnd);
      if (S && S.life) S.life.stop();
      hush();
      S = null;
    }
  };
})();
