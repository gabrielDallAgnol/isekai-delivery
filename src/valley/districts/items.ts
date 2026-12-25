import type { Steps } from '../../steps';
import { houseItems } from '../dressHouses';
import { STORIES } from '../dressHousesStories';
import type { DressItem } from '../dressing';
import { StreetGround } from '../dressStreetGround';
import type { Lot } from '../housesPlan';
import type { ValleyLand } from '../valleyLand';
import type { District } from './district';

/**
 * Everything there is in a district, one after the other: its houses' things, then what its own file lays. `own` are the
 * houses that stand on its ground, `lots` all there are (some of its neighbours' stand at its edge). Always the same
 * things in the same order: what is broken is kept by its number in this list (dress.ts).
 */
export function* itemsOf(district: District, { land, lots, own, light }: { land: ValleyLand; lots: Lot[]; own: Lot[]; light: boolean }): Steps<DressItem[]> {
  const stories = { ...STORIES, ...district.stories };
  const items = yield* houseItems({ land, lots: own, light, stories });
  if (district.lay) {
    const ground = new StreetGround({ land, lots, light, stories }, district.ground);
    yield* ground.begin();
    yield* district.lay(ground);
    for (const item of ground.items) items.push(item);
  }
  return items;
}

/** The middle of a house's front, by which it belongs to a piece of ground. */
export const middleOf = ({ x, z }: Lot): [x: number, z: number] => [(x[0] + x[1]) / 2, (z[0] + z[1]) / 2];
