import { run } from '/sites/motion/input.js';
const root = '/sites/liquid-distortion/';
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
export async function liquid(s) {
  const img = image('art0'),
    c = fit(s, 1350),
    p = s.pointer;
  s.caption('Scroll / Drag', 'Liquid chrome');
  await img.decode();
  let energy = 0,
    phase = 0;
  s.scroll((_, d) => {
    energy = min(1, energy + abs(d) * 7);
    phase += d * 3;
  });
  s.loop((t) => {
    const { width: w, height: h } = c.canvas,
      k = max(w, h) * 1.44;
    energy *= 0.93;
    const a = t + phase + p.x * 0.7 + p.y * 0.4;
    for (let y = 0; y < h; y += 2) {
      const v = y / h,
        dy = v - p.y;
      const ripple = sin(30 * dy - a * 3) * Math.exp(-9 * dy * dy);
      const dx =
        (0.02 + energy * 0.11) * sin(12 * v + a * 2) + ripple * (p.active ? 0.04 : 0.006) * cos(a + p.x * 7);
      const sy =
        ((y - h / 2) / k + 0.5 + 0.115 * energy * cos(v * 9 - a) + 0.009 * sin(v * 22 - a)) * img.height;
      const stretch = 1 + energy * 0.07 * sin(a * 1.3 + v * 12);
      c.drawImage(
        img,
        0,
        sy,
        img.width,
        max(1, (2.6 * img.height) / k),
        w / 2 - (k * stretch) / 2 + dx * k,
        y,
        k * stretch,
        2,
      );
    }
  }, 40);
}

run(liquid);
