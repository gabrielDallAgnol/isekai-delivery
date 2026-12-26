import * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { bench, bucket, firewood, INDIGO, parasol, tub, within } from '../../town/props';
import { sandals, sawhorse, tubStack } from '../dressHousesKinds';
import { WEIGHS, type Front } from '../dressHousesFront';
import type { Stood } from '../dressStreetGround';
import { put, type Reach } from '../dressStreetGroups';
import { bar, block, dyed, heap, lend, LINE, PALE, ROPE, round, sheet, slight, STRAW, TIMBER, turned, WOOD } from '../dressStreetShapes';
import { lumber } from '../dressStreetThings';

/**
 * What is only found at the hot springs and on the road round the white mountain: the baths' tubs, towels and flumes, the
 * ice of the lake on its sledges, the woodcutters' trunks, and snow that has stayed.
 */

const ICE = (b: TownBuilder) => b.flat(0xb9dfec, 0.1, 0.16);
const SNOW = (b: TownBuilder) => b.flat(0xe3edf5, 0.08);
/** Hot water from below, and what falls of it. */
const RUNNING = (b: TownBuilder) => b.flat(0xcfeee6, 0, 0.3);
/** The baths' own towels, as they come from the bleacher. */
const LINEN = 0xf1ead8;
type At = THREE.Matrix4;

/** A great red parasol as it stands by an inn's door: smaller than a tea house's, for it stands under the eave (about 210). */
function doorParasol(b: TownBuilder, at: At): void {
  parasol(b, at.clone().multiply(new THREE.Matrix4().makeRotationX(0.07)).scale(new THREE.Vector3(0.74, 0.74, 0.74)));
}

/** The same out in the open, as high as it is made. */
function openParasol(b: TownBuilder, at: At): void {
  parasol(b, at.clone().multiply(new THREE.Matrix4().makeRotationX(0.07)).scale(new THREE.Vector3(0.92, 0.92, 0.92)));
}

/** Bath towels over a pole on two pairs of crossed canes, white with a blue band at the end (about 16 each and 60). */
export function towels(b: TownBuilder, at: At, wide: number): void {
  const high = 1.62;
  for (const s of [-1, 1]) for (const lean of [-1, 1]) b.add(bar([s * wide * 0.46, 0, lean * 0.34], [s * wide * 0.46, high + 0.16, -lean * 0.06], 0.055, 4), WOOD(b), at);
  b.add(bar([-wide / 2 - 0.15, high, 0], [wide / 2 + 0.15, high, 0], 0.055, 4), WOOD(b), at, LINE);
  const many = Math.round(wide / 0.46);
  for (let i = 0; i < many; i++) {
    const x = (i - (many - 1) / 2) * (wide / many) * 0.94;
    const long = 0.92 + 0.16 * (i % 2) + 0.07 * (i % 3);
    b.things.part('curtain', within(at, x, 0, 0, high), 0.36, long, i % 3 ? LINEN : INDIGO, i % 2);
    for (const face of [1, -1]) {
      const turn = face < 0 ? Math.PI : 0;
      dyed(b, sheet(0.36, long, 0, 0.02, 0.04).rotateY(turn).translate(x, high, 0), i % 3 ? LINEN : INDIGO, at);
      slight(b, sheet(0.36, 0.11, 0, -long * 0.8, 0.052).rotateY(turn).translate(x, high, 0), i % 3 ? b.flat(INDIGO) : PALE(b), at);
    }
  }
}

/**
 * A trough of planks that carries hot water over the street from roof to roof, on struts from the walls. `half` is from its
 * middle to a house's front, `left` and `right` how high its bottom is there (about 150).
 */
export function flume(b: TownBuilder, at: At, half: number, left: number, right: number): void {
  const long = 2 * half + 1.6;
  const slope = Math.atan2(right - left, 2 * half);
  const mid = (left + right) / 2;
  const laid = (geo: THREE.BufferGeometry) => geo.rotateZ(slope).translate(0, mid, 0);
  b.add(laid(block(long, 0.09, 0.62)), TIMBER(b), at, LINE);
  for (const s of [-1, 1]) b.add(laid(block(long, 0.36, 0.08, 0, 0.05, s * 0.3)), WOOD(b), at, LINE);
  // Bands round it where its lengths are joined, green with what the water leaves.
  for (const x of [-0.62, -0.2, 0.24, 0.66]) slight(b, laid(block(0.13, 0.5, 0.76, x * half, -0.03, 0)), b.flat(0x7f8a5c), at);
  for (const [s, y] of [[-1, left], [1, right]] as const) for (const z of [-0.26, 0.26]) b.add(bar([s * (half - 0.05), y - 1.15, z], [s * (half - 1.5), y + (mid - y) * (1.5 / half) - 0.02, z], 0.11, 4), TIMBER(b), at);
}

/** What leaks out of a flume, down into a tub that is always full: a white line one sees from the end of the street (about 130). `high`: from where it falls. */
export const leak = (high: number): Stood[] => [
  {
    make: (b, at) => {
      tub(b, at);
      for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) slight(b, sheet(0.06, high - 0.3, 0, high, 0.014).rotateY(turn), RUNNING(b), at);
    },
    weighs: 118,
    feet: [[0, 0, 0.46]],
  },
];

// ---- What the inns have at their doors.

export const bathTubs = (f: Front): void => {
  const x = f.find(1.7, 'wl');
  if (x !== null) f.stand(WEIGHS.tubs * 3, x, 0.5, 0.72, (b, at) => tubStack(b, at, [2, 1]));
  const y = f.find(0.8, 'wld');
  if (y !== null) for (const s of [-0.2, 0.2]) f.stand(WEIGHS.bucket, y + s, 0.42, 0.16, (b, at) => bucket(b, at, s > 0));
};
export const dryTowels = (f: Front): void => {
  const x = f.find(2.1, 'wls');
  if (x !== null) f.stand(130, x, 0.62, 0.9, (b, at) => towels(b, at, 1.9));
};
export const redParasol = (f: Front): void => {
  const x = f.find(2.1, 'wlsd');
  if (x === null) return;
  f.stand(WEIGHS.parasol, x + 0.45, 0.98, 0.15, (b, at) => doorParasol(b, at));
  f.stand(WEIGHS.bench, x - 0.1, 0.5, 0.55, (b, at) => bench(b, at, true));
};
export const forGuests = (f: Front): void => {
  const wide = Math.min(2.4, f.long - 3);
  if (wide > 1) f.hang(WEIGHS.sandals, f.long / 2, 0.2, 0.18, (b, at) => sandals(b, at, wide));
};

// ---- Groups for the street and the road.

export const tubPile = (rows: number[]): Stood[] => [
  { make: (b, at) => tubStack(b, at, rows), weighs: 58 * rows.reduce((a, n) => a + n), feet: [[-0.4 * rows[0] + 0.4, 0, 0.42], [0, 0, 0.42], [0.4 * rows[0] - 0.4, 0, 0.42]] },
];
export const towelRack = (wide: number): Stood[] => [{ make: (b, at) => towels(b, at, wide), weighs: 60 + 34 * wide, feet: [[-wide / 2 + 0.3, 0, 0.32], [0, 0, 0.32], [wide / 2 - 0.3, 0, 0.32]] }];
/** Red felt on a bench under a red parasol: where one cools down after the bath. */
export const cooling: Stood[] = [
  { make: (b, at) => bench(b, at, true), weighs: 112, feet: [[-0.5, 0, 0.42], [0.5, 0, 0.42]] },
  { make: openParasol, weighs: 210, x: -0.95, z: -0.2, feet: [[0, 0, 0.2]] },
];
/** What is carried out of a bath house to dry and stands in the street until the evening: tubs up to a man's breast, and a rack of towels. */
export const BATHING: Reach = [...put(tubPile([3, 2, 1]), -2.3, 0.35), ...put(towelRack(2.3), -2.3, -0.5), ...put(cooling, -3.8, 1.1)];

/** Blocks of ice, straw over the upper ones (about 40 a block). */
function iceBlocks(b: TownBuilder, at: At, places: Array<[x: number, y: number, z: number, turn: number]>): void {
  for (const [x, y, z, turn] of places) {
    b.things.part('crate', within(at, x, z, turn, y), 0.86, 0.56, 0.6);
    b.add(block(0.86, 0.56, 0.6, x, y, z, turn), ICE(b), at, LINE);
    // (The sky in it: a pale corner on its top and one on its front.)
    slight(b, block(0.5, 0.02, 0.22, x - 0.1, y + 0.555, z - 0.08, turn), SNOW(b), at);
    slight(b, block(0.16, 0.3, 0.02, x - 0.26, y + 0.18, z + 0.3, 0), SNOW(b), at);
  }
}
/** Ice from the lake on a sledge, high and roped, its runners turned up in front (about 390). It is as long as it is broad to look at from the road: across it. */
export const iceSledge: Stood[] = [
  {
    make: (b, at) => {
      b.things.part('bench', at, 0);
      for (const s of [-1, 1]) {
        b.add(block(2.7, 0.12, 0.12, 0, 0.02, s * 0.42), TIMBER(b), at, LINE);
        for (const e of [-1, 1]) b.add(bar([e * 1.3, 0.08, s * 0.42], [e * 1.62, 0.62, s * 0.42], 0.1, 4), TIMBER(b), at);
      }
      for (const x of [-0.95, 0, 0.95]) b.add(block(0.14, 0.2, 1, x, 0.14, 0), WOOD(b), at);
      b.add(block(2.5, 0.08, 1.04, 0, 0.34, 0), WOOD(b), at, LINE);
      iceBlocks(b, at, [[-0.88, 0.42, 0, 0.04], [0.02, 0.42, 0, -0.05], [0.9, 0.42, 0, 0.03], [-0.45, 0.98, 0, -0.04], [0.45, 0.98, 0.02, 0.06], [0, 1.54, 0, 0.1]]);
      for (const x of [-0.5, 0.5]) slight(b, bar([x, 0.4, 0.55], [x * 0.7, 1.58, 0.36], 0.05, 3), ROPE(b), at);
      b.add(heap(0.7, 0.24, 8, 2.08), STRAW(b), at);
    },
    weighs: 480,
    feet: [[-0.85, 0, 0.6], [0, 0, 0.6], [0.85, 0, 0.6]],
  },
];
/** Ice that waits for the next sledge, straw round its foot. */
export const icePile: Stood[] = [
  {
    make: (b, at) => {
      iceBlocks(b, at, [[-0.95, 0, 0, 0.08], [0, 0, 0.05, -0.05], [0.95, 0, 0, 0.1], [-0.45, 0.56, 0, 0], [0.5, 0.56, 0.02, -0.1]]);
      for (const x of [-1.1, 0.4]) b.add(heap(0.75, 0.3, 7).translate(x, 0, 0.4), STRAW(b), at);
    },
    weighs: 330,
    feet: [[-0.95, 0, 0.5], [0, 0, 0.5], [0.95, 0, 0.5]],
  },
];
/** The ice cutters' load, across half of the road along the lake. */
export const ICED: Reach = [...put(iceSledge, -0.35), ...put(icePile, -3.7, 0.15), ...put(icePile, -6.1, -0.2, 0.25)];

/** A stack of trunks with their sawn ends to whoever comes: pale rounds, and nothing else on the road looks like that. */
const ends = (rows: number[], long: number): Stood[] => [
  { make: (b, at) => lumber(b, within(at, 0, 0, Math.PI / 2), rows, long), weighs: 54 * rows.reduce((a, n) => a + n), feet: [-1, 0, 1].map((s) => [0, (s * long) / 3.2, 0.2 * rows[0]]) },
];
/** Three spars bound together at their heads, with a hook on a rope, that trunks are lifted with: taller than a car, so that the stack under it is seen in time (about 70). */
export const sheers: Stood[] = [
  {
    make: (b, at) => {
      b.things.part('ladder', at, 4.4);
      for (const [x, z] of [[-1.35, 0.75], [1.35, 0.75], [0, -1.45]]) b.add(bar([x, 0, z], [-x * 0.09, 4.7, -z * 0.09], 0.15, 5, 0.09), WOOD(b), at, LINE);
      slight(b, block(0.3, 0.26, 0.3, 0, 4.25, 0), ROPE(b), at);
      slight(b, bar([0, 4.2, 0], [0, 1.9, 0], 0.045, 3), ROPE(b), at);
      b.add(round(0.13, 0.13, 0.12, 6, 1.75), TIMBER(b), at);
    },
    weighs: 96,
    feet: [[-1.35, 0.75, 0.12], [1.35, 0.75, 0.12], [0, -1.45, 0.12]],
    slight: true,
  },
];
/** Two stacks of trunks from the edge of a road ten metres wide to half a metre short of its middle. */
export const FELLED: Reach = [...put(ends([5, 4, 3, 2], 3.4), -1.6), ...put(ends([4, 3, 2], 3), -3.75, -0.5), ...put(sheers, -2.5, -0.2)];
/** Where the woodcutters work: a trestle, split wood, the chips of a winter. */
export const sawyers: Stood[] = [
  { make: sawhorse, weighs: 110, feet: [[-0.6, 0, 0.4], [0.7, 0, 0.4]] },
  { make: (b, at) => firewood(b, at, 1.6, 1), x: -2.3, z: -0.4, weighs: 150, feet: [[-0.5, 0.25, 0.35], [0.5, 0.25, 0.35]] },
  { make: (b, at) => b.add(heap(0.8, 0.35, 8), PALE(b), at), x: 1.9, z: -0.6, weighs: 8, feet: [[0, 0, 0.5]], slight: true },
];

/** A patch of snow as it melts: low, and thin in one place while it still reaches out in the next. One of three, 1 across and 1 high. */
const melting = (own: number): THREE.BufferGeometry =>
  lend(`melting ${own}`, () => {
    const geo = new THREE.LatheGeometry([[1, -0.25], [0.8, 0.36], [0.55, 0.72], [0.28, 0.94], [0, 1]].map(([r, up]) => new THREE.Vector2(r, up)), 17);
    const at = geo.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const [x, z] = [at.getX(i), at.getZ(i)];
      const a = Math.atan2(x, z);
      const far = Math.hypot(x, z);
      const reach = 1 + far * (0.17 * Math.sin(a * 3 + own * 2.1) + 0.13 * Math.sin(a * 5 - own * 1.3) + 0.08 * Math.sin(a * 2 + own));
      at.setXYZ(i, x * reach, at.getY(i) * (1 + 0.16 * far * Math.sin(a * 4 + own * 3)), z * reach);
    }
    geo.computeVertexNormals();
    return geo;
  });
/** The rim of old snow: what the wheels and the wind have thrown on it. */
const GRIMY = (b: TownBuilder) => b.flat(0xa9a59d, 0.05);

/**
 * Snow pushed off the road and frozen: a heap from a knee's height to over a car's roof (about 540). What is higher than a
 * bumper is not driven through for nothing: it bursts, and is felt.
 */
export const heaped = (r: number, high: number, own: number): Stood[] => [
  {
    make: (b, at) => {
      b.things.part('snow', at, r, high);
      const place = (x: number, wide: number, tall: number) => within(at, x, 0, own * 1.9).multiply(new THREE.Matrix4().makeScale(r * wide, high * tall, r * wide * 0.8));
      b.add(melting(own % 3), GRIMY(b), place(0, 1.1, 0.3));
      b.add(melting((own + 1) % 3), SNOW(b), place(0, 0.96, 1));
    },
    weighs: 540,
    feet: [[0, 0, r * 0.7]],
  },
];

/** Snow that has lain since the winter, in the shade of the slope: a low patch and two small ones, grey where they melt into the grass (about 800). A car goes through it. */
export const oldSnow = (size: number): Stood[] =>
  ([[0, 0, 1.8, 0.3], [2, 0.35, 0.95, 0.17], [-1.75, 0.2, 1.15, 0.21]] as const).map(([x, z, r, high], i) => ({
    x: x * size,
    z: z * size,
    turn: i * 1.7 + size * 5,
    make: (b: TownBuilder, at: At) => {
      const place = (wide: number, tall: number) => at.clone().multiply(new THREE.Matrix4().makeScale(r * size * wide, high * size * tall, r * size * wide * 0.72));
      b.add(melting(i), GRIMY(b), place(1.12, 0.62));
      b.add(melting(i), SNOW(b), place(1, 1));
    },
    weighs: 272,
    feet: [[0, 0, r * size * 0.5]],
    slight: true,
  }));
