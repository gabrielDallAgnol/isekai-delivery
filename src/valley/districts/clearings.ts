import { TEMPLE_CLEARINGS } from './templesClearings';

/**
 * Where nothing grows, because a district stands something there or wants a view kept open: circles, x, z and how far.
 *
 * They are apart from the districts themselves because the woods are planted from the start and partly beside the page
 * (helperWork.ts), where a district's own things are of no use and would only have to be fetched.
 *
 * With a fourth number, what is no higher than that many metres may stay: grass, bushes and stones, for a wide view that
 * is not to look like a felled wood.
 */
type Clearing = readonly [x: number, z: number, radius: number, low?: number];

/** Before both wheels of the mill on the river road (landmarksPost.ts), which are to be seen from as far as the road is straight. */
const STRETCH: Clearing[] = [
  [352, -361, 12],
  [391, -361, 12],
];

const SAMURAI: Clearing[] = [
  // The outside of the six corners where the samurai's streets break step: straw lies there in place of the fence.
  ...[-830, -1080, -1330].flatMap((z): Clearing[] => [
    ...[-510, -498, -486].map((x): Clearing => [x, z + 5, 7]),
    ...[-6, -18, -30].map((on): Clearing => [-475, z + on, 7]),
    ...[-14, -26, -38].map((on): Clearing => [-485, z + on, 7]),
    ...[-476, -464, -452].map((x): Clearing => [x, z - 47, 7]),
  ]),
  // The riding ground between the moats, and from each of its ends a way through the pines to Inner moat street.
  ...[-44, -33, -22, -11, 0, 11, 22, 33, 44].map((u): Clearing => [-155 + u * 0.707, -925 + u * 0.707, 10]),
  ...[[-184, -960], [-172, -968], [-159, -977], [-146, -987], [-120, -896], [-112, -908], [-103, -921], [-93, -934]].map(([x, z]): Clearing => [x, z, 8]),
];

const TEMPLES: Clearing[] = TEMPLE_CLEARINGS;

const HARBOUR: Clearing[] = [];

/** Grass and bushes stay wherever the springs want a view. */
const LOW = 2.6;
const SPRINGS: Clearing[] = [
  // The great window: the whole of the white mountain over the moor for whoever drives west, and no tree before it.
  ...[-1010, -1060, -1110, -1160, -1210, -1260, -1310, -1360, -1410, -1460].map((x): Clearing => [x, -2196 - 0.13 * (x + 1010) * (x < -1110 ? 1 : 0) + 62, 50, LOW]),
  ...[-1080, -1140, -1200, -1260, -1320, -1380, -1440, -1500].map((x): Clearing => [x, -2050 - 0.13 * (x + 1080), 52, LOW]),
  ...[-1240, -1310, -1380, -1450, -1520].map((x): Clearing => [x, -1955 - 0.13 * (x + 1240), 52, LOW]),
  // Three gaps in the cedars on the way up to it, on the mountain's side: there it stands over the road.
  ...[560, 600, 640].map((s): Clearing => [-1252, -1050 - s, 34, LOW]),
  ...[-1840, -1880, -1920].map((z): Clearing => [-1325 - (z + 1840) * -0.35, z, 36, LOW]),
  [-1425, -2068, 30, LOW], [-1462, -2100, 30, LOW], [-1505, -2125, 30, LOW], [-1470, -2050, 34, LOW], [-1520, -2080, 36, LOW],
  // The ring's two corners from which one sees far: over the north-west to the peaks, and down to the lake.
  [-2300, -2085, 42, LOW], [-2255, -2115, 42, LOW], [-2345, -2030, 40, LOW], [-2275, -2050, 45, LOW], [-2338, -2122, 20, LOW],
  [-2545, -1185, 34, LOW], [-2566, -1212, 24, LOW], [-2525, -1135, 40, LOW], [-2490, -1095, 45, LOW], [-2450, -1050, 45, LOW], [-2410, -1010, 40, LOW], [-2360, -985, 36, LOW], [-2585, -1140, 18, LOW], [-2395, -1065, 42, LOW], [-2335, -1050, 34, LOW], [-2320, -1000, 30, LOW],
  // The cutting through the snow: nothing grows out of it.
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i): Clearing => [-1998 - 12.9 * i, -2258.5 + 3.45 * i, 21]),
  // The woodcutters' slide, up the slope from the road and down to their yard; and the look from the straight to the fire.
  [519, -2272, 8], [519, -2283, 8], [520, -2294, 8], [520, -2305, 8], [517, -2239, 8], [516, -2230, 10],
  [783, -2263, 9, LOW], [799, -2264, 10, LOW], [815, -2264, 12, LOW], [832, -2264, 13, LOW], [870, -2262, 12, LOW],
  // Where the straight under the cliffs ends the wood steps back for the width of a meadow: one comes round the fire's foot into the light.
  [866, -2258, 22, LOW], [893, -2232, 22, LOW], [838, -2198, 18, LOW], [860, -2178, 22, LOW], [885, -2158, 20, LOW],
  // No tree in the wall of rock on the way down from the lake.
  ...Array.from({ length: 13 }, (_, i): Clearing => [-1590 + i * 10, -887 + Math.max(0, i - 4) * 1.3, 7.5]),
  // The long fall, its pagoda and the mountain over both, one behind the other from the road that comes up to them.
  // (The two before the last keep one cedar out of the water from the first hundred metres of the road.)
  [-1512, -606, 26, LOW], [-1502, -644, 24, LOW], [-1546, -640, 24, LOW], [-1504, -686, 28, LOW], [-1548, -700, 34, LOW], [-1502, -728, 26, LOW], [-1534, -760, 22, LOW], [-1472, -742, 16, LOW], [-1524, -664, 12, LOW], [-1482, -778, 20, LOW],
];

/** The way one looks from the headland road, coming from the valley, to the two rocks in the sea over the brow of the headland: from Cape Lantern's grass back to the road. */
const COAST: Clearing[] = [
  // The banks below the mill, where the water of its two wheels runs down.
  [365, -390, 5, LOW], [377, -390, 5, LOW], [365, -400, 5, LOW], [377, -400, 5, LOW],
  // Where the track to Cape Lantern leaves the headland road the fence is open.
  [1358, 807, 5], [1366, 811, 5], [1374, 816, 5], [1382, 820, 5],
  // Round the lantern of stone where the river road meets the shore, so that it stands against the sky and not in the pines.
  [938, -213, 17],
  [922, -221, 9],
  [956, -206, 16],
  [972, -199, 15],
  // The brow of the valley ring in the south, whence the valley lies open to the north at once after a long wood: the fields, and the white mountain over them.
  ...[40, 80, 120, 160, 200].map((x): Clearing => [x, 1235, 24, LOW]),
  ...[30, 80, 130, 180].map((x): Clearing => [x, 1195, 32, LOW]),
  // And before the light on the headland, seen from the end of the straight in the south and from the bend in the north.
  [1343, 1062, 19],
  [1318, 1056, 13],
  [1296, 1054, 9],
  [1345, 1032, 14],
  [1352, 1008, 10],
  [1390, 855, 26],
  [1430, 868, 28],
  [1470, 880, 30],
  [1505, 890, 30],
  [1345, 830, 22],
  [1305, 815, 16],
  // From the south end of the causeway to the red gate in the sea.
  [1012, 306, 11],
  [1030, 316, 13],
  [1021, 297, 9],
  // (And the fence and the bushes before the mouth of the sea cave.)
  [1382, 951, 9],
  [1421, 971, 9],
];

const HILLS: Clearing[] = [
  // From the pass between the two tea houses one looks straight at the posts of the stilt temple.
  [-1652, 1036, 10], [-1670, 1035, 12], [-1691, 1034, 15], [-1714, 1032, 17], [-1738, 1031, 20], [-1757, 1028, 19],
  // From the terrace sweep, going north, the long fall stands at the end of the road for eight seconds: one long gap in the wood between.
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i): Clearing => [-1650 + 7 * i, -372 - 31 * i, 27 - 0.5 * i, 2.6]),
  // And from the farms where the falls road begins, over the pasture.
  [-1487, -540, 13, 2.6], [-1497, -565, 17, 2.6], [-1507, -588, 19, 2.6],
  // The worn track that goes in behind the long fall, and the pool before it, which is seen from the bridge.
  [-1454, -777, 5], [-1460, -772, 6], [-1466, -767, 6], [-1472, -762, 6], [-1482, -760, 6], [-1492, -757, 6], [-1502, -755, 6], [-1512, -752, 6], [-1523, -750, 7], [-1534, -746, 7], [-1546, -744, 7], [-1590, -742, 7],
];

export const CLEARINGS: Clearing[] = [...STRETCH, ...SAMURAI, ...TEMPLES, ...HARBOUR, ...SPRINGS, ...COAST, ...HILLS];
