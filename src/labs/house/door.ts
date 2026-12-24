import * as THREE from 'three';
import { toonMaterial } from '../../look/toon';
import type { Fit } from './paintedScene';
import { pictureTexture } from './pictures';

/**
 * The door of a painted scene. A scene is one flat picture, so a door in it is only paint; the car can still drive
 * through it, because the lab knows where on the picture the door is and builds, unseen, what a door needs:
 *
 *   the wall     a sheet on the wall's own plane that is drawn into depth and not into colour, with a hole where the
 *                door is. Whatever of the car has passed the plane is hidden, except what shows through the hole. The
 *                eye sees the picture's own wall there, so the car goes behind it.
 *   the dark     behind the wall of a house seen from outside, sheets of shadow one behind another and a last one that
 *                nothing shows through: the car is swallowed as it drives in.
 *   the opening  on a copy of the picture, the door's leaves painted over as an open, dark doorway.
 *   the leaves   the painter's own two door leaves, cut from the picture and hung in the opening, so the door is
 *                shut as it was painted until the car comes near, and then slides apart.
 *
 * Where the door is, is four numbers kept beside the picture's fit (public/art/house/<slot>.json), each a share of
 * the picture: the opening's left edge, right edge and top edge, and the line where the wall meets the ground.
 * With the fit they give the wall's distance from the eye and the door's place on it in metres.
 */

/** The four numbers, as they are kept: shares of the picture's width (left, right) and of its height (top, foot). */
export interface DoorNumbers {
  door_left: number;
  door_right: number;
  door_top: number;
  wall_foot: number;
}
export const DOOR_KEYS = ['door_left', 'door_right', 'door_top', 'wall_foot'] as const;

/** A door on its wall's plane, in the scene's own metres: the eye stands over the origin and looks toward -z. */
export interface Door {
  /** Where the wall's plane crosses the ground (negative: it is in front of the eye). */
  z: number;
  /** The opening's two sides and its top. */
  left: number;
  right: number;
  top: number;
}

/** The door's numbers out of what is kept beside a picture, or null if they are not all there or make no door. */
export function readDoor(kept: Record<string, number> | null | undefined): DoorNumbers | null {
  if (!kept) return null;
  for (const key of DOOR_KEYS) if (typeof kept[key] !== 'number' || !(kept[key] >= 0 && kept[key] <= 1)) return null;
  const { door_left, door_right, door_top, wall_foot } = kept;
  if (door_right - door_left < 0.005 || wall_foot - door_top < 0.005) return null;
  return { door_left, door_right, door_top, wall_foot };
}

/** The way the eye looks at a point of the picture (u from its left, v from its top), in the scene's own axes. */
function sightLine(u: number, v: number, fit: Fit, aspect: number): THREE.Vector3 {
  const half = Math.tan(THREE.MathUtils.degToRad(fit.fov) / 2);
  return new THREE.Vector3((2 * u - 1) * half * aspect, (1 - 2 * v) * half, -1).applyAxisAngle(new THREE.Vector3(1, 0, 0), -THREE.MathUtils.degToRad(fit.pitch));
}

/**
 * Where the numbers put the door, for a picture of this shape (width over height) seen with this fit. Null when they
 * put it nowhere a car could use: the wall's foot at or above the horizon, a door narrower than a person.
 */
export function doorOnWall(numbers: DoorNumbers, fit: Fit, aspect: number): Door | null {
  const foot = sightLine(0.5, numbers.wall_foot, fit, aspect);
  if (foot.y > -1e-3) return null;
  const toGround = fit.height / -foot.y;
  const z = foot.z * toGround;
  const left = sightLine(numbers.door_left, numbers.wall_foot, fit, aspect).x * toGround;
  const right = sightLine(numbers.door_right, numbers.wall_foot, fit, aspect).x * toGround;
  const lintel = sightLine(0.5, numbers.door_top, fit, aspect);
  const top = fit.height + lintel.y * (z / lintel.z);
  if (!(z < -2 && z > -400) || right - left < 0.6 || top < 0.6) return null;
  return { z, left, right, top };
}

/** The other way: where a door that is known in metres lies on the picture. (A scene made in code knows its own door.) */
export function doorInPicture(door: Door, fit: Fit, aspect: number): DoorNumbers {
  const half = Math.tan(THREE.MathUtils.degToRad(fit.fov) / 2);
  const at = (x: number, y: number): [number, number] => {
    const seen = new THREE.Vector3(x, y - fit.height, door.z).applyAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(fit.pitch));
    return [0.5 + seen.x / -seen.z / (2 * half * aspect), 0.5 - seen.y / -seen.z / (2 * half)];
  };
  return { door_left: at(door.left, 0)[0], door_right: at(door.right, 0)[0], door_top: at(0, door.top)[1], wall_foot: at(0, 0)[1] };
}

/** The dark of an open doorway seen from the sun: its paint on the picture, and the unseen sheets behind it. */
const DARK = '#2a1c13';
/** The earthen floor just inside, where daylight still reaches. */
const FLOOR_IN_SHADE = '#8f7656';
/** How far behind the wall each sheet of shadow hangs (metres), and how much of what is behind it each one hides. */
const SHEETS: Array<[number, number]> = [
  [0.7, 0.3],
  [1.5, 0.42],
  [2.3, 0.55],
  [3.2, 1],
];
/** How much of the opening's height the floor inside takes, seen from a standing eye across a yard. */
const FLOOR_SHARE = 0.2;

/**
 * The picture with its door standing open: a copy, with the opening painted as the dark inside of the house, a little
 * lighter low down where daylight lies on the earthen floor. Only the opening is painted, so the posts and the beam
 * over the door (its frame) are the painter's own. The picture's file is never touched.
 */
export function openDoor(picture: HTMLCanvasElement, at: DoorNumbers): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = picture.width;
  out.height = picture.height;
  const g = out.getContext('2d')!;
  g.drawImage(picture, 0, 0);
  const x = at.door_left * out.width;
  const y = at.door_top * out.height;
  const w = (at.door_right - at.door_left) * out.width;
  const h = (at.wall_foot - at.door_top) * out.height;
  const shade = g.createLinearGradient(0, y, 0, y + h);
  shade.addColorStop(0, DARK);
  shade.addColorStop(1 - FLOOR_SHARE * 1.15, DARK);
  shade.addColorStop(1, FLOOR_IN_SHADE);
  g.fillStyle = shade;
  g.fillRect(x, y, w, h);
  // The ink line a painter would put round a dark opening, inside the frame: down each post and under the beam.
  g.strokeStyle = '#120d0a';
  g.lineWidth = Math.max(1.5, out.width / 900);
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y);
  g.lineTo(x + w, y);
  g.lineTo(x + w, y + h);
  g.stroke();
  return out;
}

/** The painter's door, cut out of the picture: the opening and a pixel or so round it, and where in that the opening is. */
export interface Leaves {
  canvas: HTMLCanvasElement;
  /** The opening's left, right, top and bottom in the cut-out piece, as the texture counts them (0 to 1, from the bottom up). */
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

/** Cut the door's leaves out of the picture as it was painted, on whole pixels so that none of them is blurred. */
export function cutLeaves(picture: HTMLCanvasElement, at: DoorNumbers): Leaves {
  const [left, right, top, foot] = [at.door_left * picture.width, at.door_right * picture.width, at.door_top * picture.height, at.wall_foot * picture.height];
  const x = Math.max(0, Math.floor(left) - 1);
  const y = Math.max(0, Math.floor(top) - 1);
  const w = Math.min(picture.width, Math.ceil(right) + 1) - x;
  const h = Math.min(picture.height, Math.ceil(foot) + 1) - y;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  canvas.getContext('2d')!.drawImage(picture, x, y, w, h, 0, 0, w, h);
  return { canvas, u0: (left - x) / w, u1: (right - x) / w, v0: 1 - (foot - y) / h, v1: 1 - (top - y) / h };
}

/** How far the unseen wall reaches to each side, and how high: past anything the eye can see of the ground. */
const WIDE = 400;
const HIGH = 40;

/** The wall's plane with the door cut out of it, as one flat shape standing on the ground at z = 0. */
function wallShape(door: Door): THREE.BufferGeometry {
  const quads = [
    [-WIDE, 0, door.left, HIGH],
    [door.right, 0, WIDE, HIGH],
    [door.left, door.top, door.right, HIGH],
  ];
  const position: number[] = [];
  for (const [x0, y0, x1, y1] of quads) position.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export interface BuiltDoor {
  group: THREE.Group;
  /** Slide the leaves: 0 is shut, 1 is open. (A door with no leaves is always open.) */
  slide(open: number): void;
}

/**
 * What a door needs, unseen, in a painted scene: the wall that hides the car, and (for a house seen from outside) the
 * dark behind it and the painter's leaves in front of that. `facing` is the way a flat picture is lit in that scene,
 * so the dark and the leaves are developed as the picture itself is and cannot be told from it.
 */
export function buildDoor(door: Door, dark: boolean, facing: THREE.Vector3, leaves: Leaves | null = null): BuiltDoor {
  const group = new THREE.Group();
  group.name = 'door';
  group.position.z = door.z;
  const wall = new THREE.Mesh(wallShape(door), new THREE.MeshBasicMaterial({ colorWrite: false }));
  wall.name = 'unseen_wall';
  // Before the car, so that what of the car is behind it is never drawn.
  wall.renderOrder = -5;
  wall.frustumCulled = false;
  group.add(wall);
  if (!dark) return { group, slide: () => {} };
  // Seen from outside, the house's wall keeps the sun off whatever is inside: the car drives into its shadow.
  wall.castShadow = true;
  for (const [back, hides] of SHEETS) {
    const last = hides >= 1;
    const paint = toonMaterial({ color: DARK, facing, transparent: !last });
    paint.opacity = hides;
    paint.depthWrite = last;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(door.right - door.left + 24, door.top + 12), paint);
    sheet.name = 'shadow_sheet';
    sheet.position.set((door.left + door.right) / 2, (door.top + 12) / 2, -back);
    sheet.renderOrder = last ? -4 : 1;
    group.add(sheet);
  }
  if (!leaves) return { group, slide: () => {} };
  // The two leaves hang in the wall's own plane, each a piece of the picture. Sliding, a leaf goes behind the wall
  // beside it: what is left of it in the opening is the part nearest the middle, moved toward its post.
  const paint = toonMaterial({ map: pictureTexture(leaves.canvas), facing });
  const middle = (door.left + door.right) / 2;
  const half = (door.right - door.left) / 2;
  const uMiddle = (leaves.u0 + leaves.u1) / 2;
  const uHalf = (leaves.u1 - leaves.u0) / 2;
  const hung = [-1, 1].map((side) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(8), 2));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const leaf = new THREE.Mesh(geometry, paint);
    leaf.name = side < 0 ? 'door_leaf_left' : 'door_leaf_right';
    leaf.renderOrder = -4;
    leaf.frustumCulled = false;
    group.add(leaf);
    return { side, leaf };
  });
  const slide = (open: number) => {
    const slid = Math.min(1, Math.max(0, open));
    for (const { side, leaf } of hung) {
      leaf.visible = slid < 0.999;
      // From the post to the leaf's inner edge on the wall; from the slid-away part to the middle on the picture.
      const [x0, x1] = side < 0 ? [door.left, middle - slid * half] : [middle + slid * half, door.right];
      const [u0, u1] = side < 0 ? [leaves.u0 + slid * uHalf, uMiddle] : [uMiddle, leaves.u1 - slid * uHalf];
      const position = leaf.geometry.getAttribute('position') as THREE.BufferAttribute;
      const uv = leaf.geometry.getAttribute('uv') as THREE.BufferAttribute;
      position.setXYZ(0, x0, 0, 0).setXYZ(1, x1, 0, 0).setXYZ(2, x1, door.top, 0).setXYZ(3, x0, door.top, 0);
      uv.setXY(0, u0, leaves.v0).setXY(1, u1, leaves.v0).setXY(2, u1, leaves.v1).setXY(3, u0, leaves.v1);
      position.needsUpdate = uv.needsUpdate = true;
    }
  };
  slide(0);
  return { group, slide };
}

/** The door's outline on the wall and the line of the wall's foot, for the fit's grid: lines to lay on the painted door. */
export function doorOutline(door: Door): number[] {
  const { z, left, right, top } = door;
  return [left, 0.03, z, left, top, z, left, top, z, right, top, z, right, top, z, right, 0.03, z, -60, 0.03, z, 60, 0.03, z];
}
