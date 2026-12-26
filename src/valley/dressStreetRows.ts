import type { Steps } from '../steps';
import { DYES } from '../town/props';
import { caneAt } from './dressHouses';
import { facing, type Along, type OnWay, type Stood, type StreetGround } from './dressStreetGround';
import { bales, basketPile, casks, drink, parasols, type Reach } from './dressStreetGroups';
import { clothLine, lanternLine, onCanes, slabs } from './dressStreetThings';
import { diceAt } from './housesPlan';

/**
 * Laying a street between two rows of houses: groups of things along both its sides, now on the one and now on the other,
 * what reaches half across it on a long straight, what hangs over it from eave to eave, slabs over the water at its edge.
 * And laying a road where no houses stand. A district says which road and which things (districts/); how near they may
 * come to its middle is said here.
 */

/** How near the middle of a street between houses anything that stops a car may come, by the street's width. */
const INNER = { 7: 1.8, 8: 2, 9: 2.15, 10: 2.7, 11: 3.1, 12: 3.5, 13: 3.8, 14: 4.1, 16: 4.9, 18: 5.7 } as Record<number, number>;
/** The same for any width. (A short cut is hardly wider than the car: nothing stands in it.) */
export const innerOf = (width: number): number => INNER[width] ?? (width < 7 ? width / 2 : 4.1 + 0.4 * (width - 14));
/** And where no houses stand: on a road 10 m wide or more a little way in from its edge, on a narrower one not at all. */
export const innerInTheOpen = (width: number): number => width / 2 - (width >= 10 ? 1.2 : 0);
/** The ground in front of a house that is its own (dressHouses.ts). */
export const DOORS = 1.8;

/** Stand it across a street, from the left (-1) or the right of whoever comes that way. */
export function reach(ground: StreetGround, way: OnWay, side: number, things: Reach): void {
  ground.stand(way.x, way.z, facing(-way.dx, -way.dz), side < 0 ? things : things.map((thing) => ({ ...thing, x: -(thing.x ?? 0), turn: -(thing.turn ?? 0) })), true);
}

/** A piece for the street's side, and how much of the street's breadth it takes to either side of its middle. */
export type Piece = [things: Stood[], deep: number];

/** Something of a district's own that hangs across a street from eave to eave: how it is made (its own x runs across, `k` is which of many it is), and what it weighs. */
export interface Over {
  make: (b: Parameters<Stood['make']>[0], at: Parameters<Stood['make']>[1], half: number, left: number, right: number, k: number) => void;
  weighs: (half: number) => number;
}

export interface RowStreet {
  name: string;
  /** What the numbers below are: metres east (`x`) or south (`z`) in the world, or metres along the road from where it begins (`s`), for a street that bends. */
  axis: Along;
  /** From where to where, and what crosses it: nothing stands within so many metres of those. Left out, the ground says where another road meets it. */
  from: number;
  to: number;
  crossings?: Array<[at: number, half: number]>;
  /** Where that is left to the ground: how far from the edge of the other road its pieces keep, metres (4). As far as a corner house is deep, where those have things of their own along their sides. */
  corner?: number;
  pieces: Piece[];
  /** Metres from one piece to the next. */
  every: number;
  /** Where something reaches half across it, and from which side of whoever drives from its beginning. */
  narrows?: Array<[at: number, side: number, things: Reach]>;
  /** What hangs across it from eave to eave, and how often. Left out, nothing does. */
  over?: 'lanterns' | 'cloths' | Over;
  overEvery?: number;
}

/** Hang something across a street at a place, from house to house; whether it hangs. `k`: which of many it is, for its colours. */
export function hang(ground: StreetGround, street: Pick<RowStreet, 'name' | 'axis' | 'over'>, at: number, k: number): boolean {
  const way = ground.on(ground.road(street.name), street.axis, at);
  if (!way) return false;
  const { x, z, dx, dz } = way;
  const [one, two] = [ground.front(x, z, -dz, dx), ground.front(x, z, dz, -dx)];
  if (!one || !two) return false;
  const ends = [one, two].map(({ far, lot }) => ({ far: far - lot.over + 0.15, y: lot.level + lot.eave - 0.05 }));
  const floor = ground.height(x, z);
  if ([one, two].some(({ lot }) => lot.kind !== 'row')) return false;
  // Eaves too low for a car's roof under them, or too far down one side: then it hangs on canes that stand clear of the
  // eaves and of what is at the doors.
  const canes = ends.some((end) => end.y - floor < 4.6);
  if (canes)
    for (const [i, { far, lot }] of [one, two].entries()) {
      const [wx, wz] = i ? [dz, -dx] : [-dz, dx];
      const { out, free } = caneAt(lot, ground.asks.land, ground.asks.stories, Math.hypot(x + wx * far - lot.x[0], z + wz * far - lot.z[0]));
      ends[i] = { far: far - out, y: floor + 5 };
      if (!free || !ground.clear(x + wx * ends[i].far, z + wz * ends[i].far, 0.15)) return false;
    }
  // (Its middle is the middle between the two ends, not the road's; its left end is the one toward (-dz, dx).)
  const half = (ends[0].far + ends[1].far) / 2;
  const off = (ends[0].far - ends[1].far) / 2;
  const [left, right] = ends.map((end) => end.y - floor);
  const n = Math.round(half * 0.72);
  const own = typeof street.over === 'object' ? street.over : null;
  const line: Stood['make'] = own
    ? (b, place) => own.make(b, place, half, left, right, k)
    : street.over === 'cloths'
      ? (b, place) => clothLine(b, place, half, left, right, Array.from({ length: n + 1 }, (_, i) => DYES[(k * 2 + i * (k % 2 ? 1 : 3)) % 4]))
      : (b, place) => lanternLine(b, place, half, left, right, n);
  // (Its own x runs across the street, toward the second house.)
  ground.stand(x - dz * off, z + dx * off, facing(dx, dz), [
    {
      make: canes ? (b, place, solid) => onCanes(b, place, half, 5, () => line(b, place, solid)) : line,
      weighs: (own ? own.weighs(half) : street.over === 'cloths' ? 36 + 6 * n : 40 + 124 * n) + (canes ? 60 : 0),
      feet: canes ? [[-half, 0, 0.15], [half, 0, 0.15]] : [],
      y: floor,
      itself: true,
    },
  ]);
  return true;
}

/** Four slabs, metres along the street from their middle and which side of it. */
const SLABS: Array<[along: number, side: number]> = [[-9, 1], [-2, -1], [4, 1], [10, -1]];

/** Along so many metres to either side of a gate over the street nothing hangs across it, for it would hang before the gate; and nothing stands by its posts. */
const BEFORE_GATE = 40;
const AT_POSTS = 11;

/** Lay one street. */
export function* layRow(ground: StreetGround, street: RowStreet): Steps<void> {
  const road = ground.road(street.name);
  const back = Math.sign(street.to - street.from);
  const narrows = street.narrows ?? [];
  const crossed = (at: number, more: number) => {
    if (street.crossings) return street.crossings.some(([mid, half]) => Math.abs(at - mid) <= half + more);
    const way = ground.on(road, street.axis, at);
    return way !== null && ground.meets(road, way.x, way.z, (more < 0 ? 4 : street.corner ?? 4) + more);
  };
  const clear = (at: number, more = 0) => !crossed(at, more) && narrows.every(([mid]) => Math.abs(at - mid) > 11 + more);
  for (const [at, side, things] of narrows) {
    const way = ground.on(road, street.axis, at);
    if (way) reach(ground, { ...way, dx: way.dx * back, dz: way.dz * back }, side, things);
  }
  let side = 1;
  let k = 0;
  for (let at = street.from; (street.to - at) * back > 0; ) {
    yield;
    const way = clear(at) ? ground.on(road, street.axis, at) : null;
    if (!way || ground.gated(way.x, way.z, AT_POSTS)) {
      at += 2 * back;
      continue;
    }
    const { x, z, dx, dz } = way;
    const dice = diceAt(x, z, 31);
    const [things, deep] = street.pieces[k % street.pieces.length];
    // (Before and after a narrow place the side one passes on stays free, or whoever has just steered past would meet the next thing.)
    const narrow = narrows.find(([mid]) => Math.abs(at - mid) < 24);
    const on = narrow ? narrow[1] * back : side;
    const [wx, wz] = [-dz * on, dx * on];
    const door = ground.front(x, z, wx, wz)?.far ?? road.width / 2 + 2.4;
    const off = Math.max(innerOf(road.width) + deep, door - DOORS - deep - 0.1);
    // (Where that is somebody's ground, it stands a few steps on.)
    if (!ground.stand(x + wx * off, z + wz * off, facing(-wx, -wz), things)) {
      at += 4 * back;
      continue;
    }
    k++;
    side = -on;
    at += street.every * (0.85 + 0.4 * dice()) * back;
  }
  // What hangs over the street, wherever two high houses face each other near the place.
  const before = (at: number) => {
    const way = ground.on(road, street.axis, at);
    return way !== null && ground.gated(way.x, way.z, BEFORE_GATE);
  };
  for (let at = street.from + 12 * back, n = 0; street.over && (street.to - at) * back > 0; at += (street.overEvery ?? 40) * back, n++) {
    yield;
    for (const more of [0, 3, -3, 6, -6, 9, -9, 12, -12]) if (clear(at + more, -5) && !before(at + more) && hang(ground, street, at + more, n)) break;
  }
  // Slabs over the water at the street's edge.
  for (let at = street.from; (street.to - at) * back > 0; at += 27 * back) {
    yield;
    const way = clear(at) ? ground.on(road, street.axis, at) : null;
    if (!way) continue;
    // (Each asks for its own place: they lie up to ten metres from here, and where another street comes in there is no water to cross.)
    const lie = SLABS.filter(([along, side]) => {
      const off = (side * road.width) / 2;
      return !ground.meets(road, way.x + way.dx * along - way.dz * off, way.z + way.dz * along + way.dx * off, 1.2);
    });
    if (lie.length) ground.stand(way.x, way.z, facing(-way.dz, way.dx), [{ make: (b, place) => slabs(b, place, road.width / 2, lie), weighs: 12 * lie.length, feet: [], itself: true }]);
  }
}

/** A street that leads off: [its name, what `from` is measured in, where it leaves, which way from there (1 or -1), what hangs over its first metres]. */
export type Aside = [name: string, axis: Along, from: number, way: number, over: RowStreet['over']];
/** What stands in such a street: the first five near its mouth, the others further in. */
const ASIDE: Piece[] = [[casks([3, 2]), 0.45], [basketPile([3, 2, 1]), 0.45], [parasols.slice(0, 1), 0.8], [bales([3, 2]), 0.5], [drink, 0.5], [bales([2, 1]), 0.5], [basketPile([2]), 0.45]];

/**
 * The streets that lead off. Their first metres are as full as the street they leave; then things stand further and further
 * apart, until there is only what the houses have at their doors.
 */
export function* laySideStreets(ground: StreetGround, asides: Aside[], pieces = ASIDE): Steps<void> {
  for (const [n, [name, axis, from, on, over]] of asides.entries()) {
    yield;
    const road = ground.road(name);
    let side = n % 2 ? 1 : -1;
    for (const [k, far] of [9, 19, 32, 50, 76].entries()) {
      yield;
      const [things, deep] = pieces[(k + n) % (k < 3 ? 5 : pieces.length)];
      for (const more of [0, 3, -3, 6]) {
        const way = ground.on(road, axis, from + on * (far + more));
        if (!way) continue;
        const [wx, wz] = [-way.dz * side, way.dx * side];
        const door = ground.front(way.x, way.z, wx, wz)?.far;
        // (Only between houses: behind the last of them there is no street any more.)
        const off = door && Math.max(innerOf(road.width) + deep, door - DOORS - deep - 0.1);
        if (off && ground.clear(way.x + wx * off, way.z + wz * off, deep) && ground.stand(way.x + wx * off, way.z + wz * off, facing(-wx, -wz), things)) break;
      }
      side = -side;
    }
    yield;
    for (const far of [16, 13, 19, 22, 25, 28]) if (hang(ground, { name, axis, over }, from + on * far, n)) break;
  }
}

/**
 * A road where no houses stand: a piece every so many metres (`every`, more or less), now on the one side and now on the
 * other, just off its edge. Metres are along the road from where it begins. Where the ground is taken, too steep or under
 * water it stands a few steps on.
 */
export function* layWayside(ground: StreetGround, { name, from, to, every, pieces }: Pick<RowStreet, 'name' | 'from' | 'to' | 'every' | 'pieces'>): Steps<void> {
  const road = ground.road(name);
  let [side, k] = [1, 0];
  for (let at = from; at < to; ) {
    yield;
    const way = ground.on(road, 's', at);
    const [things, deep] = pieces[k % pieces.length];
    if (way && !ground.meets(road, way.x, way.z, 6)) {
      const [wx, wz] = [-way.dz * side, way.dx * side];
      const off = road.width / 2 + deep + 0.3;
      const [x, z] = [way.x + wx * off, way.z + wz * off];
      if (ground.dry(x, z) && ground.clear(x, z, deep) && ground.stand(x, z, facing(-wx, -wz), things)) {
        k++;
        side = -side;
        at += every * (0.8 + 0.4 * diceAt(x, z, 31)());
        continue;
      }
    }
    at += 4;
  }
}
