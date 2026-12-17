/* Scholar's Stash – theme engine.
   Loaded in <head> so colours are set before anything paints.
   Every colour on the site comes from the CSS variables written here. */
(function () {
  'use strict';

  var KEYS = ['bg', 'surface', 'surface-alt', 'primary', 'accent', 'highlight', 'text', 'text-muted', 'border',
    'subject-1', 'subject-2', 'subject-3', 'subject-4', 'subject-5', 'subject-6', 'subject-7', 'subject-8'];

  var LABELS = {
    bg: 'Page background', surface: 'Cards', 'surface-alt': 'Dark panels', primary: 'Buttons and links',
    accent: 'Accent and alerts', highlight: 'Stickers', text: 'Text', 'text-muted': 'Quiet text', border: 'Borders and footer'
  };
  for (var n = 1; n <= 8; n++) LABELS['subject-' + n] = 'Subject ' + n;

  /* Brand colours live in this first row. Swap them here if the exact Instagram samples differ.
     Order of values is the order of KEYS. */
  var BUILT_IN = [
    ['classic', 'Scholar Classic', '#BCD4EE #FFF2BE #1B2D4B #1B4470 #7A1020 #E3AE2E #1B2D4B #5A4038 #5A4038 #1B4470 #7A1020 #E3AE2E #5A4038 #6C91BC #9F7733 #A85F57 #1B2D4B'],
    ['pastel', 'Pastel Dream', '#FCE7F0 #FFFDF8 #C9DDF7 #8A3B73 #A63A50 #FFD97D #40304D #6B5675 #C7A4C4 #E79AB8 #9CC3F0 #B7E0B4 #FFD27A #C5A8EA #F7AE8D #8FD6CF #D98FA6'],
    ['midnight', 'Midnight Study', '#0F1630 #1A2447 #2B3A70 #8FB4FF #FF9DB0 #FFD166 #EEF2FF #A9B5DC #3D4D85 #8FB4FF #FF9DB0 #FFD166 #7FE0B0 #C3A6FF #FFB07C #6FD6E8 #E58FD6'],
    ['sunrise', 'Sunrise Crunch', '#FFD9BF #FFF7EA #6B2340 #A3312B #8A2454 #FFC23D #43182B #784252 #8F4A3F #D9483B #F08A24 #FFC23D #8A2454 #E86A8A #B4552D #6B2340 #F2A07B'],
    ['forest', 'Forest Focus', '#DCE8CF #FBFAEC #1F3D2B #23603C #8C3B1C #E6B93C #1C3325 #4A6150 #55694C #23603C #8C3B1C #E6B93C #6FA35B #3F7F86 #A67C3D #93B04A #5B4A35'],
    ['lavender', 'Lavender Recall', '#E3DCF7 #FFFCFF #3A2A66 #5B3DA8 #A12A6B #F6C94E #2C2050 #61557F #A595CF #5B3DA8 #A12A6B #F6C94E #8E79D6 #4C87C7 #D678B4 #57A398 #3A2A66'],
    ['mono', 'Mono Minimal', '#EDEDED #FFFFFF #1C1C1C #2B2B2B #555555 #D2D2D2 #141414 #565656 #8C8C8C #1C1C1C #4A4A4A #747474 #9A9A9A #B8B8B8 #333333 #616161 #D2D2D2'],
    ['bubblegum', 'Bubblegum Panic', '#FFC9DE #FFF8D9 #232B7A #2B3CC4 #B3124F #FFDD33 #1E2360 #5A4377 #E0709F #2B3CC4 #F0468A #FFDD33 #2F9E6E #8C5BE0 #FF8A4C #35A7DB #B3124F'],
    ['matcha', 'Matcha Break', '#EEF0D8 #FFFFF6 #4B5D2A #47691F #9A4420 #F2C6A8 #2B3518 #5F6B45 #B5BE8C #7D9B45 #C9764B #F2C6A8 #4B5D2A #B4A04A #7FB4A0 #D99A9A #8A6F4D'],
    ['ocean', 'Ocean Deep Dive', '#C4ECEC #F7FFFC #0B3B52 #075E75 #B23A2E #FFC857 #0A2E40 #3D6472 #5E9BA6 #075E75 #E4604E #FFC857 #2BA8A0 #3F7CC9 #F59B6C #0B3B52 #7FCBB5'],
    ['retro', 'Retro Library', '#EAD2AC #FFF8E8 #4A2432 #7B2D3B #1F5C5A #E59F3C #3A1D22 #6E4C43 #A67B5B #7B2D3B #1F5C5A #E59F3C #C65D3B #5F7F4F #8C6A8E #466E94 #4A2432'],
    ['neon', 'Neon All-Nighter', '#150F2B #241A45 #3E2A7A #6FF0D2 #FF8CC6 #F4F06A #F8F4FF #BBAEE3 #5A4699 #6FF0D2 #FF8CC6 #F4F06A #8FB8FF #FFA46B #C79BFF #8BE36B #FF7A8A']
  ].map(function (p) {
    var c = {}; p[2].split(' ').forEach(function (v, i) { c[KEYS[i]] = v; });
    return { id: p[0], name: p[1], colors: c, builtIn: true };
  });

  var STORE = 'ss.theme.v1';
  var blank = function () { return { packs: [], groups: [], site: 'classic', templates: null, kits: {}, subjects: {} }; };
  var state = load();

  function load() {
    var s = blank();
    try {
      var raw = JSON.parse(localStorage.getItem(STORE) || '{}');
      s.packs = (raw.packs || []).map(clean).filter(Boolean);
      s.groups = (raw.groups || []).filter(function (g) { return g && g.id && g.name && Array.isArray(g.packIds); });
      s.site = raw.site || 'classic'; s.templates = raw.templates || null;
      s.kits = raw.kits || {}; s.subjects = raw.subjects || {};
    } catch (e) { /* private mode or corrupt data: fall back to the brand look */ }
    return s;
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { return false; }
    paint(); return true;
  }

  /* ---------- colour maths ---------- */
  function hex(v) {
    v = String(v || '').trim(); if (v[0] !== '#') v = '#' + v;
    if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    return /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : null;
  }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function lum(h) {
    var c = rgb(h).map(function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function toHsl(h) {
    var c = rgb(h).map(function (v) { return v / 255; }), mx = Math.max.apply(0, c), mn = Math.min.apply(0, c), d = mx - mn, l = (mx + mn) / 2, H = 0;
    if (d) H = mx === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    return [H * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  }
  function fromHsl(H, s, l) {
    var a = s * Math.min(l, 1 - l);
    return '#' + [0, 8, 4].map(function (n) {
      var k = (n + H / 30) % 12, v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(v * 255).toString(16).padStart(2, '0');
    }).join('').toUpperCase();
  }
  /* Smallest lightness change that passes against every given background. */
  function suggest(color, backs, target) {
    var h = toHsl(color); target = target || 4.5;
    for (var d = 1; d <= 200; d++) for (var sign = -1; sign <= 1; sign += 2) {
      var l = h[2] + sign * d / 200; if (l < 0 || l > 1) continue;
      var c = fromHsl(h[0], h[1], l);
      if (backs.every(function (b) { return contrast(c, b) >= target; })) return c;
    }
    return null;
  }
  /* Best readable text colour for a filled area, taken from the pack first. */
  function on(fill, c) {
    var best = [c.surface, c.text, c.bg].sort(function (a, b) { return contrast(b, fill) - contrast(a, fill); })[0];
    if (contrast(best, fill) >= 4.5) return best;
    return contrast('#FFFFFF', fill) > contrast('#000000', fill) ? '#FFFFFF' : '#000000';
  }
  /* WCAG AA report for the pairs the site really uses. */
  function checks(c) {
    return [['text', 'Text'], ['text-muted', 'Quiet text'], ['primary', 'Buttons and links'], ['accent', 'Accent']].map(function (t) {
      var on = [['bg', 'the page'], ['surface', 'cards']].map(function (b) { return { name: b[1], ratio: contrast(c[t[0]], c[b[0]]) }; });
      var pass = on.every(function (x) { return x.ratio >= 4.5; });
      return { key: t[0], label: t[1], on: on, pass: pass, fix: pass ? null : suggest(c[t[0]], [c.bg, c.surface]) };
    });
  }

  /* ---------- packs ---------- */
  function clean(p) {
    if (!p || typeof p !== 'object' || !p.colors) return null;
    var c = {};
    for (var i = 0; i < KEYS.length; i++) {
      var v = hex(p.colors[KEYS[i]]); if (!v) return null; c[KEYS[i]] = v;
    }
    var id = String(p.id || '').replace(/[^a-z0-9-]/gi, '') || uid();
    return { id: id, name: String(p.name || 'My pack').slice(0, 40), colors: c };
  }
  function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function all() {
    var edited = {}; state.packs.forEach(function (p) { edited[p.id] = p; });
    var base = BUILT_IN.map(function (b) {
      return edited[b.id] && b.id !== 'classic' ? { id: b.id, name: edited[b.id].name, colors: edited[b.id].colors, builtIn: true, edited: true } : b;
    });
    return base.concat(state.packs.filter(function (p) { return !isBuiltIn(p.id); }));
  }
  function isBuiltIn(id) { return BUILT_IN.some(function (b) { return b.id === id; }); }
  function get(id) { return all().filter(function (p) { return p.id === id; })[0] || BUILT_IN[0]; }
  function exists(id) { return all().some(function (p) { return p.id === id; }); }

  function vars(pack) {
    var c = pack.colors, out = '';
    KEYS.forEach(function (k) { out += '--' + k + ':' + c[k] + ';'; });
    ['surface-alt', 'primary', 'accent', 'highlight', 'border'].concat(KEYS.slice(9)).forEach(function (k) { out += '--on-' + k + ':' + on(c[k], c) + ';'; });
    return out + 'color-scheme:' + (lum(c.bg) < .2 ? 'dark' : 'light') + ';';
  }

  /* Subjects are remembered once, so "Biology" keeps its colour in every kit. */
  function subjects() { try { return JSON.parse(localStorage.getItem('ss.subjects.v1') || '{}'); } catch (e) { return {}; } }
  function subjectKey(name) {
    var s = String(name).trim().toLowerCase(), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return 's' + h.toString(36);
  }
  function addSubject(name) {
    name = String(name).trim().slice(0, 40); if (!name) return null;
    var key = subjectKey(name), s = subjects();
    if (!s[key]) {
      s[key] = { name: name, slot: Object.keys(s).length % 8 + 1 };
      try { localStorage.setItem('ss.subjects.v1', JSON.stringify(s)); } catch (e) { }
      paint();
    }
    return key;
  }

  function paint() {
    var css = ':root{' + vars(get(state.site)) + '}', id;
    if (state.templates) css += '[data-scope="templates"]{' + vars(get(state.templates)) + '}';
    for (id in state.kits) if (/^[a-z0-9]+$/.test(id)) css += '[data-kit="' + id + '"]{' + vars(get(state.kits[id])) + '}';
    var subs = subjects();
    for (id in subs) {
      if (!/^s[a-z0-9]+$/.test(id)) continue;
      var p = state.subjects[id] && get(state.subjects[id]), slot = Math.min(8, Math.max(1, subs[id].slot | 0));
      css += '[data-subject="' + id + '"]{--subj:' + (p ? p.colors.primary : 'var(--subject-' + slot + ')') + ';--on-subj:' + (p ? on(p.colors.primary, p.colors) : 'var(--on-subject-' + slot + ')') + '}';
      if (p) css += '[data-subject="' + id + '"].skin{' + vars(p) + '}';
    }
    var el = document.getElementById('ss-theme');
    if (!el) { el = document.createElement('style'); el.id = 'ss-theme'; document.head.appendChild(el); }
    el.textContent = css;
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = get(state.site).colors.bg;
    document.dispatchEvent(new CustomEvent('ss:theme'));
  }

  function apply(scope, packId, target) {
    if (scope === 'site') { state.site = packId || 'classic'; state.templates = null; }
    else if (scope === 'templates') state.templates = packId || null;
    else { if (packId) state[scope][target] = packId; else delete state[scope][target]; }
    return save();
  }

  /* ---------- sharing ---------- */
  function encode(p) {
    var s = JSON.stringify([p.name, KEYS.map(function (k) { return p.colors[k].slice(1); }).join('')]);
    return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    try {
      var a = JSON.parse(decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/'))))), c = {};
      KEYS.forEach(function (k, i) { c[k] = '#' + a[1].substr(i * 6, 6); });
      return clean({ name: a[0], colors: c });
    } catch (e) { return null; }
  }

  window.Theme = {
    KEYS: KEYS, LABELS: LABELS, all: all, get: get, exists: exists, isBuiltIn: isBuiltIn, uid: uid, hex: hex, clean: clean, vars: vars,
    contrast: contrast, checks: checks, suggest: suggest, encode: encode, decode: decode, apply: apply,
    subjects: subjects, addSubject: addSubject, subjectKey: subjectKey,
    state: function () { return state; },
    reset: function () { state.site = 'classic'; state.templates = null; state.kits = {}; state.subjects = {}; return save(); },
    savePack: function (p) {
      p = clean(p); if (!p || p.id === 'classic') return null;
      var i = state.packs.findIndex(function (x) { return x.id === p.id; });
      if (i < 0) state.packs.push(p); else state.packs[i] = p;
      return save() ? p : null;
    },
    removePack: function (id) {
      state.packs = state.packs.filter(function (p) { return p.id !== id; });
      if (!isBuiltIn(id)) {
        if (state.site === id) state.site = 'classic';
        if (state.templates === id) state.templates = null;
        ['kits', 'subjects'].forEach(function (s) { for (var k in state[s]) if (state[s][k] === id) delete state[s][k]; });
        state.groups.forEach(function (g) { g.packIds = g.packIds.filter(function (x) { return x !== id; }); });
      }
      save();
    },
    setGroups: function (g) { state.groups = g; save(); }
  };

  paint();
  window.addEventListener('storage', function (e) { if (e.key === STORE || e.key === 'ss.subjects.v1' || e.key === null) { state = load(); paint(); } });
})();
