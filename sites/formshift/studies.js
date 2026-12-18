const root = '/sites/formshift/';
const places = ['Faroe Islands', 'Kyoto', 'Namib', 'Patagonia', 'Amalfi', 'Iceland'];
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
      s.note();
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
export function portrait(s) {
  return particles(s, false);
}
export function dither(s) {
  return particles(s, true);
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
    s.note(105);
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
