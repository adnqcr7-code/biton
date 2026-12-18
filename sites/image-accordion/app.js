import { run } from '/sites/motion/input.js';

const root = '/sites/image-accordion/';

// Six latitudes, north to south is NOT the order — the strip order is the
// visual rhythm (green, forest, red, ice, coast, black sand). Data is
// well-known geography only: coords, terrain, season, typical temperature.
const places = [
  {
    name: 'Faroe Islands',
    country: 'Denmark',
    lat: '62.0°N',
    coords: '62.0°N 6.8°W',
    desc: 'Grass roofs and sea cliffs between Iceland and Norway — 18 islands where the weather changes by the hour and sheep outnumber people.',
    terrain: 'Sea cliffs · grass',
    best: 'May – Sep',
    temp: '3 – 11°C',
  },
  {
    name: 'Kyoto',
    country: 'Japan',
    lat: '35.0°N',
    coords: '35.0°N 135.8°E',
    desc: "A five-storey pagoda in cedar forest. Japan's old capital packs 17 UNESCO sites into one quiet basin of hills.",
    terrain: 'Cedar forest · temples',
    best: 'Mar – Apr',
    temp: '5 – 28°C',
  },
  {
    name: 'Namib',
    country: 'Namibia',
    lat: '24.7°S',
    coords: '24.7°S 15.3°E',
    desc: "Some of Earth's tallest dunes, rust-red with iron oxide, in one of its oldest deserts — Atlantic fog keeps it alive.",
    terrain: 'Red sand dunes',
    best: 'May – Oct',
    temp: '12 – 30°C',
  },
  {
    name: 'Patagonia',
    country: 'Argentina',
    lat: '50.5°S',
    coords: '50.5°S 73.0°W',
    desc: 'Blue ice calving into a milky lake at the foot of the Andes — granite towers, hard wind, and a glacier that still advances.',
    terrain: 'Glacier · granite',
    best: 'Nov – Mar',
    temp: '0 – 15°C',
  },
  {
    name: 'Amalfi',
    country: 'Italy',
    lat: '40.6°N',
    coords: '40.6°N 14.6°E',
    desc: 'Lemon terraces and pastel towns stacked on a cliff coast — one narrow road, 50 kilometres, no straight lines.',
    terrain: 'Cliff coast · terraces',
    best: 'Apr – Jun',
    temp: '10 – 29°C',
  },
  {
    name: 'Highlands',
    country: 'Iceland',
    lat: '64.9°N',
    coords: '64.9°N 19.0°W',
    desc: 'Braided glacial rivers cut black volcanic sand in an interior with no towns and no trees — just summer roads and river crossings.',
    terrain: 'Volcanic highland',
    best: 'Jun – Sep',
    temp: '0 – 12°C',
  },
];

const DEFAULT_ACTIVE = 1; // Kyoto — warm centre against the cold strips either side.

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function accordion(s) {
  const { stage, on, reduced } = s;

  // Preload every panel photo up front so expansion never waits on decode.
  places.forEach((_, i) => {
    const img = new Image();
    img.src = `${root}place${i}.webp`;
    if (img.decode) img.decode().catch(() => {});
  });

  const panels = el('div', 'panels');
  panels.style.setProperty('--px', '0px');
  panels.style.setProperty('--py', '0px');

  const buttons = places.map((place, i) => {
    const b = el('button', 'panel');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', `${place.name}, ${place.country}, ${place.lat}`);

    const ph = el('div', 'ph');
    ph.style.backgroundImage = `url("${root}place${i}.webp")`;

    const strip = el('span', 'strip', `${String(i + 1).padStart(2, '0')} — ${place.lat}`);

    const card = el('div', 'card');
    const kicker = el('span', 'kicker', `${place.country} · ${place.coords}`);
    const name = el('strong', '', place.name);
    const desc = el('p', '', place.desc);
    const data = el('ul', 'data');
    const rows = [
      ['LAT', place.coords],
      ['TERRAIN', place.terrain],
      ['BEST', place.best],
      ['TEMP', place.temp],
    ];
    rows.forEach(([label, value], r) => {
      const li = el('li');
      // Rows cascade after the card text; CSS reads --d as transition-delay.
      li.style.setProperty('--d', reduced ? '0ms' : `${370 + r * 55}ms`);
      li.append(el('b', '', label), el('span', '', value));
      data.append(li);
    });

    // Stagger hook: kicker -> name -> description -> data, timed to land
    // while the flex expansion is still travelling.
    [kicker, name, desc, data].forEach((child, c) => {
      child.style.setProperty('--d', reduced ? '0ms' : `${[120, 190, 280, 370][c]}ms`);
    });
    card.append(kicker, name, desc, data);

    b.append(ph, el('div', 'shade'), strip, card);
    panels.append(b);
    return b;
  });

  const giant = el('div', 'giant');
  giant.setAttribute('aria-hidden', 'true');
  [...'MERIDIAN'].forEach((letter, i) => {
    const span = el('span', '', letter);
    span.style.setProperty('--i', String(i)); // bonus hook for letter stagger
    giant.append(span);
  });

  const foot = el('div', 'foot');
  const hint = el('span', 'hint', 'Hover or tap a latitude');
  const counter = el('span', 'counter');
  counter.setAttribute('aria-hidden', 'true');
  foot.append(hint, counter);

  stage.append(panels, giant, foot);

  let active = -1;
  function select(i, { focus = false } = {}) {
    if (i === active) {
      if (focus) buttons[i].focus({ preventScroll: true });
      return;
    }
    active = i;
    buttons.forEach((b, j) => {
      const isActive = j === i;
      b.classList.toggle('is-active', isActive);
      b.setAttribute('aria-pressed', String(isActive));
    });
    panels.dataset.active = String(i); // bonus hook, e.g. giant-letter highlight
    counter.textContent = `${String(i + 1).padStart(2, '0')} / ${String(places.length).padStart(2, '0')}`;
    if (focus) buttons[i].focus({ preventScroll: true });
  }

  buttons.forEach((b, i) => {
    on(b, 'pointerenter', (e) => {
      if (e.pointerType === 'mouse') select(i);
    });
    on(b, 'focus', () => select(i));
    on(b, 'click', () => select(i));
  });

  // Arrow keys walk the strip (Left/Right on desktop, Up/Down when stacked
  // on phone), wrapping at both ends; Home/End jump. stopPropagation keeps
  // the harness's own arrow handling from also nudging its pointer state.
  on(panels, 'keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let next = null;
    if (step) next = (active + step + places.length) % places.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = places.length - 1;
    if (next == null) return;
    e.preventDefault();
    e.stopPropagation();
    select(next, { focus: true });
  });

  // Subtle photo parallax on the active panel: max 12px across, 8px down,
  // image drifts against the cursor. Mouse only, rAF-throttled, and never
  // under reduced motion (base.css also kills transitions there).
  if (!reduced) {
    let raf = 0;
    let lastEvent = null;
    on(stage, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      lastEvent = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!lastEvent || s.signal.aborted) return;
        const rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (lastEvent.clientX - rect.left) / rect.width - 0.5;
        const ny = (lastEvent.clientY - rect.top) / rect.height - 0.5;
        panels.style.setProperty('--px', `${(-nx * 24).toFixed(1)}px`);
        panels.style.setProperty('--py', `${(-ny * 16).toFixed(1)}px`);
      });
    });
    on(stage, 'pointerleave', () => {
      lastEvent = null;
      panels.style.setProperty('--px', '0px');
      panels.style.setProperty('--py', '0px');
    });
  }

  select(DEFAULT_ACTIVE);
}

run(accordion);
