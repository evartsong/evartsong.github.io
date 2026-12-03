/* Type motion. See the notes at the top of motion.css.
   Add to a page with:  <link rel="stylesheet" href="assets/motion.css">  +  <script src="assets/motion.js"></script>
   (after main.js, so project pages are already built). It works on whatever of these the page has:
   home title + HUD, kickers, headings (.es-h1 / .es-h2 / project hero h1 / profile head), trophies,
   Season pass picks, project results, History chapter dates, the footer headline. */
(function () {
  var html = document.documentElement;
  var calm = !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm || !('IntersectionObserver' in window) || !window.requestAnimationFrame) { html.classList.remove('mo'); return; }
  html.classList.add('mo');
  window.__mo = true;
  var each = function (sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); };

  /* wrap each word of a heading: <span class="mo-w"><span class="mo-c">word</span></span>
     (whole words, so the font's kerning stays intact and screen readers read it normally).
     Line breaks (<br>) are kept, so "Campaign<br>log" stays on two lines. */
  function words(el) {
    var tmp = document.createElement('div'), k = 0;
    var lines = el.innerHTML.split(/<br\s*\/?>/i).map(function (h) { tmp.innerHTML = h; return tmp.textContent.replace(/\s+/g, ' ').trim(); });
    el.textContent = '';
    lines.forEach(function (line, li) {
      if (li) el.appendChild(document.createElement('br'));
      line.split(' ').forEach(function (w, i) {
        if (!w) return;
        if (i) el.appendChild(document.createTextNode(' '));
        var o = document.createElement('span'); o.className = 'mo-w';
        var c = document.createElement('span'); c.className = 'mo-c'; c.textContent = w; c.style.setProperty('--i', k++);
        o.appendChild(c); el.appendChild(o);
      });
    });
  }
  function rise(el) {
    el.classList.add('mo-on');
    var n = el.querySelectorAll('.mo-c').length;
    setTimeout(function () { el.classList.add('mo-done'); }, 1000 + n * 90 + 100);
  }

  /* decode: a mono label resolves left to right through random characters */
  var GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789#/+<>';
  function decode(el, delay) {
    var fin = el.textContent, n = fin.length, dur = Math.max(420, n * 30), t0 = 0;
    setTimeout(function () {
      el.classList.add('mo-on');
      requestAnimationFrame(function step(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur), shown = Math.floor(p * n), out = '';
        for (var i = 0; i < n; i++) {
          var ch = fin.charAt(i);
          if (i < shown || ch === ' ' || ch === '·') out += ch;
          else if (i < shown + 4) out += GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
          else out += ' ';
        }
        el.textContent = p < 1 ? out : fin;
        if (p < 1) requestAnimationFrame(step);
      });
    }, delay || 0);
  }

  /* tally: every number in the text counts up from zero (only if one of them is 5 or more).
     Returns a starter: start(delay, whenDone), or null when there's nothing worth counting. */
  function tallyPrep(el) {
    var fin = el.textContent, nums = (fin.match(/\d+/g) || []).map(Number);
    if (!nums.length || Math.max.apply(null, nums) < 5) return null;
    var fmt = function (e) {
      var k = 0;
      return fin.replace(/\d+/g, function (m) { var s = String(Math.round(nums[k++] * e)); while (s.length < m.length && m.charAt(0) === '0') s = '0' + s; return s; });
    };
    el.textContent = fmt(0);
    return function (delay, done) {
      var t0 = 0, dur = 1200;
      setTimeout(function () {
        requestAnimationFrame(function step(t) {
          if (!t0) t0 = t;
          var p = Math.min(1, (t - t0) / dur);
          el.textContent = p < 1 ? fmt(1 - Math.pow(1 - p, 3)) : fin;
          if (p < 1) requestAnimationFrame(step); else if (done) done();
        });
      }, delay || 0);
    };
  }

  /* run fn once, the first time el comes into view */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var fn = e.target.__mo; e.target.__mo = null;
      if (fn) fn();
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  function once(el, fn) { el.__mo = fn; io.observe(el); }

  /* ---------- 1. home title: start-up sequence ----------
     HUD types in, then the kicker, then EVA and SONG rise, then the rest fades in */
  var title = document.querySelector('.es-title');
  var name = title && title.querySelector('.es-title__name');
  if (title && name) {
    Array.prototype.forEach.call(name.children, function (w, i) {
      var c = document.createElement('span'); c.className = 'mo-c'; c.textContent = w.textContent; c.style.setProperty('--i', i + 1);
      w.textContent = ''; w.className = (w.className ? w.className + ' ' : '') + 'mo-w'; w.appendChild(c);
    });
    name.classList.add('mo-rise');
    var tk = title.querySelector('.es-title__kicker');
    if (tk) tk.classList.add('mo-dec');
    var hud = title.querySelectorAll('.es-hud .es-d, .es-hud .es-m');
    each('.es-hud .es-d, .es-hud .es-m', function (h) { h.classList.add('mo-dec'); }, title);
    var go = function () {
      if (go.done) return; go.done = true;
      Array.prototype.forEach.call(hud, function (h, i) { decode(h, (i % 2) * 120); });
      if (tk) decode(tk, 200);
      setTimeout(function () { rise(name); title.classList.add('mo-on'); }, 320);
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(go, 80); });
    setTimeout(go, 1200); /* don't wait forever on slow fonts */
  }

  /* ---------- 2. kickers + headings (every page) ---------- */
  each('.es-h1, .es-h2, .es-profile__head, .es-phero h1', function (h) {
    words(h); h.classList.add('mo-rise');
    var started = false, start = function () { if (started) return; started = true; setTimeout(function () { rise(h); }, 160); };
    h.__start = start;
    once(h, start);
  });
  /* a kicker starts its own heading too, so the heading never sits blank under a decoded label
     (on phones the heading can be just inside the bottom edge when the label comes into view) */
  each('.es-kicker, .es-phero .es-pills .es-chip', function (k) {
    k.classList.add('mo-dec');
    var h = k.nextElementSibling || (k.parentNode && k.parentNode.nextElementSibling);
    once(k, function () { decode(k, 0); if (h && h.__start) h.__start(); });
  });

  /* ---------- 3. trophy case: each trophy counts up, then unlocks ---------- */
  var trophies = document.querySelector('.es-trophies');
  if (trophies) {
    var cards = trophies.querySelectorAll('.es-trophy');
    var count = trophies.parentNode.querySelector('.es-count');
    var total = cards.length, unlocked = 0, pad = function (v) { return (v < 10 ? '0' : '') + v; };
    var countFin = count ? count.textContent : '';
    if (count) count.textContent = countFin.replace(/^\d+/, '00');
    var starts = Array.prototype.map.call(cards, function (c) { var v = c.querySelector('.es-trophy__value'); return v ? tallyPrep(v) : null; });
    var unlock = function (card) {
      card.classList.add('mo-unlock');
      unlocked++;
      if (count) count.textContent = unlocked >= total ? countFin : countFin.replace(/^\d+/, pad(unlocked));
    };
    once(trophies, function () {
      Array.prototype.forEach.call(cards, function (card, i) {
        var delay = i * 110;
        if (starts[i]) starts[i](delay, function () { unlock(card); });
        else setTimeout(function () { unlock(card); }, delay + 700);
      });
    });
  }

  /* ---------- 4. project page results count up like the trophies ---------- */
  var results = document.querySelector('.es-results');
  if (results) {
    var rs = Array.prototype.map.call(results.querySelectorAll('li b'), function (b) { return tallyPrep(b); });
    once(results, function () { rs.forEach(function (r, i) { if (r) r(i * 110); }); });
  }

  /* ---------- 5. History: each chapter's date line types in as it arrives ---------- */
  each('.es-chapter__meta', function (m) { m.classList.add('mo-dec'); once(m, function () { decode(m, 0); }); });

  /* ---------- 6. Season pass: picking a number makes the new featured title rise ---------- */
  var passNums = document.getElementById('pass-nums');
  if (passNums) passNums.addEventListener('click', function (e) {
    if (!e.target.closest('[data-t]')) return;
    /* main.js has just rebuilt the grid (its listener runs first) */
    var t = document.querySelector('#tiers .es-tile--feat .es-tile__title');
    if (!t) return;
    words(t); t.classList.add('mo-rise');
    requestAnimationFrame(function () { requestAnimationFrame(function () { rise(t); }); });
  });

  /* ---------- 7. scroll-linked: title pulls apart, footer comes together ---------- */
  var foot = document.querySelector('.es-contact__head');
  if (foot) words(foot);
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var tick = false;
  function onScroll() {
    tick = false;
    var vh = window.innerHeight;
    if (name) {
      var r = title.getBoundingClientRect();
      if (r.bottom > -50) name.style.setProperty('--p', clamp(-r.top / (r.height * 0.85)).toFixed(3));
    }
    if (foot) {
      var f = foot.getBoundingClientRect();
      if (f.top < vh + 50) {
        var left = document.documentElement.scrollHeight - vh - window.scrollY; /* scroll still available below */
        var start = vh, end = Math.max(vh * 0.55, f.top - left + 40);
        if (end > start - 120) end = start - 120;
        foot.style.setProperty('--q', clamp((start - f.top) / (start - end)).toFixed(3));
      } else foot.style.setProperty('--q', 0);
    }
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
