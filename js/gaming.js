const byId = id => document.getElementById(id);
const shelf = byId('shelf');
const viewer = byId('viewer');
const object = byId('object');
const stage = viewer.querySelector('.stage');
const display = viewer.querySelector('.display');
const refresh = byId('refresh');
const number = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 1});
const colours = ['#d5d2c6','#8875cc','#e96238','#57a69d','#e5af4d','#6995d4','#cd748e'];
let games = [];
let selected = 0;
let checked = 0;
let lastRequest = 0;
let pending;

function hours(game) {
  if (game.hours == null || game.hours === '') return null;
  const value = Number(String(game.hours).replaceAll(',', ''));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function playtime(game) {
  const value = hours(game);
  return value === null ? 'Playtime unavailable' : number.format(value) + ' h';
}

function buildCartridge(game) {
  const cart = byId('cartridge').content.firstElementChild.cloneNode(true);
  const colourIndex = Number(game.app) % colours.length;
  cart.style.setProperty('--plastic', colours[colourIndex]);
  const wear = Math.min(10, Math.log2(1 + (hours(game) ?? 0)) * 1.2);
  cart.style.setProperty('--wear', wear + 'cqw');
  cart.style.setProperty('--scuff', (wear * 2.6) + '%');
  cart.querySelector('.cover span').textContent = game.name;
  const image = cart.querySelector('img');
  image.loading = 'lazy';
  image.onerror = () => image.remove();
  image.src = game.image || 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/' + game.app + '/header.jpg';
  cart.querySelector('.print b').textContent = 'STEAM / ' + game.app;
  cart.querySelector('.plate strong').textContent = game.name;
  cart.querySelector('.plate span').textContent = playtime(game);
  cart.querySelector('.plate small').textContent = game.genres?.join(' · ') || 'STEAM / ' + game.app;
  return cart;
}

function setLoaded(loaded) {
  stage.classList.toggle('loaded', loaded);
  object.disabled = loaded;
  byId('flip').disabled = loaded;
  object.setAttribute('aria-pressed', String(object.classList.contains('flipped')));
  byId('load').textContent = loaded ? 'Eject' : 'Insert';
  display.replaceChildren();
  if (!loaded) {
    display.textContent = 'INSERT CARTRIDGE';
    return;
  }
  const game = games[selected];
  const lines = ['PLAYTIME  ' + playtime(game)];
  if (game.total) lines.push('ACHIEVEMENTS  ' + game.earned + ' / ' + game.total);
  if (game.release) lines.push('RELEASED  ' + game.release);
  for (const line of lines) {
    const row = document.createElement('span');
    row.textContent = line;
    display.append(row);
  }
}

function inspect(index) {
  selected = (index + games.length) % games.length;
  const game = games[selected];
  object.replaceChildren(buildCartridge(game));
  object.classList.remove('flipped');
  byId('game-name').textContent = game.name;
  byId('meta').textContent = [game.genres?.join(', '), game.developer, game.release].filter(Boolean).join(' · ');
  byId('description').textContent = game.description || '';
  byId('store-link').href = 'https://store.steampowered.com/app/' + game.app + '/';
  byId('prev').hidden = byId('next').hidden = games.length < 2;
  setLoaded(false);
  if (!viewer.open) viewer.showModal();
  viewer.scrollTop = 0;
}

byId('close').onclick = () => viewer.close();
byId('prev').onclick = () => inspect(selected - 1);
byId('next').onclick = () => inspect(selected + 1);
byId('load').onclick = () => setLoaded(!stage.classList.contains('loaded'));
function flip() {
  object.setAttribute('aria-pressed', String(object.classList.toggle('flipped')));
}
byId('flip').onclick = flip;
viewer.onkeydown = event => {
  if (event.key === 'ArrowLeft') inspect(selected - 1);
  if (event.key === 'ArrowRight') inspect(selected + 1);
};
viewer.onclick = event => {
  if (event.target === viewer) viewer.close();
};
viewer.onclose = () => {
  if (pending) render(pending);
};

// A sideways drag turns the shell. Pulling down seats it in the slot.
let drag;
let dragged = false;
object.onpointerdown = event => {
  if (event.button !== 0 || !event.isPrimary || object.disabled) return;
  object.setPointerCapture(event.pointerId);
  drag = {x:event.clientX, y:event.clientY, axis:null};
  dragged = false;
};
object.onpointermove = event => {
  if (!drag || !event.isPrimary) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.axis) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
    drag.axis = dy > Math.abs(dx) ? 'insert' : 'turn';
    dragged = true;
    object.classList.add('dragging');
  }
  if (drag.axis === 'insert') {
    object.style.transform = 'translateY(' + Math.min(object.clientHeight * .49,Math.max(0,dy)) + 'px)';
  } else {
    const start = object.classList.contains('flipped') ? 180 : 0;
    const turn = Math.max(-180, Math.min(180, 220 * dx / object.clientWidth));
    object.style.setProperty('--turn', start + turn + 'deg');
  }
};
function release(event) {
  if (!drag || !event.isPrimary) return;
  if (event.type === 'pointerup') {
    if (drag.axis === 'insert' && event.clientY - drag.y > object.clientHeight * .22) setLoaded(true);
    if (drag.axis === 'turn' && Math.abs(event.clientX - drag.x) > object.clientWidth * .3) flip();
  }
  drag = null;
  object.classList.remove('dragging');
  object.style.removeProperty('--turn');
  object.style.removeProperty('transform');
}
object.onpointerup = object.onpointercancel = object.onlostpointercapture = release;
object.onclick = event => {
  if (!dragged || event.detail === 0) flip();
};

function render(data) {
  pending = null;
  checked = Date.parse(data.checked);
  const unique = new Map();
  const entries = [...(data.games || []), ...(data.library?.top || []), ...(data.archive || [])];
  for (const game of entries) {
    if (game.name && /^\d+$/.test(game.app) && !unique.has(String(game.app))) {
      unique.set(String(game.app), game);
    }
  }
  games = [...unique.values()];
  const active = data.steam && Date.now() - checked < 30 * 60000;
  const last = data.steam || data.lastGame?.name || data.games?.[0]?.name;
  byId('activity').textContent = last ? (active ? 'Playing now · ' : 'Last played · ') + last : 'Steam';
  const total = games.reduce((sum, game) => sum + hours(game), 0);
  byId('totals').textContent = games.length ? games.length + (games.length === 1 ? ' game' : ' games') +
    (games.every(game => hours(game) !== null) ? ' / ' + number.format(total) + ' h on this shelf' : '') : '';
  const stats = [];
  if (data.library) stats.push('Steam · ' + number.format(data.library.played) + ' games played · ' + number.format(data.library.hours) + ' h');
  if (data.exophase) {
    const {games, hours, earned, completed} = data.exophase;
    stats.push('Exophase · ' + number.format(games) + ' games · ' + number.format(hours) + ' h · ' +
      number.format(earned) + ' trophies and achievements · ' + number.format(completed) + ' completed');
  }
  byId('stats').textContent = stats.join('  /  ');
  byId('notice').textContent = games.length ? '' : 'No games in this Steam update. Check back later or visit my profile.';
  const focused = document.activeElement?.dataset.app;
  shelf.replaceChildren();
  games.forEach((game,index) => {
    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'pick';
    pick.dataset.app = game.app;
    pick.onclick = () => inspect(index);
    const caption = document.createElement('span');
    caption.className = 'caption';
    const name = document.createElement('strong');
    name.textContent = game.name;
    const time = document.createElement('small');
    time.textContent = playtime(game);
    caption.append(name,time);
    pick.append(buildCartridge(game),caption);
    shelf.append(pick);
    if (pick.dataset.app === focused) pick.focus({preventScroll:true});
  });
  updateTime();
}

function updateTime() {
  if (!checked) return;
  const minutes = Math.max(0, Math.floor((Date.now() - checked) / 60000));
  refresh.textContent = minutes < 1 ? 'Checked just now' : 'Checked ' + (minutes < 60 ?
    minutes + ' min' : Math.floor(minutes / 60) + ' h') + ' ago';
}

async function update() {
  if (document.hidden || refresh.disabled) return;
  refresh.disabled = true;
  lastRequest = Date.now();
  try {
    const response = await fetch('current.json', {cache:'no-store',signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error('Update failed');
    const data = await response.json();
    if (viewer.open) pending = data;
    else render(data);
  } catch {
    if (!games.length) byId('activity').textContent = 'Steam unavailable';
    byId('notice').textContent = 'Could not refresh Steam activity. Try again or visit my Steam profile.';
    refresh.textContent = 'Retry';
  } finally {
    refresh.disabled = false;
  }
}
refresh.onclick = update;
function tick() {
  if (document.hidden) return;
  if (Date.now() - lastRequest >= 15 * 60000) update();
  else if (!byId('notice').textContent) updateTime();
}
document.addEventListener('visibilitychange', tick);
setInterval(tick, 60000);
tick();
