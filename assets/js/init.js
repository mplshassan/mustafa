try {
  var t = localStorage.getItem('theme');
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  if (localStorage.getItem('caEnabled') === 'false') document.documentElement.setAttribute('data-ca', 'off');
} catch (e) {}
