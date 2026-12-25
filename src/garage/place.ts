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
export const rackPlace = (index: number): THREE.Vector3 => new THREE.Vector3(RACK.x + ((index % 4) - 1.5) * 0.57, RACK.shelves[Math.floor(index / 4)], RACK.z + 0.14);

/** The living corner on the left: a raised floor of mats, two hands high, with paper doors along the wall behind it. */
export const STEP = { near: -5.6, far: -8.7, out: 1.25, high: 0.36 };

/** The fixed places that decorations go in. `turn` is the way a cut-out hung there faces (0: toward the eye). */
export type SpotKind = 'poster' | 'shelf' | 'floor' | 'hook' | 'beam' | 'door' | 'table';
export type SpotName =
  | 'poster' | 'over_rack' | 'high_left' | 'high_right'
  | 'shelf_a' | 'shelf_c' | 'shelf_b' | 'bench' | 'cushion'
  | 'corner' | 'by_mats' | 'by_bench'
  | 'hook_a' | 'hook_b'
  | 'beam_far' | 'beam_near'
  | 'door' | 'table';
export interface Spot {
  says: string;
  /** Which of the places there it is, if a pin has more than one. */
  tab?: string;
  kind: SpotKind;
  /** A hung thing's top, a standing thing's foot, a wall thing's middle. */
  at: THREE.Vector3;
  turn: number;
  /** How large things are there, against their own size (1 if not said). */
  size?: number;
}
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const MATS = (STEP.near + STEP.far) / 2;
export const SPOTS: Record<SpotName, Spot> = {
  poster: { says: 'Over the desk', kind: 'poster', at: at(DESK.x + 0.1, 2.36, ROOM.far + 0.03), turn: 0 },
  over_rack: { says: 'Over the rack', kind: 'poster', at: at(RACK.x + 0.3, 2.52, ROOM.far + 0.03), turn: 0 },
  high_left: { says: 'Over the paper doors', kind: 'poster', at: at(ROOM.left + 0.05, 2.92, -6.35), turn: Math.PI / 2, size: 0.95 },
  high_right: { says: 'Over the tools', kind: 'poster', at: at(ROOM.right - 0.05, 2.95, -6.5), turn: -Math.PI / 2, size: 0.95 },
  shelf_a: { says: 'Rack, left', tab: 'Left', kind: 'shelf', at: at(RACK.x - 0.74, RACK.top, RACK.z + 0.1), turn: 0, size: 1.3 },
  shelf_c: { says: 'Rack, middle', tab: 'Middle', kind: 'shelf', at: at(RACK.x, RACK.top, RACK.z + 0.1), turn: 0, size: 1.3 },
  shelf_b: { says: 'Rack, right', tab: 'Right', kind: 'shelf', at: at(RACK.x + 0.74, RACK.top, RACK.z + 0.1), turn: 0, size: 1.3 },
  bench: { says: 'Workbench', kind: 'shelf', at: at(ROOM.right - 0.42, 0.92, -6.84), turn: -0.6, size: 1.15 },
  cushion: { says: 'Red cushion', kind: 'shelf', at: at(ROOM.left + 0.72, STEP.high + 0.09, MATS + 0.52), turn: 0.5, size: 1.2 },
  corner: { says: 'Under the window', kind: 'floor', at: at(4.4, 0, -9.6), turn: -0.25 },
  by_mats: { says: 'By the mats', kind: 'floor', at: at(-3, 0, -6.2), turn: 0.35 },
  by_bench: { says: 'By the bench', kind: 'floor', at: at(3.2, 0, -5.4), turn: -0.35 },
  hook_a: { says: 'Far hook', tab: 'Far', kind: 'hook', at: at(ROOM.left + 0.12, 2.15, -10.35), turn: Math.PI / 2 - 0.5 },
  hook_b: { says: 'Near hook', tab: 'Near', kind: 'hook', at: at(ROOM.left + 0.12, 2.15, -9.35), turn: Math.PI / 2 - 0.5 },
  beam_far: { says: 'Behind the lamps', tab: 'Back', kind: 'beam', at: at(0, ROOM.wall - 0.12, ROOM.far + 3.4), turn: 0 },
  beam_near: { says: 'Nearest beam', tab: 'Front', kind: 'beam', at: at(0, ROOM.wall - 0.12, ROOM.far + 6.6), turn: 0, size: 0.74 },
  door: { says: 'Roller door', kind: 'door', at: at((DOOR.left + DOOR.right) / 2, DOOR.top / 2, DOOR.z), turn: 0 },
  table: { says: 'Turntable', kind: 'table', at: at(TABLE.x, 0, TABLE.z), turn: 0 },
};
/** The pins on the picture: each is one place to go, with the one or more spots that are there, and where its mark stands. */
export type PlaceName = 'door' | 'table' | 'desk_wall' | 'rack_wall' | 'left_wall' | 'right_wall' | 'rack' | 'bench' | 'cushion' | 'left_floor' | 'right_floor' | 'window' | 'hooks' | 'beams';
export const PLACES: Array<{ name: PlaceName; title: string; spots: SpotName[]; pin?: THREE.Vector3 }> = [
  { name: 'beams', title: 'Beams', spots: ['beam_far', 'beam_near'], pin: at(0, 3.12, ROOM.far + 3.4) },
  { name: 'left_wall', title: 'Side wall', spots: ['high_left'], pin: at(ROOM.left + 0.05, 2.42, -6.35) },
  { name: 'hooks', title: 'Hooks', spots: ['hook_b', 'hook_a'], pin: at(ROOM.left + 0.12, 1.95, -9.85) },
  { name: 'desk_wall', title: 'Wall', spots: ['poster'] },
  { name: 'door', title: 'Roller door', spots: ['door'], pin: at(0, 2.05, DOOR.z) },
  { name: 'rack_wall', title: 'Wall', spots: ['over_rack'], pin: at(RACK.x + 0.3, 2.62, ROOM.far) },
  { name: 'right_wall', title: 'Side wall', spots: ['high_right'], pin: at(ROOM.right - 0.05, 2.42, -6.5) },
  { name: 'cushion', title: 'Cushion', spots: ['cushion'], pin: at(ROOM.left + 0.72, STEP.high + 0.25, MATS + 0.52) },
  { name: 'left_floor', title: 'Floor', spots: ['by_mats'], pin: at(-3, 0.35, -6.2) },
  { name: 'table', title: 'Turntable', spots: ['table'], pin: at(0, 0, TABLE.z + TABLE.radius * 0.93) },
  { name: 'rack', title: 'Rack', spots: ['shelf_a', 'shelf_c', 'shelf_b'], pin: at(RACK.x - 0.2, RACK.top - 0.3, RACK.z + 0.1) },
  { name: 'window', title: 'Corner', spots: ['corner'], pin: at(4.4, 0.4, -9.6) },
  { name: 'right_floor', title: 'Floor', spots: ['by_bench'], pin: at(3.2, 0.35, -5.4) },
  { name: 'bench', title: 'Workbench', spots: ['bench'], pin: at(ROOM.right - 0.42, 1.1, -6.84) },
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
