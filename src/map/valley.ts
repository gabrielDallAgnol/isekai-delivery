import { winding } from '../town/land';
import { arc, bend, meets, type Bent, type Corner, type Spot } from './roads';

export type { Spot };

/**
 * The whole of Meguri Valley, as it is meant to be: three kilometres a side, in the world's own metres (north is -z,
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
export const VALLEY = { x0: -1500, x1: 1500, z0: -1750, z1: 1250, size: 3000 } as const;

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
  { name: 'castle', title: 'Akeboshi', kind: 'The great city', open: false, label: { x: -10, z: -905 }, hearts: [{ x: 0, z: -1080 }, { x: -450, z: -1080 }, { x: -450, z: -650 }, { x: 0, z: -620 }, { x: 500, z: -620 }, { x: 700, z: -1000 }, { x: 0, z: -1500 }, { x: 600, z: -1480 }, { x: -450, z: -1500 }, { x: 1150, z: -1000 }], tint: '#e0b9a0', says: 'Thirty kilometres of streets inside a fast ring: moats, a harbour, long avenues, tight gates.' },
  { name: 'town', title: 'Kurumadome', kind: 'The post town', open: true, label: { x: 0, z: -205 }, hearts: [{ x: 0, z: 0 }, { x: 0, z: 420 }, { x: 0, z: -300 }, { x: 330, z: 250 }, { x: 420, z: -200 }, { x: -260, z: 250 }, { x: 60, z: 760 }], tint: '#d9c98c', says: 'The last stop before the city bridge: tight lanes, and the road down from the pass. Everything starts here.' },
  { name: 'springs', title: 'Yukikakushi', kind: 'The hot springs', open: false, label: { x: -1010, z: -905 }, hearts: [{ x: -950, z: -1150 }, { x: -1250, z: -1450 }, { x: -800, z: -1450 }, { x: -900, z: -900 }], tint: '#cdd6d8', says: 'The snow pass: a fast run up from the city, then hairpins in the steam.' },
  { name: 'terraces', title: 'Hotarudana', kind: 'The terraces', open: false, label: { x: -1060, z: 90 }, hearts: [{ x: -1000, z: -350 }, { x: -700, z: -250 }, { x: -1250, z: -650 }, { x: -700, z: -80 }], tint: '#c3d08e', says: 'One wide sweep round the hill, and square corners on the dikes between the fields.' },
  { name: 'shrine', title: 'Wadachi', kind: 'The shrine mountain', open: false, label: { x: -700, z: 1090 }, hearts: [{ x: -1000, z: 560 }, { x: -620, z: 520 }, { x: -420, z: 960 }, { x: -1000, z: 250 }], tint: '#a9c09a', says: 'The mountain road: three kilometres of bends, no two the same.' },
  { name: 'cove', title: 'Shiomori', kind: 'The fishing cove', open: false, label: { x: 590, z: 520 }, hearts: [{ x: 850, z: 80 }, { x: 900, z: 480 }, { x: 760, z: 850 }, { x: 820, z: -250 }], tint: '#e3d3a4', says: 'The coast road: long open bends, spray at high tide, and sand to finish on.' },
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
  { name: 'thousand_gates', title: 'The thousand gates', after: 'Fushimi Inari, Kyoto', district: 'shrine', x: -1060, z: 480, wide: 150, says: 'A tunnel of red gates up the mountain, just wider than the car.' },
  { name: 'stage_temple', title: 'The temple on stilts', after: 'Kiyomizu-dera, Kyoto', district: 'shrine', x: -1330, z: 860, wide: 170, says: 'A wooden stage over the maples. Deliveries go up by the back road.' },
  { name: 'red_bridge', title: 'The red bridge', after: 'Shinkyo bridge, Nikko', district: 'shrine', x: -818, z: 176, wide: 120, says: 'One car wide, and it is polite to wait.' },
  { name: 'gold_pavilion', title: 'The gold pavilion', after: 'Kinkaku-ji, Kyoto', district: 'castle', x: -560, z: -1520, wide: 110, says: 'A retired lord lives by the pond and is particular about noise.' },
  { name: 'waterfall', title: 'The long fall', after: 'Nachi Falls and its pagoda, Wakayama', district: 'terraces', x: -1290, z: -740, wide: 190, says: 'The river begins here. There is a dry road behind the water.' },
  { name: 'hairpins', title: 'The maple hairpins', after: 'Irohazaka, Nikko', district: 'shrine', x: -205, z: 1025, wide: 120, says: 'Six bends stacked up the hill, red in autumn. The place to race.' },
  // ---- Sheet 2.
  { name: 'thatch_village', title: 'The steep-roof hamlet', after: 'Shirakawa-go, Gifu', district: 'terraces', x: -1000, z: -470, wide: 150, says: 'Great thatched farmhouses, and barns with both ends open.' },
  { name: 'rice_steps', title: 'The thousand steps', after: 'Shiroyone Senmaida, Ishikawa', district: 'terraces', x: -1180, z: -200, wide: 170, says: 'Rice in steps down the hill, a dike road along each one.' },
  { name: 'tea_hills', title: 'The tea hills', after: 'the tea fields of Uji, Kyoto', district: 'terraces', x: -900, z: -240, wide: 140, says: 'Clipped green rows, and a road that rolls over them.' },
  { name: 'vine_bridge', title: 'The vine bridge', after: 'the Iya Valley vine bridge, Tokushima', district: 'terraces', x: -985, z: -748, wide: 120, says: 'The short way over the gorge, for whoever trusts it.' },
  { name: 'bamboo', title: 'The bamboo road', after: 'the Arashiyama bamboo grove, Kyoto', district: 'terraces', x: -590, z: -150, wide: 150, says: 'Green and dark, and nobody can see in.' },
  { name: 'white_castle', title: 'The white castle', after: 'Himeji Castle, Hyogo', district: 'castle', x: 0, z: -1075, wide: 230, says: 'Seen from the whole city. Two moats, two rings to drive round them.' },
  { name: 'arch_bridge', title: 'The five arches', after: 'Kintai Bridge, Iwakuni', district: 'castle', x: 0, z: -420, wide: 150, says: 'Five wooden humps over the river, and five small jumps.' },
  { name: 'pagoda', title: 'The five roofs', after: 'the pagoda of To-ji, Kyoto', district: 'castle', x: 215, z: -1470, wide: 130, says: 'Always in sight: steer by it.' },
  { name: 'bell_tower', title: 'The bell tower', after: 'the Bell of Time, Kawagoe', district: 'castle', x: -375, z: -735, wide: 95, says: 'It rings when the gates are about to shut.' },
  // ---- Sheet 3.
  { name: 'snow_mountain', title: 'The white mountain', after: 'Mount Fuji', district: 'springs', x: -1200, z: -1500, wide: 440, says: 'It can be seen from everywhere in the valley.' },
  { name: 'spring_field', title: 'The steaming field', after: 'the Yubatake, Kusatsu', district: 'springs', x: -935, z: -1130, wide: 150, says: 'Hot water run through wooden channels, in the middle of a village of inns.' },
  { name: 'monkey_pool', title: 'The monkeys\' pool', after: 'Jigokudani, Nagano', district: 'springs', x: -1190, z: -1080, wide: 120, says: 'They bathe in the snow, and they steal from open cars.' },
  { name: 'cherry_hill', title: 'The cherry hill', after: 'Mount Yoshino, Nara', district: 'castle', x: 628, z: -1440, wide: 190, says: 'A whole hill of blossom with one road over the top.' },
  { name: 'sea_gate', title: 'The gate in the sea', after: 'Itsukushima, Miyajima', district: 'cove', x: 1090, z: 110, wide: 190, says: 'At low tide the sand is hard enough to drive round it.' },
  { name: 'boat_houses', title: 'The boat houses', after: 'the funaya of Ine, Kyoto', district: 'cove', x: 893, z: 232, wide: 150, says: 'Houses with the sea for a ground floor. Fish leaves here at dawn.' },
  { name: 'pine_islands', title: 'The pine islands', after: 'Matsushima, Miyagi', district: 'castle', x: 1290, z: -1420, wide: 230, says: 'Seen from the cape road, best at sunrise.' },
  { name: 'rope_rocks', title: 'The two rocks', after: 'Meoto Iwa, Mie', district: 'cove', x: 1230, z: 520, wide: 130, says: 'Tied together with a straw rope, for luck. The headland road goes past.' },
  { name: 'dunes', title: 'The dunes', after: 'the Tottori sand dunes', district: 'cove', x: 735, z: 960, wide: 200, says: 'No road, no walls and no watch: just sand.' },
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
}

const RING = 'The great ring';
const MOAT = 'Outer moat street';
const VALE = 'The valley ring';
const LONG = 'Long Street';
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
  { name: VALE, kind: 'highway', width: 16, bend: 300, through: [[-634, -800], [-800, -520, 280], [-735, -180, 700], [-832, 140, 700], [-745, 470, 500], [-690, 860, 330], [-250, 835, 600], [80, 935, 600], [420, 850, 600], [735, 885, 270], [800, 590, 420], [872, 330, 500], [765, 30, 500], [862, -330, 500], [862, -640]], ends: [[RING], [RING]] },
  { name: 'The great avenue', kind: 'highway', width: 18, bend: 200, city: true, through: [[0, -314], [0, -700]], ends: [null, [MOAT]] },
  { name: 'The west highway', kind: 'highway', width: 14, bend: 280, through: [[-270, -12], [-450, -12], [-600, 50], [-760, 50]], ends: [null, [VALE]] },
  { name: 'The east highway', kind: 'highway', width: 14, bend: 280, through: [[270, -12], [450, -12], [600, 50], [760, 50]], ends: [null, [VALE]] },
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
  { name: 'The cherry climb', kind: 'street', width: 9, bend: 16, through: [[560, -1310], [560, -1370, 18], [700, -1390, 16], [695, -1436, 16], [562, -1428, 16], [562, -1480, 16], [690, -1500, 16], [672, -1552, 18], [590, -1550, 18], [590, -1620]], ends: [[PARK], [RING]] },
  { name: 'Fan Island street', kind: 'street', width: 9, bend: 34, round: true, city: true, bridge: true, through: [[1105, -1040], [1262, -1068], [1284, -882], [1118, -905]] },
  { name: 'The long bridge', kind: 'road', width: 12, bend: 60, bridge: true, through: [[1140, -975], [1000, -975]], ends: [['Fan Island street'], ['Quay Street']] },
  { name: 'The harbour bridge', kind: 'road', width: 12, bend: 200, bridge: true, through: [[1190, -890], [1190, -760], [1000, -590], [880, -590]], ends: [['Fan Island street'], [RING]] },

  // ---- The valley: long straights, wide bends, and here and there a corner to brake for.
  { name: 'The river road', kind: 'road', width: 10, bend: 320, through: [[-760, -230], [-560, -345], [560, -345], [760, -230]], ends: [[VALE], [VALE]] },
  { name: 'The west fields road', kind: 'road', width: 10, bend: 220, through: [[-440, -12], [-440, 560], [-250, 760], [-250, 860]], ends: [['The west highway'], [VALE]] },
  { name: 'The east fields road', kind: 'road', width: 10, bend: 220, through: [[450, -12], [450, 560], [300, 760], [300, 880]], ends: [['The east highway'], [VALE]] },
  { name: 'The mill road', kind: 'road', width: 10, bend: 260, through: [[-440, 540], [-300, 540], [-60, 670], [160, 560], [450, 560]], ends: [['The west fields road'], ['The east fields road']] },
  { name: 'The cedar road', kind: 'road', width: 10, bend: 200, through: [[-780, 330], [-640, 330], [-540, 210], [-440, 210]], ends: [[VALE], ['The west fields road']] },
  { name: 'The salt road', kind: 'road', width: 10, bend: 200, through: [[450, 250], [560, 250], [680, 420], [860, 420]], ends: [['The east fields road'], [VALE]] },
  { name: 'The south lane', kind: 'road', width: 9, bend: 120, through: [[-20, 640], [-20, 760], [40, 900]], ends: [['The mill road'], [VALE]] },
  { name: 'The terrace sweep', kind: 'road', width: 10, bend: 170, through: [[-760, -430], [-900, -430], [-1010, -570], [-1310, -570], [-1340, 20], [-1010, 20], [-900, -40], [-760, -40]], ends: [[VALE], [VALE]] },
  { name: 'The dike road', kind: 'street', width: 7, bend: 12, through: [[-1290, -300], [-1080, -300], [-1080, -130], [-980, -130], [-980, -300], [-850, -300], [-850, -150], [-760, -150]], ends: [['The terrace sweep'], [VALE]] },
  { name: 'The falls road', kind: 'road', width: 9, bend: 80, through: [[-1180, -560], [-1180, -830], [-1010, -900], [-1010, -960]], ends: [['The terrace sweep'], ['The springs ring']] },
  { name: 'The springs ring', kind: 'road', width: 10, bend: 110, round: true, through: [[-770, -1010], [-790, -1300], [-1050, -1330], [-1120, -1120], [-1000, -960]] },
  { name: 'Steam Street', kind: 'street', width: 8, bend: 14, through: [[-800, -1190], [-930, -1190], [-930, -1150], [-1090, -1150]], ends: [['The springs ring'], ['The springs ring']] },
  { name: 'The snow pass', kind: 'road', width: 9, bend: 17, through: [[-900, -1290], [-915, -1395, 26], [-720, -1370, 22], [-705, -1425, 20], [-905, -1455, 22], [-895, -1510, 20], [-715, -1480, 22], [-700, -1535, 20], [-880, -1568, 26], [-850, -1635, 30], [-620, -1625]], ends: [['The springs ring'], [RING]] },
  { name: 'The shrine touge', kind: 'road', width: 10, bend: 40, through: [[-790, 330], [-900, 330, 70], [-960, 430, 45], [-1080, 330, 50], [-1230, 330, 70], [-1290, 500, 60], [-1130, 560, 28], [-1130, 620, 24], [-1330, 640, 24], [-1330, 710, 26], [-1130, 720, 60], [-1090, 850, 24], [-1230, 870, 26], [-1200, 990, 70], [-950, 990, 60], [-950, 840, 30], [-860, 840, 45], [-660, 760]], ends: [[VALE], [VALE]] },
  { name: 'The gate road', kind: 'street', width: 7, bend: 30, through: [[-1040, 362], [-1040, 700]], ends: [['The shrine touge'], ['The shrine touge']] },
  { name: 'The maple hairpins', kind: 'road', width: 10, bend: 17, through: [[-330, 860], [-345, 950, 24], [-120, 925, 20], [-95, 985, 22], [-335, 1010, 22], [-330, 1062, 20], [-60, 1030, 26], [-40, 1105, 30], [-250, 1130, 24], [-170, 1195, 30], [240, 1150, 110], [240, 880]], ends: [[VALE], [VALE]] },
  { name: 'The headland road', kind: 'road', width: 10, bend: 110, through: [[850, 390], [1000, 360], [1110, 480], [1010, 650], [820, 650]], ends: [[VALE], [VALE]] },
  { name: 'Fish Market Street', kind: 'street', width: 8, bend: 18, city: true, through: [[770, -85], [828, -85], [828, 175], [780, 175]], ends: [[VALE], [VALE]] },
  ...[-20, 105].map((z, i) => straight(['Squid Lane', 'Salt Pan Lane'][i], 800, z, 1, 0, [VALE, 'Fish Market Street'], { width: 7 })),

  // ---- The short cuts.
  { name: 'Through the bamboo', kind: 'cut', width: 5, bend: 90, through: [[-470, -12], [-560, -130], [-600, -230], [-640, -330]], ends: [['The west highway'], ['The river road']] },
  { name: 'Over the vine bridge', kind: 'cut', width: 4, bend: 90, through: [[-985, -540], [-985, -940]], ends: [['The terrace sweep'], ['The springs ring']] },
  { name: 'Along the canal', kind: 'cut', width: 6, bend: 300, through: [[454, -640], [454, -1000], [492, -1160]], ends: [[LONG], ['Net Street']] },
  { name: 'Through the castle garden', kind: 'cut', width: 5, bend: 60, through: [[-106, -1186], [-233, -1313]], ends: [['Inner moat street'], [MOAT]] },
  { name: 'Under the cedars', kind: 'cut', width: 5, bend: 80, through: [[-770, 260], [-640, 380], [-640, 640], [-700, 740]], ends: [[VALE], [VALE]] },
  { name: 'Through the open barns', kind: 'cut', width: 5, bend: 40, through: [[-1090, -570], [-1090, -430], [-1030, -300]], ends: [['The terrace sweep'], ['The dike road']] },
  { name: 'Over the sand', kind: 'cut', width: 6, bend: 90, through: [[820, 690], [880, 800], [740, 960], [560, 1010], [470, 900]], ends: [[VALE], [VALE]] },
  { name: 'Down the river bed', kind: 'cut', width: 6, bend: 120, through: [[0, -345], [60, -420], [470, -430], [540, -300]], ends: [['The great avenue'], ['The river road']] },
];

export type HideName = 'grove' | 'bridge' | 'barn' | 'cave' | 'fall';
/** Places to be out of sight of the watch, once a chase reaches this far. */
export const HIDES: Array<Spot & { name: HideName; title: string }> = [
  { name: 'grove', title: 'In the bamboo', x: -585, z: -215 },
  { name: 'bridge', title: 'Under the five arches', x: 95, z: -425 },
  { name: 'barn', title: 'In the open barn', x: -1078, z: -405 },
  { name: 'fall', title: 'Behind the water', x: -1205, z: -690 },
  { name: 'cave', title: 'In the sea cave', x: 1085, z: 560 },
  { name: 'barn', title: 'In the ice house', x: -1000, z: -1270 },
  { name: 'grove', title: 'In the cedars', x: -640, z: 520 },
  { name: 'barn', title: 'In a boat house', x: 838, z: 235 },
  { name: 'barn', title: 'In a harbour storehouse', x: 965, z: -830 },
  { name: 'grove', title: 'In the castle garden', x: -175, z: -1255 },
  { name: 'bridge', title: 'Under the canal bridge', x: 456, z: -900 },
];

/** The coast, from the north edge of the map to the south; the sea is all that lies east of it. */
export const COAST: Array<[number, number]> = [[985, -1750], [975, -1600], [1010, -1420], [990, -1260], [978, -1100], [990, -900], [985, -700], [955, -560], [930, -470], [935, -370], [960, -260], [905, -130], [862, 30], [868, 160], [930, 270], [1090, 310], [1175, 460], [1110, 640], [985, 720], [970, 840], [900, 960], [780, 1060], [640, 1150], [560, 1250]];
export const RIVERS: Array<{ width: number; through: Array<[number, number]> }> = [
  { width: 56, through: [[-1275, -715], [-1090, -745], [-930, -742], [-800, -640], [-690, -480], [-520, -422], [-250, -428], [0, -420], [300, -424], [620, -430], [800, -424], [960, -420]] },
  { width: 15, through: [[-1340, 220], [-1080, 250], [-900, 190], [-775, 166], [-560, 160], [-385, 137], [-200, 128], [0, 137], [200, 146], [385, 137], [520, 170], [680, 140], [860, 160]] },
  { width: 15, through: [[452, -430], [452, -640], [452, -1000], [500, -1190], [640, -1215], [780, -1235], [1000, -1270]] },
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
  { x: -1430, z: -1090, wide: 360, high: 250, snow: true }, { x: -1420, z: -860, wide: 280, high: 180 }, { x: -1440, z: -400, wide: 220, high: 160 }, { x: -1450, z: -60, wide: 200, high: 140 },
  { x: -1430, z: 240, wide: 240, high: 160 }, { x: -1430, z: 620, wide: 220, high: 190 }, { x: -1180, z: 470, wide: 170, high: 120 }, { x: -1010, z: 740, wide: 130, high: 100 }, { x: -1430, z: 1090, wide: 320, high: 230 }, { x: -1130, z: 1190, wide: 340, high: 170 }, { x: -800, z: 1200, wide: 300, high: 160 },
  { x: 60, z: 1075, wide: 230, high: 120 }, { x: 470, z: 1130, wide: 240, high: 110 }, { x: 620, z: 640, wide: 230, high: 110 }, { x: -560, z: 340, wide: 150, high: 80 }, { x: 610, z: -180, wide: 170, high: 80 },
];

const laid = new Map<string, Bent>();
/** Lay the roads, in their order. One that ends on another waits until that one is there. */
function layAll(): void {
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
