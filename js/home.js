(() => {
  const minute = 60000;
  const zone = {timeZone:'Asia/Kolkata'};
  const day = new Intl.DateTimeFormat('sv-SE', zone);
  const time = new Intl.DateTimeFormat('en-GB', {...zone,hour:'2-digit',minute:'2-digit'});
  const clock = document.getElementById('clock');
  const refresh = document.getElementById('refresh');
  const fresh = document.getElementById('fresh');
  let current = {};
  let lastAttempt = 0;
  let busy = false;

  const commits = document.getElementById('commits');
  const sun = document.querySelector('.place .sun');
  function ago(ms) {
    const minutes = Math.floor(ms/minute);
    if (minutes < 1) return 'just now';
    const [n,unit] = minutes < 60 ? [minutes,'minute'] :
      minutes < 1440 ? [Math.floor(minutes/60),'hour'] : [Math.floor(minutes/1440),'day'];
    return n + ' ' + unit + (n === 1 ? '' : 's') + ' ago';
  }

  function renderCommits(now) {
    if (!commits) return;
    const rows = (current.commits || []).slice(0,3);
    const list = commits.querySelector('ol');
    commits.hidden = !rows.length;
    const signature = JSON.stringify(rows);
    if (list.dataset.signature !== signature) {
      list.replaceChildren();
      list.dataset.signature = signature;
      for (const {repo,sha,subject,at} of rows) {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = 'https://github.com/pranayesse/' + encodeURIComponent(repo) + '/commit/' + encodeURIComponent(sha);
        const meta = document.createElement('small');
        const date = document.createElement('time');
        date.dateTime = at;
        date.title = new Date(at).toLocaleString();
        meta.append(repo + ' · ',date);
        link.append(meta,subject);
        li.append(link);
        list.append(li);
      }
    }
    for (const date of list.querySelectorAll('time')) date.textContent = ago(now-Date.parse(date.dateTime));
  }

  function gaming(now,recent,age) {
    const {steam,steamOnline,lastGame,onlineAt} = current;
    if (steam) return recent ? 'Playing now · ' + steam : 'Seen playing ' + steam + ' · ' + ago(age);
    const parts = [];
    if (steamOnline && recent) parts.push('Online');
    if (lastGame) parts.push('Last played · ' + lastGame.name + ' · ' +
      (lastGame.at ? ago(now-Date.parse(lastGame.at)) : lastGame.played));
    if (onlineAt) parts.push('Last online ' + ago(now-Date.parse(onlineAt)));
    return parts.join(' · ');
  }

  function renderGames() {
    const panel = document.querySelector('[data-games]');
    if (!panel || panel.dataset.snapshot === current.checked) return;
    panel.dataset.snapshot = current.checked;
    panel.replaceChildren();
    function add(parent,tag,text) {
      const node = document.createElement(tag);
      if (text != null) node.textContent = text;
      parent.append(node);
      return node;
    }
    const stats = current.exophase;
    if (stats) {
      add(panel,'h3','Exophase · All platforms');
      const list = add(panel,'dl');
      for (const [key,label] of Object.entries({games:'Games',hours:'Hours',earned:'Trophies & achievements',completed:'Completed games'})) {
        const cell = add(list,'div');
        add(cell,'dt',label);
        add(cell,'dd',stats[key].toLocaleString('en-IN'));
      }
    }
    if (current.games?.length) {
      add(panel,'h3','Steam · Recently played');
      for (const game of current.games) {
        const row = add(panel,'article');
        add(row,'a',game.name).href = 'https://steamcommunity.com/app/'+game.app;
        const info = [];
        if (game.hours) info.push(game.hours+' hrs on record');
        if (game.total) info.push(game.earned+' / '+game.total+' achievements');
        if (info.length) add(row,'small',info.join(' · '));
        if (game.total) {
          const bar = add(row,'progress');
          bar.max = game.total;
          bar.value = game.earned;
          bar.setAttribute('aria-label',game.name+' achievements');
        }
      }
    }
  }

  function render() {
    const now = Date.now();
    const checked = Date.parse(current.checked);
    const age = now - checked;
    const recent = age >= -minute && age < 30*minute;
    if (clock) clock.textContent = time.format(now);
    if (sun) {
      const hour = Number(time.format(now).slice(0,2));
      sun.classList.toggle('night',hour < 6 || hour >= 18);
    }
    if (fresh) fresh.textContent = Number.isFinite(age) ? 'Checked ' + ago(age) : 'Check for updates';
    renderCommits(now);
    renderGames();
    for (const label of document.querySelectorAll('[data-current]')) {
      const key = label.dataset.current;
      let value = current[key];
      if (key === 'github') {
        value = Number.isSafeInteger(value) && age < 24*60*minute ?
          value.toLocaleString('en-IN') + ' contributions in the last year' : null;
      } else if (key === 'steam') {
        value = gaming(now,recent,age);
        label.classList.toggle('playing',Boolean(recent && current.steam));
      } else if (!recent) value = null;
      else if (key === 'walk') {
        value = typeof value === 'boolean' && day.format(now) === day.format(checked)
          ? (value ? 'Daily goal reached ✓' : 'Goal in progress · time for a walk?') : null;
      } else if (typeof value !== 'string') value = null;
      label.textContent = value || label.dataset.default || '';
      label.parentElement.hidden = !label.textContent;
      if (key === 'movie' && label.closest('details')) label.closest('details').hidden = !value;
    }
  }

  async function update() {
    if (busy || document.hidden) return;
    lastAttempt = Date.now();
    busy = true;
    if (refresh) refresh.disabled = true;
    try {
      const res = await fetch('current.json', {cache:'no-store',signal:AbortSignal.timeout(8000)});
      if (!res.ok) throw Error('No snapshot');
      current = await res.json();
      render();
    } catch {
      render();
      if (fresh) fresh.textContent = 'Update unavailable · retry';
    } finally {
      busy = false;
      if (refresh) refresh.disabled = false;
    }
  }
  function tick() {
    if (document.hidden) return;
    render();
    if (Date.now()-lastAttempt >= 15*minute) update();
  }
  tick();
  setInterval(tick,minute);
  document.addEventListener('visibilitychange',tick);
  if (refresh) refresh.onclick = update;

  const note = document.getElementById(location.hash.slice(1));
  if (note?.tagName === 'DETAILS') note.open = true;
  const copy = document.getElementById('copy-email');
  if (copy) copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.email);
      copy.textContent = 'Copied';
      setTimeout(() => copy.textContent = 'Copy',1800);
    } catch { location.href = 'mailto:' + copy.dataset.email; }
  };
})();
