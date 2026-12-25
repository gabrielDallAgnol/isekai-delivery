import type { RoadPoint } from '../look/ground';
import { winding } from './line';

/**
 * Where the town's streets run, in numbers: the town is laid out along them (plan.ts), and the plan of the whole valley
 * joins its own roads to them (map/valley.ts). They are here by themselves so that both read the same ones.
 */

export const STREET = 12;
/** The cross street, the lanes behind, and the loop round the town. */
export const CROSS_WIDE = 11;
export const LANE = 8;
export const LOOP = 13;
/** Nothing is built this near a corner where two streets meet, past the streets' own edges: it is seen round, and cut. */
export const CORNER = 4.5;
/** The built-up stretch of the main street, the cross street's place on it, and how far that street runs each way. */
export const SOUTH = 96;
export const NORTH = -124;
export const CROSS = -12;
export const CROSS_REACH = 80;
/** The loop, as places it passes through: out of each gate and across each end of the cross street, swinging in and out on the way so that no stretch of it is only straight. */
const LOOP_BY: RoadPoint[] = [
  { x: 0, z: 119 },
  { x: 42, z: 116 },
  { x: 78, z: 96 },
  { x: 92, z: 58 },
  { x: 86, z: 20 },
  { x: 91, z: -16 },
  { x: 98, z: -58 },
  { x: 88, z: -104 },
  { x: 72, z: -140 },
  { x: 36, z: -160 },
  { x: 0, z: -156 },
  { x: -36, z: -162 },
  { x: -72, z: -146 },
  { x: -90, z: -108 },
  { x: -86, z: -66 },
  { x: -93, z: -24 },
  { x: -88, z: 18 },
  { x: -94, z: 56 },
  { x: -80, z: 94 },
  { x: -44, z: 114 },
];
/** The two lanes behind the main street, and the two that join them. */
export const WEST = -50;
export const EAST = 58;

/** The loop round the town, closed. */
export const loopRoad = (): RoadPoint[] => winding([...LOOP_BY, LOOP_BY[0]], 4, true);

/** The highway from the south gate up into the hills, in bends. */
export const passRoad = (): RoadPoint[] =>
  winding([
    { x: 0, z: SOUTH },
    { x: 0, z: SOUTH + 26 },
    { x: 0, z: SOUTH + 56 },
    { x: 9, z: SOUTH + 88 },
    { x: 36, z: SOUTH + 112 },
    { x: 60, z: SOUTH + 142 },
    { x: 46, z: SOUTH + 176 },
    { x: 8, z: SOUTH + 194 },
    { x: -34, z: SOUTH + 206 },
    { x: -58, z: SOUTH + 234 },
    { x: -44, z: SOUTH + 268 },
    { x: -8, z: SOUTH + 284 },
    { x: 28, z: SOUTH + 298 },
    { x: 42, z: SOUTH + 330 },
    { x: 24, z: SOUTH + 364 },
    { x: 0, z: SOUTH + 396 },
  ]);

/** How far the two old roads run on past the last house. */
export const OLD_ROADS_RUN_ON = 190;

/** Every road of the town as a line and a width, as the town itself has them (TownPlan.roads). */
export function townRoads(): Array<{ name: string; points: RoadPoint[]; width: number; round?: boolean }> {
  const on = OLD_ROADS_RUN_ON;
  return [
    { name: 'The old main street', points: [{ x: 0, z: NORTH - on }, ...passRoad()], width: STREET },
    { name: 'The old cross street', points: [{ x: -CROSS_REACH - on, z: CROSS }, { x: CROSS_REACH + on, z: CROSS }], width: CROSS_WIDE },
    { name: 'The west lane', points: [{ x: WEST, z: NORTH + 14 }, { x: WEST, z: SOUTH - 14 }], width: LANE },
    { name: 'The east lane', points: [{ x: EAST, z: NORTH + 14 }, { x: EAST, z: SOUTH - 14 }], width: LANE },
    { name: 'The south lane', points: [{ x: WEST - 4, z: 46 }, { x: EAST + 4, z: 46 }], width: LANE },
    { name: 'The north lane', points: [{ x: WEST - 4, z: -78 }, { x: EAST + 4, z: -78 }], width: LANE },
    { name: 'The old loop', points: loopRoad(), width: LOOP, round: true },
  ];
}
