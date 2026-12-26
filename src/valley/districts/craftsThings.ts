import type * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { INDIGO, MADDER, MOSS, PERSIMMON, tub, within } from '../../town/props';
import { jar } from '../dressHousesKinds';
import type { Stood } from '../dressStreetGround';
import type { Over } from '../dressStreetRows';
import { bar, block, DARK, disc, dyed, heap, lid, LINE, PALE, ROPE, round, sheet, slight, STRAW, TIMBER, turned, WOOD } from '../dressStreetShapes';
import { clothLine, lampion, UNDYED } from '../dressStreetThings';

/**
 * What the craftsmen put out before their doors, each street its own, in its own two colours: salt, ink, silk, lacquer,
 * thread, indigo, jars, lanterns. Made as dressStreetThings.ts says. What is written at each is about what it comes to with
 * its ink. The same craft stands as a sign over the mouth of its street (landmarksWards.ts).
 */

/** Raw silk, and the red of lacquer before it is dulled by hands. */
const RAW = 0xe9c46a;
const BLACK = 0x241f22;

// ---- Salt.

/** White salt in two heaps on a tray of boards (about 130). */
function saltTray(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('crate', at, 2, 0.4, 1.1);
  b.add(block(2.3, 0.34, 1.15), WOOD(b), at, LINE);
  for (const [x, r, high] of [[-0.52, 0.56, 0.95], [0.58, 0.48, 0.74]]) dyed(b, heap(r, high, 9, 0.33).translate(x, 0, 0), UNDYED, at, LINE);
  b.add(bar([0.95, 0.3, 0.35], [0.45, 1.5, -0.2], 0.05), WOOD(b), at, LINE);
}
/** Salt in straw bags, their necks tied and white with it: rows of so many (about 85 each). */
function saltBags(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 0.72, 0.06 * ((i + k) % 2), 0, k * 0.62);
      b.things.part('bale', here);
      b.add(turned([[0.26, 0], [0.37, 0.22], [0.33, 0.55], [0.13, 0.72]], 8), STRAW(b), here, LINE);
      dyed(b, turned([[0.12, 0.7], [0.22, 0.88], [0.02, 0.92]], 7), UNDYED, here);
    }
  });
}

// ---- Ink.

/** Cakes of ink drying on three slanted shelves, as many as there are days in a month (about 260). */
function cakeRack(b: TownBuilder, at: THREE.Matrix4, wide: number): void {
  b.things.part('fence', at, wide, 1.5, 3);
  b.things.part('crate', within(at, 0, 0, 0, 0.6), 1.2, 0.6, 0.4);
  for (const s of [-1, 1]) {
    b.add(bar([(s * wide) / 2, 0, 0.42], [(s * wide) / 2, 2.05, -0.2], 0.1), TIMBER(b), at, LINE);
    b.add(bar([(s * wide) / 2, 0, -0.45], [(s * wide) / 2, 2.05, -0.2], 0.1), TIMBER(b), at, LINE);
  }
  const each = Math.floor(wide / 0.36);
  for (const [y, z] of [[0.45, 0.3], [1.02, 0.13], [1.58, -0.04]]) {
    b.add(block(wide, 0.05, 0.5).rotateX(0.42).translate(0, y, z), PALE(b), at, LINE);
    for (let i = 0; i < each; i++) {
      const x = (i - (each - 1) / 2) * 0.35;
      dyed(b, block(0.22, 0.12, 0.4).rotateX(0.42).translate(x, y + 0.05, z), BLACK, at);
      if ((i + Math.round(y * 2)) % 3 === 0) slight(b, block(0.225, 0.125, 0.08).rotateX(0.42).translate(x, y + 0.055, z + 0.04), PALE(b), at);
    }
  }
}

// ---- Silk.

/** One hank hanging from its place, `long` metres, twisted once in its middle. (With a loose end under its knot it was a fish.) */
function hank(b: TownBuilder, at: THREE.Matrix4, dye: number, long: number, wide = 0.2): void {
  dyed(b, turned([[wide * 0.6, -long], [wide, -long * 0.8], [wide * 0.5, -long * 0.5], [wide, -long * 0.24], [wide * 0.4, 0]], 5), dye, at, LINE);
}
/** Hanks of dyed silk on a pole between two trestles (about 60 each). */
function silkRack(b: TownBuilder, at: THREE.Matrix4, wide: number, from: number): void {
  const high = 2.35;
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, (s * wide) / 2, 0), high);
    for (const z of [-0.4, 0.4]) b.add(bar([(s * wide) / 2, 0, z], [(s * wide) / 2, high + 0.15, -z * 0.12], 0.08), WOOD(b), at, LINE);
  }
  b.add(bar([-wide / 2 - 0.3, high, 0], [wide / 2 + 0.3, high, 0], 0.09, 5), WOOD(b), at, LINE);
  const many = Math.round((wide - 0.3) / 0.42);
  const dyes = [PERSIMMON, RAW, INDIGO, UNDYED, MADDER, RAW];
  for (let i = 0; i < many; i++) {
    const x = (i - (many - 1) / 2) * 0.42;
    const dye = dyes[(i + from) % dyes.length];
    if (i % 2 === 0) b.things.part('curtain', within(at, x, 0, 0, high), 0.5, 1.3, dye, 0);
    hank(b, within(at, x, 0, 0, high - 0.02), dye, i % 2 ? 1.35 : 1.55);
  }
}
/** Trays of white cocoons, set out against each other in the sun (about 90 each). */
function cocoons(b: TownBuilder, at: THREE.Matrix4, many: number): void {
  for (let i = 0; i < many; i++) {
    const here = within(at, (i - (many - 1) / 2) * 1.05, 0.12 * (i % 2), 0, 0.62);
    b.things.part('tub', within(here, 0, 0, 0, -0.6));
    here.multiply(at.clone().makeRotationX(-0.42));
    b.add(turned([[0.62, -0.05], [0.7, 0.1], [0.6, 0.06]], 11).rotateX(Math.PI / 2), STRAW(b), here, LINE);
    b.add(disc(0.62, 11), STRAW(b), here);
    for (let k = 0; k < 7; k++) {
      const [a, r] = [k * 2.4, 0.16 + 0.055 * k];
      dyed(b, block(0.17, 0.12, 0.08, Math.cos(a) * r, Math.sin(a) * r - 0.06, 0.03, 0), UNDYED, here);
    }
  }
}

// ---- Lacquer.

/** Boxes of lacquer in a pile, red and black by turns, a cord of gold round each (about 60 each). */
function boxesUp(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 0.86, 0.04 * ((i + k) % 2), 0.09 * ((i + k) % 3) - 0.09, k * 0.56);
      b.things.part('crate', here, 0.8, 0.54, 0.7);
      dyed(b, block(0.8, 0.44, 0.72), (i + k) % 2 ? BLACK : MADDER, here, LINE);
      dyed(b, block(0.86, 0.1, 0.78, 0, 0.44), (i + k) % 2 ? MADDER : BLACK, here);
      dyed(b, block(0.09, 0.46, 0.74), RAW, here);
    }
  });
}
/** Bowls and trays drying on a rack of three shelves (about 350). */
function bowlRack(b: TownBuilder, at: THREE.Matrix4, wide: number): void {
  b.things.part('fence', at, wide, 1.7, 3);
  b.things.part('pails', at);
  // (Two posts at either end, not a board: from a car it is seen from its end, and that has to be red as well.)
  for (const s of [-1, 1]) for (const z of [-0.27, 0.27]) b.add(block(0.09, 2, 0.09, (s * wide) / 2, 0, z), TIMBER(b), at, LINE);
  const each = Math.round(wide / 0.55);
  [0.42, 1.02, 1.62].forEach((y, k) => {
    b.add(block(wide, 0.06, 0.6, 0, y), TIMBER(b), at, LINE);
    for (let i = 0; i < each; i++) {
      const here = within(at, (i - (each - 1) / 2) * 0.52, 0.06, 0, y + 0.06);
      const dye = (i + k) % 3 === 1 ? BLACK : MADDER;
      if ((i + k) % 4 === 3) dyed(b, block(0.42, 0.4, 0.05).rotateX(-0.25), dye, here);
      else dyed(b, turned([[0.09, 0], [0.09, 0.05], [0.2, 0.16], [0.22, 0.3], [0.02, 0.29]], 7), dye, here);
    }
  });
}

// ---- Thread, indigo, jars.

/** Bobbins as high as a child, thread of two colours: rows of so many (about 90 each). */
function bobbins(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 0.84, 0.05 * (i % 2), 0, k * 0.86);
      b.things.part('barrel', here, 1);
      for (const y of [0, 0.76]) b.add(turned([[0.02, y], [0.4, y], [0.4, y + 0.09], [0.02, y + 0.09]], 8), WOOD(b), here, LINE);
      dyed(b, turned([[0.2, 0.09], [0.31, 0.42], [0.2, 0.76]], 8), (i + k) % 2 ? UNDYED : MOSS, here);
    }
  });
}
/** The dyer's vats: tubs with the indigo in them, a pole across, and a wet length over it (about 260). */
function vats(b: TownBuilder, at: THREE.Matrix4): void {
  for (const s of [-1, 1]) {
    const here = within(at, s * 0.62, 0);
    tub(b, here);
    dyed(b, lid(0.42, 10, 0.44), INDIGO, here);
  }
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, s * 1.35, -0.25), 2.2);
    b.add(round(0.04, 0.055, 2.3, 5).translate(s * 1.35, 0, -0.25), WOOD(b), at, LINE);
  }
  b.add(bar([-1.55, 2.15, -0.25], [1.55, 2.15, -0.25], 0.08, 5), WOOD(b), at, LINE);
  for (const [i, dye] of [INDIGO, 0x6f8fc4, INDIGO].entries()) {
    const long = 1.35 + 0.14 * (i % 2);
    b.things.part('curtain', within(at, (i - 1) * 0.88, -0.25, 0, 2.15), 0.8, long, dye, 0);
    dyed(b, sheet(0.8, long, (i - 1) * 0.88, 2.17, -0.25), dye, at);
  }
}
/** Jars in a row, great ones and less great ones, three glazes (100 each). */
function jars(b: TownBuilder, at: THREE.Matrix4, highs: number[]): void {
  let x = -highs.reduce((sum, size) => sum + size * 0.36, 0);
  highs.forEach((size, i) => {
    x += size * 0.36;
    jar(b, within(at, x, 0.1 * (i % 2)), [PERSIMMON, 0x6b4a34, PERSIMMON, INDIGO][i % 4], size);
    x += size * 0.36;
  });
}
/** Bowls stacked by the dozen on a board between two blocks, for the kiln (about 230). */
function potBoard(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('bench', at, 2);
  for (const s of [-1, 1]) b.add(block(0.4, 0.4, 0.5, s * 0.8), WOOD(b), at, LINE);
  b.add(block(2.3, 0.08, 0.62, 0, 0.4), WOOD(b), at, LINE);
  for (let i = 0; i < 5; i++) {
    const here = within(at, (i - 2) * 0.44, 0, 0, 0.48);
    const high = 0.42 + 0.17 * ((i * 2) % 3);
    b.things.part('bucket', here);
    dyed(b, turned([[0.12, 0], [0.19, 0.12], [0.16, high * 0.5], [0.2, high * 0.6], [0.17, high]], 7), i % 2 ? 0x6b4a34 : PERSIMMON, here, LINE);
  }
}

// ---- As StreetGround.stand takes them.

const line = (half: number, r: number): number[][] => {
  const n = Math.max(1, Math.ceil((half * 2) / (r * 1.7)));
  return Array.from({ length: n + 1 }, (_, i) => [((i * 2) / n - 1) * half, 0, r]);
};
export const salt: Stood[] = [{ make: saltTray, weighs: 130, feet: line(0.65, 0.5) }];
export const bags = (rows: number[]): Stood[] => [{ make: (b, at) => saltBags(b, at, rows), weighs: 85 * rows.reduce((a, n) => a + n), feet: line(0.36 * rows[0] - 0.36, 0.4) }];
export const cakes = (wide = 2.6): Stood[] => [{ make: (b, at) => cakeRack(b, at, wide), weighs: 190 + 40 * wide, feet: line(wide / 2 - 0.4, 0.45) }];
export const hanks = (wide: number, from = 0): Stood[] => [{ make: (b, at) => silkRack(b, at, wide, from), weighs: 90 + 145 * wide, feet: line(wide / 2 - 0.1, 0.4) }];
export const trays = (many: number): Stood[] => [{ make: (b, at) => cocoons(b, at, many), weighs: 150 * many, feet: line(0.5 * many - 0.4, 0.45) }];
export const boxes = (rows: number[]): Stood[] => [{ make: (b, at) => boxesUp(b, at, rows), weighs: 60 * rows.reduce((a, n) => a + n), feet: line(0.43 * rows[0] - 0.43, 0.43) }];
export const bowls = (wide = 2.4): Stood[] => [{ make: (b, at) => bowlRack(b, at, wide), weighs: 430, feet: line(wide / 2 - 0.35, 0.4) }];
export const thread = (rows: number[]): Stood[] => [{ make: (b, at) => bobbins(b, at, rows), weighs: 130 * rows.reduce((a, n) => a + n), feet: line(0.42 * rows[0] - 0.42, 0.42) }];
export const dips: Stood[] = [{ make: vats, weighs: 300, feet: line(0.9, 0.45) }];
export const clay = (highs: number[]): Stood[] => [{ make: (b, at) => jars(b, at, highs), weighs: 105 * highs.length, feet: line(0.36 * highs.reduce((a, n) => a + n) - 0.4, 0.42) }];
export const pots: Stood[] = [{ make: potBoard, weighs: 260, feet: line(0.75, 0.4) }];

// ---- Over their streets, from eave to eave.

const cord = (b: TownBuilder, at: THREE.Matrix4, half: number, left: number, right: number, sag: number, pieces = 5): ((t: number) => [number, number]) => {
  const on = (t: number): [number, number] => [(2 * t - 1) * half, left + (right - left) * t - sag * 4 * t * (1 - t)];
  for (let i = 0; i < pieces; i++) slight(b, bar([...on(i / pieces), 0], [...on((i + 1) / pieces), 0], 0.045, 3), ROPE(b), at);
  return on;
};
/** Short lengths side by side, in these dyes: the same row, and the next one begins with the next dye. */
export const lengths = (dyes: number[], drop: number): Over => ({
  make: (b, at, half, left, right, k) => clothLine(b, at, half, left, right, Array.from({ length: 7 }, (_, i) => dyes[(i + k) % dyes.length]), drop),
  weighs: () => 90,
});
export const OVER_SALT = lengths([UNDYED], 0.95);
export const OVER_INK = lengths([BLACK, BLACK, INDIGO], 1.15);
export const OVER_THREAD = lengths([MOSS, UNDYED], 1.15);
export const OVER_INDIGO = lengths([INDIGO, 0x6f8fc4, INDIGO, 0xa9bfd6], 1.5);
/** Hanks of silk, seven on a line. */
export const OVER_SILK: Over = {
  make(b, at, half, left, right, k) {
    const on = cord(b, at, half, left, right, 0.25);
    const dyes = [PERSIMMON, RAW, INDIGO, UNDYED, MOSS];
    for (let i = 0; i < 8; i++) {
      const [x, y] = on((i + 0.7) / 8.4);
      const dye = dyes[(i + k * 2) % dyes.length];
      if (i % 2) b.things.part('curtain', within(at, x, 0, 0, y), 0.5, 1.2, dye, 0);
      hank(b, within(at, x, 0, 0, y), dye, i % 2 ? 1.15 : 1.4, 0.27);
    }
  },
  weighs: () => 460,
};
/** Trays hung up by a cord, black with a red face. */
export const OVER_LACQUER: Over = {
  make(b, at, half, left, right) {
    const on = cord(b, at, half, left, right, 0.25);
    for (let i = 0; i < 5; i++) {
      const [x, y] = on((i + 1) / 6);
      const here = within(at, x, 0, 0, y - 1.15);
      b.things.part('sign', here, MADDER);
      slight(b, bar([0, 0.8, 0], [0, 1.15, 0], 0.035, 3), ROPE(b), here);
      dyed(b, block(1.02, 0.82, 0.07), i % 2 ? MADDER : BLACK, here, LINE);
      dyed(b, block(0.8, 0.6, 0.1, 0, 0.11), i % 2 ? BLACK : MADDER, here);
      dyed(b, block(0.34, 0.07, 0.12, 0, 0.38), RAW, here);
    }
  },
  weighs: () => 270,
};
/** Lanterns twice as large as anywhere else, four on a line. */
export const OVER_LANTERNS: Over = {
  make(b, at, half, left, right) {
    const on = cord(b, at, half, left, right, 0.3);
    for (let i = 0; i < 4; i++) lampion(b, within(at, on((i + 1) / 5)[0], 0, 0, on((i + 1) / 5)[1]), i % 3 ? 2.4 : 1.8, LINE);
  },
  weighs: () => 560,
};
