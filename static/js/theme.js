// Theme toggle — persisted in localStorage, applied early via inline snippet in <head>.
(function () {
  function currentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }
  function syncToggle() {
    var btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    var dark = currentTheme() === 'dark';
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    var name = btn.querySelector('.pal-name');
    if (name) name.textContent = (dark ? btn.dataset.palDark : btn.dataset.palLight) || name.textContent;
  }
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('mha-theme', t); } catch (e) {}
    syncToggle();
  }
  // Load reveal: hide before first paint, release shortly after.
  document.documentElement.classList.add('anim-pre');
  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      document.documentElement.classList.remove('anim-pre');
      document.documentElement.classList.add('is-loaded');
    }, 60);
  });

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    syncToggle();
    btn.addEventListener('click', function () {
      setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    });
  });

  // The header's menus close on a click elsewhere and on Escape, which gives the focus back.
  function openMenu() { return document.querySelector('.site-header details[open]'); }
  document.addEventListener('click', function (event) {
    var menu = openMenu();
    if (menu && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', function (event) {
    var menu = openMenu();
    if (event.key !== 'Escape' || !menu) return;
    menu.open = false;
    menu.querySelector('summary').focus();
  });
})();
