(function () {
  'use strict';
  var Q = DATA.quiz, at = 0, ans = [], box = $('#qPanel'), owl = $('#qOwl');
  function ask(focus) {
    var q = Q[at];
    $('#qTitle').textContent = 'Which scholar are you?';
    box.innerHTML = '<div class="row between"><span class="muted">Question ' + (at + 1) + ' of ' + Q.length + '</span>' + (at ? '<button class="btn ghost small" id="back">' + icon('left') + 'Back</button>' : '') + '</div><div class="bar" aria-hidden="true"><i style="width:' + at / Q.length * 100 + '%"></i></div><h2 tabindex="-1">' + q.q + '</h2><div class="opts">' +
      q.a.map(function (a, i) { return '<button data-t="' + a[1] + '"' + (ans[at] === a[1] ? ' class="good"' : '') + '>' + a[0] + '</button>'; }).join('') + '</div>';
    if (focus) $('h2', box).focus({ preventScroll: true });
  }
  function count() { var s = { early: 0, week: 0, night: 0 }; ans.forEach(function (a) { s[a]++; }); return s; }
  function result() {
    var s = count(), top = ['early', 'week', 'night'].sort(function (a, b) { return s[b] - s[a]; })[0], T = DATA.types[top], kits = DATA.kits.filter(function (k) { return k.type === top; });
    owl.src = 'assets/' + T.owl; $('#qTitle').textContent = 'You are ' + T.name.replace('The', 'the') + '.';
    box.innerHTML = '<h2 tabindex="-1">' + T.line + '</h2><p class="lede">' + T.how + '</p><div class="stack" style="gap:12px">' + ['early', 'week', 'night'].map(function (t) {
      var pc = Math.round(s[t] / Q.length * 100); return '<div class="score"><span>' + DATA.types[t].name.replace('The ', '') + '</span><div class="bar"><i style="width:' + pc + '%"></i></div><span>' + pc + '%</span></div>';
    }).join('') + '</div><div class="box stack"><h3>Your kit: ' + kits[1].name + '</h3><p>' + kits[1].blurb + '</p><div class="row"><a class="btn sun" href="build.html?kit=' + kits[1].id + '">Build it</a></div></div><div class="row"><a class="btn ghost small" href="kits.html#' + top + '">More kits for you</a><button class="btn ghost small" id="share">' + icon('copy') + 'Copy my result</button><button class="btn ghost small" id="again">Retake</button></div>';
    $('h2', box).focus({ preventScroll: true }); var r = owl.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 3);
    $('#share').onclick = function () { copyText('I’m ' + T.name.replace('The', 'the') + ' on Scholar’s Stash. Which one are you? ' + location.href.split(/[?#]/)[0], 'Copied. Go expose your friends'); };
    $('#again').onclick = function () { at = 0; ans = []; owl.src = 'assets/owl.svg'; ask(true); };
  }
  box.addEventListener('click', function (e) {
    if (e.target.closest('#back')) { at--; return ask(true); }
    var b = e.target.closest('[data-t]'); if (!b) return;
    ans[at] = b.dataset.t; owl.src = 'assets/' + DATA.types[b.dataset.t].owl; at++;
    if (at < Q.length) ask(true); else result();
  });
  ask();
})();
