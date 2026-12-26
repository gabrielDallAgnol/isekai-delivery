import * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { INDIGO, MADDER, MOSS, PERSIMMON, within } from '../../town/props';
import type { Stood } from '../dressStreetGround';
import { mark, put, type Reach } from '../dressStreetGroups';
import type { Over } from '../dressStreetRows';
import { bar, block, DARK, dyed, heap, LINE, lit, PALE, ROPE, round, sheet, slight, STRAW, TIMBER, turned, WOOD } from '../dressStreetShapes';
import { lampion, onCanes, UNDYED } from '../dressStreetThings';

/**
 * What only Paper Street and Cloth Street have, and what lies about in the shipyard and on Fan Island. Paper Street and Cloth
 * Street run straight right across the city, half a minute each at full speed: so what stands in them is there to be steered
 * round, and whoever does not steer goes through paper and cloth, which costs him nothing and flies about.
 */

// ---- Paper Street: the lantern makers, the umbrella makers, the screen makers.

/** Oiled paper, as the small lanterns have it (dressStreetThings.ts). */
const OILED = 0xe9c586;
/** A paper lantern taller than the car, standing in the street: `r` across from its middle to its side (about 190). */
function greatLantern(b: TownBuilder, at: THREE.Matrix4, r: number, dye: number): void {
  const high = r * 2.7;
  b.things.part('lantern', within(at, 0, 0, 0, high), r / 0.2, 0);
  const wide = (t: number) => r * (0.56 + 0.44 * Math.sin(Math.PI * t) ** 0.7);
  lit(b, turned([0.05, 0.28, 0.72, 0.95].map((t) => [wide(t), high * t]), 10), at, LINE, OILED);
  for (const t of [0.22, 0.4, 0.6, 0.78]) slight(b, round(wide(t) * 1.015, wide(t) * 1.015, 0.05, 10, high * t - 0.025), WOOD(b), at);
  // (Broad rings of a dye at its head and its foot: by those it is known when it is not lit.)
  for (const t of [0.05, 0.86]) dyed(b, round(wide(t + 0.09) * 1.02, wide(t) * 1.03, high * 0.09, 10, high * t), dye, at);
  slight(b, round(r * 0.5, r * 0.6, high * 0.07, 10, high * 0.95), DARK(b), at);
  slight(b, round(r * 0.6, r * 0.52, high * 0.05, 10, 0), DARK(b), at);
}
/** Two great lanterns on the ground and one on top of them, as they wait to be fetched for a festival. */
const greatLanterns: Stood[] = [
  { x: -0.95, make: (b, at) => greatLantern(b, at, 0.82, PERSIMMON), weighs: 190, feet: [[0, 0, 0.72]] },
  { x: 0.95, z: 0.1, make: (b, at) => greatLantern(b, at, 0.82, INDIGO), weighs: 190, feet: [[0, 0, 0.72]] },
  { x: -0.05, z: -0.25, make: (b, at) => greatLantern(b, within(at, 0, 0, 0.3, 2.05), 0.6, MOSS), weighs: 190, feet: [[0, 0, 0.5]] },
];

/** Umbrellas that are being dried, open, on a rack one over the other, their canopies to whoever comes: three below and two above (about 80 each). */
function umbrellaRack(b: TownBuilder, at: THREE.Matrix4): void {
  const DYE = [PERSIMMON, INDIGO, MOSS, INDIGO, PERSIMMON];
  for (const s of [-1, 1]) b.add(bar([s * 1.5, 0, 0], [s * 0.75, 3.1, 0], 0.09, 4), WOOD(b), at, LINE);
  for (const [y, half] of [[1, 1.75], [2.55, 1.2]]) b.add(bar([-half, y, 0], [half, y, 0], 0.08, 4), WOOD(b), at);
  [[-1.3, 0.95], [0, 0.95], [1.3, 0.95], [-0.66, 2.35], [0.66, 2.35]].forEach(([x, y], i) => {
    // (Each looks at the street a little upward, and shows its ribs to whoever comes the other way.)
    const here = within(at, x, 0.12 * (i % 2), 0.12 * (x > 0 ? 1 : -1), y).multiply(new THREE.Matrix4().makeRotationX(1.32));
    b.things.part('parasol', within(at, x, 0.1, 0, y - 1.6));
    dyed(b, heap(0.88, 0.36, 10, -0.05), DYE[i], here, LINE);
    slight(b, round(0.88 * 0.6, 0.88 * 0.74, 0.05, 10, 0.045), PALE(b), here);
    slight(b, heap(0.1, 0.1, 6, 0.25), DARK(b), here);
  });
}
const rackOfUmbrellas: Stood[] = [{ make: umbrellaRack, weighs: 430, feet: [[-1.1, 0, 0.6], [0, 0, 0.6], [1.1, 0, 0.6]] }];

/** A paper wall for a great hall, standing in the street to dry: `wide` metres of it and higher than the eaves of a stall, the light behind it in the evening (about 150). */
function paperWall(b: TownBuilder, at: THREE.Matrix4, wide: number): void {
  const [low, high] = [0.35, 3.15];
  const bays = Math.round(wide / 1.15);
  for (const s of [-1, 1]) {
    b.add(block(0.11, high + 0.12, 0.11, (s * wide) / 2), TIMBER(b), at, LINE);
    b.add(bar([(s * wide) / 2, 1.5, 0], [(s * wide) / 2, 0, -0.75], 0.07, 3), WOOD(b), at);
  }
  for (const y of [low, high]) b.add(block(wide, 0.1, 0.1, 0, y, 0), TIMBER(b), at, LINE);
  lit(b, sheet(wide - 0.1, high - low - 0.1, 0, high, 0.01), at, 0, OILED);
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) / bays - 0.5) * wide;
    b.things.part('curtain', within(at, x, 0, 0, high), wide / bays, high - low, UNDYED, 0);
    if (i) b.add(block(0.07, high - low, 0.07, (i / bays - 0.5) * wide, low), TIMBER(b), at);
  }
  for (const t of [0.33, 0.66]) b.add(block(wide, 0.05, 0.06, 0, low + (high - low) * t, 0), TIMBER(b), at);
}
const screens = (wide: number): Stood[] => [{ make: (b, at) => paperWall(b, at, wide), weighs: 190, feet: Array.from({ length: 4 }, (_, i) => [((i + 0.5) / 4 - 0.5) * wide, 0, 0.4]) }];

/**
 * What reaches half across Paper Street, which is nine metres wide, from its left edge to a metre short of the middle. What
 * is heavy stands against the houses and what is of paper at the end of it: so whoever drifts off the middle clips the paper.
 */
export const LANTERN_MEN: Reach = [...put(greatLanterns, -2.3), ...put(mark(PERSIMMON, UNDYED), -4.5, -0.6)];
export const UMBRELLA_MEN: Reach = [...put(rackOfUmbrellas, -2.25, 0.2), ...put(mark(MOSS, UNDYED), -4.4, -0.5)];
export const SCREEN_MEN: Reach = [...put(screens(3.5), -2.85, 0.3), ...put(screens(3.1), -3.05, -1.6)];

/** A line of open umbrellas over the street, every one a dye, hung by their points: many such lines one behind the other are a roof, and the street under it is in the shade (about 60 each). */
export const UMBRELLAS: Over = {
  make: (b, at, half, left, right, k) => {
    const many = 4;
    slight(b, bar([-half, left, 0], [half, right, 0], 0.04, 3), ROPE(b), at);
    for (let i = 0; i < many; i++) {
      const x = ((i + 0.5 + (k % 2 ? 0.2 : -0.2)) / many - 0.5) * 2 * (half - 0.6);
      const y = left + ((x + half) / (2 * half)) * (right - left) - 0.14 * (i % 2);
      const here = within(at, x, 0, 0, y).multiply(new THREE.Matrix4().makeRotationZ(0.14 * ((i + k) % 3 - 1)));
      b.things.part('parasol', within(at, x, 0, 0, y - 2.3));
      dyed(b, heap(0.98, 0.42, 9, -0.44), [INDIGO, PERSIMMON, MOSS, MADDER, PERSIMMON][(i * 2 + k) % 5], here, LINE);
      slight(b, round(0.98 * 0.6, 0.98 * 0.76, 0.055, 9, -0.33), PALE(b), here);
      slight(b, bar([0, -0.05, 0], [0, -0.75, 0], 0.045, 3), WOOD(b), here);
    }
  },
  weighs: () => 260,
};

// ---- Cloth Street: the dyers' cloths.

/** A long cloth hung square across the way on two canes, as high as an upper floor's sill: it stops nobody (about 60). */
function hungAcross(b: TownBuilder, at: THREE.Matrix4, wide: number, dye: number, other: number): void {
  const high = 4.1;
  for (const s of [-1, 1]) b.add(round(0.035, 0.06, high + 0.3, 5).translate((s * wide) / 2, 0, 0), WOOD(b), at, LINE);
  b.add(bar([-wide / 2 - 0.2, high, 0], [wide / 2 + 0.2, high, 0], 0.06, 4), WOOD(b), at);
  const strips = Math.max(3, Math.round(wide / 1.15));
  const each = (wide - 0.12) / strips;
  for (let i = 0; i < strips; i++) {
    const x = (i - (strips - 1) / 2) * each;
    const colour = i % 2 ? other : dye;
    const foot = 0.5 + 0.22 * Math.sin(i * 2.3 + wide);
    b.things.part('curtain', within(at, x, 0, 0, high), each, high - foot, colour, i % 2);
    dyed(b, sheet(each - 0.03, high - foot, x, high, 0.03 * (i % 2)), colour, at);
  }
}
/** Where the car finds it: all along it, or it would drive through whole cloth and the camera after it. */
const along = (wide: number): number[][] => Array.from({ length: 6 }, (_, i) => [((i + 0.5) / 6 - 0.5) * wide, 0, 0.42]);
/**
 * Such a cloth as it reaches from the left edge of the street to a step before its middle. (It once went a metre past it, five of
 * them thirteen metres apart: the car tore the one it met, and the camera, which comes behind it, went through the others and showed nothing but cloth.)
 */
export const veil = (dye: number, other = UNDYED): Reach => [{ x: -2.8, make: (b, at) => hungAcross(b, at, 3.1, dye, other), weighs: 55, feet: along(3.1), slight: true }];

/** A dyer's vats, all of the one or two dyes of his ward, with a wet cloth hung over them: they reach half across. */
function vat(b: TownBuilder, at: THREE.Matrix4, dye: number): void {
  b.things.part('tub', at);
  b.add(round(0.72, 0.6, 0.95, 9), b.planks(), at, LINE);
  for (const y of [0.18, 0.68]) slight(b, round(0.73, 0.71, 0.07, 9, y), ROPE(b), at);
  dyed(b, heap(0.68, 0.05, 9, 0.82), dye, at);
}
export const vats = (dye: number, other: number): Reach => [
  ...[dye, other, dye].map((full, i): Stood => ({ x: -1.35 - 1.55 * i, z: 0.35 * (i % 2), make: (b, at) => vat(b, at, full), weighs: 110, feet: [[0, 0, 0.68]] })),
  { x: -2.6, z: -1.1, make: (b, at) => hungAcross(b, at, 3.4, dye, UNDYED), weighs: 60, feet: along(3.4), slight: true },
];

// ---- The shipyard, along the ring.

/** One of the ropewalk's rests: a post on two feet with a cross piece, higher than a car, and from it three ropes as thick as an arm that sag over to the next one, `span` metres along x; the last has none (about 130). */
export const ropeRest = (span: number): Stood[] => [
  {
    make: (b, at) => {
      const high = 3.1;
      b.things.part('post', at, high);
      for (const s of [-1, 1]) b.add(bar([0, 0, s * 0.8], [0, high, s * 0.14], 0.17, 4), WOOD(b), at, LINE);
      b.add(block(0.18, 0.18, 2.1, 0, high - 0.15, 0), WOOD(b), at, LINE);
      if (!span) return;
      const on = (t: number, z: number) => [span * t, high + 0.14 - 2.6 * t * (1 - t), z];
      for (const z of [-0.8, 0, 0.8]) for (const [t, u] of [[0, 0.33], [0.33, 0.67], [0.67, 1]]) b.add(bar(on(t, z), on(u, z), 0.22, 4), STRAW(b), at, LINE);
    },
    weighs: 170,
    feet: [[0, -0.5, 0.35], [0, 0.5, 0.35]],
  },
];
/** A mast on trestles, being shaved round: `long` metres of new wood along x (about 110). */
export const spar = (long: number): Stood[] => [
  {
    make: (b, at) => {
      for (const t of [-0.36, 0, 0.36]) {
        b.things.part('firewood', within(at, t * long, 0), long / 3, 0.6);
        for (const s of [-1, 1]) b.add(bar([t * long, 0, s * 0.55], [t * long, 0.95, -s * 0.12], 0.13, 4), TIMBER(b), at, LINE);
      }
      b.add(bar([-long / 2, 1.05, 0], [long / 2, 1.05, 0], 0.62, 8, 0.36), PALE(b), at, LINE);
      for (const t of [-0.3, -0.27, 0.12, 0.15]) slight(b, block(0.1, 0.64, 0.64, t * long, 0.74, 0), ROPE(b), at);
    },
    weighs: 230,
    feet: Array.from({ length: Math.round(long / 1.6) }, (_, i, all = Math.round(long / 1.6)) => [((i + 0.5) / all - 0.5) * long, 0, 0.5]),
  },
];

// ---- Fan Island.

/** Small three-cornered flags on a cord from house to house: no street of the city hangs out such things (about 12 each). */
function pennants(b: TownBuilder, at: THREE.Matrix4, half: number): void {
  const many = 11;
  const on = (t: number) => [(t * 2 - 1) * half, 5.9 - 0.7 * 4 * t * (1 - t), 0];
  for (let i = 0; i < 6; i++) slight(b, bar(on(i / 6), on((i + 1) / 6), 0.045, 3), ROPE(b), at);
  b.things.part('curtain', within(at, 0, 0, 0, 5.6), half * 1.8, 0.8, PERSIMMON, 0);
  for (let i = 0; i < many; i++) {
    const [x, y] = on((i + 0.5) / many);
    // (A cone of three sides pressed flat: a point that hangs down.)
    dyed(b, heap(0.44, 1, 4).scale(1, 0.95, 0.05).rotateX(Math.PI).translate(x, y, 0), [PERSIMMON, UNDYED, MOSS][i % 3], at);
  }
  for (const x of [-0.45, 0.45]) lampion(b, within(at, x * half, 0, 0, on(0.5 + x / 2)[1]), 1.5, LINE);
}
export const pennantsOver = (half: number): Stood[] => [{ make: (b, at) => onCanes(b, at, half, 5.9, () => pennants(b, at, half)), weighs: 520, itself: true, feet: [[-half, 0, 0.15], [half, 0, 0.15]] }];
