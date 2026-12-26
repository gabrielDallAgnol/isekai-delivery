import * as THREE from 'three';
import type { Steps } from '../steps';
import type { TownBuilder } from '../town/builder';
import type { Circle } from '../town/props';
import { farFrom, type Box } from './districts/district';
import type { DressAsks, DressItem } from './dressing';
import type { Lot } from './housesPlan';
import { VALLEY_JOBS } from './jobsList';
import { doorAt, HAND_OVER } from './jobsPlace';
import { landmarkSites, type Site } from './landmarksSites';
import { shoulderAt, slidesOf, type Slide } from './slides';
import { ON_BRIDGE, type ValleyRoad } from './valleyLand';
import { wetAt } from './water';

/**
 * Standing things on the streets' ground: what is asked before anything is stood somewhere, and how a list of places
 * becomes a list of items (dressing.ts). No shapes here.
 */

/** One thing to stand, in the place of the piece it belongs to. */
export interface Stood {
  make(b: TownBuilder, at: THREE.Matrix4, solid: Circle[]): void;
  /** About how many triangles it comes to, ink counted. */
  weighs: number;
  /** The circles it stands on: [x, z, radius] in its own place. The car is kept out of them until it breaks. */
  feet: number[][];
  /** Where it is in the piece, and how turned (radians). */
  x?: number;
  z?: number;
  turn?: number;
  /** The car drives through it unhindered: a pole, a banner. */
  slight?: boolean;
  /** It puts its own circles down and says itself what in it breaks as one: a fence, a scaffold. Its feet are only asked about. */
  itself?: boolean;
  /** How high it stands, in the world, if that is not on the ground: a boat on the water. (On a landmark: over the landmark's own floor.) */
  y?: number;
}

/** A place on a road: its middle there, the way it runs, and the way to the right of that. */
export interface OnWay {
  x: number;
  z: number;
  dx: number;
  dz: number;
}

/** Turned so that its front looks this way over the ground. */
export const facing = (dx: number, dz: number): number => Math.atan2(dx, dz);

/** What a place along a road is given in: metres east (`x`), metres south (`z`), or metres along the road from where it begins (`s`). */
export type Along = 'x' | 'z' | 's';

/** Houses, landmarks and doors this far outside a district's ground are known to it too, metres: something at its edge may stand beside them. */
const MARGIN = 60;
const BOX = 16;
/** The least there is between a thing and a house: a cat's way. */
const CLEAR = 0.25;
/** The gates that stand across a street of the city, and are read from its other end. */
const GATES = new Set(['ward_gate', 'cloth_gate', 'lantern_gate', 'drum_gate', 'street_gate']);
/** The most the ground may rise and fall under one thing. */
const UNEVEN = 0.45;

export class StreetGround {
  readonly items: DressItem[] = [];
  /** The ground that is stood on by now. */
  private stood: Circle[] = [];
  private boxes = new Map<number, Lot[]>();
  private sites: Site[] = [];
  /** The bridges here, a point every few metres: only near one is it asked whether a place is on its deck. */
  private decks: Array<[x: number, z: number, reach: number]> = [];
  /** Where a load is taken up or handed over: the car has to be able to stand there. */
  private stops: Array<{ x: number; z: number }> = [];
  /** How far along each road its points are, for the roads that were asked about by that. */
  private lengths = new Map<ValleyRoad, Float64Array>();

  /** `ground`: what the district covers (districts/district.ts). */
  constructor(
    readonly asks: DressAsks,
    readonly ground: readonly Box[]
  ) {}
  /** Learn what is there already, before the first thing stands. */
  *begin(): Steps<void> {
    const { asks, ground } = this;
    const near = (x: number, z: number, most = MARGIN) => farFrom(ground, x, z) < most;
    const kept: Lot[] = [];
    for (const [n, lot] of asks.lots.entries()) {
      if (n % 400 === 399) yield;
      if (!near(lot.x[0], lot.z[0])) continue;
      kept.push(lot);
      for (let i = Math.floor(Math.min(...lot.x) / BOX); i <= Math.floor(Math.max(...lot.x) / BOX); i++)
        for (let j = Math.floor(Math.min(...lot.z) / BOX); j <= Math.floor(Math.max(...lot.z) / BOX); j++) {
          const key = i * 8192 + j;
          (this.boxes.get(key) ?? this.boxes.set(key, []).get(key)!).push(lot);
        }
    }
    yield;
    this.sites = landmarkSites(asks.land).filter((s) => near(s.x, s.z, MARGIN + Math.hypot(s.halfW, s.halfD)));
    yield;
    for (const road of asks.land.roads) {
      for (let i = 0; i < road.x.length; i++) if (road.on[i] === ON_BRIDGE && near(road.x[i], road.z[i])) this.decks.push([road.x[i], road.z[i], road.width / 2 + 8]);
      yield;
    }
    for (const door of VALLEY_JOBS.flatMap((job) => [job.from, job.to])) {
      if (!near(door.x, door.z, MARGIN / 2)) continue;
      yield;
      this.stops.push(doorAt(asks.land, kept, door));
    }
  }

  height(x: number, z: number): number {
    return this.asks.land.height(x, z);
  }

  /** The house whose front is first met going from a place in the road this way, and how far off its front is. */
  front(x: number, z: number, wx: number, wz: number, most = 16): { far: number; lot: Lot } | null {
    let best: { far: number; lot: Lot } | null = null;
    for (const lot of this.near(x + wx * 8, z + wz * 8, 8)) {
      const [ex, ez] = [lot.x[1] - lot.x[0], lot.z[1] - lot.z[0]];
      const cross = wx * ez - wz * ex;
      if (Math.abs(cross) < 1e-6) continue;
      const [px, pz] = [lot.x[0] - x, lot.z[0] - z];
      const far = (px * ez - pz * ex) / cross;
      const along = (px * wz - pz * wx) / cross;
      if (along >= 0 && along <= 1 && far > 0 && far < (best?.far ?? most)) best = { far, lot };
    }
    return best;
  }

  /** The houses that may be within so many metres of a place. */
  private near(x: number, z: number, reach: number): Set<Lot> {
    const those = new Set<Lot>();
    for (let i = Math.floor((x - reach) / BOX); i <= Math.floor((x + reach) / BOX); i++) for (let j = Math.floor((z - reach) / BOX); j <= Math.floor((z + reach) / BOX); j++) for (const lot of this.boxes.get(i * 8192 + j) ?? []) those.add(lot);
    return those;
  }

  /** Whether a circle of ground is nobody's: no house's, no landmark's (but the one it belongs to), no bridge's, no short cut's, and no place where a car has to stop. */
  free(x: number, z: number, radius: number, but?: Site): boolean {
    const least = radius + CLEAR;
    for (const lot of this.near(x, z, least)) {
      // (Outside a four-cornered piece of ground is beyond one of its sides.)
      let out = -Infinity;
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) & 3;
        const [ex, ez] = [lot.x[j] - lot.x[i], lot.z[j] - lot.z[i]];
        out = Math.max(out, (ex * (z - lot.z[i]) - ez * (x - lot.x[i])) / (Math.hypot(ex, ez) || 1));
      }
      if (out < least) return false;
    }
    for (const site of this.sites) {
      // (The list of them is made anew whenever it is asked for: the same one is the one of that name in that place.)
      if (but && site.name === but.name && site.x === but.x && site.z === but.z) continue;
      const [c, s, dx, dz] = [Math.cos(site.turn), Math.sin(site.turn), x - site.x, z - site.z];
      if (Math.abs(dx * c - dz * s) < Math.max(site.halfW, site.street ?? 0) + least && Math.abs(dx * s + dz * c) < site.halfD + least) return false;
    }
    // (Nor does anything stand in a short cut, which is hardly wider than the car.)
    const cut = this.asks.land.roadAt(x, z, 4 + radius);
    if (cut?.road.kind === 'cut' && cut.far < cut.road.width / 2 + radius) return false;
    return this.stops.every((stop) => Math.hypot(stop.x - x, stop.z - z) > HAND_OVER + radius) && !(this.decks.some(([bx, bz, reach]) => Math.hypot(bx - x, bz - z) < reach) && this.asks.land.deck(x, z) !== null);
  }

  /** Whether it is nobody's and nothing of the street's stands there either. */
  clear(x: number, z: number, radius: number): boolean {
    return this.stood.every((foot) => Math.hypot(foot.x - x, foot.z - z) > foot.radius + radius) && this.free(x, z, radius);
  }

  /** Whether one of the gates across the city's long streets is within so many metres of a place. */
  gated(x: number, z: number, near: number): boolean {
    return this.sites.some((site) => GATES.has(site.name) && Math.hypot(site.x - x, site.z - z) < near);
  }

  /** Whether a place is on dry land. */
  dry(x: number, z: number): boolean {
    return wetAt(this.asks.land, x, z, this.height(x, z)) === 0;
  }

  /** Whether another road than this one comes within so many metres of a place, its edge that is. */
  meets(road: ValleyRoad, x: number, z: number, near: number): boolean {
    const other = this.asks.land.roadAt(x, z, undefined, (each) => each !== road);
    return other !== null && other.far < other.road.width / 2 + near;
  }

  /**
   * Stand a piece: one item, of one thing or several. Each thing stands on its own ground, as high as the lowest of
   * its feet; one whose ground is taken, or too uneven, is left out. Whether anything of it stands.
   *
   * `inTheWay` says that it is meant to stand in the way of a car, nearer to the road's middle than anything else may (it
   * reaches half across a street, or stands in the middle of a wide one): then it is not told of as a mistake.
   */
  stand(x: number, z: number, turn: number, things: Stood[], inTheWay = false): boolean {
    return this.set(x, z, turn, things, inTheWay);
  }

  /**
   * The same on a landmark, or at its foot: `x` and `z` of each thing are in the landmark's own place, its front toward +z,
   * and `y` is over its floor. A thing with no `y` stands on the ground, and the landmark's own ground counts as free. What
   * is near together is one call: it is seen, built and let go as one.
   */
  adorn(site: Site, things: Stood[]): boolean {
    return this.set(site.x, site.z, site.turn, things.map((thing) => (thing.y === undefined ? thing : { ...thing, y: site.y + thing.y })), false, site);
  }

  /** Something that is made by itself, in the world's own metres: whoever puts it answers for its ground. */
  put(item: DressItem): void {
    this.items.push(item);
  }

  /** A landmark by its name; the second of several that share one is number 1. */
  sight(name: string, nth = 0): Site {
    const site = landmarkSites(this.asks.land).filter((each) => each.name === name)[nth];
    if (!site) throw new Error(`There is no landmark called "${name}"${nth ? ` with number ${nth}` : ''}.`);
    return site;
  }

  private set(x: number, z: number, turn: number, things: Stood[], inTheWay: boolean, site?: Site): boolean {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const put: Array<{ thing: Stood; at: THREE.Matrix4; feet: Circle[] }> = [];
    for (const thing of things) {
      const [ox, oz] = [thing.x ?? 0, thing.z ?? 0];
      const [px, pz, all] = [x + ox * c + oz * s, z - ox * s + oz * c, turn + (thing.turn ?? 0)];
      const [tc, ts] = [Math.cos(all), Math.sin(all)];
      const feet = thing.feet.map(([fx, fz, radius]) => ({ x: px + fx * tc + fz * ts, z: pz - fx * ts + fz * tc, radius }));
      let y = thing.y;
      if (y === undefined) {
        const highs = feet.length ? feet.map((foot) => this.height(foot.x, foot.z)) : [this.height(px, pz)];
        y = Math.min(...highs);
        if (Math.max(...highs) - y > UNEVEN || !feet.every((foot) => this.free(foot.x, foot.z, foot.radius, site))) continue;
      }
      put.push({ thing, at: new THREE.Matrix4().makeRotationY(all).setPosition(px, y, pz), feet });
    }
    if (!put.length) return false;
    for (const { feet } of put) this.stood.push(...feet);
    // (A landmark may be two hundred metres wide: what stands on it is where it is, and not in its middle.)
    const place = site ? put.reduce((sum, { at }) => ({ x: sum.x + at.elements[12] / put.length, z: sum.z + at.elements[14] / put.length }), { x: 0, z: 0 }) : { x, z };
    this.items.push({
      ...place,
      weighs: put.reduce((sum, { thing }) => sum + thing.weighs, 0),
      inTheWay,
      build(b, solid) {
        for (const { thing, at, feet } of put) {
          if (thing.itself) {
            thing.make(b, at, solid);
            continue;
          }
          b.things.one(
            () => {
              thing.make(b, at, solid);
              if (!thing.slight) solid.push(...feet.map((foot) => ({ ...foot })));
            },
            { at, radius: feet[0]?.radius ?? 0, claims: solid, slight: thing.slight }
          );
        }
      },
    });
    return true;
  }

  road(name: string): ValleyRoad {
    const road = this.asks.land.roads.find((each) => each.name === name);
    if (!road) throw new Error(`There is no road called "${name}".`);
    return road;
  }

  /** How long a road is, metres. */
  long(road: ValleyRoad): number {
    return this.lengthsOf(road).at(-1)!;
  }

  private lengthsOf(road: ValleyRoad): Float64Array {
    let far = this.lengths.get(road);
    if (!far) {
      this.lengths.set(road, (far = new Float64Array(road.x.length)));
      for (let i = 1; i < far.length; i++) far[i] = far[i - 1] + Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]);
    }
    return far;
  }

  /** The bends of a road that have room for a slide (slides.ts). */
  slides(road: ValleyRoad): Slide[] {
    return slidesOf(this.asks.land).filter((slide) => this.asks.land.roads[slide.road] === road);
  }
  /** How far out the ground is rolled firm beside a road, so many metres along it, on this side (1 its right): nothing stands on that. */
  shoulder(road: ValleyRoad, at: number, side: number): number {
    return shoulderAt(this.asks.land, this.asks.land.roads.indexOf(road), at, side);
  }

  /**
   * Where a road is at so many metres east or south, heading that way: for one that runs from side to side of the map (`x`)
   * or up and down it (`z`). Or so many metres along it (`s`), heading for its end: for one that bends. Nothing on a bridge.
   */
  on(road: ValleyRoad, axis: Along, at: number): OnWay | null {
    const along = axis === 's' ? this.lengthsOf(road) : road[axis];
    for (let i = 0; i + 1 < along.length; i++) {
      const [a, b] = [along[i], along[i + 1]];
      if (a === b || at < Math.min(a, b) || at > Math.max(a, b)) continue;
      if (road.on[i] === ON_BRIDGE || road.on[i + 1] === ON_BRIDGE) return null;
      const t = (at - a) / (b - a);
      const [ex, ez] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
      const long = Math.hypot(ex, ez) * Math.sign(b - a);
      return { x: road.x[i] + ex * t, z: road.z[i] + ez * t, dx: ex / long, dz: ez / long };
    }
    return null;
  }
}
