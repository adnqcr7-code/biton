import { run } from '/sites/motion/input.js';
import * as T from './three.js';
export function lens(s) {
  const { stage, pointer: p } = s;
  s.caption('Scroll / Drag', '50 mm   ƒ 1.4');
  const input = document.createElement('input');
  input.id = 'scrub';
  input.type = 'range';
  input.min = 0;
  input.max = 1000;
  input.value = 0;
  input.ariaLabel = 'Lens assembly timeline';
  stage.append(input);
  let progress = 0,
    goal = 0;
  input.oninput = () => (goal = input.value / 1000);
  s.scroll((_, delta) => {
    goal = Math.max(0, Math.min(1, goal + delta));
    input.value = goal * 1000;
  });
  const canvas = document.createElement('canvas');
  stage.append(canvas);
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return fallback(s, canvas, () => goal);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 80);
  cam.position.z = 25;
  const mount = new T.Group();
  scene.add(mount);
  const parts = Array.from({ length: 9 }, () => new T.Group());
  mount.add(...parts);
  let w,
    h,
    px,
    py,
    dirty = true,
    last = 0;
  function size() {
    dirty = true;
    w = stage.clientWidth;
    h = stage.clientHeight;
    renderer.setPixelRatio(Math.min(1.4, devicePixelRatio, 1400 / Math.max(w, h)));
    renderer.setSize(w, h, false);
  }
  size();
  s.on(window, 'resize', size);
  // Studio softboxes reflected in the anodized parts and coated glass.
  const map = document.createElement('canvas');
  map.width = 1024;
  map.height = 512;
  const ctx = map.getContext('2d');
  ctx.fillStyle = '#16181f';
  ctx.fillRect(0, 0, 1024, 512);
  for (const [x, y, a, b, fill] of [
    [0, 30, 400, 80, '#fff'],
    [132, 40, 50, 400, '#cfe5ff'],
    [640, 160, 30, 290, '#fff'],
    [790, 40, 205, 210, '#fff'],
    [300, 360, 100, 48, '#869fef'],
  ]) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, a, b);
  }
  const env = new T.CanvasTexture(map);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  const key = new T.DirectionalLight(0xfff4e2, 3.3);
  key.position.set(-3, 5, 4);
  const rim = new T.DirectionalLight(0xc8dcff, 4);
  rim.position.set(3, 1, -3);
  scene.add(key, rim, new T.AmbientLight(0xffffff, 0.7));
  const metal = (color, roughness = 0.25, metalness = 0.8) =>
    new T.MeshPhongMaterial({
      color,
      shininess: 90,
      envMap: env,
      combine: T.MixOperation,
      reflectivity: metalness * (0.45 - roughness * 0.5),
      specular: 0x535866,
      side: T.DoubleSide,
    });
  const black = metal(0x25272c),
    rubber = metal(0x13151a, 0.55, 0.25),
    silver = metal(0xe0e2e5, 0.19),
    red = metal(0xff470b, 0.25, 0.36),
    gold = metal(0xf5af51);
  function mesh(i, g, m, z) {
    const obj = new T.Mesh(g, m);
    obj.position.z = z;
    parts[i].add(obj);
    return obj;
  }
  function ring(i, r, inside, depth, z, m = black) {
    const b = Math.min(0.018, depth / 4, (r - inside) / 4),
      f = depth / 2;
    const shape = [
      [inside, -f],
      [r - b, -f],
      [r, b - f],
      [r, f - b],
      [r - b, f],
      [inside, f],
      [inside, -f],
    ];
    const g = new T.LatheGeometry(
      shape.map(([x, y]) => new T.Vector2(x, y)),
      112,
    );
    g.rotateX(Math.PI / 2);
    mesh(i, g, m, z);
  }
  function ribs(i, n, r, z, h, m) {
    const g = new T.BoxGeometry(0.019, 0.032, h),
      inst = new T.InstancedMesh(g, m, n),
      obj = new T.Object3D();
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n;
      obj.rotation.z = a;
      obj.position.set(-r * Math.sin(a), r * Math.cos(a), z);
      obj.updateMatrix();
      inst.setMatrixAt(j, obj.matrix);
    }
    parts[i].add(inst);
  }
  ring(0, 1.01, 0.65, 0.19, -1.32, silver);
  ring(0, 0.8, 0.6, 0.12, -1.46);
  ribs(0, 20, 0.97, -1.21, 0.035, gold);
  ring(1, 1.12, 0.68, 0.49, -0.97);
  ring(1, 1.135, 0.99, 0.05, -1.14, silver);
  ribs(1, 130, 1.117, -0.94, 0.32, rubber);
  ring(2, 1.08, 0.67, 0.16, -0.63);
  ring(2, 1.1, 1, 0.055, -0.64, red);
  ring(3, 0.97, 0.66, 0.14, -0.46, silver);
  ring(4, 1.05, 0.72, 0.12, -0.32);
  ring(4, 1.06, 1, 0.025, -0.32, gold);
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5,
      blade = mesh(4, new T.CircleGeometry(0.42, 32), metal(j % 2 ? 0x41454c : 0x30343b), -0.32 + j * 0.001);
    blade.scale.x = 0.55;
    blade.rotation.z = a + 0.55;
    blade.position.x = 0.59 * Math.cos(a);
    blade.position.y = 0.59 * Math.sin(a);
  }
  ring(5, 1.17, 0.81, 0.79, 0.14, rubber);
  ribs(5, 184, 1.176, 0.14, 0.72, black);
  ring(5, 1.19, 1.07, 0.06, -0.21);
  ring(6, 1.16, 0.85, 0.2, 0.65);
  ring(6, 1.17, 1, 0.034, 0.7, silver);
  ring(7, 1.14, 0.92, 0.26, 0.89);
  ring(7, 1.15, 1, 0.035, 0.82, red);
  ring(8, 1.16, 0.9, 0.26, 1.16);
  ribs(8, 160, 1.16, 1.15, 0.22, black);
  for (let j = 0; j < 6; j++)
    ring(8, 0.91 - j * 0.019, 0.88 - j * 0.019, 0.025, 1.27 - j * 0.02, j % 2 ? black : rubber);
  for (const [i, z, r] of [
    [2, -0.62, 0.69],
    [3, -0.47, 0.69],
    [6, 0.64, 0.86],
    [7, 0.9, 0.93],
    [8, 1.14, 0.81],
  ]) {
    const glass = metal(i === 8 ? 0x191533 : 0x176382, 0.055, 0.75);
    glass.transparent = true;
    glass.opacity = i === 8 ? 0.88 : 0.62;
    const lens = mesh(i, new T.SphereGeometry(r, 72, 36), glass, z);
    lens.scale.z = 0.18;
  }
  const face = document.createElement('canvas');
  face.width = face.height = 1024;
  const ink = face.getContext('2d');
  ink.translate(512, 512);
  ink.fillStyle = 'white';
  ink.font = 'bold 36px sans-serif';
  ink.textAlign = 'center';
  const label = 'FORM   OPTICS     •     50 mm   1:1.4     •     ASPHERICAL      •      Ø 77      •      ';
  for (const char of label) {
    ink.fillText(char, 0, -421);
    ink.rotate((2 * Math.PI) / label.length);
  }
  const text = new T.CanvasTexture(face);
  mesh(8, new T.PlaneGeometry(2.33, 2.33), new T.MeshBasicMaterial({ map: text, transparent: true }), 1.295);
  s.loop((t) => {
    if (!dirty && Math.abs(goal - progress) < 0.001 && p.x === px && p.y === py) return;
    dirty = false;
    px = p.x;
    py = p.y;
    const dt = Math.min(0.3, t - last);
    last = t;
    progress += s.reduced ? goal - progress : (goal - progress) * (1 - Math.exp(-dt * 11));
    const f = separation(progress),
      vertical = w / h < 1;
    const range = Math.max(
      2.55 + f * (vertical ? 4.55 : 3.6),
      (vertical ? h / w : w / h) * (1.92 + f * 1.12),
    );
    cam.top = vertical ? range : (range * h) / w;
    cam.bottom = -cam.top;
    cam.right = (cam.top * w) / h;
    cam.left = -cam.right;
    cam.updateProjectionMatrix();
    mount.rotation.order = 'ZXY';
    mount.rotation.set(
      0.38 + (p.y - 0.5) * 0.32,
      -0.84 - f * 0.33 + (p.x - 0.5) * 0.3,
      vertical ? 1.04 + 0.23 * f : -0.12,
    );
    parts.forEach((part, i) => {
      part.position.z = (i - 4) * 1.02 * f;
      part.rotation.z = f * i * 0.19;
    });
    renderer.render(scene, cam);
  }, 35);
  s.signal.addEventListener('abort', () => {
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    env.dispose();
    text.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  });
}
function separation(t) {
  const v = Math.min(1, Math.max(0, (Math.min(t, 1 - t) - 0.035) * 2.95));
  return v * v * (3 - 2 * v);
}
function fallback(s, canvas, get) {
  const c = canvas.getContext('2d');
  s.loop(() => {
    const w = (canvas.width = s.stage.clientWidth),
      h = (canvas.height = s.stage.clientHeight),
      f = separation(get());
    const r = Math.min(Math.min(w, h) * 0.29, Math.max(w, h) / (4 + 6 * f));
    c.translate(w / 2, h / 2);
    c.rotate(w > h ? -0.3 : -1.35);
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * r * (0.18 + f * 0.74),
        g = c.createLinearGradient(0, -r, 0, r);
      ['#181921', '#666975', '#15171c', '#090a11', '#424451'].forEach((v, j) => g.addColorStop(j / 4, v));
      c.fillStyle = i === 3 ? '#ff5121' : g;
      for (let k = 0; k < r * 0.18; k++) {
        c.beginPath();
        c.ellipse(x + k, 0, r * 0.54, r, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = '#aaa';
      c.stroke();
      c.fillStyle = i === 8 ? '#262451' : '#101116';
      c.beginPath();
      c.ellipse(x + r * 0.18, 0, r * 0.44, r * 0.84, 0, 0, Math.PI * 2);
      c.fill();
    }
  }, 25);
}

run(lens);
