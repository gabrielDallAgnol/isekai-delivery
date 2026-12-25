import { TEMPLE_CLEARINGS } from './templesClearings';

/**
 * Where nothing grows, because a district stands something there or wants a view kept open: circles, x, z and how far.
 *
 * They are apart from the districts themselves because the woods are planted from the start and partly beside the page
 * (helperWork.ts), where a district's own things are of no use and would only have to be fetched.
 */
type Clearing = readonly [x: number, z: number, radius: number];

const STRETCH: Clearing[] = [];

const SAMURAI: Clearing[] = [];

const TEMPLES: Clearing[] = TEMPLE_CLEARINGS;

const HARBOUR: Clearing[] = [];

const SPRINGS: Clearing[] = [];

const COAST: Clearing[] = [];

const HILLS: Clearing[] = [];

export const CLEARINGS: Clearing[] = [...STRETCH, ...SAMURAI, ...TEMPLES, ...HARBOUR, ...SPRINGS, ...COAST, ...HILLS];
