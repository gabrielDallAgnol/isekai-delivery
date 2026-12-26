import * as THREE from 'three';
import type { TownBuilder } from '../town/builder';
import { barrel, bench, crates, DYES, firewood, ladder, MADDER, PERSIMMON, pottedPine, within, type Circle } from '../town/props';
import type { Thing } from '../town/things';
import { clothAwning, counter, leanTo, shapeOf, sideSign, type Goods } from './dressHousesKinds';
import { placeOf } from './dressHousesTimber';
import { block, DARK, slight } from './dressStreetShapes';
import { lampion } from './dressStreetThings';
import { baysOn } from './housesAtlas';
import { diceAt, lotsOf, type Face, type Lot, type Quarter } from './housesPlan';
import { clothInset, type Drawn } from './housesShape';
import type { ValleyLand } from './valleyLand';

/**
 * A house's front as whoever stands things at it knows it, and what more than one house has there: lanterns under the
 * eave, a sign, goods on the counter, barrels, a seat. The STORIES that are told with them are in dressHousesStories.ts,
 * and in a district's own file (districts/).
 *
 * A story can be told in two ways: with a builder it is built, and without one it only adds up what it would weigh. They
 * are the same words both times, so what a house says it weighs is what it is.
 */

/** Triangles of each kind, their ink counted: measured. */
export const WEIGHS = {
  barrel: 135, bucket: 98, tub: 100, cask: 146, casks: 440, bale: 44, crates: 158, bench: 112, plainBench: 52, firewood: 130, ladder: 66, broom: 48, pine: 228, rain: 276,
  parasol: 228, cart: 506, crateCart: 482, trough: 44, lamp: 132, sign: 80, ball: 46, jar: 104, tubs: 63, pole: 13, bamboo: 21, horse: 73, cloths: 30, sandals: 78, reeds: 104, awning: 104,
  lean: 150, rail: 44, floor: 148, basket: 49, umbrella: 68, crest: 12,
};
export const GOODS: Record<Goods, number> = { cloth: 252, pots: 210, fruit: 126, boxes: 130, fans: 114 };

/** Metres a thing may come out from a wall: on a narrow street so little that a driver need never mind it. */
const SLIM = 1.1;

/** The houses of this valley by where they stand: a box is as long as the longest house, so a place's own box and the eight round it hold all that can reach it. */
const byPlace = new WeakMap<ValleyLand, Map<number, Lot[]>>();
const BLOCK = 32;
function housesBy(land: ValleyLand, x: number, z: number): Lot[] {
  let boxes = byPlace.get(land);
  if (!boxes) {
    byPlace.set(land, (boxes = new Map()));
    for (const lot of lotsOf(land)) {
      const key = Math.floor((lot.x[0] + lot.x[2]) / 2 / BLOCK) * 8192 + Math.floor((lot.z[0] + lot.z[2]) / 2 / BLOCK);
      (boxes.get(key) ?? boxes.set(key, []).get(key)!).push(lot);
    }
  }
  const those: Lot[] = [];
  const [i, j] = [Math.floor(x / BLOCK), Math.floor(z / BLOCK)];
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const lot of boxes.get(a * 8192 + b) ?? []) those.push(lot);
  return those;
}
/** How far a place is outside a house, metres: less than nothing inside it. `front` alone counts so much further out: the ground before its door. */
function outOf(lot: Lot, x: number, z: number, front: number): number {
  let out = -Infinity;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) & 3;
    const [ex, ez] = [lot.x[j] - lot.x[i], lot.z[j] - lot.z[i]];
    out = Math.max(out, (ex * (z - lot.z[i]) - ez * (x - lot.x[i])) / (Math.hypot(ex, ez) || 1) - (i ? 0 : front));
  }
  return out;
}

/** A wall as whoever stands things at it knows it. */
export class Front {
  weighs = 0;
  /** The bays that are drawn on it: one letter each (housesAtlas.ts), and how wide one is. */
  readonly bays: string;
  readonly each: number;
  readonly long: number;
  readonly roll: () => number;
  private at: THREE.Matrix4 | null = null;
  private taken: Array<[number, number]> = [];
  /** The ground that is stood on: from where to where along the wall, and how far out from it. */
  readonly stood: Array<[from: number, to: number, out: number]> = [];
  constructor(
    private land: ValleyLand,
    readonly lot: Lot,
    readonly wall: Drawn,
    /** The height of what hangs over the door: nothing hangs from higher. */
    readonly eave: number,
    /** How far the eave comes out. */
    readonly over: number,
    readonly b: TownBuilder | null,
    readonly solid: Circle[],
    /** Whether this is the side of a corner house: then the ground before its neighbours' doors is theirs, and nothing of its own stands on it. */
    private aside = false
  ) {
    this.long = wall.long;
    this.bays = baysOn(wall.face, wall.long, wall.toss);
    this.each = wall.long / this.bays.length;
    this.roll = diceAt(wall.a[0] + wall.b[0] * 0.37, wall.a[1] + wall.b[1] * 0.37, 31);
    if (b) this.at = placeOf(wall);
  }
  /** How far out things may stand here. (Asked only by the few that come out further than a barrel does.) */
  get room(): number {
    return roomAt(this.land, this.wall);
  }
  /** The middle of a bay, metres from the wall's left. */
  mid(bay: number): number {
    return (bay + 0.5) * this.each;
  }
  /** Bays with this drawn on them. */
  where(letters: string): number[] {
    return [...this.bays].flatMap((letter, i) => (letters.includes(letter) ? [i] : []));
  }
  /** Whether so much of the front is still free; if it is, it is taken. */
  take(x: number, wide: number): boolean {
    const [from, to] = [x - wide / 2, x + wide / 2];
    if (from < 0.05 || to > this.long - 0.05 || this.taken.some(([a, b]) => from < b && to > a)) return false;
    this.taken.push([from, to]);
    return true;
  }
  /** The first of these places with room for something so wide, or null. */
  find(wide: number, letters: string): number | null {
    const at = this.where(letters);
    const first = Math.floor(this.roll() * at.length);
    for (let k = 0; k < at.length; k++) {
      const x = Math.min(this.long - wide / 2 - 0.06, Math.max(wide / 2 + 0.06, this.mid(at[(first + k) % at.length])));
      if (this.take(x, wide)) return x;
    }
    return null;
  }
  private beside: Lot[] | null = null;
  /** Whether a place before this wall (metres from its left, and out from it) is nobody else's: rows meet at slants, and what stood before the last house of one was in the wall of the next. */
  private own(x: number, out: number, radius: number): boolean {
    const { a, b, long } = this.wall;
    const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const [px, pz] = [a[0] + dx * x - dz * out, a[1] + dz * x + dx * out];
    this.beside ??= housesBy(this.land, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2).filter((lot) => lot !== this.lot);
    // (Two corner houses on either side of an alley each keep to their own half of it.)
    const least = this.aside ? out + 2 * radius : -Infinity;
    return this.beside.every((lot) => outOf(lot, px, pz, this.aside ? 1.1 : 0) > radius - 0.3 && (!this.aside || outOf(lot, px, pz, 0) > least));
  }
  /** The ground before the wall: its height there, in a place turned as the wall is. */
  ground(x: number, out: number, turn = 0): THREE.Matrix4 {
    const place = within(this.at!, x, out, turn);
    place.elements[13] = this.land.height(place.elements[12], place.elements[14]);
    return place;
  }
  /**
   * Stand something that breaks. `radius` is how far it reaches along the wall to either side of a place `ahead` of its
   * own (what leans on a wall has its place on the wall). Out from the wall it takes half a metre and no more, in as many
   * small circles as it is long; and what takes less ground than a bucket never stops the car.
   */
  stand(weighs: number, x: number, out: number, radius: number, make: (b: TownBuilder, at: THREE.Matrix4) => void, turn = 0, ahead = 0, of: Thing | null = null): void {
    const round = Math.min(radius, 0.48);
    const [sx, sz] = [x + Math.sin(turn) * ahead, out + Math.cos(turn) * ahead];
    if (![-1, 0, 1].every((s) => this.own(sx + s * (radius - round), sz, round))) return;
    this.weighs += weighs;
    this.stood.push([x - radius, x + radius, out + ahead + round]);
    const { b, solid } = this;
    if (!b) return;
    const place = this.ground(x, out, turn);
    b.things.one(
      () => {
        make(b, place);
        const spot = new THREE.Vector3(0, 0, ahead).applyMatrix4(place);
        if (radius < 0.2) return;
        const many = Math.ceil((radius - round) / round) + 1;
        const along = this.at!.elements;
        for (let k = 0; k < many; k++) {
          const s = many > 1 ? (radius - round) * ((2 * k) / (many - 1) - 1) : 0;
          solid.push({ x: spot.x + along[0] * s, z: spot.z + along[2] * s, radius: round });
        }
      },
      { at: place, out: ahead, radius, claims: solid, of }
    );
  }
  /** Hang something from the eave, `down` below it: over any car, so nothing hits it. */
  hang(weighs: number, x: number, out: number, down: number, make: (b: TownBuilder, at: THREE.Matrix4) => void): void {
    this.weighs += weighs;
    if (!this.b) return;
    const place = within(this.at!, x, out, 0, this.eave - down);
    make(this.b, place);
  }
}

/** What one house has at its door, told to its front. */
export type Story = (f: Front) => void;
/** A story, and how often it is told against the others beside it. */
export type Told = [often: number, story: Story];
/**
 * What a quarter's houses have at their doors, by what is drawn on their fronts (`Face`): every front that is named here is
 * dressed, and no other. `plain` and `shop` are houses, `store` a storehouse, `boards` a fence or a boat house, `gate` and
 * `nagaya` a mansion's gate and the long house beside it, and so on (`f.lot` says what exactly it is).
 */
export interface QuarterStories {
  fronts?: Partial<Record<Face, Told[]>>;
  /** Told along the open side of a corner house, where there is a square or an avenue to look at it from. */
  side?: Story;
  /** The same as `fronts` for what stands by itself, seen from every side: farmhouses, tea houses, halls, what is in the middle of a block. */
  free?: Partial<Record<Face, Told[]>>;
}
export type Stories = Partial<Record<Quarter, QuarterStories>>;
/** One of the stories, by the house's own dice. */
export function pick(told: Told[], dice: () => number): Story {
  let t = dice() * told.reduce((sum, [often]) => sum + often, 0);
  return (told.find(([often]) => (t -= often) < 0) ?? told[0])[1];
}
export const dyeOf = (t: number) => DYES[Math.min(3, Math.floor(t * 4))];

// ---- What more than one of them has.

export const lamps = (f: Front, count: number, size = 1): void => {
  // (Always from the same end of the house and as far apart, whatever else it has.)
  // Beside a shop's cloth, and never before it: there is room for one at each end.
  const cloth = f.lot.cloth !== undefined;
  // (A storehouse turns its gable to the street, and there is no eave to hang from: an arm of dark wood stands out of its wall.)
  const arm = f.lot.kind === 'gable';
  const first = cloth ? Math.min(0.55, clothInset(f.lot) - 0.24 * size) : 0.55;
  for (let i = 0; i < (cloth ? Math.min(2, count) : count); i++) {
    f.hang(WEIGHS.lamp + (arm ? 24 : 0), first + i * (count > 2 && !cloth ? 0.95 : f.long - 2 * first), f.over - 0.02, 0.06, (b, at) => {
      lampion(b, at, size);
      if (arm) slight(b, block(0.09, 0.09, f.over + 0.3, 0, -0.02, -f.over / 2 + 0.05), DARK(b), at);
      if (arm) slight(b, block(0.05, 0.4, 0.05, 0, -0.36, 0.06 - f.over), DARK(b), at);
    });
  }
};
export const sign = (f: Front): void => {
  const [dye, shape, some] = [dyeOf(f.roll()), shapeOf(f.roll()), f.roll() < 0.45];
  // (A red round on a pale board would be a flag and no shop's sign, and a red ring is one from a little further off: then it is pale on red, as on the curtains.)
  const coloured = some || ((shape === 'disc' || shape === 'ring') && (dye === MADDER || dye === PERSIMMON));
  f.hang(WEIGHS.sign, f.long - 1.02, 0, f.lot.floors > 1 ? -1.55 : 0.05, (b, at) => sideSign(b, at, dye, shape, coloured));
};
export const goodsOn = (f: Front, goods: Goods, most = 2): void => {
  for (const bay of f.where('o').slice(0, most)) {
    const wide = Math.min(1.7, f.each - 0.3);
    if (f.take(f.mid(bay), wide)) f.stand(GOODS[goods], f.mid(bay), 0.02, 0.42, (b, at) => counter(b, at, wide, goods, diceAt(at.elements[12], at.elements[14], 5)), 0, 0.3);
  }
};
export const barrels = (f: Front, count: number): void => {
  const x = f.find(count * 0.76, 'lwd');
  if (x !== null) for (let k = 0; k < count; k++) f.stand(WEIGHS.barrel, x + (k - (count - 1) / 2) * 0.76, 0.52, 0.34, (b, at) => barrel(b, at, k !== 1));
};
export const pines = (f: Front): void => {
  const bay = f.where('d')[0];
  if (bay === undefined) return;
  for (const s of [-1, 1]) {
    const x = f.mid(bay) + s * 0.95;
    if (f.take(x, 0.46)) f.stand(WEIGHS.pine, x, 0.42, 0.2, (b, at) => pottedPine(b, at));
  }
};
export const wood = (f: Front): void => {
  const x = f.find(1.5, 'wl');
  if (x !== null) f.stand(WEIGHS.firewood, x, 0.08, 0.4, (b, at) => firewood(b, at, 1.4, 0.75), 0, 0.2);
};
export const seat = (f: Front, felt: boolean): void => {
  const x = f.find(1.95, 'wlos');
  if (x !== null) f.stand(felt ? WEIGHS.bench : WEIGHS.plainBench, x, 0.56, 0.55, (b, at) => bench(b, at, felt));
};
/** An awning or a lean-to over most of the front, where the street is wide enough for its posts. Returns whether there is one. */
export const roofed = (f: Front, cloth: boolean): boolean => {
  if (f.lot.cloth !== undefined || f.room < 1.75) return false;
  const wide = Math.min(f.long - 0.5, cloth ? 3.6 : 5.6);
  const out = Math.min(f.room - 0.12, 2.05);
  const dye = dyeOf(f.roll());
  f.weighs += cloth ? WEIGHS.awning : WEIGHS.lean;
  f.stood.push([(f.long - wide) / 2, (f.long + wide) / 2, out + 0.2]);
  if (f.b) {
    const at = f.ground(f.long / 2, 0);
    const high = f.eave - at.elements[13] - 0.06;
    if (cloth) clothAwning(f.b, at, wide, out, high - 0.5, dye, f.solid);
    else leanTo(f.b, at, wide, out, high, dye, f.solid);
  }
  return true;
};
export function crated(f: Front): void {
  const x = f.find(1.8, 'lwd');
  if (x !== null) f.stand(WEIGHS.crates, x, 0.6, 0.8, (b, at) => crates(b, at));
}
export function leaning(f: Front): void {
  const x = f.find(0.8, 'wl');
  if (x !== null) f.stand(WEIGHS.ladder, x, 0.08, 0.4, (b, at) => ladder(b, at, Math.min(3, f.eave - at.elements[13] + 0.1)), 0, 0.4);
}

/** How far things may stand out from a wall here: well into a wide street's edge, but only close to the wall of a narrow one. */
function roomAt(land: ValleyLand, wall: Drawn): number {
  const [mx, mz] = [(wall.a[0] + wall.b[0]) / 2, (wall.a[1] + wall.b[1]) / 2];
  const [ox, oz] = [-(wall.b[1] - wall.a[1]) / wall.long, (wall.b[0] - wall.a[0]) / wall.long];
  const at = land.roadAt(mx + ox * 0.3, mz + oz * 0.3, 24);
  if (!at) return 2.6;
  const edge = at.far - at.road.width / 2 + 0.3;
  return at.road.width < 10 ? Math.max(SLIM, Math.min(2.6, edge)) : Math.min(2.6, edge + 1.2);
}
