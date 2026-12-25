import * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { INDIGO, MADDER, within } from '../../town/props';
import type { Stood } from '../dressStreetGround';
import { bar, block, BOLD, DARK, disc, dyed, heap, lend, lid, LINE, PALE, ROPE, round, sheet, slight, STONE, STRAW, tiled, TIMBER, turned, WOOD } from '../dressStreetShapes';
import { baleWall, UNDYED } from '../dressStreetThings';
import { chance } from '../landmarksKit';

/**
 * What only the samurai have: at their gates, over their walls, in their three streets that break step, in the street of
 * those who make their bows, and on the ground between the moats where they ride. Made as dressStreetThings.ts says: for a
 * driver at a hundred an hour, in big plain shapes, white and black and pine green, with a little lacquer.
 *
 * What stands where a slide ends is straw, and gives way.
 */

/** Sand from the river's bed, washed: the whitest thing in the street, but for snow. */
const SAND = (b: TownBuilder) => b.flat(0xf3ead6, 0.03, 0.14);
/** Lacquer: black, and the red of a saddle or a bow's binding. */
const BLACK = (b: TownBuilder) => b.flat(0x2a2321, 0.1);
const LACQUER = 0xa8321f;
const IRON = DARK;
/** Bamboo that has been oiled and has gone yellow. */
const CANE = (b: TownBuilder) => b.flat(0xc79a4b, 0.07, 0.14);

/** A flame: paper that is always lit, in the shape of fire. */
function flame(b: TownBuilder, at: THREE.Matrix4, x: number, y: number, z: number, wide: number, high: number, colour: number): void {
  b.add(lend('flame', () => new THREE.ConeGeometry(1, 1, 5, 1, true).translate(0, 0.5, 0)).scale(wide, high, wide).translate(x, y, z), b.glow(colour), at, 0, false, false);
}

/** An iron basket on three legs, with pine wood burning in it (150). Its light is that of a lantern twice the size. */
export function fireBasket(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('post', at, 1.5);
  b.things.part('firewood', within(at, 0, 0, 0, 1.3), 0.7, 0.4);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    b.add(bar([Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52], [-Math.sin(a) * 0.16, 1.5, -Math.cos(a) * 0.16], 0.07), IRON(b), at);
  }
  // (Its hoops are flat rings with the fire seen between them.)
  b.add(round(0.27, 0.2, 0.1, 7, 1.34), IRON(b), at, LINE);
  b.add(round(0.44, 0.38, 0.12, 7, 1.68), IRON(b), at, LINE);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.add(bar([Math.sin(a) * 0.24, 1.36, Math.cos(a) * 0.24], [Math.sin(a) * 0.43, 1.86, Math.cos(a) * 0.43], 0.045), IRON(b), at);
  }
  for (const [turn, y] of [[0.4, 1.56], [1.7, 1.64], [2.7, 1.72]]) b.add(block(0.72, 0.1, 0.11, 0, y, 0, turn), TIMBER(b), at);
  flame(b, at, 0, 1.6, 0, 0.32, 0.95, 0xffa648);
  flame(b, at, 0.15, 1.66, 0.08, 0.18, 0.62, 0xffd98a);
  flame(b, at, -0.16, 1.66, 0.06, 0.17, 0.5, 0xffc26a);
  const mid = new THREE.Vector3(0, 1.95, 0).applyMatrix4(at);
  b.lamps.push({ x: mid.x, y: mid.y, z: mid.z, size: 0.95, thing: b.things.open });
}

/** A cone of white sand, as it is heaped at a gate for a guest who is honoured (45). It scatters like a heap of chaff. */
export function sandCone(b: TownBuilder, at: THREE.Matrix4, size = 1): void {
  b.things.part('stack', at, 0.4 * size, 0.6 * size);
  b.add(heap(0.5 * size, 0.88 * size, 9), SAND(b), at, LINE);
}

/** The stone from which one gets into the saddle: two steps of it (30). */
export function mountingStone(b: TownBuilder, at: THREE.Matrix4): void {
  b.add(block(0.95, 0.2, 0.7, 0, 0, 0.05), STONE(b), at, LINE);
  b.add(block(0.8, 0.22, 0.42, 0, 0.2, -0.06), STONE(b), at, LINE);
}

// ---- For the bow.

/** The face of a target: white paper with black rings, no thicker than a hand, its middle at the place (90). */
function rings(b: TownBuilder, at: THREE.Matrix4, r: number): void {
  b.add(round(r, r, 0.2, 12, -0.1).rotateX(Math.PI / 2), STRAW(b), at, BOLD);
  for (const [share, dark] of [[0.98, 0], [0.8, 1], [0.58, 0], [0.3, 1]]) {
    const face = disc(r * share, 12).translate(0, 0, 0.1 + 0.008 * (1 - share) * 10);
    b.add(face, dark ? DARK(b) : PALE(b), at, 0, false, true);
  }
}
/** A round target of straw, leaning back on two legs (190). `high` is where its middle is. */
export function target(b: TownBuilder, at: THREE.Matrix4, r = 0.68, high = 1.35): void {
  b.things.part('stack', at, r * 0.9, high + r);
  b.things.part('post', within(at, 0.3, -0.2), high);
  const lean = within(at, 0, 0, 0, high).multiply(new THREE.Matrix4().makeRotationX(-0.16));
  rings(b, lean, r);
  for (const s of [-1, 1]) b.add(bar([s * r * 0.95, 0, 0.12], [s * 0.18, high + r * 0.86, -0.22], 0.08), WOOD(b), at, LINE);
  b.add(bar([0, 0, -0.95], [0, high + r * 0.7, -0.24], 0.07), WOOD(b), at);
}
/** Bales piled against a wall with targets hung on them, as archers have it at the end of their lane: soft, and seen from the far end of a street. */
export function butts(b: TownBuilder, at: THREE.Matrix4, rows: number[], faces: Array<[x: number, y: number, r: number]>): void {
  baleWall(b, at, rows);
  for (const [x, y, r] of faces) {
    const lean = within(at, x, 0.5, 0, y).multiply(new THREE.Matrix4().makeRotationX(-0.1));
    b.things.part('stack', within(at, x, 0.5, 0, y - r), r * 0.8, r);
    rings(b, lean, r);
  }
}
/** A drum of straw on its side on a stand, its end to whoever shoots: what one practises at from two steps away (150). */
export function strawDrum(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('stack', at, 0.5, 1.3);
  b.things.part('bale', within(at, 0, 0, 0, 0.7));
  const drum = within(at, 0, 0, 0, 1.22);
  b.add(tiled(round(0.44, 0.44, 1.1, 9, -0.55).rotateX(Math.PI / 2), 3, 1), STRAW(b), drum, BOLD);
  b.add(disc(0.44, 9).translate(0, 0, 0.55), PALE(b), drum);
  b.add(disc(0.16, 7).translate(0, 0, 0.565), DARK(b), drum, 0, false);
  for (const z of [-0.3, 0.3]) slight(b, round(0.46, 0.46, 0.07, 9, z - 0.035).rotateX(Math.PI / 2), ROPE(b), drum);
  for (const z of [-0.38, 0.38]) for (const s of [-1, 1]) b.add(bar([s * 0.55, 0, z], [-s * 0.32, 1.02, z], 0.09), TIMBER(b), at, LINE);
}
/** Bows as tall as a door, new from the maker, on their stand: every other one black, the rest bound in red (60 each). */
export function bows(b: TownBuilder, at: THREE.Matrix4, count = 5): void {
  const wide = count * 0.52;
  b.things.part('fence', at, wide, 1.6, 2);
  b.things.part('firewood', within(at, 0, 0, 0, 0.8), wide * 0.8, 1.2);
  for (const s of [-1, 1]) {
    b.add(block(0.1, 1.9, 0.1, (s * wide) / 2, 0, -0.1), TIMBER(b), at, LINE);
    b.add(block(0.12, 0.12, 0.9, (s * wide) / 2, 0, 0), TIMBER(b), at, LINE);
  }
  for (const y of [0.5, 1.75]) b.add(block(wide + 0.3, 0.09, 0.09, 0, y, -0.1), TIMBER(b), at, LINE);
  // (Gripped below its middle, as these bows are: a long bend above and a short one under it.)
  const bend = [[0, 0.06], [0.2, 0.5], [0.24, 0.95], [0.16, 1.7], [0.2, 2.35], [0.06, 2.75]];
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.5;
    const paint = i % 2 ? BLACK(b) : CANE(b);
    for (let k = 0; k + 1 < bend.length; k++) b.add(bar([x, bend[k][1], bend[k][0]], [x, bend[k + 1][1], bend[k + 1][0]], 0.07), paint, at);
    dyed(b, block(0.1, 0.34, 0.12, x, 0.9, 0.22), i % 2 ? UNDYED : MADDER, at);
  }
}
/** Staves for bows, laid to season across two trestles, their ends to the street: a bundle of cane as long as a cart (200). */
export function staves(b: TownBuilder, at: THREE.Matrix4, long = 3.5): void {
  b.things.part('firewood', within(at, 0, 0, 0, 0.7), long, 0.7);
  b.things.part('ladder', within(at, 0, 0.3), 2.6);
  b.things.part('ladder', within(at, 0, -0.3), 2.6);
  for (const s of [-1, 1]) {
    const x = s * long * 0.3;
    for (const z of [-1, 1]) b.add(bar([x, 0, z * 0.55], [x, 0.98, -z * 0.22], 0.09), TIMBER(b), at, LINE);
    b.add(block(0.1, 0.1, 1.0, x, 0.8, 0), TIMBER(b), at, LINE);
  }
  [[-0.28, 0.98, 0], [0, 0.98, 1], [0.28, 0.98, 0], [-0.14, 1.2, 1], [0.14, 1.2, 0]].forEach(([z, y, red], i) => {
    const off = 0.16 * (chance(i, 3) - 0.5);
    b.add(round(0.125, 0.125, long, 5, -long / 2).rotateZ(Math.PI / 2).translate(off, y, z), CANE(b), at, LINE);
    for (const s of [-1, 1]) slight(b, disc(0.125, 5).rotateY((s * Math.PI) / 2).translate(off + (s * long) / 2, y, z), PALE(b), at);
    if (red) slight(b, round(0.14, 0.14, 0.2, 5, -0.1).rotateZ(Math.PI / 2).translate(-long * 0.12, y, z), b.cloth(LACQUER), at);
  });
  for (const s of [-1, 1]) slight(b, block(0.09, 0.5, 0.84, s * long * 0.2, 0.86, 0), ROPE(b), at);
}
/** Arrows tied by the hundred and stood on their points in a tub, a ruff of white feathers over the rim (95 each). */
export function arrows(b: TownBuilder, at: THREE.Matrix4, places: number[][] = [[-0.62, 0], [0.62, 0.05], [0, 0.4], [0, -0.42]]): void {
  places.forEach(([x, z], i) => {
    const here = within(at, x, z, i);
    b.things.part(i % 2 ? 'bucket' : 'tub', here);
    b.add(tiled(round(0.34, 0.28, 0.5, 7), 2), b.planks(), here, LINE);
    b.add(round(0.25, 0.22, 0.42, 6, 0.48), CANE(b), here);
    // (The feathers: a dark band in the white, by which one hunter tells his from another's.)
    b.add(round(0.36, 0.25, 0.26, 7, 0.88), PALE(b), here, LINE);
    slight(b, round(0.385, 0.36, 0.1, 7, 1.12), i % 2 ? DARK(b) : b.cloth(LACQUER), here);
    b.add(round(0.41, 0.385, 0.16, 7, 1.2), PALE(b), here, LINE);
    b.add(lid(0.39, 7, 1.3), STRAW(b), here, 0, false);
  });
}

// ---- For the other two streets, and the two rows.

/** Spears in their rack at a gate: twice as high as a man, a red tassel under each blade (45 each). */
export function spears(b: TownBuilder, at: THREE.Matrix4, count = 5, high = 4.2): void {
  const wide = count * 0.46 + 0.2;
  b.things.part('fence', at, wide, 1.5, 2);
  for (let i = 0; i < 2; i++) b.things.part('ladder', within(at, 0, 0.1 * i), 3);
  for (const s of [-1, 1]) b.add(block(0.14, 1.75, 0.14, (s * wide) / 2, 0, 0), TIMBER(b), at, LINE);
  for (const y of [0.45, 1.5]) b.add(block(wide + 0.36, 0.11, 0.13, 0, y, 0), TIMBER(b), at, LINE);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.46;
    const up = high - 0.28 * (i % 2);
    b.add(bar([x, 0, 0.12], [x, up, 0.05], 0.075, 5), i % 2 ? BLACK(b) : b.cloth(LACQUER), at);
    dyed(b, heap(0.13, 0.42, 5, up - 0.42), LACQUER, within(at, x, 0.05));
    b.add(lend('spear blade', () => new THREE.OctahedronGeometry(1).scale(0.075, 0.36, 0.035)).translate(x, up + 0.3, 0.05), PALE(b), at, LINE);
  }
}
/** A saddle on its horse of wood, a dyed cloth under it to the ground (110). */
export function saddle(b: TownBuilder, at: THREE.Matrix4, dye = INDIGO): void {
  b.things.part('bench', at, 0);
  b.things.part('curtain', within(at, 0, 0.42, 0, 1.15), 1.2, 0.9, dye, 1);
  for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) b.add(bar([x, 0, s * 0.42], [x, 1.1, s * 0.06], 0.1), WOOD(b), at, LINE);
  b.add(block(1.6, 0.14, 0.18, 0, 1.0, 0), WOOD(b), at, LINE);
  // The cloth lies over the beam like a roof, with a pale hem.
  for (const s of [-1, 1]) {
    const side = sheet(1.15, 0.86, 0, 0, 0).rotateX(-s * 0.42).translate(0, 1.2, s * 0.04);
    dyed(b, side, dye, at);
    slight(b, sheet(1.15, 0.12, 0, -0.74, s * 0.012).rotateX(-s * 0.42).translate(0, 1.2, s * 0.05), b.cloth(UNDYED), at);
  }
  // Its seat dips between two arches of lacquer.
  dyed(b, block(0.62, 0.12, 0.56, 0, 1.18, 0), LACQUER, at, LINE);
  for (const s of [-1, 1]) {
    b.add(lend('saddle arch', () => new THREE.CylinderGeometry(0.4, 0.4, 0.12, 9, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2)).translate(s * 0.4, 1.12, 0), BLACK(b), at, LINE);
    slight(b, block(0.05, 0.5, 0.16, 0.1, 0.62, s * 0.48), BLACK(b), at);
  }
}
/** Hay for the horses of a house, tied in sheaves and leaning together, and a trough (180). */
export function hay(b: TownBuilder, at: THREE.Matrix4): void {
  for (const [x, z, s] of [[-0.75, 0, 1], [0.15, 0.12, 1.12], [0.95, -0.05, 0.92]]) {
    const here = within(at, x, z, x * 3);
    b.things.part('stack', here, 0.42 * s, 1.4 * s);
    b.add(tiled(turned([[0.44, 0], [0.2, 0.75], [0.36, 1.35], [0.06, 1.5]], 7).scale(s, s, s), 1.4, 0.5), STRAW(b), here, LINE);
    slight(b, round(0.225 * s, 0.225 * s, 0.09, 7, 0.71 * s), b.cloth(LACQUER), here);
  }
}
/** Where a falcon sits when it is at home: a bar on a post, a cloth hung from it, cords of red silk. The bird is out (75). */
export function perch(b: TownBuilder, at: THREE.Matrix4, dye = INDIGO): void {
  b.things.part('post', at, 1.5);
  b.things.part('curtain', within(at, 0, 0, 0, 1.6), 1.5, 1, dye, 1);
  b.add(block(0.75, 0.12, 0.6), BLACK(b), at, LINE);
  for (const s of [-1, 1]) b.add(block(0.09, 1.65, 0.09, s * 0.72), BLACK(b), at, LINE);
  b.add(block(1.95, 0.11, 0.11, 0, 1.62, 0), BLACK(b), at, LINE);
  dyed(b, sheet(1.3, 1.05, 0, 1.6, 0), dye, at);
  for (const face of [1, -1]) slight(b, sheet(1.3, 0.12, 0, 0.06).rotateY(face < 0 ? Math.PI : 0).translate(0, 0.72, face * 0.014), b.cloth(UNDYED), at);
  for (const s of [-1, 1]) dyed(b, bar([s * 0.98, 1.6, 0], [s * 0.98, 0.7, 0], 0.06, 3), LACQUER, at);
}

// ---- Over the walls.

/** A flat cushion of needles or leaves, uneven at its rim. */
function cushion(b: TownBuilder, at: THREE.Matrix4, paint: THREE.Material, x: number, y: number, z: number, wide: number, high: number, seed: number): void {
  const geo = lend('cushion', () => new THREE.SphereGeometry(1, 8, 4));
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const turn = Math.atan2(p.getZ(i), p.getX(i));
    const out = 1 + 0.17 * Math.sin(turn * 3 + seed) + 0.1 * Math.sin(turn * 5 + seed * 2.3);
    p.setXYZ(i, p.getX(i) * out * wide + x, Math.max(-0.5, p.getY(i)) * high + y, p.getZ(i) * out * wide + z);
  }
  b.add(geo, paint, at, 0.05);
}
const NEEDLES = (b: TownBuilder) => b.flat(0x586630, 0.06, 0.05);
/** An old pine in the garden behind, one arm of it held out over the wall and the street (420). Its place is its foot, the street toward +z. */
export function pineOver(b: TownBuilder, at: THREE.Matrix4, seed = 0): void {
  const bark = TIMBER(b);
  const s = seed % 2 ? 1 : -1;
  b.add(bar([0, -0.2, 0], [s * 0.4, 2.3, 0.3], 0.42, 6, 0.32), bark, at, BOLD);
  b.add(bar([s * 0.4, 2.2, 0.3], [-s * 0.3, 4.6, -0.2], 0.32, 6, 0.16), bark, at, BOLD);
  // (The arm goes out just over the tiles, and then a little down.)
  b.add(bar([s * 0.36, 2.45, 0.28], [s * 0.9, 3.35, 2.1], 0.24, 5, 0.17), bark, at, LINE);
  b.add(bar([s * 0.9, 3.33, 2.05], [s * 1.6, 3.2, 3.6], 0.17, 5, 0.08), bark, at, LINE);
  cushion(b, at, NEEDLES(b), s * 1.6, 3.5, 3.5, 1.25, 0.5, seed);
  cushion(b, at, NEEDLES(b), s * 0.35, 3.9, 2.1, 1.15, 0.48, seed + 2);
  cushion(b, at, NEEDLES(b), -s * 1.0, 4.5, -0.1, 1.4, 0.55, seed + 3);
  cushion(b, at, NEEDLES(b), s * 0.3, 5.3, -0.3, 1.3, 0.62, seed + 5);
}
/** A persimmon tree, whose boughs hang over with what nobody has picked: green until the autumn, and then the brightest thing in the street (400). */
export function persimmonOver(b: TownBuilder, at: THREE.Matrix4, seed = 0): void {
  const bark = b.flat(0x5d5046, 0.06, 0.05);
  const s = seed % 2 ? 1 : -1;
  b.add(bar([0, -0.2, 0], [s * 0.15, 2.6, 0.2], 0.3, 5, 0.22), bark, at, BOLD);
  const arms: Array<[number[], number[]]> = [[[s * 0.15, 2.5, 0.2], [s * 0.9, 4.2, 1.7]], [[s * 0.9, 4.15, 1.65], [s * 1.7, 3.7, 3.3]], [[s * 0.15, 2.5, 0.2], [-s * 0.9, 4.4, 1.2]], [[-s * 0.9, 4.35, 1.15], [-s * 1.5, 3.9, 2.7]], [[s * 0.15, 2.5, 0.2], [-s * 0.2, 4.9, -0.7]]];
  for (const [from, to] of arms) b.add(bar(from, to, 0.13, 4, 0.07), bark, at, LINE);
  const leaf = b.leaves(0x5f8238, 0xc9572a);
  cushion(b, at, leaf, s * 1.35, 4.15, 2.6, 1.15, 0.6, seed + 1);
  cushion(b, at, leaf, -s * 1.2, 4.5, 1.95, 1.05, 0.6, seed + 4);
  cushion(b, at, leaf, -s * 0.1, 5.3, -0.4, 1.35, 0.8, seed + 6);
  const fruit = b.leaves(0x8fa444, 0xf07a16);
  for (const [x, y, z] of [[1.75, 3.45, 3.3], [1.35, 3.62, 2.75], [0.75, 3.75, 2.3], [1.65, 3.8, 1.7], [-1.5, 3.62, 2.75], [-1.1, 3.8, 2.2], [-1.7, 4.0, 1.5], [0.1, 4.2, 1.1]]) b.add(lend('fruit', () => new THREE.OctahedronGeometry(0.17).scale(1, 0.82, 1)).translate(s * x, y, z), fruit, at, LINE);
}

// ---- The riding ground.

/** A square board of cedar on a cane, stood on its point: what a rider shoots at as he goes by, and a car goes through (90). */
export function board(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('post', at, 2);
  b.things.part('crate', within(at, 0, 0, 0, 1.6), 1, 0.6, 0.2);
  b.things.part('sign', within(at, 0, 0.1, 0, 2), MADDER);
  b.add(round(0.045, 0.06, 2.3, 5), CANE(b), at, LINE);
  const face = within(at, 0, 0.08, 0, 2.15).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 4));
  b.add(block(1.15, 1.15, 0.06, 0, -0.575, 0), PALE(b), face, BOLD);
  for (const z of [0.036, -0.036]) {
    const turn = z < 0 ? Math.PI : 0;
    slight(b, disc(0.4, 12).rotateY(turn).translate(0, 0, z), DARK(b), face);
    slight(b, disc(0.27, 12).rotateY(turn).translate(0, 0, z * 1.25), PALE(b), face);
    slight(b, disc(0.12, 8).rotateY(turn).translate(0, 0, z * 1.5), DARK(b), face);
  }
  // Strips of white paper at its three corners.
  for (const [x, y] of [[-0.78, 2.1], [0.78, 2.1]]) b.add(sheet(0.16, 0.6, x, y, 0.08), b.cloth(UNDYED), at, 0, false);
}
/** A length of rail beside the riding ground: posts of cane, two ropes of straw (40). `long` along x; each has the post at its right end, and the `first` one at both. */
export function rail(b: TownBuilder, at: THREE.Matrix4, long: number, first: boolean): void {
  b.things.part('fence', at, long, 0.9, first ? 2 : 1);
  for (const s of first ? [-1, 1] : [1]) b.add(round(0.075, 0.09, 1.25, 5).translate((s * long) / 2, 0, 0), CANE(b), at, LINE);
  for (const y of [0.55, 1.05]) slight(b, bar([-long / 2, y, 0], [long / 2, y, 0], 0.09, 4), PALE(b), at);
}

// ---- The same as `StreetGround.stand` takes them, with their weight and the ground they stand on.

export const cone = (size = 1): Stood[] => [{ make: (b, at) => sandCone(b, at, size), weighs: 45, feet: [[0, 0, 0.42 * size]] }];
export const fire: Stood[] = [{ make: fireBasket, weighs: 196, feet: [[0, 0, 0.45]] }];
export const targetOf = (r?: number, high?: number): Stood[] => [{ make: (b, at) => target(b, at, r, high), weighs: 214, feet: [[-0.35, -0.1, 0.4], [0.35, -0.1, 0.4]] }];
export const buttsOf = (rows: number[], faces: Array<[x: number, y: number, r: number]>): Stood[] => [{ make: (b, at) => butts(b, at, rows, faces), weighs: 48 * rows.reduce((a, n) => a + n) + 122 * faces.length, feet: [[-0.29 * rows[0] + 0.45, 0.05, 0.5], [0.29 * rows[0] - 0.45, 0.05, 0.5]] }];
export const drum: Stood[] = [{ make: strawDrum, weighs: 206, feet: [[0, 0.1, 0.55]] }];
export const bowsOf = (count = 5): Stood[] => [{ make: (b, at) => bows(b, at, count), weighs: 96 + 84 * count, feet: [-1, 0, 1].map((s) => [s * (count * 0.26 - 0.35), 0, 0.42]) }];
export const stavesOf = (long = 3.5): Stood[] => [{ make: (b, at) => staves(b, at, long), weighs: 330, feet: [[-long * 0.33, 0, 0.55], [0, 0, 0.55], [long * 0.33, 0, 0.55]] }];
export const arrowsOf = (places?: number[][]): Stood[] => [{ make: (b, at) => arrows(b, at, places), weighs: 160 * (places?.length ?? 4), feet: places ? places.map(([x, z]) => [x, z, 0.38]) : [[-0.45, 0, 0.55], [0.45, 0, 0.55]] }];
export const spearsOf = (count = 5, high?: number): Stood[] => [{ make: (b, at) => spears(b, at, count, high), weighs: 70 + 44 * count, feet: [-1, 0, 1].map((s) => [s * (count * 0.23 - 0.25), 0, 0.36]) }];
export const saddleOf = (dye?: number): Stood[] => [{ make: (b, at) => saddle(b, at, dye), weighs: 236, feet: [[-0.4, 0, 0.42], [0.4, 0, 0.42]] }];
export const sheaves: Stood[] = [{ make: hay, weighs: 250, feet: [[-0.7, 0, 0.45], [0.15, 0.1, 0.5], [0.9, 0, 0.45]] }];
export const perchOf = (dye?: number): Stood[] => [{ make: (b, at) => perch(b, at, dye), weighs: 146, feet: [[-0.5, 0, 0.35], [0.5, 0, 0.35]] }];
/** What grows behind a wall: its foot is asked about, and nothing ever runs into it. */
export const over = (kind: 'pine' | 'persimmon', seed: number): Stood[] => [{ make: (b, at) => (kind === 'pine' ? pineOver : persimmonOver)(b, at, seed), weighs: kind === 'pine' ? 472 : 556, feet: [[0, 0, 0.35]], slight: true }];
export const boardOn: Stood[] = [{ make: board, weighs: 150, feet: [[0, 0, 0.3]] }];
