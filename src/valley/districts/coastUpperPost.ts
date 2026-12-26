import type { Steps } from '../../steps';
import { INDIGO, MOSS, PERSIMMON } from '../../town/props';
import type { StreetGround } from '../dressStreetGround';
import { bales, basketPile, cart, casks, curtain, mark, put, stack, trunks, type Reach } from '../dressStreetGroups';
import { hang, reach, type Piece } from '../dressStreetRows';
import { UNDYED } from '../dressStreetThings';

/**
 * The east half of Upper Post Street, from the old main street to the sea's side of the post town: 440 m dead straight and
 * 10 m wide. It lies in the stretch's ground, which is why the stretch lays it, but it is dressed with the coast: four
 * times something reaches half across it, from the left and from the right in turn, and each is a trade of its own.
 */

/** The last of each ends a metre and a third short of the street's middle: whoever keeps to the middle touches none of them, and six metres stay clear beside it. */
const CARTED: Reach = [...put(cart('bales'), -1.95), ...put(bales([4, 3, 2]), -4.1, 0.3), ...put(mark(INDIGO, UNDYED, 6), -0.4, -0.5)];
const DYED: Reach = [...put(curtain(3.4, [PERSIMMON, UNDYED, PERSIMMON]), -2, 0.3), ...put(curtain(1.8, [UNDYED, PERSIMMON]), -4, -1)];
const COOPERED: Reach = [...put(casks([3, 2, 1]), -1.65, 0.2), ...put(casks([3, 2]), -3.6, -0.2), ...put(mark(MOSS, UNDYED, 6), -2.5, -0.8)];
const STRAWED: Reach = [...put(stack(1.25, 3), -1.7), ...put(basketPile([3, 2, 1]), -3.8, 0.4), ...put(mark(PERSIMMON, UNDYED, 6), -0.5, -0.6)];
const REACHES: Array<[x: number, side: number, things: Reach]> = [[60, -1, CARTED], [150, 1, DYED], [265, -1, COOPERED], [385, 1, STRAWED]];
/** One thing by itself between two of them, across from where the next one comes. */
const BETWEEN: Array<[x: number, side: number, ...piece: Piece]> = [[104, 1, trunks, 0.8], [182, -1, basketPile([3, 2]), 0.45], [236, 1, bales([3, 2]), 0.5], [300, 1, casks([3, 2]), 0.45], [343, -1, bales([4, 3]), 0.5], [414, -1, basketPile([3, 2, 1]), 0.45]];

/**
 * What hangs over the whole street, both its halves: lengths of dyed cloth here and there, and at each end lanterns, closer
 * and closer together under the watch tower that stands over the last houses. So its end is felt before the corner is there.
 */
const CLOTHS = [34, 90, 128, 176, 236, 290];
const LANTERNS = [342, 362, 379, 394, 407, 418];

export function* layUpperPostEast(ground: StreetGround): Steps<void> {
  const road = ground.road('Upper Post Street');
  for (const [x, side, things] of REACHES) {
    yield;
    const way = ground.on(road, 'x', x);
    if (way) reach(ground, way, side, put(things, -0.9));
  }
  for (const [x, side, things, deep] of BETWEEN) {
    yield;
    const way = ground.on(road, 'x', x);
    const off = road.width / 2 - deep + 0.5;
    if (way && ground.clear(way.x, way.z + side * off, deep)) ground.stand(way.x, way.z + side * off, side > 0 ? Math.PI : 0, things);
  }
  for (const way of [1, -1])
    for (const [over, places] of [['cloths', CLOTHS], ['lanterns', LANTERNS]] as const)
      for (const [k, x] of places.entries()) {
        yield;
        for (const more of [0, 3, -3, 6]) if (hang(ground, { name: 'Upper Post Street', axis: 'x', over }, way * (x + more), k)) break;
      }
}
