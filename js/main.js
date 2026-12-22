/* ============================================================
   Pranay Mokida – main.js
   ============================================================ */

/* ---------- Theme ---------- */
const root = document.documentElement;
const themeKey = 'portfolio-theme';

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);

  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? '☼' : '☾';
    btn.title = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
    btn.setAttribute('aria-label', btn.title);
  }
}

function initTheme() {
  let theme = 'light';
  try {
    if (sessionStorage.getItem(themeKey) === 'dark') theme = 'dark';
  } catch { /* Storage may be disabled. */ }
  applyTheme(theme);
}

window.addEventListener('pageshow', event => {
  if (event.persisted) initTheme();
});

window.addEventListener('DOMContentLoaded', () => {
  initTheme();

  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const cur = root.getAttribute('data-theme');
      const next = cur === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { sessionStorage.setItem(themeKey, next); } catch { /* Keep this page usable. */ }
    });
  }

  /* ---------- Mobile Nav ---------- */
  const ham = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');
  if (ham && navLinks) {
    ham.addEventListener('click', () => {
      ham.setAttribute('aria-expanded', navLinks.classList.toggle('open'));
    });
    function closeMenu() {
      navLinks.classList.remove('open');
      ham.setAttribute('aria-expanded', 'false');
    }
    navLinks.addEventListener('click', closeMenu);
    document.addEventListener('click', e => {
      if (!ham.contains(e.target) && !navLinks.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        closeMenu();
        ham.focus();
      }
    });
  }

  // Native anchors handle navigation. At the bottom several destinations
  // can share one scroll position, so prefer the selected visible section.
  const anchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  if (!anchors.length) return;
  const targets = anchors.map(link => document.getElementById(link.hash.slice(1)));
  const header = document.querySelector('nav');
  function updateNav() {
    const top = header.getBoundingClientRect().bottom;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let selected = -1;
    targets.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= top + 36) selected = i;
    });
    if (atEnd) {
      const clicked = anchors.findIndex((link, i) =>
        link.hash === location.hash && targets[i].getBoundingClientRect().top >= top - 2);
      selected = clicked < 0 ? anchors.length - 1 : clicked;
    }
    anchors.forEach((link, i) => {
      link.classList.toggle('active', i === selected);
      if (i === selected) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  for (const event of ['scroll','resize','hashchange','pageshow']) {
    window.addEventListener(event, updateNav, {passive:true});
  }
  new ResizeObserver(updateNav).observe(document.body);
  updateNav();
});
