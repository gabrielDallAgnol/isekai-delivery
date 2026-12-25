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

const COAST: Clearing[] = [];

const HILLS: Clearing[] = [
  // From the pass between the two tea houses one looks straight at the posts of the stilt temple.
  [-1652, 1036, 10], [-1670, 1035, 12], [-1691, 1034, 15], [-1714, 1032, 17], [-1738, 1031, 20], [-1757, 1028, 19],
  // The worn track that goes in behind the long fall, and the pool before it, which is seen from the bridge.
  [-1454, -777, 5], [-1460, -772, 6], [-1466, -767, 6], [-1472, -762, 6], [-1482, -760, 6], [-1492, -757, 6], [-1502, -755, 6], [-1512, -752, 6], [-1523, -750, 7], [-1534, -746, 7], [-1546, -744, 7], [-1590, -742, 7],
];

export const CLEARINGS: Clearing[] = [...STRETCH, ...SAMURAI, ...TEMPLES, ...HARBOUR, ...SPRINGS, ...COAST, ...HILLS];
