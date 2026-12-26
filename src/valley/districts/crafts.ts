import type { Steps } from '../../steps';
import { INDIGO, MOSS, PERSIMMON } from '../../town/props';
import type { StreetGround } from '../dressStreetGround';
import { bales, basketPile, cart, casks, cloths, curtain, mark, put, stack, trunks, type Reach } from '../dressStreetGroups';
import { hang, layRow, reach, type RowStreet } from '../dressStreetRows';
import { UNDYED } from '../dressStreetThings';
import { bags, bowls, boxes, cakes, clay, dips, hanks, OVER_INDIGO, OVER_INK, OVER_LACQUER, OVER_LANTERNS, OVER_SALT, OVER_SILK, OVER_THREAD, pots, salt, thread, trays } from './craftsThings';
import { farFrom, type Box } from './district';
import { lanterns, willow } from './harbourThings';

/**
 * The streets of one trade each: the four lanes east of the castle's moat, and the four that lead from the river road
 * through the post town. They were eight rows of brown boards that nobody could tell apart. Now each has its two colours, at
 * its sides and over it, and what stands there is light and goes to pieces well:
 *
 *   Salt Lane is white, Ink Lane black, Silk Lane every colour there is, Lacquer Lane red in black; Lantern Street glows,
 *   Weaver Street is green and pale, Dyer Street blue, Potter Street brown as clay.
 *
 * They are eight and nine metres wide, so everything stays close to the walls, now on the one side and now on the other.
 */

/** Metres are along the lane from Outer moat street, where each begins. */
const LANES: RowStreet[] = [
  { name: 'Salt Lane', axis: 's', corner: 13, from: 26, to: 198, every: 15, over: OVER_SALT, overEvery: 26, pieces: [[salt, 0.55], [bags([3, 2, 1]), 0.42], [salt, 0.55], [bags([4, 3]), 0.42], [mark(INDIGO, UNDYED), 0.3], [bags([2, 1]), 0.42]] },
  { name: 'Ink Lane', axis: 's', corner: 13, from: 16, to: 112, every: 13, over: OVER_INK, overEvery: 24, pieces: [[cakes(3), 0.5], [basketPile([2, 1]), 0.45], [cakes(2.2), 0.5], [casks([2, 1]), 0.45]] },
  { name: 'Silk Lane', axis: 's', corner: 13, from: 18, to: 104, every: 12, over: OVER_SILK, overEvery: 21, pieces: [[hanks(3.4), 0.45], [trays(3), 0.45], [hanks(2.6, 2), 0.45], [trays(2), 0.45], [hanks(3, 4), 0.45]] },
  { name: 'Lacquer Lane', axis: 's', corner: 13, from: 18, to: 154, every: 14, over: OVER_LACQUER, overEvery: 24, pieces: [[bowls(2.8), 0.45], [boxes([3, 2, 1]), 0.45], [bowls(2.2), 0.45], [boxes([4, 3, 1]), 0.45], [mark(PERSIMMON, UNDYED), 0.3]] },
];
/** And from the river road, which each of the four leaves. */
const POST: RowStreet[] = [
  { name: 'Lantern Street', axis: 's', corner: 13, from: 24, to: 318, every: 24, over: OVER_LANTERNS, overEvery: 27, pieces: [[lanterns(3, PERSIMMON), 0.5], [basketPile([3, 2]), 0.45], [lanterns(2.2, INDIGO), 0.5], [mark(PERSIMMON, UNDYED), 0.3]] },
  { name: 'Weaver Street', axis: 's', corner: 13, from: 24, to: 318, every: 20, over: OVER_THREAD, overEvery: 30, pieces: [[thread([4, 3]), 0.45], [cloths([MOSS, MOSS]), 0.95], [thread([3, 2, 1]), 0.45], [basketPile([3, 2]), 0.45], [curtain(3, [MOSS, UNDYED, MOSS]), 0.45]] },
  { name: 'Dyer Street', axis: 's', corner: 13, from: 24, to: 318, every: 19, over: OVER_INDIGO, overEvery: 26, pieces: [[dips, 0.5], [cloths([INDIGO, INDIGO, INDIGO]), 0.95], [dips, 0.5], [casks([3, 2]), 0.45], [curtain(3, [INDIGO, UNDYED, INDIGO]), 0.45]] },
  { name: 'Potter Street', axis: 's', corner: 13, from: 24, to: 318, every: 13, pieces: [[clay([1.7, 1.3, 1.6, 1.2]), 0.45], [pots, 0.42], [clay([1.2, 1.8, 1.3]), 0.45], [mark(PERSIMMON, UNDYED), 0.3], [cart('crates'), 0.8], [pots, 0.42], [clay([1.5, 1.5, 1.1, 1.8, 1.2]), 0.45], [trunks, 0.8]] },
];

/** The lanes run out of the samurai's ground into the harbour's, 400 m east: each of the two districts lays its own part of them. */
const EDGE = 400;
export function* layCraftLanes(ground: StreetGround, part: 'west' | 'east'): Steps<void> {
  for (const street of LANES) {
    const edge = EDGE - ground.road(street.name).x[0];
    yield* layRow(ground, part === 'west' ? { ...street, to: Math.min(street.to, edge) } : { ...street, from: Math.max(street.from, edge + 6) });
  }
}
export function* layPostCrafts(ground: StreetGround): Steps<void> {
  for (const street of POST) yield* layRow(ground, street);
}

// ---- The outer side of Outer moat street.

/** One heap of a trade between two tall banners, close to the outer wall: nothing of it comes nearer to the street's middle than four metres. Told from the street's left edge. */
const between = (dye: number, things: Reach): Reach => [...things, ...put(mark(dye, UNDYED, 6.2), -6, 5.2), ...put(mark(dye, UNDYED, 6.2), -6, -5.2)];
const WAITING: Reach[] = [
  between(INDIGO, [...put(casks([3, 2, 1]), -5.4, 1), ...put(casks([2, 1]), -5.6, -2)]),
  between(MOSS, [...put(willow, -5.8, 0)]),
  between(INDIGO, [...put(bales([3, 2, 1]), -5.4, 1.2), ...put(stack(1, 2.7), -5.7, -1.8)]),
  between(MOSS, [...put(basketPile([3, 2, 1]), -5.5, 1), ...put(basketPile([2, 1]), -5.6, -1.4)]),
];
/** Metres from one to the next, and from one to the next line of lanterns, which hangs half way between two of them where houses stand on both sides. */
const APART = 122;
/**
 * Two kilometres of one even bend with nothing in it: the ground stays free, for it is there to be held in one slide. But a driver
 * counts what goes by, and here nothing did. So every hundred and twenty metres something waits at the outer wall between two
 * banners, and between them lanterns hang across. It runs through the ground of three districts: each lays what lies in its own.
 */
export function* layMoatSide(ground: StreetGround, mine: readonly Box[]): Steps<void> {
  const road = ground.road('Outer moat street');
  const long = ground.long(road);
  for (let k = 0; k * APART + 40 < long - 60; k++) {
    // (Where a street comes in, a few steps on.)
    for (const more of [0, 6, -6, 12, -12, 18, -18, 24, -24]) {
      yield;
      const way = ground.on(road, 's', k * APART + 40 + more);
      if (!way || farFrom(mine, way.x, way.z) > 0 || ground.meets(road, way.x, way.z, 11)) continue;
      // (It goes round with the castle on its right, so its left is the outer side. On the squares there is no wall to stand against.)
      if (!ground.front(way.x, way.z, way.dz, -way.dx, 13)) continue;
      reach(ground, way, -1, WAITING[k % WAITING.length]);
      break;
    }
    for (const more of [0, 5, -5, 10, -10, 15, -15]) {
      yield;
      const at = (k + 0.5) * APART + 40 + more;
      const way = ground.on(road, 's', at);
      if (way && farFrom(mine, way.x, way.z) === 0 && !ground.meets(road, way.x, way.z, 3) && hang(ground, { name: road.name, axis: 's', over: 'lanterns' }, at, k)) break;
    }
  }
}
