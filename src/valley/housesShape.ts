import * as THREE from 'three';
import { BLANK, facePlace, roofPlace, TRIM, type Place } from './housesAtlas';
import type { Lot, Quarter } from './housesPlan';

/**
 * The shapes of the houses. A house in a row is a wall to the street, the roof over it, the shade under its eaves and
 * nothing else; what two neighbours share, what stands behind and what lies under is not there. Every flat piece is
 * put either among the ones a house is known by from far off (its walls and its roof) or among the small ones that
 * only matter close by (edges, soffits, cloth, the step between two roofs), and the second kind is simply not drawn
 * from far away: the corners are the same ones, so nothing moves when a street comes near.
 */

/** A point: across the valley, up, and down it. */
type P = [number, number, number];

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
  private corner(p: P, nx: number, ny: number, nz: number, u: number, v: number, c: THREE.Color): void {
    const i = this.corners++;
    this.position.set(p, i * 3);
    this.normal[i * 4] = nx * 127;
    this.normal[i * 4 + 1] = ny * 127;
    this.normal[i * 4 + 2] = nz * 127;
    this.uv[i * 2] = Math.max(0, Math.min(1, u)) * 65535;
    this.uv[i * 2 + 1] = Math.max(0, Math.min(1, v)) * 65535;
    this.color[i * 4] = c.r * 255;
    this.color[i * 4 + 1] = c.g * 255;
    this.color[i * 4 + 2] = c.b * 255;
    this.color[i * 4 + 3] = 255;
  }
  /** Four corners, anticlockwise from its lower left as it is looked at; the drawing is laid from its foot to its top. */
  quad(a: P, b: P, c: P, d: P, place: Place, colour: THREE.Color, far = false): void {
    // (Across its two diagonals, so that a piece that is not quite flat gets a fair middle.)
    const [ex, ey, ez, fx, fy, fz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2], d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let [nx, ny, nz] = [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx];
    const long = Math.hypot(nx, ny, nz);
    if (long < 1e-4) return;
    (nx /= long), (ny /= long), (nz /= long);
    const i = this.corners;
    this.corner(a, nx, ny, nz, place.u0, place.low, colour);
    this.corner(b, nx, ny, nz, place.u1, place.low, colour);
    this.corner(c, nx, ny, nz, place.u1, place.high, colour);
    this.corner(d, nx, ny, nz, place.u0, place.high, colour);
    (far ? this.far : this.near).push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Three corners, the third its top. */
  tri(a: P, b: P, c: P, place: Place, colour: THREE.Color, far = false): void {
    const [ex, ey, ez, fx, fy, fz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let [nx, ny, nz] = [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx];
    const long = Math.hypot(nx, ny, nz);
    if (long < 1e-4) return;
    (nx /= long), (ny /= long), (nz /= long);
    const i = this.corners;
    this.corner(a, nx, ny, nz, place.u0, place.low, colour);
    this.corner(b, nx, ny, nz, place.u1, place.low, colour);
    this.corner(c, nx, ny, nz, (place.u0 + place.u1) / 2, place.high, colour);
    (far ? this.far : this.near).push(i, i + 1, i + 2);
  }
}

// ---- Colours. What tells one quarter from the next at a glance, from the car and from a lookout.

const colours = (...hex: number[]) => hex.map((h) => new THREE.Color(h));
const ROOFS: Record<Quarter, THREE.Color[]> = {
  merchants: colours(0x8c93a0, 0x7c8390, 0x979ca6, 0x727a88),
  craftsmen: colours(0xd8c3a4, 0xc7b196, 0xb8a78f, 0xcdb58f),
  samurai: colours(0xc4c9cd, 0xb4bbc2, 0xccccc8),
  temple: colours(0x93a394, 0x85978a, 0xa0a890),
  harbour: colours(0x7e8086, 0x707379, 0x8b8c90),
  fan: colours(0xd48c66, 0xc77b58, 0xda9a72),
  inns: colours(0xa2948f, 0x928683, 0xb09f94),
  post: colours(0xd9bd90, 0xc6aa82, 0xe0c9a0, 0xb39c7c),
  cove: colours(0xc6cdca, 0xb4bcbb, 0xd2d2c6),
  springs: colours(0xc48d6e, 0xb37d62, 0xcf9c7c),
  tea: colours(0xc9ad84, 0xb99f7c),
  farms: colours(0xe6cf9c, 0xd5bf92, 0xc4ba8c, 0xefdcb0),
};
/** Straw keeps its own colours wherever it is. */
const STRAW = colours(0xd9ccb4, 0xc4b9a2, 0xb6b299);
const WALLS: Record<Quarter, THREE.Color[]> = {
  merchants: colours(0xfff4e6, 0xeadccb, 0xf6e6d2),
  craftsmen: colours(0xe6d3bd, 0xd6c3ae, 0xdccab8),
  samurai: colours(0xffffff, 0xf6f2ea),
  temple: colours(0xffffff, 0xfbf0e0),
  harbour: colours(0xffffff, 0xf4f4f2, 0xeceae4),
  fan: colours(0xfffaf0, 0xf3f0e6),
  inns: colours(0xf6d8c4, 0xeccab4, 0xffe6d0),
  post: colours(0xfff0dc, 0xf0e0c8, 0xe6d6c0),
  cove: colours(0xe2e4e0, 0xcfd4d2, 0xf0eadf),
  springs: colours(0xf4c8ac, 0xe8b89c, 0xffd9bf),
  tea: colours(0xffeed8, 0xf2dcc0),
  farms: colours(0xf4e2c6, 0xe2cfb2),
};
const DYES = colours(0x4a5f86, 0x96473c, 0x6a7a4e, 0xb98a56);
const SOFFIT = new THREE.Color(0x6a5a50);
const EDGE = new THREE.Color(0xd8ccc0);
const of = <T>(from: T[], t: number): T => from[Math.min(from.length - 1, Math.floor(t * from.length))];
/** A second throw out of a lot's own number. */
const again = (seed: number, k: number) => {
  const t = Math.sin(seed * 9176.13 + k * 78.233) * 43758.5453;
  return t - Math.floor(t);
};

/** How far below the ground a wall goes on, for the ground is not quite flat. */
const FOOT = 0.3;
/** The height of the lower edge of the little roof over a shop's front: over any car. */
const PENT = 2.66;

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
const thick = (lot: Lot) => (lot.cover === 'thatch' ? 0.42 : lot.cover === 'tile' ? 0.2 : 0.13);
/** The heights of a row house's roof: at its front edge, over its front wall, at its ridge. */
const roofOf = (lot: Lot) => {
  const edge = lot.level + lot.eave + thick(lot);
  return { edge, wall: edge + lot.pitch * lot.over, ridge: edge + lot.pitch * (lot.over + lot.deep / 2) };
};
/** Two row houses whose roofs can run on into each other. */
const alike = (a: Lot, b: Lot | null) => !!b && a.kind === 'row' && b.kind === 'row' && Math.abs(a.deep - b.deep) < 0.1;

export function addLot(to: Pieces, lot: Lot): void {
  if (lot.kind === 'free') return addFree(to, lot);
  if (lot.kind === 'wall') return addWall(to, lot);
  if (lot.kind === 'gable') return addGable(to, lot);
  addRow(to, lot);
}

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
  // (Past an end that nobody stands against the roof goes on a little.)
  const pl = alike(lot, lot.left) ? 0 : lot.left ? 0.05 : 0.35;
  const pr = alike(lot, lot.right) ? 0 : lot.right ? 0.05 : 0.35;
  const eave = level + lot.eave;
  const ground = facePlace(lot.face, lot.wide, seed);
  const beam = lot.cover === 'tile' ? TRIM.tile : lot.cover === 'thatch' ? TRIM.thatch : TRIM.beam;
  const beamColour = lot.cover === 'shingle' ? EDGE : roof;
  const foot = (side: 0 | 1) => y[side] - FOOT;

  // The front.
  if (lot.floors > 1) {
    const [out, skirt, top] = [0.95, level + PENT, level + PENT + 0.48];
    to.quad(at(0, 0, 0, foot(0)), at(1, 0, 0, foot(1)), at(1, 0, 0, skirt), at(0, 0, 0, skirt), ground, wall, true);
    // (The wall above goes on down behind the little roof, or there would be a hole to look in at beside a lower neighbour.)
    const floor = (eave - skirt) / (lot.floors - 1);
    for (let k = 0; k < lot.floors - 1; k++) to.quad(at(0, 0, 0, skirt + floor * k), at(1, 0, 0, skirt + floor * k), at(1, 0, 0, skirt + floor * (k + 1)), at(0, 0, 0, skirt + floor * (k + 1)), facePlace(lot.upper, lot.wide, again(seed, 2 + k)), wall, true);
    // The little roof between the floors, its edge and its shade.
    const small = roofPlace(lot.cover === 'thatch' ? 'shingle' : lot.cover, lot.wide, again(seed, 5));
    to.quad(at(0, pl * 0.4, -out, skirt + 0.12), at(1, pr * 0.4, -out, skirt + 0.12), at(1, pr * 0.4, 0, top), at(0, pl * 0.4, 0, top), { ...small, high: small.low + (small.high - small.low) * 0.36 }, roof);
    to.quad(at(0, pl * 0.4, -out, skirt), at(1, pr * 0.4, -out, skirt), at(1, pr * 0.4, -out, skirt + 0.13), at(0, pl * 0.4, -out, skirt + 0.13), beam, beamColour);
    to.quad(at(0, 0, 0, skirt), at(1, 0, 0, skirt), at(1, 0, -out, skirt), at(0, 0, -out, skirt), TRIM.beam, SOFFIT);
  } else to.quad(at(0, 0, 0, foot(0)), at(1, 0, 0, foot(1)), at(1, 0, 0, eave), at(0, 0, 0, eave), ground, wall, true);

  // The roof: its two slopes, its edge to the street, and the shade under that.
  const back = lot.deep + 0.5;
  const low = edge + lot.pitch * (over - 0.5);
  const long = lot.wide + pl + pr;
  to.quad(at(0, pl, -over, edge), at(1, pr, -over, edge), at(1, pr, lot.deep / 2, ridge), at(0, pl, lot.deep / 2, ridge), roofPlace(lot.cover, long, again(seed, 6)), roof, true);
  to.quad(at(1, pr, back, low), at(0, pl, back, low), at(0, pl, lot.deep / 2, ridge), at(1, pr, lot.deep / 2, ridge), roofPlace(lot.cover, long, again(seed, 7)), roof, true);
  to.quad(at(0, pl, -over, eave), at(1, pr, -over, eave), at(1, pr, -over, edge + 0.01), at(0, pl, -over, edge + 0.01), beam, beamColour);
  to.quad(at(0, 0, 0, eave), at(1, 0, 0, eave), at(1, pr, -over, eave), at(0, pl, -over, eave), TRIM.beam, SOFFIT);

  // Each end: the step down to a lower neighbour's roof, or the whole gable where nobody stands.
  for (const side of [0, 1] as const) {
    const by = side ? lot.right : lot.left;
    if (alike(lot, by)) {
      const their = roofOf(by!);
      if (Math.max(high - their.wall, ridge - their.ridge) > 0.04) {
        const step = (a: number, b: number, mine: number, mine2: number, his: number, his2: number) => {
          const [p, q, r, s] = [at(side, 0, a, Math.min(his, mine)), at(side, 0, b, Math.min(his2, mine2)), at(side, 0, b, mine2), at(side, 0, a, mine)];
          if (side) to.quad(p, q, r, s, facePlace('boards', 6, seed), wall);
          else to.quad(q, p, s, r, facePlace('boards', 6, seed), wall);
        };
        step(0, lot.deep / 2, high, ridge, their.wall, their.ridge);
        step(lot.deep / 2, lot.deep, ridge, high, their.ridge, their.wall);
      }
      continue;
    }
    const seen = side ? lot.rightSeen : lot.leftSeen;
    const [a, b] = side ? [0, lot.deep] : [lot.deep, 0];
    const [ya, yb] = side ? [y[1], y[2]] : [y[3], y[0]];
    let from = by ? (by.kind === 'gable' ? by.level + by.eave - 0.3 : by.kind === 'row' ? by.level + Math.min(by.eave, lot.eave) - 0.3 : -Infinity) : seen ? -Infinity : level + 2.2;
    const whole = from === -Infinity;
    if (lot.floors > 1) {
      const mid = level + PENT + 0.24;
      if (from < mid - 0.2) to.quad(at(side, 0, a, whole ? ya - FOOT : from), at(side, 0, b, whole ? yb - FOOT : from), at(side, 0, b, mid), at(side, 0, a, mid), facePlace(lot.side, lot.deep, again(seed, 8)), wall, whole);
      from = Math.max(from, mid);
      if (from < high - 0.1) to.quad(at(side, 0, a, from), at(side, 0, b, from), at(side, 0, b, high), at(side, 0, a, high), facePlace(lot.upper === 'paper' ? 'lattice' : lot.upper, lot.deep, again(seed, 9)), wall, whole);
    } else if (from < high - 0.1) to.quad(at(side, 0, a, whole ? ya - FOOT : from), at(side, 0, b, whole ? yb - FOOT : from), at(side, 0, b, high), at(side, 0, a, high), facePlace(lot.side, lot.deep, again(seed, 8)), wall, whole);
    to.tri(at(side, 0, a, high), at(side, 0, b, high), at(side, 0, lot.deep / 2, ridge), lot.side === 'store' ? BLANK : facePlace('boards', 4, 0), wall, whole);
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
  to.quad(at(1, 0, lot.deep, y[2] - FOOT), at(0, 0, lot.deep, y[3] - FOOT), at(0, 0, lot.deep, high), at(1, 0, lot.deep, high), facePlace(lot.side === 'store' ? 'store' : 'boards', lot.wide, again(seed, 10)), wall, lot.backSeen);

  // A cloth over the front.
  if (lot.cloth !== undefined) {
    const [out, top, drop] = [lot.floors > 1 ? 0.7 : 0.6, lot.floors > 1 ? level + PENT : eave, 0.72];
    const inset = lot.wide * (0.12 + 0.2 * again(seed, 11));
    to.quad(at(0, -inset, -out, top - drop), at(1, -inset, -out, top - drop), at(1, -inset, -out, top), at(0, -inset, -out, top), TRIM.cloth, DYES[lot.cloth]);
  }
}

/** A house whose gable faces the street: a row of them is a row of points against the sky. */
function addGable(to: Pieces, lot: Lot): void {
  const f = frame(lot);
  const { x, z, y, level, seed, over } = lot;
  const wall = of(WALLS[lot.quarter], seed);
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
  const place = facePlace(lot.face, lot.wide, seed);
  const gable = { ...(lot.face === 'store' ? BLANK : facePlace('boards', 4, 0)) };
  to.quad(at(0, 0, y[0] - FOOT), at(1, 0, y[1] - FOOT), at(1, 0, edge), at(0, 0, edge), place, wall, true);
  to.tri(at(0, 0, edge), at(1, 0, edge), at(0.5, 0, ridge), gable, wall, true);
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
    to.quad(at(side, a, whole ? ya - FOOT : from), at(side, b, whole ? yb - FOOT : from), at(side, b, edge), at(side, a, edge), facePlace(lot.side, lot.deep, again(seed, 8)), wall, whole);
  }
  to.quad(at(1, lot.deep, y[2] - FOOT), at(0, lot.deep, y[3] - FOOT), at(0, lot.deep, edge), at(1, lot.deep, edge), facePlace(lot.face, lot.wide, again(seed, 9)), wall, lot.backSeen);
  to.tri(at(1, lot.deep, edge), at(0, lot.deep, edge), at(0.5, lot.deep, ridge), gable, wall, lot.backSeen);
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
    to.quad([a[0], y[i] - FOOT, a[2]], [b[0], y[j] - FOOT, b[2]], [b[0], high, b[2]], [a[0], high, a[2]], facePlace(lot[face], long, again(seed, 2 + k)), wall, !small);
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
    const gable = lot.quarter === 'farms' ? facePlace('paper', 6, 0) : lot.side === 'store' ? BLANK : facePlace('boards', 4, 0);
    to.tri(at(wide, 0, high), at(wide, deep, high), at(wide, deep / 2, ridge), gable, wall, !small);
    to.tri(at(0, deep, high), at(0, 0, high), at(0, deep / 2, ridge), gable, wall, !small);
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
  to.quad(at(0, 0, high - 0.02), at(wide, 0, high - 0.02), [c[1][0], eave, c[1][2]], [c[0][0], eave, c[0][2]], TRIM.beam, SOFFIT);
  if (lot.cloth !== undefined) to.quad(at(wide * 0.2, -0.6, eave - 0.7), at(wide * 0.8, -0.6, eave - 0.7), at(wide * 0.8, -0.6, eave), at(wide * 0.2, -0.6, eave), TRIM.cloth, DYES[lot.cloth]);
}
