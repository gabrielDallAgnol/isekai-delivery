import { winding } from '../town/line';
import { townRoads } from '../town/streets';
import { arc, bend, meets, type Bent, type Corner, type Spot } from './roads';

export type { Spot };

/**
 * The whole of Meguri Valley, as it is meant to be: four and a half kilometres a side, in the world's own metres (north is -z,
 * and the town's crossing is near 0, 0). THIS FILE IS THE PLAN, and nothing in the game uses it yet: pictures of the map
 * are drawn from it (paint.ts, draw.ts, sights.ts), and the wider world is to be built from it later.
 *
 * What can be driven today is the town and the road from the pass, and that part is not written here: the map draws
 * it from the world as it was really laid out (TownPlan). The roads below begin where the town's own roads end.
 *
 * The places are in the likeness of well-known sights of Japan, with their distances rebuilt for driving and names of
 * their own. `after` says which sight, for whoever draws it or builds it.
 */
/** The square of the map. */
export const VALLEY = { x0: -2800, x1: 1700, z0: -2500, z1: 2000, size: 4500 } as const;

export type DistrictName = 'town' | 'castle' | 'springs' | 'terraces' | 'shrine' | 'cove';

export interface District {
  name: DistrictName;
  title: string;
  /** What it is, in two or three words. */
  kind: string;
  /** Whether any of it can be driven yet. */
  open: boolean;
  /** Where its name is written, and the points its ground lies round: every place on land is of the district whose point is nearest. */
  label: Spot;
  hearts: Spot[];
  tint: string;
  /** What driving there is to be like. */
  says: string;
}

export const DISTRICTS: District[] = [
  { name: 'castle', title: 'Akeboshi', kind: 'The great city', open: false, label: { x: 0, z: -862 }, hearts: [{ x: 0, z: -1080 }, { x: -450, z: -1080 }, { x: -450, z: -650 }, { x: 0, z: -620 }, { x: 500, z: -620 }, { x: 700, z: -1000 }, { x: 0, z: -1500 }, { x: 600, z: -1480 }, { x: -450, z: -1500 }, { x: 1150, z: -1000 }], tint: '#e0b9a0', says: 'Thirty kilometres of streets inside a fast ring: moats, a harbour, long avenues, tight gates.' },
  { name: 'town', title: 'Kurumadome', kind: 'The post town', open: true, label: { x: 0, z: -205 }, hearts: [{ x: 0, z: 0 }, { x: 0, z: 420 }, { x: 0, z: -300 }, { x: 500, z: 250 }, { x: 420, z: -200 }, { x: -500, z: 250 }, { x: 60, z: 900 }, { x: -600, z: 800 }, { x: 500, z: 900 }], tint: '#d9c98c', says: 'The last stop before the city bridge: tight lanes, and the road down from the pass. Everything starts here.' },
  { name: 'springs', title: 'Yukikakushi', kind: 'The hot springs', open: false, label: { x: -2330, z: -700 }, hearts: [{ x: -950, z: -1150 }, { x: -1900, z: -1560 }, { x: -1900, z: -2150 }, { x: -2450, z: -1500 }, { x: -1300, z: -2100 }, { x: -1900, z: -950 }, { x: -600, z: -2150 }, { x: 200, z: -2200 }, { x: 850, z: -2150 }, { x: -850, z: -1500 }], tint: '#cdd6d8', says: 'Right round the white mountain: five fast kilometres, a lake below it, and hairpins up to the clouds.' },
  { name: 'terraces', title: 'Hotarudana', kind: 'The terraces', open: false, label: { x: -2140, z: -90 }, hearts: [{ x: -1330, z: -250 }, { x: -1030, z: -250 }, { x: -1650, z: -600 }, { x: -1050, z: -80 }, { x: -2150, z: -250 }, { x: -1100, z: -600 }, { x: -1700, z: 50 }], tint: '#c3d08e', says: 'One wide sweep round the hill, and square corners on the dikes between the fields.' },
  { name: 'shrine', title: 'Wadachi', kind: 'The shrine mountain', open: false, label: { x: -1480, z: 1330 }, hearts: [{ x: -1430, z: 730 }, { x: -1050, z: 690 }, { x: -800, z: 1450 }, { x: -1400, z: 420 }, { x: -2100, z: 900 }, { x: -1500, z: 1500 }, { x: -2300, z: 300 }], tint: '#a9c09a', says: 'The mountain road: three kilometres of bends, no two the same.' },
  { name: 'cove', title: 'Shiomori', kind: 'The fishing cove', open: false, label: { x: 740, z: 560 }, hearts: [{ x: 1000, z: 80 }, { x: 1200, z: 700 }, { x: 1000, z: 1250 }, { x: 950, z: -250 }, { x: 700, z: 1650 }], tint: '#e3d3a4', says: 'The coast road: long open bends, spray at high tide, and sand to finish on.' },
];

/** The quarters of the city, written small. */
export const QUARTERS: Array<Spot & { title: string }> = [
  { title: 'Samurai quarter', x: -490, z: -1010 },
  { title: 'Temple quarter', x: 120, z: -1585 },
  { title: 'Merchants\' quarter', x: -330, z: -572 },
  { title: 'Harbour quarter', x: 690, z: -905 },
  { title: 'Fan Island', x: 1190, z: -1108 },
];

export type PlaceName =
  | 'red_gate' | 'old_pine' | 'checkpoint' | 'thousand_gates' | 'stage_temple' | 'red_bridge' | 'gold_pavilion' | 'waterfall' | 'hairpins'
  | 'thatch_village' | 'rice_steps' | 'tea_hills' | 'vine_bridge' | 'bamboo' | 'white_castle' | 'arch_bridge' | 'pagoda' | 'bell_tower'
  | 'snow_mountain' | 'spring_field' | 'monkey_pool' | 'cherry_hill' | 'sea_gate' | 'boat_houses' | 'pine_islands' | 'rope_rocks' | 'dunes';

export interface Sight extends Spot {
  name: PlaceName;
  title: string;
  /** The real sight it is in the likeness of. */
  after: string;
  district: DistrictName;
  /** What it is for, in the driving. */
  says: string;
  /** How wide its picture is on the map, metres, before the map's own limits on that. */
  wide: number;
  /** It stands in the world today, and the map takes its place from there. */
  built?: boolean;
}

/** In the order they stand on their three sheets of drawings, nine to a sheet. */
export const SIGHTS: Sight[] = [
  // ---- Sheet 1.
  { name: 'red_gate', title: 'The red gate', after: 'the great shrine gates over mountain roads', district: 'town', x: 12, z: 289, wide: 110, built: true, says: 'Home is on the other side of it.' },
  { name: 'old_pine', title: 'The old pine shrine', after: 'the roadside shrines of the old highways', district: 'town', x: 22, z: 164, wide: 100, built: true, says: 'Stone steps and a pine taller than any roof: the first sign of the town.' },
  { name: 'checkpoint', title: 'The city gate', after: 'Hakone checkpoint, Kanagawa', district: 'town', x: 0, z: -545, wide: 110, says: 'Black gates at the end of the bridge. They want papers, and they shut at dusk.' },
  { name: 'thousand_gates', title: 'The thousand gates', after: 'Fushimi Inari, Kyoto', district: 'shrine', x: -1490, z: 650, wide: 150, says: 'A tunnel of red gates up the mountain, just wider than the car.' },
  { name: 'stage_temple', title: 'The temple on stilts', after: 'Kiyomizu-dera, Kyoto', district: 'shrine', x: -1775, z: 1030, wide: 170, says: 'A wooden stage over the maples. Deliveries go up by the back road.' },
  { name: 'red_bridge', title: 'The red bridge', after: 'Shinkyo bridge, Nikko', district: 'shrine', x: -1178, z: 262, wide: 120, says: 'One car wide, and it is polite to wait.' },
  { name: 'gold_pavilion', title: 'The gold pavilion', after: 'Kinkaku-ji, Kyoto', district: 'castle', x: -560, z: -1520, wide: 110, says: 'A retired lord lives by the pond and is particular about noise.' },
  { name: 'waterfall', title: 'The long fall', after: 'Nachi Falls and its pagoda, Wakayama', district: 'terraces', x: -1580, z: -735, wide: 210, says: 'The river begins here. There is a dry road behind the water.' },
  { name: 'hairpins', title: 'The maple hairpins', after: 'Irohazaka, Nikko', district: 'shrine', x: -240, z: 1395, wide: 120, says: 'Six bends stacked up the hill, red in autumn. The place to race.' },
  // ---- Sheet 2.
  { name: 'thatch_village', title: 'The steep-roof hamlet', after: 'Shirakawa-go, Gifu', district: 'terraces', x: -1290, z: -395, wide: 150, says: 'Great thatched farmhouses, and barns with both ends open.' },
  { name: 'rice_steps', title: 'The thousand steps', after: 'Shiroyone Senmaida, Ishikawa', district: 'terraces', x: -1545, z: -130, wide: 180, says: 'Rice in steps down the hill, a dike road along each one.' },
  { name: 'tea_hills', title: 'The tea hills', after: 'the tea fields of Uji, Kyoto', district: 'terraces', x: -1205, z: -120, wide: 130, says: 'Clipped green rows, and a road that rolls over them.' },
  { name: 'vine_bridge', title: 'The vine bridge', after: 'the Iya Valley vine bridge, Tokushima', district: 'terraces', x: -1060, z: -725, wide: 120, says: 'The short way over the gorge, for whoever trusts it.' },
  { name: 'bamboo', title: 'The bamboo road', after: 'the Arashiyama bamboo grove, Kyoto', district: 'terraces', x: -590, z: -150, wide: 150, says: 'Green and dark, and nobody can see in.' },
  { name: 'white_castle', title: 'The white castle', after: 'Himeji Castle, Hyogo', district: 'castle', x: 0, z: -1075, wide: 230, says: 'Seen from the whole city. Two moats, two rings to drive round them.' },
  { name: 'arch_bridge', title: 'The five arches', after: 'Kintai Bridge, Iwakuni', district: 'castle', x: 0, z: -420, wide: 150, says: 'Five wooden humps over the river, and five small jumps.' },
  { name: 'pagoda', title: 'The five roofs', after: 'the pagoda of To-ji, Kyoto', district: 'castle', x: 215, z: -1470, wide: 130, says: 'Always in sight: steer by it.' },
  { name: 'bell_tower', title: 'The bell tower', after: 'the Bell of Time, Kawagoe', district: 'castle', x: -375, z: -735, wide: 95, says: 'It rings when the gates are about to shut.' },
  // ---- Sheet 3.
  { name: 'snow_mountain', title: 'The white mountain', after: 'Mount Fuji', district: 'springs', x: -1945, z: -1600, wide: 900, says: 'It can be seen from everywhere in the valley, and driven right round.' },
  { name: 'spring_field', title: 'The steaming field', after: 'the Yubatake, Kusatsu', district: 'springs', x: -935, z: -1130, wide: 150, says: 'Hot water run through wooden channels, in the middle of a village of inns.' },
  { name: 'monkey_pool', title: 'The monkeys\' pool', after: 'Jigokudani, Nagano', district: 'springs', x: -1330, z: -1215, wide: 120, says: 'They bathe in the snow, and they steal from open cars.' },
  { name: 'cherry_hill', title: 'The cherry hill', after: 'Mount Yoshino, Nara', district: 'castle', x: 628, z: -1440, wide: 190, says: 'A whole hill of blossom with one road over the top.' },
  { name: 'sea_gate', title: 'The gate in the sea', after: 'Itsukushima, Miyajima', district: 'cove', x: 1165, z: 380, wide: 190, says: 'The road over the bay runs straight at it, and turns away at the last moment.' },
  { name: 'boat_houses', title: 'The boat houses', after: 'the funaya of Ine, Kyoto', district: 'cove', x: 800, z: 500, wide: 150, says: 'Houses with the sea for a ground floor. Fish leaves here at dawn.' },
  { name: 'pine_islands', title: 'The pine islands', after: 'Matsushima, Miyagi', district: 'castle', x: 1290, z: -1420, wide: 230, says: 'Best at sunrise, from the quay.' },
  { name: 'rope_rocks', title: 'The two rocks', after: 'Meoto Iwa, Mie', district: 'cove', x: 1568, z: 905, wide: 130, says: 'Tied together with a straw rope, for luck. The headland road goes past.' },
  { name: 'dunes', title: 'The dunes', after: 'the Tottori sand dunes', district: 'cove', x: 990, z: 1500, wide: 260, says: 'No road, no walls and no watch: just sand.' },
];

export type WayKind = 'highway' | 'road' | 'street' | 'cut';
export interface Way {
  name: string;
  kind: WayKind;
  /** The corners it goes round, each with its own radius or the road's (`bend`); `round` is a ring, whose first corner is not written twice. */
  through: Corner[];
  bend: number;
  round?: boolean;
  /** Metres. */
  width: number;
  /** Its first and last straight are carried on, or cut short, to where they meet one of these roads. */
  ends?: [string[] | null, string[] | null];
  /** A street of the city: houses stand along it. */
  city?: boolean;
  /** Some of it is a bridge over the sea. */
  bridge?: boolean;
  /** It goes over a river on the river's own bed: wherever it is in the water it is a ford, and no bridge. */
  wades?: boolean;
  /** It is there in the game today: its line as the town has it (town/streets.ts), and its corners are not used. */
  today?: Spot[];
}

const RING = 'The great ring';
const MOAT = 'Outer moat street';
const VALE = 'The valley ring';
const LONG = 'Long Street';
const MOUNT = 'The white mountain road';
const BOULEVARD = 'Willow Boulevard';
const PARK = 'Blossom Street';
/** The keep, which the city's rings go round. */
export const KEEP = { x: 0, z: -1080, inner: 150, outer: 330 };

/** A straight street through a place, going this way, from the first of these roads it meets to the first the other way. */
const straight = (name: string, x: number, z: number, dx: number, dz: number, stops: string[], more: Partial<Way> = {}): Way => ({ name, kind: 'street', width: 9, bend: 20, through: [[x - dx, z - dz], [x + dx, z + dz]], ends: [stops, stops], city: true, ...more });
/** A castle gate: in, sharp to one side, and in again, so that nobody ever rode straight at the keep. */
const gateway = (name: string, turn: number): Way => {
  const [c, s_] = [Math.round(Math.cos((turn * Math.PI) / 180)), Math.round(Math.sin((turn * Math.PI) / 180))];
  const at = (x: number, z: number): Corner => [KEEP.x + x * c - z * s_, KEEP.z + x * s_ + z * c];
  return { name, kind: 'street', width: 9, bend: 9, city: true, through: [at(-22, 300), at(-22, 245), at(26, 245), at(26, 190)], ends: [[MOAT], ['Inner moat street']] };
};
/** The harbour's streets lie square to the quay, which is not square to the castle's. */
const QUAY = { dx: 0.978, dz: -0.208 };

/** The roads to come. Every one of them meets another at both its ends, so nothing in the valley is a dead end. */
export const WAYS: Way[] = [
  // ---- The fast roads: one ring round the city, one round the valley, and the avenue between them.
  { name: RING, kind: 'highway', width: 18, bend: 200, round: true, through: [[-600, -515, 220], [-662, -800, 500], [-585, -1130, 500], [-665, -1420, 420], [-470, -1678, 250], [-120, -1605, 700], [180, -1690, 600], [660, -1630, 300], [800, -1330, 500], [922, -1080, 420], [868, -780, 400], [895, -540, 175], [560, -535, 700], [250, -498, 800], [-150, -532, 800]] },
  // (Past the fishing cove it leaves the shore and crosses the mouth of the bay.)
  { name: VALE, kind: 'highway', width: 16, bend: 300, bridge: true, through: [[-634, -800], [-1000, -560, 380], [-1080, -100, 900], [-1235, 400, 900], [-1120, 1000, 520], [-560, 1345, 700], [60, 1235, 900], [560, 1400, 700], [1040, 1190, 480], [1125, 620, 800], [930, 100, 700], [900, -330, 500], [862, -640]], ends: [[RING], [RING]] },
  { name: 'The great avenue', kind: 'highway', width: 18, bend: 200, city: true, through: [[0, -314], [0, -700]], ends: [null, [MOAT]] },
  { name: 'The west highway', kind: 'highway', width: 14, bend: 280, through: [[-270, -12], [-450, -12], [-680, 70], [-1100, 70]], ends: [null, [VALE]] },
  { name: 'The east highway', kind: 'highway', width: 14, bend: 280, through: [[270, -12], [450, -12], [620, 50], [920, 50]], ends: [null, [VALE]] },
  { name: 'The springs highway', kind: 'highway', width: 14, bend: 260, through: [[-640, -1010], [-730, -1010], [-800, -1080]], ends: [[RING], ['The springs ring']] },

  // ---- The city: rings round the keep, avenues straight across, and a net of streets.
  { name: MOAT, kind: 'road', width: 14, bend: KEEP.outer, round: true, city: true, through: arc(KEEP.x, KEEP.z, KEEP.outer, 0, 360) },
  { name: 'Inner moat street', kind: 'street', width: 10, bend: KEEP.inner, round: true, through: arc(KEEP.x, KEEP.z, KEEP.inner, 0, 360) },
  gateway('The south gate', 0), gateway('The west gate', 90), gateway('The north gate', 180), gateway('The east gate', 270),
  { name: LONG, kind: 'road', width: 14, bend: 900, city: true, through: [[-600, -658], [-260, -658], [160, -624], [800, -624]], ends: [[RING], [RING]] },
  { name: BOULEVARD, kind: 'road', width: 14, bend: 300, city: true, through: [[425, -560], [425, -1000], [505, -1330], [505, -1600]], ends: [[RING], [RING]] },
  straight(PARK, 640, -1300, QUAY.dx, QUAY.dz, [BOULEVARD, RING], { kind: 'road', width: 12 }),
  straight('The diagonal', 560, -800, 0.8, 0.6, [MOAT, LONG], { kind: 'road', width: 12 }),
  { name: 'Quay Street', kind: 'road', width: 12, bend: 40, city: true, through: [[850, -1200], [945, -1200], [952, -690], [840, -690]], ends: [[RING], [RING]] },
  // The merchants' quarter, south of the moat.
  straight('Cloth Street', -500, -712, 1, 0, [RING, BOULEVARD]),
  straight('Paper Street', 0, -580, 1, 0, [RING]),
  straight('Bowyers\' Street', -535, -590, 0, 1, [RING]),
  { name: 'Horse Street', kind: 'road', width: 12, bend: 420, city: true, through: [[-440, -590], [-440, -860], [-392, -1130], [-478, -1430], [-478, -1600]], ends: [[RING], [RING]] },
  ...[-325, -215, -108, 108, 215, 325].map((x, i) => straight(['Cooper Street', 'Rice Street', 'Miso Street', 'Fan Street', 'Comb Street', 'Needle Street'][i], x, -655, 0, 1, [RING, MOAT, 'Temple Street'])),
  // The samurai quarter, west: long walls, and streets that break step at a crossing.
  ...[-830, -1080, -1330].map((z, i): Way => ({ name: ['Spear Street', 'Bow Street', 'Saddle Street'][i], kind: 'street', width: 9, bend: 10, city: true, through: [[-600, z], [-480, z], [-480, z - 42], [-380, z - 42]], ends: [[RING], [MOAT, 'Temple Street']] })),
  straight('Archers\' Row', -500, -955, 1, 0, [RING, MOAT]),
  straight('Falcon Row', -500, -1210, 1, 0, [RING, MOAT]),
  // The temple quarter, north: one long bend, and ways up to it from the moat.
  { name: 'Temple Street', kind: 'road', width: 12, bend: 450, city: true, through: [[-431, -1190], ...arc(KEEP.x, KEEP.z, 450, 196, 318), [510, -1390]], ends: [['Horse Street'], [BOULEVARD]] },
  ...[222, 246, 270, 294, 314].map((a, i) => straight(['Bell Lane', 'Incense Lane', 'Stone Lantern Lane', 'Drum Lane', 'Moss Lane'][i], KEEP.x + Math.cos((a * Math.PI) / 180) * 390, KEEP.z + Math.sin((a * Math.PI) / 180) * 390, Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180), [MOAT, RING])),
  // Between the moat and the boulevard, and the harbour quarter beyond it.
  ...[-830, -950, -1080, -1200].map((z, i) => straight(['Salt Lane', 'Ink Lane', 'Silk Lane', 'Lacquer Lane'][i], 375, z, 1, 0, [MOAT, BOULEVARD])),
  ...[-745, -850, -955, -1060, -1165].map((z, i) => straight(['Rope Street', 'Sail Street', 'Anchor Street', 'Tea Ship Street', 'Net Street'][i], 660, z, QUAY.dx, QUAY.dz, [BOULEVARD, RING])),
  ...[515, 625, 735, 830].map((x, i) => straight(['Sake Street', 'Barrel Street', 'Crane Street', 'Pilot Street'][i], x, -900, 0.208, 0.978, [LONG, PARK, BOULEVARD, RING])),
  ...[215 + 330, 655, 765].map((x, i) => straight(['Eel Street', 'Reed Street', 'Ferry Street'][i], x, -600, 0, 1, [LONG, RING])),
  { name: 'The cherry climb', kind: 'street', width: 9, bend: 16, through: [[560, -1310], [560, -1370, 18], [700, -1390, 16], [695, -1436, 16], [562, -1428, 16], [562, -1480, 16], [652, -1500, 16], [640, -1548, 18], [585, -1552, 18], [590, -1620]], ends: [[PARK], [RING]] },
  { name: 'Fan Island street', kind: 'street', width: 9, bend: 34, round: true, city: true, bridge: true, through: [[1105, -1040], [1262, -1068], [1284, -882], [1118, -905]] },
  { name: 'The long bridge', kind: 'road', width: 12, bend: 60, bridge: true, through: [[1140, -975], [1000, -975]], ends: [['Fan Island street'], ['Quay Street']] },
  { name: 'The harbour bridge', kind: 'road', width: 12, bend: 200, bridge: true, through: [[1190, -890], [1190, -760], [1000, -590], [880, -590]], ends: [['Fan Island street'], [RING]] },

  // ---- The valley: long straights, wide bends, and here and there a corner to brake for.
  { name: 'The river road', kind: 'road', width: 10, bend: 320, through: [[-1040, -230], [-760, -345], [620, -345], [900, -230]], ends: [[VALE], [VALE]] },
  { name: 'The west fields road', kind: 'road', width: 10, bend: 220, through: [[-440, -12], [-440, 700], [-260, 1000], [-260, 1290]], ends: [['The west highway'], [VALE]] },
  { name: 'The terrace sweep', kind: 'road', width: 10, bend: 180, through: [[-1040, -380], [-1210, -380], [-1330, -470], [-1660, -470], [-1700, 130], [-1340, 130], [-1230, 60], [-1090, 60]], ends: [[VALE], [VALE]] },
  { name: 'The dike road', kind: 'street', width: 7, bend: 12, through: [[-1660, -230], [-1400, -230], [-1400, -30], [-1300, -30], [-1300, -230], [-1150, -230], [-1150, -50], [-1080, -50]], ends: [['The terrace sweep'], [VALE]] },
  { name: 'The falls road', kind: 'road', width: 9, bend: 80, through: [[-1480, -470], [-1480, -640], [-1440, -780], [-1440, -900]], ends: [['The terrace sweep'], [MOUNT]] },
  { name: 'The springs ring', kind: 'road', width: 10, bend: 110, round: true, through: [[-770, -1010], [-790, -1300], [-1050, -1330], [-1120, -1120], [-1000, -960]] },
  // Right round the white mountain: wide and fast by the lake and over the north side, broken ground on the west.
  { name: MOUNT, kind: 'road', width: 13, bend: 300, round: true, through: [[-1235, -1130, 280], [-1195, -1640, 700], [-1350, -2090, 430], [-1800, -2310, 600], [-2260, -2190, 330], [-2400, -1960, 90], [-2600, -1900, 60], [-2540, -1740, 45], [-2670, -1620, 55], [-2530, -1480, 70], [-2610, -1200, 220], [-2420, -940, 200], [-2230, -900, 500], [-1800, -903, 700], [-1560, -900, 400], [-1330, -870, 160]] },
  { name: 'The cloud road', kind: 'road', width: 9, bend: 22, through: [[-1210, -1600], [-1440, -1610], [-1450, -1552], [-1290, -1530], [-1285, -1476], [-1500, -1450, 26], [-1530, -1230, 90], [-1400, -1060, 120], [-1400, -880]], ends: [[MOUNT], [MOUNT]] },
  { name: 'The pilgrims\' way', kind: 'road', width: 9, bend: 60, through: [[-1100, -1190], [-1215, -1190]], ends: [['The springs ring'], [MOUNT]] },
  { name: 'The moor road', kind: 'road', width: 12, bend: 600, through: [[-1420, -2110], [-1000, -2200], [-560, -2010], [-60, -2170], [300, -1930], [330, -1640]], ends: [[MOUNT], [RING]] },
  { name: 'Steam Street', kind: 'street', width: 8, bend: 14, through: [[-800, -1190], [-930, -1190], [-930, -1150], [-1090, -1150]], ends: [['The springs ring'], ['The springs ring']] },
  { name: 'The shrine touge', kind: 'road', width: 10, bend: 40, through: [[-1220, 500], [-1330, 500, 70], [-1390, 600, 45], [-1510, 500, 50], [-1660, 500, 70], [-1720, 670, 60], [-1560, 730, 28], [-1560, 790, 24], [-1760, 810, 24], [-1760, 880, 26], [-1560, 890, 60], [-1520, 1020, 24], [-1660, 1040, 26], [-1630, 1160, 70], [-1380, 1160, 60], [-1380, 1010, 30], [-1290, 1010, 45], [-1090, 930]], ends: [[VALE], [VALE]] },
  { name: 'The gate road', kind: 'street', width: 7, bend: 160, through: [[-1470, 575], [-1470, 700], [-1440, 860], [-1460, 1000], [-1460, 1120]], ends: [['The shrine touge'], ['The shrine touge']] },
  { name: 'The maple hairpins', kind: 'road', width: 10, bend: 17, through: [[-330, 1260], [-345, 1350, 24], [-120, 1325, 20], [-95, 1385, 22], [-335, 1410, 22], [-330, 1462, 20], [-60, 1430, 26], [-40, 1505, 30], [-250, 1530, 24], [-170, 1595, 30], [240, 1550, 110], [240, 1280]], ends: [[VALE], [VALE]] },
  { name: 'The headland road', kind: 'road', width: 10, bend: 110, bridge: true, through: [[1090, 800], [1290, 775], [1430, 850], [1310, 1050], [1060, 1050]], ends: [[VALE], [VALE]] },
  { name: 'Fish Market Street', kind: 'street', width: 8, bend: 18, city: true, through: [[900, -85], [985, -85], [985, 175], [930, 175]], ends: [[VALE], [VALE]] },
  ...[-20, 105].map((z, i) => straight(['Squid Lane', 'Salt Pan Lane'][i], 960, z, 1, 0, [VALE, 'Fish Market Street'], { width: 7 })),

  { name: 'Boat House Lane', kind: 'street', width: 8, bend: 120, city: true, through: [[1000, 236], [870, 286], [765, 390], [722, 540], [742, 670], [850, 790], [1000, 836], [1090, 836]], ends: [[VALE], [VALE]] },

  // ---- What the painter of the map put in, and was right about.
  // The post town, three times as wide: a grid on either side of the old one, down to the river road.
  straight('Upper Post Street', 0, -215, 1, 0, ['West Gate Street', 'East Gate Street'], { width: 10 }),
  { name: 'West Gate Street', kind: 'street', width: 10, bend: 20, city: true, through: [[-440, -200], [-440, -100]], ends: [['The river road'], ['The west highway']] },
  { name: 'East Gate Street', kind: 'street', width: 10, bend: 20, city: true, through: [[440, -200], [440, -100]], ends: [['The river road'], ['The east highway']] },
  ...[-325, -210].map((x, i) => straight(['Lantern Street', 'Weaver Street'][i], x, -150, 0, 1, ['The river road', 'The west highway', 'The old cross street'], { width: 8 })),
  ...[210, 325].map((x, i) => straight(['Dyer Street', 'Potter Street'][i], x, -150, 0, 1, ['The river road', 'The east highway', 'The old cross street'], { width: 8 })),
  straight('Lower West Street', -300, 92, 1, 0, ['The west fields road', 'The old loop'], { width: 8 }),
  { name: 'Lower East Street', kind: 'street', width: 8, bend: 24, city: true, through: [[84, 98], [300, 98], [372, 98], [372, 20]], ends: [['The old loop'], ['The east highway']] },
  // The road from the pass goes on south through the silver grass.
  { name: 'The grass road', kind: 'road', width: 10, bend: 200, through: [[0, 488], [0, 700], [150, 950], [232, 1120], [232, 1240]], ends: [null, [VALE]] },
  { name: 'The hay road', kind: 'street', width: 8, bend: 120, through: [[-300, 590], [-160, 560], [-20, 590]], ends: [['The west fields road'], ['The grass road']] },
  // Round the high rice terraces.
  { name: 'The high terraces', kind: 'road', width: 8, bend: 70, through: [[-1660, 20], [-1900, 40], [-2140, -90], [-2190, -330], [-2020, -500], [-1820, -430], [-1640, -390]], ends: [['The terrace sweep'], ['The terrace sweep']] },
  // Down the cliff to the old shrine, which is as far as anyone can go: the court at the end is wide enough to slide round.
  { name: 'The cliff shrine road', kind: 'road', width: 9, bend: 26, through: [[-1700, 845], [-1880, 845, 60], [-2010, 960, 60], [-2010, 1090, 30], [-2130, 1130, 26], [-2120, 1200, 24], [-1900, 1230, 26], [-1900, 1320, 26], [-2120, 1330, 24], [-2120, 1410, 24], [-1880, 1430, 28], [-1890, 1530, 30], [-2140, 1560, 90], [-2290, 1600]], ends: [['The shrine touge'], ['The shrine court']] },
  { name: 'The shrine court', kind: 'road', width: 12, bend: 38, round: true, through: arc(-2350, 1610, 38, 0, 360) },
  // Along the northern cliffs, with the sea on one side and nothing on the other.
  { name: 'The cliff road', kind: 'road', width: 10, bend: 170, through: [[40, -2110], [260, -2240, 110], [780, -2270, 240], [980, -2130, 120], [890, -1960, 150], [870, -1760, 400], [885, -1560, 200], [780, -1440]], ends: [['The moor road'], [RING]] },

  // ---- The short cuts.
  { name: 'Through the bamboo', kind: 'cut', width: 5, bend: 90, through: [[-470, -12], [-560, -130], [-600, -230], [-640, -330]], ends: [['The west highway'], ['The river road']] },
  { name: 'Over the vine bridge', kind: 'cut', width: 4, bend: 90, through: [[-1060, -480], [-1060, -920]], ends: [['The terrace sweep'], ['The springs ring']] },
  { name: 'Along the canal', kind: 'cut', width: 6, bend: 300, through: [[468, -640], [471, -960], [522, -1130]], ends: [[LONG], ['Net Street']] },
  { name: 'Through the castle garden', kind: 'cut', width: 5, bend: 60, through: [[-106, -1186], [-233, -1313]], ends: [['Inner moat street'], [MOAT]] },
  { name: 'Under the cedars', kind: 'cut', width: 5, bend: 80, through: [[-1190, 430], [-970, 560], [-970, 900], [-1080, 1010]], ends: [[VALE], [VALE]] },
  { name: 'Through the open barns', kind: 'cut', width: 5, bend: 40, through: [[-1450, -470], [-1450, -330], [-1390, -200]], ends: [['The terrace sweep'], ['The dike road']] },
  { name: 'Over the sand', kind: 'cut', width: 6, bend: 90, through: [[1120, 1040], [1200, 1190], [1040, 1440], [800, 1510], [680, 1340]], ends: [[VALE], [VALE]] },
  // Over the great river without its bridge, and so into the city without its gate: down beside the five arches, along
  // gravel just above the water with a shallow to splash through at each bank, and up at the foot of Comb Street.
  { name: 'Down the river bed', kind: 'cut', width: 6, bend: 60, wades: true, through: [[0, -345], [60, -420], [150, -428], [215, -470], [215, -520]], ends: [['The great avenue'], [RING]] },
];

export type HideName = 'grove' | 'bridge' | 'barn' | 'cave' | 'fall';
/** Places to be out of sight of the watch, once a chase reaches this far. */
export const HIDES: Array<Spot & { name: HideName; title: string }> = [
  { name: 'grove', title: 'In the bamboo', x: -585, z: -215 },
  { name: 'bridge', title: 'Under the five arches', x: 95, z: -425 },
  { name: 'barn', title: 'In the open barn', x: -1440, z: -300 },
  { name: 'fall', title: 'Behind the water', x: -1512, z: -700 },
  { name: 'cave', title: 'In the sea cave', x: 1400, z: 960 },
  { name: 'barn', title: 'In the ice house', x: -1000, z: -1270 },
  { name: 'grove', title: 'In the cedars', x: -965, z: 720 },
  { name: 'barn', title: 'In a boat house', x: 770, z: 600 },
  { name: 'barn', title: 'In a harbour storehouse', x: 965, z: -830 },
  { name: 'grove', title: 'In the castle garden', x: -175, z: -1255 },
  { name: 'bridge', title: 'Under the canal bridge', x: 474, z: -960 },
  { name: 'grove', title: 'In the lava caves', x: -2590, z: -1790 },
];

/** Places to stop and look: where one stands, and what is looked at. */
export const VIEWS: Array<Spot & { title: string; to: Spot; says: string }> = [
  { title: 'Mirror Lake', x: -1960, z: -892, to: { x: -1945, z: -1600 }, says: 'The whole white mountain, and again upside down in the water.' },
  { title: 'The Cloud Terrace', x: -1391, z: -1449, to: { x: 0, z: -1080 }, says: 'The city and the castle far below, no larger than toys.' },
  { title: 'The Moor Stone', x: -32, z: -2099, to: { x: 0, z: -1080 }, says: 'Nothing for a mile, and then every roof of Akeboshi at once.' },
  { title: 'Pilgrims\' Ridge', x: -1570, z: 710, to: { x: 0, z: 0 }, says: 'Lanterns down the hill for the pilgrims, and at the far side of the valley a white dot, which is the castle.' },
  { title: 'Maple Saddle', x: -142, z: 1425, to: { x: 0, z: -400 }, says: 'Straight up the valley, from the red gate to the castle.' },
  { title: 'Cape Lantern', x: 1488, z: 880, to: { x: 1568, z: 905 }, says: 'The two rocks, and the sun coming up between them.' },
];
/** Open country, with nothing built on it. */
export const WILDS: Array<Spot & { title: string }> = [
  { title: 'The snow moor', x: -560, z: -2130 },
  { title: 'The silver grass', x: -60, z: 760 },
  { title: 'The old forest', x: -2130, z: 560 },
  { title: 'The far fields', x: 620, z: 330 },
];

/** The coast, from the north edge of the map to the south; the sea is all that lies east of it. */
export const COAST: Array<[number, number]> = [[1180, -2500], [1100, -2330], [1130, -2130], [1020, -1930], [1000, -1750], [975, -1600], [1010, -1420], [990, -1260], [978, -1100], [990, -900], [985, -700], [955, -560], [930, -470], [935, -370], [985, -260], [1020, -130], [1030, 30], [1035, 160], [1050, 262], [1000, 318], [900, 362], [825, 430], [788, 520], [790, 610], [828, 690], [905, 746], [1010, 774], [1130, 768], [1240, 742], [1330, 700], [1420, 690], [1490, 735], [1520, 890], [1440, 1080], [1280, 1160], [1260, 1300], [1190, 1450], [1040, 1630], [860, 1760], [760, 2000]];
/** Still water, each a ring of points. The first lies at the foot of the white mountain and shows it upside down. */
export const LAKES: Array<{ title: string; ring: Array<[number, number]> }> = [
  { title: 'Mirror Lake', ring: [[-2290, -1030], [-2150, -1110], [-1950, -1120], [-1760, -1130], [-1600, -1070], [-1590, -990], [-1740, -940], [-1930, -925], [-2130, -925], [-2260, -960]] },
];
export const RIVERS: Array<{ width: number; through: Array<[number, number]> }> = [
  { width: 56, through: [[-1575, -705], [-1400, -735], [-1180, -725], [-1000, -725], [-850, -640], [-720, -490], [-540, -425], [-250, -428], [0, -420], [300, -424], [620, -430], [800, -424], [960, -420]] },
  { width: 15, through: [[-2350, 250], [-2050, 330], [-1750, 290], [-1450, 330], [-1190, 262], [-900, 230], [-620, 165], [-385, 137], [-200, 128], [0, 137], [200, 146], [385, 137], [520, 170], [720, 135], [900, 165], [1030, 160]] },
  { width: 15, through: [[452, -430], [452, -640], [455, -960], [510, -1150], [640, -1215], [780, -1235], [1000, -1270]] },
];
/** An island made by hand, in the shape of a fan. */
export const ISLAND: Array<[number, number]> = [[1075, -1030], [1130, -1072], [1210, -1096], [1300, -1092], [1318, -850], [1200, -872], [1088, -885]];
/** Open squares, where there is room to turn a car right round. */
export const SQUARES: Array<Spot & { title: string; wide: number; deep: number }> = [
  { title: 'Bridge Square', x: 0, z: -582, wide: 84, deep: 62 },
  { title: 'Castle Square', x: 0, z: -724, wide: 110, deep: 46 },
  { title: 'Rice Market', x: 470, z: -668, wide: 74, deep: 46 },
  { title: 'The great quay', x: 962, z: -950, wide: 34, deep: 190 },
  { title: 'Festival ground', x: -270, z: -1470, wide: 90, deep: 60 },
];
/** The high ground: where the middle of each hill is, and how wide and high it is drawn. */
export const HILLS: Array<{ x: number; z: number; wide: number; high: number; snow?: boolean }> = [
  { x: -2690, z: -560, wide: 360, high: 220 },
  { x: -2640, z: -230, wide: 320, high: 200 },
  { x: -2700, z: 130, wide: 360, high: 240 },
  { x: -2540, z: 420, wide: 300, high: 190 },
  { x: -2680, z: 760, wide: 380, high: 260 },
  { x: -2460, z: 1060, wide: 340, high: 210 },
  { x: -2660, z: 1420, wide: 400, high: 280 },
  { x: -2280, z: 1500, wide: 340, high: 200 },
  { x: -2060, z: 1790, wide: 420, high: 240 },
  { x: -2580, z: 1850, wide: 440, high: 290 },
  { x: -1700, z: 1770, wide: 360, high: 190 },
  { x: -1330, z: 1890, wide: 360, high: 180 },
  { x: -2260, z: 60, wide: 300, high: 150 },
  { x: -2300, z: 760, wide: 260, high: 160 },
  { x: -1615, z: 640, wide: 170, high: 120 },
  { x: -1450, z: 915, wide: 130, high: 95 },
  { x: -1950, z: 1080, wide: 240, high: 160 },
  { x: 60, z: 1475, wide: 230, high: 120 },
  { x: -760, z: 1750, wide: 330, high: 160 },
  { x: 470, z: 1770, wide: 300, high: 150 },
  { x: -200, z: 1890, wide: 320, high: 150 },
  { x: 520, z: 960, wide: 200, high: 80 },
  { x: 620, z: -150, wide: 170, high: 80 },
  { x: -700, z: 740, wide: 180, high: 90 },
  { x: -1230, z: 1640, wide: 280, high: 140 },
  { x: -700, z: -2310, wide: 300, high: 140, snow: true },
  { x: -180, z: -2370, wide: 340, high: 150, snow: true },
  { x: 420, z: -2440, wide: 220, high: 120, snow: true },
  { x: 720, z: -2440, wide: 200, high: 100, snow: true },
  { x: -2560, z: -2320, wide: 360, high: 200, snow: true },
  { x: -2670, z: -2060, wide: 260, high: 150, snow: true },
  { x: -2690, z: -960, wide: 240, high: 150, snow: true },
  { x: -1050, z: -2380, wide: 280, high: 140, snow: true },
];

/** What can be driven in the game today, under the same names wherever a road of the plan ends on one. */
export const TODAY: Way[] = townRoads().map((road): Way => ({ name: road.name, kind: road.width >= 11 ? 'road' : 'street', width: road.width, bend: 0, through: [], city: true, round: road.round, today: road.points }));
/** Every road there is and is to be. */
export const ALL_WAYS: Way[] = [...TODAY, ...WAYS];

/** The same line with a point at least every six metres, as the other roads have. */
const closely = (line: Spot[]): Spot[] => line.flatMap((p, i) => {
  const q = line[i + 1];
  if (!q) return [{ x: p.x, z: p.z }];
  const k = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 6));
  return Array.from({ length: k }, (_, j) => ({ x: p.x + ((q.x - p.x) * j) / k, z: p.z + ((q.z - p.z) * j) / k }));
});
const laid = new Map<string, Bent>();
/** Lay the roads, in their order. One that ends on another waits until that one is there. */
function layAll(): void {
  for (const way of TODAY) laid.set(way.name, { line: closely(way.today!), bends: [] });
  let left = [...WAYS];
  while (left.length) {
    const later: Way[] = [];
    for (const way of left) {
      const needs = way.ends?.flatMap((e) => e ?? []) ?? [];
      if (needs.some((name) => !laid.has(name))) {
        later.push(way);
        continue;
      }
      const through = way.through.map((c): Corner => [...c]);
      if (way.ends) {
        const spot = (i: number): Spot => ({ x: way.through[i][0], z: way.through[i][1] });
        const last = through.length - 1;
        for (const [side, a, b] of [[0, 1, 0], [1, last - 1, last]] as const) {
          const stops = way.ends[side];
          if (!stops) continue;
          const at = meets(spot(a), spot(b), stops.map((name) => laid.get(name)!.line));
          if (!at) throw new Error(`${way.name} meets none of: ${stops.join(', ')}`);
          through[b][0] = at.x;
          through[b][1] = at.z;
        }
      }
      if (laid.has(way.name)) throw new Error(`two roads are called ${way.name}`);
      laid.set(way.name, bend(through, way.bend, way.round));
    }
    if (later.length === left.length) throw new Error(`these roads wait for one another: ${later.map((w) => w.name).join(', ')}`);
    left = later;
  }
}
export function laidOut(way: Way): Bent {
  if (!laid.size) layAll();
  return laid.get(way.name)!;
}
/** A road as a line, a point about every six metres. */
export const lineOf = (way: Way): Spot[] => laidOut(way).line;
export function smooth(through: Array<[number, number]>, round = false, every = 10): Spot[] {
  const points = through.map(([x, z]) => ({ x, z }));
  return winding(round ? [...points, points[0]] : points, every, round);
}
export const lengthOf = (line: Spot[]): number => line.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - line[i - 1].x, p.z - line[i - 1].z) : 0), 0);

/** Where the coast is at this z: everything with a larger x is sea. */
const shore = smooth(COAST, false, 12);
export function coastAt(z: number): number {
  let best = shore[0];
  for (const p of shore) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p;
  return best.x;
}
export const coastLine = (): Spot[] => shore;

export function districtAt(x: number, z: number): District {
  let best = DISTRICTS[0];
  let near = Infinity;
  for (const district of DISTRICTS) {
    for (const heart of district.hearts) {
      const far = (heart.x - x) ** 2 + (heart.z - z) ** 2;
      if (far < near) (near = far), (best = district);
    }
  }
  return best;
}
export const districtNamed = (name: DistrictName): District => DISTRICTS.find((d) => d.name === name)!;
