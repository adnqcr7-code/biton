import { run } from '/sites/motion/input.js';
const root = '/sites/image-accordion/';
const places = ['Faroe Islands', 'Kyoto', 'Namib', 'Patagonia', 'Amalfi', 'Iceland'];
const { sin, cos, PI, abs, min, max, sqrt, hypot, round, floor } = Math;
function image(name) {
  const img = new Image();
  img.src = root + name + '.webp';
  return img;
}
export function accordion(s) {
  const { stage } = s;
  const wrap = document.createElement('div');
  wrap.className = 'panels';
  stage.append(wrap);
  places.forEach((place, i) => {
    const b = document.createElement('button');
    wrap.append(b);
    b.style.backgroundImage = 'url(' + image('place' + i).src + ')';
    b.innerHTML = '<small>0' + (i + 1) + '</small><strong>' + place + '</strong>';
    const select = () => [...wrap.children].forEach((el) => (el.ariaPressed = el === b));
    b.onclick = b.onfocus = select;
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') select();
    };
    if (i === 1) select();
  });
}

run(accordion);
