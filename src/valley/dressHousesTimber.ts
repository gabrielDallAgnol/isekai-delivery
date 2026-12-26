import * as THREE from 'three';
import type { TownBuilder } from '../town/builder';
import { baysOn } from './housesAtlas';
import type { Lot } from './housesPlan';
import { alike, endWalls, FOOT, frontWalls, hipped, openEnd, PENT, PENT_OUT, pastEnd, roofOf, thick, type Drawn } from './housesShape';

/**
 * The timber that stands out from a wall when the car is near: posts, sills, slats, the boards of the eaves. Each piece
 * lies exactly over where it is drawn in the houses' picture, and has only the faces that can be seen from the street.
 *
 * Its ink is not a second shape but part of the piece: the narrow sides of a post are ink themselves, and an eave has a
 * dark strip along its lower edge. Seen along a street, which is how a driver sees a house, that is the drawn line.
 */
type Tone = 'frame' | 'slat' | 'ink' | 'stone' | 'board';
type P = [number, number, number];

/** The corners of one tone's faces: lists that stay as long as they ever had to be, and are filled again for the next wall. */
interface Tones {
  position: Float32Array;
  normal: Float32Array;
  /** Where on the drawn boards each corner is, and by how much its colour is that of its place. */
  uv: Float32Array;
  tint: Float32Array;
  index: Uint16Array;
  /** The numbers of `position` in use. */
  length: number;
  geo: THREE.BufferGeometry;
}
const roomFor = (corners: number): Omit<Tones, 'geo' | 'length'> => ({ position: new Float32Array(corners * 3), normal: new Float32Array(corners * 3), uv: new Float32Array(corners * 2), tint: new Float32Array(corners * 3), index: new Uint16Array(corners * 1.5) });
const SETS = Object.fromEntries((['frame', 'slat', 'ink', 'stone', 'board'] as const).map((tone) => [tone, { ...roomFor(1024), length: 0, geo: new THREE.BufferGeometry() }])) as Record<Tone, Tones>;

/** What each tone makes of the drawn boards: how much of their red, green and blue is left. */
const OWN: Record<Tone, readonly [number, number, number]> = { frame: [0.8, 0.74, 0.71], slat: [0.97, 0.87, 0.78], board: [1, 0.96, 0.9], stone: [1, 1, 1], ink: [1, 1, 1] };

/**
 * Flat faces in one wall's own place: x along the wall from its left, y the height in the world, z out from it. Without a
 * builder to come it only counts. One wall at a time: what is not given away before the next is begun is gone. (This is
 * half of all there is to build in a street, so nothing is made here that would have to be cleaned up behind it.)
 */
class Faces {
  triangles = 0;
  /** The wall that is being laid over: the height of its foot and of its top, where the eave's shade is. Null: out in the open. */
  wall: [foot: number, top: number] | null = null;
  constructor(private real: boolean) {
    for (const tone in SETS) SETS[tone as Tone].length = 0;
  }
  quad(tone: Tone, a: P, b: P, c: P, d: P): void {
    this.triangles += 2;
    if (this.real) this.four(tone, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  }
  private four(tone: Tone, ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number): void {
    const set = SETS[tone];
    const o = set.length;
    if (o + 12 > set.position.length) {
      const wider = roomFor((set.position.length / 3) * 2);
      for (const list of ['position', 'normal', 'uv', 'tint', 'index'] as const) wider[list].set(set[list]);
      Object.assign(set, wider);
    }
    const { position: p, normal: n, index } = set;
    p[o] = ax, p[o + 1] = ay, p[o + 2] = az;
    p[o + 3] = bx, p[o + 4] = by, p[o + 5] = bz;
    p[o + 6] = cx, p[o + 7] = cy, p[o + 8] = cz;
    p[o + 9] = dx, p[o + 10] = dy, p[o + 11] = dz;
    const ex = cx - ax, ey = cy - ay, ez = cz - az;
    const fx = dx - bx, fy = dy - by, fz = dz - bz;
    const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    for (let k = o; k < o + 12; k += 3) (n[k] = nx / long), (n[k + 1] = ny / long), (n[k + 2] = nz / long);
    const { uv, tint } = set;
    const own = OWN[tone];
    // Each piece is cut from one of the seven boards of the drawing, along its grain, and is a little lighter or darker than the last.
    const toss = Math.abs(Math.sin(ax * 12.9 + ay * 4.1 + az * 7.7 + dx * 3.3) * 43.7) % 1;
    const board = 0.135 + 0.127 * Math.floor(toss * 5.99);
    const upright = Math.abs(dy - ay) > Math.abs(bx - ax) + Math.abs(bz - az);
    const face = 0.88 + 0.2 * ((toss * 7.3) % 1);
    for (let c = 0; c < 4; c++) {
      const [across, along] = [c === 1 || c === 2 ? 1 : 0, c > 1 ? 1 : 0];
      uv[(o / 3 + c) * 2] = board + 0.09 * (upright ? across : along);
      uv[(o / 3 + c) * 2 + 1] = 0.04 + 0.88 * (upright ? along : across);
      const shade = face * (ny > 0 ? 1.12 : ny < 0 ? 0.6 : 1) * this.dark(p[o + c * 3 + 1]);
      tint[o + c * 3] = Math.min(1, own[0] * shade);
      tint[o + c * 3 + 1] = Math.min(1, own[1] * shade);
      tint[o + c * 3 + 2] = Math.min(1, own[2] * (0.16 + 0.84 * shade));
    }
    const [i, at] = [o / 3, o / 2];
    index[at] = index[at + 3] = i;
    index[at + 1] = i + 1;
    index[at + 2] = index[at + 4] = i + 2;
    index[at + 5] = i + 3;
    set.length = o + 12;
  }
  /** How much light there is at a height on the wall: little under the eave, and less than all of it at the wet foot. */
  private dark(y: number): number {
    if (!this.wall) return 1;
    const up = Math.min(1, Math.max(0, (y - this.wall[0]) / (this.wall[1] - this.wall[0] || 1)));
    return up > 0.45 ? 1 - 0.46 * ((up - 0.45) / 0.55) ** 1.2 : 0.76 + 0.24 * (up / 0.45);
  }
  /**
   * A piece from x0 to x1 and y0 to y1 that stands `out` from the wall (or from `from`): its front, and those of its
   * sides that are asked for: l, r, t, b in its own tone, and L, R, B in ink.
   */
  piece(tone: Tone, x0: number, x1: number, y0: number, y1: number, out: number, sides = '', from = 0): void {
    this.triangles += 2 + 2 * sides.length;
    if (!this.real) return;
    this.four(tone, x0, y0, out, x1, y0, out, x1, y1, out, x0, y1, out);
    for (let k = 0; k < sides.length; k++) {
      const side = sides[k];
      const of: Tone = side < 'a' ? 'ink' : tone;
      if (side === 'l' || side === 'L') this.four(of, x0, y0, from, x0, y0, out, x0, y1, out, x0, y1, from);
      else if (side === 'r' || side === 'R') this.four(of, x1, y0, out, x1, y0, from, x1, y1, from, x1, y1, out);
      else if (side === 't') this.four(of, x0, y1, out, x1, y1, out, x1, y1, from, x0, y1, from);
      else this.four(of, x0, y0, from, x1, y0, from, x1, y0, out, x0, y0, out);
    }
  }
  give(b: TownBuilder, at: THREE.Matrix4): void {
    for (const name in SETS) {
      const tone = name as Tone;
      const set = SETS[tone];
      const { position, normal, index, length, geo } = set;
      if (!length) continue;
      // (The builder copies what it is given, so these are only looks into the lists.)
      geo.setAttribute('position', new THREE.BufferAttribute(position.subarray(0, length), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normal.subarray(0, length), 3));
      geo.setIndex(new THREE.BufferAttribute(index.subarray(0, length / 2), 1));
      geo.setAttribute('uv', new THREE.BufferAttribute(set.uv.subarray(0, (length / 3) * 2), 2));
      geo.setAttribute('tint', new THREE.BufferAttribute(set.tint.subarray(0, length), 3));
      // (The owner's own boards in the wall's colours, and lifted as the wall is, so that a post is no darker in the shade than the drawing of it.)
      const paint = tone === 'stone' ? b.flat(0xa39d92, 0.05, 0.1) : tone === 'ink' ? b.flat(0x2a2321, 0) : b.planks();
      b.add(geo, paint, at, 0, false, tone !== 'ink');
    }
  }
}

/** A wall's own place in the world: x along it, z the way it looks, heights as they are. */
export function placeOf({ a, b }: Pick<Drawn, 'a' | 'b'>): THREE.Matrix4 {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  return new THREE.Matrix4().set(ux, 0, -uz, a[0], 0, 1, 0, 0, uz, 0, ux, a[1], 0, 0, 0, 1);
}

/** How far a post stands out from the paint. */
const PROUD = 0.07;
/** Half of a post, and the place of the top of the lintel and its foot on a wall, as they are drawn. */
const HALF = 0.1;

/** How a wall ends: at an open corner, at another wall like it, or at something else. */
type End = 'corner' | 'goes on' | 'stops';

function wallTimber(to: Faces, wall: Drawn, left: End, right: End): void {
  const { face, long, footA, footB, top, floor } = wall;
  const bays = baysOn(face, long, wall.toss);
  const n = bays.length;
  const each = long / n;
  const foot = (x: number) => footA + ((footB - footA) * x) / long;
  /** The height of a line that is drawn so far up the wall. */
  const up = (x: number, v: number) => foot(x) + (top - foot(x)) * v;
  const boards = face === 'boards';
  to.wall = [Math.min(footA, footB) + (floor ? 0 : FOOT), top];

  // Posts, each half on either side of a line between two bays. (At an open corner the two walls' posts make one.)
  for (let i = 0; i <= n; i++) {
    if (i === n && right === 'goes on') break;
    const x = i * each;
    const x0 = i === 0 && left === 'corner' ? -PROUD : i === 0 && left === 'stops' ? 0 : x - HALF;
    const x1 = i === n ? (right === 'corner' ? long + PROUD : long) : x + HALF;
    to.piece('frame', x0, x1, foot(x), top, PROUD, `${i === 0 && left === 'corner' ? '' : 'L'}${i === n && right === 'corner' ? '' : 'R'}`);
  }

  if (floor > 0) {
    if (face === 'paper') {
      // The gallery of an inn: a floor that stands out over the little roof, and a rail on it.
      const y = foot(0) + (floor > 1 ? 0.02 : 0.42);
      to.piece('frame', 0, long, y, y + 0.1, 0.36, 't');
      to.piece('frame', 0, long, y + 0.62, y + 0.7, 0.36, 'tB', 0.29);
      to.piece('frame', 0, long, y + 0.34, y + 0.38, 0.34);
      const posts = Math.max(3, Math.round(long / 1.1));
      for (let i = 0; i <= posts; i++) {
        const x = Math.min(long - 0.07, (i * long) / posts);
        to.piece('frame', x, x + 0.07, y + 0.1, y + 0.8, 0.375, 'LR', 0.3);
      }
      return;
    }
    // The beam at its foot, and a sill and a hood at each window with slats.
    to.piece('frame', 0, long, up(0, 0), up(0, 0.12), 0.05, 't');
    if (!boards) for (let i = 0; i < n; i++) if (bays[i] === 'l') {
      const [x0, x1] = [(i + 0.1) * each, (i + 0.9) * each];
      to.piece('slat', x0, x1, up(x0, 0.2), up(x0, 0.245), 0.12, 'tB');
      to.piece('slat', x0, x1, up(x0, 0.8), up(x0, 0.84), 0.12, 'B');
      for (const x of [x0, x1 - 0.05]) to.piece('slat', x, x + 0.05, up(x0, 0.245), up(x0, 0.8), 0.1, 'LR');
      for (let k = 2; k < 12; k += 2) to.piece('slat', (i + 0.13 + k * 0.0605) * each, (i + 0.13 + k * 0.0605) * each + 0.05, up(x0, 0.245), up(x0, 0.8), 0.05);
    }
    return;
  }

  // The stones the house stands on, the beam over the doors, and what each bay has.
  const [ga, gb] = [footA + FOOT, footB + FOOT];
  to.quad('stone', [0, ga - 0.2, 0.13], [long, gb - 0.2, 0.13], [long, gb + 0.09, 0.13], [0, ga + 0.09, 0.13]);
  to.quad('stone', [0, ga + 0.09, 0.13], [long, gb + 0.09, 0.13], [long, gb + 0.09, 0], [0, ga + 0.09, 0]);
  if (boards) return;
  const shop = face === 'shop';
  const [low, high] = shop ? [0.795, 0.84] : [0.722, 0.782];
  to.quad('frame', [0, up(0, low), 0.05], [long, up(long, low), 0.05], [long, up(long, high), 0.05], [0, up(0, high), 0.05]);
  to.quad('ink', [0, up(0, low), 0], [long, up(long, low), 0], [long, up(long, low), 0.05], [0, up(0, low), 0.05]);
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [i * each + HALF, (i + 1) * each - HALF];
    const mid = (x0 + x1) / 2;
    if (bays[i] === 'd') {
      const y = foot(mid) + FOOT;
      to.piece('stone', mid - 0.62, mid + 0.62, y - 0.15, y + 0.17, 0.5, 'Lrt');
    } else if (bays[i] === 'l' && shop) {
      // Slats before the shop's window: every third of those that are drawn, on a sill of their own.
      const [y0, y1] = [up(mid, 0.18), up(mid, 0.795)];
      to.piece('frame', x0, x1, y0 - 0.05, y0 + 0.03, 0.13, 'tB');
      const w = x1 - x0;
      for (let k = 0; k <= 15; k += 3) {
        const x = x0 + (k * (w - 0.056)) / 15;
        to.piece('slat', x, x + 0.056, y0 + 0.03, y1, 0.1, 'LR');
      }
      to.piece('slat', x0, x1, up(mid, 0.4), up(mid, 0.42), 0.085);
      to.piece('slat', x0, x1, up(mid, 0.6), up(mid, 0.62), 0.085);
    } else if (bays[i] === 'l') {
      to.piece('frame', x0, x1, up(mid, 0.43), up(mid, 0.457), 0.13, 'tB');
      for (const t of [0.158, 0.3, 0.44, 0.577, 0.706, 0.84]) to.piece('board', x0 + (x1 - x0) * (t - 0.015) * 1.02, x0 + (x1 - x0) * (t - 0.015) * 1.02 + 0.06, up(mid, 0.457), up(mid, 0.715), 0.06, 'L');
    } else if (bays[i] === 'w') to.piece('frame', x0, x1, up(mid, 0.3), up(mid, 0.345), 0.05, 't');
    else if (bays[i] === 'o') to.piece('board', x0, x1, up(mid, 0.08), up(mid, 0.175), 0.2, 't');
  }
}

/** The boards along the edges of the roofs, and the dark line of the ridge against the sky. */
function roofTimber(to: Faces, lot: Lot): void {
  const { level, over, wide, deep, cover } = lot;
  to.wall = null;
  const eave = level + lot.eave;
  const [l, r] = [pastEnd(lot, 0), pastEnd(lot, 1)];
  const edge = (x0: number, x1: number, y: number, z: number) => {
    to.piece('frame', x0, x1, y - 0.07, y + 0.02, z + 0.02);
    to.quad('ink', [x0, y - 0.07, z - 0.05], [x1, y - 0.07, z - 0.05], [x1, y - 0.07, z + 0.02], [x0, y - 0.07, z + 0.02]);
  };
  edge(-l, wide + r, eave, over);
  if (lot.floors > 1) edge(openEnd(lot, 0) ? -PENT_OUT : -l * 0.4, wide + (openEnd(lot, 1) ? PENT_OUT : r * 0.4), level + PENT, PENT_OUT);
  const { ridge } = roofOf(lot);
  const top = ridge + (cover === 'thatch' ? 0.34 : cover === 'tile' ? 0.36 : 0.2);
  const z = -deep / 2;
  const [x0, x1] = [hipped(lot, 0) ? deep / 2 : -l * 0.65, wide + (hipped(lot, 1) ? -deep / 2 : r * 0.65)];
  to.quad('ink', [x0, top - 0.04, z + 0.03], [x1, top - 0.04, z + 0.03], [x1, top + 0.03, z + 0.03], [x0, top + 0.03, z + 0.03]);
}

/** The edges of a gable that stands open, or of the roof that slopes down there instead: seen in the place of that end's own wall. */
function gableTimber(to: Faces, lot: Lot, side: 0 | 1): void {
  to.wall = null;
  const { edge, ridge } = roofOf(lot);
  const t = thick(lot) + 0.06;
  const past = pastEnd(lot, side) + 0.015;
  const mid = lot.deep / 2;
  const back = lot.deep + 0.5;
  // (The front of the house is at the left of its right end and at the right of its left one.)
  const x = (d: number) => (side ? d : lot.deep - d);
  const strip = (d0: number, h0: number, d1: number, h1: number) => {
    const [a, b] = x(d0) < x(d1) ? [[x(d0), h0], [x(d1), h1]] : [[x(d1), h1], [x(d0), h0]];
    to.quad('ink', [a[0], a[1] - t - 0.05, past], [b[0], b[1] - t - 0.05, past], [b[0], b[1] - t + 0.02, past], [a[0], a[1] - t + 0.02, past]);
  };
  if (hipped(lot, side)) return strip(-lot.over, edge, back, edge + lot.pitch * (lot.over - 0.5));
  strip(-lot.over, edge, mid, ridge);
  strip(mid, ridge, back, edge + lot.pitch * (lot.over - 0.5));
  if (lot.cover !== 'tile') return;
  // The tile that closes the ridge.
  to.piece('ink', mid - 0.24, mid + 0.24, ridge - 0.2, ridge + 0.5, past - 0.02, 'lrt', past - 0.3);
}

/** All the timber of one house: built if there is a builder, and in any case counted. */
export function houseTimber(lot: Lot, b: TownBuilder | null): number {
  let triangles = 0;
  const make = (wall: Drawn, fill: (to: Faces) => void) => {
    const to = new Faces(b !== null);
    fill(to);
    triangles += to.triangles;
    if (b) to.give(b, placeOf(wall));
  };
  const end = (side: 0 | 1): End => {
    const by = side ? lot.right : lot.left;
    if (!by) return openEnd(lot, side) ? 'corner' : 'stops';
    return by.kind === 'row' && by.side !== 'store' && Math.abs(by.level - lot.level) < 0.5 ? 'goes on' : 'stops';
  };
  const fronts = frontWalls(lot);
  make(fronts[0], (to) => {
    for (const wall of fronts) {
      // (Where the neighbour has fewer floors this wall ends by itself.)
      const at = (side: 0 | 1): End => (wall.floor && end(side) === 'goes on' && !alike(lot, side ? lot.right : lot.left) ? 'stops' : wall.floor && end(side) === 'goes on' && (side ? lot.right! : lot.left!).floors <= wall.floor ? 'stops' : end(side));
      wallTimber(to, wall, at(0), at(1));
    }
    roofTimber(to, lot);
  });
  for (const side of [0, 1] as const) {
    if (!openEnd(lot, side)) continue;
    const walls = endWalls(lot, side);
    make(walls[0], (to) => {
      for (const wall of walls) wallTimber(to, wall, side ? 'corner' : 'stops', side ? 'stops' : 'corner');
      gableTimber(to, lot, side);
    });
  }
  return triangles;
}

/** A storehouse has no timber to show: the step in its foot, the hood over it, and stones to stand on. */
export function storeTimber(lot: Lot, b: TownBuilder | null): number {
  const to = new Faces(b !== null);
  const wall = frontWalls(lot)[0];
  const { long, footA, footB, top } = wall;
  const up = (x: number, v: number) => {
    const foot = footA + ((footB - footA) * x) / long;
    return foot + (top - foot) * v;
  };
  to.quad('stone', [0, footA, 0.1], [long, footB, 0.1], [long, footB + FOOT + 0.12, 0.1], [0, footA + FOOT + 0.12, 0.1]);
  to.quad('stone', [0, footA + FOOT + 0.12, 0.1], [long, footB + FOOT + 0.12, 0.1], [long, footB + FOOT + 0.12, 0], [0, footA + FOOT + 0.12, 0]);
  to.quad('ink', [0, up(0, 0.27), 0.03], [long, up(long, 0.27), 0.03], [long, up(long, 0.283), 0.03], [0, up(0, 0.283), 0.03]);
  roofTimber(to, lot);
  if (b) to.give(b, placeOf(wall));
  return to.triangles;
}
