import type { Steps } from '../../steps';
import { barrels, lamps, leaning, seat, wood, type Told } from '../dressHousesFront';
import { CALM } from '../dressHousesStories';
import type { OnWay, Stood, StreetGround } from '../dressStreetGround';
import { aside, bales, basketPile, cart, DYED, lamp, lantern, LOADING, put, ROLLED, stack, trunks, type Reach } from '../dressStreetGroups';
import { layWayside, reach, type Piece } from '../dressStreetRows';
import { farFrom, type District } from './district';
import { bendLight, bundle, dryPersimmons, loose, rice, sacks, sheaf, strawByTheDoor, strawLoad, tea, threshed } from './hillsThings';

/**
 * The west and the south: low down water and straw, above them red gates in dark cedar, maples on the passes. It is the
 * country, so most of its roads have nothing beside them, and the silver grass, the cedars and the road to the cliff
 * shrine have nothing on purpose. What there is:
 *
 *   - On the long roads something reaches in from the edge every hundred metres or so, from the left and from the right
 *     in turn: what is brought in from the fields and out of the woods there. Whoever sees it early goes round without
 *     braking; it bursts, and there are always five metres beside it.
 *   - The maple hairpins are counted: one lantern outside the first bend, two outside the second, up to six. They stand
 *     where a car that is too fast goes, so they are light, and what is behind them is grass.
 *   - On the shrine touge a lantern stands outside every bend that has to be braked for, and red ones all round those that
 *     are slid through (slides.ts), beyond the shoulder and the fence.
 *   - Straw lies in both ends of the open barn beside the dike road: the way through is the short one, and the nicest.
 *
 * The flooded steps, the stilt temple and the long fall are landmarks: landmarksHills.ts.
 */

// ---- At the doors.

const FARMS: Told[] = [
  // (Two in three have nothing, or a broom: a hamlet is quiet, and what the others have is seen the better.)
  [6, CALM],
  [1.4, dryPersimmons],
  [1, (f) => (dryPersimmons(f), threshed(f))],
  [1, (f) => (strawByTheDoor(f), wood(f))],
  [0.8, (f) => (wood(f), leaning(f))],
  [0.8, (f) => (threshed(f), barrels(f, 1))],
];

/** Where a load is taken up or handed over: these two keep their doors free for the car, and have only their lamps. */
const HANDS_OVER: Array<[x: number, z: number]> = [[-1313, 512], [-1780, 852]];
/** All of them are lit, and have a red bench out: a tea house on a pass is seen by that from the last bend before it. */
const TEA_HOUSES: Told[] = [
  [1, (f) => {
    lamps(f, 2, 1.35);
    const { x, z } = f.lot;
    if (HANDS_OVER.some(([hx, hz]) => Math.hypot((x[0] + x[1]) / 2 - hx, (z[0] + z[1]) / 2 - hz) < 8)) return;
    seat(f, true);
    const t = f.roll();
    if (t < 0.5) seat(f, true);
    else if (t < 0.8) barrels(f, 1);
  }],
];

// ---- Places along a road.

/** Where a road comes nearest to a place, heading for its end. */
function nearest(ground: StreetGround, name: string, x: number, z: number): OnWay {
  const road = ground.road(name);
  let best: OnWay = { x, z, dx: 0, dz: -1 };
  let least = Infinity;
  for (let i = 0; i + 1 < road.x.length; i++) {
    const [ex, ez] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(ex, ez) || 1;
    const t = Math.max(0, Math.min(1, ((x - road.x[i]) * ex + (z - road.z[i]) * ez) / (long * long)));
    const [px, pz] = [road.x[i] + ex * t, road.z[i] + ez * t];
    const far = Math.hypot(px - x, pz - z);
    if (far < least) (least = far), (best = { x: px, z: pz, dx: ex / long, dz: ez / long });
  }
  return best;
}

/** The way a road turns within thirty metres, radians: more than 0 is to the right of whoever drives to its end. */
function turnAt(ground: StreetGround, name: string, at: number): number {
  const road = ground.road(name);
  const [a, b] = [ground.on(road, 's', at - 15), ground.on(road, 's', at + 15)];
  return a && b ? Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz) : 0;
}
/** The side a car goes off there that is too fast: 1 is the right. */
const outside = (ground: StreetGround, name: string, at: number): number => (turnAt(ground, name, at) > 0 ? -1 : 1);

interface Bend {
  /** Its middle, metres along the road, and the way there. */
  at: number;
  way: OnWay;
  /** The side a car goes off that is too fast: 1 is the right of whoever drives to the road's end. */
  out: number;
}
/** The bends of a road that turn by more than so much (radians) within thirty metres, in order from its beginning. One that turns in two halves is one. */
function* bendsOf(ground: StreetGround, name: string, sharp: number, apart: number): Steps<Bend[]> {
  const road = ground.road(name);
  const long = ground.long(road);
  const bends: Array<Bend & { by: number }> = [];
  for (let at = 18; at < long - 18; at += 4) {
    if (at % 32 < 4) yield;
    const way = ground.on(road, 's', at);
    const by = turnAt(ground, name, at);
    if (!way || Math.abs(by) < sharp) continue;
    const last = bends[bends.length - 1];
    const next = { at, way, out: by > 0 ? -1 : 1, by };
    if (last && at - last.at < apart && last.out === next.out) {
      if (Math.abs(by) > Math.abs(last.by)) bends[bends.length - 1] = next;
    } else bends.push(next);
  }
  return bends;
}

/** So far beside a road's middle, looking to it. `side` 1 is the right of whoever drives to its end. */
const beside = (ground: StreetGround, { x, z, dx, dz }: OnWay, side: number, off: number, things: Stood[]): boolean =>
  ground.stand(x - dz * side * off, z + dx * side * off, Math.atan2(dz * side, -dx * side), things);

// ---- What reaches into a road.

/** The same, so far from the middle: on a road of ten metres its end is on the middle or a little short of it, and five metres stay. */
const back = (things: Reach, by: number): Reach => things.map((thing) => ({ ...thing, x: (thing.x ?? 0) - by }));

const FELLED: Reach = [...put(trunks, -0.95, 0.2), ...put(sheaf(4), -0.4, -1.3), ...put(strawLoad, -4.4, 0, 0.1), ...put(trunks, -7.4, -0.2)];
const BURNT: Reach = [...put(sacks([5, 4, 3, 2]), -0.8, 0.1), ...put(sacks([4, 3, 2]), -4, -0.3), ...put(stack(1.15, 2.9), -6.4, 0)];
const STRAW: Reach = [...put(strawLoad, -0.9, 0, 0.12), ...put(stack(1.15, 2.8), -3.6, 0.3), ...put(bales([3, 2, 1]), -5.6, 0.1), ...put(stack(1.3, 3.1), -7.6, -0.3)];
const REAPED: Reach = [...put(rice(3.4), -1.9, 0.1, 0.06), ...put(rice(3.2), -5.3, -0.4, -0.08)];
const REAPED_LOW: Reach = [...put(rice(3.4), -1.9, 0), ...put(stack(0.95, 2.4), -4.4, 0.2), ...put(basketPile([3, 2]), -5.9, 0.3)];
const CUT: Reach = [...put(bundle(3.6), -2, 0.2), ...put(sheaf(4.4), -4.4, -0.4), ...put(sheaf(3.8), -5.6, 0.4)];
const RAFTED: Reach = [...put(trunks, -2, 0.2), ...put(sheaf(3.8), -4.4, -0.3), ...put(trunks, -6, 0.2)];

/** Several along one road: where, from which side of whoever drives to the road's end, and what. */
function* reaches(ground: StreetGround, name: string, all: Array<[x: number, z: number, side: number, things: Reach]>): Steps<void> {
  for (const [x, z, side, things] of all) {
    yield;
    reach(ground, nearest(ground, name, x, z), side, things);
  }
}

const FETCHED: Piece[] = [[trunks, 0.9], [strawLoad, 0.9], [sacks([4, 3, 2]), 0.5], [stack(1.2, 2.9), 1.1], [bundle(3.6), 0.6]];

function* layLongRoads(ground: StreetGround): Steps<void> {
  // The south of the great ring, forty-eight seconds through the woods: what the woodcutters and the charcoal burners bring to the road.
  // (The last two end short of the middle: there one comes out of a bend on a line that ran over the tip of what lay there.)
  yield* reaches(ground, 'The valley ring', [[-841, 1172, 1, FELLED], [-612, 1282, -1, BURNT], [-105, 1266, 1, STRAW], [110, 1270, -1, back(FELLED, 4)], [270, 1303, 1, back(BURNT, 3.8)]]);
  // Before that, from the last bridge to the cedars, and after it: the same people's loads at the edge, ready to be fetched.
  // Twice they stand in pairs, one from the left and the next from the right, to be steered through; and between the two pairs one drives round the old cedar (ringCedar).
  yield* reaches(ground, 'The valley ring', [[-1194, 615, 1, STRAW], [-1181, 678, -1, BURNT], [-1140, 858, -1, FELLED], [-1114, 917, 1, STRAW]]);
  yield* layWayside(ground, { name: 'The valley ring', from: 1500, to: 2230, every: 125, pieces: FETCHED });
  // Between the fields south of the city: the rice hangs at the road, where the wind goes.
  yield* reaches(ground, 'The west fields road', [[-440, 260, -1, REAPED_LOW], [-440, 440, 1, REAPED], [-440, 530, -1, REAPED_LOW]]);
  yield* reaches(ground, 'The river road', [[-490, -345, 1, CUT], [-580, -345, -1, RAFTED]]);
}

/** The west of the river road and of Upper Post Street, and the beginning of the west fields road, which lie on the ground of the stretch: that one's file asks for them. */
export function* layWestRoads(ground: StreetGround): Steps<void> {
  yield* reaches(ground, 'The river road', [[-265, -345, 1, RAFTED], [-385, -345, -1, CUT]]);
  yield* reaches(ground, 'The west fields road', [[-440, 170, 1, REAPED]]);
  yield* reaches(ground, 'Upper Post Street', [[-60, -215, 1, aside(LOADING)], [-140, -215, -1, aside(ROLLED)], [-265, -215, 1, back(DYED, 2.2)], [-385, -215, -1, aside(LOADING)]]);
}

/**
 * The valley ring between the end of the grass road and the row of lanterns, where the wood opens: the harvest is brought to the road
 * from both sides, a load every forty metres, so that at speed one swings from side to side four times. Each ends short of the
 * middle: whoever goes straight on is not stopped. It lies on the coast's ground, whose file asks for it.
 */
export function* layHarvest(ground: StreetGround): Steps<void> {
  yield* reaches(ground, 'The valley ring', [[318, 1320, -1, back(STRAW, 2.8)], [357, 1331, 1, back(REAPED, 1.6)], [396, 1340, -1, back(REAPED_LOW, 1.6)], [435, 1346, 1, back(STRAW, 2.8)]]);
}

// ---- The passes.

/** Where the six hairpins begin to turn, metres from the road's own beginning at the tea house. */
const HAIRPINS = [40, 258, 542, 850, 1082, 1160];

function* layPasses(ground: StreetGround): Steps<void> {
  // The hairpins, counted. (The lanterns stand along the bend's first half, beyond its fence, where one looks when braking for it.)
  const road = ground.road('The maple hairpins');
  for (const [n, at] of HAIRPINS.entries()) {
    const out = outside(ground, 'The maple hairpins', at);
    for (let i = 0; i <= n; i++) {
      yield;
      const here = at + (i - n / 2) * 4.2;
      const way = ground.on(road, 's', here);
      if (way) beside(ground, way, out, road.width / 2 + 2.9 + ground.shoulder(road, here, out), bendLight(3, true));
    }
  }
  for (const [name, sharp] of [['The shrine touge', 0.5], ['The high terraces', 0.5], ['The falls road', 0.5]] as const) {
    const winding = ground.road(name);
    const slides = ground.slides(winding);
    for (const bend of yield* bendsOf(ground, name, sharp, 40)) {
      yield;
      if (slides.some((slide) => bend.at > slide.from - 10 && bend.at < slide.to + 10)) continue;
      beside(ground, bend.way, bend.out, winding.width / 2 + 2.6, bendLight(2.6));
    }
    // Where there is room to slide the lanterns wear red, as the gates of this road do, and stand all round the outside: the first of them as one comes, from either end, right ahead.
    for (const { from, to, out } of slides) {
      const many = Math.max(3, Math.round((to - from) / 18));
      for (let k = 0; k <= many; k++) {
        yield;
        const at = from + ((to - from) * k) / many;
        const way = ground.on(winding, 's', at);
        const off = winding.width / 2 + 2.9 + ground.shoulder(winding, at, out);
        // (Not in the mouth of the road to the cliff shrine, which leaves this one outside a bend.)
        if (way && !ground.meets(winding, way.x - way.dz * out * off, way.z + way.dx * out * off, 2.4)) beside(ground, way, out, off, bendLight(3, true));
      }
    }
  }
}

// ---- Below, on the dike road.

function* layDikes(ground: StreetGround): Steps<void> {
  // A light at each of its six corners, on the outside: they come up out of a level field, and at dusk nothing else says where the road goes.
  for (const bend of yield* bendsOf(ground, 'The dike road', 0.7, 60)) {
    yield;
    for (const off of [6.4, 7.6, 9]) if (beside(ground, bend.way, bend.out, off, lantern)) break;
  }
  // Straw in both ends of the barn that the car can go through.
  const barn = ground.sight('hide_barn');
  const heaps = (s: number) => [...put(loose(1.3, 1.7), -0.8, s * 5.6), ...put(loose(1.15, 1.4), 1, s * 6.3), ...put(loose(0.95, 1.1), 0.2, s * 4.4)];
  // (By its height over the barn's floor: that says nobody is to ask whether the ground is free, for it is in a short cut's way on purpose.)
  for (const s of [-1, 1]) ground.adorn(barn, heaps(s).map((heap) => ({ ...heap, y: 0.05 })));
}

// ---- One thing now and then, where a road runs through fields that are being harvested. Nowhere else: the woods have their trees.

const HARVEST: Piece[] = [[rice(3.2), 0.6], [stack(1.15, 2.8), 1], [bales([3, 2]), 0.5], [rice(3, 1), 0.6], [strawLoad, 0.9], [stack(0.95, 2.3), 0.9]];
const PICKED: Piece[] = [[tea, 0.7], [basketPile([3, 2, 1]), 0.45], [tea, 0.7], [cart('bales'), 0.8]];

function* layFields(ground: StreetGround): Steps<void> {
  // (The dike road's own fields are green with tea in its second square, and rice in the first.)
  yield* layWayside(ground, { name: 'The dike road', from: 40, to: 540, every: 74, pieces: HARVEST });
  yield* layWayside(ground, { name: 'The dike road', from: 610, to: 1040, every: 70, pieces: PICKED });
  // In the bamboo nothing but a few low lights, so that at dusk the way through can be found at all.
  yield* layWayside(ground, { name: 'Through the bamboo', from: 30, to: 370, every: 62, pieces: [[lantern, 0.7]] });
  yield* layWayside(ground, { name: 'The hay road', from: 30, to: 420, every: 90, pieces: [[stack(1.25, 3), 1.1], [strawLoad, 0.9], [stack(1.1, 2.6), 1]] });
  yield* layWayside(ground, { name: 'The west fields road', from: 640, to: 1050, every: 130, pieces: HARVEST });
  // Two lamps where a road of the country begins or ends at another: at dusk one sees by them that there is a way to turn into.
  for (const name of ['The dike road', 'The terrace sweep', 'The hay road', 'The grass road', 'The shrine touge', 'The gate road', 'The maple hairpins', 'The high terraces', 'The falls road', 'The river road', 'The west fields road']) {
    const road = ground.road(name);
    const long = ground.long(road);
    for (const at of [16, long - 16]) {
      const way = ground.on(road, 's', at);
      yield;
      if (way && farFrom(ground.ground, way.x, way.z) < 8) for (const side of [-1, 1]) beside(ground, way, side, road.width / 2 + 0.9, lamp);
    }
  }
}

export const hills: District = {
  name: 'hills',
  title: 'The terraces, the tea, the steep-roofed hamlet, the bamboo, the shrine touge, the gate road, the stilt temple, the maple hairpins, the cliff shrine, the silver grass, the southern woods, the west fields and the west highway',
  ground: [[-2800, -560, -720, -480], [-2800, -480, -480, 2000], [-480, 200, -240, 2000], [-240, 560, 280, 2000]],
  // Its quarters: farms (each house stands by itself: `free`) and tea (the tea houses on the passes, which do too).
  stories: {
    farms: { free: { plain: FARMS } },
    tea: { free: { shop: TEA_HOUSES } },
  },
  *lay(ground) {
    yield* layLongRoads(ground);
    yield* layPasses(ground);
    yield* layDikes(ground);
    yield* layFields(ground);
  },
};
