import * as THREE from 'three';
import { BLANK, facePlace, GABLE, RIDGE, roofPlace, TRIM, type Place } from './housesAtlas';
import type { Face, Lot, Quarter } from './housesPlan';

/**
 * The shapes of the houses. A house in a row is a wall to the street, the roof over it, the shade under its eaves and
 * nothing else; what two neighbours share, what stands behind and what lies under is not there. Every flat piece is
 * put either among the ones a house is known by from far off (its walls and its roof) or among the small ones that
 * only matter close by (edges, soffits, cloth, the step between two roofs), and the second kind is simply not drawn
 * from far away: the corners are the same ones, so nothing moves when a street comes near.
 */

/** A point: across the valley, up, and down it. */
type P = [number, number, number];

/**
 * Light at the foot and at the top of a piece, laid into its corners. The picture has the shade that every wall has; here is
 * what only the shape knows: a little roof goes into the dark of the eave over it, an eave is dark inside and light at its edge.
 */
const LIT = [1, 1] as const;
const PENT_LIT = [1, 0.42] as const;
const UNDER_LIT = [0.4, 1] as const;
const GABLE_LIT = [1, 0.55] as const;

/** Room for the shapes of one piece of the map, used again for the next. */
export class Pieces {
  private static readonly MOST = 65000;
  position = new Float32Array(Pieces.MOST * 3);
  normal = new Int8Array(Pieces.MOST * 4);
  uv = new Uint16Array(Pieces.MOST * 2);
  color = new Uint8Array(Pieces.MOST * 4);
  corners = 0;
  far: number[] = [];
  near: number[] = [];

  get full(): boolean {
    return this.corners > Pieces.MOST - 400;
  }
  clear(): void {
    this.corners = 0;
    this.far = [];
    this.near = [];
  }
  /** `lit`: how much light this corner has, 1 all of it. What is left of it in the shade is cool. */
  private corner(p: P, nx: number, ny: number, nz: number, u: number, v: number, c: THREE.Color, lit = 1): void {
    const i = this.corners++;
    this.position.set(p, i * 3);
    this.normal[i * 4] = nx * 127;
    this.normal[i * 4 + 1] = ny * 127;
    this.normal[i * 4 + 2] = nz * 127;
    this.uv[i * 2] = Math.max(0, Math.min(1, u)) * 65535;
    this.uv[i * 2 + 1] = Math.max(0, Math.min(1, v)) * 65535;
    this.color[i * 4] = c.r * lit * 255;
    this.color[i * 4 + 1] = c.g * lit * 255;
    this.color[i * 4 + 2] = Math.min(1, c.b * (0.14 + 0.86 * lit)) * 255;
    this.color[i * 4 + 3] = 255;
  }
  /** Four corners, anticlockwise from its lower left as it is looked at; the drawing is laid from its foot to its top. `lit`: how much light it has at its foot and at its top. */
  quad(a: P, b: P, c: P, d: P, place: Place, colour: THREE.Color, far = false, lit: readonly [number, number] = LIT): void {
    // (Across its two diagonals, so that a piece that is not quite flat gets a fair middle.)
    const [ex, ey, ez, fx, fy, fz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2], d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let [nx, ny, nz] = [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx];
    const long = Math.hypot(nx, ny, nz);
    if (long < 1e-4) return;
    (nx /= long), (ny /= long), (nz /= long);
    const i = this.corners;
    this.corner(a, nx, ny, nz, place.u0, place.low, colour, lit[0]);
    this.corner(b, nx, ny, nz, place.u1, place.low, colour, lit[0]);
    this.corner(c, nx, ny, nz, place.u1, place.high, colour, lit[1]);
    this.corner(d, nx, ny, nz, place.u0, place.high, colour, lit[1]);
    (far ? this.far : this.near).push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Three corners, the third its top, which is so far across the drawing. */
  tri(a: P, b: P, c: P, place: Place, colour: THREE.Color, far = false, peak = 0.5, lit: readonly [number, number] = LIT): void {
    const [ex, ey, ez, fx, fy, fz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let [nx, ny, nz] = [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx];
    const long = Math.hypot(nx, ny, nz);
    if (long < 1e-4) return;
    (nx /= long), (ny /= long), (nz /= long);
    const i = this.corners;
    this.corner(a, nx, ny, nz, place.u0, place.low, colour, lit[0]);
    this.corner(b, nx, ny, nz, place.u1, place.low, colour, lit[0]);
    this.corner(c, nx, ny, nz, place.u0 + (place.u1 - place.u0) * peak, place.high, colour, lit[1]);
    (far ? this.far : this.near).push(i, i + 1, i + 2);
  }
}

// ---- Colours. What tells one quarter from the next at a glance, from the car and from a lookout.

const colours = (...hex: number[]) => hex.map((h) => new THREE.Color(h));
// (Within a quarter four tones or so, plainly apart: dark, pale, weathered and one with another tint. A street has its rhythm from them.)
const ROOFS: Record<Quarter, THREE.Color[]> = {
  merchants: colours(0x98a2b4, 0x6f7888, 0xb0b2b4, 0x828da2, 0x8f8f94),
  craftsmen: colours(0xe6cda6, 0xb39a80, 0xcbc2b4, 0xd8ab80, 0xc2ac88),
  samurai: colours(0xc8d0d8, 0x9aa4b0, 0xd8d8d2, 0xb0b8bc),
  temple: colours(0x93ab9a, 0x788e84, 0xacb498, 0x88a0a0),
  harbour: colours(0x868a94, 0x64676f, 0x9c9a96, 0x767e8c),
  fan: colours(0xe0946a, 0xbd6a49, 0xe8b088, 0xcc8068),
  inns: colours(0xb09c98, 0x867a7c, 0xc4aa9a, 0x988c96),
  post: colours(0xe8c896, 0xb4977a, 0xcfc4b4, 0xdcab78, 0xc4b48c),
  cove: colours(0xced8d6, 0xa4b0b0, 0xe0dccc, 0xb8b4a8),
  springs: colours(0xd0936e, 0xa8725a, 0xdcac8a, 0xb88878),
  tea: colours(0xd6b88a, 0xac9270, 0xc8beac),
  farms: colours(0xf0daa8, 0xcdb78c, 0xc0ba8e, 0xffe8bc),
};
/** Straw keeps its own colours wherever it is. */
const STRAW = colours(0xeadab8, 0xc2b49a, 0xbcb89c, 0xd8c098);
const WALLS: Record<Quarter, THREE.Color[]> = {
  merchants: colours(0xfff6e8, 0xf0d8b4, 0xe8e0dc, 0xdcc09a),
  craftsmen: colours(0xecd8c0, 0xd0b698, 0xe4dccf, 0xd8bca4),
  samurai: colours(0xffffff, 0xf2ece0, 0xe6e4e4),
  temple: colours(0xffffff, 0xfbeedc, 0xf0e0c8),
  // (One storehouse in four is washed in sand and not in lime.)
  harbour: colours(0xffffff, 0xeeeeee, 0xe2ded6, 0xf0d6a8),
  fan: colours(0xfffaf0, 0xf4e2c6, 0xf2ebe4, 0xe6d8c8),
  inns: colours(0xfadcc8, 0xe2b89e, 0xffeada, 0xe8c8c0),
  post: colours(0xfff2de, 0xe8d0aa, 0xeae2d8, 0xd6bc9c),
  cove: colours(0xe6eae6, 0xc4cccc, 0xf4ece0, 0xd4cab8),
  springs: colours(0xf8ccb0, 0xdca888, 0xffdfc8, 0xecc0b4),
  tea: colours(0xfff0da, 0xeed4b0, 0xe6dccc),
  farms: colours(0xf8e6ca, 0xdcc6a4, 0xe8e0d0),
};
/** The harbour's timber storehouses: boards that were tarred against the salt. */
const TARRED = colours(0xd2b8a0, 0xb0a49c, 0xe0c8a8, 0xc0a088);
const DYES = colours(0x4a5f86, 0x96473c, 0x6a7a4e, 0xb98a56);
const SOFFIT = new THREE.Color(0x6a5a50);
const RAFTERS = TRIM.rafters;
const UNDER = new THREE.Color(0xb49c88);
const EDGE = new THREE.Color(0xe4d6c8);
const of = <T>(from: T[], t: number): T => from[Math.min(from.length - 1, Math.floor(t * from.length))];
/** A second throw out of a lot's own number. */
export const again = (seed: number, k: number) => {
  const t = Math.sin(seed * 9176.13 + k * 78.233) * 43758.5453;
  return t - Math.floor(t);
};

/** How far below the ground a wall goes on, for the ground is not quite flat. */
export const FOOT = 0.3;
/** The height of the lower edge of the little roof over a shop's front: over any car. */
export const PENT = 2.66;
/** How far that roof comes out, and how much higher it is at the wall than at its edge. */
export const PENT_OUT = 0.95;
const PENT_RISE = 0.48;

/** What the street's side of a lot is measured by. */
interface Frame {
  /** Along the front from left to right as seen from the street, and the ways back from its two front corners. */
  ux: number;
  uz: number;
  l: [number, number];
  r: [number, number];
}
function frame(lot: Lot): Frame {
  const wide = Math.hypot(lot.x[1] - lot.x[0], lot.z[1] - lot.z[0]) || 1;
  const back = (i: number, j: number): [number, number] => [(lot.x[j] - lot.x[i]) / lot.deep, (lot.z[j] - lot.z[i]) / lot.deep];
  return { ux: (lot.x[1] - lot.x[0]) / wide, uz: (lot.z[1] - lot.z[0]) / wide, l: back(0, 3), r: back(1, 2) };
}
export const thick = (lot: Lot) => (lot.cover === 'thatch' ? 0.42 : lot.cover === 'tile' ? 0.2 : 0.13);
/** The heights of a row house's roof: at its front edge, over its front wall, at its ridge. */
export const roofOf = (lot: Lot) => {
  const edge = lot.level + lot.eave + thick(lot);
  return { edge, wall: edge + lot.pitch * lot.over, ridge: edge + lot.pitch * (lot.over + lot.deep / 2) };
};
/**
 * So far under its roof a wall ends. One that ends in the roof's own surface comes through it here and there, and on a roof
 * white with snow that is a dotted line from end to end.
 */
const SUNK = 0.07;
/** Two row houses whose roofs can run on into each other. */
export const alike = (a: Lot, b: Lot | null) => !!b && a.kind === 'row' && b.kind === 'row' && Math.abs(a.deep - b.deep) < 0.1;

/** How far a house's roof goes on past each end of it: a little, where nobody stands against it. */
export const pastEnd = (lot: Lot, side: 0 | 1): number => {
  const by = side ? lot.right : lot.left;
  return alike(lot, by) ? 0 : by ? 0.05 : hipped(lot, side) ? lot.over : 0.35;
};
/** Whether the roof slopes down at this end too. */
export const hipped = (lot: Lot, side: 0 | 1): boolean => lot.kind === 'row' && openEnd(lot, side) && lot.gables[side] === 'hip';

/** How far in from each end of the front its cloth begins. */
export const clothInset = (lot: Lot): number => lot.wide * (0.12 + 0.2 * again(lot.seed, 11));

/** One wall of a house as it is drawn: where it stands, from its left to its right as it is looked at, and what is on it. */
export interface Drawn {
  face: Face;
  /** Where in the picture it begins: `facePlace` and `baysOn` take these. */
  toss: number;
  long: number;
  a: [number, number];
  b: [number, number];
  /** The heights of its foot at each end, and of its top. */
  footA: number;
  footB: number;
  top: number;
  /** 0 is the ground floor. */
  floor: number;
  /** It is seen from its foot up; otherwise only what stands up over a neighbour is. */
  whole: boolean;
}
/** The front of a house in a row, floor by floor. */
export function frontWalls(lot: Lot): Drawn[] {
  const { x, z, y, level, seed } = lot;
  const [a, b]: Array<[number, number]> = [[x[0], z[0]], [x[1], z[1]]];
  const eave = level + lot.eave;
  const skirt = lot.floors > 1 ? level + PENT : eave;
  const walls: Drawn[] = [{ face: lot.face, toss: seed, long: lot.wide, a, b, footA: y[0] - FOOT, footB: y[1] - FOOT, top: skirt, floor: 0, whole: true }];
  // (The wall above goes on down behind the little roof, or there would be a hole to look in at beside a lower neighbour.)
  const high = (eave - skirt) / (lot.floors - 1);
  for (let k = 0; k < lot.floors - 1; k++) walls.push({ face: lot.upper, toss: again(seed, 2 + k), long: lot.wide, a, b, footA: skirt + high * k, footB: skirt + high * k, top: skirt + high * (k + 1), floor: k + 1, whole: true });
  return walls;
}
/** An end of a house in a row: all of it where nobody stands against it, or what stands up over the neighbour. */
export function endWalls(lot: Lot, side: 0 | 1): Drawn[] {
  const { x, z, y, level, seed, deep } = lot;
  const by = side ? lot.right : lot.left;
  if (alike(lot, by)) return [];
  const [front, back] = side ? [1, 2] : [0, 3];
  const [i, j] = side ? [front, back] : [back, front];
  const from = by ? (by.kind === 'gable' ? by.level + by.eave - 0.3 : by.kind === 'row' ? by.level + Math.min(by.eave, lot.eave) - 0.3 : -Infinity) : (side ? lot.rightSeen : lot.leftSeen) ? -Infinity : level + 2.2;
  const whole = from === -Infinity;
  const high = roofOf(lot).wall;
  const mid = lot.floors > 1 ? level + PENT + PENT_RISE / 2 : high;
  const wall = (low: number, top: number, floor: number, face: Face, toss: number): Drawn => ({ face, toss, long: deep, a: [x[i], z[i]], b: [x[j], z[j]], footA: low === -Infinity ? y[i] - FOOT : low, footB: low === -Infinity ? y[j] - FOOT : low, top, floor, whole });
  const walls: Drawn[] = [];
  if (from < mid - 0.2) walls.push(wall(from, mid, 0, lot.side, again(seed, 8)));
  if (lot.floors > 1 && Math.max(from, mid) < high - 0.1) walls.push(wall(Math.max(from, mid), high, 1, openEnd(lot, side) && lot.gables[side] === 'boards' ? 'boards' : lot.upper === 'paper' ? 'lattice' : lot.upper, again(seed, 9)));
  return walls;
}
/** An end that stands open to a street or a square, and so has a little roof over its ground floor too. */
export const openEnd = (lot: Lot, side: 0 | 1) => (side ? !lot.right && lot.rightSeen : !lot.left && lot.leftSeen) && lot.side !== 'store' && lot.deep > 6.5;

export function addLot(to: Pieces, lot: Lot): void {
  if (lot.kind === 'free') return addFree(to, lot);
  if (lot.kind === 'wall') return addWall(to, lot);
  if (lot.kind === 'gable') return addGable(to, lot);
  addRow(to, lot);
}

/** Between this house and the one to its right stands a wall against fire: some of the merchants can pay for one. */
const fireWall = (lot: Lot) => lot.quarter === 'merchants' && alike(lot, lot.right) && lot.side !== 'store' && lot.right!.side !== 'store' && again(lot.seed, 14) < 0.3;
/** It has a vent for the smoke of its hearth on its ridge. */
const smoke = (lot: Lot) => lot.side !== 'store' && !hipped(lot, 0) && !hipped(lot, 1) && lot.deep > 6.5 && again(lot.seed, 17) < ({ post: 0.3, craftsmen: 0.3, inns: 0.2, springs: 0.3 } as Partial<Record<Quarter, number>>)[lot.quarter]!;

/** A house whose ridge runs along the street. */
function addRow(to: Pieces, lot: Lot): void {
  const f = frame(lot);
  const { x, z, y, level, seed, over } = lot;
  const wall = of(WALLS[lot.quarter], seed);
  const roof = of(lot.cover === 'thatch' ? STRAW : ROOFS[lot.quarter], again(seed, 1));
  const { edge, wall: high, ridge } = roofOf(lot);
  /** A point of the lot: on its left (0) or right (1) side, so far past that side, so far back from the front, so high. */
  const at = (side: 0 | 1, past: number, back: number, up: number): P => {
    const [bx, bz] = side ? f.r : f.l;
    const s = side ? past : -past;
    return [x[side] + bx * back + f.ux * s, up, z[side] + bz * back + f.uz * s];
  };
  const [pl, pr] = [pastEnd(lot, 0), pastEnd(lot, 1)];
  const eave = level + lot.eave;
  const beam = lot.cover === 'tile' ? TRIM.tile : lot.cover === 'thatch' ? TRIM.thatch : TRIM.beam;
  const beamColour = lot.cover === 'shingle' ? EDGE : roof;
  const draw = (walls: Drawn[], near = false) => {
    for (const w of walls) to.quad([w.a[0], w.footA, w.a[1]], [w.b[0], w.footB, w.b[1]], [w.b[0], w.top, w.b[1]], [w.a[0], w.top, w.a[1]], facePlace(w.face, w.long, w.toss), wall, w.whole && !near);
  };

  // The front, and the little roof between its floors: its edge, and the rafters under it. Where an end is open to the
  // street the little roof goes on round the corner.
  draw(frontWalls(lot));
  const small = roofPlace(lot.cover === 'thatch' ? 'shingle' : lot.cover, lot.wide, again(seed, 5));
  const pent = { ...small, high: small.low + (small.high - small.low) * 0.36 };
  const skirt = level + (lot.floors > 1 ? PENT : lot.eave - 0.36);
  const top = skirt + PENT_RISE;
  const round = [openEnd(lot, 0), openEnd(lot, 1)];
  if (lot.floors > 1) {
    const [l, r] = [round[0] ? PENT_OUT : pl * 0.4, round[1] ? PENT_OUT : pr * 0.4];
    const [il, ir] = [round[0] ? 0 : l, round[1] ? 0 : r];
    to.quad(at(0, l, -PENT_OUT, skirt + 0.12), at(1, r, -PENT_OUT, skirt + 0.12), at(1, ir, 0, top), at(0, il, 0, top), pent, roof, false, PENT_LIT);
    to.quad(at(0, l, -PENT_OUT, skirt), at(1, r, -PENT_OUT, skirt), at(1, r, -PENT_OUT, skirt + 0.13), at(0, l, -PENT_OUT, skirt + 0.13), beam, beamColour);
    to.quad(at(0, 0, 0, skirt), at(1, 0, 0, skirt), at(1, r, -PENT_OUT, skirt), at(0, l, -PENT_OUT, skirt), RAFTERS, UNDER, false, UNDER_LIT);
  }
  /** A little roof along an end: from so high at its edge, so far out, beginning so far back from the front. */
  const hood = (side: 0 | 1, foot: number, out: number, from: number) => {
    const head = foot + PENT_RISE;
    const [a, b, ia, ib] = side ? [from, lot.deep, 0, lot.deep] : [lot.deep, from, lot.deep, 0];
    to.quad(at(side, out, a, foot + 0.12), at(side, out, b, foot + 0.12), at(side, 0, ib, head), at(side, 0, ia, head), pent, roof, false, PENT_LIT);
    to.quad(at(side, out, a, foot), at(side, out, b, foot), at(side, out, b, foot + 0.13), at(side, out, a, foot + 0.13), beam, beamColour);
    to.quad(at(side, 0, ia, foot), at(side, 0, ib, foot), at(side, out, b, foot), at(side, out, a, foot), RAFTERS, UNDER, false, UNDER_LIT);
  };
  const hips = [hipped(lot, 0), hipped(lot, 1)];
  for (const side of [0, 1] as const) {
    if (!round[side] || lot.cover === 'thatch') continue;
    if (lot.floors > 1) hood(side, skirt, PENT_OUT, -PENT_OUT);
    // (On a house of one floor it is a narrow hood under the gable, and begins behind the corner of the eave.)
    else if (!hips[side]) hood(side, skirt, 0.7, 0);
    if (lot.gables[side] === 'skirt') hood(side, high - 0.3, 0.62, 0);
  }

  // The roof: its two slopes, its edge to the street, and the shade under that. (Where it slopes down at an end too, the
  // ridge ends half the house's depth before it, so that all its slopes are equally steep.)
  const back = lot.deep + 0.5;
  const low = edge + lot.pitch * (over - 0.5);
  const [tl, tr] = [hips[0] ? -lot.deep / 2 : pl, hips[1] ? -lot.deep / 2 : pr];
  const long = lot.wide + tl + tr;
  to.quad(at(0, tl, -over, edge), at(1, tr, -over, edge), at(1, tr, lot.deep / 2, ridge), at(0, tl, lot.deep / 2, ridge), roofPlace(lot.cover, long, again(seed, 6)), roof, true);
  to.quad(at(1, tr, back, low), at(0, tl, back, low), at(0, tl, lot.deep / 2, ridge), at(1, tr, lot.deep / 2, ridge), roofPlace(lot.cover, long, again(seed, 7)), roof, true);
  for (const side of [0, 1] as const) {
    if (!hips[side]) continue;
    const out = over;
    const peak = at(side, -lot.deep / 2, lot.deep / 2, ridge);
    /** Seen from the end of a house's right the front is on the left, and from its left on the right. */
    const three = (a: P, b: P, c: P, place: Place, along: number) => (side ? to.tri(a, b, c, place, roof, true, along) : to.tri(b, a, c, place, roof, true, 1 - along));
    const four = (a: P, b: P, c: P, d: P, place: Place, colour: THREE.Color) => (side ? to.quad(a, b, c, d, place, colour) : to.quad(b, a, d, c, place, colour));
    const slope = roofPlace(lot.cover, lot.deep / 2 + out, again(seed, 18));
    const [front, rear] = [at(side, out, -over, edge), at(side, out, back, low)];
    three(at(side, -lot.deep / 2, -over, edge), front, peak, slope, 0);
    three(rear, at(side, -lot.deep / 2, back, low), peak, slope, 1);
    three(front, rear, peak, roofPlace(lot.cover, lot.deep + over + 0.5, again(seed, 19)), 0.5);
    four(at(side, out, -over, eave), at(side, out, back, low - thick(lot)), rear, front, beam, beamColour);
    four(at(side, 0, 0, eave), at(side, 0, lot.deep, eave), at(side, out, back, low - thick(lot)), at(side, out, -over, eave), RAFTERS, UNDER);
    // (A row of tiles, or a pole, over each of the two edges where slopes meet.)
    const crest = (d: number, y: number, inward: number) => {
      const [one, two] = [at(side, out - 0.3, d, y), at(side, out, d + inward, y)];
      const [foot, head] = [at(side, out, d, y + 0.17), at(side, -lot.deep / 2, lot.deep / 2, ridge + 0.2)];
      const [a, b] = inward > 0 ? [one, two] : [two, one];
      four(a, foot, head, peak, RIDGE[lot.cover], roof);
      four(foot, b, peak, head, RIDGE[lot.cover], roof);
    };
    crest(-over, edge, 0.3);
    crest(back, low, -0.3);
  }
  to.quad(at(0, pl, -over, eave), at(1, pr, -over, eave), at(1, pr, -over, edge + 0.01), at(0, pl, -over, edge + 0.01), beam, beamColour);
  to.quad(at(0, 0, 0, eave), at(1, 0, 0, eave), at(1, pr, -over, eave), at(0, pl, -over, eave), RAFTERS, UNDER, false, UNDER_LIT);
  // The ridge stands up from it.
  const [half, up] = lot.cover === 'thatch' ? [0.62, 0.34] : lot.cover === 'tile' ? [0.3, 0.36] : [0.26, 0.2];
  const [ql, qr] = [tl && tl - 0.12, tr && tr - 0.12];
  const foot = ridge - half * lot.pitch;
  const mid = lot.deep / 2;
  to.quad(at(0, ql, mid - half, foot), at(1, qr, mid - half, foot), at(1, qr, mid, ridge + up), at(0, ql, mid, ridge + up), RIDGE[lot.cover], roof);
  to.quad(at(1, qr, mid + half, foot), at(0, ql, mid + half, foot), at(0, ql, mid, ridge + up), at(1, qr, mid, ridge + up), RIDGE[lot.cover], roof);
  if (ql > 0) to.tri(at(0, ql, mid + half, foot), at(0, ql, mid - half, foot), at(0, ql, mid, ridge + up), TRIM.beam, beamColour);
  if (qr > 0) to.tri(at(1, qr, mid - half, foot), at(1, qr, mid + half, foot), at(1, qr, mid, ridge + up), TRIM.beam, beamColour);

  if (fireWall(lot)) {
    // A white wall against fire, between this roof and the next: up out of both, over the ridge and down behind, and
    // at the front a wing of it that closes the end of the eave.
    const their = roofOf(lot.right!);
    const cap = roofPlace('tile', 4, again(seed, 13));
    const tiles = { ...cap, low: cap.high - (cap.high - cap.low) * 0.3 };
    const plaster = WALLS.merchants[1];
    // (On one floor nothing under the eave would carry the wing, so it ends behind the eave's edge; on two it comes down
    // onto the little roof in front of it.)
    const stands = lot.floors > 1 && lot.right!.floors > 1;
    const [t, over2] = [0.17, stands ? over + 0.08 : over - 0.14];
    const bottom = Math.min(edge, their.edge) - (stands ? 0.3 : 0.12);
    const crest = Math.max(ridge, their.ridge) + 0.75;
    const brow = Math.max(edge, their.edge) + 0.6;
    const sides = (d0: number, l0: number, h0: number, d1: number, l1: number, h1: number) => {
      to.quad(at(1, -t, d1, l1), at(1, -t, d0, l0), at(1, -t, d0, h0), at(1, -t, d1, h1), BLANK, plaster, true);
      to.quad(at(1, t, d0, l0), at(1, t, d1, l1), at(1, t, d1, h1), at(1, t, d0, h0), BLANK, plaster, true);
    };
    sides(-over2, bottom, brow, mid, bottom, crest);
    sides(mid, bottom, crest, lot.deep, bottom, brow);
    // (The ends of its tiles along both sides of its crest.)
    const w = t + 0.12;
    for (const [d0, h0, d1, h1] of [[-over2 - 0.12, brow, mid, crest + 0.05], [mid, crest + 0.05, lot.deep, brow]]) {
      to.quad(at(1, -w, d1, h1 - 0.2), at(1, -w, d0, h0 - 0.2), at(1, -w, d0, h0), at(1, -w, d1, h1), TRIM.tile, roof);
      to.quad(at(1, w, d0, h0 - 0.2), at(1, w, d1, h1 - 0.2), at(1, w, d1, h1), at(1, w, d0, h0), TRIM.tile, roof);
    }
    to.quad(at(1, -t, -over2, bottom), at(1, t, -over2, bottom), at(1, t, -over2, brow), at(1, -t, -over2, brow), BLANK, plaster, true);
    to.quad(at(1, -w, -over2 - 0.12, brow - 0.02), at(1, w, -over2 - 0.12, brow - 0.02), at(1, w, mid, crest + 0.05), at(1, -w, mid, crest + 0.05), tiles, roof, true);
    to.quad(at(1, w, lot.deep, brow - 0.02), at(1, -w, lot.deep, brow - 0.02), at(1, -w, mid, crest + 0.05), at(1, w, mid, crest + 0.05), tiles, roof, true);
    to.quad(at(1, -w, -over2 - 0.12, brow - 0.16), at(1, w, -over2 - 0.12, brow - 0.16), at(1, w, -over2 - 0.12, brow), at(1, -w, -over2 - 0.12, brow), beam, beamColour);
    if (stands) {
      // (Down to the lower of the two little roofs on either side of it: at the wall, and at its outer end. Its foot is dark.)
      const out = over2 - 0.02;
      const pent = Math.min(level, lot.right!.level) + PENT;
      const [inner, outer] = [pent + PENT_RISE - 0.06, pent + 0.1];
      /** Its two sides and its end, up to so high at the wall and at its end. */
      const wing = (end0: number, end1: number, place: Place, colour: THREE.Color, w: number, far: number) => {
        to.quad(at(1, -w, 0, inner), at(1, -w, -far, outer), at(1, -w, -far, end1), at(1, -w, 0, end0), place, colour);
        to.quad(at(1, w, -far, outer), at(1, w, 0, inner), at(1, w, 0, end0), at(1, w, -far, end1), place, colour);
        to.quad(at(1, -w, -far, outer), at(1, w, -far, outer), at(1, w, -far, end1), at(1, -w, -far, end1), place, colour);
      };
      wing(bottom + 0.1, bottom + 0.1, BLANK, plaster, t, out);
      wing(inner + 0.26, outer + 0.26, TRIM.beam, EDGE, t + 0.03, out + 0.03);
    }
  }
  if (smoke(lot)) {
    // A little roof on the ridge over the hearth, that lets its smoke out.
    const [long, deep, rise] = [1.1, 0.75, 0.62];
    const along = (0.3 + 0.4 * again(seed, 15)) * lot.wide;
    /** So far to either side of its middle, so far back from the ridge. */
    const on = (s: number, back: number, h: number): P => at(0, -along - s, mid + back, h);
    const [low, eaves] = [ridge - deep * lot.pitch, ridge + rise];
    const peak = eaves + deep * 0.5;
    const slits = facePlace('lattice', 2, 0.1);
    const [r, gone] = [roofPlace(lot.cover === 'thatch' ? 'shingle' : lot.cover, 3, again(seed, 16)), deep + 0.3];
    for (const s of [-1, 1]) {
      to.quad(on(-s * long, s * deep, low), on(s * long, s * deep, low), on(s * long, s * deep, eaves), on(-s * long, s * deep, eaves), slits, wall);
      const [e0, e1] = [on(-s * (long + 0.25), s * gone, eaves - 0.14), on(s * (long + 0.25), s * gone, eaves - 0.14)];
      to.quad(e0, e1, on(s * (long + 0.25), 0, peak), on(-s * (long + 0.25), 0, peak), r, roof);
      to.quad(on(s * long, s * deep, low), on(s * long, -s * deep, low), on(s * long, -s * deep, eaves), on(s * long, s * deep, eaves), GABLE.bare, wall);
      to.tri(on(s * long, s * deep, eaves), on(s * long, -s * deep, eaves), on(s * long, 0, peak - 0.06), GABLE.bare, wall);
    }
  }

  // Each end: the step down to a lower neighbour's roof, or the whole gable where nobody stands.
  for (const side of [0, 1] as const) {
    const by = side ? lot.right : lot.left;
    if (alike(lot, by)) {
      const their = roofOf(by!);
      if (Math.max(high - their.wall, ridge - their.ridge) > 0.04) {
        const step = (a: number, b: number, mine: number, mine2: number, his: number, his2: number) => {
          const [p, q, r, s] = [at(side, 0, a, Math.min(his, mine)), at(side, 0, b, Math.min(his2, mine2)), at(side, 0, b, mine2 - SUNK), at(side, 0, a, mine - SUNK)];
          if (side) to.quad(p, q, r, s, GABLE.bare, wall);
          else to.quad(q, p, s, r, GABLE.bare, wall);
        };
        step(0, lot.deep / 2, high, ridge, their.wall, their.ridge);
        step(lot.deep / 2, lot.deep, ridge, high, their.ridge, their.wall);
      }
      continue;
    }
    const seen = side ? lot.rightSeen : lot.leftSeen;
    const walls = endWalls(lot, side);
    draw(walls);
    // (Its gable: beams and plaster, half of it and the same in a mirror; or boards with a window in them.)
    const whole = !walls.length || walls[0].whole;
    const [a, b] = side ? [0, lot.deep] : [lot.deep, 0];
    if (hips[side]) continue;
    const into = (side ? SUNK : -SUNK) / lot.pitch;
    const kind = lot.side === 'store' ? 'plaster' : lot.side === 'boards' ? 'boards' : lot.gables[side];
    if (kind !== 'timber') {
      to.tri(at(side, 0, a + into, high), at(side, 0, b - into, high), at(side, 0, mid, ridge - SUNK), kind === 'boards' ? GABLE.boards : BLANK, wall, whole, 0.5, GABLE_LIT);
      // (A small window with slats in the middle of the plaster.)
      if (kind !== 'boards' && round[side]) {
        const [w, foot, head] = [side ? 0.85 : -0.85, high + 0.34, high + 1.3];
        to.quad(at(side, 0.03, mid - w, foot), at(side, 0.03, mid + w, foot), at(side, 0.03, mid + w, head), at(side, 0.03, mid - w, head), facePlace('lattice', 2, 0.1), wall, whole);
      }
    } else {
      const other = { ...GABLE.plaster, u0: GABLE.plaster.u1, u1: GABLE.plaster.u0 };
      to.tri(at(side, 0, a + into, high), at(side, 0, mid, high), at(side, 0, mid, ridge - SUNK), GABLE.plaster, wall, whole, 1);
      to.tri(at(side, 0, mid, high), at(side, 0, b - into, high), at(side, 0, mid, ridge - SUNK), other, wall, whole, 0);
    }
    // The roof's edge up the gable.
    if (seen || by) {
      const past = side ? pr : pl;
      const t = thick(lot) + 0.06;
      for (const half of [0, 1]) {
        const [d0, h0, d1, h1] = half ? [lot.deep / 2, ridge, back, low] : [-over, edge, lot.deep / 2, ridge];
        const [p, q] = [at(side, past, d0, h0), at(side, past, d1, h1)];
        const [pp, qq] = [at(side, past, d0, h0 - t), at(side, past, d1, h1 - t)];
        if (side) to.quad(pp, qq, q, p, TRIM.beam, EDGE);
        else to.quad(qq, pp, p, q, TRIM.beam, EDGE);
      }
    }
  }
  // (Its back: known from far off where one can look at it. The rest are for a car that has found its way into the yard.)
  const fair = lot.backSeen && lot.floors > 1 && lot.side === 'plain';
  const mids = fair ? level + PENT + 0.1 : high - SUNK;
  to.quad(at(1, 0, lot.deep, y[2] - FOOT), at(0, 0, lot.deep, y[3] - FOOT), at(0, 0, lot.deep, mids), at(1, 0, lot.deep, mids), facePlace(lot.side === 'store' ? 'store' : fair ? 'plain' : 'boards', lot.wide, again(seed, 10)), wall, lot.backSeen);
  // (Two floors that can be looked at from behind, across a square, are drawn as two.)
  if (fair) to.quad(at(1, 0, lot.deep, mids), at(0, 0, lot.deep, mids), at(0, 0, lot.deep, high - SUNK), at(1, 0, lot.deep, high - SUNK), facePlace('lattice', lot.wide, again(seed, 12)), wall, true);

  // A cloth over the front.
  if (lot.cloth !== undefined) {
    const [out, top, drop] = [lot.floors > 1 ? 0.7 : 0.6, lot.floors > 1 ? level + PENT : eave, 0.72];
    const inset = clothInset(lot);
    to.quad(at(0, -inset, -out, top - drop), at(1, -inset, -out, top - drop), at(1, -inset, -out, top), at(0, -inset, -out, top), TRIM.cloth, DYES[lot.cloth]);
  }
}

/** A house whose gable faces the street: a row of them is a row of points against the sky. */
function addGable(to: Pieces, lot: Lot): void {
  const f = frame(lot);
  const { x, z, y, level, seed, over } = lot;
  const wall = of(lot.quarter === 'harbour' && lot.face === 'boards' ? TARRED : WALLS[lot.quarter], seed);
  const roof = of(ROOFS[lot.quarter], again(seed, 1));
  const eave = level + lot.eave;
  const edge = eave + thick(lot);
  const ridge = edge + (lot.pitch * lot.wide) / 2;
  /** So far along the front (0 to 1), so far back, so high. */
  const at = (t: number, back: number, up: number): P => {
    const [bx, bz] = [f.l[0] + (f.r[0] - f.l[0]) * t, f.l[1] + (f.r[1] - f.l[1]) * t];
    return [x[0] + (x[1] - x[0]) * t + bx * back, up, z[0] + (z[1] - z[0]) * t + bz * back];
  };
  const past = 0.4 / lot.wide;
  const [l, r] = [lot.left ? 0 : -past, lot.right ? 1 : 1 + past];
  const lowL = lot.left ? edge : edge - 0.4 * lot.pitch;
  const lowR = lot.right ? edge : edge - 0.4 * lot.pitch;
  // The front, with the drawing's plain top carried on up into its gable.
  // (Its wall goes on up into its gable, so there is no eave to lie in the shade of: that part of the drawing is left out.)
  const all = facePlace(lot.face, lot.wide, seed);
  const place = { ...all, high: all.high - (all.high - all.low) * 0.1 };
  const gable = { ...(lot.face === 'store' ? BLANK : GABLE.boards) };
  to.quad(at(0, 0, y[0] - FOOT), at(1, 0, y[1] - FOOT), at(1, 0, edge), at(0, 0, edge), place, wall, true);
  const into = SUNK / lot.pitch / lot.wide;
  to.tri(at(into, 0, edge), at(1 - into, 0, edge), at(0.5, 0, ridge - SUNK), gable, wall, true, 0.5, GABLE_LIT);
  // Its roof's two sides, and their edges to the street.
  to.quad(at(l, lot.deep + 0.3, lowL), at(l, -over, lowL), at(0.5, -over, ridge), at(0.5, lot.deep + 0.3, ridge), roofPlace(lot.cover, lot.deep, again(seed, 6)), roof, true);
  to.quad(at(r, -over, lowR), at(r, lot.deep + 0.3, lowR), at(0.5, lot.deep + 0.3, ridge), at(0.5, -over, ridge), roofPlace(lot.cover, lot.deep, again(seed, 7)), roof, true);
  const t = thick(lot) + 0.08;
  to.quad(at(l, -over, lowL - t), at(0.5, -over, ridge - t), at(0.5, -over, ridge), at(l, -over, lowL), TRIM.beam, EDGE);
  to.quad(at(0.5, -over, ridge - t), at(r, -over, lowR - t), at(r, -over, lowR), at(0.5, -over, ridge), TRIM.beam, EDGE);
  for (const side of [0, 1] as const) {
    const by = side ? lot.right : lot.left;
    const from = by ? by.level + by.eave - 0.2 : (side ? lot.rightSeen : lot.leftSeen) ? -Infinity : level + 2.4;
    if (from > edge - 0.1) continue;
    const whole = from === -Infinity || by?.kind === 'wall';
    const [a, b, ya, yb] = side ? [0, lot.deep, y[1], y[2]] : [lot.deep, 0, y[3], y[0]];
    to.quad(at(side, a, whole ? ya - FOOT : from), at(side, b, whole ? yb - FOOT : from), at(side, b, edge - SUNK), at(side, a, edge - SUNK), facePlace(lot.side, lot.deep, again(seed, 8)), wall, whole);
  }
  to.quad(at(1, lot.deep, y[2] - FOOT), at(0, lot.deep, y[3] - FOOT), at(0, lot.deep, edge), at(1, lot.deep, edge), facePlace(lot.face, lot.wide, again(seed, 9)), wall, lot.backSeen);
  to.tri(at(1 - into, lot.deep, edge), at(into, lot.deep, edge), at(0.5, lot.deep, ridge - SUNK), gable, wall, lot.backSeen);
}

/** A garden wall with a little roof of tiles on it. */
function addWall(to: Pieces, lot: Lot): void {
  const f = frame(lot);
  const { x, z, y, seed } = lot;
  const wall = WALLS[lot.quarter][0];
  const roof = ROOFS[lot.quarter][0];
  // (It goes up and down with the ground, as a wall does and a house does not.)
  const top = [Math.max(y[0], lot.level - 0.35) + lot.eave, Math.max(y[1], lot.level - 0.35) + lot.eave];
  const at = (side: 0 | 1, back: number, up: number): P => {
    const [bx, bz] = side ? f.r : f.l;
    return [x[side] + bx * back, up, z[side] + bz * back];
  };
  const { deep, over } = lot;
  const boards = lot.face === 'boards';
  to.quad(at(0, 0, y[0] - FOOT), at(1, 0, y[1] - FOOT), at(1, 0, top[1]), at(0, 0, top[0]), facePlace(lot.face, lot.wide, seed), wall, true);
  const cap = roofPlace(boards ? 'shingle' : 'tile', lot.wide, again(seed, 1));
  const third = { ...cap, low: cap.high - (cap.high - cap.low) * 0.34 };
  const rise = boards ? 0.16 : 0.36;
  to.quad(at(0, -over, top[0] - 0.04), at(1, -over, top[1] - 0.04), at(1, deep / 2, top[1] + rise), at(0, deep / 2, top[0] + rise), third, roof, true);
  to.quad(at(1, deep + over, top[1] - 0.04), at(0, deep + over, top[0] - 0.04), at(0, deep / 2, top[0] + rise), at(1, deep / 2, top[1] + rise), third, roof, true);
  to.quad(at(1, deep, y[2] - FOOT), at(0, deep, y[3] - FOOT), at(0, deep, top[0]), at(1, deep, top[1]), facePlace(lot.face, lot.wide, seed), wall);
  for (const side of [0, 1] as const) {
    if (side ? lot.right || !lot.rightSeen : lot.left || !lot.leftSeen) continue;
    const [a, b] = side ? [0, deep] : [deep, 0];
    to.quad(at(side, a, y[side] - FOOT), at(side, b, y[side] - FOOT), at(side, b, top[side]), at(side, a, top[side]), facePlace(lot.face, 2, seed), wall);
    const [c, d] = side ? [-over, deep + over] : [deep + over, -over];
    to.tri(at(side, c, top[side] - 0.04), at(side, d, top[side] - 0.04), at(side, deep / 2, top[side] + rise), TRIM.beam, EDGE);
  }
}

/** A building that stands by itself: a hall, a mansion, a farmhouse, a storehouse in a yard. */
function addFree(to: Pieces, lot: Lot): void {
  const { x, z, y, level, seed, over, deep, wide } = lot;
  const [ux, uz] = [(x[1] - x[0]) / wide, (z[1] - z[0]) / wide];
  const [bx, bz] = [(x[3] - x[0]) / deep, (z[3] - z[0]) / deep];
  const wall = of(WALLS[lot.quarter], seed);
  const roof = of(lot.cover === 'thatch' ? STRAW : ROOFS[lot.quarter], again(seed, 1));
  const at = (along: number, back: number, up: number): P => [x[0] + ux * along + bx * back, up, z[0] + uz * along + bz * back];
  const eave = level + lot.eave;
  const edge = eave + thick(lot);
  const high = edge + lot.pitch * over;
  const ridge = high + (lot.pitch * deep) / 2;
  const sides: Array<[P, P, number, number, 'face' | 'side']> = [
    [at(0, 0, 0), at(wide, 0, 0), 0, 1, 'face'],
    [at(wide, 0, 0), at(wide, deep, 0), 1, 2, 'side'],
    [at(wide, deep, 0), at(0, deep, 0), 2, 3, 'side'],
    [at(0, deep, 0), at(0, 0, 0), 3, 0, 'side'],
  ];
  // (Of a small one in the middle of a block nothing is known from far off but its roof.)
  const small = wide < 10 && lot.quarter !== 'farms' && lot.quarter !== 'tea';
  sides.forEach(([a, b, i, j, face], k) => {
    const long = k % 2 ? deep : wide;
    // (An end that carries a gable goes up to the gable's foot, and only its two corners are in the roof.)
    const top = k % 2 && !lot.hip ? high : high - SUNK;
    to.quad([a[0], y[i] - FOOT, a[2]], [b[0], y[j] - FOOT, b[2]], [b[0], top, b[2]], [a[0], top, a[2]], facePlace(lot[face], long, again(seed, 2 + k)), wall, !small);
  });
  // The ridge: as long as the house, or short of its ends by as much as those slope.
  const inset = lot.hip ? Math.min(wide / 2 - 0.4, deep / 2) : -Math.min(over, 0.9);
  const ends = lot.hip ? over : -inset;
  const [r0, r1] = [at(inset, deep / 2, ridge), at(wide - inset, deep / 2, ridge)];
  const c = [at(-ends, -over, edge), at(wide + ends, -over, edge), at(wide + ends, deep + over, edge), at(-ends, deep + over, edge)];
  const place = (long: number, k: number) => roofPlace(lot.cover, long, again(seed, k));
  to.quad(c[0], c[1], r1, r0, place(wide + 2 * ends, 6), roof, true);
  to.quad(c[2], c[3], r0, r1, place(wide + 2 * ends, 7), roof, true);
  if (lot.hip) {
    to.tri(c[1], c[2], r1, place(deep, 8), roof, true);
    to.tri(c[3], c[0], r0, place(deep, 9), roof, true);
  } else {
    // (A farmhouse has paper windows in its gables, under the straw.)
    const gable = lot.quarter === 'farms' ? facePlace('paper', 6, 0) : lot.side === 'store' ? BLANK : GABLE.boards;
    const into = SUNK / lot.pitch;
    to.tri(at(wide, into, high), at(wide, deep - into, high), at(wide, deep / 2, ridge - SUNK), gable, wall, !small);
    to.tri(at(0, deep - into, high), at(0, into, high), at(0, deep / 2, ridge - SUNK), gable, wall, !small);
  }
  // Its edges, if it stands where anyone comes near it.
  if (over < 0.6) return;
  const beam = lot.cover === 'tile' ? TRIM.tile : lot.cover === 'thatch' ? TRIM.thatch : TRIM.beam;
  const tint = lot.cover === 'shingle' ? EDGE : roof;
  const drop = (a: P, b: P) => to.quad([a[0], a[1] - thick(lot), a[2]], [b[0], b[1] - thick(lot), b[2]], b, a, beam, tint);
  drop(c[0], c[1]);
  drop(c[2], c[3]);
  if (lot.hip) {
    drop(c[1], c[2]);
    drop(c[3], c[0]);
  } else {
    drop(c[1], r1);
    drop(r1, c[2]);
    drop(c[3], r0);
    drop(r0, c[0]);
  }
  // (And the shade under its front.)
  to.quad(at(0, 0, high - SUNK), at(wide, 0, high - SUNK), [c[1][0], eave, c[1][2]], [c[0][0], eave, c[0][2]], TRIM.beam, SOFFIT);
  if (lot.cloth !== undefined) to.quad(at(wide * 0.2, -0.6, eave - 0.7), at(wide * 0.8, -0.6, eave - 0.7), at(wide * 0.8, -0.6, eave), at(wide * 0.2, -0.6, eave), TRIM.cloth, DYES[lot.cloth]);
}
