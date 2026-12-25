import * as THREE from 'three';

/**
 * A picture out of its bare pixels, which behaves in everything as one made from a canvas with those pixels on it: rows
 * from the top down, smaller copies made by the graphics chip. For whatever is painted beside the page and sent to it
 * (valley/helper.ts). With one number to a pixel it is a picture that has only red.
 */
export function paintedPixels(pixels: Uint8ClampedArray | Uint8Array, width: number, height: number): THREE.DataTexture {
  const plain = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
  const one = plain.length === width * height;
  const map = new THREE.DataTexture(plain, width, height, one ? THREE.RedFormat : THREE.RGBAFormat);
  map.flipY = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.unpackAlignment = one ? 1 : 4;
  map.needsUpdate = true;
  return map;
}
