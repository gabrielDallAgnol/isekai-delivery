import * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { INDIGO, MADDER, MOSS, PERSIMMON, within, type Circle } from '../../town/props';
import { bar, block, DARK, disc, dyed, heap, lid, LINE, lit, PALE, ROPE, round, sheet, slight, STONE, STRAW, TIMBER, turned, WOOD } from '../dressStreetShapes';
import { lampion } from '../dressStreetThings';
import type { Stood } from '../dressStreetGround';
import { Crown, NEEDLES } from '../greens';

/**
 * What only the temple quarter has: the things its lanes are named for, and the poles of the festival.
 *
 * What stands in the lanes is sacred, and none of it breaks: no maker here says `b.things.part` but for the festival's
 * poles and the food stalls' small things. A car that runs into a bell stops, and so each stands where a driver sees it
 * early, against an ochre wall, and well off the way (LANE_OFF in templesPlaces.ts). Front is +z, toward the lane.
 */

const BRONZE = (b: TownBuilder) => b.flat(0x8f7a45, 0.05, 0.1);
const MOSSY = (b: TownBuilder) => b.flat(0x5f7a3a, 0.05, 0.1);
const COPPER = (b: TownBuilder) => b.flat(0x5e9382, 0.05, 0.1);

/** A small roof of two slopes along x, its eaves at `eave` (30). */
function cover(b: TownBuilder, at: THREE.Matrix4, long: number, deep: number, eave: number, rise: number): void {
  const slope = Math.hypot(deep / 2, rise);
  for (const s of [-1, 1]) {
    const leaf = block(long, 0.09, slope + 0.06, 0, -0.045, 0).rotateX(s * Math.atan2(rise, deep / 2));
    b.add(leaf.translate(0, eave + rise / 2, (s * deep) / 4), COPPER(b), at, LINE);
  }
  b.add(block(long + 0.12, 0.13, 0.17, 0, eave + rise - 0.03, 0), TIMBER(b), at, LINE);
}

/** A bronze bell under its own roof, and the beam it is struck with (about 230). */
function bell(b: TownBuilder, at: THREE.Matrix4): void {
  b.add(block(2.1, 0.22, 0.95), STONE(b), at, LINE);
  for (const s of [-1, 1]) b.add(bar([s * 0.92, 0.2, 0], [s * 0.76, 2.75, 0], 0.19), TIMBER(b), at, LINE);
  b.add(block(2.3, 0.2, 0.2, 0, 2.5, 0), TIMBER(b), at, LINE);
  b.add(turned([[0.47, 0.98], [0.42, 1.12], [0.39, 1.75], [0.27, 2.12], [0, 2.2]], 9), BRONZE(b), at, LINE);
  slight(b, round(0.445, 0.45, 0.09, 9, 1.2), DARK(b), at);
  slight(b, round(0.4, 0.405, 0.07, 9, 1.68), DARK(b), at);
  b.add(block(0.09, 0.32, 0.09, 0, 2.18, 0), DARK(b), at);
  cover(b, at, 2.7, 1.5, 2.72, 0.58);
}

/** A bronze burner on three legs, its lid pierced: the smoke over it is drawn by itself, templesSmoke.ts (about 210). */
function burner(b: TownBuilder, at: THREE.Matrix4): void {
  b.add(round(0.5, 0.58, 0.3, 8), STONE(b), at, LINE);
  b.add(lid(0.5, 8, 0.3), STONE(b), at);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    b.add(bar([Math.sin(a) * 0.4, 0.3, Math.cos(a) * 0.4], [Math.sin(a) * 0.3, 0.78, Math.cos(a) * 0.3], 0.13), BRONZE(b), at);
  }
  b.add(turned([[0.2, 0.62], [0.52, 0.82], [0.56, 1.12], [0.44, 1.34], [0.56, 1.42]], 9), BRONZE(b), at, LINE);
  for (const s of [-1, 1]) b.add(bar([s * 0.5, 1.3, 0], [s * 0.72, 1.62, 0], 0.09), BRONZE(b), at, LINE);
  // (The ash glows a little in the evening.)
  lit(b, lid(0.46, 9, 1.36), at);
  b.add(heap(0.5, 0.3, 6, 1.62), BRONZE(b), at, LINE);
  for (const s of [-1, 1]) b.add(block(0.06, 0.3, 0.06, s * 0.34, 1.36, 0), BRONZE(b), at);
}

/** A stone lantern half as high again as a man, lit: a row of them down both sides of a lane is its light (about 190). */
function tallLantern(b: TownBuilder, at: THREE.Matrix4): void {
  b.add(round(0.42, 0.52, 0.28, 6), STONE(b), at, LINE);
  b.add(round(0.17, 0.21, 1.15, 6, 0.28), STONE(b), at, LINE);
  b.add(round(0.45, 0.22, 0.22, 6, 1.42), STONE(b), at, LINE);
  b.add(lid(0.45, 6, 1.64), STONE(b), at);
  lit(b, round(0.27, 0.27, 0.46, 6, 1.64), at);
  for (let i = 0; i < 6; i += 1) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    b.add(block(0.07, 0.46, 0.07, Math.sin(a) * 0.29, 1.64, Math.cos(a) * 0.29), STONE(b), at);
  }
  b.add(heap(0.66, 0.42, 6, 2.1), STONE(b), at, LINE);
  b.add(round(0.03, 0.12, 0.26, 5, 2.48), STONE(b), at, LINE);
}

/** A great drum on its stand, red, a skin to either end of the lane (about 230). */
function drum(b: TownBuilder, at: THREE.Matrix4): void {
  const [y, r] = [1.45, 0.72];
  for (const s of [-1, 1]) {
    b.add(bar([s * 0.62, 0, 0.4], [s * 0.42, y - 0.3, 0.16], 0.13), TIMBER(b), at, LINE);
    b.add(bar([s * 0.62, 0, -0.4], [s * 0.42, y - 0.3, -0.16], 0.13), TIMBER(b), at, LINE);
    b.add(block(0.14, 0.12, 0.98, s * 0.6, 0.22, 0), TIMBER(b), at);
  }
  dyed(b, turned([[r * 0.76, -0.56], [r, -0.2], [r, 0.2], [r * 0.76, 0.56]], 11).rotateZ(Math.PI / 2).translate(0, y, 0), MADDER, at, LINE);
  for (const s of [-1, 1]) {
    b.add(disc(r * 0.78, 11).rotateY((s * Math.PI) / 2).translate(s * 0.565, y, 0), PALE(b), at, 0, false);
    slight(b, turned([[r * 0.8, -0.05], [r * 0.83, 0.05]], 11).rotateZ(Math.PI / 2).translate(s * 0.5, y, 0), DARK(b), at);
  }
  cover(b, at, 1.7, 1.35, 2.35, 0.45);
  for (const s of [-1, 1]) b.add(block(0.12, 2.4, 0.12, s * 0.78, 0, 0), TIMBER(b), at, LINE);
}

/** A stone that has stood so long that the moss has it, a rope of straw round it and a little pine at its side: no two are of one size (about 170). */
const mossStone = (size: number) => (b: TownBuilder, at: THREE.Matrix4): void => {
  const s = size;
  b.add(turned([[0.62 * s, 0], [0.66 * s, 0.4 * s], [0.5 * s, 1.15 * s], [0.24 * s, 1.55 * s]], 6), STONE(b), at, LINE);
  b.add(turned([[0.53 * s, 1.08 * s], [0.27 * s, 1.56 * s], [0, 1.66 * s]], 6), MOSSY(b), at, LINE);
  b.add(heap(0.92 * s, 0.3, 7), MOSSY(b), at);
  b.add(round(0.6 * s, 0.64 * s, 0.13, 6, 0.74 * s), ROPE(b), at, LINE);
  for (const x of [-0.2, 0.2]) slight(b, sheet(0.15, 0.34, x * s, 0.76 * s, 0.63 * s), PALE(b), at);
  b.add(bar([0.78 * s, 0, -0.1], [0.92 * s, 0.75 * s, 0], 0.1), TIMBER(b), at);
  new Crown(b, at, NEEDLES, [0.8 * s, 0]).cloud(0.97 * s, 0.7 * s, 0, 0.46 * s, 0.26 * s, size, 0.96, 4).cloud(0.8 * s, 1.08 * s, 0, 0.36 * s, 0.26 * s, size + 3, 1.05, 4).done();
};

const solid = (make: Stood['make'], weighs: number, feet: Stood['feet']): Stood[] => [{ make, weighs, feet }];
export const BELL = solid(bell, 230, [[-0.72, 0, 0.42], [0.72, 0, 0.42]]);
export const BURNER = solid(burner, 210, [[0, 0, 0.58]]);
export const TALL_LANTERN = solid(tallLantern, 190, [[0, 0, 0.48]]);
export const DRUM = solid(drum, 230, [[-0.5, 0, 0.5], [0.5, 0, 0.5]]);
export const mossStoneOf = (size: number): Stood[] => solid(mossStone(size), 170, [[0, 0, 0.66 * size]]);

// ---- The festival.

/** How high a rope begins at the stage's upper eaves, and at its pole. */
const [ROPE_HIGH, POLE_HIGH] = [6.5, 5.7];

/**
 * One rope of lanterns from the stage out to its pole, `far` metres before it (toward -z), with a pennant at the pole's top. The pole
 * holds the rope: a car that takes the pole has all of it come down (about 1000). The ropes hang over the way round and never
 * lower than 3.6 m, so that nothing has to be steered round but the poles themselves.
 */
export const ropeOfLanterns = (far: number, count: number, dye: number): Stood[] => [
  {
    make: (b: TownBuilder, at: THREE.Matrix4, claims: Circle[]) => {
      const sag = 1.25;
      const on = (t: number) => [0, POLE_HIGH + (ROPE_HIGH - POLE_HIGH) * t - sag * 4 * t * (1 - t), -far * t];
      const line = b.things.one(
        () => {
          const n = 7;
          for (let i = 0; i < n; i++) slight(b, bar(on(i / n), on((i + 1) / n), 0.045, 3), ROPE(b), at);
          for (let i = 0; i < count; i++) {
            const [x, y, z] = on((i + 0.7) / (count + 0.4));
            lampion(b, within(at, x, z, 0, y), 1.6);
          }
        },
        { at: within(at, 0, -far / 2), radius: 0, low: 3.4 }
      );
      b.things.one(
        () => {
          b.things.part('post', at, POLE_HIGH);
          b.add(round(0.07, 0.11, POLE_HIGH + 0.9, 6), TIMBER(b), at, LINE);
          b.add(block(0.5, 0.35, 0.5), STONE(b), at, LINE);
          b.things.part('banner', at, dye, dye, 1);
          for (let i = 0; i < 2; i++) dyed(b, sheet(0.75, 1.5, 0, 0).rotateY(Math.PI / 2 + i * Math.PI).translate(0, 4.3, 0.47), dye, at);
          b.add(block(0.05, 0.05, 1, 0, 4.3, 0.42), WOOD(b), at);
          claims.push({ x: at.elements[12], z: at.elements[14], radius: 0.24 });
        },
        { at, radius: 0.24, claims, of: line, holds: true }
      );
    },
    weighs: 260 + 100 * count,
    feet: [[0, 0, 0.24]],
    itself: true,
  },
];
export const FESTIVE = [PERSIMMON, INDIGO, MADDER, MOSS];

// ---- Bowyers' Street, whose north end is in this district: these are its trade's, and break.

/** Bamboo staves laid over two trestles to be bent, a bundle of them standing in a tub at the end (about 260). */
function staves(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('bench', at, 0);
  for (const s of [-1, 1]) {
    b.add(block(0.1, 0.1, 0.95, s * 0.8, 0.92, 0), TIMBER(b), at, LINE);
    for (const lean of [-1, 1]) b.add(bar([s * 0.8, 0, lean * 0.46], [s * 0.8, 0.94, lean * 0.12], 0.09), TIMBER(b), at, LINE);
  }
  b.things.part('firewood', within(at, 0, 0, 0, 1), 2.8, 0.4);
  for (let i = 0; i < 6; i++) b.add(bar([-1.7 + (i % 3) * 0.12, 1.04 + (i > 3 ? 0.08 : 0), -0.36 + (i > 3 ? i - 4 : i) * 0.2], [1.65 - (i % 2) * 0.2, 1.06 + (i > 3 ? 0.08 : 0), -0.33 + (i > 3 ? i - 4 : i) * 0.2], 0.075, 4), i % 2 ? STRAW(b) : WOOD(b), at, LINE);
}
/** A round straw target on its easel, three dark rings on it, as high as a man (about 170). */
function target(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('stack', at, 0.7, 1.2);
  b.things.part('post', at, 1.9);
  for (const s of [-1, 1]) b.add(bar([s * 0.75, 0, 0.12], [s * 0.18, 2.1, -0.12], 0.1), TIMBER(b), at, LINE);
  b.add(bar([0, 0, -0.95], [0, 1.95, -0.16], 0.1), TIMBER(b), at, LINE);
  const face = new THREE.Matrix4().multiplyMatrices(within(at, 0, 0.12, 0, 1.25), new THREE.Matrix4().makeRotationX(-0.12));
  b.add(turned([[0.72, -0.12], [0.78, 0], [0.72, 0.12]], 12).rotateX(Math.PI / 2), STRAW(b), face, LINE);
  [[0.7, PALE(b)], [0.55, DARK(b)], [0.42, PALE(b)], [0.29, DARK(b)], [0.17, PALE(b)]].forEach(([r, paint], i) => b.add(disc(r as number, 12).translate(0, 0, 0.125 + i * 0.006), paint as THREE.Material, face, 0, false));
}
export const STAVES: Stood[] = [{ make: staves, weighs: 260, feet: [[-0.9, 0, 0.5], [0, 0, 0.45], [0.9, 0, 0.5]] }];
export const TARGET: Stood[] = [{ make: target, weighs: 200, feet: [[0, -0.1, 0.6]] }];
