import * as THREE from 'three';
import { addInk, toonMaterial } from '../../look/toon';
import type { Door } from './door';
import type { Fit } from './paintedScene';
import { pictureTexture, prepare, type Picture } from './pictures';
import { snapshot } from './standIns';

/**
 * The inside of the farmhouse, as a stand-in made in code until the owner draws it (the picture `inside`, whose
 * prompt is in docs/house-look-test.md): the earthen-floored entrance room behind the big door, which in this game
 * is where the hero keeps and mends his car. A small room is built here once, drawn once in the cel look from where
 * the prompt puts the painter, and from then on it is a still picture like any other.
 *
 * It is seen from the back of the room, looking at the wall the door is in. The eye stands over the origin and looks
 * toward -z; the door's wall is 11 m off; the doorway is open, with the yard in the sun beyond it. So the room is the
 * yard's house turned half round: the paper screens that are right of the door from outside are left of it here.
 */

/** What the inside's prompt asks for: a standing person's eye, looking gently down, a normal lens. */
export const INSIDE_ASKED: Fit = { height: 1.7, pitch: 6, fov: 40 };
/** The room's doorway, and where the prompt asks for it: in the middle, 11 m from the eye, 2.3 m wide and 2.2 m high. */
export const INSIDE_DOOR: Door = { z: -11, left: -1.15, right: 1.15, top: 2.2 };

export interface InsideView {
  picture: Picture;
  /** The stand-in knows its own door exactly. */
  door: Door;
}

/** The room: its side walls, the top of its walls, and how far back it runs behind the eye. */
const LEFT = -5.2;
const RIGHT = 3.6;
const WALL = 2.8;
const BACK = 1.5;
const FAR = INSIDE_DOOR.z;
/** The roof's slope, as the painted shell's. */
const SLOPE = THREE.MathUtils.degToRad(42);

const INK = '#1a1412';
const TIMBER = 0x6a5341;
const PX = 128;

/** A sheet to paint on, so many metres wide and high. */
function sheet(wide: number, high: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(8, Math.round(wide * PX));
  canvas.height = Math.max(8, Math.round(high * PX));
  paint(canvas.getContext('2d')!, canvas.width, canvas.height);
  return canvas;
}

function randoms(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Clay plaster: cream, with a few soft stains and a hairline crack or two. */
function plaster(wide: number, high: number, seed: number): HTMLCanvasElement {
  const rand = randoms(seed);
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = '#d9c8a2';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < Math.ceil(wide * high * 1.6); i++) {
      const [x, y, r] = [rand() * w, rand() * h, (0.25 + rand() * 0.5) * PX];
      const stain = g.createRadialGradient(x, y, 0, x, y, r);
      stain.addColorStop(0, rand() < 0.5 ? 'rgba(196,176,134,0.5)' : 'rgba(232,219,186,0.5)');
      stain.addColorStop(1, 'rgba(210,192,152,0)');
      g.fillStyle = stain;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = 'rgba(60,46,36,0.55)';
    g.lineWidth = 1.5;
    for (let i = 0; i < Math.ceil(wide / 2); i++) {
      let [x, y] = [rand() * w, rand() * h * 0.5];
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 5; k++) g.lineTo((x += (rand() - 0.5) * 26), (y += 8 + rand() * 14));
      g.stroke();
    }
  });
}

/** Boards standing side by side, weathered, a dark line between each. */
function boards(wide: number, high: number, seed: number, tones = ['#7a5e45', '#6d533d', '#84664a', '#73573f']): HTMLCanvasElement {
  const rand = randoms(seed);
  return sheet(wide, high, (g, w, h) => {
    const board = 0.21 * PX;
    for (let x = 0, i = 0; x < w; x += board, i++) {
      g.fillStyle = tones[Math.floor(rand() * tones.length)];
      g.fillRect(x, 0, board + 1, h);
      g.strokeStyle = 'rgba(40,30,24,0.28)';
      g.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        const gx = x + board * (0.2 + rand() * 0.6);
        const gy = rand() * h;
        g.beginPath();
        g.moveTo(gx, gy);
        g.lineTo(gx + (rand() - 0.5) * 4, Math.min(h, gy + (0.2 + rand() * 0.5) * PX));
        g.stroke();
      }
      g.fillStyle = 'rgba(26,20,18,0.7)';
      g.fillRect(x, 0, 2.5, h);
    }
  });
}

/** Sliding screens of paper in a dark lattice, with daylight behind them: so many screens side by side. */
function screens(wide: number, high: number, count: number): HTMLCanvasElement {
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = '#4b392d';
    g.fillRect(0, 0, w, h);
    const each = w / count;
    const frame = 0.07 * PX;
    for (let s = 0; s < count; s++) {
      const [x, y, pw, ph] = [s * each + frame, frame, each - 2 * frame, h - 2 * frame];
      const glow = g.createLinearGradient(0, y, 0, y + ph);
      glow.addColorStop(0, '#fbf3dc');
      glow.addColorStop(1, '#efe2c0');
      g.fillStyle = glow;
      g.fillRect(x, y, pw, ph);
      g.strokeStyle = '#6b5140';
      g.lineWidth = 3;
      for (let i = 1; i < 4; i++) {
        g.beginPath();
        g.moveTo(x + (pw * i) / 4, y);
        g.lineTo(x + (pw * i) / 4, y + ph);
        g.stroke();
      }
      for (let i = 1; i < 6; i++) {
        g.beginPath();
        g.moveTo(x, y + (ph * i) / 6);
        g.lineTo(x + pw, y + (ph * i) / 6);
        g.stroke();
      }
      g.strokeStyle = INK;
      g.lineWidth = 3;
      g.strokeRect(x, y, pw, ph);
    }
  });
}

/** Trodden earth, as the brush lays it: long soft strokes, lighter and darker, across the way the car comes in. */
function earth(seed: number, base: string, strokes: string[]): HTMLCanvasElement {
  const rand = randoms(seed);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 150; i++) {
    const [x, y, len, tall] = [rand() * 1024, rand() * 1024, 90 + rand() * 260, 7 + rand() * 22];
    g.fillStyle = strokes[Math.floor(rand() * strokes.length)];
    // (Again across the edges, so the sheet repeats without a seam.)
    for (const ox of [0, -1024, 1024]) {
      for (const oy of [0, -1024, 1024]) {
        g.beginPath();
        g.ellipse(x + ox, y + oy, len, tall, (rand() - 0.5) * 0.08, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  return canvas;
}

/** What lies beyond the yard, far off: a field's edge, a line of trees, wooded hills, the sky. Seen only through the doorway. */
function farSide(): HTMLCanvasElement {
  const rand = randoms(4127);
  return sheet(24, 8, (g, w, h) => {
    const Y = (metres: number) => h - (metres + 0.5) * PX;
    const sky = g.createLinearGradient(0, 0, 0, Y(1.7));
    sky.addColorStop(0, '#a9d3ea');
    sky.addColorStop(1, '#dcebee');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // A line of rounded tops, one beside another: hills far off, crowns of trees nearer.
    const ridge = (base: number, rise: number, step: number, fill: string) => {
      g.fillStyle = fill;
      g.fillRect(0, Y(base), w, h);
      for (let x = -step; x <= w + step; x += step * (0.5 + rand() * 0.5)) {
        g.beginPath();
        g.ellipse(x, Y(base), step * (0.55 + rand() * 0.35), rise * PX * (0.45 + rand() * 0.55), 0, 0, Math.PI * 2);
        g.fill();
      }
    };
    ridge(3.9, 1.0, 520, '#9db4c6');
    ridge(3.3, 0.7, 300, '#7fa272');
    ridge(2.5, 0.6, 90, '#5a8a55');
    ridge(2.1, 0.45, 60, '#467a4a');
    g.fillStyle = '#93b168';
    g.fillRect(0, Y(1.72), w, h);
  });
}

function flat(wide: number, high: number, map: THREE.Texture, repeatX = 1, repeatY = 1): THREE.Mesh {
  if (repeatX !== 1 || repeatY !== 1) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), toonMaterial({ map, side: THREE.DoubleSide, rimStrength: 0 }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/**
 * Draw the inside of the house. `side` is the house's side wall as the owner drew it (the lower drawing of the
 * walls sheet), worn on the room's right-hand wall; without it that wall is plaster and boards made here.
 */
export function insideView(renderer: THREE.WebGLRenderer, side: HTMLCanvasElement | null, width = 1920, height = 1080): InsideView {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x15100c);
  const add = <T extends THREE.Object3D>(obj: T, x: number, y: number, z: number): T => {
    obj.position.set(x, y, z);
    scene.add(obj);
    return obj;
  };
  const timber = toonMaterial({ color: TIMBER, rimStrength: 0.05 });
  const paint = (color: number) => toonMaterial({ color, rimStrength: 0.08 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material = timber, ink = 0.022): THREE.Mesh => {
    const mesh = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material), x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    if (ink) addInk(mesh, ink);
    return mesh;
  };
  const round = (radius: number, tall: number, x: number, y: number, z: number, material: THREE.Material, ink = 0.02): THREE.Mesh => {
    const mesh = add(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, tall, 20), material), x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    if (ink) addInk(mesh, ink);
    return mesh;
  };
  const { left, right, top } = INSIDE_DOOR;
  const roomWide = RIGHT - LEFT;
  const roomDeep = BACK - FAR;

  // --- Light. Daylight comes in at the door, from the right as the eye sees it (it is the yard's own sun, seen from
  // inside); the paper screens glow; a lantern burns on the bench. Everything else is the room's own dimness.
  scene.add(new THREE.HemisphereLight(0xf6e8d2, 0x5e4e40, 0.56));
  const sun = new THREE.DirectionalLight(0xfff4e2, 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 1, far: 120, left: -14, right: 14, top: 14, bottom: -14 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.target.position.set(-0.5, 0, FAR + 3);
  sun.position.copy(sun.target.position).add(new THREE.Vector3(9, 18, -12).multiplyScalar(2.2));
  scene.add(sun, sun.target);
  add(new THREE.PointLight(0xfff0d2, 7, 9, 2), -3.2, 1.5, FAR + 1.3);
  add(new THREE.PointLight(0xffb565, 1.7, 4.5, 2), RIGHT - 0.8, 1.4, FAR + 3.1);

  // --- Out of doors: the yard in the sun, and what lies beyond it. Painted as bright as daylight makes them,
  // whatever the room's lamps: the doorway is the brightest thing in the picture.
  const yard = add(new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.MeshBasicMaterial({ map: pictureTexture(earth(77, '#cbb184', ['rgba(222,200,156,0.3)', 'rgba(184,158,112,0.3)', 'rgba(206,182,134,0.3)']), true) })), 0, -0.01, FAR - 40);
  yard.rotation.x = -Math.PI / 2;
  (yard.material as THREE.MeshBasicMaterial).map!.repeat.set(10, 13);
  add(new THREE.Mesh(new THREE.PlaneGeometry(24, 8), new THREE.MeshBasicMaterial({ map: pictureTexture(farSide()) })), 0, 3.5, FAR - 79);

  // --- The earthen floor.
  const floor = add(flat(roomWide + 2, roomDeep + 1, pictureTexture(earth(31, '#a8957a', ['rgba(190,174,146,0.16)', 'rgba(140,124,100,0.16)', 'rgba(166,150,124,0.14)']), true), (roomWide + 2) / 6, (roomDeep + 1) / 6), (LEFT + RIGHT) / 2, 0, (FAR + BACK + 1) / 2);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;

  // --- The wall the door is in. Left of the door three paper screens over a low band of boards; right of it plaster
  // over boards; a beam over the door and the screens, a strip of plaster above that, and the wall's top beam.
  const proud = 0.07;
  const screensWide = left - 0.23 - (LEFT + 0.2);
  add(flat(left - LEFT, 0.6, pictureTexture(boards(left - LEFT, 0.6, 11))), (LEFT + left) / 2, 0.3, FAR);
  const paper = add(new THREE.Mesh(new THREE.PlaneGeometry(screensWide, top - 0.6), new THREE.MeshBasicMaterial({ map: pictureTexture(screens(screensWide, top - 0.6, 3)) })), LEFT + 0.2 + screensWide / 2, (top + 0.6) / 2, FAR + 0.02);
  paper.castShadow = true;
  add(flat(left - LEFT, top - 0.6, pictureTexture(plaster(left - LEFT, top - 0.6, 5))), (LEFT + left) / 2, (top + 0.6) / 2, FAR);
  add(flat(RIGHT - right, 0.95, pictureTexture(boards(RIGHT - right, 0.95, 12))), (RIGHT + right) / 2, 0.475, FAR);
  add(flat(RIGHT - right, top - 0.95, pictureTexture(plaster(RIGHT - right, top - 0.95, 6))), (RIGHT + right) / 2, (top + 0.95) / 2, FAR);
  add(flat(roomWide, WALL - top, pictureTexture(plaster(roomWide, WALL - top, 7))), (LEFT + RIGHT) / 2, (WALL + top) / 2, FAR);
  box(roomWide, 0.2, 0.16, (LEFT + RIGHT) / 2, top + 0.1, FAR + proud);
  box(roomWide, 0.26, 0.26, (LEFT + RIGHT) / 2, WALL - 0.1, FAR + 0.1);
  box(left - LEFT - 0.2, 0.09, 0.1, (LEFT + left) / 2, 0.6, FAR + 0.05, timber, 0.014);
  box(RIGHT - right - 0.2, 0.09, 0.1, (RIGHT + right) / 2, 0.95, FAR + 0.05, timber, 0.014);
  for (const x of [LEFT + 0.1, left - 0.12, right + 0.12, RIGHT - 0.1]) box(0.24, WALL - 0.2, 0.24, x, (WALL - 0.2) / 2, FAR + proud, timber, 0.026);

  // --- The side walls: the right-hand one wears the owner's side wall where there is one; over both, dark boards
  // up into the roof.
  const sideWall = (x: number, facing: number, wears: HTMLCanvasElement | null, seed: number) => {
    if (wears) {
      const along = WALL * (wears.width / wears.height);
      const wall = add(flat(roomDeep, WALL, pictureTexture(wears), roomDeep / along, 1), x, WALL / 2, (FAR + BACK) / 2);
      wall.rotation.y = facing;
    } else {
      const low = add(flat(roomDeep, 0.95, pictureTexture(boards(roomDeep, 0.95, seed))), x, 0.475, (FAR + BACK) / 2);
      low.rotation.y = facing;
      const high = add(flat(roomDeep, WALL - 0.95, pictureTexture(plaster(roomDeep, WALL - 0.95, seed + 1))), x, (WALL + 0.95) / 2, (FAR + BACK) / 2);
      high.rotation.y = facing;
      for (let z = FAR + 7.1; z < BACK; z += 3.5) box(0.22, WALL - 0.2, 0.22, x - Math.sign(x) * 0.06, (WALL - 0.2) / 2, z, timber, 0.026);
      box(0.1, 0.09, roomDeep, x - Math.sign(x) * 0.05, 0.95, (FAR + BACK) / 2, timber, 0.014);
    }
    const gable = add(flat(roomDeep, 6, pictureTexture(boards(roomDeep, 6, seed + 2, ['#4a392c', '#413226', '#52402f'])), 1, 1), x, WALL + 3, (FAR + BACK) / 2);
    gable.rotation.y = facing;
    box(0.26, 0.26, roomDeep, x - Math.sign(x) * 0.1, WALL - 0.1, (FAR + BACK) / 2);
  };
  sideWall(RIGHT, -Math.PI / 2, side, 21);
  sideWall(LEFT, Math.PI / 2, null, 41);

  // --- Over it all: the underside of the thatch, rising from the door's wall toward the eye, on rafters and poles;
  // and one heavy beam across the room, on a post at each wall.
  const up = new THREE.Vector3(0, Math.sin(SLOPE), Math.cos(SLOPE));
  const under = new THREE.Vector3(0, -Math.cos(SLOPE), Math.sin(SLOPE));
  const eave = new THREE.Vector3((LEFT + RIGHT) / 2, WALL - 0.05, FAR - 0.2);
  const thatch = add(new THREE.Mesh(new THREE.PlaneGeometry(roomWide + 2, 12), toonMaterial({ color: 0x66533b, side: THREE.DoubleSide, rimStrength: 0 })), 0, 0, 0);
  thatch.position.copy(eave).addScaledVector(up, 6);
  thatch.rotation.x = Math.PI / 2 - SLOPE;
  thatch.castShadow = true;
  const pole = paint(0x4c3a2b);
  for (let x = LEFT + 0.45; x < RIGHT; x += 0.88) {
    const rafter = box(0.1, 0.12, 12, x, 0, 0, pole, 0.016);
    rafter.position.copy(eave).setX(x).addScaledVector(up, 6).addScaledVector(under, 0.07);
    rafter.rotation.x = -SLOPE;
  }
  for (let along = 0.9; along < 6; along += 1.3) {
    const purlin = round(0.06, roomWide + 1, 0, 0, 0, pole, 0.014);
    purlin.position.copy(eave).addScaledVector(up, along).addScaledVector(under, 0.19);
    purlin.rotation.z = Math.PI / 2;
  }
  const beamZ = FAR + 3.6;
  box(roomWide, 0.34, 0.3, (LEFT + RIGHT) / 2, 3.12, beamZ, timber, 0.03);
  for (const x of [LEFT + 0.14, RIGHT - 0.14]) box(0.28, 2.95, 0.28, x, 2.95 / 2, beamZ, timber, 0.028);

  // --- A man works on his car here. Along the right-hand wall, a bench with a lantern and a box of tools on it and a
  // drum of oil beside it; on the wall right of the door, a rack of tools; in the left corner, tyres and a jack.
  const wood = paint(0x8a6a4b);
  const steel = paint(0x9aa0a6);
  const rubber = paint(0x242226);
  const benchX = RIGHT - 0.5;
  const benchZ = FAR + 2.55;
  box(0.72, 0.07, 2.3, benchX, 0.86, benchZ, wood);
  box(0.6, 0.05, 2.1, benchX, 0.3, benchZ, wood, 0.016);
  for (const dx of [-0.28, 0.28]) for (const dz of [-1.05, 1.05]) box(0.09, 0.83, 0.09, benchX + dx, 0.415, benchZ + dz, wood, 0.016);
  box(0.24, 0.2, 0.46, benchX + 0.05, 1.0, benchZ - 0.6, paint(0xb5483a), 0.014);
  box(0.03, 0.03, 0.3, benchX + 0.05, 1.13, benchZ - 0.6, steel, 0.01);
  // The lantern: a paper box in a dark frame, with its own light.
  const lanternZ = benchZ + 0.55;
  box(0.26, 0.05, 0.26, benchX, 0.92, lanternZ, timber, 0.014);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), new THREE.MeshBasicMaterial({ color: 0xffdf9e })), benchX, 1.125, lanternZ);
  for (const dx of [-0.115, 0.115]) for (const dz of [-0.115, 0.115]) box(0.025, 0.36, 0.025, benchX + dx, 1.125, lanternZ + dz, timber, 0.008);
  box(0.28, 0.05, 0.28, benchX, 1.33, lanternZ, timber, 0.014);
  round(0.29, 0.88, RIGHT - 0.55, 0.44, FAR + 0.75, paint(0x47645f));
  round(0.3, 0.03, RIGHT - 0.55, 0.3, FAR + 0.75, paint(0x39514d), 0.012);
  round(0.3, 0.03, RIGHT - 0.55, 0.62, FAR + 0.75, paint(0x39514d), 0.012);

  // The rack: a dark board on the wall, with tools hung flat against it.
  const rackX = (right + 0.24 + RIGHT - 0.22) / 2;
  const rackZ = FAR + 0.05;
  box(1.75, 0.95, 0.04, rackX, 1.55, rackZ, paint(0x5a4433), 0.018);
  const hung = (x: number, w: number, h: number, material: THREE.Material, lean = 0) => {
    const tool = box(w, h, 0.03, rackX + x, 1.9 - h / 2, rackZ + 0.04, material, 0.011);
    tool.rotation.z = lean;
    return tool;
  };
  for (const [i, long] of [0.5, 0.42, 0.34, 0.27].entries()) {
    hung(-0.72 + i * 0.16, 0.035, long, steel);
    round(0.045, 0.03, rackX - 0.72 + i * 0.16, 1.9 - long, rackZ + 0.04, steel, 0.01).rotation.x = Math.PI / 2;
  }
  hung(0.02, 0.04, 0.44, wood);
  box(0.2, 0.09, 0.07, rackX + 0.02, 1.86, rackZ + 0.05, steel, 0.011);
  hung(0.34, 0.16, 0.5, steel, 0.06);
  box(0.17, 0.12, 0.04, rackX + 0.33, 1.9, rackZ + 0.05, wood, 0.011);
  const coil = add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 10, 24), paint(0x2d2a2c)), rackX + 0.68, 1.62, rackZ + 0.06);
  addInk(coil, 0.011);

  // Tyres: three lying one on another, and one stood against the wall beside them.
  const tyre = () => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.115, 12, 26), rubber);
    mesh.castShadow = mesh.receiveShadow = true;
    addInk(mesh, 0.016);
    return mesh;
  };
  for (let i = 0; i < 3; i++) add(tyre(), LEFT + 0.75 + (i === 1 ? 0.04 : 0), 0.115 + i * 0.225, FAR + 0.85).rotation.x = Math.PI / 2;
  const stood = add(tyre(), LEFT + 1.62, 0.35, FAR + 0.42);
  stood.rotation.x = -0.2;
  // The jack: low, red, on small wheels, its long handle up.
  const jackX = LEFT + 2.2;
  const jackZ = FAR + 2.3;
  const red = paint(0xb8402f);
  box(0.26, 0.13, 0.7, jackX, 0.125, jackZ, red, 0.014);
  box(0.16, 0.06, 0.44, jackX, 0.24, jackZ - 0.1, red, 0.012).rotation.x = 0.28;
  round(0.07, 0.03, jackX, 0.33, jackZ - 0.3, steel, 0.01);
  for (const dx of [-0.15, 0.15]) for (const dz of [-0.28, 0.28]) round(0.05, 0.04, jackX + dx, 0.05, jackZ + dz, steel, 0.008).rotation.z = Math.PI / 2;
  const handle = round(0.018, 0.95, jackX, 0.58, jackZ + 0.52, steel, 0.008);
  handle.rotation.x = 0.55;

  const camera = new THREE.PerspectiveCamera(INSIDE_ASKED.fov, width / height, 0.3, 400);
  camera.position.set(0, INSIDE_ASKED.height, 0);
  camera.rotation.set(-THREE.MathUtils.degToRad(INSIDE_ASKED.pitch), 0, 0);
  camera.updateMatrixWorld();
  const canvas = snapshot(renderer, scene, camera, width, height);
  // Give back what the thrown-away room held.
  sun.shadow.map?.dispose();
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      (m as THREE.MeshToonMaterial).map?.dispose();
      m.dispose();
    }
  });
  return { picture: prepare('inside', canvas, width, height, 'stand-in'), door: { ...INSIDE_DOOR } };
}
