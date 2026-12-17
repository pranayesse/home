/* ============================================================
   Pranay Mokida – main.js
   ============================================================ */

/* ---------- Theme ---------- */
const root = document.documentElement;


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
  applyTheme('light');
}

window.addEventListener('DOMContentLoaded', () => {
  initTheme();

  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const cur = root.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });
  }

  /* ---------- Mobile Nav ---------- */
  const ham = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');
  if (ham && navLinks) {
    ham.addEventListener('click', () => {
      ham.setAttribute('aria-expanded', navLinks.classList.toggle('open'));
    });
    navLinks.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => { navLinks.classList.remove('open'); ham.setAttribute('aria-expanded', 'false'); });
    });
  }

  /* ---------- Active Nav on Scroll ---------- */
  const sections = document.querySelectorAll('section[id]');
  const navAs = document.querySelectorAll('.nav-links a');

  function updateActiveNav() {
    let cur = '';
    sections.forEach(s => {
      if (window.scrollY >= s.offsetTop - 120) cur = s.id;
    });
    navAs.forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + cur);
    });
  }

  if (sections.length) {
    window.addEventListener('scroll', updateActiveNav, { passive: true });
    updateActiveNav();
  }

});
