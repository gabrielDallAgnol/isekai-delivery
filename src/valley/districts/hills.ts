import type { Steps } from '../../steps';
import { INDIGO, MADDER } from '../../town/props';
import type { OnWay, Stood, StreetGround } from '../dressStreetGround';
import { bales, basketPile, cart, DYED, lantern, LOADING, put, ROLLED, seat, stack, trunks, water, type Reach } from '../dressStreetGroups';
import { reach } from '../dressStreetRows';
import { UNDYED } from '../dressStreetThings';
import type { District } from './district';
import { bendLight, bundle, loose, rice, sacks, sheaf, strawLoad, tea } from './hillsThings';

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
 *   - On the shrine touge a lantern stands outside every bend that has to be braked for.
 *   - Straw lies in both ends of the open barn beside the dike road: the way through is the short one, and the nicest.
 *
 * The flooded steps, the stilt temple and the long fall are landmarks: landmarksHills.ts.
 */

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

function* layLongRoads(ground: StreetGround): Steps<void> {
  // The south of the great ring, forty-eight seconds through the woods: what the woodcutters and the charcoal burners bring to the road.
  yield* reaches(ground, 'The valley ring', [[-841, 1172, 1, FELLED], [-612, 1282, -1, BURNT], [-105, 1266, 1, STRAW], [110, 1270, -1, FELLED], [270, 1303, 1, BURNT]]);
  // Between the fields south of the city: the rice hangs at the road, where the wind goes.
  yield* reaches(ground, 'The west fields road', [[-440, 260, -1, REAPED_LOW], [-440, 440, 1, REAPED], [-440, 530, -1, REAPED_LOW]]);
  yield* reaches(ground, 'The river road', [[-490, -345, 1, CUT], [-580, -345, -1, RAFTED]]);
}

/** The west of the river road and of Upper Post Street, and the beginning of the west fields road, which lie on the ground of the stretch: that one's file asks for them. */
export function* layWestRoads(ground: StreetGround): Steps<void> {
  yield* reaches(ground, 'The river road', [[-265, -345, 1, RAFTED], [-385, -345, -1, CUT]]);
  yield* reaches(ground, 'The west fields road', [[-440, 170, 1, REAPED]]);
  yield* reaches(ground, 'Upper Post Street', [[-60, -215, 1, back(LOADING, 1)], [-150, -215, -1, back(ROLLED, 1)], [-265, -215, 1, back(DYED, 0.9)], [-385, -215, -1, back(LOADING, 1)]]);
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
      const way = ground.on(road, 's', at + (i - n / 2) * 4.2);
      if (way) beside(ground, way, out, road.width / 2 + 2.6, bendLight(3, true));
    }
  }
  for (const [name, sharp] of [['The shrine touge', 0.5], ['The high terraces', 0.5], ['The falls road', 0.5]] as const) {
    for (const bend of yield* bendsOf(ground, name, sharp, 40)) {
      yield;
      beside(ground, bend.way, bend.out, ground.road(name).width / 2 + 2.6, bendLight(2.6));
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

export const hills: District = {
  name: 'hills',
  title: 'The terraces, the tea, the steep-roofed hamlet, the bamboo, the shrine touge, the gate road, the stilt temple, the maple hairpins, the cliff shrine, the silver grass, the southern woods, the west fields and the west highway',
  ground: [[-2800, -560, -720, -480], [-2800, -480, -480, 2000], [-480, 200, -240, 2000], [-240, 560, 280, 2000]],
  // Its quarters: farms (each house stands by itself: `free`) and tea (the tea houses on the passes, which do too).
  stories: {},
  *lay(ground) {
    yield* layLongRoads(ground);
    yield* layPasses(ground);
    yield* layDikes(ground);
  },
};
