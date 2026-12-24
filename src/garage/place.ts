import * as THREE from 'three';
import type { Door } from '../labs/house/door';
import type { Fit } from '../labs/house/paintedScene';

/**
 * Where everything in the garage is, in metres. The eye stands over the origin and looks toward -z, as in every painted
 * scene. The grey block-out, the stand-in picture, the places that can be tapped, the parts on the rack and the
 * decorations all read these numbers, and the owner paints over a picture made from them: so the painting, the car and
 * the things put into the painting agree without any fitting. Change a number here and the guide has to be painted again.
 */

/** The painter's eye. */
export const GARAGE_FIT: Fit = { height: 2.05, pitch: 9, fov: 50 };
/** The size of the guide in pixels, and so of the painting: a 4 to 3 picture as the image model makes one at 2K. */
export const PICTURE = { width: 2400, height: 1792 };

/** The room: its side walls, the wall the roller door is in, the top of its walls, and how far it runs behind the eye. */
export const ROOM = { left: -3.7, right: 3.7, far: -10.4, near: 1.5, wall: 2.95 };
export const DOOR: Door = { z: ROOM.far, left: -1.4, right: 1.4, top: 2.3 };
/** The steel turntable let into the floor: the car stands on it, and is turned on it to be looked at and to leave nose first. */
export const TABLE = { x: 0, z: -6.85, radius: 2.45 };

/** The desk with the old computer, against the door's wall on the left, its screen toward the eye. */
export const DESK = { x: -2.68, z: ROOM.far + 0.42, wide: 1.7, deep: 0.72, high: 0.74 };
export const SCREEN = { x: DESK.x + 0.05, y: 1.06, z: DESK.z + 0.16, wide: 0.44, high: 0.33 };

/** The rack of parts, against the door's wall on the right: two shelves of three places, and a top board for keepsakes. */
export const RACK = { x: 2.68, z: ROOM.far + 0.3, wide: 1.78, deep: 0.5, shelves: [0.22, 0.86], top: 1.5 };
export const rackPlace = (index: number): THREE.Vector3 => new THREE.Vector3(RACK.x + ((index % 3) - 1) * 0.58, RACK.shelves[Math.floor(index / 3)], RACK.z + 0.14);

/** The fixed places that decorations go in. `turn` is the way a cut-out hung there faces (0: toward the eye). */
export type SpotName = 'poster' | 'hook_a' | 'hook_b' | 'shelf_a' | 'shelf_b' | 'corner';
export interface Spot {
  says: string;
  kind: 'poster' | 'hook' | 'shelf' | 'floor';
  /** A hung thing's top, a standing thing's foot, a poster's middle. */
  at: THREE.Vector3;
  turn: number;
}
export const SPOTS: Record<SpotName, Spot> = {
  poster: { says: 'Over the desk', kind: 'poster', at: new THREE.Vector3(DESK.x + 0.1, 2.08, ROOM.far + 0.03), turn: 0 },
  shelf_a: { says: 'Shelf, left', kind: 'shelf', at: new THREE.Vector3(RACK.x - 0.42, RACK.top + 0.03, RACK.z + 0.1), turn: 0 },
  shelf_b: { says: 'Shelf, right', kind: 'shelf', at: new THREE.Vector3(RACK.x + 0.42, RACK.top + 0.03, RACK.z + 0.1), turn: 0 },
  hook_a: { says: 'Left wall, far hook', kind: 'hook', at: new THREE.Vector3(ROOM.left + 0.12, 2.0, -9.25), turn: Math.PI / 2 - 0.5 },
  hook_b: { says: 'Left wall, near hook', kind: 'hook', at: new THREE.Vector3(ROOM.left + 0.12, 2.0, -8.2), turn: Math.PI / 2 - 0.5 },
  corner: { says: 'Floor, right corner', kind: 'floor', at: new THREE.Vector3(ROOM.right - 0.45, 0, -8.35), turn: -0.25 },
};
export const SPOT_NAMES = Object.keys(SPOTS) as SpotName[];

/** The painter's own camera, for making pictures of the room. */
export function garageCamera(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(GARAGE_FIT.fov, PICTURE.width / PICTURE.height, 0.3, 400);
  camera.position.set(0, GARAGE_FIT.height, 0);
  camera.rotation.set(-THREE.MathUtils.degToRad(GARAGE_FIT.pitch), 0, 0);
  camera.updateMatrixWorld();
  return camera;
}
