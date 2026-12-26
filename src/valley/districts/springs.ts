import type { Steps } from '../../steps';
import { lamps, pines, seat, sign, wood, type Told } from '../dressHousesFront';
import { townOf } from '../dressHousesStories';
import { facing, type Stood, type StreetGround } from '../dressStreetGround';
import { lamp, lantern, put, seat as resting, stack, trunks } from '../dressStreetGroups';
import { layRow, layWayside, reach, type Piece } from '../dressStreetRows';
import { CUTTING } from '../landmarksSites';
import type { District } from './district';
import { BATHING, bathTubs, cooling, dryTowels, FELLED, flume, forGuests, heaped, ICED, icePile, iceSledge, leak, oldSnow, redParasol, sawyers, sheers, towelRack, tubPile } from './springsThings';

/**
 * The hot springs, the white mountain, the lake, the falls, the moor, the northern cliffs: the one mountain in the valley that
 * can be driven right round. What it is known by is steam (steam.ts), red inns in dark cedars, old snow, and one long look at
 * the mountain; its sights are in landmarksSprings.ts, and where trees are kept off for a view, in clearings.ts.
 *
 *   - Steam Street is narrow, and full: every second inn has something at its door, a flume of hot water crosses over it
 *     three times, and twice a bath house has its tubs out to the middle of the street. At its corner there is no house on the
 *     outside: there one looks across the steaming field, and nothing stands where a slide ends.
 *   - The moor is empty. There are three cairns to be counted, and the mountain.
 *   - The ring round the mountain is for driving. At its edge lies old snow; the outsides of its bends have a lamp each few
 *     metres, so that they can be read at night; along the lake there is ice on its way to the road, to be steered round.
 *   - Under the northern cliffs the woodcutters have their trunks out, now from the left and now from the right.
 */

const INNS: Told[] = [
  // (As many have nothing but their lamps as have something: it is a quiet place.)
  [6, (f) => lamps(f, 2, 1.25)],
  [2, (f) => (lamps(f, 2, 1.25), pines(f))],
  [2, (f) => (lamps(f, 2, 1.25), bathTubs(f), forGuests(f))],
  [2, (f) => (lamps(f, 2, 1.25), dryTowels(f), bathTubs(f))],
  [2, (f) => (lamps(f, 2, 1.25), redParasol(f))],
  [1, (f) => (lamps(f, 2, 1.25), sign(f), wood(f))],
];

/** What lies at the edge of a road through the woods: seen from far enough for the next one to be in sight when one goes by. */
const WOODMEN: Piece[] = [[trunks, 0.9], [lantern, 0.6], [sawyers, 0.9], [[...put(trunks, -1.5), ...put(sheers, 1.2, 0.2)], 1.6], [stack(1.1, 2.7), 1.1]];

/** Something across a street from house to house at `x`, or a few steps from there; null where no two houses face each other. */
function* layFlumes(ground: StreetGround): Steps<void> {
  const road = ground.road('Steam Street');
  let side = 1;
  for (const wanted of [-860, -960, -1040]) {
    for (const more of [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6]) {
      yield;
      const way = ground.on(road, 'x', wanted + more);
      if (!way) continue;
      const { x, z, dx, dz } = way;
      const two = [ground.front(x, z, -dz, dx), ground.front(x, z, dz, -dx)];
      if (!two.every((each) => each && each.lot.kind === 'row' && each.lot.floors > 1)) continue;
      const floor = ground.height(x, z);
      // (It lies on the lower roof over the ground floor, or is let into the wall where that is higher; and it runs down toward one side.)
      const [one, other] = two.map((each) => ({ far: each!.far, y: Math.max(5, Math.min(5.7, each!.lot.level + 5.35 - floor)) }));
      const tip = side * 0.16;
      const half = (one.far + other.far) / 2;
      const off = (one.far - other.far) / 2;
      ground.stand(x - dz * off, z + dx * off, facing(dx, dz), [{ make: (b, at) => flume(b, at, half, one.y + tip, other.y - tip), weighs: 150, feet: [], y: floor, itself: true }]);
      // What it loses runs into a tub, on the side toward which it falls.
      const out = Math.min(half - 1.3, 3.7) * side;
      ground.stand(x + dz * out, z - dx * out, 0, leak((one.y + other.y) / 2 - 0.1));
      side = -side;
      break;
    }
  }
}

/** A lamp every so many metres along the outside of a bend, from one place on a road to another. */
function* layBend(ground: StreetGround, name: string, from: number, to: number, every = 15, things: Stood[] = lamp): Steps<void> {
  const road = ground.road(name);
  for (let at = from; at <= to; at += every) {
    yield;
    const [before, way, after] = [ground.on(road, 's', at - 12), ground.on(road, 's', at), ground.on(road, 's', at + 12)];
    if (!before || !way || !after || ground.meets(road, way.x, way.z, 4)) continue;
    // (To the left or to the right, as the road turns the other way.)
    const out = before.dx * after.dz - before.dz * after.dx > 0 ? -1 : 1;
    // (Behind the fence, where the road has a shoulder to slide on.)
    const shoulder = ground.shoulder(road, at, out);
    const off = road.width / 2 + 0.75 + (shoulder > 0.5 ? shoulder + 1.7 : 0);
    const [x, z] = [way.x - way.dz * out * off, way.z + way.dx * out * off];
    if (ground.clear(x, z, 0.3)) ground.stand(x, z, 0, things);
  }
}

/** The steaming field, from the street's side: what the bathers have left on the grass. Nothing at the corner, where a slide ends. */
function layField(ground: StreetGround): void {
  const field = ground.sight('spring_field');
  ground.adorn(field, [...put(tubPile([3, 2, 1]), -9.5, -9.6, Math.PI), ...put(towelRack(2.8), -5.4, -10, Math.PI - 0.1), ...put(cooling, -1.6, -9.7, Math.PI)]);
  ground.adorn(field, [...put(resting, 14.6, 5.6, 2), ...put(tubPile([2, 1]), 15.4, -5.4, 1.9), ...put(lantern, 13.8, -8.4)]);
}

/** Old snow along the ring behind the cutting, where the mountain's shadow falls: on the slope's side mostly, and thinning out. */
function* laySnow(ground: StreetGround): Steps<void> {
  const road = ground.road('The white mountain road');
  let k = 0;
  for (let at = CUTTING.to + 16; at < 2250; at += 13 + 9 * Math.abs(at - 1830) / 420 + 5 * (k % 3)) {
    yield;
    k++;
    const way = ground.on(road, 's', at);
    if (!way || ground.meets(road, way.x, way.z, 5)) continue;
    const size = 1.05 + 0.35 * ((k * 7) % 5) / 4;
    // (The road runs west and then south there, and the mountain is on its left.)
    const side = k % 4 === 2 ? 1 : -1;
    const off = road.width / 2 + 0.7 * size;
    const [x, z] = [way.x - way.dz * side * off, way.z + way.dx * side * off];
    if (ground.free(x, z, 0.8)) ground.stand(x, z, facing(way.dz * side, -way.dx * side), oldSnow(size));
  }
}

/**
 * The last three hundred metres before the cutting: heaps at both edges, knee high at first and at the end as high as the walls
 * begin. One sees for seven seconds that something is coming, where there was only the same wood on the left and on the right.
 */
function* layHeaps(ground: StreetGround): Steps<void> {
  const road = ground.road(CUTTING.road);
  const [from, to] = [1340, CUTTING.from - 4];
  for (let at = from, k = 0; at < to; at += 17 - 6 * ((at - from) / (to - from)), k++) {
    yield;
    const way = ground.on(road, 's', at);
    if (!way) continue;
    const grown = (at - from) / (to - from);
    const side = k % 2 ? 1 : -1;
    const [r, high] = [1.5 + 1.3 * grown + 0.4 * ((k * 5) % 3) / 2, 0.55 + 1.25 * grown + 0.3 * ((k * 7) % 4) / 3];
    const off = road.width / 2 + 0.72 * r;
    const [x, z] = [way.x - way.dz * side * off, way.z + way.dx * side * off];
    if (ground.free(x, z, 0.8)) ground.stand(x, z, facing(way.dz * side, -way.dx * side), heaped(r, high, k));
  }
}

/** The road by the lake: ice that is brought up and driven off, and nothing within the look over the water from the lookout. */
function* layIce(ground: StreetGround): Steps<void> {
  const road = ground.road('The white mountain road');
  for (const [at, side] of [[4420, -1], [4325, 1], [4215, -1], [3700, 1], [3600, -1]]) {
    yield;
    const way = ground.on(road, 's', at);
    if (way) reach(ground, way, side, ICED);
  }
  // Before the hut, off the road: a sledge that is being unloaded.
  ground.stand(-2110.8, -891.4, 0.2, iceSledge);
  ground.stand(-2091.4, -891.6, -0.1, icePile);
  ground.stand(-2114.6, -890.4, 0, stack(1.1, 2.4));
}

export const springs: District = {
  name: 'springs',
  title: 'The hot springs, the white mountain, the lake, the falls, the moor, the northern cliffs',
  ground: [[-2800, -2520, -720, -560], [-720, -2520, 760, -1720], [760, -2520, 1720, -1360]],
  // Its quarters: springs (the inns along Steam Street and the springs ring, the tea houses on the way up, the ice cutters' hut).
  stories: {
    // (On its open side an inn has the wood it heats its water with.)
    springs: { ...townOf(INNS), side: (f) => (f.roll() < 0.5 ? wood(f) : bathTubs(f)), free: { shop: [[2, (f) => (lamps(f, 2, 1.1), redParasol(f))], [1, (f) => (lamps(f, 2, 1.1), seat(f, true), forGuests(f))]] } },
  },
  *lay(ground) {
    yield* layRow(ground, {
      name: 'Steam Street',
      axis: 'x',
      from: -790,
      to: -905,
      narrows: [[-826, -1, BATHING]],
      pieces: [[tubPile([2, 1]), 0.5], [towelRack(1.9), 0.45], [cooling, 0.5]],
      every: 34,
      over: 'lanterns',
      overEvery: 46,
    });
    yield* layRow(ground, {
      name: 'Steam Street',
      axis: 'x',
      from: -958,
      to: -1078,
      narrows: [[-1006, 1, BATHING]],
      pieces: [[towelRack(1.9), 0.45], [tubPile([2, 1]), 0.5], [cooling, 0.5]],
      every: 34,
      over: 'lanterns',
      overEvery: 46,
    });
    yield* layFlumes(ground);
    layField(ground);
    yield;
    yield* layHeaps(ground);
    yield* laySnow(ground);
    yield* layIce(ground);
    // The bends of the ring that are met at speed: down to the broken ground, over it, and out of it again.
    for (const [from, to] of [[2380, 2470], [2505, 2600], [2690, 2790], [2830, 2905]]) yield* layBend(ground, 'The white mountain road', from, to, 16);
    // The turns of the cloud road.
    for (const bend of yield* cloudBends(ground)) yield* layBend(ground, 'The cloud road', bend - 16, bend + 16, 10.6);
    // On the way up to the mountain, thirty-five seconds of cedars: a pair of stone lanterns on either side of each gap through which it is seen, and between them what the woodcutters have left.
    const up = ground.road('The white mountain road');
    for (const at of [130, 330, 535, 700, 1000, 1215]) {
      yield;
      const way = ground.on(up, 's', at);
      if (way && !ground.meets(up, way.x, way.z, 9)) for (const side of [1, -1]) ground.stand(way.x - way.dz * side * (up.width / 2 + 1.1), way.z + way.dx * side * (up.width / 2 + 1.1), facing(way.dz * side, -way.dx * side), lantern);
    }
    yield* layWayside(ground, { name: 'The white mountain road', from: 150, to: 1330, every: 155, pieces: WOODMEN });
    yield* layWayside(ground, { name: 'The cliff road', from: 790, to: 1740, every: 120, pieces: WOODMEN });
    // The woodcutters under the cliffs.
    const cliff = ground.road('The cliff road');
    for (const [k, at] of [312, 407, 502, 597, 692].entries()) {
      yield;
      const way = ground.on(cliff, 's', at);
      if (!way) continue;
      const side = k % 2 ? 1 : -1;
      reach(ground, way, side, FELLED);
      if (k % 2) continue;
      const off = cliff.width / 2 + 1.4;
      const on = ground.on(cliff, 's', at + 16);
      if (on) ground.stand(on.x + on.dz * off * side * -1, on.z + on.dx * off * side, facing(on.dz * side, -on.dx * side), sawyers);
    }
  },
};

/** Where the cloud road turns back on itself: the places at which its way has changed the most over thirty metres. */
function* cloudBends(ground: StreetGround): Steps<number[]> {
  const road = ground.road('The cloud road');
  const long = ground.long(road);
  const turns: Array<[at: number, much: number]> = [];
  for (let at = 20; at < long - 20; at += 8) {
    yield;
    const [one, two] = [ground.on(road, 's', at - 15), ground.on(road, 's', at + 15)];
    if (one && two) turns.push([at, Math.acos(Math.max(-1, Math.min(1, one.dx * two.dx + one.dz * two.dz)))]);
  }
  return turns.filter(([at, much]) => much > 1.05 && turns.every(([other, more]) => Math.abs(other - at) > 34 || more < much || (more === much && other >= at))).map(([at]) => at);
}
