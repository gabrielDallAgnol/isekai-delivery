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

// ---- Shapes, lent and not given.
//
// Everything made here is copied corner by corner by the builder the moment it is added (dressKit.ts), and would then be
// thrown away: some ten megabytes of it for every street, which the browser has to clean up in the middle of a drive. So
// a shape is made once and LENT OUT, put back to what it was, each time it is asked for. A shape is therefore only good
// until the next one of its kind is asked for: turn it, move it, add it, and do not keep it.

interface Lent {
  geo: THREE.BufferGeometry;
  /** What it was when it was made. */
  place: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
}
const kept = new Map<string, Lent>();
/** A shape that is always the same, by a name of its own. */
export function lend(name: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  return back(kept, name, make).geo;
}
function back<K>(from: Map<K, Lent>, key: K, make: () => THREE.BufferGeometry): Lent {
  let lent = from.get(key);
  if (!lent) {
    const geo = make();
    const was = (name: string) => Float32Array.from(geo.getAttribute(name).array);
    from.set(key, (lent = { geo, place: was('position'), normal: was('normal'), uv: was('uv') }));
    return lent;
  }
  const { geo } = lent;
  geo.boundingBox = null;
  (geo.getAttribute('position').array as Float32Array).set(lent.place);
  (geo.getAttribute('normal').array as Float32Array).set(lent.normal);
  (geo.getAttribute('uv').array as Float32Array).set(lent.uv);
  return lent;
}

const BOXES = new Map<number, Lent>();
const TUBES = new Map<number, Lent>();
const CONES = new Map<number, Lent>();
const DISCS = new Map<number, Lent>();
const LIDS = new Map<number, Lent>();
const SHEETS = new Map<number, Lent>();

/** One of the shapes one metre in size, made as large as this about its own middle and moved. */
function sized(lent: Lent, w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const to = lent.geo.getAttribute('position').array as Float32Array;
  const from = lent.place;
  for (let i = 0; i < from.length; i += 3) {
    to[i] = from[i] * w + x;
    to[i + 1] = from[i + 1] * h + y;
    to[i + 2] = from[i + 2] * d + z;
  }
  return lent.geo;
}
/** The same for an upright round one, whose radius changes from its foot to its top. */
function rounded(lent: Lent, top: number, bottom: number, high: number, y: number): THREE.BufferGeometry {
  const to = lent.geo.getAttribute('position').array as Float32Array;
  const way = lent.geo.getAttribute('normal').array as Float32Array;
  const { place, normal } = lent;
  const slope = (bottom - top) / high;
  const long = Math.sqrt(1 + slope * slope);
  for (let i = 0; i < place.length; i += 3) {
    const flat = Math.sqrt(normal[i] * normal[i] + normal[i + 2] * normal[i + 2]);
    const x = normal[i] / flat;
    const z = normal[i + 2] / flat;
    const r = place[i + 1] > 0 ? top : bottom;
    to[i] = x * r;
    to[i + 1] = place[i + 1] * high + y;
    to[i + 2] = z * r;
    way[i] = x / long;
    way[i + 1] = slope / long;
    way[i + 2] = z / long;
  }
  return lent.geo;
}

/** An upright round shape by its two radii and the height of its foot, open at both ends. */
export function round(top: number, bottom: number, high: number, sides: number, y = 0): THREE.BufferGeometry {
  return rounded(back(TUBES, sides, () => new THREE.CylinderGeometry(1, 1, 1, sides, 1, true)), top, bottom, high, y + high / 2);
}
/** A flat round face looking up. */
export function lid(radius: number, sides: number, y: number): THREE.BufferGeometry {
  return sized(back(LIDS, sides, () => new THREE.CircleGeometry(1, sides).rotateX(-Math.PI / 2)), radius, 1, radius, 0, y, 0);
}
/** A flat round face looking along z, about its own middle. */
export function disc(radius: number, sides: number): THREE.BufferGeometry {
  return sized(back(DISCS, sides, () => new THREE.CircleGeometry(1, sides)), radius, radius, 1, 0, 0, 0);
}
/** A heap: a low cone. */
export function heap(radius: number, high: number, sides: number, y = 0): THREE.BufferGeometry {
  return rounded(back(CONES, sides, () => new THREE.ConeGeometry(1, 1, sides, 1, true)), 0, radius, high, y + high / 2);
}
/** A box by its size and the middle of its foot. */
export function block(w: number, h: number, d: number, x = 0, y = 0, z = 0, turn = 0): THREE.BufferGeometry {
  const lent = back(BOXES, 0, () => new THREE.BoxGeometry(1, 1, 1));
  if (turn) return sized(lent, w, h, d, 0, h / 2, 0).rotateY(turn).translate(x, y, z);
  return sized(lent, w, h, d, x, y + h / 2, z);
}
/** A shape turned on a lathe from its outline, foot first: [radius, height] pairs. */
export function turned(outline: number[][], sides: number, y = 0): THREE.BufferGeometry {
  const lathe = lend(`turned ${sides} ${outline}`, () => new THREE.LatheGeometry(outline.map(([r, up]) => new THREE.Vector2(r, up)), sides));
  return y ? lathe.translate(0, y, 0) : lathe;
}
const UP = new THREE.Vector3(0, 1, 0);
const along = new THREE.Vector3();
const turn = new THREE.Quaternion();
/** A straight piece from one point to another: square, or with `sides` a round one without ends that may grow thinner. */
export function bar(from: number[], to: number[], thick: number, sides = 4, end = thick): THREE.BufferGeometry {
  along.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const long = along.length();
  const geo = sides === 4 ? block(thick, long, thick, 0, -long / 2) : round(end / 2, thick / 2, long, sides, -long / 2);
  geo.applyQuaternion(turn.setFromUnitVectors(UP, along.divideScalar(long)));
  return geo.translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
}
/** A sheet: cloth or paper hanging, its upper edge at the height given, looking along z. */
export function sheet(wide: number, drop: number, x: number, top: number, z = 0): THREE.BufferGeometry {
  return sized(back(SHEETS, 0, () => new THREE.PlaneGeometry(1, 1)), wide, drop, 1, x, top - drop / 2, z);
}
/** Say how many times a drawn surface repeats across and up a shape. */
export function tiled(geo: THREE.BufferGeometry, across: number, up = 1): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv').array as Float32Array;
  for (let i = 0; i < uv.length; i += 2) {
    uv[i] *= across;
    uv[i + 1] *= up;
  }
  return geo;
}

/**
 * The dyes (town/props.ts) as they are when they are new. Out in the sun, away from the houses' painted fronts, the
 * town's own looked washed out; what a thing breaks into still goes by the old number. (The green is only a little fresher than
 * moss is: as strong as the others, a pile of chests in it looked like plastic beside them.)
 */
const FRESH: Record<number, number> = { 0x2f4577: 0x1f45a8, 0x9a2c28: 0xb8241e, 0x5d7440: 0x557636, 0xc27a34: 0xe5821c };
/** Dyed cloth, or anything else the colour of a dye. It throws a shadow and takes none. */
export function dyed(b: TownBuilder, geo: THREE.BufferGeometry, colour: number, at: THREE.Matrix4, ink = 0): void {
  b.add(geo, b.cloth(FRESH[colour] ?? colour), at, ink, true, false);
}
/** A dark fitting, a rope, a mark painted on a thing: too slight to throw a shadow worth drawing. */
export function slight(b: TownBuilder, geo: THREE.BufferGeometry, paint: THREE.Material, at: THREE.Matrix4): void {
  b.add(geo, paint, at, 0, false, true);
}
/** Lit paper. Where it is is kept, for the light it throws at night (town/lights.ts). */
export function lit(b: TownBuilder, geo: THREE.BufferGeometry, at: THREE.Matrix4, ink = 0, paper = LAMP): void {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  const mid = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5).applyMatrix4(at);
  b.lamps.push({ x: mid.x, y: mid.y, z: mid.z, size: max.y - min.y, thing: b.things.open });
  b.add(geo, b.glow(paper), at, ink, false, true);
}
