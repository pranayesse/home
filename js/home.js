/* ============================================================
   home.js: homepage-only live widgets.
   Everything here is best-effort: if an API is down or
   rate-limited, the section degrades quietly.
   ============================================================ */
(function () {
  'use strict';

  var GH_USER = 'pranayesse';
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function relTime(iso) {
    var mins = (Date.now() - new Date(iso).getTime()) / 60000;
    if (mins < 1) return 'just now';
    if (mins < 60) return Math.floor(mins) + 'm ago';
    var hrs = mins / 60;
    if (hrs < 24) return Math.floor(hrs) + 'h ago';
    var days = hrs / 24;
    if (days < 2) return 'yesterday';
    if (days < 30) return Math.floor(days) + 'd ago';
    if (days < 365) return Math.floor(days / 30) + 'mo ago';
    return Math.floor(days / 365) + 'y ago';
  }

  /* sessionStorage-cached JSON (default 15 min) */
  function cachedJSON(key, url, ttl) {
    ttl = ttl || 900000;
    try {
      var c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < ttl) return Promise.resolve(c.data);
    } catch (e) { /* ignore */ }
    return fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), data: data })); } catch (e) { /* quota */ }
        return data;
      });
  }

  /* ---------- Live clock (IST) + presence ---------- */
  var clock = $('live-clock');
  var presence = $('live-presence');
  function tick() {
    var now = new Date();
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false
    }).formatToParts(now).reduce(function (o, p) { o[p.type] = p.value; return o; }, {});
    if (clock) clock.textContent = parts.hour + ':' + parts.minute + ':' + parts.second;
    if (presence) {
      var h = parseInt(parts.hour, 10);
      var weekend = parts.weekday === 'Sat' || parts.weekday === 'Sun';
      var state =
        h < 7 ? '· probably asleep 💤' :
        h < 9 ? '· morning coffee ☕' :
        (!weekend && h < 19) ? '· at work' :
        h < 23 ? '· hacking on side projects' : '· winding down';
      presence.textContent = state;
    }
  }
  tick();
  setInterval(tick, 1000);

  /* ---------- Hero stat: write-up count ---------- */
  var posts = (typeof BLOG_POSTS !== 'undefined' && BLOG_POSTS) || [];
  if ($('stat-posts') && posts.length) $('stat-posts').textContent = posts.length;

  /* ---------- Latest writing ---------- */
  var postList = $('latest-posts');
  if (postList) {
    if (!posts.length) postList.appendChild(el('li', 'h-dim', 'First post in progress.'));
    posts.slice(0, 4).forEach(function (p) {
      var li = el('li');
      var a = el('a');
      a.href = 'posts/' + p.slug + '.html';
      a.appendChild(document.createTextNode(p.title));
      var sub = el('span', 'h-sub');
      sub.appendChild(el('span', null, p.date));
      sub.appendChild(el('span', null, p.type));
      sub.appendChild(el('span', null, p.readTime));
      a.appendChild(sub);
      li.appendChild(a);
      postList.appendChild(li);
    });
    var latest = posts[0];
    var lp = $('live-post');
    if (latest && lp) {
      lp.textContent = '';
      var a2 = el('a', null, latest.title);
      a2.href = 'posts/' + latest.slug + '.html';
      lp.appendChild(a2);
      lp.appendChild(el('small', null, 'latest post · ' + latest.date));
      lp.previousElementSibling.textContent = 'wrote';
    }
  }

  /* ---------- TryHackMe: recent rooms ---------- */
  var ctf = (typeof CTF_DATA !== 'undefined' && CTF_DATA) || null;
  var roomList = $('ctf-completions-list');
  if (roomList && ctf) {
    var rooms = ctf.completions || [];
    if (!rooms.length) roomList.appendChild(el('li', 'h-dim', 'First room in progress.'));
    rooms.slice(0, 4).forEach(function (c) {
      var li = el('li');
      var a = el('a');
      a.href = c.url || '#';
      a.target = '_blank';
      a.rel = 'noopener';
      a.appendChild(document.createTextNode(c.name));
      var sub = el('span', 'h-sub');
      sub.appendChild(el('span', null, c.category));
      sub.appendChild(el('span', 'ctf-diff ctf-diff--' + c.difficulty, c.difficulty));
      if (c.date) sub.appendChild(el('span', null, c.date));
      a.appendChild(sub);
      li.appendChild(a);
      roomList.appendChild(li);
    });
    var lr = $('live-room');
    if (rooms[0] && lr) {
      lr.textContent = '';
      var ra = el('a', null, rooms[0].name);
      ra.href = rooms[0].url; ra.target = '_blank'; ra.rel = 'noopener';
      lr.appendChild(ra);
      lr.appendChild(el('small', null, 'TryHackMe · ' + rooms[0].category));
    }
  }

  /* ---------- TryHackMe: live stats (best-effort, no official API) ---------- */
  (function () {
    var box = $('thm-stats');
    var thm = ctf && (ctf.platforms || []).filter(function (p) { return p.name === 'TryHackMe'; })[0];
    if (!box || !thm || !thm.handle) return;
    function pick(o, keys) {
      for (var i = 0; i < keys.length; i++) { var v = o && o[keys[i]]; if (v != null && v !== '') return v; }
      return null;
    }
    function fmt(n) { return typeof n === 'number' ? n.toLocaleString() : n; }
    function render(data) {
      var d = data && data.data ? data.data : data;
      if (!d) return;
      var cells = [];
      var points = pick(d, ['points', 'userPoints', 'totalPoints']);
      var rank = pick(d, ['rank', 'userRank']);
      var rms = pick(d, ['completedRoomsCount', 'roomsCompleted', 'completedRooms', 'rooms']);
      if (rms && typeof rms === 'object') rms = rms.length || pick(rms, ['count', 'total']);
      if (points != null) cells.push(['Points', fmt(points)]);
      if (rank != null) cells.push(['Rank', '#' + fmt(rank)]);
      if (rms != null) cells.push(['Rooms', fmt(rms)]);
      if (!cells.length) return;
      box.textContent = '';
      cells.forEach(function (c) {
        var s = el('div', 'thm-stat');
        s.appendChild(el('span', 'thm-stat-num', c[1]));
        s.appendChild(el('span', 'thm-stat-lbl', c[0]));
        box.appendChild(s);
      });
      box.hidden = false;
    }
    var key = 'pm-thm-stats';
    try {
      var c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < 86400000) { render(c.data); return; }
    } catch (e) { /* ignore */ }
    var api = 'https://tryhackme.com/api/v2/public-profile?username=' + encodeURIComponent(thm.handle);
    var proxy = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(api);
    function get(u) { return fetch(u, { headers: { Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }); }
    get(api).catch(function () { return get(proxy); }).then(function (data) {
      render(data);
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), data: data })); } catch (e) { /* quota */ }
    }).catch(function () { /* badge still shows */ });
  })();

  /* hero "commit" row: events first, most-recently-pushed repo as fallback */
  var latestRepo = null, commitFromEvents = false;
  function fillCommitFallback() {
    var lc = $('live-commit');
    if (!lc || commitFromEvents || !latestRepo) return;
    lc.textContent = '';
    var a = el('a', null, latestRepo.name);
    a.href = latestRepo.html_url; a.target = '_blank'; a.rel = 'noopener';
    lc.appendChild(a);
    lc.appendChild(el('small', null, 'pushed ' + relTime(latestRepo.pushed_at)));
  }

  /* ---------- GitHub: repos as project cards ---------- */
  var cards = $('gh-repos');
  if (cards) {
    cachedJSON('pm-gh-repos', 'https://api.github.com/users/' + GH_USER + '/repos?sort=pushed&per_page=12', 3600000)
      .then(function (repos) {
        latestRepo = repos.filter(function (r) { return !r.fork; })[0] || null;
        fillCommitFallback();
        repos.filter(function (r) { return !r.fork && r.name !== 'xyz' && r.name !== 'fabrica-applehealthdashboard'; }).slice(0, 2).forEach(function (r) {
          var a = el('a', 'h-card');
          a.href = r.html_url; a.target = '_blank'; a.rel = 'noopener';
          var top = el('div', 'h-card-top');
          top.appendChild(el('span', 'h-card-icon', '⌥'));
          top.appendChild(el('span', null, 'pushed ' + relTime(r.pushed_at)));
          a.appendChild(top);
          a.appendChild(el('div', 'h-card-name', r.name));
          a.appendChild(el('p', 'h-card-desc', r.description || 'No description yet; the code speaks for itself.'));
          var meta = el('div', 'h-card-meta');
          if (r.language) {
            var lang = el('span');
            lang.appendChild(el('span', 'lang-dot'));
            lang.appendChild(document.createTextNode(r.language));
            meta.appendChild(lang);
          }
          if (r.stargazers_count) meta.appendChild(el('span', null, '★ ' + r.stargazers_count));
          a.appendChild(meta);
          cards.appendChild(a);
        });
      })
      .catch(function () { /* keep the featured card only */ });
  }

  /* ---------- GitHub: events → heatmap, feed, hero "commit" row ---------- */
  var heat = $('gh-heat');
  var feed = $('gh-feed');
  var WEEKS = 12;
  function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function buildHeat(counts) {
    if (!heat) return;
    heat.textContent = '';
    var today = new Date(); today.setHours(0, 0, 0, 0);
    // start on the Sunday WEEKS-1 weeks before this week's Sunday
    var start = new Date(today);
    start.setDate(start.getDate() - today.getDay() - (WEEKS - 1) * 7);
    var max = 0;
    Object.keys(counts).forEach(function (k) { if (counts[k] > max) max = counts[k]; });
    for (var i = 0; i < WEEKS * 7; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var cell = el('span');
      if (d > today) { cell.style.visibility = 'hidden'; heat.appendChild(cell); continue; }
      var key = dayKey(d);
      var n = counts[key] || 0;
      var lvl = n === 0 ? 0 : Math.min(4, Math.ceil((n / Math.max(max, 1)) * 4));
      cell.setAttribute('data-l', lvl);
      cell.title = n + ' contribution' + (n === 1 ? '' : 's') + ' · ' + d.toDateString();
      heat.appendChild(cell);
    }
  }

  function describe(ev) {
    var repo = ev.repo.name.replace(GH_USER + '/', '');
    var p = ev.payload || {};
    var url = 'https://github.com/' + ev.repo.name;
    switch (ev.type) {
      case 'PushEvent': {
        var commits = p.commits || [];
        var n = p.size || p.distinct_size || commits.length || 1;
        var msg = commits.length ? commits[commits.length - 1].message.split('\n')[0] : '';
        var branch = (p.ref || '').replace('refs/heads/', '');
        return { ico: '↑', text: 'Pushed ' + n + ' commit' + (n > 1 ? 's' : '') + ' to ' + repo, msg: msg || (branch ? 'on ' + branch : ''), url: url };
      }
      case 'PullRequestEvent':
        return { ico: '⇄', text: (p.action === 'closed' && p.pull_request && p.pull_request.merged ? 'Merged' : cap(p.action)) + ' PR in ' + repo,
          msg: p.pull_request ? p.pull_request.title : '', url: p.pull_request ? p.pull_request.html_url : url };
      case 'CreateEvent':
        return { ico: '+', text: 'Created ' + p.ref_type + (p.ref ? ' ' + p.ref : '') + ' in ' + repo, msg: '', url: url };
      case 'WatchEvent':
        return { ico: '★', text: 'Starred ' + ev.repo.name, msg: '', url: url };
      case 'IssuesEvent':
        return { ico: '!', text: cap(p.action) + ' issue in ' + repo, msg: p.issue ? p.issue.title : '', url: p.issue ? p.issue.html_url : url };
      case 'ReleaseEvent':
        return { ico: '◆', text: 'Released ' + (p.release && p.release.tag_name) + ' of ' + repo, msg: '', url: url };
      case 'ForkEvent':
        return { ico: '⑂', text: 'Forked ' + ev.repo.name, msg: '', url: url };
      default:
        return null;
    }
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

  if (heat || feed) {
    buildHeat({});
    cachedJSON('pm-gh-events', 'https://api.github.com/users/' + GH_USER + '/events/public?per_page=100')
      .then(function (events) {
        var counts = {}, total = 0;
        events.forEach(function (ev) {
          var key = dayKey(new Date(ev.created_at));
          var w = ev.type === 'PushEvent' ? (ev.payload.size || 1) : 1;
          counts[key] = (counts[key] || 0) + w;
          total += w;
        });
        buildHeat(counts);
        if ($('gh-total')) $('gh-total').textContent = total + ' contributions';

        if (feed) {
          feed.textContent = '';
          var shown = 0;
          for (var i = 0; i < events.length && shown < 6; i++) {
            var d = describe(events[i]);
            if (!d) continue;
            var li = el('li');
            li.appendChild(el('span', 'h-ico', d.ico));
            var body = el('span');
            var a = el('a', null, d.text);
            a.href = d.url; a.target = '_blank'; a.rel = 'noopener';
            body.appendChild(a);
            if (d.msg) body.appendChild(el('span', 'h-msg', d.msg));
            li.appendChild(body);
            li.appendChild(el('span', 'h-when', relTime(events[i].created_at)));
            feed.appendChild(li);
            shown++;
          }
          if (!shown) feed.appendChild(el('li', 'h-dim', 'Quiet on GitHub lately. Probably deep in a CTF.'));
        }

        var push = events.filter(function (e) { return e.type === 'PushEvent'; })[0];
        var lc = $('live-commit');
        if (lc && push && !(latestRepo && new Date(latestRepo.pushed_at) - new Date(push.created_at) > 3600000)) {
          commitFromEvents = true;
          lc.textContent = '';
          var dsc = describe(push);
          var ca = el('a', null, push.repo.name.replace(GH_USER + '/', ''));
          ca.href = dsc.url; ca.target = '_blank'; ca.rel = 'noopener';
          lc.appendChild(ca);
          lc.appendChild(el('small', null, (dsc.msg ? dsc.msg + ' · ' : '') + relTime(push.created_at)));
        } else {
          fillCommitFallback();
        }
        if ($('activity-updated')) {
          $('activity-updated').textContent = 'synced ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
      })
      .catch(function () {
        if (heat) heat.hidden = true;
        if (feed) { feed.textContent = ''; feed.appendChild(el('li', 'h-dim', 'GitHub is rate-limiting right now. Check back in a bit.')); }
        fillCommitFallback();
      });
  }

  /* ---------- Steam: now playing / recently played ----------
     Steam's public profile XML has no CORS headers, so it goes through a
     public CORS proxy (same approach as the TryHackMe stats). Needs the
     Steam profile + game details set to Public. Fails quietly. */
  (function () {
    var PROFILE = 'https://steamcommunity.com/id/Pranayesse/';
    var hero = $('live-game');
    var strip = $('steam-now');
    if (!hero && !strip) return;
    var key = 'pm-steam';

    function show(info) {
      var label, val, live = false;
      if (info && info.inGame) { label = 'Playing now on Steam'; val = info.inGame; live = true; }
      else if (info && info.recent) { label = 'Recently played on Steam'; val = info.recent + (info.hours ? ' · ' + info.hours + 'h past 2 weeks' : ''); }
      else return fallback();
      if (strip) {
        strip.classList.toggle('is-live', live);
        strip.querySelector('.h-now-label').textContent = label;
        strip.querySelector('.h-now-val').textContent = val;
      }
      if (hero) {
        hero.textContent = '';
        var a = el('a', null, info.inGame || info.recent);
        a.href = PROFILE; a.target = '_blank'; a.rel = 'noopener';
        hero.appendChild(a);
        hero.appendChild(el('small', null, live ? 'in game right now' : (info.hours ? info.hours + 'h in the past 2 weeks' : 'recently on Steam')));
      }
    }
    function fallback() {
      if (hero) {
        hero.textContent = '';
        var a = el('a', null, 'steamcommunity/Pranayesse');
        a.href = PROFILE; a.target = '_blank'; a.rel = 'noopener';
        hero.appendChild(a);
      }
    }
    function parse(xml) {
      var doc = new DOMParser().parseFromString(xml, 'text/xml');
      var q = function (sel) { var n = doc.querySelector(sel); return n ? n.textContent.trim() : ''; };
      if (!doc.querySelector('profile')) return null;
      return {
        inGame: q('onlineState') === 'in-game' ? (q('inGameInfo > gameName') || 'a game') : '',
        recent: q('mostPlayedGames > mostPlayedGame > gameName'),
        hours: q('mostPlayedGames > mostPlayedGame > hoursPlayed')
      };
    }

    try {
      var c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < 600000) { show(c.data); return; }
    } catch (e) { /* ignore */ }

    var target = PROFILE + '?xml=1';
    var proxies = [
      'https://api.allorigins.win/raw?url=' + encodeURIComponent(target),
      'https://corsproxy.io/?url=' + encodeURIComponent(target)
    ];
    (function attempt(i) {
      if (i >= proxies.length) return fallback();
      fetch(proxies[i]).then(function (r) { return r.ok ? r.text() : Promise.reject(); })
        .then(function (xml) {
          var info = parse(xml);
          if (!info) throw new Error('no profile');
          try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), data: info })); } catch (e) { /* quota */ }
          show(info);
        })
        .catch(function () { attempt(i + 1); });
    })(0);
  })();

  /* ---------- Copy email ---------- */
  var copyBtn = $('copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var addr = copyBtn.getAttribute('data-email');
      var done = function () {
        copyBtn.textContent = 'copied ✓';
        copyBtn.classList.add('done');
        setTimeout(function () { copyBtn.textContent = 'copy'; copyBtn.classList.remove('done'); }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(addr).then(done).catch(function () { window.location.href = 'mailto:' + addr; });
      } else {
        window.location.href = 'mailto:' + addr;
      }
    });
  }

  /* ---------- ` opens the terminal ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '`' || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    var fab = $('terminal-fab');
    if (fab) { e.preventDefault(); fab.click(); }
  });
})();

// A silent, pointer-driven preview. The whole card remains a normal link.
(function () {
  const canvas = document.getElementById('eye-preview');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const card = canvas.closest('a');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let x = 0, y = 0, tx = 0, ty = 0, frame = 0;
  const tau = 2 * Math.PI;

  function draw() {
    frame = 0;
    const theme = getComputedStyle(canvas);
    const color = key => theme.getPropertyValue('--' + key).trim();
    const green = color('accent'), blue = color('accent2'), ink = color('text');
    const step = reduce.matches ? 1 : 0.16;
    x += (tx - x) * step;
    y += (ty - y) * step;
    ctx.setTransform(2, 0, 0, 2, 600, 300);
    ctx.clearRect(-300, -150, 600, 300);
    function stroke(c, alpha, w) {
      ctx.strokeStyle = c;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    function circle(r) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
    }
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.16;
    for (let i = -288; i <= 288; i += 16)
      for (let j = -144; j <= 144; j += 16) ctx.fillRect(i, j, 1.5, 1.5);

    // Layer the two wave envelopes around a clear aperture.
    for (const side of [-1, 1]) {
      for (let k = 0; k < 18; k++) {
        ctx.beginPath();
        for (let i = -300; i <= 300; i += 2) {
          const a = Math.abs(i);
          const lid = Math.cos(Math.min(a / 164, 1) * Math.PI / 2);
          const wave = Math.sin(i / 30 + k * 0.17 + x * 2 + side * y);
          const offset = lid * (77 + k * 1.7) + (1 - lid) * (9 + k * 1.8) * wave;
          ctx.lineTo(i, side * offset + y * 12 * lid);
        }
        stroke(k < 9 ? green : blue, k === 0 ? 1 : 0.62 - k * 0.023, k ? 1 : 2.5);
      }
    }
    ctx.save();
    ctx.translate(x * 35, y * 13);
    circle(64);
    stroke(green, 0.8, 1.5);
    circle(60);
    stroke(blue, 0.45, 1);
    ctx.rotate(x * 0.55 + y * 0.3);
    for (let i = 0; i < 144; i++) {
      ctx.rotate(tau / 144);
      ctx.beginPath();
      ctx.moveTo(29 + 5 * Math.sin(i * 14), 0);
      ctx.lineTo(56 + 3 * Math.cos(i * 35), 0);
      stroke(i % 3 ? green : blue, 0.72 + 0.27 * Math.sin(i * 7), i % 6 ? 1.2 : 2.6);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(x * 35, y * 13);
    circle(23);
    stroke(green, 1, 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.translate(-6, -7);
    circle(4);
    ctx.fill();
    ctx.restore();
    if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function aim(a, b) {
    tx = Math.max(-1, Math.min(1, a));
    ty = Math.max(-1, Math.min(1, b));
    schedule();
  }
  function track(event) {
    const rect = canvas.getBoundingClientRect();
    aim(2 * (event.clientX - rect.left) / rect.width - 1,
        2 * (event.clientY - rect.top) / rect.height - 1);
  }
  card.addEventListener('pointermove', track);
  card.addEventListener('pointerdown', track);
  for (const event of ['pointerleave', 'pointercancel', 'blur'])
    card.addEventListener(event, () => aim(0, 0));
  card.addEventListener('focus', () => {
    if (card.matches(':focus-visible')) aim(0.6, -0.35);
  });
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme']
  });
  draw();
})();
