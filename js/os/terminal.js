/* ============================================================
   PM-OS terminal: a small fake shell with a virtual file
   system, tab completion, history, games and easter eggs.
   ============================================================ */
(function () {
  'use strict';
  var PMOS = window.PMOS;
  if (!PMOS) return;
  var el = PMOS.el;

  var EMAIL = 'pranay.mokida@protonmail.com';
  var posts = (typeof BLOG_POSTS !== 'undefined' && BLOG_POSTS) || [];

  /* ---------- Virtual file system ---------- */
  function postFiles() {
    var o = {};
    posts.forEach(function (p) {
      o[p.slug + '.md'] = function () {
        return [
          ['# ' + p.title, 'acc'],
          [p.date + ' · ' + p.readTime + ' · ' + p.type + ' · ' + p.difficulty, 'mut'],
          [''],
          [p.excerpt],
          [''],
          [{ text: '→ read it: posts/' + p.slug + '.html', href: 'posts/' + p.slug + '.html' }]
        ];
      };
    });
    return o;
  }

  var FS = {
    'about.txt': [
      ['Pranay Mokida · Threat Hunting & Detection', 'acc'],
      ['Hyderabad, India · 4+ years in enterprise security'],
      [''],
      ['Hunt first, then make it a detection. I investigate incidents,'],
      ['hunt across hybrid identity and cloud, map findings to MITRE ATT&CK'],
      ['and ship KQL detections plus Python automation.'],
      [''],
      ['Run `open about` for the full window.', 'mut']
    ],
    'experience.log': [
      ['2025–now   JP Morgan Chase     Risk Tech & Controls Analyst', 'acc'],
      ['2023–2024  Providence India    Security Analyst'],
      ['2022       Syfe                Security Engineer'],
      ['2021–2022  Tsaaro Consulting   IT Administrator (intern)'],
      ['2018–2022  NIIT University     B.Tech CS · Cyber Security', 'mut']
    ],
    'skills.md': [
      ['## Detect & respond', 'acc'], ['Security incident investigation, Sentinel (KQL), Splunk (SPL), Defender for Identity, CrowdStrike'],
      ['## Threat hunting & intel', 'acc'], ['Hypothesis-driven hunts, MITRE ATT&CK mapping, threat intelligence, hybrid identity threats'],
      ['## Identity & access', 'acc'], ['Active Directory, Entra ID, Conditional Access, PIM, CyberArk PAM, SailPoint, Okta'],
      ['## Automation', 'acc'], ['Python, KQL, PowerShell, Microsoft Graph, Tines, Logic Apps, LLM agents'],
      ['## Cloud', 'acc'], ['Azure, AWS (IAM, CloudTrail), GCP IAM, Intune'],
      ['## GRC', 'acc'], ['ISO 27001, SOC 2, PCI DSS, risk analysis, audit support'],
      ['Try `nmap pranay` for a fancier view.', 'mut']
    ],
    'contact.txt': function () {
      return [
        [{ text: 'email     ' + EMAIL, href: 'mailto:' + EMAIL }],
        [{ text: 'linkedin  linkedin.com/in/pranayesse', href: 'https://www.linkedin.com/in/pranayesse' }],
        [{ text: 'github    github.com/pranayesse', href: 'https://github.com/pranayesse' }],
        [{ text: 'thm       tryhackme.com/p/pranayesse', href: 'https://tryhackme.com/p/pranayesse' }]
      ];
    },
    'projects': {
      'corpus-vivens.md': [
        ['# Corpus Vivens', 'acc'],
        ['An engraved anatomical dashboard driven by Apple Health data.'],
        ['Heart beats at your resting rate. Runs 100% local.'],
        [{ text: '→ github.com/pranayesse/fabrica-applehealthdashboard', href: 'https://github.com/pranayesse/fabrica-applehealthdashboard' }]
      ],
      'adfs-to-entra.md': [
        ['# adfs-to-entra-migration-toolkit', 'acc'],
        ['Export ADFS relying party trusts and claim rules, score readiness'],
        ['for Microsoft Entra ID, generate enterprise app configs.'],
        [{ text: '→ github.com/pranayesse/adfs-to-entra-migration-toolkit', href: 'https://github.com/pranayesse/adfs-to-entra-migration-toolkit' }]
      ],
      'pm-os.md': [
        ['# pm-os (you are here)', 'acc'],
        ['This website. Vanilla JS, no framework, no build step.'],
        [{ text: '→ github.com/pranayesse/home', href: 'https://github.com/pranayesse/home' }]
      ]
    },
    'posts': postFiles(),
    '.secrets': {
      'README': [
        ['Nice instinct. But no flags are stored in here.', 'warn'],
        ['Real hackers check what search engines are told to ignore.', 'mut']
      ]
    },
    '.bash_history': [
      ['ssh prod-01'], ['sudo systemctl restart coffee'], ['grep -r "TODO" .'],
      ['vim index.html   # remember to remove the dev note from the source'],
      ['python3 hunt.py --since 24h'], ['exit']
    ]
  };

  var HOME = '/home/pranay';

  function resolve(cwd, p) {
    if (!p || p === '~') return HOME;
    if (p.charAt(0) === '~') p = HOME + p.slice(1);
    var parts = (p.charAt(0) === '/' ? p : cwd + '/' + p).split('/');
    var out = [];
    parts.forEach(function (s) {
      if (!s || s === '.') return;
      if (s === '..') out.pop(); else out.push(s);
    });
    return '/' + out.join('/');
  }
  function lookup(abs) {
    if (abs === HOME) return FS;
    if (abs === '/' ) return { home: { pranay: FS } };
    if (abs === '/home') return { pranay: FS };
    if (abs.indexOf(HOME + '/') !== 0) return undefined;
    var node = FS;
    var segs = abs.slice(HOME.length + 1).split('/');
    for (var i = 0; i < segs.length; i++) {
      if (!node || typeof node !== 'object' || Array.isArray(node)) return undefined;
      node = node[segs[i]];
    }
    return node;
  }
  function isDir(n) { return n && typeof n === 'object' && !Array.isArray(n); }

  /* ---------- Fortunes ---------- */
  var FORTUNES = [
    'There is no patch for human stupidity. — Kevin Mitnick',
    'The S in IoT stands for security.',
    'It\'s always DNS.',
    'Amateurs hack systems, professionals hack people. — Bruce Schneier',
    'Security is a process, not a product. — Bruce Schneier',
    'If you think technology can solve your security problems, you don\'t understand the problems.',
    'Logs or it didn\'t happen.',
    'Passwords are like underwear: change them often, don\'t share them.',
    'Alert fatigue is a vulnerability.'
  ];

  /* ============================================================
     Terminal app
     ============================================================ */
  PMOS.register('terminal', {
    title: 'pranay@pm-os: ~', icon: '⌨', label: 'Terminal', w: 680, h: 440,
    mount: function (bodyEl, win) {
      bodyEl.classList.add('os-term');
      var out = el('div', 'os-term-out');
      out.setAttribute('aria-live', 'polite');
      var line = el('label', 'os-term-line');
      var ps = el('span', 'os-term-ps');
      var input = el('input', 'os-term-in');
      input.type = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'off');
      input.setAttribute('aria-label', 'Terminal command');
      line.appendChild(ps); line.appendChild(input);
      bodyEl.appendChild(out); bodyEl.appendChild(line);

      var cwd = HOME, hist = PMOS.store.get('pm-term-hist', []), hi = hist.length, count = 0, busy = null;
      function prompt() { ps.textContent = 'pranay@pm-os:' + cwd.replace(HOME, '~') + '$'; }
      prompt();

      function print(item, cls) {
        var d = el('div', 'tl' + (cls ? ' tl-' + cls : ''));
        if (item && typeof item === 'object') {
          var a = el('a', null, item.text);
          a.href = item.href;
          if (/^https?:/.test(item.href)) { a.target = '_blank'; a.rel = 'noopener'; }
          d.appendChild(a);
        } else d.textContent = item == null ? '' : item;
        out.appendChild(d);
        return d;
      }
      function printLines(lines) { lines.forEach(function (l) { print(l[0], l[1]); }); }
      function scroll() { out.scrollTop = out.scrollHeight; }

      function banner() {
        printLines([
          ['PM-OS 2.6 · tty1', 'acc'],
          ['Type `help` to see commands. Tab completes, ↑/↓ for history.', 'mut'],
          ['']
        ]);
      }
      banner();

      bodyEl.addEventListener('pointerup', function () {
        if (!window.getSelection().toString()) input.focus({ preventScroll: true });
      });

      /* ---------- commands ---------- */
      var C = {};
      C.help = function () {
        printLines([
          ['navigation   ls [-a] · cd · pwd · cat <file> · open <app|file>', ''],
          ['about me     whoami · neofetch · uptime · contact · social', ''],
          ['fun          nmap pranay · matrix · snake · fortune · cowsay <msg>', ''],
          ['system       theme <green|amber|synthwave|paper> · sound <on|off>', ''],
          ['             apps · achievements · reboot · shutdown · history · clear · exit', ''],
          ['ctf          ctf · submit <flag> · hint', 'acc'],
          ['There may be a few commands not on this list.', 'mut']
        ]);
      };
      C.whoami = function () { print('pranay — threat hunter & detection engineer, part-time CTF player, full-time tinkerer.'); };
      C.pwd = function () { print(cwd); };
      C.ls = function (args) {
        var all = args.indexOf('-a') !== -1 || args.indexOf('-la') !== -1 || args.indexOf('-al') !== -1;
        var p = args.filter(function (a) { return a.charAt(0) !== '-'; })[0];
        var node = lookup(resolve(cwd, p));
        if (node === undefined) return print('ls: cannot access \'' + p + '\': No such file or directory', 'err');
        if (!isDir(node)) return print(p);
        var names = Object.keys(node).filter(function (n) { return all || n.charAt(0) !== '.'; }).sort();
        if (all) names = ['.', '..'].concat(names);
        var d = el('div', 'tl tl-ls');
        names.forEach(function (n) {
          d.appendChild(el('span', isDir(node[n]) || n === '.' || n === '..' ? 'tl-dir' : null, n + (isDir(node[n]) ? '/' : '')));
        });
        out.appendChild(d);
      };
      C.dir = C.ls;
      C.cd = function (args) {
        var t = resolve(cwd, args[0]);
        var node = lookup(t);
        if (!isDir(node)) return print('cd: ' + (args[0] || '') + ': Not a directory', 'err');
        cwd = t; prompt();
      };
      C.cat = function (args) {
        if (!args[0]) return print('cat: missing file operand', 'err');
        var node = lookup(resolve(cwd, args[0]));
        if (node === undefined) return print('cat: ' + args[0] + ': No such file or directory', 'err');
        if (isDir(node)) return print('cat: ' + args[0] + ': Is a directory', 'err');
        printLines(typeof node === 'function' ? node() : node);
      };
      C.less = C.more = C.head = C.cat;
      C.open = function (args) {
        var t = (args[0] || '').replace(/\/$/, '').replace(/\.(exe|app)$/, '');
        var map = { work: 'experience', projects: 'projects', live: 'activity', toolkit: 'skills', graph: 'skillmap', trophies: 'trophies', games: 'trophies', trash: 'trash', bin: 'trash' };
        var id = map[t] || t;
        if (PMOS.apps[id]) { PMOS.open(id); return print('opening ' + id + '…', 'mut'); }
        var node = lookup(resolve(cwd, args[0]));
        if (node !== undefined && !isDir(node)) return C.cat(args);
        print('open: ' + (args[0] || '?') + ': no such app. Try `apps`.', 'err');
      };
      C.apps = function () {
        var d = el('div', 'tl tl-ls');
        PMOS.order.forEach(function (k) { if (!PMOS.apps[k].hidden) d.appendChild(el('span', 'tl-dir', k)); });
        out.appendChild(d);
        print('open one with `open <name>`', 'mut');
      };
      C.neofetch = function () {
        var yrs = ((Date.now() - new Date('2021-06-01').getTime()) / 31557600000).toFixed(1);
        var art = ['   ____  __  ___ ', '  / __ \\/  |/  / ', ' / /_/ / /|_/ /  ', '/ ____/ /  / /   ', '/_/   /_/  /_/    ', '                 ', '                 ', '                 '];
        var info = [
          'pranay@pm-os', '------------', 'OS: PM-OS 2.6 (browser)', 'Host: pranaymokida.xyz', 'Uptime: ' + yrs + ' years in security',
          'Shell: pmsh', 'Theme: ' + (document.body.getAttribute('data-os-theme') || 'green'), 'Location: Hyderabad, IN'
        ];
        art.forEach(function (a, i) {
          var d = el('div', 'tl');
          d.appendChild(el('span', 'tl-acc', a + '  '));
          d.appendChild(document.createTextNode(info[i] || ''));
          out.appendChild(d);
        });
      };
      C.uptime = function () {
        var days = Math.floor((Date.now() - new Date('2021-06-01').getTime()) / 86400000);
        print('up ' + days + ' days in security, load average: 3 CTFs, 2 side projects, 1 coffee');
      };
      C.contact = function () { C.cat(['contact.txt']); };
      C.social = C.contact;
      C.email = function () { print({ text: EMAIL, href: 'mailto:' + EMAIL }); };
      C.blog = function () { location.href = 'blog.html'; };
      C.date = function () { print(new Date().toString()); };
      C.echo = function (args) { print(args.join(' ')); };
      C.history = function () { hist.slice(-20).forEach(function (h, i) { print(String(i + 1).padStart(4) + '  ' + h); }); };
      C.clear = function () { out.textContent = ''; };
      C.cls = C.clear;
      C.exit = function () { PMOS.close('terminal'); };
      C.logout = C.exit;
      C.reboot = function () { PMOS.reboot(); };
      C.shutdown = function () { PMOS.shutdown(); };
      C.poweroff = C.shutdown;
      C.fortune = function () { print(FORTUNES[Math.floor(Math.random() * FORTUNES.length)], 'acc'); };
      C.cowsay = function (args) {
        var msg = args.join(' ') || 'moo. patch your systems.';
        var bar = new Array(msg.length + 3).join('-');
        printLines([[' ' + bar], ['< ' + msg + ' >'], [' ' + bar], ['        \\   ^__^'], ['         \\  (oo)\\_______'], ['            (__)\\       )\\/\\'], ['                ||----w |'], ['                ||     ||']]);
      };
      C.theme = function (args) {
        var t = args[0];
        if (!t) return print('themes: ' + Object.keys(PMOS.THEMES).join(', ') + '  (current: ' + document.body.getAttribute('data-os-theme') + ')');
        if (!PMOS.setTheme(t)) return print('theme: unknown theme "' + t + '"', 'err');
        print('theme set to ' + t, 'acc');
      };
      C.sound = function (args) {
        if (args[0] === 'on' || args[0] === 'off') { PMOS.sound.set(args[0] === 'on'); return print('sound ' + args[0], 'acc'); }
        print('sound is ' + (PMOS.sound.on ? 'on' : 'off') + '. usage: sound on|off');
      };
      C.achievements = function () {
        var n = PMOS.ACH.filter(function (a) { return PMOS.hasAch(a.id); }).length;
        print(n + '/' + PMOS.ACH.length + ' unlocked. Opening the trophy room…', 'acc');
        PMOS.open('achievements');
      };
      C.nmap = function (args) {
        var target = args.filter(function (a) { return a.charAt(0) !== '-'; })[0] || 'pranay';
        var rows = [
          ['443/tcp', 'open', 'incident-investigation', 'Sentinel KQL, Splunk SPL, CIRT'],
          ['4444/tcp', 'open', 'threat-hunting', 'MITRE ATT&CK, threat intel'],
          ['636/tcp', 'open', 'hybrid-identity', 'AD + Entra ID, CyberArk, SailPoint'],
          ['8080/tcp', 'open', 'security-automation', 'Python, KQL, PowerShell, Tines'],
          ['9443/tcp', 'open', 'cloud-security', 'Azure, AWS, GCP'],
          ['2700/tcp', 'open', 'grc-iso27001', 'ISO 27001, SOC 2, PCI DSS'],
          ['1337/tcp', 'open', 'ctf-offense', 'TryHackMe (learning)'],
          ['3074/tcp', 'open', 'gaming', 'Steam · after hours'],
          ['23/tcp', 'filtered', 'telnet', 'it\'s 2026']
        ];
        print('Starting Nmap 7.95 ( https://nmap.org ) against ' + target, 'mut');
        busy = true;
        var i = 0;
        print('PORT      STATE     SERVICE                VERSION', 'acc');
        (function step() {
          if (i >= rows.length) {
            print('');
            print('Nmap done: 1 IP address (1 host up) scanned. Host seems friendly. Say hi: `contact`', 'mut');
            busy = null; scroll(); return;
          }
          var r = rows[i++];
          print(r[0].padEnd(10) + r[1].padEnd(10) + r[2].padEnd(23) + r[3], r[1] === 'open' ? null : 'mut');
          scroll();
          setTimeout(step, 140);
        })();
      };
      C.ping = function (args) {
        var h = args[0] || 'pranaymokida.xyz';
        busy = true;
        var n = 0;
        print('PING ' + h + ': 56 data bytes');
        (function step() {
          if (n >= 4) { print('--- ' + h + ' ping statistics --- 4 packets transmitted, 4 received, 0% loss'); busy = null; scroll(); return; }
          print('64 bytes from ' + h + ': icmp_seq=' + n + ' ttl=64 time=' + (8 + Math.random() * 20).toFixed(1) + ' ms');
          n++; scroll(); setTimeout(step, 300);
        })();
      };
      C.sudo = function (args) {
        PMOS.unlock('sudo');
        var cmd = args.join(' ');
        if (/^hire[- ]?me/.test(cmd) || cmd === 'hire pranay') {
          printLines([['[sudo] password for visitor: ********', 'mut'], ['Access granted. Opening a secure channel…', 'acc']]);
          setTimeout(function () { PMOS.open('contact'); }, 600);
          return;
        }
        if (/^make me a sandwich/.test(cmd)) return print('Okay. 🥪', 'acc');
        if (/^rm\s+-rf\s+\/(\s|$|\*)/.test(cmd)) return C.rm(['-rf', '/']);
        printLines([['[sudo] password for visitor: ********', 'mut'], ['visitor is not in the sudoers file. This incident will be reported.', 'err']]);
      };
      C.rm = function (args) {
        var j = args.join(' ');
        if (/-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r/.test(j) && /(^|\s)(\/|\/\*|~)(\s|$)/.test(j)) {
          print('removing / …', 'err');
          setTimeout(function () { PMOS.bsod(); }, 500);
          return;
        }
        print('rm: permission denied (this is a portfolio, not a playground… ok it\'s a bit of a playground)', 'err');
      };
      C.vim = function () { print('You are now trapped in vim. Just kidding. Type :q! … wait, that doesn\'t work here either.', 'warn'); };
      C.vi = C.nano = C.emacs = C.vim;
      C[':q'] = C[':q!'] = C[':wq'] = function () { print('there is no vim here. you\'re free. 🕊', 'acc'); };
      C.hack = function () { print('hacking the mainframe… just kidding. try the `ctf` command instead.', 'warn'); };
      C.matrix = function () { PMOS.matrix(); };
      C.konami = function () { print('↑ ↑ ↓ ↓ ← → ← → B A (keyboard, not here)', 'mut'); };
      C.hello = C.hi = function () { print('hey 👋 thanks for poking around. `help` lists everything.', 'acc'); };
      C.ctf = function () {
        var ctf = PMOS.ctf;
        if (!ctf) return;
        print('PM-OS CTF · ' + ctf.found().length + '/' + ctf.FLAGS.length + ' flags captured', 'acc');
        ctf.FLAGS.forEach(function (f) { print((ctf.has(f.id) ? '[✓] ' : '[ ] ') + f.name, ctf.has(f.id) ? 'acc' : null); });
        print('Flags look like PM{...}. Submit with `submit PM{...}`. Stuck? `hint`.', 'mut');
      };
      C.flags = C.ctf;
      C.hint = function () {
        var ctf = PMOS.ctf;
        var next = ctf && ctf.FLAGS.filter(function (f) { return !ctf.has(f.id); })[0];
        if (!next) return print('You found them all. Nothing left to hint at. 🏴', 'acc');
        print('hint (' + next.name + '): ' + next.hint, 'warn');
      };
      C.submit = function (args) {
        if (!args[0]) return print('usage: submit PM{...}', 'err');
        busy = true;
        PMOS.ctf.submit(args.join(' ')).then(function (r) {
          busy = null;
          if (!r.ok) print('✗ not a valid flag. keep digging.', 'err');
          else if (r.already) print('✓ already captured: ' + r.flag.name, 'mut');
          else {
            print('✓ FLAG CAPTURED: ' + r.flag.name + ' (' + r.count + '/' + PMOS.ctf.FLAGS.length + ')', 'acc');
            if (r.all) print('🏴 All flags captured! Open the CTF app to sign the hall of fame.', 'acc');
          }
          scroll();
        });
      };
      C.snake = function () { snake(); };

      /* ---------- snake ---------- */
      function snake() {
        busy = 'snake';
        var COLS = 22, ROWS = 14, CELL = 14;
        var wrap = el('div', 'tl os-snake');
        var cv = el('canvas');
        cv.width = COLS * CELL; cv.height = ROWS * CELL;
        var info = el('div', 'tl-mut', 'arrows / WASD / swipe · q or Esc to quit');
        var pad = el('div', 'os-snake-pad');
        [['↑', 'u'], ['←', 'l'], ['↓', 'd'], ['→', 'r']].forEach(function (b) {
          var x = el('button', null, b[0]); x.type = 'button'; x.dataset.d = b[1]; pad.appendChild(x);
        });
        wrap.appendChild(cv); wrap.appendChild(info); wrap.appendChild(pad);
        out.appendChild(wrap); scroll();
        var ctx = cv.getContext('2d');
        var acc = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#10b981';
        var s = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }], dir = { x: 1, y: 0 }, nd = dir, food = spawn(), score = 0, alive = true, timer;
        function spawn() {
          var f;
          do { f = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
          while (s && s.some(function (p) { return p.x === f.x && p.y === f.y; }));
          return f;
        }
        function setDir(d) {
          var m = { u: { x: 0, y: -1 }, d: { x: 0, y: 1 }, l: { x: -1, y: 0 }, r: { x: 1, y: 0 } }[d];
          if (m && (m.x !== -dir.x || m.y !== -dir.y)) nd = m;
        }
        function draw() {
          ctx.fillStyle = '#05080c'; ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.fillStyle = '#f43f5e'; ctx.fillRect(food.x * CELL + 3, food.y * CELL + 3, CELL - 6, CELL - 6);
          s.forEach(function (p, i) { ctx.fillStyle = i ? acc : '#fff'; ctx.fillRect(p.x * CELL + 1, p.y * CELL + 1, CELL - 2, CELL - 2); });
          info.textContent = 'score ' + score + ' · best ' + PMOS.store.get('pm-snake', 0) + ' · arrows/WASD/swipe · q to quit';
        }
        function tick() {
          dir = nd;
          var h = { x: (s[0].x + dir.x + COLS) % COLS, y: (s[0].y + dir.y + ROWS) % ROWS };
          if (s.some(function (p) { return p.x === h.x && p.y === h.y; })) return over();
          s.unshift(h);
          if (h.x === food.x && h.y === food.y) {
            score++; food = spawn(); PMOS.sound.play('eat');
            if (score >= 10) PMOS.unlock('snake');
            clearInterval(timer); timer = setInterval(tick, Math.max(60, 130 - score * 4));
          } else s.pop();
          draw();
        }
        function over() {
          alive = false; clearInterval(timer);
          var best = Math.max(score, PMOS.store.get('pm-snake', 0));
          PMOS.store.set('pm-snake', best);
          draw();
          PMOS.sound.play('error');
          print('game over · score ' + score + ' · best ' + best, 'acc');
          cleanup();
        }
        function key(e) {
          var k = e.key.toLowerCase();
          var map = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' };
          if (map[k]) { e.preventDefault(); setDir(map[k]); }
          else if (k === 'q' || k === 'escape') { e.preventDefault(); if (alive) { alive = false; clearInterval(timer); print('quit · score ' + score, 'mut'); cleanup(); } }
        }
        var tx, ty;
        function ts(e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }
        function te(e) {
          var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
          setDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'));
        }
        pad.addEventListener('click', function (e) { if (e.target.dataset.d) setDir(e.target.dataset.d); });
        function cleanup() {
          busy = null;
          input.removeEventListener('keydown', key, true);
          cv.removeEventListener('touchstart', ts); cv.removeEventListener('touchend', te);
          win.removeEventListener('os:close', quitOnClose);
          pad.remove();
          input.focus({ preventScroll: true });
          scroll();
        }
        function quitOnClose() { if (alive) { alive = false; clearInterval(timer); cleanup(); } }
        win.addEventListener('os:close', quitOnClose);
        input.addEventListener('keydown', key, true);
        cv.addEventListener('touchstart', ts, { passive: true });
        cv.addEventListener('touchend', te);
        draw();
        timer = setInterval(tick, 130);
        input.focus({ preventScroll: true });
      }

      /* ---------- run ---------- */
      function run(raw) {
        var echo = el('div', 'tl tl-cmd');
        echo.appendChild(el('span', 'tl-ps', ps.textContent + ' '));
        echo.appendChild(document.createTextNode(raw));
        out.appendChild(echo);
        var cmd = raw.trim();
        if (!cmd) return scroll();
        hist.push(cmd); if (hist.length > 100) hist.shift();
        PMOS.store.set('pm-term-hist', hist);
        hi = hist.length;
        var parts = cmd.split(/\s+/);
        var name = parts[0].toLowerCase(), args = parts.slice(1);
        if (name === 'rm' || (name === 'sudo' && args[0] === 'rm')) { /* handled below */ }
        var fn = C[name];
        if (/^pm\{.*\}$/i.test(cmd)) { fn = C.submit; args = [cmd]; }
        if (fn) {
          try { fn(args); } catch (e) { print('pmsh: ' + name + ': something broke (' + e.message + ')', 'err'); }
          if (++count >= 10) PMOS.unlock('hacker');
        } else {
          PMOS.sound.play('error');
          print('pmsh: command not found: ' + name + '. Try `help`.', 'err');
        }
        scroll();
      }

      /* ---------- tab completion ---------- */
      function complete() {
        var v = input.value;
        var parts = v.split(/\s+/);
        var cands;
        if (parts.length <= 1) {
          cands = Object.keys(C).filter(function (k) { return k.charAt(0) !== ':' && k.indexOf(parts[0]) === 0; });
        } else {
          var cur = parts[parts.length - 1];
          var first = parts[0];
          if (first === 'theme') cands = Object.keys(PMOS.THEMES);
          else if (first === 'open') cands = PMOS.order.slice();
          else if (first === 'sound') cands = ['on', 'off'];
          else cands = [];
          var dirPart = cur.lastIndexOf('/') >= 0 ? cur.slice(0, cur.lastIndexOf('/') + 1) : '';
          var node = lookup(resolve(cwd, dirPart || '.'));
          if (isDir(node)) Object.keys(node).forEach(function (n) { cands.push(dirPart + n + (isDir(node[n]) ? '/' : '')); });
          cands = cands.filter(function (c) { return c.indexOf(cur) === 0 && (cur.indexOf('.') === 0 || c.slice(dirPart.length).charAt(0) !== '.'); });
        }
        if (cands.length === 1) {
          parts[parts.length - 1] = cands[0];
          input.value = parts.join(' ') + (cands[0].slice(-1) === '/' ? '' : ' ');
        } else if (cands.length > 1) {
          var pre = cands.reduce(function (a, b) { var i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(0, i); });
          if (pre.length > parts[parts.length - 1].length) { parts[parts.length - 1] = pre; input.value = parts.join(' '); }
          else { var d = el('div', 'tl tl-ls'); cands.forEach(function (c) { d.appendChild(el('span', null, c)); }); out.appendChild(d); scroll(); }
        }
      }

      input.addEventListener('keydown', function (e) {
        if (busy === 'snake') return;
        if (e.key.length === 1 || e.key === 'Backspace') PMOS.sound.play('key');
        if (e.key === 'Enter') {
          if (busy) return;
          var v = input.value; input.value = '';
          run(v);
        } else if (e.key === 'Tab') {
          e.preventDefault(); complete();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault(); if (hi > 0) { hi--; input.value = hist[hi] || ''; }
        } else if (e.key === 'ArrowDown') {
          e.preventDefault(); if (hi < hist.length) { hi++; input.value = hist[hi] || ''; }
        } else if (e.key === 'l' && e.ctrlKey) {
          e.preventDefault(); C.clear();
        } else if (e.key === 'c' && e.ctrlKey) {
          print(ps.textContent + ' ' + input.value + '^C'); input.value = ''; scroll();
        }
      });

      win.addEventListener('os:open', function () { setTimeout(function () { if (!PMOS.isMobile()) input.focus({ preventScroll: true }); }, 60); });
    },
    onFocus: function (bodyEl) {
      var i = bodyEl.querySelector('.os-term-in');
      if (i && !PMOS.isMobile()) setTimeout(function () { i.focus({ preventScroll: true }); }, 30);
    }
  });
})();
