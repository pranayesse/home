/* ============================================================
   PM-OS core: boot sequence, window manager, desktop + phone
   shells, sound, achievements, themes, screensaver, BSOD,
   Konami code.

   The homepage HTML stays a normal, readable page (SEO, no-JS,
   "classic view"). When PM-OS starts it moves those sections
   into app windows. Apps from other files register with
   PMOS.register() before DOMContentLoaded.
   ============================================================ */
(function () {
  'use strict';

  var PMOS = window.PMOS = window.PMOS || {};
  var apps = PMOS.apps = {};
  var order = PMOS.order = [];
  var wins = {};
  var doc = document;
  var body = doc.body;
  var root = doc.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqMobile = matchMedia('(max-width: 760px)');
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  PMOS.store = store;
  PMOS.isMobile = function () { return mqMobile.matches; };

  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  PMOS.el = el;

  /* ---------- App registry ---------- */
  PMOS.register = function (id, def) {
    def.id = id;
    apps[id] = def;
    if (order.indexOf(id) === -1) order.push(id);
  };

  /* Content apps: sections already in index.html */
  PMOS.register('about',      { title: 'about.txt',       icon: '👤', label: 'About',    nodes: ['#home .h-hero-main', '#about'], w: 760, h: 600 });
  PMOS.register('status',     { title: 'status --live',   icon: '📡', label: 'Status',   nodes: ['#home .h-live'], w: 440, h: 400 });
  PMOS.register('experience', { title: 'mission_log.exe', icon: '🗂', label: 'Work',     nodes: ['#experience'], w: 720, h: 460 });
  PMOS.register('skills',     { title: 'toolkit.cfg',     icon: '🧰', label: 'Skills',   nodes: ['#skills'], w: 760, h: 460 });
  PMOS.register('projects',   { title: 'projects/',       icon: '📁', label: 'Projects', nodes: ['#projects'], w: 900, h: 620 });
  PMOS.register('activity',   { title: 'live_feed.sh',    icon: '📈', label: 'Live',     nodes: ['#activity'], w: 960, h: 640 });
  PMOS.register('contact',    { title: 'contact.vcf',     icon: '✉', label: 'Contact',  nodes: ['#contact'], w: 720, h: 420 });
  PMOS.register('blog',       { title: 'blog',            icon: '✍', label: 'Blog',     href: 'blog.html' });
  PMOS.register('personal',   { title: 'personal',        icon: '☕', label: 'Personal', href: 'links.html' });

  var HASH_ALIAS = { home: 'about', ctf: 'activity' };

  /* ============================================================
     Sound: tiny WebAudio synth, off by default
     ============================================================ */
  var Sound = PMOS.sound = {
    on: store.get('pm-sound', false),
    ctx: null,
    set: function (v) {
      this.on = !!v;
      store.set('pm-sound', this.on);
      updateTray();
      if (this.on) { this.play('ach'); PMOS.unlock('dj'); }
    },
    tone: function (freq, start, dur, type, vol) {
      var c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, c.currentTime + start);
      g.gain.setValueAtTime(vol || 0.05, c.currentTime + start);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + start);
      o.stop(c.currentTime + start + dur + 0.02);
    },
    noise: function (dur, vol) {
      var c = this.ctx, len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'highpass'; f.frequency.value = 2400; g.gain.value = vol || 0.08;
      s.buffer = buf; s.connect(f).connect(g).connect(c.destination); s.start();
    },
    play: function (name) {
      if (!this.on) return;
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        var t = this.tone.bind(this);
        switch (name) {
          case 'click': t(1400, 0, 0.03, 'square', 0.025); break;
          case 'key':   this.noise(0.018, 0.05); break;
          case 'open':  t(520, 0, 0.06); t(780, 0.05, 0.08); break;
          case 'close': t(780, 0, 0.06); t(420, 0.05, 0.08); break;
          case 'error': t(140, 0, 0.25, 'sawtooth', 0.06); break;
          case 'boot':  [262, 330, 392, 523, 659].forEach(function (f, i) { t(f, i * 0.11, 0.5, 'triangle', 0.06); }); break;
          case 'ach':   [660, 880, 1320].forEach(function (f, i) { t(f, i * 0.08, 0.18, 'square', 0.035); }); break;
          case 'eat':   t(900, 0, 0.05, 'square', 0.03); break;
        }
      } catch (e) { /* audio blocked */ }
    }
  };

  /* ============================================================
     Achievements
     ============================================================ */
  var ACH = PMOS.ACH = [
    { id: 'boot',      icon: '⏻', name: 'Power On',            desc: 'Booted PM-OS for the first time' },
    { id: 'explorer',  icon: '🧭', name: 'Explorer',            desc: 'Opened 5 different apps' },
    { id: 'complete',  icon: '🗺', name: 'Completionist',       desc: 'Opened every app' },
    { id: 'drag',      icon: '🪟', name: 'Window Juggler',      desc: 'Dragged a window around' },
    { id: 'hacker',    icon: '⌨', name: 'Script Kiddie',       desc: 'Ran 10 terminal commands' },
    { id: 'sudo',      icon: '🔐', name: 'Nice Try',            desc: 'Tried to sudo' },
    { id: 'neo',       icon: '🟩', name: 'Follow the White Rabbit', desc: 'Entered the matrix' },
    { id: 'snake',     icon: '🐍', name: 'Ssssmooth Operator',  desc: 'Scored 10+ in snake' },
    { id: 'firstflag', icon: '🚩', name: 'First Blood',         desc: 'Captured your first flag' },
    { id: 'allflags',  icon: '🏴', name: 'Root Access',         desc: 'Captured all 5 flags' },
    { id: 'konami',    icon: '🎮', name: '↑↑↓↓←→←→BA',          desc: 'Entered the Konami code' },
    { id: 'bsod',      icon: '💀', name: 'Crashed It',          desc: 'Ran rm -rf / (why?)' },
    { id: 'afk',       icon: '💤', name: 'AFK',                 desc: 'Let the screensaver kick in' },
    { id: 'corner',    icon: '📐', name: 'The Corner',          desc: 'Saw the logo hit the exact corner' },
    { id: 'theme',     icon: '🎨', name: 'Interior Decorator',  desc: 'Changed the theme' },
    { id: 'dj',        icon: '🔊', name: 'DJ',                  desc: 'Turned the sound on' },
    { id: 'gamer',     icon: '🏆', name: 'Player Two',          desc: 'Opened the trophy cabinet' },
    { id: 'graph',     icon: '🕸', name: 'Connecting the Dots', desc: 'Dragged a node in the skill graph' },
    { id: 'trash',     icon: '🗑', name: 'Dumpster Diver',      desc: 'Went through the recycle bin' }
  ];
  var unlocked = store.get('pm-ach', {});
  var toastBox;

  PMOS.hasAch = function (id) { return !!unlocked[id]; };
  PMOS.unlock = function (id) {
    if (unlocked[id]) return;
    var a = ACH.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    unlocked[id] = Date.now();
    store.set('pm-ach', unlocked);
    PMOS.toast(a.icon, 'Achievement unlocked', a.name, true);
    Sound.play('ach');
    if (navigator.vibrate) { try { navigator.vibrate([30, 40, 30]); } catch (e) { /* ignore */ } }
    doc.dispatchEvent(new CustomEvent('pm:ach', { detail: id }));
  };
  PMOS.resetProgress = function () {
    unlocked = {};
    store.set('pm-ach', {});
    store.set('pm-flags', []);
    store.set('pm-opened', []);
    doc.dispatchEvent(new CustomEvent('pm:ach'));
    doc.dispatchEvent(new CustomEvent('pm:flags'));
  };

  PMOS.toast = function (icon, kicker, text, gold) {
    if (!toastBox) return;
    var t = el('div', 'os-toast' + (gold ? ' os-toast--ach' : ''));
    t.setAttribute('role', 'status');
    t.appendChild(el('span', 'os-toast-ico', icon));
    var b = el('span', 'os-toast-body');
    b.appendChild(el('span', 'os-toast-kicker', kicker));
    b.appendChild(el('span', 'os-toast-text', text));
    t.appendChild(b);
    toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    requestAnimationFrame(function () { t.classList.add('in'); });
    setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 400); }, 3800);
  };

  /* ============================================================
     Themes
     ============================================================ */
  var THEMES = PMOS.THEMES = {
    green:     { label: 'Green CRT',  dark: true },
    amber:     { label: 'Amber CRT',  dark: true },
    synthwave: { label: 'Synthwave',  dark: true },
    paper:     { label: 'Paper',      dark: false }
  };
  PMOS.setTheme = function (name, quiet) {
    if (!THEMES[name]) return false;
    body.setAttribute('data-os-theme', name);
    root.setAttribute('data-theme', THEMES[name].dark ? 'dark' : 'light');
    store.set('pm-os-theme', name);
    if (!quiet) { PMOS.unlock('theme'); Sound.play('click'); }
    doc.dispatchEvent(new CustomEvent('pm:theme', { detail: name }));
    return true;
  };

  /* ============================================================
     Overlays: matrix rain, BSOD, shutdown
     ============================================================ */
  PMOS.matrix = function (ms) {
    var c = el('canvas', 'os-overlay os-matrix');
    body.appendChild(c);
    var ctx = c.getContext('2d');
    var chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノPMOS<>/{}#$';
    var W, H, cols, drops, fs = 16;
    function size() { W = c.width = innerWidth; H = c.height = innerHeight; cols = Math.ceil(W / fs); drops = []; for (var i = 0; i < cols; i++) drops.push(Math.random() * -40); }
    size();
    var color = getComputedStyle(body).getPropertyValue('--accent').trim() || '#10b981';
    var raf, done = false;
    function frame() {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = color;
      ctx.font = fs + 'px JetBrains Mono, monospace';
      for (var i = 0; i < cols; i++) {
        ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * fs, drops[i] * fs);
        if (drops[i] * fs > H && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.6;
      }
      if (!done) raf = requestAnimationFrame(frame);
    }
    frame();
    var hint = el('div', 'os-matrix-hint', 'wake up, visitor… (press any key)');
    body.appendChild(hint);
    function stop() {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      c.classList.add('out'); hint.remove();
      setTimeout(function () { c.remove(); }, 500);
      removeEventListener('keydown', stop, true);
      removeEventListener('pointerdown', stop, true);
    }
    setTimeout(function () {
      addEventListener('keydown', stop, true);
      addEventListener('pointerdown', stop, true);
    }, 400);
    if (ms) setTimeout(stop, ms);
    PMOS.unlock('neo');
  };

  PMOS.bsod = function () {
    PMOS.unlock('bsod');
    Sound.play('error');
    var o = el('div', 'os-overlay os-bsod');
    o.innerHTML =
      '<div class="os-bsod-inner">' +
      '<div class="os-bsod-face">:(</div>' +
      '<p>Your PC ran into a problem it couldn\'t handle, and now it needs to restart. ' +
      'We\'re just collecting some error info, and then we\'ll restart for you.</p>' +
      '<p class="os-bsod-pct"><span>0</span>% complete</p>' +
      '<p class="os-bsod-small">For more information about this issue, maybe don\'t run random commands you find on the internet.<br>' +
      'Stop code: VISITOR_RAN_RM_RF_ROOT<br>What failed: pranay.sys</p></div>';
    body.appendChild(o);
    var pct = o.querySelector('.os-bsod-pct span'), n = 0;
    var iv = setInterval(function () {
      n = Math.min(100, n + Math.ceil(Math.random() * 14));
      pct.textContent = n;
      if (n >= 100) {
        clearInterval(iv);
        setTimeout(function () { o.remove(); PMOS.reboot(); }, 700);
      }
    }, 320);
  };

  PMOS.shutdown = function () {
    Sound.play('close');
    var o = el('div', 'os-overlay os-off');
    o.innerHTML = '<div class="os-off-inner"><p>It\'s now safe to close this tab.</p><button type="button" class="os-btn">⏻ Power on</button></div>';
    body.appendChild(o);
    o.querySelector('button').addEventListener('click', function () { o.remove(); PMOS.reboot(); });
  };

  PMOS.reboot = function () {
    closeAll();
    boot(true).then(afterBoot);
  };

  /* ============================================================
     Boot sequence
     ============================================================ */
  var BOOT_LINES = [
    ['PM-BIOS v2.6.0  (c) 2026 Pranay Mokida Systems', 'h'],
    ['CPU: Threat Hunter Core i7 · 4+ yrs @ enterprise scale', ''],
    ['Memory test: 4096 alerts triaged … OK', 'ok'],
    ['', ''],
    ['Detecting devices…', ''],
    ['  Sentinel KQL / Splunk SPL engine ...... [ OK ]', 'ok'],
    ['  Threat hunting module (MITRE ATT&CK) .. [ OK ]', 'ok'],
    ['  Threat intel feeds .................... [ OK ]', 'ok'],
    ['  Incident investigation kit ............ [ OK ]', 'ok'],
    ['  Hybrid identity: AD + Entra ID ........ [ OK ]', 'ok'],
    ['  Cloud: Azure · AWS · GCP .............. [ OK ]', 'ok'],
    ['  Python automation coprocessor ......... [ OK ]', 'ok'],
    ['  Offensive toolkit (TryHackMe) ......... [LEARNING]', 'warn'],
    ['', ''],
    ['Mounting /dev/experience … done', ''],
    ['Loading kernel pm-os 2.6 …', ''],
    ['Starting window manager …', '']
  ];
  var LOGO = [
    ' ____  __  __        ___  ____  ',
    '|  _ \\|  \\/  |      / _ \\/ ___| ',
    '| |_) | |\\/| |_____| | | \\___ \\ ',
    '|  __/| |  | |_____| |_| |___) |',
    '|_|   |_|  |_|      \\___/|____/ '
  ];

  function boot(force) {
    return new Promise(function (resolve) {
      var seen = sessionStorage.getItem('pm-booted');
      if ((!force && seen) || reduced) { sessionStorage.setItem('pm-booted', '1'); resolve(false); return; }
      var o = el('div', 'os-boot');
      o.setAttribute('role', 'presentation');
      var pre = el('pre', 'os-boot-log');
      var skip = el('div', 'os-boot-skip', 'press any key or tap to skip');
      o.appendChild(pre); o.appendChild(skip);
      body.appendChild(o);
      body.classList.add('os-booting');
      var i = 0, finished = false, timers = [];
      function line(txt, cls) {
        var s = el('span', cls ? 'b-' + cls : null, txt + '\n');
        pre.appendChild(s);
      }
      function finish() {
        if (finished) return;
        finished = true;
        timers.forEach(clearTimeout);
        removeEventListener('keydown', finish, true);
        o.removeEventListener('pointerdown', finish);
        sessionStorage.setItem('pm-booted', '1');
        Sound.play('boot');
        o.classList.add('out');
        body.classList.remove('os-booting');
        setTimeout(function () { o.remove(); }, 450);
        resolve(true);
      }
      function next() {
        if (finished) return;
        if (i < BOOT_LINES.length) {
          line(BOOT_LINES[i][0], BOOT_LINES[i][1]);
          i++;
          timers.push(setTimeout(next, BOOT_LINES[i - 1][0] ? 90 + Math.random() * 90 : 160));
        } else {
          pre.textContent = '';
          var logo = el('pre', 'os-boot-logo', LOGO.join('\n'));
          var bar = el('div', 'os-boot-bar'); var fill = el('span'); bar.appendChild(fill);
          var sub = el('div', 'os-boot-sub', 'starting pm-os…');
          o.insertBefore(sub, skip); o.insertBefore(bar, sub); o.insertBefore(logo, bar);
          requestAnimationFrame(function () { fill.style.width = '100%'; });
          timers.push(setTimeout(finish, 1100));
        }
      }
      addEventListener('keydown', finish, true);
      o.addEventListener('pointerdown', finish);
      timers.push(setTimeout(next, 250));
    });
  }

  /* ============================================================
     Window manager
     ============================================================ */
  var desk, iconsBox, taskApps, stash, zTop = 20, cascade = 0;
  var opened = store.get('pm-opened', []);

  function trackOpen(id) {
    if (opened.indexOf(id) === -1) { opened.push(id); store.set('pm-opened', opened); }
    if (opened.length >= 5) PMOS.unlock('explorer');
    var all = order.filter(function (k) { return !apps[k].href && !apps[k].hidden; });
    if (all.every(function (k) { return opened.indexOf(k) !== -1; })) PMOS.unlock('complete');
  }

  function buildWin(app) {
    var w = el('div', 'os-win');
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-label', app.title);
    w.dataset.app = app.id;
    var bar = el('div', 'os-win-bar');
    var back = el('button', 'os-win-back', '‹');
    back.type = 'button'; back.setAttribute('aria-label', 'Back to home');
    bar.appendChild(back);
    bar.appendChild(el('span', 'os-win-ico', app.icon));
    bar.appendChild(el('span', 'os-win-title', app.title));
    var btns = el('div', 'os-win-btns');
    [['min', '–', 'Minimize'], ['max', '□', 'Maximize'], ['close', '×', 'Close']].forEach(function (b) {
      var x = el('button', 'os-wb os-wb--' + b[0], b[1]);
      x.type = 'button'; x.setAttribute('aria-label', b[2]); x.dataset.act = b[0];
      btns.appendChild(x);
    });
    bar.appendChild(btns);
    var bd = el('div', 'os-win-body');
    w.appendChild(bar); w.appendChild(bd);

    if (app.nodes) {
      app.nodes.forEach(function (sel) { var n = doc.querySelector(sel); if (n) bd.appendChild(n); });
    } else if (app.mount) {
      app.mount(bd, w);
    }

    btns.addEventListener('click', function (e) {
      var act = e.target.dataset && e.target.dataset.act;
      if (act === 'close') closeApp(app.id);
      else if (act === 'min') minimize(app.id);
      else if (act === 'max') { w.classList.toggle('max'); Sound.play('click'); fire(w, 'resize'); }
    });
    back.addEventListener('click', function () { closeApp(app.id); });
    bar.addEventListener('dblclick', function (e) { if (!e.target.closest('button') && !PMOS.isMobile()) { w.classList.toggle('max'); fire(w, 'resize'); } });
    w.addEventListener('pointerdown', function () { focus(app.id); });
    drag(w, bar);
    return w;
  }

  function fire(w, type) { w.dispatchEvent(new CustomEvent('os:' + type)); }

  function drag(w, handle) {
    var sx, sy, ox, oy, moving = false, moved = false;
    handle.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button') || PMOS.isMobile() || w.classList.contains('max')) return;
      moving = true; moved = false;
      sx = e.clientX; sy = e.clientY; ox = w.offsetLeft; oy = w.offsetTop;
      handle.setPointerCapture(e.pointerId);
      w.classList.add('dragging');
    });
    handle.addEventListener('pointermove', function (e) {
      if (!moving) return;
      var nx = ox + e.clientX - sx, ny = oy + e.clientY - sy;
      var maxX = innerWidth - 80, maxY = innerHeight - 90;
      w.style.left = Math.max(-w.offsetWidth + 80, Math.min(maxX, nx)) + 'px';
      w.style.top = Math.max(0, Math.min(maxY, ny)) + 'px';
      if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 30) moved = true;
    });
    function end() { if (!moving) return; moving = false; w.classList.remove('dragging'); if (moved) PMOS.unlock('drag'); }
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  }

  function place(w, app) {
    var tb = 46;
    var W = Math.min(app.w || 640, innerWidth - 120);
    var H = Math.min(app.h || 440, innerHeight - tb - 40);
    var x, y;
    if (app.x != null) { x = app.x; y = app.y; }
    else {
      x = 210 + (cascade % 6) * 34 + Math.max(0, (innerWidth - 210 - W) / 2 - 140);
      y = 24 + (cascade % 6) * 30;
      cascade++;
    }
    if (typeof x === 'function') x = x(W); if (typeof y === 'function') y = y(H);
    w.style.width = W + 'px';
    w.style.height = H + 'px';
    w.style.left = Math.max(8, Math.min(x, innerWidth - W - 8)) + 'px';
    w.style.top = Math.max(8, Math.min(y, innerHeight - tb - H - 8)) + 'px';
  }

  function focus(id) {
    var w = wins[id];
    if (!w) return;
    Object.keys(wins).forEach(function (k) { wins[k].classList.toggle('focused', k === id); });
    w.style.zIndex = ++zTop;
    syncTask();
  }

  function openApp(id, opts) {
    var app = apps[id];
    if (!app) return false;
    if (app.href) { Sound.play('click'); location.href = app.href; return true; }
    var w = wins[id];
    if (!w) {
      w = wins[id] = buildWin(app);
      desk.appendChild(w);
      place(w, app);
    }
    var wasOpen = w.classList.contains('open') && !w.classList.contains('min');
    w.classList.add('open');
    w.classList.remove('min');
    focus(id);
    if (!wasOpen) {
      Sound.play('open');
      trackOpen(id);
      if (app.onOpen) app.onOpen(w.querySelector('.os-win-body'), w);
      fire(w, 'open');
      if (PMOS.isMobile() && !(opts && opts.noHistory)) {
        try { history.pushState({ pmApp: id }, '', '#' + id); } catch (e) { /* ignore */ }
      }
    }
    if (app.onFocus) app.onFocus(w.querySelector('.os-win-body'), w);
    syncTask();
    return true;
  }
  PMOS.open = openApp;

  function closeApp(id, fromHistory) {
    var w = wins[id];
    if (!w || !w.classList.contains('open')) return;
    w.classList.remove('open', 'min', 'focused');
    Sound.play('close');
    var app = apps[id];
    if (app.onClose) app.onClose(w.querySelector('.os-win-body'), w);
    fire(w, 'close');
    syncTask();
    if (PMOS.isMobile() && !fromHistory && history.state && history.state.pmApp === id) {
      try { history.back(); } catch (e) { /* ignore */ }
    }
  }
  PMOS.close = closeApp;

  function closeAll() { Object.keys(wins).forEach(function (k) { if (wins[k].classList.contains('open')) closeApp(k, true); }); }

  function minimize(id) {
    var w = wins[id];
    if (!w) return;
    w.classList.add('min');
    w.classList.remove('focused');
    Sound.play('click');
    syncTask();
  }

  function syncTask() {
    if (!taskApps) return;
    taskApps.textContent = '';
    Object.keys(wins).forEach(function (k) {
      var w = wins[k];
      if (!w.classList.contains('open')) return;
      var b = el('button', 'os-task' + (w.classList.contains('focused') && !w.classList.contains('min') ? ' on' : ''));
      b.type = 'button';
      b.appendChild(el('span', null, apps[k].icon));
      b.appendChild(el('span', 'os-task-t', apps[k].title));
      b.addEventListener('click', function () {
        if (w.classList.contains('focused') && !w.classList.contains('min')) minimize(k);
        else openApp(k);
      });
      taskApps.appendChild(b);
    });
  }

  /* ============================================================
     Desktop shell
     ============================================================ */
  var clockEls = [], trayBtn, startMenu;

  function buildShell() {
    desk = el('div', 'os-desk');
    desk.id = 'os-desk';

    var wall = el('div', 'os-wall');
    wall.innerHTML = '<div class="os-wall-sun"></div><div class="os-wall-grid"></div><div class="os-wall-mark">PM-OS</div>';
    desk.appendChild(wall);

    /* phone status bar */
    var sb = el('div', 'os-statusbar');
    var sbt = el('span', 'os-clock'); clockEls.push(sbt);
    sb.appendChild(sbt);
    sb.appendChild(el('span', 'os-sb-mid', 'PM-OS'));
    sb.appendChild(el('span', 'os-sb-ico', '▂▄▆ 🔋'));
    desk.appendChild(sb);

    iconsBox = el('div', 'os-icons');
    iconsBox.setAttribute('role', 'navigation');
    iconsBox.setAttribute('aria-label', 'Apps');
    order.forEach(function (id) {
      var a = apps[id];
      if (a.hidden) return;
      var b = el(a.href ? 'a' : 'button', 'os-icon');
      if (a.href) b.href = a.href; else b.type = 'button';
      b.dataset.app = id;
      b.appendChild(el('span', 'os-icon-img', a.icon));
      b.appendChild(el('span', 'os-icon-label', a.label || a.title));
      if (!a.href) b.addEventListener('click', function () { openApp(id); });
      iconsBox.appendChild(b);
    });
    desk.appendChild(iconsBox);

    /* taskbar */
    var tb = el('div', 'os-taskbar');
    var startBtn = el('button', 'os-start', '⏻ start');
    startBtn.type = 'button';
    startBtn.setAttribute('aria-haspopup', 'menu');
    taskApps = el('div', 'os-tasks');
    var tray = el('div', 'os-tray');
    trayBtn = el('button', 'os-tray-btn');
    trayBtn.type = 'button';
    trayBtn.addEventListener('click', function () { Sound.set(!Sound.on); });
    var tc = el('span', 'os-clock'); clockEls.push(tc);
    tray.appendChild(trayBtn); tray.appendChild(tc);
    tb.appendChild(startBtn); tb.appendChild(taskApps); tb.appendChild(tray);
    desk.appendChild(tb);

    startMenu = el('div', 'os-startmenu');
    startMenu.setAttribute('role', 'menu');
    var sh = el('div', 'os-sm-head');
    sh.appendChild(el('strong', null, 'Pranay Mokida'));
    sh.appendChild(el('span', null, 'Threat Hunting & Detection'));
    startMenu.appendChild(sh);
    var list = el('div', 'os-sm-list');
    order.forEach(function (id) {
      var a = apps[id];
      if (a.hidden) return;
      var b = el('button', 'os-sm-item');
      b.type = 'button';
      b.appendChild(el('span', null, a.icon));
      b.appendChild(el('span', null, a.label || a.title));
      b.addEventListener('click', function () { toggleStart(false); openApp(id); });
      list.appendChild(b);
    });
    startMenu.appendChild(list);
    var foot = el('div', 'os-sm-foot');
    [['📜 Classic view', function () { PMOS.classic(true); }],
     ['↻ Reboot', function () { PMOS.reboot(); }],
     ['⏻ Shut down', function () { PMOS.shutdown(); }]].forEach(function (f) {
      var b = el('button', 'os-sm-item', f[0]); b.type = 'button';
      b.addEventListener('click', function () { toggleStart(false); f[1](); });
      foot.appendChild(b);
    });
    startMenu.appendChild(foot);
    desk.appendChild(startMenu);
    startBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleStart(); });
    doc.addEventListener('pointerdown', function (e) { if (!e.target.closest('.os-startmenu, .os-start')) toggleStart(false); });

    toastBox = el('div', 'os-toasts');
    body.appendChild(toastBox);

    stash = el('div'); stash.hidden = true;
    body.appendChild(desk);
    body.appendChild(stash);
    updateTray();
    tickClock();
    setInterval(tickClock, 1000);
  }

  function toggleStart(force) {
    if (!startMenu) return;
    var on = force == null ? !startMenu.classList.contains('open') : force;
    startMenu.classList.toggle('open', on);
    if (on) Sound.play('click');
  }

  function updateTray() { if (trayBtn) { trayBtn.textContent = Sound.on ? '🔊' : '🔇'; trayBtn.setAttribute('aria-label', Sound.on ? 'Mute sound' : 'Turn sound on'); } }

  function istParts() {
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'long', day: 'numeric', month: 'long' })
      .formatToParts(new Date()).reduce(function (o, p) { o[p.type] = p.value; return o; }, {});
  }
  function tickClock() {
    var p = istParts();
    clockEls.forEach(function (c) { c.textContent = p.hour + ':' + p.minute; });
    var lt = doc.getElementById('os-lock-time'), ld = doc.getElementById('os-lock-date');
    if (lt) lt.textContent = p.hour + ':' + p.minute;
    if (ld) ld.textContent = p.weekday + ', ' + p.day + ' ' + p.month + ' · IST';
  }

  /* ============================================================
     Phone lock screen with live notifications
     ============================================================ */
  function lockScreen() {
    if (sessionStorage.getItem('pm-unlocked')) return;
    var o = el('div', 'os-lock');
    o.innerHTML =
      '<div class="os-lock-top"><div id="os-lock-time" class="os-lock-time">--:--</div><div id="os-lock-date" class="os-lock-date"></div></div>' +
      '<div class="os-lock-notes" aria-live="polite"></div>' +
      '<button type="button" class="os-lock-hint">︿<br>swipe up or tap to unlock</button>';
    body.appendChild(o);
    tickClock();
    var notes = o.querySelector('.os-lock-notes');
    var src = [
      ['live-commit', '⌥', 'GitHub', 'activity'],
      ['live-post',   '✍', 'Blog', 'activity'],
      ['live-game',   '🎮', 'Steam', 'trophies'],
      ['live-room',   '⚑', 'TryHackMe', 'activity']
    ];
    var lastSig = '';
    function render() {
      var sig = src.map(function (s) { var n = doc.getElementById(s[0]); return n ? n.textContent : ''; }).join('|');
      if (sig === lastSig) return;
      lastSig = sig;
      notes.textContent = '';
      src.forEach(function (s) {
        var n = doc.getElementById(s[0]);
        if (!n) return;
        var main = n.querySelector('a') || n;
        var txt = (main.textContent || '').trim();
        if (!txt || txt === '—' || /fetching|checking/.test(n.textContent)) return;
        var sub = n.querySelector('small');
        var card = el('button', 'os-note');
        card.type = 'button';
        card.appendChild(el('span', 'os-note-ico', s[1]));
        var b = el('span', 'os-note-body');
        b.appendChild(el('span', 'os-note-app', s[2]));
        b.appendChild(el('span', 'os-note-txt', txt));
        if (sub) b.appendChild(el('span', 'os-note-sub', sub.textContent));
        card.appendChild(b);
        card.addEventListener('click', function (e) { e.stopPropagation(); unlock(s[3]); });
        notes.appendChild(card);
      });
    }
    render();
    var live = doc.querySelector('.h-live');
    var mo = live ? new MutationObserver(render) : null;
    if (mo) mo.observe(live, { subtree: true, childList: true, characterData: true });
    var y0 = null;
    o.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; }, { passive: true });
    o.addEventListener('touchmove', function (e) {
      if (y0 == null) return;
      var dy = Math.min(0, e.touches[0].clientY - y0);
      o.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: true });
    o.addEventListener('touchend', function (e) {
      var dy = (e.changedTouches[0].clientY - (y0 || 0));
      y0 = null;
      if (dy < -70) unlock(); else o.style.transform = '';
    });
    o.addEventListener('click', function (e) { if (!e.target.closest('.os-note')) unlock(); });
    function unlock(app) {
      if (mo) mo.disconnect();
      sessionStorage.setItem('pm-unlocked', '1');
      Sound.play('open');
      o.classList.add('out');
      o.style.transform = '';
      setTimeout(function () { o.remove(); }, 450);
      if (app) setTimeout(function () { openApp(app); }, 250);
    }
  }

  /* ============================================================
     Screensaver (desktop): bouncing logo over a starfield
     ============================================================ */
  var idleT, saverOn = false;
  function resetIdle() {
    clearTimeout(idleT);
    if (saverOn || reduced || PMOS.isMobile() || !store.get('pm-saver', true)) return;
    idleT = setTimeout(PMOS.screensaver, 60000);
  }
  PMOS.screensaver = function () {
    if (saverOn || body.classList.contains('os-booting')) return;
    saverOn = true;
    PMOS.unlock('afk');
    var c = el('canvas', 'os-overlay os-saver');
    body.appendChild(c);
    var ctx = c.getContext('2d'), W, H, stars = [], raf;
    function size() { W = c.width = innerWidth; H = c.height = innerHeight; }
    size();
    for (var i = 0; i < 260; i++) stars.push({ x: (Math.random() - 0.5) * W, y: (Math.random() - 0.5) * H, z: Math.random() * W });
    var colors = ['#10b981', '#f59e0b', '#ec4899', '#38bdf8', '#a78bfa', '#f43f5e'];
    var lw = 210, lh = 70, lx = Math.random() * (W - lw), ly = Math.random() * (H - lh), vx = 2.2, vy = 1.8, ci = 0;
    function frame() {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      stars.forEach(function (s) {
        s.z -= 4; if (s.z <= 1) { s.z = W; s.x = (Math.random() - 0.5) * W; s.y = (Math.random() - 0.5) * H; }
        var k = 160 / s.z, px = s.x * k + W / 2, py = s.y * k + H / 2, r = Math.max(0.3, 1.8 - s.z / W * 1.8);
        ctx.fillRect(px, py, r, r);
      });
      lx += vx; ly += vy;
      var hx = false, hy = false;
      if (lx <= 0 || lx + lw >= W) { vx = -vx; hx = true; lx = Math.max(0, Math.min(lx, W - lw)); }
      if (ly <= 0 || ly + lh >= H) { vy = -vy; hy = true; ly = Math.max(0, Math.min(ly, H - lh)); }
      if (hx || hy) ci = (ci + 1) % colors.length;
      if (hx && hy) { PMOS.unlock('corner'); }
      ctx.strokeStyle = colors[ci]; ctx.lineWidth = 3;
      ctx.strokeRect(lx, ly, lw, lh);
      ctx.fillStyle = colors[ci];
      ctx.font = 'bold 34px JetBrains Mono, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PM-OS', lx + lw / 2, ly + lh / 2);
      raf = requestAnimationFrame(frame);
    }
    frame();
    function stop() {
      cancelAnimationFrame(raf);
      c.remove();
      saverOn = false;
      ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { removeEventListener(t, stop, true); });
      resetIdle();
    }
    setTimeout(function () {
      ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { addEventListener(t, stop, true); });
    }, 600);
  };

  /* ============================================================
     Konami code
     ============================================================ */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var kpos = 0;
  function konami(e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = k === KONAMI[kpos] ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) {
      kpos = 0;
      PMOS.unlock('konami');
      PMOS.toast('🎮', 'Cheat activated', '+30 lives · god mode on');
      body.classList.add('os-godmode');
      setTimeout(function () { body.classList.remove('os-godmode'); }, 8000);
      PMOS.matrix(6000);
    }
  }

  /* ============================================================
     Classic (scrolling) view toggle
     ============================================================ */
  PMOS.classic = function (on) {
    store.set('pm-os', on ? 'off' : 'on');
    if (on) { location.hash = ''; location.reload(); }
    else { sessionStorage.removeItem('pm-booted'); location.reload(); }
  };

  function classicMode() {
    body.classList.add('os-classic');
    var b = el('button', 'os-bootbtn', '⏻ Boot PM-OS');
    b.type = 'button';
    b.title = 'Switch to the interactive desktop';
    b.addEventListener('click', function () { PMOS.classic(false); });
    body.appendChild(b);
  }

  /* ============================================================
     Console flag + source hint
     ============================================================ */
  function consoleHello() {
    try {
      var s = 'color:#10b981;font-family:monospace;font-size:12px';
      console.log('%c' + LOGO.join('\n'), s + ';font-weight:bold');
      console.log('%cPsst. Most visitors never open DevTools. You did.', s);
      console.log('%cHere is something for you, slightly scrambled (ROT13): CZ{p0a50y3_p0jo0l_e1q35_4t41a}', s);
      console.log('%cSubmit it in the CTF app, or in the terminal: submit <flag>', 'color:#94a3b8;font-family:monospace');
    } catch (e) { /* ignore */ }
  }

  /* ============================================================
     Glitch on the name
     ============================================================ */
  function glitchName() {
    var n = doc.querySelector('.h-name');
    if (!n) return;
    n.setAttribute('data-text', n.textContent);
    n.classList.add('glitch');
    n.addEventListener('mouseenter', function () {
      n.classList.remove('glitch-run'); void n.offsetWidth; n.classList.add('glitch-run');
    });
    if (!reduced) setTimeout(function () { n.classList.add('glitch-run'); }, 150);
  }

  /* ============================================================
     Init
     ============================================================ */
  function afterBoot(didBoot) {
    if (didBoot || !PMOS.hasAch('boot')) PMOS.unlock('boot');
    if (PMOS.isMobile()) {
      lockScreen();
    } else {
      openApp('about');
      openApp('status');
    }
    var h = (location.hash || '').slice(1);
    h = HASH_ALIAS[h] || h;
    if (h && apps[h] && !apps[h].href) setTimeout(function () { openApp(h, { noHistory: true }); }, 50);
    glitchName();
    resetIdle();
  }

  function init() {
    consoleHello();
    if (store.get('pm-os', 'on') === 'off') { classicMode(); return; }

    body.classList.add('os');
    PMOS.setTheme(store.get('pm-os-theme', 'green'), true);
    buildShell();

    /* default window positions (desktop) */
    apps.about.x = function () { return 206; }; apps.about.y = 26;
    apps.status.x = function (W) { return innerWidth - W - 28; }; apps.status.y = 26;

    /* the old floating terminal is replaced by the terminal app */
    ['terminal-fab', 'terminal-window'].forEach(function (id) { var n = doc.getElementById(id); if (n) n.remove(); });

    addEventListener('popstate', function () {
      if (!PMOS.isMobile()) return;
      var top = null, z = -1;
      Object.keys(wins).forEach(function (k) {
        var w = wins[k];
        if (w.classList.contains('open') && +w.style.zIndex > z) { z = +w.style.zIndex; top = k; }
      });
      if (top && !(history.state && history.state.pmApp === top)) closeApp(top, true);
    });

    addEventListener('keydown', function (e) {
      konami(e);
      if (e.key === '`' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        var t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        if (apps.terminal) { e.preventDefault(); openApp('terminal'); }
      }
      if (e.key === 'Escape') toggleStart(false);
    });
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) {
      addEventListener(t, resetIdle, { passive: true });
    });
    mqMobile.addEventListener && mqMobile.addEventListener('change', function () { body.classList.toggle('os-mobile', PMOS.isMobile()); });
    body.classList.toggle('os-mobile', PMOS.isMobile());

    boot(false).then(afterBoot);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
