/* ============================================================
   PM-OS apps: CTF, trophy cabinet, skill graph, achievements,
   settings, recycle bin.
   ============================================================ */
(function () {
  'use strict';
  var PMOS = window.PMOS;
  if (!PMOS) return;
  var el = PMOS.el;
  var store = PMOS.store;

  /* ============================================================
     CTF: flags are checked against SHA-256 hashes, so reading
     this file won't give them away.
     ============================================================ */
  var FLAGS = [
    { id: 'source',  name: 'View Source',    hash: 'b77dcbab9d963c9ffa71b2b223c9afdf343fd19c02a95995406ca6adda38ebff', hint: 'Every web page has a version visitors never look at. Right-click.' },
    { id: 'console', name: 'Console Cowboy', hash: 'cc55b4345b002c51cf1e19d51e8742c0dfefe7bfe06aebd66b808e7fef4858c3', hint: 'Developers talk to each other in the browser\'s DevTools. The message is scrambled with a 13-letter shift.' },
    { id: 'robots',  name: 'Robots Only',    hash: '8cb4451bf591bfafb863d6732909555006ce7ab5e8771143c452e220a0ab483f', hint: 'Search engines get their own instructions file at the root of every site.' },
    { id: 'vault',   name: 'The Vault',      hash: '8c0b9572d068fcb62028a762f0aaefdea22b8915c60b91a9365ef64cfb3ba287', hint: 'The robots file mentions a place they shouldn\'t go. You should. What you find there is encoded, not encrypted.' },
    { id: 'pixel',   name: 'Pixel Secrets',  hash: '0ffebd706c3600a43b0e1f358e4089de21333f2846bd4fd6fa2d4d3dadabeda4', hint: 'Something suspicious was thrown in the recycle bin. Pictures carry more than pixels: try exiftool or strings.' }
  ];

  function sha256(s) {
    if (!(window.crypto && crypto.subtle)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }

  var ctf = PMOS.ctf = {
    FLAGS: FLAGS,
    found: function () { return store.get('pm-flags', []); },
    has: function (id) { return ctf.found().indexOf(id) !== -1; },
    submit: function (raw) {
      var s = String(raw || '').trim();
      return sha256(s).then(function (h) {
        var f = FLAGS.filter(function (x) { return x.hash === h; })[0];
        if (!f) { PMOS.sound.play('error'); return { ok: false }; }
        var list = ctf.found();
        if (list.indexOf(f.id) !== -1) return { ok: true, already: true, flag: f, count: list.length };
        list.push(f.id);
        store.set('pm-flags', list);
        PMOS.unlock('firstflag');
        var all = list.length === FLAGS.length;
        if (all) PMOS.unlock('allflags');
        else PMOS.toast('🚩', 'Flag captured', f.name + ' · ' + list.length + '/' + FLAGS.length);
        document.dispatchEvent(new CustomEvent('pm:flags'));
        return { ok: true, flag: f, count: list.length, all: all };
      });
    }
  };

  PMOS.register('ctf', {
    title: 'ctf.exe', icon: '🚩', label: 'CTF', w: 600, h: 560,
    mount: function (b) {
      b.classList.add('os-pad');
      var head = el('div', 'os-ctf-head');
      head.innerHTML = '<h3>Capture the flag</h3><p>Five flags are hidden around this site. They look like <code>PM{...}</code>. ' +
        'Find all five to get into the hall of fame. No brute forcing needed, just curiosity.</p>';
      var prog = el('div', 'os-prog'); var progFill = el('span'); prog.appendChild(progFill);
      var progTxt = el('div', 'os-prog-txt');
      var list = el('ol', 'os-ctf-list');
      var form = el('form', 'os-ctf-form');
      var inp = el('input'); inp.type = 'text'; inp.placeholder = 'PM{...}'; inp.setAttribute('aria-label', 'Flag'); inp.autocomplete = 'off'; inp.spellcheck = false;
      var btn = el('button', 'os-btn', 'Submit'); btn.type = 'submit';
      var msg = el('div', 'os-ctf-msg'); msg.setAttribute('aria-live', 'polite');
      form.appendChild(inp); form.appendChild(btn);
      var hof = el('div', 'os-hof');
      b.appendChild(head); b.appendChild(prog); b.appendChild(progTxt); b.appendChild(list); b.appendChild(form); b.appendChild(msg); b.appendChild(hof);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        ctf.submit(inp.value).then(function (r) {
          msg.className = 'os-ctf-msg ' + (r.ok ? 'ok' : 'bad');
          msg.textContent = !r.ok ? '✗ Not a valid flag. Keep digging.' : r.already ? '✓ Already captured: ' + r.flag.name : '✓ Captured: ' + r.flag.name + '!';
          if (r.ok) inp.value = '';
        });
      });

      function render() {
        var got = ctf.found();
        progFill.style.width = (got.length / FLAGS.length * 100) + '%';
        progTxt.textContent = got.length + ' / ' + FLAGS.length + ' captured';
        list.textContent = '';
        FLAGS.forEach(function (f) {
          var li = el('li', got.indexOf(f.id) !== -1 ? 'done' : '');
          li.appendChild(el('span', 'os-ctf-check', got.indexOf(f.id) !== -1 ? '✓' : '·'));
          li.appendChild(el('span', 'os-ctf-name', f.name));
          var h = el('button', 'os-link', 'hint');
          h.type = 'button';
          var ht = el('p', 'os-ctf-hint', f.hint); ht.hidden = true;
          h.addEventListener('click', function () { ht.hidden = !ht.hidden; });
          li.appendChild(h); li.appendChild(ht);
          list.appendChild(li);
        });
        renderHof(got.length === FLAGS.length);
      }

      function renderHof(done) {
        hof.textContent = '';
        hof.appendChild(el('h4', null, '🏆 Hall of fame'));
        var names = el('ul', 'os-hof-list');
        names.appendChild(el('li', 'h-dim', 'Loading…'));
        hof.appendChild(names);
        fetch('hall-of-fame.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }).then(function (arr) {
          names.textContent = '';
          if (!arr.length) names.appendChild(el('li', 'h-dim', 'Nobody yet. Be the first.'));
          arr.forEach(function (p) {
            var li = el('li');
            li.appendChild(el('strong', null, p.name));
            if (p.date) li.appendChild(el('span', 'h-dim', ' · ' + p.date));
            names.appendChild(li);
          });
        });
        if (done) {
          var row = el('div', 'os-hof-sign');
          var nm = el('input'); nm.type = 'text'; nm.placeholder = 'your name or handle'; nm.maxLength = 40; nm.setAttribute('aria-label', 'Your name or handle');
          var go = el('button', 'os-btn', 'Sign it'); go.type = 'button';
          row.appendChild(nm); row.appendChild(go);
          hof.appendChild(el('p', null, 'You found every flag. Sign the hall of fame: this opens a GitHub issue with a proof code, and I\'ll add you.'));
          hof.appendChild(row);
          go.addEventListener('click', function () {
            var name = nm.value.trim().slice(0, 40);
            if (!name) { nm.focus(); return; }
            sha256(name + '|' + FLAGS.map(function (f) { return f.hash; }).join('')).then(function (proof) {
              var url = 'https://github.com/pranayesse/home/issues/new?title=' + encodeURIComponent('Hall of fame: ' + name) +
                '&body=' + encodeURIComponent('I captured all 5 flags on PM-OS.\n\nName: ' + name + '\nProof: ' + proof.slice(0, 24));
              window.open(url, '_blank', 'noopener');
            });
          });
        }
      }

      render();
      document.addEventListener('pm:flags', render);
    }
  });

  /* ============================================================
     Trophy cabinet: Steam most-played games as 3D tilt cards
     ============================================================ */
  function tilt(card) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--rx', ((0.5 - py) * 18).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((px - 0.5) * 22).toFixed(2) + 'deg');
      card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      card.classList.add('tilting');
    });
    card.addEventListener('pointerleave', function () {
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
      card.classList.remove('tilting');
    });
  }
  PMOS.tilt = tilt;

  PMOS.register('trophies', {
    title: 'trophy_cabinet', icon: '🏆', label: 'Trophies', w: 820, h: 600,
    onOpen: function () { PMOS.unlock('gamer'); },
    mount: function (b) {
      b.classList.add('os-pad');
      var head = el('div', 'os-tro-head');
      head.innerHTML = '<h3>Trophy cabinet</h3><p class="h-dim">What I play when I\'m not hunting threats. Live from Steam. Hover a card.</p>';
      var now = el('div', 'os-tro-now');
      var grid = el('div', 'os-tro-grid');
      var exo = el('a', 'os-tro-card os-tro-exo');
      exo.href = 'https://www.exophase.com/user/pranaymokida/'; exo.target = '_blank'; exo.rel = 'noopener';
      var ei = el('img'); ei.alt = 'Exophase gamer card for pranaymokida'; ei.loading = 'lazy';
      ei.src = 'https://card.exophase.com/2/0/91913.png?1796042075';
      ei.onerror = function () { exo.remove(); };
      exo.appendChild(ei);
      exo.appendChild(el('span', 'os-tro-glare'));
      tilt(exo);
      var badgeWrap = el('section', 'os-bdg');
      b.appendChild(head); b.appendChild(now); b.appendChild(grid); b.appendChild(badgeWrap); b.appendChild(exo);

      function renderBadges(data) {
        badgeWrap.textContent = '';
        if (!data || !data.badges || !data.badges.length) return;
        var h = el('div', 'os-bdg-head');
        h.appendChild(el('h4', null, 'Steam badges'));
        var stats = [data.count + ' badges'];
        if (data.steamLevel) stats.push('Steam level ' + data.steamLevel);
        if (data.totalXp) stats.push(data.totalXp.toLocaleString() + ' XP');
        h.appendChild(el('span', 'h-dim', stats.join(' · ')));
        badgeWrap.appendChild(h);
        var g = el('div', 'os-bdg-grid');
        data.badges.forEach(function (bd, i) {
          var a = el('a', 'os-bdg-item' + (bd.foil ? ' foil' : ''));
          a.href = bd.link || data.badgesUrl; a.target = '_blank'; a.rel = 'noopener';
          a.style.setProperty('--i', Math.min(i, 30));
          var img = el('img'); img.src = bd.image; img.alt = ''; img.loading = 'lazy'; img.width = 64; img.height = 64;
          a.appendChild(img);
          var t = el('span', 'os-bdg-t');
          t.appendChild(el('strong', null, bd.name));
          var sub = [];
          if (bd.game) sub.push(bd.game);
          if (bd.level) sub.push('Lvl ' + bd.level);
          if (bd.unlocked) sub.push(bd.unlocked);
          t.appendChild(el('span', null, sub.join(' · ')));
          a.appendChild(t);
          if (bd.foil) a.appendChild(el('span', 'os-bdg-foil', 'FOIL'));
          tilt(a);
          g.appendChild(a);
        });
        badgeWrap.appendChild(g);
        if (data.updated) badgeWrap.appendChild(el('p', 'h-dim os-bdg-upd', 'synced from Steam ' + data.updated.slice(0, 10) + ' · updates daily'));
      }
      renderBadges(window.PM_BADGES || null);
      document.addEventListener('pm:badges', function (e) { renderBadges(e.detail); });

      function render(info) {
        grid.textContent = '';
        now.textContent = '';
        var dot = el('span', 'os-tro-dot' + (info && info.inGame ? ' live' : ''));
        now.appendChild(dot);
        var t = el('a', null, info && info.inGame ? 'Playing now: ' + info.inGame : (info && info.recent ? 'Recently played: ' + info.recent : 'Steam profile'));
        t.href = 'https://steamcommunity.com/id/Pranayesse/'; t.target = '_blank'; t.rel = 'noopener';
        now.appendChild(t);
        var games = (info && info.games) || [];
        if (!games.length) {
          grid.appendChild(el('p', 'h-dim', 'Steam isn\'t answering right now (it needs a public CORS proxy). The gamer card below still works.'));
          return;
        }
        games.forEach(function (g, i) {
          var a = el('a', 'os-tro-card');
          a.href = g.link || 'https://steamcommunity.com/id/Pranayesse/'; a.target = '_blank'; a.rel = 'noopener';
          a.style.setProperty('--i', i);
          var img = el('img'); img.alt = ''; img.loading = 'lazy';
          img.src = g.appid ? 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + g.appid + '/header.jpg' : (g.logo || '');
          img.onerror = function () { if (g.logo && img.src !== g.logo) img.src = g.logo; else img.remove(); };
          a.appendChild(img);
          var cap = el('span', 'os-tro-cap');
          cap.appendChild(el('strong', null, g.name));
          var hrs = [];
          if (g.total) hrs.push(g.total + 'h total');
          if (g.recent) hrs.push(g.recent + 'h past 2 weeks');
          cap.appendChild(el('span', null, hrs.join(' · ')));
          a.appendChild(cap);
          var rank = el('span', 'os-tro-rank', i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i + 1));
          a.appendChild(rank);
          a.appendChild(el('span', 'os-tro-glare'));
          tilt(a);
          grid.appendChild(a);
        });
      }
      render(window.PM_STEAM || null);
      document.addEventListener('pm:steam', function (e) { render(e.detail); });
    }
  });

  /* ============================================================
     Skill graph: force-directed, draggable, canvas
     ============================================================ */
  var DOMAIN_HUB = {
    detection: 'Detect & respond', 'incident-response': 'Detect & respond', forensics: 'Detect & respond', endpoint: 'Detect & respond',
    'threat-hunting': 'Threat hunting & intel', 'malware-analysis': 'Threat hunting & intel',
    'iam-pam': 'Identity & access', grc: 'GRC', compliance: 'GRC', automation: 'Automation',
    cloud: 'Cloud & infra', network: 'Cloud & infra', architecture: 'Cloud & infra', vulnerability: 'Cloud & infra',
    'red-team': 'Offense', osint: 'Offense', ctf: 'Offense', 'web-security': 'Offense', privesc: 'Offense'
  };

  function graphData() {
    var nodes = [], links = [], idx = {};
    function add(id, label, kind, extra) {
      if (idx[id] != null) return idx[id];
      var n = { id: id, label: label, kind: kind, x: (Math.random() - 0.5) * 300, y: (Math.random() - 0.5) * 300, vx: 0, vy: 0 };
      for (var k in extra) n[k] = extra[k];
      idx[id] = nodes.length; nodes.push(n);
      return idx[id];
    }
    function link(a, b) { links.push({ s: a, t: b }); }
    var me = add('me', 'Pranay', 'me');
    var rows = document.querySelectorAll('.h-skills > div');
    rows.forEach(function (r) {
      var dt = r.querySelector('dt'), dd = r.querySelector('dd');
      if (!dt || !dd) return;
      var hub = add('hub:' + dt.textContent.trim(), dt.textContent.trim(), 'hub');
      link(me, hub);
      dd.textContent.split('·').forEach(function (t) {
        t = t.trim(); if (!t) return;
        link(hub, add('tool:' + t.toLowerCase(), t, 'tool'));
      });
    });
    var off = add('hub:Offense', 'Offense', 'hub');
    link(me, off);
    ['Red Team', 'OSINT', 'CTF', 'Web App', 'PrivEsc'].forEach(function (t) { link(off, add('tool:' + t.toLowerCase(), t, 'tool')); });
    var tools = nodes.filter(function (n) { return n.kind === 'tool'; });
    var posts = (typeof BLOG_POSTS !== 'undefined' && BLOG_POSTS) || [];
    posts.forEach(function (p) {
      var short = p.title.length > 34 ? p.title.slice(0, 32) + '…' : p.title;
      var pi = add('post:' + p.slug, short, 'post', { href: 'posts/' + p.slug + '.html', full: p.title });
      var hubName = DOMAIN_HUB[p.domain];
      if (hubName && idx['hub:' + hubName] != null) link(pi, idx['hub:' + hubName]);
      (p.tags || []).forEach(function (tag) {
        var tl = tag.toLowerCase();
        tools.forEach(function (t) {
          var a = t.label.toLowerCase();
          var first = a.split(/[\s/]+/)[0];
          if (first.length > 3 && (tl.indexOf(first) !== -1 || a.indexOf(tl) !== -1)) link(pi, idx[t.id]);
        });
      });
    });
    return { nodes: nodes, links: links };
  }

  PMOS.register('skillmap', {
    title: 'skill_graph.viz', icon: '🕸', label: 'Skill graph', w: 860, h: 600,
    mount: function (b, win) {
      b.classList.add('os-graph');
      var cv = el('canvas');
      var legend = el('div', 'os-graph-legend');
      legend.innerHTML = '<span><i class="lg-hub"></i>area</span><span><i class="lg-tool"></i>tool</span><span><i class="lg-post"></i>post (click to read)</span><span class="h-dim">drag nodes · hover to trace</span>';
      var tip = el('div', 'os-graph-tip'); tip.hidden = true;
      b.appendChild(cv); b.appendChild(legend); b.appendChild(tip);
      var ctx = cv.getContext('2d');
      var G = null, W = 0, H = 0, dpr = 1, raf = null, running = false, alpha = 1;
      var hover = null, dragN = null, colors = {};
      var neighbors = {};

      function readColors() {
        var cs = getComputedStyle(document.body);
        colors = {
          acc: cs.getPropertyValue('--accent').trim() || '#10b981',
          acc2: cs.getPropertyValue('--accent2').trim() || '#06b6d4',
          text: cs.getPropertyValue('--text').trim() || '#e5e7eb',
          muted: cs.getPropertyValue('--muted').trim() || '#94a3b8',
          border: cs.getPropertyValue('--border').trim() || '#1e293b',
          bg: cs.getPropertyValue('--surface').trim() || '#0f172a'
        };
      }
      function resize() {
        var r = b.getBoundingClientRect();
        dpr = window.devicePixelRatio || 1;
        W = Math.max(200, r.width); H = Math.max(200, r.height - legend.offsetHeight);
        cv.width = W * dpr; cv.height = H * dpr;
        cv.style.width = W + 'px'; cv.style.height = H + 'px';
        alpha = Math.max(alpha, 0.3);
        start();
      }
      function build() {
        G = graphData();
        G.links.forEach(function (l) {
          (neighbors[l.s] = neighbors[l.s] || {})[l.t] = 1;
          (neighbors[l.t] = neighbors[l.t] || {})[l.s] = 1;
        });
      }
      function radius(n) { return n.kind === 'me' ? 16 : n.kind === 'hub' ? 11 : n.kind === 'post' ? 7 : 5; }

      function step() {
        var N = G.nodes, i, j, a, c, dx, dy, d2, d, f;
        for (i = 0; i < N.length; i++) {
          a = N[i];
          for (j = i + 1; j < N.length; j++) {
            c = N[j]; dx = c.x - a.x; dy = c.y - a.y; d2 = dx * dx + dy * dy + 0.01;
            if (d2 > 160000) continue;
            f = 2200 / d2; d = Math.sqrt(d2);
            a.vx -= dx / d * f; a.vy -= dy / d * f; c.vx += dx / d * f; c.vy += dy / d * f;
          }
        }
        G.links.forEach(function (l) {
          var s = N[l.s], t = N[l.t];
          var rest = (s.kind === 'me' || t.kind === 'me') ? 150 : (s.kind === 'post' || t.kind === 'post') ? 110 : 70;
          dx = t.x - s.x; dy = t.y - s.y; d = Math.sqrt(dx * dx + dy * dy) || 1;
          f = (d - rest) * 0.02;
          s.vx += dx / d * f; s.vy += dy / d * f; t.vx -= dx / d * f; t.vy -= dy / d * f;
        });
        N.forEach(function (n) {
          if (n.kind === 'me') { n.vx += -n.x * 0.05; n.vy += -n.y * 0.05; }
          n.vx += -n.x * 0.002; n.vy += -n.y * 0.002;
          if (n === dragN) { n.vx = n.vy = 0; return; }
          n.vx *= 0.82; n.vy *= 0.82;
          n.x += n.vx * alpha; n.y += n.vy * alpha;
          var mx = W / 2 - 20, my = H / 2 - 20;
          n.x = Math.max(-mx, Math.min(mx, n.x)); n.y = Math.max(-my, Math.min(my, n.y));
        });
        alpha = Math.max(0.02, alpha * 0.995);
      }

      function draw() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.translate(W / 2, H / 2);
        var N = G.nodes, hi = hover != null ? hover : (dragN ? G.nodes.indexOf(dragN) : null);
        var nb = hi != null ? neighbors[hi] || {} : null;
        G.links.forEach(function (l) {
          var on = nb && (l.s === hi || l.t === hi);
          ctx.strokeStyle = on ? colors.acc : colors.border;
          ctx.globalAlpha = nb && !on ? 0.25 : on ? 1 : 0.8;
          ctx.lineWidth = on ? 1.6 : 1;
          ctx.beginPath(); ctx.moveTo(N[l.s].x, N[l.s].y); ctx.lineTo(N[l.t].x, N[l.t].y); ctx.stroke();
        });
        N.forEach(function (n, i) {
          var dim = nb && i !== hi && !nb[i];
          ctx.globalAlpha = dim ? 0.2 : 1;
          var r = radius(n);
          ctx.beginPath();
          if (n.kind === 'post') { ctx.moveTo(n.x, n.y - r); ctx.lineTo(n.x + r, n.y); ctx.lineTo(n.x, n.y + r); ctx.lineTo(n.x - r, n.y); ctx.closePath(); }
          else ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle = n.kind === 'tool' ? colors.bg : n.kind === 'post' ? colors.acc2 : colors.acc;
          ctx.fill();
          ctx.lineWidth = n.kind === 'tool' ? 1.5 : 0;
          if (n.kind === 'tool') { ctx.strokeStyle = colors.muted; ctx.stroke(); }
          if (n.kind === 'me' || n.kind === 'hub' || i === hi || (nb && nb[i]) || (!nb && W > 1100)) {
            ctx.fillStyle = n.kind === 'hub' || n.kind === 'me' ? colors.text : colors.muted;
            ctx.font = (n.kind === 'me' ? '600 13px ' : n.kind === 'hub' ? '600 11.5px ' : '10.5px ') + 'JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(n.label, n.x, n.y + r + 12);
          }
        });
        ctx.globalAlpha = 1;
      }

      function loop() {
        step(); draw();
        if (running && (alpha > 0.03 || dragN)) raf = requestAnimationFrame(loop);
        else { running = false; draw(); }
      }
      function start() { if (!G) return; if (!running) { running = true; raf = requestAnimationFrame(loop); } }
      function stop() { running = false; cancelAnimationFrame(raf); }

      function pick(e) {
        var r = cv.getBoundingClientRect();
        var x = e.clientX - r.left - W / 2, y = e.clientY - r.top - H / 2;
        var best = null, bd = 1e9;
        G.nodes.forEach(function (n, i) {
          var d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y), rr = radius(n) + 8;
          if (d < rr * rr && d < bd) { bd = d; best = i; }
        });
        return { i: best, x: x, y: y };
      }
      var downAt = null;
      cv.addEventListener('pointerdown', function (e) {
        var p = pick(e);
        if (p.i == null) return;
        dragN = G.nodes[p.i]; downAt = { x: e.clientX, y: e.clientY, i: p.i };
        cv.setPointerCapture(e.pointerId);
        alpha = Math.max(alpha, 0.5); start();
      });
      cv.addEventListener('pointermove', function (e) {
        var p = pick(e);
        if (dragN) {
          dragN.x = p.x; dragN.y = p.y;
          if (downAt && Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) > 12) PMOS.unlock('graph');
          alpha = Math.max(alpha, 0.3);
          return;
        }
        var h = p.i;
        cv.style.cursor = h != null ? (G.nodes[h].href ? 'pointer' : 'grab') : '';
        if (h !== hover) {
          hover = h;
          if (h != null && G.nodes[h].kind === 'post') {
            tip.textContent = G.nodes[h].full;
            tip.hidden = false;
          } else tip.hidden = true;
          if (!running) draw();
        }
        if (!tip.hidden) { tip.style.left = (p.x + W / 2 + 14) + 'px'; tip.style.top = (p.y + H / 2 + 10) + 'px'; }
      });
      function up(e) {
        if (dragN && downAt && Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) < 6) {
          var n = G.nodes[downAt.i];
          if (n.href) location.href = n.href;
        }
        dragN = null; downAt = null;
      }
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', function () { dragN = null; downAt = null; });
      cv.addEventListener('pointerleave', function () { if (!dragN) { hover = null; tip.hidden = true; if (!running) draw(); } });

      win.addEventListener('os:open', function () { if (!G) build(); readColors(); alpha = 1; setTimeout(resize, 30); });
      win.addEventListener('os:close', stop);
      win.addEventListener('os:resize', function () { setTimeout(resize, 30); });
      document.addEventListener('pm:theme', function () { readColors(); if (G && !running) draw(); });
      if (window.ResizeObserver) new ResizeObserver(function () { if (G && win.classList.contains('open')) resize(); }).observe(b);
    }
  });

  /* ============================================================
     Achievements
     ============================================================ */
  PMOS.register('achievements', {
    title: 'achievements', icon: '🎖', label: 'Achievements', w: 620, h: 560,
    mount: function (b) {
      b.classList.add('os-pad');
      var head = el('div', 'os-ach-head');
      var grid = el('div', 'os-ach-grid');
      b.appendChild(head); b.appendChild(grid);
      function render() {
        var n = PMOS.ACH.filter(function (a) { return PMOS.hasAch(a.id); }).length;
        head.innerHTML = '';
        head.appendChild(el('h3', null, 'Achievements'));
        var p = el('div', 'os-prog'); var f = el('span'); f.style.width = (n / PMOS.ACH.length * 100) + '%'; p.appendChild(f);
        head.appendChild(p);
        head.appendChild(el('div', 'os-prog-txt', n + ' / ' + PMOS.ACH.length + ' unlocked · progress is saved in this browser'));
        grid.textContent = '';
        PMOS.ACH.forEach(function (a) {
          var got = PMOS.hasAch(a.id);
          var c = el('div', 'os-ach' + (got ? ' got' : ''));
          c.appendChild(el('span', 'os-ach-ico', got ? a.icon : '🔒'));
          var t = el('span', 'os-ach-t');
          t.appendChild(el('strong', null, got ? a.name : '???'));
          t.appendChild(el('span', null, a.desc));
          c.appendChild(t);
          grid.appendChild(c);
        });
      }
      render();
      document.addEventListener('pm:ach', render);
    }
  });

  /* ============================================================
     Settings
     ============================================================ */
  PMOS.register('settings', {
    title: 'settings', icon: '⚙', label: 'Settings', w: 560, h: 560,
    mount: function (b) {
      b.classList.add('os-pad', 'os-settings');
      b.appendChild(el('h3', null, 'Appearance'));
      var sw = el('div', 'os-swatches');
      Object.keys(PMOS.THEMES).forEach(function (k) {
        var s = el('button', 'os-swatch os-swatch--' + k);
        s.type = 'button';
        s.dataset.theme = k;
        s.appendChild(el('span', 'os-swatch-chip'));
        s.appendChild(el('span', null, PMOS.THEMES[k].label));
        s.addEventListener('click', function () { PMOS.setTheme(k); mark(); });
        sw.appendChild(s);
      });
      b.appendChild(sw);
      function mark() { sw.querySelectorAll('.os-swatch').forEach(function (s) { s.classList.toggle('on', s.dataset.theme === document.body.getAttribute('data-os-theme')); }); }
      mark();
      document.addEventListener('pm:theme', mark);

      b.appendChild(el('h3', null, 'System'));
      function toggle(label, get, set) {
        var row = el('label', 'os-toggle');
        var cb = el('input'); cb.type = 'checkbox'; cb.checked = get();
        cb.addEventListener('change', function () { set(cb.checked); });
        row.appendChild(cb); row.appendChild(el('span', 'os-toggle-ui')); row.appendChild(el('span', null, label));
        b.appendChild(row);
        return cb;
      }
      var snd = toggle('Sound effects', function () { return PMOS.sound.on; }, function (v) { PMOS.sound.set(v); });
      toggle('Screensaver after 1 minute idle (desktop)', function () { return store.get('pm-saver', true); }, function (v) { store.set('pm-saver', v); });
      document.addEventListener('pm:ach', function () { snd.checked = PMOS.sound.on; });

      var acts = el('div', 'os-actions');
      [['Preview screensaver', function () { PMOS.screensaver(); }],
       ['Replay boot', function () { PMOS.reboot(); }],
       ['Classic scrolling view', function () { PMOS.classic(true); }],
       ['Reset achievements & flags', function () { if (confirm('Reset all achievements and captured flags?')) PMOS.resetProgress(); }]
      ].forEach(function (a) {
        var x = el('button', 'os-btn os-btn--ghost', a[0]); x.type = 'button';
        x.addEventListener('click', a[1]);
        acts.appendChild(x);
      });
      b.appendChild(acts);
      b.appendChild(el('p', 'h-dim os-about-os', 'PM-OS 2.6 · hand-written vanilla JS, no frameworks · press ` anywhere for the terminal'));
    }
  });

  /* ============================================================
     Recycle bin
     ============================================================ */
  PMOS.register('trash', {
    title: 'recycle_bin', icon: '🗑', label: 'Recycle bin', w: 560, h: 440,
    onOpen: function () { PMOS.unlock('trash'); },
    mount: function (b) {
      b.classList.add('os-pad');
      b.appendChild(el('p', 'h-dim', '3 items · these were deleted for a reason'));
      var list = el('div', 'os-files');
      var view = el('div', 'os-file-view');
      var files = [
        ['📄', 'resume_v1_FINAL_final2.docx', function () { view.textContent = 'This file is corrupted. Much like the formatting of v1.'; }],
        ['📝', 'passwords.txt', function () { view.textContent = 'hunter2\n\n…did you really expect that to work? Use a password manager.'; }],
        ['🖼', 'suspicious.png', function () {
          view.textContent = '';
          var img = el('img'); img.src = 'assets/suspicious.png'; img.alt = 'A pixel-art question mark'; img.width = 128; img.height = 128;
          var a = el('a', null, 'download original'); a.href = 'assets/suspicious.png'; a.download = 'suspicious.png';
          view.appendChild(img);
          view.appendChild(el('p', 'h-dim', 'Just a question mark? There\'s more to this picture than meets the eye.'));
          view.appendChild(a);
        }]
      ];
      files.forEach(function (f) {
        var x = el('button', 'os-file'); x.type = 'button';
        x.appendChild(el('span', 'os-file-ico', f[0]));
        x.appendChild(el('span', null, f[1]));
        x.addEventListener('click', function () { PMOS.sound.play('click'); f[2](); });
        list.appendChild(x);
      });
      b.appendChild(list); b.appendChild(view);
    }
  });

  /* Blog + Personal links last in icon order */
  ['blog', 'personal'].forEach(function (k) {
    var i = PMOS.order.indexOf(k);
    if (i !== -1) { PMOS.order.splice(i, 1); PMOS.order.push(k); }
  });
})();
