import type { Steps } from '../steps';
import { caneAt } from './dressHouses';
import { bench, crate, DYES, fence, handcart, INDIGO, MADDER, MOSS, parasol, PERSIMMON, rainBarrel, stoneLantern, strawStack, teaTray, trough, tub, within } from '../town/props';
import { drumStage, flatBoat, greatPine, landing, lanternTower, roundKerb, tubPine } from './dressStreetSquares';
import { facing, type Stood, type StreetGround } from './dressStreetGround';
import { block, LINE, STONE } from './dressStreetShapes';
import { banners, baskets, baleWall, caskWall, clothFrame, clothLine, firePoint, fishRack, flag, lampPost, lanternLine, lanternPoles, lumber, notices, onCanes, paperBoards, roofedWell, scaffold, slabs, stall, tilePile, umbrellas, UNDYED, type Wares } from './dressStreetThings';
import { diceAt } from './housesPlan';

/**
 * Where the things of the street stand, and why there. Laid out for driving first:
 *
 *   - Whoever keeps to the middle of a street touches nothing, but for the places in the next line. INNER says how near
 *     the middle a thing may come.
 *   - On a straight of more than 200 m that is 12 m wide or more, one has to steer: about every 90 m something that
 *     bursts reaches from one side to a metre past the middle, from the left and from the right in turn, tall enough
 *     to be seen from 80 m off; and on the great avenue two islands stand in the middle and are passed on either side.
 *     About five metres are clear beside each of them, and nothing else stands there.
 *   - Along the long straights things stand now on one side and now on the other, so that a car near either edge has
 *     to be steered; they are what bursts well, and what is behind them is never worth stopping for.
 *   - A square has a fast way through its middle, slower ones to thread between the rows, and the shortest one of all
 *     through the goods.
 *   - Where a way is left through that cuts a corner, something light stands in it, and it is open to whoever will
 *     break that: a fence and baskets at the end of the post town's street, wet cloth on the north bank of the river.
 *   - Only stone, the well and the great pines do not break, and they stand where a driver sees them early.
 */

// ---- What there is to stand, by itself or in small groups. Its front looks to the middle of the street.

const cart = (load: 'bales' | 'crates'): Stood[] => [{ make: (b, at) => handcart(b, within(at, -0.3, 0, Math.PI / 2), load), weighs: 510, feet: [[-0.6, 0, 0.8], [0.7, 0, 0.7]] }];
const bales = (rows: number[]): Stood[] => [{ make: (b, at) => baleWall(b, at, rows), weighs: 48 * rows.reduce((a, n) => a + n), feet: [[-0.29 * rows[0] + 0.45, 0, 0.5], [0.29 * rows[0] - 0.45, 0, 0.5]] }];
const casks = (rows: number[]): Stood[] => [{ make: (b, at) => caskWall(b, at, rows), weighs: 148 * rows.reduce((a, n) => a + n), feet: [[-0.36 * rows[0] + 0.4, 0, 0.42], [0.36 * rows[0] - 0.4, 0, 0.42]] }];
const basketPile = (rows: number[]): Stood[] => [{ make: (b, at) => baskets(b, at, rows), weighs: 49 * rows.reduce((a, n) => a + n), feet: [[-0.34 * rows[0] + 0.4, 0, 0.42], [0.34 * rows[0] - 0.4, 0, 0.42]] }];
const STALL: Record<Wares, number> = { fruit: 306, fish: 338, cloth: 386, pots: 530 };
const stallOf = (what: Wares, dye: number, other?: number): Stood[] => [{ make: (b, at) => stall(b, at, what, dye, other), weighs: STALL[what], feet: [[-0.75, 0, 0.8], [0.75, 0, 0.8]] }];
const parasols: Stood[] = [
  { make: (b, at) => umbrellas(b, at, [[-1, 0.1, 0.5], [0.95, -0.1, -0.4]]), weighs: 116, feet: [[-1, 0, 0.7], [0.95, 0, 0.7]] },
  { x: 3.1, make: (b, at) => umbrellas(b, at, [[0, -0.1, 0.9]]), weighs: 58, feet: [[0, 0, 0.7]] },
  { x: -3.2, make: (b, at) => umbrellas(b, at, [[0, 0.1, -0.7]]), weighs: 58, feet: [[0, 0, 0.7]] },
];
const boards: Stood[] = [
  { x: -2.4, z: -0.1, turn: 0.35, make: (b, at) => paperBoards(b, at, 3), weighs: 120, feet: [[-0.9, 0, 0.6], [0.9, 0, 0.6]] },
  { x: 2.4, z: -0.1, turn: 0.35, make: (b, at) => paperBoards(b, at, 3), weighs: 120, feet: [[-0.9, 0, 0.6], [0.9, 0, 0.6]] },
];
/** Three frames of dyed cloth, square across the way of whoever drives there, one after the other. */
const cloths = (dyes: number[]): Stood[] => dyes.map((dye, i) => ({ x: (i - (dyes.length - 1) / 2) * 3.4, turn: Math.PI / 2, make: (b, at) => clothFrame(b, at, 1.7, [dye, dyes[(i + 1) % dyes.length]]), weighs: 84, feet: [[-0.45, 0, 0.42], [0.45, 0, 0.42]] }));
/** One such frame by itself, square across the way of whoever comes down the street. */
const curtain = (wide: number, dyes: number[]): Stood[] => [{ make: (b, at) => clothFrame(b, at, wide, dyes), weighs: 60 + 12 * dyes.length, feet: [-1, 0, 1].map((s) => [s * (wide / 2 - 0.42), 0, 0.42]) }];
const water: Stood[] = [{ make: firePoint, weighs: 480, feet: [[-1, -0.1, 0.55], [0, 0, 0.55], [1, 0, 0.45]] }];
const tiles: Stood[] = [{ make: tilePile, weighs: 290, feet: [[-0.6, 0, 0.6], [0.5, 0, 0.6]] }];
const trunks: Stood[] = [{ make: (b, at) => lumber(b, at, [4, 3, 2]), weighs: 400, feet: [[-1.2, 0, 0.75], [0, 0, 0.8], [1.2, 0, 0.75]] }];
const drink: Stood[] = [
  { make: trough, weighs: 80, feet: [[-0.4, 0, 0.45], [0.4, 0, 0.45]] },
  { x: 1.7, make: (b, at) => rainBarrel(b, at), weighs: 240, feet: [[0, 0, 0.45]] },
];
const seat: Stood[] = [
  { make: (b, at) => (bench(b, at), teaTray(b, within(at, -0.35, 0.02, 0.2, 0.48))), weighs: 230, feet: [[-0.5, 0, 0.45], [0.5, 0, 0.45]] },
  { x: 1.3, z: -0.6, make: parasol, weighs: 230, feet: [[0, 0, 0.3]] },
];
const lantern: Stood[] = [{ make: (b, at) => stoneLantern(b, at), weighs: 210, feet: [[0, 0, 0.45]] }];
const fish: Stood[] = [{ make: (b, at) => fishRack(b, at), weighs: 320, feet: [[-1.3, 0, 0.5], [0, 0, 0.5], [1.3, 0, 0.5]] }];
const mark = (dye: number, band: number, high = 5.6): Stood[] => [{ make: (b, at) => flag(b, at, dye, band, high), weighs: 46, feet: [[0, 0, 0.12]], slight: true }];
const pine: Stood[] = [{ make: tubPine, weighs: 390, feet: [[0, 0, 0.55]] }];
/** Things of a group, moved within it: `x` to the right of its front, `z` toward it. */
const put = (things: Stood[], x: number, z = 0, turn = 0): Stood[] => things.map((thing) => ({ ...thing, x: x + (thing.x ?? 0), z: z + (thing.z ?? 0), turn: turn + (thing.turn ?? 0) }));
const lamp: Stood[] = [{ make: lampPost, weighs: 56, feet: [[0, 0, 0.16]] }];
const stack = (radius: number, high: number): Stood[] => [{ make: (b, at) => strawStack(b, at, radius, high), weighs: 134, feet: [[0, 0, radius * 0.85]] }];
const row = (dye: number, band: number, count: number, step: number, high = 5.2): Stood[] => [
  { make: (b, at) => banners(b, at, dye, band, count, step, high), weighs: 46 * count, itself: true, feet: Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * step, 0, 0.12]) },
];
const boarded = (long: number): Stood[] => [{ make: (b, at, solid) => fence(b, at, long, solid, 1.25), weighs: 28 * long, itself: true, feet: [[-long / 2 + 0.3, 0, 0.3], [0, 0, 0.3], [long / 2 - 0.3, 0, 0.3]] }];
const lights = (half: number, high: number, count: number): Stood[] => [{ make: (b, at, solid) => lanternPoles(b, at, half, high, count, solid), weighs: 196 + 84 * count, itself: true, feet: [[-half, 0, 0.22], [half, 0, 0.22]] }];

// ---- The streets between two rows of houses.

/** How near the middle of a street anything that stops a car may come, by the street's width. */
const INNER = { 8: 2, 9: 2.15, 10: 2.7, 11: 3.1, 12: 3.5, 13: 3.8, 14: 4.1, 18: 5.7 } as Record<number, number>;
/** The ground in front of a house that is its own (dressHouses.ts). */
const DOORS = 1.8;

/**
 * What reaches half across a street, told as it lies from the left (`x` in metres from the street's middle, its front to
 * whoever comes): the last of it a metre past the middle. From the right it lies the other way round.
 */
type Reach = Stood[];
const LOADING: Reach = [...put(cart('bales'), -0.6), ...put(bales([3, 2]), -2.9, 0.4), ...put(bales([4, 3, 2]), -5, 0.1), ...put(mark(INDIGO, UNDYED), 0.7, -0.6)];
const DYED: Reach = [...put(curtain(3.4, [INDIGO, UNDYED, INDIGO]), -0.75, 0.3), ...put(curtain(3.4, [UNDYED, INDIGO, UNDYED]), -4.4, -0.3)];
const ROLLED: Reach = [...put(casks([3, 2, 1]), -0.1, 0.3), ...put(casks([3, 2]), -2.5, -0.2), ...put(basketPile([3, 2]), -4.9, 0.1), ...put(mark(MADDER, UNDYED), -1.4, -0.7)];
const TIMBERED: Reach = [...put(trunks, -0.95, 0.2), ...put(trunks, -4.7, -0.2), ...put(mark(INDIGO, UNDYED), 0.6, -0.7)];
const SELLING: Reach = [...put(stallOf('fruit', INDIGO), -0.5), ...put(stallOf('pots', INDIGO, PERSIMMON), -3.7, 0.2), ...put(bales([1, 1]), -5.6, 0.2)];

/** Stand it across a street, from the left (-1) or the right of whoever comes that way. */
function reach(ground: StreetGround, way: { x: number; z: number; dx: number; dz: number }, side: number, things: Reach): void {
  ground.stand(way.x, way.z, facing(-way.dx, -way.dz), side < 0 ? things : things.map((thing) => ({ ...thing, x: -(thing.x ?? 0), turn: -(thing.turn ?? 0) })));
}

/** A piece for the street's side, and how much of the street's breadth it takes to either side of its middle. */
type Piece = [things: Stood[], deep: number];

interface RowStreet {
  name: string;
  axis: 'x' | 'z';
  /** From where to where, and what crosses it: nothing stands within so many metres of those. */
  from: number;
  to: number;
  crossings: Array<[at: number, half: number]>;
  pieces: Piece[];
  /** Metres from one piece to the next. */
  every: number;
  /** Where something reaches half across it, and from which side of whoever drives from its beginning. */
  narrows?: Array<[at: number, side: number, things: Reach]>;
  /** What hangs across it from eave to eave, and how often. */
  over: 'lanterns' | 'cloths';
  overEvery: number;
}

const ACROSS: Array<[number, number]> = [[-440, 12], [-325, 11], [-215, 11], [-108, 11], [108, 11], [215, 11], [325, 11], [425, 13]];
const STREETS: RowStreet[] = [
  // The paper makers' and the umbrella makers'.
  { name: 'Paper Street', axis: 'x', from: -424, to: 416, crossings: [...ACROSS, [0, 49]], every: 23, over: 'lanterns', overEvery: 30, pieces: [[boards, 0.95], [cart('crates'), 0.8], [parasols, 0.8], [basketPile([3, 2, 1]), 0.45], [boards, 0.95], [water, 0.6], [parasols, 0.8], [bales([4, 3, 2]), 0.5], [tiles, 0.65]] },
  // The dyers' and the cloth merchants'.
  { name: 'Cloth Street', axis: 'x', from: -424, to: 416, crossings: [...ACROSS, [0, 62]], every: 23, over: 'cloths', overEvery: 27, pieces: [[cloths([INDIGO, MADDER, PERSIMMON]), 0.95], [cart('bales'), 0.8], [cloths([MOSS, INDIGO, INDIGO]), 0.95], [casks([3, 2]), 0.45], [basketPile([4, 3]), 0.45], [cloths([MADDER, PERSIMMON, MADDER]), 0.95], [water, 0.6], [trunks, 0.8]] },
  // Wide enough for carts to stand on both sides.
  { name: 'Long Street', axis: 'x', from: -424, to: 416, crossings: [...ACROSS, [0, 24]], narrows: [[-375, -1, TIMBERED], [-160, 1, LOADING], [62, -1, ROLLED], [270, 1, SELLING]], every: 18, over: 'lanterns', overEvery: 44, pieces: [[cart('bales'), 0.8], [casks([4, 3, 2]), 0.45], [stallOf('fruit', MADDER, PERSIMMON), 1], [trunks, 0.8], [water, 0.6], [stallOf('pots', INDIGO, MOSS), 1], [cart('crates'), 0.8], [bales([5, 4, 3]), 0.5], [basketPile([4, 3, 2]), 0.45]] },
  { name: 'The old main street', axis: 'z', from: 98, to: -300, crossings: [[46, 10], [-12, 13], [-78, 10], [-157, 17], [-215, 13]], narrows: [[68, -1, LOADING], [-34, 1, DYED], [-107, -1, SELLING], [-182, 1, ROLLED], [-262, -1, DYED]], every: 21, over: 'lanterns', overEvery: 52, pieces: [[bales([4, 3]), 0.5], [cart('bales'), 0.8], [drink, 0.5], [stallOf('cloth', INDIGO), 1], [casks([3, 2]), 0.45], [water, 0.6], [cloths([INDIGO, INDIGO, INDIGO]), 0.95], [cart('crates'), 0.8]] },
];

/** Hang something across a street at a place, from house to house; whether it hangs. */
function hang(ground: StreetGround, street: Pick<RowStreet, 'name' | 'axis' | 'over'>, at: number, k: number): boolean {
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
      const { out, free } = caneAt(lot, ground.asks.land, Math.hypot(x + wx * far - lot.x[0], z + wz * far - lot.z[0]));
      ends[i] = { far: far - out, y: floor + 5 };
      if (!free || !ground.clear(x + wx * ends[i].far, z + wz * ends[i].far, 0.15)) return false;
    }
  // (Its middle is the middle between the two ends, not the road's; its left end is the one toward (-dz, dx).)
  const half = (ends[0].far + ends[1].far) / 2;
  const off = (ends[0].far - ends[1].far) / 2;
  const [left, right] = ends.map((end) => end.y - floor);
  const n = Math.round(half * 0.72);
  const line: Stood['make'] =
    street.over === 'cloths'
      ? (b, place) => clothLine(b, place, half, left, right, Array.from({ length: n + 1 }, (_, i) => DYES[(k * 2 + i * (k % 2 ? 1 : 3)) % 4]))
      : (b, place) => lanternLine(b, place, half, left, right, n);
  // (Its own x runs across the street, toward the second house.)
  ground.stand(x - dz * off, z + dx * off, facing(dx, dz), [
    {
      make: canes ? (b, place, solid) => onCanes(b, place, half, 5, () => line(b, place, solid)) : line,
      weighs: (street.over === 'cloths' ? 36 + 6 * n : 40 + 84 * n) + (canes ? 60 : 0),
      feet: canes ? [[-half, 0, 0.15], [half, 0, 0.15]] : [],
      y: floor,
      itself: true,
    },
  ]);
  return true;
}

export function* layRowStreets(ground: StreetGround): Steps<void> {
  for (const street of STREETS) {
    const road = ground.road(street.name);
    const back = Math.sign(street.to - street.from);
    const narrows = street.narrows ?? [];
    const clear = (at: number, more = 0) => street.crossings.every(([mid, half]) => Math.abs(at - mid) > half + more) && narrows.every(([mid]) => Math.abs(at - mid) > 11 + more);
    for (const [at, side, things] of narrows) {
      const way = ground.on(road, street.axis, at);
      if (way) reach(ground, { ...way, dx: way.dx * back, dz: way.dz * back }, side, things);
    }
    let side = 1;
    let k = 0;
    for (let at = street.from; (street.to - at) * back > 0; ) {
      yield;
      const way = clear(at) ? ground.on(road, street.axis, at) : null;
      if (!way) {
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
      const off = Math.max(INNER[road.width] + deep, door - DOORS - deep - 0.1);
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
    for (let at = street.from + 12 * back, n = 0; (street.to - at) * back > 0; at += street.overEvery * back, n++) {
      yield;
      for (const more of [0, 3, -3, 6, -6, 9, -9, 12, -12]) if (clear(at + more, -5) && hang(ground, street, at + more, n)) break;
    }
    // Slabs over the water at the street's edge.
    for (let at = street.from; (street.to - at) * back > 0; at += 27 * back) {
      yield;
      const way = clear(at) ? ground.on(road, street.axis, at) : null;
      if (way) ground.stand(way.x, way.z, facing(-way.dz, way.dx), [{ make: (b, place) => slabs(b, place, road.width / 2, [[-9, 1], [-2, -1], [4, 1], [10, -1]]), weighs: 48, feet: [], itself: true }]);
    }
  }
  // A lamp at the corners where the cross streets meet the long ones.
  for (const name of ['Paper Street', 'Cloth Street', 'Long Street']) {
    const road = ground.road(name);
    for (const [cross] of ACROSS.slice(1, -1)) {
      const way = ground.on(road, 'x', cross);
      yield;
      if (way) for (const [sx, sz] of [[1, 1], [-1, -1]]) ground.stand(way.x + sx * 4.75, way.z + sz * (road.width / 2 + 0.2) + sx * 4.75 * way.dz, 0, lamp);
    }
  }
  layAvenue(ground);
  yield;
  yield* layInns(ground);
  yield* laySideStreets(ground);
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

/**
 * The streets that lead off. Their first metres are as full as the street they leave; then things stand further and further
 * apart, until there is only what the houses have at their doors: nobody sees where the stretch ends.
 */
const ASIDE: Array<[name: string, axis: 'x' | 'z', from: number, way: number, over: RowStreet['over']]> = [
  ...(['The south lane', 'The north lane', 'The old cross street', 'The old loop', 'Upper Post Street'] as const).flatMap((name): typeof ASIDE => [[name, 'x', -6, -1, 'lanterns'], [name, 'x', 6, 1, 'lanterns']]),
  ...(['Miso Street', 'Rice Street', 'Cooper Street', 'Fan Street', 'Comb Street', 'Needle Street'] as const).flatMap((name, k): typeof ASIDE => [
    [name, 'z', -575, 1, 'lanterns'],
    [name, 'z', -585, -1, k % 2 ? 'cloths' : 'lanterns'],
    [name, 'z', -717, -1, 'cloths'],
  ]),
];
function* laySideStreets(ground: StreetGround): Steps<void> {
  const pieces: Piece[] = [[casks([3, 2]), 0.45], [basketPile([3, 2, 1]), 0.45], [parasols.slice(0, 1), 0.8], [bales([3, 2]), 0.5], [drink, 0.5], [bales([2, 1]), 0.5], [basketPile([2]), 0.45]];
  for (const [n, [name, axis, from, on, over]] of ASIDE.entries()) {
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
        const off = door && Math.max(INNER[road.width] + deep, door - DOORS - deep - 0.1);
        if (off && ground.clear(way.x + wx * off, way.z + wz * off, deep) && ground.stand(way.x + wx * off, way.z + wz * off, facing(-wx, -wz), things)) break;
      }
      side = -side;
    }
    yield;
    for (const far of [16, 13, 19, 22, 25, 28]) if (hang(ground, { name, axis, over }, from + on * far, n)) break;
  }
}

/** The great avenue, the same on both sides, for it leads to a castle: banners, and between them what its merchants show. */
function layAvenue(ground: StreetGround): void {
  const pair = (z: number, things: Stood[], off: number) => {
    for (const s of [-1, 1]) ground.stand(s * off, z, facing(-s, 0), things);
  };
  pair(-336.5, row(INDIGO, MADDER, 2, 5), 7.4);
  // From the bridge to the gate.
  pair(-486, row(MADDER, PERSIMMON, 4, 7), 7.5);
  ground.stand(6.7, -478, facing(-1, 0), casks([4, 3, 2]));
  // (A carter from the bridge has his load looked at before he is let in, and half the avenue has to wait for him.)
  const north = (z: number) => ({ x: 0, z, dx: 0, dz: -1 });
  reach(ground, north(-492), -1, [...put(cart('bales'), -0.6), ...put(bales([4, 3, 2]), -3.4, 0.5), ...put(cart('crates'), -6, -0.2), ...put(mark(PERSIMMON, UNDYED, 6.4), 0.7, -0.6)]);
  // (In the market somebody has always come too late for a place in the rows.)
  reach(ground, north(-598.5), 1, [...put(stallOf('fruit', MADDER), -0.5), ...put(stallOf('cloth', INDIGO), -4, 0.3), ...put(basketPile([3, 2, 1]), -7.2, 0.2)]);
  ground.stand(0, -503.5, 0, lights(9.1, 6.6, 7));
  // Between the two squares.
  pair(-622, row(INDIGO, PERSIMMON, 2, 7), 7.5);
  pair(-677, row(MADDER, INDIGO, 5, 9.5), 7.5);
  ground.stand(6.8, -663, facing(-1, 0), water);
  ground.stand(-6.8, -667.5, facing(1, 0), casks([4, 3, 2]));
  ground.stand(-6.9, -674.5, facing(1, 0), cart('crates'));
  ground.stand(6.7, -676.5, facing(-1, 0), bales([5, 4, 3]));
  // The two islands: a pine between what the lord is sent for his table, and banners over all of it.
  const island = (z: number, end: Stood[], dye: number, band: number) =>
    ground.stand(0, z, 0, [...put(end, 0, 3.6), ...put(pine, 0), ...put(end, 0, -3.6, Math.PI), ...put(mark(dye, band, 6.4), 0, 2), ...put(mark(dye, band, 6.4), 0, -2)]);
  island(-643, bales([3, 2, 1]), INDIGO, UNDYED);
  island(-688, casks([3, 2, 1]), MADDER, UNDYED);
  ground.stand(0, -654.5, 0, lights(9.1, 6.6, 7));
  ground.stand(0, -699, 0, lights(9.1, 6.6, 7));
}

// ---- The post town's end of the road, and the banks of the river.

export function layPostTown(ground: StreetGround): void {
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

export function layBanks(ground: StreetGround): void {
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
    ground.stand(s * 44, -505.4, 0, row(MADDER, UNDYED, 5, 9.5, 6.4));
    for (const [x, load] of [[30.5, 'crates'], [36, 'bales'], [41.5, 'crates']] as const) ground.stand(s * x, -502.9, Math.PI, cart(load));
    ground.stand(s * 48.5, -502.4, Math.PI, stallOf('fruit', PERSIMMON));
    ground.stand(s * 53.5, -502.2, Math.PI, seat);
    ground.stand(s * 59.5, -503, 0, stack(1.35, 3.1));
    ground.stand(s * 63, -502.4, Math.PI, casks([3, 2]));
    ground.stand(s * 46, -528.6, 0, casks([4, 3, 2]));
    ground.stand(s * 53, -528.4, 0, trunks);
    ground.stand(s * 62, -528.6, 0, bales([4, 3, 2]));
    // Beside the end of the bridge.
    ground.stand(s * 25.5, -468, s * 1.2, cart('bales'));
    ground.stand(s * 31, -471.5, 0, stack(1.25, 2.9));
    ground.stand(s * 27, -488, 0, stack(1.3, 3));
  }
}

/** The road along the river: a group every 70 to 90 m, now on the one side and now on the other, and single things between them. */
export function layRiverRoad(ground: StreetGround): void {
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
  by(298.6, 1, 5.6, mark(MADDER, UNDYED));
  by(313.8, 1, 5.6, mark(MADDER, UNDYED));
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

export function layMarket(ground: StreetGround): void {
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
        // (What did not go on the table stands beside it.)
        const beside = dice() < 0.6 ? spare[Math.floor(dice() * spare.length)].map((thing) => ({ ...thing, x: 1.95, z: 0.5 })) : [];
        ground.stand(sx * x, z + (dice() - 0.5) * 0.6, turn, [...things, ...beside]);
      });
    }
    // Lanterns over the ways between the rows, and banners where a row begins.
    for (const z of [-595.4, -566]) ground.stand(sx * 23.6, z, 0, lights(11.4, 5.4, 9));
    for (const z of [-592.6, -567.8]) ground.stand(sx * 24.4, z, 0, row(sx > 0 ? MADDER : INDIGO, PERSIMMON, 2, 1.2));
    // Behind the last row, against the backs of the houses.
    ground.stand(sx * 28, -610.4, 0, bales([5, 4, 3]));
    ground.stand(sx * 37.5, -609, -0.5 * sx, cart('crates'));
    ground.stand(sx * 39.6, -589.5, 0, water);
    // The corners of the crossing, which a driver steers by.
    for (const z of [-586.8, -573.2]) ground.stand(sx * 10.8, z, 0, lamp);
    ground.stand(sx * 41.4, -580, Math.PI / 2, lights(5.2, 5.9, 5));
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

export function layCastleSquare(ground: StreetGround): void {
  // Two great pines, one in each half, in rings of stone: what a car can be taken round sideways. All else keeps to the edges.
  for (const s of [-1, 1]) {
    ground.stand(s * 30, -732, s > 0 ? 0.4 : 2.7, [
      { make: greatPine, weighs: 1040, feet: [[0, 0, 0.7]] },
      { make: (b, at) => roundKerb(b, at, 2.7), weighs: 58, feet: [[0, 0, 2.5]] },
    ]);
    // The way in from the south, and the way on to the castle.
    ground.stand(s * 10.4, -731, Math.PI / 2, row(s > 0 ? MADDER : INDIGO, UNDYED, 4, 6.4, 7));
    ground.stand(s * 41, -703.6, 0, row(INDIGO, MADDER, 6, 4.6));
    ground.stand(s * 33, -743.6, 0, row(s > 0 ? INDIGO : MADDER, UNDYED, 5, 7.6, 6.4));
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
