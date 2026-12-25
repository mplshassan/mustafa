// side menu for blog posts, built from the article's h2 and h3 headings
(function () {
  var post = document.querySelector('.post');
  var heads = post ? Array.prototype.slice.call(post.querySelectorAll('h2, h3')) : [];
  if (heads.length < 2) return;
  var used = {};
  var nav = document.createElement('aside'), list = document.createElement('ul');
  nav.className = 'toc'; nav.setAttribute('aria-label', 'On this page');
  var links = heads.map(function (h) {
    if (!h.id) {
      var slug = h.textContent.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
      used[slug] = (used[slug] || 0) + 1;
      h.id = used[slug] > 1 ? slug + '-' + used[slug] : slug;
    }
    var li = document.createElement('li'), a = document.createElement('a');
    if (h.tagName === 'H3') li.className = 'sub';
    a.href = '#' + h.id; a.textContent = h.textContent;
    li.appendChild(a); list.appendChild(li);
    return a;
  });
  nav.appendChild(list);
  post.parentNode.insertBefore(nav, post);

  // highlight the last heading that has passed the top quarter of the window
  function update() {
    var cur = 0;
    heads.forEach(function (h, i) { if (h.getBoundingClientRect().top < window.innerHeight / 4) cur = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = heads.length - 1;
    links.forEach(function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
  // ids are added after load, so jump to a #section link by hand
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
})();
