import { bench, fence, handcart, INDIGO, MOSS, parasol, PERSIMMON, rainBarrel, stoneLantern, strawStack, teaTray, trough, within } from '../town/props';
import type { Stood } from './dressStreetGround';
import { tubPine } from './dressStreetSquares';
import { banners, baskets, baleWall, caskWall, clothFrame, firePoint, fishRack, flag, lampPost, lanternPoles, lumber, paperBoards, stall, tilePile, umbrellas, UNDYED, type Wares } from './dressStreetThings';

/**
 * What there is to stand in a street, by itself or in small groups, as `StreetGround.stand` takes it: the makers of
 * dressStreetThings.ts with their weight and the ground they stand on. The front of each looks to the middle of the street.
 */

export const cart = (load: 'bales' | 'crates'): Stood[] => [{ make: (b, at) => handcart(b, within(at, -0.3, 0, Math.PI / 2), load), weighs: 510, feet: [[-0.6, 0, 0.8], [0.7, 0, 0.7]] }];
export const bales = (rows: number[]): Stood[] => [{ make: (b, at) => baleWall(b, at, rows), weighs: 48 * rows.reduce((a, n) => a + n), feet: [[-0.29 * rows[0] + 0.45, 0, 0.5], [0.29 * rows[0] - 0.45, 0, 0.5]] }];
export const casks = (rows: number[]): Stood[] => [{ make: (b, at) => caskWall(b, at, rows), weighs: 148 * rows.reduce((a, n) => a + n), feet: [[-0.36 * rows[0] + 0.4, 0, 0.42], [0.36 * rows[0] - 0.4, 0, 0.42]] }];
export const basketPile = (rows: number[]): Stood[] => [{ make: (b, at) => baskets(b, at, rows), weighs: 49 * rows.reduce((a, n) => a + n), feet: [[-0.34 * rows[0] + 0.4, 0, 0.42], [0.34 * rows[0] - 0.4, 0, 0.42]] }];
const STALL: Record<Wares, number> = { fruit: 306, fish: 338, cloth: 386, pots: 530 };
export const stallOf = (what: Wares, dye: number, other?: number): Stood[] => [{ make: (b, at) => stall(b, at, what, dye, other), weighs: STALL[what], feet: [[-0.75, 0, 0.8], [0.75, 0, 0.8]] }];
export const parasols: Stood[] = [
  { make: (b, at) => umbrellas(b, at, [[-1, 0.1, 0.5], [0.95, -0.1, -0.4]]), weighs: 116, feet: [[-1, 0, 0.7], [0.95, 0, 0.7]] },
  { x: 3.1, make: (b, at) => umbrellas(b, at, [[0, -0.1, 0.9]]), weighs: 58, feet: [[0, 0, 0.7]] },
  { x: -3.2, make: (b, at) => umbrellas(b, at, [[0, 0.1, -0.7]]), weighs: 58, feet: [[0, 0, 0.7]] },
];
export const boards: Stood[] = [
  { x: -2.4, z: -0.1, turn: 0.35, make: (b, at) => paperBoards(b, at, 3), weighs: 120, feet: [[-0.9, 0, 0.6], [0.9, 0, 0.6]] },
  { x: 2.4, z: -0.1, turn: 0.35, make: (b, at) => paperBoards(b, at, 3), weighs: 120, feet: [[-0.9, 0, 0.6], [0.9, 0, 0.6]] },
];
/** Three frames of dyed cloth, square across the way of whoever drives there, one after the other. */
export const cloths = (dyes: number[]): Stood[] => dyes.map((dye, i) => ({ x: (i - (dyes.length - 1) / 2) * 3.4, turn: Math.PI / 2, make: (b, at) => clothFrame(b, at, 1.7, [dye, dyes[(i + 1) % dyes.length]]), weighs: 84, feet: [[-0.45, 0, 0.42], [0.45, 0, 0.42]] }));
/** One such frame by itself, square across the way of whoever comes down the street. */
export const curtain = (wide: number, dyes: number[]): Stood[] => [{ make: (b, at) => clothFrame(b, at, wide, dyes), weighs: 60 + 12 * dyes.length, feet: [-1, 0, 1].map((s) => [s * (wide / 2 - 0.42), 0, 0.42]) }];
export const water: Stood[] = [{ make: firePoint, weighs: 480, feet: [[-1, -0.1, 0.55], [0, 0, 0.55], [1, 0, 0.45]] }];
export const tiles: Stood[] = [{ make: tilePile, weighs: 290, feet: [[-0.6, 0, 0.6], [0.5, 0, 0.6]] }];
export const trunks: Stood[] = [{ make: (b, at) => lumber(b, at, [4, 3, 2]), weighs: 400, feet: [[-1.2, 0, 0.75], [0, 0, 0.8], [1.2, 0, 0.75]] }];
export const drink: Stood[] = [
  { make: trough, weighs: 80, feet: [[-0.4, 0, 0.45], [0.4, 0, 0.45]] },
  { x: 1.7, make: (b, at) => rainBarrel(b, at), weighs: 240, feet: [[0, 0, 0.45]] },
];
export const seat: Stood[] = [
  { make: (b, at) => (bench(b, at), teaTray(b, within(at, -0.35, 0.02, 0.2, 0.48))), weighs: 230, feet: [[-0.5, 0, 0.45], [0.5, 0, 0.45]] },
  { x: 1.3, z: -0.6, make: parasol, weighs: 230, feet: [[0, 0, 0.3]] },
];
export const lantern: Stood[] = [{ make: (b, at) => stoneLantern(b, at), weighs: 210, feet: [[0, 0, 0.45]] }];
export const fish: Stood[] = [{ make: (b, at) => fishRack(b, at), weighs: 320, feet: [[-1.3, 0, 0.5], [0, 0, 0.5], [1.3, 0, 0.5]] }];
export const mark = (dye: number, band: number, high = 5.6): Stood[] => [{ make: (b, at) => flag(b, at, dye, band, high), weighs: 46, feet: [[0, 0, 0.12]], slight: true }];
export const pine: Stood[] = [{ make: tubPine, weighs: 390, feet: [[0, 0, 0.55]] }];
/** Things of a group, moved within it: `x` to the right of its front, `z` toward it. */
export const put = (things: Stood[], x: number, z = 0, turn = 0): Stood[] => things.map((thing) => ({ ...thing, x: x + (thing.x ?? 0), z: z + (thing.z ?? 0), turn: turn + (thing.turn ?? 0) }));
export const lamp: Stood[] = [{ make: lampPost, weighs: 56, feet: [[0, 0, 0.16]] }];
export const stack = (radius: number, high: number): Stood[] => [{ make: (b, at) => strawStack(b, at, radius, high), weighs: 134, feet: [[0, 0, radius * 0.85]] }];
export const row = (dye: number, band: number, count: number, step: number, high = 5.2): Stood[] => [
  { make: (b, at) => banners(b, at, dye, band, count, step, high), weighs: 46 * count, itself: true, feet: Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * step, 0, 0.12]) },
];
export const boarded = (long: number): Stood[] => [{ make: (b, at, solid) => fence(b, at, long, solid, 1.25), weighs: 28 * long, itself: true, feet: [[-long / 2 + 0.3, 0, 0.3], [0, 0, 0.3], [long / 2 - 0.3, 0, 0.3]] }];
export const lights = (half: number, high: number, count: number): Stood[] => [{ make: (b, at, solid) => lanternPoles(b, at, half, high, count, solid), weighs: 196 + 124 * count, itself: true, feet: [[-half, 0, 0.22], [half, 0, 0.22]] }];

/**
 * What reaches half across a street, told as it lies from the left (`x` in metres from the street's middle, its front to
 * whoever comes): the last of it a metre past the middle. From the right it lies the other way round (`reach` in
 * dressStreetRows.ts).
 */
export type Reach = Stood[];
export const LOADING: Reach = [...put(cart('bales'), -0.6), ...put(bales([3, 2]), -2.9, 0.4), ...put(bales([4, 3, 2]), -5, 0.1), ...put(mark(INDIGO, UNDYED), 0.7, -0.6)];
export const DYED: Reach = [...put(curtain(3.4, [INDIGO, UNDYED, INDIGO]), -0.75, 0.3), ...put(curtain(3.4, [UNDYED, INDIGO, UNDYED]), -4.4, -0.3)];
export const ROLLED: Reach = [...put(casks([3, 2, 1]), -0.1, 0.3), ...put(casks([3, 2]), -2.5, -0.2), ...put(basketPile([3, 2]), -4.9, 0.1), ...put(mark(MOSS, UNDYED), -1.4, -0.7)];
export const TIMBERED: Reach = [...put(trunks, -0.95, 0.2), ...put(trunks, -4.7, -0.2), ...put(mark(INDIGO, UNDYED), 0.6, -0.7)];
/** The same moved so far out that its last thing ends a metre and a third short of the street's middle: whoever keeps to the middle goes by with a hand to spare, and whoever has drifted is caught. (What finds no room at the houses any more is left out.) */
export const aside = (things: Reach): Reach => put(things, -2.4);
export const SELLING: Reach = [...put(stallOf('fruit', INDIGO), -0.5), ...put(stallOf('pots', INDIGO, PERSIMMON), -3.7, 0.2), ...put(bales([1, 1]), -5.6, 0.2)];
