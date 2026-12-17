(function () {
  'use strict';
  var app = $('#app'), kit = null, tab = 'plan', TABS = [['plan', 'Plan'], ['trackers', 'Trackers'], ['cards', 'Flashcards'], ['quizzes', 'Quizzes'], ['focus', 'Focus'], ['templates', 'Templates']];
  var KIND = DATA.kinds, review = null, quiz = null, sheet = 'week', openDeck = null;
  var T = { mode: 25, left: 1500, end: 0, tick: 0, brk: false };

  function load() { var cur = Store.read('ss.current.v1', null); kit = Store.kit(cur) || Store.kits()[0] || null; }
  function sub(key) { var s = Theme.subjects()[key]; return s ? s.name : ''; }
  function opts(list, cur) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function dayName(d) { var n = Store.diff(Store.today(), d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : Store.nice(d); }
  function countdown(n) { return n < 0 ? ['Done', 'exam is behind you'] : n === 0 ? ['Today', 'go get it'] : [n, n === 1 ? 'day to go' : 'days to go']; }
  function work(k) { var a = []; k.plan.forEach(function (d) { d.items.forEach(function (i) { if (i.kind !== 'break' && i.kind !== 'sleep') a.push(i); }); }); return a; }

  function render() {
    if (kit) app.parentNode.dataset.kit = kit.id; else delete app.parentNode.dataset.kit;
    var kits = Store.kits();
    app.innerHTML = '<div class="stash-head"><h1>' + (kit ? esc(kit.name) : 'My Stash') + '</h1>' + (kits.length ? '<div class="row noprint"><label class="sr" for="kitSel">Switch kit</label><select id="kitSel" style="width:auto;max-width:220px">' + opts(kits.map(function (k) { return [k.id, k.name]; }), kit.id) + '</select><a class="btn small" href="build.html">' + icon('plus') + 'New kit</a></div>' : '') + '</div>' +
      '<div class="tabs noprint" role="tablist" aria-label="Kit tools">' + TABS.map(function (t) { return '<button role="tab" id="tab-' + t[0] + '" aria-controls="view" aria-selected="' + (t[0] === tab) + '" tabindex="' + (t[0] === tab ? 0 : -1) + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="view" class="stack" role="tabpanel" aria-labelledby="tab-' + tab + '">' + VIEW[tab]() + '</div>' +
      '<div class="row noprint"><button class="btn ghost small" data-act="backup">' + icon('down') + 'Back up my stash</button><label class="btn ghost small file">' + icon('up') + 'Restore a backup<input type="file" id="restore" accept="application/json,.json"></label></div>';
    if (tab === 'focus') clock();
  }
  function empty(text) {
    return '<div class="panel empty"><img src="assets/owl.svg" alt="" width="360" height="420"><div><h2>Nothing in here yet.</h2><p class="lede">' + text + '</p><div class="row"><a class="btn" href="build.html">Build My Study Kit</a><button class="btn ghost" data-act="sample">Load a sample kit</button></div></div></div>';
  }

  var VIEW = {
    plan: function () {
      if (!kit) return empty('Tell us what you’re sitting and when, and your plan lands here.');
      var all = work(kit), done = all.filter(function (i) { return i.done; }).length, t = Store.today();
      var late = kit.plan.filter(function (d) { return d.date < t; }).reduce(function (n, d) { return n + d.items.filter(function (i) { return !i.done && i.kind !== 'break' && i.kind !== 'sleep'; }).length; }, 0);
      var now = kit.plan.filter(function (d) { return d.date === t; })[0], next = kit.plan.filter(function (d) { return d.date > t; }), past = kit.plan.filter(function (d) { return d.date < t; });
      var pc = all.length ? Math.round(done / all.length * 100) : 0;
      return '<div class="split"><div class="stack"><div class="panel stack"><h2>Today</h2>' + (now ? tasks(now) : '<p>Nothing scheduled today. Flashcards count as rest, technically.</p>') + '</div>' +
        (late ? '<div class="warn row between"><span>' + late + (late === 1 ? ' session slipped.' : ' sessions slipped.') + ' It happens.</span><button class="btn sun small" data-act="shuffle">' + icon('shuffle') + 'Reshuffle what’s left</button></div>' : '') +
        (next.length ? '<div class="panel stack"><h2>Coming up</h2>' + next.map(function (d) { return day(d); }).join('') + '</div>' : '') +
        (past.length ? '<details class="panel"><summary style="cursor:pointer;min-height:44px"><strong>Earlier days</strong></summary><div class="stack" style="padding-top:14px">' + past.map(day).join('') + '</div></details>' : '') + '</div>' +
        '<div class="stack"><div class="box stack"><h3>Countdown</h3>' + kit.subjects.map(function (s) { var c = countdown(Store.diff(t, s.date)); return '<div class="row between" data-subject="' + s.key + '"><span><span class="chip">' + esc(s.name) + '</span><br><small>' + Store.nice(s.date) + '</small></span><span style="text-align:right"><span class="clock" style="font-size:2.6rem">' + c[0] + '</span><br><small>' + c[1] + '</small></span></div>'; }).join('') + '</div>' +
        '<div class="panel stack"><h3>' + done + ' of ' + all.length + ' sessions done</h3><div class="bar" role="progressbar" aria-valuenow="' + pc + '" aria-valuemin="0" aria-valuemax="100" aria-label="Plan progress"><i style="width:' + pc + '%"></i></div>' +
        (kit.skipped && kit.skipped.length ? '<p><strong>Skipped for time:</strong> ' + esc(kit.skipped.map(function (s) { return s.topic; }).join(', ')) + '</p>' : '') +
        '<div class="row"><button class="btn ghost small" data-act="shuffle">' + icon('shuffle') + 'Reshuffle what’s left</button><button class="btn ghost small" data-act="delkit">' + icon('trash') + 'Delete kit</button></div></div></div></div>';
    },
    trackers: function () {
      if (!kit) return empty('Trackers need a kit to track.');
      var st = Store.stats(), t = Store.today(), week = [], i; for (i = 6; i >= 0; i--) week.push(Store.add(t, -i));
      var cols = ['Learnt', 'Recalled', 'Practised'];
      return '<div class="split"><div class="stack">' + kit.subjects.map(function (s) {
        var topics = s.topics.length ? s.topics : ['Core topics', 'Weak spots', 'Exam-style questions'], n = 0;
        var rows = topics.map(function (tp) { return '<tr><th scope="row">' + esc(tp) + '</th>' + cols.map(function (c, ci) { var on = (kit.track[s.key + '|' + tp] || [])[ci]; if (on) n++; return '<td class="c"><input type="checkbox" aria-label="' + esc(tp) + ': ' + c + '" data-track="' + esc(s.key + '|' + tp) + '" data-c="' + ci + '"' + (on ? ' checked' : '') + '></td>'; }).join('') + '</tr>'; }).join('');
        return '<div class="panel stack" data-subject="' + s.key + '"><div class="row between"><h3>' + esc(s.name) + '</h3><span class="chip">' + Math.round(n / topics.length / 3 * 100) + '%</span></div><div class="table"><table><thead><tr><th>Topic</th>' + cols.map(function (c) { return '<th class="c">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div></div>';
      }).join('') + '<div class="panel stack"><h3>Habits this week</h3><div class="table"><table><thead><tr><th>Habit</th>' + week.map(function (d) { return '<th class="c">' + (d === t ? 'Today' : Store.nice(d, { weekday: 'short' })) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
        kit.habits.map(function (h, hi) { return '<tr><th scope="row">' + esc(h) + '</th>' + week.map(function (d) { return '<td class="c"><input type="checkbox" aria-label="' + esc(h) + ', ' + Store.nice(d) + '" data-habit="' + esc(d + '|' + h) + '"' + (kit.habitLog[d + '|' + h] ? ' checked' : '') + '></td>'; }).join('') + '<td><button class="round" data-delhabit="' + hi + '" aria-label="Remove ' + esc(h) + '">' + icon('x') + '</button></td></tr>'; }).join('') +
        '</tbody></table></div><form class="row" data-form="habit"><label class="sr" for="habit">New habit</label><input type="text" id="habit" maxlength="50" placeholder="Add a habit" style="flex:1 1 180px;width:auto"><button class="btn small">Add</button></form></div></div>' +
        '<div class="stack"><div class="box stack"><h3>Study streak</h3><p class="big">' + st.streak + '</p><p>' + (st.streak ? (st.streak === 1 ? 'day' : 'days') + ' in a row. Keep it alive.' : 'Tick one session to start it.') + '</p></div><div class="panel stack"><h3>Badges</h3><div class="badges">' + badges(st).map(function (b) { return '<div class="badge' + (b[2] ? ' got' : '') + '"><span class="burst">' + b[0] + '</span><span>' + b[1] + '<span class="sr">' + (b[2] ? ', earned' : ', not earned yet') + '</span></span></div>'; }).join('') + '</div></div></div></div>';
    },
    cards: function () {
      if (review) return reviewView();
      if (openDeck) return editDeck();
      var c = Store.cards(), subs = Theme.subjects(), t = Store.today(), keys = Object.keys(subs), missing = Object.keys(DATA.decks).filter(function (d) { return !(c[Theme.subjectKey(d)] || []).length; });
      return (keys.length ? '<div class="decks">' + keys.map(function (k) {
        var d = c[k] || [], due = d.filter(function (x) { return x.due <= t; }).length;
        return '<article class="deck" data-subject="' + k + '"><h3>' + esc(subs[k].name) + '</h3><p>' + (d.length ? d.length + (d.length === 1 ? ' card, ' : ' cards, ') + due + ' due today' : 'No cards yet') + '</p><div class="row">' + (d.length ? '<button class="btn small" data-review="' + k + '">' + (due ? 'Review' : 'Review anyway') + '</button>' : '') + '<button class="btn ghost small" data-deck="' + k + '">' + (d.length ? 'Edit' : 'Add cards') + '</button></div></article>';
      }).join('') + '</div>' : '<div class="panel stack"><h2>No decks yet.</h2><p>Start one below, or grab a starter deck.</p></div>') +
        '<div class="panel stack"><h3>Start a deck</h3><form class="row" data-form="deck"><label class="sr" for="deckName">Subject</label><input type="text" id="deckName" maxlength="40" placeholder="Subject name" style="flex:1 1 220px;width:auto"><button class="btn small">Create deck</button></form>' +
        (missing.length ? '<p class="muted">Or take a starter deck of eight cards:</p><div class="row">' + missing.map(function (d) { return '<button class="btn ghost small" data-starter="' + d + '">' + icon('plus') + d + '</button>'; }).join('') + '</div>' : '') + '</div>';
    },
    quizzes: function () {
      if (quiz) return quizView();
      var c = Store.cards(), best = Store.read('ss.best.v1', {}), ready = Object.keys(c).filter(function (k) { return c[k].length >= 4 && sub(k); });
      return ready.length ? '<p class="lede">Quizzes are made from your flashcards, so every card you add makes them better.</p><div class="decks">' + ready.map(function (k) { return '<article class="deck" data-subject="' + k + '"><h3>' + esc(sub(k)) + '</h3><p>' + Math.min(10, c[k].length) + ' questions' + (best[k] != null ? '. Best so far: ' + best[k] + '%' : '') + '</p><button class="btn small" data-quiz="' + k + '" style="justify-self:start">Start quiz</button></article>'; }).join('') + '</div>'
        : '<div class="panel empty"><img src="assets/owl-panic.svg" alt="" width="360" height="420"><div><h2>No quizzes yet.</h2><p class="lede">A quiz needs a deck with at least four cards.</p><button class="btn" data-tab="cards">Go to flashcards</button></div></div>';
    },
    focus: function () {
      var todo = kit ? kit.plan.filter(function (d) { return d.date === Store.today(); }).reduce(function (a, d) { return a.concat(d.items.filter(function (i) { return !i.done && i.kind !== 'break' && i.kind !== 'sleep'; })); }, []) : [], st = Store.stats();
      return '<div class="split"><div class="box stack" style="padding:clamp(24px,4vw,48px)"><div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90"/><circle cx="100" cy="100" r="90" id="arc" pathLength="100" stroke-dasharray="100"/></svg><div><p class="clock" id="clock" role="timer"></p><p id="clockMsg"></p></div></div><div class="row" style="justify-content:center"><button class="btn sun" id="go" data-act="timer"></button><button class="btn small" style="background:transparent;color:inherit;box-shadow:inset 0 0 0 2px currentColor" data-act="resetTimer">Reset</button></div></div>' +
        '<div class="stack"><div class="panel stack"><h3>Session length</h3><div class="seg" role="group" aria-label="Session length">' + [[25, '25 / 5'], [45, '45 / 10'], [50, '50 / 10'], [90, '90 / 20']].map(function (m) { return '<button data-mode="' + m[0] + '" aria-pressed="' + (T.mode === m[0]) + '">' + m[1] + '</button>'; }).join('') + '</div></div><div class="panel stack"><h3>Working on</h3>' + (todo.length ? '<div class="field"><label class="sr" for="focusTask">Session</label><select id="focusTask">' + opts([['', 'Just focusing']].concat(todo.map(function (i) { return [i.id, i.topic + (sub(i.subject) ? ' (' + sub(i.subject) + ')' : '')]; })), T.task || '') + '</select><span class="hint">It gets ticked off when the timer ends.</span></div>' : '<p>Nothing left on today’s plan. Focus on whatever you like.</p>') + '</div><div class="panel"><p><strong>' + st.minutes + ' minutes</strong> focused so far.</p></div></div></div>';
    },
    templates: function () {
      return '<div class="row between noprint"><div class="seg" role="group" aria-label="Template">' + [['week', 'Weekly planner'], ['night', 'Exam-night schedule'], ['syllabus', 'Syllabus tracker'], ['cornell', 'Cornell notes']].map(function (s) { return '<button data-sheet="' + s[0] + '" aria-pressed="' + (s[0] === sheet) + '">' + s[1] + '</button>'; }).join('') + '</div><button class="btn small" data-act="print">' + icon('print') + 'Print or save as PDF</button></div><div class="sheet">' + SHEET[sheet]() + '</div>';
    }
  };

  function tasks(d) {
    return '<div class="tasks">' + d.items.map(function (i) {
      return '<label class="task' + (i.done ? ' done' : '') + '"' + (i.subject ? ' data-subject="' + i.subject + '"' : '') + '><input type="checkbox" data-item="' + i.id + '"' + (i.done ? ' checked' : '') + '>' + (i.at ? '<time>' + i.at + '</time>' : '') + '<span class="grow">' + esc(i.topic) + '<small>' + (sub(i.subject) ? esc(sub(i.subject)) + ', ' : '') + KIND[i.kind].toLowerCase() + '</small></span>' + (i.mins ? '<span class="mins">' + i.mins + ' min</span>' : '') + '</label>';
    }).join('') + '</div>';
  }
  function day(d) { return '<div class="day"><h4>' + dayName(d.date) + (d.note ? '<small>' + d.note + '</small>' : '') + '</h4>' + tasks(d) + '</div>'; }
  function badges(s) { return [['1st', 'First session done', s.sessions >= 1], ['3 days', 'Three-day streak', s.streak >= 3], ['50', 'Fifty cards reviewed', s.cards >= 50], ['100%', 'A perfect quiz', s.perfect >= 1], ['5 hrs', 'Five focused hours', s.minutes >= 300], ['25', 'Academic weapon: 25 sessions', s.sessions >= 25], ['7 days', 'Week-long streak', s.streak >= 7], ['100', 'Academic legend: 100 sessions', s.sessions >= 100]]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- flashcards ---------- */
  function reviewView() {
    var r = review;
    if (r.at >= r.q.length) return '<div class="panel empty"><img src="assets/owl.svg" alt="" width="360" height="420"><div><h2>Deck done.</h2><p class="lede">You knew ' + r.ok + ' of ' + r.q.length + '. ' + (r.ok === r.q.length ? 'Slay, honestly.' : 'The rest come back sooner.') + '</p><button class="btn" data-act="endReview">Back to decks</button></div></div>';
    var c = r.q[r.at];
    return '<div class="review"><div class="row between"><span class="chip" data-subject="' + r.key + '">' + esc(sub(r.key)) + '</span><span>' + (r.at + 1) + ' of ' + r.q.length + '</span><button class="btn ghost small" data-act="endReview">Stop</button></div><button class="flip skin" data-subject="' + r.key + '" data-act="flip" aria-pressed="' + !!r.open + '"><span class="f"' + (r.open ? ' aria-hidden="true"' : '') + '>' + esc(c.q) + '<small>Tap to flip</small></span><span class="b"' + (r.open ? '' : ' aria-hidden="true"') + '>' + esc(c.a) + '</span></button><div class="row" style="justify-content:center"><button class="btn ghost" data-know="0">Again</button><button class="btn" data-know="1">' + icon('check') + 'Knew it</button></div></div>';
  }
  function editDeck() {
    var d = Store.cards()[openDeck] || [];
    return '<div class="split"><div class="panel stack"><div class="row between"><h2>' + esc(sub(openDeck)) + '</h2><button class="btn ghost small" data-act="closeDeck">' + icon('left') + 'All decks</button></div>' + (d.length ? '<ul class="cards-list">' + d.map(function (c) { return '<li><strong>' + esc(c.q) + '</strong><span>' + esc(c.a) + '</span><button class="round" data-delcard="' + c.id + '" aria-label="Delete ' + esc(c.q) + '">' + icon('trash') + '</button></li>'; }).join('') + '</ul>' : '<p>No cards yet. Add the first one.</p>') + '</div><div class="stack"><form class="panel stack" data-form="card"><h3>Add a card</h3><div class="field"><label for="cq">Front</label><input type="text" id="cq" maxlength="300" required></div><div class="field"><label for="ca">Back</label><textarea id="ca" maxlength="600" required></textarea></div><button class="btn small" style="justify-self:start">Add card</button></form><form class="panel stack" data-form="bulk"><h3>Paste a whole list</h3><div class="field"><label for="bulk">One card per line, front : back</label><textarea id="bulk" style="min-height:130px" placeholder="Osmosis : movement of water across a membrane"></textarea></div><button class="btn small" style="justify-self:start">Add them all</button></form></div></div>';
  }

  /* ---------- quizzes ---------- */
  function startQuiz(key) {
    var d = Store.cards()[key];
    quiz = { key: key, at: 0, ok: 0, picked: null, q: shuffle(d).slice(0, 10).map(function (c) { var wrong = shuffle(d.filter(function (x) { return x.a !== c.a; })).slice(0, 3).map(function (x) { return x.a; }); return { q: c.q, a: c.a, o: shuffle(wrong.concat(c.a)) }; }) };
  }
  function quizView() {
    var z = quiz;
    if (z.at >= z.q.length) { var pc = Math.round(z.ok / z.q.length * 100); return '<div class="panel empty"><img src="assets/' + (pc >= 70 ? 'owl.svg' : pc >= 40 ? 'owl-panic.svg' : 'owl-night.svg') + '" alt="" width="360" height="420"><div><p class="big">' + pc + '%</p><h2>' + (pc === 100 ? 'Academic legend.' : pc >= 70 ? 'Academic weapon.' : 'Good data. Go again.') + '</h2><div class="row"><button class="btn" data-quiz="' + z.key + '">Try again</button><button class="btn ghost" data-act="endQuiz">All quizzes</button></div></div></div>'; }
    var q = z.q[z.at];
    return '<div class="review"><div class="row between"><span class="chip" data-subject="' + z.key + '">' + esc(sub(z.key)) + '</span><span>' + (z.at + 1) + ' of ' + z.q.length + '</span><button class="btn ghost small" data-act="endQuiz">Stop</button></div><div class="panel stack skin" data-subject="' + z.key + '"><h2>' + esc(q.q) + '</h2><div class="opts">' + q.o.map(function (o, i) {
      var cls = z.picked === null ? '' : o === q.a ? 'good' : i === z.picked ? 'bad' : '';
      return '<button data-pick="' + i + '" class="' + cls + '"' + (z.picked !== null ? ' disabled' : '') + '><span>' + esc(o) + '</span>' + (cls ? icon(cls === 'good' ? 'check' : 'x') : '') + '</button>';
    }).join('') + '</div>' + (z.picked !== null ? '<div class="row between"><strong role="status">' + (q.o[z.picked] === q.a ? 'Correct.' : 'Not this time.') + '</strong><button class="btn" id="nextQ" data-act="nextQ">' + (z.at + 1 === z.q.length ? 'See my score' : 'Next question') + '</button></div>' : '') + '</div></div>';
  }

  /* ---------- printable templates ---------- */
  var SHEET = {
    week: function () {
      var t = Store.today(), days = [], i; for (i = 0; i < 7; i++) days.push(Store.add(t, i));
      return '<h2>Weekly planner</h2><div class="table"><table><thead><tr><th>Day</th><th>Sessions</th><th>Notes</th></tr></thead><tbody>' + days.map(function (d) {
        var p = kit && kit.plan.filter(function (x) { return x.date === d; })[0];
        return '<tr><th scope="row">' + Store.nice(d) + '</th><td class="tall">' + (p ? p.items.map(function (i) { return '<div' + (i.subject ? ' data-subject="' + i.subject + '"' : '') + ' style="display:flex;gap:8px;align-items:center;margin:4px 0"><i class="dot" style="background:var(--subj,var(--border))"></i>' + esc(i.topic) + '</div>'; }).join('') : '') + '</td><td class="tall" style="width:30%"></td></tr>';
      }).join('') + '</tbody></table></div>';
    },
    night: function () { var h = '', i; for (i = 18; i < 26; i++) h += '<tr><th scope="row">' + String(i % 24).padStart(2, '0') + ':00</th><td style="height:52px"></td><td class="c"><span class="dot" style="width:24px;height:24px;border-radius:8px"></span></td></tr>'; return '<h2>Exam-night schedule</h2><p>Top three topics by marks: ______________ , ______________ , ______________</p><div class="table"><table><thead><tr><th style="width:90px">Time</th><th>What I’m doing</th><th class="c">Done</th></tr></thead><tbody>' + h + '</tbody></table></div><p><strong>In bed by:</strong> ________ &nbsp; <strong>Bag packed:</strong> pens, ID, water, calculator</p>'; },
    syllabus: function () { var rows = []; if (kit) kit.subjects.forEach(function (s) { s.topics.forEach(function (t) { rows.push([s.key, t]); }); }); while (rows.length < 12) rows.push(['', '']); return '<h2>Syllabus tracker</h2><div class="table"><table><thead><tr><th>Topic</th><th class="c">Learnt</th><th class="c">Recalled</th><th class="c">Practised</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr' + (r[0] ? ' data-subject="' + r[0] + '"' : '') + '><th scope="row" style="height:42px">' + (r[0] ? '<i class="dot" style="background:var(--subj);vertical-align:-4px"></i> ' : '') + esc(r[1]) + '</th><td></td><td></td><td></td></tr>'; }).join('') + '</tbody></table></div>'; },
    cornell: function () { return '<h2>Cornell notes</h2><p>Topic: ____________________ &nbsp; Date: ____________</p><div class="cornell"><div><h4>Questions and cues</h4><div class="lines"></div></div><div><h4>Notes</h4><div class="lines"></div></div></div><div><h4>Summary in your own words</h4><div class="lines" style="min-height:128px"></div></div>'; }
  };

  /* ---------- focus timer: keeps running while you use other tabs ---------- */
  var BREAK = { 25: 5, 45: 10, 50: 10, 90: 20 };
  function total() { return (T.brk ? BREAK[T.mode] : T.mode) * 60; }
  function clock() {
    if (T.end) T.left = Math.max(0, Math.round((T.end - Date.now()) / 1000));
    if (T.end && !T.left) { finish(); return; }
    var txt = String(Math.floor(T.left / 60)).padStart(2, '0') + ':' + String(T.left % 60).padStart(2, '0');
    document.title = T.end ? txt + ' | Scholar\'s Stash' : 'My Stash | Scholar\'s Stash';
    if (!$('#clock')) return;
    $('#clock').textContent = txt; $('#clockMsg').textContent = T.brk ? 'Break time' : 'Focus time'; $('#go').textContent = T.end ? 'Pause' : T.left < total() ? 'Carry on' : 'Start';
    $('#arc').setAttribute('stroke-dashoffset', 100 - T.left / total() * 100);
  }
  function finish() {
    clearInterval(T.tick); T.end = 0;
    if (!T.brk) {
      Store.log('minutes', T.mode);
      if (T.task && kit) { kit = Store.kit(kit.id) || kit; if (setDone(T.task, true)) Store.log('sessions', 1); T.task = ''; }
      toast('Session done. Take ' + BREAK[T.mode] + ' minutes.'); confetti(innerWidth / 2, innerHeight / 2);
    } else toast('Break over. Back to it.');
    T.brk = !T.brk; T.left = total(); if (tab === 'focus' || tab === 'plan') render(); clock();
  }
  function setDone(id, v) { var hit = false; kit.plan.forEach(function (d) { d.items.forEach(function (i) { if (i.id === id && i.done !== v) { i.done = v; hit = i.kind !== 'break' && i.kind !== 'sleep'; if (v && i.subject) mark(i); } }); }); Store.saveKit(kit); return hit; }
  function mark(i) { var c = { learn: 0, recall: 1, paper: 2 }[i.kind], s = kit.subjects.filter(function (x) { return x.key === i.subject; })[0]; if (c == null || !s || (s.topics.length && s.topics.indexOf(i.topic) < 0)) return; var k = i.subject + '|' + i.topic; kit.track[k] = kit.track[k] || []; kit.track[k][c] = true; }

  /* ---------- events ---------- */
  function go(t) { if (t === tab) return; tab = t; review = quiz = openDeck = null; history.replaceState(null, '', '#' + t); render(); }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset, c, k;
    if (d.tab) { go(d.tab); var f = $('#tab-' + tab); f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest', inline: 'center' }); return; }
    if (d.review) { c = Store.cards()[d.review]; k = c.filter(function (x) { return x.due <= Store.today(); }); review = { key: d.review, q: shuffle(k.length ? k : c), at: 0, ok: 0 }; return render(); }
    if (d.know) {
      c = Store.cards(); k = (c[review.key] || []).filter(function (x) { return x.id === review.q[review.at].id; })[0];
      if (k) { if (d.know === '1') { k.box = Math.min(5, k.box + 1); review.ok++; } else k.box = 0; k.due = Store.add(Store.today(), [0, 1, 3, 7, 14, 30][k.box]); Store.saveCards(c); }
      Store.log('cards', 1); review.at++; review.open = false; render(); f = $('.flip', app); if (f) f.focus(); else confetti(innerWidth / 2, innerHeight / 2); return;
    }
    if (d.deck) { openDeck = d.deck; return render(); }
    if (d.starter) { k = Theme.addSubject(d.starter); Store.addCards(k, DATA.decks[d.starter]); toast(d.starter + ' deck added'); return render(); }
    if (d.delcard) { c = Store.cards(); c[openDeck] = c[openDeck].filter(function (x) { return x.id !== d.delcard; }); Store.saveCards(c); return render(); }
    if (d.quiz) { startQuiz(d.quiz); return render(); }
    if (d.pick) { var q = quiz.q[quiz.at]; quiz.picked = +d.pick; if (q.o[quiz.picked] === q.a) { quiz.ok++; confetti(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2); } render(); return $('#nextQ').focus(); }
    if (d.mode) { clearInterval(T.tick); T.mode = +d.mode; T.end = 0; T.brk = false; T.left = total(); return render(); }
    if (d.sheet) { sheet = d.sheet; return render(); }
    if (d.delhabit) { kit.habits.splice(+d.delhabit, 1); Store.saveKit(kit); return render(); }
    var A = {
      sample: function () { sample(); tab = 'plan'; render(); toast('Sample kit loaded. Break it, it’s fine'); },
      shuffle: function () { Store.reshuffle(kit); Store.saveKit(kit); render(); toast('Reshuffled from today'); },
      delkit: function () { if (confirm('Delete “' + kit.name + '”? Your flashcards stay, but the plan can’t be brought back.')) { Store.removeKit(kit.id); Theme.apply('kits', null, kit.id); load(); render(); } },
      flip: function () { review.open = !review.open; b.setAttribute('aria-pressed', review.open); $('.f', b).toggleAttribute('aria-hidden', review.open); $('.b', b).toggleAttribute('aria-hidden', !review.open); },
      endReview: function () { review = null; render(); }, closeDeck: function () { openDeck = null; render(); }, endQuiz: function () { quiz = null; render(); },
      nextQ: function () { quiz.at++; quiz.picked = null; if (quiz.at >= quiz.q.length) { var pc = Math.round(quiz.ok / quiz.q.length * 100), best = Store.read('ss.best.v1', {}); best[quiz.key] = Math.max(best[quiz.key] || 0, pc); Store.write('ss.best.v1', best); Store.log('quizzes', 1); if (pc === 100) Store.log('perfect', 1); if (pc >= 70) confetti(innerWidth / 2, innerHeight / 2); } render(); var n = $('[data-pick]', app); if (n) n.focus(); },
      timer: function () { if (T.end) { clock(); clearInterval(T.tick); T.end = 0; } else { T.end = Date.now() + T.left * 1000; T.tick = setInterval(clock, 500); } clock(); },
      resetTimer: function () { clearInterval(T.tick); T.end = 0; T.brk = false; T.left = total(); clock(); },
      print: function () { print(); },
      backup: function () { var out = { app: 'scholars-stash', version: 1, data: {} }; Object.keys(localStorage).forEach(function (n) { if (n.indexOf('ss.') === 0) out.data[n] = localStorage.getItem(n); }); downloadJson('scholars-stash-backup.json', out); }
    };
    if (A[d.act]) A[d.act]();
  });
  app.addEventListener('keydown', function (e) {
    if (e.target.getAttribute('role') !== 'tab' || !/^Arrow(Left|Right)$/.test(e.key)) return;
    var i = TABS.findIndex(function (t) { return t[0] === tab; }), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0]; go(n); $('#tab-' + n).focus();
  });
  app.addEventListener('change', function (e) {
    var t = e.target, d = t.dataset;
    if (t.id === 'kitSel') { Store.write('ss.current.v1', t.value); load(); return render(); }
    if (t.id === 'focusTask') { T.task = t.value; return; }
    if (t.id === 'restore') return readJson(t, function (j) {
      var ok = j && j.app === 'scholars-stash' && j.data && Object.keys(j.data).every(function (k) { try { JSON.parse(j.data[k]); return k.indexOf('ss.') === 0; } catch (x) { return false; } });
      if (!ok) return toast('That file isn’t a Scholar’s Stash backup');
      if (Store.kits().length && !confirm('Replace what’s in this browser with the backup?')) return;
      Object.keys(j.data).forEach(function (k) { localStorage.setItem(k, j.data[k]); }); location.reload();
    });
    if (d.item) { var r = t.getBoundingClientRect(), hit = setDone(d.item, t.checked); if (hit) Store.log('sessions', t.checked ? 1 : -1); if (t.checked) confetti(r.left + 13, r.top + 13); render(); var back = $('[data-item="' + d.item + '"]', app); if (back) back.focus({ preventScroll: true }); return; }
    if (d.track) { kit.track[d.track] = kit.track[d.track] || []; kit.track[d.track][d.c] = t.checked; Store.saveKit(kit); var sel = '[data-track="' + CSS.escape(d.track) + '"][data-c="' + d.c + '"]'; render(); $(sel, app).focus({ preventScroll: true }); return; }
    if (d.habit) { if (t.checked) kit.habitLog[d.habit] = 1; else delete kit.habitLog[d.habit]; Store.saveKit(kit); }
  });
  app.addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target.dataset.form, v;
    if (f === 'habit') { v = $('#habit').value.trim(); if (v && kit.habits.indexOf(v) < 0) { kit.habits.push(v); Store.saveKit(kit); render(); $('#habit').focus(); } }
    if (f === 'deck') { v = Theme.addSubject($('#deckName').value); if (v) { openDeck = v; render(); $('#cq').focus(); } }
    if (f === 'card') { if (!Store.addCards(openDeck, [[$('#cq').value.trim(), $('#ca').value.trim()]])) return toast('That card is empty or already in the deck'); render(); $('#cq').focus(); }
    if (f === 'bulk') { v = Store.addCards(openDeck, $('#bulk').value.split('\n').map(function (l) { var m = l.match(/^(.+?)\s*(?:\t|:| [-–—] )\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : ['', '']; })); toast(v ? v + (v === 1 ? ' card added' : ' cards added') : 'No cards found. Use “front : back” on each line'); if (v) render(); }
  });
  function sample() {
    var t = Store.today(), k = { id: Store.id('k'), name: 'Sample: finals week', type: 'early', hours: 2.5, startAt: 1080, created: t, habits: ['Slept 7 hours', 'Phone in another room', 'Drank enough water'], track: {}, habitLog: {}, subjects: [['Biology', 10, 1, ['Cells', 'Enzymes', 'Genetics', 'Ecology']], ['Maths', 13, 2, ['Quadratics', 'Differentiation', 'Integration', 'Probability']], ['History', 16, 3, ['Causes of WW1', 'Treaty of Versailles', 'The Cold War']]].map(function (s) { return { key: Theme.addSubject(s[0]), name: s[0], date: Store.add(t, s[1]), level: s[2], topics: s[3] }; }) };
    var r = Store.makePlan(k); k.plan = r.plan; k.skipped = r.skipped; k.subjects.forEach(function (s) { Store.addCards(s.key, DATA.decks[s.name]); }); Store.saveKit(k); Store.write('ss.current.v1', k.id); kit = k;
  }
  function fromHash() { var h = location.hash.slice(1); if (TABS.some(function (t) { return t[0] === h; })) tab = h; }
  window.addEventListener('hashchange', function () { fromHash(); review = quiz = openDeck = null; render(); });
  load(); fromHash(); render();
})();
