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

  function render() {
    const now = Date.now();
    const checked = Date.parse(current.checked);
    const age = now - checked;
    const recent = age >= -minute && age < 30*minute;
    if (clock) clock.textContent = time.format(now);
    if (fresh) fresh.textContent = recent ? 'Checked ' + time.format(checked) + ' IST' : 'Check for updates';
    for (const label of document.querySelectorAll('[data-current]')) {
      const key = label.dataset.current;
      let value = current[key];
      if (key === 'github') {
        value = Number.isSafeInteger(value) && age < 24*60*minute ?
          value.toLocaleString('en-IN') + ' contributions in the last year' : null;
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
