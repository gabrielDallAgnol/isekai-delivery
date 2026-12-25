import type { District } from './district';

/**
 * The temple quarter, the festival ground, cherry hill, the gold pavilion, the north end of Willow Boulevard.
 *
 * Nobody has dressed it yet: its houses have what the houses of their quarter have everywhere (dressHousesStories.ts), and
 * its streets and roads have nothing. How to begin: docs/valley-districts.md.
 */
export const temples: District = {
  name: 'temples',
  title: 'The temple quarter, the festival ground, cherry hill, the gold pavilion, the north end of Willow Boulevard',
  ground: [[-720, -1720, -200, -1400], [-200, -1720, 200, -1360], [200, -1720, 400, -1280], [400, -1720, 760, -1360]],
  // Its quarters: temple (walls, gates and halls, with houses between them), inns (Willow Boulevard north of Blossom Street) and craftsmen (Moss Lane's south end).
  stories: {},
  *lay() {},
};
