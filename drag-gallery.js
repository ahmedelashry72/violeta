// VIOLETA SPACE: "Selected designs" drag gallery.
// Touch uses the browser's own swipe. This file adds mouse dragging, arrows, keyboard
// and the gentle movement of each photo inside its frame. No outside library.
(() => {
  const strip = document.getElementById('projectStrip');
  const nav = document.getElementById('projectNav');
  if (!strip || !nav) return;

  const cards = [...strip.querySelectorAll('.project-shot')];
  const photos = cards.map(card => card.querySelector('img'));
  const bar = nav.querySelector('.project-progress i');
  const buttons = [...nav.querySelectorAll('button')];
  const root = document.documentElement;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SHIFT = 14 / 128 * 100; // spare photo width on each side, as % of the photo

  // Work with "distance from the start" so Arabic (right to left) and English share one path.
  const sign = () => (getComputedStyle(strip).direction === 'rtl' ? -1 : 1);
  let max = 0, stops = [], centers = [], view = 0, cardWidth = 0, dir = -1;
  const position = () => strip.scrollLeft * dir;

  function measure() {
    dir = sign();
    max = Math.max(0, strip.scrollWidth - strip.clientWidth);
    view = strip.clientWidth;
    cardWidth = cards[0].offsetWidth;
    const box = strip.getBoundingClientRect();
    centers = cards.map(card => {
      const r = card.getBoundingClientRect();
      return ((r.left + r.width / 2) - (box.left + box.width / 2)) * dir + position();
    });
    stops = [...new Set(centers.map(c => Math.round(Math.min(max, Math.max(0, c)))))];
    draw();
  }

  let queued = false;
  function draw() {
    queued = false;
    const at = position();
    if (!calm.matches) {
      const reach = (view + cardWidth) / 2;
      photos.forEach((photo, i) => {
        const p = (centers[i] - at) / reach;
        if (p < -1.2 || p > 1.2) return;
        const x = -Math.max(-1, Math.min(1, p)) * SHIFT * dir;
        photo.style.transform = `translate3d(${x.toFixed(2)}%,0,0)`;
      });
    }
    const share = max ? view / strip.scrollWidth : 1;
    const done = max ? Math.min(1, Math.max(0, at / max)) : 0;
    bar.style.width = `${share * 100}%`;
    bar.style.insetInlineStart = `${done * (1 - share) * 100}%`;
    buttons[0].disabled = at < 3;
    buttons[1].disabled = at > max - 3;
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  // Our own glide: the same calm ending in every browser.
  let glide = 0;
  function stopGlide() {
    cancelAnimationFrame(glide);
    glide = 0;
  }
  function glideTo(target) {
    stopGlide();
    const from = position(), distance = target - from;
    strip.classList.add('is-dragging'); // snapping stays off while we move
    const finish = () => {
      strip.scrollLeft = target * dir;
      strip.classList.remove('is-dragging');
      glide = 0;
    };
    if (calm.matches || Math.abs(distance) < 1) return finish();
    const time = Math.min(900, 420 + Math.abs(distance) * .5);
    let start = null; // taken from the first frame, so the glide never begins backwards
    const frame = now => {
      start ??= now;
      const t = Math.min(1, (now - start) / time);
      if (t === 1) return finish();
      strip.scrollLeft = (from + distance * (1 - Math.pow(1 - t, 4))) * dir;
      glide = requestAnimationFrame(frame);
    };
    glide = requestAnimationFrame(frame);
  }
  const nearest = value => stops.reduce((a, b) => Math.abs(b - value) < Math.abs(a - value) ? b : a);
  let goal = null;
  function step(by) {
    const at = glide && goal !== null ? goal : position();
    goal = by > 0 ? stops.find(s => s > at + 3) ?? max : [...stops].reverse().find(s => s < at - 3) ?? 0;
    glideTo(goal);
  }

  // Mouse and pen only. Fingers keep native scrolling in both directions.
  let drag = null;
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') { if (glide) { stopGlide(); strip.classList.remove('is-dragging'); } return; }
    if (e.button !== 0 || !max) return;
    stopGlide();
    drag = { id: e.pointerId, x: e.clientX, from: strip.scrollLeft, moved: false, trail: [[e.timeStamp, e.clientX]] };
    strip.classList.add('is-dragging');
  });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 4) return;
      drag.moved = true;
      strip.setPointerCapture(e.pointerId);
    }
    strip.scrollLeft = drag.from - dx;
    drag.trail.push([e.timeStamp, e.clientX]);
    while (drag.trail.length > 2 && e.timeStamp - drag.trail[0][0] > 90) drag.trail.shift();
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const [t0, x0] = drag.trail[0], [t1, x1] = drag.trail[drag.trail.length - 1];
    const resting = e.timeStamp - t1 > 80;
    const speed = resting || t1 === t0 ? 0 : (x1 - x0) / (t1 - t0);
    drag = null;
    glideTo(nearest(Math.min(max, Math.max(0, position() - speed * 420 * dir))));
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  buttons.forEach(b => b.addEventListener('click', () => step(Number(b.dataset.step))));
  strip.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const act = { ArrowRight: () => step(dir), ArrowLeft: () => step(-dir), Home: () => glideTo(0), End: () => glideTo(max) }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  });
  strip.addEventListener('wheel', () => {
    if (glide) { stopGlide(); strip.classList.remove('is-dragging'); }
  }, { passive: true });
  strip.addEventListener('scroll', queue, { passive: true });

  // Language switch: flip direction and labels, then start from the first photo.
  function relabel() {
    const key = root.lang === 'en' ? 'labelEn' : 'labelAr';
    [strip, ...buttons].forEach(el => el.setAttribute('aria-label', el.dataset[key]));
  }
  new MutationObserver(() => { stopGlide(); strip.classList.remove('is-dragging'); strip.scrollLeft = 0; relabel(); measure(); })
    .observe(root, { attributes: true, attributeFilter: ['lang'] });
  calm.addEventListener?.('change', () => { photos.forEach(p => { p.style.transform = ''; }); measure(); });

  // Fetch the photos shortly before the section appears, so none shows up blank mid-drag.
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      photos.forEach(p => { p.loading = 'eager'; });
      near.disconnect();
    }, { rootMargin: '500px 0px' });
    near.observe(strip);
  }

  nav.hidden = false;
  strip.classList.add('is-draggable');
  relabel();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(strip);
  else window.addEventListener('resize', measure);
  measure();
})();
