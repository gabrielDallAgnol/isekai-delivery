/**
 * The places that the water, the woods and the car's rescue have to agree on with the shape of the land (shape.ts).
 * No three.js here, and nothing is worked out, so that anyone can ask. (shape.ts has the same numbers for the bake.
 * They are not read from there: that would work the whole valley out again in the page.)
 */

/** The castle's two moats: rings of water between these distances from the keep. */
export const MOATS = [
  { from: 104, to: 134 },
  { from: 268, to: 308 },
] as const;
/** The white mountain's top. */
export const PEAK = { x: -1945, z: -1600 } as const;
