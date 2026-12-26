import type { Steps } from '../../steps';
import { INDIGO, MADDER, MOSS, PERSIMMON } from '../../town/props';
import { lamps } from '../dressHousesFront';
import { facing, type Along, type Stood, type StreetGround } from '../dressStreetGround';
import { aside, bales, basketPile, boards, cart, casks, lamp, lantern, lights, mark, parasols, pine, put, seat, stallOf, trunks, water, type Reach } from '../dressStreetGroups';
import { innerOf, layRow, reach, type Piece } from '../dressStreetRows';
import { flatBoat } from '../dressStreetSquares';
import { UNDYED } from '../dressStreetThings';
import { diceAt } from '../housesPlan';
import { layCraftLanes } from './crafts';
import { LANTERN_MEN, pennantsOver, ropeRest, SCREEN_MEN, spar, UMBRELLA_MEN } from './cityThings';
import type { District } from './district';
import { barrelsUp, cedar, chests, crane, irons, lanterns, net, over, poles, ropeRack, ropes, sail, wallCloth, willow, type Hung, type Overhead } from './harbourThings';

/**
 * The merchants' and craftsmen's east, Willow Boulevard, the canal, the harbour quarter, the great quay, Fan Island.
 *
 * The harbour is a stitch: five streets and four that cross them, all of white storehouses and blind at every corner. So each
 * is known by what lies about in it, always the same goods in the same two colours, and close against the walls: whoever
 * keeps to the middle has nine metres of street. In the three long cross streets something reaches half across midway between two
 * crossings, from the left and from the right in turn. Where two streets meet there is a lamp at two of the corners.
 *
 * The two bridges and the wooded middle of Fan Island are left empty, and so is the ground before the two doors of the
 * delivery that begins on Quay Street and ends on the island (`KEPT`).
 */

/** Where a load is taken up and handed over, or a car has to turn: nothing stands within so many metres. */
const KEPT: Array<[x: number, z: number, far: number]> = [[944, -1146, 8], [1185.3, -1054.4, 7.5]];
const kept = (x: number, z: number) => KEPT.some(([kx, kz, far]) => Math.hypot(kx - x, kz - z) < far);

/** A street whose goods lie against its walls. `every`: metres from one heap to the next. */
interface Lane {
  name: string;
  axis?: Along;
  from?: number;
  to?: number;
  every: number;
  pieces: Piece[];
  /** What reaches half across it, and where: metres along it from where it begins. */
  across?: Array<[at: number, things: Reach]>;
  /** What hangs over it, every so many metres, the first of them ten metres in: whoever turns into it sees at once which street it is. */
  above?: [Overhead | ((half: number) => Stood[]), every: number];
}

function* layLane(ground: StreetGround, lane: Lane): Steps<void> {
  const road = ground.road(lane.name);
  const axis = lane.axis ?? 's';
  const to = lane.to ?? ground.long(road);
  const across = lane.across ?? [];
  // (From the left and from the right in turn.)
  for (const [n, [at, things]] of across.entries()) {
    yield;
    const way = ground.on(road, axis, at);
    if (way) reach(ground, way, n % 2 ? 1 : -1, things);
  }
  const hung = lane.above?.[0];
  const hangs = (half: number) => (typeof hung === 'function' ? hung(half) : over(hung!, half));
  for (let at = 14; lane.above && at < to - 8; ) {
    yield;
    const way = ground.on(road, axis, at);
    if (!way || ground.meets(road, way.x, way.z, 3) || across.some(([mid]) => Math.abs(mid - at) < 10)) {
      at += 4;
      continue;
    }
    // (As wide as the walls let it. Its two canes stand against them.)
    const done = [5.6, 5.3, 5, 4.7].some((half) => [1, -1].every((s) => ground.clear(way.x - way.dz * half * s, way.z + way.dx * half * s, 0.15)) && ground.stand(way.x, way.z, facing(way.dx, way.dz), hangs(half)));
    at += done ? lane.above[1] : 3;
  }
  let [side, k] = [1, 0];
  for (let at = lane.from ?? 10; at < to - 8; ) {
    yield;
    const way = ground.on(road, axis, at);
    if (!way || ground.meets(road, way.x, way.z, 4) || across.some(([mid]) => Math.abs(mid - at) < 13)) {
      at += 3;
      continue;
    }
    const [things, deep] = lane.pieces[k % lane.pieces.length];
    const [wx, wz] = [-way.dz * side, way.dx * side];
    const wall = ground.front(way.x, way.z, wx, wz)?.far ?? road.width / 2 + 1.2;
    const off = Math.max(innerOf(road.width) + deep, wall - deep - 0.35);
    const [x, z] = [way.x + wx * off, way.z + wz * off];
    if (kept(x, z) || !ground.clear(x, z, deep) || !ground.stand(x, z, facing(-wx, -wz), things)) {
      at += 3;
      // (If this side has no room here, perhaps the other has.)
      side = -side;
      continue;
    }
    k++;
    side = -side;
    at += lane.every * (0.8 + 0.4 * diceAt(x, z, 33)());
  }
}

// ---- The harbour quarter.

const tall = (dye: number) => mark(dye, UNDYED, 5.8);
/**
 * What reaches into a cross street: from its left edge to a metre and a half short of its middle. (A car is kept out of things by a
 * circle of a metre and a quarter: when these came nearer, they took a car that kept to the very middle by the wing. Now that car
 * goes by with a hand to spare, and only whoever drifts is caught.)
 */
const STACKED: Reach = [...put(barrelsUp([3, 2, 1], PERSIMMON), -2.9), ...put(barrelsUp([3, 2], PERSIMMON), -3.1, 1.35), ...put(tall(INDIGO), -1.3, -0.9)];
const ROLLED: Reach = [...put(barrelsUp([3, 2, 1], PERSIMMON), -2.9, 0.4), ...put(casks([2, 1]), -4.35, -0.5), ...put(casks([3, 2]), -3.3, 1.5), ...put(tall(INDIGO), -1.4, -0.8)];
const HOISTED: Reach = [...put(crane(MOSS), -4.05, 0, Math.PI / 2), ...put(bales([3, 2]), -2.45, 0.2), ...put(bales([2, 1]), -3.4, -1)];
const CRATED: Reach = [...put(crane(PERSIMMON), -4.05, -1.7, Math.PI / 2), ...put(cart('bales'), -2.95, 0.4)];
// (Three poles and close to the wall: a fourth stood where the car's wing went by, and fell across the picture.)
const RINGED: Reach = [...put(poles([4.6, 5.2, 4.4]), -3.25), ...put(ropes([2, 1]), -3.8, -1.1), ...put(casks([3, 2]), -3.2, 1.2)];
const SAILS = (dye: number): Reach => put(sail(3.8, dye), -2.5);

const LANES: Lane[] = [
  { name: 'Rope Street', above: ['hanks', 52], every: 14, pieces: [[ropeRack(5), 0.62], [ropes([3, 2]), 0.62], [ropes([2, 1]), 0.62], [ropeRack(4), 0.62], [tall(MOSS), 0.3], [ropes([3, 2, 1]), 0.62], [ropeRack(5), 0.62], [ropes([3, 2]), 0.62], [tall(MOSS), 0.3]] },
  { name: 'Sail Street', above: ['sail', 62], every: 16, across: [[78, SAILS(INDIGO)], [163, SAILS(INDIGO)], [270, SAILS(INDIGO)], [371, SAILS(INDIGO)]], pieces: [[sail(5, INDIGO), 0.45], [ropes([2, 1]), 0.62], [sail(4.2, INDIGO), 0.45], [basketPile([3, 2]), 0.45], [sail(5.8, INDIGO), 0.45]] },
  { name: 'Anchor Street', above: ['anchor', 52], every: 15, pieces: [[irons(3), 0.75], [ropes([2, 1]), 0.62], [irons(2), 0.75], [tall(PERSIMMON), 0.3], [irons(3), 0.75], [tall(PERSIMMON), 0.3], [irons(2), 0.75], [ropes([3, 2]), 0.62]] },
  { name: 'Tea Ship Street', above: ['papers', 52], every: 15, pieces: [[chests([4, 3, 2]), 0.5], [chests([3, 2]), 0.5], [tall(MOSS), 0.3], [chests([4, 3]), 0.5], [chests([3, 2, 1]), 0.5], [cart('crates'), 0.8], [tall(MOSS), 0.3]] },
  { name: 'Net Street', above: ['net', 50], every: 16, pieces: [[net(5, PERSIMMON), 0.45], [basketPile([4, 3]), 0.45], [net(4.2, PERSIMMON), 0.45], [net(5.6, PERSIMMON), 0.45], [basketPile([3, 2, 1]), 0.45]] },
  // The four that cross them.
  { name: 'Sake Street', above: ['cedar', 52], every: 14, pieces: [[casks([4, 3, 2, 1]), 0.45], [cedar, 0.3], [casks([3, 2, 1]), 0.45], [casks([4, 3, 2]), 0.45], [cedar, 0.3]] },
  { name: 'Barrel Street', every: 17, across: [[187, STACKED], [290, ROLLED], [393, STACKED], [495, ROLLED], [620, STACKED]], pieces: [[barrelsUp([5], PERSIMMON), 0.6], [barrelsUp([4, 3], PERSIMMON), 0.6], [barrelsUp([3, 2, 1], PERSIMMON), 0.6], [barrelsUp([6], PERSIMMON), 0.6], [tall(INDIGO), 0.3]] },
  { name: 'Crane Street', every: 18, across: [[187, HOISTED], [290, CRATED], [393, HOISTED], [495, CRATED], [622, HOISTED]], pieces: [[bales([4, 3, 2]), 0.5], [crane(MOSS), 0.45], [bales([5, 4]), 0.5], [cart('bales'), 0.8], [crane(PERSIMMON), 0.45]] },
  { name: 'Pilot Street', every: 17, across: [[187, RINGED], [290, RINGED], [393, RINGED], [495, RINGED], [598, RINGED]], pieces: [[poles([5.2, 4.6]), 0.4], [ropes([2, 1]), 0.62], [poles([4.8, 5.4, 4.6]), 0.4], [basketPile([3, 2]), 0.45]] },
];

/** What hangs on the walls of each street, and its two colours: that is read from the side of one's eye, when the goods are already behind. */
const CLOTHS: Record<string, [how: Hung, dye: number, other: number]> = {
  'Rope Street': ['lengths', MOSS, UNDYED],
  'Sail Street': ['band', INDIGO, UNDYED],
  'Anchor Street': ['awning', PERSIMMON, UNDYED],
  'Tea Ship Street': ['lengths', MADDER, MOSS],
  'Net Street': ['band', PERSIMMON, INDIGO],
  'Sake Street': ['band', MADDER, PERSIMMON],
  'Barrel Street': ['awning', INDIGO, PERSIMMON],
  'Crane Street': ['band', MOSS, PERSIMMON],
  'Pilot Street': ['lengths', INDIGO, UNDYED],
};
function* layCloths(ground: StreetGround): Steps<void> {
  const { land, lots } = ground.asks;
  for (const lot of lots) {
    if (lot.quarter !== 'harbour' || lot.kind !== 'gable') continue;
    yield;
    // Its front, and the long sides of one that stands at a corner.
    for (const [i, j] of [[0, 1], ...(lot.left ? [] : [[3, 0]]), ...(lot.right ? [] : [[1, 2]])]) {
      const [x, z, ex, ez] = [(lot.x[i] + lot.x[j]) / 2, (lot.z[i] + lot.z[j]) / 2, lot.x[j] - lot.x[i], lot.z[j] - lot.z[i]];
      const long = Math.hypot(ex, ez);
      // (Out of the wall, to whoever looks at it.)
      const [ox, oz] = [-ez / long, ex / long];
      const street = land.roadAt(x + ox * 3, z + oz * 3, 9);
      const cloth = street && CLOTHS[street.road.name];
      if (!cloth || Math.abs(street.dx * ox + street.dz * oz) > 0.3 || diceAt(x, z, 51)() > 0.55) continue;
      const wide = Math.min(long - 2.4, 5.6);
      const top = lot.eave - 0.35;
      ground.stand(x, z, facing(ox, oz), [{ make: (b, at) => wallCloth(b, at, cloth[0], wide, top, cloth[1], cloth[2]), weighs: 90, feet: [], y: lot.level, itself: true }]);
    }
  }
}

/** Where the five meet the four. */
const CROSSINGS: Array<[x: number, z: number]> = [[553, -722], [658, -745], [763, -767], [854, -786], [637, -845], [742, -867], [833, -887], [510, -923], [615, -946], [721, -968], [811, -987], [594, -1046], [699, -1068], [790, -1088], [573, -1146], [678, -1169], [769, -1188]];

function* layCorners(ground: StreetGround): Steps<void> {
  // The way the five run, and across it.
  const [dx, dz] = [0.978, -0.208];
  for (const [x, z] of CROSSINGS)
    for (const s of [1, -1]) {
      yield;
      // (As near to the corner as the houses let it.)
      for (const [a, b] of [[4.8, 4.8], [5.6, 4.6], [4.6, 5.6], [7, 4.7], [4.7, 7]]) {
        const [px, pz] = [x + s * (a * dx - b * dz), z + s * (a * dz + b * dx)];
        if (ground.clear(px, pz, 0.16) && ground.stand(px, pz, Math.atan2(dx, dz), lamp)) break;
      }
    }
}

// ---- The great quay, and the street along it.

/** Goods from everywhere, waiting for a cart: nothing here has a street of its own yet. */
const LANDED: Piece[] = [[chests([4, 3, 2]), 0.5], [barrelsUp([4, 3], PERSIMMON), 0.6], [bales([5, 4, 3]), 0.5], [ropes([3, 2]), 0.62], [casks([4, 3, 2]), 0.45], [basketPile([4, 3, 2]), 0.45], [cart('crates'), 0.8], [irons(2), 0.75]];

function* layQuay(ground: StreetGround): Steps<void> {
  yield* layLane(ground, { name: 'Quay Street', every: 17, pieces: LANDED });
  // Three islands of cargo on the open ground, each round enough to be taken sideways, with ten metres on either side.
  const ring = (things: Array<[Stood[], number]>, far: number): Stood[] =>
    things.flatMap(([thing, turn]) => put(thing, Math.sin(turn) * far, Math.cos(turn) * far, turn));
  const QUARTER = Math.PI / 2;
  ground.stand(969.5, -870, 0.2, [...ring([[chests([4, 3, 2, 1]), 0], [chests([3, 3, 2]), QUARTER], [chests([5, 4, 3]), 2 * QUARTER], [chests([3, 3, 2]), 3 * QUARTER]], 1.9), ...put(tall(MOSS), 0)]);
  yield;
  ground.stand(970, -905, -0.3, [...put(crane(PERSIMMON), 0, 0, 0.6), ...ring([[bales([5, 4, 3]), 0], [barrelsUp([3, 2], PERSIMMON), QUARTER], [bales([5, 4, 3]), 2 * QUARTER], [barrelsUp([3, 2], PERSIMMON), 3 * QUARTER]], 2.1)]);
  yield;
  ground.stand(969.5, -941, 0.4, [...ring([[casks([5, 4, 3, 2]), 0], [ropes([3, 2, 1]), QUARTER], [casks([5, 4, 3, 2]), 2 * QUARTER], [ropes([3, 2, 1]), 3 * QUARTER]], 2.1), ...put(tall(INDIGO), 0)]);
  yield;
  // At the foot of the light: what its keeper burns, and his seat.
  ground.stand(966, -1027.5, 1.2, trunks);
  ground.stand(967.2, -1015.5, 1.3, seat);
  ground.stand(975, -1036, 0.3, net(5, INDIGO));
  yield;
  // Nets and a stall where the boats come in, along the walk by the water.
  for (const [x, z, turn, things] of [[979, -859, -1.4, net(5, INDIGO)], [979.5, -888, -1.6, basketPile([4, 3])], [979.5, -923, -1.5, stallOf('fish', INDIGO)], [979.5, -928, -1.6, basketPile([3, 2, 1])], [977, -956, -1.4, net(4.6, INDIGO)]] as Array<[number, number, number, Stood[]]>) {
    yield;
    ground.stand(x, z, turn, things);
  }
  // Lanterns at the head of the bridge.
  for (const z of [-984.5, -965.5]) ground.stand(959.5, z, 0, lantern);
}

// ---- Willow Boulevard and the canal.

/** From its left edge to a step before its middle: two willows, and lanterns between them. */
const EVENING = (dye: number): Reach => [...put(willow, -1.9), ...put(lanterns(2.6, dye), -4, 0.1), ...put(willow, -6.1)];
const BOULEVARD: Array<[z: number, things: Reach]> = [[-760, EVENING(INDIGO)], [-867, EVENING(MADDER)], [-980, EVENING(INDIGO)], [-1130, EVENING(MADDER)], [-1240, EVENING(INDIGO)], [-1345, EVENING(MADDER)]];

function* layBoulevard(ground: StreetGround): Steps<void> {
  const road = ground.road('Willow Boulevard');
  for (const [n, [z, things]] of BOULEVARD.entries()) {
    yield;
    const way = ground.on(road, 'z', z);
    if (way) reach(ground, way, n % 2 ? 1 : -1, things);
  }
  // Between them willows at the edge in pairs, one on either side: a driver goes through one gate of them after the other. (One by one, now here and now there, they were lost before the houses.)
  for (let z = -640; z > -1352; z -= 34) {
    yield;
    const way = ground.on(road, 'z', z);
    if (!way || ground.meets(road, way.x, way.z, 5) || BOULEVARD.some(([at]) => Math.abs(at - z) < 17)) continue;
    for (const off of [6.4, -6.4]) {
      const [x, zz] = [way.x - way.dz * off, way.z + way.dx * off];
      if (ground.clear(x, zz, 0.8)) ground.stand(x, zz, z + off, willow);
    }
  }
}

function* layCanal(ground: StreetGround): Steps<void> {
  const canal = ground.asks.land.rivers[2];
  // Lighters tied up below the storehouses. (Not at its hiding place, which has its own.)
  for (const [z, off, turn] of [[-672, 3.4, 0.03], [-742, -3.8, -0.05], [-790, 3.6, 0.02], [-868, 3.8, 0.04], [-1010, -3.6, 0.2], [-1062, 3.4, 0.28]]) {
    yield;
    let i = 0;
    while (i + 2 < canal.z.length && canal.z[i + 1] > z) i++;
    const x = canal.x[i] + ((canal.x[i + 1] - canal.x[i]) * (z - canal.z[i])) / (canal.z[i + 1] - canal.z[i] || 1) + off;
    ground.stand(x, z, turn, [{ make: flatBoat, weighs: 256, feet: [], y: canal.level[i] - 0.12 }]);
  }
}

// ---- Fan Island: foreign goods behind white walls, parasols, and lamps along the water.

const FOREIGN: Piece[] = [[chests([3, 2, 1]), 0.5], [parasols, 0.8], [stallOf('pots', MADDER, MOSS), 1], [basketPile([3, 2]), 0.45], [chests([4, 3]), 0.5], [stallOf('cloth', MOSS), 1]];

function* layIsland(ground: StreetGround): Steps<void> {
  yield* layLane(ground, { name: 'Fan Island street', above: [pennantsOver, 46], every: 18, pieces: FOREIGN });
  // Its lap has four hard corners between white walls that all look alike. So flags stand on the far side of each, close
  // together, where a driver sees them against the wall from the straight before it: they say where it goes and how sharply.
  const road = ground.road('Fan Island street');
  const long = ground.long(road);
  for (let at = 8; at < long - 8; at += 4.5) {
    yield;
    const [before, way, after] = [at - 7, at, at + 7].map((s) => ground.on(road, 's', Math.min(long - 0.5, Math.max(0.5, s))));
    if (!before || !way || !after || ground.meets(road, way.x, way.z, 5)) continue;
    const bend = before.dx * after.dz - before.dz * after.dx;
    if (Math.abs(bend) < 0.3) continue;
    const out = -Math.sign(bend) * (road.width / 2 - 0.15);
    ground.stand(way.x - way.dz * out, way.z + way.dx * out, facing(way.dx, way.dz), mark(PERSIMMON, INDIGO, 5));
  }
}

// ---- The great ring's harbour side.

/** A stretch of the ropewalk beside the ring: [from, to, which side], metres along the road. */
const WALKS: Array<[from: number, to: number, side: number]> = [[2733, 2805, -1], [2822, 2884, 1], [2953, 3007, -1], [3062, 3094, 1], [3118, 3208, -1], [3228, 3262, 1], [3305, 3382, -1]];
/** And what lies between two of them: the shipwrights' masts, their sails on the yards to dry, the timber that is seasoned. */
const YARD: Array<[at: number, side: number, off: number, things: Stood[]]> = [
  [2745, 1, 13.5, spar(17)],
  [2768, 1, 13, trunks],
  [2852, -1, 13.5, spar(15)],
  [2932, -1, 13, put(sail(6.4, INDIGO), 0, 0, Math.PI / 2)],
  [2941, -1, 13, put(sail(6.4, MOSS), 0, 0, Math.PI / 2)],
  [2972, 1, 13.2, trunks],
  [2981, 1, 13.6, trunks],
  [3022, 1, 13, put(sail(6.4, MOSS), 0, 0, Math.PI / 2)],
  [3032, 1, 13, put(sail(6.4, INDIGO), 0, 0, Math.PI / 2)],
  [3080, -1, 13.4, spar(18)],
  [3150, 1, 13, trunks],
  [3178, 1, 13.4, spar(16)],
  [3245, -1, 13, put(sail(6.4, MOSS), 0, 0, Math.PI / 2)],
  [3255, -1, 13, put(sail(6.4, INDIGO), 0, 0, Math.PI / 2)],
  [3290, 1, 13.4, spar(18)],
  [3425, 1, 13.4, spar(18)],
  [3440, -1, 13, trunks],
  [3449, -1, 13.4, trunks],
];

/**
 * Behind the storehouses the ring runs through open ground for a kilometre, between the city and the sea, and there was nothing
 * by it. Here the ropes for the ships are laid, along the road because nowhere else in the city is straight for so long: their
 * rests go by in one even beat, now on this side and now on that.
 */
function* layYard(ground: StreetGround): Steps<void> {
  const road = ground.road('The great ring');
  const SPAN = 9;
  for (const [from, to, side] of WALKS)
    for (let at = from; at <= to; at += SPAN) {
      yield;
      const [way, next] = [ground.on(road, 's', at), ground.on(road, 's', at + SPAN)];
      if (!way || !next) continue;
      const by = (w: typeof way) => [w.x - w.dz * 12.6 * side, w.z + w.dx * 12.6 * side];
      const [[x, z], [nx, nz]] = [by(way), by(next)];
      const free = (px: number, pz: number) => ground.clear(px, pz, 0.7) && !ground.meets(road, px, pz, 2);
      if (!free(x, z)) continue;
      // (The rope goes on to the next rest only where there is one, and lies level enough to reach it.)
      const on = at + SPAN <= to && free(nx, nz) && Math.abs(ground.height(nx, nz) - ground.height(x, z)) < 0.5;
      ground.stand(x, z, Math.atan2(-(nz - z), nx - x), ropeRest(on ? Math.hypot(nx - x, nz - z) : 0));
    }
  for (const [at, side, off, things] of YARD) {
    yield;
    const way = ground.on(road, 's', at);
    if (way) ground.stand(way.x - way.dz * off * side, way.z + way.dx * off * side, facing(way.dz * side, -way.dx * side), things);
  }
}

// ---- The city's east: Long Street, Paper Street, and the short ones between them.

const BETWEEN: Piece[] = [[casks([3, 2]), 0.45], [basketPile([3, 2, 1]), 0.45], [boards, 0.95], [bales([3, 2]), 0.5], [water, 0.6]];

function* layEast(ground: StreetGround): Steps<void> {
  yield* layRow(ground, { name: 'Long Street', axis: 'x', from: 500, to: 842, every: 22, over: 'lanterns', overEvery: 44, narrows: [[590, -1, aside([...put(cart('bales'), -0.6), ...put(bales([4, 3, 2]), -3.4, 0.4), ...put(tall(INDIGO), 0.7, -0.6)])], [710, 1, aside([...put(trunks, -0.95, 0.2), ...put(tall(INDIGO), 0.6, -0.7)])]], pieces: [[cart('bales'), 0.8], [trunks, 0.8], [casks([4, 3, 2]), 0.45], [stallOf('pots', INDIGO, MOSS), 1], [basketPile([4, 3, 2]), 0.45], [bales([5, 4, 3]), 0.5]] });
  yield* layRow(ground, { name: 'Paper Street', axis: 'x', from: 440, to: 806, narrows: [[503, -1, SCREEN_MEN], [598, 1, LANTERN_MEN], [710, -1, UMBRELLA_MEN]], every: 27, over: 'lanterns', overEvery: 40, pieces: [[boards, 0.95], [parasols, 0.8], [basketPile([3, 2, 1]), 0.45], [boards, 0.95], [water, 0.6]] });
  for (const name of ['Eel Street', 'Reed Street', 'Ferry Street']) yield* layLane(ground, { name, from: 14, every: 22, pieces: BETWEEN });
  yield* layLane(ground, { name: 'The diagonal', from: 200, every: 22, pieces: [[bales([4, 3, 2]), 0.5], [casks([3, 2]), 0.45], [cart('bales'), 0.8], [chests([3, 2]), 0.5]] });
  yield* layLane(ground, { name: 'Blossom Street', every: 24, pieces: [[pine, 0.55], [casks([3, 2]), 0.45], [seat, 0.6]] });
  // The rice market, beside the canal: three great walls of bales with ways between them, and a line of lanterns over all.
  for (const [x, z, turn] of [[486, -655, 0.1], [492, -667, -0.15], [485, -680, 0.05]]) {
    yield;
    ground.stand(x, z, turn, [...put(bales([6, 5, 4, 3]), 0, 0.5), ...put(bales([5, 4]), 0, -0.6, Math.PI)]);
  }
  ground.stand(499, -676, -0.6, cart('bales'));
  ground.stand(478.5, -661, 1.4, cart('bales'));
  ground.stand(488, -661, 0, lights(6, 6, 6));
}

export const harbour: District = {
  name: 'harbour',
  title: "The merchants' and craftsmen's east, Willow Boulevard, the canal, the harbour quarter, the great quay, Fan Island",
  ground: [[400, -1360, 1720, -480]],
  // (The storehouses have nothing at their doors: what lies in a street is the street's. Every third one has its lamp out.)
  stories: {
    harbour: { fronts: { store: [[2, () => {}], [1, (f) => lamps(f, 1, 1.5)]], boards: [[1, () => {}], [1, (f) => f.lot.kind === 'gable' && lamps(f, 1, 1.5)]], nagaya: [[1, (f) => lamps(f, 2, 1.25)]] } },
    fan: { fronts: { plain: [[2, () => {}], [1, (f) => lamps(f, 2, 1.25)]], store: [[2, () => {}], [1, (f) => lamps(f, 1, 1.5)]] } },
  },
  *lay(ground) {
    yield* layQuay(ground);
    for (const lane of LANES) yield* layLane(ground, lane);
    yield* layCloths(ground);
    yield* layCorners(ground);
    yield* layBoulevard(ground);
    yield* layCanal(ground);
    yield* layIsland(ground);
    yield* layYard(ground);
    yield* layEast(ground);
    // (The last steps of the craftsmen's four lanes, before the boulevard.)
    yield* layCraftLanes(ground, 'east');
  },
};
