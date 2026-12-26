import type { Steps } from '../../steps';
import { crate, INDIGO, MADDER, MOSS, PERSIMMON, tub, within } from '../../town/props';
import { facing, type Stood, type StreetGround } from '../dressStreetGround';
import { aside, bales, basketPile, boarded, boards, cart, casks, cloths, drink, DYED, fish, lamp, lantern, lights, LOADING, mark, parasols, pine, put, ROLLED, row, seat, SELLING, stack, stallOf, tiles, TIMBERED, trunks, water } from '../dressStreetGroups';
import { hang, laySideStreets, layRow, reach, type Aside, type RowStreet } from '../dressStreetRows';
import { block, LINE, STONE } from '../dressStreetShapes';
import { drumStage, flatBoat, greatPine, landing, lanternTower, roundKerb } from '../dressStreetSquares';
import { clothFrame, flag, notices, roofedWell, scaffold, UNDYED, type Wares } from '../dressStreetThings';
import { diceAt } from '../housesPlan';
import { LANTERN_MEN, SCREEN_MEN, UMBRELLA_MEN, UMBRELLAS, vats, veil } from './cityThings';
import { layUpperPostEast } from './coastUpperPost';
import { layMoatSide, layPostCrafts } from './crafts';
import { lengths } from './craftsThings';
import type { Box, District } from './district';
import { layWestRoads } from './hills';

/**
 * The stretch that was finished first: out of the post town, over the five arches, through the city's gate, to the castle's
 * moat. Where the things of its streets stand, and why there. Laid out for driving first:
 *
 *   - Whoever keeps to the middle of a street touches nothing, but for the places in the next line. dressStreetRows.ts says
 *     how near the middle a thing may come.
 *   - On a straight of more than 200 m that is 12 m wide or more, one has to steer: about every 90 m something that
 *     bursts reaches from one side to a metre past the middle, from the left and from the right in turn, tall enough
 *     to be seen from 80 m off; and on the great avenue an island stands in the middle and is passed on either side.
 *     About five metres are clear beside each of them, and nothing else stands there. (On the city's streets it ends short of
 *     the middle: a knock every four seconds on a straight is no game. Long Street has one that does not, by the avenue's crossing.)
 *   - Along the long straights things stand now on one side and now on the other, so that a car near either edge has
 *     to be steered; they are what bursts well, and what is behind them is never worth stopping for.
 *   - A square has a fast way through its middle, slower ones to thread between the rows, and the shortest one of all
 *     through the goods.
 *   - Where a way is left through that cuts a corner, something light stands in it, and it is open to whoever will
 *     break that: a fence and baskets at the end of the post town's street, wet cloth on the north bank of the river.
 *   - Only stone, the well and the great pines do not break, and they stand where a driver sees them early.
 */

// ---- The streets between two rows of houses.

const ACROSS: Array<[number, number]> = [[-440, 12], [-325, 11], [-215, 11], [-108, 11], [108, 11], [215, 11], [325, 11], [425, 13]];
/** Indigo after its first dip, or after many summers. */
const FADED = 0x6f8fc4;
const STREETS: RowStreet[] = [
  // The paper makers' and the umbrella makers'.
  { name: 'Paper Street', axis: 'x', from: -424, to: 416, crossings: [...ACROSS, [0, 49]], narrows: [[-375, -1, LANTERN_MEN], [-245, 1, SCREEN_MEN], [-160, -1, UMBRELLA_MEN], [158, 1, LANTERN_MEN], [265, -1, SCREEN_MEN], [372, 1, UMBRELLA_MEN]], every: 23, over: 'lanterns', overEvery: 38, pieces: [[boards, 0.95], [cart('crates'), 0.8], [parasols, 0.8], [basketPile([3, 2, 1]), 0.45], [boards, 0.95], [water, 0.6], [parasols, 0.8], [bales([4, 3, 2]), 0.5], [tiles, 0.65]] },
  // The dyers' and the cloth merchants', three wards of them, and each ward dyes with its own: blue in the west, madder and persimmon
  // from Castle Square to the ward gate, green in the east. (All four dyes hung in every fifty metres of it, one before the other, and nothing in it
  // was a sight.) Two long cloths hang into the street in the west and two in the east, from the one side and from the other.
  { name: 'Cloth Street', axis: 'x', from: -424, to: -62, crossings: ACROSS, narrows: [[-391, -1, veil(INDIGO)], [-355, 1, veil(INDIGO, FADED)], [-285, 1, vats(INDIGO, FADED)], [-165, -1, vats(INDIGO, FADED)]], every: 25, over: lengths([INDIGO, FADED, UNDYED, FADED], 1.15), overEvery: 42, pieces: [[cloths([INDIGO, FADED, INDIGO]), 0.95], [cart('bales'), 0.8], [casks([3, 2]), 0.45], [cloths([FADED, INDIGO]), 0.95], [basketPile([4, 3]), 0.45], [water, 0.6], [trunks, 0.8]] },
  { name: 'Cloth Street', axis: 'x', from: 64, to: 219, crossings: ACROSS, narrows: [[165, 1, vats(MADDER, PERSIMMON)]], every: 25, over: lengths([PERSIMMON, MADDER, PERSIMMON], 1.15), overEvery: 42, pieces: [[cloths([MADDER, PERSIMMON, MADDER]), 0.95], [cart('bales'), 0.8], [basketPile([4, 3]), 0.45], [cloths([PERSIMMON, MADDER]), 0.95], [casks([3, 2]), 0.45]] },
  { name: 'Cloth Street', axis: 'x', from: 223, to: 416, crossings: ACROSS, narrows: [[253, -1, veil(MOSS)], [289, 1, veil(MOSS, INDIGO)], [372, -1, vats(MOSS, INDIGO)]], every: 25, over: lengths([MOSS, UNDYED], 1.15), overEvery: 42, pieces: [[cloths([MOSS, INDIGO, MOSS]), 0.95], [trunks, 0.8], [casks([3, 2]), 0.45], [cloths([MOSS, MOSS]), 0.95], [water, 0.6], [basketPile([4, 3]), 0.45]] },
  // Wide enough for carts to stand on both sides.
  { name: 'Long Street', axis: 'x', from: -424, to: 416, crossings: [...ACROSS, [0, 24]], narrows: [[-375, -1, aside(TIMBERED)], [-160, 1, aside(LOADING)], [62, -1, ROLLED], [270, 1, aside(SELLING)]], every: 18, over: 'lanterns', overEvery: 44, pieces: [[cart('bales'), 0.8], [casks([4, 3, 2]), 0.45], [stallOf('fruit', MADDER, PERSIMMON), 1], [trunks, 0.8], [water, 0.6], [stallOf('pots', INDIGO, MOSS), 1], [cart('crates'), 0.8], [bales([5, 4, 3]), 0.5], [basketPile([4, 3, 2]), 0.45]] },
  { name: 'The old main street', axis: 'z', from: 98, to: -300, crossings: [[46, 10], [-12, 13], [-78, 10], [-157, 17], [-215, 13]], narrows: [[68, -1, LOADING], [-34, 1, DYED], [-107, -1, SELLING], [-182, 1, ROLLED], [-262, -1, DYED]], every: 21, over: 'lanterns', overEvery: 37, pieces: [[bales([4, 3]), 0.5], [cart('bales'), 0.8], [drink, 0.5], [stallOf('cloth', INDIGO), 1], [casks([3, 2]), 0.45], [water, 0.6], [cloths([INDIGO, INDIGO, INDIGO]), 0.95], [cart('crates'), 0.8]] },
];

function* layStreets(ground: StreetGround): Steps<void> {
  for (const street of STREETS) yield* layRow(ground, street);
  // Behind Bridge Square the umbrella makers have hung their whole street full: sixty metres of it lie in coloured shade.
  for (let n = 0; n < 12; n++) {
    yield;
    hang(ground, { name: 'Paper Street', axis: 'x', over: UMBRELLAS }, 126 + 5.4 * n, n);
  }
  // A lamp at the corners where the cross streets meet the long ones.
  for (const name of ['Paper Street', 'Cloth Street', 'Long Street']) {
    const road = ground.road(name);
    for (const [cross] of ACROSS.slice(1, -1)) {
      const way = ground.on(road, 'x', cross);
      yield;
      if (!way) continue;
      for (const [sx, sz] of [[1, 1], [-1, -1]]) {
        const [x, z] = [way.x + sx * 4.75, way.z + sz * (road.width / 2 + 0.2) + sx * 4.75 * way.dz];
        // (A ward gate stands at some of these corners, and has lanterns of its own.)
        if (!ground.gated(x, z, 9)) ground.stand(x, z, 0, lamp);
      }
    }
  }
  layAvenue(ground);
  yield;
  yield* layInns(ground);
  yield* laySideStreets(ground, ASIDE);
}

/** What the post town is known by from the other end of its street: tall indigo banners in pairs, now on one side and now on the other, and a green tree at each crossing. */
function* layInns(ground: StreetGround): Steps<void> {
  const road = ground.road('The old main street');
  const narrows = STREETS.find((street) => street.name === road.name)?.narrows ?? [];
  let side = 1;
  for (let at = 90; at > -300; at -= 43) {
    yield;
    // (Across the street's way, so that a driver sees all of their cloth.)
    const pair = [...put(mark(INDIGO, UNDYED), 0, -1.9), ...put(mark(INDIGO, UNDYED), 0, 1.9)];
    for (const more of [0, 4, -4, 8, -8, 12]) {
      const way = ground.on(road, 'z', at + more);
      const off = road.width / 2 - 0.1;
      // (Not where the street is narrow already.)
      if (!way || narrows.some(([mid]) => Math.abs(at + more - mid) < 8) || ![-1.9, 1.9].every((z) => ground.clear(way.x + side * off, way.z + z, 0.5))) continue;
      ground.stand(way.x + side * off, way.z, side > 0 ? Math.PI : 0, pair);
      side = -side;
      break;
    }
  }
  for (const [cross, half] of [[46, 4], [-12, 5.5], [-78, 4], [-157, 6.5], [-215, 5]])
    for (const s of [-1, 1]) {
      yield;
      const way = ground.on(road, 'z', cross + s * (half + 0.9));
      if (way && ground.clear(way.x + s * 5.6, way.z, 0.55)) ground.stand(way.x + s * 5.6, way.z, s, pine);
    }
}

/** The streets that lead off: nobody sees where the stretch ends. */
const ASIDE: Aside[] = [
  ...(['The south lane', 'The north lane', 'The old cross street', 'The old loop', 'Upper Post Street'] as const).flatMap((name): Aside[] => [[name, 'x', -6, -1, 'lanterns'], [name, 'x', 6, 1, 'lanterns']]),
  ...(['Miso Street', 'Rice Street', 'Cooper Street', 'Fan Street', 'Comb Street', 'Needle Street'] as const).flatMap((name, k): Aside[] => [
    [name, 'z', -575, 1, 'lanterns'],
    [name, 'z', -585, -1, k % 2 ? 'cloths' : 'lanterns'],
    [name, 'z', -717, -1, 'cloths'],
  ]),
];

/** The great avenue, the same on both sides, for it leads to a castle: banners, and between them what its merchants show. */
function layAvenue(ground: StreetGround): void {
  const pair = (z: number, things: Stood[], off: number) => {
    for (const s of [-1, 1]) ground.stand(s * off, z, facing(-s, 0), things);
  };
  pair(-336.5, row(INDIGO, MADDER, 2, 5), 7.4);
  // From the bridge to the gate.
  // (Each on its own ground, for the road comes down off the bridge here.)
  for (const z of [-475.5, -482.5, -489.5, -496.5]) pair(z, mark(PERSIMMON, INDIGO, 5.2), 7.5);
  ground.stand(6.7, -478, facing(-1, 0), casks([4, 3, 2]));
  // (A carter from the bridge has his load looked at before he is let in, and the left of the avenue has to wait for him. He leaves the middle free: the gate comes right behind him, and nobody wants to come to it with broken wheels about his ears.)
  const north = (z: number) => ({ x: 0, z, dx: 0, dz: -1 });
  reach(ground, north(-492), -1, [...put(cart('bales'), -2.9), ...put(bales([4, 3, 2]), -5.6, 0.5), ...put(mark(INDIGO, UNDYED, 6.4), -4.3, -0.6)]);
  // (In the market somebody has always come too late for a place in the rows.)
  reach(ground, north(-598.5), 1, [...put(stallOf('fruit', MADDER), -3), ...put(stallOf('cloth', INDIGO), -6.4, 0.3)]);
  ground.stand(0, -503.5, 0, lights(9.1, 6.6, 7));
  // Between the two squares.
  pair(-622, row(INDIGO, PERSIMMON, 2, 7), 7.5);
  pair(-677, row(MOSS, PERSIMMON, 5, 9.5), 7.5);
  ground.stand(6.8, -663, facing(-1, 0), water);
  ground.stand(-6.8, -667.5, facing(1, 0), casks([4, 3, 2]));
  ground.stand(-6.9, -674.5, facing(1, 0), cart('crates'));
  ground.stand(6.7, -676.5, facing(-1, 0), bales([5, 4, 3]));
  // The island: a pine between what the lord is sent for his table, and a banner on either side of it, so that the keep stands between the two
  // for whoever comes up the avenue. (There were two islands, forty metres apart, and the banners in the middle hid the keep, the one great sight of this road.)
  ground.stand(0, -688, 0, [...put(casks([3, 2, 1]), 0, 3.6), ...put(pine, 0), ...put(casks([3, 2, 1]), 0, -3.6, Math.PI), ...put(mark(INDIGO, UNDYED, 6.4), 1.7, 2), ...put(mark(INDIGO, UNDYED, 6.4), -1.7, 2, Math.PI)], true);
  ground.stand(0, -654.5, 0, lights(9.1, 6.6, 7));
  ground.stand(0, -699, 0, lights(9.1, 6.6, 7));
}

// ---- The post town's end of the road, and the banks of the river.

function layPostTown(ground: StreetGround): void {
  // A gap in the row, a fence across it, a yard behind: another way from the street to the river road. It is shorter, but
  // both its turns are tight: measured, it was no quicker than the corner. It is there for the breaking.
  ground.stand(11.6, -311, Math.PI / 2, boarded(4.6));
  // (What stands behind it leads the eye south-east, the way out: straw along the left, and on the way itself what bursts.)
  ground.stand(16.6, -311.8, 1.2, basketPile([4, 3, 2, 1]));
  ground.stand(26.5, -307.5, 0.4, stack(1.25, 2.9));
  ground.stand(32.6, -312, 0, stack(1.35, 3.1));
  ground.stand(37.4, -319, 0, stack(1.25, 2.8));
  ground.stand(25.2, -318.6, 0.8, bales([3, 2]));
  ground.stand(31, -329, 0.6, basketPile([3, 2, 1]));
  ground.stand(-15, -311, 0, stack(1.2, 2.8));
  // Where the street meets the river road: the board of notices, and lanterns at the corners.
  ground.stand(25.5, -353, 0.35, [{ make: notices, weighs: 226, feet: [[-1.1, 0, 0.7], [0, 0, 0.7], [1.1, 0, 0.7]] }]);
  ground.stand(21.2, -353.2, 0, lantern);
  ground.stand(-24.5, -352.6, 0, lantern);
  // The square by the bridge: the well, a trough for whoever comes with a horse, and the tea stall with its seats.
  ground.stand(-30.5, -363, 0.2, [{ make: roofedWell, weighs: 420, feet: [[0, 0, 1.5]] }]);
  ground.stand(-27.2, -357, 0, drink);
  ground.stand(-45.5, -374, 0.5, stallOf('pots', MADDER, INDIGO));
  ground.stand(-41, -366, 0.5, seat);
  ground.stand(-46.5, -362.5, -0.3, seat);
  ground.stand(-37.5, -373.5, 0.9, seat);
  ground.stand(-51.8, -371.5, 0.7, casks([3, 2]));
  ground.stand(-26, -374.5, 0.6, cart('bales'));
  ground.stand(-66, -372, 0, stack(1.4, 3.2));
  ground.stand(-69.5, -368.5, 0, stack(1.15, 2.7));
  ground.stand(-33, -379, 0, row(PERSIMMON, MADDER, 3, 5));
}

function layBanks(ground: StreetGround): void {
  // ---- The south bank, down river of the bridge: the fishers' side.
  ground.stand(41, -354.2, 0, stallOf('fish', INDIGO, PERSIMMON));
  for (const [x, z, turn] of [[57, -364, 0.15], [61.5, -368, 0.15], [66, -372, 0.15], [71.5, -365.5, 0.15], [76, -369.5, 0.15]]) ground.stand(x, z, turn, fish);
  ground.stand(60, -375.5, 0, basketPile([3, 2]));
  ground.stand(84, -376, 1.9, [{ make: flatBoat, weighs: 256, feet: [[0, -2, 0.8], [0, 0, 0.8], [0, 2, 0.8]] }]);
  ground.stand(52.5, -375, 0, [{ make: (b, at) => flag(b, at, PERSIMMON, MADDER, 6.4), weighs: 46, feet: [[0, 0, 0.15]], slight: true }]);
  // Up river: the ferry. Steps down the bank, planks out over the water, a boat at the end of them.
  const [x, z] = [-52, -394];
  const deck = -4.15;
  const steps = Array.from({ length: 9 }, (_, i) => [z + 0.4 + i * 1.5, Math.max(deck - 0.05, ground.height(x, z + 0.4 + i * 1.5))]);
  ground.stand(x, z, 0, [
    {
      make: (b, at) => {
        steps.forEach(([sz, y]) => b.add(block(2.6, 0.22, 0.8, 0, y - 0.1, sz - z), STONE(b), at, LINE));
        landing(b, within(at, 0, 1, Math.PI, deck), 11, 2.4);
      },
      weighs: 490,
      feet: [],
      y: 0,
      itself: true,
    },
  ]);
  ground.stand(x + 2.6, z - 7.6, 0.12, [{ make: flatBoat, weighs: 256, feet: [], y: -5.32 }]);
  ground.stand(x - 3, -379.5, 0, [{ make: (b, at) => flag(b, at, PERSIMMON, MADDER, 6.4), weighs: 46, feet: [[0, 0, 0.15]], slight: true }]);
  ground.stand(x + 3.2, -379.8, 0, lantern);
  // ---- The north bank, before the city: the dyers rinse in the river and dry on the bank. Their cloth hangs across the
  // straight line from the end of the bridge's rail to the ring road, one frame behind the other, and cloth is no wall.
  const hangs = (x: number, z: number, turn: number, one: number, two: number) => ground.stand(x, z, turn, [{ make: (b, at) => clothFrame(b, at, 3.6, [one, two, one]), weighs: 94, feet: [[-1.3, 0, 0.42], [0, 0, 0.42], [1.3, 0, 0.42]] }]);
  const wash = [[INDIGO, MOSS], [MADDER, PERSIMMON], [PERSIMMON, INDIGO], [INDIGO, MADDER], [MOSS, PERSIMMON]];
  for (const s of [-1, 1]) wash.forEach(([one, two], i) => hangs(s * (30 + 6.4 * i), -481.8 - 3.3 * i, facing(-s * 0.89, 0.46), one, two));
  hangs(40, -458.5, 0.1, MADDER, INDIGO);
  hangs(46, -459.5, 0.1, INDIGO, PERSIMMON);
  for (const s of [-1, 1]) {
    ground.stand(s * 20, -458.4, 0, lantern);
    ground.stand(s * 29, -493.5, s * 0.7, bales([4, 3, 2]));
    // Whoever is not let in before the evening waits along the ring road: carts in a row, straw for the oxen, a stall, and
    // the city's banners over all of them. On the far side, under the wall, stands what the watch has kept.
    ground.stand(s * 44, -505.4, 0, row(INDIGO, UNDYED, 5, 9.5, 6.4));
    for (const [x, load] of [[30.5, 'crates'], [36, 'bales'], [41.5, 'crates']] as const) ground.stand(s * x, -502.9, Math.PI, cart(load));
    ground.stand(s * 48.5, -502.4, Math.PI, stallOf('fruit', PERSIMMON));
    ground.stand(s * 53.5, -502.2, Math.PI, seat);
    ground.stand(s * 59.5, -503, 0, stack(1.35, 3.1));
    ground.stand(s * 63, -502.4, Math.PI, casks([3, 2]));
    // (West of the gate the ring road bends in under the wall: there it stands seven metres further back, or it stood in the road.)
    const kept = s < 0 ? -535.8 : -528.6;
    ground.stand(s * 46, kept, 0, casks([4, 3, 2]));
    ground.stand(s * 53, kept, 0, trunks);
    ground.stand(s * 62, kept, 0, bales([4, 3, 2]));
    // Beside the end of the bridge.
    ground.stand(s * 25.5, -468, s * 1.2, cart('bales'));
    ground.stand(s * 31, -471.5, 0, stack(1.25, 2.9));
    ground.stand(s * 27, -488, 0, stack(1.3, 3));
  }
}

/** The road along the river: a group every 70 to 90 m, now on the one side and now on the other, and single things between them. */
function layRiverRoad(ground: StreetGround): void {
  /** Off the road's middle, north of it (-1, the river's side) or south; its front looks to the road. */
  const by = (x: number, side: number, off: number, things: Stood[], turn = 0) => ground.stand(x, -345 + side * off, (side < 0 ? 0 : Math.PI) + turn, things);
  // By the south bridgehead: carters who wait for the evening, when the bridge is empty.
  by(33, -1, 6.3, row(PERSIMMON, UNDYED, 2, 4.4));
  by(33.5, -1, 9.6, cart('bales'), 0.25);
  by(48.5, -1, 7.4, seat, 0.2);
  by(52.5, -1, 6.2, casks([3, 2]));
  by(29, 1, 6.2, bales([4, 3, 2]), 0.1);
  by(45, 1, 6.4, trunks, -0.1);
  by(-27.5, -1, 6.2, row(INDIGO, UNDYED, 2, 4.4));
  by(-37, -1, 6, casks([3, 2, 1]));
  by(-30, 1, 6.2, cart('crates'), 0.1);
  by(-44, 1, 6.2, bales([4, 3, 2]), -0.1);
  // The fishers' racks, up at the road's edge.
  by(87, -1, 5.6, fish);
  by(91.4, -1, 5.7, fish);
  by(95, -1, 5.5, basketPile([3, 2]));
  by(97.6, -1, 6, mark(PERSIMMON, INDIGO, 5.6));
  // A field's gate, and the straw that is brought out through it.
  by(158, 1, 6.6, boarded(4.6));
  by(153.6, 1, 6.2, stack(1.35, 3.1));
  by(162.6, 1, 6.5, stack(1.2, 2.7));
  by(166.6, 1, 5.3, cart('bales'));
  by(170.5, 1, 5.4, bales([3, 2]));
  // Timber that came down the river.
  by(236, -1, 5.4, trunks, 0.08);
  by(240.6, -1, 5.7, trunks, -0.06);
  by(238.4, -1, 7.6, trunks);
  by(245, -1, 5.4, cart('crates'));
  by(249, -1, 5.6, mark(INDIGO, UNDYED));
  // A place to rest, half way to the sea.
  by(306, 1, 6.2, stallOf('pots', INDIGO));
  by(310.6, 1, 6.2, seat, -0.2);
  by(301.8, 1, 6, parasols.slice(0, 1));
  by(298.6, 1, 5.6, mark(MOSS, UNDYED));
  by(313.8, 1, 5.6, mark(MOSS, UNDYED));
  // What the mill sends out, before the next town.
  by(376, -1, 5.5, bales([5, 4, 3]));
  by(380, -1, 5.4, casks([3, 2]));
  by(383.8, -1, 5.4, cart('bales'));
  // One thing by itself between two groups, across the road from the last.
  for (const [x, side, things] of [[68, 1, basketPile([3, 2, 1])], [122, 1, bales([3, 2])], [138, -1, stack(1.15, 2.6)], [190, -1, casks([3, 2])], [214, 1, basketPile([3, 2])], [270, 1, bales([4, 3])], [284, -1, stack(1.2, 2.8)], [338, -1, basketPile([3, 2, 1])], [356, 1, stack(1.25, 2.9)], [404, 1, bales([3, 2])]] as Array<[number, number, Stood[]]>) by(x, side, 5.6, things);
  // The other way, up the river, there is less and less.
  by(-92, 1, 5.5, trunks, 0.05);
  by(-96.5, 1, 5.4, basketPile([3, 2]));
  by(-128, -1, 5.7, stack(1.3, 3));
  by(-131, -1, 5.6, bales([3, 2]));
  by(-176, 1, 5.5, cart('bales'));
  by(-250, -1, 5.7, stack(1.2, 2.7));
}

// ---- Bridge Square: the market.

function layMarket(ground: StreetGround): void {
  // Two rows of stalls in each quarter. The gaps of one row are not the gaps of the other: a car can thread them, on a
  // slant, and does not have to. The avenue and Paper Street run through clear, and there is a lane round the outside.
  const kinds: Wares[] = ['fruit', 'cloth', 'fish', 'pots'];
  // (Most are striped with white, which is what makes a market of it from across the square.)
  const dyes: Array<[dye: number, other?: number]> = [[MADDER], [INDIGO], [PERSIMMON], [MADDER, PERSIMMON], [MOSS], [INDIGO]];
  const between: Stood[][] = [basketPile([4, 3, 2]), seat, parasols.slice(0, 1), casks([4, 3]), bales([4, 3, 2])];
  const spare: Stood[][] = [basketPile([1, 1]), [{ make: (b, at) => crate(b, at, 0.7, 0.5, 0.6), weighs: 48, feet: [[0, 0, 0.35]] }], [{ make: (b, at) => tub(b, at), weighs: 110, feet: [[0, 0, 0.42]] }], bales([1])];
  const near = [13.2, 16.7, 20.2, 28.6, 32.1];
  const far = [12.6, 19.8, 23.3, 26.8, 34.2];
  let k = 0;
  for (const sx of [-1, 1]) {
    for (const [z, way, xs] of [[-590.2, 1, near], [-600.4, -1, far], [-570.6, 1, near], [-561.5, 1, far]] as Array<[number, number, number[]]>) {
      xs.forEach((x, i) => {
        k++;
        const dice = diceAt(sx * x, z, 5);
        const turn = (way > 0 ? 0 : Math.PI) + (dice() - 0.5) * 0.16;
        const things = (i + k) % 4 === 3 ? between[k % between.length] : stallOf(kinds[(i + k) % 4], ...dyes[k % dyes.length]);
        // (What did not go on the table stands beside it, where the row has a gap: between two stalls there is no room for it.)
        const open = [1, -1].find((out) => !(Math.abs(xs[i + out] - x) < 4.5));
        const beside = open && dice() < 0.85 ? put(spare[Math.floor(dice() * spare.length)], 1.95 * open * sx * way, 0.5) : [];
        ground.stand(sx * x, z + (dice() - 0.5) * 0.6, turn, [...things, ...beside]);
      });
    }
    // Lanterns over the ways between the rows, and banners where a row begins.
    for (const z of [-595.4, -566]) ground.stand(sx * 23.6, z, 0, lights(11.4, 5.4, 9));
    for (const z of [-592.6, -567.8]) ground.stand(sx * 24.4, z, 0, row(sx > 0 ? MOSS : INDIGO, PERSIMMON, 2, 1.2));
    // Behind the last row, against the backs of the houses.
    ground.stand(sx * 28, -610.4, 0, bales([5, 4, 3]));
    ground.stand(sx * 37.5, -609, -0.5 * sx, cart('crates'));
    ground.stand(sx * 39.6, -589.5, 0, water);
    // The corners of the crossing, which a driver steers by.
    for (const z of [-586.8, -573.2]) ground.stand(sx * 10.8, z, 0, lamp);
  }
  ground.stand(0, -561, 0, lights(9.9, 6.8, 8));
  ground.stand(0, -611, 0, lights(9.6, 6.8, 8));
  // The house at the corner is being mended: the first thing one sees through the gate.
  ground.stand(16.2, -613.2, 0, [{ make: (b, at, solid) => scaffold(b, at, 9.6, solid), weighs: 700, feet: [[-4.8, 1.35, 0.25], [0, 1.35, 0.25], [4.8, 1.35, 0.25]], itself: true }]);
  ground.stand(23.5, -610.6, 0.2, tiles);
}

// ---- Castle Square: room to slide.

/** Where Cloth Street ends and the square begins. */
const EDGE = -716.6;

function layCastleSquare(ground: StreetGround): void {
  // Two great pines, one in each half, in rings of stone: what a car can be taken round sideways. All else keeps to the edges.
  for (const s of [-1, 1]) {
    ground.stand(s * 30, -732, s > 0 ? 0.4 : 2.7, [
      { make: greatPine, weighs: 1040, feet: [[0, 0, 0.7]] },
      { make: (b, at) => roundKerb(b, at, 2.7), weighs: 58, feet: [[0, 0, 2.5]] },
    ]);
    // The way in from the south, and the way on to the castle.
    ground.stand(s * 10.4, -731, Math.PI / 2, row(s > 0 ? MOSS : INDIGO, UNDYED, 4, 6.4, 7));
    ground.stand(s * 41, -703.6, 0, row(INDIGO, MADDER, 6, 4.6));
    ground.stand(s * 33, -743.6, 0, row(s > 0 ? INDIGO : MOSS, UNDYED, 5, 7.6, 6.4));
    // Seats in the shade of the pines, for whoever comes to look at the castle.
    ground.stand(s * 25.6, -729, s * 0.5 + Math.PI, seat);
    ground.stand(s * 34.6, -735.4, s * 0.5 + Math.PI, seat);
    for (const [x, z] of [[53, -719.5], [11.2, -743], [52.5, -743.6]]) ground.stand(s * x, z, 0, lantern);
    // An edge of stone between the street and the square's own ground, a line to slide along: blocks of two heights on the
    // edge of the street itself, from one corner stone to the other.
    for (let k = 0; k < 4; k++)
      ground.stand(s * (17.4 + 10.4 * k), EDGE, 0, [
        {
          make: (b, at) => {
            for (let i = 0; i < 4; i++) b.add(block(2.52, 0.2 + 0.05 * ((i + k) % 2), 0.36, -3.9 + 2.6 * i, -0.06), STONE(b), at, LINE);
            for (const end of [k === 0 ? -s : 0, k === 3 ? s : 0]) if (end) b.add(block(0.5, 0.52, 0.5, end * 5.4, -0.06), STONE(b), at, LINE);
          },
          weighs: 110,
          feet: [],
          itself: true,
        },
      ]);
  }
  ground.stand(-48.5, -731.5, Math.PI / 2, [{ make: drumStage, weighs: 820, feet: [[0, 0, 2.5]] }]);
  ground.stand(47.5, -731.5, -Math.PI / 2, [{ make: lanternTower, weighs: 960, feet: [[0, 0, 0.6]] }]);
  ground.stand(50.5, -725.6, -Math.PI / 2, casks([4, 3, 2]));
  ground.stand(50.5, -737.4, -Math.PI / 2, casks([4, 3, 2]));
}

const GROUND: Box[] = [[-440, -800, 400, -480], [-480, -480, 480, 200], [-240, 200, 280, 560]];
export const stretch: District = {
  name: 'stretch',
  title: 'Post town, five arches, city gate, to the castle moat',
  // (With the road from the red gate and what lies round it, so that whoever comes out of the garage has only this one to wait for.)
  ground: GROUND,
  *lay(ground) {
    for (const part of [layPostTown, layBanks, layRiverRoad, layMarket, layCastleSquare]) {
      part(ground);
      yield;
    }
    yield* layStreets(ground);
    yield* layPostCrafts(ground);
    yield* layMoatSide(ground, GROUND);
    yield* layUpperPostEast(ground);
    // (The west half of two of its roads belongs to the hills' story.)
    yield* layWestRoads(ground);
  },
};
