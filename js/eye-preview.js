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
