import type { District } from './district';

/**
 * The terraces, the tea, the steep-roofed hamlet, the bamboo, the shrine touge, the gate road, the stilt temple, the maple hairpins, the cliff shrine, the silver grass, the southern woods, the west fields and the west highway.
 *
 * Nobody has dressed it yet: its houses have what the houses of their quarter have everywhere (dressHousesStories.ts), and
 * its streets and roads have nothing. How to begin: docs/valley-districts.md.
 */
export const hills: District = {
  name: 'hills',
  title: 'The terraces, the tea, the steep-roofed hamlet, the bamboo, the shrine touge, the gate road, the stilt temple, the maple hairpins, the cliff shrine, the silver grass, the southern woods, the west fields and the west highway',
  ground: [[-2800, -560, -720, -480], [-2800, -480, -480, 2000], [-480, 200, -240, 2000], [-240, 560, 280, 2000]],
  // Its quarters: farms (each house stands by itself: `free`) and tea (the tea houses on the passes, which do too).
  stories: {},
  *lay() {},
};
