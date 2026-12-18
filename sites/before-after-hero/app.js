import { run } from '/sites/motion/input.js';

// Before / after hero: a sunlit villa photo with a coded architectural
// blueprint clipped to the left of a draggable divider.
//
// The blueprint is NOT derived from the photo pixels. It is hand-traced
// linework of the BUILDING ONLY, drawn once on a canvas at the photo's
// natural size (1586x992) so `object-fit: cover` (base.css main > canvas)
// crops/scales it in exact register with the photo underneath. Furniture,
// pool, reflections, trees and sky are simply never drawn: the blueprint
// side is plain cobalt drafting paper + grid wherever the building is not.
//
// Intro (technique borrowed from React Bits' stroke text, rebuilt vanilla):
// the linework draws itself in like a draftsman sketching while the divider
// sweeps 78 -> 50, then settles to solid. Paper/grid and plane fills are
// pre-rendered layers; strokes are recorded segments revealed by pen length,
// so intro frames are two drawImages + a few hundred line segments, and
// after settle there is no per-frame work at all. Reduced motion, or any
// interaction, jumps straight to the solid pre-render.

const W = 1586;
const H = 992;
const INK = '#f4fbff';
const CYAN = '#a5e6ff';
const FAINT = 'rgba(190,230,255,0.55)';

// ---- traced building geometry, image coordinates (1586 x 992) ----
// Upper volume
const A = [324, 113]; // roof front top-left corner
const B = [1406, 406]; // roof front top-right (behind the olive tree in the photo)
const C = [90, 358]; // side wall top back corner
const D = [90, 506]; // side wall bottom back corner
const E = [324, 436]; // front bottom-left corner, sits on the mid slab
const BAND = [[324, 173], [1406, 434]]; // roof band bottom edge / screen head line
const SILL = [[324, 436], [1406, 562]]; // upper floor line on the slab top
const SCREEN_UL = [[378, 186], [585, 236], [585, 466], [378, 442]]; // cedar screen, upper left
const SCREEN_UR = [[950, 324], [1085, 356], [1085, 524], [950, 509]]; // cedar screen, upper right
const GLASS_UM = [[585, 292], [950, 352], [950, 509], [585, 466]]; // upper glazing, middle
const GLASS_UR = [[1085, 382], [1255, 412], [1255, 544], [1085, 524]]; // upper glazing, right
const RAIL = [[585, 408], [1255, 498]]; // balcony glass rail top
// Mid cantilever slab
const G = [234, 429]; // slab front top-left corner
const Hh = [1561, 565]; // slab front top-right
const G2 = [234, 510]; // slab front bottom-left
const H2 = [1561, 617]; // slab front bottom-right
const T = [34, 552]; // slab left tip, top
const T2 = [34, 601]; // slab left tip, bottom
// Lower volume (recessed under the slab)
const HEAD_L = [[320, 592], [585, 570]]; // lower side-plane head line
const HEAD_F = [[585, 570], [1406, 610]]; // lower front-plane head line
const BASE = [[320, 762], [1406, 738]]; // building base / terrace line
const GLASS_LL = [[320, 592], [470, 580], [470, 760], [320, 762]]; // lower glazing, left (side)
const SCREEN_LL = [[470, 556], [585, 562], [585, 759], [470, 760]]; // cedar screen, lower left
const GLASS_LM = [[585, 570], [1085, 594], [1085, 748], [585, 759]]; // lower glazing, middle
const GLASS_LR = [[1085, 594], [1255, 603], [1255, 744], [1085, 748]]; // lower glazing, right
const SCREEN_LR = [[1255, 590], [1406, 610], [1406, 738], [1255, 744]]; // cedar screen, lower right
const PIER_R = [[1468, 614], [1508, 618], [1508, 734], [1468, 730]]; // stone pier, far right

const lerp = (a, b, t) => a + (b - a) * t;
// y on segment p->q at x (for placing verticals between sloping edges)
const yAt = ([p, q], x) => lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0]));

function layer() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
}

function buildBlueprint() {
  const base = layer(); // cobalt paper + grid
  const fills = layer(); // translucent plane shading
  const segments = []; // recorded strokes, in sketch order
  const ctx = base.getContext('2d');
  const fctx = fills.getContext('2d');

  // Cobalt drafting paper with a soft vignette.
  const bg = ctx.createRadialGradient(W * 0.42, H * 0.42, 120, W * 0.5, H * 0.5, W * 0.78);
  bg.addColorStop(0, '#11479f');
  bg.addColorStop(0.55, '#0b3d91');
  bg.addColorStop(1, '#06265e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Fine grid: minor every 40, major every 200.
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.strokeStyle = x % 200 === 0 ? 'rgba(165,215,255,0.16)' : 'rgba(165,215,255,0.07)';
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.strokeStyle = y % 200 === 0 ? 'rgba(165,215,255,0.16)' : 'rgba(165,215,255,0.07)';
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }

  // Fills paint immediately onto their layer; strokes are recorded so the
  // intro can reveal them by cumulative pen length.
  const poly = (pts, { fill, stroke = INK, width = 2.4, dash } = {}) => {
    if (fill) {
      fctx.beginPath();
      pts.forEach(([x, y], i) => (i ? fctx.lineTo(x, y) : fctx.moveTo(x, y)));
      fctx.closePath();
      fctx.fillStyle = fill;
      fctx.fill();
    }
    if (stroke) segments.push({ pts: [...pts, pts[0]], stroke, width, dash });
  };
  const line = (p, q, { stroke = INK, width = 2, dash } = {}) =>
    segments.push({ pts: [p, q], stroke, width, dash });
  // Verticals clipped between a quad's sloping top and bottom edges.
  const verticals = (quad, xs, opts) => {
    const [tl, tr, br, bl] = quad;
    for (const x of xs) line([x, yAt([tl, tr], x)], [x, yAt([bl, br], x)], opts);
  };
  const slats = (quad, step = 13) => {
    const xs = [];
    for (let x = quad[0][0] + step; x < quad[1][0] - 4; x += step) xs.push(x);
    verticals(quad, xs, { stroke: 'rgba(210,240,255,0.85)', width: 1.5 });
  };


  // ---- mid slab (drawn first; upper volume sits on it) ----
  poly([G, Hh, [1406, 562], E, D, T], { fill: 'rgba(255,255,255,0.10)', width: 2.6 }); // slab top / balcony terrace
  poly([G, Hh, H2, G2], { fill: 'rgba(255,255,255,0.06)', width: 3.2 }); // slab front band
  poly([T, G, G2, T2], { fill: 'rgba(255,255,255,0.04)', width: 2.6 }); // slab left end
  poly([G2, H2, [1406, 610], [585, 570], [320, 592], T2], {
    fill: 'rgba(0,18,55,0.38)',
    width: 2.2,
  }); // cantilever soffit
  line([234, 470], [1561, 591], { stroke: FAINT, width: 1.1 }); // stone joint, slab band
  line([234, 492], [1561, 603], { stroke: FAINT, width: 1.1, dash: [9, 7] }); // hidden slab structure
  for (const x of [600, 950, 1300])
    line([x, yAt([G, Hh], x)], [x, yAt([G2, H2], x)], { stroke: FAINT, width: 1.1 });

  // ---- upper volume ----
  poly([C, A, E, D], { fill: 'rgba(255,255,255,0.05)', width: 3.4 }); // travertine side wall
  line([324, 205], [90, 415], { stroke: FAINT, width: 1.1 }); // side wall stone joints
  line([324, 290], [90, 462], { stroke: FAINT, width: 1.1 });
  line([200, 240], [200, 472], { stroke: FAINT, width: 1.1 });
  poly([A, B, BAND[1], BAND[0]], { fill: 'rgba(255,255,255,0.07)', width: 3.4 }); // roof stone band
  poly([[585, 236], [1406, 434], [1406, 442], [1255, 412], [1085, 382], [950, 352], [585, 292]], {
    fill: 'rgba(0,18,55,0.38)',
    stroke: null,
  }); // recessed soffit under the roof band
  line([585, 292], [950, 352], { width: 2 }); // glazing head, middle
  line([1085, 382], [1255, 412], { width: 2 }); // glazing head, right
  line(BAND[0], [378, 186], { width: 2.2 }); // stone header over the left screen
  poly([A, [378, 180], [378, 442], E], { fill: 'rgba(255,255,255,0.05)', width: 2.6 }); // stone pier left of screen

  for (const q of [SCREEN_UL, SCREEN_UR]) {
    poly(q, { fill: 'rgba(0,22,66,0.30)', width: 2.6 });
    slats(q);
  }
  for (const q of [GLASS_UM, GLASS_UR]) poly(q, { fill: 'rgba(125,215,255,0.09)', width: 2.4 });
  verticals(GLASS_UM, [800], { width: 2.2 }); // mullion
  verticals(GLASS_UR, [1152, 1222], { width: 1.8 });
  // Faint glass reflection diagonals (architecture, not interior).
  line([650, 462], [750, 352], { stroke: 'rgba(190,235,255,0.20)', width: 7 });
  line([712, 466], [812, 360], { stroke: 'rgba(190,235,255,0.13)', width: 4 });
  // Balcony rail + posts, running in front of the glazing and right screen.
  line(RAIL[0], RAIL[1], { stroke: CYAN, width: 2 });
  for (let x = 640; x < 1255; x += 110)
    line([x, yAt(RAIL, x)], [x, yAt(SILL, x)], { stroke: 'rgba(165,230,255,0.6)', width: 1.3 });
  line([378, 424], [1255, 526], { stroke: FAINT, width: 1.1, dash: [9, 7] }); // hidden floor structure
  line(SILL[0], SILL[1], { width: 2.6 }); // upper floor line
  line(B, [1406, 562], { width: 2.6 }); // right end of the upper volume

  // ---- lower volume ----
  poly([[320, 592], [585, 570], [1406, 610], [1406, 738], [320, 762]], {
    fill: 'rgba(0,18,55,0.22)',
    stroke: null,
  }); // shaded interior depth behind the glass (empty: no furniture)
  poly(GLASS_LL, { fill: 'rgba(125,215,255,0.09)', width: 2.4 });
  verticals(GLASS_LL, [395], { width: 1.8 });
  poly(SCREEN_LL, { fill: 'rgba(0,22,66,0.30)', width: 2.6 });
  slats(SCREEN_LL, 12);
  poly(GLASS_LM, { fill: 'rgba(125,215,255,0.09)', width: 2.4 });
  poly(GLASS_LR, { fill: 'rgba(125,215,255,0.09)', width: 2.4 });
  poly(SCREEN_LR, { fill: 'rgba(0,22,66,0.30)', width: 2.6 });
  slats(SCREEN_LR, 12);
  // Columns (heavier) and the back wall, faint.
  for (const x of [585, 750, 1085])
    line([x, yAt(HEAD_F, x)], [x, yAt(BASE, x)], { width: 3.2 });
  line([872, 600], [872, 750], { stroke: FAINT, width: 1.3 });
  line([962, 604], [962, 749], { stroke: FAINT, width: 1.3 });
  line([800, 612], [1085, 626], { stroke: FAINT, width: 1.3 }); // back-wall ceiling line
  line([585, 585], [1406, 625], { stroke: FAINT, width: 1.1, dash: [9, 7] }); // hidden ceiling beam
  line(HEAD_L[0], HEAD_L[1], { width: 2.2 });
  line(HEAD_F[0], HEAD_F[1], { width: 2.2 });
  poly(PIER_R, { fill: 'rgba(255,255,255,0.05)', stroke: FAINT, width: 1.8 });

  // ---- ground / terrace line: the one horizontal where building meets ground ----
  line([140, 766], [1520, 735], { width: 3 });
  for (let x = 170; x < 1500; x += 62) {
    const y = yAt([[140, 766], [1520, 735]], x);
    line([x, y + 2], [x - 13, y + 16], { stroke: FAINT, width: 1.2 }); // ground hatch
  }

  for (const seg of segments) {
    seg.len = 0;
    for (let i = 1; i < seg.pts.length; i++)
      seg.len += Math.hypot(seg.pts[i][0] - seg.pts[i - 1][0], seg.pts[i][1] - seg.pts[i - 1][1]);
  }
  const total = segments.reduce((sum, seg) => sum + seg.len, 0);

  // Render at draw-on progress p (0 = blank paper, 1 = solid blueprint).
  function render(target, p) {
    target.lineJoin = 'round';
    target.lineCap = 'round';
    target.drawImage(base, 0, 0);
    target.globalAlpha = Math.min(1, p * 1.5); // plane shading washes in
    target.drawImage(fills, 0, 0);
    target.globalAlpha = 1;
    target.shadowColor = 'rgba(120,210,255,0.35)';
    target.shadowBlur = p >= 1 ? 5 : 0; // glow only once settled
    let budget = total * p;
    for (const seg of segments) {
      if (budget <= 0) break;
      const take = Math.min(seg.len, budget);
      budget -= take;
      target.beginPath();
      let left = take;
      target.moveTo(seg.pts[0][0], seg.pts[0][1]);
      for (let i = 1; i < seg.pts.length && left > 0; i++) {
        const [x0, y0] = seg.pts[i - 1];
        const [x1, y1] = seg.pts[i];
        const d = Math.hypot(x1 - x0, y1 - y0);
        const t = d ? Math.min(1, left / d) : 1;
        target.lineTo(lerp(x0, x1, t), lerp(y0, y1, t));
        left -= d;
      }
      target.strokeStyle = seg.stroke;
      target.lineWidth = seg.width;
      target.setLineDash(seg.dash || []);
      target.stroke();
    }
    target.setLineDash([]);
    target.shadowBlur = 0;
  }

  const solid = layer();
  render(solid.getContext('2d'), 1);
  return { render, solid };
}

export async function compare(s) {
  const { stage } = s;
  const img = new Image();
  img.src = '/sites/before-after-hero/villa.webp';
  img.alt = 'Travertine villa overlooking an infinity pool';
  img.className = 'fill';
  stage.append(img);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.clipPath = 'inset(0 calc(100% - var(--cut)) 0 0)';
  stage.append(canvas);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const blueprint = buildBlueprint();
  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    ctx.drawImage(blueprint.solid, 0, 0); // solid lines; drag only moves the clip
  };

  stage.insertAdjacentHTML(
    'beforeend',
    '<input id="compare" type="range" min="0" max="100" value="50" aria-label="Blueprint coverage"><div id="split"><span><svg viewBox="0 0 34 24"><path d="M13 5 6 12l7 7M21 5l7 7-7 7"/></svg></span></div>',
  );
  const slider = stage.querySelector('#compare');
  const handle = stage.querySelector('#split span');
  s.caption('01 / Blueprint', '02 / Built');

  let interacted = false;
  let intro = null;
  let pulse = null;

  const setCut = (v) => {
    const cut = Math.min(100, Math.max(0, v));
    slider.value = Math.round(cut);
    stage.style.setProperty('--cut', cut + '%');
  };
  const stopIntro = () => {
    interacted = true;
    if (intro) cancelAnimationFrame(intro);
    pulse?.cancel();
    settle(); // grabbing the divider ends the sketch: solid blueprint now
  };

  setCut(50);
  slider.addEventListener('input', () => {
    stopIntro();
    setCut(Number(slider.value));
  });
  slider.addEventListener('keydown', stopIntro);
  // Use the full hit area, including the corners, for the native keyboard slider.
  slider.addEventListener('pointerdown', (e) => {
    stopIntro();
    e.preventDefault();
    slider.focus({ preventScroll: true });
    slider.setPointerCapture(e.pointerId);
    const r = stage.getBoundingClientRect();
    setCut(((e.clientX - r.left) / r.width) * 100);
  });
  slider.addEventListener('pointermove', (e) => {
    if (slider.hasPointerCapture(e.pointerId)) {
      const r = stage.getBoundingClientRect();
      setCut(((e.clientX - r.left) / r.width) * 100);
    }
  });

  // Intro choreography: the linework sketches itself in while the divider
  // sweeps from the blueprint side to 50, then settles solid. Skipped for
  // reduced motion, cancelled the moment the user grabs or keys the slider.
  if (s.reduced) {
    settle();
  } else {
    pulse = handle.animate(
      [
        { boxShadow: '0 4px 30px #0003, 0 0 0 0 rgba(255,255,255,0.45)' },
        { boxShadow: '0 4px 30px #0003, 0 0 0 16px rgba(255,255,255,0)' },
      ],
      { duration: 1400, iterations: 2, easing: 'ease-out', delay: 1500 },
    );
    const from = 78;
    const to = 50;
    const duration = 1600;
    let start = null;
    const frame = (t) => {
      if (interacted || s.signal.aborted) return;
      start ??= t;
      const p = Math.min(1, (t - start) / duration);
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      setCut(lerp(from, to, ease));
      if (p < 1) {
        blueprint.render(ctx, ease);
        intro = requestAnimationFrame(frame);
      } else {
        settle();
      }
    };
    setCut(from);
    blueprint.render(ctx, 0);
    intro = requestAnimationFrame(frame);
  }

  await img.decode().catch(() => {});
}

run(compare);
