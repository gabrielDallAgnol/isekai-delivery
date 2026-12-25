import * as THREE from 'three';
import type { Screen } from '../town/breaking';
import type { TownBuilder } from '../town/builder';
import { bales, barrel, bench, broom, bucket, cask, casks, crates, DYES, firewood, handcart, INDIGO, ladder, MADDER, MOSS, parasol, PERSIMMON, pottedPine, rainBarrel, trough, tub, within, type Circle } from '../town/props';
import type { Thing } from '../town/things';
import { cedarBall, clothAwning, counter, dryingFloor, hitchingRail, jar, leanTo, longCloths, poles, reedScreen, sandals, sawhorse, shapeOf, sideSign, tubStack, type Goods } from './dressHousesKinds';
import { houseTimber, placeOf, storeTimber } from './dressHousesTimber';
import { disc, PALE, slight } from './dressStreetShapes';
import { baskets, lampion, umbrellas } from './dressStreetThings';
import type { DressItem, MakeItems } from './dressing';
import { baysOn } from './housesAtlas';
import { diceAt, type Lot, type Quarter } from './housesPlan';
import { clothInset, endWalls, FOOT, frontWalls, hipped, openEnd, PENT, PENT_OUT, roofOf, type Drawn } from './housesShape';
import type { ValleyLand } from './valleyLand';

/**
 * The houses' own things, there only when the car is near: the timber that stands out from their walls
 * (dressHousesTimber.ts), and what their people have put at the door.
 *
 * Each house is told as a small STORY and not strewn with things: a brewer has his casks and a ball of cedar, a cooper his
 * tubs, a tea house its benches. A quarter has its own stories and its own share of houses that have none, for a rich
 * front only counts beside a calm one. What hangs from the eaves at every second or third house, always at the same
 * place, is there for the driver: it goes by like the posts of a railing, and by it he feels how fast he is.
 *
 * A story can be told in two ways: with a builder it is built, and without one it only adds up what it would weigh. They
 * are the same words both times, so what a house says it weighs is what it is.
 */

/** Triangles of each kind, their ink counted: measured. */
const WEIGHS = {
  barrel: 135, bucket: 98, tub: 100, cask: 146, casks: 440, bale: 44, crates: 158, bench: 112, plainBench: 52, firewood: 130, ladder: 66, broom: 48, pine: 228, rain: 276,
  parasol: 228, cart: 506, crateCart: 482, trough: 44, lamp: 92, sign: 80, ball: 46, jar: 104, tubs: 63, pole: 13, bamboo: 21, horse: 73, cloths: 30, sandals: 78, reeds: 60, awning: 104,
  lean: 150, rail: 44, floor: 148, basket: 49, umbrella: 68, crest: 12,
};
const GOODS: Record<Goods, number> = { cloth: 252, pots: 210, fruit: 126, boxes: 130, fans: 114 };

/** Metres a thing may come out from a wall: on a narrow street so little that a driver need never mind it. */
const SLIM = 1.1;

/** A wall as whoever stands things at it knows it. */
class Front {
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
    readonly solid: Circle[]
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
    this.weighs += weighs;
    this.stood.push([x - radius, x + radius, out + ahead + Math.min(radius, 0.48)]);
    const { b, solid } = this;
    if (!b) return;
    const place = this.ground(x, out, turn);
    b.things.one(
      () => {
        make(b, place);
        const spot = new THREE.Vector3(0, 0, ahead).applyMatrix4(place);
        if (radius < 0.2) return;
        const round = Math.min(radius, 0.48);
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

type Story = (f: Front) => void;
const dyeOf = (t: number) => DYES[Math.min(3, Math.floor(t * 4))];

// ---- What more than one of them has.

const lamps = (f: Front, count: number, size = 1): void => {
  // (Always from the same end of the house and as far apart, whatever else it has.)
  // Beside a shop's cloth, and never before it: there is room for one at each end.
  const cloth = f.lot.cloth !== undefined;
  const first = cloth ? Math.min(0.55, clothInset(f.lot) - 0.24 * size) : 0.55;
  for (let i = 0; i < (cloth ? Math.min(2, count) : count); i++) f.hang(WEIGHS.lamp, first + i * (count > 2 && !cloth ? 0.95 : f.long - 2 * first), f.over - 0.02, 0.06, (b, at) => lampion(b, at, size));
};
const sign = (f: Front): void => {
  const [dye, shape, some] = [dyeOf(f.roll()), shapeOf(f.roll()), f.roll() < 0.45];
  // (A red round on a pale board would be a flag and no shop's sign: then it is a pale round on red, as on the curtains.)
  const coloured = some || (shape === 'disc' && (dye === MADDER || dye === PERSIMMON));
  f.hang(WEIGHS.sign, f.long - 1.02, 0, f.lot.floors > 1 ? -1.55 : 0.05, (b, at) => sideSign(b, at, dye, shape, coloured));
};
const goodsOn = (f: Front, goods: Goods, most = 2): void => {
  for (const bay of f.where('o').slice(0, most)) {
    const wide = Math.min(1.7, f.each - 0.3);
    if (f.take(f.mid(bay), wide)) f.stand(GOODS[goods], f.mid(bay), 0.02, 0.42, (b, at) => counter(b, at, wide, goods, diceAt(at.elements[12], at.elements[14], 5)), 0, 0.3);
  }
};
const barrels = (f: Front, count: number): void => {
  const x = f.find(count * 0.76, 'lwd');
  if (x !== null) for (let k = 0; k < count; k++) f.stand(WEIGHS.barrel, x + (k - (count - 1) / 2) * 0.76, 0.52, 0.34, (b, at) => barrel(b, at, k !== 1));
};
const pines = (f: Front): void => {
  const bay = f.where('d')[0];
  if (bay === undefined) return;
  for (const s of [-1, 1]) {
    const x = f.mid(bay) + s * 0.95;
    if (f.take(x, 0.46)) f.stand(WEIGHS.pine, x, 0.42, 0.2, (b, at) => pottedPine(b, at));
  }
};
const wood = (f: Front): void => {
  const x = f.find(1.5, 'wl');
  if (x !== null) f.stand(WEIGHS.firewood, x, 0.08, 0.4, (b, at) => firewood(b, at, 1.4, 0.75), 0, 0.2);
};
const seat = (f: Front, felt: boolean): void => {
  const x = f.find(1.95, 'wlos');
  if (x !== null) f.stand(felt ? WEIGHS.bench : WEIGHS.plainBench, x, 0.56, 0.55, (b, at) => bench(b, at, felt));
};
/** An awning or a lean-to over most of the front, where the street is wide enough for its posts. Returns whether there is one. */
const roofed = (f: Front, cloth: boolean): boolean => {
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

// ---- The stories. The first number is how often each is told, against the others of its quarter.

const CALM: Story = (f) => {
  const t = f.roll();
  if (t < 0.2) {
    const x = f.find(0.4, 'wl');
    if (x !== null) f.stand(WEIGHS.broom, x, 0.1, 0.14, (b, at) => broom(b, at), 0, 0.2);
  } else if (t < 0.4) {
    const x = f.find(0.4, 'wl');
    if (x !== null) f.stand(WEIGHS.bucket, x, 0.36, 0.17, (b, at) => bucket(b, at, true));
  }
};
const STORIES: Partial<Record<Quarter, Array<[number, Story]>>> = {
  // Cloth, lanterns, signs, and goods in rows.
  merchants: [
    [7, CALM],
    [1.6, (f) => (lamps(f, 1), pines(f))],
    [2.2, (f) => (goodsOn(f, 'cloth'), sign(f), lamps(f, 1))],
    [1.6, (f) => (goodsOn(f, 'fruit'), roofed(f, true), lamps(f, 1))],
    [1.4, (f) => {
      // A brewer.
      sign(f);
      f.hang(WEIGHS.ball, f.long / 2, f.over + 0.02, 0.06, (b, at) => cedarBall(b, at));
      const x = f.find(1.5, 'lw');
      if (x !== null) f.stand(WEIGHS.casks, x, 0.58, 0.62, (b, at) => casks(b, at));
      const y = f.find(0.7, 'lwo');
      if (y !== null) f.stand(WEIGHS.cask, y, 0.5, 0.36, (b, at) => cask(b, at));
    }],
    [1.4, (f) => {
      // A rice merchant.
      const x = f.find(1.8, 'lwo');
      if (x !== null) f.stand(WEIGHS.bale * 5, x, 0.58, 0.8, (b, at) => bales(b, at, 5));
      goodsOn(f, 'boxes', 1);
      sign(f);
    }],
    [1.2, (f) => (lamps(f, 4), barrels(f, 3))],
    [1.2, (f) => {
      // A potter's shop.
      goodsOn(f, 'pots');
      const x = f.find(2.1, 'lws');
      if (x !== null) for (let k = 0; k < 3; k++) f.stand(WEIGHS.jar, x + (k - 1) * 0.72, 0.5, 0.33, (b, at) => jar(b, at, [PERSIMMON, INDIGO, MADDER][k], k === 1 ? 1.1 : 0.92));
    }],
    [1, (f) => {
      // Umbrellas and fans.
      goodsOn(f, 'fans');
      const x = f.find(1.9, 'lws');
      if (x !== null && f.room >= 1.6) f.stand(WEIGHS.umbrella, x, 0.95, 0.75, (b, at) => umbrellas(b, at, [[0, 0, 0.3]]));
      sign(f);
    }],
    [1.2, (f) => (roofed(f, false), goodsOn(f, 'boxes'), crated(f), lamps(f, 1))],
  ],
  // Wood, tubs and tools.
  craftsmen: [
    [7, CALM],
    [1.6, (f) => {
      // A cooper.
      const x = f.find(2.4, 'wlo');
      if (x !== null) f.stand(WEIGHS.tubs * 5, x, 0.55, 0.85, (b, at) => tubStack(b, at, [3, 2]));
      barrels(f, 2);
    }],
    [1.6, (f) => {
      // A carpenter.
      const x = f.find(1.3, 'wl');
      if (x !== null) f.stand(WEIGHS.pole * 8, x, 0.05, 0.45, (b, at) => poles(b, at, 8, 2.35, false, diceAt(at.elements[12], at.elements[14], 3)), 0, 0.4);
      const y = f.find(2.3, 'wdls');
      if (y !== null) f.stand(WEIGHS.horse, y, 0.62, 0.6, (b, at) => sawhorse(b, at));
    }],
    [1.4, (f) => {
      // A maker of baskets.
      const x = f.find(1.2, 'wl');
      if (x !== null) f.stand(WEIGHS.bamboo * 9, x, 0.05, 0.45, (b, at) => poles(b, at, 9, 2.35, true, diceAt(at.elements[12], at.elements[14], 3)), 0, 0.4);
      const y = f.find(2, 'wls');
      if (y !== null) f.stand(WEIGHS.basket * 5, y, 0.5, 0.8, (b, at) => baskets(b, at, [3, 2]));
    }],
    [1.4, (f) => {
      // A dyer.
      const dyes = [INDIGO, INDIGO, 0x7f93ad, INDIGO];
      const x = f.find(2.6, 'wlso');
      if (x !== null) {
        f.weighs += WEIGHS.cloths;
        if (f.b) {
          const at = f.ground(x, f.over - 0.12);
          const up = f.eave - at.elements[13] - 0.06;
          f.b.things.one(() => longCloths(f.b!, within(at, 0, 0, 0, up), 2.5, 1.75, dyes), { at, radius: 0.5, slight: true });
        }
      }
      const y = f.find(1, 'wd');
      if (y !== null) f.stand(WEIGHS.tub, y, 0.58, 0.46, (b, at) => tub(b, at));
    }],
    [1.3, (f) => (wood(f), barrels(f, 1), leaning(f))],
    [1, (f) => {
      // An umbrella maker, whose work dries before the house.
      const x = f.find(2, 'wls');
      if (x !== null) f.stand(WEIGHS.umbrella, x, 0.62, 0.7, (b, at) => umbrellas(b, at, [[0, 0, -0.35]]));
      wood(f);
    }],
  ],
  // Straw, carts, and seats for travellers.
  post: [
    [6, CALM],
    [2, (f) => {
      // A tea house.
      seat(f, true);
      seat(f, true);
      const x = f.where('d')[0];
      if (f.room > 2 && x !== undefined && f.take(f.mid(x) + 1.2, 0.5)) f.stand(WEIGHS.parasol, f.mid(x) + 1.2, 1.5, 0.25, (b, at) => parasol(b, at));
      lamps(f, 2);
    }],
    [1.6, (f) => {
      // Sandals and hats for the road.
      const x = Math.min(f.long - 1.6, f.long * 0.6);
      // (Not before a curtain, whose marks they would hide.)
      if (f.lot.cloth === undefined) f.hang(WEIGHS.sandals, x, f.over - 0.2, 0.12, (b, at) => sandals(b, at, 2.6));
      goodsOn(f, 'boxes', 1);
      seat(f, false);
    }],
    [1.6, (f) => {
      const x = f.find(2.5, 'wls');
      if (x !== null) f.stand(WEIGHS.reeds, x, 0, 0.55, (b, at) => reedScreen(b, at, 2.3, Math.min(2.5, f.eave - at.elements[13] - 0.1)), 0, 0.6);
      wood(f);
    }],
    [1.5, (f) => {
      // Straw and rice, and the cart they came on.
      const x = f.find(1.8, 'wls');
      if (x !== null) f.stand(WEIGHS.bale * 5, x, 0.58, 0.8, (b, at) => bales(b, at, 5));
      if (f.room > 2.2) {
        const y = f.find(3.1, 'wdls');
        if (y !== null) f.stand(WEIGHS.cart, y - 0.5, 1.05, 0.95, (b, at) => handcart(b, at, 'bales'), Math.PI / 2, 0.4);
      }
    }],
    [1.4, (f) => {
      // Where horses are changed.
      const x = f.find(2.1, 'wls');
      if (x !== null) {
        f.stand(WEIGHS.trough, x, 0.5, 0.62, (b, at) => trough(b, at));
        if (f.room > 1.7) f.stand(WEIGHS.rail, x, 1.2, 0.7, (b, at) => hitchingRail(b, at));
      }
      barrels(f, 1);
      lamps(f, 1);
    }],
    [1.4, (f) => (roofed(f, false), seat(f, false), barrels(f, 2), lamps(f, 1))],
    [1, (f) => (wood(f), leaning(f))],
  ],
  // Paper lanterns by the door, and everything swept.
  inns: [
    [4, (f) => lamps(f, 2, 1.25)],
    [2, (f) => (lamps(f, 2, 1.25), pines(f))],
    [2, (f) => (lamps(f, 2, 1.25), seat(f, true))],
    [1, (f) => (lamps(f, 2, 1.25), sign(f), barrels(f, 1))],
  ],
};
STORIES.springs = STORIES.inns;

function crated(f: Front): void {
  const x = f.find(1.8, 'lwd');
  if (x !== null) f.stand(WEIGHS.crates, x, 0.6, 0.8, (b, at) => crates(b, at));
}
function leaning(f: Front): void {
  const x = f.find(0.8, 'wl');
  if (x !== null) f.stand(WEIGHS.ladder, x, 0.08, 0.4, (b, at) => ladder(b, at, Math.min(3, f.eave - at.elements[13] + 0.1)), 0, 0.4);
}

/** The ground a storehouse's goods wait on. */
const STORE: Story = (f) => {
  const t = f.roll();
  const x = f.long / 2 + (f.roll() < 0.5 ? -1 : 1) * f.long * 0.27;
  if (t < 0.3 && f.take(x, 1.8)) f.stand(WEIGHS.bale * 5, x, 0.6, 0.8, (b, at) => bales(b, at, 5));
  else if (t < 0.5 && f.take(x, 1.8)) f.stand(WEIGHS.crates, x, 0.6, 0.8, (b, at) => crates(b, at));
  else if (t < 0.6 && f.take(x, 0.7)) f.stand(WEIGHS.ladder, x, 0.12, 0.4, (b, at) => ladder(b, at, 3.2), 0, 0.4);
};
/** What stands along the side of a corner house, where there is a square or an avenue to look at it from. */
const SIDE: Story = (f) => {
  // (One or two things and no more: a corner house has two or three walls to dress already.)
  const t = f.roll();
  const rain = f.long * 0.2;
  if (t < 0.35 && f.take(rain, 1)) f.stand(WEIGHS.rain, rain, 0.6, 0.42, (b, at) => rainBarrel(b, at));
  else if (t < 0.55) seat(f, f.lot.quarter !== 'craftsmen');
  else if (t < 0.7 && f.room > 2) {
    const x = f.find(3.1, 'wls');
    if (x !== null) f.stand(WEIGHS.crateCart, x - 0.5, 1.1, 0.95, (b, at) => handcart(b, at, 'crates'), Math.PI / 2, 0.4);
  } else barrels(f, 2);
  if (f.lot.quarter !== 'merchants' && f.roll() < 0.5) {
    if (t < 0.2) wood(f);
    else leaning(f);
  }
};
/** What leans on a craftsman's fence. */
const FENCE: Story = (f) => {
  const x = f.long * (0.3 + 0.4 * f.roll());
  if (f.roll() < 0.6 && f.take(x, 1.2)) f.stand((f.lot.quarter === 'post' ? WEIGHS.bamboo : WEIGHS.pole) * 6, x, 0.1, 0.4, (b, at) => poles(b, at, 6, 2, f.lot.quarter === 'post', diceAt(at.elements[12], at.elements[14], 3)), 0, 0.4);
};

/** How far things may stand out from a wall here: well into a wide street's edge, but only close to the wall of a narrow one. */
function roomAt(land: ValleyLand, wall: Drawn): number {
  const [mx, mz] = [(wall.a[0] + wall.b[0]) / 2, (wall.a[1] + wall.b[1]) / 2];
  const [ox, oz] = [-(wall.b[1] - wall.a[1]) / wall.long, (wall.b[0] - wall.a[0]) / wall.long];
  const at = land.roadAt(mx + ox * 0.3, mz + oz * 0.3, 24);
  if (!at) return 2.6;
  const edge = at.far - at.road.width / 2 + 0.3;
  return at.road.width < 10 ? Math.max(SLIM, Math.min(2.6, edge)) : Math.min(2.6, edge + 1.2);
}

/** How far the lowest eave of a house's front comes out. */
const eaveOut = (lot: Lot): number => (lot.floors > 1 ? PENT_OUT : lot.over);
/** What a house has before its front, told by its own dice. */
function frontOf(lot: Lot, land: ValleyLand, dice: () => number, b: TownBuilder | null, solid: Circle[]): Front {
  const f = new Front(land, lot, frontWalls(lot)[0], lot.level + (lot.floors > 1 ? PENT : lot.eave), eaveOut(lot), b, solid);
  if (lot.kind === 'wall') FENCE(f);
  else if (lot.face === 'store') STORE(f);
  else {
    const stories = STORIES[lot.quarter]!;
    let t = dice() * stories.reduce((sum, [often]) => sum + often, 0);
    (stories.find(([often]) => (t -= often) < 0) ?? stories[0])[1](f);
  }
  return f;
}
/** Where something slight, a cane, can stand before a house: how far out it clears the eave, and whether the house has left that place free, `x` metres along its front from the left. */
export function caneAt(lot: Lot, land: ValleyLand, x: number): { out: number; free: boolean } {
  const out = eaveOut(lot) + 0.14;
  if (!worn(lot)) return { out, free: true };
  const { stood } = frontOf(lot, land, diceAt(lot.x[0], lot.z[0], 41), null, []);
  return { out, free: stood.every(([from, to, far]) => x < from - 0.12 || x > to + 0.12 || out > far + 0.12) };
}

/** Tell a house's stories: with a builder they are built, without one only weighed. */
function dress(lot: Lot, land: ValleyLand, b: TownBuilder | null, solid: Circle[]): number {
  const dice = diceAt(lot.x[0], lot.z[0], 41);
  const f = frontOf(lot, land, dice, b, solid);
  if (lot.kind === 'wall') return f.weighs;
  if (lot.face === 'store') return f.weighs + storeTimber(lot, b);
  const { wall, eave } = f;
  let weighs = houseTimber(lot, b);
  // (Its cloth has the house's mark on it, in white.)
  if (lot.cloth !== undefined) {
    const inset = clothInset(lot);
    const strip = (lot.wide - 2 * inset) / 6;
    const [out, high] = [lot.floors > 1 ? 0.7 : 0.6, eave - 0.4];
    for (const k of [1, 2, 3, 4]) {
      f.weighs += WEIGHS.crest;
      if (b) slight(b, disc(Math.min(0.17, strip * 0.32), 12), PALE(b), within(placeOf(wall), inset + (k + 0.5) * strip, out + 0.012, 0, high));
    }
  }
  weighs += f.weighs;
  for (const side of [0, 1] as const) {
    if (!openEnd(lot, side)) continue;
    const end = endWalls(lot, side)[0];
    const s = new Front(land, lot, end, eave, 0.7, b, solid);
    SIDE(s);
    weighs += s.weighs;
  }
  if (lot.cover !== 'thatch' && lot.deep > 8 && (lot.quarter === 'merchants' || lot.quarter === 'craftsmen') && !hipped(lot, 0) && !hipped(lot, 1) && dice() < 0.09) {
    weighs += WEIGHS.floor;
    const back = lot.deep * 0.24;
    const x = lot.wide * (0.35 + 0.3 * dice());
    if (b) dryingFloor(b, within(placeOf(wall), x, -back, 0, roofOf(lot).wall + lot.pitch * back), lot.pitch, [INDIGO, 0xe4d6b6, MADDER, MOSS].slice(0, 2 + Math.floor(dice() * 3)));
  }
  return weighs;
}

/** Every house that is dressed: the ones along the streets of the towns that a car can come close to. */
const worn = (lot: Lot) => (lot.quarter in STORIES ? (lot.kind === 'row' && (lot.face === 'shop' || lot.face === 'plain' || lot.face === 'store')) || (lot.kind === 'wall' && lot.face === 'boards') : false);

export const houseItems: MakeItems = function* ({ land, lots }) {
  const items: DressItem[] = [];
  for (const lot of lots) {
    if (!worn(lot)) continue;
    yield;
    // (Nothing leans on many a fence.)
    if (lot.kind === 'wall' && !dress(lot, land, null, [])) continue;
    let weighs: number | undefined;
    items.push({
      x: (lot.x[0] + lot.x[1]) / 2,
      z: (lot.z[0] + lot.z[1]) / 2,
      // (Added up only when somebody asks: three thousand houses at once would hold up the start of the game.)
      get weighs() {
        return (weighs ??= dress(lot, land, null, []));
      },
      build: (b, solid) => void dress(lot, land, b, solid),
    });
  }
  return items;
};

/** Where the paper screens in a house's front are, for the nose of a car to tear: none, if none are drawn there. */
export function screenOf(lot: Lot): Screen | null {
  if (lot.kind !== 'row' || (lot.face !== 'shop' && lot.face !== 'plain')) return null;
  const [wall] = frontWalls(lot);
  const bays = baysOn(wall.face, wall.long, wall.toss);
  const each = wall.long / bays.length;
  const paper = [...bays].flatMap((letter, i) => (letter === 's' ? [{ x: (i + 0.5) * each - wall.long / 2, width: each - 0.2 }] : []));
  if (!paper.length) return null;
  const [dx, dz] = [wall.b[0] - wall.a[0], wall.b[1] - wall.a[1]];
  return { x: wall.a[0] + dx / 2, z: wall.a[1] + dz / 2, y: (wall.footA + wall.footB) / 2 + FOOT, angle: Math.atan2(-dz, dx), paper };
}
