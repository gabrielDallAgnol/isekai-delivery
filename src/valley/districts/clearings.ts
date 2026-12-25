import { TEMPLE_CLEARINGS } from './templesClearings';

/**
 * Where nothing grows, because a district stands something there or wants a view kept open: circles, x, z and how far.
 *
 * They are apart from the districts themselves because the woods are planted from the start and partly beside the page
 * (helperWork.ts), where a district's own things are of no use and would only have to be fetched.
 */
type Clearing = readonly [x: number, z: number, radius: number];

const STRETCH: Clearing[] = [];

const SAMURAI: Clearing[] = [
  // The outside of the six corners where the samurai's streets break step: straw lies there in place of the fence.
  ...[-830, -1080, -1330].flatMap((z): Clearing[] => [
    ...[-510, -498, -486].map((x): Clearing => [x, z + 5, 7]),
    ...[-6, -18, -30].map((on): Clearing => [-475, z + on, 7]),
    ...[-14, -26, -38].map((on): Clearing => [-485, z + on, 7]),
    ...[-476, -464, -452].map((x): Clearing => [x, z - 47, 7]),
  ]),
  // The riding ground between the moats, and from each of its ends a way through the pines to Inner moat street.
  ...[-44, -33, -22, -11, 0, 11, 22, 33, 44].map((u): Clearing => [-155 + u * 0.707, -925 + u * 0.707, 10]),
  ...[[-184, -960], [-172, -968], [-159, -977], [-146, -987], [-120, -896], [-112, -908], [-103, -921], [-93, -934]].map(([x, z]): Clearing => [x, z, 8]),
];

const TEMPLES: Clearing[] = TEMPLE_CLEARINGS;

const HARBOUR: Clearing[] = [];

const SPRINGS: Clearing[] = [];

const COAST: Clearing[] = [];

const HILLS: Clearing[] = [];

export const CLEARINGS: Clearing[] = [...STRETCH, ...SAMURAI, ...TEMPLES, ...HARBOUR, ...SPRINGS, ...COAST, ...HILLS];
