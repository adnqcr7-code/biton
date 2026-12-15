import * as THREE from 'three';

const PRICE = 349;
const viewer = document.getElementById('viewer');
const fallback = document.getElementById('viewerFallback');

/* ---------- 3D viewer ---------- */
const COLORWAYS = {
  bone:     { name: 'Bone',     cup: 0xece9e3, band: 0xd8d4cb, cushion: 0x2a2d33, canopy: 0xdcd8cf, stitch: 0x9a958a },
  obsidian: { name: 'Obsidian', cup: 0x2b3038, band: 0x1b1f26, cushion: 0x1d2026, canopy: 0x23272f, stitch: 0x7d8794 },
  storm:    { name: 'Storm',    cup: 0x33587e, band: 0x1c3249, cushion: 0x1a212b, canopy: 0x24425f, stitch: 0x9db8d2 },
};
let colorway = 'bone';

let renderer, scene, camera, phones, accentMats = [];
const matCup = new THREE.MeshPhysicalMaterial({ color: 0x171a1f, metalness: 0.25, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.35, envMapIntensity: 1.1 });
const matPlate = new THREE.MeshPhysicalMaterial({ color: 0x23272e, metalness: 0.9, roughness: 0.3, clearcoat: 0.5, envMapIntensity: 1.35 });
const matBand = new THREE.MeshPhysicalMaterial({ color: 0x101216, metalness: 0.2, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.4, envMapIntensity: 1.0 });
const matCushion = new THREE.MeshPhysicalMaterial({ color: 0x1a1c20, roughness: 0.82, metalness: 0, sheen: 0.6, sheenRoughness: 0.6, sheenColor: 0x8a93a3, envMapIntensity: 0.55 });
const matMesh = new THREE.MeshStandardMaterial({ color: 0x0c0e11, roughness: 0.95, metalness: 0.1 });
const matYoke = new THREE.MeshStandardMaterial({ color: 0x9aa3ae, metalness: 1.0, roughness: 0.28, envMapIntensity: 1.4 });
const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x2c3138, metalness: 0.9, roughness: 0.38, envMapIntensity: 1.1 });
const matAccent = new THREE.MeshStandardMaterial({ color: 0x062a31, emissive: 0x67e8f9, emissiveIntensity: 1.6, roughness: 0.4 });
accentMats.push(matAccent);
const matCanopy = new THREE.MeshPhysicalMaterial({ color: 0xdcd8cf, roughness: 0.9, metalness: 0, sheen: 0.8, sheenRoughness: 0.55, sheenColor: 0xffffff, side: THREE.DoubleSide, envMapIntensity: 0.5 });
const matLogo = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, opacity: 0.95 });
const matStitch = new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.8, metalness: 0 });

/* Rounded ear-cup shell via lathe profile, then squashed into an oval. */
function cupShell() {
  const pts = [];
  const profile = [
    [0.001, -0.150], [0.20, -0.150], [0.33, -0.142], [0.40, -0.118],
    [0.44, -0.070], [0.455, 0.000], [0.445, 0.070], [0.41, 0.125],
    [0.34, 0.158], [0.22, 0.175], [0.001, 0.182],
  ];
  for (const [x, y] of profile) pts.push(new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(pts, 72);
  geo.rotateZ(Math.PI / 2); // axis -> X, dome faces -X; mirrored per side
  return geo;
}

function logoTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 256, 256);
  x.fillStyle = 'rgba(235,242,248,0.92)';
  x.font = '800 52px system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('ONYX', 128, 118);
  x.fillStyle = 'rgba(103,232,249,0.95)';
  x.beginPath(); x.arc(128, 162, 7, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}


/* Knit-mesh texture for the suspended canopy (AirPods Max inspired). */
function knitTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#c9c9c9';
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(0,0,0,0.45)';
  x.lineWidth = 3;
  for (let i = -256; i < 512; i += 16) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke();
    x.beginPath(); x.moveTo(i + 256, 0); x.lineTo(i, 256); x.stroke();
  }
  x.fillStyle = 'rgba(0,0,0,0.20)';
  for (let a = 0; a < 256; a += 16) for (let b = 0; b < 256; b += 16) {
    x.beginPath(); x.arc(a + 8, b + 8, 2.4, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* Suspended canopy: a sagging strip following the headband arc. */
function canopyGeometry() {
  const segs = 64, width = 0.34, R = 1.005;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = Math.PI * (0.10 + 0.80 * t); // arc, ends tucked near rails
    const sag = Math.sin(t * Math.PI) * 0.055;
    const r = R - sag;
    const cx = Math.cos(a) * r, cy = Math.sin(a) * r;
    for (const zz of [-width / 2, width / 2]) {
      pos.push(cx, cy, zz);
      uv.push(t, zz > 0 ? 1 : 0);
    }
    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/* Concentric brushed-metal texture for the faceplate. */
function brushedTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 256, 256);
  for (let r = 4; r < 180; r += 2) {
    x.strokeStyle = `rgba(0,0,0,${0.05 + (r % 6 === 0 ? 0.10 : 0)})`;
    x.lineWidth = 1;
    x.beginPath(); x.arc(128, 128, r, 0, Math.PI * 2); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function letterTexture(letter) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(220,228,236,0.85)';
  x.font = '800 72px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(letter, 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildPhones() {
  const g = new THREE.Group();

  /* Headband: twin steel rails with a suspended knit canopy between
     them — the signature silhouette. */
  matCanopy.map = knitTexture();
  matCanopy.bumpMap = matCanopy.map;
  matCanopy.bumpScale = 0.6;
  for (const z of [-0.155, 0.155]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.026, 16, 120, Math.PI), matYoke);
    rail.position.z = z;
    g.add(rail);
  }
  const canopy = new THREE.Mesh(canopyGeometry(), matCanopy);
  g.add(canopy);
  /* Rail end caps where arms telescope out. */
  for (const side of [-1, 1]) {
    const capBlock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.20, 0.40), matBand);
    capBlock.position.set(side * 1.04, 0.02, 0);
    capBlock.rotation.z = -side * 0.05;
    g.add(capBlock);
  }

  const shellGeo = cupShell();
  matLogo.map = logoTexture();

  for (const side of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(side * 1.04, -0.34, 0);
    cup.rotation.z = -side * 0.05;
    cup.rotation.y = side * 0.04;

    /* Slider stem from band end. */
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 20), matYoke);
    stem.position.set(0, 0.42, 0);
    cup.add(stem);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.13, 24), matDarkMetal);
    collar.position.set(0, 0.55, 0);
    collar.scale.z = 1.6;
    cup.add(collar);

    /* Fork yoke wrapping the cup, hinge barrels front + back. */
    const fork = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.030, 16, 80, Math.PI), matYoke);
    fork.rotation.y = Math.PI / 2;
    fork.scale.set(1, 1.14, 1);
    cup.add(fork);
    for (const z of [-0.50, 0.50]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 24), matDarkMetal);
      hinge.rotation.x = Math.PI / 2;
      hinge.position.set(0, 0, z * 0.92);
      cup.add(hinge);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.078, 20), matAccent);
      cap.rotation.x = Math.PI / 2;
      cap.position.copy(hinge.position);
      cup.add(cap);
    }

    /* Oval cup shell, dome facing outward. */
    const shell = new THREE.Mesh(shellGeo, matCup);
    shell.scale.set(1, 1.16, 0.94);
    if (side > 0) shell.rotation.y = Math.PI;
    cup.add(shell);

    /* Brushed-metal faceplate inset on the dome. */
    matPlate.map = brushedTexture();
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.36, 0.035, 64), matPlate);
    plate.rotation.z = Math.PI / 2;
    plate.position.x = side * 0.155;
    plate.scale.set(1, 1.16, 0.94);
    cup.add(plate);

    /* Accent rings: bright outer, faint inner. */
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.015, 12, 96), matAccent);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = side * 0.184;
    ring.scale.set(1, 1.16, 0.94);
    cup.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.005, 8, 80), matDarkMetal);
    ring2.rotation.y = Math.PI / 2;
    ring2.position.x = side * 0.186;
    ring2.scale.set(1, 1.16, 0.94);
    cup.add(ring2);

    /* Logo. */
    const logo = new THREE.Mesh(
      new THREE.CircleGeometry(0.20, 40),
      matLogo
    );
    logo.rotation.y = side * Math.PI / 2;
    logo.position.x = side * 0.190;
    logo.scale.set(1, 1.1, 1);
    cup.add(logo);

    /* Seam where shell meets cushion. */
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.012, 10, 80), matDarkMetal);
    seam.rotation.y = Math.PI / 2;
    seam.position.x = -side * 0.115;
    seam.scale.set(1, 1.16, 0.94);
    cup.add(seam);

    /* Plush oval ear cushion + recessed driver mesh inside it. */
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.105, 28, 80), matCushion);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.x = -side * 0.155;
    cushion.scale.set(1, 1.18, 0.95);
    cup.add(cushion);
    const stitchRing = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.006, 6, 90), matStitch);
    stitchRing.rotation.y = Math.PI / 2;
    stitchRing.position.x = -side * 0.225;
    stitchRing.scale.set(1, 1.18, 0.95);
    cup.add(stitchRing);
    const driver = new THREE.Mesh(new THREE.CircleGeometry(0.30, 48), matMesh);
    driver.rotation.y = -side * Math.PI / 2;
    driver.position.x = -side * 0.168;
    driver.scale.set(1, 1.18, 0.95);
    cup.add(driver);
    for (const r of [0.10, 0.17, 0.24]) {
      const meshRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.004, 6, 64), matDarkMetal);
      meshRing.rotation.y = Math.PI / 2;
      meshRing.position.x = -side * 0.172;
      meshRing.scale.set(1, 1.18, 0.95);
      cup.add(meshRing);
    }

    const letter = new THREE.Mesh(
      new THREE.CircleGeometry(0.085, 24),
      new THREE.MeshBasicMaterial({ map: letterTexture(side < 0 ? 'L' : 'R'), transparent: true, opacity: 0.8 })
    );
    letter.rotation.y = -side * Math.PI / 2;
    letter.position.x = -side * 0.176;
    cup.add(letter);

    /* Knurled crown dial on top of the right cup. */
    if (side > 0) {
      const dial = new THREE.Group();
      dial.position.set(0, 0.56, 0.24);
      const dialBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 32), matDarkMetal);
      dial.add(dialBody);
      for (let i = 0; i < 18; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.048, 0.012), matYoke);
        const a = (i / 18) * Math.PI * 2;
        tooth.position.set(Math.cos(a) * 0.056, 0, Math.sin(a) * 0.056);
        dial.add(tooth);
      }
      const dialDot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), matAccent);
      dialDot.position.set(0.04, 0.026, 0);
      dial.add(dialDot);
      cup.add(dial);
      /* USB-C port, bottom of right cup. */
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, 0.085), matMesh);
      port.position.set(0, -0.545, -0.16);
      cup.add(port);
    }

    /* Mic pinholes + control button + LED on the right cup. */
    if (side > 0) {
      for (let i = 0; i < 4; i++) {
        const hole = new THREE.Mesh(new THREE.CircleGeometry(0.011, 12), matMesh);
        hole.position.set(0.10, -0.42 + i * 0.045, 0.30);
        hole.rotation.y = 0.6;
        cup.add(hole);
      }
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 24), matDarkMetal);
      btn.position.set(0.02, -0.52, 0.12);
      cup.add(btn);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), matAccent);
      led.position.set(0.02, -0.52, -0.08);
      cup.add(led);
    }

    g.add(cup);
  }
  return g;
}

function applyColorway(key) {
  const c = COLORWAYS[key];
  matCup.color.setHex(c.cup);
  matPlate.color.setHex(c.cup).offsetHSL(0, -0.02, key === 'bone' ? -0.10 : 0.13);
  matBand.color.setHex(c.band);
  matCushion.color.setHex(c.cushion);
  matCanopy.color.setHex(c.canopy);
  matStitch.color.setHex(c.stitch);
  matLogo.color.setHex(key === 'bone' ? 0x23262c : 0xffffff);
  matYoke.color.setHex(key === 'bone' ? 0xb9bec6 : 0x9aa3ae);
}

/* Studio environment reflections from a painted gradient (no HDR file). */
function makeEnvironment(renderer) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#3d4754');
  grad.addColorStop(0.42, '#14181d');
  grad.addColorStop(0.55, '#05070a');
  grad.addColorStop(1, '#0a0d10');
  x.fillStyle = grad;
  x.fillRect(0, 0, 1024, 512);
  const strip = (cx, w, color, a) => {
    const g2 = x.createLinearGradient(cx - w, 0, cx + w, 0);
    g2.addColorStop(0, 'rgba(255,255,255,0)');
    g2.addColorStop(0.5, color);
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    x.globalAlpha = a;
    x.fillStyle = g2;
    x.fillRect(cx - w, 30, w * 2, 300);
    x.globalAlpha = 1;
  };
  strip(210, 90, '#ffffff', 0.95);   // key softbox
  strip(760, 60, '#bfe9ff', 0.8);    // cool rim strip
  strip(500, 130, '#ffe2b8', 0.35);  // warm fill
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return env;
}

function contactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

let rotY = -0.62, rotX = 0.10, velY = 0, dragging = false, lastX = 0, lastY = 0, lastInteract = 0;
let spinOn = true;

function initViewer() {
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    fallback.style.display = 'grid';
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(viewer.clientWidth, viewer.clientHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewer.prepend(renderer.domElement);

  scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  camera = new THREE.PerspectiveCamera(34, viewer.clientWidth / viewer.clientHeight, 0.1, 100);
  camera.position.set(0, 0.30, 4.7);
  camera.lookAt(0, -0.08, 0);

  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(3.5, 4.5, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7ef0ff, 2.0);
  rim.position.set(-4.5, 2.5, -3.5);
  scene.add(rim);
  const under = new THREE.PointLight(0x22d3ee, 3.5, 9);
  under.position.set(0, -1.6, 1.6);
  scene.add(under);

  phones = buildPhones();
  applyColorway(colorway);
  scene.add(phones);

  /* Soft contact shadow + faint cyan floor ring. */
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 1.9),
    new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -1.22;
  scene.add(shadow);
  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.08, 96),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = -1.21;
  scene.add(floorRing);

  const canvas = renderer.domElement;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; velY = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    rotY += dx * 0.005;
    rotX = Math.max(-0.3, Math.min(0.55, rotX + dy * 0.004));
    velY = dx * 0.005;
    lastInteract = performance.now();
  });
  const endDrag = () => { dragging = false; lastInteract = performance.now(); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    camera.position.z = Math.max(3.4, Math.min(6.5, camera.position.z + e.deltaY * 0.002));
    lastInteract = performance.now();
  }, { passive: false });

  new ResizeObserver(() => {
    const w = viewer.clientWidth, h = viewer.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(viewer);

  const tick = () => {
    requestAnimationFrame(tick);
    const now = performance.now();
    if (!dragging) {
      rotY += velY;
      velY *= 0.95;
      if (spinOn && now - lastInteract > 2500) rotY += 0.0035;
    }
    phones.rotation.y = rotY;
    phones.rotation.x = rotX + Math.sin(now * 0.0007) * 0.012;
    const bob = Math.sin(now * 0.0012) * 0.035;
    phones.position.y = bob;
    shadow.scale.setScalar(1 - bob * 0.55);
    shadow.material.opacity = 1 - bob * 1.4;
    matAccent.emissiveIntensity = 1.45 + Math.sin(now * 0.0022) * 0.35;
    renderer.render(scene, camera);
    if (!window.__done) window.__done = true;
  };
  tick();
  return true;
}

initViewer();

/* ---------- colorways ---------- */
const swatches = document.querySelectorAll('.swatch');
swatches.forEach((btn) => {
  btn.addEventListener('click', () => {
    colorway = btn.dataset.color;
    swatches.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    document.getElementById('colorName').textContent = COLORWAYS[colorway].name;
    applyColorway(colorway);
    if (phones) { phones.scale.setScalar(1.04); setTimeout(() => phones.scale.setScalar(1), 140); }
    renderCart();
  });
});

/* ---------- auto-spin toggle ---------- */
const spinToggle = document.getElementById('spinToggle');
spinToggle.addEventListener('click', () => {
  spinOn = !spinOn;
  spinToggle.setAttribute('aria-pressed', String(spinOn));
  spinToggle.textContent = spinOn ? '⟳ Auto-spin on' : '⟳ Auto-spin off';
  lastInteract = performance.now();
});

/* ---------- cart ---------- */
let qty = 0;
const drawerBody = document.getElementById('drawerBody');
const drawerFoot = document.getElementById('drawerFoot');
const cartCount = document.getElementById('cartCount');
const toast = document.getElementById('toast');
let toastTimer;

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function renderCart() {
  cartCount.textContent = qty > 0 ? String(qty) : '';
  if (qty === 0) {
    drawerBody.innerHTML = '<p class="cart-empty">Your bag is empty.<br>Add ONYX One and it will show up here.</p>';
    drawerFoot.hidden = true;
    return;
  }
  drawerFoot.hidden = false;
  document.getElementById('subtotalLabel').textContent = '$' + (qty * PRICE).toLocaleString();
  drawerBody.innerHTML = `
    <div class="cart-item">
      <div class="cart-thumb">🎧</div>
      <div class="cart-item-info">
        <b>ONYX One</b>
        <span>${COLORWAYS[colorway].name} · $${PRICE}</span>
        <div class="qty-row">
          <button class="qty-btn" id="qtyMinus" type="button" aria-label="One fewer">−</button>
          <span>${qty}</span>
          <button class="qty-btn" id="qtyPlus" type="button" aria-label="One more">+</button>
        </div>
      </div>
      <span class="cart-item-price">$${(qty * PRICE).toLocaleString()}</span>
    </div>`;
  document.getElementById('qtyMinus').addEventListener('click', () => { qty = Math.max(0, qty - 1); renderCart(); });
  document.getElementById('qtyPlus').addEventListener('click', () => { qty++; renderCart(); });
}

function addToBag() {
  qty++;
  renderCart();
  document.body.classList.add('cart-open');
  showToast(`Added ONYX One (${COLORWAYS[colorway].name}) to your bag`);
}
document.getElementById('addToBag').addEventListener('click', addToBag);
document.getElementById('addToBag2').addEventListener('click', addToBag);

document.getElementById('openCart').addEventListener('click', () => document.body.classList.add('cart-open'));
document.getElementById('closeCart').addEventListener('click', () => document.body.classList.remove('cart-open'));
document.getElementById('drawerBackdrop').addEventListener('click', () => document.body.classList.remove('cart-open'));
document.getElementById('checkoutBtn').addEventListener('click', () => showToast('Demo storefront — checkout is disabled.'));
renderCart();
