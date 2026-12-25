import * as THREE from 'three';
import { allAt, fittedOf, plain } from '../bench/rig';
import { makeDial } from '../car/dial';
import { chosenHandling, chosenSpins } from '../car/handling';
import { LabDrive } from '../car/labDrive';
import { Turbo } from '../garage/turbo';
import { Input, wantsTouch } from '../input';
import { Chase } from '../world/chase';

/**
 * Empty ground (`?flat`): the game's own car, hands, camera and dial, and nothing else. No model, no picture and no
 * town is loaded, so what is felt or measured here is the driving and only that, it opens at once, and there is
 * nothing to hit but a few posts to go round. The car is made of boxes, its nose yellow, and draws its line on the
 * ground. `&stage=1..3` starts with every part at that stage; `&open` leaves the posts out, `&handling=free` starts
 * with the limit off.
 */
const SQUARE = 5;
const WIDE = 4000;
const LINE = 2400;

export function startFlatLab(asks: URLSearchParams): void {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;touch-action:none';
  document.body.appendChild(renderer.domElement);
  const input = new Input(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#aebfca');
  scene.fog = new THREE.Fog('#aebfca', 80, 320);
  scene.add(new THREE.HemisphereLight('#ffffff', '#7d8a78', 2.4));
  const paint = (color: string) => new THREE.MeshLambertMaterial({ color });
  // (Chequered in two greys, a square SQUARE metres: lines are lost at so low a look, and speed is read off the ground.)
  const two = new THREE.DataTexture(new Uint8Array([118, 129, 126, 255, 134, 145, 141, 255, 134, 145, 141, 255, 118, 129, 126, 255]), 2, 2);
  two.wrapS = two.wrapT = THREE.RepeatWrapping;
  two.repeat.set(WIDE / SQUARE / 2, WIDE / SQUARE / 2);
  two.colorSpace = THREE.SRGBColorSpace;
  two.needsUpdate = true;
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(WIDE, WIDE).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: two })));

  const drive = new LabDrive();
  drive.easy = chosenHandling(asks);
  drive.spins = chosenSpins(asks);
  // (A row to weave through, a wide ring to slide round.)
  const posts = asks.has('open') ? [] : [...Array.from({ length: 8 }, (_, i) => ({ x: 0, z: -80 - i * 28, radius: 0.4 })), ...Array.from({ length: 12 }, (_, i) => ({ x: 90 + 12 * Math.cos((i * Math.PI) / 6), z: -60 + 12 * Math.sin((i * Math.PI) / 6), radius: 0.4 }))];
  drive.posts = posts;
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.4, 1.3, 12).translate(0, 0.65, 0), paint('#d9552f'), Math.max(1, posts.length));
  post.count = posts.length;
  post.frustumCulled = false;
  posts.forEach((p, i) => post.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, 0, p.z)));
  scene.add(post);

  const car = new THREE.Group();
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paint(color));
    mesh.position.set(x, y, z);
    car.add(mesh);
    return mesh;
  };
  box(1.7, 0.5, 4.3, 0, 0.6, 0, '#c8412f');
  box(1.4, 0.45, 1.9, 0, 1.05, 0.25, '#2a2d38');
  box(1.7, 0.2, 0.4, 0, 0.62, -2.05, '#ffcf4a');
  const wheels = [[-0.78, -1.3], [0.78, -1.3], [-0.78, 1.3], [0.78, 1.3]].map(([x, z]) => box(0.24, 0.62, 0.62, x, 0.31, z, '#14110f'));
  scene.add(car);

  // Where it has been: a strip of the ground, over and over.
  const spots = new Float32Array(LINE * 3);
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots, 3)), new THREE.LineBasicMaterial({ color: '#20262a' }));
  line.frustumCulled = false;
  scene.add(line);
  let drawn = 0;
  const mark = () => {
    if (drawn === LINE) {
      spots.copyWithin(0, 3);
      drawn--;
    }
    spots.set([drive.x, 0.05, drive.z], drawn++ * 3);
    line.geometry.setDrawRange(0, drawn);
    line.geometry.attributes.position.needsUpdate = true;
  };

  const chase = new Chase({ drive, scene, land: { height: () => 0 } });
  const dial = makeDial(() => wantsTouch() || input.touching);
  let stage = Math.max(0, Math.min(3, Number(asks.get('stage')) || 0));
  let turbo = new Turbo(fittedOf(plain()));
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:8px;top:8px;z-index:5;right:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;pointer-events:none;font:600 14px ui-sans-serif,system-ui,sans-serif;color:#14181c';
  const button = (does: () => void) => {
    const el = document.createElement('button');
    el.style.cssText = 'min-height:44px;padding:4px 14px;border:0;border-radius:8px;background:#20262a;color:#f2efe6;font:inherit;pointer-events:auto';
    el.onclick = () => (does(), el.blur());
    bar.appendChild(el);
    return el;
  };
  const fit = () => {
    const fitted = fittedOf({ ...plain(), stages: allAt(stage) });
    turbo = new Turbo(fitted);
    drive.fit(fitted.tune, fitted.nitro);
    input.nitrous = !!fitted.nitro;
    parts.textContent = stage ? `All parts: ${stage}` : 'No parts';
  };
  const place = (x = 0, z = 0, degrees = 0) => {
    drive.place(x, z, (degrees * Math.PI) / 180);
    chase.snap(x, z, drive.heading);
    drawn = 0;
  };
  const parts = button(() => ((stage = (stage + 1) % 4), fit()));
  button(() => place()).textContent = 'Start again';
  const limit = button(() => ((drive.spins = !drive.spins), told()));
  const told = () => (limit.textContent = drive.spins ? 'Limit: off' : 'Limit: on');
  told();
  const says = document.createElement('div');
  bar.appendChild(says);
  document.body.appendChild(bar);
  fit();
  place();

  const shape = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    chase.shape(innerWidth, innerHeight);
  };
  addEventListener('resize', shape);
  shape();

  let manual = false;
  const frame = (dt: number, draws = true) => {
    const asked = input.read();
    if (asked.reset) place();
    // (The step the world moves it by.)
    for (let left = dt; left > 1e-6; left -= 1 / 120) {
      const by = Math.min(left, 1 / 120);
      turbo.step(asked.throttle, drive.tune, by);
      drive.step(asked, by);
    }
    mark();
    chase.update(dt);
    if (!draws) return;
    car.position.set(drive.x, 0, drive.z);
    car.rotation.y = drive.heading;
    wheels[0].rotation.y = wheels[1].rotation.y = drive.steer;
    says.textContent = `${Math.round((Math.abs(drive.slip) * 180) / Math.PI)}° sideways`;
    dial.show(drive);
    renderer.render(scene, chase.camera);
  };
  let last = -1;
  const tick = (now: number) => {
    const dt = last < 0 ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!manual) frame(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // For `npm run play`, as the other labs have it.
  (window as unknown as Record<string, unknown>).__LAB__ = {
    ready: true,
    get manual() {
      return manual;
    },
    set manual(on: boolean) {
      manual = on;
    },
    step: frame,
    renderer,
    scene,
    chase,
    drive,
    place,
  };
}
