import type { District } from './district';

/**
 * The cove, the boat houses, the sea gate, the bay, the headland, the dunes, the far fields, the east highway.
 *
 * Nobody has dressed it yet: its houses have what the houses of their quarter have everywhere (dressHousesStories.ts), and
 * its streets and roads have nothing. How to begin: docs/valley-districts.md.
 */
export const coast: District = {
  name: 'coast',
  title: 'The cove, the boat houses, the sea gate, the bay, the headland, the dunes, the far fields, the east highway',
  ground: [[480, -480, 1720, 200], [280, 200, 1720, 2000]],
  // Its quarters: cove (the fishers' houses, and the boat houses with their gable to the lane) and farms (on the river road).
  stories: {},
  *lay() {},
};
