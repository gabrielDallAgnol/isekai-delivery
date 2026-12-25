import type { Steps } from '../../steps';
import { INDIGO, MADDER, MOSS, PERSIMMON } from '../../town/props';
import { lamps, WEIGHS, type Told } from '../dressHousesFront';
import { facing, type Along, type OnWay, type Stood, type StreetGround } from '../dressStreetGround';
import { bales, basketPile, boards, cart, casks, cloths, drink, lamp, lantern, mark, parasols, put, stack, trunks, water } from '../dressStreetGroups';
import { innerOf, layRow, reach, type Piece, type RowStreet } from '../dressStreetRows';
import { UNDYED } from '../dressStreetThings';
import { KEEP } from '../../map/valley';
import type { ValleyRoad } from '../valleyLand';
import { farFrom, type Box, type District } from './district';
import { arrowsOf, boardOn, bowsOf, cone, drum, fire, fireBasket, mountingStone, over, perchOf, rail, saddleOf, sandCone, sheaves, spearsOf, stavesOf, targetOf } from './samuraiThings';

/**
 * The samurai quarter, the merchants' west end, the castle grounds between the moats, the craftsmen round them.
 *
 * What it is for a driver: THE THROWN CORNER. Three streets break step in the middle of their length, forty metres to the
 * north between white walls, so that one slide has to be thrown over into another. Outside each of those corners is straw,
 * with targets on it: it says from far off that here the way turns, and it is soft.
 *
 * Its streets are swept and white and nearly empty, and what there is belongs to one of three things:
 *   - the GATES: two cones of white sand, a stone to mount from, and fire in an iron basket at one in three, which is
 *     what lights the quarter in the evening;
 *   - the WALLS: every forty metres a bough hangs over, on this side and then on that;
 *   - what a street is KNOWN BY: spears in Spear Street, straw and arrows in Bow Street, saddles in Saddle Street, targets
 *     in Archers' Row, perches in Falcon Row. And seen from the ring over the wall at its end each of the three has its own
 *     head (landmarksSamurai.ts): a fan of spears, the keep, a black tower.
 * Outer moat street is left empty: it is the longest even bend in the city, and only lanterns count it out.
 */

const GROUND: Box[] = [[-720, -1400, -480, -480], [-480, -800, -440, -480], [-480, -1400, -200, -800], [-200, -1360, 200, -800], [200, -1280, 400, -800]];
const mine = (x: number, z: number) => farFrom(GROUND, x, z) === 0;

// ---- The gates.

/** A gate's place is four metres wide, its door in the middle: what stands there stands at its posts. */
const GATES: Told[] = [
  [1, (f) => (sand(f), stone(f), lamps(f, 1, 1.15))],
  [1, (f) => (sand(f), fires(f))],
  [1, (f) => (stone(f), lamps(f, 2, 1.15))],
];
type Front = Parameters<Told[1]>[0];
function sand(f: Front): void {
  for (const s of [-1, 1]) f.stand(18, f.long / 2 + s * 1.62, 0.62, 0.44, (b, at) => sandCone(b, at, 1.15));
}
function stone(f: Front): void {
  f.stand(WEIGHS.bucket, f.long / 2 + 2.6, 0.5, 0.19, (b, at) => mountingStone(b, at));
}
function fires(f: Front): void {
  f.stand(203, f.long / 2 - 2.75, 0.75, 0.42, (b, at) => fireBasket(b, at));
}

// ---- Along the walls.

/** Stand something at the foot of a wall that runs along a road, its front to the road; whether it stands. Not where a gate is, nor near another road. */
function atWall(ground: StreetGround, road: ValleyRoad, way: OnWay, side: number, things: Stood[], deep: number): boolean {
  const [wx, wz] = [-way.dz * side, way.dx * side];
  const wall = ground.front(way.x, way.z, wx, wz);
  if (!wall || wall.lot.face === 'gate' || ground.meets(road, way.x, way.z, 6)) return false;
  const off = Math.max(innerOf(road.width) + deep, wall.far - deep - 0.12);
  const [x, z] = [way.x + wx * off, way.z + wz * off];
  return ground.clear(x, z, deep * 0.9) && ground.stand(x, z, facing(-wx, -wz), things);
}

interface Walled {
  name: string;
  axis: Along;
  from: number;
  to: number;
  /** What the street is known by, and how far apart. */
  known?: Piece[];
  every?: number;
}
/** The step in each of the three streets: nothing stands along the walls there but what is meant to. */
const STEPS: Array<[name: string, z: number]> = [['Spear Street', -830], ['Bow Street', -1080], ['Saddle Street', -1330]];
const inStep = (x: number, z: number) => STEPS.some(([, at]) => Math.abs(x + 480) < 19 && z < at + 9 && z > at - 51);

const WALLED: Walled[] = [
  { name: 'Spear Street', axis: 's', from: 12, to: 250, every: 34, known: [[spearsOf(5), 0.5], [spearsOf(4, 3.6), 0.5]] },
  { name: 'Bow Street', axis: 's', from: 12, to: 250, every: 30, known: [[drum, 0.6], [arrowsOf([[-0.5, 0], [0.5, 0]]), 0.45], [bowsOf(4), 0.45]] },
  { name: 'Saddle Street', axis: 's', from: 12, to: 260, every: 30, known: [[saddleOf(INDIGO), 0.5], [sheaves, 0.55], [saddleOf(MADDER), 0.5]] },
  { name: 'Archers\' Row', axis: 's', from: 12, to: 330, every: 38, known: [[targetOf(), 0.5], [drum, 0.6]] },
  { name: 'Falcon Row', axis: 's', from: 12, to: 330, every: 38, known: [[perchOf(INDIGO), 0.4], [perchOf(MOSS), 0.4], [perchOf(MADDER), 0.4]] },
  { name: 'Bowyers\' Street', axis: 'z', from: -782, to: -1396 },
  { name: 'Horse Street', axis: 'z', from: -800, to: -1396 },
  { name: 'The west gate', axis: 's', from: 90, to: 200 },
  { name: 'The north gate', axis: 's', from: 90, to: 200 },
  { name: 'The south gate', axis: 's', from: 90, to: 200 },
  { name: 'The east gate', axis: 's', from: 90, to: 200 },
];

function* layWalls(ground: StreetGround): Steps<void> {
  for (const [n, { name, axis, from, to, known, every = 30 }] of WALLED.entries()) {
    const road = ground.road(name);
    const back = Math.sign(to - from);
    const end = axis === 's' ? Math.min(to, ground.long(road) - 10) : to;
    // Boughs: every forty metres, on this side and then on that. Where the wall has a house or a gate behind it, a few steps on.
    let side = n % 2 ? 1 : -1;
    let k = n;
    for (let at = from + 14 * back; (end - at) * back > 0; at += 40 * back) {
      yield;
      for (const more of [0, 3, -3, 6, -6, 9, -9, 12]) {
        const way = ground.on(road, axis, at + more);
        if (!way || inStep(way.x, way.z)) continue;
        const [wx, wz] = [-way.dz * side, way.dx * side];
        const wall = ground.front(way.x, way.z, wx, wz);
        if (!wall || wall.lot.face !== 'plasterWall') continue;
        const off = wall.far + 1.5;
        const [x, z] = [way.x + wx * off, way.z + wz * off];
        if (!ground.clear(x, z, 0.4) || !ground.stand(x, z, facing(-wx, -wz), over(k % 3 === 1 ? 'persimmon' : 'pine', k))) continue;
        k++;
        break;
      }
      side = -side;
    }
    // What the street is known by, at the foot of its walls.
    if (known)
      for (let at = from + 4 * back, i = 0; (end - at) * back > 0; at += every * back) {
        yield;
        const [things, deep] = known[i % known.length];
        for (const more of [0, 2, -2, 4, 6, 8]) {
          const way = ground.on(road, axis, at + more);
          if (way && !inStep(way.x, way.z) && atWall(ground, road, way, i % 2 ? 1 : -1, things, deep)) break;
        }
        i++;
      }
  }
}

/** The two corners of a street's step: straw round the outside of each, targets over it. */
function* laySteps(ground: StreetGround): Steps<void> {
  // (Which bales lie there: seen from the way in they rise toward the middle of the corner.)
  const round: Array<[turn: number, things: Stood[]]> = [
    [112, targetOf(0.6, 1.2)],
    [96, bales([3, 2])],
    [77, [...bales([4, 3, 2]), ...put(targetOf(0.72, 2.2), 0, -0.72)]],
    [58, targetOf(0.75, 1.5)],
    [40, [...bales([4, 3, 2]), ...put(targetOf(0.72, 2.2), 0, -0.72)]],
    [22, bales([4, 3])],
    [6, targetOf(0.75, 1.5)],
    [-9, bales([3, 2, 1])],
  ];
  for (const [name, z] of STEPS) {
    const road = ground.road(name);
    // The middle of each bend, and which way is out of it: the first turns to the north, the second to the east again.
    for (const [cx, cz, begins] of [[-490, z - 10, 0], [-470, z - 32, 180]])
      for (const [turn, things] of round) {
        yield;
        // (Past the end of the bend the way out is square to the street.)
        const a = ((begins + turn) * Math.PI) / 180;
        const [ox, oz] = [Math.cos(a), Math.sin(a)];
        const wall = ground.front(cx + ox * 10, cz + oz * 10, ox, oz);
        const at = ground.asks.land.roadAt(cx + ox * 10, cz + oz * 10, 12, (each) => each === road);
        if (!wall || !at) continue;
        const off = 10 + Math.max(innerOf(road.width) + 0.6, Math.min(wall.far - 0.75, 4.9));
        ground.stand(cx + ox * off, cz + oz * off, facing(-ox, -oz), things);
      }
  }
}

/** Bowyers' Street: seven hundred metres dead straight, and its makers have the street for a yard. From the edge to half a metre short of the middle, now from the left and now from the right. */
function* layBowyers(ground: StreetGround): Steps<void> {
  const road = ground.road('Bowyers\' Street');
  const yard: Stood[][] = [
    // (Told as they lie from the left: -0.5 is half a metre short of the middle.)
    [...put(stavesOf(3.4), -2.3, 0.3), ...put(arrowsOf([[-0.4, 0], [0.4, 0]]), -4.6, -0.6), ...put(mark(MADDER, UNDYED), -1, -0.9)],
    [...put(targetOf(0.85, 1.6), -1.4), ...put(targetOf(0.85, 1.6), -3.3, -0.3), ...put(bales([2, 1]), -4.8, 0.3), ...put(mark(INDIGO, UNDYED), -2.4, -0.9)],
    [...put(arrowsOf(), -1.7, 0.2), ...put(bowsOf(5), -3.9, -0.1), ...put(mark(MADDER, UNDYED), -1.2, -0.9)],
  ];
  for (const [i, z] of [-770, -890, -1018, -1145, -1270, -1400].entries()) {
    yield;
    const way = ground.on(road, 'z', z);
    if (way) reach(ground, way, i % 2 ? 1 : -1, yard[i % yard.length]);
  }
  // Horse Street is wider and bends only a little: what is brought for the horses stands in it twice.
  const horse = ground.road('Horse Street');
  for (const [z, side, things] of [
    [-758, 1, [...put(cart('bales'), -0.6), ...put(sheaves, -3.2, 0.2), ...put(stack(1, 2.7), -5.2), ...put(mark(INDIGO, UNDYED), 0.7, -0.7)]],
    [-1040, -1, [...put(sheaves, -0.5, 0.1), ...put(cart('bales'), -3.2, 0.1), ...put(saddleOf(MADDER), -5.4), ...put(mark(MADDER, UNDYED), 0.7, -0.7)]],
  ] as Array<[number, number, Stood[]]>) {
    yield;
    const way = ground.on(horse, 'z', z);
    if (way) reach(ground, way, side, things);
  }
}

/** Lamps where the quarter's streets cross, on two of the four corners. */
function* layCorners(ground: StreetGround): Steps<void> {
  const down = ['Bowyers\' Street', 'Horse Street'].map((name) => ground.road(name));
  for (const road of ['Spear Street', 'Archers\' Row', 'Bow Street', 'Falcon Row', 'Saddle Street'].map((name) => ground.road(name)))
    for (const other of down) {
      yield;
      // (Where the two lines meet: between two places of the one that lie on either side of the other.)
      for (let i = 0; i + 1 < road.x.length; i++) {
        const at = ground.asks.land.roadAt(road.x[i], road.z[i], 6, (each) => each === other);
        if (!at || at.far > 3.2) continue;
        for (const [sx, sz] of [[1, 1], [-1, -1]]) ground.stand(road.x[i] + sx * (other.width / 2 + 0.35), road.z[i] + sz * (road.width / 2 + 0.35), 0, lamp);
        break;
      }
    }
}

// ---- Round the castle.

function* layMoats(ground: StreetGround): Steps<void> {
  // Lanterns on the water's side of Outer moat street, one every thirty metres, and nothing else.
  const outer = ground.road('Outer moat street');
  for (let s = 15; s < ground.long(outer); s += 30) {
    yield;
    const way = ground.on(outer, 's', s);
    if (!way || !mine(way.x, way.z) || ground.meets(outer, way.x, way.z, 3)) continue;
    const far = Math.hypot(way.x - KEEP.x, way.z - KEEP.z);
    const off = far - outer.width / 2 - 0.35;
    ground.stand(KEEP.x + ((way.x - KEEP.x) / far) * off, KEEP.z + ((way.z - KEEP.z) / far) * off, 0, lamp);
  }
  // Four of stone on the outer side of Inner moat street, from the west gate's bridge to the mouth of the castle garden: whoever wonders what they lead to, finds it.
  for (const degrees of [15, 23, 31, 39]) {
    yield;
    const a = (degrees * Math.PI) / 180;
    ground.stand(KEEP.x - Math.cos(a) * 157.2, KEEP.z - Math.sin(a) * 157.2, 0, lantern);
  }
}

/** The riding ground: ninety metres of sand between the moats, a rail along both its sides, and three boards to shoot at from the saddle. */
const RIDE = { x: -155, z: -925, long: 90, wide: 14 };
function* layRiding(ground: StreetGround): Steps<void> {
  const c = Math.SQRT1_2;
  /** A place on it: `u` metres along, to the south-east, and `v` across, toward the keep. */
  const at = (u: number, v: number): [number, number] => [RIDE.x + (u + v) * c, RIDE.z + (u - v) * c];
  const inward = facing(c, -c);
  const LENGTH = 9;
  for (let u = -RIDE.long / 2; u < RIDE.long / 2; u += LENGTH) {
    yield;
    const last = u + LENGTH >= RIDE.long / 2;
    for (const v of [-RIDE.wide / 2, RIDE.wide / 2]) {
      const [x, z] = at(u + LENGTH / 2, v);
      ground.stand(x, z, inward, [{ make: (b, place) => rail(b, place, LENGTH - 0.05, last), weighs: 60, feet: [[-LENGTH / 3, 0, 0.3], [-LENGTH / 9, 0, 0.3], [LENGTH / 9, 0, 0.3], [LENGTH / 3, 0, 0.3]] }]);
    }
  }
  // (Now a little to one side of the middle and now to the other: three at a gallop is a line that has to be found.)
  for (const [u, v] of [[-24, 2.4], [2, -2.2], [27, 1.8]]) {
    const [x, z] = at(u, v);
    ground.stand(x, z, facing(-c, -c), boardOn);
  }
  for (const [u, v] of [[-47, 8.6], [-47, -8.6], [47, 8.6], [47, -8.6]]) {
    const [x, z] = at(u, v);
    ground.stand(x, z, inward, mark(MOSS, UNDYED, 6.6));
    const [fx, fz] = at(u * 0.97, v * 1.1);
    if (v > 0) ground.stand(fx, fz, inward, fire);
  }
  yield;
}

// ---- The merchants' west end, and the craftsmen's lanes to the east of the moat.

const ROWS: RowStreet[] = [
  // Carters who have come in from the ring and are not yet unloaded.
  { name: 'Long Street', axis: 'x', from: -628, to: -450, every: 19, over: 'lanterns', overEvery: 44, narrows: [[-488, 1, [...put(cart('bales'), -0.6), ...put(bales([3, 2]), -2.9, 0.4), ...put(bales([4, 3, 2]), -5, 0.1), ...put(mark(PERSIMMON, UNDYED), 0.7, -0.6)]]], pieces: [[cart('bales'), 0.8], [bales([5, 4, 3]), 0.5], [water, 0.6], [cart('crates'), 0.8], [casks([4, 3]), 0.45]] },
  { name: 'Cloth Street', axis: 'x', from: -626, to: -450, every: 25, over: 'cloths', overEvery: 30, pieces: [[cloths([INDIGO, MADDER, PERSIMMON]), 0.95], [basketPile([4, 3]), 0.45], [cloths([MOSS, INDIGO, INDIGO]), 0.95], [cart('bales'), 0.8]] },
  { name: 'Paper Street', axis: 'x', from: -560, to: -450, every: 25, over: 'lanterns', overEvery: 32, pieces: [[parasols, 0.8], [boards, 0.95], [basketPile([3, 2, 1]), 0.45]] },
  // Where the bowyers sell what their brothers make further up.
  { name: 'Bowyers\' Street', axis: 'z', from: -566, to: -758, every: 24, over: 'lanterns', overEvery: 40, pieces: [[bowsOf(5), 0.5], [arrowsOf([[-0.5, 0], [0.5, 0]]), 0.45], [stavesOf(3.2), 0.6], [trunks, 0.8], [targetOf(), 0.5]] },
  { name: 'Horse Street', axis: 'z', from: -604, to: -796, every: 21, over: 'lanterns', overEvery: 46, pieces: [[sheaves, 0.55], [saddleOf(INDIGO), 0.5], [drink, 0.5], [cart('bales'), 0.8], [stack(1, 2.7), 1], [saddleOf(MADDER), 0.5]] },
];

export const samurai: District = {
  name: 'samurai',
  title: "The samurai quarter, the merchants' west end, the castle grounds between the moats, the craftsmen round them",
  ground: GROUND,
  // Its quarters: samurai (long houses, gates and walls), merchants (west of Horse Street) and craftsmen (round the outer moat, and the lanes east of it as far as Willow Boulevard).
  stories: { samurai: { fronts: { gate: GATES } } },
  *lay(ground) {
    yield* laySteps(ground);
    yield* layBowyers(ground);
    // The two real gates: a guest is expected at both, and at night there is fire.
    for (const n of [0, 1]) {
      ground.adorn(ground.sight('barrack_gate', n), [...put(cone(1.4), -3.1, 1.6), ...put(cone(1.4), 3.1, 1.6), ...put(fire, -5.2, 1.5), ...put(fire, 5.2, 1.5)]);
      yield;
    }
    for (const street of ROWS) yield* layRow(ground, street);
    yield* layWalls(ground);
    yield* layCorners(ground);
    yield* layMoats(ground);
    yield* layRiding(ground);
  },
};
