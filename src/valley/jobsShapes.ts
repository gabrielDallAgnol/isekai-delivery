import * as THREE from 'three';

/** The few plain shapes that a delivery's things are put together from (jobsThings.ts, boardThings.ts), each with its colour in its corners, so that any number of them is one mesh; and the colours that come again. */
const at = new THREE.Matrix4();
/** One plain shape in one colour, put in its place. */
export function piece(geometry: THREE.BufferGeometry, colour: number, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(at.makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(x, y, z));
  const { r, g, b } = new THREE.Color(colour);
  const n = geometry.getAttribute('position').count;
  const colours = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colours.set([r, g, b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}
export const box = (colour: number, w: number, h: number, d: number, x: number, y: number, z: number, turn?: [number, number, number]) => piece(new THREE.BoxGeometry(w, h, d), colour, x, y, z, turn);
export const round = (colour: number, top: number, foot: number, h: number, x: number, y: number, z: number, sides = 10, turn?: [number, number, number]) => piece(new THREE.CylinderGeometry(top, foot, h, sides), colour, x, y, z, turn);

export const WOOD = 0xb58a55;
export const DARK = 0x4a3326;
export const ROPE = 0xe2d3a8;
export const STRAW = 0xd9b45c;
export const RED = 0xc8412f;
export const BLUE = 0x2f4f8f;
export const CREAM = 0xf4ead2;
