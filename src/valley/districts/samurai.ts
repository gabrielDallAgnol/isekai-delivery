import type { District } from './district';

/**
 * The samurai quarter, the merchants' west end, the castle grounds between the moats, the craftsmen round them.
 *
 * Nobody has dressed it yet: its houses have what the houses of their quarter have everywhere (dressHousesStories.ts), and
 * its streets and roads have nothing. How to begin: docs/valley-districts.md.
 */
export const samurai: District = {
  name: 'samurai',
  title: "The samurai quarter, the merchants' west end, the castle grounds between the moats, the craftsmen round them",
  ground: [[-720, -1400, -480, -480], [-480, -1400, -200, -800], [-200, -1360, 200, -800], [200, -1280, 400, -800]],
  // Its quarters: samurai (long houses, gates and walls), merchants (west of Horse Street) and craftsmen (round the outer moat, and the lanes east of it as far as Willow Boulevard).
  stories: {},
  *lay() {},
};
