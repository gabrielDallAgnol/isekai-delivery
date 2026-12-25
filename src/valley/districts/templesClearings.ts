/** Where nothing grows in the temple quarter (clearings.ts): x, z and how far. */
export type Clearing = readonly [x: number, z: number, radius: number];

/** The bend of the cherry climb from which the pagoda and the white mountain are seen one over the other: a gap in the rail, and no tree down the hill before it. */
export const CHERRY_VIEW: Clearing[] = [[553.5, -1474.5, 7]];
const DOWN_THE_HILL: Clearing[] = [[543, -1476, 11], [527, -1478, 14], [508, -1480, 14]];

export const TEMPLE_CLEARINGS: Clearing[] = [...CHERRY_VIEW, ...DOWN_THE_HILL];
