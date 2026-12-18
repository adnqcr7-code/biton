import { run } from '/sites/motion/input.js';
const root = '/sites/venom-button/';
const { sin, cos, PI, abs, min, max, sqrt, hypot, round, floor } = Math;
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
// A flexible tapered strand with highlights that follow the local surface normal.
export function venom(s) {
  const { stage, pointer: p } = s,
    c = fit(s, 1400);
  stage.style.background = 'radial-gradient(ellipse at center,#ef5139,#b6151a 65%,#540810)';
  const button = document.createElement('button');
  button.id = 'feed';
  button.textContent = 'Feed me';
  stage.append(button);
  s.caption('Move / Drag', 'Symbiote');
  let count = 0,
    hit = 0,
    x = 0.73,
    y = 0.39;
  button.onclick = () => {
    hit = 1;

    button.textContent = 'Fed × ' + ++count;
  };
  function strand(X, Y, a, len, r, t, seed, branch) {
    const steps = branch ? 24 : 48,
      points = [],
      axis = cos(a),
      rise = sin(a);
    for (let j = 0; j <= steps; j++) {
      const q = j / steps;
      const bend =
        len *
        (sin(PI * q) * (0.16 * sin(t + seed) + 0.18 * cos(seed * 3)) +
          sin(q * 10 - t * 2 + seed) * q * 0.09 +
          sin(q * 17 + seed + t) * 0.04 * q);
      const u = X + axis * len * q - rise * bend,
        v = Y + rise * len * q + axis * bend;
      points.push([u, v, r * (1 - q) ** 1.38 * (1 + 0.15 * sin(12 * q + t + seed)) + 0.28]);
    }
    if (!branch) {
      const [u, v, b] = points[21];
      strand(u, v, a + sin(seed * 14) * 0.95, len * 0.52, b * 0.67, t, seed + 1, true);
    }
    for (const [k, off, color] of [
      [1, 0, '#08070b'],
      [0.75, -0.12, '#17131c'],
      [0.48, -0.35, '#262431'],
      [0.19, -0.53, '#565261'],
      [0.075, -0.57, '#e0dfe5'],
      [0.058, 0.78, '#90353e'],
    ]) {
      c.beginPath();
      c.fillStyle = color;
      for (const side of [-1, 1]) {
        for (let i = 0; i <= steps; i++) {
          const j = side < 0 ? i : steps - i,
            [u, v, R] = points[j],
            next = points[min(j + 1, steps)],
            prev = points[max(j - 1, 0)];
          const theta = Math.atan2(next[1] - prev[1], next[0] - prev[0]);
          const z = R * (k * side + off) * (k < 0.2 ? 0.8 + 0.2 * sin(t + j * 0.31) : 1);
          c.lineTo(u - z * sin(theta), v + z * cos(theta));
        }
      }
      c.closePath();
      c.fill();
    }
  }
  s.loop((t) => {
    const { width: w, height: h } = c.canvas,
      ratio = w / stage.clientWidth,
      k = min(w, h);
    c.clearRect(0, 0, w, h);
    x += ((p.active ? p.x : 0.72 + 0.08 * cos(t)) - x) * 0.12;
    y += ((p.active ? p.y : 0.33 + 0.09 * sin(t)) - y) * 0.12;
    const dx = (x - 0.5) * w,
      dy = (y - 0.5) * h,
      a = Math.atan2(dy, dx);
    hit *= 0.91;
    for (let i = 0; i < 18; i++) {
      const theta = (i * PI) / 9 + t * 0.1;
      strand(
        w / 2 + cos(theta) * 64 * ratio,
        h / 2 + sin(theta) * 20 * ratio,
        theta,
        k * (0.1 + 0.12 * (1 + sin(i * 45 + t)) * 0.5 + hit * 0.55),
        k * 0.032,
        t,
        i,
        false,
      );
    }
    for (let i = -3; i <= 3; i++)
      strand(
        w / 2,
        h / 2,
        a + i * 0.087,
        max(k * 0.17, hypot(dx, dy)) * (1 - abs(i) * 0.08 + hit * 0.27),
        k * (0.065 - abs(i) * 0.013),
        t,
        i + 47,
        false,
      );
    button.style.scale = 1 + hit * 0.12;
  }, 40);
}

run(venom);
