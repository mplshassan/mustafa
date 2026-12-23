(function () {
var root = document.documentElement, mq = matchMedia('(prefers-color-scheme: dark)');
var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
var ca = { on: true, lx: 0, ly: 0 }, mx = -9999, my = -9999;
var $ = function (id) { return document.getElementById(id); };
function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function stored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : mq.matches; }
  // chromatic aberration
  var caBtn = $('ca-toggle');
  ca.on = stored('caEnabled') !== 'false';
  function applyCa() {
    root.setAttribute('data-ca', ca.on ? 'on' : 'off');
    caBtn.textContent = ca.on ? 'Glitch: On' : 'Glitch: Off';
  }
  function pulse(el) {
    if (!ca.on || reduceMotion || !el) return;
    el.classList.remove('glitch'); void el.offsetWidth; el.classList.add('glitch');
  }
  caBtn.addEventListener('click', function () {
    ca.on = !ca.on;
    store('caEnabled', ca.on);
    applyCa();
    pulse(document.querySelector('.name a'));
  });
  applyCa();

  // pointer position (fringes and snow both react to it)
  window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
  root.addEventListener('pointerleave', function () { mx = my = -9999; });

  // snow
  var snowCv = $('snow'), sctx = snowCv.getContext('2d'), snowBtn = $('snow-toggle');
  var flakes = [], snowRaf = null, snowOn = stored('snowEnabled') !== 'false';

  function sizeSnow() { snowCv.width = window.innerWidth; snowCv.height = window.innerHeight; }
  function seedSnow() {
    flakes = [];
    for (var i = 0; i < 75; i++) flakes.push({
      x: Math.random() * snowCv.width, y: Math.random() * snowCv.height,
      r: Math.random() * 2.5 + 1, v: Math.random() * 1.5 + 0.5
    });
  }
  function drawSnow() {
    var dark = isDark(), w = snowCv.width, h = snowCv.height;
    sctx.clearRect(0, 0, w, h);
    if (ca.on) {
      // [color, push along the lens direction, push across it]
      var chans = dark
        ? [['rgba(255, 40, 70, 0.4)', -1, 0], ['rgba(50, 100, 255, 0.4)', 1.15, 0], ['rgba(0, 255, 140, 0.2)', 0, 0.35]]
        : [['rgba(255, 0, 80, 0.22)', -1, 0], ['rgba(0, 140, 255, 0.22)', 1.15, 0], ['rgba(0, 200, 120, 0.14)', 0, 0.35]];
      chans.forEach(function (c) {
        sctx.fillStyle = c[0]; sctx.beginPath();
        flakes.forEach(function (f) {
          var ux = ((f.x - w / 2) / (w / 2) * 2 + ca.lx) * 1.2, uy = ((f.y - h / 2) / (h / 2) * 1.4 + ca.ly) * 1.2;
          var x = f.x + c[1] * ux - c[2] * uy, y = f.y + c[1] * uy + c[2] * ux;
          sctx.moveTo(x + f.r, y); sctx.arc(x, y, f.r, 0, Math.PI * 2, true);
        });
        sctx.fill();
      });
    }
    sctx.fillStyle = dark ? 'rgba(232, 232, 228, 0.6)' : 'rgba(107, 107, 102, 0.4)';
    sctx.beginPath();
    flakes.forEach(function (f) { sctx.moveTo(f.x + f.r, f.y); sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2, true); });
    sctx.fill();
    flakes.forEach(function (f) {
      f.y += f.v; f.x += Math.sin(f.y / 30) * 0.5;
      var ddx = f.x - mx, ddy = f.y - my, dd = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dd < 120 && dd > 0.1) { var push = (1 - dd / 120) * 5; f.x += ddx / dd * push; f.y += ddy / dd * push; }
      if (f.y > h) { f.y = -10; f.x = Math.random() * w; }
    });
    if (!reduceMotion) snowRaf = requestAnimationFrame(drawSnow);
  }
  function updateSnow() {
    snowBtn.textContent = snowOn ? 'Snow: On' : 'Snow: Off';
    if (snowRaf) { cancelAnimationFrame(snowRaf); snowRaf = null; }
    sctx.clearRect(0, 0, snowCv.width, snowCv.height);
    if (snowOn && !document.hidden) drawSnow();
  }
  document.addEventListener('visibilitychange', updateSnow);
  snowBtn.addEventListener('click', function () { snowOn = !snowOn; store('snowEnabled', snowOn); updateSnow(); });
  sizeSnow(); seedSnow(); updateSnow();

  // fringes: each link, heading and pill gets its own red, green and blue offsets
  var targets = [], sm = { x: 0.5, y: 0.5 }, lastTick = 0;
  var VARS = ['--rx', '--ry', '--bx', '--by', '--gx', '--gy', '--bl', '--ro'];
  function collectTargets() {
    targets = Array.prototype.map.call(document.querySelectorAll('a, h2:not(.fold-h), .fold-pill'), function (el) {
      var fs = parseFloat(getComputedStyle(el).fontSize) || 18;
      return { el: el, fold: el.closest('.fold'), pill: el.classList.contains('fold-pill'), seed: Math.random(), sf: Math.min(1.8, Math.max(0.7, fs / 22)), last: '' };
    });
  }
  function tick(now) {
    var W = window.innerWidth, H = window.innerHeight, has = mx > -9000;
    sm.x += ((has ? mx / W : 0.5) - sm.x) * 0.08;
    sm.y += ((has ? my / H : 0.5) - sm.y) * 0.08;
    ca.lx = (sm.x - 0.5) * 1.4; ca.ly = (sm.y - 0.5);
    var rects = targets.map(function (t) { return t.el.getBoundingClientRect(); });
    targets.forEach(function (t, i) {
      var r = rects[i];
      if (!r.width || r.bottom < -50 || r.top > H + 50) return;
      // lens: the offset points away from the screen center and grows toward the edges
      var vx = ((r.left + r.right) / 2 - W / 2) / (W / 2), vy = ((r.top + r.bottom) / 2 - H / 2) / (H / 2);
      var prox = has ? Math.max(0, 1 - Math.hypot(Math.max(r.left - mx, 0, mx - r.right), Math.max(r.top - my, 0, my - r.bottom)) / 200) : 0;
      if (document.activeElement === t.el) prox = 1;
      var open = t.pill && t.fold && t.fold.classList.contains('open') ? 1 : 0;
      var k = (0.4 + prox * 0.9 + open * 0.3) * t.sf * (t.pill ? 1.8 : 1);
      // each element gets its own skew and slow drift so no two look alike
      var a = (t.seed - 0.5) * 0.9, cs = Math.cos(a), sn = Math.sin(a);
      var bx = vx * 2 + ca.lx + Math.sin(now * 0.0006 + t.seed * 20) * 0.5;
      var by = vy * 1.4 + ca.ly + Math.cos(now * 0.0008 + t.seed * 33) * 0.4;
      var ux = bx * cs - by * sn, uy = bx * sn + by * cs, m = 1.1 + t.seed * 0.35;
      var v = [-ux * k, -uy * k, ux * k * m, uy * k * m, -uy * k * 0.35, ux * k * 0.35, 0.25 + prox * 0.35, 0.35 + prox * 0.5 + open * 0.15]
        .map(function (n) { return n.toFixed(2); });
      if (t.pill) v.push((mx - r.left).toFixed(0), (my - r.top).toFixed(0), prox.toFixed(2));
      var key = v.join();
      if (key === t.last) return;
      t.last = key;
      VARS.forEach(function (name, n) { t.el.style.setProperty(name, v[n] + (n < 7 ? 'px' : '')); });
      if (t.pill) { t.el.style.setProperty('--mx', v[8] + 'px'); t.el.style.setProperty('--my', v[9] + 'px'); t.el.style.setProperty('--gp', v[10]); }
    });
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!ca.on || document.hidden || now - lastTick < 33) return;
    lastTick = now; tick(now);
  }
  collectTargets();
  if (!reduceMotion) requestAnimationFrame(loop);


collectTargets();
if (!reduceMotion) requestAnimationFrame(loop); else tick(0);
addEventListener('resize', function () { sizeSnow(); seedSnow(); collectTargets(); });
})();
