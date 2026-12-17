(function () {
  'use strict';
  function show(t) {
    if (!DATA.types[t]) t = 'all';
    $$('#filter button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === t); });
    $('#kits').innerHTML = DATA.kits.filter(function (k) { return t === 'all' || k.type === t; }).map(kitCard).join('');
  }
  $('#filter').onclick = function (e) { var b = e.target.closest('button'); if (b) { history.replaceState(null, '', b.dataset.t === 'all' ? 'kits.html' : '#' + b.dataset.t); show(b.dataset.t); } };
  window.addEventListener('hashchange', function () { show(location.hash.slice(1)); });
  show(location.hash.slice(1));
})();
