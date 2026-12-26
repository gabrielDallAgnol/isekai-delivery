import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RIDES } from '../car/roadCar';
import { LOAD_BACK, roofHeight } from '../garage/load';
import { addInk, toonMaterial } from '../look/toon';
import { RING, type DoorPlace } from './jobsPlace';
import type { ValleyJobName } from './jobsList';
import type { ValleyLand } from './valleyLand';

/**
 * What a delivery puts into the valley besides its kite (garage/kite.ts): the ring on the ground with a column of light
 * over it, the load on the roof, and the door it goes to. Each is one mesh with its colours in its corners. While a load
 * is under way that is the ring, the light, the load and its ink, and the door when it is near: with the kite and its
 * string, seven calls. The lamp behind the open door is another, but by then the load, the ring and the kite are gone.
 *
 * The light is for the last hundred metres. The kite has left the top of the picture by then, and a ring that lies on
 * the ground is one dot high: without something upright nobody knows where to brake.
 */

const at = new THREE.Matrix4();
/** One plain shape in one colour, put in its place. */
function piece(geometry: THREE.BufferGeometry, colour: number, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(at.makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(x, y, z));
  const { r, g, b } = new THREE.Color(colour);
  const n = geometry.getAttribute('position').count;
  const colours = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colours.set([r, g, b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}
const box = (colour: number, w: number, h: number, d: number, x: number, y: number, z: number, turn?: [number, number, number]) => piece(new THREE.BoxGeometry(w, h, d), colour, x, y, z, turn);
const round = (colour: number, top: number, foot: number, h: number, x: number, y: number, z: number, sides = 10, turn?: [number, number, number]) => piece(new THREE.CylinderGeometry(top, foot, h, sides), colour, x, y, z, turn);

const WOOD = 0xb58a55;
const DARK = 0x4a3326;
const ROPE = 0xe2d3a8;
const STRAW = 0xd9b45c;
const RED = 0xc8412f;
const BLUE = 0x2f4f8f;
const CREAM = 0xf4ead2;

/** The bowls are the one load that can be seen to be broken. */
type Load = ValleyJobName | 'pieces';
/** What is on the roof: x across the car, z toward its nose, y up from the roof. */
const LOADS: Partial<Record<Load, () => THREE.BufferGeometry[]>> = {
  // An open crate, straw, and the bowls turned over in it.
  bowls: () => [
    box(WOOD, 0.94, 0.3, 1.02, 0, 0.15, 0), box(DARK, 0.98, 0.05, 1.06, 0, 0.05, 0), box(DARK, 0.98, 0.05, 1.06, 0, 0.27, 0), box(STRAW, 0.86, 0.1, 0.94, 0, 0.3, 0),
    ...[[-0.24, -0.27, CREAM], [0.22, -0.25, BLUE], [-0.02, 0.05, 0x7d9a7a], [-0.26, 0.3, 0x8a4a30], [0.25, 0.29, CREAM]].map(([x, z, colour]) => round(colour, 0.075, 0.155, 0.15, x, 0.41, z)),
  ],
  // The same crate when more is broken than whole: one bowl on its side, and pieces of the others.
  pieces: () => [
    box(WOOD, 0.94, 0.3, 1.02, 0, 0.15, 0), box(DARK, 0.98, 0.05, 1.06, 0, 0.05, 0), box(DARK, 0.98, 0.05, 1.06, 0, 0.27, 0), box(STRAW, 0.86, 0.1, 0.94, 0, 0.3, 0),
    round(CREAM, 0.075, 0.155, 0.15, -0.24, 0.42, -0.2, 10, [1.2, 0, 0.5]),
    ...[[0.2, -0.26, BLUE, 0.7], [0.05, 0.02, 0x7d9a7a, 2.1], [-0.26, 0.28, 0x8a4a30, 4], [0.27, 0.12, CREAM, 5.2], [0.12, 0.36, CREAM, 3], [-0.02, -0.34, 0x7d9a7a, 1.4]].map(([x, z, colour, turn]) => round(colour, 0, 0.13, 0.05, x, 0.39, z, 3, [0.5, turn, 0.35])),
  ],
  // A lacquered box in three tiers, tied up in its cloth.
  eel: () => [
    ...[0, 1, 2].flatMap((k) => [box(0x2b1a18, 0.74, 0.15, 0.74, 0, 0.09 + k * 0.17, 0), box(RED, 0.77, 0.03, 0.77, 0, 0.17 + k * 0.17, 0)]),
    box(0xf0a030, 0.16, 0.54, 0.8, 0, 0.27, 0), box(0xf0a030, 0.8, 0.54, 0.16, 0, 0.27, 0),
    box(0xf0a030, 0.36, 0.13, 0.12, -0.14, 0.61, 0, [0, 0, 0.5]), box(0xf0a030, 0.36, 0.13, 0.12, 0.14, 0.61, 0, [0, 0, -0.5]),
  ],
  // A bundle of them shut, and one that would not stay so.
  umbrellas: () => [
    ...[[-0.3, 0.08, RED], [-0.1, 0.08, BLUE], [0.1, 0.08, CREAM], [0.3, 0.08, 0x6a7a4e], [-0.2, 0.24, 0xf0a030], [0, 0.24, RED], [0.2, 0.24, BLUE]].flatMap(([x, y, colour]) => [round(colour, 0.03, 0.095, 1.35, x, y, 0, 7, [Math.PI / 2, 0, 0]), round(DARK, 0.018, 0.018, 1.8, x, y, -0.08, 5, [Math.PI / 2, 0, 0])]),
    ...[-0.3, 0.32].map((z) => box(ROPE, 0.82, 0.3, 0.05, 0, 0.16, z)),
    round(DARK, 0.018, 0.018, 0.95, 0.05, 0.72, 0.1, 5, [0, 0, -0.16]), round(RED, 0.02, 0.8, 0.34, 0.12, 1.14, 0.1, 14, [0, 0, -0.16]), round(CREAM, 0.21, 0.42, 0.095, 0.115, 1.17, 0.1, 14, [0, 0, -0.16]),
  ],
  // The block in its straw, with a corner of it out in the sun.
  ice: () => [
    box(0xbfe6f2, 0.8, 0.52, 0.98, 0, 0.3, 0), box(0xeefafd, 0.62, 0.03, 0.8, 0, 0.565, 0), box(STRAW, 0.9, 0.34, 0.8, 0, 0.18, -0.1), box(0xb8923f, 0.96, 0.05, 0.86, 0, 0.35, -0.1),
    ...[-0.32, 0.12].map((z) => box(ROPE, 0.94, 0.6, 0.05, 0, 0.3, z)), box(ROPE, 0.05, 0.6, 1.02, 0, 0.3, 0),
  ],
  // A long lacquered letter box with a red cord round it, far too fine for having nothing in it.
  letter: () => [
    box(0x2b1a18, 0.5, 0.2, 1.1, 0, 0.18, 0), box(0xd9a441, 0.53, 0.035, 1.13, 0, 0.25, 0), box(0x2b1a18, 0.52, 0.06, 1.12, 0, 0.3, 0), box(WOOD, 0.7, 0.07, 0.12, 0, 0.035, -0.36), box(WOOD, 0.7, 0.07, 0.12, 0, 0.035, 0.36),
    box(RED, 0.56, 0.3, 0.07, 0, 0.19, 0), box(RED, 0.07, 0.3, 1.16, 0, 0.19, 0), box(RED, 0.3, 0.1, 0.1, -0.13, 0.4, 0, [0, 0, 0.45]), box(RED, 0.3, 0.1, 0.1, 0.13, 0.4, 0, [0, 0, -0.45]),
  ],
  // A tall lantern of paper in a frame, roped upright, and lit: its paper is as bright as this paint gets.
  candle: () => [
    box(DARK, 0.72, 0.08, 0.72, 0, 0.04, 0), box(0xffdf94, 0.5, 0.72, 0.5, 0, 0.46, 0), box(0xfff6cf, 0.52, 0.3, 0.3, 0, 0.36, 0), box(0xfff6cf, 0.3, 0.3, 0.52, 0, 0.36, 0),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => box(DARK, 0.07, 0.84, 0.07, x * 0.27, 0.46, z * 0.27)),
    ...[0.12, 0.6, 0.85].map((y) => box(DARK, 0.6, 0.05, 0.6, 0, y, 0)), round(DARK, 0.12, 0.56, 0.2, 0, 0.98, 0, 4, [0, Math.PI / 4, 0]), round(RED, 0.05, 0.05, 0.12, 0, 1.12, 0, 6),
    ...[-0.62, 0.62].map((x) => box(ROPE, 0.75, 0.035, 0.035, x * 0.8, 0.42, 0, [0, 0, x > 0 ? -1.05 : 1.05])),
  ],
  // The head of a wide wooden rake with half its teeth, on what is left of its pole.
  rake: () => [
    box(WOOD, 1.25, 0.1, 0.12, 0, 0.3, 0.5), ...[-0.56, -0.42, -0.14, 0.28, 0.56].map((x) => box(DARK, 0.06, 0.34, 0.06, x, 0.14, 0.52)), round(WOOD, 0.035, 0.035, 1.5, 0, 0.33, -0.22, 6, [Math.PI / 2, 0, 0]), round(WOOD, 0.035, 0.035, 0.7, 0.32, 0.08, -0.4, 6, [Math.PI / 2, 0, 0.25]),
    box(0x2f5f7f, 0.42, 0.16, 0.34, -0.32, 0.1, -0.35), box(ROPE, 0.2, 0.12, 0.09, 0, 0.36, 0.45), box(ROPE, 1, 0.05, 0.06, 0, 0.37, -0.3),
  ],
  // A shallow tub with its hoops, water to the brim, a wet cloth over half of it and a lily leaf.
  carp: () => [
    round(WOOD, 0.56, 0.5, 0.42, 0, 0.21, 0, 16), round(DARK, 0.575, 0.565, 0.05, 0, 0.33, 0, 16), round(DARK, 0.535, 0.53, 0.05, 0, 0.12, 0, 16), round(0x4f93a6, 0.5, 0.5, 0.02, 0, 0.425, 0, 16), round(0xb9dfe2, 0.2, 0.2, 0.01, 0.18, 0.44, 0.16, 10),
    round(0x5d8a4a, 0.17, 0.17, 0.02, 0.24, 0.45, -0.16, 9), box(0x2f4f8f, 0.62, 0.04, 0.5, -0.26, 0.45, 0, [0, 0.2, 0]), box(ROPE, 1.2, 0.04, 0.06, 0, 0.2, 0.42), box(ROPE, 1.2, 0.04, 0.06, 0, 0.2, -0.42),
  ],
  // A round basket lined with straw, eggs to the top of it.
  eggs: () => [
    round(0xa8793f, 0.5, 0.38, 0.34, 0, 0.17, 0, 14), round(0x7a5528, 0.525, 0.5, 0.06, 0, 0.33, 0, 14), round(STRAW, 0.45, 0.45, 0.06, 0, 0.36, 0, 12),
    ...[[0, 0], [0.24, 0], [-0.24, 0.02], [0.12, 0.21], [-0.12, 0.21], [0.12, -0.21], [-0.13, -0.2]].map(([x, z]) => piece(new THREE.SphereGeometry(0.105, 8, 6).scale(1, 1.25, 1), CREAM, x, 0.45, z, [0.3 * z * 4, 0, 0.3])),
    ...[[0.06, 0.06], [-0.09, -0.04]].map(([x, z]) => piece(new THREE.SphereGeometry(0.105, 8, 6).scale(1, 1.25, 1), 0xe9d2b0, x, 0.58, z, [0.5, 0, 0.7])),
    ...[0, Math.PI / 2].map((turn) => box(ROPE, 1.1, 0.04, 0.05, 0, 0.12, 0, [0, turn + 0.4, 0])),
  ],
};

/** How wide and high the doorway is, and how far its door slides. */
const DOORWAY = { wide: 1.6, high: 2.05, slides: 1.55 };
/** How far the door stands out from the wall: clear of whatever timber is on it. */
const OUT = 0.26;
/** Seconds the door takes. */
const SLIDE_FOR = 0.6;

function standing(): THREE.BufferGeometry[] {
  const { wide, high } = DOORWAY;
  const post = wide / 2 + 0.08;
  return [
    box(0x1b1512, wide, high, 0.04, 0, high / 2, OUT - 0.14), box(0xa99a86, wide + 0.7, 0.14, 0.7, 0, 0.07, OUT + 0.25),
    box(RED, 0.16, high + 0.1, OUT + 0.02, -post, high / 2, OUT / 2), box(RED, 0.16, high + 0.1, OUT + 0.02, post, high / 2, OUT / 2),
    box(RED, wide * 2 + 0.36, 0.16, OUT + 0.16, wide / 2 - 0.05, high + 0.08, (OUT + 0.16) / 2),
    // The lantern on its arm, not lit yet.
    box(DARK, 0.07, 0.07, 0.8, -post - 0.35, high + 0.3, 0.4), round(DARK, 0.1, 0.1, 0.05, -post - 0.35, high + 0.2, 0.68), round(0xe9dfc8, 0.17, 0.17, 0.4, -post - 0.35, high - 0.03, 0.68), round(DARK, 0.1, 0.1, 0.05, -post - 0.35, high - 0.26, 0.68),
  ];
}
function sliding(): THREE.BufferGeometry[] {
  const { wide, high } = DOORWAY;
  const z = OUT + 0.05;
  return [
    box(CREAM, wide, high - 0.1, 0.03, 0, high / 2 + 0.03, z),
    ...[-1, -0.34, 0.34, 1].map((k) => box(0x6b4a33, 0.06, high - 0.1, 0.06, (k * (wide - 0.06)) / 2, high / 2 + 0.03, z)),
    ...[0.1, 0.75, 1.2, 1.65, high - 0.02].map((y) => box(0x6b4a33, wide, 0.06, 0.055, 0, y, z)),
    box(0x8a6242, wide - 0.08, 0.55, 0.045, 0, 0.42, z),
  ];
}
/** What is lit when the load has been taken: the room behind the door and the lantern; and the note that is left. */
function lit(): THREE.BufferGeometry[] {
  const { wide, high } = DOORWAY;
  const post = wide / 2 + 0.08;
  return [
    box(0xf39a35, wide - 0.02, high - 0.04, 0.02, 0, high / 2, OUT - 0.1), box(0xb5602a, wide - 0.02, 0.42, 0.02, 0, 0.22, OUT - 0.08), box(0xffc766, wide - 0.02, 0.05, 0.02, 0, 0.44, OUT - 0.07),
    // (A short curtain hangs in it, in three.)
    ...[-1, 0, 1].map((k) => box(k ? 0x9c2c20 : 0xb23626, wide / 3 - 0.05, 0.56, 0.02, (k * wide) / 3, high - 0.32, OUT - 0.02, [0, 0, k * 0.03])),
    round(0xffc45c, 0.185, 0.185, 0.41, -post - 0.35, high - 0.03, 0.68), round(0xfff0b8, 0.188, 0.188, 0.16, -post - 0.35, high - 0.05, 0.68),
    box(0xfffaf0, 0.3, 0.42, 0.02, post, 1.45, OUT + 0.03, [0, 0, 0.09]),
  ];
}

const SIDES = 44;
/**
 * The column of light: how high it reaches, how strong it is at its foot, on the way up and at the top, how many panes
 * go round it (every other one is cream, since against an evening sky one colour alone is lost), and how fast it turns.
 */
const LIGHT = { high: 12, strong: [0.85, 0.72, 0.4, 0], panes: 8, turns: 0.5 };
/** Beyond this it is drawn larger in step, metres, up to so many times: it is never less than a mark at the end of the street. */
const TRUE_TO = 70;
const MOST = 2;
/** Between these two distances of the car from the ring it goes out, metres: whoever is nearly there sees the ring itself, and is not to look through a wall. */
const GOES_OUT = { from: 26, to: 7 };

/** Paint whose strength is in the corners too: it is for things that end softly. */
const soft = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true });
/** Give a shape this strength at each of its corners. */
function fading(geometry: THREE.BufferGeometry, strength: (i: number) => number): THREE.BufferGeometry {
  const n = geometry.getAttribute('position').count;
  const colours = new Float32Array(n * 4).fill(1);
  for (let i = 0; i < n; i++) colours[i * 4 + 3] = strength(i);
  return geometry.setAttribute('color', new THREE.BufferAttribute(colours, 4));
}

export class JobThings {
  readonly group = new THREE.Group();
  private ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private paint = toonMaterial({ rimStrength: 0.08, emissive: 0x15110d, emissiveIntensity: 1 });
  private light: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private loads = new Map<Load, THREE.Mesh>();
  private load: THREE.Mesh | null = null;
  private carries: Load | null = null;
  private body: THREE.Object3D;
  private roof: number | null = null;
  private door: THREE.Mesh | null = null;
  private lamp: THREE.Mesh | null = null;
  /** Where the sliding part's corners begin, and where each of them is with the door shut. */
  private slideFrom = 0;
  private shut = new Float32Array(0);
  private slid = -1;
  private place = { x: 0, z: 0 };

  constructor(private land: ValleyLand, car: THREE.Group) {
    this.paint.vertexColors = true;
    this.body = car.getObjectByName('body') ?? car;
    // (Its line, and a wash of the same colour within it that fades to the middle: four circles of corners.)
    const within = [0.34, RING - 0.4, RING - 0.4, RING];
    const strong = [0.12, 0.42, 0.95, 0.95];
    const ring = new THREE.RingGeometry(1, 2, SIDES, within.length - 1).rotateX(-Math.PI / 2);
    const spots = ring.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < spots.count; i++) {
      const [x, z] = [spots.getX(i), spots.getZ(i)];
      const by = within[Math.floor(i / (SIDES + 1))] / Math.hypot(x, z);
      spots.setX(i, x * by).setZ(i, z * by);
    }
    const chalk = soft();
    Object.assign(chalk, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.ring = new THREE.Mesh(fading(ring, (i) => strong[Math.floor(i / (SIDES + 1))]), chalk);
    // (Three goes high, and each pane two sides wide, with corners of its own.)
    const tube = new THREE.CylinderGeometry(RING - 0.1, RING - 0.1, LIGHT.high, LIGHT.panes * 2, 3, true).translate(0, LIGHT.high / 2, 0).toNonIndexed();
    const tall = tube.getAttribute('position');
    this.light = new THREE.Mesh(fading(tube, (i) => LIGHT.strong[Math.round((tall.getY(i) / LIGHT.high) * 3)]), soft());
    for (const each of [this.ring, this.light]) {
      each.frustumCulled = false;
      each.visible = false;
      // (After the sky and the water, which would be painted over it.)
      each.renderOrder = 4;
      this.group.add(each);
    }
  }

  /** The ring, chalked on the ground as the ground lies there; or none. */
  mark(spot: { x: number; z: number } | null, colour = 0xe9573c): void {
    this.ring.visible = this.light.visible = !!spot;
    if (!spot) return;
    this.ring.material.color.set(colour);
    const panes = this.light.geometry.getAttribute('color') as THREE.BufferAttribute;
    const way = this.light.geometry.getAttribute('uv');
    const [own, cream] = [new THREE.Color(colour), new THREE.Color(0xfff0cf)];
    for (let i = 0; i < panes.count; i += 3) {
      const across = (way.getX(i) + way.getX(i + 1) + way.getX(i + 2)) / 3;
      const { r, g, b } = Math.floor(across * LIGHT.panes) % 2 ? cream : own;
      for (let k = i; k < i + 3; k++) panes.setXYZ(k, r, g, b);
    }
    panes.needsUpdate = true;
    const { position } = this.ring;
    position.set(spot.x, this.land.height(spot.x, spot.z), spot.z);
    const points = this.ring.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < points.count; i++) points.setY(i, this.land.height(spot.x + points.getX(i), spot.z + points.getZ(i)) - position.y + 0.06);
    points.needsUpdate = true;
    this.light.position.copy(position);
  }

  /** Rope this job's load on the roof, or take off what is there. */
  carry(job: Load | null): void {
    if (job === this.carries) return;
    // (Measured anew for each load: he may have been home since, and have a rack on the roof, or none any more.)
    if (!this.carries) this.roof = null;
    this.carries = job;
    if (this.load) this.load.visible = false;
    this.load = null;
    const shapes = job && LOADS[job];
    if (!shapes) return;
    this.roof ??= roofHeight(this.body);
    let mesh = this.loads.get(job);
    if (!mesh) {
      mesh = new THREE.Mesh(mergeGeometries(shapes()), this.paint);
      addInk(mesh, 0.016);
      // (It rides on the car, whatever else of it is changed for the road.)
      mesh.userData[RIDES] = true;
      this.body.add(mesh);
      this.loads.set(job, mesh);
    }
    mesh.position.set(0, this.roof, LOAD_BACK);
    mesh.visible = true;
    this.load = mesh;
    this.slip(0);
  }
  /** How far it has worked loose on its ropes, 0 to 1. */
  slip(by: number): void {
    this.load?.rotation.set(0, by * 0.5, by * 0.22);
  }

  /** The door it goes to, shut and dark. */
  hang(place: DoorPlace | null): void {
    if (this.lamp) this.lamp.visible = false;
    this.slid = -1;
    if (!place) {
      if (this.door) this.door.visible = false;
      return;
    }
    if (!this.door) {
      const still = mergeGeometries(standing());
      this.slideFrom = still.getAttribute('position').count;
      this.door = new THREE.Mesh(mergeGeometries([still, ...sliding()]), this.paint);
      this.shut = Float32Array.from(this.door.geometry.getAttribute('position').array);
      this.lamp = new THREE.Mesh(mergeGeometries(lit()), new THREE.MeshBasicMaterial({ vertexColors: true }));
      this.lamp.visible = false;
      this.door.add(this.lamp);
      this.group.add(this.door);
      // (The door's own ball is of the door shut; open, it reaches a little further.)
      this.door.geometry.computeBoundingSphere();
      this.door.geometry.boundingSphere!.radius += DOORWAY.slides;
    }
    this.door.position.set(place.door.x, place.door.y, place.door.z);
    this.door.rotation.y = Math.atan2(place.out.x, place.out.z);
    this.place = place.door;
    this.slide(0);
  }
  private slide(by: number): void {
    const points = this.door!.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = this.slideFrom; i < points.count; i++) points.setX(i, this.shut[i * 3] + by * DOORWAY.slides);
    points.needsUpdate = true;
  }
  /** Somebody inside has taken it: the door slides, and the lamp is lit. */
  open(): void {
    if (this.door) this.slid = 0;
    if (this.lamp) this.lamp.visible = true;
  }

  /** Once a frame. The door is drawn when the car is near enough for it to be more than a dot. */
  update(dt: number, x: number, z: number): void {
    if (this.ring.visible) {
      const far = Math.hypot(x - this.ring.position.x, z - this.ring.position.z);
      this.light.material.opacity = THREE.MathUtils.smoothstep(far, GOES_OUT.to, GOES_OUT.from);
      this.light.visible = this.light.material.opacity > 0.01;
      this.light.scale.setScalar(Math.min(MOST, Math.max(1, far / TRUE_TO)));
      this.light.rotation.y += LIGHT.turns * dt;
    }
    if (!this.door) return;
    this.door.visible = Math.hypot(x - this.place.x, z - this.place.z) < 150;
    if (this.slid < 0 || this.slid >= SLIDE_FOR) return;
    this.slid = Math.min(SLIDE_FOR, this.slid + dt);
    const t = this.slid / SLIDE_FOR;
    this.slide(1 - (1 - t) ** 3);
  }
}
