const $ = (id) => document.getElementById(id);
const root = document.documentElement, mq = matchMedia('(prefers-color-scheme: dark)');
const burger = $('burger'), menu = $('menu'), tBtn = $('toggles-btn'), tMenu = $('toggles-menu'), theme = $('theme');
const setMenu = (open) => { menu.classList.toggle('open', open); document.body.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); };
const setToggles = (open) => { tMenu.hidden = !open; tBtn.setAttribute('aria-expanded', open); };
const isDark = () => { const t = root.getAttribute('data-theme'); return t ? t === 'dark' : mq.matches; };
const label = () => { theme.textContent = isDark() ? 'Light mode' : 'Dark mode'; };
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
tBtn.addEventListener('click', () => setToggles(tMenu.hidden));
document.addEventListener('click', (e) => { if (!tMenu.contains(e.target) && !tBtn.contains(e.target)) setToggles(false); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!tMenu.hidden) { setToggles(false); tBtn.focus(); }
  else if (menu.classList.contains('open')) { setMenu(false); burger.focus(); }
});
document.addEventListener('viewchange', () => setMenu(false));
theme.addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch (e) {}
  label();
});
label();
