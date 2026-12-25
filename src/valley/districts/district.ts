import type { Steps } from '../../steps';
import type { Stories } from '../dressHousesFront';
import type { StreetGround } from '../dressStreetGround';

/**
 * A DISTRICT is a piece of the land and all that is only there when the car is near it: what its houses have at their
 * doors, what stands in its streets and beside its country roads, and what is added to its landmarks. Each has a file of
 * its own, so that several can be worked on at the same time, and docs/valley-districts.md says how one is dressed.
 *
 * Nothing of a district is worked out before the car comes near its ground (dress.ts): the game begins no slower for
 * there being more of them.
 */

/** A square-cornered piece of ground, in metres: west and north edge, east and south edge. */
export type Box = readonly [x0: number, z0: number, x1: number, z1: number];
/** The corners of every district lie on this grid, which is that of the cells (dress.ts): so no cell is ever shared by two. */
export const GRID = 40;
/** A thing may stand this far outside its own district's ground, metres, and no further: the streets at a border have two sides. */
export const OVER_THE_EDGE = 20;

export interface District {
  /** What the run files call it. */
  name: string;
  /** What is in it, for whoever reads. */
  title: string;
  /** Its ground. All the districts together cover the whole land, and no two lie over each other (index.ts makes sure). */
  ground: Box[];
  /** What its houses have at their doors, by quarter, in place of what they have everywhere else (STORIES in dressHousesStories.ts). A quarter that is not named keeps that. */
  stories?: Stories;
  /** Where nothing is to grow, because something of the district stands there: trees, bushes, high grass, the stakes and fences beside a road keep out of these circles (woodsPlan.ts). */
  clearings?: Array<readonly [x: number, z: number, radius: number]>;
  /**
   * Stands everything else, by `ground.stand`, `ground.adorn` and `ground.put`. A generator: it says `yield` between two
   * things, for it is done a little in each frame while the car drives. It has to come out the same every time it is asked
   * (dice are thrown with `diceAt`, never with Math.random), for what is broken is known by which thing it was.
   */
  lay?(ground: StreetGround): Steps<void>;
}

/** How far a place is from a piece of ground, metres: 0 inside it. */
export const farFrom = (ground: readonly Box[], x: number, z: number): number => Math.min(...ground.map(([x0, z0, x1, z1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))));

/** The place in a piece of ground that is nearest to this one: itself, if it is inside. (Just inside the far edges, which are the next one's.) */
export function into(ground: readonly Box[], x: number, z: number): [x: number, z: number] {
  let best: [number, number] = [x, z];
  let least = Infinity;
  for (const [x0, z0, x1, z1] of ground) {
    const [ix, iz] = [Math.min(x1 - 1e-3, Math.max(x0, x)), Math.min(z1 - 1e-3, Math.max(z0, z))];
    const far = Math.hypot(ix - x, iz - z);
    if (far < least) (least = far), (best = [ix, iz]);
  }
  return best;
}
