import * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { bale, INDIGO, MADDER, MOSS, PERSIMMON, within } from '../../town/props';
import type { Stood } from '../dressStreetGround';
import { bar, block, BOLD, DARK, disc, dyed, lend, lid, LINE, PALE, ROPE, round, sheet, slight, STRAW, tiled, TIMBER, turned, WOOD } from '../dressStreetShapes';
import { clothLine, lampion, onCanes, UNDYED } from '../dressStreetThings';

/**
 * What only the harbour has: the goods by which its nine streets are told apart, and what stands under the willows of the
 * boulevard. Made as dressStreetThings.ts says: each is one large shape that is read in half a second, in the street's own two
 * colours, and what is written at each is about what it comes to with its ink.
 */

const IRON = (b: TownBuilder) => b.flat(0x4a4c55, 0.1, 0.05);

// ---- Rope Street.

/** One great coil of rope, lying flat, `r` across from its middle to its side (about 70). */
function coil(b: TownBuilder, at: THREE.Matrix4, r: number, high: number): void {
  b.add(turned([[r * 0.42, 0.06], [r * 0.86, 0], [r, high * 0.5], [r * 0.86, high], [r * 0.42, high * 0.86]], 9), STRAW(b), at, LINE);
  slight(b, lid(r * 0.46, 9, high * 0.5), DARK(b), at);
  for (const y of [0.34, 0.7]) slight(b, round(r * 1.0, r * 1.0, 0.035, 9, high * y), ROPE(b), at);
}
/** Coils of ship's rope piled like millstones: rows of so many, one on the other (about 90 each). */
function coils(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 1.22, 0, 0, k * 0.42);
      b.things.part('bale', here);
      coil(b, here, 0.6, 0.42);
    }
  });
}
/** The rope walk: three thick ropes laid out to dry over trestles taller than a man, `long` metres of them (about 330). */
function ropeWalk(b: TownBuilder, at: THREE.Matrix4, long: number): void {
  const high = 2.15;
  const many = 3;
  for (let i = 0; i < many; i++) {
    const x = (i / (many - 1) - 0.5) * (long - 0.7);
    b.things.part('post', within(at, x, 0), high);
    for (const s of [-1, 1]) b.add(bar([x, 0, s * 0.62], [x, high, s * 0.12], 0.1), TIMBER(b), at, LINE);
    b.add(block(0.12, 0.12, 1.5, x, high - 0.1, 0), TIMBER(b), at, LINE);
  }
  for (const z of [-0.5, 0, 0.5]) {
    b.things.part('fence', within(at, 0, z, 0, 1), long, 0.6, 0);
    const y = (t: number) => high + 0.12 - 0.42 * Math.abs(Math.sin(t * Math.PI * (many - 1)));
    const n = 6;
    for (let i = 0; i < n; i++) b.add(bar([(i / n - 0.5) * long, y(i / n), z], [((i + 1) / n - 0.5) * long, y((i + 1) / n), z], 0.2, 5, 0.2), STRAW(b), at, LINE);
    // (Its two ends hang to the ground.)
    for (const s of [-1, 1]) b.add(bar([(s * long) / 2, high + 0.1, z], [s * (long / 2 + 0.12), 0.35, z * 0.8], 0.17, 5, 0.14), STRAW(b), at);
  }
}

// ---- Sail Street.

/** A wet sail hung out on its yard between two poles, `wide` metres of it and higher than the eaves: in lengths of a dye and of undyed cloth (about 190). */
export function bigSail(b: TownBuilder, at: THREE.Matrix4, wide: number, dye: number): void {
  const high = 4.7;
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, (s * wide) / 2, 0), high);
    b.add(round(0.06, 0.09, high + 0.3, 5).translate((s * wide) / 2, 0, 0), WOOD(b), at, LINE);
  }
  b.add(bar([-wide / 2 - 0.35, high, 0], [wide / 2 + 0.35, high, 0], 0.11, 5), WOOD(b), at, LINE);
  const strips = Math.max(3, Math.round(wide / 0.8) | 1);
  const each = (wide - 0.2) / strips;
  for (let i = 0; i < strips; i++) {
    const x = (i - (strips - 1) / 2) * each;
    const colour = i % 2 ? dye : UNDYED;
    // (It bellies, and its foot is not quite level: it is heavy with water.)
    const low = 0.75 + 0.12 * Math.sin(i * 2.1);
    const mid = 2.7;
    const upper = sheet(each - 0.02, 1, 0, 0.5).scale(1, Math.hypot(high - mid, 0.3), 1).rotateX(-Math.atan2(0.3, high - mid));
    dyed(b, upper.translate(x, (high + mid) / 2, 0.15), colour, at);
    const lower = sheet(each - 0.02, 1, 0, 0.5).scale(1, Math.hypot(mid - low, 0.3), 1).rotateX(Math.atan2(0.3, mid - low));
    dyed(b, lower.translate(x, (mid + low) / 2, 0.15), colour, at);
    b.things.part('curtain', within(at, x, 0, 0, high), each, high - low, colour, i % 2);
  }
}

// ---- Anchor Street.

/** An iron anchor with four arms, as tall as a man, leaning back with its ring uppermost (about 150). */
function anchor(b: TownBuilder, at: THREE.Matrix4, high: number, lean: number): void {
  const here = at.clone().multiply(new THREE.Matrix4().makeRotationX(lean));
  b.things.part('firewood', here, 0.5, high);
  b.add(bar([0, 0.1, 0], [0, high, 0], 0.17, 5, 0.12), IRON(b), here, LINE);
  for (let k = 0; k < 4; k++) {
    const arm = here.clone().multiply(new THREE.Matrix4().makeRotationY((k * Math.PI) / 2 + Math.PI / 4));
    b.add(bar([0, 0.12, 0], [0.62, 0.3, 0], 0.17, 4), IRON(b), arm, LINE);
    b.add(bar([0.6, 0.26, 0], [0.86, 0.86, 0], 0.15, 4), IRON(b), arm, LINE);
  }
  slight(b, lend('anchor ring', () => new THREE.TorusGeometry(0.2, 0.05, 4, 9)).translate(0, high + 0.16, 0), IRON(b), here);
}
/** Anchors against a wall, and the coil of rope that goes with them. */
function anchors(b: TownBuilder, at: THREE.Matrix4, many: number): void {
  for (let i = 0; i < many; i++) anchor(b, within(at, (i - (many - 1) / 2) * 1.75, 0.12 * (i % 2), 0.3 * i, 0), 2.5 - 0.35 * (i % 2), -0.2);
}

// ---- Tea Ship Street.

/** Chests of tea, papered in two dyes and corded, piled up as they came off the ship (about 60 each). */
function teaChests(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 0.98, 0.05 * ((i + k) % 2), 0.06 * ((i + k) % 3) - 0.06, k * 0.76);
      b.things.part('crate', here, 0.9, 0.74, 0.8);
      dyed(b, block(0.92, 0.75, 0.82), (i + k) % 2 ? MADDER : MOSS, here, LINE);
      // (A pale blank label on its face, and a cord round it.)
      slight(b, sheet(0.46, 0.34, 0, 0.56, 0.42), PALE(b), here);
      slight(b, block(0.05, 0.79, 0.87, -0.33), ROPE(b), here);
      slight(b, block(0.05, 0.79, 0.87, 0.33), ROPE(b), here);
    }
  });
}

// ---- Net Street.

/** A fishing net hung out between two tall poles, `wide` metres of it: one sees through it, and its floats show where it ends (about 260). */
export function hungNet(b: TownBuilder, at: THREE.Matrix4, wide: number, dye: number): void {
  const high = 5;
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, (s * wide) / 2, 0), high);
    b.add(bar([(s * wide) / 2, 0, 0], [s * (wide / 2 + 0.12), high + 0.5, 0], 0.15, 5, 0.09), TIMBER(b), at, LINE);
  }
  b.things.part('curtain', within(at, 0, 0, 0, high), wide, 2.6, dye, 0);
  const across = Math.round(wide / 0.55);
  // (It hangs in one deep curve from pole to pole, and its foot in another.)
  const head = (t: number) => high - 0.75 * 4 * t * (1 - t);
  const foot = (t: number) => 1.5 - 0.55 * 4 * t * (1 - t);
  const on = (i: number, j: number) => {
    const t = i / across;
    return [(t - 0.5) * wide, head(t) + (foot(t) - head(t)) * (j / 5), 0.35 * Math.sin((j / 5) * Math.PI)];
  };
  const cord = b.cloth(dye);
  for (let j = 0; j <= 5; j++) for (let i = 0; i < across; i += 2) b.add(bar(on(i, j), on(Math.min(across, i + 2), j), j % 5 ? 0.045 : 0.09, 3), cord, at, 0, j % 5 === 0, false);
  for (let i = 0; i <= across; i++) for (const j of [0, 2.5]) b.add(bar(on(i, j), on(i, j + 2.5), 0.045, 3), cord, at, 0, i % 2 === 0, false);
  for (let i = 0; i <= across; i += 1) {
    const [x, y, z] = on(i, 5);
    dyed(b, lend('net float', () => new THREE.OctahedronGeometry(0.15)).translate(x, y - 0.05, z), UNDYED, at, LINE);
  }
}

// ---- Sake Street.

const CEDAR = 0x6b7a3c;
/** One such ball, hanging from its place. */
const cedar1 = () =>
  lend('great cedar ball', () => {
    const twigs = new THREE.IcosahedronGeometry(0.56, 1);
    twigs.setAttribute('normal', twigs.getAttribute('position').clone());
    twigs.normalizeNormals();
    return twigs.translate(0, -0.83, 0);
  });
/** What a brewer hangs out when the new sake is ready: a ball of cedar as large as a cask, on an arm from a tall post (about 90). */
function cedarSign(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('post', at, 3.6);
  b.add(block(0.18, 3.9, 0.18), TIMBER(b), at, LINE);
  b.add(block(0.14, 0.14, 1.5, 0, 3.55, 0.6), TIMBER(b), at, LINE);
  b.add(bar([0, 2.9, 0.05], [0, 3.55, 0.75], 0.09), TIMBER(b), at);
  // (Rounder than the ones that hang at doors, since a car goes by right under it, and of last winter's green.)
  slight(b, bar([0, 3.1, 1.1], [0, 3.55, 1.1], 0.05, 3), ROPE(b), at);
  b.things.part('lantern', within(at, 0, 1.1, 0, 3.1), 2, 0);
  b.add(cedar1().translate(0, 3.45, 1.1), b.flat(CEDAR, 0.12, 0.05), at, LINE);
  b.add(round(0.62, 0.1, 0.34, 6, 3.1).translate(0, 0, 1.1), STRAW(b), at, LINE);
}

// ---- Barrel Street.

/** Barrels on their sides with their ends to the street, in a pile with a chock at each end: rows of so many (about 90 each). */
export function barrelStack(b: TownBuilder, at: THREE.Matrix4, rows: number[], dye: number): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 0.92, 0, 0, 0.45 + k * 0.78);
      b.things.part('barrel', within(at, (i - (n - 1) / 2) * 0.92, 0, 0, k * 0.78), 1);
      b.add(tiled(turned([[0.36, -0.55], [0.46, -0.16], [0.46, 0.16], [0.36, 0.55]], 9), 3).rotateX(Math.PI / 2), b.planks(), here, LINE);
      for (const z of [-0.3, 0.3]) slight(b, turned([[0.445, z - 0.04], [0.445, z + 0.04]], 9).rotateX(Math.PI / 2), DARK(b), here);
      // (Every end is painted: that is what goes by like a row of drums.)
      const end = disc(0.36, 9).translate(0, 0, 0.552);
      if ((i + k) % 2) dyed(b, end, dye, here);
      else slight(b, end, PALE(b), here);
    }
  });
  const half = (rows[0] * 0.92) / 2;
  for (const s of [-1, 1]) b.add(block(0.2, 0.26, 0.9, s * (half + 0.06), 0, 0), TIMBER(b), at, LINE);
}

// ---- Crane Street.

/** A hoist at the street's edge: a mast with two stays, a long arm over the street, and a net of bales on its hook, higher than any car (about 330). */
export function hoist(b: TownBuilder, at: THREE.Matrix4, dye: number): void {
  const high = 6.6;
  b.things.part('post', at, high);
  b.things.part('post', within(at, 0, 1, 0, 3), 3);
  b.add(round(0.12, 0.19, high, 6), TIMBER(b), at, BOLD);
  for (const s of [-1, 1]) b.add(bar([s * 1.05, 0, -0.2], [0, 3.2, 0], 0.13), TIMBER(b), at, LINE);
  b.add(bar([0, 5.3, -0.7], [0, 7.3, 3.5], 0.2, 5, 0.14), TIMBER(b), at, BOLD);
  b.add(bar([0, high, 0], [0, 7.2, 3.3], 0.04, 3), ROPE(b), at);
  // The rope over its wheel and down to the windlass at its foot.
  slight(b, bar([0, 7.2, 3.35], [0, 5.9, 3.35], 0.05, 3), ROPE(b), at);
  slight(b, bar([0, 5.3, -0.6], [0, 1, 0.32], 0.04, 3), ROPE(b), at);
  b.add(lend('windlass', () => new THREE.CylinderGeometry(0.2, 0.2, 0.9, 7)).rotateZ(Math.PI / 2).translate(0, 1, 0.34), WOOD(b), at, LINE);
  for (const s of [-1, 1]) b.add(bar([s * 0.52, 0.55, 0.34], [s * 0.52, 1.45, 0.34], 0.07, 3), WOOD(b), at);
  // Three bales in a sling, a cloth of the street's dye round them.
  const load = within(at, 0, 3.35, 0.5, 4.45);
  for (const [x, y] of [[-0.3, 0], [0.3, 0], [0, 0.48]]) bale(b, within(load, x, 0, 0, y));
  dyed(b, block(1.32, 0.34, 0.5, 0, 0.12, 0), dye, load, LINE);
  for (const s of [-1, 1]) slight(b, bar([s * 0.66, 0.2, 0], [0, 1.5, 0], 0.04, 3), ROPE(b), load);
}

// ---- Pilot Street.

/** The pilots' poles: as tall as the eaves, in broad rings of a dye and white, a basket at the head of each by which a ship's depth is told (about 130 each). */
export function pilotPoles(b: TownBuilder, at: THREE.Matrix4, highs: number[], dye: number): void {
  highs.forEach((high, i) => {
    const here = within(at, (i - (highs.length - 1) / 2) * 1.05, 0.22 * (i % 2));
    b.things.part('post', here, high);
    const rings = Math.round(high / 0.72);
    for (let k = 0; k < rings; k++) dyed(b, round(0.13, 0.13, high / rings, 6, (k * high) / rings), k % 2 ? UNDYED : dye, here, LINE);
    b.add(turned([[0.12, 0], [0.38, 0.3], [0.38, 0.55], [0.1, 0.85]], 7, high), STRAW(b), here, LINE);
  });
}

// ---- Over the streets: what a street is known by, strung across it where it is read from a hundred metres off. Its foot is higher than any load.

const MIDDLE = 5.9;
const across = (b: TownBuilder, at: THREE.Matrix4, half: number) => b.add(bar([-half - 0.15, MIDDLE, 0], [half + 0.15, MIDDLE, 0], 0.13, 5), WOOD(b), at, LINE);

/** Hanks of new rope on a cane. */
function hanksOver(b: TownBuilder, at: THREE.Matrix4, half: number): void {
  across(b, at, half);
  const ring = () => lend('hank', () => new THREE.TorusGeometry(0.5, 0.15, 5, 9).scale(0.78, 1.1, 1).translate(0, -0.52, 0));
  for (let i = 0; i < 5; i++) {
    const here = within(at, (i - 2) * (half / 2.8), 0, 0.25 * ((i % 2) - 0.5), MIDDLE);
    b.things.part('bale', within(here, 0, 0, 0, -1));
    b.add(ring(), STRAW(b), here, LINE);
    dyed(b, block(0.2, 0.16, 0.4, 0, -1.12, 0), MOSS, here, LINE);
  }
}
/** A sail drawn up wet to its yard: lengths of a dye and of undyed cloth, gathered into a belly. */
function sailOver(b: TownBuilder, at: THREE.Matrix4, half: number): void {
  across(b, at, half);
  const n = 7;
  const each = (half * 1.72) / n;
  for (let i = 0; i < n; i++) {
    const here = within(at, (i - 3) * each, 0, 0, MIDDLE);
    const dye = i % 2 ? INDIGO : UNDYED;
    b.things.part('curtain', here, each, 1.5, dye, 0);
    const long = 1.05 + 0.12 * Math.sin(i * 2);
    dyed(b, sheet(each - 0.02, long, 0, 0).rotateX(-0.22), dye, here);
    dyed(b, turned([[0.02, -each / 2], [0.2, -each * 0.3], [0.2, each * 0.3], [0.02, each / 2]], 5).rotateZ(Math.PI / 2).translate(0, -long, 0.22), dye, here, LINE);
  }
}
/** An iron anchor for a sign, between two persimmon cloths. */
function anchorOver(b: TownBuilder, at: THREE.Matrix4, half: number): void {
  across(b, at, half);
  anchor(b, within(at, 0, 0, 0.6, MIDDLE - 1.75), 1.5, 0);
  for (const s of [-1, 1])
    for (const k of [0, 1]) {
      const here = within(at, s * (1.55 + k * 1.15), 0, 0, MIDDLE);
      b.things.part('curtain', here, 1.1, 1.2, PERSIMMON, 0);
      dyed(b, sheet(1.1, k ? 0.85 : 1.15, 0, 0), k ? UNDYED : PERSIMMON, here);
    }
}
/** Tea chests' papers, hung up to dry: short cloths of moss and madder. */
function papersOver(b: TownBuilder, at: THREE.Matrix4, half: number): void {
  clothLine(b, at, half, MIDDLE, MIDDLE, [MOSS, UNDYED, MADDER, UNDYED, MOSS, UNDYED, MADDER], 1.2, 0.25);
  b.things.part('curtain', within(at, 0, 0, 0, MIDDLE), half * 1.7, 1.2, MOSS, 0);
}
/** A net drawn up over the street to dry, with its floats along its foot. */
function netOver(b: TownBuilder, at: THREE.Matrix4, half: number): void {
  b.things.part('curtain', within(at, 0, 0, 0, MIDDLE), half * 1.8, 1.4, PERSIMMON, 0);
  const n = 12;
  const on = (i: number, j: number) => {
    const t = i / n;
    const dip = 4 * t * (1 - t);
    return [(t - 0.5) * 2 * half, MIDDLE - 0.35 * dip - (j / 3) * (0.35 + 0.95 * dip), 0.12 * j];
  };
  const cord = b.cloth(PERSIMMON);
  for (let j = 0; j <= 3; j++) for (let i = 0; i < n; i += 2) b.add(bar(on(i, j), on(i + 2, j), j % 3 ? 0.045 : 0.09, 3), cord, at, 0, false, false);
  for (let i = 1; i < n; i++) b.add(bar(on(i, 0), on(i, 3), 0.045, 3), cord, at, 0, false, false);
  for (let i = 1; i < n; i++) {
    const [x, y, z] = on(i, 3);
    dyed(b, lend('net float', () => new THREE.OctahedronGeometry(0.15)).translate(x, y - 0.05, z), i % 2 ? INDIGO : UNDYED, at, LINE);
  }
}
/** Balls of cedar on a cane, a lantern on either side of each. */
function cedarOver(b: TownBuilder, at: THREE.Matrix4, half: number): void {
  across(b, at, half);
  for (const x of [-0.5, 0.5]) {
    const here = within(at, x * half, 0, 0, MIDDLE);
    b.things.part('lantern', here, 2, 0);
    b.add(cedar1(), b.flat(CEDAR, 0.12, 0.05), here, LINE);
    b.add(round(0.62, 0.1, 0.34, 6, -0.42), STRAW(b), here, LINE);
  }
  for (const x of [-0.8, 0, 0.8]) lampion(b, within(at, x * half, 0, 0, MIDDLE), 2, LINE);
}

const OVER = { hanks: hanksOver, sail: sailOver, anchor: anchorOver, papers: papersOver, net: netOver, cedar: cedarOver };
export type Overhead = keyof typeof OVER;
/** One of them, on two canes `half` metres to either side of the street's middle: they give way, and all of it comes down. */
export const over = (what: Overhead, half: number): Stood[] => [{ make: (b, at) => onCanes(b, at, half, MIDDLE, () => OVER[what](b, at, half)), weighs: what === 'net' ? 420 : 520, itself: true, feet: [[-half, 0, 0.15], [half, 0, 0.15]] }];

// ---- On the walls: a cloth over the doors of every second storehouse, in its street's two colours.

/** How it hangs: one long cloth with a stripe along its foot; lengths side by side, now of the one dye and now of the other; or an awning, so far out over the door and never lower than a car with a load on it. */
export type Hung = 'band' | 'lengths' | 'awning';
/** Its place is at the foot of the wall, `top` below the cloth's head (40 to 110). */
export function wallCloth(b: TownBuilder, at: THREE.Matrix4, how: Hung, wide: number, top: number, dye: number, other: number): void {
  if (how === 'awning') {
    const [out, drop] = [1.05, 0.62];
    const strips = Math.round(wide / 0.8) | 1;
    const each = wide / strips;
    for (let i = 0; i < strips; i++) {
      const x = (i - (strips - 1) / 2) * each;
      dyed(b, sheet(each, Math.hypot(out, drop), 0, 0).rotateX(-Math.atan2(out, drop)).translate(x, top, 0.06), i % 2 ? other : dye, at);
      dyed(b, sheet(each - 0.03, 0.34, x, top - drop, out + 0.06), i % 2 ? other : dye, at);
    }
    b.add(bar([-wide / 2 - 0.12, top - drop, out + 0.06], [wide / 2 + 0.12, top - drop, out + 0.06], 0.07, 4), WOOD(b), at, LINE);
    for (const s of [-1, 1]) b.add(bar([(s * wide) / 2, top - drop, out + 0.04], [(s * wide) / 2, top - drop - 0.5, 0], 0.06, 3), WOOD(b), at);
    return;
  }
  b.add(bar([-wide / 2 - 0.2, top, 0.16], [wide / 2 + 0.2, top, 0.16], 0.09, 4), WOOD(b), at, LINE);
  if (how === 'band') {
    const parts = Math.round(wide / 1.9);
    const each = wide / parts;
    for (let i = 0; i < parts; i++) {
      const x = (i - (parts - 1) / 2) * each;
      dyed(b, sheet(each - 0.05, 0.82, x, top - 0.02, 0.17), dye, at);
      dyed(b, sheet(each - 0.05, 0.34, x, top - 0.84, 0.17), other, at);
    }
    return;
  }
  const many = Math.round(wide / 1.05) | 1;
  for (let i = 0; i < many; i++) dyed(b, sheet(wide / many - 0.07, i % 2 ? 1.55 : 1.8, (i - (many - 1) / 2) * (wide / many), top - 0.02, 0.17), i % 2 ? other : dye, at);
}

// ---- Under the willows.

/** A young willow in a great tub: a green shower taller than a house's door, which a car goes through like a curtain (about 900). */
export function tubWillow(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('tub', at);
  b.things.part('pine', within(at, 0, 0, 0, 0.6));
  b.things.part('pine', within(at, 0.3, 0.1, 1, 1.6));
  b.things.part('pine', within(at, -0.3, 0.1, 2, 2.4));
  b.add(tiled(round(0.78, 0.66, 0.72, 9), 4), b.planks(), at, LINE);
  slight(b, round(0.8, 0.79, 0.08, 9, 0.5), DARK(b), at);
  b.add(lid(0.75, 9, 0.64), DARK(b), at, 0, false);
  b.add(bar([0, 0.5, 0], [0.25, 2.3, 0.1], 0.3, 5, 0.22), TIMBER(b), at, LINE);
  b.add(bar([0.25, 2.25, 0.1], [-0.05, 4.2, 0], 0.22, 5, 0.1), TIMBER(b), at, LINE);
  // Its strands: each goes up out of the crown, over, and hangs to a point, some of them nearly to the tub.
  const strands = (name: string, many: number, out: number, top: number, from: number) =>
    lend(name, () => {
      const [pos, index]: [number[], number[]] = [[], []];
      for (let i = 0; i < many; i++) {
        const turn = ((i + from) / many) * Math.PI * 2;
        const long = 1.35 + 0.5 * Math.sin(i * 2.4 + from * 5);
        const far = out * (1 + 0.14 * Math.sin(i * 1.9));
        // [out from the middle, height, half its width]
        const rings = [[0.02, top, 0.2], [far * 0.6, top - 0.2, 0.46], [far, top - 0.9, 0.4], [far * 1.06, top - 2, 0.24], [far * 1.02, long, 0.02]];
        const first = pos.length / 3;
        for (const [r, y, w] of rings)
          for (const [a, b] of [[-w, 0], [0, 0.16], [w, 0], [0, -0.16]]) pos.push(Math.cos(turn) * (r + b) - Math.sin(turn) * a, y + (r < far * 0.7 ? b : 0), Math.sin(turn) * (r + b) + Math.cos(turn) * a);
        for (let k = 0; k + 1 < rings.length; k++)
          for (let q = 0; q < 4; q++) {
            const [a, b, c, d] = [first + k * 4 + q, first + k * 4 + ((q + 1) & 3), first + k * 4 + 4 + ((q + 1) & 3), first + k * 4 + 4 + q];
            index.push(a, b, c, a, c, d);
          }
      }
      const crown = new THREE.BufferGeometry();
      crown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      crown.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
      crown.setIndex(index);
      crown.computeVertexNormals();
      return crown;
    });
  const green = (tone: number) => b.leaves(tone, 0xb9a24a, 0.06);
  b.add(strands('willow', 13, 1.35, 4.75, 0), green(0x7d9a48), at);
  b.add(strands('willow over', 9, 0.92, 5.2, 0.5), green(0x93ad58), at);
}

/** A frame of lanterns, two rows of them under a little roof, for the evening walk under the willows: `wide` metres, higher than a car's lamps reach (about 90 a lantern). */
export function lanternFrame(b: TownBuilder, at: THREE.Matrix4, wide: number, dye: number): void {
  const high = 3.7;
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, (s * wide) / 2, 0), high);
    b.add(block(0.16, high, 0.16, (s * wide) / 2), TIMBER(b), at, LINE);
    b.add(block(0.16, 0.16, 1.1, (s * wide) / 2), TIMBER(b), at, LINE);
  }
  for (const y of [high - 0.35, high - 1.65]) b.add(block(wide, 0.1, 0.1, 0, y, 0), TIMBER(b), at, LINE);
  b.add(block(wide + 0.7, 0.1, 0.8, 0, high, 0), TIMBER(b), at, LINE);
  const many = Math.round(wide / 0.75);
  for (const y of [high - 0.35, high - 1.65]) for (let i = 0; i < many; i++) lampion(b, within(at, (i - (many - 1) / 2) * (wide / many), 0, 0, y), 1.7, 0);
  // A cloth along its foot, that hides who sits behind it.
  b.things.part('curtain', within(at, 0, 0, 0, 1.15), wide, 0.8, dye, 0);
  dyed(b, sheet(wide - 0.16, 0.85, 0, 1.15), dye, at);
}

// ---- As StreetGround.stand takes them.

const line = (from: number, to: number, r: number, step = r * 1.7): number[][] => {
  const n = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => [from + ((to - from) * i) / n, 0, r]);
};
export const ropes = (rows: number[]): Stood[] => [{ make: (b, at) => coils(b, at, rows), weighs: 95 * rows.reduce((a, n) => a + n), feet: line(-0.61 * rows[0] + 0.55, 0.61 * rows[0] - 0.55, 0.55) }];
export const ropeRack = (long: number): Stood[] => [{ make: (b, at) => ropeWalk(b, at, long), weighs: 420, feet: line(-long / 2 + 0.4, long / 2 - 0.4, 0.55) }];
export const sail = (wide: number, dye: number): Stood[] => [{ make: (b, at) => bigSail(b, at, wide, dye), weighs: 60 + 26 * wide, feet: line(-wide / 2 + 0.2, wide / 2 - 0.2, 0.3) }];
export const irons = (many: number): Stood[] => [{ make: (b, at) => anchors(b, at, many), weighs: 175 * many, feet: line(-0.87 * (many - 1), 0.87 * (many - 1), 0.62) }];
export const chests = (rows: number[]): Stood[] => [{ make: (b, at) => teaChests(b, at, rows), weighs: 62 * rows.reduce((a, n) => a + n), feet: line(-0.49 * rows[0] + 0.46, 0.49 * rows[0] - 0.46, 0.46) }];
export const net = (wide: number, dye: number): Stood[] => [{ make: (b, at) => hungNet(b, at, wide, dye), weighs: 130 + 60 * wide, feet: line(-wide / 2, wide / 2, 0.3) }];
export const cedar: Stood[] = [{ make: cedarSign, weighs: 100, feet: [[0, 0, 0.2]] }];
export const barrelsUp = (rows: number[], dye: number): Stood[] => [{ make: (b, at) => barrelStack(b, at, rows, dye), weighs: 96 * rows.reduce((a, n) => a + n), feet: line(-0.46 * rows[0] + 0.5, 0.46 * rows[0] - 0.5, 0.52) }];
export const crane = (dye: number): Stood[] => [{ make: (b, at) => hoist(b, at, dye), weighs: 420, feet: [[0, 0, 0.3], [-0.95, -0.15, 0.2], [0.95, -0.15, 0.2]] }];
export const poles = (highs: number[], dye = INDIGO): Stood[] => [{ make: (b, at) => pilotPoles(b, at, highs, dye), weighs: 175 * highs.length, feet: highs.map((_, i) => [(i - (highs.length - 1) / 2) * 1.05, 0.22 * (i % 2), 0.26]) }];
export const willow: Stood[] = [{ make: tubWillow, weighs: 1000, feet: [[0, 0, 0.8]] }];
export const lanterns = (wide: number, dye: number): Stood[] => [{ make: (b, at) => lanternFrame(b, at, wide, dye), weighs: 120 + 130 * Math.round(wide / 0.75), feet: line(-wide / 2 + 0.1, wide / 2 - 0.1, 0.4) }];
