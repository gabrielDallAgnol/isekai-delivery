import type { Steps } from '../../steps';
import { bucket, INDIGO, PERSIMMON, tub } from '../../town/props';
import { barrels, lamps, wood, WEIGHS, type QuarterStories, type Story, type Told } from '../dressHousesFront';
import { longCloths } from '../dressHousesKinds';
import type { StreetGround } from '../dressStreetGround';
import { bales, basketPile, cart, fish, mark, put, stack, trunks, type Reach } from '../dressStreetGroups';
import { hang, layRow, layWayside, reach, type Piece, type RowStreet } from '../dressStreetRows';
import { fishRack, UNDYED } from '../dressStreetThings';
import { eaveSquid, lampOnCane, netRack, oars, saltPile, SQUID_LINES, squidRack, tubs } from './coastThings';
import type { District } from './district';
import { layHarvest } from './hills';

/**
 * The coast: grey boards, white salt, cloth the colour of persimmons. Laid out for driving first:
 *
 *   - The causeway, the sand and the far fields are empty on purpose. What goes by out in the bay, the three marks on the
 *     sand, the wreck, the slips between the boat houses and the salt yard are landmarks (landmarksCoast.ts), for all of it
 *     has to be seen from further off than the things here are.
 *   - The fishers' streets are 8 m wide. What stands there is light and bursts, keeps to the doors and stands far apart; what
 *     says where one is hangs overhead, against the sky.
 *   - At dusk the fishers' quarter is found by its lamps: a rope of them over the street between every two lines of squid,
 *     and one on a cane at each gap to the sea.
 *   - The river road is 1.6 km without a bend: twice before the cove something reaches half across it, straw and timber.
 */

// ---- What the fishers have at their doors.

const persimmon = (f: Parameters<Story>[0], x: number): void => f.hang(WEIGHS.cloths, x, f.over - 0.1, 0.08, (b, at) => longCloths(b, at, 1.7, 0.95, [PERSIMMON, UNDYED, PERSIMMON]));
const FISHERS: Told[] = [
  [6, (f) => {
    const x = f.roll() < 0.4 ? f.find(0.4, 'wl') : null;
    if (x !== null) f.stand(WEIGHS.bucket, x, 0.36, 0.17, (b, at) => bucket(b, at, true));
  }],
  // The boat is in: a lamp, and squid under the eave.
  [2.4, (f) => (lamps(f, 1), f.hang(70, f.long * 0.6, f.over - 0.1, 0.1, (b, at) => eaveSquid(b, at, 2.4)))],
  // Whoever sells at the door hangs his cloth out.
  [2, (f) => {
    persimmon(f, f.long * 0.5);
    lamps(f, 1);
    const x = f.find(1, 'wl');
    if (x !== null) f.stand(WEIGHS.tub, x, 0.56, 0.46, (b, at) => tub(b, at));
  }],
  // A rack with the small fish on it.
  [1.6, (f) => {
    const x = f.find(2.4, 'wl');
    if (x !== null) f.stand(230, x, 0.6, 1.1, (b, at) => fishRack(b, at, 2));
    lamps(f, 1);
  }],
  [1.5, (f) => {
    const x = f.find(1.2, 'wl');
    if (x !== null) f.stand(120, x, 0.04, 0.5, (b, at) => oars(b, at, 3), 0, 0.4);
    barrels(f, 1);
  }],
  [1, (f) => (wood(f), lamps(f, 1))],
];
/** A house at a corner, or beside a gap to the sea. */
const SIDE: Story = (f) => {
  if (f.roll() < 0.6 && f.take(f.long * 0.6, 1.2)) f.stand(120, f.long * 0.6, 0.04, 0.5, (b, at) => oars(b, at, 4), 0, 0.4);
  else wood(f);
};
const COVE: QuarterStories = { fronts: { boards: FISHERS, plain: FISHERS }, side: SIDE };

// ---- The fishers' streets.

/** Fish Market Street: where the catch is sold, dried and salted. */
const MARKET: RowStreet = {
  name: 'Fish Market Street', axis: 'z', from: -57, to: 148, every: 20, over: SQUID_LINES, overEvery: 23,
  pieces: [[saltPile(), 0.85], [fish, 0.55], [tubs, 0.45], [squidRack, 0.6], [saltPile(0.85, 0.95), 0.75], [basketPile([3, 2, 1]), 0.45]],
};
/** Boat House Lane: nets and squid, further apart the further one is from the market. */
const LANE: Piece[] = [[netRack, 0.45], [tubs, 0.45], [squidRack, 0.6], [basketPile([3, 2]), 0.45], [fish, 0.55]];

/** Where the lane is open to the sea, as landmarksSites.ts has it, and how many there are. */
const GAPS = 5;

function* layCove(ground: StreetGround): Steps<void> {
  yield* layRow(ground, MARKET);
  // The ropes of lanterns, half way between the lines of squid.
  for (let z = -34, k = 0; z < 140; z += 23, k++) {
    yield;
    for (const more of [0, 3, -3, 6, -6]) if (hang(ground, { name: 'Fish Market Street', axis: 'z', over: 'lanterns' }, z + more, k)) break;
  }
  for (const [name, at] of [['Squid Lane', 962], ['Salt Pan Lane', 950]] as const) {
    yield;
    for (const more of [0, 4, -4, 8]) if (hang(ground, { name, axis: 'x', over: 'lanterns' }, at + more, 1)) break;
  }
  const road = ground.road('Boat House Lane');
  const long = ground.long(road);
  yield* layRow(ground, { name: road.name, axis: 's', from: 16, to: long - 16, every: 42, over: SQUID_LINES, overEvery: 74, pieces: LANE });
  for (let s = 40, k = 0; s < long - 20; s += 74, k++) {
    yield;
    for (const more of [0, 4, -4, 8, -8, 12, -12]) if (hang(ground, { name: road.name, axis: 's', over: 'lanterns' }, s + more, k)) break;
  }
  // A lamp on a cane to either side of every slip, down at the street's edge: at dusk they say where the gaps are.
  for (let n = 0; n < GAPS; n++) {
    yield;
    const site = ground.sight('boat_slip', n);
    ground.adorn(site, [...put(lampOnCane, 5.6, -10.6, Math.PI), ...put(lampOnCane, -5.4, -10.2, Math.PI)]);
  }
}

// ---- The river road.

/** Half of a road 10 m wide: the last of it just short of the middle, and as high as a man on a horse, for it is met at full speed. */
const STRAW: Reach = [...put(stack(1.3, 3.2), -1.9), ...put(bales([4, 3, 2]), -3.6, 1.3), ...put(stack(1.2, 2.9), -4.6, -0.7), ...put(mark(PERSIMMON, UNDYED, 6.4), -0.5, -0.6)];
const TIMBER: Reach = [...put(trunks, -2.4, 0.2), ...put(cart('crates'), -5.9, -0.3), ...put(trunks, -3.4, -1.7), ...put(mark(INDIGO, UNDYED, 6.4), -0.4, -0.5)];

function layRiverRoad(ground: StreetGround): void {
  const road = ground.road('The river road');
  for (const [x, side, things] of [[490, -1, STRAW], [575, 1, TIMBER]] as const) {
    const way = ground.on(road, 'x', x);
    if (way) reach(ground, way, side, [...things]);
  }
  // A few things at the edge, less and less: the fields behind them stay empty, and the next that is seen is the sea.
  for (const [x, side, things, deep] of [[530, 1, stack(1.25, 2.9), 1.3], [536, 1, basketPile([3, 2]), 0.5], [630, -1, stack(1.2, 2.7), 1.2], [690, 1, bales([4, 3, 2]), 0.5], [760, -1, netRack, 0.5], [800, 1, fish, 0.6], [842, -1, squidRack, 0.6], [878, 1, tubs, 0.5]] as const) {
    const way = ground.on(road, 'x', x);
    if (!way) continue;
    const off = side * (road.width / 2 + deep + 0.2);
    ground.stand(way.x - way.dz * off, way.z + way.dx * off, Math.atan2(way.dz * side, -way.dx * side), [...things]);
  }
}

/** The south of the great ring before the dunes, twenty seconds of trees: straw, timber and, nearer to the sea, what the fishers bring. */
function* layRing(ground: StreetGround): Steps<void> {
  // (And one pair that reaches in from the left and from the right, in the longest piece without anything else.)
  const road = ground.road('The valley ring');
  for (const [at, side, things] of [[4085, 1, STRAW], [4150, -1, TIMBER]] as const) {
    const way = ground.on(road, 's', at);
    if (way) reach(ground, way, side, [...things]);
  }
  yield* layWayside(ground, { name: 'The valley ring', from: 3580, to: 4330, every: 125, pieces: [[stack(1.25, 2.9), 1.2], [trunks, 0.9], [bales([4, 3, 2]), 0.6], [netRack, 0.6], [basketPile([3, 2, 1]), 0.5], [squidRack, 0.6]] });
}

export const coast: District = {
  name: 'coast',
  title: 'The cove, the boat houses, the sea gate, the bay, the headland, the dunes, the far fields, the east highway',
  ground: [[480, -480, 1720, 200], [280, 200, 1720, 2000]],
  // Its quarters: cove (the fishers' houses, and the boat houses with their gable to the lane) and farms (on the river road).
  stories: { cove: COVE },
  *lay(ground) {
    layRiverRoad(ground);
    yield;
    yield* layCove(ground);
    yield* layRing(ground);
    yield* layHarvest(ground);
  },
};
