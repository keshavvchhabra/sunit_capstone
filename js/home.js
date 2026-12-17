(function () {
  'use strict';
  /* hero slider: the closer the exam, the messier the desk */
  var DAYS = [60, 45, 30, 21, 14, 7, 5, 4, 3, 2, 1], mugs = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4], notes = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5];
  var range = $('#when'), scene = $('#scene');
  function draw() {
    var i = +range.value, d = DAYS[i], type = Store.typeFor(d), T = DATA.types[type], txt = d === 1 ? 'tomorrow' : 'in ' + d + ' days';
    range.setAttribute('aria-valuetext', txt); $('#whenOut').textContent = txt;
    $('#calNum').textContent = d; $('#calTxt').textContent = d === 1 ? 'day. One.' : 'days';
    scene.setAttribute('class', 'scene ' + type);
    $$('.owl', scene).forEach(function (o) { o.classList.toggle('on', o.dataset.type === type); });
    $$('.mug', scene).forEach(function (m, n) { m.classList.toggle('on', n < mugs[i]); });
    $$('.note', scene).forEach(function (m, n) { m.classList.toggle('on', n < notes[i]); });
    $('#vName').textContent = T.name; $('#vHow').textContent = T.how; $('#vGo').href = 'build.html?days=' + d;
  }
  range.addEventListener('input', draw); draw();

  /* try-it boxes */
  var T = [['Biology', 'Enzymes', 'Learn', 50], ['Maths', 'Quadratics', 'Recall', 25], ['History', 'Past paper, timed', 'Practice', 50]];
  $('#demoTasks').innerHTML = T.map(function (t, i) {
    return '<label class="task" style="--subj:var(--subject-' + (i + 1) + ')"><input type="checkbox"><span class="grow">' + t[1] + '<small>' + t[0] + ', ' + t[2].toLowerCase() + '</small></span><span class="mins">' + t[3] + ' min</span></label>';
  }).join('');
  $('#demoTasks').addEventListener('change', function (e) {
    e.target.closest('.task').classList.toggle('done', e.target.checked);
    var n = $$('input:checked', this).length; $('#demoBar').style.width = n / 3 * 100 + '%';
    $('#demoMsg').textContent = ['Three sessions. You have got this.', 'One down. Momentum is a thing.', 'Nearly. Do not open Instagram.', 'All done. Academic weapon behaviour.'][n];
    if (e.target.checked) { var r = e.target.getBoundingClientRect(); confetti(r.left + 13, r.top + 13); }
  });
  var cards = [['Biology', 0], ['Physics', 4], ['Computer Science', 0], ['Economics', 0], ['Chemistry', 4]], c = 0, card = $('#demoCard');
  function showCard() {
    var p = DATA.decks[cards[c][0]][cards[c][1]]; card.setAttribute('aria-pressed', 'false'); card.style.setProperty('--subj', 'var(--subject-' + (c + 1) + ')'); card.style.setProperty('--on-subj', 'var(--on-subject-' + (c + 1) + ')');
    $('.f', card).innerHTML = esc(p[0]) + '<small>Tap to flip</small>'; $('.b', card).textContent = p[1];
  }
  card.onclick = function () { card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') !== 'true'); };
  $('#demoNext').onclick = function () { c = (c + 1) % cards.length; showCard(); }; showCard();

  var end = 0, left = 1500, tick;
  function clock() { if (end) left = Math.max(0, Math.round((end - Date.now()) / 1000)); $('#demoClock').textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); if (end && !left) { stop(); Store.log('minutes', 25); toast('25 minutes done. Take five.'); left = 1500; } }
  function stop() { clearInterval(tick); end = 0; $('#demoStart').textContent = 'Start focusing'; }
  $('#demoStart').onclick = function () { if (end) { clock(); stop(); return; } end = Date.now() + left * 1000; this.textContent = 'Pause'; tick = setInterval(clock, 500); };
  $('#demoStop').onclick = function () { stop(); left = 1500; clock(); };

  var Q = { q: 'Which study move works best the day after learning something new?', a: ['Re-reading the chapter', 'Testing yourself from memory', 'Highlighting it in a second colour'], ok: 1, why: 'Pulling it out of your memory is what makes it stick.' };
  $('#demoQ').textContent = Q.q;
  $('#demoOpts').innerHTML = Q.a.map(function (a, i) { return '<button data-i="' + i + '">' + a + '</button>'; }).join('');
  $('#demoOpts').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return; var ok = +b.dataset.i === Q.ok;
    $$('button', this).forEach(function (x, i) { x.disabled = true; if (i === Q.ok) { x.className = 'good'; x.innerHTML += icon('check'); } });
    if (!ok) { b.className = 'bad'; b.innerHTML += icon('x'); } else { var r = b.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top); }
    this.insertAdjacentHTML('beforeend', '<p role="status">' + (ok ? 'Yes. ' : 'Not quite. ') + Q.why + '</p>');
  };

  $('#homeKits').innerHTML = ['syllabus-slayer', 'seven-day-save', 'eight-hour-rescue', 'weekend-rescue', 'long-game'].map(function (id) { return kitCard(DATA.kits.filter(function (k) { return k.id === id; })[0]); }).join('');

  function packs() {
    var cur = Theme.state().site;
    $('#homePacks').innerHTML = Theme.all().slice(0, 12).map(function (p) { return packTile(p, p.id === cur); }).join('');
  }
  function packTile(p, on) {
    var c = p.colors;
    return '<button class="pack" data-id="' + p.id + '" aria-pressed="' + on + '"><span class="art" style="background:' + c.bg + '"><i style="background:' + c.surface + '"></i><i style="background:' + c.primary + '"></i><i style="background:' + c['surface-alt'] + '"></i><i style="background:' + c.highlight + '"></i><i style="background:' + c.accent + '"></i></span><b>' + esc(p.name) + '</b></button>';
  }
  $('#homePacks').onclick = function (e) { var b = e.target.closest('.pack'); if (b) { pickPack(b.dataset.id); var f = $('[data-id="' + b.dataset.id + '"]', this); if (f) f.focus({ preventScroll: true }); } };
  $('#homeReset').onclick = resetColours;
  document.addEventListener('ss:theme', packs); packs();
})();
