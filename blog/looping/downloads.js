
/* Chart downloads: each chart is exported with its title, legend and a source line, in the current theme.
   Paper Mono is embedded so the file looks the same anywhere. */
(function () {
  var CHARTS = [
    { id: 'c3', file: 'looped-vs-deep', title: 'Looped vs. deep: parameters and training time' },
    { id: 'c1', file: 'loops-at-inference', title: 'Exact match vs. loops at inference' },
    { id: 'c2', file: 'training-loss', title: 'Training loss by loop count' }
  ];
  var PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'opacity', 'font-family', 'font-size', 'font-feature-settings', 'text-anchor'];
  var SOURCE = 'Looping Through Calculus · mplshassan.surge.sh/blog/looping';
  var MONO = 'font-family:\'Paper Mono\',ui-monospace,Menlo,Consolas,monospace;font-feature-settings:"ss01" 1,"cv01" 1,"zero" 1;';
  var fontCss = null;

  function dataUrl(path) {
    return fetch(path).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.readAsDataURL(b); });
    });
  }

  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function loadFont() {
    if (fontCss !== null) return Promise.resolve(fontCss);
    return Promise.all([dataUrl('/assets/fonts/PaperMono.otf'), dataUrl('/assets/fonts/buenard-latin-wght-normal.woff2')]).then(function (u) {
      return (fontCss = '@font-face{font-family:\'Paper Mono\';src:url(' + u[0] + ') format(\'opentype\');}@font-face{font-family:\'Buenard\';src:url(' + u[1] + ') format(\'woff2\');}');
    }, function () { return (fontCss = ''); });
  }

  /* a standalone svg has no page css, so bake the resolved colors and fonts into the copy */
  function buildSvg(c, font) {
    var svg = document.getElementById(c.id), wrap = svg.parentNode;
    var body = getComputedStyle(document.body), muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim();
    var clone = svg.cloneNode(true), from = svg.querySelectorAll('*'), to = clone.querySelectorAll('*');
    for (var i = 0; i < from.length; i++) {
      var cs = getComputedStyle(from[i]);
      PROPS.forEach(function (p) { to[i].style.setProperty(p, cs.getPropertyValue(p)); });
    }
    var ser = new XMLSerializer(), inner = Array.prototype.map.call(clone.childNodes, function (n) { return ser.serializeToString(n); }).join('');

    var vb = svg.viewBox.baseVal, pad = 28, w = vb.width + pad * 2;
    var lg = wrap.querySelector('.legend'), lr = lg.getBoundingClientRect(), legend = '';
    Array.prototype.forEach.call(lg.querySelectorAll('span'), function (sp) {
      var r = sp.getBoundingClientRect(), x = r.left - lr.left, y = r.top - lr.top;
      legend += '<rect x="' + x + '" y="' + (y + (r.height - 10) / 2) + '" width="10" height="10" rx="2" fill="' + getComputedStyle(sp.querySelector('i')).backgroundColor + '"/>' +
        '<text class="m" x="' + (x + 16) + '" y="' + (y + r.height / 2 + 4) + '" font-size="12" fill="' + muted + '">' + esc(sp.textContent) + '</text>';
    });
    var legendY = pad + 40, chartY = legendY + lr.height + 12, footY = chartY + vb.height + 26, h = footY + pad;
    var out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<style>' + font + '.m{' + MONO + '}</style>' +
      '<rect width="100%" height="100%" fill="' + body.backgroundColor + '"/>' +
      '<text x="' + pad + '" y="' + (pad + 16) + '" font-family="Buenard,Georgia,serif" font-size="22" fill="' + body.color + '">' + esc(c.title) + '</text>' +
      '<g transform="translate(' + pad + ',' + legendY + ')">' + legend + '</g>' +
      '<svg x="' + pad + '" y="' + chartY + '" width="' + vb.width + '" height="' + vb.height + '" viewBox="0 0 ' + vb.width + ' ' + vb.height + '" overflow="visible">' + inner + '</svg>' +
      '<text class="m" x="' + pad + '" y="' + footY + '" font-size="12" fill="' + muted + '">' + esc(SOURCE) + '</text></svg>';
    return { svg: out, w: w, h: h };
  }

  function toPng(o) {
    return new Promise(function (res, rej) {
      var img = new Image(), scale = 2;
      img.onerror = function () { rej(new Error('render failed')); };
      img.onload = function () {
        (img.decode ? img.decode() : Promise.resolve()).catch(function () {}).then(function () {
          var cv = document.createElement('canvas'); cv.width = o.w * scale; cv.height = o.h * scale;
          var ctx = cv.getContext('2d'); ctx.scale(scale, scale); ctx.drawImage(img, 0, 0, o.w, o.h);
          cv.toBlob(function (b) { b ? res(b) : rej(new Error('encode failed')); }, 'image/png');
        });
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(o.svg);
    });
  }

  function save(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  CHARTS.forEach(function (c) {
    var svg = document.getElementById(c.id);
    if (!svg) return;
    var box = document.createElement('div'); box.className = 'chart-actions';
    [['PNG', 'png'], ['SVG', 'svg']].forEach(function (f) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Download ' + f[0];
      b.addEventListener('click', function () {
        b.disabled = true;
        loadFont().then(function (font) {
          var o = buildSvg(c, font), name = 'looping-' + c.file + '.' + f[1];
          if (f[1] === 'svg') { save(new Blob([o.svg], { type: 'image/svg+xml' }), name); return; }
          return toPng(o).then(function (blob) { save(blob, name); });
        }).catch(function () {
          b.textContent = 'Download failed';
          setTimeout(function () { b.textContent = 'Download ' + f[0]; }, 2500);
        }).then(function () { b.disabled = false; });
      });
      box.appendChild(b);
    });
    svg.parentNode.appendChild(box);
  });
})();
