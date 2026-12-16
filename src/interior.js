// Lazy chunk: first-person 3D cabin. Drag to look around; hotspots explain each feature.
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, TorusGeometry, CylinderGeometry,
  PlaneGeometry, SphereGeometry, CanvasTexture, Vector3, HemisphereLight, PointLight, SRGBColorSpace, BackSide, MathUtils, Group } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t; };

function skyTexture() {
  return tex(1024, 512, (g, w, h) => {
    const H = h * 0.5, sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, '#2b4a7a'); sk.addColorStop(0.55, '#e9946a'); sk.addColorStop(1, '#ffd9a0');
    g.fillStyle = sk; g.fillRect(0, 0, w, H);
    g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(w * 0.62, H - 34, 26, 0, 7); g.fill();
    g.fillStyle = '#8a5a52'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, H - 8 - Math.abs(Math.sin(x * .011)) * 34 - Math.abs(Math.sin(x * .037)) * 12); g.lineTo(w, H); g.fill();
    const gr = g.createLinearGradient(0, H, 0, h); gr.addColorStop(0, '#b98456'); gr.addColorStop(1, '#4a3126'); g.fillStyle = gr; g.fillRect(0, H, w, h - H);
    g.fillStyle = '#34353a'; g.beginPath(); g.moveTo(w * .47, h); g.lineTo(w * .5 - 4, H); g.lineTo(w * .5 + 4, H); g.lineTo(w * .53, h); g.fill();
    g.fillStyle = '#f3e3b0'; for (let i = 0; i < 6; i++) g.fillRect(w * .5 - 1, H + 6 + i * i * 5, 2, 5 + i * 3);
  });
}
const screenTex = (c) => tex(768, 400, (g, w, h) => {
  g.fillStyle = '#07090d'; g.fillRect(0, 0, w, h);
  const grad = g.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, '#0d1420'); grad.addColorStop(1, '#101a2a'); g.fillStyle = grad; g.fillRect(14, 14, w - 28, h - 28);
  g.strokeStyle = c.int.led; g.lineWidth = 5; g.beginPath(); g.moveTo(60, 300); g.bezierCurveTo(180, 120, 300, 340, 420, 140); g.stroke();
  g.fillStyle = c.int.led; g.beginPath(); g.arc(420, 140, 12, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = '600 30px sans-serif'; g.fillText(c.int.ui, 40, 62); g.font = '24px sans-serif'; g.fillStyle = '#9fb0c6'; g.fillText('Marrakech → Agadir · 2 h 58', 40, 100);
  g.fillStyle = '#fff'; g.font = '600 54px sans-serif'; g.fillText('10:24', w - 220, 70); g.font = '26px sans-serif'; g.fillStyle = '#9fb0c6'; g.fillText('24°C · A/C auto', w - 270, 110);
  ['Nav', 'Media', 'Phone', 'Car'].forEach((t, i) => { g.fillStyle = i === 0 ? c.int.led : '#1b2433'; g.fillRect(480, 160 + i * 52, 230, 42); g.fillStyle = i === 0 ? '#000' : '#cdd8e6'; g.font = '24px sans-serif'; g.fillText(t, 500, 190 + i * 52); });
});
const clusterTex = (c) => tex(512, 256, (g, w, h) => {
  g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h); g.strokeStyle = c.int.led; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2 + 10, 90, Math.PI * .8, Math.PI * 2.2); g.stroke();
  g.fillStyle = '#fff'; g.font = '600 80px sans-serif'; g.textAlign = 'center'; g.fillText('0', w / 2, h / 2 + 40); g.font = '24px sans-serif'; g.fillStyle = '#9fb0c6'; g.fillText('km/h', w / 2, h / 2 + 75);
  g.fillText(c.fuel === 'Electric' ? '420 km' : '780 km', w / 2, 40);
});

export function openCabin(canvas, car, overlay, onInfo) {
  const I = car.int;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new Scene();
  const dome = new Mesh(new SphereGeometry(40, 32, 16), new MeshBasicMaterial({ map: skyTexture(), side: BackSide, fog: false })); scene.add(dome);
  const cam = new PerspectiveCamera(72, 1, 0.05, 80); cam.rotation.order = 'YXZ';
  scene.add(new HemisphereLight('#ffe6c4', '#3a2b24', 1.6));
  const lamp = new PointLight('#ffe9cf', 2.2, 6); lamp.position.set(0, 1.3, 0.4); scene.add(lamp);
  const sun = new PointLight('#ffb36b', 3, 12); sun.position.set(-3, 2.5, -4); scene.add(sun);

  const M = (c, r = 0.7, m = 0.05) => new MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const trim = M(I.trim, 0.55), seatM = M(I.seat, 0.6), carpet = M('#17181a', 0.95), roof = M('#cfc9bd', 0.9), plastic = M('#222428', 0.5);
  const led = new MeshBasicMaterial({ color: I.led });
  const g = new Group(); scene.add(g);
  const box = (w, h, d, mat, x, y, z, rx = 0) => { const m = new Mesh(new BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; };
  const rbox = (w, h, d, mat, x, y, z, rx = 0) => { const m = new Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.05), mat); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; };
  const pillar = (a, b, mat) => { const A = new Vector3(...a), B = new Vector3(...b), len = A.distanceTo(B); const m = new Mesh(new BoxGeometry(0.045, len, 0.045), mat); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(m); };

  // shell
  box(1.5, 0.05, 2.3, carpet, 0, 0.3, 0.35);
  [-1, 1].forEach((s) => { box(0.06, 0.5, 2.0, trim, s * 0.75, 0.57, 0.45); box(0.1, 0.04, 2.0, plastic, s * 0.72, 0.83, 0.45); box(0.012, 0.03, 1.9, led, s * 0.715, 0.7, 0.45);
    pillar([s * 0.74, 0.82, -0.62], [s * 0.7, 1.5, -0.3], trim); pillar([s * 0.74, 0.82, 0.55], [s * 0.74, 1.52, 0.55], trim); pillar([s * 0.74, 0.82, 1.35], [s * 0.7, 1.52, 1.3], trim); });
  box(1.5, 0.05, 1.7, roof, 0, 1.52, 0.65); box(1.5, 0.06, 0.18, roof, 0, 1.5, -0.3); box(1.5, 0.5, 0.05, trim, 0, 0.57, 1.5); box(1.5, 0.06, 0.25, plastic, 0, 0.88, 1.43);
  // dashboard
  box(1.5, 0.15, 0.42, trim, 0, 0.77, -0.58); box(1.5, 0.45, 0.1, trim, 0, 0.55, -0.74); box(1.3, 0.008, 0.008, led, 0, 0.7, -0.4);
  box(0.36, 0.1, 0.14, plastic, -0.38, 0.88, -0.55);
  const cluster = new Mesh(new PlaneGeometry(0.3, 0.15), new MeshBasicMaterial({ map: clusterTex(car) })); cluster.position.set(-0.38, 0.88, -0.478); cluster.rotation.x = -0.25; g.add(cluster);
  const sw = I.screen * 0.0254 * 0.88, sh = sw * 0.52;
  box(sw + 0.04, sh + 0.04, 0.04, plastic, 0.02, 0.93, -0.44).rotation.y = 0.1;
  const scr = new Mesh(new PlaneGeometry(sw, sh), new MeshBasicMaterial({ map: screenTex(car) })); scr.position.set(0.02, 0.93, -0.418); scr.rotation.y = 0.1; g.add(scr);
  [-0.2, 0.2].forEach((x) => box(0.14, 0.035, 0.03, plastic, x === -0.2 ? 0.5 : -0.5, 0.88, -0.4));
  // steering wheel
  const wheel = new Group(); wheel.position.set(-0.38, 0.8, -0.22); wheel.rotation.x = -0.45; g.add(wheel);
  wheel.add(new Mesh(new TorusGeometry(0.17, 0.022, 14, 40), M('#101012', 0.5)));
  const hub = new Mesh(new CylinderGeometry(0.05, 0.05, 0.04, 20), M('#1a1a1d', 0.4, 0.3)); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  [[0, 0], [Math.PI * 0.66, 0], [-Math.PI * 0.66, 0]].forEach(([a]) => { const sp = new Mesh(new BoxGeometry(0.15, 0.025, 0.02), M('#101012', 0.5)); sp.position.set(Math.cos(a - Math.PI / 2) * 0.09, Math.sin(a - Math.PI / 2) * -0.09, 0); sp.rotation.z = a - Math.PI / 2 + Math.PI; wheel.add(sp); });
  const col = new Mesh(new CylinderGeometry(0.035, 0.035, 0.3), plastic); col.rotation.x = Math.PI / 2 - 0.45; col.position.set(-0.38, 0.8, -0.45); g.add(col);
  // console + gear
  box(0.2, 0.3, 0.75, trim, 0, 0.47, 0.1); box(0.16, 0.03, 0.3, plastic, 0, 0.63, 0.2); const knob = new Mesh(new SphereGeometry(0.035, 16, 12), M('#111', 0.3, 0.5)); knob.position.set(0, 0.68, -0.12); g.add(knob);
  // seats
  [-0.38, 0.38].forEach((x) => { rbox(0.5, 0.14, 0.55, seatM, x, 0.45, 0.28); rbox(0.5, 0.62, 0.13, seatM, x, 0.8, 0.58, 0.14); rbox(0.24, 0.18, 0.1, seatM, x, 1.22, 0.64, 0.14); box(0.06, 0.15, 0.5, seatM, x - 0.27, 0.54, 0.3); box(0.06, 0.15, 0.5, seatM, x + 0.27, 0.54, 0.3); });
  rbox(1.4, 0.14, 0.5, seatM, 0, 0.45, 1.1); rbox(1.4, 0.55, 0.12, seatM, 0, 0.78, 1.38, 0.1); [-0.4, 0, 0.4].forEach((x) => rbox(0.24, 0.16, 0.09, seatM, x, 1.12, 1.42, 0.1));

  // hotspots
  const HS = [
    { k: 'Touchscreen', p: [0.02, 0.93, -0.42], t: `${I.screen}" ${I.ui} · ${I.feats[0]}` },
    { k: 'Steering wheel', p: [-0.38, 0.82, -0.22], t: 'Multifunction wheel: cruise control, phone, voice assistant.' },
    { k: 'Front seats', p: [0.38, 0.9, 0.45], t: `${I.seatName} · comfortable for up to ${car.seats} passengers.` },
    { k: 'Gearbox', p: [0, 0.72, -0.12], t: `${car.trans} · ${car.fuel}.` },
    { k: 'Rear bench', p: [0, 0.95, 1.2], t: 'Rear bench with 3 seat belts and ISOFIX child-seat anchors.' },
    { k: 'Boot', p: [0, 0.8, 1.5], t: `${I.boot} L boot · fits about ${car.bags} large suitcases.` },
    { k: 'Equipment', p: [0.55, 0.88, -0.45], t: I.feats.join(' · ') },
  ];
  const btns = HS.map((h) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hs'; b.innerHTML = '<i></i><span>' + h.k + '</span>'; b.onclick = () => onInfo(h.k, h.t); overlay.append(b); return b; });
  const V = new Vector3();

  // camera + controls
  const views = { driver: [-0.38, 1.17, 0.32, 0.05, -0.03], passenger: [0.38, 1.17, 0.32, 0.12, 0.02], rear: [0, 1.17, 1.0, 0, 0.02], back: [-0.38, 1.17, 0.32, Math.PI, 0.0] };
  let tgt = views.driver.slice(), cur = tgt.slice(), yaw = 0.05, pitch = 0.02, drag = false, lx = 0, ly = 0, run = false, raf = 0, idle = 0;
  const pos = new Vector3();
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointermove', (e) => { if (!drag) return; yaw += (e.clientX - lx) * 0.006; pitch = MathUtils.clamp(pitch + (e.clientY - ly) * 0.004, -0.8, 0.8); tgt[3] = yaw; tgt[4] = pitch; lx = e.clientX; ly = e.clientY; idle = 0; });
  const resize = () => { const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement); resize();
  function frame() {
    if (!run) return;
    idle++; if (!drag && idle < 2) { /* user just interacted */ }
    for (let i = 0; i < 5; i++) cur[i] += (tgt[i] - cur[i]) * 0.08;
    yaw = cur[3]; pitch = cur[4];
    cam.position.set(cur[0], cur[1], cur[2]); cam.rotation.set(cur[4], cur[3], 0);
    renderer.render(scene, cam);
    const r = canvas.getBoundingClientRect();
    HS.forEach((h, i) => { V.set(...h.p).project(cam); const vis = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.05; btns[i].style.display = vis ? '' : 'none'; if (vis) btns[i].style.transform = `translate(${(V.x * .5 + .5) * r.width}px,${(-V.y * .5 + .5) * r.height}px)`; });
    raf = requestAnimationFrame(frame);
  }
  return {
    start() { run = true; frame(); },
    view(n) { tgt = views[n].slice(); yaw = tgt[3]; pitch = tgt[4]; },
    destroy() { run = false; cancelAnimationFrame(raf); ro.disconnect(); btns.forEach((b) => b.remove()); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
