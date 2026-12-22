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

  const sun = document.querySelector('.place .sun');
  function ago(ms) {
    const minutes = Math.floor(ms/minute);
    if (minutes < 1) return 'just now';
    const [n,unit] = minutes < 60 ? [minutes,'minute'] :
      minutes < 1440 ? [Math.floor(minutes/60),'hour'] : [Math.floor(minutes/1440),'day'];
    return n + ' ' + unit + (n === 1 ? '' : 's') + ' ago';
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
    const rich = panel.hasAttribute('data-game-shelf');
    if (rich && !current.games?.length && !current.library && !current.exophase) {
      add(panel,'p','Activity is currently unavailable. Recent games are listed on the Steam profile.');
      return;
    }
    const stats = current.exophase;
    if (stats) {
      add(panel,rich ? 'h2' : 'h3','Exophase · All platforms');
      const list = add(panel,'dl');
      for (const [key,label] of Object.entries({games:'Games',hours:'Hours',earned:'Trophies & achievements',completed:'Completed games'})) {
        const cell = add(list,'div');
        add(cell,'dt',label);
        add(cell,'dd',stats[key].toLocaleString('en-IN'));
      }
    }
    if (current.games?.length) {
      add(panel,rich ? 'h2' : 'h3','Steam · Recently played');
      const shelf = rich ? add(panel,'div') : panel;
      if (rich) shelf.className = 'game-shelf';
      for (const [index,game] of current.games.entries()) {
        const card = add(shelf,'article');
        let row = card;
        let title = card;
        if (rich) {
          card.className = index === 0 ? 'game-card game-feature' : 'game-card';
          const image = add(card,'img');
          image.className = 'game-cover';
          image.alt = '';
          image.width = 460;
          image.height = 215;
          image.loading = index === 0 ? 'eager' : 'lazy';
          image.referrerPolicy = 'no-referrer';
          image.addEventListener('error',()=>image.remove(),{once:true});
          image.src = game.image || 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+game.app+'/header.jpg';
          row = add(card,'div');
          row.className = 'game-card-body';
          if (index === 0) add(row,'span','Latest played').className = 'game-feature-label';
          title = add(row,'h3');
        }
        add(title,'a',game.name).href = (rich ? 'https://store.steampowered.com/app/' : 'https://steamcommunity.com/app/')+game.app;
        if (rich) {
          const details = [game.genres?.join(', '),game.developer,game.release].filter(Boolean);
          if (details.length) add(row,'small',details.join(' · '));
          if (game.description) add(row,'p',game.description);
        }
        const info = [];
        if (game.hours) info.push(game.hours+' hrs on record');
        if (game.total) info.push(game.earned+' / '+game.total+' achievements');
        if (info.length) add(row,'small',info.join(' · ')).classList.toggle('game-card-playtime',rich);
        if (game.total) {
          const bar = add(row,'progress');
          bar.max = game.total;
          bar.value = game.earned;
          bar.setAttribute('aria-label',game.name+' achievements');
        }
        if (rich && index === 0) {
          const store = add(row,'a','View on Steam ↗');
          store.className = 'game-store-link';
          store.href = 'https://store.steampowered.com/app/'+game.app;
          store.setAttribute('aria-label','View '+game.name+' on Steam');
        }
      }
    }
    if (rich && current.library) {
      add(panel,'h2','Steam library');
      const {played,hours,top} = current.library;
      const stats = add(panel,'dl');
      for (const [label,value] of [['Games played',played],['Hours on record',hours]]) {
        const cell = add(stats,'div');
        add(cell,'dt',label);
        add(cell,'dd',value.toLocaleString('en-IN'));
      }
      if (top?.length) {
        add(panel,'h2','Most played');
        const list = add(panel,'ol');
        list.className = 'game-library';
        for (const game of top) {
          const item = add(list,'li');
          add(item,'a',game.name).href = 'https://steamcommunity.com/app/'+game.app;
          add(item,'small',game.hours.toLocaleString('en-IN')+' hrs');
          const meter = add(item,'meter');
          meter.max = top[0].hours || 1;
          meter.value = game.hours;
          meter.setAttribute('aria-label',game.name+' playtime in hours');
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
