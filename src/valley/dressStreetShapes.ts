import * as THREE from 'three';
import type { TownBuilder } from '../town/builder';

/**
 * The shapes and the paints the things of the street are made of (dressStreetThings.ts, dressStreetSquares.ts).
 *
 * The paints are the ones of town/props.ts, to the last number: whatever has the same paint is joined into one mesh,
 * so a colour of the street's own would cost a phone one more thing to draw in every cell of ground.
 */
export const TIMBER = (b: TownBuilder) => b.flat(0x3d2c22, 0.08);
export const WOOD = (b: TownBuilder) => b.flat(0x92795e, 0.07, 0.16);
export const PALE = (b: TownBuilder) => b.flat(0xe4d6b6, 0.04, 0.1);
export const STONE = (b: TownBuilder) => b.flat(0x8b8680, 0.05, 0.1);
export const DARK = (b: TownBuilder) => b.flat(0x2a2321, 0);
export const STRAW = (b: TownBuilder) => b.straw(0xf0e2b4, 0.06, 0.18);
export const ROPE = (b: TownBuilder) => b.straw(0x9a8a78, 0);
export const LAMP = 0xf3dfae;
/** How thick the outlines are: of what a hand could lift, and of what stands taller than a man. */
export const LINE = 0.02;
export const BOLD = 0.03;

/** An upright round shape by its two radii and the height of its foot; open at both ends unless said. */
export function round(top: number, bottom: number, high: number, sides: number, y = 0, open = true): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(top, bottom, high, sides, 1, open).translate(0, y + high / 2, 0);
}
/** A flat round face looking up. */
export function lid(radius: number, sides: number, y: number): THREE.BufferGeometry {
  return new THREE.CircleGeometry(radius, sides).rotateX(-Math.PI / 2).translate(0, y, 0);
}
/** A heap: a low cone. */
export function heap(radius: number, high: number, sides: number, y = 0): THREE.BufferGeometry {
  return new THREE.ConeGeometry(radius, high, sides, 1, true).translate(0, y + high / 2, 0);
}
/** A box by its size and the middle of its foot. */
export function block(w: number, h: number, d: number, x = 0, y = 0, z = 0, turn = 0): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (turn) geo.rotateY(turn);
  return geo.translate(x, y + h / 2, z);
}
/** A shape turned on a lathe from its outline, foot first: [radius, height] pairs. */
export function turned(outline: number[][], sides: number, y = 0): THREE.BufferGeometry {
  return new THREE.LatheGeometry(outline.map(([r, up]) => new THREE.Vector2(r, up)), sides).translate(0, y, 0);
}
/** A straight piece from one point to another: square, or with `sides` a round one without ends that may grow thinner. */
export function bar(from: number[], to: number[], thick: number, sides = 4, end = thick): THREE.BufferGeometry {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const along = new THREE.Vector3(to[0], to[1], to[2]).sub(a);
  const long = along.length();
  const geo = sides === 4 ? new THREE.BoxGeometry(thick, long, thick) : new THREE.CylinderGeometry(end / 2, thick / 2, long, sides, 1, true);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().divideScalar(long)));
  return geo.translate(a.x + along.x / 2, a.y + along.y / 2, a.z + along.z / 2);
}
/** A sheet: cloth or paper hanging, its upper edge at the height given, looking along z. */
export function sheet(wide: number, drop: number, x: number, top: number, z = 0): THREE.BufferGeometry {
  return new THREE.PlaneGeometry(wide, drop).translate(x, top - drop / 2, z);
}
/** Say how many times a drawn surface repeats across and up a shape. */
export function tiled(geo: THREE.BufferGeometry, across: number, up = 1): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * up);
  return geo;
}

/**
 * The dyes (town/props.ts) as they are when they are new. Out in the sun, away from the houses' painted fronts, the
 * town's own looked washed out; what a thing breaks into still goes by the old number.
 */
const FRESH: Record<number, number> = { 0x2f4577: 0x1f45a8, 0x9a2c28: 0xb8241e, 0x5d7440: 0x4f8a2c, 0xc27a34: 0xe5821c };
/** Dyed cloth, or anything else the colour of a dye. It throws a shadow and takes none. */
export function dyed(b: TownBuilder, geo: THREE.BufferGeometry, colour: number, at: THREE.Matrix4, ink = 0): void {
  b.add(geo, b.cloth(FRESH[colour] ?? colour), at, ink, true, false);
}
/** A dark fitting, a rope, a mark painted on a thing: too slight to throw a shadow worth drawing. */
export function slight(b: TownBuilder, geo: THREE.BufferGeometry, paint: THREE.Material, at: THREE.Matrix4): void {
  b.add(geo, paint, at, 0, false, true);
}
/** Lit paper. Where it is is kept, for the light it throws at night (town/lights.ts). */
export function lit(b: TownBuilder, geo: THREE.BufferGeometry, at: THREE.Matrix4, ink = 0): void {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const mid = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5).applyMatrix4(at);
  b.lamps.push({ x: mid.x, y: mid.y, z: mid.z, size: max.y - min.y, thing: b.things.open });
  b.add(geo, b.glow(LAMP), at, ink, false, true);
}
