import type { District } from './district';

/**
 * The merchants' and craftsmen's east, Willow Boulevard, the canal, the harbour quarter, the great quay, Fan Island.
 *
 * Nobody has dressed it yet: its houses have what the houses of their quarter have everywhere (dressHousesStories.ts), and
 * its streets and roads have nothing. How to begin: docs/valley-districts.md.
 */
export const harbour: District = {
  name: 'harbour',
  title: "The merchants' and craftsmen's east, Willow Boulevard, the canal, the harbour quarter, the great quay, Fan Island",
  ground: [[400, -1360, 1720, -480]],
  // Its quarters: harbour (storehouses with their gable to the street, the quay's wall), fan (the island's houses), inns (Willow Boulevard) and craftsmen (Long Street's and Paper Street's east end).
  stories: {},
  *lay() {},
};
