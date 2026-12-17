/* Scholar's Stash – saved kits, cards, activity log and the planner. Everything stays in this browser. */
(function () {
  'use strict';
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var id = function (p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };

  /* ---------- dates (always local) ---------- */
  function str(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function today() { return str(new Date()); }
  function add(s, n) { var d = parse(s); d.setDate(d.getDate() + n); return str(d); }
  function diff(a, b) { return Math.round((parse(b) - parse(a)) / 864e5); }
  function nice(s, o) { return parse(s).toLocaleDateString(undefined, o || { weekday: 'short', day: 'numeric', month: 'short' }); }

  /* ---------- planner ---------- */
  var GAPS = { early: [2, 7, 21], week: [1, 3], night: [1] };
  function typeFor(days) { return days > 7 ? 'early' : days > 1 ? 'week' : 'night'; }
  function item(s, topic, kind, mins, extra) { return Object.assign({ id: id('i'), subject: s.key, topic: topic, kind: kind, mins: mins, done: false }, extra || {}); }
  function topicsOf(s) { return s.topics.length ? s.topics : ['Core topics', 'Weak spots', 'Exam-style questions']; }
  function hhmm(m) { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }

  /* One-night mode: clock-time blocks, weakest subjects first, sleep included. */
  function nightPlan(kit, doneLearn) {
    var sameDay = kit.subjects.every(function (s) { return diff(today(), s.date) <= 0; });
    var t = kit.startAt, left = Math.round(kit.hours * 60), items = [], queue = [], subs = kit.subjects.slice().sort(function (a, b) { return a.level - b.level; });
    var longest = Math.max.apply(0, subs.map(function (s) { return topicsOf(s).length; }));
    for (var i = 0; i < longest; i++) subs.forEach(function (s) { var tp = topicsOf(s)[i]; if (tp && !doneLearn[s.key + tp]) queue.push([s, tp]); });
    function push(s, topic, kind, mins) { items.push(item(s, topic, kind, mins, { at: hhmm(t) })); t += mins; left -= mins; }
    var gen = { key: '' };
    if (left >= 60) push(gen, sameDay ? 'Pick the topics worth the most marks' : 'Triage: star the topics worth the most marks', 'prep', 15);
    var reserve = left >= 150 ? 75 : left >= 60 ? 30 : 0, blocks = 0, ate = false;
    while (queue.length && left - reserve >= 45) {
      var n = queue.shift(); push(n[0], n[1], sameDay ? 'recall' : 'learn', 45); blocks++;
      if (blocks === 3 && !ate && left - reserve >= 75 && queue.length) { push(gen, 'Eat something. Walk around. Phone stays away', 'break', 30); ate = true; }
      else if (left - reserve >= 55 && queue.length) { push(gen, 'Breathe, stretch, water', 'break', 10); }
    }
    if (reserve === 75) push(subs[0], 'Exam-style questions', 'paper', 45);
    if (reserve) push(gen, 'Write a one-page recap sheet', 'recap', 30);
    var plan = [{ date: today(), items: items }];
    if (!sameDay) {
      items.push(item(gen, 'Sleep. It is when your brain files all of this', 'sleep', 0, { at: hhmm(t) }));
      plan.push({ date: add(today(), 1), items: [item(gen, 'Read the recap sheet once, eat, pack your bag', 'recap', 20)] });
    }
    return { plan: plan, skipped: queue.map(function (q) { return { subject: q[0].key, topic: q[1] }; }) };
  }

  /* Day-by-day mode: learn, spaced recall, past papers, final recap. */
  function dayPlan(kit, doneLearn, start) {
    var subs = kit.subjects.filter(function (s) { return diff(start, s.date) >= 0; }).map(function (s) {
      var span = Math.max(1, diff(start, s.date)), learn = topicsOf(s).filter(function (t) { return !doneLearn[s.key + t]; });
      return { s: s, span: span, learn: learn, papers: span >= 21 ? 3 : span >= 10 ? 2 : span >= 3 ? 1 : 0 };
    });
    var span = Math.max.apply(0, subs.map(function (x) { return x.span; }).concat(1));
    var cap = Math.max(1, Math.round(kit.hours * 60 / 55)), gaps = GAPS[kit.type], due = [], plan = [], skipped = [];
    /* topics already learned still deserve one more recall */
    kit.subjects.forEach(function (s) { topicsOf(s).forEach(function (t) { if (doneLearn[s.key + t]) due.push({ s: s, t: t, from: 1 }); }); });
    for (var d = 0; d < span; d++) {
      var day = { date: add(start, d), items: [] }, room = cap;
      if (kit.type === 'early' && d % 7 === 6 && span > 10) { room = Math.max(1, Math.floor(cap / 2)); day.note = 'Lighter day'; }
      subs.forEach(function (x) { if (d === x.span - 1 && x.span > 1) { day.items.push(item(x.s, 'Final recap and recap sheet', 'recap', 50)); room--; } });
      var learned = {}, pace = {};
      subs.forEach(function (x) { var left = x.span - 1 - d; pace[x.s.key] = Math.ceil(x.learn.length / Math.max(1, Math.ceil(left * .7))); });
      while (room > 0) {
        var pick = null, best = -1;
        due.forEach(function (r, i) { var sp = diff(start, r.s.date); if (r.from <= d && d < sp - 1) { var sc = 3 + (d - r.from) * .2; if (sc > best) { best = sc; pick = { r: i }; } } });
        subs.forEach(function (x) {
          var left = x.span - 1 - d; if (left < 0 || (left === 0 && x.span > 1)) return;
          if (x.learn.length) {
            if ((learned[x.s.key] || 0) < pace[x.s.key]) {
              var sc = 2 + x.learn.length / Math.max(1, left) * (4 - x.s.level) - (learned[x.s.key] || 0) * .3;
              if (sc > best) { best = sc; pick = { l: x }; }
            }
          }
          if (x.papers && d >= x.span * .55 && !day.items.some(function (i) { return i.kind === 'paper' && i.subject === x.s.key; })) {
            var sp2 = 2.6 + x.papers / Math.max(1, left) * 3; if (sp2 > best) { best = sp2; pick = { p: x }; }
          }
        });
        if (!pick) break;
        if (pick.p) { day.items.push(item(pick.p.s, 'Past paper, timed', 'paper', 50)); pick.p.papers--; }
        else if (pick.l) {
          var t = pick.l.learn.shift(), k = pick.l.s.key; learned[k] = (learned[k] || 0) + 1;
          day.items.push(item(pick.l.s, t, 'learn', 50));
          gaps.forEach(function (g) { due.push({ s: pick.l.s, t: t, from: d + g }); });
        } else { var r = due.splice(pick.r, 1)[0]; day.items.push(item(r.s, r.t, 'recall', 25)); room += .5; }
        room--;
      }
      if (day.items.length) plan.push(day);
    }
    subs.forEach(function (x) { x.learn.forEach(function (t) { skipped.push({ subject: x.s.key, topic: t }); }); });
    return { plan: plan, skipped: skipped };
  }

  function makePlan(kit, doneLearn) {
    doneLearn = doneLearn || {};
    var far = Math.max.apply(0, kit.subjects.map(function (s) { return diff(today(), s.date); }));
    return far <= 1 ? nightPlan(kit, doneLearn) : dayPlan(kit, doneLearn, today());
  }

  /* ---------- kits ---------- */
  var S = window.Store = {
    read: read, write: write, id: id, today: today, add: add, diff: diff, nice: nice, parse: parse, typeFor: typeFor, makePlan: makePlan,
    kits: function () { return read('ss.kits.v1', []); },
    kit: function (k) { return S.kits().filter(function (x) { return x.id === k; })[0]; },
    saveKit: function (kit) { var a = S.kits(), i = a.findIndex(function (x) { return x.id === kit.id; }); if (i < 0) a.unshift(kit); else a[i] = kit; return write('ss.kits.v1', a); },
    removeKit: function (k) { write('ss.kits.v1', S.kits().filter(function (x) { return x.id !== k; })); },
    /* Keep finished sessions, spread everything else over the days left. */
    reshuffle: function (kit) {
      var done = {}, keep = [];
      kit.plan.forEach(function (d) {
        var f = d.items.filter(function (i) { return i.done; });
        f.forEach(function (i) { if (i.kind === 'learn' || i.kind === 'recall') done[i.subject + i.topic] = 1; });
        if (f.length) keep.push({ date: d.date, items: f, note: d.note });
      });
      var r = makePlan(kit, done);
      r.plan.forEach(function (d) { var same = keep.filter(function (k) { return k.date === d.date; })[0]; if (same) same.items = same.items.concat(d.items); else keep.push(d); });
      kit.plan = keep.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); kit.skipped = r.skipped; return kit;
    },
    /* ---------- cards: {subjectKey: [{id,q,a,box,due}]} ---------- */
    cards: function () { return read('ss.cards.v1', {}); },
    saveCards: function (c) { return write('ss.cards.v1', c); },
    addCards: function (key, pairs) {
      var c = S.cards(); c[key] = c[key] || [];
      var have = {}; c[key].forEach(function (x) { have[x.q] = 1; });
      var fresh = pairs.filter(function (p) { return p[0] && p[1] && !have[p[0]]; });
      fresh.forEach(function (p) { c[key].push({ id: id('c'), q: String(p[0]).slice(0, 300), a: String(p[1]).slice(0, 600), box: 0, due: today() }); });
      S.saveCards(c); return fresh.length;
    },
    /* ---------- activity ---------- */
    log: function (kind, n) { var l = read('ss.log.v1', {}), t = today(); l[t] = l[t] || {}; l[t][kind] = Math.max(0, (l[t][kind] || 0) + n); write('ss.log.v1', l); },
    stats: function () {
      var l = read('ss.log.v1', {}), tot = { sessions: 0, cards: 0, quizzes: 0, minutes: 0, perfect: 0 };
      var active = function (d) { return l[d] && Object.keys(l[d]).some(function (k) { return l[d][k] > 0; }); };
      Object.keys(l).forEach(function (d) { for (var k in tot) tot[k] += l[d][k] || 0; });
      var d = today(), streak = 0; if (!active(d)) d = add(d, -1);
      while (active(d)) { streak++; d = add(d, -1); }
      tot.streak = streak; return tot;
    }
  };
})();
