(function () {
  'use strict';
  var qs = new URLSearchParams(location.search), preset = DATA.kits.filter(function (k) { return k.id === qs.get('kit'); })[0];
  var days = preset ? preset.days : Math.min(365, Math.max(0, parseInt(qs.get('days'), 10) || 14));
  if (qs.get('days') === '0') days = 0;
  var date0 = Store.add(Store.today(), days), chosen = preset ? preset.type : null, rows = [], uid = 0, last = null;
  var next = new Date(); next.setMinutes(next.getMinutes() < 30 ? 30 : 60, 0, 0);
  $('#startAt').value = String(next.getHours()).padStart(2, '0') + ':' + String(next.getMinutes()).padStart(2, '0');
  if (preset) { $('#hours').value = preset.hours; $('#kitName').value = preset.name; } else if (days <= 1) $('#hours').value = 5; else if (days <= 7) $('#hours').value = 4;

  function addRow(name, topics) { rows.push({ id: ++uid, name: name || '', topics: topics || '', date: date0, level: 2 }); draw(); }
  function draw() {
    $('#subs').innerHTML = rows.map(function (r, i) {
      var f = function (k) { return k + r.id; };
      return '<fieldset class="subj" data-id="' + r.id + '" style="--subj:var(--subject-' + (i % 8 + 1) + ');margin:0"><legend class="sr">Subject ' + (i + 1) + '</legend><div class="two"><div class="field"><label for="' + f('n') + '">Subject</label><input type="text" id="' + f('n') + '" data-k="name" list="known" maxlength="40" value="' + esc(r.name) + '" placeholder="Biology"></div><div class="field"><label for="' + f('d') + '">Exam date</label><input type="date" id="' + f('d') + '" data-k="date" min="' + Store.today() + '" value="' + r.date + '"></div></div>' +
        '<div class="field"><label for="' + f('t') + '">Topics</label><textarea id="' + f('t') + '" data-k="topics" placeholder="Cells, Enzymes, Genetics…">' + esc(r.topics) + '</textarea><span class="hint">Separate with commas or new lines. Put the important ones first.</span></div>' +
        '<div class="row between"><div class="seg" role="group" aria-label="How confident are you?">' + ['Help', 'Getting there', 'Confident'].map(function (l, n) { return '<button type="button" data-level="' + (n + 1) + '" aria-pressed="' + (r.level === n + 1) + '">' + l + '</button>'; }).join('') + '</div>' +
        (rows.length > 1 ? '<button type="button" class="round" data-del aria-label="Remove this subject">' + icon('trash') + '</button>' : '') + '</div></fieldset>';
    }).join('') + '<datalist id="known">' + Object.keys(DATA.decks).map(function (d) { return '<option value="' + d + '">'; }).join('') + '</datalist>';
    update();
  }
  function row(el) { var f = el.closest('.subj'); return f && rows.filter(function (r) { return r.id === +f.dataset.id; })[0]; }
  $('#subs').addEventListener('input', function (e) { var r = row(e.target); if (r && e.target.dataset.k) { r[e.target.dataset.k] = e.target.value; update(); } });
  $('#subs').addEventListener('click', function (e) {
    var b = e.target.closest('button'), r = b && row(b); if (!r) return;
    if (b.dataset.level) { r.level = +b.dataset.level; $$('[data-level]', b.parentNode).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); update(); }
    if ('del' in b.dataset) { rows.splice(rows.indexOf(r), 1); draw(); }
  });
  $('#addSub').onclick = function () { addRow(); $$('#subs [data-k=name]').pop().focus(); };
  ['hours', 'startAt'].forEach(function (i) { $('#' + i).addEventListener('input', update); });
  $('#strategy').onclick = function (e) { var b = e.target.closest('button'); if (b) { chosen = b.dataset.t; update(); } };

  function kit() {
    var seen = {}, subs = rows.filter(function (r) { return r.name.trim() && /^\d{4}-\d\d-\d\d$/.test(r.date) && r.date >= Store.today(); }).map(function (r) {
      return { key: Theme.subjectKey(r.name), name: r.name.trim(), date: r.date, level: r.level, topics: r.topics.split(/[,\n]/).map(function (t) { return t.trim().slice(0, 80); }).filter(function (t, i, a) { return t && a.indexOf(t) === i; }).slice(0, 60) };
    }).filter(function (s) { if (seen[s.key]) return false; seen[s.key] = 1; return true; });
    if (!subs.length) return null;
    var far = Math.max.apply(0, subs.map(function (s) { return Store.diff(Store.today(), s.date); })), t = $('#startAt').value.split(':');
    var type = far <= 1 ? 'night' : chosen && chosen !== 'night' ? chosen : Store.typeFor(far);
    return { name: $('#kitName').value.trim() || DATA.types[type].name.replace('The ', '') + ' kit', type: type, far: far, hours: +$('#hours').value, startAt: (+t[0] || 0) * 60 + (+t[1] || 0), subjects: subs };
  }
  var KIND = DATA.kinds;
  function update() {
    $('#hoursOut').textContent = $('#hours').value + ($('#hours').value === '1' ? ' hour' : ' hours');
    var k = last = kit(), auto = k ? k.type : 'early', night = k && k.far <= 1;
    $('#startField').hidden = !night;
    $('#strategy').innerHTML = ['early', 'week', 'night'].map(function (t) { var off = night ? t !== 'night' : t === 'night'; return '<button type="button" data-t="' + t + '" aria-pressed="' + (t === auto) + '"' + (off ? ' disabled style="opacity:.45"' : '') + '>' + DATA.types[t].name.replace('The ', '') + '</button>'; }).join('');
    $('#stratHow').textContent = DATA.types[auto].how + (night ? '' : ' One-Night Warrior unlocks when every exam is tomorrow or sooner.');
    $('#save').disabled = !k;
    if (!k) { $('#preview').innerHTML = '<h2 style="font-size:1.7rem">Your plan</h2><p>Type a subject and pick its exam date. The plan shows up here as you go.</p><img src="assets/owl.svg" alt="" width="180" height="210" style="margin:auto;width:180px">'; return; }
    var r = Store.makePlan(k), n = 0, names = {}, slots = {}, reg = Theme.subjects();
    k.subjects.forEach(function (s) { names[s.key] = s.name; });
    var fresh = Object.keys(reg).length; k.subjects.forEach(function (s) { slots[s.key] = reg[s.key] ? reg[s.key].slot : fresh++ % 8 + 1; });
    r.plan.forEach(function (d) { n += d.items.filter(function (i) { return i.kind !== 'break' && i.kind !== 'sleep'; }).length; });
    $('#preview').innerHTML = '<div class="row between"><h2 style="font-size:1.7rem">' + esc(k.name) + '</h2><span class="chip" style="--subj:var(--highlight);--on-subj:var(--on-highlight)">' + n + ' sessions</span></div>' + missed(r, names) +
      r.plan.slice(0, 7).map(function (d) {
        return '<div class="day"><h4>' + dayName(d.date) + (d.note ? '<small>' + d.note + '</small>' : '') + '</h4><div class="tasks">' + d.items.map(function (i) {
          return '<div class="task" style="cursor:default;--subj:' + (i.subject ? 'var(--subject-' + slots[i.subject] + ')' : 'var(--border)') + '">' + (i.at ? '<time>' + i.at + '</time>' : '') + '<span class="grow">' + esc(i.topic) + '<small>' + (names[i.subject] ? esc(names[i.subject]) + ', ' : '') + KIND[i.kind].toLowerCase() + '</small></span>' + (i.mins ? '<span class="mins">' + i.mins + ' min</span>' : '') + '</div>';
        }).join('') + '</div></div>';
      }).join('') + (r.plan.length > 7 ? '<p>Plus ' + (r.plan.length - 7) + ' more days after this.</p>' : '');
  }
  function dayName(d) { var n = Store.diff(Store.today(), d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : Store.nice(d); }
  function missed(r) { return r.skipped.length ? '<p class="warn">' + r.skipped.length + (r.skipped.length === 1 ? ' topic doesn’t' : ' topics don’t') + ' fit in the time you have: ' + esc(r.skipped.slice(0, 5).map(function (s) { return s.topic; }).join(', ')) + (r.skipped.length > 5 ? '…' : '') + '. Add hours, or skip them on purpose.</p>' : ''; }

  $('#form').onsubmit = function (e) { e.preventDefault(); };
  $('#save').onclick = function () {
    var k = last; if (!k) return; var r = Store.makePlan(k);
    k.id = Store.id('k'); k.created = Store.today(); k.plan = r.plan; k.skipped = r.skipped; k.habits = ['Slept 7 hours', 'Phone in another room', 'Drank enough water']; k.track = {}; k.habitLog = {}; delete k.far;
    k.subjects.forEach(function (s) { Theme.addSubject(s.name); });
    if (!Store.saveKit(k)) return toast('Your browser is blocking storage, so this can’t be saved');
    if ($('#starter').checked) k.subjects.forEach(function (s) { for (var d in DATA.decks) if (d.toLowerCase() === s.name.toLowerCase()) Store.addCards(s.key, DATA.decks[d]); });
    Store.write('ss.current.v1', k.id); location.href = 'stash.html#plan';
  };
  addRow();
})();
