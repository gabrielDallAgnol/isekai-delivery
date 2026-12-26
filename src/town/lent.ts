import * as THREE from 'three';

/**
 * Boxes and round shapes as three.js makes them, corner for corner, but copied from one that has been worked out before and
 * stretched to its size. three.js reckons every corner anew into long lists and then copies those: the casks, bales and
 * carts of a street are built while the car drives past the one before it, and that was a quarter of what they took.
 */

interface Mould {
  type: string;
  index: THREE.BufferAttribute;
  place: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
}
const moulds = new Map<string, Mould>();
function mouldOf(key: string, make: () => THREE.BufferGeometry): Mould {
  let mould = moulds.get(key);
  if (!mould) {
    const geo = make();
    const list = (name: string) => geo.getAttribute(name).array as Float32Array;
    moulds.set(key, (mould = { type: geo.type, index: geo.index!, place: list('position'), normal: list('normal'), uv: list('uv') }));
  }
  return mould;
}
/** (Whoever gets one may turn it, move it and lay its picture anew: only the list of its triangles belongs to all.) */
function castOf({ type, index, uv }: Mould, place: Float32Array, normal: Float32Array): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  (geo as { type: string }).type = type;
  geo.setIndex(index);
  geo.setAttribute('position', new THREE.BufferAttribute(place, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv.slice(), 2));
  return geo;
}

/** A box about its own middle, moved to a place. */
export function boxOf(w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.BufferGeometry {
  const mould = mouldOf('box', () => new THREE.BoxGeometry(1, 1, 1));
  const place = new Float32Array(mould.place.length);
  for (let i = 0; i < place.length; i += 3) {
    place[i] = mould.place[i] * w + x;
    place[i + 1] = mould.place[i + 1] * h + y;
    place[i + 2] = mould.place[i + 2] * d + z;
  }
  return castOf(mould, place, mould.normal.slice());
}

/** An upright round shape about its own middle, lifted by `y`: with its two ends, or open. */
export function drumOf(top: number, bottom: number, high: number, sides: number, open: boolean, y = 0): THREE.BufferGeometry {
  // (An end that comes to a point has no face, and its half of the triangles round about is left out.)
  const mould = mouldOf(`${sides} ${open} ${top > 0} ${bottom > 0}`, () => new THREE.CylinderGeometry(top > 0 ? 1 : 0, bottom > 0 ? 1 : 0, 1, sides, 1, open));
  const place = new Float32Array(mould.place.length);
  const normal = new Float32Array(mould.normal.length);
  const slope = (bottom - top) / high;
  const long = Math.sqrt(1 + slope * slope);
  // (The way round comes first, once for the upper edge and once for the lower; then the two ends.)
  const round = (sides + 1) * 6;
  for (let i = 0; i < place.length; i += 3) {
    const radius = mould.place[i + 1] > 0 ? top : bottom;
    place[i + 1] = mould.place[i + 1] * high + y;
    if (i < round) {
      const [nx, nz] = [mould.normal[i], mould.normal[i + 2]];
      const flat = Math.sqrt(nx * nx + nz * nz);
      place[i] = (nx / flat) * radius;
      place[i + 2] = (nz / flat) * radius;
      normal[i] = nx / flat / long;
      normal[i + 1] = slope / long;
      normal[i + 2] = nz / flat / long;
    } else {
      place[i] = mould.place[i] * radius;
      place[i + 2] = mould.place[i + 2] * radius;
      normal[i + 1] = mould.normal[i + 1];
    }
  }
  return castOf(mould, place, normal);
}
