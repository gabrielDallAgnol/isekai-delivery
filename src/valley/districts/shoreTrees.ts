/**
 * Trees that have a place of their own round the post town and along the coast. The woods plant them (woodsPlan.ts): where houses are near
 * nothing else grows, and here a tree is what a driver steers by. x, z and size.
 */
type Placed = Array<[x: number, z: number, size: number]>;

/**
 * Where the maples are red all year, as x, z and how far: at the outside of the first bend after the red gate, so that
 * somebody's first look at the valley has something in it that burns, and round the shrine of the old pine, where the way
 * comes past them again.
 */
export const RED_GARDENS: Array<[x: number, z: number, radius: number]> = [
  [60, 266, 58],
  [22, 172, 48],
  // The one at the end of Miso Street.
  [-108, -509, 14],
];

const FIRST_BEND: Placed = [[25, 298, 1.15], [41, 293, 1.4], [58, 283, 1.3], [77, 262, 1.5], [83, 247, 1.35], [93, 256, 1.55], [72, 276, 1.2], [88, 271, 1.3], [79, 233, 1.1], [101, 243, 1.25]];
const AT_THE_SHRINE: Placed = [[39, 158, 1.45], [38, 174, 1.35], [31, 184, 1.1], [31, 147, 1.15], [48, 166, 1.3], [-13, 168, 1.25], [-11, 153, 1.0], [-19, 180, 1.1], [6, 206, 1.25], [17, 217, 1.1], [-5, 196, 1.05], [28, 228, 0.95]];

/** Two willows on either bank at the plank bridge, whose twigs hang into the picture of the town's gate from both sides. */
const AT_THE_BRIDGE: Placed = [[-13, 137, 1.2], [15, 135, 1.3], [-27, 133, 1.05], [31, 137, 1.1]];

/**
 * The river road where it goes along the town: a willow and a cherry in turn on the river's side of it, twenty-odd metres from
 * one to the next, so that thirty seconds of straight road have a beat, and pink snow in spring. None stands before the
 * castle's bridge, the boathouse, the mill or the barges, whose masts are to be seen over the bank.
 */
const FREE: Array<[from: number, to: number]> = [[-372, -298], [-140, -82], [-30, 112], [246, 314], [322, 400]];
const riverside: Placed = [];
for (let x = -462, i = 0; x < 548; x += 23 + 3 * Math.sin(i * 2.4), i++) if (!FREE.some(([a, b]) => x > a && x < b)) riverside.push([Math.round(x * 10) / 10, -357.5 - 2 * Math.abs(Math.sin(i * 1.7)), 1 + 0.12 * Math.sin(i * 3.1)]);

/**
 * At the south ends of the side streets of Long Street, across the great ring, where they ended on a fence and a field:
 * one large tree in the line of each. The street's two rows frame it from Long Street on, and no two that are next to
 * each other are alike. (Comb Street has the mouth of a short cut there, and the castle at its other end.)
 */
const AT_THE_ENDS = {
  pine: [[-325, -506.5, 1.9], [765, -529, 1.8]] as Placed,
  cherry: [[-215, -510.5, 1.9], [325, -487, 1.9], [655, -517.5, 1.8]] as Placed,
  maple: [[-108, -509, 1.9]] as Placed,
  willow: [[108, -491, 1.9], [545, -512, 1.8]] as Placed,
};

export const SHORE_TREES: Record<'cherry' | 'maple' | 'pine' | 'willow', Placed> = {
  maple: [...FIRST_BEND, ...AT_THE_SHRINE, ...AT_THE_ENDS.maple],
  willow: [...AT_THE_BRIDGE, ...riverside.filter((_, i) => i % 2 === 0), ...AT_THE_ENDS.willow],
  cherry: [...riverside.filter((_, i) => i % 2 === 1), ...AT_THE_ENDS.cherry],
  pine: AT_THE_ENDS.pine,
};
