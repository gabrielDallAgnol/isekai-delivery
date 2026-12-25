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
  ...[-830, -1080, -1330].flatMap((z): Clearing[] => [[-481, z + 1, 11], [-479, z - 43, 11]]),
  // The riding ground between the moats, and from each of its ends a way through the pines to Inner moat street.
  ...[-44, -33, -22, -11, 0, 11, 22, 33, 44].map((u): Clearing => [-155 + u * 0.707, -925 + u * 0.707, 10]),
  ...[[-184, -960], [-172, -968], [-159, -977], [-146, -987], [-120, -896], [-112, -908], [-103, -921], [-93, -934]].map(([x, z]): Clearing => [x, z, 8]),
];

const TEMPLES: Clearing[] = [];

const HARBOUR: Clearing[] = [];

const SPRINGS: Clearing[] = [];

const COAST: Clearing[] = [];

const HILLS: Clearing[] = [];

export const CLEARINGS: Clearing[] = [...STRETCH, ...SAMURAI, ...TEMPLES, ...HARBOUR, ...SPRINGS, ...COAST, ...HILLS];
