import { compare, liquid, venom, spiral, portrait, accordion, ascii, depth, dither } from './studies.js';
const $ = (s) => document.querySelector(s),
  stage = $('main'),
  modal = $('dialog');
const names = [
  'Before / After',
  'Liquid Distortion',
  'Venom Button',
  'Spiral Gallery',
  'Particle Portrait',
  'Image Accordion',
  'ASCII Animation',
  'Parallax Depth',
  'Dither Explosion',
  'Exploded View',
];
const slugs = names.map((s, i) => (i ? s.toLowerCase().replaceAll(' ', '-') : 'before-after-hero'));
const views = [
  compare,
  liquid,
  venom,
  spiral,
  portrait,
  accordion,
  ascii,
  depth,
  dither,
  async (s) => {
    const mod = await import('./optics.js');
    if (!s.signal.aborted) mod.lens(s);
  },
];
let current = -1,
  controller,
  audio;
const number = (i) => String(i + 1).padStart(2, '0');
function note(freq = 410) {
  if (!audio || $('#audio').ariaPressed !== 'true') return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.06, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(t + 0.23);
}
$('#audio').onclick = (e) => {
  audio ??= new AudioContext();
  audio.resume();
  e.currentTarget.ariaPressed = e.currentTarget.ariaPressed !== 'true';
  note();
};
function navigate(i) {
  i = (i + 10) % 10;
  modal.close();
  if (i === current) return;
  location.hash = slugs[i];
}
for (const selector of ['nav', 'dialog section']) {
  names.forEach((name, i) => {
    const b = document.createElement('button');
    b.ariaLabel = name;
    b.title = name;
    if (selector !== 'nav') b.innerHTML = '<small>' + number(i) + '</small>' + name;
    b.onclick = () => navigate(i);
    $(selector).append(b);
  });
}
$('#index').onclick = () => modal.showModal();
$('#close').onclick = () => modal.close();
$('#brand').onclick = () => navigate(0);
$('#next').onclick = () => navigate(current + 1);
$('#prev').onclick = () => navigate(current - 1);
window.addEventListener('keydown', (e) => {
  if (modal.open || e.target.matches('input') || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowLeft') navigate(current - 1);
  if (e.key === 'ArrowRight') navigate(current + 1);
});
function mount() {
  const path = location.pathname
    .split('/')
    .filter(Boolean)
    .filter((s) => s !== 'index.html')
    .pop();
  const i = Math.max(0, slugs.indexOf(location.hash.slice(1) || path));
  if (current === i) return;
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  current = i;
  note(330 + i * 32);
  stage.style.animation = 'none';
  void stage.offsetWidth;
  stage.replaceChildren();
  stage.removeAttribute('style');
  stage.className = slugs[i];
  document.title = names[i] + ' — Formshift';
  $('#count').textContent = number(i) + ' / 10';
  $('#name').textContent = names[i];
  document
    .querySelectorAll('nav button,dialog section button')
    .forEach((b, n) => (b.ariaCurrent = n % 10 === i));
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0.5, y: 0.5, down: false, active: false };
  let scrub,
    amount = 0,
    lastY;
  function scroll(delta) {
    amount = Math.max(0, Math.min(1, amount + delta));
    scrub?.(amount, delta);
  }
  function point(e) {
    pointer.x = e.clientX / stage.clientWidth;
    pointer.y = e.clientY / stage.clientHeight;
    pointer.active = true;
  }
  on(stage, 'pointerdown', (e) => {
    if (e.target.closest('button,input')) return;
    point(e);
    pointer.down = true;
    lastY = e.clientY;
    stage.setPointerCapture(e.pointerId);
  });
  on(stage, 'pointermove', (e) => {
    point(e);
    if (pointer.down) {
      scroll((lastY - e.clientY) / stage.clientHeight);
      lastY = e.clientY;
    }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(stage, ev, () => (pointer.down = false));
  on(stage, 'pointerleave', () => (pointer.active = false));
  on(window, 'wheel', (e) => {
    if (!modal.open && !e.ctrlKey) scroll((e.deltaY * (e.deltaMode ? 16 : 1)) / 1150);
  });
  on(window, 'keydown', (e) => {
    if (modal.open || !scrub || e.target.matches('input')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') scroll(e.key === 'ArrowDown' ? 0.08 : -0.08);
  });
  const context = {
    stage,
    signal,
    on,
    pointer,
    reduced,
    note,
    scroll(fn) {
      scrub = fn;
    },
    loop(fn, fps = 60) {
      let prev = -1e3;
      function frame(t) {
        if (signal.aborted) return;
        if (!modal.open && t - prev >= 1000 / fps - 1) {
          prev = t;
          fn(reduced ? 0 : t * 0.001);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    },
    caption(left, right = '') {
      for (const [text, cls] of [
        [left, ''],
        [right, 'right'],
      ]) {
        const el = document.createElement('span');
        el.className = 'caption ' + cls;
        el.textContent = text;
        stage.append(el);
      }
    },
  };
  Promise.resolve(views[i](context)).catch((err) => {
    console.error(err);
    if (!signal.aborted)
      stage.innerHTML =
        '<p class="message">This scene could not load. <button onclick="location.reload()">Retry ↻</button></p>';
  });
}
window.addEventListener('hashchange', mount);
mount();
