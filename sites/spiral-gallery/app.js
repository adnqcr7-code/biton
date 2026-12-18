import { run } from '/sites/motion/input.js';

// Elsewhere — an atlas in orbit.
// Motion only: index.html owns layout/CSS (see TEAM-SPEC DOM contract).
// One borrowed technique, rebuilt vanilla: React Bits "Scroll Velocity"
// style velocity skew — cards lean a few degrees while the orbit is
// moving fast and settle upright at rest.

const ROOT = '/sites/spiral-gallery/';
const TAU = Math.PI * 2;
const STEP = TAU / 10;
const FRONT_ANGLE = Math.PI / 2; // bottom-centre of the ellipse

const ITEMS = [
  { name: 'Faroe Islands', region: 'North Atlantic', coord: '62.0°N 6.8°W', img: 'place0', shape: 'wide',
    desc: 'Grass-roof villages under cliffs that drop straight into cold green water.' },
  { name: 'Kyoto', region: 'Kansai, Japan', coord: '35.0°N 135.8°E', img: 'place1', shape: 'tall',
    desc: 'A five-storey pagoda holding its colour against the maple season.' },
  { name: 'Namib', region: 'Namibia', coord: '24.7°S 15.3°E', img: 'place2', shape: '',
    desc: "Dunes older than the desert's name, redrawn by wind every night." },
  { name: 'Patagonia', region: 'Argentina', coord: '50.5°S 73.0°W', img: 'place3', shape: '',
    desc: 'Ice calving into a lake the colour of bottled sky.' },
  { name: 'Amalfi', region: 'Campania, Italy', coord: '40.6°N 14.6°E', img: 'place4', shape: 'tall',
    desc: 'Lemon terraces and pastel houses stacked above a working harbour.' },
  { name: 'Iceland', region: 'Highlands', coord: '64.9°N 19.0°W', img: 'place5', shape: 'wide',
    desc: 'A braided river cutting black volcanic sand into green ribbons.' },
  { name: 'Bloom', region: 'Study no. 7', coord: 'Lilium', img: 'art3', shape: 'tall',
    desc: "One lily, lit like a stage prop. The archive's only indoor weather." },
  { name: 'Chrome', region: 'Study no. 8', coord: 'Liquid metal', img: 'art0', shape: '',
    desc: 'A surface that refuses to sit still, even in a photograph.' },
  { name: 'Apollo', region: 'Study no. 9', coord: 'Marble', img: 'art2', shape: 'tall',
    desc: 'Two thousand years old and still the best-lit face in the room.' },
  { name: 'Villa', region: 'Study no. 10', coord: 'Modernist house', img: 'villa', shape: 'wide',
    desc: 'Glass, travertine and a pool that mirrors the whole afternoon.' },
];

const pad = (n) => String(n + 1).padStart(2, '0');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// Shortest signed angular distance from a to b, in (-PI, PI].
const angleDelta = (a, b) => ((b - a + Math.PI * 3) % TAU) - Math.PI;

export function spiral(s) {
  const { stage } = s;
  let reduced = s.reduced;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  s.on(mq, 'change', (e) => (reduced = e.matches));

  // --- DOM contract (defensive: fallbacks keep motion alive if a node is
  // missing, final index.html provides all of them) ---
  const orbit = document.querySelector('#orbit') || stage.appendChild(
    Object.assign(document.createElement('div'), { id: 'orbit' }));
  const panel = document.querySelector('#front-panel');
  const el = {};
  for (const id of ['front-index', 'front-name', 'front-meta', 'front-desc', 'front-coord'])
    el[id] = document.getElementById(id);
  const ticksBox = document.querySelector('#ticks');

  const cards = ITEMS.map((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'orb' + (item.shape ? ' ' + item.shape : '');
    // Anchor at the ellipse centre from the contract; transform offsets from here.
    b.style.position = 'absolute';
    b.style.left = '50%';
    b.style.top = '46%';
    b.dataset.index = i;
    b.setAttribute('aria-label', `Bring ${item.name} to the front`);
    const img = document.createElement('img');
    img.src = ROOT + item.img + '.webp';
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    const tag = document.createElement('span');
    tag.className = 'orb-tag';
    tag.textContent = pad(i);
    tag.setAttribute('aria-hidden', 'true');
    b.append(img, tag);
    orbit.append(b);
    return b;
  });

  const setAnchor = () => {
    const top = stage.clientWidth <= 700 ? '43%' : '46%';
    cards.forEach((c) => (c.style.top = top));
  };
  setAnchor();
  s.on(window, 'resize', setAnchor);

  const ticks = ticksBox ? ITEMS.map((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = pad(i);
    b.setAttribute('aria-label', `Show ${item.name}`);
    b.addEventListener('click', () => select(i));
    ticksBox.append(b);
    return b;
  }) : [];

  // --- State ---
  let rot = FRONT_ANGLE;        // actual rotation (item 0 starts at front)
  let target = rot;             // where rotation is heading (smoothing/inertia)
  let tween = null;             // select animation {from,to,start,dur}
  let front = -1;               // index nearest bottom-centre
  let selected = -1;
  let holdUntil = 0;            // auto-orbit paused until this timestamp
  let hovering = false;         // pointer over a card / panel / ticks
  let focused = false;          // focus inside the stage
  let dragging = false;
  let dragMoved = false;
  let suppressClick = false;
  let vel = 0;                  // smoothed angular velocity, rad/s
  let swapTimer = 0;

  const now = () => performance.now();
  const autoAllowed = () =>
    !reduced && !dragging && !hovering && !focused && !tween && now() >= holdUntil;

  function release() {
    selected = -1;
    holdUntil = 0;
  }

  function select(i) {
    selected = i;
    const dest = FRONT_ANGLE - i * STEP;
    const to = rot + angleDelta(rot, dest); // shortest path
    holdUntil = now() + 4200; // hold at front, then auto-orbit resumes
    if (reduced) {
      tween = null;
      rot = target = to;
      return;
    }
    tween = { from: rot, to, start: now(), dur: 780 };
    target = to;
  }

  // --- Front-piece choreography ---
  function paintPanel(i) {
    const item = ITEMS[i];
    if (el['front-index']) el['front-index'].textContent = `${pad(i)} / 10`;
    if (el['front-name']) el['front-name'].textContent = item.name;
    if (el['front-meta']) el['front-meta'].textContent = `${item.region} · ${item.coord}`;
    if (el['front-desc']) el['front-desc'].textContent = item.desc;
    if (el['front-coord']) el['front-coord'].textContent = item.coord;
  }

  function setFront(i, instant = false) {
    if (i === front) return;
    front = i;
    cards.forEach((c, j) => c.classList.toggle('is-front', j === i));
    ticks.forEach((t, j) => {
      t.classList.toggle('active', j === i);
      if (j === i) t.setAttribute('aria-current', 'true');
      else t.removeAttribute('aria-current');
    });
    clearTimeout(swapTimer);
    if (instant || reduced || !panel) {
      paintPanel(i);
      panel?.classList.remove('swap');
      return;
    }
    panel.classList.add('swap');
    swapTimer = setTimeout(() => {
      paintPanel(i);
      panel.classList.remove('swap');
    }, 150);
  }

  // --- Input: wheel + vertical drag arrive via input.js scroll() ---
  s.scroll((_, delta) => {
    if (dragging) return; // our angular drag owns the pointer; ignore echo
    tween = null;
    release();
    target += delta * 3.4;
  });

  // Angular drag: grab the orbit and turn it around its centre, so the
  // piece under the pointer follows the pointer. Works from cards too
  // (input.js ignores drags starting on buttons).
  let dragId = null, lastPointerAngle = 0, lastDragT = 0, dragVel = 0, downX = 0, downY = 0;

  function pointerAngle(e) {
    const r = stage.getBoundingClientRect();
    const phone = r.width <= 700;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * (phone ? 0.43 : 0.46);
    const rx = r.width * (phone ? 0.40 : 0.41);
    const ry = r.height * (phone ? 0.30 : 0.34);
    const dx = (e.clientX - cx) / rx;
    const dy = (e.clientY - cy) / ry;
    return { angle: Math.atan2(dy, dx), radius: Math.hypot(dx, dy) };
  }

  s.on(stage, 'pointerdown', (e) => {
    if (e.target.closest('#ticks, header, dialog, a, #copy')) return;
    dragId = e.pointerId;
    dragging = true;
    dragMoved = false;
    dragVel = 0;
    downX = e.clientX;
    downY = e.clientY;
    lastPointerAngle = pointerAngle(e).angle;
    lastDragT = now();
    tween = null;
  });

  s.on(stage, 'pointermove', (e) => {
    if (!dragging || e.pointerId !== dragId) return;
    if (!dragMoved && Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
      dragMoved = true;
      release();
      try { stage.setPointerCapture(e.pointerId); } catch { /* already captured */ }
    }
    if (!dragMoved) return;
    const { angle, radius } = pointerAngle(e);
    let d = angleDelta(lastPointerAngle, angle);
    if (radius < 0.25) d = 0; // too close to centre: angle is noise
    lastPointerAngle = angle;
    const t = now();
    const dt = Math.max(1, t - lastDragT) / 1000;
    lastDragT = t;
    if (d) {
      target += d;
      dragVel = dragVel * 0.7 + (d / dt) * 0.3;
    }
  });

  const endDrag = (e) => {
    if (!dragging || (e.pointerId !== undefined && e.pointerId !== dragId)) return;
    dragging = false;
    dragId = null;
    if (dragMoved) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 80);
      if (!reduced) target += clamp(dragVel, -3.5, 3.5) * 0.32; // fling
    }
    dragMoved = false;
  };
  s.on(stage, 'pointerup', endDrag);
  s.on(stage, 'pointercancel', endDrag);

  // Clicks: card selects, empty space releases.
  s.on(stage, 'click', (e) => {
    if (suppressClick) return;
    const card = e.target.closest('.orb');
    if (card) select(Number(card.dataset.index));
    else if (!e.target.closest('#ticks, header, dialog, a, button')) release();
  });

  // Hover/focus pause (interactive parts, so the orbit still drifts
  // while the pointer merely rests on the page).
  const hoverSel = '.orb, #front-panel, #ticks';
  s.on(stage, 'pointerover', (e) => { if (e.target.closest(hoverSel)) hovering = true; });
  s.on(stage, 'pointerout', (e) => {
    if (e.target.closest(hoverSel) && !e.relatedTarget?.closest?.(hoverSel)) hovering = false;
  });
  // Keyboard focus pauses the drift; a mouse click's focus does not
  // (the post-select hold covers that case).
  s.on(stage, 'focusin', (e) => (focused = !!e.target.matches?.(':focus-visible')));
  s.on(stage, 'focusout', (e) => { if (!stage.contains(e.relatedTarget)) focused = false; });

  s.on(window, 'keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.target.matches?.('input, textarea') || document.querySelector('dialog')?.open) return;
    e.preventDefault();
    const base = selected >= 0 ? selected : front;
    select((base + (e.key === 'ArrowRight' ? 1 : -1) + 10) % 10);
  });

  // --- Render loop ---
  let lastT = now();
  setFront(0, true);

  s.loop(() => {
    const t = now();
    const dt = clamp((t - lastT) / 1000, 0, 0.05);
    lastT = t;
    const prevRot = rot;

    if (tween) {
      const k = clamp((t - tween.start) / tween.dur, 0, 1);
      // Spring settle (anime.js/GSAP feel, rebuilt vanilla): easeOutBack
      // with a small constant overshoots a degree or two past front,
      // then settles — never enough to flip the front piece.
      const sBack = 1.0;
      const ease = 1 + (sBack + 1) * Math.pow(k - 1, 3) + sBack * Math.pow(k - 1, 2);
      rot = target = tween.from + (tween.to - tween.from) * ease;
      if (k >= 1) tween = null;
    } else {
      if (autoAllowed()) target += 0.05 * dt; // slow drift, ~0.05 rad/s
      const rate = reduced ? 60 : dragging ? 22 : 6.5;
      rot += (target - rot) * (1 - Math.exp(-rate * dt));
      if (Math.abs(target - rot) < 1e-5) rot = target;
    }

    if (dt > 0) {
      const instVel = (rot - prevRot) / dt;
      vel += (instVel - vel) * (1 - Math.exp(-8 * dt));
    }
    // Scroll-velocity lean: subtle, only while actually moving.
    const skew = reduced ? 0 : clamp(-vel * 1.7, -4, 4);

    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const phone = w <= 700;
    const rx = w * (phone ? 0.40 : 0.41);
    const ry = h * (phone ? 0.30 : 0.34);

    let best = 0, bestSin = -Infinity;
    for (let i = 0; i < 10; i++) {
      const a = rot + i * STEP;
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      if (sin > bestSin) { bestSin = sin; best = i; }
      const spiralR = 0.74 + (0.32 * i) / 9; // 0.74 -> 1.06
      const depth = (sin + 1) / 2;            // 0 back, 1 front
      const scale = 0.6 + depth * 0.65;       // 0.60 back -> 1.25 front
      const x = cos * rx * spiralR;
      const y = sin * ry * spiralR;
      const tilt = -cos * 7;
      const card = cards[i];
      card.style.transform =
        `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` +
        ` rotate(${tilt.toFixed(2)}deg) skewX(${(skew * (0.35 + depth * 0.65)).toFixed(2)}deg)` +
        ` scale(${scale.toFixed(3)})`;
      card.style.opacity = (0.75 + depth * 0.25).toFixed(3);
      // Back cards behind centre statement (~z20), front cards above it.
      card.style.zIndex = sin > 0 ? 25 + Math.round(sin * 10) : 5 + Math.round((sin + 1) * 10);
    }
    setFront(best);
  });
}

run(spiral);
