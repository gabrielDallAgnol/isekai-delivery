import type { ValleyLand } from '../valleyLand';
import { coast } from './coast';
import { GRID, type District } from './district';
import { harbour } from './harbour';
import { hills } from './hills';
import { samurai } from './samurai';
import { springs } from './springs';
import { stretch } from './stretch';
import { temples } from './temples';

/** All the districts there are (docs/valley-districts.md). A new one is one line here, and the ground it takes has to be given up by another. */
export const DISTRICTS: District[] = [stretch, samurai, temples, harbour, springs, coast, hills];

/**
 * Whose ground a place is: the number of its district in the list. (Beyond the edge of the land it is whoever has the edge.)
 * Two districts on one piece of ground, or ground that is nobody's, is a mistake in one of the files, and is said at once.
 */
export function districtsOf(land: Pick<ValleyLand, 'x0' | 'z0' | 'x1' | 'z1'>, districts = DISTRICTS): (x: number, z: number) => number {
  const [x0, z0] = [Math.floor(land.x0 / GRID), Math.floor(land.z0 / GRID)];
  const [wide, deep] = [Math.ceil(land.x1 / GRID) - x0, Math.ceil(land.z1 / GRID) - z0];
  const whose = new Uint8Array(wide * deep).fill(255);
  for (const [n, { name, ground }] of districts.entries())
    for (const box of ground) {
      if (box.some((side) => side % GRID)) throw new Error(`The ground of "${name}" (${box}) does not lie on the grid of ${GRID} m.`);
      const [a, b, c, d] = box.map((side) => side / GRID);
      for (let x = Math.max(a, x0); x < Math.min(c, x0 + wide); x++)
        for (let z = Math.max(b, z0); z < Math.min(d, z0 + deep); z++) {
          const at = (z - z0) * wide + x - x0;
          if (whose[at] !== 255) throw new Error(`"${name}" and "${districts[whose[at]].name}" both have the ground at ${x * GRID}, ${z * GRID}.`);
          whose[at] = n;
        }
    }
  const free = whose.indexOf(255);
  if (free >= 0) throw new Error(`The ground at ${(x0 + (free % wide)) * GRID}, ${(z0 + Math.floor(free / wide)) * GRID} is no district's.`);
  const within = (n: number, most: number) => Math.min(most - 1, Math.max(0, n));
  return (x, z) => whose[within(Math.floor(z / GRID) - z0, deep) * wide + within(Math.floor(x / GRID) - x0, wide)];
}
