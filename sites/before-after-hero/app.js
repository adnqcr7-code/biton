import { run } from '/sites/motion/input.js';
const root = '/sites/before-after-hero/';
const { sin, cos, PI, abs, min, max, sqrt, hypot, round, floor } = Math;
function image(name) {
  const img = new Image();
  img.src = root + name + '.webp';
  return img;
}
function canvas(stage, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  stage?.append(c);
  return c.getContext('2d');
}
function fit(s, limit = 1550) {
  const ctx = canvas(s.stage, 1, 1);
  function size() {
    const w = s.stage.clientWidth,
      h = s.stage.clientHeight,
      d = min(devicePixelRatio, limit / max(w, h));
    ctx.canvas.width = round(w * d);
    ctx.canvas.height = round(h * d);
  }
  size();
  s.on(window, 'resize', size);
  return ctx;
}
export async function compare(s) {
  const { stage } = s,
    img = image('villa');
  img.alt = 'Travertine villa overlooking an infinity pool';
  img.className = 'fill';
  stage.append(img);
  const ctx = canvas(stage, 1586, 992);
  ctx.canvas.style.clipPath = 'inset(0 calc(100% - var(--cut)) 0 0)';
  stage.insertAdjacentHTML(
    'beforeend',
    '<input id="compare" type="range" min="0" max="100" value="50" aria-label="Blueprint coverage"><div id="split"><span><svg viewBox="0 0 34 24"><path d="M13 5 6 12l7 7M21 5l7 7-7 7"/></svg></span></div>',
  );
  const slider = stage.querySelector('input');
  function cut(v) {
    slider.value = v;
    stage.style.setProperty('--cut', slider.value + '%');
  }
  cut(50);
  slider.oninput = () => cut(slider.value);
  // Use the full hit area, including the corners, for the native keyboard slider.
  slider.onpointerdown = (e) => {
    e.preventDefault();
    slider.setPointerCapture(e.pointerId);
    cut((e.clientX / stage.clientWidth) * 100);
  };
  slider.onpointermove = (e) => {
    if (slider.hasPointerCapture(e.pointerId)) cut((e.clientX / stage.clientWidth) * 100);
  };
  s.caption('01 / Blueprint', '02 / Built');
  await img.decode();
  if (s.signal.aborted) return;
  const w = img.naturalWidth,
    h = img.naturalHeight;
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  ctx.filter = 'blur(1px)';
  ctx.drawImage(img, 0, 0);
  ctx.filter = 'none';
  const pixels = ctx.getImageData(0, 0, w, h),
    d = pixels.data,
    luma = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) luma[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.6 + d[i * 4 + 2] * 0.1;
  // Thin high-contrast contours with non-maximum suppression on the dominant axis.
  const edge = new Float32Array(w * h);
  for (let i = w; i < w * h - w; i++) edge[i] = hypot(luma[i + 1] - luma[i - 1], luma[i + w] - luma[i - w]);
  for (let i = 0; i < w * h; i++) {
    const j = abs(luma[i + 1] - luma[i - 1]) > abs(luma[i + w] - luma[i - w]) ? 1 : w;
    const line = edge[i] >= edge[i - j] && edge[i] > edge[i + j] ? min(1, max(0, (edge[i] - 6) / 37)) : 0;
    const grid = (i % w) % 20 === 0 || floor(i / w) % 20 === 0 ? 12 : 0;
    const a = grid + luma[i] * 0.05 + line * 207;
    d[i * 4] = a;
    d[i * 4 + 1] = 33 + a;
    d[i * 4 + 2] = 146 + a * 0.58;
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  ctx.strokeStyle = '#ecffffcf';
  ctx.lineWidth = 1;
  const line = (x, y, X, Y) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(X, Y);
    ctx.stroke();
  };
  for (const [x, y, X, Y] of [
    [234, 510, 1561, 617],
    [234, 429, 1561, 565],
    [324, 113, 1375, 398],
    [324, 113, 323, 436],
    [34, 601, 234, 510],
    [34, 552, 234, 429],
    [304, 596, 304, 708],
    [582, 235, 582, 465],
    [0, 835, 1586, 774],
    [87, 360, 324, 113],
    [376, 186, 1240, 394],
  ])
    line(x, y, X, Y);
  ctx.setLineDash([6, 4]);
  for (const [x, y, X, Y] of [
    [234, 405, 234, 855],
    [90, 350, 90, 842],
    [582, 210, 582, 826],
    [754, 310, 754, 810],
    [1079, 276, 1079, 790],
    [200, 374, 1150, 476],
    [100, 807, 1210, 766],
    [378, 125, 1380, 385],
  ]) {
    line(x, y, X, Y);
    for (const [a, b] of [
      [x, y],
      [X, Y],
    ]) {
      ctx.fillStyle = 'white';
      ctx.fillRect(a - 7, b, 15, 1);
      ctx.fillRect(a, b - 7, 1, 15);
    }
  }
}

run(compare);
