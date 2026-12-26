import type { WayKind } from '../map/valley';
import { helped } from './helper';
import { Pace } from './pace';
import { atOnce, paced, type Work } from './paceWork';

/**
 * The whole valley's land as the game has it: read from public/land/valley.json, which scripts/bake_valley.mjs makes
 * from the plan. Nothing is worked out here but what is asked of it: how high the ground is, what road is near, what
 * grows there. Everything in src/valley/ reads this one object. No three.js here.
 */

/** What a road's point stands on. */
export const ON_LAND = 0;
export const ON_BRIDGE = 1;
export const IN_WATER = 2;

export interface ValleyRoad {
  name: string;
  kind: WayKind;
  /** Metres, edge to edge. */
  width: number;
  /** Houses stand along it. */
  city: boolean;
  /** Its last point is its first. */
  round: boolean;
  /** It is one of the old town's own streets. */
  today: boolean;
  /** Its middle line, a point about every six metres, and the road's height there. */
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  on: Uint8Array;
}
export interface ValleyRiver {
  width: number;
  x: Float32Array;
  z: Float32Array;
  /** The water's level at each point. */
  level: Float32Array;
}
export type CoverName = 'wood' | 'sand' | 'bare' | 'dry' | 'field';

/** A place on a road: which, how far from its middle line, which piece of it and how far along that piece (0 to 1), the road's height there, and which way it runs. */
export interface RoadAt {
  road: ValleyRoad;
  index: number;
  far: number;
  i: number;
  t: number;
  y: number;
  dx: number;
  dz: number;
}

const BOX = 24;
/** Over how many metres a deck comes to the height of what it lies against, at its end and at its side. */
const BLEND_END = 2;
const BLEND_SIDE = 0.8;
/** The most it comes down for that: under the rest of a bridge there is only air. */
const BLEND_MOST = 0.09;
/** The widest search `roadAt` can make: the longest distance from a road's middle line. */
export const ROAD_REACH = 40;

export class ValleyLand {
  /** The deck of each bridge stands this far either side of its road's own edge. */
  static readonly RAIL = 0.6;
  readonly x1: number;
  readonly z1: number;

  constructor(
    readonly x0: number,
    readonly z0: number,
    readonly step: number,
    /** Heights along a side. */
    readonly count: number,
    readonly heights: Float32Array,
    private coverCount: number,
    private coverStep: number,
    private covers: Record<CoverName, Uint8Array>,
    readonly roads: ValleyRoad[],
    readonly rivers: ValleyRiver[],
    readonly lakeRing: { x: Float32Array; z: Float32Array },
    /** Levels of the sea, the lake and the moats. */
    readonly sea: number,
    readonly lake: number,
    readonly moat: number,
    /** The pieces of `roads` by the square of ground they are near, as `roadsNear` finds them. */
    private near: Map<number, ArrayLike<number>>
  ) {
    this.x1 = x0 + (count - 1) * step;
    this.z1 = z0 + (count - 1) * step;
  }

  /** All of it as plain lists of numbers, for sending it from a helper to the page (helper.ts). The lists are the land's own, and not copies. */
  *asSent(): Work<LandSent> {
    const { x0, z0, step, count, heights, coverCount, coverStep, covers, roads, rivers, lakeRing, sea, lake, moat, near } = this;
    let long = 0;
    for (const those of near.values()) long += those.length;
    const squares = new Int32Array(near.size * 2);
    const pieces = new Uint16Array(long);
    let [k, to] = [0, 0];
    for (const [key, those] of near) {
      pieces.set(those, to);
      squares[k++] = key;
      squares[k++] = to += those.length;
    }
    yield;
    return { x0, z0, step, count, heights, coverCount, coverStep, covers, roads, rivers, lakeRing, sea, lake, moat, squares, pieces };
  }
  /** And the land out of what was sent. */
  static *sent(l: LandSent): Work<ValleyLand> {
    const near = new Map<number, ArrayLike<number>>();
    for (let k = 0, from = 0; k < l.squares.length; k += 2) {
      near.set(l.squares[k], l.pieces.subarray(from, (from = l.squares[k + 1])));
      if (k % 2048 === 2046) yield;
    }
    return new ValleyLand(l.x0, l.z0, l.step, l.count, l.heights, l.coverCount, l.coverStep, l.covers, l.roads, l.rivers, l.lakeRing, l.sea, l.lake, l.moat, near);
  }

  /** How high the land is, off the same triangles that are drawn close by: each square is two, split from its +x corner to its +z corner. */
  height = (x: number, z: number): number => {
    const n = this.count;
    const gx = Math.min(n - 1.0001, Math.max(0, (x - this.x0) / this.step));
    const gz = Math.min(n - 1.0001, Math.max(0, (z - this.z0) / this.step));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const u = gx - ix;
    const v = gz - iz;
    const k = iz * n + ix;
    const h = this.heights;
    const b = h[k + 1];
    const c = h[k + n];
    if (u + v <= 1) return h[k] + (b - h[k]) * u + (c - h[k]) * v;
    const d = h[k + n + 1];
    return d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };

  /** How steep the land is, metres up for each along. */
  slope(x: number, z: number, over = 4): number {
    return Math.hypot(this.height(x + over, z) - this.height(x - over, z), this.height(x, z + over) - this.height(x, z - over)) / (2 * over);
  }

  /** How much of a kind of ground there is at a place, 0 to 1. */
  cover(name: CoverName, x: number, z: number): number {
    const n = this.coverCount;
    const gx = Math.min(n - 1.001, Math.max(0, (x - this.x0) / this.coverStep));
    const gz = Math.min(n - 1.001, Math.max(0, (z - this.z0) / this.coverStep));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const [u, v, k, c] = [gx - ix, gz - iz, iz * n + ix, this.covers[name]];
    return ((c[k] * (1 - u) + c[k + 1] * u) * (1 - v) + (c[k + n] * (1 - u) + c[k + n + 1] * u) * v) / 255;
  }
  /** The same as a whole grid (`count` a side, `step` metres apart, from x0, z0; 0 to 255), for making pictures of it. */
  coverGrid(name: CoverName): { count: number; step: number; share: Uint8Array } {
    return { count: this.coverCount, step: this.coverStep, share: this.covers[name] };
  }

  /**
   * The road whose EDGE is nearest to a place (so a wide road wins over a lane at the same distance), if its middle
   * line is within `reach` of it, ROAD_REACH at most. `only` leaves out the roads it says no to.
   */
  roadAt(x: number, z: number, reach = ROAD_REACH, only?: (road: ValleyRoad, i: number) => boolean): RoadAt | null {
    const those = this.near.get(Math.floor(x / BOX) * 8192 + Math.floor(z / BOX));
    if (!those) return null;
    // (Asked many thousand times a second by whatever plants and builds: nothing is made until the end.)
    let least = Infinity;
    let best = -1;
    let piece = 0;
    let along = 0;
    for (let k = 0; k < those.length; k += 2) {
      const i = those[k + 1];
      const road = this.roads[those[k]];
      if (only && !only(road, i)) continue;
      const ax = road.x[i];
      const az = road.z[i];
      const bx = road.x[i + 1] - ax;
      const bz = road.z[i + 1] - az;
      const t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
      const offX = x - ax - bx * t;
      const offZ = z - az - bz * t;
      const far = Math.sqrt(offX * offX + offZ * offZ);
      if (far > reach || far - road.width / 2 >= least) continue;
      least = far - road.width / 2;
      best = those[k];
      piece = i;
      along = t;
    }
    if (best < 0) return null;
    const road = this.roads[best];
    const [i, t] = [piece, along];
    const [bx, bz] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(bx, bz) || 1;
    return { road, index: best, far: least + road.width / 2, i, t, y: road.y[i] + (road.y[i + 1] - road.y[i]) * t, dx: bx / long, dz: bz / long };
  }

  /** The bridge deck over or under a place, if there is one: its height. */
  deck(x: number, z: number): number | null {
    const at = this.roadAt(x, z, 14, (road, i) => road.on[i] === ON_BRIDGE || road.on[i + 1] === ON_BRIDGE);
    if (!at || at.far > at.road.width / 2 + ValleyLand.RAIL) return null;
    // (It ends square across the road, where the bridge does, and not in a half circle beyond.)
    const { road, i, t } = at;
    return (t === 0 && !this.decked(road, i - 1)) || (t === 1 && !this.decked(road, i + 1)) ? null : at.y;
  }

  /**
   * What a car at this height drives on: the land, or the deck of a bridge if the car is not under it.
   *
   * The land is kept a few centimetres under the end of every deck, and two decks that meet are not quite of one height.
   * The planks may show such an edge, but a wheel must not fall down it: near its end and its sides a deck comes to the
   * height of what it lies against, so that there is no step anywhere.
   */
  ground(x: number, z: number, from: number): number {
    const land = this.height(x, z);
    const those = this.near.get(Math.floor(x / BOX) * 8192 + Math.floor(z / BOX));
    if (!those) return land;
    let on = land;
    // (The pieces of one road follow one another: of each road only the piece that is nearest has a say.)
    for (let k = 0; k < those.length; ) {
      const r = those[k];
      const road = this.roads[r];
      const half = road.width / 2 + ValleyLand.RAIL;
      let [far, i, t] = [half, -1, 0];
      for (; k < those.length && those[k] === r; k += 2) {
        const j = those[k + 1];
        if (road.on[j] !== ON_BRIDGE && road.on[j + 1] !== ON_BRIDGE) continue;
        const [bx, bz] = [road.x[j + 1] - road.x[j], road.z[j + 1] - road.z[j]];
        const u = Math.min(1, Math.max(0, ((x - road.x[j]) * bx + (z - road.z[j]) * bz) / (bx * bx + bz * bz || 1)));
        const d = Math.hypot(x - road.x[j] - bx * u, z - road.z[j] - bz * u);
        if (d < far) (far = d), (i = j), (t = u);
      }
      if (i < 0) continue;
      const long = Math.hypot(road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]);
      const end = Math.min(this.decked(road, i - 1) ? BLEND_END : t * long, this.decked(road, i + 1) ? BLEND_END : (1 - t) * long);
      if (end <= 0) continue;
      const deck = road.y[i] + (road.y[i + 1] - road.y[i]) * t;
      if (deck <= land - 0.6 || from <= deck - 0.9) continue;
      const share = Math.min(1, end / Math.min(BLEND_END, long), (half - far) / BLEND_SIDE);
      const here = deck - Math.min(BLEND_MOST, deck - on) * (1 - share);
      // (Over the land the deck counts even where a clod stands higher; of two decks the upper one.)
      on = on === land ? here : Math.max(on, here);
    }
    return on;
  }
  /** Whether this piece of a road is a deck: on a round road the piece before the first is the last. */
  private decked(road: ValleyRoad, k: number): boolean {
    const last = road.x.length - 1;
    const i = road.round ? (k + last) % last : k;
    return i >= 0 && i < last && (road.on[i] === ON_BRIDGE || road.on[i + 1] === ON_BRIDGE);
  }
}

/** The land as it is sent from one worker to another: what ValleyLand is made of. */
export interface LandSent {
  x0: number;
  z0: number;
  step: number;
  count: number;
  heights: Float32Array;
  coverCount: number;
  coverStep: number;
  covers: Record<CoverName, Uint8Array>;
  roads: ValleyRoad[];
  rivers: ValleyRiver[];
  lakeRing: { x: Float32Array; z: Float32Array };
  sea: number;
  lake: number;
  moat: number;
  /** The squares of ground that have a road near them: the square's number, and where its pieces end in `pieces`. */
  squares: Int32Array;
  pieces: Uint16Array;
}

/** Pieces of road by the square of ground they are near: [road, piece, road, piece, ...]. */
function* roadsNear(roads: ValleyRoad[]): Work<Map<number, number[]>> {
  const near = new Map<number, number[]>();
  for (const [r, road] of roads.entries())
    for (let i = 0; i + 1 < road.x.length; i++) {
      const [ax, az, bx, bz] = [road.x[i], road.z[i], road.x[i + 1], road.z[i + 1]];
      for (let gx = Math.floor((Math.min(ax, bx) - ROAD_REACH) / BOX); gx <= Math.floor((Math.max(ax, bx) + ROAD_REACH) / BOX); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - ROAD_REACH) / BOX); gz <= Math.floor((Math.max(az, bz) + ROAD_REACH) / BOX); gz++) {
          const key = gx * 8192 + gz;
          const those = near.get(key);
          if (those) those.push(r, i);
          else near.set(key, [r, i]);
        }
      if (i % 64 === 63) yield;
    }
  return near;
}

interface Head {
  x0: number;
  z0: number;
  step: number;
  count: number;
  base: number;
  unit: number;
  cover: { count: number; step: number; names: CoverName[] };
  sea: number;
  lake: number;
  moat: number;
  roads: Array<{ name: string; kind: WayKind; width: number; city: boolean; round: boolean; today: boolean; x: number[]; y: number[]; z: number[]; on: string }>;
  rivers: Array<{ width: number; x: number[]; z: number[]; level: number[] }>;
  lakeRing: { x: number[]; z: number[] };
}

/** A list written as steps from one to the next, in small units. */
function run(steps: number[], unit: number): Float32Array {
  const out = new Float32Array(steps.length);
  let at = 0;
  for (let i = 0; i < steps.length; i++) out[i] = (at += steps[i]) * unit;
  return out;
}

/** The land from its file, unpacked. For scripts: all at once. */
export const readValleyLand = (bytes: Uint8Array): ValleyLand => atOnce(reading(bytes));

function* reading(bytes: Uint8Array): Work<ValleyLand> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const words = view.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + words))) as Head;
  const n = head.count;
  const low = bytes.subarray(4 + words, 4 + words + n * n);
  const high = bytes.subarray(4 + words + n * n, 4 + words + 2 * n * n);
  yield;
  const units = new Uint16Array(n * n);
  const heights = new Float32Array(n * n);
  const row = (j: number) => {
    for (let i = 0, k = j * n; i < n; i++, k++) {
      const guess = i && j ? units[k - 1] + units[k - n] - units[k - n - 1] : i ? units[k - 1] : j ? units[k - n] : 0;
      const z = low[k] | (high[k] << 8);
      units[k] = guess + ((z >> 1) ^ -(z & 1));
      heights[k] = head.base + units[k] * head.unit;
    }
  };
  for (let j = 0; j < n; j++) {
    row(j);
    if (j % 32 === 31) yield;
  }
  const m = head.cover.count ** 2;
  const from = 4 + words + 2 * n * n;
  const covers = Object.fromEntries(head.cover.names.map((name, k) => [name, bytes.slice(from + k * m, from + (k + 1) * m)])) as Record<CoverName, Uint8Array>;
  yield;
  const roads: ValleyRoad[] = head.roads.map((r) => ({ name: r.name, kind: r.kind, width: r.width, city: r.city, round: r.round, today: r.today, x: run(r.x, 0.05), y: run(r.y, 0.01), z: run(r.z, 0.05), on: Uint8Array.from(r.on, Number) }));
  yield;
  const near = yield* roadsNear(roads);
  return new ValleyLand(
    head.x0,
    head.z0,
    head.step,
    n,
    heights,
    head.cover.count,
    head.cover.step,
    covers,
    roads,
    head.rivers.map((r) => ({ width: r.width, x: run(r.x, 0.1), z: run(r.z, 0.1), level: run(r.level, 0.01) })),
    { x: run(head.lakeRing.x, 0.1), z: run(head.lakeRing.z, 0.1) },
    head.sea,
    head.lake,
    head.moat,
    near
  );
}

/** So much of the file is unpacked in one piece, bytes. */
const LUMP = 1 << 14;

/** The land for the page: a helper beside it has read it, or else it is read here. */
export async function loadValleyLand(base: string, pace = new Pace()): Promise<ValleyLand> {
  const sent = await helped('land', pace);
  return sent ? paced(pace, ValleyLand.sent(sent)) : readLand(base, pace);
}
export async function readLand(base: string, pace = new Pace()): Promise<ValleyLand> {
  // (It gives way on the network to what the garage is waiting for.)
  const res = await fetch(`${base}${import.meta.env.VITE_VALLEY_LAND}`, { priority: 'low' });
  if (!res.ok) throw new Error('the land of the valley (land/valley.json) did not arrive');
  const written = await res.text();
  pace.who = 'land';
  pace.fresh();
  const { gz } = JSON.parse(written) as { gz: string };
  if (pace.due) await pace.rest();
  const packed = await paced(pace, unwritten(gz));
  const bytes = await unpacked(packed, pace);
  return paced(pace, reading(bytes));
}

/** The bytes that a text in base 64 stands for. */
function* unwritten(gz: string): Work<Uint8Array<ArrayBuffer>> {
  const packed = new Uint8Array((gz.length / 4) * 3 - (gz.endsWith('==') ? 2 : gz.endsWith('=') ? 1 : 0));
  // (Four letters are three bytes, so it can be cut after any four.)
  for (let from = 0, to = 0; from < gz.length; from += 4 * LUMP) {
    const text = atob(gz.slice(from, from + 4 * LUMP));
    for (let i = 0; i < text.length; i++) packed[to++] = text.charCodeAt(i);
    yield;
  }
  return packed;
}

async function unpacked(packed: Uint8Array<ArrayBuffer>, pace: Pace): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  if (typeof DecompressionStream === 'undefined') {
    // (Phones from before 2023 cannot unpack by themselves.)
    const { Gunzip } = await import('three/examples/jsm/libs/fflate.module.js');
    pace.fresh();
    const open = new Gunzip((part) => parts.push(part));
    for (let at = 0; at < packed.length; at += LUMP) {
      open.push(packed.subarray(at, at + LUMP), at + LUMP >= packed.length);
      if (pace.due) await pace.rest();
    }
  } else {
    let at = 0;
    const lumps = new ReadableStream<Uint8Array<ArrayBuffer>>({
      async pull(to) {
        // (Between two lumps the page does other things. The unpacking of one is a millisecond or so.)
        pace.fresh();
        if (pace.due) await pace.rest();
        if (at < packed.length) to.enqueue(packed.slice(at, (at += LUMP)));
        else to.close();
      },
    });
    const from = lumps.pipeThrough(new DecompressionStream('gzip')).getReader();
    for (let next = await from.read(); !next.done; next = await from.read()) parts.push(next.value);
    pace.fresh();
  }
  const whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let to = 0;
  for (const part of parts) whole.set(part, to), (to += part.length);
  if (pace.due) await pace.rest();
  return whole;
}
