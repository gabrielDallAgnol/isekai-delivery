import * as THREE from 'three';
import type { Door } from '../labs/house/door';
import type { Fit } from '../labs/house/paintedScene';

/**
 * Where everything in the garage is, in metres. The eye stands over the origin and looks toward -z, as in every painted
 * scene. The grey block-out, the stand-in picture, the places that can be tapped, the parts on the rack and the
 * decorations all read these numbers, and the owner paints over a picture made from them: so the painting, the car and
 * the things put into the painting agree without any fitting. Change a number here and the guide has to be painted again.
 */

/** The painter's eye. (A wide one: on a phone held upright only the middle third of the picture is seen at once.) */
export const GARAGE_FIT: Fit = { height: 2.25, pitch: 10, fov: 68 };
/** The size of the guide in pixels, and so of the painting: a 4 to 3 picture as the image model makes one at 2K. */
export const PICTURE = { width: 2400, height: 1792 };

/** The room: its side walls, the wall the roller door is in, the top of its walls, and how far it runs behind the eye. */
export const ROOM = { left: -5.3, right: 5.3, far: -11.4, near: 1.5, wall: 3.5 };
export const DOOR: Door = { z: ROOM.far, left: -1.5, right: 1.5, top: 2.55 };
/** The steel turntable let into the floor: the car stands on it, and is turned on it to be looked at and to leave nose first. */
export const TABLE = { x: 0, z: -7.3, radius: 2.6 };

/** The desk with the old computer, against the door's wall on the left, its screen toward the eye. */
export const DESK = { x: -2.95, z: ROOM.far + 0.44, wide: 1.8, deep: 0.76, high: 0.76 };
export const SCREEN = { x: DESK.x + 0.12, y: 1.1, z: DESK.z + 0.17, wide: 0.5, high: 0.375 };

/** The rack of parts, against the door's wall on the right: two shelves of four places, and a top board for keepsakes. */
export const RACK = { x: 3.06, z: ROOM.far + 0.32, wide: 2.36, deep: 0.54, shelves: [0.22, 0.9], top: 1.58 };
/** The ninth part, the nitro bottle, is on the floor at the rack's left end, against the wall: the shelves are full. */
export const rackPlace = (index: number): THREE.Vector3 => index > 7 ? new THREE.Vector3(RACK.x - 1.33, 0, ROOM.far + 0.2) : new THREE.Vector3(RACK.x + ((index % 4) - 1.5) * 0.57, RACK.shelves[Math.floor(index / 4)], RACK.z + 0.14);

/** The living corner on the left: a raised floor of mats, two hands high, with paper doors along the wall behind it. */
export const STEP = { near: -5.6, far: -8.7, out: 1.25, high: 0.36 };

/**
 * What is painted in the room, as volumes on its floor: the plan that everything put into it has to fit round. Read off
 * the owner's painting through the eye it was painted from (a dot on the floor or on a wall is one place in metres).
 * [left, right, far, near, high], metres.
 */
export const PLAN: Record<string, [number, number, number, number, number]> = {
  mats: [-5.3, -3.95, -8.65, -5.3, STEP.high],
  barrel: [-5.06, -4.38, -9.36, -8.7, 0.88],
  desk: [-3.95, -2.05, -11.4, -10.6, 0.76],
  stool: [-3.34, -2.94, -10.48, -10.08, 0.5],
  rack: [RACK.x - 1.2, RACK.x + 1.2, -11.4, -10.78, RACK.top],
  post: [5.09, 5.3, -11.4, -11.15, 3.4],
  'post by the bench': [5.08, 5.3, -8.5, -8.1, 3.4],
  bench: [4.5, 5.3, -7.65, -4.3, 0.85],
  'shoe stone': [-4, -3.5, -7.3, -6.62, 0.12],
};
/** Kept clear: the car's ring, the way through the roller door, and the way through the curtained doorway. [left, right, far, near] */
export const CLEAR: Record<string, [number, number, number, number]> = {
  'the roller door': [-1.6, 1.6, -11.4, -9.9],
  'the doorway': [-5, -3.95, -11.4, -9.6],
};
/** The yellow ring painted round the turntable. */
export const RING = { x: 0, z: -7.2, radius: 2.9 };

/**
 * The places that decorations go in: each a piece of a wall, a shelf, or a piece of floor with a use. `turn` is the way
 * a thing there faces (0: toward the eye; a quarter turn: into the room from a side wall). What may go in each is said
 * with the things themselves (goods.ts, `goes`).
 */
export type SpotKind = 'poster' | 'shelf' | 'floor' | 'hook' | 'beam' | 'door' | 'table';
export type SpotName =
  | 'poster' | 'poster_b' | 'sign_desk' | 'over_rack' | 'high_left' | 'high_right'
  | 'shelf_a' | 'shelf_c' | 'shelf_b' | 'bench' | 'cushion' | 'tea' | 'mats'
  | 'niche' | 'window' | 'by_mats'
  | 'hook_a' | 'hook_b'
  | 'beam_far'
  | 'door' | 'table';
/** A piece of the painting that stands before a place, as the corners of its outline, in shares of the picture. */
export type Before = Array<[number, number]>;
export interface Spot {
  says: string;
  /** Which of the places there it is, if a pin has more than one. */
  tab?: string;
  kind: SpotKind;
  /** A hung thing's top, a standing thing's foot, a wall thing's middle. */
  at: THREE.Vector3;
  turn: number;
  /** It is a place against a wall: `at` is on the wall, and a thing has its back there. Else `at` is the middle of its foot. */
  wall?: true;
  before?: Before;
}
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const outline = (...dots: Array<[number, number]>): Before => dots.map(([x, y]) => [x / 2212, y / 1659]);
/** The right end of the rack; and the post by the bench with the bench itself. */
const RACK_END = outline([1200, 681], [1593, 683], [1593, 695], [1588, 696], [1576, 869], [1200, 869]);
const BENCH_END = outline([1899, 440], [1856, 826], [1829, 827], [1829, 839], [1850, 847], [1838, 969], [1846, 973], [2212, 1060], [2212, 440]);

/** The red tool chest at the near end of the mats. */
const CHEST = outline([0, 898], [38, 898], [43, 908], [68, 1112], [64, 1140], [0, 1160]);

const WALL = ROOM.far + 0.03;
export const SPOTS: Record<SpotName, Spot> = {
  poster: { says: 'Over the desk, left', tab: 'Left', kind: 'poster', at: at(-3.36, 1.93, WALL), turn: 0 },
  poster_b: { says: 'Over the desk, right', tab: 'Right', kind: 'poster', at: at(-2.42, 1.93, WALL), turn: 0 },
  sign_desk: { says: 'High over the desk', tab: 'High', kind: 'poster', at: at(-2.88, 2.86, WALL), turn: 0 },
  over_rack: { says: 'High over the rack', kind: 'poster', at: at(3.45, 2.86, WALL), turn: 0 },
  high_left: { says: 'Over the paper doors', kind: 'poster', at: at(ROOM.left + 0.05, 2.92, -6.35), turn: Math.PI / 2 },
  high_right: { says: 'Over the tools', kind: 'poster', at: at(ROOM.right - 0.05, 2.95, -6.5), turn: -Math.PI / 2 },
  shelf_a: { says: 'Rack, left', tab: 'Left', kind: 'shelf', at: at(RACK.x - 0.76, RACK.top, RACK.z + 0.04), turn: 0 },
  shelf_c: { says: 'Rack, middle', tab: 'Middle', kind: 'shelf', at: at(RACK.x, RACK.top, RACK.z + 0.04), turn: 0 },
  shelf_b: { says: 'Rack, right', tab: 'Right', kind: 'shelf', at: at(RACK.x + 0.76, RACK.top, RACK.z + 0.04), turn: 0 },
  bench: { says: 'Workbench', kind: 'shelf', at: at(4.95, 0.88, -6.82), turn: 0 },
  cushion: { says: 'Red cushion', tab: 'Cushion', kind: 'shelf', at: at(-4.62, 0.43, -6.62), turn: 0 },
  tea: { says: 'Tea table', tab: 'Tea table', kind: 'shelf', at: at(-4.4, 0.62, -7.44), turn: 0 },
  mats: { says: 'On the mats', tab: 'Mats', kind: 'floor', at: at(-4.67, STEP.high, -5.7), turn: 0, before: CHEST },
  // Between the rack and the corner post, back to the wall: as wide as one tall machine.
  niche: { says: 'Beside the rack', kind: 'floor', at: at(4.68, 0, ROOM.far + 0.04), turn: 0, wall: true, before: RACK_END },
  // Under the window, back to the side wall, looking into the room.
  window: { says: 'Under the window', kind: 'floor', at: at(ROOM.right - 0.03, 0, -9.46), turn: -Math.PI / 2, wall: true, before: BENCH_END },
  by_mats: { says: 'At the end of the mats', kind: 'floor', at: at(-3.52, 0, -8.28), turn: 0 },
  // (The cord lies over the upturned tip of the painted hook.)
  hook_a: { says: 'Far hook', tab: 'Far', kind: 'hook', at: at(-5.17, 2.202, -10.328), turn: 0 },
  hook_b: { says: 'Near hook', tab: 'Near', kind: 'hook', at: at(-5.17, 2.203, -9.331), turn: 0 },
  beam_far: { says: 'Under the beam', kind: 'beam', at: at(0, 3.42, -8.41), turn: 0 },
  door: { says: 'Roller door', kind: 'door', at: at((DOOR.left + DOOR.right) / 2, DOOR.top / 2, DOOR.z), turn: 0 },
  table: { says: 'Turntable', kind: 'table', at: at(TABLE.x, 0, TABLE.z), turn: 0 },
};
/** The middle of a thing's foot: its place, or half as far out from the wall it stands against as it reaches from there. */
export const footOf = ({ at: p, turn, wall }: Pick<Spot, 'at' | 'turn' | 'wall'>, reach: number): THREE.Vector3 =>
  wall ? new THREE.Vector3(p.x + Math.sin(turn) * (reach / 2), p.y, p.z + Math.cos(turn) * (reach / 2)) : p.clone();

/** The pins on the picture: each is one place to go, with the one or more spots that are there, and where its mark stands. */
export type PlaceName = 'door' | 'table' | 'desk_wall' | 'rack_wall' | 'left_wall' | 'right_wall' | 'rack' | 'bench' | 'mats' | 'left_floor' | 'niche' | 'window' | 'hooks' | 'beams';
export const PLACES: Array<{ name: PlaceName; title: string; spots: SpotName[]; pin?: THREE.Vector3 }> = [
  { name: 'beams', title: 'Beam', spots: ['beam_far'], pin: at(0, 3.12, ROOM.far + 3.4) },
  { name: 'left_wall', title: 'Side wall', spots: ['high_left'], pin: at(ROOM.left + 0.05, 2.42, -6.35) },
  { name: 'hooks', title: 'Hooks', spots: ['hook_b', 'hook_a'], pin: at(ROOM.left + 0.12, 2.05, -9.85) },
  { name: 'desk_wall', title: 'Wall', spots: ['poster', 'poster_b', 'sign_desk'], pin: at(-2.9, 2.3, ROOM.far) },
  { name: 'door', title: 'Roller door', spots: ['door'], pin: at(0, 2.05, DOOR.z) },
  { name: 'rack_wall', title: 'Wall', spots: ['over_rack'], pin: at(3.45, 2.6, ROOM.far) },
  { name: 'right_wall', title: 'Side wall', spots: ['high_right'], pin: at(ROOM.right - 0.05, 2.42, -6.5) },
  { name: 'mats', title: 'Mats', spots: ['cushion', 'mats', 'tea'], pin: at(-4.6, 0.62, -6.3) },
  { name: 'left_floor', title: 'End of the mats', spots: ['by_mats'], pin: at(-3.52, 0.25, -8.28) },
  { name: 'table', title: 'Turntable', spots: ['table'], pin: at(0, 0, TABLE.z + TABLE.radius * 0.93) },
  { name: 'rack', title: 'Rack', spots: ['shelf_a', 'shelf_c', 'shelf_b'], pin: at(RACK.x - 0.2, RACK.top - 0.3, RACK.z + 0.1) },
  { name: 'niche', title: 'Beside the rack', spots: ['niche'], pin: at(4.68, 0.95, -11) },
  { name: 'window', title: 'Under the window', spots: ['window'], pin: at(4.85, 0.45, -9.3) },
  { name: 'bench', title: 'Workbench', spots: ['bench'], pin: at(4.88, 1.1, -6.74) },
];
export const placeOf = (spot: SpotName) => PLACES.find((p) => p.spots.includes(spot))!;
export const SPOT_NAMES = Object.keys(SPOTS) as SpotName[];

/** The painter's own camera, for making pictures of the room. */
export function garageCamera(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(GARAGE_FIT.fov, PICTURE.width / PICTURE.height, 0.3, 400);
  camera.position.set(0, GARAGE_FIT.height, 0);
  camera.rotation.set(-THREE.MathUtils.degToRad(GARAGE_FIT.pitch), 0, 0);
  camera.updateMatrixWorld();
  return camera;
}
