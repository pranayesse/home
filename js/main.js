/* ============================================================
   Pranay Mokida – main.js
   ============================================================ */

/* ---------- Theme ---------- */
const root = document.documentElement;
const themeKey = 'pm-theme';

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  localStorage.setItem(themeKey, theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? '☼' : '☾';
    btn.title = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
    btn.setAttribute('aria-label', btn.title);
  }
}

function initTheme() {
  const saved = localStorage.getItem(themeKey);
  applyTheme(saved || 'dark');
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

  /* ---------- Scroll Reveal ---------- */
  const reveals = document.querySelectorAll('.reveal, .timeline-item');
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  reveals.forEach(r => revealObs.observe(r));

  /* ---------- Achievements ---------- */
  const achievements = [
    { id: 'experience', icon: '⚔', name: 'Mission Log Accessed' },
    { id: 'contact', icon: '📡', name: 'Comms Channel Open' },
  ];

  const shown = new Set();
  const toast = document.getElementById('achievement-toast');

  if (toast) {
    const achObs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const id = e.target.id;
          const ach = achievements.find(a => a.id === id);
          if (ach && !shown.has(id)) {
            shown.add(id);
            showAchievement(ach);
            achObs.unobserve(e.target);
          }
        }
      });
    }, { threshold: 0.4 });

    achievements.forEach(a => {
      const el = document.getElementById(a.id);
      if (el) achObs.observe(el);
    });
  }

  function showAchievement({ icon, name }) {
    if (!toast) return;
    toast.querySelector('.achievement-icon').textContent = icon;
    toast.querySelector('.achievement-name').textContent = name;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

  /* ---------- Contact Form ---------- */
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = form.querySelector('.form-submit');
      const name    = document.getElementById('f-name').value.trim();
      const email   = document.getElementById('f-email').value.trim();
      const subject = document.getElementById('f-subject').value.trim() || 'Message from portfolio';
      const message = document.getElementById('f-message').value.trim();

      const body = encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\n\n${message}`
      );
      window.location.href =
        `mailto:pranay.mokida@protonmail.com?subject=${encodeURIComponent(subject)}&body=${body}`;

      btn.textContent = '↗ Opening email client...';
      setTimeout(() => {
        btn.textContent = '⇒ send_message.sh';
      }, 4000);
    });
  }

  /* ---------- Animated Counter ---------- */
  const counters = document.querySelectorAll('.counter');
  const counterObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseInt(el.dataset.target, 10);
      let count = 0;
      const step = Math.ceil(target / 60);
      const timer = setInterval(() => {
        count = Math.min(count + step, target);
        el.textContent = count + (el.dataset.suffix || '');
        if (count >= target) clearInterval(timer);
      }, 25);
      counterObs.unobserve(el);
    });
  }, { threshold: 0.5 });
  counters.forEach(c => counterObs.observe(c));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Scroll Progress Bar ---------- */
  const progress = document.createElement('div');
  progress.id = 'scroll-progress';
  document.body.appendChild(progress);

  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  /* ---------- Cursor Spotlight ---------- */
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    const spot = document.createElement('div');
    spot.id = 'cursor-spotlight';
    document.body.appendChild(spot);

    window.addEventListener('pointermove', (e) => {
      spot.style.setProperty('--spot-x', e.clientX + 'px');
      spot.style.setProperty('--spot-y', e.clientY + 'px');
      spot.classList.add('on');
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => spot.classList.remove('on'));
  }

  /* ---------- Cached JSON fetch (sessionStorage, 1h TTL) ---------- */
  async function cachedJSON(key, url) {
    try {
      const cached = sessionStorage.getItem(key);
      if (cached) {
        const { t, data } = JSON.parse(cached);
        if (Date.now() - t < 3600000) return data;
      }
    } catch { /* ignore bad cache */ }
    const res = await fetch(url, { headers: { 'Accept': 'application/vnd.github+json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), data })); } catch { /* quota */ }
    return data;
  }

  function relTime(iso) {
    const days = (Date.now() - new Date(iso).getTime()) / 86400000;
    if (days < 1) return 'today';
    if (days < 2) return 'yesterday';
    if (days < 30) return Math.floor(days) + 'd ago';
    if (days < 365) return Math.floor(days / 30) + 'mo ago';
    return Math.floor(days / 365) + 'y ago';
  }

  /* ---------- Live GitHub Activity ---------- */
  const ghLive = document.getElementById('gh-live');
  const ghRepos = document.getElementById('gh-repos');
  if (ghLive && ghRepos) {
    cachedJSON('pm-gh-repos', 'https://api.github.com/users/pranayesse/repos?sort=pushed&per_page=12')
      .then(repos => {
        const top = repos.filter(r => !r.fork).slice(0, 4);
        if (!top.length) return;
        top.forEach(r => {
          const a = document.createElement('a');
          a.className = 'gh-repo';
          a.href = r.html_url;
          a.target = '_blank';
          a.rel = 'noopener';

          const name = document.createElement('div');
          name.className = 'gh-repo-name';
          name.textContent = r.name;

          const desc = document.createElement('div');
          desc.className = 'gh-repo-desc';
          desc.textContent = r.description || 'No description — code speaks for itself.';

          const meta = document.createElement('div');
          meta.className = 'gh-repo-meta';
          if (r.language) {
            const lang = document.createElement('span');
            const dot = document.createElement('span');
            dot.className = 'lang-dot';
            lang.appendChild(dot);
            lang.appendChild(document.createTextNode(r.language));
            meta.appendChild(lang);
          }
          if (r.stargazers_count > 0) {
            const stars = document.createElement('span');
            stars.textContent = '★ ' + r.stargazers_count;
            meta.appendChild(stars);
          }
          const pushed = document.createElement('span');
          pushed.textContent = 'pushed ' + relTime(r.pushed_at);
          meta.appendChild(pushed);

          a.append(name, desc, meta);
          ghRepos.appendChild(a);
        });
        ghLive.hidden = false;
      })
      .catch(() => { /* API unreachable or rate-limited — keep section hidden */ });
  }

  /* ---------- Last Updated Badge ---------- */
  const lastUpdated = document.getElementById('last-updated');
  if (lastUpdated) {
    cachedJSON('pm-gh-updated', 'https://api.github.com/repos/pranayesse/home/commits?per_page=1')
      .then(commits => {
        const date = commits && commits[0] && commits[0].commit && commits[0].commit.committer.date;
        if (!date) return;
        lastUpdated.textContent = 'updated ' + relTime(date);
        lastUpdated.hidden = false;
      })
      .catch(() => { /* keep hidden */ });
  }

  /* ---------- Recon Visitor Widget ---------- */
  const recon = document.getElementById('recon-line');
  if (recon) {
    const ua = navigator.userAgent;
    const browser =
      /Edg\//.test(ua) ? 'Edge' :
      /OPR\//.test(ua) ? 'Opera' :
      /Firefox\//.test(ua) ? 'Firefox' :
      /Chrome\//.test(ua) ? 'Chrome' :
      /Safari\//.test(ua) ? 'Safari' : 'unknown agent';
    const os =
      /Windows/.test(ua) ? 'Windows' :
      /Android/.test(ua) ? 'Android' :
      /iPhone|iPad|iPod/.test(ua) ? 'iOS' :
      /Mac OS X/.test(ua) ? 'macOS' :
      /Linux/.test(ua) ? 'Linux' : 'unknown OS';

    function renderRecon(location) {
      recon.textContent = '';
      const tag = document.createElement('span');
      tag.className = 'ok';
      tag.textContent = '[RECON]';
      recon.appendChild(tag);
      recon.appendChild(document.createTextNode(' connection traced → '));

      const parts = [browser, os];
      if (location) parts.push(location);
      parts.forEach((p, i) => {
        if (i > 0) {
          const sep = document.createElement('span');
          sep.className = 'sep';
          sep.textContent = '·';
          recon.appendChild(sep);
        }
        recon.appendChild(document.createTextNode(p));
      });

      const sep = document.createElement('span');
      sep.className = 'sep';
      sep.textContent = '·';
      recon.appendChild(sep);
      recon.appendChild(document.createTextNode('threat level: '));
      const ok = document.createElement('span');
      ok.className = 'ok';
      ok.textContent = 'benign ✓';
      recon.appendChild(ok);

      recon.hidden = false;
      requestAnimationFrame(() => recon.classList.add('on'));
    }

    /* Recon logging — OFF until you paste your deployed endpoint URL below.
       See recon-logger/README.md for the Google Apps Script + Sheet setup.
       Logging visitor IPs is personal data; keep the privacy note in the
       footer (privacy.txt) accurate if you enable this. */
    const RECON_LOG_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxmb7_JlIxvw-FDDItAr9qobGNaxbKuseIxYVG4CG_Huz4ag_9rVRQ33U1e0488EBld5g/exec';

    // Keep engagement totals separate from the existing per-session IP row.
    function sendMetrics(fields) {
      fetch(RECON_LOG_ENDPOINT, {
        method: 'POST', mode: 'no-cors', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ts: new Date().toISOString(), ...fields })
      }).catch(() => {});
    }

    function trackPortfolio() {
      const host = document.referrer ? new URL(document.referrer).hostname : '';
      const source = !host ? 'direct_or_unknown' :
        host === location.hostname ? 'internal' :
        /(^|\.)(linkedin\.com|lnkd\.in)$/.test(host) ? 'linkedin' :
        /(^|\.)github\.com$/.test(host) ? 'github' :
        /(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host) ? 'google' : 'other';
      const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
        ? 'tablet' : /Mobile|iPhone|iPod/i.test(ua) ? 'mobile' : 'desktop';
      const now = new Date();
      sendMetrics({
        event: 'portfolio_view', source, device,
        weekday_utc: now.getUTCDay(), hour_utc: now.getUTCHours(),
        traffic_hint: /bot\b|crawler|spider|headless/i.test(ua) || navigator.webdriver
          ? 'possible_automation' : 'unclassified'
      });

      const sections = ['now', 'activity', 'experience', 'projects', 'contact']
        .map(id => document.getElementById(id)).filter(Boolean);
      const seen = new Set();
      let totals = {};
      function count(key) { totals[key] = (totals[key] || 0) + 1; }
      function checkSections() {
        if (document.hidden) return;
        for (const section of sections) {
          if (seen.has(section.id)) continue;
          const rect = section.getBoundingClientRect();
          const visible = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
          if (rect.height && visible >= Math.min(rect.height, innerHeight) / 2) {
            seen.add(section.id);
            count('view_' + section.id);
          }
        }
      }
      checkSections();
      window.addEventListener('resize', checkSections);
      window.addEventListener('scroll', checkSections, { passive: true });
      document.addEventListener('click', e => {
        if (e.target.closest('#copy-email')) return count('click_copy_email');
        const link = e.target.closest('a[href]');
        if (!link) return;
        if (link.hasAttribute('data-resume') || /\b(resume|cv)\.pdf$/i.test(link.pathname))
          count('click_resume');
        else if (link.protocol === 'mailto:') count('click_email');
        else if (/(^|\.)linkedin\.com$/.test(link.hostname)) count('click_linkedin');
        else if (/(^|\.)github\.com$/.test(link.hostname)) count('click_github');
      }, true);

      // Credit at most 30 seconds after each interaction, only while visible.
      let start = document.hidden ? null : performance.now();
      let active = 0;
      function updateTime() {
        const end = performance.now();
        if (start !== null) active += Math.min(30000, end - start);
        start = document.hidden ? null : end;
      }
      for (const type of ['pointerdown', 'keydown', 'scroll', 'click']) {
        document.addEventListener(type, updateTime, { passive: true });
      }
      function flush() {
        updateTime();
        start = null;
        if (active >= 1) totals.active_ms = Math.round(active);
        if (Object.keys(totals).length) sendMetrics({ event: 'portfolio_engagement', ...totals });
        totals = {};
        active = 0;
      }
      function resume() {
        updateTime();
        checkSections();
      }
      document.addEventListener('visibilitychange', () => document.hidden ? flush() : resume());
      window.addEventListener('pagehide', flush);
      window.addEventListener('pageshow', resume);
    }

    const loggingEnabled = RECON_LOG_ENDPOINT && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
    if (loggingEnabled) trackPortfolio();

    function logRecon(geo) {
      if (!loggingEnabled) return;
      if (sessionStorage.getItem('pm-recon-logged')) return; // once per session
      try {
        const g = geo || {};
        const nav = navigator;
        const scr = window.screen || {};
        const conn = nav.connection || nav.mozConnection || nav.webkitConnection || {};
        const payload = {
          ts: new Date().toISOString(),
          // --- network / geo (ipapi.co) ---
          ip: g.ip || null,
          ip_version: g.version || null,
          city: g.city || null,
          region: g.region || null,
          region_code: g.region_code || null,
          country: g.country_name || null,
          country_code: g.country_code || null,
          continent: g.continent_code || null,
          in_eu: typeof g.in_eu === 'boolean' ? g.in_eu : null,
          postal: g.postal || null,
          latitude: g.latitude || null,
          longitude: g.longitude || null,
          timezone: g.timezone || null,
          utc_offset: g.utc_offset || null,
          calling_code: g.country_calling_code || null,
          currency: g.currency || null,
          asn: g.asn || null,
          org: g.org || null,
          // --- client / device ---
          browser: browser,
          os: os,
          user_agent: ua,
          language: nav.language || null,
          languages: (nav.languages || []).join(',') || null,
          platform: nav.platform || null,
          tz_browser: (Intl.DateTimeFormat().resolvedOptions().timeZone) || null,
          screen: (scr.width || '?') + 'x' + (scr.height || '?'),
          viewport: window.innerWidth + 'x' + window.innerHeight,
          dpr: window.devicePixelRatio || null,
          color_depth: scr.colorDepth || null,
          device_memory: (nav.deviceMemory != null ? nav.deviceMemory : null),
          cpu_cores: (nav.hardwareConcurrency != null ? nav.hardwareConcurrency : null),
          touch: ('ontouchstart' in window) || nav.maxTouchPoints > 0,
          connection: conn.effectiveType || null,
          downlink: (conn.downlink != null ? conn.downlink : null),
          cookies_enabled: nav.cookieEnabled,
          dnt: nav.doNotTrack || null,
          // --- visit ---
          event: 'recon',
          referrer: document.referrer ? new URL(document.referrer).origin : null,
          page: location.pathname,
          page_url: location.origin + location.pathname,
          title: document.title
        };
        sendMetrics(payload);
        sessionStorage.setItem('pm-recon-logged', '1');
      } catch (_) { /* never let logging break the page */ }
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    fetch('https://ipapi.co/json/', { signal: ctrl.signal })
      .then(r => r.ok ? r.json() : null)
      .then(geo => {
        clearTimeout(timer);
        const loc = geo && geo.city && geo.country_code ? geo.city + ', ' + geo.country_code : null;
        renderRecon(loc);
        logRecon(geo);
      })
      .catch(() => { clearTimeout(timer); renderRecon(null); logRecon(null); });
  }
});

// The room and the journal share the visitor's chosen color palette.
const themeButton = document.getElementById('theme-toggle');
if (themeButton) {
  const palettes = ['Nebula', 'Solar', 'Aurora'];
  const switcher = document.createElement('button');
  switcher.className = 'palette';
  switcher.type = 'button';
  themeButton.before(switcher);
  function setPalette(name) {
    root.dataset.palette = name;
    switcher.title = 'Change palette (' + name + ')';
    switcher.setAttribute('aria-label', switcher.title);
  }
  setPalette(localStorage.getItem('pm-palette') || palettes[0]);
  switcher.onclick = () => {
    const next = palettes[(palettes.indexOf(root.dataset.palette) + 1) % palettes.length];
    setPalette(next);
    localStorage.setItem('pm-palette', next);
  };
}
