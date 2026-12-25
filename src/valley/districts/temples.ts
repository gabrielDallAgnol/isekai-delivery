import type { Steps } from '../../steps';
import { INDIGO, MADDER, PERSIMMON } from '../../town/props';
import { basketPile, bales, casks, lamp, lantern, parasols, pine, put, seat, stallOf, water } from '../dressStreetGroups';
import { facing, type Stood, type StreetGround } from '../dressStreetGround';
import { reach } from '../dressStreetRows';
import { diceAt } from '../housesPlan';
import type { District } from './district';
import { FESTIVAL, LANES, laneBeats, type Lane } from './templesPlaces';
import { BELL, BURNER, DRUM, FESTIVE, mossStoneOf, ropeOfLanterns, TALL_LANTERN } from './templesThings';

/**
 * The temple quarter, the festival ground, cherry hill, the gold pavilion, the north end of Willow Boulevard.
 *
 * It is one long bend, Temple Street, twelve metres wide and a kilometre long, to be held in one slide while five lanes go
 * by. So the street itself is left empty, but for what reaches into it at two places; two tall lamps stand on either side
 * where a lane comes in (landmarksTemples.ts), and what the lane is named for stands along it, every 18 m, now on the one
 * side and now on the other. Nothing sacred breaks here. What bursts is the food at the festival and the poles over it.
 *
 * North of the houses there is nothing: after walls one wants to breathe.
 */

/** The things of each lane, by turns. */
const OF_LANE: Record<Lane, Stood[][]> = {
  'Bell Lane': [BELL],
  'Incense Lane': [BURNER],
  'Stone Lantern Lane': [TALL_LANTERN],
  'Drum Lane': [DRUM],
  'Moss Lane': [mossStoneOf(1.05), mossStoneOf(0.85), mossStoneOf(1.2)],
};

function* layLanes(ground: StreetGround): Steps<void> {
  for (const lane of LANES) {
    const things = OF_LANE[lane];
    for (const [i, { x, z, dx, dz, side }] of laneBeats(ground.asks.land, lane).entries()) {
      yield;
      ground.stand(x, z, facing(dz * side, -dx * side), things[i % things.length]);
    }
  }
}

/** A stall where one eats: its own wares under a striped roof, and what is left over beside it. */
const eats = (k: number): Stood[] => stallOf(k % 3 === 1 ? 'fish' : k % 3 ? 'pots' : 'fruit', [PERSIMMON, INDIGO, MADDER][k % 3]);

function* layFestival(ground: StreetGround): Steps<void> {
  const { x, z, turn, poles, out } = FESTIVAL;
  for (let i = 0; i < poles; i++) {
    yield;
    const a = turn + ((i + 0.5) / poles) * Math.PI * 2;
    ground.stand(x + Math.sin(a) * out, z + Math.cos(a) * out, a, ropeOfLanterns(out - 1.8, 5, FESTIVE[i % FESTIVE.length]));
  }
  // The stalls stand on the slant, one behind the other, with a car's width between two: to be threaded at speed, or not.
  // The first row is north of the ring, the others close its two ends.
  const slant = 0.62;
  for (let k = 0; k < 7; k++) {
    yield;
    const px = -306 + k * 9.2;
    ground.stand(px, -1503.5 + (k % 2 ? 1.6 : -1.2), slant, eats(k));
    if (k % 2) ground.stand(px + 2.3, -1505.6, slant, basketPile([2, 1]));
  }
  for (const [side, px] of [[-1, -310], [1, -238]])
    for (let k = 0; k < 4; k++) {
      yield;
      const pz = side < 0 ? -1489 + k * 9 : -1500 + k * 8.4;
      // (At the east end the street comes in on the slant, and the row is shorter by one.)
      if (side > 0 && k > 2) break;
      ground.stand(px + side * (k % 2 ? 2.4 : 0), pz, facing(-side, 0) + side * 0.5, eats(k + (side > 0 ? 1 : 0)));
      if (k % 2 === 0) ground.stand(px + side * 4.6, pz + 2.5, facing(-side, 0), k ? casks([3, 2]) : bales([3, 2]));
    }
  // Where people have sat: benches in red cloth and paper umbrellas, outside the poles.
  for (const a of [2.2, 2.75, 3.6, 4.1]) {
    yield;
    const r = 25.6;
    ground.stand(x + Math.sin(turn + a) * r, z + Math.cos(turn + a) * r, turn + a + Math.PI, a > 3 && a < 4 ? parasols.slice(0, 1) : seat);
  }
}

/** The end of the climb's lamps: a bench in red cloth beside the gap in the rail, for whoever wants to see the pagoda and the white mountain together. */
function layView(ground: StreetGround): void {
  // (To either side of what is looked at, and a little back from it: the gap itself stays free.)
  ground.stand(555.2, -1467.4, -1.9, [...seat, ...put(parasols.slice(0, 1), -2.1, -0.4)]);
  ground.stand(555.4, -1482.6, -1.2, seat);
}

export const temples: District = {
  name: 'temples',
  title: 'The temple quarter, the festival ground, cherry hill, the gold pavilion, the north end of Willow Boulevard',
  ground: [[-720, -1720, -200, -1400], [-200, -1720, 200, -1360], [200, -1720, 400, -1280], [400, -1720, 760, -1360]],
  // Its quarters: temple (walls, gates and halls, with houses between them), inns (Willow Boulevard north of Blossom Street) and craftsmen (Moss Lane's south end).
  stories: {},
  *lay(ground) {
    yield* layFestival(ground);
    yield* layLanes(ground);
    layView(ground);
  },
};
void [lamp, lantern, pine, put, water, reach, diceAt];
