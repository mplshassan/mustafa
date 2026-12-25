
/* Charts: data from the experiment logs (benchmark.py, sweep.py eval/train) */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent, text) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    parent.appendChild(e);
    return e;
  }
  const GRID = 'var(--line)', AXIS = 'var(--muted)', RING = 'var(--bg)';

  /* loops at inference */
  (function () {
    const svg = document.getElementById('c1');
    const W = 680, H = 340, L = 56, R = 110, T = 20, B = 50, YMIN = 98, YMAX = 100.2;
    const xs = i => L + (W - L - R) * (i + 0.5) / 4;
    const ys = v => T + (H - T - B) * (1 - (v - YMIN) / (YMAX - YMIN));
    const exact = [98.5, 100, 100, 99.8], tok = [99.9, 100, 100, 100];
    for (let v = 98; v <= 100; v += 0.5) {
      el('line', { x1: L, x2: W - R, y1: ys(v), y2: ys(v), stroke: GRID }, svg);
      el('text', { x: L - 8, y: ys(v) + 4, 'text-anchor': 'end', class: 'tick' }, svg, v.toFixed(1));
    }
    el('line', { x1: L, x2: W - R, y1: ys(YMIN), y2: ys(YMIN), stroke: AXIS, 'stroke-opacity': 0.5 }, svg);
    el('line', { x1: xs(2), x2: xs(2), y1: T, y2: ys(YMIN), stroke: AXIS, 'stroke-dasharray': '3 4' }, svg);
    el('text', { x: xs(2) + 6, y: T + 12, class: 'tick' }, svg, 'trained at 4 loops');
    [1, 2, 4, 8].forEach((k, i) => el('text', { x: xs(i), y: H - B + 22, 'text-anchor': 'middle', class: 'tick' }, svg, k));
    el('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lab' }, svg, 'loops at inference');
    el('text', { x: L - 8, y: T - 6, 'text-anchor': 'end', class: 'lab' }, svg, '%');
    function series(d, color, dash, square, label) {
      el('polyline', { points: d.map((v, i) => xs(i) + ',' + ys(v)).join(' '), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': dash }, svg);
      d.forEach((v, i) => square
        ? el('rect', { x: xs(i) - 4, y: ys(v) - 4, width: 8, height: 8, rx: 1.5, fill: color, stroke: RING, 'stroke-width': 2 }, svg)
        : el('circle', { cx: xs(i), cy: ys(v), r: 5, fill: color, stroke: RING, 'stroke-width': 2 }, svg));
      el('text', { x: xs(3) + 14, y: ys(d[3]) + 4, class: 'lab' }, svg, label);
    }
    series(tok, 'var(--c2)', '6 4', true, 'token acc');
    series(exact, 'var(--c1)', '', false, 'exact match');
    el('text', { x: xs(0) + 10, y: ys(98.5) + 4, class: 'lab' }, svg, '98.5');
    el('text', { x: xs(3) - 8, y: ys(99.8) + 20, 'text-anchor': 'middle', class: 'lab' }, svg, '99.8');
  })();

  /* training loss, log y (0.0000 is drawn at 5e-5) */
  (function () {
    const svg = document.getElementById('c2');
    const W = 680, H = 340, L = 64, R = 20, T = 20, B = 50, LO = -4.5, HI = -0.3;
    const xs = e => L + (W - L - R) * (e - 1) / 14;
    const ys = v => T + (H - T - B) * (1 - (Math.log10(Math.max(v, 0.00005)) - LO) / (HI - LO));
    [0.0001, 0.001, 0.01, 0.1].forEach(v => {
      el('line', { x1: L, x2: W - R, y1: ys(v), y2: ys(v), stroke: GRID }, svg);
      el('text', { x: L - 8, y: ys(v) + 4, 'text-anchor': 'end', class: 'tick' }, svg, String(v));
    });
    el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: AXIS, 'stroke-opacity': 0.5 }, svg);
    [1, 3, 5, 7, 9, 11, 13, 15].forEach(e => el('text', { x: xs(e), y: H - B + 22, 'text-anchor': 'middle', class: 'tick' }, svg, e));
    el('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lab' }, svg, 'epoch');
    el('text', { x: 4, y: T - 6, class: 'lab' }, svg, 'loss (log)');
    const data = {
      1: [.3171,.0100,.0049,.0027,.0033,.0025,.0010,.0005,.0005,.0002,.0002,.0003,.0002,.0001,.0001],
      2: [.2748,.0103,.0056,.0050,.0028,.0015,.0016,.0011,.0007,.0006,.0003,.0003,.0002,.0004,.0002],
      4: [.2753,.0120,.0065,.0037,.0040,.0023,.0013,.0017,.0006,.0003,.0003,.0002,.0001,.0001,.0002],
      8: [.2761,.0073,.0025,.0048,.0011,.0004,.0003,.0002,.0001,.0001,.0002,.0001,.0000,.0001,.0000]
    };
    const style = { 1: ['var(--c3)', ''], 2: ['var(--c2)', '6 4'], 4: ['var(--c1)', '2 4'], 8: ['var(--c4)', '10 3 2 3'] };
    [1, 2, 4, 8].forEach(k => {
      const d = data[k], [color, dash] = style[k];
      el('polyline', { points: d.map((v, i) => xs(i + 1) + ',' + ys(v)).join(' '), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': dash }, svg);
      el('circle', { cx: xs(15), cy: ys(d[14]), r: 4.5, fill: color, stroke: RING, 'stroke-width': 2 }, svg);
    });
  })();

  /* looped vs deep bars */
  (function () {
    const svg = document.getElementById('c3');
    const base = 270, plotH = 190;
    function panel(x0, title, vals, max, fmt, note) {
      const w = 290, cols = ['var(--blue)', 'var(--red)'], names = ['Looped', 'Deep'];
      el('text', { x: x0, y: 22, class: 'val' }, svg, title);
      [0, 0.5, 1].forEach(f => el('line', { x1: x0, x2: x0 + w, y1: base - f * plotH, y2: base - f * plotH, stroke: GRID }, svg));
      vals.forEach((v, i) => {
        const h = v / max * plotH, bw = 80, bx = x0 + 30 + i * 135, by = base - h;
        el('path', { d: `M${bx},${base} V${by + 4} Q${bx},${by} ${bx + 4},${by} H${bx + bw - 4} Q${bx + bw},${by} ${bx + bw},${by + 4} V${base} Z`, fill: cols[i] }, svg);
        el('text', { x: bx + bw / 2, y: by - 8, 'text-anchor': 'middle', class: 'val' }, svg, fmt(v));
        el('text', { x: bx + bw / 2, y: base + 20, 'text-anchor': 'middle', class: 'tick' }, svg, names[i]);
      });
      el('text', { x: x0 + w / 2, y: base + 44, 'text-anchor': 'middle', class: 'lab' }, svg, note);
    }
    panel(30, 'Parameters', [606101, 1994004], 2000000, v => Math.round(v / 1000) + 'k', '69.6% fewer in looped');
    panel(360, 'Training time (s)', [253.2, 413.1], 420, v => v.toFixed(1), '38.7% less training time in looped');
  })();
})();
