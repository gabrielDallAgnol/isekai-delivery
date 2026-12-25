import * as THREE from 'three';
import type { Steps } from '../steps';
import type { TownBuilder } from '../town/builder';
import type { Circle } from '../town/props';
import type { DressAsks, DressItem } from './dressing';
import type { Lot } from './housesPlan';
import { VALLEY_JOBS } from './jobsList';
import { doorAt, HAND_OVER } from './jobsPlace';
import { landmarkSites, type Site } from './landmarksSites';
import { ON_BRIDGE, type ValleyRoad } from './valleyLand';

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
  /** How high it stands, in the world, if that is not on the ground: a boat on the water. */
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

/** The ground of the stretch: only the lots in it are kept. */
const STRETCH = { x0: -480, x1: 480, z0: -860, z1: 180 };
const BOX = 16;
/** The least there is between a thing and a house: a cat's way. */
const CLEAR = 0.25;
/** The most the ground may rise and fall under one thing. */
const UNEVEN = 0.45;

export class StreetGround {
  readonly items: DressItem[] = [];
  /** The ground that is stood on by now. */
  private stood: Circle[] = [];
  private boxes = new Map<number, Lot[]>();
  private sites: Site[] = [];
  /** The bridges of the stretch, a point every few metres: only near one is it asked whether a place is on its deck. */
  private decks: Array<[x: number, z: number, reach: number]> = [];
  /** Where a load is taken up or handed over: the car has to be able to stand there. */
  private stops: Array<{ x: number; z: number }> = [];

  constructor(readonly asks: DressAsks) {}
  /** Learn what is there already, before the first thing stands. */
  *begin(): Steps<void> {
    const { asks } = this;
    const kept: Lot[] = [];
    for (const lot of asks.lots) {
      if (lot.x[0] < STRETCH.x0 || lot.x[0] > STRETCH.x1 || lot.z[0] < STRETCH.z0 || lot.z[0] > STRETCH.z1) continue;
      kept.push(lot);
      for (let i = Math.floor(Math.min(...lot.x) / BOX); i <= Math.floor(Math.max(...lot.x) / BOX); i++)
        for (let j = Math.floor(Math.min(...lot.z) / BOX); j <= Math.floor(Math.max(...lot.z) / BOX); j++) {
          const key = i * 8192 + j;
          (this.boxes.get(key) ?? this.boxes.set(key, []).get(key)!).push(lot);
        }
    }
    yield;
    this.sites = landmarkSites(asks.land).filter((s) => s.x > STRETCH.x0 && s.x < STRETCH.x1 && s.z > STRETCH.z0 && s.z < STRETCH.z1);
    yield;
    for (const road of asks.land.roads)
      for (let i = 0; i < road.x.length; i++) if (road.on[i] === ON_BRIDGE && Math.abs(road.x[i]) < STRETCH.x1 && road.z[i] > STRETCH.z0 && road.z[i] < STRETCH.z1) this.decks.push([road.x[i], road.z[i], road.width / 2 + 8]);
    for (const door of VALLEY_JOBS.flatMap((job) => [job.from, job.to])) {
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

  /** Whether a circle of ground is nobody's: no house's, no landmark's, no bridge's, no short cut's, and no place where a car has to stop. */
  free(x: number, z: number, radius: number): boolean {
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
      const [c, s, dx, dz] = [Math.cos(site.turn), Math.sin(site.turn), x - site.x, z - site.z];
      if (Math.abs(dx * c - dz * s) < site.halfW + least && Math.abs(dx * s + dz * c) < site.halfD + least) return false;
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

  /**
   * Stand a piece: one item, of one thing or several. Each thing stands on its own ground, as high as the lowest of
   * its feet; one whose ground is taken, or too uneven, is left out. Whether anything of it stands.
   */
  stand(x: number, z: number, turn: number, things: Stood[]): boolean {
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
        if (Math.max(...highs) - y > UNEVEN || !feet.every((foot) => this.free(foot.x, foot.z, foot.radius))) continue;
      }
      put.push({ thing, at: new THREE.Matrix4().makeRotationY(all).setPosition(px, y, pz), feet });
    }
    if (!put.length) return false;
    for (const { feet } of put) this.stood.push(...feet);
    this.items.push({
      x,
      z,
      weighs: put.reduce((sum, { thing }) => sum + thing.weighs, 0),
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
    return this.asks.land.roads.find((road) => road.name === name)!;
  }

  /** Where a road that runs from side to side of the map (`x`) or up and down it (`z`) is at so many metres east or south: heading that way. */
  on(road: ValleyRoad, axis: 'x' | 'z', at: number): OnWay | null {
    const along = road[axis];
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
