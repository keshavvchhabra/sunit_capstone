/* Scholar's Stash – shared header, footer, icons, toast, confetti and the quick colour menu.
   Loaded first thing in <body> so the header is there straight away. */
(function () {
  'use strict';
  var $ = window.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = window.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  window.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var P = {
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.7 0 2-1.2 1.4-2.3-.7-1.3.1-2.7 1.6-2.7H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1"/><circle cx="11" cy="7.2" r="1"/><circle cx="15.7" cy="8.6" r="1"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>', play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    print: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', up: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>', copy: '<path d="M9 9h11v11H9zM15 9V4H4v11h5"/>', shuffle: '<path d="M4 7h3c5 0 5 10 10 10h3M17 14l3 3-3 3M4 17h3c1.700 0 2.800-1 3.700-2.500M20 7h-3c-1.700 0-2.800 1-3.700 2.500M17 4l3 3-3 3"/>',
    reset: '<path d="M5 5v5h5M5.500 10a7.500 7.500 0 1 1-1 5"/>', edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', right: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="M19 12H5M11 6l-6 6 6 6"/>'
  };
  window.icon = function (n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>'; };

  var here = location.pathname.split('/').pop() || 'index.html';
  var links = [['kits.html', 'Study kits'], ['quiz.html', 'Scholar Quiz'], ['colours.html', 'Colour packs'], ['stash.html', 'My Stash']];
  var lockup = '<a class="lockup" href="index.html" aria-label="Scholar\'s Stash home"><img src="assets/logo.svg" alt="" width="46" height="46"><span>Scholar\'s<br>Stash</span></a>';
  document.currentScript.insertAdjacentHTML('afterend',
    '<a class="skip" href="#main">Skip to content</a><header class="top"><div class="top-in">' + lockup +
    '<nav id="nav" aria-label="Main">' + links.map(function (l) { return '<a href="' + l[0] + '"' + (here === l[0] ? ' aria-current="page"' : '') + '>' + l[1] + '</a>'; }).join('') +
    '<a class="btn small" href="build.html"' + (here === 'build.html' ? ' aria-current="page"' : '') + '>Build my kit</a></nav>' +
    '<button class="round" id="paletteBtn" aria-expanded="false" aria-controls="paletteMenu" aria-label="Change site colours">' + icon('palette') + '</button>' +
    '<button class="round" id="navBtn" aria-expanded="false" aria-controls="nav" aria-label="Menu">' + icon('menu') + '</button>' +
    '<div class="pop" id="paletteMenu" hidden></div></div></header>');

  function swatch(p) { var c = p.colors; return '<span class="sw" style="background:' + c.bg + '"><i style="background:' + c.surface + '"></i><i style="background:' + c.primary + '"></i><i style="background:' + c.accent + '"></i><i style="background:' + c.highlight + '"></i></span>'; }
  window.swatch = swatch;
  function menu() {
    var cur = Theme.state().site;
    $('#paletteMenu').innerHTML = '<h2>Pick your colours</h2><div class="pop-list">' + Theme.all().map(function (p) {
      return '<button data-pack="' + p.id + '" aria-pressed="' + (p.id === cur) + '">' + swatch(p) + '<span>' + esc(p.name) + '</span></button>';
    }).join('') + '</div><button class="btn small" id="popReset">' + icon('reset') + 'Reset to Scholar\'s Stash colours</button><a href="colours.html">Make your own pack</a>';
  }
  function toggle(btn, el, show) { btn.setAttribute('aria-expanded', show); if (el.id === 'nav') el.classList.toggle('open', show); else el.hidden = !show; }
  $('#paletteBtn').onclick = function () { var s = $('#paletteMenu').hidden; if (s) menu(); toggle(this, $('#paletteMenu'), s); toggle($('#navBtn'), $('#nav'), false); };
  $('#navBtn').onclick = function () { toggle(this, $('#nav'), !$('#nav').classList.contains('open')); toggle($('#paletteBtn'), $('#paletteMenu'), false); };
  $('#paletteMenu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pack]');
    if (b) { pickPack(b.dataset.pack); menu(); var f = $('[data-pack="' + b.dataset.pack + '"]', this); if (f) f.focus(); }
    if (e.target.closest('#popReset')) { resetColours(); menu(); }
    e.stopPropagation();
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.top')) { toggle($('#paletteBtn'), $('#paletteMenu'), false); toggle($('#navBtn'), $('#nav'), false); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('#paletteMenu').hidden) $('#paletteBtn').focus(); toggle($('#paletteBtn'), $('#paletteMenu'), false); toggle($('#navBtn'), $('#nav'), false); } });

  window.pickPack = function (id) {
    if (!Theme.apply('site', id)) return toast('Your browser is blocking storage, so colours can’t be saved');
    var own = Object.keys(Theme.state().kits).length + Object.keys(Theme.state().subjects).length;
    toast(Theme.get(id).name + ' is on' + (own ? '. Kits and subjects with their own pack keep it' : ''));
  };
  window.resetColours = function () { Theme.reset(); toast('Back to Scholar’s Stash colours'); };

  var timer;
  window.toast = function (msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(function () { t.classList.remove('on'); }, 3200);
  };
  window.confetti = function (x, y) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var box = document.createElement('div'); box.className = 'confetti'; box.style.left = x + 'px'; box.style.top = y + 'px';
    for (var i = 0; i < 26; i++) {
      var p = document.createElement('i'), a = Math.random() * 6.28, r = 60 + Math.random() * 110;
      p.style.cssText = 'background:var(--subject-' + (i % 8 + 1) + ');--x:' + Math.cos(a) * r + 'px;--y:' + (Math.sin(a) * r - 50) + 'px;--r:' + Math.random() * 540 + 'deg';
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 1100);
  };
  window.copyText = function (text, msg) {
    var done = function () { toast(msg); }, old = function () { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); t.remove(); if (ok) done(); else prompt('Copy this:', text); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, old); else old();
  };
  window.downloadJson = function (name, data) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  };
  window.readJson = function (input, cb) {
    var f = input.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { var d = null; try { d = JSON.parse(r.result); } catch (e) { } input.value = ''; cb(d); }; r.readAsText(f);
  };
  window.kitShape = function (k) { return '<div class="shape" aria-hidden="true">' + k.shape.map(function (h) { return '<i style="height:' + h * 10 + '%"></i>'; }).join('') + '</div>'; };
  window.kitCard = function (k) {
    var T = DATA.types[k.type], when = k.days === 0 ? 'Exam day' : k.days === 1 ? 'One night' : k.days + ' days';
    return '<article class="kit ' + k.type + '"><span class="burst">' + when + '</span>' + kitShape(k) + '<h3>' + k.name + '</h3><p>' + k.blurb + '</p><ul class="ticks">' +
      k.has.map(function (h) { return '<li>' + icon('check') + h + '</li>'; }).join('') + '</ul><p class="for">For ' + T.plural.replace('The', 'the') + ', about ' + k.hours + ' hours a day</p><a class="btn" href="build.html?kit=' + k.id + '">Use this kit</a></article>';
  };

  document.addEventListener('DOMContentLoaded', function () {
    document.body.insertAdjacentHTML('beforeend', '<footer class="foot"><div class="foot-in"><p class="signoff">Order. Study. Repeat.</p><div class="foot-row">' + lockup +
      '<nav aria-label="Footer">' + [['build.html', 'Build my kit']].concat(links).map(function (l) { return '<a href="' + l[0] + '">' + l[1] + '</a>'; }).join('') + '</nav>' +
      '<p>Your exam. Your strategy. Your slay.<br>Everything you save stays in this browser.</p></div></div></footer><div id="toast" role="status" aria-live="polite"></div>');
  });
})();
