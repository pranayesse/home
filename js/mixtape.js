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

  const pass = one('.pass'), badge = one('.badge'), swing = one('.swing');
  const flip = one('.flip-pass'), uv = one('.uv'), info = one('#pass-info');
  const clamp = (n,limit) => Math.max(-limit,Math.min(n,limit));
  let angle = 4, speed = 0, frame, drag, moved = false, scanTimer;
  function paint() {
    swing.style.transform = 'rotate(' + angle + 'deg)';
  }
  function release() {
    cancelAnimationFrame(frame);
    if (reduce.matches) { angle = 4; paint(); return; }
    let last = performance.now();
    function step(now) {
      const dt = Math.min(.032,Math.max(0,(now-last)/1000));
      last = now;
      speed -= (74 * (angle-4) + 5.6 * speed) * dt;
      angle += speed * dt;
      if (Math.abs(angle-4) + Math.abs(speed) < .08) {
        angle = 4;
        speed = 0;
      } else frame = requestAnimationFrame(step);
      paint();
    }
    frame = requestAnimationFrame(step);
  }
  badge.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame);
    moved = false;
    speed = 0;
    drag = {id:e.pointerId, x:e.clientX, start:angle, t:e.timeStamp,
      radius:Math.max(90,e.clientY-swing.getBoundingClientRect().top)};
    badge.setPointerCapture(e.pointerId);
  };
  badge.onpointermove = e => {
    if (!e.isPrimary) return;
    if (drag) {
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true;
      const next = clamp(drag.start - Math.atan2(dx,drag.radius)*180/Math.PI,innerWidth < 500 ? 14 : 33);
      speed = clamp((next-angle)*1000/Math.max(12,e.timeStamp-drag.t),120);
      angle = next;
      drag.t = e.timeStamp;
      paint();
      return;
    }
    const rect = badge.getBoundingClientRect();
    const x = (e.clientX-rect.left)/rect.width, y = (e.clientY-rect.top)/rect.height;
    pass.style.setProperty('--beam', x*100+'% '+y*100+'%');
    if (reduce.matches) return;
    pass.style.setProperty('--shine', x*100+'%');
    pass.style.setProperty('--hue', (x+y)*180+'deg');
    if (!e.buttons) pass.style.setProperty('--lean', (x-.5)*9+'deg');
  };
  badge.onpointerleave = () => pass.style.setProperty('--lean','0deg');
  badge.onpointerup = badge.onpointercancel = badge.onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return;
    if (e.timeStamp-drag.t > 75) speed = 0;
    drag = null;
    release();
  };
  function resetPass() {
    clearTimeout(scanTimer);
    pass.classList.remove('scanning','granted');
    info.textContent = pass.classList.contains('lit') ?
      (pass.classList.contains('flipped') ? 'Check the domain' : 'Verify the source') :
      'Drag to swing · Tap to scan';
  }
  badge.onclick = e => {
    if (moved && e.detail) { moved = false; return; }
    if (pass.classList.contains('scanning')) return;
    resetPass();
    pass.classList.add('scanning');
    info.textContent = 'Scanning demo pass…';
    scanTimer = setTimeout(() => {
      pass.classList.remove('scanning');
      pass.classList.add('granted');
      info.textContent = '✓ ACCESS GRANTED';
      scanTimer = setTimeout(resetPass,2200);
    },reduce.matches ? 50 : 750);
  };
  flip.onclick = () => {
    const back = pass.classList.toggle('flipped');
    flip.setAttribute('aria-pressed',String(back));
    one('.badge-side.face').inert = back;
    one('.badge-side.reverse').inert = !back;
    badge.setAttribute("aria-describedby", back ? "badge-notice pass-info" : "pass-info");
    resetPass();
  };
  uv.onclick = () => {
    uv.setAttribute('aria-pressed',String(pass.classList.toggle('lit')));
    resetPass();
  };
  pass.hidden = false;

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
