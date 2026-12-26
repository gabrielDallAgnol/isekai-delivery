import * as THREE from 'three';

/**
 * The daylight and how the picture is developed, with evolution's own numbers (its src/game/world/daylight.ts), so a
 * colour here is the colour there. The sun stands high on the left, a little behind whoever looks toward -z: shadows
 * fall to the right and a little away. The drawn pictures are asked for in the same light (docs/house-look-test.md).
 */

/** Where the sun stands from what it lights. */
export const SUN_OFFSET = new THREE.Vector3(-9, 18, 12);
/** The way to the sun. */
export const TOWARD_SUN = SUN_OFFSET.clone().normalize();
/** The same by its name in the table of hours, and where the sun of a golden evening is: low, ahead and to the left. */
export const DAY_SUN = TOWARD_SUN;
export const EVENING_SUN = new THREE.Vector3(-0.42, 0.272, -0.91).normalize();

export function developPicture(renderer: THREE.WebGLRenderer): void {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}

export interface Daylight {
  sun: THREE.DirectionalLight;
  /** Keep the sun's shadows round this point on the ground. */
  follow(x: number, z: number, y?: number): void;
}

/** Daylight out of doors, whose sun can be moved. */
export interface OpenDaylight extends Daylight {
  /** What the sky gives from above and the ground from below. */
  sky: THREE.HemisphereLight;
  /** Move the sun: the way to it, one unit long. */
  turn(way: THREE.Vector3): void;
  /** Shadows on more or on less of the ground, and in a finer or a coarser picture: `reach` and `mapSize` as addDaylight takes them. */
  shape(reach: number, mapSize: number): void;
}

/**
 * @param reach half the width of the ground the sun's shadows cover, in metres
 * @param mapSize the shadow map's side in pixels
 */
export function addDaylight(scene: THREE.Scene, reach: number, mapSize: number): OpenDaylight {
  const sky = new THREE.HemisphereLight(0xc4d0e6, 0x4a433c, 1.7);
  scene.add(sky);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mapSize, mapSize);
  const eye = sun.shadow.camera;
  const far = SUN_OFFSET.length() * 4;
  eye.near = 1;
  eye.far = far + reach * 2;
  eye.left = eye.bottom = -reach;
  eye.right = eye.top = reach;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // The sun is kept far enough back that tall things near the edge of its reach are still in front of it, and it
  // moves in steps of one shadow pixel so a shadow's edge does not crawl as the car moves. The steps are taken along
  // the shadow picture's own two axes, which lie across and up the sun's view and not along the world's x and z.
  const way = TOWARD_SUN.clone();
  const back = new THREE.Vector3();
  let step = (reach * 2) / mapSize;
  const across = new THREE.Vector3();
  const up = new THREE.Vector3();
  const turn = (to: THREE.Vector3) => {
    way.copy(to);
    back.copy(way).multiplyScalar(far * 0.5 + reach);
    across.set(0, 1, 0).cross(way).normalize();
    up.copy(way).cross(across).normalize();
  };
  turn(TOWARD_SUN);
  const shape = (to: number, side: number) => {
    if (to === reach && side === mapSize) return;
    if (side !== mapSize) {
      sun.shadow.mapSize.set(side, side);
      // (A new picture of that size is made when the next frame is drawn.)
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    (reach = to), (mapSize = side);
    eye.far = far + reach * 2;
    eye.left = eye.bottom = -reach;
    eye.right = eye.top = reach;
    eye.updateProjectionMatrix();
    step = (reach * 2) / mapSize;
    turn(way.clone());
  };
  const at = new THREE.Vector3();
  const follow = (x: number, z: number, y = 0) => {
    at.set(x, y, z);
    const a = Math.round(at.dot(across) / step) * step;
    const b = Math.round(at.dot(up) / step) * step;
    const c = at.dot(way);
    at.set(0, 0, 0).addScaledVector(across, a).addScaledVector(up, b).addScaledVector(way, c);
    sun.target.position.copy(at);
    sun.position.copy(at).add(back);
    sun.target.updateMatrixWorld();
  };
  follow(0, 0);
  return { sun, sky, turn, follow, shape };
}
