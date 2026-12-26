import type { Steps } from '../../steps';
import { INDIGO, MADDER, MOSS, PERSIMMON } from '../../town/props';
import { lamps, WEIGHS, type Told } from '../dressHousesFront';
import { facing, type Along, type OnWay, type Stood, type StreetGround } from '../dressStreetGround';
import { aside, bales, basketPile, boards, cart, casks, cloths, drink, lamp, lantern, mark, parasols, pine, put, seat, stack, trunks, water } from '../dressStreetGroups';
import { innerOf, layRow, reach, type Piece, type RowStreet } from '../dressStreetRows';
import { UNDYED } from '../dressStreetThings';
import { KEEP } from '../../map/valley';
import type { ValleyRoad } from '../valleyLand';
import { layCraftLanes, layMoatSide } from './crafts';
import { OVER_INDIGO } from './craftsThings';
import { farFrom, type Box, type District } from './district';
import { arrowsOf, boardOn, bowsOf, buttsOf, cone, drum, fire, fireBasket, mountingStone, over, perchOf, rail, saddleOf, sandCone, sheaves, spearsOf, stavesOf, targetOf } from './samuraiThings';
import { bellsBefore } from './templesPlaces';
import { BELL } from './templesThings';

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

// ---- The three streets that break step.

/** The step in each of the three streets: nothing stands along the walls there but what is meant to. */
const STEPS: Array<[name: string, z: number]> = [['Spear Street', -830], ['Bow Street', -1080], ['Saddle Street', -1330]];
const inStep = (x: number, z: number) => STEPS.some(([, at]) => Math.abs(x + 480) < 19 && z < at + 9 && z > at - 51);

/**
 * The corners the letter is delivered round, sideways (jobsList.ts): where its four streets cross. Nothing stands at the
 * wayside this near to them, metres: a cone of sand at the inside of one ended the slide of whoever cut it a little.
 */
const LETTER: Array<[x: number, z: number]> = [[-434, -872], [-403, -1123], [-537, -1080], [-535, -1332]];
const NEAR = 16;
const atCorner = (x: number, z: number) => LETTER.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < NEAR);

// ---- The gates.

/** A gate's place is four metres wide, its door in the middle: what stands there stands at its posts. */
const GATES: Told[] = [
  [1, (f) => bare(f) || (sand(f), stone(f), lamps(f, 1, 1.15))],
  [1, (f) => bare(f) || (sand(f), fires(f))],
  [1, (f) => bare(f) || (stone(f), lamps(f, 2, 1.15))],
];
type Front = Parameters<Told[1]>[0];
/** Whether nothing stands before a gate: the two that have a real one built round them (landmarksSamurai.ts) are dressed with that one, below, and at the thrown corners there is straw between the gates and the car has to have the rest. */
function bare(f: Front): boolean {
  if (f.lot.eave > 4) return true;
  const [x, z] = [(f.lot.x[0] + f.lot.x[1]) / 2, (f.lot.z[0] + f.lot.z[1]) / 2];
  if (!inStep(x, z) && !atCorner(x, z)) return false;
  lamps(f, 2, 1.15);
  return true;
}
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

/** Whether a gate is here on this side of the street, or so near that what stands beside its posts would be stood in. */
const atGate = (ground: StreetGround, way: OnWay, wx: number, wz: number, near = 4.5): boolean =>
  [-near, -near / 2, 0, near / 2, near].some((on) => ground.front(way.x + way.dx * on, way.z + way.dz * on, wx, wz)?.lot.face === 'gate');

/** Stand something at the foot of a wall that runs along a road, its front to the road; whether it stands. Not where a gate is, nor near another road. */
function atWall(ground: StreetGround, road: ValleyRoad, way: OnWay, side: number, things: Stood[], deep: number): boolean {
  const [wx, wz] = [-way.dz * side, way.dx * side];
  const wall = ground.front(way.x, way.z, wx, wz);
  if (!wall || atCorner(way.x, way.z) || atGate(ground, way, wx, wz) || ground.meets(road, way.x, way.z, 6)) return false;
  // (As far out as the wall lets it.)
  for (let off = wall.far - deep; off >= innerOf(road.width) + deep; off -= 0.12) {
    const [x, z] = [way.x + wx * off, way.z + wz * off];
    if (ground.clear(x, z, deep * 0.8) && ground.stand(x, z, facing(-wx, -wz), things)) return true;
  }
  return false;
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
const WALLED: Walled[] = [
  { name: 'Spear Street', axis: 's', from: 12, to: 250, every: 34, known: [[spearsOf(5), 0.5], [spearsOf(4, 3.6), 0.5]] },
  { name: 'Bow Street', axis: 's', from: 12, to: 250, every: 30, known: [[drum, 0.6], [arrowsOf([[-0.5, 0], [0.5, 0]]), 0.45], [bowsOf(4), 0.45]] },
  { name: 'Saddle Street', axis: 's', from: 12, to: 260, every: 30, known: [[saddleOf(INDIGO), 0.5], [sheaves, 0.55], [saddleOf(MADDER), 0.5]] },
  { name: 'Archers\' Row', axis: 's', from: 12, to: 330, every: 38, known: [[targetOf(), 0.5], [drum, 0.6]] },
  { name: 'Falcon Row', axis: 's', from: 12, to: 330, every: 38, known: [[perchOf(INDIGO), 0.4], [perchOf(MOSS), 0.4], [perchOf(MADDER), 0.4]] },
  // (These two are the longest walls there are. What stands there is what the street is named for, now on this side and now on that.)
  { name: 'Bowyers\' Street', axis: 'z', from: -782, to: -1396, every: 33, known: [[targetOf(), 0.5], [stavesOf(3.2), 0.6], [spearsOf(5), 0.5], [targetOf(0.85, 1.6), 0.5], [bowsOf(5), 0.5]] },
  { name: 'Horse Street', axis: 'z', from: -800, to: -1396, every: 33, known: [[sheaves, 0.55], [stack(1, 2.7), 1], [saddleOf(INDIGO), 0.5], [bales([4, 3, 2]), 0.5], [drink, 0.5]] },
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
  // (Seen from the way in they rise toward the middle of the corner, where a car would arrive that did not turn.)
  const round: Array<[turn: number, things: Stood[]]> = [
    [108, bales([3, 2])],
    [90, targetOf(0.7, 1.4)],
    [73, buttsOf([4, 3, 2], [[-0.5, 1.35, 0.6]])],
    [53, buttsOf([4, 4, 3], [[0.35, 1.6, 0.68]])],
    [33, buttsOf([4, 3, 2], [[-0.3, 1.35, 0.6]])],
    [14, targetOf(0.75, 1.5)],
    [-3, bales([4, 3])],
  ];
  for (const [name, z] of STEPS) {
    const road = ground.road(name);
    // The middle of each bend, and which way is out of it: the first turns to the north, the second to the east again.
    for (const [cx, cz, begins] of [[-490, z - 10, 0], [-470, z - 32, 180]])
      for (const [turn, things] of round)
        // (Where a gate is in the way, a little to the one side of it or to the other.)
        nudged: for (const nudge of [0, 5, -5, 9, -9]) {
          yield;
          const a = ((begins + turn + nudge) * Math.PI) / 180;
          const [ox, oz] = [Math.cos(a), Math.sin(a)];
          if (atGate(ground, { x: cx + ox * 10, z: cz + oz * 10, dx: -oz, dz: ox }, ox, oz, 2) || ground.meets(road, cx + ox * 15, cz + oz * 15, 2.5)) continue;
          // As far out as the wall lets it, and never nearer to the middle of the street than anything may stand.
          for (let off = 14.7; off > 10 + innerOf(road.width) + 0.5; off -= 0.12) if (ground.clear(cx + ox * off, cz + oz * off, 0.4) && ground.stand(cx + ox * off, cz + oz * off, facing(-ox, -oz), things)) break nudged;
        }
  }
}

/** Bowyers' Street: seven hundred metres dead straight, and its makers have the street for a yard. From the edge to a step short of the middle, now from the left and now from the right. */
function* layBowyers(ground: StreetGround): Steps<void> {
  const road = ground.road('Bowyers\' Street');
  const yard: Stood[][] = [
    // (Told as they lie from the left, and all of it moved three quarters of a metre further to that side below.)
    [...put(stavesOf(3.2), -2.2, 0.3), ...put(arrowsOf([[0, 0]]), -4.3, 0.1), ...put(mark(MOSS, UNDYED), -1, -0.9)],
    [...put(targetOf(0.85, 1.6), -1.35), ...put(targetOf(0.85, 1.6), -3.1, -0.3), ...put(bales([2, 2, 1]), -4.15, 0.6), ...put(mark(INDIGO, UNDYED), -2.4, -0.9)],
    [...put(arrowsOf(), -1.5, 0.2), ...put(bowsOf(4), -3.5, -0.1), ...put(mark(PERSIMMON, INDIGO), -1.2, -0.9)],
  ];
  for (const [i, z] of [-770, -890, -1018, -1145, -1270, -1400].entries()) {
    yield;
    const way = ground.on(road, 'z', z);
    // (The last of them leaves the middle free: a lit candle is delivered along here.)
    if (way) reach(ground, way, i % 2 ? 1 : -1, put(yard[i % yard.length], z === -1400 ? -1.5 : -0.75));
  }
  // Horse Street is wider and bends only a little: what is brought for the horses stands in it twice.
  const horse = ground.road('Horse Street');
  for (const [z, side, things] of [
    [-758, 1, aside([...put(cart('bales'), -0.6), ...put(sheaves, -3.2, 0.2), ...put(mark(INDIGO, UNDYED), 0.7, -0.7)])],
    [-1040, -1, aside([...put(sheaves, -0.5, 0.1), ...put(cart('bales'), -3.2, 0.1), ...put(mark(MOSS, UNDYED), 0.7, -0.7)])],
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
        // (Not every crossing is square: outward from it until the lamp is out of both streets.)
        for (const s of [1, -1])
          for (let out = 0; out < 5; out += 0.25) {
            const [x, z] = [road.x[i] + s * (other.width / 2 + 0.35 + out), road.z[i] + s * (road.width / 2 + 0.35 + out * 0.3)];
            const out1 = ground.asks.land.roadAt(x, z, 12);
            if ((!out1 || out1.far > out1.road.width / 2 + 0.2) && ground.stand(x, z, 0, lamp)) break;
          }
        break;
      }
    }
}

/** The south of Bell Lane, up to Temple Street, lies in this ground: its bells begin here, or for a hundred and forty metres it would be a lane like any other. */
function* layBells(ground: StreetGround): Steps<void> {
  for (const { x, z, dx, dz, side } of bellsBefore(ground.asks.land)) {
    yield;
    if (ground.clear(x, z, 0.4)) ground.stand(x, z, facing(dz * side, -dx * side), BELL);
  }
}

// ---- Round the castle.

function* layMoats(ground: StreetGround): Steps<void> {
  // Lanterns on the water's side of Outer moat street, one every thirty metres. (What stands on its outer side: layMoatSide in crafts.ts.)
  const outer = ground.road('Outer moat street');
  for (let s = 15; s < ground.long(outer); s += 30) {
    yield;
    const way = ground.on(outer, 's', s);
    if (!way || !mine(way.x, way.z) || ground.meets(outer, way.x, way.z, 3)) continue;
    const far = Math.hypot(way.x - KEEP.x, way.z - KEEP.z);
    // (To the east craftsmen live on the water's side too, with lanterns of their own under their eaves.)
    const house = ground.front(way.x, way.z, (KEEP.x - way.x) / far, (KEEP.z - way.z) / far);
    if (house && house.lot.kind !== 'wall' && house.lot.face !== 'nagaya') continue;
    for (let off = far - outer.width / 2 - 0.4; off < far - outer.width / 2 + 0.7; off += 0.1) if (ground.stand(KEEP.x + ((way.x - KEEP.x) / far) * off, KEEP.z + ((way.z - KEEP.z) / far) * off, 0, lamp)) break;
  }
  // Four of stone on the outer side of Inner moat street, from the west gate's bridge to the mouth of the castle garden: whoever wonders what they lead to, finds it.
  for (const degrees of [15, 23, 31, 39]) {
    yield;
    const a = (degrees * Math.PI) / 180;
    ground.stand(KEEP.x - Math.cos(a) * 157.2, KEEP.z - Math.sin(a) * 157.2, 0, lantern);
  }
}

/**
 * Eight stops on the keep's side of Inner moat street, one between every two of its gates and bridges: whoever goes round it
 * once has met what the castle lives by, and is never longer than four seconds with nothing to steer past. Told in their own place, their length along the street and their front to it.
 */
const STOPS: Array<[degrees: number, things: Stood[]]> = [
  // Where the guard shoots: butts of straw, and the bows.
  [66, [...put(buttsOf([4, 3, 2], [[-0.4, 1.35, 0.6]]), 0, -0.6), ...put(targetOf(0.75, 1.5), -3.4), ...put(targetOf(0.75, 1.5), 3.4), ...put(bowsOf(4), 6.4, 0.3), ...put(fire, -5.8, 0.4)]],
  // A wall is being mended: trunks, a cart of tiles, and a lamp for whoever comes late.
  [126, [...put(trunks, -2.6), ...put(trunks, 2.4, -0.5, 0.12), ...put(cart('crates'), 6.6, 0, 0.3), ...put(lamp, -5.6, 0.9), ...put(stack(1, 2.7), -8, -0.4)]],
  // The horses' fodder, and a saddle that is being mended.
  [156, [...put(sheaves, -2.6), ...put(sheaves, 0.4, -0.3), ...put(saddleOf(INDIGO), 3.2, 0.2), ...put(stack(1, 2.7), -5.6, -0.4)]],
  // The night watch: fire in baskets, spears, a banner.
  [214, [...[-5.4, -1.8, 1.8, 5.4].flatMap((x) => put(fire, x, 0.3)), ...put(spearsOf(5), -3.6, -0.6), ...put(spearsOf(5), 3.6, -0.6), ...put(mark(INDIGO, UNDYED, 6.2), 0, -0.4)]],
  // The lord's rice, counted under two banners: the largest heap there is on the ring, and the softest.
  [240, [...put(bales([6, 5, 4]), -2.1), ...put(bales([5, 4, 3]), 2.1, -0.1), ...put(mark(INDIGO, UNDYED, 6.2), -5, -0.2), ...put(mark(INDIGO, UNDYED, 6.2), 5, -0.2)]],
  // The drums that call the hours, and wood for whoever beats them at night.
  [276, [...put(drum, -2.3), ...put(drum, 0), ...put(drum, 2.3), ...put(fire, -4.6, 0.3), ...put(trunks, 5.6, -0.3)]],
  // Where tea is drunk out of doors, with the keep behind it.
  [303, [...put(lantern, -4.6, 0.4), ...put(lantern, 4.6, 0.4), ...put(seat, -1.6), ...put(seat, 1.9, -0.2), ...put(parasols.slice(0, 1), 0.2, -1.6), ...put(pine, 6.6), ...put(pine, -6.6)]],
  // Sake for the garrison.
  [338, [...put(casks([4, 3, 2]), -1.7), ...put(casks([3, 2, 1]), 1.4, 0.2), ...put(cart('bales'), 4.6, 0.1), ...put(mark(PERSIMMON, UNDYED, 6.2), -4, -0.2)]],
];
function* layInnerMoat(ground: StreetGround): Steps<void> {
  const off = KEEP.inner - ground.road('Inner moat street').width / 2 - 2;
  for (const [degrees, things] of STOPS) {
    yield;
    const a = (degrees * Math.PI) / 180;
    ground.stand(KEEP.x - Math.cos(a) * off, KEEP.z - Math.sin(a) * off, facing(-Math.cos(a), -Math.sin(a)), things);
  }
  yield;
  // And outside the moat, where Needle Street and the diagonal run together over a wide sheet of sand: the craftsmen's goods wait there for a cart, between two lamps.
  ground.stand(333.6, -959.6, 0.5, [...put(basketPile([4, 3, 2, 1]), 0, 0.5), ...put(basketPile([3, 2, 1]), 0.2, -0.5, Math.PI), ...put(lamp, 2.3, 0.4)]);
  ground.stand(319, -958, 0, lamp);
}

/** The riding ground: ninety metres of sand between the moats (`ridingSand` in landmarksSamurai.ts), a rail along both its sides, and three boards to shoot at from the saddle. In its own place, its length along x, the keep away from +z. */
function* layRiding(ground: StreetGround): Steps<void> {
  const sand = ground.sight('riding_ground');
  const LENGTH = 9;
  for (let k = 0; k < 10; k++) {
    yield;
    for (const z of [-7, 7]) ground.adorn(sand, [{ x: (k - 4.5) * LENGTH, z, make: (b, at) => rail(b, at, LENGTH, k === 0), weighs: 60, feet: [[-LENGTH / 3, 0, 0.3], [-LENGTH / 9, 0, 0.3], [LENGTH / 9, 0, 0.3], [LENGTH / 3, 0, 0.3]] }]);
  }
  // (Now a little to one side of the middle and now to the other: three at a gallop is a line that has to be found.)
  for (const [x, z] of [[-24, -2], [2, 2], [27, -1.6]]) ground.adorn(sand, put(boardOn, x, z, Math.PI / 2 + Math.PI));
  yield;
  // Two banners at either end, and by night a fire beside each on the side of the street.
  for (const x of [-47.5, 47.5]) {
    for (const z of [-8.6, 8.6]) ground.adorn(sand, put(mark(MOSS, UNDYED, 6.6), x, z, x < 0 ? -Math.PI / 2 : Math.PI / 2));
    ground.adorn(sand, put(fire, x * 0.985, -10));
  }
}

// ---- The merchants' west end, and the craftsmen's lanes to the east of the moat.

const ROWS: RowStreet[] = [
  // Carters who have come in from the ring and are not yet unloaded.
  { name: 'Long Street', axis: 'x', from: -628, to: -450, every: 19, over: 'lanterns', overEvery: 44, narrows: [[-488, 1, aside([...put(cart('bales'), -0.6), ...put(bales([3, 2]), -2.9, 0.4), ...put(mark(PERSIMMON, INDIGO), 0.7, -0.6)])]], pieces: [[cart('bales'), 0.8], [bales([5, 4, 3]), 0.5], [water, 0.6], [cart('crates'), 0.8], [casks([4, 3]), 0.45]] },
  { name: 'Cloth Street', axis: 'x', from: -626, to: -450, every: 25, over: OVER_INDIGO, overEvery: 44, pieces: [[cloths([INDIGO, INDIGO, INDIGO]), 0.95], [basketPile([4, 3]), 0.45], [cloths([INDIGO, INDIGO]), 0.95], [cart('bales'), 0.8]] },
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
    yield* layCraftLanes(ground, 'west');
    yield* layWalls(ground);
    yield* layCorners(ground);
    yield* layBells(ground);
    yield* layMoats(ground);
    yield* layMoatSide(ground, GROUND);
    yield* layInnerMoat(ground);
    yield* layRiding(ground);
  },
};
