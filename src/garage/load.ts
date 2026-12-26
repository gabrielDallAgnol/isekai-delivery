import * as THREE from 'three';
import type { Looks } from '../car/looks';
import { RIDES } from '../car/roadCar';
import { addInk, toonMaterial } from '../look/toon';

/** How far back on the roof a load sits, clear of whatever is on the roof's front edge. */
export const LOAD_BACK = -0.33;
/**
 * How high the roof is where a load stands on it, in the body's own metres: found by looking straight down on it, whatever
 * car this is. What rides on it (RIDES) is no part of it: the garage's own crate is there when it is not seen, and the valley's
 * loads stood on top of that, forty centimetres over the roof. (Every face of the car is asked whether that place lies in it as seen from above. A line sent through all of
 * it with three's own means took a phone nearly half a second before the garage was seen.)
 */
export function roofHeight(body: THREE.Object3D): number {
  body.updateWorldMatrix(true, true);
  const toBody = new THREE.Matrix4();
  const back = body.matrixWorld.clone().invert();
  // (Beside the middle: a car of panels is two halves, and a line exactly down the seam falls through between them now and then.)
  const [x, z] = [0.04, LOAD_BACK];
  let high = -Infinity;
  const measure = (o: THREE.Object3D): void => {
    if (o.userData[RIDES]) return;
    o.children.forEach(measure);
    const { isMesh, geometry, userData } = o as THREE.Mesh;
    const at = isMesh && !userData.ink ? geometry.getAttribute('position') : null;
    if (!at) return;
    const e = toBody.multiplyMatrices(back, o.matrixWorld).elements;
    // Its corners as the body has them, once each.
    const [xs, ys, zs] = [new Float64Array(at.count), new Float64Array(at.count), new Float64Array(at.count)];
    for (let i = 0; i < at.count; i++) {
      const [px, py, pz] = [at.getX(i), at.getY(i), at.getZ(i)];
      xs[i] = e[0] * px + e[4] * py + e[8] * pz + e[12];
      ys[i] = e[1] * px + e[5] * py + e[9] * pz + e[13];
      zs[i] = e[2] * px + e[6] * py + e[10] * pz + e[14];
    }
    const index = geometry.index?.array;
    for (let i = 0; i + 2 < (index ? index.length : at.count); i += 3) {
      const a = index ? index[i] : i;
      const b = index ? index[i + 1] : i + 1;
      const c = index ? index[i + 2] : i + 2;
      if (Math.min(xs[a], xs[b], xs[c]) > x || Math.max(xs[a], xs[b], xs[c]) < x || Math.min(zs[a], zs[b], zs[c]) > z || Math.max(zs[a], zs[b], zs[c]) < z) continue;
      const area = (xs[b] - xs[a]) * (zs[c] - zs[a]) - (xs[c] - xs[a]) * (zs[b] - zs[a]);
      // (What looks down is seen from inside.)
      if (area > -1e-12) continue;
      const wb = ((x - xs[a]) * (zs[c] - zs[a]) - (xs[c] - xs[a]) * (z - zs[a])) / area;
      const wc = ((xs[b] - xs[a]) * (z - zs[a]) - (x - xs[a]) * (zs[b] - zs[a])) / area;
      if (wb < 0 || wc < 0 || wb + wc > 1) continue;
      high = Math.max(high, ys[a] + (ys[b] - ys[a]) * wb + (ys[c] - ys[a]) * wc);
    }
  };
  measure(body);
  return high > 0 ? high : 1.2;
}

/** The load: a crate roped to the car's roof, from when a job is taken until it is handed over. */
export class Load {
  private group = new THREE.Group();
  private rests: number;

  constructor(private looks: Looks) {
    const { body } = looks;
    const wood = toonMaterial({ color: 0xb58a55, rimStrength: 0.1 });
    const rope = toonMaterial({ color: 0xe2d3a8, rimStrength: 0 });
    const box = (w: number, h: number, d: number, x: number, y: number, m: THREE.Material, ink = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, 0);
      mesh.castShadow = true;
      if (ink) addInk(mesh, ink);
      this.group.add(mesh);
    };
    box(0.86, 0.4, 1.0, 0, 0, wood, 0.016);
    box(0.92, 0.05, 1.06, 0, 0.2, wood, 0.012);
    for (const x of [-0.27, 0.27]) box(0.05, 0.46, 1.08, x, 0.005, rope);
    box(0.94, 0.46, 0.05, 0, 0.005, rope);
    this.rests = roofHeight(body) + 0.2;
    this.group.position.set(0, this.rests, LOAD_BACK);
    this.group.visible = false;
    this.group.userData[RIDES] = true;
    body.add(this.group);
  }
  /** Lift it on to whatever the roof wears: a rack holds it a little higher. */
  on(roof: string): void {
    this.group.position.y = this.rests + (roof === 'rack' ? 0.075 : 0);
  }
  get shown(): boolean {
    return this.group.visible;
  }
  show(on: boolean): void {
    this.group.visible = on;
    this.looks.carry(on);
    this.slip(0);
  }
  /** How far it has worked loose on its ropes, 0 to 1. */
  slip(by: number): void {
    this.group.rotation.set(0, by * 0.5, by * 0.22);
  }
}
