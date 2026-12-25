// routing, home centerpiece and copy button for the main page (index.html and 200.html)
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pages = ['home', 'projects', 'resume', 'contact'];
  var links = $('menu').querySelectorAll('a');
  var firstRoute = true;
  var SITE = 'https://mplshassan.surge.sh';

  // turn old #hash links into clean paths
  function fixLegacyHash() {
    var h = location.hash.replace('#', '');
    if (!h) return;
    var path = null;
    if (h === 'more' || h === 'home') path = '/';
    else if (pages.indexOf(h) > -1) path = '/' + h;
    else if ($('p-' + h)) path = '/projects/' + h;
    if (path) history.replaceState(null, '', path);
  }

  function go(path) {
    if (path !== location.pathname) history.pushState(null, '', path);
    route();
  }

  // internal links change the view without a page load
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    if (href && href.charAt(0) === '/' && pages.indexOf(href.split(/[?#]/)[0].split('/').filter(Boolean)[0] || 'home') > -1) { e.preventDefault(); go(href); }
  });

  // side pane jumps scroll in place, without touching the route
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[data-jump]') : null;
    if (!a) return;
    e.preventDefault();
    var t = $(a.getAttribute('href').slice(1));
    if (t) t.scrollIntoView();
  });

  // highlight the résumé section being read
  window.addEventListener('scroll', function () {
    var jumps = document.querySelectorAll('a[data-jump]'), cur = 0;
    jumps.forEach(function (a, i) {
      var t = $(a.getAttribute('href').slice(1));
      if (t && t.getBoundingClientRect().top < window.innerHeight / 3) cur = i;
    });
    jumps.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }, { passive: true });

  function route() {
    fixLegacyHash();
    var parts = location.pathname.replace(/\.html$/, '').split('/').filter(Boolean);
    var id = parts[0] || 'home', target = null;
    if (id === 'projects' && parts[1]) target = $('p-' + parts[1]);
    if (pages.indexOf(id) === -1) id = 'home';

    pages.forEach(function (p) { $(p).hidden = (p !== id); });
    links.forEach(function (a) {
      if (a.getAttribute('href') === (id === 'home' ? '/' : '/' + id)) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var names = { home: '', projects: 'Projects', resume: 'Résumé', contact: 'Contact' };
    document.title = (names[id] ? names[id] + ' – ' : '') + 'Mustafa Hassan';
    document.querySelector('link[rel="canonical"]').href = SITE + (id === 'home' ? '/' : '/' + id);

    // chrome.js closes the menu, effects.js redraws
    document.dispatchEvent(new Event('viewchange'));
    if (target) {
      // measure with stacking off, so jumps also work for cards already stuck
      var deck = target.parentNode;
      deck.classList.add('flat');
      var y = target.getBoundingClientRect().top + window.scrollY;
      deck.classList.remove('flat');
      window.scrollTo(0, y - (parseFloat(getComputedStyle(target).top) || 24));
    }
    else window.scrollTo(0, 0);
    // move focus to the new section after a page change
    if (!firstRoute) $(id).focus({ preventScroll: true });
  }
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);
  route();
  firstRoute = false;

  // home intro: the top line stays fixed and the line below rearranges its letters
  var rot = $('rot');
  var LINES = [
    { t: 'a data science student.' },
    { t: 'a Golden Gopher.', hl: 'Golden Gopher' },
    { t: 'a small app builder.' },
    { t: 'a frequent library patron.' },
    { t: 'a basketball enthusiast.' },
    { t: 'a park enjoyer.' }
  ];
  var li = 0, chars = [], morphing = false;

  function render(line) {
    rot.textContent = '';
    var start = line.hl ? line.t.indexOf(line.hl) : -1, pos = 0, out = [], words = line.t.split(' ');
    words.forEach(function (word, wi) {
      var ws = document.createElement('span'); ws.className = 'w';
      for (var k = 0; k < word.length; k++) {
        var c = document.createElement('span'), at = pos + k;
        c.className = 'ch' + (start >= 0 && at >= start && at < start + line.hl.length ? ' gold' : '');
        c.textContent = word[k]; ws.appendChild(c); out.push(c);
      }
      rot.appendChild(ws);
      if (wi < words.length - 1) rot.appendChild(document.createTextNode(' '));
      pos += word.length + 1;
    });
    return out;
  }
  function measure(list) {
    var o = rot.getBoundingClientRect();
    return list.map(function (c) {
      var r = c.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, t: c.textContent.toLowerCase(), gold: c.classList.contains('gold') };
    });
  }
  function morph(next) {
    var before = measure(chars);
    chars = render(LINES[next]);
    var after = measure(chars), used = [];
    chars.forEach(function (c, i) {
      var from = -1, best = Infinity;
      before.forEach(function (b, k) {
        if (used[k] || b.t !== after[i].t) return;
        var d = Math.pow(b.x - after[i].x, 2) + Math.pow(b.y - after[i].y, 2);
        if (d < best) { best = d; from = k; }
      });
      if (from > -1) {
        used[from] = true;
        c.animate([{ transform: 'translate(' + (before[from].x - after[i].x) + 'px,' + (before[from].y - after[i].y) + 'px)' }, { transform: 'none' }],
          { duration: 850, delay: i * 10, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'backwards' });
      } else {
        c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 350, fill: 'backwards' });
      }
    });
    before.forEach(function (b, k) {
      if (used[k]) return;
      var g = document.createElement('span');
      g.className = 'ch ghost' + (b.gold ? ' gold' : ''); g.textContent = b.t;
      g.style.left = b.x + 'px'; g.style.top = b.y + 'px';
      rot.appendChild(g);
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).onfinish = function () { g.remove(); };
    });
  }
  function reserveHeight() {
    rot.style.minHeight = '';
    var h = 0;
    LINES.forEach(function (l) { render(l); h = Math.max(h, rot.offsetHeight); });
    chars = render(LINES[li]);
    rot.style.minHeight = h + 'px';
  }

  chars = render(LINES[0]);
  if (!reduceMotion) {
    reserveHeight();
    document.fonts.ready.then(function () { if (!morphing) reserveHeight(); });
    setInterval(function () {
      if (document.hidden || $('home').hidden) return;
      li = (li + 1) % LINES.length;
      morphing = true; morph(li);
      setTimeout(function () { morphing = false; }, 1400);
    }, 3800);
  }
  var resizeTimer;
  window.addEventListener('resize', function () {
    if (reduceMotion) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (!morphing) reserveHeight(); }, 150);
  });

  // copy email
  var copyBtn = $('copy-email');
  copyBtn.addEventListener('click', function () {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText('mpls.hassan@gmail.com').then(function () {
      copyBtn.textContent = 'Copied';
      setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500);
    }, function () {});
  });
})();
