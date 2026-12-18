import { run } from '/sites/motion/input.js';
const root = '/sites/parallax-depth/';
const { sin, cos, PI, abs, min, max, sqrt, hypot, round, floor } = Math;
function image(name) {
  const img = new Image();
  img.src = root + name + '.webp';
  return img;
}
export function depth(s) {
  const { stage, pointer: p } = s;
  stage.style.background = '#080c13';
  const bg = image('place3');
  bg.className = 'fill backdrop';
  stage.append(bg);
  const planes = [];
  for (let i = 0; i < 4; i++) {
    const layer = image('place3');
    layer.className = 'plane';
    planes.push(layer);
    stage.append(layer);
    layer.style.clipPath = 'inset(' + i * 9 + '% ' + i * 9 + '%)';
    layer.style.filter = 'brightness(' + (0.55 + 0.16 * i) + ')';
  }
  s.caption('Move / Drag', 'Patagonia');
  let x = 0,
    y = 0;
  s.loop((t) => {
    x += ((p.active ? p.x - 0.5 : sin(t * 0.8) * 0.24) - x) * 0.09;
    y += ((p.active ? p.y - 0.5 : cos(t * 0.8) * 0.16) - y) * 0.09;
    planes.forEach(
      (l, i) =>
        (l.style.transform =
          'translate(-50%,-50%) perspective(1100px) rotateX(' +
          -y * 26 +
          'deg) rotateY(' +
          x * 32 +
          'deg) translateZ(' +
          i * 3 +
          'vmin) translate(' +
          x * (i - 1) * 8 +
          '%,' +
          y * (i - 1) * 8 +
          '%)'),
    );
  });
}

run(depth);
