import { KEEP } from '../map/valley';
import { CLEARINGS } from './districts/clearings';
import { SHORE_TREES } from './districts/shoreTrees';
import { YARD_TREES } from './districts/templesClearings';
import { CEDARS, CUTTING, gateSites, landmarkSites, MOUND, VAULT } from './landmarksSites';
import { paddied } from './paddies';
import { runsOut, SHOULDER, shoulderAt } from './slides';
import type { ValleyLand, ValleyRoad } from './valleyLand';
import { ON_BRIDGE, ROAD_REACH } from './valleyLand';
import { MOATS } from './waterPlaces';
import { BAMBOO, BROAD, BUSH, CEDAR, chance, CHERRY, FENCE, FENCE_LONG, KINDS, MAPLE, MILE, PINE, PLUME, POST, RICE, RICE_LONG, ROCK, STONE, SWATHE, SWATHE_LONG, TEA, TEA_LONG, TREE_SIZE, TRUNK, TUFT, WILLOW } from './woodsKinds';
import type { Steps } from './woodsSteps';

/**
 * What stands where: the trees, the growth beside the roads, and the small things that go by the window. No three.js
 * here, only places, worked out for one square of ground at a time and always the same for the same square.
 *
 * Single trees are only planted where they can be seen from a road: a belt along each. What is behind the belt is seen
 * over it or through it, and is stands of trees, many on one picture (woodsFar.ts).
 *
 * Beside a road there is a rhythm, because that is what fast looks like: something small every metre or two at its very
 * edge, something the height of a man every ten or twenty, a tree of an avenue every fifteen; stakes and fences on the
 * outside of every bend, pale, so that the bend is read from far off. The same fence stands across the end of a road that
 * runs into another, and a tall pale stake at each corner where one leaves a fast road: at 140 km/h the ground a hundred
 * metres on is a line four pixels high, and only what stands upright on it can be read.
 */

/** A square of ground, metres, and how many patches it is told apart in, along each side. */
export const SQUARE = 125;
export const PATCHES = 4;
/** How far from a road's edge single trees stand. */
export const BELT = 84;
/** Numbers for each thing: x, y, z; the way its own x goes (with its length in it); how high it is, as a share of the shape's own. A tree's fifth number is no way but how far off it is a shape. */
export const STRIDE = 7;

/** All that stands in one square, by kind: the things of one patch next to each other, and where each patch begins. */
export interface Stood {
  things: Array<Float32Array | null>;
  from: Array<Uint16Array | null>;
  /** Trunks and rocks: what a car is stopped by. */
  posts: Array<{ x: number; z: number; radius: number }>;
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (a: number, b: number, t: number) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** 0 to 1, changing over one metre: divide for something broader. */
const noise = (x: number, z: number, salt: number): number => {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [ease(0, 1, x - ix), ease(0, 1, z - iz)];
  const [a, b, c, d] = [chance(ix, iz, salt), chance(ix + 1, iz, salt), chance(ix, iz + 1, salt), chance(ix + 1, iz + 1, salt)];
  return a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v;
};

/** Trees in a row along a road: which, how far apart, and on which side if only on one (1 its right). (Not in the city: there the houses stand at the street's edge.) */
const AVENUES: Record<string, { kinds: number[]; every: number; one?: 1 | -1 }> = {
  'The valley ring': { kinds: [PINE, PINE, PINE, BROAD], every: 19 },
  'The west highway': { kinds: [PINE], every: 15 },
  'The east highway': { kinds: [PINE], every: 15 },
  'The springs highway': { kinds: [CEDAR], every: 13 },
  'The pilgrims\' way': { kinds: [CEDAR], every: 11 },
  'The river road': { kinds: [CHERRY, WILLOW, CHERRY], every: 17 },
  'The great ring': { kinds: [PINE, CHERRY, PINE], every: 17 },
  // (On the side away from the keep: by them one feels how fast one goes round it, and between them the castle's lawn comes and goes.)
  'Inner moat street': { kinds: [CHERRY], every: 12, one: -1 },
  'The grass road': { kinds: [BROAD], every: 58, one: 1 },
  'The west fields road': { kinds: [BROAD, CHERRY], every: 44, one: 1 },
  'The falls road': { kinds: [CEDAR], every: 16, one: 1 },
};
/** Roads that snow closes: tall stakes stand along them, for whoever has to find them again. */
const SNOWED = new Set(['The moor road', 'The white mountain road', 'The cloud road', 'The cliff road']);
/**
 * Where farms and tea houses stand beside a road, metres from where it begins (housesPlan.ts lays them): no trees there.
 */
const FARMS: Record<string, Array<[number, number]>> = {
  'The terrace sweep': [[110, 420], [760, 830], [1010, 1080], [1440, 1500]],
  'The dike road': [[60, 160], [420, 520], [900, 960]],
  'The high terraces': [[120, 200], [520, 620], [980, 1060]],
  'The falls road': [[20, 80]],
  'The west fields road': [[330, 400], [780, 850]],
  'The river road': [[180, 260], [1650, 1740]],
  'The hay road': [[190, 260]],
  'The west highway': [[430, 520]],
  'The shrine touge': [[95, 150], [700, 740], [1480, 1540]],
  'The gate road': [[6, 40]],
  // (No farm: here the row of cherries stops, and the riding ground lies open with its stand behind it.)
  'Inner moat street': [[268, 352]],
  'The cliff shrine road': [[20, 60], [560, 600]],
  'The pilgrims\' way': [[10, 100]],
  'The white mountain road': [[3792, 3800]],
};

/** Roads that are driven fast, and so have to show from far off where another one leaves them. */
const isFast = (road: ValleyRoad) => road.kind === 'highway' || (road.kind === 'road' && !road.city && road.width >= 12);
/** How long the fence is that stands across the end of a road, to either side of its middle, metres. */
const ACROSS = 14;
/** Trees along a road stand in a lookout's view from here on, metres from it. */
const ROW_FROM = 300;
/**
 * The dyers' cloths on the north bank hang one behind the other to be burst through flat out (districts/stretch.ts), and
 * cloth hides what is behind it: from here to there, to this far on either side, nothing grows. The same on the west side.
 */
const CLOTHS = { x0: 24, z0: -479, x1: 76, z1: -506, half: 4 } as const;
/** Between houses a bend is fenced if it is tighter than this. */
const BLIND = 60;

/** Round the outside of a bend that is slid through, stakes stand along its fence this far apart, thicker and higher than the others (shares of their own): they are seen over the car and the bushes, and which way they run is which way the road goes. */
const TELLS = { every: 9, wide: 2.4, high: 3.2 } as const;

/** A coarse grid over the whole valley, asked between its points. */
const GRID = 12.5;
/** Clearings are kept by squares this wide; and the widest thing that is asked about, a row of high grass. */
const CLEARED = 32;
const WIDEST = 9;

/** What is known of every point of a coarse grid: how far a road and a house are, how high the water stands, whether it is within the walls. */
export interface WoodsTables {
  roadFar: Float32Array;
  houseFar: Float32Array;
  water: Float32Array;
  walled: Uint8Array;
}

export class WoodsPlan {
  private n: number;
  /** How far it is to the edge of the nearest road, and to where houses stand along a street or by themselves. */
  private roadFar!: Float32Array;
  private houseFar!: Float32Array;
  /** The level of the still or running water near a place; -99 where there is none. */
  private water!: Float32Array;
  /** 1 in the walls of the city. */
  private walled!: Uint8Array;
  /** How far along each road its points are, and how it bends there: one over the radius, more than 0 to the right. */
  private along: Float32Array[] = [];
  private bends: Float32Array[] = [];
  /** The sharpest bend within a few lengths, for beginning a fence before the bend does. */
  private sharp: Float32Array[] = [];
  /** Pieces of road by the square of ground they lie in: [road, piece, ...]. */
  private pieces = new Map<number, number[]>();
  /** Where another road runs into each road and ends: how far along, and which side of it the car would leave by. */
  private ends = new Map<number, Array<{ along: number; side: number }>>();
  /** The corners where a road leaves a fast one, by the square of ground they lie in: x, z, x, z, ... */
  private corners = new Map<number, number[]>();
  private rounds: Array<{ x: number; z: number; r: number }> = [];
  /** The tops of the mile mounds, x, y, z. */
  private mounds: Array<[number, number, number]> = [];
  /** The two old cedars with the rope between them, and the one in the middle of the valley ring, x, z: their thick trunks are the landmark's own (landmarksMountain.ts), and so is what a car runs into. */
  private giants: Array<[number, number]> = [];
  /** The places the districts keep free for their own things, by the squares of ground they reach into. */
  private cleared = new Map<number, Array<(typeof CLEARINGS)[number]>>();
  private looks: Array<{ x: number; y: number; z: number; dx: number; dz: number; down: number; rises: boolean; far: number }> = [];
  private lists: number[][] = KINDS.map(() => []);

  private constructor(
    readonly land: ValleyLand,
    /** How thick the small growth is: 1 for a phone, and 0 for whoever wants only the trees and the bushes. */
    private thick: number,
    /** Whether something is built within so many metres of a place. */
    private taken: (x: number, z: number, room: number) => boolean = () => false
  ) {
    this.n = Math.ceil((land.x1 - land.x0) / GRID) + 1;
    for (const clearing of CLEARINGS) {
      const [x, z, radius] = clearing;
      const [a, b, c, d] = [x - radius - WIDEST, x + radius + WIDEST, z - radius - WIDEST, z + radius + WIDEST].map((at) => Math.floor(at / CLEARED));
      for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) (this.cleared.get(i * 8192 + j) ?? this.cleared.set(i * 8192 + j, []).get(i * 8192 + j)!).push(clearing);
    }
  }
  /** The plan of a valley, with all that is worked out once already done. `tables`: the long part of that, if a helper has done it. */
  static *made(land: ValleyLand, thick: number, taken?: (x: number, z: number, room: number) => boolean, tables?: WoodsTables | null): Steps<WoodsPlan> {
    const plan = new WoodsPlan(land, thick, taken);
    if (tables) Object.assign(plan, tables);
    else yield* plan.measureAll();
    yield* plan.survey();
    return plan;
  }
  get tables(): WoodsTables {
    const { roadFar, houseFar, water, walled } = this;
    return { roadFar, houseFar, water, walled };
  }
  private *measureAll(): Steps {
    this.roadFar = yield* this.far(() => true);
    this.houseFar = yield* this.far((road, r, i) => (road.city && !this.isCountry(road, i)) || road.name === 'Steam Street' || (road.name === 'The springs ring' && Math.hypot(road.x[i] + 950, road.z[i] + 1150) < 175) || this.farmed(road, i));
    this.water = yield* this.wetness();
    this.walled = yield* this.wall();
  }
  private *survey(): Steps {
    const { land } = this;
    for (const [r, road] of land.roads.entries()) {
      this.measure(road, r);
      yield;
    }
    for (const road of land.roads) {
      if (!road.round) [true, false].forEach((first) => this.endOf(road, first));
      yield;
    }
    for (const site of landmarkSites(land)) {
      const r = Math.hypot(site.halfW, site.halfD);
      // (Some of what is on that list is a whole harbour or a castle on its hill: nothing of ours grows there anyway, or it is looked after below.)
      if (r < 60) this.rounds.push({ x: site.x, z: site.z, r: r + (site.name.startsWith('lookout') ? 5 : 3) });
      if (site.name === 'mile_mound') this.mounds.push([site.x, site.y + MOUND, site.z]);
      if (site.name === 'ring_cedar') this.giants.push([site.x, site.z]);
      if (site.name === 'rope_cedars') for (const s of [1, -1]) this.giants.push([site.x + Math.cos(site.turn) * CEDARS.off * s, site.z - Math.sin(site.turn) * CEDARS.off * s]);
      if (site.name.startsWith('lookout')) {
        const to = (site as unknown as { to: { x: number; z: number } }).to;
        const long = Math.hypot(to.x - site.x, to.z - site.z);
        // (The line of sight falls to what is looked at, and a little faster: what stands under it hides nothing.)
        this.looks.push({ x: site.x, y: site.y + 2.2, z: site.z, dx: (to.x - site.x) / long, dz: (to.z - site.z) / long, down: Math.max(0.012, (1.15 * (site.y + 2.2 - land.height(to.x, to.z))) / long), rises: land.height(to.x, to.z) > site.y + 40, far: Math.min(700, long + 40) });
      }
    }
    yield;
    for (const gate of gateSites(land)) this.rounds.push({ x: gate.x, z: gate.z, r: 5.2 });
  }

  // ---- What the land is, worked out once.

  private at(grid: ArrayLike<number>, x: number, z: number): number {
    const { land, n } = this;
    const gx = Math.min(n - 1.001, Math.max(0, (x - land.x0) / GRID));
    const gz = Math.min(n - 1.001, Math.max(0, (z - land.z0) / GRID));
    const [ix, iz] = [Math.floor(gx), Math.floor(gz)];
    const [u, v, k] = [gx - ix, gz - iz, iz * n + ix];
    return (grid[k] * (1 - u) + grid[k + 1] * u) * (1 - v) + (grid[k + n] * (1 - u) + grid[k + n + 1] * u) * v;
  }
  private nearest<T extends ArrayLike<number>>(grid: T, x: number, z: number): number {
    const { land, n } = this;
    return grid[Math.min(n - 1, Math.max(0, Math.round((z - land.z0) / GRID))) * n + Math.min(n - 1, Math.max(0, Math.round((x - land.x0) / GRID)))];
  }
  /** Distances from every point of the grid to some of the roads: measured close to them, and passed on from point to point beyond. */
  private *far(which: (road: ValleyRoad, r: number, i: number) => boolean): Steps<Float32Array> {
    const { n, land } = this;
    const out = new Float32Array(n * n).fill(1e4);
    yield;
    const along = (road: ValleyRoad, r: number) => {
      for (let i = 0; i + 1 < road.x.length; i++) {
        if (!which(road, r, i)) continue;
        const [ax, az, bx, bz] = [road.x[i], road.z[i], road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
        const [ci, cj] = [Math.round((ax - land.x0) / GRID), Math.round((az - land.z0) / GRID)];
        for (let j = Math.max(0, cj - 2); j <= Math.min(n - 1, cj + 2); j++)
          for (let k = Math.max(0, ci - 2); k <= Math.min(n - 1, ci + 2); k++) {
            const [x, z] = [land.x0 + k * GRID - ax, land.z0 + j * GRID - az];
            const t = clamp((x * bx + z * bz) / (bx * bx + bz * bz || 1));
            const d = Math.hypot(x - bx * t, z - bz * t) - road.width / 2;
            if (d < out[j * n + k]) out[j * n + k] = d;
          }
      }
    };
    for (const [r, road] of land.roads.entries()) {
      along(road, r);
      yield;
    }
    const pass = (k: number, q: number, more: number) => {
      if (out[q] + more < out[k]) out[k] = out[q] + more;
    };
    const [one, across] = [GRID, GRID * Math.SQRT2];
    const down = (j: number) => {
      for (let i = 1, k = j * n + 1; i < n - 1; i++, k++) pass(k, k - 1, one), pass(k, k - n, one), pass(k, k - n - 1, across), pass(k, k - n + 1, across);
    };
    const up = (j: number) => {
      for (let i = n - 2, k = j * n + n - 2; i > 0; i--, k--) pass(k, k + 1, one), pass(k, k + n, one), pass(k, k + n + 1, across), pass(k, k + n - 1, across);
    };
    for (let j = 1; j < n; j++) {
      down(j);
      if (j % 16 === 0) yield;
    }
    for (let j = n - 2; j >= 0; j--) {
      up(j);
      if (j % 16 === 0) yield;
    }
    return out;
  }
  /** A street of the old town that runs on out into the fields: no houses stand along it there. */
  private isCountry(road: ValleyRoad, i: number): boolean {
    return road.today && road.z[i] > 140;
  }
  private farmed(road: ValleyRoad, i: number): boolean {
    const those = FARMS[road.name];
    // (Points lie about six metres apart, less in a bend: near enough for keeping a tree off a farm.)
    return !!those && those.some(([from, to]) => i * 5.9 > from - 12 && i * 5.9 < to + 26);
  }
  private *wetness(): Steps<Float32Array> {
    const { n, land } = this;
    const out = new Float32Array(n * n).fill(-99);
    yield;
    const stamp = (x: number, z: number, reach: number, level: number) => {
      const r = Math.ceil(reach / GRID);
      const [ci, cj] = [Math.round((x - land.x0) / GRID), Math.round((z - land.z0) / GRID)];
      for (let j = Math.max(0, cj - r); j <= Math.min(n - 1, cj + r); j++)
        for (let i = Math.max(0, ci - r); i <= Math.min(n - 1, ci + r); i++) if (Math.hypot(land.x0 + i * GRID - x, land.z0 + j * GRID - z) <= reach) out[j * n + i] = level;
    };
    for (const river of land.rivers) {
      for (let i = 0; i < river.x.length; i++) stamp(river.x[i], river.z[i], river.width / 2 + 14, river.level[i]);
      yield;
    }
    const ring = land.lakeRing;
    for (let z = -1160; z < -900; z += GRID) {
      for (let x = -2320; x < -1560; x += GRID) if (inRing(ring.x, ring.z, x, z)) stamp(x, z, 20, land.lake);
      yield;
    }
    for (const { from, to } of MOATS) for (let a = 0; a < 6.283; a += 0.02) stamp(KEEP.x + Math.cos(a) * (from + to) * 0.5, KEEP.z + Math.sin(a) * (from + to) * 0.5, (to - from) / 2 + 9, land.moat);
    return out;
  }
  private *wall(): Steps<Uint8Array> {
    const { n, land } = this;
    const out = new Uint8Array(n * n);
    const ring = land.roads.find((road) => road.name === 'The great ring')!;
    const [x, z]: [number[], number[]] = [[], []];
    for (let i = 0; i < ring.x.length; i += 8) x.push(ring.x[i]), z.push(ring.z[i]);
    const line = (j: number) => {
      for (let i = 0; i < n; i++) {
        const [px, pz] = [land.x0 + i * GRID, land.z0 + j * GRID];
        if (px < -720 || px > 1010 || pz < -1720 || pz > -480) continue;
        if (inRing(x, z, px, pz) || (px > 860 && pz > -1260 && pz < -560)) out[j * n + i] = 1;
      }
    };
    for (let j = 0; j < n; j++) {
      line(j);
      if (j % 4 === 3) yield;
    }
    return out;
  }
  private measure(road: ValleyRoad, r: number): void {
    const { x, z } = road;
    const m = x.length;
    const along = new Float32Array(m);
    for (let i = 1; i < m; i++) along[i] = along[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    const on = (i: number) => (road.round ? ((i % (m - 1)) + m - 1) % (m - 1) : Math.min(m - 1, Math.max(0, i)));
    const bends = new Float32Array(m);
    for (let i = 0; i < m; i++) {
      const [a, b, c] = [on(i - 2), i, on(i + 2)];
      const [ux, uz, vx, vz] = [x[b] - x[a], z[b] - z[a], x[c] - x[b], z[c] - z[b]];
      const [lu, lv] = [Math.hypot(ux, uz), Math.hypot(vx, vz)];
      if (lu > 0.1 && lv > 0.1) bends[i] = (2 * (ux * vz - uz * vx)) / (lu * lv * (lu + lv));
    }
    const sharp = bends.map((_, i) => {
      let most = 0;
      for (let k = -4; k <= 4; k++) if (Math.abs(bends[on(i + k)]) > Math.abs(most)) most = bends[on(i + k)];
      return most;
    });
    this.along.push(along);
    this.bends.push(bends);
    this.sharp.push(sharp);
    for (let i = 0; i + 1 < m; i++) {
      const key = this.squareOf(x[i], z[i]);
      const those = this.pieces.get(key);
      if (those) those.push(r, i);
      else this.pieces.set(key, [r, i]);
    }
  }
  /** What stands where a road runs into another: nothing yet, only the places. */
  private endOf(road: ValleyRoad, first: boolean): void {
    const { land } = this;
    const n = road.x.length;
    const [i, back] = first ? [0, Math.min(3, n - 1)] : [n - 1, Math.max(0, n - 4)];
    const [x, z] = [road.x[i], road.z[i]];
    const at = land.roadAt(x, z, ROAD_REACH, (other) => other !== road);
    if (!at || at.far > at.road.width / 2 + 6) return;
    const long = Math.hypot(x - road.x[back], z - road.z[back]) || 1;
    const [dx, dz] = [(x - road.x[back]) / long, (z - road.z[back]) / long];
    // (The other road's right, and how squarely this one comes onto it: more than 0 from its left.)
    const square = dx * -at.dz + dz * at.dx;
    if (Math.abs(square) < 0.6) return;
    const [side, half] = [Math.sign(square), at.road.width / 2];
    const along = this.along[at.index];
    const on = along[at.i] + (along[at.i + 1] - along[at.i]) * at.t;
    const [mx, mz] = [at.road.x[at.i] + (at.road.x[at.i + 1] - at.road.x[at.i]) * at.t, at.road.z[at.i] + (at.road.z[at.i + 1] - at.road.z[at.i]) * at.t];
    // (Where a road goes on straight ahead it is a crossing, and nothing stands in the way.)
    const ahead = land.roadAt(mx + dx * (half + 20), mz + dz * (half + 20), ROAD_REACH, (other) => other !== at.road && other !== road);
    if (!ahead || ahead.far > ahead.road.width / 2 + 3) {
      const those = this.ends.get(at.index) ?? this.ends.set(at.index, []).get(at.index)!;
      those.push({ along: on, side });
    }
    // (The short cuts are for finding: landmarks.ts marks them its own way.)
    if (road.kind === 'cut' || !isFast(at.road)) return;
    const off = half + 1.9;
    for (const k of [1, -1]) {
      // From where this road's middle crosses the line of the stakes, along that line to past its own edge.
      const out = (k * (road.width / 2 + 1.9)) / Math.abs(square) - (side * off * (dx * at.dx + dz * at.dz)) / square;
      const [px, pz] = [mx + at.dz * side * off + at.dx * out, mz - at.dx * side * off + at.dz * out];
      const key = this.squareOf(px, pz);
      const those = this.corners.get(key);
      if (those) those.push(px, pz);
      else this.corners.set(key, [px, pz]);
    }
  }
  private squareOf(x: number, z: number): number {
    return Math.floor((x - this.land.x0) / SQUARE) * 64 + Math.floor((z - this.land.z0) / SQUARE);
  }

  // ---- What may stand where.

  /** How far it is to the edge of the nearest road, about. */
  fromRoad(x: number, z: number): number {
    return this.at(this.roadFar, x, z);
  }
  fromHouses(x: number, z: number): number {
    return this.at(this.houseFar, x, z);
  }
  inWalls(x: number, z: number): boolean {
    return this.nearest(this.walled, x, z) > 0;
  }
  inTown(x: number, z: number): boolean {
    return x > -470 && x < 470 && z > -350 && z < 160;
  }
  wet(x: number, z: number, y: number, over = 0.45): boolean {
    if (y < this.land.sea + 0.9) return true;
    // (Between two points of a river that falls the higher level counts: better a bare bank than a tree in the water.)
    return y < this.nearest(this.water, x, z) + over;
  }
  /** Whether it is this far clear of every road's edge (measured, close to one), and not up against a bridge. */
  private clear(x: number, z: number, edge: number): boolean {
    if (this.fromRoad(x, z) > edge + 16) return true;
    const at = this.land.roadAt(x, z);
    if (!at) return true;
    const far = at.far - at.road.width / 2;
    return far >= edge && !(far < 5 && (at.road.on[at.i] === ON_BRIDGE || at.road.on[at.i + 1] === ON_BRIDGE));
  }
  /** Whether a sight, a lookout or a hiding place wants this ground, or something this high here would stand in a lookout's view. (Trees in a `row` along a road may stand in it where they are far off: `under` keeps them low.) */
  open(x: number, z: number, y: number, high: number, wide = 1, row = false): boolean {
    for (const round of this.rounds) if ((round.x - x) ** 2 + (round.z - z) ** 2 < (round.r + wide) ** 2) return false;
    if (this.cleared.size) for (const [cx, cz, radius, low = 0] of this.cleared.get(Math.floor(x / CLEARED) * 8192 + Math.floor(z / CLEARED)) ?? []) if (high > low && (cx - x) ** 2 + (cz - z) ** 2 < (radius + wide) ** 2) return false;
    // (In the flooded fields, and on the bank round them.)
    if (paddied(this.land, x, z) > -1.5 - wide / 4) return false;
    if (Math.abs(x) < 84 && z < -470 && z > -515) {
      const [bx, bz] = [CLOTHS.x1 - CLOTHS.x0, CLOTHS.z1 - CLOTHS.z0];
      const t = clamp(((Math.abs(x) - CLOTHS.x0) * bx + (z - CLOTHS.z0) * bz) / (bx * bx + bz * bz));
      if (Math.hypot(Math.abs(x) - CLOTHS.x0 - bx * t, z - CLOTHS.z0 - bz * t) < CLOTHS.half + 0.5) return false;
    }
    for (const look of this.looks) {
      const dx = x - look.x;
      const dz = z - look.z;
      const on = dx * look.dx + dz * look.dz;
      // (Where it is a mountain that is looked at, a wood may stand at its foot.)
      if (on < -8 || on > (look.rises ? 260 : row ? Math.min(ROW_FROM, look.far) : look.far)) continue;
      if (Math.abs(dx * look.dz - dz * look.dx) > 12 + Math.min(on, 260) * 0.62 + wide) continue;
      if (y + high > look.y + 0.6 - on * look.down) return false;
    }
    return true;
  }

  /** How high the trees along a road may be here, so that a lookout far off sees over them to the roofs of what it looks at. */
  private under(x: number, z: number, y: number): number {
    let most = Infinity;
    for (const look of this.looks) {
      const [dx, dz] = [x - look.x, z - look.z];
      const on = dx * look.dx + dz * look.dz;
      if (look.rises || on < ROW_FROM || on > look.far || Math.abs(dx * look.dz - dz * look.dx) > 12 + 260 * 0.62) continue;
      most = Math.min(most, look.y - on * look.down * 0.75 - y);
    }
    return most;
  }

  /** Between the road and the lake, and before the lake's far shore: nothing higher than grass, for there the mountain is seen twice. */
  private lakeside(x: number, z: number): boolean {
    return x > -2330 && x < -1680 && z > -1190 && z < -875;
  }
  /** How thick the wood stands here, and of what: the kind for a place, how large, and whether anything grows at all. */
  wood(x: number, z: number, y: number): number {
    if (this.inWalls(x, z)) {
      const cherry = Math.hypot(x - 628, z + 1465);
      if (cherry < 112 && z < -1350) return 0.72 * ease(112, 80, cherry);
      return 0;
    }
    if (this.inTown(x, z)) return 0;
    if (this.lakeside(x, z)) return 0;
    return this.land.cover('wood', x, z) * ease(18, 34, this.fromHouses(x, z)) * (y > 168 ? ease(200, 168, y) : 1);
  }
  kindOf(x: number, z: number, y: number, own: number): number {
    if (x > -715 && x < -470 && z > -335 && z < -26) return BAMBOO;
    if (z < -1340 && x > 480 && x < 780 && z > -1620) return CHERRY;
    if (this.inWalls(x, z)) return own > 0.7 ? CHERRY : PINE;
    const maples = Math.max(ease(280, 170, Math.hypot((x + 90) * 0.8, z - 1420)), ease(190, 120, Math.hypot(x + 1775, z - 1030)));
    if (own < maples * 0.8) return MAPLE;
    if (x > -1190 && x < -890 && z > 420 && z < 1070) return own > 0.93 ? BROAD : CEDAR;
    if (x < -1850 && z > 280 && z < 850) return own > 0.86 ? BROAD : CEDAR;
    // By the sea it is pines; higher up and in the north cedar; and in between woods of one kind go over into the next.
    const sea = y < 14 && x > 640 ? 0.75 : 0;
    const high = ease(40, 110, y) * 0.35 + ease(-1500, -1900, z) * 0.3;
    const patch = noise(x / 170, z / 170, 5) * 0.75 + own * 0.42;
    if (patch < 0.3 + sea) return PINE;
    if (patch < 0.62 + high) return CEDAR;
    return own > 0.95 ? MAPLE : own > 0.9 ? CHERRY : BROAD;
  }
  sizeOf(kind: number, x: number, z: number, y: number, own: number): number {
    const old = x < -1850 && z > 280 && z < 850 ? 1.22 : x > -1190 && x < -890 && z > 420 && z < 1070 ? 1.14 : 1;
    // (Under the snow line they are small and stand low.)
    return (kind === CEDAR ? old : 1) * (0.74 + 0.5 * own) * (1 - 0.5 * ease(80, 165, y));
  }

  /** How steep the ground is here, over six metres: metres up for each metre on. */
  private steep(x: number, z: number): number {
    const { land } = this;
    return Math.hypot(land.height(x + 3, z) - land.height(x - 3, z), land.height(x, z + 3) - land.height(x, z - 3)) / 6;
  }

  // ---- One square.

  private put(kind: number, x: number, y: number, z: number, turn: number, wide: number, high: number, share = 0): void {
    this.lists[kind].push(x, y, z, Math.cos(turn) * wide, share, Math.sin(turn) * wide, high);
  }
  /** Something long, from one place to another, that follows the ground between them. */
  private span(kind: number, long: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, high: number): void {
    this.lists[kind].push(ax, ay, az, (bx - ax) / long, (by - ay) / long, (bz - az) / long, high);
  }
  private posts: Stood['posts'] = [];
  private tree(kind: number, x: number, z: number, y: number, own: number, size: number): void {
    if (this.taken(x, z, 0.8)) return;
    const turn = chance(Math.round(x * 8), Math.round(z * 8), 3) * 6.283;
    const wide = size * (0.9 + 0.2 * chance(Math.round(x * 8), Math.round(z * 8), 4));
    // (How far off it is still a shape and not a card: a share, a little different for each, so that no line of them changes at once.)
    this.put(kind, x, y - 0.12, z, turn, wide, size, 0.88 + 0.24 * own);
    if (TRUNK[kind]) this.posts.push({ x, z, radius: TRUNK[kind] * size });
  }

  /** Everything in one square, a little at a time: whoever asks goes on with it for as long as there is time. */
  *fill(sx: number, sz: number): Generator<void, Stood> {
    for (const list of this.lists) list.length = 0;
    this.posts = [];
    const { land } = this;
    const [x0, z0] = [land.x0 + sx * SQUARE, land.z0 + sz * SQUARE];
    let least = Infinity;
    for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) least = Math.min(least, this.fromRoad(x0 + (i * SQUARE) / 4, z0 + (j * SQUARE) / 4));
    if (least < BELT + 20) {
      yield* this.trees(sx, sz, x0, z0);
      // (Whoever asks for no small growth at all wants to know where there is shade: only trees and bushes, for the ground's pictures.)
      if (this.thick) {
        yield* this.openGround(sx, sz, x0, z0);
        yield* this.fields(x0, z0);
      }
      const those = this.pieces.get(sx * 64 + sz) ?? [];
      for (let k = 0; k < those.length; k += 2) {
        this.beside(those[k], those[k + 1]);
        if (k % 4 === 0) yield;
      }
      yield;
      this.banks(x0, z0);
      this.mouths(sx, sz);
      this.yards(x0, z0);
      yield;
    }
    return this.sorted(x0, z0);
  }

  /** The trees that have a place of their own: behind the walls of the temple quarter (districts/templesClearings.ts), and round the post town and the coast (districts/shoreTrees.ts). */
  private yards(x0: number, z0: number): void {
    for (const [trees, kind] of [[YARD_TREES.cherry, CHERRY], [YARD_TREES.maple, MAPLE], [YARD_TREES.pine, PINE], [SHORE_TREES.maple, MAPLE], [SHORE_TREES.willow, WILLOW], [SHORE_TREES.cherry, CHERRY], [SHORE_TREES.pine, PINE]] as const)
      for (const [x, z, size] of trees) {
        if (x < x0 || x >= x0 + SQUARE || z < z0 || z >= z0 + SQUARE) continue;
        this.tree(kind, x, z, this.land.height(x, z), chance(Math.round(x), Math.round(z), 9), size);
      }
    // And the old tree on each of the mile mounds.
    for (const [x, y, z] of this.mounds) if (x >= x0 && x < x0 + SQUARE && z >= z0 && z < z0 + SQUARE) this.tree(BROAD, x, z, y, 0.5, 1.02);
    for (const [x, z] of this.giants) if (x >= x0 && x < x0 + SQUARE && z >= z0 && z < z0 + SQUARE) this.put(CEDAR, x, this.land.height(x, z) + CEDARS.lift, z, x, CEDARS.wide, CEDARS.high, 1);
  }

  /** Trees where the land says wood, thinner at its edges; and one by itself here and there where it does not. */
  private *trees(sx: number, sz: number, x0: number, z0: number): Generator<void> {
    const MANY = 20;
    const step = SQUARE / MANY;
    for (let j = 0; j < MANY; j++) {
      for (let i = 0; i < MANY; i++) {
        const [gx, gz] = [sx * MANY + i, sz * MANY + j];
        const own = chance(gx, gz, 9);
        const x = x0 + (i + 0.1 + 0.8 * chance(gx, gz, 1)) * step;
        const z = z0 + (j + 0.1 + 0.8 * chance(gx, gz, 2)) * step;
        const far = this.fromRoad(x, z);
        if (far > BELT || far < 1) continue;
        const y = this.land.height(x, z);
        const wood = this.wood(x, z, y);
        // (Open country has a tree of its own now and then, and the shore its pines.)
        let many = ease(0.22, 0.72, wood) * (1 - 0.4 * ease(26, 60, far));
        if (many < 0.03) many = this.lone(x, z, y);
        if (chance(gx, gz, 6) > many) continue;
        const kind = this.kindOf(x, z, y, own);
        if (kind === BAMBOO && chance(gx, gz, 8) < ease(24, 60, far) * 0.4) continue;
        const size = this.sizeOf(kind, x, z, y, chance(gx, gz, 7));
        if (!this.roomFor(kind, x, z, size, chance(gx, gz, 5)) || this.wet(x, z, y) || !this.open(x, z, y, TREE_SIZE[kind].high * size)) continue;
        this.tree(kind, x, z, y, own, size);
        // Bamboo stands close: a second in the same place, on the road's side of the grove.
        if (kind === BAMBOO && far < 22) {
          const [bx, bz] = [x + 2.2, z + 2.6];
          if (this.roomFor(kind, bx, bz, size, 0)) this.tree(kind, bx, bz, this.land.height(bx, bz), 1 - own, size * 0.93);
        }
      }
      if (j % 3 === 2) yield;
    }
  }
  /** How likely a tree is where there is no wood. */
  private lone(x: number, z: number, y: number): number {
    if (this.inWalls(x, z)) {
      // The castle's own garden, between its two moats.
      const d = Math.hypot(x - KEEP.x, z - KEEP.z);
      return d > 160 && d < 262 && this.fromHouses(x, z) > 17 ? 0.17 : 0;
    }
    if (this.inTown(x, z) || this.fromHouses(x, z) < 26) return 0;
    const { land } = this;
    if (land.cover('field', x, z) > 0.15 || land.cover('bare', x, z) > 0.5) return 0;
    const sand = land.cover('sand', x, z);
    // The dunes have none; the shore behind the sand and the headland have pines.
    if (x > 760 && y < 16) return sand > 0.7 ? 0.006 : 0.075;
    return land.cover('dry', x, z) > 0.35 ? 0.0035 : 0.02;
  }
  /** Trees stand back from a road, and further where it bends: inside, so that the driver sees through it, and outside, where a car that is too fast goes. */
  private roomFor(kind: number, x: number, z: number, size: number, own: number): boolean {
    const at = this.land.roadAt(x, z);
    if (!at) return true;
    const far = at.far - at.road.width / 2;
    if (far > 18) return true;
    if (runsOut(this.land, x, z)) return false;
    if (far > 14) return true;
    if (at.road.on[at.i] === ON_BRIDGE || at.road.on[at.i + 1] === ON_BRIDGE) return far > 6;
    const narrow = at.road.kind === 'cut';
    if (kind === BAMBOO) return far > 1.9 + 0.8 * own;
    const bend = this.sharp[at.index][at.i];
    // (Which side of the road it is on: more than 0 is its right.)
    const { road, i } = at;
    const side = (x - road.x[i]) * -at.dz + (z - road.z[i]) * at.dx;
    const back = Math.min(bend * side > 0 ? 6.5 : 4.5, Math.abs(bend) * (bend * side > 0 ? 420 : 240));
    return far > (narrow ? 1.7 : 3.4) + 1.6 * own + back + 0.4 * size;
  }

  /** High silver grass, stones on bare slopes. */
  private *openGround(sx: number, sz: number, x0: number, z0: number): Generator<void> {
    const { land } = this;
    const MANY = 32;
    const step = SQUARE / MANY;
    for (let j = 0; j < MANY; j++) {
      for (let i = 0; i < MANY; i++) {
        const [gx, gz] = [sx * MANY + i, sz * MANY + j];
        const x = x0 + (i + chance(gx, gz, 21)) * step;
        const z = z0 + (j + chance(gx, gz, 22)) * step;
        const own = chance(gx, gz, 23);
        const far = this.fromRoad(x, z);
        if (far > 80 || far < 1) continue;
        const dry = land.cover('dry', x, z);
        const bare = land.cover('bare', x, z);
        if (dry < 0.2 && bare < 0.25) continue;
        if (this.inTown(x, z) || this.inWalls(x, z) || this.fromHouses(x, z) < 14) continue;
        const y = land.height(x, z);
        const moor = z < -1900 ? 0.62 : 1;
        if (dry > 0.2) {
          const lies = noise(x / 23, z / 23, 31);
          // (On a cliff grass stands in clefts and not in rows: there it would be so many scratches on the rock.)
          if (far < 46 && own < dry * (0.45 + 0.75 * lies) * (1 - 0.5 * ease(18, 46, far))) {
            if (this.clear(x, z, 1.7) && !this.wet(x, z, y) && this.open(x, z, y, 1) && this.steep(x, z) < 0.55) this.put(PLUME, x, y - 0.06, z, own * 90, moor * (0.9 + 0.35 * chance(gx, gz, 24)), moor * (0.82 + 0.3 * chance(gx, gz, 25)));
          }
          // (The long rows behind them, one to four of these places, for what is further off.)
          if ((i + j * 2) % 4 === 0 && own < dry * 1.1 && far > 5) {
            const turn = lies * 5 + own;
            const [bx, bz] = [x + Math.cos(turn) * SWATHE_LONG, z + Math.sin(turn) * SWATHE_LONG];
            if (this.clear(x, z, 2.5) && this.clear(bx, bz, 2.5) && this.clear((x + bx) / 2, (z + bz) / 2, 2.5) && !this.wet(x, z, y) && this.open(x, z, y, 1, 9) && this.steep((x + bx) / 2, (z + bz) / 2) < 0.2) this.span(SWATHE, SWATHE_LONG, x, y - 0.08, z, bx, land.height(bx, bz) - 0.08, bz, moor * (0.75 + 0.4 * chance(gx, gz, 26)));
          }
        }
        if (bare > 0.25) {
          const lava = x < -2440 && z < -1450 && z > -2000 ? 1 : 0;
          if (own < bare * (lava ? 0.2 : 0.075)) {
            const size = (lava ? 0.7 : 0.45) + 1.9 * chance(gx, gz, 27) ** 3;
            if (this.clear(x, z, 1.6 + size * 1.1) && !this.wet(x, z, y, 0) && this.open(x, z, y, size)) {
              // (On a slope it lies as deep as its lower side has to, and on a cliff none lies at all.)
              const steep = this.steep(x, z);
              if (steep > 0.95 || (size > 0.8 && far < 22 && runsOut(land, x, z))) continue;
              this.put(ROCK, x, y - (0.12 + 0.55 * steep) * size, z, own * 70, size, size * (0.75 + 0.6 * chance(gx, gz, 28)));
              if (size > 0.8) this.posts.push({ x, z, radius: size * 0.78 });
            }
          }
        }
      }
      if (j % 4 === 3) yield;
    }
  }

  /** Rows of rice and of tea. Each parcel of ground has rows of its own, along the slope. */
  private *fields(x0: number, z0: number): Generator<void> {
    const { land } = this;
    let any = false;
    for (let j = 0; j <= 5 && !any; j++) for (let i = 0; i <= 5 && !any; i++) any = land.cover('field', x0 + i * 25, z0 + j * 25) > 0.4;
    if (!any) return;
    const PARCEL = 41;
    for (let pz = Math.floor((z0 - PARCEL) / PARCEL); pz <= Math.floor((z0 + SQUARE + PARCEL) / PARCEL); pz++) {
      for (let px = Math.floor((x0 - PARCEL) / PARCEL); px <= Math.floor((x0 + SQUARE + PARCEL) / PARCEL); px++) {
        const [mx, mz] = [(px + 0.5) * PARCEL, (pz + 0.5) * PARCEL];
        if (this.fromRoad(mx, mz) > BELT + 24 || land.cover('field', mx, mz) < 0.12) continue;
        const [gx, gz] = [land.height(mx + 9, mz) - land.height(mx - 9, mz), land.height(mx, mz + 9) - land.height(mx, mz - 9)];
        const steep = Math.hypot(gx, gz) / 18;
        // (Nobody hoes a cliff.)
        if (steep > 0.6) continue;
        const tea = Math.hypot((mx + 1215) * 0.9, mz + 110) < 135 || steep > 0.17;
        const turn = steep > 0.02 ? Math.atan2(gx, -gz) : chance(px, pz, 41) > 0.5 ? 0 : Math.PI / 2;
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        const [long, apart] = tea ? [TEA_LONG, 2.35] : [RICE_LONG, 1.75];
        const [nu, nv] = [Math.ceil(PARCEL / long), Math.ceil((PARCEL * 0.72) / apart)];
        for (let v = -nv; v <= nv; v++) {
          for (let u = -nu; u <= nu; u++) {
            const own = chance(px * 64 + u, pz * 64 + v, 43);
            const [cu, cv] = [(u + (tea ? 0.25 * (v & 1) : 0)) * long, v * apart];
            const [x, z] = [mx + cu * c - cv * s, mz + cu * s + cv * c];
            if (x < x0 || x >= x0 + SQUARE || z < z0 || z >= z0 + SQUARE) continue;
            // (A dike's breadth is left between one parcel and the next.)
            if (Math.abs(x - mx) > PARCEL / 2 - 0.7 || Math.abs(z - mz) > PARCEL / 2 - 0.7 || own < 0.04) continue;
            if (land.cover('field', x, z) < 0.5 || this.fromRoad(x, z) > BELT || this.fromHouses(x, z) < 15 || (tea && land.slope(x, z) > 0.7)) continue;
            const [ax, az, bx, bz] = [x - (c * long) / 2, z - (s * long) / 2, x + (c * long) / 2, z + (s * long) / 2];
            if (!this.clear(ax, az, 2.2) || !this.clear(bx, bz, 2.2) || !this.clear(x, z, 2.2)) continue;
            const [ay, y, by] = [land.height(ax, az), land.height(x, z), land.height(bx, bz)];
            if (this.wet(x, z, y) || Math.abs((ay + by) / 2 - y) > 0.5 || !this.open(x, z, y, 1, 4)) continue;
            // (On the banks between the steps nothing is planted.)
            if (!tea && Math.abs(land.height(x - s * 1.2, z + c * 1.2) - land.height(x + s * 1.2, z - c * 1.2)) > 0.85) continue;
            this.span(tea ? TEA : RICE, long, ax, ay - 0.1, az, bx, by - 0.1, bz, 0.85 + 0.3 * own);
          }
        }
        yield;
      }
    }
  }

  /** What stands beside one piece of road, about six metres of it. */
  private beside(r: number, i: number): void {
    const { land } = this;
    const road = land.roads[r];
    if (road.on[i] || road.on[i + 1]) return;
    const [ax, az, bx, bz] = [road.x[i], road.z[i], road.x[i + 1], road.z[i + 1]];
    const long = Math.hypot(bx - ax, bz - az);
    if (long < 0.5) return;
    // (In the cutting through the snow the road has nothing at its side but snow.)
    if (road.name === CUTTING.road && this.along[r][i] > CUTTING.from && this.along[r][i] < CUTTING.to) return;
    if ((road.city && !this.isCountry(road, i)) || (this.inTown(ax, az) && road.name !== 'The river road')) {
      // Between houses there is room for nothing but this: a pale fence at the foot of the walls, round the outside of a bend that comes blind.
      const bend = this.sharp[r][i];
      // (And only where no wall stands behind it: a wall shows the bend as well as a fence does, and has doors and gates in it.)
      for (const side of [1, -1]) this.fence(r, i, side, 0.5, bend * side < 0 && Math.abs(bend) > 1 / BLIND, 5);
      return;
    }
    const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
    const from = this.along[r][i];
    const [bend, sharp] = [this.bends[r][i], this.sharp[r][i]];
    const half = road.width / 2;
    const cut = road.kind === 'cut';
    const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
    const cover = { wood: land.cover('wood', mx, mz), sand: land.cover('sand', mx, mz), bare: land.cover('bare', mx, mz), dry: land.cover('dry', mx, mz), field: land.cover('field', mx, mz) };
    /** A place so far along this piece and so far past the road's edge, on this side of it: past its shoulder, where it has one. */
    const spot = (t: number, off: number, side: number): [number, number] => {
      const out = half + off + shoulderAt(land, r, from + long * t, side);
      return [ax + (bx - ax) * t - dz * side * out, az + (bz - az) * t + dx * side * out];
    };
    /** The places along the whole road, one every so many metres, that fall in this piece. */
    const stations = (every: number, act: (t: number, k: number) => void) => {
      for (let k = Math.ceil(from / every); k * every < from + long; k++) act((k * every - from) / long, k);
    };
    for (const side of [1, -1]) {
      const dice = (n: number, k = 0) => chance(r * 4096 + i, side * 512 + k, n);
      /** Out of the bend, where it is one: where a car goes that is too fast. */
      const outside = sharp * side < 0;

      const [ix, iz] = spot(0.5, 15, side);
      const walled = this.inWalls(ix, iz);

      // Grass at the very edge, thick in one place and thin in the next; and the season's high grass where that grows.
      const lush = (1 - 0.88 * clamp(cover.sand + cover.bare)) * (cut ? 0.5 : 1) * (walled ? 0.7 : 1) * (0.55 + 0.9 * noise(mx / 21, mz / 21, side));
      const tufts = Math.round(long * 2.7 * this.thick * lush);
      for (let k = 0; k < tufts; k++) {
        const [x, z] = spot((k + dice(51, k)) / tufts, 1.5 + 4.4 * dice(52, k) ** 2.2, side);
        if (!this.clear(x, z, 1.4)) continue;
        const y = land.height(x, z);
        if (this.wet(x, z, y, 0.2)) continue;
        const size = 0.7 + 0.5 * dice(53, k);
        if (cover.dry > 0.25 && dice(54, k) < 0.5) this.put(PLUME, x, y - 0.05, z, k * 2.1, 0.75, 0.6 + 0.35 * dice(55, k));
        else this.put(TUFT, x, y - 0.04, z, dice(56, k) * 6, size, size * (cover.field > 0.4 ? 0.7 : 1));
      }
      // Low bushes, more of them where there is a wood behind them; stones among them.
      const bushy = 0.2 + 0.75 * cover.wood - 0.6 * clamp(cover.sand + cover.bare) - 0.25 * cover.field;
      for (let k = 0; k < 2; k++) {
        if (dice(61, k) < bushy) {
          const [x, z] = spot(dice(62, k), 2.3 + 4 * dice(63, k), side);
          const y = land.height(x, z);
          const size = 0.6 + 0.75 * dice(64, k);
          if (this.clear(x, z, 1.6 + size * 0.6) && this.fromHouses(x, z) > 14 && !this.lakeside(x, z) && !this.wet(x, z, y) && this.open(x, z, y, size)) this.put(BUSH, x, y - 0.08, z, dice(65, k) * 6, size * 1.1, size);
        }
        if (dice(66, k) < 0.16 + 0.5 * cover.bare) {
          const [x, z] = spot(dice(67, k), 1.6 + 2.4 * dice(68, k), side);
          const y = land.height(x, z);
          const size = 0.16 + 0.36 * dice(69, k) ** 2;
          if (this.clear(x, z, 1.5 + size) && !this.wet(x, z, y, 0)) this.put(STONE, x, y - 0.04, z, dice(70, k) * 6, size, size);
        }
      }
      if (cut) continue;

      // Fences: on the outside of whatever has to be braked for, and where the land falls away from the road.
      const [ox, oz] = spot(0.5, 10, side);
      const falls = road.y[i] - land.height(ox, oz);
      // (Only as far as a shoulder has its whole width: where a slide comes out of the bend it is open, for there the fence would come back to the road across its way.)
      const shoulder = shoulderAt(land, r, from + long / 2, side);
      const fenced = shoulder > 0.05 ? shoulder > 0.98 * SHOULDER : (outside && Math.abs(sharp) > 1 / 135) || (falls > 3.2 && !(sharp * side > 1 / 60));
      this.fence(r, i, side, 1.75, fenced);
      if (shoulder > 0.98 * SHOULDER)
        stations(TELLS.every, (t) => {
          const [x, z] = spot(t, 1.75, side);
          const y = land.height(x, z);
          if (this.clear(x, z, 1.6) && !this.wet(x, z, y, 0) && !this.taken(x, z, 0.2)) this.put(POST, x, y, z, 0, TELLS.wide, TELLS.high);
        });
      if (!fenced && shoulder <= 0.05 && !this.ending(r, i, side)) {
        // Stakes: close together along an open bend, and a slow beat along what is straight.
        const wide = outside && Math.abs(sharp) > 1 / 520;
        const snowed = SNOWED.has(road.name);
        const every = wide ? 8 : snowed ? 16 : 24;
        if (wide || snowed || (cover.wood < 0.5 && !walled)) {
          stations(every, (t, k) => {
            if (!wide && !snowed && k % 2 === (side > 0 ? 0 : 1)) return;
            const [x, z] = spot(t, 1.75, side);
            const y = land.height(x, z);
            if (this.clear(x, z, 1.6) && !this.wet(x, z, y, 0) && this.open(x, z, y, 0.4, 0) && !this.taken(x, z, 0.2)) this.put(POST, x, y, z, 0, snowed ? 1.15 : 1, snowed ? 1.9 : 1);
          });
        }
      }
      if (side > 0)
        stations(240, (t, k) => {
          const [x, z] = spot(t, 2.6, side);
          const y = land.height(x, z);
          if (this.clear(x, z, 2) && !this.wet(x, z, y) && this.open(x, z, y, 1)) this.put(MILE, x, y, z, Math.atan2(dz, dx) + 0.1 * chance(r, k, 3), 1, 1);
        });

      // Avenues: a tree every so far, those of one side between those of the other.
      // The vault: two rows of old maples opposite each other, so close that their crowns meet over the road.
      const vaulted = road.name === VAULT.road && from > VAULT.from && from < VAULT.to;
      if (vaulted)
        stations(VAULT.every, (t, k) => {
          const own = chance(r, k, side + 83);
          const [x, z] = spot(t, VAULT.past + 0.7 * own, side);
          const y = land.height(x, z);
          if (!this.clear(x, z, 1) || this.wet(x, z, y)) return;
          const size = 0.92 + 0.16 * own;
          this.put(MAPLE, x, y - 0.12, z, own * 6.283, VAULT.wide * size, VAULT.high * size, 1);
          this.posts.push({ x, z, radius: TRUNK[MAPLE] * VAULT.wide });
        });
      const avenue = vaulted ? undefined : AVENUES[road.name];
      if (avenue && (!avenue.one || avenue.one === side) && Math.abs(bend) < 1 / 110) {
        stations(avenue.every / 2, (t, k) => {
          if (!avenue.one && (k & 1) === (side > 0 ? 1 : 0)) return;
          if (avenue.one && k & 1) return;
          const own = chance(r, k, side + 81);
          if (own < 0.1) return;
          const kind = this.avenueKind(avenue.kinds, k, mx);
          const [x, z] = spot(t, 5 + 0.9 * own, side);
          const y = land.height(x, z);
          const size = Math.min(this.sizeOf(kind, x, z, y, 0.35 + 0.4 * own), this.under(x, z, y) / TREE_SIZE[kind].high);
          if (size < 0.45) return;
          if (!this.clear(x, z, 3.4) || runsOut(land, x, z) || this.wet(x, z, y) || this.fromHouses(x, z) < 15 || this.inTown(x, z) || !this.open(x, z, y, TREE_SIZE[kind].high * size, 1, true)) return;
          if (land.cover('sand', x, z) > 0.7 || land.cover('bare', x, z) > 0.5) return;
          this.tree(kind, x, z, y, own, size);
        });
      }
    }
  }
  /** Whether another road ends across from this piece of a road, on this side of it. */
  private ending(r: number, i: number, side: number): boolean {
    const along = this.along[r];
    const mid = (along[i] + along[i + 1]) / 2;
    const all = this.land.roads[r].round ? along[along.length - 1] : Infinity;
    return !!this.ends.get(r)?.some((end) => {
      const off = Math.abs(end.along - mid);
      return end.side === side && Math.min(off, all - off) < ACROSS;
    });
  }
  /** The lengths of fence that begin beside this piece of road, so far past its edge: where it is `wanted`, and across the end of another road. That one is as high as a man, and is not needed where a house stands there to say the same. `alone`: nor is any other, where something built stands within so many metres. */
  private fence(r: number, i: number, side: number, past: number, wanted: boolean, alone = 0): void {
    const { land } = this;
    const ending = this.ending(r, i, side);
    if (!wanted && !ending) return;
    const [from, to, off] = [this.along[r][i], this.along[r][i + 1], land.roads[r].width / 2 + past];
    for (let at = Math.ceil(from / FENCE_LONG) * FENCE_LONG; at < to; at += FENCE_LONG) {
      const [x, z] = this.further(r, i, at, off, side);
      const [q, s] = this.further(r, i, at + FENCE_LONG, off, side);
      if (!this.clear(x, z, past - 0.15) || !this.clear(q, s, past - 0.15) || this.taken(x, z, 0.05) || this.taken(q, s, 0.05)) continue;
      const across = ending && !this.taken(x, z, 5);
      if (!across && (!wanted || (alone && (this.taken(x, z, alone) || this.taken(q, s, alone))))) continue;
      const [y, h] = [land.height(x, z), land.height(q, s)];
      if (this.wet(x, z, y, 0) || !this.open(x, z, y, 0.4, 0)) continue;
      this.span(FENCE, FENCE_LONG, x, y, z, q, h, s, across ? 1.6 : 1);
      // (Its poles are too thin to be seen from where the brakes have to go on. The heads of these are not.)
      if (across) this.put(POST, x, y, z, 0, 3, 2.3);
    }
  }
  /** A tall stake at each corner where a road leaves a fast one. */
  private mouths(sx: number, sz: number): void {
    const those = this.corners.get(sx * 64 + sz) ?? [];
    for (let k = 0; k < those.length; k += 2) {
      const [x, z] = [those[k], those[k + 1]];
      const y = this.land.height(x, z);
      if (this.clear(x, z, 1.2) && !this.wet(x, z, y, 0) && !this.taken(x, z, 0.2)) this.put(POST, x, y, z, 0, 3, 3.3);
    }
  }
  private avenueKind(kinds: number[], k: number, x: number): number {
    // (By the shore it is all pines.)
    return x > 780 ? PINE : kinds[Math.floor(k / 2) % kinds.length];
  }
  /** The place beside a road that is `at` metres along it. */
  private further(r: number, i: number, at: number, off: number, side: number): [number, number] {
    const road = this.land.roads[r];
    const along = this.along[r];
    const last = road.x.length - 1;
    if (at > along[last]) (at = road.round ? at - along[last] : along[last]), (i = road.round ? 0 : i);
    while (i < last - 1 && along[i + 1] < at) i++;
    const long = along[i + 1] - along[i] || 1;
    const t = (at - along[i]) / long;
    const [dx, dz] = [(road.x[i + 1] - road.x[i]) / long, (road.z[i + 1] - road.z[i]) / long];
    const out = off + shoulderAt(this.land, r, at, side);
    return [road.x[i] + dx * t * long - dz * side * out, road.z[i] + dz * t * long + dx * side * out];
  }

  /** In the city, where no house can stand: along the canal and round the castle's outer moat. */
  private banks(x0: number, z0: number): void {
    if (x0 > 1000 || x0 < -480 || z0 > -480 || z0 < -1480) return;
    const plant = (kind: number, x: number, z: number, own: number) => {
      if (x < x0 || x >= x0 + SQUARE || z < z0 || z >= z0 + SQUARE || own < 0.1) return;
      const y = this.land.height(x, z);
      if (!this.clear(x, z, 1.9) || this.wet(x, z, y, 0.3) || !this.inWalls(x, z) || !this.open(x, z, y, 1)) return;
      // (Where another street comes in, the corner houses stand at the bank.)
      const corner = this.land.roadAt(x, z, ROAD_REACH, (road) => road.name !== 'Outer moat street' && road.name !== 'Willow Boulevard');
      if (corner && corner.far - corner.road.width / 2 < 14) return;
      this.tree(kind, x, z, y, own, 0.72 + 0.22 * own);
    };
    const canal = this.land.rivers[2];
    let along = 0;
    let next = 0;
    for (let i = 0; i + 1 < canal.x.length; i++) {
      const [dx, dz] = [canal.x[i + 1] - canal.x[i], canal.z[i + 1] - canal.z[i]];
      const long = Math.hypot(dx, dz) || 1;
      for (; next < along + long; next += 7) {
        const k = Math.round(next / 7);
        const t = (next - along) / long;
        const side = k & 1 ? 1 : -1;
        const off = side * (canal.width / 2 + 1.4);
        plant((k >> 1) % 3 ? WILLOW : CHERRY, canal.x[i] + dx * t - (dz / long) * off, canal.z[i] + dz * t + (dx / long) * off, chance(k, 3, 91));
      }
      along += long;
    }
    for (let k = 0; k < 130; k++) {
      const a = (k / 130) * Math.PI * 2;
      plant(k % 5 === 4 ? PINE : CHERRY, KEEP.x + Math.cos(a) * 310.4, KEEP.z + Math.sin(a) * 310.4, chance(k, 5, 92));
      if (k % 2) plant(PINE, KEEP.x + Math.cos(a) * 264, KEEP.z + Math.sin(a) * 264, chance(k, 7, 93));
    }
  }

  /** The lists as they are kept: patch by patch. */
  private sorted(x0: number, z0: number): Stood {
    const things: Stood['things'] = [];
    const from: Stood['from'] = [];
    const cells = PATCHES * PATCHES;
    for (const list of this.lists) {
      const many = list.length / STRIDE;
      if (!many) {
        things.push(null);
        from.push(null);
        continue;
      }
      const start = new Uint16Array(cells + 1);
      const patch = (k: number) => Math.min(PATCHES - 1, Math.max(0, Math.floor(((list[k * STRIDE + 2] - z0) / SQUARE) * PATCHES))) * PATCHES + Math.min(PATCHES - 1, Math.max(0, Math.floor(((list[k * STRIDE] - x0) / SQUARE) * PATCHES)));
      for (let k = 0; k < many; k++) start[patch(k) + 1]++;
      for (let c = 0; c < cells; c++) start[c + 1] += start[c];
      const fill = start.slice();
      const out = new Float32Array(list.length);
      for (let k = 0; k < many; k++) {
        const o = fill[patch(k)]++ * STRIDE;
        for (let q = 0; q < STRIDE; q++) out[o + q] = list[k * STRIDE + q];
      }
      things.push(out);
      from.push(start);
    }
    return { things, from, posts: this.posts };
  }
}


/** Whether a place is inside a ring of points. */
function inRing(rx: ArrayLike<number>, rz: ArrayLike<number>, x: number, z: number): boolean {
  let is = false;
  for (let i = 0, j = rx.length - 1; i < rx.length; j = i++) if (rz[i] > z !== rz[j] > z && x < ((rx[j] - rx[i]) * (z - rz[i])) / (rz[j] - rz[i]) + rx[i]) is = !is;
  return is;
}
