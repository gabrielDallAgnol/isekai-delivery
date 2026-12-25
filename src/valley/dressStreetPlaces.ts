import { bench, crate, DYES, fence, handcart, INDIGO, MADDER, MOSS, parasol, PERSIMMON, rainBarrel, stoneLantern, strawStack, teaTray, trough, tub, within } from '../town/props';
import { drumStage, flatBoat, greatPine, landing, lanternTower, roundKerb } from './dressStreetSquares';
import { facing, type Stood, type StreetGround } from './dressStreetGround';
import { block, LINE, STONE } from './dressStreetShapes';
import { banners, baskets, baleWall, caskWall, clothFrame, clothLine, firePoint, fishRack, flag, lampPost, lanternLine, lanternPoles, lumber, notices, onCanes, paperBoards, roofedWell, scaffold, slabs, stall, tilePile, umbrellas, UNDYED, type Wares } from './dressStreetThings';
import { diceAt } from './housesPlan';

/**
 * Where the things of the street stand, and why there. Laid out for driving first:
 *
 *   - Whoever keeps to the middle of any street touches nothing. INNER says how near the middle a thing may come.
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
const lamp: Stood[] = [{ make: lampPost, weighs: 56, feet: [[0, 0, 0.16]] }];
const stack = (radius: number, high: number): Stood[] => [{ make: (b, at) => strawStack(b, at, radius, high), weighs: 134, feet: [[0, 0, radius * 0.85]] }];
const row = (dye: number, band: number, count: number, step: number, high = 5.2): Stood[] => [
  { make: (b, at) => banners(b, at, dye, band, count, step, high), weighs: 46 * count, itself: true, feet: Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * step, 0, 0.12]) },
];
const boarded = (long: number): Stood[] => [{ make: (b, at, solid) => fence(b, at, long, solid, 1.25), weighs: 28 * long, itself: true, feet: [[-long / 2 + 0.3, 0, 0.3], [0, 0, 0.3], [long / 2 - 0.3, 0, 0.3]] }];
const lights = (half: number, high: number, count: number): Stood[] => [{ make: (b, at, solid) => lanternPoles(b, at, half, high, count, solid), weighs: 196 + 84 * count, itself: true, feet: [[-half, 0, 0.22], [half, 0, 0.22]] }];

// ---- The streets between two rows of houses.

/** How near the middle of a street anything that stops a car may come, by the street's width. */
const INNER = { 9: 2.15, 12: 3.5, 14: 4.1, 18: 5.7 } as Record<number, number>;
/** The ground in front of a house that is its own (dressHouses.ts). */
const DOORS = 1.8;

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
  { name: 'Long Street', axis: 'x', from: -424, to: 416, crossings: [...ACROSS, [0, 24]], every: 18, over: 'lanterns', overEvery: 44, pieces: [[cart('bales'), 0.8], [casks([4, 3, 2]), 0.45], [stallOf('fruit', MADDER, PERSIMMON), 1], [trunks, 0.8], [water, 0.6], [stallOf('pots', INDIGO, MOSS), 1], [cart('crates'), 0.8], [bales([5, 4, 3]), 0.5], [basketPile([4, 3, 2]), 0.45]] },
  { name: 'The old main street', axis: 'z', from: 98, to: -300, crossings: [[46, 10], [-12, 13], [-78, 10], [-157, 17], [-215, 13]], every: 21, over: 'lanterns', overEvery: 52, pieces: [[bales([4, 3]), 0.5], [cart('bales'), 0.8], [drink, 0.5], [trunks, 0.8], [casks([3, 2]), 0.45], [water, 0.6], [basketPile([3, 2, 1]), 0.45], [cart('crates'), 0.8]] },
];

/** Hang something across a street at a place, from house to house; whether it hangs. */
function hang(ground: StreetGround, street: RowStreet, at: number, k: number): boolean {
  const way = ground.on(ground.road(street.name), street.axis, at);
  if (!way) return false;
  const { x, z, dx, dz } = way;
  const [one, two] = [ground.front(x, z, -dz, dx), ground.front(x, z, dz, -dx)];
  if (!one || !two) return false;
  const ends = [one, two].map(({ far, lot }) => ({ far: far - lot.over + 0.15, y: lot.level + lot.eave - 0.05 }));
  const floor = ground.height(x, z);
  if ([one, two].some(({ lot }) => lot.kind !== 'row')) return false;
  // Eaves too low for a car's roof under them, or too far down one side: then it hangs on canes tied to the fronts.
  const canes = ends.some((end) => end.y - floor < 4.6);
  if (canes) [one, two].forEach(({ far }, i) => (ends[i] = { far: far - 0.7, y: floor + 5 }));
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
      feet: [],
      y: floor,
      itself: true,
    },
  ]);
  return true;
}

export function layRowStreets(ground: StreetGround): void {
  for (const street of STREETS) {
    const road = ground.road(street.name);
    const back = Math.sign(street.to - street.from);
    const clear = (at: number, more = 0) => street.crossings.every(([mid, half]) => Math.abs(at - mid) > half + more);
    let side = 1;
    let k = 0;
    for (let at = street.from; (street.to - at) * back > 0; ) {
      const way = clear(at) ? ground.on(road, street.axis, at) : null;
      if (!way) {
        at += 2 * back;
        continue;
      }
      const { x, z, dx, dz } = way;
      const dice = diceAt(x, z, 31);
      const [things, deep] = street.pieces[k % street.pieces.length];
      const [wx, wz] = [-dz * side, dx * side];
      const door = ground.front(x, z, wx, wz)?.far ?? road.width / 2 + 2.4;
      const off = Math.max(INNER[road.width] + deep, door - DOORS - deep - 0.1);
      // (Where that is somebody's ground, it stands a few steps on.)
      if (!ground.stand(x + wx * off, z + wz * off, facing(-wx, -wz), things)) {
        at += 4 * back;
        continue;
      }
      k++;
      side = -side;
      at += street.every * (0.85 + 0.4 * dice()) * back;
    }
    // What hangs over the street, wherever two high houses face each other near the place.
    for (let at = street.from + 12 * back, n = 0; (street.to - at) * back > 0; at += street.overEvery * back, n++)
      for (const more of [0, 5, -5, 10, -10]) if (clear(at + more, -5) && hang(ground, street, at + more, n)) break;
    // Slabs over the water at the street's edge.
    for (let at = street.from; (street.to - at) * back > 0; at += 27 * back) {
      const way = clear(at) ? ground.on(road, street.axis, at) : null;
      if (way) ground.stand(way.x, way.z, facing(-way.dz, way.dx), [{ make: (b, place) => slabs(b, place, road.width / 2, [[-9, 1], [-2, -1], [4, 1], [10, -1]]), weighs: 48, feet: [], itself: true }]);
    }
  }
  // A lamp at the corners where the cross streets meet the long ones.
  for (const name of ['Paper Street', 'Cloth Street', 'Long Street']) {
    const road = ground.road(name);
    for (const [cross] of ACROSS.slice(1, -1)) {
      const way = ground.on(road, 'x', cross);
      if (way) for (const [sx, sz] of [[1, 1], [-1, -1]]) ground.stand(way.x + sx * 4.75, way.z + sz * (road.width / 2 + 0.2) + sx * 4.75 * way.dz, 0, lamp);
    }
  }
  layAvenue(ground);
}

/** The great avenue, the same on both sides, for it leads to a castle: banners, and between them what its merchants show. */
function layAvenue(ground: StreetGround): void {
  const pair = (z: number, things: Stood[], off: number) => {
    for (const s of [-1, 1]) ground.stand(s * off, z, facing(-s, 0), things);
  };
  pair(-336.5, row(INDIGO, MADDER, 2, 5), 7.4);
  // From the bridge to the gate.
  pair(-486, row(MADDER, PERSIMMON, 4, 7), 7.5);
  ground.stand(-6.9, -479, facing(1, 0), cart('bales'));
  ground.stand(6.7, -493, facing(-1, 0), casks([4, 3, 2]));
  ground.stand(0, -503.5, 0, lights(9.1, 6.6, 7));
  // Between the two squares.
  pair(-622, row(INDIGO, PERSIMMON, 2, 7), 7.5);
  pair(-677, row(MADDER, INDIGO, 5, 9.5), 7.5);
  ground.stand(6.8, -663, facing(-1, 0), water);
  ground.stand(-6.8, -667.5, facing(1, 0), casks([4, 3, 2]));
  ground.stand(-6.9, -682, facing(1, 0), cart('crates'));
  ground.stand(6.7, -686.5, facing(-1, 0), bales([5, 4, 3]));
  ground.stand(0, -654.5, 0, lights(9.1, 6.6, 7));
  ground.stand(0, -699, 0, lights(9.1, 6.6, 7));
}

// ---- The post town's end of the road, and the banks of the river.

export function layPostTown(ground: StreetGround): void {
  // A gap in the row, a fence across it, a yard behind: another way from the street to the river road. It is shorter, but
  // both its turns are tight: measured, it was no quicker than the corner. It is there for the breaking.
  ground.stand(11.6, -311, Math.PI / 2, boarded(4.6));
  ground.stand(15.6, -311.2, Math.PI / 2, basketPile([4, 3, 2, 1]));
  ground.stand(24.5, -317, 0.4, stack(1.25, 2.9));
  ground.stand(30.6, -330.5, 0, stack(1.1, 2.6));
  ground.stand(24, -333.5, 0.5, bales([3, 2]));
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
    ground.stand(s * 27, -488, 0, stack(1.3, 3));
  }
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
    // An edge of stone between the street and the square's own ground: a line to slide along.
    for (let x = 11.5; x < 53; x += 5.2) ground.stand(s * x + s * 2.5, -717.3, 0, [{ make: (b, at) => b.add(block(5.1, 0.13, 0.3, 0, -0.03), STONE(b), at, 0, false), weighs: 12, feet: [], itself: true }]);
  }
  ground.stand(-48.5, -731.5, Math.PI / 2, [{ make: drumStage, weighs: 820, feet: [[0, 0, 2.5]] }]);
  ground.stand(47.5, -731.5, -Math.PI / 2, [{ make: lanternTower, weighs: 960, feet: [[0, 0, 0.6]] }]);
  ground.stand(50.5, -725.6, -Math.PI / 2, casks([4, 3, 2]));
  ground.stand(50.5, -737.4, -Math.PI / 2, casks([4, 3, 2]));
}
