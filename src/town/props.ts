import * as THREE from 'three';
import type { Footprint, TownBuilder } from './builder';

/**
 * The small things of the town: what stands at a door, hangs under an eave or fills the square. Each is a plain
 * function that takes the builder and a place (a matrix: the thing stands on that place's ground, front toward +z)
 * and hands its pieces to the builder, which joins everything that shares a material into one mesh.
 *
 * The palette is small on purpose. A new colour is a new material, and a new material is one more thing for a phone
 * to draw each frame (two, if it throws a shadow), however little there is of it. So everything here is made from:
 *
 *   - the owner's own surfaces: the boards from the foot of his walls (staves, crates, fences, a cart's bed) and his
 *     thatch (bales, matting, straw stacks, rope);
 *   - the buildings' dark timber, a worn wood, a pale fresh-cut wood that is also paper, plaster and the white of a
 *     crest, a grey stone, and one near-black for iron, hoops and still water in a well;
 *   - four dyes for cloth, which also colour anything else that needs a colour: indigo (and water in a tub), madder
 *     red, moss green (and pine needles), persimmon (and persimmons);
 *   - the lit paper of a lantern.
 *
 * Before adding a colour, look for one of these that will do. Nothing is drawn onto a picture here, and nothing is
 * written anywhere: a crest is a plain disc or a ring.
 *
 * Seen from a car, a round thing needs eight to twelve sides. The outline is a second copy of a shape, so only the
 * body of a thing has one, and not its hoops and ropes.
 *
 * Most of these can be broken by the car (things.ts). A maker's first line says what it is making and how big
 * (`b.things.part`), and that is what its pieces are thrown by when it breaks (wreckage.ts): a thing made differently
 * here has its pieces to change there. Whoever stands a thing says that it is one thing (`b.things.one`).
 */

export const INDIGO = 0x2f4577;
export const MADDER = 0x9a2c28;
export const MOSS = 0x5d7440;
export const PERSIMMON = 0xc27a34;
/** The dyes a curtain or a banner can be. */
export const DYES = [INDIGO, MADDER, MOSS, PERSIMMON];

const TIMBER = 0x3d2c22;
const WOOD = 0x92795e;
const PALE = 0xe4d6b6;
const STONE = 0x8b8680;
const DARK = 0x2a2321;
const PAPER = 0xf3dfae;
/** The two outlines there are: a thin one for things a hand could lift, a thicker one for what stands taller than a man. */
const LINE = 0.02;
const BOLD = 0.03;

const timber = (b: TownBuilder) => b.flat(TIMBER, 0.08);
// (The three that stand under eaves give off a little of their own colour, as the walls do, so they can be read in the shade.)
const wood = (b: TownBuilder) => b.flat(WOOD, 0.07, 0.16);
const pale = (b: TownBuilder) => b.flat(PALE, 0.04, 0.1);
const stone = (b: TownBuilder) => b.flat(STONE, 0.05, 0.1);
const dark = (b: TownBuilder) => b.flat(DARK, 0);
/** Rice straw, and the rope twisted from it: the owner's thatch, and the tone its cut edge has on the roofs. */
const straw = (b: TownBuilder) => b.straw(0xf0e2b4, 0.06, 0.18);
const rope = (b: TownBuilder) => b.straw(0x9a8a78, 0);

/** Something the car cannot drive through: a circle on the ground. */
export interface Circle {
  x: number;
  z: number;
  radius: number;
}

/** A place inside a place: moved, lifted and turned about the upright. */
export function within(at: THREE.Matrix4, x: number, z: number, turn = 0, y = 0): THREE.Matrix4 {
  return at.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
}

/** Where a spot in a place is on the ground of the world. */
function onGround(at: THREE.Matrix4, x: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, 0, z).applyMatrix4(at);
}

function keepOut(circles: Circle[], at: THREE.Matrix4, x: number, z: number, radius: number): void {
  const p = onGround(at, x, z);
  circles.push({ x: p.x, z: p.z, radius });
}

// ---- Shapes. Each stands on the ground of its place until it is moved.

/** An upright round shape by its two radii and the height of its foot: open, so a hoop is the same shape made short. */
function round(top: number, bottom: number, high: number, sides: number, y = 0, open = true): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(top, bottom, high, sides, 1, open);
  geo.translate(0, y + high / 2, 0);
  return geo;
}

/** A flat round face looking up: a lid, or water. */
function lid(radius: number, sides: number, y: number): THREE.BufferGeometry {
  const geo = new THREE.CircleGeometry(radius, sides);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  return geo;
}

/** A box by its size and the middle of its foot. */
function block(w: number, h: number, d: number, x = 0, y = 0, z = 0, turn = 0): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (turn) geo.rotateY(turn);
  geo.translate(x, y + h / 2, z);
  return geo;
}

/** A shape turned on a lathe from its outline, foot first: [radius, height] pairs. */
function turned(outline: number[][], sides: number, y = 0): THREE.BufferGeometry {
  const geo = new THREE.LatheGeometry(outline.map(([r, up]) => new THREE.Vector2(r, up)), sides);
  if (y) geo.translate(0, y, 0);
  return geo;
}

/** A straight piece from one point to another: square, or with `sides` a thin round one without ends (a rope, a rib). */
function bar(from: number[], to: number[], thick: number, sides = 4): THREE.BufferGeometry {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const along = new THREE.Vector3(to[0], to[1], to[2]).sub(a);
  const long = along.length();
  const geo = sides === 4 ? new THREE.BoxGeometry(thick, long, thick) : new THREE.CylinderGeometry(thick / 2, thick / 2, long, sides, 1, true);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().divideScalar(long)));
  geo.translate(a.x + along.x / 2, a.y + along.y / 2, a.z + along.z / 2);
  return geo;
}

/** Say how many times a drawn surface repeats across and up a shape (and where up it starts). */
function tiled(geo: THREE.BufferGeometry, across: number, up = 1, start = 0): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * up + start);
  return geo;
}

/** A dark fitting: a hoop, a rib, a cap, a hub. Too slight to throw a shadow worth drawing. */
function trim(b: TownBuilder, geo: THREE.BufferGeometry, at: THREE.Matrix4): void {
  b.add(geo, dark(b), at, 0, false, true);
}

/** A length or a turn of rope, which throws no shadow either. */
function roped(b: TownBuilder, geo: THREE.BufferGeometry, at: THREE.Matrix4): void {
  b.add(geo, rope(b), at, 0, false, true);
}

/** Lit paper. Where it is is kept, for the light it throws on the ground at night (lights.ts). */
function lit(b: TownBuilder, geo: THREE.BufferGeometry, at: THREE.Matrix4, ink = 0): void {
  geo.computeBoundingBox();
  const mid = geo.boundingBox!.getCenter(new THREE.Vector3()).applyMatrix4(at);
  b.lamps.push({ x: mid.x, y: mid.y, z: mid.z, size: geo.boundingBox!.max.y - geo.boundingBox!.min.y, thing: b.things.open });
  b.add(geo, b.glow(PAPER), at, ink, false, true);
}

/** Flat faces from their corners, each a triangle or a four-sided shape, all looking the way their corners turn. */
function faces(shapes: number[][][]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const corners of shapes) for (let i = 1; i + 1 < corners.length; i++) pos.push(...corners[0], ...corners[i], ...corners[i + 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return geo;
}

/** Something painted flat on a surface, in white: a crest, the fresh cut end of a log. It takes the light its surface takes. */
function painted(b: TownBuilder, geo: THREE.BufferGeometry, at: THREE.Matrix4): void {
  b.add(geo, pale(b), at, 0, false, false);
}

/** A piece of dyed cloth, or anything else that is the colour of a dye. It throws a shadow and takes none. */
function dyed(b: TownBuilder, geo: THREE.BufferGeometry, colour: number, at: THREE.Matrix4, ink = 0): void {
  b.add(geo, b.cloth(colour), at, ink, true, false);
}

// ---- Tubs and barrels.

/** A hoop round a tub: split bamboo, dark with age. */
function hoop(b: TownBuilder, at: THREE.Matrix4, radius: number, y: number, sides: number, high = 0.045): void {
  trim(b, round(radius + 0.012, radius + 0.008, high, sides, y), at);
}

/** A barrel for water, oil or pickles: staves from the owner's boards, three hoops, and a lid a little wider than itself. */
export function barrel(b: TownBuilder, at: THREE.Matrix4, lidded = true): void {
  b.things.part('barrel', at, lidded ? 1 : 0);
  const r = 0.33;
  const foot = r * 0.88;
  const h = 0.8;
  b.add(tiled(round(r, foot, h, 9), 2), b.planks(), at, LINE);
  for (const y of [0.09, 0.38, 0.65]) hoop(b, at, foot + (r - foot) * ((y + 0.02) / h), y, 9);
  if (lidded) {
    b.add(round(r + 0.035, r + 0.035, 0.045, 9, h), pale(b), at, LINE);
    b.add(lid(r + 0.035, 9, h + 0.045), pale(b), at);
  } else dyed(b, lid(r - 0.02, 9, h - 0.07), INDIGO, at);
}

/** A bucket with a bar for a handle, as a well and a doorstep have. */
export function bucket(b: TownBuilder, at: THREE.Matrix4, full = false): void {
  b.things.part('bucket', at);
  b.add(round(0.155, 0.13, 0.25, 8), b.planks(), at, LINE);
  hoop(b, at, 0.135, 0.05, 8, 0.035);
  hoop(b, at, 0.15, 0.17, 8, 0.035);
  for (const s of [-1, 1]) b.add(bar([s * 0.15, 0.2, 0], [s * 0.15, 0.41, 0], 0.045, 3), wood(b), at);
  b.add(bar([-0.17, 0.39, 0], [0.17, 0.39, 0], 0.04, 3), wood(b), at);
  if (full) dyed(b, lid(0.14, 8, 0.2), INDIGO, at);
}

/** A wide low tub of water. */
export function tub(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('tub', at);
  b.add(tiled(round(0.46, 0.42, 0.36, 10), 3), b.planks(), at, LINE);
  hoop(b, at, 0.425, 0.05, 10);
  hoop(b, at, 0.45, 0.25, 10);
  dyed(b, lid(0.43, 10, 0.3), INDIGO, at);
}

/**
 * The rain barrel a street keeps against fire: a barrel under a board, with buckets stood on it ready to be snatched
 * up, two and one.
 */
export function rainBarrel(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('pails', at);
  barrel(b, at, false);
  b.add(block(0.84, 0.04, 0.84, 0, 0.8, 0), pale(b), at, LINE);
  const pail = (x: number, y: number, z: number) => {
    const here = within(at, x, z, 0, y);
    b.add(round(0.13, 0.105, 0.2, 8), b.planks(), here, LINE);
    hoop(b, here, 0.12, 0.11, 8, 0.03);
  };
  pail(-0.16, 0.84, 0);
  pail(0.16, 0.84, 0);
  pail(0, 1.04, 0);
}

/** A sake cask: a tub wrapped in straw matting, roped twice round, with a rope across its lid. */
export function cask(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('cask', at);
  b.add(tiled(turned([[0.29, 0], [0.335, 0.15], [0.335, 0.47], [0.3, 0.62]], 8), 0.66, 0.2, 0.2), straw(b), at, LINE);
  for (const y of [0.11, 0.47]) roped(b, round(0.35, 0.35, 0.045, 8, y), at);
  b.add(lid(0.3, 8, 0.62), pale(b), at);
  roped(b, block(0.58, 0.025, 0.035, 0, 0.615, 0, 0.6), at);
}

/** Casks as an inn shows them off: two on the ground and one across them. */
export function casks(b: TownBuilder, at: THREE.Matrix4): void {
  cask(b, within(at, -0.36, 0, 0.3));
  cask(b, within(at, 0.36, 0, -0.5));
  cask(b, within(at, 0, -0.04, 1.1, 0.62));
}

/**
 * A rice bale lying on the ground, its ends toward +z and -z: a drum of straw with a round straw cap tied over each
 * end. The thatch's own dark courses fall across it as its turns of rope.
 */
export function bale(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('bale', at);
  const r = 0.28;
  const long = 0.84;
  const body = tiled(new THREE.CylinderGeometry(r, r, long, 8, 1, true), 0.5, 0.5, 0.08);
  body.rotateX(Math.PI / 2);
  body.translate(0, r, 0);
  b.add(body, straw(b), at, LINE);
  for (const s of [-1, 1]) {
    const cap = tiled(new THREE.ConeGeometry(r, 0.09, 8, 1, true), 1, 0.1, 0.36);
    cap.rotateX((s * Math.PI) / 2);
    cap.translate(0, r, s * (long / 2 + 0.045));
    b.add(cap, straw(b), at);
  }
}

/** Bales stacked against a wall, ends to the street: a row on the ground and a shorter row lying in its hollows. */
export function bales(b: TownBuilder, at: THREE.Matrix4, count: number): void {
  const below = Math.ceil(count * 0.6);
  const pitch = 0.585;
  for (let k = 0; k < count; k++) {
    const up = k >= below;
    const i = up ? k - below : k;
    const n = up ? count - below : below;
    bale(b, within(at, (i - (n - 1) / 2) * pitch, 0, 0, up ? 0.5 : 0));
  }
}

/** A crate: the owner's boards, with a batten round it near the foot and the top and a lid that stands a little proud. */
export function crate(b: TownBuilder, at: THREE.Matrix4, w = 0.8, h = 0.6, d = 0.7): void {
  b.things.part('crate', at, w, h, d);
  b.add(block(w, h, d), b.planks(), at, LINE);
  for (const y of [0.07, h - 0.17]) b.add(block(w + 0.045, 0.075, d + 0.045, 0, y, 0), wood(b), at);
  b.add(block(w + 0.045, 0.035, d + 0.045, 0, h, 0), wood(b), at);
}

/** Crates as they are left outside a shop: two on the ground, each turned a little, and a smaller one on top. */
export function crates(b: TownBuilder, at: THREE.Matrix4, turns: number[] = [0.1, -0.15]): void {
  crate(b, within(at, -0.45, 0, turns[0] ?? 0));
  crate(b, within(at, 0.45, 0, turns[1] ?? 0));
  crate(b, within(at, 0.05, 0, 0.3, 0.635), 0.66, 0.46, 0.56);
}

// ---- A handcart.

/** A spoked wheel standing across x on the ground of its place. */
function wheel(b: TownBuilder, at: THREE.Matrix4, radius: number): void {
  const wide = 0.08;
  const stand = (geo: THREE.BufferGeometry) => {
    geo.translate(0, radius, 0);
    return geo;
  };
  const rim = new THREE.CylinderGeometry(radius, radius, wide, 10, 1, true);
  rim.rotateZ(Math.PI / 2);
  b.add(stand(rim), wood(b), at, LINE);
  for (const s of [-1, 1]) {
    const cheek = new THREE.RingGeometry(radius - 0.085, radius, 10, 1);
    cheek.rotateY((s * Math.PI) / 2);
    cheek.translate((s * wide) / 2, 0, 0);
    b.add(stand(cheek), wood(b), at);
  }
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3 + 0.3;
    const reach = radius - 0.05;
    b.add(stand(bar([0, -Math.cos(a) * reach, -Math.sin(a) * reach], [0, Math.cos(a) * reach, Math.sin(a) * reach], 0.06, 3)), wood(b), at);
  }
  const hub = new THREE.CylinderGeometry(0.09, 0.09, 0.17, 6);
  hub.rotateZ(Math.PI / 2);
  trim(b, stand(hub), at);
}

/**
 * A handcart, its shafts toward +z and resting on the ground: two spoked wheels, a bed of boards on two long beams
 * that run on forward as the shafts, and a bar across their ends to pull by. It can carry bales or crates.
 */
export function handcart(b: TownBuilder, at: THREE.Matrix4, load: 'bales' | 'crates' | 'none' = 'none', solid?: Circle[]): void {
  b.things.part('cart', at);
  if (solid) keepOut(solid, at, 0, 0.4, 1.2);
  const radius = 0.5;
  for (const s of [-1, 1]) wheel(b, within(at, s * 0.66, 0), radius);
  trim(b, bar([-0.66, radius, 0], [0.66, radius, 0], 0.07), at);
  // Everything above the axle tips forward about it, until the shafts' ends touch the ground.
  const bed = at.clone().multiply(new THREE.Matrix4().makeRotationX(0.262).setPosition(0, radius, 0));
  for (const s of [-1, 1]) b.add(block(0.075, 0.075, 3.05, s * 0.43, 0.04, 0.58), wood(b), bed, LINE);
  b.add(block(1.0, 0.05, 1.75, 0, 0.115, -0.02), b.planks(), bed, LINE);
  b.add(block(1.0, 0.065, 0.065, 0, 0.045, 2.03), wood(b), bed);
  for (const z of [-0.86, 0.82]) b.add(block(1.0, 0.16, 0.05, 0, 0.165, z), wood(b), bed);
  if (load === 'bales') {
    for (const z of [-0.4, 0.2]) bale(b, within(bed, 0, z, Math.PI / 2, 0.165));
    bale(b, within(bed, 0, -0.1, Math.PI / 2, 0.165 + 0.49));
  } else if (load === 'crates') {
    crate(b, within(bed, 0, -0.35, 0.05, 0.165), 0.8, 0.5, 0.7);
    crate(b, within(bed, 0.05, 0.38, -0.1, 0.165), 0.7, 0.42, 0.6);
  }
}

// ---- Lanterns.

/** A stone lantern: a foot, a shaft, a table, a lit box between four little posts, a wide cap and a jewel on top. */
export function stoneLantern(b: TownBuilder, at: THREE.Matrix4, solid?: Circle[]): void {
  if (solid) keepOut(solid, at, 0, 0, 0.4);
  b.add(round(0.3, 0.36, 0.16, 6, 0, false), stone(b), at, LINE);
  b.add(round(0.11, 0.14, 0.72, 6, 0.16), stone(b), at, LINE);
  b.add(round(0.3, 0.17, 0.13, 6, 0.88, false), stone(b), at, LINE);
  lit(b, block(0.3, 0.3, 0.3, 0, 1.01, 0), at);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(block(0.07, 0.3, 0.07, sx * 0.15, 1.01, sz * 0.15), stone(b), at);
  const cap = new THREE.ConeGeometry(0.46, 0.3, 6);
  cap.translate(0, 1.31 + 0.15, 0);
  b.add(cap, stone(b), at, LINE);
  const jewel = new THREE.OctahedronGeometry(0.085);
  jewel.translate(0, 1.66, 0);
  b.add(jewel, stone(b), at);
}

/**
 * A paper lantern: lit paper on ribs, a dark cap at each end. `at` is where its arm leaves the wall; the arm reaches
 * `arm` toward +z and the lantern hangs from its end. With no arm it hangs from `at` itself.
 */
export function paperLantern(b: TownBuilder, at: THREE.Matrix4, arm = 0, size = 1): void {
  const here = within(at, 0, arm);
  b.things.part('lantern', here, size, arm);
  if (arm > 0) b.add(block(0.06, 0.06, arm + 0.12, 0, 0, arm / 2 - 0.02), timber(b), at);
  const wide = 0.17 * size;
  const high = 0.44 * size;
  const foot = -0.1 - high;
  lit(b, turned([[wide * 0.5, 0], [wide, high * 0.24], [wide, high * 0.76], [wide * 0.5, high]], 8, foot), here, LINE);
  for (const t of [0.24, 0.5, 0.76]) trim(b, round(wide + 0.006, wide + 0.006, 0.014, 8, foot + high * t - 0.007), here);
  trim(b, round(wide * 0.56, wide * 0.56, 0.035, 6, -0.1), here);
  trim(b, round(wide * 0.56, wide * 0.56, 0.035, 6, foot - 0.035), here);
  trim(b, lid(wide * 0.56, 6, foot - 0.035).rotateX(Math.PI).translate(0, 2 * (foot - 0.035), 0), here);
  trim(b, bar([0, -0.07, 0], [0, 0, 0], 0.016, 3), here);
}

// ---- Cloth and signs.

/**
 * A shop's curtain, hung from a rod: `at` is the middle of the rod. One cloth along the top, slit into strips below,
 * and on each strip a crest in white: a disc or a ring, which mean nothing.
 */
export function curtain(b: TownBuilder, at: THREE.Matrix4, wide: number, drop: number, colour: number, crest: 'disc' | 'ring'): void {
  b.things.part('curtain', at, wide, drop, colour, crest === 'ring' ? 1 : 0);
  const strips = Math.max(2, Math.round(wide / 0.85));
  const each = wide / strips;
  const joined = drop * 0.26;
  b.add(bar([-wide / 2 - 0.09, 0, 0], [wide / 2 + 0.09, 0, 0], 0.035), wood(b), at);
  const top = new THREE.PlaneGeometry(wide, joined);
  top.translate(0, -0.015 - joined / 2, 0);
  dyed(b, top, colour, at);
  for (let i = 0; i < strips; i++) {
    const x = -wide / 2 + (i + 0.5) * each;
    const strip = new THREE.PlaneGeometry(each - 0.035, drop - joined);
    strip.translate(x, -0.015 - joined - (drop - joined) / 2, 0);
    dyed(b, strip, colour, at);
    const r = Math.min(0.19, each * 0.27);
    const mark = crest === 'disc' ? new THREE.CircleGeometry(r, 12) : new THREE.RingGeometry(r * 0.6, r, 12, 1);
    mark.translate(x, -0.015 - drop * 0.56, 0.014);
    painted(b, mark, at);
  }
}

/**
 * A banner on a pole: `at` is the foot of the pole, and the cloth hangs to the side given (+1 is toward +x). A bar at
 * the top holds it out, ties hold it to the pole and the bar, and a band of a second colour runs across it.
 */
export function banner(b: TownBuilder, at: THREE.Matrix4, colour: number, band: number, side = 1): void {
  b.things.part('banner', at, colour, band, side);
  const high = 4.9;
  const wide = 0.6;
  const long = 2.45;
  const top = high - 0.32;
  const x = side * (0.08 + wide / 2);
  b.add(round(0.032, 0.05, high, 6), wood(b), at);
  b.add(block(0.8, 0.04, 0.04, side * 0.36, high - 0.24, 0), wood(b), at);
  const cloth = new THREE.PlaneGeometry(wide, long);
  cloth.translate(x, top - long / 2, 0);
  dyed(b, cloth, colour, at);
  for (const face of [1, -1]) {
    const stripe = new THREE.PlaneGeometry(wide, 0.3);
    stripe.translate(x, top - 0.5, face * 0.012);
    dyed(b, stripe, band, at);
  }
  for (const y of [top - 0.2, top - 0.9, top - 1.6, top - 2.3]) b.add(block(0.1, 0.035, 0.022, side * 0.05, y, 0), pale(b), at);
  for (const out of [0.3, 0.6]) b.add(block(0.035, 0.1, 0.022, side * out, top - 0.02, 0), pale(b), at);
}

/**
 * A shop's signboard, to stand on its lean-to: a pale plank on a sill under a strip of roof, with one plain shape
 * painted on the face that looks at the street.
 */
export function signboard(b: TownBuilder, at: THREE.Matrix4, colour: number, sign: 'disc' | 'ring' | 'square'): void {
  b.things.part('sign', at, colour);
  b.add(block(1.0, 0.2, 0.3, 0, -0.06, 0), timber(b), at);
  b.add(block(1.3, 0.56, 0.06, 0, 0.13, 0), pale(b), at, LINE);
  b.add(block(1.46, 0.05, 0.22, 0, 0.69, 0), timber(b), at);
  const mark = sign === 'disc' ? new THREE.CircleGeometry(0.19, 12) : sign === 'ring' ? new THREE.RingGeometry(0.12, 0.2, 12, 1) : new THREE.PlaneGeometry(0.34, 0.34);
  mark.translate(0, 0.41, 0.036);
  dyed(b, mark, colour, at);
}

// ---- By a door, against a wall, under an eave.

/**
 * Split firewood stacked against the wall behind `at`, between two stakes. The stack itself is one dark block, which
 * is the shadow between the logs; the logs are their pale cut ends toward the street, no two the same, and a last row
 * of them lying along the top.
 */
export function firewood(b: TownBuilder, at: THREE.Matrix4, wide = 1.4, high = 0.72): void {
  b.things.part('firewood', at, wide, high);
  const deep = 0.36;
  const face = 0.03 + deep;
  b.add(block(wide, high, deep, 0, 0, 0.03 + deep / 2), timber(b), at, LINE);
  const rows = Math.max(2, Math.round(high / 0.18));
  const each = Math.max(3, Math.round(wide / 0.2));
  const tall = high / rows;
  const across = wide / each;
  const roll = chance(wide * 31 + at.elements[12], high * 17 + at.elements[14]);
  const ends: number[][][][] = [[], []];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < each; i++) {
      // A half or a quarter of a log, filling its place but for a crack of shadow, and turned as it fell.
      const x = -wide / 2 + (i + 0.5) * across;
      const y = (j + 0.5) * tall;
      const corners = roll() < 0.5 ? 4 : 5;
      const turn = roll() * Math.PI * 2;
      const end: number[][] = [];
      for (let k = 0; k < corners; k++) {
        const a = turn + (k / corners) * Math.PI * 2 + (roll() - 0.5) * 0.3;
        const reach = 0.47 + roll() * 0.07;
        end.push([x + Math.cos(a) * across * reach, y + Math.sin(a) * tall * reach, face + 0.006]);
      }
      ends[roll() < 0.4 ? 0 : 1].push(end);
    }
  }
  // (Some were split this week and are still pale; the rest have gone the colour of the wood round them.)
  if (ends[0].length) painted(b, faces(ends[0]), at);
  if (ends[1].length) b.add(faces(ends[1]), wood(b), at, 0, false, false);
  const top = Math.max(3, Math.round(wide / 0.3));
  for (let i = 0; i < top; i++) {
    const log = new THREE.CylinderGeometry(0.1, 0.1, deep, 3, 1, true);
    log.rotateX(-Math.PI / 2);
    log.translate(-wide / 2 + (i + 0.5) * (wide / top), high + 0.02, 0.03 + deep / 2);
    b.add(log, wood(b), at);
  }
  for (const s of [-1, 1]) b.add(bar([s * (wide / 2 + 0.035), 0, face - 0.04], [s * (wide / 2 + 0.035), high + 0.2, face - 0.04], 0.075, 3), timber(b), at);
}

/** A ladder leaning on the wall behind `at`. */
export function ladder(b: TownBuilder, at: THREE.Matrix4, long = 3.2): void {
  b.things.part('ladder', at, long);
  const out = 0.8;
  const up = Math.sqrt(long * long - out * out);
  for (const s of [-1, 1]) b.add(bar([s * 0.22, 0, out + 0.03], [s * 0.22, up, 0.03], 0.055), wood(b), at);
  for (let t = 0.3; t < long - 0.15; t += 0.4) {
    const z = 0.03 + out * (1 - t / long);
    b.add(bar([-0.24, (t / long) * up, z], [0.24, (t / long) * up, z], 0.045, 3), wood(b), at);
  }
}

/** A broom of twigs leaning on the wall behind `at`. */
export function broom(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('broom', at);
  b.add(bar([0, 0.3, 0.26], [0, 1.45, 0.05], 0.03), wood(b), at);
  const head = new THREE.CylinderGeometry(0.035, 0.16, 0.42, 6, 1, true);
  head.scale(1, 1, 0.45);
  head.translate(0, 0.21, 0);
  head.rotateX(-0.18);
  head.translate(0, 0, 0.32);
  b.add(tiled(head, 0.3, 0.14, 0.2), straw(b), at, LINE);
  trim(b, round(0.04, 0.04, 0.04, 6, 0.38).translate(0, 0, 0.245), at);
}

/** A stepping stone before a door, with a pair of clogs left on it. */
export function doorstone(b: TownBuilder, at: THREE.Matrix4): void {
  const stoneShape = round(0.3, 0.34, 0.1, 7, 0, true);
  stoneShape.scale(1.25, 1, 0.62);
  b.add(stoneShape, stone(b), at, LINE);
  const top = lid(0.3, 7, 0.1);
  top.scale(1.25, 1, 0.62);
  b.add(top, stone(b), at);
  for (const s of [-1, 1]) b.add(block(0.085, 0.045, 0.21, s * 0.07 + 0.1, 0.1, 0.01, s * 0.08), wood(b), at);
}

/** A little pine in a glazed pot. */
export function pottedPine(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('pine', at);
  dyed(b, turned([[0.13, 0], [0.21, 0.24], [0.18, 0.27]], 8), INDIGO, at, LINE);
  b.add(bar([0, 0.24, 0], [0.07, 0.55, 0.02], 0.05, 3), timber(b), at);
  b.add(bar([0.07, 0.55, 0.02], [-0.06, 0.82, 0], 0.04, 3), timber(b), at);
  for (const [x, y, z, r] of [[0.12, 0.58, 0.04, 0.2], [-0.14, 0.76, -0.02, 0.19], [0, 0.95, 0.02, 0.16]]) {
    // (A ball of needles, lit as a ball and not as twenty flat faces.)
    const needles = new THREE.IcosahedronGeometry(r, 0);
    needles.setAttribute('normal', needles.getAttribute('position').clone());
    needles.normalizeNormals();
    needles.scale(1.15, 0.5, 1.15);
    needles.translate(x, y, z);
    dyed(b, needles, MOSS, at, LINE);
  }
}

/** A trough of water for horses. */
export function trough(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('trough', at);
  b.add(block(1.5, 0.36, 0.5, 0, 0.08, 0), b.planks(), at, LINE);
  for (const s of [-1, 1]) b.add(block(0.1, 0.1, 0.56, s * 0.55, 0, 0), wood(b), at);
  const water = new THREE.PlaneGeometry(1.38, 0.38);
  water.rotateX(-Math.PI / 2);
  water.translate(0, 0.446, 0);
  dyed(b, water, INDIGO, at);
}

/**
 * Persimmons drying on strings under the eave of the wall behind `at`: a pole on two arms from the wall, and the
 * fruit hanging from it.
 */
export function dryingRack(b: TownBuilder, at: THREE.Matrix4, wide = 1.7): void {
  const y = 2.02;
  const z = 0.42;
  for (const s of [-1, 1]) b.add(block(0.05, 0.05, z + 0.1, s * (wide / 2 - 0.1), y - 0.05, (z + 0.1) / 2), timber(b), at);
  b.add(bar([-wide / 2, y + 0.02, z], [wide / 2, y + 0.02, z], 0.04), wood(b), at);
  const strings = Math.round((wide - 0.3) / 0.3);
  for (let i = 0; i < strings; i++) {
    const x = (i - (strings - 1) / 2) * 0.3;
    const long = 0.55 + ((i * 5) % 3) * 0.07;
    roped(b, bar([x, y, z], [x, y - long, z], 0.014, 3), at);
    for (let k = 0; k < 3; k++) {
      const fruit = new THREE.OctahedronGeometry(0.065);
      fruit.scale(1, 0.85, 1);
      fruit.translate(x, y - 0.16 - k * ((long - 0.2) / 2), z);
      dyed(b, fruit, PERSIMMON, at);
    }
  }
}

/** A bench as a tea house sets out: boards on two trestles, under a red felt with a pale edge. */
export function bench(b: TownBuilder, at: THREE.Matrix4, felt = true): void {
  b.things.part('bench', at, felt ? 1 : 0);
  b.add(block(1.8, 0.06, 0.62, 0, 0.38, 0), b.planks(), at, LINE);
  for (const s of [-1, 1]) b.add(block(0.06, 0.38, 0.5, s * 0.72, 0, 0), wood(b), at);
  b.add(block(1.5, 0.05, 0.05, 0, 0.14, 0), wood(b), at);
  if (felt) {
    b.add(block(1.9, 0.02, 0.7, 0, 0.44, 0), pale(b), at);
    dyed(b, block(1.84, 0.03, 0.62, 0, 0.445, 0), MADDER, at);
    // Its ends hang down over the ends of the boards.
    for (const s of [-1, 1]) {
      b.add(block(0.012, 0.22, 0.7, s * 0.944, 0.24, 0), pale(b), at);
      dyed(b, block(0.014, 0.19, 0.62, s * 0.95, 0.27, 0), MADDER, at);
    }
  }
}

/** A tray with a pot of tea and two cups, to stand on a bench. */
export function teaTray(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('tray', at);
  trim(b, block(0.42, 0.025, 0.3), at);
  dyed(b, turned([[0.05, 0], [0.085, 0.05], [0.07, 0.12], [0.03, 0.13]], 7, 0.025).translate(-0.09, 0, 0), INDIGO, at);
  for (const z of [-0.07, 0.07]) b.add(round(0.035, 0.028, 0.045, 6, 0.025, false).translate(0.1, 0, z), pale(b), at);
}

/** The great paper parasol of a tea house: a pole in a block of wood, a red canopy on pale ribs, a dark cap. */
export function parasol(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('parasol', at);
  const high = 2.5;
  const reach = 1.45;
  const drop = 0.44;
  b.add(block(0.34, 0.16, 0.34), wood(b), at, LINE);
  b.add(round(0.032, 0.032, high, 6), wood(b), at);
  const canopy = new THREE.ConeGeometry(reach, drop, 12, 1, true);
  canopy.translate(0, high - drop / 2, 0);
  dyed(b, canopy, MADDER, at, BOLD);
  // (A twelve-sided cone's corners are where its ribs are.)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.add(bar([Math.sin(a) * 0.08, high + 0.006, Math.cos(a) * 0.08], [Math.sin(a) * (reach + 0.05), high - drop - 0.01, Math.cos(a) * (reach + 0.05)], 0.028, 3), pale(b), at);
    b.add(bar([0, high - 0.75, 0], [Math.sin(a) * reach * 0.55, high - drop * 0.56 - 0.02, Math.cos(a) * reach * 0.55], 0.02, 3), pale(b), at);
  }
  const cap = new THREE.ConeGeometry(0.13, 0.12, 8);
  cap.translate(0, high + 0.05, 0);
  trim(b, cap, at);
}

/** A bench under a parasol, a tray of tea on it: the tea house's seat in the square. */
export function teaSeat(b: TownBuilder, at: THREE.Matrix4, solid: Circle[]): void {
  bench(b, at);
  teaTray(b, within(at, -0.35, 0.02, 0.2, 0.48));
  parasol(b, within(at, 1.3, -0.5));
  keepOut(solid, at, 0, 0, 1.1);
  keepOut(solid, at, 1.3, -0.5, 0.3);
}

// ---- The square.

/**
 * The well: a ring of stone blocks in two courses, dark water in it, a roof on two posts, and under the roof a
 * pulley with its rope, one end down the well and the other at a bucket left on the stones.
 */
export function well(b: TownBuilder, at: THREE.Matrix4, solid: Circle[]): void {
  const stones = 8;
  const reach = 0.84;
  for (let course = 0; course < 2; course++) {
    for (let i = 0; i < stones; i++) {
      const geo = new THREE.BoxGeometry(0.74, 0.34, 0.3);
      geo.translate(0, 0.17 + course * 0.34, reach);
      geo.rotateY(((i + course * 0.5) / stones) * Math.PI * 2);
      b.add(geo, stone(b), at, LINE);
    }
  }
  trim(b, lid(0.76, 8, 0.36), at);
  for (const s of [-1, 1]) b.add(block(0.16, 2.5, 0.16, s * 1.2, 0, 0), timber(b), at, BOLD);
  b.add(block(2.7, 0.14, 0.14, 0, 2.2, 0), timber(b), at);
  b.roof(at, 'gable', 1.75, 1.15, 2.35, 34, 1, true, 0.24);
  const pulley = new THREE.CylinderGeometry(0.14, 0.14, 0.06, 8);
  pulley.rotateX(Math.PI / 2);
  pulley.translate(0, 1.92, 0);
  b.add(pulley, wood(b), at, LINE);
  trim(b, block(0.035, 0.2, 0.035, 0, 2.0, 0), at);
  roped(b, bar([0.14, 1.92, 0], [0.14, 0.4, 0], 0.022, 3), at);
  roped(b, bar([-0.14, 1.92, 0], [-0.8, 1.07, 0.1], 0.022, 3), at);
  bucket(b, within(at, -0.82, 0.1, 0.5, 0.68), true);
  bucket(b, within(at, 1.25, 0.75, -0.4));
  keepOut(solid, at, 0, 0, 1.5);
}

/**
 * The fire watch tower: four tall legs tied and braced, a floor with a rail, a ladder up to it, a roof, and under
 * the roof the bell that is rung when smoke is seen.
 */
export function watchTower(b: TownBuilder, at: THREE.Matrix4, solid: Circle[]): void {
  const high = 8.2;
  const half = 1.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(block(0.24, high, 0.24, sx * half, 0, sz * half), timber(b), at, BOLD);
  const ties = [0.2, 2.6, 5.2];
  for (const y of ties.slice(1)) {
    for (const s of [-1, 1]) {
      b.add(block(2.3, 0.14, 0.12, 0, y, s * half), timber(b), at);
      b.add(block(0.12, 0.14, 2.3, s * half, y, 0), timber(b), at);
    }
  }
  // One brace on each side of each storey, leaning the other way on the storey above.
  for (let level = 0; level < 2; level++) {
    const y0 = ties[level] + 0.1;
    const y1 = ties[level + 1];
    for (const s of [-1, 1]) {
      const lean = s * (level ? -1 : 1);
      b.add(bar([-lean * 0.93, y0, s * half], [lean * 0.93, y1, s * half], 0.1), timber(b), at);
      b.add(bar([s * half, y0, lean * 0.93], [s * half, y1, -lean * 0.93], 0.1), timber(b), at);
    }
  }
  b.add(tiled(block(3.0, 0.14, 3.0, 0, 6.3, 0), 2), b.planks(), at, BOLD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(block(0.1, 0.95, 0.1, sx * 1.42, 6.44, sz * 1.42), timber(b), at);
  for (const y of [6.85, 7.3]) {
    for (const s of [-1, 1]) {
      b.add(block(3.0, 0.08, 0.08, 0, y, s * 1.42), timber(b), at);
      b.add(block(0.08, 0.08, 3.0, s * 1.42, y, 0), timber(b), at);
    }
  }
  // The ladder leans on the south side.
  for (const s of [-1, 1]) b.add(bar([s * 0.3, 0, 2.2], [s * 0.3, 6.75, 1.56], 0.075), wood(b), at);
  for (let y = 0.45; y < 6.5; y += 0.45) b.add(block(0.6, 0.05, 0.05, 0, y, 2.2 - (y / 6.75) * 0.64), wood(b), at);
  // The bell hangs from a beam that runs out under the eave on the south side, past the rail, so the square can see it.
  b.add(block(0.14, 0.14, 3.2, 0, 7.92, 0.45), timber(b), at);
  trim(b, block(0.03, 0.1, 0.03, 0, 7.82, 1.8), at);
  b.add(turned([[0.27, 0], [0.245, 0.05], [0.2, 0.2], [0.185, 0.38], [0.12, 0.47], [0, 0.5]], 10, 7.32).translate(0, 0, 1.8), stone(b), at, LINE);
  trim(b, round(0.262, 0.277, 0.05, 10, 7.32).translate(0, 0, 1.8), at);
  trim(b, round(0.2, 0.205, 0.03, 10, 7.66).translate(0, 0, 1.8), at);
  b.roof(at, 'pyramid', 2.1, 2.1, high, 36, 3, true, 0.22);
  keepOut(solid, at, 0, 0, 1.7);
  // (The rain barrel at its foot can be broken, and its circle goes with it: things.ts.)
  b.things.one(
    () => {
      rainBarrel(b, within(at, -1.75, 1.35, 0.3));
      keepOut(solid, at, -1.75, 1.35, 0.5);
    },
    { at: within(at, -1.75, 1.35), radius: 0.5, claims: solid }
  );
}

/**
 * The board where the town's notices are hung, on a low bank of stone: two posts and a strip of roof, a wall of
 * boards between them, and on it the notices themselves, which are blank wood here (nothing in the town is written).
 */
export function noticeBoard(b: TownBuilder, at: THREE.Matrix4, solid: Circle[]): void {
  b.add(block(3.3, 0.28, 1.3), stone(b), at, LINE);
  for (const s of [-1, 1]) b.add(block(0.16, 2.6, 0.16, s * 1.3, 0.28, 0), timber(b), at, LINE);
  b.add(tiled(block(2.44, 1.1, 0.06, 0, 1.45, 0), 1.4), b.planks(), at, LINE);
  b.add(block(2.7, 0.1, 0.1, 0, 1.35, 0), timber(b), at);
  const slips = [[-0.86, 0.62, 0.42], [-0.3, 0.74, 0.5], [0.3, 0.56, 0.44], [0.85, 0.7, 0.4]];
  for (const [x, tall, wide] of slips) {
    b.add(block(wide, tall, 0.03, x, 2.44 - tall, 0.045), pale(b), at);
    b.add(block(wide + 0.04, 0.04, 0.05, x, 2.44, 0.045), wood(b), at);
  }
  b.roof(at, 'gable', 1.8, 0.62, 2.82, 30, 3, true, 0.16);
  // A low rail keeps people a step back from it.
  for (const s of [-1, 1]) b.add(block(0.08, 0.6, 0.08, s * 1.45, 0.28, 0.55), timber(b), at);
  b.add(block(3.0, 0.07, 0.07, 0, 0.82, 0.55), timber(b), at);
  for (const x of [-1.2, 0, 1.2]) keepOut(solid, at, x, 0, 0.75);
}

// ---- Gates, fences, straw.

/** A run of board fence along x, `long` metres, its middle at the place: the owner's boards under a rail, a post every stride or two. */
export function fence(b: TownBuilder, at: THREE.Matrix4, long: number, solid: Circle[], high = 1.05): void {
  // It is made a stretch at a time, post to post, so that a car driven through it takes out the stretch it hit and
  // leaves the rest standing (things.ts). A stretch is its boards, its length of rail, the post it starts at (the
  // last stretch has the end post too) and the circles that fall in it. Together they are the fence as it was made
  // in one piece: the boards' drawing runs on from stretch to stretch, and the circles are the same ones in the same order.
  const posts = Math.max(2, Math.round(long / 2.6) + 1);
  let x = -long / 2 + 0.3;
  for (let i = 0; i + 1 < posts; i++) {
    const from = -long / 2 + (i / (posts - 1)) * long;
    const to = -long / 2 + ((i + 1) / (posts - 1)) * long;
    const last = i + 2 === posts;
    const stretch = within(at, (from + to) / 2, 0);
    b.things.one(
      () => {
        b.things.part('fence', stretch, to - from, high, last ? 2 : 1);
        const boardsShape = new THREE.BoxGeometry(to - from, high, 0.07);
        tiled(boardsShape, (to - from) / 1.8);
        // (The two long faces, which are the eight corners after the first sixteen, each take up the drawing where the stretch before left it.)
        const uv = boardsShape.getAttribute('uv');
        for (let k = 16; k < 24; k++) uv.setX(k, uv.getX(k) + (k < 20 ? from + long / 2 : long / 2 - to) / 1.8);
        boardsShape.translate((from + to) / 2, high / 2, 0);
        b.add(boardsShape, b.planks(), at, LINE);
        const railFrom = from - (i === 0 ? 0.05 : 0);
        const railTo = to + (last ? 0.05 : 0);
        b.add(block(railTo - railFrom, 0.05, 0.15, (railFrom + railTo) / 2, high, 0), wood(b), at);
        b.add(block(0.12, high + 0.14, 0.12, from, 0, 0.02), timber(b), at);
        if (last) b.add(block(0.12, high + 0.14, 0.12, to, 0, 0.02), timber(b), at);
        for (; x < (last ? long / 2 : to); x += 0.75) keepOut(solid, at, x, 0, 0.3);
      },
      { at: stretch, radius: (to - from) / 2, claims: solid }
    );
  }
}

/**
 * A gate across the highway, the place at its middle and the road running through along z: two great posts on stone
 * feet, two beams braced at the corners, a roof, a lantern under each end of the beam, and a wing of fence to each
 * side so the gate is a way through something.
 */
export function gate(b: TownBuilder, at: THREE.Matrix4, solid: Circle[], half = 5.1): void {
  for (const s of [-1, 1]) {
    b.add(block(0.5, 4.7, 0.5, s * half, 0, 0), timber(b), at, BOLD);
    b.add(block(0.84, 0.3, 0.84, s * half, 0, 0), stone(b), at, LINE);
    b.add(bar([s * (half - 0.25), 2.6, 0], [s * (half - 1.15), 3.42, 0], 0.16), timber(b), at);
    paperLantern(b, within(at, s * (half - 1.25), 0, 0, 3.4), 0, 1.5);
    fence(b, within(at, s * (half + 2.15), 0), 3.8, solid, 1.7);
    b.add(block(0.2, 2.0, 0.2, s * (half + 4.1), 0, 0), timber(b), at, LINE);
    keepOut(solid, at, s * half, 0, 0.5);
  }
  b.add(block(half * 2 + 2, 0.42, 0.42, 0, 4.1, 0), timber(b), at, BOLD);
  b.add(block(half * 2 + 0.4, 0.26, 0.3, 0, 3.4, 0), timber(b), at);
  b.roof(at, 'gable', half + 1.5, 1.25, 4.6, 30, 1, true, 0.3);
}

/**
 * A stack of rice straw, built round a pole: the sheaves lean in a skirt, and a hat of straw is tied over the top to
 * shed the rain.
 */
export function strawStack(b: TownBuilder, at: THREE.Matrix4, radius: number, high: number): void {
  b.things.part('stack', at, radius, high);
  const body = turned([[radius, 0], [radius * 0.84, high * 0.52], [radius * 0.34, high * 0.8], [radius * 0.42, high * 0.83], [radius * 0.05, high]], 7);
  b.add(tiled(body, (radius * 6.3) / 3.2, (high * 1.1) / 3.2, 0.02), straw(b), at, BOLD);
  roped(b, round(radius * 0.37, radius * 0.37, 0.07, 7, high * 0.785), at);
  b.add(round(0.035, 0.045, 0.5, 4, high - 0.1), wood(b), at);
}

/** One of the stacks a farm asks for: where it stands in the yard, and its size. */
export interface Stack {
  x: number;
  z: number;
  radius: number;
  high: number;
}

/**
 * A farmyard, the place being the farmhouse's own, its front `wide` across: a board fence across the front of the
 * yard with a way in between two posts, the straw stacks where the plan has thrown them, and by the house what a farm
 * leaves out of doors. A farm can be laid out with a road through its yard: the fence stops short of the road, and
 * whatever else would stand in it is left out.
 */
export function farmyard(b: TownBuilder, at: THREE.Matrix4, wide: number, stacks: Stack[], ground: Ground): void {
  const free = (x: number, z: number, radius: number) => {
    const p = onGround(at, x, z);
    return ground.free(p.x, p.z, radius);
  };
  for (const s of [-1, 1]) {
    // Each side of the fence runs out from the way in as far as the ground is free, half a metre at a time.
    const whole = wide / 2 + 2.5;
    let run = 0;
    if (free(s * 2.2, 9.5, 0.3)) while (run < whole && free(s * (2.2 + Math.min(whole, run + 0.5)), 9.5, 0.3)) run = Math.min(whole, run + 0.5);
    if (run < 1.5) continue;
    fence(b, within(at, s * (2.2 + run / 2), 9.5), run, ground.solid);
    b.add(block(0.18, 1.5, 0.18, s * 2.2, 0, 9.5), timber(b), at, LINE);
    b.add(block(0.3, 0.12, 0.3, s * 2.2, 0, 9.5), stone(b), at);
  }
  // (Two stacks may stand skirt to skirt, as the plan throws them, but not one inside another.)
  const standing = stacks.filter((stack, i) => free(stack.x, stack.z, stack.radius * 0.85) && !stacks.slice(0, i).some((other) => Math.hypot(other.x - stack.x, other.z - stack.z) < (other.radius + stack.radius) * 0.6));
  for (const stack of standing) {
    b.things.one(
      () => {
        strawStack(b, within(at, stack.x, stack.z), stack.radius, stack.high);
        keepOut(ground.solid, at, stack.x, stack.z, stack.radius * 0.85);
      },
      { at: within(at, stack.x, stack.z), radius: stack.radius * 0.85, claims: ground.solid }
    );
  }
  // At most farms a cart or a trough stands in the yard, turned however it was left, clear of the door and the way in.
  const roll = chance(at.elements[12], at.elements[14]);
  const x = wide / 2 + 1.2 + roll() * 1.5;
  const z = 3.2 + roll() * 2.5;
  const left = roll();
  if (left >= 0.7 || !free(x, z, 1.6)) return;
  if (left < 0.4) b.things.one(() => handcart(b, within(at, x, z, 0.4 + roll() * 2.2), roll() < 0.5 ? 'bales' : 'none', ground.solid), { at: within(at, x, z), radius: 1.2, claims: ground.solid });
  else {
    b.things.one(
      () => {
        trough(b, within(at, x, z, roll() * 3));
        keepOut(ground.solid, at, x, z, 0.8);
      },
      { at: within(at, x, z), radius: 0.8, claims: ground.solid }
    );
  }
}

// ---- Which things stand where.

/** A number between 0 and 1 that is always the same for the same spot of ground, and the ones after it. */
function chance(x: number, z: number): () => number {
  let s = (Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(z * 100), 19349663) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A street as the ground sees it: a line and its width. */
export interface Way {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  width: number;
}

/** The ground of the town: what is free, and what has been taken. */
export interface Ground {
  /** Everything the car is kept out of that is not a building: the plan's own list, which this adds to. */
  solid: Circle[];
  /** Is a circle of ground free: off the streets, out of every building but `own`, and clear of everything stood so far? */
  free(x: number, z: number, radius: number, own?: Footprint): boolean;
  /** Is a spot under a roof of some building other than `own`? Nothing tall can stand there. */
  roofed(x: number, z: number, own?: Footprint): boolean;
  /** Take a circle of ground. A solid thing is added to what the car is kept out of. */
  take(x: number, z: number, radius: number, solid: boolean): void;
  /** How high the ground stands above the land at a spot, where a walkway has been laid (walks.ts). */
  rise?(x: number, z: number): number;
}

/**
 * How near the middle of a street anything may come, past the street's own edge. The posts of the shops' lean-tos are
 * the nearest things there are, never nearer than this; a car sliding down the street sideways has the whole of it.
 */
const VERGE = 0.45;

/**
 * The ground as the small things need to know it. `footprints` and `solid` are the plan's own lists and are read as
 * they stand at each asking, so buildings and things added after this is made are still kept clear of.
 */
export function townGround(footprints: Footprint[], ways: Way[], solid: Circle[]): Ground {
  /** What has been stood that the car can drive over or under: it still takes its ground. */
  const slight: Circle[] = [];
  /** A spot in a building's own space, its middle at 0 and its front toward +z. */
  const inside = (f: Footprint, x: number, z: number): [number, number] => {
    const cos = Math.cos(f.angle);
    const sin = Math.sin(f.angle);
    return [(x - f.x) * cos - (z - f.z) * sin, (x - f.x) * sin + (z - f.z) * cos];
  };
  return {
    solid,
    free(x, z, radius, own) {
      for (const way of ways) {
        const ax = way.x1 - way.x0;
        const az = way.z1 - way.z0;
        const t = Math.min(1, Math.max(0, ((x - way.x0) * ax + (z - way.z0) * az) / (ax * ax + az * az)));
        if (Math.hypot(x - way.x0 - ax * t, z - way.z0 - az * t) < way.width / 2 + VERGE + radius) return false;
      }
      for (const f of footprints) {
        if (f === own) continue;
        const [lx, lz] = inside(f, x, z);
        if (Math.abs(lx) < f.halfW + radius && Math.abs(lz) < f.halfD + radius) return false;
      }
      return ![...solid, ...slight].some((c) => Math.hypot(c.x - x, c.z - z) < c.radius + radius);
    },
    roofed(x, z, own) {
      for (const f of footprints) {
        if (f === own) continue;
        const [lx, lz] = inside(f, x, z);
        const eaves = (f.front?.eaves ?? 0.9) + 0.25;
        if (Math.abs(lx) < f.halfW + eaves && Math.abs(lz) < f.halfD + eaves) return true;
      }
      return false;
    },
    take(x, z, radius, isSolid) {
      (isSolid ? solid : slight).push({ x, z, radius });
    },
  };
}

/** The dice the plan throws for a house that trades: which goods, at which end, how many, how turned, and a banner's dye. */
export interface Dice {
  goods: number;
  side: number;
  count: number;
  turns: number[];
  banner?: number;
}

/**
 * Stand at a building's door what belongs there. `at` is the footprint's own place, as the plan has it. A shop shows
 * its goods under its lean-to with a signboard above and, some of them, a banner at the end; an inn has casks and
 * a bench; a storehouse has bales, a ladder or a cart; a farmhouse has firewood and fruit drying
 * under the eave; a row of houses has at each door what its people left there.
 *
 * Nothing is stood in a street (`ground` says what is free), in a doorway, or inside a neighbour. On a street the
 * houses with no lean-to have only half a metre before the verge, so what stands at their walls is slim.
 */
export function dress(b: TownBuilder, at: THREE.Matrix4, f: Footprint, ground: Ground, dice?: Dice): void {
  const front = f.front;
  if (!front) return;
  const home = within(at, 0, -front.forward);
  const roll = chance(f.x, f.z);
  const wall = front.d / 2;
  const lean = front.leanTo;
  /**
   * Stand a thing in the building's own space, turned, if the ground it takes is free: a circle whose middle is `out`
   * in front of the thing's place (a thing that leans on a wall has its place on the wall). Anything bigger than a
   * bucket, a broom or a stone to step on is solid. Between a lean-to's posts and its wall nothing is asked: that ground is the building's own, no
   * nearer the street than its posts, and its box already keeps the car out.
   */
  const stand = (x: number, z: number, radius: number, make: (place: THREE.Matrix4) => void, turn = 0, out = 0): boolean => {
    // (On a walkway it stands on the stones, not in the earth under them.)
    const foot = onGround(home, x, z);
    const place = within(home, x, z, turn, ground.rise?.(foot.x, foot.z) ?? 0);
    // Whatever is stood is one thing that can break (things.ts), if it is of a kind that breaks. Under a lean-to it
    // has no circle of the plan's, so it is given its own, and it comes down with the lean-to; at a shed it goes
    // when the shed does.
    if (lean !== undefined && z < wall + lean.line && Math.abs(x) < front.w / 2) {
      b.things.one(() => make(place), { at: place, out, radius, of: lean.thing });
      return true;
    }
    const p = onGround(place, 0, out);
    if (!ground.free(p.x, p.z, radius, f)) return false;
    b.things.one(
      () => {
        make(place);
        ground.take(p.x, p.z, radius, radius >= 0.2);
      },
      { at: place, out, radius, claims: ground.solid, of: f.thing }
    );
    return true;
  };
  const door = front.bays.find((bay) => bay.kind === 'door');
  const plain = front.bays.filter((bay) => bay.kind === 'plaster').sort((a, c) => c.width - a.width);
  /** A bay that is not the door, the widest plastered one for choice. */
  const quiet = plain[0] ?? front.bays.find((bay) => bay !== door) ?? front.bays[0];
  const dye = () => DYES[Math.floor(roll() * DYES.length)];
  const other = (colour: number) => DYES[(DYES.indexOf(colour) + 1 + Math.floor(roll() * (DYES.length - 1))) % DYES.length];

  if (lean) {
    // ---- A house with a lean-to: a shop, an inn, the tea house. Its goods stand between the posts and the wall,
    // in a stretch that is not the one before the door.
    const spans = lean.posts.slice(1).map((to, i) => ({ from: lean.posts[i], to }));
    const doorAt = door?.x ?? 0;
    const entry = spans.reduce((best, span, i) => (doorAt >= span.from ? i : best), 0);
    const others = spans.filter((_, i) => i !== entry);
    const side = dice?.side ?? (roll() < 0.5 ? -1 : 1);
    const pitch = others.length ? (side < 0 ? others[0] : others[others.length - 1]) : spans[0];
    const mid = (pitch.from + pitch.to) / 2;
    const deep = wall + 0.82;
    const goods = dice?.goods ?? roll();

    if (f.name === 'inn') {
      // Casks where all can see them, and a bench against the wall on the door's other side.
      stand(mid, deep, 0.8, (place) => casks(b, place));
      const far = others.find((span) => span !== pitch);
      if (far) {
        const seat = (far.from + far.to) / 2;
        stand(seat, wall + 0.42, 0.6, (place) => bench(b, place, false));
        // The dice add a barrel at one end of the bench or at both, a tub, or a crate.
        if (goods < 0.3) for (let k = 0; k < Math.min(2, dice?.count ?? 1); k++) stand(seat + (k ? 1.3 : -1.3), wall + 0.5, 0.34, (place) => barrel(b, place));
        else if (goods < 0.75) stand(seat + side * 1.3, wall + 0.6, 0.45, (place) => (goods < 0.55 ? tub(b, place) : crate(b, place, 0.7, 0.5, 0.6)), 0.2);
      }
    } else if (f.name === 'tea house') {
      stand(mid, wall + 0.42, 0.6, (place) => {
        bench(b, place);
        teaTray(b, within(place, 0.3, 0, -0.3, 0.48));
      });
    } else if (goods < 0.3) {
      const count = dice?.count ?? 2;
      for (let k = 0; k < count; k++) stand(mid + (k - (count - 1) / 2) * 0.76, deep + (k % 2) * 0.1, 0.34, (place) => barrel(b, place, k !== 1));
    } else if (goods < 0.55) stand(mid, deep, 0.9, (place) => bales(b, place, 5));
    else if (goods < 0.75) stand(mid, deep, 0.9, (place) => crates(b, place, dice?.turns));
    else if (goods < 0.88) {
      stand(mid - 0.4, deep, 0.36, (place) => cask(b, place));
      stand(mid + 0.5, deep - 0.05, 0.46, (place) => tub(b, place));
    } else {
      stand(mid - 0.5, deep + 0.1, 0.22, (place) => pottedPine(b, place));
      stand(mid + 0.35, deep, 0.34, (place) => barrel(b, place));
    }

    // The signboard stands on the lean-to's roof over the way in.
    if (f.name !== 'tea house') {
      const span = spans[entry];
      const out = 1.02;
      const shapes = ['disc', 'ring', 'square'] as const;
      b.things.also(lean.thing, () => signboard(b, within(home, (span.from + span.to) / 2, wall + out, 0, lean.edge + (lean.reach - out) * lean.slope), dye(), shapes[Math.floor(roll() * 3)]));
    }

    // A banner, for those the dice give one: beside an end post, clear of the neighbours' roofs, its cloth over the lean-to.
    if (dice?.banner !== undefined) {
      for (const end of [-side, side]) {
        const x = end * (front.w / 2 + 0.34);
        const p = onGround(home, x, wall + lean.line);
        if (ground.roofed(p.x, p.z, f) || !ground.free(p.x, p.z, 0.05, f)) continue;
        const pole = within(home, x, wall + lean.line);
        const cloth = dice.banner;
        b.things.one(() => banner(b, pole, cloth, other(cloth), -end), { at: pole, radius: 0.12, slight: true });
        ground.take(p.x, p.z, 0.05, false);
        break;
      }
    }
    return;
  }

  if (f.name === "merchant's house") {
    // No lean-to: its curtain hangs on the wall over the door, with a lantern beside it and a pine at each side.
    if (door) {
      curtain(b, within(home, door.x, wall + 0.07, 0, 2.02), door.width + 0.2, 0.62, dye(), roll() < 0.5 ? 'ring' : 'disc');
      for (const s of [-1, 1]) stand(door.x + s * (door.width / 2 + 0.3), wall + 0.24, 0.2, (place) => pottedPine(b, place));
    }
    // What the dice give it is slim enough to stand against the wall: a low crate, or firewood.
    if (dice && dice.goods < 0.3) stand(quiet.x, wall + 0.26, 0.24, (place) => crate(b, place, 0.9, 0.5, 0.4));
    else if (dice && dice.goods < 0.75) stand(quiet.x, wall, 0.4, (place) => firewood(b, place, Math.min(1.4, quiet.width - 0.1), 0.6));
    return;
  }

  if (f.name === 'storehouse') {
    // Bales by the door; or, on a lane, where there is no room in front, bales at the side and two low chests by the
    // door. A ladder up one wall, and at some a cart.
    let stacked = stand(quiet.x, wall + 0.52, 0.62, (place) => bales(b, place, 3));
    if (!stacked) {
      stacked = stand(-front.w / 2 - 0.52, 0, 0.62, (place) => bales(b, place, 3), -Math.PI / 2);
      stand(quiet.x, wall + 0.24, 0.22, (place) => {
        crate(b, place, 0.86, 0.5, 0.38);
        crate(b, within(place, 0.08, 0, 0.12, 0.535), 0.6, 0.36, 0.34);
      });
    }
    if (roll() < 0.6) stand(front.w / 2, -0.3 + roll() * 0.6, 0.45, (place) => ladder(b, place, 3.3), Math.PI / 2, 0.45);
    if (roll() < (stacked ? 0.25 : 0.6)) {
      const turn = roll() * Math.PI * 2;
      stand((roll() - 0.5) * 2, wall + 3 + roll(), 1.6, (place) => handcart(b, place, roll() < 0.6 ? 'bales' : 'crates'), turn, 0.55);
    }
    return;
  }

  if (f.name === 'shed') {
    // Firewood along one side, and a bucket or a broom at the corner.
    const s = roll() < 0.5 ? -1 : 1;
    const piled = roll() < 0.6 && stand((s * front.w) / 2, 0, 0.4, (place) => firewood(b, place, Math.min(1.5, front.d - 0.6), 0.6 + roll() * 0.3), (s * Math.PI) / 2);
    if (!piled || roll() < 0.3) stand(-s * (front.w / 2 + 0.3), wall - 0.5, 0.3, (place) => (roll() < 0.5 ? tub(b, place) : bucket(b, place)));
    if (!piled && roll() < 0.3) stand((s * front.w) / 2, 0.2, 0.45, (place) => ladder(b, place, 2.5), (s * Math.PI) / 2, 0.45);
    return;
  }

  if (f.name === 'row house') {
    // At each door a stone to step up by; and by the wall between two doors a bucket, a broom or a pot. At one end
    // of the row, the barrel the street keeps against fire.
    for (const bay of front.bays) {
      if (bay.kind === 'door') {
        if (roll() < 0.85) stand(bay.x, wall + 0.24, 0.19, (place) => doorstone(b, place));
        continue;
      }
      const what = roll();
      const x = bay.x + (roll() - 0.5) * (bay.width - 0.8);
      if (what < 0.25) stand(x, wall + 0.03, 0.14, (place) => broom(b, place));
      else if (what < 0.45) stand(x, wall + 0.22, 0.17, (place) => bucket(b, place, roll() < 0.5));
      else if (what < 0.6) stand(x, wall + 0.24, 0.2, (place) => pottedPine(b, place));
      else if (what < 0.8 && bay.kind === 'plaster') stand(bay.x, wall, 0.4, (place) => firewood(b, place, Math.min(1.3, bay.width - 0.15), 0.55));
    }
    const end = roll() < 0.5 ? -1 : 1;
    stand(end * (front.w / 2 + 0.46), wall - 0.6, 0.4, (place) => rainBarrel(b, place)) || stand(-end * (front.w / 2 + 0.46), wall - 0.6, 0.4, (place) => rainBarrel(b, place));
    return;
  }

  // ---- A farmhouse, in the town or out of it: firewood under the eave, fruit drying over the screens, a tub by the door.
  const screens = front.bays.find((bay) => bay.kind === 'shoji');
  if (screens && roll() < 0.5) {
    const p = onGround(home, screens.x, wall + 0.42);
    if (ground.free(p.x, p.z, 0.1, f)) dryingRack(b, within(home, screens.x, wall), Math.min(1.9, screens.width - 0.7));
  }
  if (roll() < 0.8) stand(quiet.x, wall, 0.4, (place) => firewood(b, place, Math.min(1.4, quiet.width - 0.1), 0.6 + roll() * 0.25)) || stand(-front.w / 2, 0, 0.4, (place) => firewood(b, place, 1.5, 0.75), -Math.PI / 2);
  if (door && roll() < 0.7) {
    const s = door.x < quiet.x ? -1 : 1;
    stand(door.x + s * (door.width / 2 + 0.34), wall + 0.22, 0.17, (place) => (roll() < 0.5 ? bucket(b, place, true) : broom(b, within(place, 0, -0.19))));
  }
}
