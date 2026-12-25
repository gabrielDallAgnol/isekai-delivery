import * as THREE from 'three';
import { hazed } from '../look/horizon';
import type { TreeSpot } from '../look/trees';
import type { TownBuilder } from './builder';
import type { Land } from './land';
import { stoneLantern, within } from './props';

/**
 * Landmarks: the few things in the valley that are like nothing else in it, so that a place can be known again and
 * found from far off. An open world is only as large as the number of places in it that can be told apart.
 *
 *   - THE SHRINE stands beside the old highway just outside the south gate, on a terrace faced with stone: a flight of
 *     stone steps under a red gate, two stone lanterns at the head of the steps, a small hall under a tiled roof, and
 *     a great old pine with a straw rope round its trunk. It is the first thing of the town that the road from
 *     the pass comes to, and the pine stands over every roof in the town.
 *   - THE CASTLE is a keep on a wooded hill a mile beyond the valley, flat as the mountains are (look/horizon.ts) and
 *     wearing the same far air. It is scenery: the car's box ends long before it, so it never comes nearer.
 *
 * Everything here is made after the town and throws none of the town's dice. The car is kept off the shrine by
 * circles added to the END of the plan's list, so every circle that was there keeps its place in it.
 */

export interface Landmark {
  name: 'shrine' | 'castle';
  x: number;
  y: number;
  z: number;
  /** Which way it faces, as a step along x and along z. */
  out: [number, number];
}

export interface LandmarkAsks {
  land: Land;
  /** Whether a round patch of ground is free of buildings, fields, farms and roads (plan.ts). */
  clear: (x: number, z: number, room: number) => boolean;
  trees: TreeSpot[];
  posts: Array<{ x: number; z: number; radius: number }>;
  yards: Array<{ x: number; z: number; halfX: number; halfZ: number }>;
  /** Where the main street's two gates are, and how wide the street is. */
  south: number;
  north: number;
  street: number;
  /** The middle of the land, which the far mountains stand round. */
  middle: { x: number; z: number };
}

const RED = 0xc4402f;
const BLACK = 0x2a2422;
const STONE = 0x8b8680;
const STONE_PALE = 0x9a968e;
const MOSS = 0x7d9550;
const ROPE = 0xcdb37a;

/** A flat-sided block that narrows upward: its sides, and its top as a separate piece. */
function terrace(halfW: number, halfD: number, high: number, inset: number): { sides: THREE.BufferGeometry; top: THREE.BufferGeometry } {
  const foot = [[-halfW, 0, halfD], [halfW, 0, halfD], [halfW, 0, -halfD], [-halfW, 0, -halfD]];
  const brow = foot.map(([x, , z]) => [x - Math.sign(x) * inset, high, z - Math.sign(z) * inset]);
  const pos: number[] = [];
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    pos.push(...foot[i], ...foot[n], ...brow[n], ...foot[i], ...brow[n], ...brow[i]);
  }
  const flat = (points: number[]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
    geo.computeVertexNormals();
    return geo;
  };
  return { sides: flat(pos), top: flat([...brow[0], ...brow[1], ...brow[2], ...brow[0], ...brow[2], ...brow[3]]) };
}

/**
 * The shrine, at the first of a few spots beside the highway outside a gate where the ground is free. It faces the
 * road. Returns where it stands, or nothing if no spot was free.
 */
function shrine(b: TownBuilder, asks: LandmarkAsks): Landmark | null {
  const HALF_W = 6.5;
  const HALF_D = 6;
  const HIGH = 2.6;
  const far = asks.street / 2 + 16;
  const spots: Array<[number, number]> = [];
  // (Outside the south gate first, where the road from the pass comes in: it is the first thing of the town a driver
  // comes to. A cherry by the steps is welcome; a tree where the terrace or the steps would be is not.)
  for (const [gate, way] of [[asks.south, 1], [asks.north, -1]]) for (const back of [26, 40, 54, 68]) for (const side of [1, -1]) spots.push([side * far, gate + way * back]);
  const inWay = (t: TreeSpot, x: number, z: number) => Math.abs(t.z - z) < HALF_W + 1.5 && (Math.abs(t.x - x) < HALF_D + 1.5 || (Math.abs(t.z - z) < 3.4 && Math.abs(t.x) < Math.abs(x) && Math.abs(t.x) > Math.abs(x) - HALF_D - 8));
  const free = spots.find(([x, z]) => asks.clear(x, z, 12.5) && !asks.trees.some((t) => inWay(t, x, z)));
  if (!free) return null;
  const [x, z] = free;
  // (Its front, which is +z in its own place, is turned to the road.)
  const side = Math.sign(x);
  const ground = asks.land.height(x, z);
  const at = new THREE.Matrix4().makeRotationY((-side * Math.PI) / 2).setPosition(x, ground, z);
  const stone = b.flat(STONE, 0.05);
  const pale = b.flat(STONE_PALE, 0.06);
  const red = b.flat(RED, 0.08);
  const black = b.flat(BLACK, 0.05);

  // The terrace: a wall of stone leaning in a little, a course of paler stone along its top, and moss on it.
  const wall = terrace(HALF_W, HALF_D, HIGH, 0.45);
  b.add(wall.sides, stone, at, 0.04);
  b.add(wall.top, b.flat(MOSS, 0.04), at, 0, false, true);
  b.box(pale, at, (HALF_W - 0.45) * 2 + 0.16, 0.16, (HALF_D - 0.45) * 2 + 0.16, 0, HIGH - 0.16, 0, 0.03);
  b.box(b.flat(MOSS, 0.04), at, (HALF_W - 0.55) * 2, 0.04, (HALF_D - 0.55) * 2, 0, HIGH, 0);
  // The steps, up the middle of the front, between two low walls.
  const STEPS = 13;
  const TREAD = 0.32;
  const RISE = HIGH / STEPS;
  const WIDE = 2.8;
  const foot = HALF_D + STEPS * TREAD;
  for (let k = 0; k < STEPS; k++) b.box(k % 2 ? pale : stone, at, WIDE, RISE * (k + 1), TREAD + 0.02, 0, 0, foot - (k + 0.5) * TREAD, 0.02);
  for (const s of [1, -1]) {
    const cheek = new THREE.BoxGeometry(0.34, 0.5, Math.hypot(STEPS * TREAD, HIGH) + 0.3);
    cheek.rotateX(Math.atan2(HIGH, STEPS * TREAD));
    cheek.translate(s * (WIDE / 2 + 0.17), HIGH / 2 + 0.2, HALF_D + (STEPS * TREAD) / 2);
    b.add(cheek, stone, at, 0.03);
  }
  // The red gate at the foot of the steps: two pillars leaning in a hair, a tie beam, a lintel, and a black cap that
  // turns up at its ends.
  const gateZ = foot + 1.5;
  for (const s of [1, -1]) {
    b.rod(red, at, 0.19, 0.23, 4.3, s * 1.75, 0, gateZ, 0.035, 10);
    b.rod(black, at, 0.3, 0.32, 0.4, s * 1.75, 0, gateZ, 0.02, 10);
    const stands = new THREE.Vector3(s * 1.75, 0, gateZ).applyMatrix4(at);
    asks.posts.push({ x: stands.x, z: stands.z, radius: 0.42 });
    const tip = new THREE.BoxGeometry(1.0, 0.16, 0.5);
    tip.rotateZ(s * 0.2);
    tip.translate(s * 2.9, 4.34, gateZ);
    b.add(tip, black, at, 0.03);
  }
  b.box(red, at, 4.3, 0.26, 0.24, 0, 3.2, gateZ, 0.03);
  b.box(red, at, 5.3, 0.3, 0.36, 0, 3.92, gateZ, 0.03);
  b.box(black, at, 5.0, 0.16, 0.5, 0, 4.22, gateZ, 0.03);
  b.box(red, at, 0.24, 0.46, 0.2, 0, 3.46, gateZ);
  // Two stone lanterns at the head of the steps: the town's own (props.ts), so whatever lights those lights these.
  const top = within(at, 0, 0, 0, HIGH + 0.04);
  for (const s of [1, -1]) stoneLantern(b, within(top, s * 2.3, HALF_D - 1.3));
  // The hall: small, on a stone foot at the back of the terrace. Plaster between red posts, a dark doorway, a box for
  // offerings before it, and the town's tile over it with wide eaves.
  const hall = within(top, 1.6, -2.3);
  b.box(pale, hall, 4.0, 0.45, 3.4, 0, 0, 0, 0.03);
  b.box(b.flat(b.plaster, 0.05, 0.2), hall, 2.5, 2.0, 2.0, 0, 0.45, 0, 0.03);
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(red, hall, 0.18, 2.0, 0.18, sx * 1.22, 0.45, sz * 0.98, 0.025);
  b.box(red, hall, 2.74, 0.2, 2.26, 0, 2.3, 0);
  b.box(black, hall, 1.0, 1.45, 0.08, 0, 0.45, 1.0);
  b.box(b.flat(0x6d5340, 0.07), hall, 0.9, 0.42, 0.46, 0, 0.45, 1.42, 0.025);
  b.roof(hall, 'gable', 2.25, 1.95, 2.1, 34, 0, true, 0.2, { halfLong: 1.25, halfShort: 1.0, top: 2.45 }, 'tile');
  // The great old pine, three times the size of any other in the valley: one of the valley's own trees, so it is
  // drawn and it moves as they do. A straw rope goes round its trunk, with folded white papers hanging from it.
  const pine = new THREE.Vector3(-3.1, 0, 0.6).applyMatrix4(top);
  asks.trees.push({ kind: 'tree_pine_b', x: pine.x, z: pine.z, y: pine.y - 0.05, scale: 3.3, turn: 2.2 });
  const trunk = within(top, -3.1, 0.6);
  const rope = new THREE.TorusGeometry(0.66, 0.085, 6, 14);
  rope.rotateX(Math.PI / 2);
  rope.translate(0, 1.55, 0);
  b.add(rope, b.flat(ROPE, 0.05, 0.1), trunk, 0.02);
  const paper = b.cloth(0xf2efe6);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.2832 + 0.4;
    const strip = new THREE.PlaneGeometry(0.16, 0.42);
    strip.translate(0, 1.55 - 0.3, 0.76);
    strip.rotateY(a);
    b.add(strip, paper, trunk, 0, false, false);
  }
  // The car is kept off all of it: circles over the terrace and down the steps.
  for (const cx of [-4.3, 0, 4.3]) for (const cz of [-4, 0, 4]) {
    const p = new THREE.Vector3(cx, 0, cz).applyMatrix4(at);
    asks.posts.push({ x: p.x, z: p.z, radius: 3.25 });
  }
  for (const cz of [HALF_D + 1.2, HALF_D + 3.2]) {
    const p = new THREE.Vector3(0, 0, cz).applyMatrix4(at);
    asks.posts.push({ x: p.x, z: p.z, radius: 1.75 });
  }
  // Trodden earth from the road to the foot of the steps and round the terrace's foot.
  asks.yards.push({ x: x - side * 3, z, halfX: HALF_D + 6.5, halfZ: HALF_W + 1.6 });
  return { name: 'shrine', x, y: ground + HIGH, z, out: [-side, 0] };
}

/**
 * The castle: a keep of three roofs on a stone foot, on a wooded hill, all of it flat shapes in four colours that
 * stand upright facing the valley, as the far mountains do. One thing to draw.
 */
function castle(b: TownBuilder, asks: LandmarkAsks): Landmark {
  const x = asks.middle.x - 64;
  const z = asks.middle.z - 1500;
  const HILL = 74;
  const SIZE = 1.6;
  // (Hill, stone, plaster, roof: four squares of colour in one small picture, and each shape points at its square.)
  const paints = ['#55634d', '#8d8f92', '#e9e6df', '#3f4756'];
  const canvas = document.createElement('canvas');
  canvas.width = paints.length;
  canvas.height = 1;
  const g = canvas.getContext('2d')!;
  paints.forEach((paint, i) => {
    g.fillStyle = paint;
    g.fillRect(i, 0, 1, 1);
  });
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.magFilter = picture.minFilter = THREE.NearestFilter;
  picture.generateMipmaps = false;
  const pos: number[] = [];
  const uv: number[] = [];
  /** A flat shape with no hollows, by its corners in order; each layer stands a little in front of the last. */
  const shape = (paint: number, layer: number, points: number[][]) => {
    for (let i = 1; i + 1 < points.length; i++) {
      for (const p of [points[0], points[i], points[i + 1]]) {
        pos.push(p[0], p[1], layer * 1.5);
        uv.push((paint + 0.5) / paints.length, 0.5);
      }
    }
  };
  // The hill: a long back with the keep on its highest shoulder, and its foot far under the horizon.
  const hill: number[][] = [[0, -HILL - 160]];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const along = -520 + t * 1040;
    const hump = Math.max(0, Math.cos((t - 0.5) * Math.PI)) ** 1.6;
    hill.push([along, -HILL + HILL * hump * (0.9 + 0.1 * Math.cos(t * 9))]);
  }
  shape(0, 0, hill.map(([px, py]) => [px, Math.min(py, 0.5)]));
  const s = SIZE;
  const tier = (half: number, y0: number, y1: number, eave: number, roofTop: number, roofHalf: number) => {
    shape(2, 2, [[-half * s, y0 * s], [half * s, y0 * s], [half * s, y1 * s], [-half * s, y1 * s]]);
    // (A roof's eaves turn up at their ends.)
    shape(3, 3, [[-(half + eave) * s, (y1 - 1.5) * s], [(half + eave) * s, (y1 - 1.5) * s], [roofHalf * s, roofTop * s], [-roofHalf * s, roofTop * s]]);
    for (const e of [1, -1]) shape(3, 3, [[e * (half + eave) * s, (y1 - 1.5) * s], [e * (half + eave + 3.5) * s, (y1 + 1.6) * s], [e * (half + eave - 6) * s, (y1 + 1) * s]]);
  };
  shape(1, 1, [[-36 * s, -2], [36 * s, -2], [27 * s, 20 * s], [-27 * s, 20 * s]]);
  tier(25, 20, 33, 7, 42, 21);
  tier(19, 42, 52, 6, 60, 15);
  tier(13, 60, 69, 6, 81, 7);
  // A gable in the middle of the lowest roof, and the two fish that stand on the ridge's ends.
  shape(3, 4, [[-9 * s, 33 * s], [9 * s, 33 * s], [0, 44 * s]]);
  shape(2, 5, [[-5 * s, 34.5 * s], [5 * s, 34.5 * s], [0, 40.5 * s]]);
  for (const e of [1, -1]) shape(3, 3, [[e * 7 * s, 81 * s], [e * 9.5 * s, 86 * s], [e * 4.5 * s, 81 * s]]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const paint = hazed(new THREE.MeshBasicMaterial({ map: picture, side: THREE.DoubleSide }), 0.26);
  b.add(geo, paint, new THREE.Matrix4().makeTranslation(x, HILL, z), 0, false, false);
  return { name: 'castle', x, y: HILL + 45 * s, z, out: [0, 1] };
}

/** Raise the landmarks, and say where each stands. */
export function raiseLandmarks(b: TownBuilder, asks: LandmarkAsks): Landmark[] {
  const made: Landmark[] = [];
  const s = shrine(b, asks);
  if (s) made.push(s);
  made.push(castle(b, asks));
  return made;
}
