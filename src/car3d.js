// Lazy chunk: loaded only when the stage is visible. Procedural car, no model download.
import { WebGLRenderer, Scene, PerspectiveCamera, Shape, ExtrudeGeometry, ShapeGeometry, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, CylinderGeometry, Group, CircleGeometry, PMREMGenerator, Color, DoubleSide, BoxGeometry, DirectionalLight, MeshBasicMaterial } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function createCar(canvas, color = '#b3121f') {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new PerspectiveCamera(34, 1, 0.1, 50);
  cam.position.set(0, 1.5, 7.2);

  const g = new Group(); scene.add(g);
  const prof = new Shape();
  prof.moveTo(-2.2, 0.36); prof.lineTo(-2.22, 0.7);
  prof.bezierCurveTo(-2.1, 0.82, -1.8, 0.86, -1.5, 0.88);
  prof.bezierCurveTo(-1.15, 0.92, -0.9, 1.3, -0.2, 1.33);
  prof.bezierCurveTo(0.4, 1.35, 0.85, 1.2, 1.3, 0.9);
  prof.lineTo(2.0, 0.8); prof.bezierCurveTo(2.25, 0.72, 2.28, 0.55, 2.2, 0.38); prof.lineTo(-2.2, 0.36);
  const bodyGeo = new ExtrudeGeometry(prof, { depth: 1.5, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 4, curveSegments: 20 });
  bodyGeo.translate(0, 0, -0.75);
  const bodyMat = new MeshPhysicalMaterial({ color, metalness: 0.65, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 });
  g.add(new Mesh(bodyGeo, bodyMat));

  const glassMat = new MeshPhysicalMaterial({ color: '#05080c', metalness: 0.2, roughness: 0.05, clearcoat: 1, side: DoubleSide });
  const win = new Shape();
  [[-1.05, 0.95], [-0.72, 1.22], [-0.2, 1.3], [0.35, 1.29], [0.78, 1.16], [1.1, 0.95]].forEach(([x, y], i) => i ? win.lineTo(x, y) : win.moveTo(x, y));
  const winGeo = new ShapeGeometry(win);
  [-1, 1].forEach((s) => { const m = new Mesh(winGeo, glassMat); m.position.z = s * 0.925; g.add(m); });

  const tyre = new MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.8 });
  const rim = new MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.2 });
  const wheelGeo = new CylinderGeometry(0.42, 0.42, 0.34, 28); wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new CylinderGeometry(0.27, 0.27, 0.36, 12); rimGeo.rotateX(Math.PI / 2);
  [[-1.4, 1], [-1.4, -1], [1.38, 1], [1.38, -1]].forEach(([x, s]) => {
    const w = new Group(); w.add(new Mesh(wheelGeo, tyre), new Mesh(rimGeo, rim));
    w.position.set(x, 0.42, s * 0.82); g.add(w);
  });
  const lampMat = new MeshBasicMaterial({ color: '#fff4d6' });
  const tail = new MeshBasicMaterial({ color: '#ff2a2a' });
  [-0.5, 0.5].forEach((z) => {
    const h = new Mesh(new BoxGeometry(0.08, 0.1, 0.34), lampMat); h.position.set(2.32, 0.66, z); g.add(h);
    const t = new Mesh(new BoxGeometry(0.06, 0.08, 0.4), tail); t.position.set(-2.38, 0.74, z); g.add(t);
  });
  // soft contact shadow
  const sh = new Mesh(new CircleGeometry(2.8, 40), new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; sh.scale.set(1, 0.42, 1); scene.add(sh);
  const key = new DirectionalLight('#fff3dd', 1.4); key.position.set(3, 5, 4); scene.add(key);

  g.rotation.y = -0.6;
  let vel = 0.004, drag = false, lastX = 0, run = false, raf = 0;
  const el = canvas;
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', (e) => { drag = true; lastX = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', () => { drag = false; });
  el.addEventListener('pointermove', (e) => { if (!drag) return; vel = (e.clientX - lastX) * 0.012; g.rotation.y += vel; lastX = e.clientX; });

  function resize() {
    const r = el.parentElement.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
  }
  function frame() {
    if (!run) return;
    if (!drag) { vel += (0.004 - vel) * 0.04; g.rotation.y += vel; }
    sh.rotation.z = 0; renderer.render(scene, cam); raf = requestAnimationFrame(frame);
  }
  const ro = new ResizeObserver(resize); ro.observe(el.parentElement); resize();
  return {
    start() { if (!run) { run = true; frame(); } },
    stop() { run = false; cancelAnimationFrame(raf); },
    setColor(c) { bodyMat.color.set(new Color(c)); },
  };
}
