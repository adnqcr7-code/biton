import { run } from '/sites/motion/input.js';

/* APOLLO — ASCII bust, editorial panel.
   Scroll drives a light sweep across the stone (captions sync in thirds),
   pointer is a torch, idle sheen keeps it alive. Cream glyphs on near-black,
   lime only where the light is. */

const SRC = '/sites/ascii-animation/art2.webp';
const RAMP = ' .,:;~=+*xX#%@';
const RAMP_PHONE = ' .,:;~+*xX#%@'; // no '=': its bars stripe phone midtones
const PHASES = ['THE STONE', 'THE LIGHT', 'THE GLYPHS'];
const { sin, exp, min, max, floor, ceil, hypot } = Math;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* Cream -> ivory by brightness, blended toward lime by light amount.
   Precomputed strings: no per-cell string building in the frame loop. */
const PALETTE = [];
for (let b = 0; b < 32; b++) {
  const t = b / 31;
  const cream = [122 + 128 * t, 112 + 131 * t, 92 + 132 * t]; // bright warm stone -> ivory
  const lime = [150 + 47 * t, 235 + 20 * t, 55 + 20 * t]; // -> #c5ff4b, frontier only
  const row = [];
  for (let l = 0; l < 5; l++) {
    const k = (l / 4) * 0.7; // strong at the edge, absent elsewhere (see lime calc)
    row.push(
      `rgb(${cream.map((c, i) => Math.round(c + (lime[i] - c) * k)).join(',')})`,
    );
  }
  PALETTE.push(row);
}

async function loadLuminance() {
  const img = new Image();
  img.src = SRC;
  await img.decode();
  const N = 384;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, N, N);
  const d = ctx.getImageData(0, 0, N, N).data;
  const lum = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const r = d[i * 4] / 255,
      g = d[i * 4 + 1] / 255,
      b = d[i * 4 + 2] / 255;
    // contrast stretch + gamma: marble midtones open up, black stays black
    lum[i] = Math.pow(clamp01((0.2126 * r + 0.7152 * g + 0.0722 * b - 0.09) / 0.8), 0.82);
  }
  return { lum, N };
}

export async function ascii(s) {
  const stage = s.stage;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const ctx = canvas.getContext('2d');

  const { lum, N } = await loadLuminance();
  if (s.signal.aborted) return;
  const sample = (u, v) => {
    const x = clamp01(u) * (N - 1),
      y = clamp01(v) * (N - 1);
    const x0 = floor(x),
      y0 = floor(y),
      fx = x - x0,
      fy = y - y0,
      x1 = min(N - 1, x0 + 1),
      y1 = min(N - 1, y0 + 1);
    return (
      lum[y0 * N + x0] * (1 - fx) * (1 - fy) +
      lum[y0 * N + x1] * fx * (1 - fy) +
      lum[y1 * N + x0] * (1 - fx) * fy +
      lum[y1 * N + x1] * fx * fy
    );
  };

  /* ---- layout / grid (rebuilt on resize) ---- */
  let W = 0,
    H = 0,
    cells = [],
    glow = null,
    font = '',
    phone = 0; // 1 on phone -> 0 on desktop; every phone tweak scales by it
  function layout() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (!W || !H) return;
    const dpr = min(devicePixelRatio || 1, 1.5, 1600 / max(W, H));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const wide = smooth(0.78, 1.3, W / H); // 0 phone -> 1 desktop
    phone = 1 - wide;
    const bustH = min(H * (1.1 + 0.16 * wide), (W * (1.38 + 0.1 * wide)) / 0.9);
    const bustW = bustH * 0.9;
    // desktop: shifted left so shoulder fills bottom-centre; phone: nudged
    // right so the nose clears the left edge (face sits left of bust centre)
    const cx = W * (0.66 - 0.09 * wide);
    const top = H * (0.15 - 0.23 * wide); // dropped: shoulder reaches panel foot
    const left = cx - bustW / 2;
    // source crop: phone crops tighter on face/hair, desktop shows shoulder
    const u0 = 0.1 - 0.07 * wide,
      u1 = 0.9 + 0.07 * wide,
      v0 = 0,
      v1 = 0.99;

    // phone: much finer grid (112 rows vs 70) so eye/nose/lips resolve;
    // glyphs a touch smaller vs the cell so they stop merging into soup.
    // At wide=1 both formulas reduce to the desktop values exactly.
    const cellH = min(10, max(6.8 - 2.2 * phone, H / (112 - 34 * wide)));
    font = `700 ${cellH * (1.34 - 0.1 * phone)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.font = font;
    const cellW = max(3.2, ctx.measureText('M').width * 0.94);
    const cols = ceil(bustW / cellW),
      rows = ceil(bustH / cellH);

    cells = [];
    for (let r = 0; r < rows; r++) {
      const v = v0 + ((r + 0.5) / rows) * (v1 - v0);
      const y = top + (r + 0.5) * cellH;
      // dissolve at panel bottom (and a touch at top) instead of hard crop
      const fadeY =
        smooth(0, H * 0.04, y) * (1 - smooth(H * 0.945, H * 1.0, y) * 0.88);
      if (fadeY <= 0.02) continue;
      for (let cIdx = 0; cIdx < cols; cIdx++) {
        const u = u0 + ((cIdx + 0.5) / cols) * (u1 - u0);
        const x = left + (cIdx + 0.5) * cellW;
        if (x < -cellW || x > W + cellW) continue;
        // 4-tap average: curls read as masses, not per-pixel speckle
        const du = ((u1 - u0) / cols) * 0.5,
          dv = ((v1 - v0) / rows) * 0.5;
        let l =
          (sample(u - du, v - dv) + sample(u + du, v - dv) +
            sample(u - du, v + dv) + sample(u + du, v + dv)) / 4;
        if (phone > 0) {
          // unsharp mask vs a 2-cell neighbourhood: phone-only local
          // contrast so feature edges (lid, nostril, lip line) survive
          const lWide =
            (sample(u - du * 4, v - dv * 4) + sample(u + du * 4, v - dv * 4) +
              sample(u - du * 4, v + dv * 4) + sample(u + du * 4, v + dv * 4)) / 4;
          l = clamp01(l + 0.65 * phone * (l - lWide));
        }
        if (l < 0.12 - 0.035 * phone) continue; // hard threshold: empty black stays empty
        const fadeX = smooth(0, W * 0.02, x) * (1 - smooth(W * 0.985, W, x));
        cells.push({ x, y, u, v, l, fade: fadeY * (0.55 + 0.45 * fadeX) });
      }
    }

    glow = ctx.createRadialGradient(cx, H * 0.42, 0, cx, H * 0.42, bustH * 0.72);
    glow.addColorStop(0, 'rgba(245,234,210,0.10)');
    glow.addColorStop(0.55, 'rgba(245,234,210,0.035)');
    glow.addColorStop(1, 'rgba(245,234,210,0)');
    dirty = true;
  }

  /* ---- scroll story: captions / progress / phase ---- */
  let amount = 0,
    engaged = 0; // 0 = idle sheen, 1 = scroll owns the sweep
  let caps = null,
    progressEl = null,
    phaseEl = null,
    lastPhase = -1;
  function syncStory() {
    if (!caps) caps = [...document.querySelectorAll('.cap[data-i]')];
    if (!progressEl) progressEl = document.getElementById('progress');
    if (!phaseEl) phaseEl = document.getElementById('phase');
    const phase = min(2, floor(amount * 3));
    if (phase !== lastPhase) {
      lastPhase = phase;
      for (const el of caps)
        el.classList.toggle('active', Number(el.dataset.i) === phase);
      if (phaseEl)
        phaseEl.textContent = `0${phase + 1} / 03 — ${PHASES[phase]}`;
    }
    if (progressEl) progressEl.style.width = `${(amount * 100).toFixed(1)}%`;
  }
  s.scroll((a) => {
    amount = a;
    engaged = 1;
    dirty = true;
    syncStory();
  });

  /* ---- frame ---- */
  let dirty = true,
    px = 0.5,
    py = 0.42,
    pvx = 0,
    pvy = 0,
    bandAmt = 0,
    bandVel = 0,
    lastT = 0,
    lastPointer = '';
  layout();
  syncStory();
  s.on(window, 'resize', layout);

  s.loop((t) => {
    if (!W || !H) return;
    // pointer: runtime normalizes by stage size but not stage offset — correct it
    const rect = stage.getBoundingClientRect();
    const tx = s.pointer.active
      ? (s.pointer.x * stage.clientWidth - rect.left) / rect.width
      : px;
    const ty = s.pointer.active
      ? (s.pointer.y * stage.clientHeight - rect.top) / rect.height
      : py;
    const dt = min(0.05, max(0.001, t - lastT || 0.033));
    lastT = t;
    if (s.reduced) {
      px = tx; py = ty; bandAmt = amount;
    } else {
      // underdamped springs: torch trails with weight, sweep settles softly
      pvx += ((tx - px) * 90 - pvx * 14) * dt;
      pvy += ((ty - py) * 90 - pvy * 14) * dt;
      px += pvx * dt;
      py += pvy * dt;
      bandVel += ((amount - bandAmt) * 55 - bandVel * 11) * dt;
      bandAmt += bandVel * dt;
    }
    const pKey = `${px.toFixed(3)},${py.toFixed(3)},${s.pointer.active}`;
    if (pKey !== lastPointer) {
      lastPointer = pKey;
      dirty = true;
    }
    if (s.reduced && !dirty) return; // static composed frame
    dirty = false;

    // sweep band position in source-u space
    const idleBand = 0.5 + 0.42 * sin(t * 0.45 - 1.2); // slow sheen, face-lit at t=0
    const scrollBand = -0.08 + bandAmt * 1.16; // spring-smoothed; captions use raw amount
    const band = s.reduced ? 0.68 : idleBand + (scrollBand - idleBand) * engaged;
    const torchR = H * 0.22;
    const torchX = px * W,
      torchY = py * H;
    const torchOn = s.pointer.active ? 1 : 0;

    ctx.fillStyle = '#0d0c0a';
    ctx.fillRect(0, 0, W, H);
    if (glow) {
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.font = font;
    const ramp = phone > 0.5 ? RAMP_PHONE : RAMP;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of cells) {
      const du = (c.u - (band + (c.v - 0.45) * 0.07)) / (0.045 - 0.014 * phone);
      const sweep = exp(-du * du); // narrow, slanted light frontier (thinner on phone)
      const revealed = smooth(band + 0.18, band - 0.06, c.u);
      // bright at rest: face hooks before any scroll; sweep adds a lift
      let b = c.l * (0.92 + 0.18 * revealed) * (1 + 0.22 * sweep);
      let lime = sweep ** 4 * (0.66 - 0.14 * phone) * smooth(0.22, 0.55, c.l) * (s.reduced ? 0.4 : 1); // frontier, lit stone only
      if (torchOn) {
        const d = hypot(c.x - torchX, c.y - torchY) / torchR;
        if (d < 1.6) {
          const torch = exp(-d * d * 1.7);
          b *= 1 + 0.38 * torch;
          lime = max(lime, torch * torch * 0.34); // faint tint, never a blob
        }
      }
      if (!s.reduced) b *= 1 + 0.03 * sin(t * 1.6 + c.v * 9 - c.u * 4); // gentle wave
      // phone tone curve: midtones drop so @/% stay true highlights and
      // face/hair/shoulder separate instead of all sitting in @/# range
      if (phone > 0) b = Math.pow(b, 1 + 0.34 * phone);
      b *= c.fade;
      if (b < 0.07 - 0.035 * phone) continue;
      const bi = min(31, floor(clamp01(b) * 32));
      ctx.fillStyle = PALETTE[bi][min(4, floor(lime * 5))];
      const sway = s.reduced ? 0 : sin(t * 0.9 + c.v * 7) * 0.4 * (1 - 0.5 * phone);
      let glyph = ramp[min(ramp.length - 1, floor(Math.pow(clamp01(b), 1.5 + 0.18 * phone) * ramp.length))];
      // Decrypted-text frontier (React Bits technique, vanilla): glyphs at the
      // sweep edge flicker through random chars — stone decoding into code.
      if (!s.reduced && sweep > 0.22 && sweep < 0.92) {
        const h = Math.sin(c.x * 127.1 + c.y * 311.7 + floor(t * 11) * 74.7) * 43758.5;
        if (h - floor(h) < 0.42 * (1 - 0.55 * phone)) glyph = '#%@xX*+=~:;'[floor((h * 7 - floor(h * 7)) * 11)];
      }
      ctx.fillText(glyph, c.x + sway, c.y);
    }
  }, 30);
}

run(ascii);
