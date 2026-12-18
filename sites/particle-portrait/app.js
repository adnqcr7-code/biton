import { run } from '/sites/motion/input.js';

// Particle portrait — transparent canvas over the designer's giant type.
// Subject is composed (not cropped): right-of-centre on desktop with the
// shoulder bleeding off the edge, upper-centre on phone so the HUD/story
// owns the bottom. Pointer brushes points aside (lime), scroll/drag fires
// a radial dissolve burst that eases back to formed, and the scatter
// metric drives the designer's HUD (#state-label, #scatter-fill, chapters).
//
// Rendering: dots are stamped as soft discs into an ImageData buffer and
// putImageData'd once per frame. 41k canvas arc/fill calls can't hold
// 60fps; buffer stamps can, and alpha-0 pixels let the giant type behind
// show through the gaps exactly as a cleared canvas would.

const { sin, cos, PI, abs, min, max, sqrt, hypot, round } = Math;
const FACE = { x: 0.04, y: -0.16 }; // face centre in normalised art coords
const LIME_RGB = [197, 255, 66]; // #c5ff42

async function sample(n) {
  const img = new Image();
  img.src = '/sites/particle-portrait/art1.webp';
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, n, n);
  return ctx.getImageData(0, 0, n, n).data;
}

async function portrait(s) {
  const stage = s.stage;
  const phone = stage.clientWidth < 700;
  // Denser/finer than the old 229 grid; phone gets a lighter grid for fps.
  const n = phone ? 236 : 288;
  const data = await sample(n);
  if (s.signal.aborted) return;

  // --- portrait dots ------------------------------------------------------
  const dots = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const lum = data[(y * n + x) * 4] / 255;
      const r = Math.random();
      // Keep the portrait solid, dither the faint halo so edges dissolve
      // into dust instead of ending on a hard sampling cliff.
      if (lum < 0.045 && !(lum > 0.014 && r < lum * 7)) continue;
      const px = x / n - 0.5;
      const py = y / n - 0.5;
      // Radial scatter direction away from the face, with angular jitter.
      let dx = px - FACE.x;
      let dy = py - FACE.y;
      const d = hypot(dx, dy) || 0.001;
      dx /= d;
      dy /= d;
      const jitter = (r - 0.5) * 0.55;
      const ca = cos(jitter);
      const sa = sin(jitter);
      dots.push({
        x: px,
        y: py,
        a: lum, // brightness -> size, alpha, depth
        alpha: 255 * (0.1 + 0.9 * Math.pow(lum, 1.12)),
        radF: 0.27 + 0.56 * sqrt(lum),
        r,
        phase: r * PI * 2,
        u: 0, v: 0, // pointer displacement (normalised, fraction of k)
        vu: 0, vv: 0, // spring velocity
        sx: dx * ca - dy * sa, // scatter direction
        sy: dx * sa + dy * ca,
        sd: 0.12 + 0.62 * Math.pow(Math.random(), 1.6), // scatter distance
      });
    }
  }

  // --- canvas (transparent: type behind must show through the gaps) -----
  const canvas = document.createElement('canvas');
  canvas.style.zIndex = '1';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const ctx = canvas.getContext('2d');
  let image = null; // ImageData backing store, rebuilt on resize

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const dpr = min(window.devicePixelRatio || 1, 1.6, 1650 / max(w, h));
    canvas.width = round(w * dpr);
    canvas.height = round(h * dpr);
    image = ctx.createImageData(canvas.width, canvas.height);
    if (s.reduced) draw(0, 0);
  }
  s.on(window, 'resize', resize);

  // --- HUD hooks (designer-owned; every write is null-guarded) ----------
  const hud = {
    label: document.querySelector('#state-label'),
    copy: document.querySelector('#state-copy'),
    fill: document.querySelector('#scatter-fill'),
    count: document.querySelector('#point-count'),
    chapters: [...document.querySelectorAll('.chapter[data-chapter]')],
  };
  if (hud.count) hud.count.textContent = dots.length.toLocaleString('en-US');
  if (!hud.label && !hud.fill) s.caption('Move / Scroll', 'Point cloud');

  const STATES = [
    { label: '01 — FORMED', copy: 'Thousands of points hold the portrait together. Brush across it, or scroll to break it apart.' },
    { label: '02 — SCATTERING', copy: 'The face comes undone — every point thrown outward from where the light caught it.' },
    { label: '03 — RETURNING', copy: 'Gravity wins. Each point drifts home and the portrait reassembles.' },
  ];
  let hudState = -1;
  let hudFill = -1;
  let hudAt = 0;
  function updateHud(metric, state, now) {
    if (now - hudAt < 100) return; // ~10Hz DOM writes
    hudAt = now;
    if (state !== hudState) {
      hudState = state;
      if (hud.label) hud.label.textContent = STATES[state].label;
      if (hud.copy) hud.copy.textContent = STATES[state].copy;
      for (const el of hud.chapters) {
        const key = el.dataset.chapter;
        el.classList.toggle(
          'active',
          key === String(state + 1) || key === ['form', 'scatter', 'return'][state],
        );
      }
    }
    const pct = round(metric * 100);
    if (pct !== hudFill) {
      hudFill = pct;
      if (hud.fill) hud.fill.style.width = pct + '%';
    }
  }

  // --- interaction state --------------------------------------------------
  let dissolve = 0; // 0 formed .. 1 fully scattered
  let dissolveVel = 0;
  s.scroll((amount, delta) => {
    if (s.reduced) return;
    // A burst, not a scrub: scroll energy throws the portrait apart,
    // then the spring below eases it back to formed on its own.
    dissolveVel += min(abs(delta), 0.6) * 2.6;
  });

  let parX = 0; // eased parallax (canvas px at depth 1)
  let parY = 0;
  let metric = 0;
  let prevMetric = 0;
  let state = 0;
  let lastT = 0;

  // Stamp one soft round point into the buffer. Strongest alpha wins, so
  // overlapping points composite cleanly and lime only shows where the
  // pointer's highlight is genuinely the brightest thing there.
  function stamp(buf, w, h, x, y, radius, alpha, rgb) {
    const r = max(radius, 0.55);
    const x0 = max(0, round(x - r));
    const x1 = min(w - 1, round(x + r));
    const y0 = max(0, round(y - r));
    const y1 = min(h - 1, round(y + r));
    const r2 = r * r;
    for (let yy = y0; yy <= y1; yy++) {
      const dy = yy - y;
      let i = (yy * w + x0) * 4;
      for (let xx = x0; xx <= x1; xx++, i += 4) {
        const dx = xx - x;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const a = alpha * (1 - (d2 / r2) * 0.55); // soft edge
        if (a > buf[i + 3]) {
          buf[i] = rgb[0];
          buf[i + 1] = rgb[1];
          buf[i + 2] = rgb[2];
          buf[i + 3] = a;
        }
      }
    }
  }
  const WHITE = [255, 255, 255];

  function draw(t, dt) {
    const sub = s.reduced ? 1 : min(4, max(1, round(dt * 60)));
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h || !image) return 0;
    const buf = image.data;
    buf.fill(0); // transparent — giant type shows through the gaps

    const isPhone = stage.clientWidth < 700;
    // Composition: composed subject, deliberate shoulder bleed.
    const k = isPhone ? w * 1.35 : min(h * 1.01, w * 0.75);
    const cx = w * (isPhone ? 0.52 : 0.6);
    const cy = h * (isPhone ? 0.4 : 0.515);
    const step = k / n;
    const breathe = s.reduced ? 1 : 1 + 0.004 * sin(t * 0.55);
    const kk = k * breathe;
    const scale = w / max(stage.clientWidth, 1); // canvas px per CSS px

    const p = s.pointer;
    const px = p.x * w;
    const py = p.y * h;
    const repelR = k * 0.17;
    const repelR2 = repelR * repelR;
    const burst = Math.pow(dissolve, 1.25);
    const swirl = burst * 0.05; // tangential drift while scattered
    let dispSum = 0;

    for (const d of dots) {
      const depth = d.a; // brighter = closer
      // Idle drift: faint dust wanders more than the lit face.
      let x = cx + kk * d.x + parX * depth;
      let y = cy + kk * d.y + parY * depth;
      if (!s.reduced && depth < 0.55) {
        const drift = step * 0.16 * (1.25 - depth);
        x += sin(t * 0.6 + d.phase) * drift;
        y += cos(t * 0.5 + d.phase * 1.7) * drift;
      }

      // Dissolve burst: radial throw + swirl.
      if (burst > 0.001) {
        const dist = burst * d.sd * k;
        x += d.sx * dist - d.sy * swirl * k * d.r;
        y += d.sy * dist + d.sx * swirl * k * d.r;
      }

      // Pointer repel with a spring home.
      let force = 0;
      if (!s.reduced) {
        const dx = x - px;
        const dy = y - py;
        const d2 = dx * dx + dy * dy;
        if (p.active && d2 < repelR2) {
          const fall = 1 - d2 / repelR2;
          force = fall * fall;
          const inv = 1 / (sqrt(d2) || 1);
          d.vu += force * dx * inv * 0.0075;
          d.vv += force * dy * inv * 0.0075;
        }
        for (let i = 0; i < sub; i++) {
          d.vu += -d.u * 0.05 - d.vu * 0.14;
          d.vv += -d.v * 0.05 - d.vv * 0.14;
          d.u += d.vu;
          d.v += d.vv;
        }
        x += d.u * k;
        y += d.v * k;
        dispSum += abs(d.u) + abs(d.v);
      }

      if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue;
      const radius = step * d.radF * (1 - burst * 0.3 * d.r);
      const alpha = d.alpha * (1 - burst * 0.38 * d.r);

      if (force * (0.55 + 0.8 * d.r) > 0.24) {
        // Lime near the pointer core only — a wide threshold paints a
        // hard ring at the repel boundary.
        stamp(buf, w, h, x, y, radius * 1.08, max(alpha, 255 * (0.25 + 0.75 * force)), LIME_RGB);
      } else if (burst > 0.25 && d.r > 0.965) {
        stamp(buf, w, h, x, y, radius, max(alpha, 200), LIME_RGB); // lime sparks
      } else {
        stamp(buf, w, h, x, y, radius, alpha, WHITE);
      }
    }

    ctx.putImageData(image, 0, 0);
    return dispSum / dots.length;
  }

  resize();

  if (s.reduced) {
    // Static formed portrait; HUD still reports the real state.
    updateHud(0, 0, performance.now() + 1000);
    return;
  }

  s.loop((t) => {
    const dt = min(max(t - lastT, 0.001), 0.05);
    lastT = t;

    // Dissolve spring: burst energy decays, portrait re-forms (~2.5s).
    dissolveVel += (-dissolve * 3.2 - dissolveVel * 2.4) * dt;
    dissolve = min(1, max(0, dissolve + dissolveVel * dt));

    // Parallax: bright (close) points shift more against the pointer;
    // a slow sway keeps it alive before the first pointer move.
    const p = s.pointer;
    const scale = canvas.width / max(stage.clientWidth, 1);
    const targetX = (p.active ? (p.x - 0.5) * -26 : sin(t * 0.14) * 7) * scale;
    const targetY = (p.active ? (p.y - 0.5) * -16 : cos(t * 0.11) * 5) * scale;
    const ease = min(1, dt * 2.8);
    parX += (targetX - parX) * ease;
    parY += (targetY - parY) * ease;

    const avgDisp = draw(t, dt);

    // Scatter metric 0..1: dissolve dominates, pointer brush adds.
    const raw = min(1, max(dissolve, sqrt(avgDisp) * 0.72));
    metric += (raw - metric) * min(1, dt * 11);
    const rising = metric > prevMetric + 0.0015;
    const falling = metric < prevMetric - 0.0015;
    prevMetric = metric;
    if (metric < 0.05) state = 0;
    else if (rising || dissolveVel > 0.03 || (p.active && !falling)) state = 1;
    else state = 2;
    updateHud(metric, state, performance.now());
  }, 60);
}

run(portrait);
