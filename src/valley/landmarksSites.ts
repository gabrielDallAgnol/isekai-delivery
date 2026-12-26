import { VIEWS, type Spot } from '../map/valley';
import type { ValleyLand, ValleyRoad } from './valleyLand';

/**
 * Where every landmark stands (landmarks.ts builds them): the sights, the lookouts, the hiding places and the mouths of
 * the short cuts, each with its turn and the ground it takes. No three.js here, so that whatever plants trees or builds
 * houses can ask `landmarkSites(land)` and keep off.
 *
 * The plan's own spots (SIGHTS in map/valley.ts) are kept wherever they are free. Those that lie on a road are moved
 * beside it, and `moved` says why.
 */
export interface Site {
  name: string;
  x: number;
  y: number;
  z: number;
  /** Which way its front (+z before it is turned) looks: radians, anticlockwise from above. */
  turn: number;
  /** Half the ground it takes, across and deep, before it is turned. */
  halfW: number;
  halfD: number;
  moved?: string;
  /** How far across to either side nothing of a street's own stands, where that is more than half the ground it takes: a gate's posts are at the street's edges, and the houses begin right behind them. */
  street?: number;
}

const deg = (d: number) => (d * Math.PI) / 180;

/** [name, x, z, turn in degrees, half across, half deep, why it is not at the plan's spot]. */
const STANDING: Array<[string, number, number, number, number, number, string?]> = [
  ['old_pine', 26, 166, -90, 8, 9],
  ['stage_temple', -1775, 1030, 110, 16, 18],
  ['gold_pavilion', -634, -1508, 75, 32, 25, 'its pond would lie under the great ring and Bowyers\' Street: it is on the outer side of the ring now'],
  ['waterfall', -1568, -748, 7, 46, 14, 'to where the cliff meets the head of the river'],
  // (Left of the water for whoever comes up the falls road, with sky between them. It stood right before the water once.)
  ['fall_pagoda', -1553, -647, 0, 6, 6],
  ['red_bridge', -1148, 257, 0, 3, 14, 'the spot is on the valley ring, whose own bridge is red too'],
  ['hairpins', -228, 1367, 0, 7, 5, 'the spot is on the road'],
  ['rice_steps', -1545, -130, 0, 6, 5],
  ['tea_hills', -1226, -132, 0, 52, 66, 'into the middle of the square the dike road goes round'],
  ['white_castle', 0, -1080, 0, 98, 98],
  ['pagoda', 236, -1522, -23, 20, 20, 'the spot is on Temple Street'],
  // In the middle of the festival ground: the poles and the stalls round it are the district's own (districts/temples.ts).
  ['festival', -275, -1475, 33, 4, 4],
  ['bell_tower', -375, -736, 0, 5, 5],
  // The yard before it: a gap in the north side of Cloth Street, so that whoever goes along there has it over him all at once.
  ['bell_court', -375, -723.5, 0, 6, 5.5],
  ['spring_field', -935, -1129, 0, 15, 8],
  ['monkey_pool', -1330, -1215, 40, 9, 9],
  ['cherry_hill', 622, -1457, 200, 5, 4, 'the spot is on the cherry climb'],
  ['sea_gate', 1165, 380, -24, 44, 16],
  ['pine_islands', 1290, -1420, 0, 150, 110],
  ['rope_rocks', 1568, 905, -107, 47, 22],
  ['dunes', 985, 1478, 35, 4, 9],
  ['boat_houses', 800, 560, 90, 130, 16],
  // The harbour's light, at the end of Anchor Street and at the head of the long bridge.
  ['harbour_light', 972, -1022, -78, 3.6, 3.6],
  // Traders moored along the quay, clear of the long bridge: their masts say from inside the quarter where the water is.
  ['harbour_ship', 990, -1172, 0, 4, 12],
  ['harbour_ship', 986.5, -1108, 180, 4, 12],
  ['harbour_ship', 991, -1026, 0, 4, 12],
  ['harbour_ship', 997, -936, 180, 4, 12],
  ['harbour_ship', 997.5, -894, 180, 4, 12],
  ['harbour_ship', 997, -830, 0, 4, 12],
  ['harbour_ship', 996.5, -762, 180, 4, 12],
  // The quay's edge, in lengths, on either side of the long bridge.
  ['quay_edge', 978, -1165, 0, 5, 45],
  ['quay_edge', 978, -1079, 0, 5, 41],
  ['quay_edge', 981, -1012, 0, 4, 26],
  ['quay_edge', 985, -919, 0, 4, 45],
  ['quay_edge', 987, -834, 0, 4, 40],
  ['quay_edge', 986, -751, 0, 4, 43],
  // The ends of the long streets (landmarksStreets.ts): a ship on the stocks before Long Street, the shears that lift the masts
  // before Paper Street, the dyers' tower behind the last house of Cloth Street, on the canal's bank.
  ['ship_stocks', 917, -637, -62, 11, 23],
  ['mast_shears', 899, -577, 90, 5.6, 1.6],
  // (The kites hang over the middle of the street; their strings go down behind the houses on its south side.)
  ['kites', -392, -565, 90, 0.5, 0.5],
  // (Two of the four hang over Long Street, in the middle of its two long brown stretches.)
  ['kites', -215, -638, 90, 0.5, 0.5],
  ['kites', 292, -565, 90, 0.5, 0.5],
  ['kites', 652, -609, 90, 0.5, 0.5],
  ['dyers_tower', 458, -713, 90, 2.4, 2.4],
  // The end of the cliff shrine road: a hall at the foot of the rock that the court goes round, and a small one on the top of it.
  ['cliff_shrine', -2326, 1608, 90, 7, 5],
  ['cliff_top', -2350, 1610, 90, 6, 6],
  // The city's own wall, on from the towers of its gate to the first houses of the streets on either side.
  ['city_wall', -64, -545, 0, 24, 1.5],
  ['city_wall', 64, -545, 0, 24, 1.5],
  // Between Outer moat street and the water, at the end of the avenue, nothing is built: there the castle is seen.
  ['moat_front', 5, -765, 0, 52, 5.5],
  ['wall_tower', -76, -834.5, -17, 7, 6.5],
  ['wall_tower', 50, -828, 11, 7, 6.5],
  // Four gaps in the row on the water's side of Outer moat street, and across the water from each a tower to look at.
  ['moat_view', -292.3, -1210, -114, 40, 6],
  ['wall_tower', -222.6, -1208.5, -120, 7, 6.5],
  ['moat_view', 300.7, -970.6, 70, 40, 6],
  ['wall_tower', 227, -959.3, 62, 7, 6.5],
  ['moat_view', 224.3, -851.8, 44.5, 26, 6],
  ['wall_tower', 152.5, -873.7, 36.5, 7, 6.5],
  ['moat_view', 266.6, -1257, 123.6, 26, 6],
  ['wall_tower', 231, -1190.6, 115.6, 7, 6.5],
  // Rice Street ends on the water, as Comb Street does on the other side of the avenue, and a tower of the castle's wall stands straight across it.
  ['moat_view', -224.3, -851.8, -44.5, 26, 6],
  ['wall_tower', -205, -925, -53, 7, 6.5],
  // At the end of the diagonal the row on Long Street's south side is open: one drives at the shears, the ship on the stocks and the sea, and straight on over the open ground to the ring.
  ['yard_view', 817.5, -611.5, 0, 14, 6],
  // Where Ink Lane, Needle Street and the diagonal cross (landmarksReached.ts): a pine in the middle of the three, nearly nine metres from the middle of each.
  ['ink_pine', 333.8, -958.8, 0, 2, 2],
  // The four corners of Fan Island, without the houses on their outer side.
  ['sea_view', 1112.5, -1045, 42, 25, 6],
  ['sea_view', 1260, -1065, -40, 25, 6],
  ['sea_view', 1283, -896, -130, 25, 6],
  ['sea_view', 1117.5, -906.5, 128, 25, 6],
  ['fishers', 80, -393, 0, 9, 7],
  // At the ends of the post town's streets and roads (landmarksPost.ts): the wards' watch towers on the roofs of houses that
  // stand there anyway, the mill in the middle of the river road, the barges under its bank, and two that stand by the sea.
  ['roof_watch', 452, -218.2, 0, 2, 2],
  ['roof_watch', -452, -213.6, 0, 2, 2],
  ['roof_watch', 12.3, -23.4, 0, 2, 2],
  ['river_mill', 371, -365, 0, 7, 6],
  ['river_boats', 280, -406, 0, 32, 5],
  ['river_boats', -110, -405, 0, 28, 5],
  ['river_boats', -335, -410, 0, 34, 5],
  ['river_boats', 520, -404, 0, 30, 5],
  ['shore_lantern', 938, -213, -70, 4, 4],
  // Its other end answers it: the same lantern across the valley ring, in the line of the road's last straight.
  ['shore_lantern', -1085, -211.5, 112, 4, 4],
  ['fish_watch', 949, 50, 0, 4, 4],
  // The light on the headland: at the end of the straight for whoever comes from the south, and over the bend for whoever goes there.
  ['shore_lantern', 1343, 1062, -60, 8, 8],
  // The samurai quarter (landmarksSamurai.ts): what is seen over the walls ahead in Spear Street and in Saddle Street, and two gates with their barracks.
  ['spear_stand', -465, -827, 90, 4.6, 1.4],
  ['fire_tower', -467.5, -1319.5, 0, 2.5, 2.5],
  ['barrack_gate', -554.49, -824.58, 180, 12.3, 4.6],
  ['barrack_gate', -505, -960.36, 0, 12.3, 4.6],
  ['riding_ground', -155, -925, -45, 45, 6.6],
  ['riding_stand', -166.3, -913.7, 135, 15.5, 3.2],
  // Hiding places that are beside a road, or far from any.
  ['hide_grove', -601, -205, 25, 6, 6],
  ['hide_cave', 1400, 960, -118, 11, 12],
  ['hide_ice_house', -1000, -1270, 60, 6, 11],
  ['hide_cedars', -952, 722, 0, 6, 9],
  ['hide_boat_house', 772, 600, 90, 6, 10],
  ['hide_storehouse', 967, -830, 0, 6, 11],
  ['hide_lava', -2588, -1782, 70, 19, 12],
  // The moor's cairns, one, two and three together, on the far side of the road from the white mountain.
  ['cairns', -998, -2181, 0, 2.5, 2.5],
  ['cairns', -846, -2147, -18, 5, 3.5],
  ['cairns', -697, -2091, -14, 7, 5],
  // Across the road from the ice cutters' hut, down the bank and out on the lake: its front is toward the water.
  ['ice_jetty', -2090, -928, 180, 7, 17],
  // The coast (landmarksCoast.ts): five times a hundred metres of what stands in the bay beside the causeway; the gaps in Boat
  // House Lane, each as wide as two houses, their front to the sea; the salt makers' yard; and the marks on the sand.
  ['bay_stakes', 1102, 750, 0, 30, 54],
  ['bay_stakes', 1101, 650, 0, 30, 54],
  ['bay_stakes', 1088, 550, 13, 30, 54],
  ['bay_stakes', 1061, 450, 17, 30, 54],
  ['bay_stakes', 1024, 350, 20, 30, 54],
  ['boat_slip', 826.8, 349.9, 45, 5.4, 11],
  ['boat_slip', 758.8, 465.8, 74, 5.4, 11],
  ['boat_slip', 742.2, 572.8, 99, 5.4, 11],
  ['boat_slip', 774.9, 684, 128, 5.4, 11],
  ['boat_slip', 884.1, 784.9, 159, 5.4, 11],
  ['salt_yard', 962, 114.6, 180, 9.5, 5.4],
  ['sand_ribs', 1148.6, 1282.5, -33, 3, 5, 'the way over the sand runs through 1143, 1279 itself: a mark is something to go round, so it stands six metres beside it'],
  ['sand_pine', 1040, 1420, 0, 3, 3],
  ['sand_cloth', 899.2, 1474.4, 0, 2, 2, 'the way over the sand runs through 901, 1481 itself'],
  // And one pair on the east highway, where it goes between the pines: over them stand the only broad crowns of that road.
  ['mile_mound', 700, 65.5, 180, 6, 6],
  ['mile_mound', 700, 34.5, 0, 6, 6],
  // The hills: a mound with a tree on either side of the west highway, by which travellers count how far they have come.
  ['mile_mound', -930.5, 85, 180, 6, 6],
  ['mile_mound', -930.5, 55, 0, 6, 6],
  // The long roads of the north (landmarksMountain.ts): the fire beyond the bend at the end of the straight under the cliffs, seen
  // from the straight's other end; and the cutting through the snow, which follows the road's own line and not this place.
  ['cliff_fire', 850, -2266, 0, 14, 10],
  ['snow_cutting', -2077, -2238, 0, 6, 6],
  // Down from the lake, in the longest wood of the ring: a wall of bare rock where the right bank is cut.
  ['rock_wall', -1530, -880, 0, 58, 5],
];

/**
 * Sights that are built round a house of the plan, which stays there with its door, or over the roofs, or in the mouth of a crossing
 * where no house is: they take no ground from the houses. (A row of houses is laid out from its end, so that one post at
 * a corner would move every door of the street.)
 */
export const ROUND_A_HOUSE = new Set(['barrack_gate', 'ward_gate', 'kites', 'roof_watch']);
/** Gaps in a row that is there already: the houses are laid as if there were none, and those that stand in it are taken away again. So every other house keeps its place, and its door. */
export const CLEARED = new Set(['moat_view', 'bell_court', 'yard_view', 'ink_pine', 'sea_view']);

/** Gates and roofs that stand over a road, with the car going through: [name, road, near this place, half across, half deep]. */
const OVER: Array<[string, string, number, number, number, number]> = [
  ['red_gate', 'The old main street', 12, 289, 11, 2],
  // (With the open ground before it: its walls and towers are seen from the ring road, and no house stands against them.)
  ['checkpoint', 'The great avenue', 0, -545, 39, 14],
  ['town_gate', 'The old main street', 0, 110, 4.5, 1],
  ['castle_gate', 'The south gate', -22, -819, 11, 4.5],
  ['castle_gate', 'The west gate', -261, -1102, 11, 4.5],
  ['castle_gate', 'The north gate', 22, -1341, 11, 4.5],
  ['castle_gate', 'The east gate', 261, -1058, 11, 4.5],
  ['shrine_gate_south', 'The gate road', -1470, 556, 7, 1.5],
  ['shrine_gate_north', 'The gate road', -1460, 1138, 7, 1.5],
  ['cliff_gate', 'The cliff shrine road', -2292, 1600, 7, 1.5],
  // (Where a ward of the city ends, beside a crossing: no house loses its place by it.)
  ['ward_gate', 'Paper Street', -209.3, -580, 5.2, 0.6],
  ['ward_gate', 'Paper Street', 209.3, -580, 5.2, 0.6],
  ['ward_gate', 'Paper Street', 648.6, -580, 5.2, 0.6],
  ['ward_gate', 'Cloth Street', -331, -712, 5.2, 0.6],
  ['ward_gate', 'Cloth Street', 220.8, -712, 5.2, 0.6],
  ['island_gate', 'The long bridge', 1091, -975, 12, 2.6],
  // The long wood in the south of the valley ring (landmarksPost.ts).
  ['wisteria', 'The valley ring', -436, 1309, 11, 31],
  ['lantern_row', 'The valley ring', 560, 1351, 11, 46],
  // One old cedar in the very middle of the ring, where the dark wood behind the last bridge opens: a side has to be chosen, with six metres on either.
  ['ring_cedar', 'The valley ring', -954, 1100, 5, 8],
  ['hide_barn', 'Through the open barns', -1440, -300, 6, 9],
  ['hide_boat_shed', 'Down the river bed', 95, -425, 6, 7],
  ['hide_garden', 'Through the castle garden', -175, -1255, 5, 8],
  // (The plan's spot, at z -880, is where the diagonal crosses the canal.)
  ['hide_canal', 'Along the canal', 454, -960, 4.4, 9],
  // Two old cedars where the wood ends and the moor begins, and the slide on which the woodcutters' trunks go over the road.
  ['rope_cedars', 'The white mountain road', -1260, -1829, 14, 8],
  // Where the moor ends and the long wood before the snow begins: a gate over the road, seen from out on the moor, and from the wood's other end the door into the light.
  ['snow_gate', 'The white mountain road', -1457, -2138, 16, 4],
  // Over the deep cut on the way down to the springs.
  ['water_bridge', 'The white mountain road', -1300, -962, 14, 3.5],
  // The outer gate of the temple on its stilts, at the lower end of the shrine touge.
  ['mountain_gate', 'The shrine touge', -1191, 970, 14, 4],
  ['log_slide', 'The cliff road', 518, -2255, 11, 5],
];

/**
 * What stands over the city's streets (landmarksWards.ts): [name, road, near this place, half the way across from post to post].
 * The ward gates of the three long streets, where they come to Horse Street, to the great avenue and to the boulevard; and
 * the signs of the trades at the mouths of the streets that are named after one, just inside, so that the row of houses frames them.
 */
const WARDS: Array<[string, string, number, number, number]> = [
  ...([[-421, 'drum_gate'], [-33, 'street_gate'], [33, 'street_gate'], [404, 'drum_gate']] as const).map(([x, name]): [string, string, number, number, number] => [name, 'Long Street', x, -640, 6.9]),
  ...([-421, -68, 68, 404]).map((x): [string, string, number, number, number] => ['cloth_gate', 'Cloth Street', x, -712, 4.4]),
  ...([-421, -56, 56, 404]).map((x): [string, string, number, number, number] => ['lantern_gate', 'Paper Street', x, -580, 4.4]),
  ['sign_salt', 'Salt Lane', 234, -830, 4.4],
  ['sign_salt', 'Salt Lane', 407, -830, 4.4],
  ['sign_ink', 'Ink Lane', 313, -950, 4.4],
  ['sign_ink', 'Ink Lane', 408, -950, 4.4],
  ['sign_silk', 'Silk Lane', 341, -1080, 4.4],
  ['sign_silk', 'Silk Lane', 428, -1080, 4.4],
  ['sign_lacquer', 'Lacquer Lane', 319, -1200, 4.4],
  ['sign_lacquer', 'Lacquer Lane', 456, -1200, 4.4],
  ['sign_miso', 'Miso Street', -108, -548, 4.4],
  ['sign_miso', 'Miso Street', -108, -690, 4.4],
  ['sign_rice', 'Rice Street', -215, -551, 4.4],
  ['sign_rice', 'Rice Street', -215, -690, 4.4],
  ['sign_cooper', 'Cooper Street', -325, -547, 4.4],
  ['sign_cooper', 'Cooper Street', -325, -690, 4.4],
  ['sign_fan', 'Fan Street', 108, -531, 4.4],
  ['sign_fan', 'Fan Street', 108, -690, 4.4],
  ['sign_comb', 'Comb Street', 215, -524, 4.4],
  ['sign_comb', 'Comb Street', 215, -690, 4.4],
  ['sign_needle', 'Needle Street', 325, -529, 4.4],
  ['sign_needle', 'Needle Street', 325, -690, 4.4],
  // (Half way down its long north end: landmarksReached.ts.)
  ['needle_eye', 'Needle Street', 325, -886, 4.5],
  ['sign_lantern', 'Lantern Street', -325, -328, 3.9],
  ['sign_lantern', 'Lantern Street', -325, -31, 3.9],
  ['sign_weaver', 'Weaver Street', -210, -328, 3.9],
  ['sign_weaver', 'Weaver Street', -210, -31, 3.9],
  ['sign_dyer', 'Dyer Street', 210, -328, 3.9],
  ['sign_dyer', 'Dyer Street', 210, -31, 3.9],
  ['sign_potter', 'Potter Street', 325, -328, 3.9],
  ['sign_potter', 'Potter Street', 325, -31, 3.9],
];

export const alongRoad = (dx: number, dz: number): number => Math.atan2(dx, dz);

/** The place on a road that is nearest to a spot. */
function onRoad(land: ValleyLand, name: string, x: number, z: number) {
  const at = land.roadAt(x, z, 40, (road) => road.name === name);
  if (!at) throw new Error(`${name} is not near ${x}, ${z}`);
  const { road, i, t } = at;
  return { x: road.x[i] + (road.x[i + 1] - road.x[i]) * t, z: road.z[i] + (road.z[i + 1] - road.z[i]) * t, y: at.y, turn: alongRoad(at.dx, at.dz), at };
}

/** How far a place is beyond the edge of the nearest road (less than 0 on it), but for roads this one says no to. */
export function offRoad(land: ValleyLand, x: number, z: number, only?: (road: ValleyRoad) => boolean): number {
  const at = land.roadAt(x, z, 40, only);
  return at ? at.far - at.road.width / 2 : 40;
}

export interface Lookout extends Site {
  title: string;
  to: Spot;
}
/**
 * The six lookouts, where the map has them (VIEWS in map/valley.ts): each beside its road (but one, which stands across the grass from it), on the side of what is looked at, where the ground is level enough to stop on
 * and nothing stands in the way of the view.
 */
export function lookoutSites(land: ValleyLand): Lookout[] {
  return VIEWS.map((view) => {
    const { x, z } = view;
    return { name: `lookout ${view.title}`, title: view.title, to: view.to, x, y: land.height(x, z), z, turn: alongRoad(view.to.x - x, view.to.z - z), halfW: 10, halfD: 10 };
  });
}

export interface Mouth extends Site {
  road: ValleyRoad;
}
/** Both ends of every short cut, just clear of the road it leaves; its front looks back at that road. */
export function mouthSites(land: ValleyLand): Mouth[] {
  const out: Mouth[] = [];
  for (const road of land.roads) {
    if (road.kind !== 'cut') continue;
    const n = road.x.length;
    for (const way of [1, -1]) {
      let i = way > 0 ? 0 : n - 1;
      while (i > 0 - (way > 0 ? 1 : 0) && i < n - 1 + (way > 0 ? 0 : 1) && offRoad(land, road.x[i], road.z[i], (other) => other !== road) < 2.5) i += way;
      const j = i + way;
      if (i < 0 || j < 0 || i >= n || j >= n) continue;
      out.push({ name: `mouth ${road.name}`, road, x: road.x[i], y: road.y[i], z: road.z[i], turn: alongRoad(road.x[i] - road.x[j], road.z[i] - road.z[j]), halfW: road.width / 2 + 3, halfD: 2 });
    }
  }
  return out;
}

/** Where the red gates over the gate road stand: one every few steps, with a gap now and then to see out of. */
export function gateSites(land: ValleyLand): Array<{ x: number; y: number; z: number; turn: number }> {
  const road = land.roads.find((r) => r.name === 'The gate road')!;
  const EVERY = 5.2;
  const out: Array<{ x: number; y: number; z: number; turn: number }> = [];
  /**
   * None so near to where the road begins and ends, metres: one turns in there from the pass, and the first small gate stood where the
   * tail still swings out. The tall gate at either end is wide enough for that, and stands before the others now like a porch.
   */
  const TURNED_IN = 38;
  let whole = 0;
  for (let i = 1; i < road.x.length; i++) whole += Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]);
  let along = 0;
  let next = 22;
  for (let i = 0; i + 1 < road.x.length; i++) {
    const [dx, dz] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(dx, dz);
    for (; next < along + long; next += EVERY) {
      const t = (next - along) / long;
      const [x, z] = [road.x[i] + dx * t, road.z[i] + dz * t];
      // (Four runs of gates, and the woods between them.)
      if (next < TURNED_IN || next > whole - TURNED_IN || next % 146 > 122 || offRoad(land, x, z, (other) => other !== road) < 6) continue;
      out.push({ x, y: road.y[i] + (road.y[i + 1] - road.y[i]) * t, z, turn: alongRoad(dx / long, dz / long) });
    }
    along += long;
  }
  return out;
}

/** The lanterns over the canal: one every 25 m on its east bank, which the short cut runs along; none where a street crosses it or its hiding place stands. */
function canalLamps(land: ValleyLand): Site[] {
  const canal = land.rivers[2];
  const hide = OVER.find(([name]) => name === 'hide_canal')!;
  const out: Site[] = [];
  let next = 0;
  for (let i = 0, along = 0; i + 1 < canal.x.length; i++) {
    const [dx, dz] = [canal.x[i + 1] - canal.x[i], canal.z[i + 1] - canal.z[i]];
    const long = Math.hypot(dx, dz) || 1;
    for (; next < along + long; next += 25) {
      const t = (next - along) / long;
      const off = canal.width / 2 + 0.8;
      const [x, z] = [canal.x[i] + dx * t - (dz / long) * off, canal.z[i] + dz * t + (dx / long) * off];
      if (z > -640 || z < -1150 || Math.abs(z - hide[3]) < 13 || offRoad(land, x, z) < 1.6) continue;
      out.push({ name: 'canal_lamp', x, y: canal.level[i], z, turn: alongRoad(dz / long, -dx / long), halfW: 0.5, halfD: 0.5 });
    }
    along += long;
  }
  return out;
}

/** The two old cedars: how far their trunks stand from the road's middle, and how thick they are. The trees on those trunks are the woods' own (woodsPlan.ts), so that they carry snow as the others do: how much wider and higher than a common cedar, and how far up they begin. */
export const CEDARS = { off: 11.6, thick: 1.75, wide: 1.62, high: 2.3, lift: 2.4 } as const;
/** Where the south of the valley ring runs between maples as old as the road, that meet over it: metres along it, how far apart they stand on each side, how far past its edge, and how much larger than others. */
export const VAULT = { road: 'The valley ring', from: 2424, to: 2736, every: 13, past: 3.8, wide: 2.6, high: 1.95 } as const;
/** The cutting through the snow, along the white mountain road, metres: where it begins and ends, how far it takes to be as high as it gets, and how high that is. */
export const CUTTING = { road: 'The white mountain road', from: 1692, to: 1856, rise: 34, high: 5.6 } as const;

/** The rock beside the same road further on: along which metres, and how far its face is from the road's middle. */
export const ROCK_WALL = { road: 'The white mountain road', from: 4322, to: 4436, off: 9.6 } as const;

/** Everything that stands somewhere, but the bridges and the tunnel of gates. */
/** How high the mile mounds are, metres: the old trees on them are the woods' own (woodsPlan.ts). */
export const MOUND = 3.2;
export function landmarkSites(land: ValleyLand): Site[] {
  return [
    ...STANDING.map(([name, x, z, turn, halfW, halfD, moved]): Site => ({ name, x, y: land.height(x, z), z, turn: deg(turn), halfW, halfD, moved })),
    ...OVER.map(([name, road, nx, nz, halfW, halfD]): Site => {
      const { x, y, z, turn } = onRoad(land, road, nx, nz);
      return { name, x, y, z, turn, halfW, halfD };
    }),
    // (The ground they take is a step narrower than the street: no house gives way to one.)
    ...WARDS.map(([name, road, nx, nz, half]): Site => {
      const { x, y, z, turn } = onRoad(land, road, nx, nz);
      return { name, x, y, z, turn, halfW: half - 1.4, halfD: 1.2, street: half + 0.4 };
    }),
    ...canalLamps(land),
    ...lookoutSites(land),
    ...mouthSites(land),
  ];
}
