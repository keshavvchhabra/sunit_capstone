(function () {
  'use strict';
  var draft = null, dirty = false, group = 'all', saved = true;
  function copy(p) { return JSON.parse(JSON.stringify(p)); }
  function select(id) { draft = copy(Theme.get(id)); dirty = false; saved = true; editor(); library(); }
  function leave() { return !dirty || confirm('You have unsaved changes to “' + draft.name + '”. Leave without saving?'); }

  function library() {
    var st = Theme.state(), all = Theme.all(), g = st.groups.filter(function (x) { return x.id === group; })[0];
    if (!g && group !== 'all' && group !== 'mine') group = 'all';
    $('#groups').innerHTML = [['all', 'All packs'], ['mine', 'Made by me']].concat(st.groups.map(function (x) { return [x.id, x.name]; })).map(function (x) { return '<button data-g="' + x[0] + '" aria-pressed="' + (x[0] === group) + '">' + esc(x[1]) + '</button>'; }).join('') + (g ? '<button data-renameg>' + icon('edit') + '<span class="sr">Rename collection</span></button><button data-delg>' + icon('trash') + '<span class="sr">Delete collection</span></button>' : '');
    var list = all.filter(function (p) { return group === 'all' || (group === 'mine' ? !p.builtIn : g.packIds.indexOf(p.id) >= 0); });
    $('#lib').innerHTML = list.map(function (p) {
      var c = p.colors; return '<button class="pack" data-id="' + p.id + '" aria-pressed="' + (draft && p.id === draft.id) + '"><span class="art" style="background:' + c.bg + '"><i style="background:' + c.surface + '"></i><i style="background:' + c.primary + '"></i><i style="background:' + c['surface-alt'] + '"></i><i style="background:' + c.highlight + '"></i><i style="background:' + c.accent + '"></i></span><b>' + esc(p.name) + (p.id === st.site ? ' <small class="muted">in use</small>' : '') + '</b></button>';
    }).join('') || '<p>' + (group === 'mine' ? 'You haven’t made a pack yet. Duplicate one you like or start from scratch.' : 'This collection is empty. Pick a pack, then tick this collection in the editor.') + '</p>';
  }

  function editor() {
    var p = draft, lock = p.id === 'classic', st = Theme.state();
    $('#editor').innerHTML = '<div class="row between"><h2 style="overflow-wrap:anywhere">' + esc(p.name) + '</h2>' + (p.edited || (!p.builtIn && saved) ? '<button class="btn ghost small" data-a="remove">' + icon(p.builtIn ? 'reset' : 'trash') + (p.builtIn ? 'Restore original' : 'Delete') + '</button>' : '') + '</div>' +
      (lock ? '<div class="box row between"><p style="flex:1 1 220px">This is the official look, so it can’t be edited. Duplicate it and go wild.</p><button class="btn sun small" data-a="dup">Duplicate to edit</button></div>' : '<div class="field"><label for="pname">Pack name</label><input type="text" id="pname" maxlength="40" value="' + esc(p.name) + '"></div>') +
      '<div class="live" id="live"></div>' +
      '<div class="row" style="align-items:end"><div class="field" style="flex:1 1 200px"><label for="where">Use this pack on</label><select id="where"><option value="site">The whole site</option><option value="templates">Only templates and trackers</option>' + Store.kits().map(function (k) { return '<option value="kits:' + k.id + '">Kit: ' + esc(k.name) + '</option>'; }).join('') + subs().map(function (s) { return '<option value="subjects:' + s[0] + '">Subject: ' + esc(s[1]) + '</option>'; }).join('') + '</select></div><button class="btn" data-a="apply">Use pack</button></div>' +
      (lock ? '' : '<div class="row"><button class="btn sun small" data-a="save">Save changes</button><button class="btn ghost small" data-a="dup">Duplicate</button></div>') +
      '<div class="row"><button class="btn ghost small" data-a="share">' + icon('link') + 'Copy share link</button><button class="btn ghost small" data-a="export">' + icon('down') + 'Export JSON</button></div>' +
      '<h3>Colours</h3><div class="swatches">' + Theme.KEYS.map(function (k) { return '<div><input type="color" id="c-' + k + '" data-k="' + k + '" value="' + p.colors[k].toLowerCase() + '" aria-label="' + Theme.LABELS[k] + ' colour picker"' + (lock ? ' disabled' : '') + '><label for="h-' + k + '">' + Theme.LABELS[k] + '</label><input type="text" id="h-' + k + '" data-h="' + k + '" value="' + p.colors[k] + '" maxlength="7" spellcheck="false"' + (lock ? ' disabled' : '') + '></div>'; }).join('') + '</div>' +
      '<div><h3>Can you read it?</h3><ul class="ratio" id="ratio"></ul></div>' +
      (st.groups.length && saved ? '<fieldset style="border:0;padding:0;margin:0" class="stack"><legend><h3>Collections</h3></legend><div class="row" style="gap:10px 22px">' + st.groups.map(function (g) { return '<label class="row"><input type="checkbox" data-ing="' + g.id + '"' + (g.packIds.indexOf(p.id) >= 0 ? ' checked' : '') + '>' + esc(g.name) + '</label>'; }).join('') + '</div></fieldset>' : '');
    live();
  }
  function live() {
    var el = $('#live'); el.style.cssText = Theme.vars(draft);
    el.innerHTML = '<div class="panel"><h3 style="color:var(--primary)">Monday plan</h3><div class="tasks">' + [['Cells', 1, 1], ['Quadratics', 2, 0], ['Past paper', 3, 0]].map(function (t) { return '<div class="task' + (t[2] ? ' done' : '') + '" style="cursor:default;--subj:var(--subject-' + t[1] + ')"><span class="grow">' + t[0] + '</span><span class="mins">50 min</span></div>'; }).join('') + '</div><p class="muted">Two sessions left. <span style="color:var(--accent);font-weight:600">Exam in 6 days</span></p><div class="row" style="gap:5px">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<i class="dot" style="background:var(--subject-' + n + ')"></i>'; }).join('') + '</div></div><div class="box"><h3>What does ATP store?</h3><div class="opts"><button class="good" disabled>Energy ' + icon('check') + '</button><button disabled>Water</button><button class="bad" disabled>Regret ' + icon('x') + '</button></div><span class="chip" style="--subj:var(--highlight);--on-subj:var(--on-highlight);justify-self:start">Quiz card</span></div>';
    $('#ratio').innerHTML = Theme.checks(draft.colors).map(function (c) {
      var r = c.on.map(function (o) { return (Math.floor(o.ratio * 100) / 100).toFixed(2) + ' on ' + o.name; }).join(', ');
      return '<li>' + (c.pass ? icon('check') : icon('x')) + '<b>' + c.label + '</b><span>' + r + '</span>' + (c.pass ? '' : c.fix ? (draft.id === 'classic' ? '' : '<button class="btn small" data-fix="' + c.key + '" data-v="' + c.fix + '"><i class="dot" style="background:' + c.fix + '"></i>Use ' + c.fix + '</button>') : '<span class="muted">No shade works on both. Bring the page and card colours closer together.</span>') + '</li>';
    }).join('') + '<li class="muted">Aim for 4.5 or more (WCAG AA). It’s advice, not a rule: your colours save either way. Text on buttons and dark panels is picked for you.</li>';
  }
  function set(k, v) { draft.colors[k] = v; dirty = true; $('#c-' + k).value = v.toLowerCase(); if (document.activeElement !== $('#h-' + k)) $('#h-' + k).value = v; live(); }
  function subs() { var s = Theme.subjects(); return Object.keys(s).map(function (k) { return [k, s[k].name]; }); }

  function assign() {
    var st = Theme.state(), all = Theme.all();
    function sel(id, label, cur, none) { return '<div class="field"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '" data-scope-sel>' + (none ? '<option value="">' + none + '</option>' : '') + all.map(function (p) { return '<option value="' + p.id + '"' + (p.id === cur ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></div>'; }
    $('#assign').innerHTML = sel('a-site', 'Whole site', st.site) + sel('a-templates', 'Templates and trackers', st.templates, 'Same as the site') +
      Store.kits().map(function (k) { return sel('a-kits:' + k.id, 'Kit: ' + k.name, st.kits[k.id], 'No pack of its own'); }).join('') +
      subs().map(function (s) { return sel('a-subjects:' + s[0], 'Subject: ' + s[1], st.subjects[s[0]], 'No pack of its own'); }).join('');
  }
  function where(w, id) {
    if (w === 'site') return pickPack(id || 'classic'); var p = w.split(':'); Theme.apply(p[0], id || null, p[1]);
    toast(id ? Theme.get(id).name + ' applied' : 'Back to the default for that one');
  }

  $('#groups').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return; var gs = Theme.state().groups, g = gs.filter(function (x) { return x.id === group; })[0], n;
    if (b.dataset.g) group = b.dataset.g;
    if ('renameg' in b.dataset) { n = prompt('Rename collection', g.name); if (n && n.trim()) { g.name = n.trim().slice(0, 30); Theme.setGroups(gs); editor(); } }
    if ('delg' in b.dataset && confirm('Delete the collection “' + g.name + '”? The packs inside stay.')) { Theme.setGroups(gs.filter(function (x) { return x !== g; })); group = 'all'; editor(); }
    library();
  };
  $('#lib').onclick = function (e) { var b = e.target.closest('.pack'); if (b && leave()) { var id = b.dataset.id; select(id); $('[data-id="' + id + '"]', this).focus({ preventScroll: true }); if (innerWidth <= 1000) $('#editor').scrollIntoView(); } };
  $('#newPack').onclick = function () {
    if (!leave()) return; var c = {}; Theme.KEYS.forEach(function (k) { c[k] = '#8A8A8A'; });
    Object.assign(c, { bg: '#F4F4F4', surface: '#FFFFFF', 'surface-alt': '#333333', primary: '#333333', accent: '#595959', highlight: '#DDDDDD', text: '#1A1A1A', 'text-muted': '#5C5C5C' });
    draft = { id: Theme.uid(), name: 'My new pack', colors: c }; dirty = true; saved = false; editor(); library(); $('#editor').scrollIntoView({ block: 'nearest' }); $('#pname').select();
  };
  $('#newGroup').onclick = function () { var n = prompt('Name your collection', 'Exam season'); if (!n || !n.trim()) return; var g = { id: Theme.uid(), name: n.trim().slice(0, 30), packIds: [] }; Theme.setGroups(Theme.state().groups.concat(g)); group = g.id; editor(); library(); toast('Collection made. Tick it in the editor to add a pack'); };

  function persist() { var p = Theme.savePack(draft); if (!p) { toast('Couldn’t save that pack'); return null; } select(p.id); assign(); return p; }
  $('#editor').addEventListener('input', function (e) {
    var t = e.target; if (t.id === 'pname') { draft.name = t.value || 'My pack'; dirty = true; $('h2', this).textContent = draft.name; }
    if (t.dataset.k) set(t.dataset.k, t.value.toUpperCase());
    if (t.dataset.h) { var v = Theme.hex(t.value), ok = !!v && t.value.replace('#', '').length !== 3; t.setAttribute('aria-invalid', !v); if (ok) set(t.dataset.h, v); }
  });
  $('#editor').addEventListener('change', function (e) {
    var t = e.target; if (t.dataset.h) { var v = Theme.hex(t.value); if (v) set(t.dataset.h, v); else toast('Use a hex colour like #1B4470'); t.value = draft.colors[t.dataset.h]; }
    if (t.dataset.ing) { var gs = Theme.state().groups; gs.forEach(function (g) { if (g.id === t.dataset.ing) { g.packIds = g.packIds.filter(function (x) { return x !== draft.id; }); if (t.checked) g.packIds.push(draft.id); } }); Theme.setGroups(gs); library(); }
  });
  $('#editor').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var a = b.dataset.a;
    if (b.dataset.fix) return set(b.dataset.fix, b.dataset.v);
    if (a === 'save' && persist()) toast('Saved');
    if (a === 'dup') { draft = { id: Theme.uid(), name: (draft.name + ' copy').slice(0, 40), colors: copy(draft.colors) }; if (persist()) toast('Copied. This one is all yours'); }
    if (a === 'apply') { var w = $('#where').value, unsaved = dirty || !saved; if (unsaved && !persist()) return; where(w, draft.id); $('#where').value = w; }
    if (a === 'remove' && confirm(draft.builtIn ? 'Put “' + draft.name + '” back to its original colours?' : 'Delete “' + draft.name + '”? Anywhere using it goes back to the default.')) { var id = draft.id, bi = draft.builtIn; Theme.removePack(id); select(bi ? id : Theme.state().site); }
    if (a === 'share') copyText(location.href.split('#')[0] + '#pack=' + Theme.encode(draft), 'Link copied. Anyone who opens it can add this pack');
    if (a === 'export') downloadJson(draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json', { app: 'scholars-stash-packs', packs: [{ name: draft.name, colors: draft.colors }], groups: [] });
  });
  $('#assign').onchange = function (e) { if (e.target.hasAttribute('data-scope-sel')) { var id = e.target.id; where(id.slice(2), e.target.value); document.getElementById(id).focus(); } };
  $('#addSubject').onsubmit = function (e) { e.preventDefault(); if (Theme.addSubject($('#subName').value)) { $('#subName').value = ''; assign(); if (!dirty) editor(); } };
  $('#reset').onclick = function () { resetColours(); if (!dirty) select('classic'); };
  $('#exportAll').onclick = function () { var s = Theme.state(); if (!s.packs.length) return toast('You haven’t made any packs yet'); downloadJson('scholars-stash-packs.json', { app: 'scholars-stash-packs', packs: s.packs, groups: s.groups }); };
  $('#importFile').onchange = function () {
    readJson(this, function (j) {
      var list = j && Array.isArray(j.packs) ? j.packs.map(Theme.clean).filter(Boolean) : [], map = {}, last;
      if (!list.length) return toast('No colour packs found in that file');
      list.forEach(function (p) { var old = p.id; p.id = Theme.uid(); map[old] = p.id; last = Theme.savePack(p); });
      var gs = (Array.isArray(j.groups) ? j.groups : []).filter(function (g) { return g && g.name && Array.isArray(g.packIds); }).map(function (g) { return { id: Theme.uid(), name: String(g.name).slice(0, 30), packIds: g.packIds.map(function (x) { return map[x] || (Theme.isBuiltIn(x) ? x : null); }).filter(Boolean) }; });
      if (gs.length) Theme.setGroups(Theme.state().groups.concat(gs));
      if (!dirty) select(last.id); library(); assign(); toast(list.length + (list.length === 1 ? ' pack added' : ' packs added'));
    });
  };
  function incoming() {
    var m = location.hash.match(/^#pack=([\w-]+)$/); if (!m) return; var p = Theme.decode(m[1]);
    if (!p) return toast('That pack link is broken. Ask for a fresh one');
    $('#incoming').innerHTML = '<div class="box row between"><div class="row">' + swatch(p) + '<h3>Someone shared “' + esc(p.name) + '” with you</h3></div><div class="row"><button class="btn sun small" id="take">Add to my packs</button><button class="btn small" id="nope">No thanks</button></div></div>';
    var clear = function () { $('#incoming').innerHTML = ''; history.replaceState(null, '', location.pathname); };
    $('#take').onclick = function () { p.id = Theme.uid(); if (Theme.savePack(p)) { clear(); select(p.id); assign(); toast('Added. Press “Use pack” to wear it'); } }; $('#nope').onclick = clear;
  }
  window.addEventListener('hashchange', incoming);
  window.addEventListener('beforeunload', function (e) { if (dirty) e.preventDefault(); });
  document.addEventListener('ss:theme', function () { library(); assign(); });
  select(Theme.state().site); assign(); incoming();
})();
