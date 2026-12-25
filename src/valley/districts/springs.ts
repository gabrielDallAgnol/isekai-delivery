import type { District } from './district';

/**
 * The hot springs, the white mountain, the lake, the falls, the moor, the northern cliffs.
 *
 * Nobody has dressed it yet: its houses have what the houses of their quarter have everywhere (dressHousesStories.ts), and
 * its streets and roads have nothing. How to begin: docs/valley-districts.md.
 */
export const springs: District = {
  name: 'springs',
  title: 'The hot springs, the white mountain, the lake, the falls, the moor, the northern cliffs',
  ground: [[-2800, -2520, -720, -560], [-720, -2520, 760, -1720], [760, -2520, 1720, -1360]],
  // Its quarters: springs (the inns along Steam Street and the springs ring).
  stories: {},
  *lay() {},
};
