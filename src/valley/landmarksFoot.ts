import * as THREE from 'three';
import type { Work } from './paceWork';

/**
 * The soft dark on the ground along the foot of everything among the landmarks that rises out of it: gates, lanterns, walls, wells,
 * rocks. (What stands at the doors has its own: dressFoot.ts, and it is drawn with the same paint.) It is found once, when the
 * thing has been made, from the shape itself: wherever an upright face goes through the ground there is a line, and along that
 * line a strip is laid outward that is dark at the wall and nothing at its other edge. Nothing is done for it in a frame.
 */

/** Nobody is asked about a face lower than this, metres; and how dark the strip is at its dark edge. */
const LOW = 0.32;
const DARK = 0.7;
/** From here on it is not drawn any more: its paint has let it fade by then. */
export const FEET_SEEN = 62;

interface End {
  x: number;
  z: number;
  /** The ways of the faces that meet here, together. */
  nx: number;
  nz: number;
  reach: number;
}

export function* feetOf(shape: THREE.BufferGeometry, height: (x: number, z: number) => number): Work<THREE.BufferGeometry | null> {
  const at = shape.getAttribute('position').array;
  const tint = shape.getAttribute('color').array;
  const index = shape.index!.array;
  const ends = new Map<string, End>();
  const lines: Array<[End, End]> = [];
  const end = (x: number, z: number, nx: number, nz: number, reach: number): End => {
    const key = `${Math.round(x * 25)} ${Math.round(z * 25)}`;
    let one = ends.get(key);
    if (!one) ends.set(key, (one = { x, z, nx: 0, nz: 0, reach: 0 }));
    one.nx += nx;
    one.nz += nz;
    one.reach = Math.max(one.reach, reach);
    return one;
  };
  for (let t = 0; t < index.length; t += 3) {
    if (t % 900 === 897) yield;
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    // (Only what is solid: no water, grass, leaves or light.)
    if (tint[index[t] * 4 + 3] < 247) continue;
    const [ux, uy, uz] = [at[b] - at[a], at[b + 1] - at[a + 1], at[b + 2] - at[a + 2]];
    const [vx, vy, vz] = [at[c] - at[a], at[c + 1] - at[a + 1], at[c + 2] - at[a + 2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const flat = Math.hypot(nx, nz);
    if (flat < 1e-6 || Math.abs(ny) > 1.1 * flat) continue;
    const ground = height((at[a] + at[b] + at[c]) / 3, (at[a + 2] + at[b + 2] + at[c + 2]) / 3);
    const top = Math.max(at[a + 1], at[b + 1], at[c + 1]) - ground;
    const foot = Math.min(at[a + 1], at[b + 1], at[c + 1]) - ground;
    if (top < LOW || foot > 0.12) continue;
    // Where it goes through the ground, or its lowest edge if that lies on it.
    const level = ground + Math.max(0.01, foot + 0.005);
    const cut: number[] = [];
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const [low, high] = [at[p + 1] - level, at[q + 1] - level];
      if (low < 0 === high < 0) continue;
      const s = low / (low - high);
      cut.push(at[p] + (at[q] - at[p]) * s, at[p + 2] + (at[q + 2] - at[p + 2]) * s);
    }
    if (cut.length < 4 || Math.hypot(cut[2] - cut[0], cut[3] - cut[1]) < 0.03) continue;
    const reach = 0.42 + 0.6 * Math.min(1, top / 1.6);
    lines.push([end(cut[0], cut[1], nx / flat, nz / flat, reach), end(cut[2], cut[3], nx / flat, nz / flat, reach)]);
  }
  if (!lines.length) return null;
  yield;
  const place = new Float32Array(lines.length * 12);
  // (As the ink line keeps it: a way, and a thickness that is less than nothing where a corner is no line but this.)
  const welded = new Int8Array(lines.length * 16);
  const marks = new Uint32Array(lines.length * 6);
  for (const [k, [p, q]] of lines.entries()) {
    if (k % 300 === 299) yield;
    // (Which of its ends comes first is how the strip knows its upper side.)
    const [mx, mz] = [p.nx + q.nx, p.nz + q.nz];
    const [one, two] = (q.x - p.x) * mz - (q.z - p.z) * mx < 0 ? [p, q] : [q, p];
    [one, two].forEach((each, i) => {
      const long = Math.hypot(each.nx, each.nz) || 1;
      const [x, z] = [each.x + (each.nx / long) * each.reach, each.z + (each.nz / long) * each.reach];
      place.set([each.x, height(each.x, each.z) + 0.02, each.z, x, height(x, z) + 0.02, z], k * 12 + i * 6);
      welded.set([0, 127, 0, -Math.round(127 * DARK), 0, 127, 0, 0], k * 16 + i * 8);
    });
    const c = k * 4;
    // (Seen from above they are seen from behind: that is the side the ink's paint draws.)
    marks.set([c, c + 1, c + 3, c, c + 3, c + 2], k * 6);
  }
  yield;
  const feet = new THREE.BufferGeometry();
  feet.setAttribute('position', new THREE.BufferAttribute(place, 3));
  feet.setAttribute('welded', new THREE.BufferAttribute(welded, 4, true));
  feet.setIndex(new THREE.BufferAttribute(marks, 1));
  feet.computeBoundingSphere();
  return feet;
}
