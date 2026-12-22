const get = id => document.getElementById(id);
const shelves = get('shelves');
const reader = get('reader');
const search = get('search');
const refresh = get('refresh');
const categories = new Map([
  [0, 'All'], [2, 'Reading'], [3, 'Finished'], [1, 'Want to read'], [4, 'Paused'], [5, 'Unfinished']
]);
const cloth = ['#446259', '#99412e', '#8c6c42', '#344d69', '#624050'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let collection = [];
let visible = [];
let selected = 0;
let filter = 0;
let lastFetch = 0;
let checked = 0;
let deferred;
let opening;

function progress(book) {
  if (book.status === 3) return 1;
  if (![2,4,5].includes(book.status)) return null;
  if (book.page != null && book.pages > 0) return Math.min(1, Math.max(0, book.page / book.pages));
  if (book.progress == null || book.progress < 0 || book.progress > 1) return null;
  return book.progress;
}

function shortTitle(book) {
  return book.title.split(': ')[0];
}

function makeVolume(book, index) {
  const item = get('volume').content.firstElementChild.cloneNode(true);
  const name = shortTitle(book);
  const author = book.authors?.join(', ');
  const label = [name, author, categories.get(book.status)].filter(Boolean).join(' · ');
  item.title = label;
  item.setAttribute('aria-label', label);
  item.dataset.slug = book.slug;
  item.querySelector('.book-caption').textContent = name;
  item.querySelector('.cloth-title').textContent = name;
  const seed = Array.from(book.slug).reduce((n, char) => n + char.charCodeAt(0), 0);
  const binding = item.querySelector('.binding');
  binding.style.setProperty('--cloth', cloth[seed % cloth.length]);
  binding.style.setProperty('--depth', Math.min(14, 2.5 + (book.pages || 200) / 63) + '%');
  binding.style.setProperty('--height', (93 + seed % 8) + '%');
  binding.classList.toggle('worn', book.status === 3);
  const ribbon = item.querySelector('.ribbon');
  if (book.status === 2 || book.status === 4) {
    const fraction = progress(book);
    ribbon.style.left = fraction == null ? '74%' : (14 + 68 * fraction) + '%';
  } else {
    ribbon.remove();
  }
  if (book.cover) {
    const image = new Image();
    image.alt = '';
    image.loading = index < 8 ? 'eager' : 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.draggable = false;
    binding.querySelector('.jacket').append(image);
    image.src = book.cover;
  }
  item.onclick = () => showBook(index);
  return item;
}

function showBook(index) {
  const firstOpen = !reader.open;
  selected = (index + visible.length) % visible.length;
  const book = visible[selected];
  const item = shelves.querySelectorAll('.volume')[selected];
  const cover = item.querySelector('.jacket');
  const origin = cover.getBoundingClientRect();
  const lid = get('lid');
  const colour = item.querySelector('.binding').style.getPropertyValue('--cloth');
  reader.style.setProperty('--cloth', colour);
  get('portrait').replaceChildren(cover.cloneNode(true));
  lid.replaceChildren(cover.cloneNode(true));
  for (const image of reader.querySelectorAll('img')) image.loading = 'eager';
  get('book-title').textContent = book.title;
  get('byline').textContent = book.authors?.join(', ') || '';
  get('status').textContent = categories.get(book.status);
  const fraction = progress(book);
  get('place').hidden = fraction == null || book.status === 3;
  get('place').value = fraction || 0;
  const rating = book.rating ? 'My rating · ' + book.rating + ' / 5' : '';
  let position = '';
  if (fraction != null && book.status !== 3) {
    position = book.page != null && book.pages && book.page <= book.pages ?
      'Page ' + book.page + ' of ' + book.pages : Math.round(fraction * 100) + '% read';
  }
  get('position').textContent = [position,rating].filter(Boolean).join(' · ');
  get('details').textContent = [book.year, book.pages && book.pages + ' pages'].filter(Boolean).join(' · ');
  const summary = (book.summary || '').replace(/\*\*?/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'");
  get('synopsis').textContent = summary.length > 550 ?
    summary.slice(0,550).replace(/\s+\S*$/, '') + '…' : summary;
  get('source').href = 'https://hardcover.app/books/' + encodeURIComponent(book.slug);
  get('previous').hidden = get('next').hidden = visible.length === 1;
  if (firstOpen) reader.showModal();
  reader.scrollTop = 0;
  reader.querySelector('.paper').scrollTop = 0;
  opening?.cancel();
  if (reducedMotion.matches) return;
  const target = lid.getBoundingClientRect();
  const dx = origin.left - target.left;
  const dy = origin.top - target.top;
  const lift = firstOpen && origin.bottom > 0 && origin.top < innerHeight;
  const start = 'translate(' + dx + 'px,' + (dy + (origin.height - target.height) / 2) + 'px) scale(' +
    origin.width / target.width + ',' + origin.height / target.height + ')';
  if (lift) {
    // Let the cover leave its shelf before the pages unfold underneath.
    for (const leaf of reader.querySelectorAll('.leaf')) {
      leaf.animate([{opacity:0}, {opacity:0,offset:.3}, {opacity:1}], {duration:600});
    }
  }
  opening = lid.animate([
    {transform:lift ? start : 'rotateY(0deg)', opacity:1},
    {transform:'rotateY(0deg)', offset:lift ? .36 : .04, opacity:1},
    {transform:'rotateY(-86deg)', offset:.75, opacity:1},
    {transform:'rotateY(-173deg)', opacity:0}
  ], {duration:lift ? 890 : 560, easing:'ease-in-out'});
}

function drawShelf() {
  const query = search.value.trim().toLocaleLowerCase();
  visible = collection.filter(book => (!filter || book.status === filter) &&
    [book.title, ...(book.authors || [])].join(' ').toLocaleLowerCase().includes(query));
  const focus = document.activeElement?.dataset.slug;
  const columns = Number(getComputedStyle(shelves).getPropertyValue('--columns'));
  shelves.replaceChildren();
  let row;
  visible.forEach((book, index) => {
    if (index % columns === 0) {
      row = document.createElement('div');
      row.className = 'plank';
      shelves.append(row);
    }
    const volume = makeVolume(book, index);
    row.append(volume);
    if (book.slug === focus) volume.focus({preventScroll:true});
  });
  get('notice').textContent = visible.length ? '' : collection.length ? 'No matching books.' : 'No public books yet.';
}

function render(data) {
  deferred = null;
  checked = Date.parse(data.checked);
  const order = [...categories.keys()];
  collection = data.books.sort((a,b) => order.indexOf(a.status) - order.indexOf(b.status));
  const filters = get('filters');
  const previous = document.activeElement?.dataset.filter;
  filters.replaceChildren();
  if (!collection.some(book => book.status === filter)) filter = 0;
  for (const [id, name] of categories) {
    const count = id ? collection.filter(book => book.status === id).length : collection.length;
    if (!count) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.filter = id;
    button.setAttribute('aria-pressed', id === filter);
    button.textContent = name + ' ';
    const total = document.createElement('span');
    total.textContent = count;
    button.append(total);
    button.onclick = () => {
      filter = id;
      for (const tab of filters.children) tab.setAttribute('aria-pressed', tab === button);
      drawShelf();
    };
    filters.append(button);
    if (String(id) === previous) button.focus({preventScroll:true});
  }
  search.hidden = !collection.length;
  drawShelf();
  updateTime();
}

function updateTime() {
  if (!checked) return;
  const minutes = Math.max(0, Math.floor((Date.now() - checked) / 60000));
  refresh.textContent = minutes === 0 ? 'Checked just now' : 'Checked ' +
    (minutes < 60 ? minutes + ' min' : Math.floor(minutes / 60) + ' h') + ' ago';
}

async function update() {
  if (document.hidden || refresh.disabled) return;
  refresh.disabled = true;
  lastFetch = Date.now();
  try {
    const response = await fetch('books.json', {cache:'no-store', signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error('Missing shelf');
    const data = await response.json();
    if (!Array.isArray(data.books)) throw Error('Invalid shelf');
    if (reader.open) deferred = data;
    else render(data);
  } catch {
    get('notice').textContent = 'The shelf update is unavailable. Try refreshing in a moment.';
    refresh.textContent = 'Retry';
  } finally {
    refresh.disabled = false;
  }
}

document.addEventListener('error', event => {
  if (event.target.matches?.('.jacket img')) event.target.remove();
}, true);
get('previous').onclick = () => showBook(selected - 1);
get('next').onclick = () => showBook(selected + 1);
get('return').onclick = () => reader.close();
reader.onclick = event => {
  if (event.target === reader) reader.close();
};
reader.onkeydown = event => {
  if (event.key === 'ArrowLeft') showBook(selected - 1);
  if (event.key === 'ArrowRight') showBook(selected + 1);
};
reader.onclose = () => {
  if (deferred) render(deferred);
};
search.oninput = drawShelf;
refresh.onclick = update;
for (const breakpoint of ['(max-width: 820px)', '(max-width: 580px)']) {
  matchMedia(breakpoint).onchange = () => { if (collection.length) drawShelf(); };
}
function tick() {
  if (document.hidden) return;
  if (Date.now() - lastFetch >= 900000) update();
  else if (refresh.textContent !== 'Retry') updateTime();
}
document.addEventListener('visibilitychange', tick);
setInterval(tick, 60000);
tick();
