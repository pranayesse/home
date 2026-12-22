(() => {
  const one = selector => document.querySelector(selector);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep a single focus target outside the rotating faces.
  function bindFlip(handle, rotor, onFlip) {
    let back = false, drag, suppress = false;
    function settle(next) {
      back = next;
      rotor.style.removeProperty('transition');
      rotor.style.transform = 'rotateY(' + (back ? 180 : 0) + 'deg)';
      onFlip(back);
    }
    handle.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      suppress = false;
      drag = {id:e.pointerId, x:e.clientX, width:rotor.offsetWidth};
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) < 6 && !suppress) return;
      suppress = true;
      drag.far = Math.abs(dx) > drag.width * .17;
      if (reduce.matches) return;
      const angle = Math.min(175, Math.abs(dx) / drag.width * 255);
      rotor.style.transition = 'none';
      rotor.style.transform = 'rotateY(' + (back ? 180-angle : angle) + 'deg)';
    };
    handle.onlostpointercapture = handle.onpointercancel = e => {
      if (drag?.id !== e.pointerId) return;
      drag = null;
      settle(back);
    };
    handle.onpointerup = e => {
      if (drag?.id !== e.pointerId) return;
      const far = drag.far;
      drag = null;
      if (suppress) settle(far ? !back : back);
    };
    handle.onclick = e => {
      if (!suppress || !e.detail) settle(!back);
      suppress = false;
    };
    settle(false);
  }

  const clock = one('.timepiece');
  const zones = [...clock.querySelectorAll('button')];
  const digits = clock.querySelectorAll('.dial span');
  const formats = ['Asia/Kolkata', 'UTC'].map(timeZone =>
    new Intl.DateTimeFormat('en-GB', {timeZone, hour:'2-digit', minute:'2-digit'}));
  let zone = 0, timer;
  function showTime() {
    clearTimeout(timer);
    const now = new Date();
    const value = formats[zone].format(now);
    const reading = clock.querySelector('time');
    reading.dateTime = now.toISOString();
    reading.textContent = value + ' ' + zones[zone].textContent;
    value.split(':').forEach((n,i) => {
      const digit = digits[i];
      if (digit.textContent === n) return;
      digit.textContent = n;
      if (!clock.hidden && !reduce.matches) {
        digit.animate([{transform:'rotateX(-80deg)',opacity:.4},{transform:'rotateX(0)',opacity:1}],
          {duration:310,easing:'ease-out'});
      }
    });
    timer = setTimeout(showTime, 60000 - Date.now() % 60000);
  }
  zones.forEach((button,i) => button.onclick = () => {
    zone = i;
    zones.forEach((item,j) => item.setAttribute('aria-pressed', String(j === zone)));
    showTime();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer);
    else showTime();
  });
  showTime();
  clock.hidden = false;

  const notes = [
    ['Perception Lab','Try a different perspective','Choose a study, then move the intensity slider. Watch how the same scene changes as you adjust it. Try combining two perspectives with Mix +.'],
    ['Corpus Vivens','Read the engraving','Look at the heart, lungs and legs. Each tells a different part of the day’s story through resting pulse, breathing rate and walking distance.']
  ];
  document.querySelectorAll('#gh-repos > .h-card').forEach((front, i) => {
    if (!notes[i]) return;
    const [name, title, text] = notes[i];
    const box = document.createElement('div');
    box.className = 'folio';
    box.innerHTML = '<div class="rotor"><div class="reverse notes-back"><small></small><h3></h3><p></p><a></a></div></div><button type="button"></button>';
    const panel = box.firstChild, reverse = panel.firstChild, button = box.lastChild;
    reverse.querySelector('small').textContent = '0' + (i+1) + ' / ' + name;
    reverse.querySelector('h3').textContent = title;
    reverse.querySelector('p').textContent = text;
    const visit = reverse.querySelector('a');
    visit.href = (front.matches('a') ? front : front.querySelector('a')).href;
    visit.textContent = 'Open ' + name + ' ↗';
    visit.target = '_blank';
    visit.rel = 'noopener';
    front.replaceWith(box);
    panel.prepend(front);
    bindFlip(button, panel, back => {
      front.inert = back;
      reverse.inert = !back;
      button.textContent = back ? '↶ Back to project' : '↻ Flip for notes';
      button.title = 'Drag sideways or click to flip';
      button.setAttribute('aria-label', name + ' · ' + button.textContent.slice(2));
    });
  });

  one('#refresh').addEventListener('click', () => {
    if (reduce.matches) return;
    document.querySelectorAll('.feed > :not([hidden]) b').forEach((row, i) => {
      row.animate([{transform:'rotateX(0)'},{transform:'rotateX(-90deg)',offset:.49},
        {transform:'rotateX(90deg)',offset:.51},{transform:'rotateX(0)'}],
        {duration:360,delay:i*65});
    });
  });
  const copy = one('#copy-email');
  new MutationObserver(() => {
    one('.h-contact').classList.toggle('stamped', copy.textContent === 'Copied');
  }).observe(copy,{childList:true});
})();
