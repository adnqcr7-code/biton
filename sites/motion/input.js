const $ = (s) => document.querySelector(s);
const stage = $('main'),
  modal = $('dialog');
$('#copy').onclick = async () => {
  const field = $('textarea');
  try {
    await navigator.clipboard.writeText(field.value);
    const label = $('#copy span');
    label.textContent = 'Copied ✓';
    setTimeout(() => (label.textContent = 'Copy prompt'), 1600);
  } catch {
    modal.showModal();
    field.select();
  }
};
export function run(start) {
  const { signal } = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0.5, y: 0.5, down: false, active: false };
  let scrub,
    amount = 0,
    lastY;
  function scroll(delta) {
    amount = Math.max(0, Math.min(1, amount + delta));
    scrub?.(amount, delta);
  }
  function point(e) {
    pointer.x = e.clientX / stage.clientWidth;
    pointer.y = e.clientY / stage.clientHeight;
    pointer.active = true;
  }
  on(stage, 'pointerdown', (e) => {
    if (e.target.closest('button,input')) return;
    point(e);
    pointer.down = true;
    lastY = e.clientY;
    stage.setPointerCapture(e.pointerId);
  });
  on(stage, 'pointermove', (e) => {
    point(e);
    if (pointer.down) {
      scroll((lastY - e.clientY) / stage.clientHeight);
      lastY = e.clientY;
    }
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(stage, ev, () => (pointer.down = false));
  on(stage, 'pointerleave', () => (pointer.active = false));
  on(window, 'wheel', (e) => {
    if (!modal.open && !e.ctrlKey) scroll((e.deltaY * (e.deltaMode ? 16 : 1)) / 1150);
  });
  on(window, 'keydown', (e) => {
    if (modal.open || e.target.matches('input')) return;
    if (!e.key.startsWith('Arrow')) return;
    pointer.active = true;
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -0.07 : 0.07;
    const axis = e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 'x' : 'y';
    pointer[axis] = Math.min(1, Math.max(0, pointer[axis] + step));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') scroll(e.key === 'ArrowDown' ? 0.08 : -0.08);
  });
  const context = {
    stage,
    signal,
    on,
    pointer,
    reduced,

    scroll(fn) {
      scrub = fn;
    },
    loop(fn, fps = 60) {
      let prev = -1e3;
      function frame(t) {
        if (signal.aborted) return;
        if (!modal.open && t - prev >= 1000 / fps - 1) {
          prev = t;
          fn(reduced ? 0 : t * 0.001);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    },
    caption(left, right = '') {
      for (const [text, cls] of [
        [left, ''],
        [right, 'right'],
      ]) {
        const el = document.createElement('span');
        el.className = 'caption ' + cls;
        el.textContent = text;
        stage.append(el);
      }
    },
  };
  Promise.resolve(start(context)).catch((err) => {
    console.error(err);
    if (!signal.aborted)
      stage.innerHTML =
        '<p class="message">This scene could not load. <button onclick="location.reload()">Retry ↻</button></p>';
  });
}
