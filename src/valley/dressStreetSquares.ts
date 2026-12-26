import * as THREE from 'three';
import type { TownBuilder } from '../town/builder';
import { MADDER, within } from '../town/props';
import { bar, block, BOLD, DARK, disc, dyed, heap, lend, lid, LINE, PALE, ROPE, round, sheet, slight, STONE, tiled, TIMBER, turned, WOOD } from './dressStreetShapes';
import { gable, lampion } from './dressStreetThings';

/**
 * The few large things that only a square or a river bank has: what one steers by. Made as dressStreetThings.ts says.
 */

/** A pad of pine needles: a flat clump, uneven at its edge, lit as one round thing: bright where the sky is on it, and a deep cool green below. */
function needles(b: TownBuilder, at: THREE.Matrix4, x: number, y: number, z: number, wide: number, high: number, seed: number): void {
  const geo = lend('needles', () => new THREE.SphereGeometry(1, 11, 5).setAttribute('tint', new THREE.BufferAttribute(new Float32Array(3 * 72), 3)));
  const [p, tint] = [geo.getAttribute('position'), geo.getAttribute('tint')];
  for (let i = 0; i < p.count; i++) {
    // (The first and last corner of each ring are one place, and must be moved alike.)
    const turn = Math.atan2(p.getZ(i), p.getX(i));
    const out = 1 + 0.15 * Math.sin(turn * 3 + seed) + 0.1 * Math.sin(turn * 5 + seed * 2.3);
    const up = Math.max(-0.55, p.getY(i));
    const clump = 0.09 * Math.sin(turn * 4 + seed * 3.1 + up * 5);
    const light = THREE.MathUtils.clamp(0.62 + 0.5 * up + clump, 0.36, 1);
    tint.setXYZ(i, light * light, light, 0.3 + 0.55 * light);
    p.setXYZ(i, p.getX(i) * out * wide + x, up * high * (1 + clump) + y, p.getZ(i) * out * wide + z);
  }
  b.add(geo, b.flat(0x86a64e, 0.05, 0.1), at, 0.035);
}

/** A great pine that has stood in its square for two hundred years: a leaning trunk, needles in broad pads, props under its longest arm (about 1000). */
export function greatPine(b: TownBuilder, at: THREE.Matrix4): void {
  const bark = TIMBER(b);
  const limb = (from: number[], to: number[], thick: number, end: number, ink = BOLD) => b.add(bar(from, to, thick, 6, end), bark, at, ink);
  limb([0, -0.1, 0], [0.5, 2.6, 0.1], 0.95, 0.68);
  limb([0.5, 2.5, 0.1], [-0.35, 5.2, -0.2], 0.68, 0.48);
  limb([-0.35, 5.1, -0.2], [0.35, 7.7, 0.1], 0.48, 0.22);
  limb([0.45, 2.7, 0.1], [4.1, 4.3, 0.9], 0.36, 0.16, LINE);
  limb([-0.1, 4.4, -0.1], [-3.3, 5.6, -0.8], 0.34, 0.14, LINE);
  limb([0.0, 4.1, 0], [0.5, 5.4, 2.9], 0.26, 0.12, LINE);
  limb([-0.2, 5.4, -0.2], [1.2, 6.4, -2.4], 0.24, 0.1, LINE);
  needles(b, at, 4.2, 4.6, 0.9, 1.9, 0.72, 1);
  needles(b, at, 2.3, 5.4, 0.2, 1.7, 0.66, 2);
  needles(b, at, -3.4, 5.95, -0.8, 2.1, 0.78, 3);
  needles(b, at, 0.6, 5.85, 2.9, 1.8, 0.7, 4);
  needles(b, at, 1.2, 6.9, -2.3, 1.7, 0.7, 5);
  needles(b, at, -0.9, 7.5, 0.4, 1.9, 0.75, 6);
  needles(b, at, 0.4, 8.5, 0, 1.55, 0.8, 7);
  b.add(bar([3.6, 0, 1.0], [3.6, 4.0, 0.85], 0.13, 5), WOOD(b), at, LINE);
  b.add(bar([3.2, 4.05, 0.85], [4.0, 4.05, 0.85], 0.12, 4), WOOD(b), at);
  for (const y of [1.15, 1.32]) slight(b, round(0.47, 0.49, 0.1, 6, y).translate(y * 0.19, 0, 0), ROPE(b), at);
}

/** A young pine in a tub, taller than a man, that a town stands at its corners: green where all else is wood and straw (about 390). */
export function tubPine(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('tub', at);
  b.things.part('pine', within(at, 0, 0, 0, 0.5));
  b.things.part('pine', within(at, 0.2, 0.1, 1, 1.2));
  b.add(tiled(round(0.52, 0.44, 0.58, 8), 3), b.planks(), at, LINE);
  slight(b, round(0.535, 0.53, 0.06, 8, 0.42), DARK(b), at);
  b.add(lid(0.5, 8, 0.52), DARK(b), at, 0, false);
  b.add(bar([0, 0.5, 0], [0.22, 1.7, 0.05], 0.17, 5, 0.12), TIMBER(b), at, LINE);
  b.add(bar([0.22, 1.68, 0.05], [-0.05, 3.0, 0], 0.12, 5, 0.06), TIMBER(b), at, LINE);
  needles(b, at, 0.75, 1.75, 0.15, 0.72, 0.34, 1);
  needles(b, at, -0.35, 2.35, -0.1, 0.7, 0.34, 4);
  needles(b, at, 0.05, 3.05, 0, 0.62, 0.4, 6);
}

/** A round bed of stones, raised a hand, with gravel in it: what a great tree or a tower stands in (about 130). */
export function roundKerb(b: TownBuilder, at: THREE.Matrix4, radius: number): void {
  const sides = 14;
  b.add(turned([[radius, -0.1], [radius, 0.26], [radius - 0.34, 0.26], [radius - 0.34, 0.12]], sides), STONE(b), at, LINE);
  b.add(lid(radius - 0.3, sides, 0.14), PALE(b), at, 0, false);
}

/** A tower of lanterns for a feast day: a mast with three yards of them, a paper crown on top (about 1100). */
export function lanternTower(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('post', at, 7.4);
  b.add(round(0.09, 0.14, 7.4, 6), TIMBER(b), at, LINE);
  b.add(block(0.9, 0.4, 0.9), STONE(b), at, LINE);
  [[3.2, 1.55, 4], [4.7, 1.15, 3], [6.1, 0.72, 2]].forEach(([y, half, n]) => {
    b.add(bar([-half, y, 0], [half, y, 0], 0.09), WOOD(b), at, LINE);
    for (let i = 0; i < n; i++) lampion(b, within(at, -half + 0.1 + (i * (half * 2 - 0.2)) / (n - 1), 0, 0, y), 1.5);
  });
  dyed(b, heap(0.55, 0.5, 6, 7.25), MADDER, at, LINE);
}

/** The drum's platform: a floor on posts behind red and white cloth, the great drum on its stand, a roof over it (about 700). */
export function drumStage(b: TownBuilder, at: THREE.Matrix4): void {
  const [half, floor] = [2.1, 1.25];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    b.things.part('post', within(at, x * half, z * half), 4.2);
    b.add(block(0.17, 4.1, 0.17, x * half, 0, z * half), TIMBER(b), at, LINE);
  }
  b.add(tiled(block(half * 2 + 0.4, 0.14, half * 2 + 0.4, 0, floor - 0.14, 0), 2.4, 1), b.planks(), at, LINE);
  [0, 1, 2, 3].forEach((k) => {
    const side = within(at, 0, 0, (k * Math.PI) / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, half));
    b.things.part(k % 2 ? 'fence' : 'curtain', side, half * 2, k % 2 ? 1.1 : 1.2, k % 2 ? 1 : MADDER, 1);
    // (Broad stripes of red and white, hung from the floor.)
    for (let i = 0; i < 6; i++) {
      const cloth = sheet(half / 3, floor - 0.28, -half + ((i + 0.5) * half) / 3, floor - 0.12, 0.12);
      if (i % 2) b.add(cloth, PALE(b), side, 0, false);
      else dyed(b, cloth, MADDER, side);
    }
    if (k) b.add(block(half * 2, 0.08, 0.08, 0, floor + 0.72, 0), WOOD(b), side);
  });
  // The drum lies on its side in a stand, a skin to the front and one to the back.
  b.things.part('cask', within(at, 0, 0, 0, floor + 0.5));
  b.things.part('barrel', within(at, 0, 0.2, 0, floor + 0.4), 1);
  const drum = turned([[0.62, -0.75], [0.8, -0.3], [0.8, 0.3], [0.62, 0.75]], 12).rotateX(Math.PI / 2).translate(0, floor + 1.25, 0);
  dyed(b, drum, MADDER, at, BOLD);
  for (const s of [-1, 1]) {
    const skin = disc(0.63, 12);
    if (s < 0) skin.rotateY(Math.PI);
    b.add(skin.translate(0, floor + 1.25, s * 0.755), PALE(b), at, 0, false);
    slight(b, lend('drum ring', () => new THREE.TorusGeometry(0.64, 0.035, 3, 12)).translate(0, floor + 1.25, s * 0.7), DARK(b), at);
    b.add(bar([s * 0.75, floor, 0.3], [s * 0.35, floor + 0.62, 0.3], 0.12), WOOD(b), at);
    b.add(bar([s * 0.75, floor, -0.3], [s * 0.35, floor + 0.62, -0.3], 0.12), WOOD(b), at);
    lampion(b, within(at, s * (half - 0.3), half + 0.1, 0, 3.75), 1.5);
  }
  gable(b, at, half * 2 + 1.3, half * 2 + 1.2, 4.1, 1.15);
}

/** A boat's hull: half its breadth, where along it, how high its floor and its edge are, from the stern to the bow. */
const RIBS = [[0.5, -3, 0.18, 0.62], [0.72, -1.4, 0.02, 0.5], [0.72, 1.4, 0.02, 0.5], [0.34, 3.2, 0.42, 0.82]];
function hullOf(): THREE.BufferGeometry {
  const pos: number[] = [];
  const quad = (p: number[], q: number[], r: number[], s: number[]) => pos.push(...p, ...q, ...r, ...p, ...r, ...s);
  for (let i = 0; i + 1 < RIBS.length; i++) {
    const [[w0, z0, f0, e0], [w1, z1, f1, e1]] = [RIBS[i], RIBS[i + 1]];
    for (const s of [-1, 1]) {
      const [a, c, d, e] = [[s * w0 * 0.8, f0, z0], [s * w1 * 0.8, f1, z1], [s * w1, e1, z1], [s * w0, e0, z0]];
      // (Both faces of its side are seen: the outer one and the inner one across the boat.)
      quad(a, c, d, e);
      quad(a, e, d, c);
    }
    quad([-w0 * 0.8, f0, z0], [-w1 * 0.8, f1, z1], [w1 * 0.8, f1, z1], [w0 * 0.8, f0, z0]);
  }
  for (const [w, z, f, e, turn] of [[...RIBS[0], 1], [...RIBS[3], -1]]) {
    const four = [[-w * 0.8, f, z], [w * 0.8, f, z], [w, e, z], [-w, e, z]];
    if (turn > 0) four.reverse();
    quad(four[0], four[1], four[2], four[3]);
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hull.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 ? [] : [pos[i + 2] / 1.8, pos[i + 1] + pos[i]])), 2));
  hull.computeVertexNormals();
  return hull;
}

/** A ferryman's flat boat, on the shingle or on the water: 6.4 m long, its bow toward +z (about 150). */
export function flatBoat(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('trough', at);
  b.things.part('trough', within(at, 0, 1.5));
  b.things.part('fence', within(at, 0, 0, Math.PI / 2), 5, 0.5, 0);
  b.add(lend('flat boat', hullOf), b.planks(), at);
  for (const [w, z, , e] of RIBS.slice(0, 3)) b.add(block(w * 2 + 0.12, 0.07, 0.28, 0, e - 0.08, z), WOOD(b), at, LINE);
  for (const s of [-1, 1]) RIBS.slice(1).forEach(([w, z, , e], i) => b.add(bar([s * RIBS[i][0], RIBS[i][3], RIBS[i][1]], [s * w, e, z], 0.08), TIMBER(b), at, LINE));
  b.add(bar([0.3, 0.3, -2.6], [0.5, 0.75, 2.9], 0.05, 3), WOOD(b), at);
}

/** A landing of planks from the bank out over the water, `long` metres toward +z, its floor at its place's own height, posts `down` below it (about 250). */
export function landing(b: TownBuilder, at: THREE.Matrix4, long: number, down: number): void {
  const wide = 2.4;
  b.add(tiled(block(wide, 0.1, long, 0, -0.1, long / 2), 1.4, long / 2), b.planks(), at, LINE);
  const rows = Math.round(long / 2.6);
  for (let i = 0; i <= rows; i++) for (const s of [-1, 1]) b.add(round(0.1, 0.1, down + (i === rows ? 0.75 : 0.1), 6, -down).translate((s * wide) / 2, 0, 0.2 + (i * (long - 0.4)) / rows), TIMBER(b), at, LINE);
  slight(b, round(0.13, 0.13, 0.14, 6, 0.4).translate(wide / 2, 0, long - 0.2), ROPE(b), at);
}
