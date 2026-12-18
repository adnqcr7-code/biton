import { run } from '/sites/motion/input.js';
const root = '/sites/ascii-animation/';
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
export async function ascii(s) {
  const c = fit(s),
    p = s.pointer,
    n = 130,
    d = await sample(s, 2, n);
  if (!d) return;
  s.caption('Move to illuminate', 'Apollo / ASCII');
  const ramp = ' .:!~+*xX#%@';
  s.loop((t) => {
    const { width: w, height: h } = c.canvas,
      k = (min(w, h) * 0.92) / n;
    c.fillStyle = '#080c08';
    c.fillRect(0, 0, w, h);
    c.font = 'bold ' + k * 1.94 + 'px monospace';
    for (let y = 0; y < n; y += 2) {
      const row = y + round(sin(t * 2 + y * 0.09) * 2);
      for (let x = 0; x < n; x++) {
        const a = d[(row * n + x) * 4] / 255;
        if (!a) continue;
        const X = (w - k * n) / 2 + x * k,
          Y = (h - k * n) / 2 + y * k;
        const light = max(0, 1 - hypot(X - w * p.x, Y - h * p.y) / (k * 30));
        const bright = min(0.999, a * (0.85 + 0.3 * sin(y * 0.15 - t * 3) + light));
        c.fillStyle = light > 0.2 ? '#ffffee' : '#c9ff72';
        c.fillText(ramp[floor(bright * ramp.length)], X, Y);
      }
    }
  }, 18);
}

run(ascii);
