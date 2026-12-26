import type { Steps } from '../../steps';
import { INDIGO, MADDER, MOSS, PERSIMMON } from '../../town/props';
import { barrels, lamps, pines, seat as seatAt, wood, type Story, type Stories, type Told } from '../dressHousesFront';
import { CALM } from '../dressHousesStories';
import { bales, basketPile, casks, lights, mark, parasols, pine, put, seat, stallOf } from '../dressStreetGroups';
import { facing, type Stood, type StreetGround } from '../dressStreetGround';
import { reach } from '../dressStreetRows';
import { UNDYED } from '../dressStreetThings';
import { layMoatSide } from './crafts';
import type { Box, District } from './district';
import { over } from './samuraiThings';
import { FESTIVAL, LANES, laneBeats, type Lane } from './templesPlaces';
import { BELL, BURNER, DRUM, FESTIVE, mossStoneOf, ropeOfLanterns, STAVES, TALL_LANTERN, TARGET } from './templesThings';

/**
 * The temple quarter, the festival ground, cherry hill, the gold pavilion, the north end of Willow Boulevard.
 *
 * It is one long bend, Temple Street, twelve metres wide and a kilometre long, to be held in one slide while five lanes go
 * by. So nothing solid stands in the street itself: two tall lamps on either side where a lane comes in (landmarksTemples.ts),
 * and between two lanes a tall banner at the wall, now on the outside of the bend and now on the inside, which a car goes
 * through. What a lane is named for stands along it, every 18 m, now on the one side and now on the other. Nothing sacred breaks
 * here. What bursts is the food at the festival, the poles over it, and what two trades have put in the way at the
 * quarter's two ends.
 *
 * The trees in the temples' yards are the woods' (templesClearings.ts). North of the houses there is nothing: after walls one
 * wants to breathe.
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

/** Stand a pine behind a temple's wall on one side of a road, where the yard is free: it leans over. */
function leanOver(ground: StreetGround, road: ReturnType<StreetGround['road']>, axis: 's' | 'z', at: number, side: number, k: number): void {
  for (const more of [0, 4, -4, 7]) {
    const way = ground.on(road, axis, at + more);
    if (!way) continue;
    const [wx, wz] = [-way.dz * side, way.dx * side];
    const wall = ground.front(way.x, way.z, wx, wz, 13);
    if (!wall || wall.lot.face !== 'templeWall') continue;
    const [x, z] = [way.x + wx * (wall.far + 1.5), way.z + wz * (wall.far + 1.5)];
    if (ground.clear(x, z, 0.4) && ground.stand(x, z, facing(-wx, -wz), over('pine', k))) return;
  }
}

/** Banners along the bend, green with an undyed band, as the temples hang them: they go by like the posts of a railing. And over the wall across from every other one of them a pine. */
function* layBend(ground: StreetGround): Steps<void> {
  const road = ground.road('Temple Street');
  const end = ground.long(road) - 30;
  for (let at = 150, side = 1, k = 0; at < end; at += 24, side = -side, k++) {
    yield;
    // (Three on this side and three on that.)
    if (k % 2 === 0) leanOver(ground, road, 's', at + 11, k % 12 < 6 ? 1 : -1, k);
    const way = ground.on(road, 's', at);
    // (None before the festival and the pagoda's court, which are open to the street, and none in a lane's mouth.)
    if (!way || ground.meets(road, way.x, way.z, 9)) continue;
    const off = road.width / 2 - 0.35;
    const [x, z] = [way.x - way.dz * side * off, way.z + way.dx * side * off];
    if (!ground.front(way.x, way.z, -way.dz * side, way.dx * side, 11)) continue;
    // (Its cloth across the street's way, so that a driver sees all of it, and hanging back toward the wall.)
    ground.stand(x, z, facing(-way.dx, -way.dz) + (side < 0 ? 0 : Math.PI), mark(MOSS, UNDYED, 5));
  }
}

/**
 * Horse Street from the last of the samurai to the north ring: the same green banners between ochre walls, two stone lanterns
 * before Temple Street and two past it, and a pine that leans over the wall at every fourth banner.
 */
function* layHorseStreet(ground: StreetGround): Steps<void> {
  const road = ground.road('Horse Street');
  for (let z = -1408, k = 0; z > -1650; z -= 17, k++) {
    yield;
    const way = ground.on(road, 'z', z);
    if (!way || ground.meets(road, way.x, way.z, 5)) continue;
    const side = k % 2 ? 1 : -1;
    const [wx, wz] = [-way.dz * side, way.dx * side];
    const wall = ground.front(way.x, way.z, wx, wz, 13);
    if (!wall) continue;
    const at = (off: number): [number, number] => [way.x + wx * off, way.z + wz * off];
    if (k % 4 === 2) ground.stand(...at(wall.far - 0.75), facing(-wx, -wz), TALL_LANTERN);
    else ground.stand(...at(Math.min(wall.far - 0.4, road.width / 2 - 0.2)), facing(-way.dx, -way.dz) + (side < 0 ? 0 : Math.PI), mark(MOSS, UNDYED, 5));
    // (Behind the other wall, where the yard is free.)
    if (k % 4 === 1) leanOver(ground, road, 'z', z, -side, k);
  }
}

/** A stall where one eats: its own wares under a striped roof. */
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
      // (At the east end the street comes in on the slant, and the row is shorter by one.)
      if (side > 0 && k > 2) break;
      const pz = side < 0 ? -1489 + k * 9 : -1500 + k * 8.4;
      ground.stand(px + side * (k % 2 ? 2.4 : 0), pz, facing(-side, 0) + side * 0.5, eats(k + (side > 0 ? 1 : 0)));
      if (k % 2 === 0) ground.stand(px + side * 4.6, pz + 2.5, facing(-side, 0), k ? casks([3, 2]) : bales([3, 2]));
    }
  // Where people have sat: benches in red cloth and paper umbrellas, outside the poles.
  for (const a of [2.2, 2.75, 3.6, 4.1]) {
    yield;
    const r = a > 3 && a < 4 ? 27 : 25.4;
    ground.stand(x + Math.sin(turn + a) * r, z + Math.cos(turn + a) * r, turn + a + Math.PI, a > 3 && a < 4 ? parasols.slice(0, 1) : seat);
  }
}

/** The end of the climb's lamps: a bench in red cloth beside the gap in the rail, for whoever wants to see the pagoda and the white mountain together. */
function layView(ground: StreetGround): void {
  // (To either side of what is looked at, and a little back from it: the gap itself stays free.)
  ground.stand(555.2, -1467.4, -1.9, [...seat, ...put(parasols.slice(0, 1), -2.1, -0.4)]);
  ground.stand(555.4, -1482.6, -1.2, seat);
}

/** What is in the way at the quarter's two ends: lamps that are being hung for the evening on Willow Boulevard, and the bowyers' work in their street. */
function layEnds(ground: StreetGround): void {
  const boulevard = ground.on(ground.road('Willow Boulevard'), 'z', -1500);
  if (boulevard) reach(ground, boulevard, 1, [...put(pine, 0.2), ...put(lights(1.6, 3.2, 3), -2.2, 0, 0.1), ...put(casks([3, 2]), -4.9, 0.4), ...put(lights(1.6, 3.2, 3), -7, 0.3, -0.1)]);
  // (It leaves the middle free: this is the last bend of a delivery that is a lit candle.)
  const bowyers = ground.on(ground.road("Bowyers' Street"), 'z', -1497);
  if (bowyers) reach(ground, bowyers, -1, [...put(TARGET, -2.5, -0.5, 0.2), ...put(STAVES, -3.9, 0.4, 0.15), ...put(mark(MOSS, UNDYED, 5.6), -1.8, 0.6)]);
}

// ---- At the doors: a quiet quarter, where one house in three has anything, and in the evening a lamp.

/** A lamp by the gate on either side, as large as a gate asks for. */
const GATE: Story = (f) => lamps(f, 2, 1.7);
const HOUSES: Told[] = [
  [6, CALM],
  [2.4, (f) => lamps(f, 1, 1.2)],
  [1.2, (f) => (lamps(f, 2, 1.2), pines(f))],
  [1, (f) => (seatAt(f, true), lamps(f, 1, 1.2))],
  [0.8, (f) => wood(f)],
  [0.6, (f) => barrels(f, 2)],
];
const stories: Stories = { temple: { fronts: { templeGate: [[1, GATE]], plain: HOUSES, shop: HOUSES } } };

const GROUND: Box[] = [[-720, -1720, -200, -1400], [-200, -1720, 200, -1360], [200, -1720, 400, -1280], [400, -1720, 760, -1360]];
export const temples: District = {
  name: 'temples',
  title: 'The temple quarter, the festival ground, cherry hill, the gold pavilion, the north end of Willow Boulevard',
  ground: GROUND,
  // (Its other quarters, the inns on Willow Boulevard and the craftsmen at Moss Lane's south end, have what they have everywhere.)
  stories,
  *lay(ground) {
    yield* layFestival(ground);
    yield* layLanes(ground);
    yield* layBend(ground);
    yield* layMoatSide(ground, GROUND);
    yield* layHorseStreet(ground);
    layView(ground);
    layEnds(ground);
  },
};
