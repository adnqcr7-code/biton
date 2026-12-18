// Parallax depth — Glasshouse cover. Layers (.layer[data-depth]) drift
// against the pointer so the flat cover separates into depth instantly.
//
// Travel is NOT depth-as-pixels any more. Depth values from the HTML are
// remapped around a pivot plane (depth ~9) and amplified:
//   effective = clamp(depth * 2.2 - 20, -14, 88)
//   bg 6 -> -6.8 (counter-moves WITH the cursor, opposite the foreground)
//   masthead 16 -> 15.2, subject 26 -> 37.2, leaves 46 -> 81.2
// So at a screen edge the leaves sit ~88px away from where the background
// went (was 40px), and a left-to-right cursor sweep moves the foreground
// ~162px against the background's ~14px the other way. The clamp keeps a
// future depth retune in the HTML from travelling past the CSS overscan
// (.layer inset -6%, leaves img 124vw, bg img scale 1.18).
// Scrolling boosts separation a further 1.45x (leaves max ~118px, still
// inside the ~154px desktop / ~146px phone leaves overscan).
//
// Motion is a slightly under-damped spring (omega 12, zeta 0.72) instead
// of the old exponential lag (tau ~213ms): the layers start moving the
// frame the cursor does, arrive in ~250ms, and overshoot a few px before
// settling — the springy Anime.js feel. --sep/--mx/--my on <main> are
// kept for cover.css (masthead depth-text shadow); --sep now derives
// directly from position with no extra smoothing lag, so the shadow and
// the subject/leaves scale step out in sync with the travel.
import { run } from '/sites/motion/input.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

run(({ stage, pointer, loop, reduced, scroll }) => {
  const main = stage; // <main class="cover">
  if (!main) return;

  // Only real layers move. Text furniture (.coverlines, .annotations,
  // .depth-meter, .barcode-wrap) is gone from the DOM and must never be
  // driven by this code even if an older copy of the page still has it.
  const layers = [...main.querySelectorAll('.layer[data-depth]')].map((el) => {
    const depth = parseFloat(el.dataset.depth) || 0;
    return {
      el,
      travel: clamp(depth * 2.2 - 20, -14, 88),
      // Foreground grows toward the viewer as it separates; the subject
      // grows most, the background barely breathes.
      grow: el.classList.contains('subject')
        ? 0.065
        : el.classList.contains('leaves')
          ? 0.045
          : el.classList.contains('masthead')
            ? 0.012
            : 0.01,
    };
  });
  for (const { el } of layers) el.style.willChange = 'transform';

  // Spring state. mx/my are -1..1 (pointer offset from centre, doubled).
  // Start pre-separated so the depth reads on first paint, before the
  // idle drift or the cursor takes over.
  let mx = 0.35;
  let my = 0.18;
  let vx = 0;
  let vy = 0;
  let boost = 0; // smoothed scroll amount, 0..1
  let scrollAmount = 0;
  let lastVarsText = '';

  scroll((amount) => {
    scrollAmount = clamp(amount, 0, 1);
  });

  function render() {
    const mult = 1 + boost * 0.45; // scroll separates layers up to 1.45x
    const sep = clamp(Math.hypot(mx, my) * 1.12 * (1 + boost * 0.3), 0, 1);
    for (const { el, travel, grow } of layers) {
      const x = -mx * travel * mult;
      const y = -my * travel * 0.68 * mult;
      const scale = 1 + sep * grow;
      el.style.transform =
        `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    }
    const varsText = `${sep.toFixed(3)}|${mx.toFixed(3)}|${my.toFixed(3)}`;
    if (varsText !== lastVarsText) {
      lastVarsText = varsText;
      main.style.setProperty('--sep', sep.toFixed(3));
      main.style.setProperty('--mx', mx.toFixed(3));
      main.style.setProperty('--my', my.toFixed(3));
    }
  }

  if (reduced) {
    // Static composed cover: layers pre-separated, no drift, no readout.
    mx = 0.6;
    my = 0.35;
    render();
    return;
  }

  const OMEGA = 12; // spring stiffness (rad/s)
  const ZETA = 0.72; // under-damped: a few px of overshoot, then settle
  let prevT = null;
  loop((t) => {
    // dt cap is generous (sub-stepping keeps the spring stable) so the
    // motion tracks in wall-clock time even if frames drop to ~10fps.
    const dt = prevT === null ? 1 / 60 : clamp(t - prevT, 0.001, 0.1);
    prevT = t;

    // Target: pointer position the moment it moves (first move takes
    // over immediately — the spring has no idle-blend delay), or a slow
    // gentle idle drift when untouched so the cover breathes.
    const tx = pointer.active
      ? clamp((pointer.x - 0.5) * 2, -1, 1)
      : Math.sin(t * 0.32) * 0.45;
    const ty = pointer.active
      ? clamp((pointer.y - 0.5) * 2, -1, 1)
      : Math.cos(t * 0.24) * 0.32;

    // Semi-implicit spring integration, sub-stepped so a dropped frame
    // (dt up to 100ms) can't make it explode or jitter.
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      vx += (OMEGA * OMEGA * (tx - mx) - 2 * ZETA * OMEGA * vx) * h;
      vy += (OMEGA * OMEGA * (ty - my) - 2 * ZETA * OMEGA * vy) * h;
      mx += vx * h;
      my += vy * h;
    }
    boost += (scrollAmount - boost) * (1 - Math.exp(-dt * 8));

    render();
  });
});
