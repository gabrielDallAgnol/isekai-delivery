import { HIDES, KEEP, SQUARES } from '../map/valley';
import { Once, type Steps } from '../steps';
import { CLEARED, landmarkSites, ROUND_A_HOUSE, type Site } from './landmarksSites';
import { helped } from './helper';
import type { Pace } from './pace';
import { thingsOf } from './table';
import { ON_BRIDGE, type ValleyLand, type ValleyRoad } from './valleyLand';

/**
 * Where every house of the valley stands, and what kind of house it is: no pictures and no three.js here, only places
 * (houses.ts makes the shapes, housesAtlas.ts the drawing they wear).
 *
 * A LOT is one front along a street. Lots stand wall to wall in ROWS: the corner two of them share is the same point,
 * on a straight street and round a bend, so nothing between two houses has to be built. A row is walked along each
 * side of a road and broken wherever a lot would stand on another street, a bridge, a bank, a square, a hiding place
 * or another house. What stands by itself (a temple's hall, a mansion behind its wall, a farmhouse, a storehouse in
 * the middle of a block) is a lot with nobody beside it.
 *
 * The same place always gets the same house: every choice is thrown with dice whose number is the place.
 */

/** The parts of the valley that are told apart by their houses. */
export type Quarter = 'merchants' | 'craftsmen' | 'samurai' | 'temple' | 'harbour' | 'fan' | 'inns' | 'post' | 'cove' | 'springs' | 'tea' | 'farms';
export type Cover = 'tile' | 'shingle' | 'thatch';
/** What is drawn on a wall: the rows of the picture (housesAtlas.ts). */
export type Face = 'shop' | 'plain' | 'store' | 'nagaya' | 'gate' | 'templeGate' | 'lattice' | 'paper' | 'boards' | 'plasterWall' | 'templeWall';

/**
 * How an end of a house looks that stands open to a street: half timber; white plaster with a small window; dark boards; a
 * tiled skirt under the gable; or no gable at all, but a roof that slopes down on this side too.
 */
export type Gable = 'timber' | 'plaster' | 'boards' | 'skirt' | 'hip';

/** How a lot is built. */
export interface Design {
  /**
   * `row`: its ridge runs along the street. `gable`: its gable faces the street (a storehouse, a boat house).
   * `wall`: a garden wall with a roof of tiles on it. `free`: stands by itself, seen from every side.
   */
  kind: 'row' | 'gable' | 'wall' | 'free';
  /** Metres along the street, and back from it. */
  wide: number;
  deep: number;
  floors: number;
  /** From the floor to the lower edge of the main roof, metres. */
  eave: number;
  /** How steep the roof is, metres up for each along. */
  pitch: number;
  /** How far the roof comes out over the wall. */
  over: number;
  cover: Cover;
  face: Face;
  /** The floors above the first. */
  upper: Face;
  side: Face;
  /** Its roof slopes on all four sides (only a `free` one). */
  hip?: boolean;
  /** A cloth hangs over the front: which dye, 0 to 3. */
  cloth?: number;
}

export interface Lot extends Design {
  quarter: Quarter;
  /** Its corners on the ground, as seen from the street: front left, front right, back right, back left; and the land's height at each. */
  x: number[];
  z: number[];
  y: number[];
  /** The height of its floor. */
  level: number;
  /** 0 to 1, its own number for colours and for where in the picture it begins. */
  seed: number;
  /** Who stands against it in its row, as seen from the street. */
  left: Lot | null;
  right: Lot | null;
  /** Whether its back, or an end nobody stands against, can be seen from anywhere. */
  backSeen: boolean;
  leftSeen: boolean;
  rightSeen: boolean;
  /** Its left end and its right one, where they are seen. */
  gables: [Gable, Gable];
  /** It stands where the town of today will move in, as it is: step 2 of docs/valley-plan.md takes these away. */
  today: boolean;
}

/** THE ONE PLACE that says which lots go when today's town moves in. */
export const inOldTown = (x: number, z: number) => Math.abs(x) < 75 && Math.abs(z) < 110;

/** Where the samurai's two gates with barracks are (`barrack_gate` in landmarksSites.ts): the middle of their fronts. */
const REAL_GATES = [[-554.49, -824.58], [-505, -960.36]] as const;

// ---- Dice.

/** Numbers from 0 to 1, the same ones for the same place (to half a metre). */
export function diceAt(x: number, z: number, salt = 0): () => number {
  let a = (Math.imul(Math.round(x * 2), 374761393) ^ Math.imul(Math.round(z * 2), 668265263) ^ Math.imul(salt + 11, 1274126177)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const one = <T>(from: readonly T[], t: number): T => from[Math.min(from.length - 1, Math.floor(t * from.length))];

// ---- Which quarter a place is of.

/** Metres from post to post in every drawn wall: a house is so many of these wide. */
export const BAY = 2;

function quarterAt(x: number, z: number, road: ValleyRoad): Quarter {
  if (road.name === 'Fan Island street') return 'fan';
  // (Between the two moats are the castle's own people.)
  if (Math.hypot(x - KEEP.x, z - KEEP.z) < 318) return 'samurai';
  if (x < -700) return 'springs';
  if (z < -495 && x < 1000) {
    if (x > 520 && z > -655) return 'craftsmen';
    if (x > 448 && z > -1345) return x < 520 && road.kind === 'road' ? 'inns' : 'harbour';
    if (z < -1385) return x > 440 ? 'inns' : 'temple';
    if (x < -200 && z < -775 && (x < -335 || z < -870)) return 'samurai';
    if (x > 385) return 'inns';
    return x < 280 && z > -775 ? 'merchants' : 'craftsmen';
  }
  return x > 690 ? 'cove' : 'post';
}

const HOUSE: Design = { kind: 'row', wide: 8, deep: 10, floors: 1, eave: 2.9, pitch: 0.45, over: 0.85, cover: 'tile', face: 'plain', upper: 'lattice', side: 'plain' };
const STORE: Design = { ...HOUSE, eave: 4.3, pitch: 0.52, over: 0.4, face: 'store', upper: 'store', side: 'store' };
const WALL: Design = { ...HOUSE, kind: 'wall', wide: 10, deep: 0.8, eave: 2.05, over: 0.25, face: 'plasterWall' };

/** A plank rail along the edge of the quay, as high as a car's wheel arch. */
const RAIL: Design = { ...WALL, wide: 12, deep: 0.45, eave: 0.62, over: 0.12, face: 'boards' };
/** On its sea side Quay Street is open, but for one short group of storehouses in every so many metres. */
const QUAY = { every: 150, houses: 48 };

/** What stands next in a row of this quarter. `last` is what stands before it. */
function next(quarter: Quarter, x: number, z: number, last: Lot | null): Design {
  const dice = diceAt(x, z);
  const t = dice();
  const bays = (least: number, most: number) => (least + Math.floor(dice() * (most - least + 1))) * BAY * (0.96 + 0.1 * dice());
  // (Heights are held from one house to the next more often than not: a street has long lines in it, and then a step.)
  const kept = last?.kind === 'row' && last.quarter === quarter && dice() < 0.45 ? last : null;
  const height = (from: readonly number[]) => (kept && from.includes(kept.eave) ? kept.eave : one(from, dice()));
  switch (quarter) {
    case 'merchants': {
      if (t < 0.1) return { ...STORE, wide: bays(3, 4), deep: 12 };
      const eave = height([5, 5, 5.45, 3.05]);
      return { ...HOUSE, wide: bays(3, 5), deep: 12, floors: eave > 4 ? 2 : 1, eave, pitch: 0.5, face: 'shop', cloth: dice() < 0.55 ? Math.floor(dice() * 4) : undefined };
    }
    case 'craftsmen': {
      if (t < 0.05) return { ...WALL, wide: bays(2, 4), eave: 1.9, face: 'boards' };
      if (t < 0.08) return { ...STORE, wide: bays(3, 3), deep: 9, eave: 3.8 };
      const eave = height([2.7, 2.7, 2.95, 2.95, 4.35]);
      return { ...HOUSE, wide: bays(3, 4), deep: 9, floors: eave > 4 ? 2 : 1, eave, pitch: 0.36, cover: 'shingle', upper: 'boards', side: 'boards' };
    }
    case 'post': {
      if (t < 0.05) return { ...STORE, wide: bays(3, 3), deep: 11, eave: 4 };
      if (t < 0.1) return { ...WALL, wide: bays(2, 4), eave: 1.8, face: 'boards' };
      const eave = height([2.8, 3, 4.75, 4.75]);
      const thatch = eave < 4 && dice() < 0.3;
      return { ...HOUSE, wide: bays(3, 5), deep: 11, floors: eave > 4 ? 2 : 1, eave, pitch: thatch ? 0.8 : 0.4, cover: thatch ? 'thatch' : 'shingle', face: dice() < 0.4 ? 'shop' : 'plain', upper: dice() < 0.5 ? 'paper' : 'lattice', cloth: dice() < 0.2 ? Math.floor(dice() * 4) : undefined };
    }
    case 'inns': {
      if (t < 0.06) return { ...WALL, wide: bays(3, 4) };
      return { ...HOUSE, wide: bays(4, 5), deep: 12, floors: 2, eave: height([5.1, 5.1, 5.5]), pitch: 0.46, over: 1, face: dice() < 0.4 ? 'shop' : 'plain', upper: 'paper', cloth: dice() < 0.3 ? 1 : undefined };
    }
    case 'springs': {
      const eave = height([5.2, 5.2, 7.55]);
      return { ...HOUSE, wide: bays(4, 5), deep: 11, floors: eave > 7 ? 3 : 2, eave, pitch: 0.5, over: 1, cover: 'shingle', upper: 'paper', cloth: dice() < 0.35 ? 1 : undefined };
    }
    case 'harbour': {
      if (t < 0.12) return { ...HOUSE, wide: bays(4, 5), deep: 12, floors: 2, eave: 4.9, face: 'nagaya', upper: 'lattice' };
      if (t < 0.2) return { ...WALL, wide: bays(4, 5) };
      const store: Design = { ...STORE, kind: 'gable', wide: bays(4, 5), deep: 13, eave: height([3.9, 4.3]), pitch: 0.56 };
      // (About one in three is of dark boards and not of white plaster: nine streets of nothing but white were one street.)
      return diceAt(x, z, 19)() < 0.34 ? { ...store, face: 'boards', upper: 'boards', side: 'boards' } : store;
    }
    case 'fan':
      return { ...HOUSE, wide: bays(4, 5), deep: 9, floors: 2, eave: 5.1, pitch: 0.55, face: t < 0.4 ? 'store' : 'plain', upper: t < 0.6 ? 'lattice' : 'paper', side: 'store' };
    case 'samurai': {
      const gate = last?.face === 'gate';
      if (!gate && last && t < 0.15) return { ...HOUSE, wide: 4, deep: 2.6, eave: 3, pitch: 0.55, over: 0.6, face: 'gate' };
      if (!gate && t < 0.3) return { ...HOUSE, wide: bays(5, 5), deep: 5.5, eave: 3.05, pitch: 0.55, over: 0.6, face: 'nagaya' };
      return { ...WALL, wide: 10 + 4 * dice() };
    }
    case 'temple': {
      // (Here and there, for the length of a few houses, a street of those who live by the temples.)
      if (diceAt(Math.floor(x / 70), Math.floor(z / 70), 3)() < 0.28) return { ...HOUSE, wide: bays(3, 4), deep: 9, eave: height([2.8, 3]), pitch: 0.5, cover: 'tile', cloth: dice() < 0.2 ? 3 : undefined };
      if (last?.face === 'templeWall' && t < 0.17) return { ...HOUSE, wide: 8, deep: 4.5, eave: 4.5, pitch: 0.7, over: 1.1, face: 'templeGate' };
      return { ...WALL, wide: 11 + 3 * dice(), eave: 2.25, face: 'templeWall' };
    }
    case 'cove': {
      const boat = t < 0.3;
      if (boat) return { ...HOUSE, kind: 'gable', wide: bays(3, 3), deep: 9, eave: 2.8, pitch: 0.55, over: 0.5, cover: 'shingle', face: 'boards', upper: 'boards', side: 'boards' };
      return { ...HOUSE, wide: bays(3, 4), deep: 8, eave: height([2.7, 2.85]), pitch: dice() < 0.25 ? 0.8 : 0.38, cover: dice() < 0.25 ? 'thatch' : 'shingle', face: dice() < 0.6 ? 'boards' : 'plain', side: 'boards' };
    }
    default:
      return { ...HOUSE, cover: 'thatch', pitch: 0.8 };
  }
}

const FARM: Design = { ...HOUSE, kind: 'free', wide: 13, deep: 9, eave: 2.35, pitch: 1.12, over: 0.8, cover: 'thatch', face: 'plain', side: 'boards' };
/**
 * The inside of three of the turns that the samurai's letter is slid round (jobsList.ts): where two walls meet, and where they meet
 * now. Whoever cut the turn by a hand too much ended in the corner of a wall that he could not see from behind his own bonnet.
 */
const CUT_BACK: Array<[x: number, z: number, toX: number, toZ: number]> = [
  [-466.6, -866.5, -463.2, -866.5],
  [-473, -1115.2, -469.6, -1112.6],
  [-492.4, -1085.1, -495.8, -1087.7],
];
/**
 * Houses in the country that stand where a slide out of a bend ends, so many metres further from the road than their neighbours:
 * whoever comes out of it five metres wide is to pass before the door, and not to end in the wall. The road, how far along it, the side (1 is its right), the metres.
 */
const AFTER_BENDS: Array<[road: string, from: number, side: number, further: number]> = [
  ['The shrine touge', 137, -1, 5],
  ['The shrine touge', 1494, -1, 8],
  ['The shrine touge', 1522, 1, 8],
];
const TEA: Design = { ...HOUSE, kind: 'free', wide: 8, deep: 5, eave: 2.75, pitch: 0.42, over: 1.1, cover: 'shingle', face: 'shop', side: 'plain', cloth: 1 };
const MANSION: Design = { ...HOUSE, kind: 'free', wide: 15, deep: 9.5, eave: 3.4, pitch: 0.62, over: 1.1, hip: true };
const TEMPLE: Design = { ...HOUSE, kind: 'free', wide: 18, deep: 14, eave: 5.2, pitch: 0.78, over: 2, hip: true, face: 'templeGate', side: 'templeGate' };
const KURA: Design = { ...STORE, kind: 'free', wide: 7, deep: 5.5, eave: 3.9 };
const BACK: Design = { ...HOUSE, kind: 'free', wide: 9, deep: 6, eave: 2.5, pitch: 0.42, over: 0.5, side: 'boards' };

// ---- Where nothing may stand.

/** A piece of ground with four corners that is taken. */
interface Taken {
  x: number[];
  z: number[];
  /** By a house, and so something that hides what is behind it; not, if it is a landmark's. */
  kind?: Lot['kind'];
}

/** Every road and river there is, kept for one question asked half a million times: is this spot on one, or too near its edge? */
class Paved {
  private static readonly BOX = 8;
  /** The most that can be asked for past a road's edge, metres. */
  private static readonly EDGE = 2;
  private boxes = new Map<number, number[]>();
  /** Each piece: where it begins, the way it goes and one over its length squared, half its width, and which it is. */
  private pieces: number[] = [];
  /** Take every road and river in. */
  *take(land: ValleyLand): Steps<void> {
    const B = Paved.BOX;
    for (const [r, road] of [...land.roads, ...land.rivers].entries()) {
      const reach = road.width / 2 + Paved.EDGE;
      for (let i = 0; i + 1 < road.x.length; i++) {
        const [ax, az, bx, bz] = [road.x[i], road.z[i], road.x[i + 1], road.z[i + 1]];
        const at = this.pieces.length;
        this.pieces.push(ax, az, bx - ax, bz - az, 1 / ((bx - ax) ** 2 + (bz - az) ** 2 || 1), road.width / 2, r);
        for (let gx = Math.floor((Math.min(ax, bx) - reach) / B); gx <= Math.floor((Math.max(ax, bx) + reach) / B); gx++)
          for (let gz = Math.floor((Math.min(az, bz) - reach) / B); gz <= Math.floor((Math.max(az, bz) + reach) / B); gz++) {
            const key = gx * 8192 + gz;
            const those = this.boxes.get(key);
            if (those) those.push(at);
            else this.boxes.set(key, [at]);
          }
        yield;
      }
    }
  }
  /** On a road or within `edge` of one; of its `own` road a lot may come nearer. */
  has(x: number, z: number, edge: number, own = -1): boolean {
    const those = this.boxes.get(Math.floor(x / Paved.BOX) * 8192 + Math.floor(z / Paved.BOX));
    if (!those) return false;
    const p = this.pieces;
    for (const k of those) {
      const [dx, dz] = [x - p[k], z - p[k + 1]];
      const t = Math.min(1, Math.max(0, (dx * p[k + 2] + dz * p[k + 3]) * p[k + 4]));
      const least = p[k + 5] + (p[k + 6] === own ? 0.2 : edge);
      if ((dx - p[k + 2] * t) ** 2 + (dz - p[k + 3] * t) ** 2 < least * least) return true;
    }
    return false;
  }
}

class Ground {
  readonly paved = new Paved();
  /** Lots by the square of ground they touch. */
  private boxes = new Map<number, Taken[]>();
  private static readonly BOX = 16;
  private rounds: Array<[number, number, number]> = [];
  constructor(private land: ValleyLand) {}
  /** Mark what is taken before the first house stands. */
  *begin(): Steps<void> {
    const { land } = this;
    yield* this.paved.take(land);
    for (const hide of HIDES) this.rounds.push([hide.x, hide.z, 10]);
    // (The yard behind the fence in the post town's street: whoever bursts in finds his way on to the river road open.)
    this.rounds.push([38, -316, 9]);
    // (The two ways into the pagoda's court, from Temple Street and from Drum Lane.)
    this.rounds.push([216, -1481, 8], [230, -1474, 8], [206, -1527, 5]);
    // (Between Steam Street's corner and the steaming field: whoever comes down the street looks right across it.)
    this.rounds.push([-934, -1146, 9]);
    // (Nor does anything crowd the ends of a wide road's bridge, where its lanterns stand and a driver looks for the way.)
    for (const road of land.roads)
      if (road.width >= 13) for (let i = 1; i < road.x.length; i++) if ((road.on[i] === ON_BRIDGE) !== (road.on[i - 1] === ON_BRIDGE)) this.rounds.push([road.x[i], road.z[i], road.width / 2 + 8]);
    yield;
    // (The landmarks say themselves what ground they take: a step more is left round each.)
    for (const site of landmarkSites(land)) {
      if (CLEARED.has(site.name)) this.views.push(this.taken(site));
      else if (!ROUND_A_HOUSE.has(site.name)) this.add(this.taken(site));
    }
  }
  /** Ground that is only taken once the rows stand (CLEARED in landmarksSites.ts). */
  readonly views: Taken[] = [];
  private taken(site: Site): Taken {
    const [c, s, w, d] = [Math.cos(site.turn), Math.sin(site.turn), site.halfW + 2, site.halfD + 2];
    const corner = (u: number, v: number) => [site.x + u * w * c + v * d * s, site.z - u * w * s + v * d * c];
    const four = [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)];
    return { x: four.map((p) => p[0]), z: four.map((p) => p[1]) };
  }
  private each(x: number[], z: number[], act: (key: number) => void): void {
    const B = Ground.BOX;
    for (let i = Math.floor(Math.min(...x) / B); i <= Math.floor(Math.max(...x) / B); i++) for (let j = Math.floor(Math.min(...z) / B); j <= Math.floor(Math.max(...z) / B); j++) act(i * 8192 + j);
  }
  add(lot: Taken): void {
    this.each(lot.x, lot.z, (key) => (this.boxes.get(key) ?? this.boxes.set(key, []).get(key)!).push(lot));
  }
  remove(lot: Taken): void {
    this.each(lot.x, lot.z, (key) => {
      const those = this.boxes.get(key)!;
      those.splice(those.indexOf(lot), 1);
    });
  }
  /** What stands on a spot. */
  at(x: number, z: number): Taken | null {
    for (const lot of this.boxes.get(Math.floor(x / Ground.BOX) * 8192 + Math.floor(z / Ground.BOX)) ?? []) if (inside(lot, x, z)) return lot;
    return null;
  }
  /** Whether these four corners are clear of every lot there is. */
  apart(x: number[], z: number[]): boolean {
    let clear = true;
    this.each(x, z, (key) => {
      if (clear) for (const lot of this.boxes.get(key) ?? []) if (!apart(x, z, lot.x, lot.z)) return void (clear = false);
    });
    return clear;
  }
  /** A spot that is no road, no water, no bank, and about as high as it should be. */
  spot(x: number, z: number, high: number, slack: number, own = -1, edge = 0.55): boolean {
    return Math.abs(this.land.height(x, z) - high) <= slack && !this.paved.has(x, z, edge, own);
  }
  /** Squares, sights and hiding places stay open. */
  open(x: number[], z: number[]): boolean {
    const mx = (x[0] + x[1] + x[2] + x[3]) / 4;
    const mz = (z[0] + z[1] + z[2] + z[3]) / 4;
    const reach = Math.hypot(x[0] - mx, z[0] - mz);
    for (const round of this.rounds) if ((mx - round[0]) ** 2 + (mz - round[1]) ** 2 < (round[2] + reach * 0.8) ** 2) return false;
    for (const s of SQUARES) {
      if (Math.abs(mx - s.x) > s.wide / 2 + reach || Math.abs(mz - s.z) > s.deep / 2 + reach) continue;
      for (let i = 0; i < 5; i++) if (Math.abs((i < 4 ? x[i] : mx) - s.x) < s.wide / 2 && Math.abs((i < 4 ? z[i] : mz) - s.z) < s.deep / 2) return false;
    }
    return true;
  }
}

function inside(lot: Taken, x: number, z: number): boolean {
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) & 3;
    // (The corners go round anticlockwise as seen from above.)
    if ((lot.x[j] - lot.x[i]) * (z - lot.z[i]) - (lot.z[j] - lot.z[i]) * (x - lot.x[i]) > 0.02) return false;
  }
  return true;
}

/** Whether two four-cornered pieces of ground are apart, to a hand's breadth: there is then a side of one with all of the other beyond it. */
function apart(ax: number[], az: number[], bx: number[], bz: number[]): boolean {
  for (const [px, pz, qx, qz] of [[ax, az, bx, bz], [bx, bz, ax, az]]) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) & 3;
      const [ex, ez] = [px[j] - px[i], pz[j] - pz[i]];
      const long = Math.hypot(ex, ez) || 1;
      let beyond = true;
      for (let k = 0; k < 4 && beyond; k++) if ((ex * (qz[k] - pz[i]) - ez * (qx[k] - px[i])) / long < -0.12) beyond = false;
      if (beyond) return true;
    }
  }
  return false;
}

/** Whether a place is inside a road that goes round. */
function within(ring: ValleyRoad, x: number, z: number): boolean {
  let is = false;
  for (let i = 1; i < ring.x.length; i++) {
    const [ax, az, bx, bz] = [ring.x[i - 1], ring.z[i - 1], ring.x[i], ring.z[i]];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is;
  }
  return is;
}

// ---- A road as something to walk along.

class Walk {
  readonly long: number;
  private upTo: Float64Array;
  private nx: Float64Array;
  private nz: Float64Array;
  private i = 0;
  constructor(
    readonly road: ValleyRoad,
    /** Its place in the list of roads. */
    readonly index: number
  ) {
    const { x, z } = road;
    const n = x.length;
    this.upTo = new Float64Array(n);
    this.nx = new Float64Array(n);
    this.nz = new Float64Array(n);
    for (let i = 1; i < n; i++) this.upTo[i] = this.upTo[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    this.long = this.upTo[n - 1];
    for (let i = 0; i < n; i++) {
      const [a, b] = [i ? i - 1 : road.round ? n - 2 : 0, i + 1 < n ? i + 1 : road.round ? 1 : n - 1];
      const long = Math.hypot(x[b] - x[a], z[b] - z[a]) || 1;
      // (To the right of whoever walks along it.)
      this.nx[i] = -(z[b] - z[a]) / long;
      this.nz[i] = (x[b] - x[a]) / long;
    }
  }
  /** The place so far along: the road's middle there, the way to its right, its height, and what it stands on. */
  at(s: number): { x: number; z: number; nx: number; nz: number; y: number; on: number } {
    const { upTo, road } = this;
    const n = upTo.length;
    if (upTo[this.i] > s) this.i = 0;
    while (this.i < n - 2 && upTo[this.i + 1] < s) this.i++;
    const i = this.i;
    const t = Math.min(1, Math.max(0, (s - upTo[i]) / (upTo[i + 1] - upTo[i] || 1)));
    const mix = (a: ArrayLike<number>) => a[i] + (a[i + 1] - a[i]) * t;
    const [nx, nz] = [mix(this.nx), mix(this.nz)];
    const long = Math.hypot(nx, nz) || 1;
    return { x: mix(road.x), z: mix(road.z), nx: nx / long, nz: nz / long, y: mix(road.y), on: Math.max(road.on[i], road.on[i + 1]) };
  }
}

// ---- Laying it all out.

const laid = new WeakMap<ValleyLand, Once<Lot[]>>();
const laying = (land: ValleyLand) => laid.get(land) ?? laid.set(land, new Once(layHouses(land))).get(land)!;
/** Every lot of this valley. They are laid the first time they are asked for. */
export const lotsOf = (land: ValleyLand): Lot[] => laying(land).now();
/** The same for whoever can wait: laid by a helper beside the page (helper.ts), or else a few at a time, as the page's pace allows. */
export async function lotsSoon(land: ValleyLand, pace: Pace): Promise<Lot[]> {
  if (!laid.has(land)) {
    const sent = await helped('lots', pace);
    if (sent && !laid.has(land)) laid.set(land, new Once(thingsOf(sent)));
  }
  return laying(land).soon(pace);
}

function* layHouses(land: ValleyLand): Steps<Lot[]> {
  const ground = new Ground(land);
  yield* ground.begin();
  const lots: Lot[] = [];
  /** Gates whose house is still to be stood behind them, once every row is there. */
  const gates: Array<{ lot: Lot; hall: Design; back: number }> = [];

  const keep = (lot: Lot) => (lots.push(lot), ground.add(lot));
  const make = (design: Design, quarter: Quarter, x: number[], z: number[], seed: number): Lot => {
    const y = x.map((px, i) => land.height(px, z[i]));
    const [mx, mz] = [(x[0] + x[2]) / 2, (z[0] + z[2]) / 2];
    return { ...design, quarter, x, z, y, level: design.kind === 'free' ? Math.max(...y) : Math.max(y[0], y[1]), seed, left: null, right: null, backSeen: true, leftSeen: true, rightSeen: true, gables: ['timber', 'timber'], today: inOldTown(mx, mz) };
  };

  // ---- Rows.
  const lay = (walk: Walk, side: number, s: number, set: number, quarter: Quarter, design: Design, but: Lot | null = null): { lot: Lot; to: number } | null => {
    const { road } = walk;
    const off = (road.width / 2 + set) * side;
    const a = walk.at(s);
    if (a.on || !ground.spot(a.x + a.nx * off, a.z + a.nz * off, a.y, 1.2, walk.index)) return null;
    // (Round a bend the row is longer or shorter than the road's middle: a second look puts that right.)
    let to = s + design.wide;
    let b = walk.at(to);
    const front = Math.hypot(b.x + b.nx * off - a.x - a.nx * off, b.z + b.nz * off - a.z - a.nz * off);
    to = s + design.wide * Math.min(2, Math.max(0.5, design.wide / (front || 1)));
    if (to > walk.long) return null;
    b = walk.at(to);
    if (b.on) return null;
    for (const deep of design.deep > 8 ? [design.deep, 7] : [design.deep]) {
      const back = off + deep * side;
      const [first, second] = side > 0 ? [b, a] : [a, b];
      const x = [first.x + first.nx * off, second.x + second.nx * off, second.x + second.nx * back, first.x + first.nx * back];
      const z = [first.z + first.nz * off, second.z + second.nz * off, second.z + second.nz * back, first.z + first.nz * back];
      const behind = ((x[2] - x[3]) * (x[1] - x[0]) + (z[2] - z[3]) * (z[1] - z[0])) / Math.hypot(x[1] - x[0], z[1] - z[0]);
      const wide = Math.hypot(x[1] - x[0], z[1] - z[0]);
      if (behind < wide * 0.55 || behind > wide * 1.6 || (design.kind !== 'wall' && wide < Math.min(4.6, design.wide - 0.6))) continue;
      if (!ground.open(x, z)) continue;
      if (but) ground.remove(but);
      const apart = ground.apart(x, z);
      if (but) ground.add(but);
      if (!apart) continue;
      const across = Math.ceil(wide / 2.6);
      const down = Math.ceil(deep / 3);
      const high = (a.y + b.y) / 2;
      let clear = true;
      for (let j = 0; j <= down && clear; j++) {
        for (let i = 0; i <= across && clear; i++) {
          const [u, v] = [i / across, j / down];
          const px = (x[0] * (1 - u) + x[1] * u) * (1 - v) + (x[3] * (1 - u) + x[2] * u) * v;
          const pz = (z[0] * (1 - u) + z[1] * u) * (1 - v) + (z[3] * (1 - u) + z[2] * u) * v;
          clear = ground.spot(px, pz, high, j ? (quarter === 'cove' ? 9 : 2.2) : 1.3, walk.index) && (road.today || !inOldTown(px, pz));
        }
      }
      if (!clear) continue;
      const lot = make({ ...design, wide, deep }, quarter, x, z, but?.seed ?? diceAt(a.x, a.z, side)());
      return { lot, to };
    }
    return null;
  };

  function* rows(road: ValleyRoad, wanted: (x: number, z: number) => boolean): Steps<void> {
    const walk = new Walk(road, land.roads.indexOf(road));
    for (const side of [1, -1]) {
      let last: Lot | null = null;
      let from = 0;
      let set = 0;
      const join = (lot: Lot, before: Lot) => (side > 0 ? ((lot.right = before), (before.left = lot)) : ((lot.left = before), (before.right = lot)));
      const end = () => {
        // The last of a row is made wider, to stand at its corner.
        if (last && last.kind !== 'wall') {
          for (let more = 3.5; more > 0; more -= 0.5) {
            const wider = lay(walk, side, from, set, last.quarter, { ...last, wide: last.wide + more }, last);
            if (!wider || wider.lot.deep !== last.deep) continue;
            const before = side > 0 ? last.right : last.left;
            ground.remove(last);
            Object.assign(last, { x: wider.lot.x, z: wider.lot.z, y: wider.lot.y, wide: wider.lot.wide, level: before && Math.abs(wider.lot.level - before.level) < 0.3 ? before.level : wider.lot.level });
            ground.add(last);
            break;
          }
        }
        last = null;
      };
      for (let s = 0; s < walk.long - 3; ) {
        yield;
        const at = walk.at(s);
        const off = (road.width / 2 + 1) * side;
        const [x, z] = [at.x + at.nx * off, at.z + at.nz * off];
        if (!wanted(x, z)) {
          end();
          s += 3;
          continue;
        }
        if (!last) set = 0.6 + 0.85 * diceAt(x, z, 7)();
        const quarter = quarterAt(x, z, road);
        const quay = road.name === 'Quay Street' && side * at.nx > 0.7 && x > 900;
        const design = quay && (z + 1200) % QUAY.every > QUAY.houses ? RAIL : next(quarter, x, z, last);
        let got = lay(walk, side, s, set, quarter, design);
        if (!got) {
          const least = design.kind === 'wall' ? 3 : 5.4;
          for (let wide = design.wide - 1.5; !got && wide >= least; wide -= 1.5) got = lay(walk, side, s, set, quarter, { ...design, wide });
        }
        if (!got) {
          end();
          s += 1;
          continue;
        }
        const { lot } = got;
        if (last) {
          // (A floor a hand higher or lower than its neighbour's is brought to it, so that the roofs run on.)
          if (Math.abs(lot.level - last.level) < 0.3) lot.level = last.level;
          join(lot, last);
        }
        keep(lot);
        // (Two gates of the samurai have a real one built round them, landmarksSamurai.ts: nothing of the plan's own stands out of it.)
        if (lot.face === 'gate' && REAL_GATES.some(([gx, gz]) => Math.hypot((lot.x[0] + lot.x[1]) / 2 - gx, (lot.z[0] + lot.z[1]) / 2 - gz) < 2)) Object.assign(lot, { eave: 4.2, over: 0.05 });
        if (lot.face === 'gate') gates.push({ lot, hall: MANSION, back: 5 });
        else if (lot.face === 'templeGate') gates.push({ lot, hall: TEMPLE, back: 13 });
        last = lot;
        from = s;
        s = got.to;
      }
      end();
    }
  }
  const inTowns = (x: number, z: number) => z < 140 || Math.abs(x) > 460;
  // (The widest roads first: a corner belongs to the greater street.)
  const streets = land.roads.filter((road) => road.city).sort((a, b) => b.width - a.width);
  for (const road of streets) yield* rows(road, inTowns);
  const named = (name: string) => land.roads.find((road) => road.name === name)!;
  yield* rows(named('Steam Street'), () => true);
  yield* rows(named('The springs ring'), (x, z) => Math.hypot(x + 950, z + 1150) < 165);

  // ---- The corners that are cut back. (Every lot is laid already, so none of them moves by it.)
  for (const [x, z, toX, toZ] of CUT_BACK)
    for (const lot of lots) {
      const i = [0, 1].find((k) => Math.hypot(lot.x[k] - x, lot.z[k] - z) < 0.5);
      if (i === undefined) continue;
      ground.remove(lot);
      const [lx, lz] = [lot.x.slice(), lot.z.slice()];
      [lx[i], lz[i]] = [toX, toZ];
      const wide = Math.hypot(lx[1] - lx[0], lz[1] - lz[0]);
      // (The back corner on that side follows its front one; the other stays where the next lot has it.)
      const [ix, iz] = [(lz[1] - lz[0]) / wide, -(lx[1] - lx[0]) / wide];
      [lx[3 - i], lz[3 - i]] = [toX + ix * lot.deep, toZ + iz * lot.deep];
      Object.assign(lot, { x: lx, z: lz, wide, y: lx.map((px, k) => land.height(px, lz[k])) });
      ground.add(lot);
    }
  // ---- The gaps through which one sees out of a row.
  for (const view of ground.views) {
    for (let i = lots.length - 1; i >= 0; i--) {
      const lot = lots[i];
      if (apart(view.x, view.z, lot.x, lot.z)) continue;
      ground.remove(lot);
      lots.splice(i, 1);
      if (lot.left) lot.left.right = null;
      if (lot.right) lot.right.left = null;
      const gate = gates.findIndex((each) => each.lot === lot);
      if (gate >= 0) gates.splice(gate, 1);
    }
    ground.add(view);
    yield;
  }

  // ---- What stands by itself. `out` is the way its front looks.
  const free = (design: Design, quarter: Quarter, cx: number, cz: number, outX: number, outZ: number, slack: number, high: number, edge = 1): Lot | null => {
    const long = Math.hypot(outX, outZ) || 1;
    const [ox, oz] = [outX / long, outZ / long];
    const corner = (u: number, v: number, more: number) => {
      const [a, b] = [u * (design.wide / 2 + more), v * (design.deep / 2 + more)];
      return [cx + oz * a + ox * b, cz - ox * a + oz * b];
    };
    const round = (more: number) => [corner(-1, 1, more), corner(1, 1, more), corner(1, -1, more), corner(-1, -1, more)];
    const roomy = round(0.7);
    const [rx, rz] = [roomy.map((p) => p[0]), roomy.map((p) => p[1])];
    if (!ground.open(rx, rz) || !ground.apart(rx, rz)) return null;
    for (let u = -1; u <= 1; u += 0.5) for (let v = -1; v <= 1; v += 0.5) if (!ground.spot(...(corner(u, v, 0) as [number, number]), high, slack, -1, edge)) return null;
    const points = round(0);
    const lot = make(design, quarter, points.map((p) => p[0]), points.map((p) => p[1]), diceAt(cx, cz, 5)());
    keep(lot);
    return lot;
  };
  /** The middle of a lot's front, and the way from it into the block. */
  const into = (lot: Lot): [number, number, number, number] => {
    const [ux, uz] = [(lot.x[1] - lot.x[0]) / lot.wide, (lot.z[1] - lot.z[0]) / lot.wide];
    return [(lot.x[0] + lot.x[1]) / 2, (lot.z[0] + lot.z[1]) / 2, uz, -ux];
  };
  // A mansion behind each gate of the samurai, a hall behind each gate of the temples.
  for (const { lot, hall, back } of gates) {
    const [x, z, ix, iz] = into(lot);
    for (const [size, near] of [[1, 1], [0.8, 0.8], [0.62, 0.55]]) {
      const design = { ...hall, wide: hall.wide * size, deep: hall.deep * size, eave: hall.eave * (0.4 + 0.6 * size) };
      const far = back * near + design.deep / 2;
      if (free(design, lot.quarter, x + ix * far, z + iz * far, -ix, -iz, 1.6, lot.level)) break;
    }
    yield;
  }

  // ---- The country: farmhouses in twos and threes, and tea houses for whoever goes up to the shrine.
  function* along(name: string, places: Array<[number, number]>, design: Design, quarter: Quarter, every: number, set: number): Steps<void> {
    const road = named(name);
    const walk = new Walk(road, land.roads.indexOf(road));
    for (const [from, to] of places) {
      for (let s = from; s < Math.min(to, walk.long); s += every) {
        yield;
        const at = walk.at(s);
        for (const side of [1, -1]) {
          const dice = diceAt(at.x, at.z, side);
          if (at.on || dice() < 0.25) continue;
          const wide = design.wide * (0.85 + 0.35 * dice());
          const off = (walk.road.width / 2 + set * (0.8 + 0.9 * dice()) + design.deep / 2 + (AFTER_BENDS.find(([road, from, which]) => road === name && from === s && which === side)?.[3] ?? 0)) * side;
          const turn = (dice() - 0.5) * 0.5;
          const [ox, oz] = [-at.nx * side + at.nz * turn, -at.nz * side - at.nx * turn];
          const [x, z] = [at.x + at.nx * off, at.z + at.nz * off];
          // (On a slope above or below the road, but not down by the water.)
          const high = land.height(x, z);
          if (high > at.y - 1.6 && high < at.y + 5) free({ ...design, wide }, quarter, x, z, ox, oz, quarter === 'tea' ? 2.4 : 1.7, high, 2);
        }
      }
    }
  }
  // (Metres from where the road begins.)
  yield* along('The terrace sweep', [[110, 420], [760, 830], [1010, 1080]], FARM, 'farms', 21, 5);
  yield* along('The dike road', [[60, 160], [420, 520], [900, 960]], FARM, 'farms', 26, 5);
  yield* along('The high terraces', [[120, 200], [520, 620], [980, 1060]], FARM, 'farms', 26, 5);
  yield* along('The falls road', [[20, 80]], FARM, 'farms', 24, 5);
  yield* along('The west fields road', [[330, 400], [780, 850]], FARM, 'farms', 25, 6);
  yield* along('The river road', [[180, 260], [1650, 1740]], FARM, 'farms', 26, 6);
  yield* along('The hay road', [[190, 260]], FARM, 'farms', 26, 6);
  yield* along('The west highway', [[430, 520]], FARM, 'farms', 27, 8);
  yield* along('The shrine touge', [[95, 150], [700, 740], [1480, 1540]], TEA, 'tea', 14, 2);
  yield* along('The gate road', [[6, 40]], TEA, 'tea', 12, 2);
  yield* along('The cliff shrine road', [[20, 60], [560, 600]], TEA, 'tea', 14, 2);
  yield* along('The pilgrims\' way', [[10, 100]], TEA, 'springs', 13, 2);
  yield* along('The terrace sweep', [[1440, 1500]], TEA, 'tea', 14, 2);
  // The ice cutters' hut on the road by Mirror Lake, its door to the road and the lake across from it.
  free({ ...TEA, wide: 9.5, cover: 'thatch', pitch: 0.75 }, 'springs', -2100, -889.7, 0, -1, 2.4, land.height(-2100, -889.7), 2);

  const ring = named('The great ring');
  // ---- The middles of the blocks: what is seen of them from a lookout is roofs, lower than the street's.
  for (const [x0, x1, z0, z1] of [[-590, 900, -1610, -540], [-425, 425, -330, 130]]) {
    const EVERY = 17;
    for (let gx = x0; gx < x1; gx += EVERY) {
      for (let gz = z0; gz < z1; gz += EVERY) {
        yield;
        const dice = diceAt(gx, gz, 21);
        const [x, z] = [gx + 9 * dice(), gz + 9 * dice()];
        if (inOldTown(x, z) || (x > 530 && z < -1335)) continue;
        const at = land.roadAt(x, z, 40);
        if (!at || at.far < 14 || Math.hypot(x - KEEP.x, z - KEEP.z) < 320 || (z < -500 && !within(ring, x, z))) continue;
        const quarter = quarterAt(x, z, at.road);
        const t = dice();
        const [ox, oz] = dice() < 0.5 ? [at.dx, at.dz] : [-at.dz, at.dx];
        const cover: Cover = quarter === 'craftsmen' || quarter === 'post' ? 'shingle' : 'tile';
        if (quarter === 'samurai' || quarter === 'temple') {
          if (t < 0.34) free({ ...MANSION, wide: 11, deep: 7.5, eave: 3 }, quarter, x, z, ox, oz, 1.4, at.y);
        } else if (t < (quarter === 'harbour' || quarter === 'merchants' ? 0.34 : 0.14)) free(KURA, quarter, x, z, ox, oz, 1.4, at.y);
        else if (t < 0.85) free({ ...BACK, cover }, quarter, x, z, ox, oz, 1.4, at.y);
      }
    }
  }

  // ---- What can be seen of each: a back or an end with another house close to it cannot.
  const hides = (x: number, z: number) => {
    const lot = ground.at(x, z);
    return !!lot && (lot.kind === 'row' || lot.kind === 'gable');
  };
  for (const lot of lots) {
    if (lot.kind === 'free') continue;
    yield;
    const [, , ix, iz] = into(lot);
    // (Look out from both corners of it, straight and aslant: a house is the first thing there, or a road to be seen from.)
    lot.backSeen = [0, 1].some((side) => [-1.4, -0.6, 0, 0.6, 1.4].some((slant) => {
      const long = Math.hypot(1, slant);
      const [dx, dz] = [(ix - iz * slant) / long, (iz + ix * slant) / long];
      const [bx, bz] = [lot.x[3 - side] * 0.9 + lot.x[2 + side] * 0.1, lot.z[3 - side] * 0.9 + lot.z[2 + side] * 0.1];
      for (let far = 1.2 * long; far < 150; far += 3) {
        const [px, pz] = [bx + dx * far, bz + dz * far];
        if (ground.paved.has(px, pz, 0)) return true;
        if (hides(px, pz)) return false;
      }
      return true;
    }));
    // (An end is hidden only if something stands close to the whole of it.)
    const end = (i: number, way: number) => [0.08, 0.5, 0.92].every((t) => hides(lot.x[i] + ix * lot.deep * t + iz * way, lot.z[i] + iz * lot.deep * t - ix * way));
    lot.leftSeen = !lot.left && !end(0, 1.2);
    lot.rightSeen = !lot.right && !end(1, -1.2);
  }
  yield* giveGables(lots);
  return lots;
}

/** How far off two ends that look alike are still seen together, metres. */
const TOGETHER = 95;
/**
 * The corner houses' ends. They are what a driver sees at every crossing, and tell him which one it is: so each takes the
 * kind that is least to be seen near it already, and the two that face each other over a street are never the same.
 */
function* giveGables(lots: Lot[]): Steps<void> {
  const given: Array<{ x: number; z: number; kind: Gable }> = [];
  let timber = 0;
  for (const lot of lots) {
    if (lot.kind !== 'row' || lot.side !== 'plain' || lot.deep < 6.5) continue;
    yield;
    for (const side of [0, 1] as const) {
      if (side ? lot.right || !lot.rightSeen : lot.left || !lot.leftSeen) continue;
      const [x, z] = [(lot.x[side] + lot.x[3 - side]) / 2, (lot.z[side] + lot.z[3 - side]) / 2];
      const dice = diceAt(x, z, 17);
      const kinds: Gable[] = ['plaster', 'boards'];
      if (timber * 4 < given.length) kinds.push('timber');
      if (lot.floors > 1) kinds.push('skirt');
      // (A roof can slope down at its end only where there is some ridge left of it.)
      if (lot.cover !== 'thatch' && lot.wide > lot.deep / 2 + 1.2 && !(side && lot.gables[0] === 'hip')) kinds.push('hip');
      const alike = Object.fromEntries(kinds.map((kind) => [kind, 0.5 * dice()])) as Record<Gable, number>;
      for (const other of given) {
        const far = Math.hypot(other.x - x, other.z - z);
        if (far < TOGETHER && other.kind in alike) alike[other.kind] += 2 * (1 - far / TOGETHER);
      }
      const kind = kinds.reduce((best, each) => (alike[each] < alike[best] ? each : best));
      lot.gables[side] = kind;
      if (kind === 'timber') timber++;
      given.push({ x, z, kind });
    }
  }
}
