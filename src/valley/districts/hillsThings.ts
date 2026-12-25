import type * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { MADDER, PERSIMMON, strawStack, within } from '../../town/props';
import type { Front } from '../dressHousesFront';
import { baleWall } from '../dressStreetThings';
import type { Stood } from '../dressStreetGround';
import { bar, block, BOLD, DARK, disc, dyed, heap, LINE, lit, PALE, ROPE, round, slight, STRAW, tiled, TIMBER, turned, WOOD } from '../dressStreetShapes';

/**
 * What stands beside the roads of the hills and nowhere else: rice hung up to dry, bamboo as it comes out of the grove,
 * charcoal in its sacks of straw, a cart of straw, the lanterns that count the bends. No places here (hills.ts).
 */

/** Ripe rice, more golden than the straw it leaves: it is hung up only here. */
const RIPE = (b: TownBuilder) => b.cloth(0xd8a63e);
/** Rice on a rack of poles, its ears down: a wall of gold as high as a man, of one or two rows. */
function riceRack(b: TownBuilder, at: THREE.Matrix4, wide: number, rows: number): void {
  const high = rows > 1 ? 2.35 : 1.7;
  b.things.part('firewood', at, wide, high);
  b.things.part('stack', within(at, -wide / 4, 0.3), 0.6, high);
  b.things.part('stack', within(at, wide / 4, 0.3), 0.6, high);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(bar([s * (wide / 2 - 0.2), 0, e * 0.55], [s * (wide / 2 - 0.28), high + 0.25, -e * 0.1], 0.1), WOOD(b), at, LINE);
  for (let row = 0; row < rows; row++) {
    const y = high - row * 0.95;
    b.add(bar([-wide / 2 - 0.25, y, 0], [wide / 2 + 0.25, y, 0], 0.09), WOOD(b), at);
    // (Each sheaf hangs astride the pole, a little apart from the next, so that the row has teeth and is no board.)
    const n = Math.round(wide / 0.52);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * (wide / n);
      b.add(tiled(turned([[0.42, -0.98], [0.33, -0.5], [0.15, 0.02], [0.03, 0.14]], 5), 0.7, 0.35).rotateY(i * 1.3).scale(0.94, 1 - 0.1 * ((i * 7) % 3), 1.1).translate(x, y, 0), RIPE(b), at, i % 2 ? 0 : LINE);
    }
  }
}

/** Cut bamboo, stood on end and tied like a sheaf: seen from far off by its height. */
function bambooSheaf(b: TownBuilder, at: THREE.Matrix4, high: number): void {
  b.things.part('firewood', at, 1.2, high * 0.6);
  b.things.part('ladder', at, high);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const up = high * (0.84 + 0.16 * ((i * 3) % 4) / 3);
    b.add(bar([Math.sin(a) * 0.62, 0, Math.cos(a) * 0.5], [-Math.sin(a) * 0.36, up, -Math.cos(a) * 0.3], 0.15, 5, 0.09), BAMBOO(b), at, LINE);
  }
  slight(b, round(0.24, 0.27, 0.16, 7, high * 0.52), ROPE(b), at);
}
/** (The green of the new dyes: a paint of its own would be one more thing to draw wherever bamboo lies.) */
const BAMBOO = (b: TownBuilder) => b.cloth(0x4f8a2c);

/** Bamboo lying in a heap as it was thrown off the cart, wedged at both sides. */
function bambooBundle(b: TownBuilder, at: THREE.Matrix4, long: number): void {
  b.things.part('firewood', at, long, 1);
  b.things.part('firewood', within(at, 0, 0.3), long * 0.8, 0.8);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(block(0.14, 0.95, 0.14, s * long * 0.27, 0, e * 0.72), TIMBER(b), at, LINE);
  [5, 4, 3].forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      const [y, z, more] = [0.14 + row * 0.25, (i - (n - 1) / 2) * 0.28, 0.3 * (((i * 5 + row * 3) % 4) / 2 - 0.7)];
      b.add(bar([-long / 2 - more, y, z], [long / 2 + more * 0.6, y, z], 0.27, 6, 0.19), BAMBOO(b), at, LINE);
    }
  });
  for (const s of [-1, 1]) slight(b, block(0.12, 0.84, 1.3, s * long * 0.16), ROPE(b), at);
}

/** Sacks of charcoal, woven of straw and black at both ends, piled as they come down from the kiln. */
function charcoal(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  b.things.part('bale', at);
  b.things.part('bale', within(at, 0.5, 0.1));
  b.things.part('firewood', at, rows[0] * 0.6, rows.length * 0.5);
  let y = 0;
  for (const n of rows) {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.64;
      b.add(tiled(round(0.31, 0.31, 0.95, 8, -0.475), 0.6, 0.4).rotateX(Math.PI / 2).translate(x, y + 0.31, 0), STRAW(b), at, LINE);
      for (const s of [-1, 1]) slight(b, disc(0.26, 7).rotateY(s < 0 ? Math.PI : 0).translate(x, y + 0.31, s * 0.48), ROPE(b), at), slight(b, disc(0.11, 5).rotateY(s < 0 ? Math.PI : 0).translate(x, y + 0.31, s * 0.49), DARK(b), at);
    }
    y += 0.54;
  }
}

/** A cart so full of straw that one sees more of the straw than of the cart. */
function strawCart(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('stack', within(at, 0, 0, 0, 0.6), 1.2, 1.7);
  b.things.part('cart', at);
  b.add(block(2.5, 0.16, 1.2, 0, 0.66), WOOD(b), at, LINE);
  for (const s of [-1, 1]) {
    b.add(bar([1.1, 0.72, s * 0.5], [2.5, 0.35, s * 0.42], 0.09), WOOD(b), at, LINE);
    b.add(round(0.55, 0.55, 0.1, 10, -0.05).rotateX(Math.PI / 2).translate(-0.15, 0.55, s * 0.72), TIMBER(b), at, LINE);
    b.add(disc(0.55, 10).rotateY(s < 0 ? Math.PI : 0).translate(-0.15, 0.55, s * 0.78), WOOD(b), at);
    slight(b, disc(0.15, 6).rotateY(s < 0 ? Math.PI : 0).translate(-0.15, 0.55, s * 0.8), TIMBER(b), at);
  }
  b.add(tiled(turned([[1.0, 0.8], [1.2, 1.25], [0.86, 1.95], [0.25, 2.4]], 8), 2, 0.8).scale(1.2, 1, 0.78), STRAW(b), at, BOLD);
  slight(b, bar([-0.95, 1.9, 0], [0.95, 1.9, 0], 0.05).rotateX(0.1), ROPE(b), at);
}

/** A lantern on a tall post: large, so that a row of them can be counted at full speed. With a red cloth under it, for when nothing on the hill is red. */
function bendLantern(b: TownBuilder, at: THREE.Matrix4, high: number, red: boolean): void {
  b.things.part('post', at, high);
  b.things.part('lantern', within(at, 0, 0, 0, high), 1.6, 0);
  b.add(block(0.17, high, 0.17), TIMBER(b), at, LINE);
  lit(b, round(0.36, 0.28, 0.85, 6, high), at, BOLD);
  b.add(heap(0.6, 0.34, 6, high + 0.83), TIMBER(b), at, LINE);
  if (!red) return;
  b.things.part('banner', at, MADDER, MADDER, 1);
  for (const s of [0, Math.PI / 2]) dyed(b, block(0.62, 1.25, 0.05, 0, high - 1.45).rotateY(s), MADDER, at);
}

/** Tea picked and set down: a wide flat basket heaped with green. */
function teaTrays(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('tray', within(at, 0, 0, 0, 0.5));
  b.things.part('bucket', at);
  for (const [x, z] of [[-0.75, 0], [0.75, 0.1]]) {
    const here = within(at, x, z);
    b.add(round(0.7, 0.42, 0.42, 9), PALE(b), here, LINE);
    b.add(heap(0.62, 0.34, 8, 0.4), b.cloth(0x4f8a2c), here);
  }
}

export const rice = (wide: number, rows = 2): Stood[] => [{ make: (b, at) => riceRack(b, at, wide, rows), weighs: 96 + rows * 24 + Math.round(wide / 0.52) * rows * 60, feet: [-1, 0, 1].map((s) => [s * (wide / 2 - 0.5), 0, 0.5]) }];
export const sheaf = (high = 4.2): Stood[] => [{ make: (b, at) => bambooSheaf(b, at, high), weighs: 154, feet: [[0, 0, 0.6]] }];
export const bundle = (long = 4): Stood[] => [{ make: (b, at) => bambooBundle(b, at, long), weighs: 380, feet: [[-long * 0.3, 0, 0.6], [0, 0, 0.6], [long * 0.3, 0, 0.6]] }];
export const sacks = (rows: number[]): Stood[] => [{ make: (b, at) => charcoal(b, at, rows), weighs: 56 * rows.reduce((a, n) => a + n), feet: [[-0.32 * rows[0] + 0.45, 0, 0.5], [0.32 * rows[0] - 0.45, 0, 0.5]] }];
export const strawLoad: Stood[] = [{ make: strawCart, weighs: 330, feet: [[-0.7, 0, 0.85], [0.7, 0, 0.85]] }];
export const bendLight = (high = 3, red = false): Stood[] => [{ make: (b, at) => bendLantern(b, at, high, red), weighs: red ? 112 : 88, feet: [[0, 0, 0.2]] }];
export const tea: Stood[] = [{ make: teaTrays, weighs: 130, feet: [[-0.7, 0, 0.6], [0.7, 0, 0.6]] }];
/** Straw thrown loose in a doorway: it stops nobody and flies when it is met. */
export const loose = (radius: number, high: number): Stood[] => [
  {
    make: (b, at) => {
      b.things.part('stack', at, radius, high);
      b.add(tiled(turned([[radius, 0], [radius * 0.86, high * 0.45], [radius * 0.45, high * 0.85], [radius * 0.05, high]], 7), radius * 1.6, high * 0.4), STRAW(b), at, BOLD);
    },
    weighs: 84,
    feet: [[0, 0, radius * 0.7]],
    slight: true,
  },
];

// ---- At the doors of farms and tea houses.

/** Persimmons on strings, hung up in the wind under the eave until they are sweet. */
function persimmonStrings(b: TownBuilder, at: THREE.Matrix4, wide: number): void {
  slight(b, bar([-wide / 2, 0, 0], [wide / 2, 0, 0], 0.06), WOOD(b), at);
  const n = Math.round(wide / 0.34);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * (wide / n);
    const many = 4 + ((i * 3) % 2);
    slight(b, bar([x, 0, 0], [x, -0.24 * many - 0.05, 0], 0.025), ROPE(b), at);
    for (let j = 1; j <= many; j++) dyed(b, turned([[0.01, -0.1], [0.1, 0], [0.02, 0.08]], 5).translate(x, -0.24 * j, 0), PERSIMMON, at);
  }
}
export const dryPersimmons = (f: Front): void => {
  const wide = Math.min(4.2, f.long * 0.42);
  f.hang(Math.round(wide / 0.34) * 100 + 12, f.long * 0.68, f.over - 0.3, 0.2, (b, at) => persimmonStrings(b, at, wide));
};
/** Straw in a stack beside the door, and what has been threshed in bales before the wall. */
export const threshed = (f: Front): void => {
  const x = f.find(1.8, 'wls');
  if (x !== null) f.stand(48 * 6, x, 0.62, 0.8, (b, at) => baleWall(b, at, [3, 2, 1]));
};
export const strawByTheDoor = (f: Front): void => {
  const x = f.find(1.9, 'wls');
  if (x !== null && f.room > 1.9) f.stand(134, x, 1, 0.85, (b, at) => strawStack(b, at, 0.85, 2.2));
};
