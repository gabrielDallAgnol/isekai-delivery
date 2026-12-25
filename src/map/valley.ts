import { winding } from '../town/land';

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
export interface Spot {
  x: number;
  z: number;
}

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
  { name: 'town', title: 'Kurumadome', kind: 'The post town', open: true, label: { x: 0, z: -205 }, hearts: [{ x: 0, z: 0 }, { x: 0, z: 420 }, { x: 0, z: -430 }, { x: 330, z: 250 }, { x: 420, z: -250 }, { x: -260, z: 250 }, { x: 60, z: 760 }], tint: '#d9c98c', says: 'Tight lanes and square corners, and the road down from the pass. Everything starts here.' },
  { name: 'castle', title: 'Akeboshi', kind: 'The castle town', open: false, label: { x: 60, z: -1682 }, hearts: [{ x: -64, z: -1400 }, { x: 420, z: -1300 }, { x: 760, z: -1350 }, { x: 40, z: -1080 }, { x: 560, z: -900 }], tint: '#e0b9a0', says: 'A fast ring round the moat, stepped lanes inside it, and wide streets for processions.' },
  { name: 'springs', title: 'Yukikakushi', kind: 'The hot springs', open: false, label: { x: -500, z: -1682 }, hearts: [{ x: -900, z: -1200 }, { x: -1250, z: -1450 }, { x: -620, z: -1350 }, { x: -760, z: -960 }], tint: '#cdd6d8', says: 'The snow pass: long climbs, no grip in the shade, steam across the road.' },
  { name: 'terraces', title: 'Hotarudana', kind: 'The terraces', open: false, label: { x: -1000, z: 25 }, hearts: [{ x: -950, z: -350 }, { x: -620, z: -480 }, { x: -1250, z: -650 }, { x: -640, z: -120 }], tint: '#c3d08e', says: 'Narrow dikes between flooded fields. Fast if the line is right, wet if it is not.' },
  { name: 'shrine', title: 'Wadachi', kind: 'The shrine mountain', open: false, label: { x: -1010, z: 905 }, hearts: [{ x: -1000, z: 560 }, { x: -620, z: 520 }, { x: -420, z: 960 }, { x: -1000, z: 200 }], tint: '#a9c09a', says: 'Cedar shade and hairpins, one after another, all the way up.' },
  { name: 'cove', title: 'Shiomori', kind: 'The fishing cove', open: false, label: { x: 560, z: 395 }, hearts: [{ x: 850, z: 80 }, { x: 900, z: 480 }, { x: 760, z: 850 }, { x: 820, z: -350 }], tint: '#e3d3a4', says: 'The coast road: long open bends, spray at high tide, and sand to finish on.' },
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
  { name: 'checkpoint', title: 'The checkpoint', after: 'Hakone checkpoint, Kanagawa', district: 'town', x: 30, z: -590, wide: 130, says: 'Black gates across the highway north. They want papers, and they shut at dusk.' },
  { name: 'thousand_gates', title: 'The thousand gates', after: 'Fushimi Inari, Kyoto', district: 'shrine', x: -940, z: 465, wide: 170, says: 'A tunnel of red gates up the mountain, just wider than the car.' },
  { name: 'stage_temple', title: 'The temple on stilts', after: 'Kiyomizu-dera, Kyoto', district: 'shrine', x: -1190, z: 690, wide: 180, says: 'A wooden stage over the maples. Deliveries go up by the back road.' },
  { name: 'red_bridge', title: 'The red bridge', after: 'Shinkyo bridge, Nikko', district: 'shrine', x: -775, z: 172, wide: 120, says: 'One car wide, and it is polite to wait.' },
  { name: 'gold_pavilion', title: 'The gold pavilion', after: 'Kinkaku-ji, Kyoto', district: 'castle', x: -430, z: -1385, wide: 140, says: 'A retired lord lives by the pond and is particular about noise.' },
  { name: 'waterfall', title: 'The long fall', after: 'Nachi Falls and its pagoda, Wakayama', district: 'terraces', x: -1270, z: -760, wide: 190, says: 'The river begins here. There is a dry road behind the water.' },
  { name: 'hairpins', title: 'The maple hairpins', after: 'Irohazaka, Nikko', district: 'shrine', x: -400, z: 1085, wide: 150, says: 'Six bends stacked up the hill, red in autumn. The place to race.' },
  // ---- Sheet 2.
  { name: 'thatch_village', title: 'The steep-roof hamlet', after: 'Shirakawa-go, Gifu', district: 'terraces', x: -890, z: -480, wide: 180, says: 'Great thatched farmhouses, and barns with both ends open.' },
  { name: 'rice_steps', title: 'The thousand steps', after: 'Shiroyone Senmaida, Ishikawa', district: 'terraces', x: -1130, z: -200, wide: 190, says: 'Rice in steps down the hill, a dike road along each one.' },
  { name: 'tea_hills', title: 'The tea hills', after: 'the tea fields of Uji, Kyoto', district: 'terraces', x: -560, z: -590, wide: 160, says: 'Clipped green rows, and a road that rolls over them.' },
  { name: 'vine_bridge', title: 'The vine bridge', after: 'the Iya Valley vine bridge, Tokushima', district: 'terraces', x: -640, z: -822, wide: 140, says: 'The short way over the gorge, for whoever trusts it.' },
  { name: 'bamboo', title: 'The bamboo road', after: 'the Arashiyama bamboo grove, Kyoto', district: 'terraces', x: -545, z: -125, wide: 150, says: 'Green and dark, and nobody can see in.' },
  { name: 'white_castle', title: 'The white castle', after: 'Himeji Castle, Hyogo', district: 'castle', x: -64, z: -1410, wide: 260, says: 'The keep that is seen from the town. From here it can be driven round.' },
  { name: 'arch_bridge', title: 'The five arches', after: 'Kintai Bridge, Iwakuni', district: 'castle', x: 0, z: -920, wide: 170, says: 'Five wooden humps over the river, and five small jumps.' },
  { name: 'pagoda', title: 'The five roofs', after: 'the pagoda of To-ji, Kyoto', district: 'castle', x: 285, z: -1190, wide: 150, says: 'Always in sight: steer by it.' },
  { name: 'bell_tower', title: 'The bell tower', after: 'the Bell of Time, Kawagoe', district: 'castle', x: -335, z: -1165, wide: 110, says: 'It rings when the gates are about to shut.' },
  // ---- Sheet 3.
  { name: 'snow_mountain', title: 'The white mountain', after: 'Mount Fuji', district: 'springs', x: -1190, z: -1500, wide: 450, says: 'It can be seen from everywhere in the valley.' },
  { name: 'spring_field', title: 'The steaming field', after: 'the Yubatake, Kusatsu', district: 'springs', x: -840, z: -1215, wide: 160, says: 'Hot water run through wooden channels, in the middle of a village of inns.' },
  { name: 'monkey_pool', title: 'The monkeys\' pool', after: 'Jigokudani, Nagano', district: 'springs', x: -1130, z: -1085, wide: 130, says: 'They bathe in the snow, and they steal from open cars.' },
  { name: 'cherry_hill', title: 'The cherry hill', after: 'Mount Yoshino, Nara', district: 'castle', x: 560, z: -1275, wide: 230, says: 'A whole hill of blossom with one road over the top.' },
  { name: 'sea_gate', title: 'The gate in the sea', after: 'Itsukushima, Miyajima', district: 'cove', x: 1080, z: 110, wide: 190, says: 'At low tide the sand is hard enough to drive round it.' },
  { name: 'boat_houses', title: 'The boat houses', after: 'the funaya of Ine, Kyoto', district: 'cove', x: 893, z: 262, wide: 160, says: 'Houses with the sea for a ground floor. Fish leaves here at dawn.' },
  { name: 'pine_islands', title: 'The pine islands', after: 'Matsushima, Miyagi', district: 'castle', x: 1240, z: -1160, wide: 260, says: 'Seen from the cape road, best at sunrise.' },
  { name: 'rope_rocks', title: 'The two rocks', after: 'Meoto Iwa, Mie', district: 'cove', x: 1230, z: 520, wide: 130, says: 'Tied together with a straw rope, for luck. The headland road goes past.' },
  { name: 'dunes', title: 'The dunes', after: 'the Tottori sand dunes', district: 'cove', x: 735, z: 960, wide: 200, says: 'No road, no walls and no watch: just sand.' },
];

export type WayKind = 'highway' | 'road' | 'cut';
export interface Way {
  name: string;
  kind: WayKind;
  /** Through these, in a smooth line; `round` is a ring, whose first point is not written twice. */
  through: Array<[number, number]>;
  round?: boolean;
  /** Metres. */
  width: number;
}

/** The roads to come. Every one of them meets another at both its ends, so nothing in the valley is a dead end. */
export const WAYS: Way[] = [
  { name: 'The ring road', kind: 'highway', width: 14, round: true, through: [[60, -1040], [420, -1080], [720, -1010], [800, -800], [775, -560], [860, -340], [810, -120], [740, 50], [745, 230], [880, 410], [850, 640], [690, 780], [460, 900], [200, 820], [-60, 880], [-300, 930], [-560, 860], [-740, 700], [-790, 480], [-725, 260], [-760, 20], [-700, -240], [-720, -460], [-800, -640], [-830, -900], [-700, -1080], [-430, -1115], [-180, -1040]] },
  { name: 'The north highway', kind: 'highway', width: 12, through: [[0, -314], [0, -440], [30, -590], [10, -740], [0, -860], [0, -960], [60, -1040]] },
  { name: 'The west highway', kind: 'highway', width: 11, through: [[-270, -12], [-420, -14], [-600, 25], [-760, 20]] },
  { name: 'The east highway', kind: 'highway', width: 11, through: [[270, -12], [440, -20], [600, 30], [740, 50]] },
  { name: 'The tea road', kind: 'road', width: 8, through: [[30, -590], [-180, -600], [-400, -650], [-560, -540], [-720, -460]] },
  { name: 'The river road', kind: 'road', width: 8, through: [[30, -590], [220, -540], [440, -590], [620, -520], [775, -560]] },
  { name: 'The moat ring', kind: 'road', width: 9, round: true, through: [[-64, -1200], [140, -1260], [200, -1430], [70, -1570], [-180, -1590], [-310, -1440], [-250, -1260]] },
  { name: 'The castle avenue', kind: 'highway', width: 12, through: [[60, -1040], [-10, -1120], [-64, -1200]] },
  { name: 'The cherry road', kind: 'road', width: 8, through: [[420, -1080], [500, -1190], [680, -1240], [640, -1390], [420, -1390], [200, -1430]] },
  { name: 'The cape road', kind: 'road', width: 9, through: [[720, -1010], [880, -1140], [930, -1340], [860, -1530], [690, -1540], [640, -1390]] },
  { name: 'The snow pass', kind: 'road', width: 8, through: [[-310, -1440], [-480, -1570], [-640, -1500], [-760, -1560], [-880, -1440], [-930, -1330]] },
  { name: 'The springs ring', kind: 'road', width: 8, through: [[-700, -1080], [-730, -1230], [-930, -1330], [-1040, -1220], [-1030, -1060], [-960, -950], [-830, -900]] },
  { name: 'The falls road', kind: 'road', width: 8, through: [[-960, -950], [-1120, -880], [-1190, -740], [-1170, -590], [-1050, -500]] },
  { name: 'The dike road', kind: 'road', width: 7, through: [[-800, -640], [-930, -590], [-1050, -500], [-1230, -350], [-1200, -110], [-1010, -90], [-760, 20]] },
  { name: 'The pilgrims\' road', kind: 'road', width: 8, through: [[-790, 480], [-900, 360], [-1080, 370], [-1240, 530], [-1290, 740], [-1140, 830], [-930, 780], [-740, 700]] },
  { name: 'The maple hairpins', kind: 'road', width: 9, through: [[-560, 860], [-540, 990], [-290, 1000], [-280, 1050], [-500, 1060], [-510, 1115], [-290, 1115], [-270, 1170], [-120, 1160], [60, 1090], [200, 820]] },
  { name: 'The headland road', kind: 'road', width: 8, through: [[880, 410], [1000, 370], [1080, 480], [1010, 610], [850, 640]] },
  { name: 'East gate street', kind: 'road', width: 7, through: [[200, -1063], [190, -1130], [168, -1290]] },
  { name: 'West gate street', kind: 'road', width: 7, through: [[-230, -1053], [-238, -1130], [-262, -1290]] },
  { name: 'Merchants\' street', kind: 'road', width: 7, through: [[-238, -1130], [-120, -1118], [-10, -1120], [90, -1122], [190, -1130]] },
  { name: 'Dyers\' street', kind: 'road', width: 7, through: [[190, -1130], [320, -1135], [420, -1080]] },
  { name: 'Fish market street', kind: 'road', width: 7, through: [[765, 262], [818, 190], [815, 80], [772, -40]] },
  { name: 'Steam lane', kind: 'road', width: 7, through: [[-730, -1230], [-850, -1150], [-960, -1130], [-1030, -1060]] },
  { name: 'The gate road', kind: 'road', width: 7, through: [[-900, 360], [-955, 500], [-1080, 620], [-1140, 830]] },
  { name: 'Through the bamboo', kind: 'cut', width: 5, through: [[-420, -14], [-500, -80], [-570, -170], [-700, -240]] },
  { name: 'Over the vine bridge', kind: 'cut', width: 4, through: [[-560, -540], [-610, -690], [-640, -822], [-590, -960], [-430, -1115]] },
  { name: 'Down the river bed', kind: 'cut', width: 6, through: [[0, -860], [150, -905], [350, -820], [560, -740], [775, -560]] },
  { name: 'Under the cedars', kind: 'cut', width: 5, through: [[-725, 260], [-590, 400], [-560, 620], [-640, 760], [-560, 860]] },
  { name: 'Through the open barns', kind: 'cut', width: 5, through: [[-720, -460], [-850, -430], [-960, -300], [-1010, -90]] },
  { name: 'Over the sand', kind: 'cut', width: 6, through: [[850, 640], [880, 780], [760, 930], [600, 1000], [460, 900]] },
];

export type HideName = 'grove' | 'bridge' | 'barn' | 'cave' | 'fall';
/** Places to be out of sight of the watch, once a chase reaches this far. */
export const HIDES: Array<Spot & { name: HideName; title: string }> = [
  { name: 'grove', title: 'In the bamboo', x: -590, z: -190 },
  { name: 'bridge', title: 'Under the five arches', x: 60, z: -905 },
  { name: 'barn', title: 'In the open barn', x: -945, z: -335 },
  { name: 'fall', title: 'Behind the water', x: -1165, z: -655 },
  { name: 'cave', title: 'In the sea cave', x: 1070, z: 545 },
  { name: 'barn', title: 'In the ice house', x: -1000, z: -1290 },
  { name: 'grove', title: 'In the cedars', x: -545, z: 520 },
  { name: 'barn', title: 'In a boat house', x: 838, z: 262 },
];

/** The coast, from the north edge of the map to the south; the sea is all that lies east of it. */
export const COAST: Array<[number, number]> = [[1010, -1750], [985, -1580], [1070, -1420], [1030, -1230], [930, -1060], [900, -880], [845, -690], [900, -560], [1000, -420], [985, -250], [890, -110], [850, 30], [860, 160], [930, 270], [1090, 330], [1160, 460], [1110, 610], [985, 700], [970, 830], [900, 960], [780, 1060], [640, 1150], [560, 1250]];
export const RIVERS: Array<{ width: number; through: Array<[number, number]> }> = [
  { width: 34, through: [[-1265, -735], [-1080, -755], [-900, -770], [-760, -800], [-560, -850], [-300, -925], [0, -915], [240, -880], [470, -770], [680, -690], [860, -690]] },
  { width: 15, through: [[-1320, 240], [-1080, 270], [-900, 200], [-775, 172], [-560, 160], [-385, 137], [-200, 128], [0, 137], [200, 146], [385, 137], [520, 170], [680, 140], [860, 160]] },
];
/** The high ground: where the middle of each hill is, and how wide and high it is drawn. */
export const HILLS: Array<{ x: number; z: number; wide: number; high: number; snow?: boolean }> = [
  { x: -1420, z: -1090, wide: 380, high: 250, snow: true }, { x: -650, z: -1640, wide: 330, high: 190, snow: true }, { x: -420, z: -1690, wide: 260, high: 130 }, { x: -1400, z: -860, wide: 320, high: 190 },
  { x: -1420, z: -480, wide: 260, high: 170 }, { x: -1430, z: -120, wide: 240, high: 150 }, { x: -1420, z: 180, wide: 280, high: 170 }, { x: -1390, z: 480, wide: 260, high: 190 }, { x: -1040, z: 700, wide: 300, high: 190 },
  { x: -1420, z: 960, wide: 340, high: 230 }, { x: -1110, z: 1110, wide: 340, high: 190 }, { x: -780, z: 1170, wide: 330, high: 170 }, { x: 350, z: 1170, wide: 300, high: 150 }, { x: -60, z: 1245, wide: 300, high: 90 }, { x: -520, z: 330, wide: 180, high: 90 },
  { x: 480, z: 620, wide: 220, high: 100 }, { x: 330, z: -1650, wide: 260, high: 120 }, { x: 560, z: -300, wide: 210, high: 95 }, { x: -330, z: -760, wide: 170, high: 75 }, { x: 460, z: 330, wide: 170, high: 75 }, { x: 330, z: -700, wide: 160, high: 65 }, { x: -430, z: 660, wide: 180, high: 90 }, { x: 740, z: -1640, wide: 200, high: 100 },
];

const lines = new Map<Way, Spot[]>();
/** A road as a smooth line, a point about every ten metres. Made once. */
export function lineOf(way: Way): Spot[] {
  let line = lines.get(way);
  if (!line) lines.set(way, (line = smooth(way.through, way.round)));
  return line;
}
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
