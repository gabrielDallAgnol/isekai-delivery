import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LOAD_BACK, roofHeight } from '../garage/load';
import { addInk, toonMaterial } from '../look/toon';
import { RING, type DoorPlace } from './jobsPlace';
import type { ValleyJobName } from './jobsList';
import type { ValleyLand } from './valleyLand';

/**
 * What a delivery puts into the valley besides its kite (garage/kite.ts): the ring on the ground, the load on the
 * roof, and the door it goes to. Each is one mesh with its colours in its corners. While a load is under way that is
 * the ring, the load and its ink, and the door when it is near: with the kite and its string, six calls. The lamp
 * behind the open door is a seventh thing, but by then the load, the ring and the kite are gone.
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

/** What is on the roof: x across the car, z toward its nose, y up from the roof. */
const LOADS: Partial<Record<ValleyJobName, () => THREE.BufferGeometry[]>> = {
  // An open crate, straw, and the bowls turned over in it.
  bowls: () => [
    box(WOOD, 0.94, 0.3, 1.02, 0, 0.15, 0), box(DARK, 0.98, 0.05, 1.06, 0, 0.05, 0), box(DARK, 0.98, 0.05, 1.06, 0, 0.27, 0), box(STRAW, 0.86, 0.1, 0.94, 0, 0.3, 0),
    ...[[-0.24, -0.27, CREAM], [0.22, -0.25, BLUE], [-0.02, 0.05, 0x7d9a7a], [-0.26, 0.3, 0x8a4a30], [0.25, 0.29, CREAM]].map(([x, z, colour]) => round(colour, 0.075, 0.155, 0.15, x, 0.41, z)),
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

export class JobThings {
  readonly group = new THREE.Group();
  private ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private paint = toonMaterial({ rimStrength: 0.08, emissive: 0x15110d, emissiveIntensity: 1 });
  private loads = new Map<ValleyJobName, THREE.Mesh>();
  private load: THREE.Mesh | null = null;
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
    const ring = new THREE.RingGeometry(RING - 0.34, RING, SIDES).rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.ring.frustumCulled = false;
    this.ring.visible = false;
    this.group.add(this.ring);
  }

  /** The ring, chalked on the ground as the ground lies there; or none. */
  mark(spot: { x: number; z: number } | null, colour = 0xe9573c): void {
    this.ring.visible = !!spot;
    if (!spot) return;
    this.ring.material.color.set(colour);
    const { position } = this.ring;
    position.set(spot.x, this.land.height(spot.x, spot.z), spot.z);
    const points = this.ring.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < points.count; i++) points.setY(i, this.land.height(spot.x + points.getX(i), spot.z + points.getZ(i)) - position.y + 0.06);
    points.needsUpdate = true;
  }

  /** Rope this job's load on the roof, or take off what is there. */
  carry(job: ValleyJobName | null): void {
    if (this.load) this.load.visible = false;
    this.load = null;
    const shapes = job && LOADS[job];
    if (!shapes) return;
    let mesh = this.loads.get(job);
    if (!mesh) {
      this.roof ??= roofHeight(this.body);
      mesh = new THREE.Mesh(mergeGeometries(shapes()), this.paint);
      addInk(mesh, 0.016);
      this.body.add(mesh);
      this.loads.set(job, mesh);
    }
    mesh.position.set(0, this.roof!, LOAD_BACK);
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
    if (!this.door) return;
    this.door.visible = Math.hypot(x - this.place.x, z - this.place.z) < 150;
    if (this.slid < 0 || this.slid >= SLIDE_FOR) return;
    this.slid = Math.min(SLIDE_FOR, this.slid + dt);
    const t = this.slid / SLIDE_FOR;
    this.slide(1 - (1 - t) ** 3);
  }
}
