import { run } from '/sites/motion/input.js';
const root = '/sites/particle-portrait/';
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
async function sample(s, id, n) {
  const img = image('art' + id),
    c = canvas(null, n, n);
  await img.decode();
  if (s.signal.aborted) return;
  c.drawImage(img, 0, 0, n, n);
  return c.getImageData(0, 0, n, n).data;
}
export function portrait(s) {
  return particles(s, false);
}
async function particles(s, burst) {
  const c = fit(s, 1250),
    p = s.pointer,
    n = burst ? 142 : 229,
    d = await sample(s, burst ? 3 : 1, n);
  if (!d) return;
  s.caption(burst ? 'Scroll / Drag' : 'Move / Drag', burst ? 'Tiger lily' : 'Point cloud');
  let target = 0,
    f = 0;
  let cycle = 0;
  s.scroll((_, delta) => {
    cycle += delta;
    target = abs(sin(cycle * PI));
  });
  const dots = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const lum = d[(y * n + x) * 4] / 255;
      if (lum > 0.045) dots.push({ x: x / n - 0.5, y: y / n - 0.5, a: lum, u: 0, v: 0, r: Math.random() });
    }
  s.loop((t) => {
    const { width: w, height: h } = c.canvas,
      k = min(w * 1.14, h),
      step = k / n;
    c.fillStyle = '#050505';
    c.fillRect(0, 0, w, h);
    f += (target - f) * 0.12;
    for (const a of dots) {
      let x = w * 0.5 + k * a.x,
        y = h * 0.5 + k * a.y;
      if (burst) {
        const power = f * a.r * 3.5;
        x += a.x * k * power;
        y += a.y * k * power;
        c.fillStyle = a.r > 0.84 ? '#ffd295' : '#ff4820';
        c.beginPath();
        c.arc(x, y, step * 0.54 * a.a, 0, PI * 2);
        c.fill();
        if (power > 0.04) {
          c.strokeStyle = c.fillStyle;
          c.lineWidth = a.a * step * 0.5;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - power * 0.08 * k * a.x, y - power * 0.08 * k * a.y);
          c.stroke();
        }
      } else {
        const dx = x - p.x * w,
          dy = y - p.y * h;
        const force = p.active ? max(0, 1 - (dx * dx + dy * dy) / (0.033 * k * k)) : 0;
        a.u += (force * (dx * 2.8 + k * (a.r - 0.5) * 0.24) - a.u) * 0.16;
        a.v += (force * (dy * 2.8 + k * sin(a.r * 150) * 0.14) - a.v) * 0.16;
        const size = step * (0.33 + sqrt(a.a) * 0.72);
        c.fillStyle = force > 0.04 ? '#c5ff42' : 'white';
        c.globalAlpha = min(1, 0.24 + a.a);
        c.fillRect(x + a.u + step * (a.r - 0.5), y + a.v + step * sin(t + a.r * 40) * 0.45, size, size);
      }
    }
    c.globalAlpha = 1;
  }, 35);
}

run(portrait);
