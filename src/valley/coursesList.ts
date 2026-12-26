/**
 * The roads one drives for the driving: which they are, in which order, and what has to be done for their marks. What a
 * road with a mark is worth, and what the numbers were measured with, is in docs/courses.md. No three.js here: the test
 * bench reads this file too (`npm run bench -- courses`).
 */
export type CourseName = 'grass' | 'avenue' | 'headland' | 'maple' | 'shrine_down' | 'shrine_up' | 'cloud' | 'mountain';
/** A stretch of a road of the valley, by its name: from the point of it nearest to the one place to that nearest to the other. */
export type Stretch = [road: string, from: [x: number, z: number], to: [x: number, z: number]];
/** What the better, the good and the plain mark ask for, in this order: as the deliveries have it (jobsList.ts). */
export type Three = [number, number, number];

export interface CourseDef {
  name: CourseName;
  title: string;
  /** Where it goes and what is good about it, in a sentence. */
  says: string;
  along: Stretch[];
  /** It ends where it began: whoever goes on has begun it again. */
  round?: boolean;
  /** So far along those stretches its two pairs of poles stand, metres from their beginning and from their end. Before the first is where one rolls up to it, behind the last where one runs out. */
  from?: number;
  to?: number;
  /** It goes through the town: the poles stand close by the houses. */
  street?: boolean;
  /** Seconds, and points. */
  clock: Three;
  slide: Three;
}

export const COURSES: CourseDef[] = [
  {
    name: 'grass', title: 'The silver grass round', says: 'From below the red gate through the grass, along the ring, and home between the fields.',
    along: [['The grass road', [0, 600], [232, 1293]], ['The valley ring', [232, 1290], [-260, 1290]], ['The west fields road', [-260, 1292], [-313, 610]], ['The hay road', [-313, 593], [0, 594]]],
    round: true, clock: [76, 86, 107], slide: [500, 250, 150],
  },
  {
    name: 'avenue', title: 'The long streets', says: 'Over the five arches, through the city gate, and by the longest streets to the blossoms.',
    along: [['The great avenue', [0, -314], [0, -630]], ['Long Street', [18, -636], [425, -624]], ['Willow Boulevard', [425, -624], [492, -1268]], ['Blossom Street', [492, -1268], [798, -1334]]],
    street: true, clock: [51, 58, 73], slide: [480, 270, 150],
  },
  {
    name: 'headland', title: 'The headland and the dunes', says: 'Round the cape with the sea on both sides, and out over the sand.',
    along: [['The headland road', [1098, 799], [1122, 1050]], ['Over the sand', [1125, 1050], [677, 1335]]],
    clock: [47, 53, 66], slide: [1500, 1100, 550],
  },
  {
    name: 'maple', title: 'The maple hairpins', says: 'Six bends up through the maples, and a long fast way down.',
    along: [['The maple hairpins', [-337, 1304], [240, 1295]]],
    from: 92, clock: [56, 63, 79], slide: [3000, 2200, 1300],
  },
  {
    name: 'shrine_down', title: 'The shrine touge, down', says: 'Over the ridge, and down bend after bend to the temple.',
    along: [['The shrine touge', [-1207, 500], [-1104, 936]]],
    to: 46, clock: [73, 82, 103], slide: [9000, 5000, 3200],
  },
  {
    name: 'shrine_up', title: 'The shrine touge, up', says: 'The same road from its foot: every bend is another one now.',
    along: [['The shrine touge', [-1104, 936], [-1207, 500]]],
    to: 46, clock: [73, 82, 103], slide: [7500, 5000, 3200],
  },
  {
    name: 'cloud', title: 'The cloud road', says: 'Hairpins above the clouds, and then down to the lake as fast as you dare.',
    along: [['The cloud road', [-1206, -1600], [-1400, -889]]],
    clock: [40, 45, 56], slide: [2100, 1600, 800],
  },
  {
    name: 'mountain', title: 'Round the white mountain', says: 'All the way round it: the moor, the snow, the old lava and the lake.',
    along: [['The white mountain road', [-1248, -1094], [-1248, -1094]]],
    round: true, clock: [133, 150, 188], slide: [5600, 2600, 1000],
  },
];
export const courseNamed = (name: string): CourseDef | undefined => COURSES.find((c) => c.name === name);

/** What a mark is worth that is had for the first time, yen, the best first: more for the slide, which is the harder of the two. All eight roads together come to some eight good deliveries; had once, a mark pays nothing again. */
export const PAYS: Record<'clock' | 'slide', Three> = { clock: [2000, 1200, 800], slide: [4000, 2500, 1500] };
