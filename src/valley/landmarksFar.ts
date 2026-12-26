import * as THREE from 'three';
import type { ValleyEye } from './part';

/**
 * THE FAR SIGHTS IN ONE GO. Each tall sight of the valley has a plain version for whoever is a long way off (landmarksSights.ts). There
 * are some thirty, of a few hundred triangles each, and from high up on a mountain road nearly all of them are in the
 * view: as things of their own they were twenty-eight of the hundred and seventy that the cloud road draws, and to a phone's chip
 * a thing to draw is dear, however small it is.
 *
 * So all of them are one shape. Which of them are drawn is written into its list of corners: those that are to be shown and
 * are not behind the eye, one after the other. The list is written anew only when others are to be seen, which is once in
 * some seconds; it is some tens of kilobytes at the most.
 */
export interface FarSight {
  /** Its middle, and how far it reaches from it. */
  x: number;
  z: number;
  r: number;
  /** Where its corners are in the list of all of them. */
  list: Uint32Array | Uint16Array;
  shown: boolean;
  /** It is in the list that is drawn now. */
  drawn: boolean;
}
export interface PlainSight {
  geometry: THREE.BufferGeometry;
  x: number;
  z: number;
  r: number;
}
/** Whatever is further round than this from the way the eye looks is behind it (a cosine): the widest page sees some fifty degrees to each side. */
const BESIDE = 0.3;

export class FarSights {
  readonly geometry = new THREE.BufferGeometry();
  private sights: FarSight[] = [];

  /** A little at a time. `shapes`: all with the same kinds of numbers to a corner, as a Kit gives them (landmarksKit.ts). They are not needed any more after this. */
  *take(shapes: PlainSight[]): Generator<void> {
    const corners = shapes.reduce((sum, { geometry }) => sum + geometry.attributes.position.count, 0);
    const marks = shapes.reduce((sum, { geometry }) => sum + geometry.index!.count, 0);
    const Marks = corners < 65536 ? Uint16Array : Uint32Array;
    // (A list that has two names in the pieces has two names here.)
    const made = new Map<unknown, THREE.BufferAttribute>();
    for (const [name, first] of Object.entries(shapes[0]?.geometry.attributes ?? {}) as Array<[string, THREE.BufferAttribute]>) {
      let all = made.get(first);
      if (!all) {
        const Numbers = first.array.constructor as new (n: number) => THREE.TypedArray;
        made.set(first, (all = new THREE.BufferAttribute(new Numbers(corners * first.itemSize), first.itemSize, first.normalized)));
        let at = 0;
        for (const { geometry } of shapes) all.array.set(geometry.attributes[name].array, at), (at += geometry.attributes[name].array.length);
      }
      this.geometry.setAttribute(name, all);
      yield;
    }
    let before = 0;
    for (const { geometry, x, z, r } of shapes) {
      const list = new Marks(geometry.index!.count);
      for (let k = 0; k < list.length; k++) list[k] = geometry.index!.array[k] + before;
      this.sights.push({ x, z, r, list, shown: false, drawn: false });
      before += geometry.attributes.position.count;
      geometry.dispose();
      yield;
    }
    this.geometry.setIndex(new THREE.BufferAttribute(new Marks(marks), 1).setUsage(THREE.DynamicDrawUsage));
    // (All of the valley: nobody need look through every corner for that.)
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3000);
    this.geometry.setDrawRange(0, 0);
  }
  show(i: number, shown: boolean): void {
    this.sights[i].shown = shown;
  }
  /** Once a frame. */
  look(eye: ValleyEye): void {
    let others = false;
    // (Whoever looks down on it from high up has nothing behind him.)
    const down = Math.abs(eye.camera.matrixWorld.elements[9]) > 0.6;
    for (const sight of this.sights) {
      const [dx, dz] = [sight.x - eye.x, sight.z - eye.z];
      const now = sight.shown && (down || dx * eye.dx + dz * eye.dz > BESIDE * Math.hypot(dx, dz) - sight.r);
      others ||= now !== sight.drawn;
      sight.drawn = now;
    }
    if (!others) return;
    const index = this.geometry.index!;
    let at = 0;
    for (const { drawn, list } of this.sights) if (drawn) (index.array as Uint32Array).set(list, at), (at += list.length);
    index.clearUpdateRanges();
    index.addUpdateRange(0, at);
    index.needsUpdate = true;
    this.geometry.setDrawRange(0, at);
  }
}
