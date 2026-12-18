import { run } from '/sites/motion/input.js';
const root = '/sites/spiral-gallery/';
const places = ['Faroe Islands', 'Kyoto', 'Namib', 'Patagonia', 'Amalfi', 'Iceland'];
const { sin, cos, PI, abs, min, max, sqrt, hypot, round, floor } = Math;
function image(name) {
  const img = new Image();
  img.src = root + name + '.webp';
  return img;
}
export function spiral(s) {
  const { stage, pointer: p } = s;
  stage.style.background = 'radial-gradient(ellipse at center,#302d38,#0b0b0d 72%)';
  const word = document.createElement('div');
  word.className = 'word';
  word.textContent = 'Elsewhere';
  stage.append(word);
  let focus = -1,
    rot = 0,
    held = false;
  s.on(stage, 'pointerdown', () => (held = true));
  s.on(window, 'pointerup', () => (held = false));
  s.on(window, 'pointercancel', () => (held = false));
  const items = [...places, 'Bloom', 'Chrome', 'Apollo', 'Villa'].map((label, i) => {
    const b = document.createElement('button');
    b.className = 'orb';
    b.ariaLabel = label;
    b.append(image(i < 6 ? 'place' + i : ['art3', 'art0', 'art2', 'villa'][i - 6]));
    stage.append(b);
    b.onclick = () => {
      focus = focus === i ? -1 : i;

      word.textContent = focus < 0 ? 'Elsewhere' : label;
    };
    return b;
  });
  s.on(stage, 'click', (e) => {
    if (!e.target.closest('button')) {
      focus = -1;
      word.textContent = 'Elsewhere';
    }
  });
  s.caption('Scroll to orbit', 'Tap to inspect');
  s.scroll((_, d) => (rot += d * 4));
  s.loop((t) => {
    if (held && !p.down) return;
    items.forEach((b, i) => {
      const a = rot + t * 0.15 + (i * 2 * PI) / 10,
        front = focus === i;
      const r = 0.62 + (0.33 * i) / 9;
      const scale = front ? 2.35 : 0.53 + r * 0.5 + sin(a) * 0.16;
      b.style.transform =
        'translate(-50%,-50%) translate(' +
        (front ? 0 : cos(a) * 40 * r) +
        'vw,' +
        (front ? 0 : sin(a) * 32 * r) +
        'dvh) rotate(' +
        (front ? 0 : cos(a) * 15) +
        'deg) scale(' +
        scale +
        ')';
      b.style.opacity = focus < 0 || front ? 1 : 0.18;
      b.style.zIndex = front ? 2 : 1;
    });
    word.classList.toggle('selected', focus !== -1);
  });
}

run(spiral);
