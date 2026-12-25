/**
 * Where nothing grows, because a district stands something there or wants a view kept open: circles, x, z and how far.
 *
 * They are apart from the districts themselves because the woods are planted from the start and partly beside the page
 * (helperWork.ts), where a district's own things are of no use and would only have to be fetched.
 */
type Clearing = readonly [x: number, z: number, radius: number];

const STRETCH: Clearing[] = [];

const SAMURAI: Clearing[] = [];

const TEMPLES: Clearing[] = [];

const HARBOUR: Clearing[] = [];

const SPRINGS: Clearing[] = [];

/** The way one looks from the headland road, coming from the valley, to the two rocks in the sea over the brow of the headland: from Cape Lantern's grass back to the road. */
const COAST: Clearing[] = [
  [1390, 855, 26],
  [1430, 868, 28],
  [1470, 880, 30],
  [1505, 890, 30],
  [1345, 830, 22],
  [1305, 815, 16],
  // (And the fence and the bushes before the mouth of the sea cave.)
  [1382, 951, 9],
  [1421, 971, 9],
];

const HILLS: Clearing[] = [];

export const CLEARINGS: Clearing[] = [...STRETCH, ...SAMURAI, ...TEMPLES, ...HARBOUR, ...SPRINGS, ...COAST, ...HILLS];
