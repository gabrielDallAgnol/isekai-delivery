import * as THREE from 'three';
import type { TownBuilder } from '../town/builder';
import { bale, barrel, bucket, cask, crate, DYES, INDIGO, MADDER, MOSS, PERSIMMON, within } from '../town/props';
import type { Thing } from '../town/things';
import { bar, block, BOLD, DARK, disc, dyed, heap, lend, lid, LINE, lit, PALE, ROPE, round, sheet, slight, STONE, STRAW, tiled, TIMBER, turned, WOOD } from './dressStreetShapes';

/**
 * What stands in the streets and squares, made in the manner of town/props.ts: each is a function that takes the
 * builder and a place (it stands on that place's ground, front toward +z), hands over its pieces, and says with
 * `b.things.part` what it is thrown by when it breaks. Whoever stands it says that it is one thing (districts/stretch.ts).
 *
 * Built for a car that comes at them at a hundred an hour: big plain shapes in a few strong colours that are read in
 * half a second, high enough to be seen over the car in front of the camera, and few triangles. What is written at
 * each is about what it comes to, its ink counted.
 */

/** A post that is a part by itself. */
function post(b: TownBuilder, at: THREE.Matrix4, x: number, z: number, high: number, thick = 0.09, ink = 0, paint = WOOD(b)): void {
  b.things.part('post', within(at, x, z), high);
  b.add(round(thick / 2, thick / 2, high, 5).translate(x, 0, z), paint, at, ink);
}

/** Oiled paper, a little browner than the plaster of a white wall: by day a lantern before one was a pale hole in it. */
const OILED = 0xe9c586;
const RIB = (b: TownBuilder) => b.flat(0x7a5a3c, 0);
/** A lantern of paper hanging from its place: a plainer one than town/props.ts has, for hanging by the dozen (132). */
export function lampion(b: TownBuilder, at: THREE.Matrix4, size = 1, ink = LINE): void {
  b.things.part('lantern', at, size, 0);
  const wide = 0.2 * size;
  const high = 0.5 * size;
  const foot = -0.08 - high;
  lit(b, turned([[wide * 0.55, 0], [wide, high * 0.26], [wide, high * 0.74], [wide * 0.55, high]], 6, foot), at, ink, OILED);
  // Three ribs of bamboo round it, a dark cap over it and a smaller one under it: that is what it is known by when it is not lit.
  for (const t of [0.26, 0.5, 0.74]) slight(b, round(wide * 1.02, wide * 1.02, 0.022 * size, 6, foot + high * t - 0.011 * size), RIB(b), at);
  slight(b, round(wide * 0.5, wide * 0.68, 0.1 * size, 6, -0.1), DARK(b), at);
  slight(b, round(wide * 0.62, wide * 0.5, 0.07 * size, 6, foot - 0.05 * size), DARK(b), at);
}

/** A rope that hangs between two points, in so many pieces; and the points it hangs through. */
function hung(b: TownBuilder, at: THREE.Matrix4, from: number[], to: number[], sag: number, pieces: number): (t: number) => number[] {
  const on = (t: number) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t];
  for (let i = 0; i < pieces; i++) slight(b, bar(on(i / pieces), on((i + 1) / pieces), 0.035, 3), ROPE(b), at);
  return on;
}

/** Lanterns on a rope across a street, from (-half, left) to (half, right): `count` of them (about 140 each). */
export function lanternLine(b: TownBuilder, at: THREE.Matrix4, half: number, left: number, right: number, count: number, sag = 0.4, size = 1.1): void {
  const on = hung(b, at, [-half, left, 0], [half, right, 0], sag, Math.min(6, count + 1));
  for (let i = 0; i < count; i++) {
    const [x, y] = on((i + 1) / (count + 1));
    lampion(b, within(at, x, 0, 0, y), size);
  }
}

/** Lengths of dyed cloth on a rope across a street, as the dyers hang them (about 30 each). */
export function clothLine(b: TownBuilder, at: THREE.Matrix4, half: number, left: number, right: number, dyes: number[], drop = 1.15, sag = 0.3): void {
  const on = hung(b, at, [-half, left, 0], [half, right, 0], sag, 5);
  const each = (half * 2 * 0.86) / dyes.length;
  dyes.forEach((dye, i) => {
    const [x, y] = on(0.07 + (0.86 * (i + 0.5)) / dyes.length);
    const long = drop * (i % 2 ? 0.86 : 1);
    dyed(b, sheet(each - 0.12, long, x, y - 0.01), dye, at);
    // (A pale band near the hem, on both faces: cloth of one colour is a hole in the picture.)
    for (const face of [1, -1]) slight(b, sheet(each - 0.12, 0.1, x, y - long * 0.76, face * 0.012).rotateY(face < 0 ? Math.PI : 0).translate(face < 0 ? 2 * x : 0, 0, 0), PALE(b), at);
  });
}

// ---- What the market is made of.

/** Cloth that was never dyed, for the white of a stripe. */
export const UNDYED = 0xf4ead2;

export type Wares = 'fruit' | 'fish' | 'cloth' | 'pots';

/** What lies on a stall's table, `y` high. */
function wares(b: TownBuilder, at: THREE.Matrix4, what: Wares, wide: number, y: number): void {
  const n = 4;
  for (let i = 0; i < n; i++) {
    const x = -wide / 2 + (i + 0.5) * (wide / n);
    const here = within(at, x, 0.12, 0, y);
    if (what === 'fruit') {
      b.add(round(0.27, 0.2, 0.13, 7), STRAW(b), here);
      dyed(b, heap(0.26, 0.24, 7, 0.1), [PERSIMMON, MOSS, MADDER, PERSIMMON][i], here, LINE);
    } else if (what === 'fish') {
      b.add(block(0.52, 0.1, 0.6), WOOD(b), here);
      for (const s of [-1, 0, 1]) dyed(b, lend('fish on ice', () => new THREE.OctahedronGeometry(0.1).scale(0.55, 0.5, 2.4)).translate(s * 0.15, 0.13, 0), i % 2 ? MADDER : INDIGO, here);
    } else if (what === 'cloth') {
      for (let k = 0; k < 3; k++) dyed(b, block(0.46, 0.13, 0.6 - 0.05 * k, 0, k * 0.135, 0), DYES[(i + k * 2 + (k === 2 ? 1 : 0)) % 4], here, k ? 0 : LINE);
    } else {
      dyed(b, turned([[0.1, 0], [0.2, 0.16], [0.12, 0.34], [0.14, 0.4]], 7), i % 2 ? INDIGO : PERSIMMON, here, LINE);
    }
  }
}

/** A market stall under a cloth roof striped in a dye and white, or in two dyes: 2.9 m wide, 1.9 m deep, its wares toward the front (about 530). */
export function stall(b: TownBuilder, at: THREE.Matrix4, what: Wares, dye: number, other = UNDYED): void {
  const wide = 2.9;
  const [front, back] = [2.2, 3.05];
  for (const s of [-1, 1]) {
    post(b, at, s * (wide / 2 - 0.08), 0.72, front);
    post(b, at, s * (wide / 2 - 0.08), -0.78, back - 0.02);
  }
  // The roof is stripes of both dyes, and its front edge hangs down in strips: `curtain` is what they are thrown as.
  const strips = 5;
  const each = (wide + 0.3) / strips;
  const deep = 2.05;
  const slope = Math.atan2(back - front, 1.5);
  for (let i = 0; i < strips; i++) {
    const x = -(wide + 0.3) / 2 + (i + 0.5) * each;
    const colour = i % 2 ? other : dye;
    const roof = block(each, 0.035, deep, 0, -0.0175).rotateX(slope).translate(x, (front + back) / 2 + 0.05, 0);
    dyed(b, roof, colour, at, BOLD);
    dyed(b, sheet(each - 0.03, 0.42, x, front - 0.06, 1.0), colour, at);
  }
  b.things.part('curtain', within(at, 0, 0.9, 0, front + 0.2), wide, 1.2, dye, 1);
  b.things.part('curtain', within(at, 0, -0.5, 0, back), wide, 1.0, other, 0);
  b.things.part('bench', within(at, 0, 0.2), 0);
  b.add(tiled(block(wide - 0.2, 0.62, 0.85, 0, 0.08, 0.2), 1.6, 0.6), b.planks(), at, LINE);
  wares(b, within(at, 0, 0.1), what, wide - 0.3, 0.7);
  if (what === 'pots') b.things.part('tray', within(at, 0, 0.2, 0, 0.7));
  if (what === 'fruit') b.things.part('bucket', within(at, 0.4, 0.2, 0, 0.7));
}

/** Woven baskets in a leaning pile, which burst every way (about 40 each). */
export function baskets(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  let y = 0;
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 0.68, k % 2 ? 0.08 : -0.04, i + k, y);
      b.things.part(k % 2 ? 'bucket' : 'bale', here);
      b.add(tiled(round(0.36, 0.25, 0.44, 7), 1, 0.3), STRAW(b), here, LINE);
      b.add(lid(0.34, 7, 0.38), k === rows.length - 1 ? DARK(b) : STRAW(b), here);
      slight(b, round(0.375, 0.37, 0.05, 7, 0.4), ROPE(b), here);
    }
    y += 0.42;
  });
}

/** Casks piled as a brewer shows them off: rows of so many, one on the other (about 160 each). */
export function caskWall(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) cask(b, within(at, (i - (n - 1) / 2) * 0.72, 0, i * 1.7 + k, k * 0.62));
  });
}

/** Rice bales piled crosswise, ends to the front (about 75 each). */
export function baleWall(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) bale(b, within(at, (i - (n - 1) / 2) * 0.585, 0, 0, k * 0.5));
  });
}

/**
 * What the parasols that dry in the street are dyed with. (Not red: with the pale ring of its paper a red one was a target in front
 * of every tenth house, and in winter, with snow on it, a red round on white.)
 */
const DRYING = [INDIGO, PERSIMMON, MOSS];
/** Oil paper parasols, set out open on the ground to dry: [x, z, turn] of each (about 90 each). */
export function umbrellas(b: TownBuilder, at: THREE.Matrix4, places: number[][]): void {
  // (By its place, for most of them lie there alone.)
  const first = Math.abs(Math.round(at.elements[12] + at.elements[14]));
  places.forEach(([x, z, turn], i) => {
    // (It lies on its rim and the end of its handle, so its canopy looks up at whoever comes.)
    const here = within(at, x, z, turn, 0.62).multiply(new THREE.Matrix4().makeRotationX(0.95));
    b.things.part('parasol', within(at, x, z, turn, -1.6));
    const colour = DRYING[(first + i) % DRYING.length];
    const reach = 0.95;
    dyed(b, heap(reach, 0.34, 10, -0.17), colour, here, LINE);
    slight(b, round(reach * 0.62, reach * 0.74, 0.044, 10, -0.075), PALE(b), here);
    slight(b, heap(0.1, 0.09, 6, 0.115), DARK(b), here);
    b.add(bar([0, 0.1, 0], [0, -0.85, 0], 0.045, 3), WOOD(b), here);
  });
}

/** Paper drying on boards, which lean against a rail in a row (about 60 a board). */
export function paperBoards(b: TownBuilder, at: THREE.Matrix4, count: number): void {
  const pitch = 1.02;
  const long = count * pitch;
  b.things.part('fence', at, long, 1.8, 2);
  for (let i = 0; i < count; i++) {
    const lean = within(at, (i - (count - 1) / 2) * pitch, 0.3, (i % 2 ? 0.05 : -0.04)).multiply(new THREE.Matrix4().makeRotationX(-0.27));
    b.add(block(0.92, 1.95, 0.05), WOOD(b), lean, LINE);
    for (const y of [1.02, 0.12]) slight(b, sheet(0.74, 0.8, 0, y + 0.8, 0.03), PALE(b), lean);
  }
  // (The rail is behind the boards by more than their thickness and the little each is turned: nearer, it came through the paper as black spikes.)
  for (const s of [-1, 1]) b.add(bar([s * (long / 2 - 0.1), 0, -0.75], [s * (long / 2 - 0.1), 1.75, -0.32], 0.08, 4), TIMBER(b), at);
  b.add(bar([-long / 2, 1.62, -0.27], [long / 2, 1.62, -0.27], 0.07), TIMBER(b), at);
}

/** Dyed cloth on a tall frame of bamboo, let down to dry in the wind of the street (about 150). */
export function clothFrame(b: TownBuilder, at: THREE.Matrix4, wide: number, dyes: number[]): void {
  const high = 2.9;
  for (const s of [-1, 1]) {
    post(b, at, s * (wide / 2), 0, high + 0.25, 0.085, LINE);
    b.add(bar([s * (wide / 2), 1.1, 0], [s * (wide / 2), 0, 0.62], 0.05, 3), WOOD(b), at);
  }
  for (const y of [high, 0.42]) b.add(bar([-wide / 2 - 0.25, y, 0.02], [wide / 2 + 0.25, y, 0.02], 0.06, 3), WOOD(b), at);
  const each = wide / dyes.length;
  dyes.forEach((dye, i) => {
    const x = -wide / 2 + (i + 0.5) * each;
    dyed(b, sheet(each - 0.1, 2.36, x, high - 0.02), dye, at);
    for (const face of [1, -1]) for (const y of [2.4, 0.95]) slight(b, sheet(each - 0.1, 0.12, 0, 0.06).rotateY(face < 0 ? Math.PI : 0).translate(x, y, face * 0.014), PALE(b), at);
    b.things.part('curtain', within(at, x, 0, 0, high), each, 2.3, dye, i % 2);
  });
}

/** Fish drying in rows on two poles between two trestles (about 320). */
export function fishRack(b: TownBuilder, at: THREE.Matrix4, wide = 3): void {
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, s * (wide / 2), 0), 1.9);
    for (const lean of [-1, 1]) b.add(bar([s * (wide / 2), 0, lean * 0.55], [s * (wide / 2), 1.9, -lean * 0.08], 0.075, 3), TIMBER(b), at);
  }
  b.things.part('firewood', within(at, 0, -0.2, 0, 0.6), wide * 0.8, 0.8);
  for (const [y, z] of [[1.72, 0], [1.0, 0.24]]) {
    b.add(bar([-wide / 2 - 0.2, y, z], [wide / 2 + 0.2, y, z], 0.055, 3), WOOD(b), at);
    const n = Math.round(wide / 0.34);
    for (let i = 0; i < n; i++) {
      const fish = lend('fish on a rack', () => new THREE.OctahedronGeometry(0.13).scale(0.85, 2.6, 0.4)).translate(-wide / 2 + (i + 0.5) * (wide / n), y - 0.34, z + 0.02);
      if (i % 3) b.add(fish, PALE(b), at, LINE);
      else dyed(b, fish, PERSIMMON, at, LINE);
    }
  }
}

/** The street's own stand against fire: buckets in a pyramid on a rack, a ladder along it, and a barrel (about 420). */
export function firePoint(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('ladder', within(at, -0.2, -0.5), 3);
  b.things.part('pails', within(at, -0.3, 0));
  b.things.part('pails', within(at, 0.4, 0));
  for (const s of [-1, 1]) b.add(block(0.1, 2.1, 0.1, s * 0.95 - 0.35, 0, -0.18), TIMBER(b), at, LINE);
  b.add(block(2.3, 0.05, 0.62, -0.35, 2.1, -0.1), TIMBER(b), at, LINE);
  b.add(block(1.9, 0.06, 0.42, -0.35, 0.5, 0), WOOD(b), at, LINE);
  // The ladder hangs on the posts, its rungs up and down.
  for (const y of [1.45, 1.85]) b.add(block(2.9, 0.06, 0.06, -0.35, y, -0.08), WOOD(b), at);
  for (let k = 0; k < 7; k++) b.add(block(0.045, 0.36, 0.04, -1.6 + k * 0.42, 1.48, -0.08), WOOD(b), at);
  [[-0.62, 0], [-0.2, 0], [0.2, 0], [-0.41, 1], [0, 1]].forEach(([x, up]) => {
    const here = within(at, x - 0.3, 0.02, 0, 0.56 + up * 0.3);
    b.add(round(0.17, 0.14, 0.3, 7), b.planks(), here, LINE);
    slight(b, lid(0.15, 7, 0.26), DARK(b), here);
  });
  barrel(b, within(at, 1.05, 0.1), false);
}

/** Roof tiles for a roof that is being mended: open crates of them, and a pile on the ground (about 260). */
export function tilePile(b: TownBuilder, at: THREE.Matrix4): void {
  for (const [x, z, turn, y] of [[-0.6, 0, 0.08, 0], [0.45, 0.05, -0.12, 0], [-0.1, 0, 0.2, 0.56]]) {
    const here = within(at, x, z, turn, y);
    b.things.part('crate', here, 0.9, 0.5, 0.7);
    b.add(tiled(block(0.94, 0.3, 0.74), 1, 0.4), b.planks(), here, LINE);
    for (let k = 0; k < 6; k++) b.add(block(0.07, 0.5, 0.62, -0.36 + k * 0.145, 0.04, 0), STONE(b), here);
  }
}

/** Long timber for a carpenter, on two blocks: round trunks with pale ends (about 60 each). */
export function lumber(b: TownBuilder, at: THREE.Matrix4, rows: number[], long = 3.6): void {
  b.things.part('firewood', at, long, rows.length * 0.36, long);
  b.things.part('firewood', within(at, 0, -0.4), long, rows.length * 0.36, long);
  for (const s of [-1, 1]) b.add(block(0.16, 0.14, 1.2, s * long * 0.32, 0, 0), TIMBER(b), at);
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const [y, z] = [0.33 + k * 0.33, (i - (n - 1) / 2) * 0.39];
      b.add(round(0.19, 0.2, long, 7, -long / 2).rotateZ(Math.PI / 2).translate(0, y, z), WOOD(b), at, LINE);
      for (const s of [-1, 1]) slight(b, disc(0.19, 7).rotateY((s * Math.PI) / 2).translate((s * long) / 2, y, z), PALE(b), at);
    }
  });
}

/** A lantern of the street on its own post, under a little roof: lit in the evening (about 130). */
export function lampPost(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('post', at, 2.3);
  b.things.part('lantern', within(at, 0, 0, 0, 2.7), 1, 0);
  b.add(block(0.13, 2.2, 0.13), TIMBER(b), at, LINE);
  lit(b, round(0.17, 0.13, 0.42, 4, 2.2).rotateY(Math.PI / 4), at, LINE);
  b.add(lend('lamp roof', () => new THREE.ConeGeometry(0.36, 0.2, 4).rotateY(Math.PI / 4).translate(0, 2.72, 0)), TIMBER(b), at, LINE);
}

/** A long banner on a pole, its cloth toward +x, a white band near its head and its foot: seen from the other end of a street (46). */
export function flag(b: TownBuilder, at: THREE.Matrix4, dye: number, band: number, high = 5.2): void {
  // (A tall red cloth with white on it is the sign of a short cut, and from a moving car a persimmon one is red enough: neither has any white.)
  const warm = dye === MADDER || dye === PERSIMMON;
  const hem = warm ? INDIGO : UNDYED;
  if (warm && band === UNDYED) band = INDIGO;
  b.things.part('banner', at, dye, band, 1);
  const wide = high * 0.15;
  const long = high * 0.6;
  const top = high - 0.22;
  const x = 0.08 + wide / 2;
  b.add(round(0.035, 0.06, high, 5), WOOD(b), at, LINE);
  b.add(block(wide + 0.16, 0.045, 0.045, x, top, 0), WOOD(b), at);
  dyed(b, sheet(wide, long, x, top - 0.02), dye, at);
  for (const [y, colour] of [[top - long * 0.13, band], [top - long * 0.88, hem]])
    for (const face of [1, -1]) dyed(b, sheet(wide, long * 0.09, 0, long * 0.045).rotateY(face < 0 ? Math.PI : 0).translate(x, y, face * 0.014), colour, at);
}
/** Such banners in a row, `step` apart: each is a thing of its own. */
export function banners(b: TownBuilder, at: THREE.Matrix4, dye: number, band: number, count: number, step: number, high = 5.2): void {
  for (let i = 0; i < count; i++) {
    const here = within(at, (i - (count - 1) / 2) * step, 0);
    b.things.one(() => flag(b, here, dye, band, high), { at: here, radius: 0.12, slight: true });
  }
}

/** Slabs over the water that runs along the street's edge, where a door or a cart has to cross it (12 each). */
export function slabs(b: TownBuilder, at: THREE.Matrix4, half: number, places: Array<[along: number, side: number]>): void {
  places.forEach(([x, side], i) => b.add(block(1.5, 0.05, 0.85, x, 0, side * half, 0), i % 3 ? STONE(b) : WOOD(b), at, 0, false, true));
}

// ---- Things that hold other things up, and bring them down.

/**
 * A line of lanterns on two tall poles, for where no house is near enough to hang it from. The poles hold it: when a car
 * takes one, all of it comes down (about 140 a lantern).
 */
export function lanternPoles(b: TownBuilder, at: THREE.Matrix4, half: number, high: number, count: number, solid: Array<{ x: number; z: number; radius: number }>, sag = 0.7): void {
  const line = b.things.one(() => lanternLine(b, at, half, high - 0.1, high - 0.1, count, sag, 1.35), { at, radius: 0, low: high - sag - 0.9 });
  for (const s of [-1, 1]) pole(b, within(at, s * half, 0), high, line, solid);
}
/** Whatever hangs across a street whose eaves are too low for it, on two canes tied to the fronts: they are slight, and go down with it (about 60 more). */
export function onCanes(b: TownBuilder, at: THREE.Matrix4, half: number, high: number, hang: () => void): void {
  const line = b.things.one(hang, { at, radius: 0, low: 3.4 });
  for (const s of [-1, 1]) {
    const here = within(at, s * half, 0);
    b.things.one(
      () => {
        b.things.part('post', here, high);
        b.add(round(0.035, 0.055, high + 0.5, 5), WOOD(b), here, LINE);
      },
      { at: here, radius: 0.12, slight: true, of: line, holds: true }
    );
  }
}
function pole(b: TownBuilder, at: THREE.Matrix4, high: number, of: Thing | null, solid: Array<{ x: number; z: number; radius: number }>): void {
  b.things.one(
    () => {
      b.things.part('post', at, high);
      b.add(round(0.06, 0.1, high + 0.25, 6), TIMBER(b), at, LINE);
      b.add(block(0.4, 0.3, 0.4), STONE(b), at, LINE);
      solid.push({ x: at.elements[12], z: at.elements[14], radius: 0.22 });
    },
    { at, radius: 0.22, claims: solid, of, holds: true }
  );
}

/**
 * A scaffold of bamboo against the wall behind its place, `wide` metres long and two floors high, with boards, buckets
 * and a crate of tiles on it. Its outer poles hold it up: half of them gone, all of it comes down (about 900).
 */
export function scaffold(b: TownBuilder, at: THREE.Matrix4, wide: number, solid: Array<{ x: number; z: number; radius: number }>): void {
  const out = 1.35;
  const high = 5.4;
  const bays = Math.max(2, Math.round(wide / 2.4));
  const each = wide / bays;
  const top = b.things.one(
    () => {
      for (const y of [2.35, 4.35]) {
        for (const z of [0.25, out]) b.add(bar([-wide / 2 - 0.35, y - 0.06, z], [wide / 2 + 0.35, y - 0.06, z], 0.08, 5), WOOD(b), at);
        for (let i = 0; i < bays; i++) {
          // (Here and there a board is missing.)
          if (y > 4 && i === 1) continue;
          const x = -wide / 2 + (i + 0.5) * each;
          b.things.part('bench', within(at, x, 0.8, 0, y - 0.4), 0);
          b.add(tiled(block(each - 0.06, 0.05, 1.0, x, y, 0.8), 1.4, 0.5), b.planks(), at, LINE);
        }
      }
      for (let i = 0; i <= bays; i++) b.add(round(0.04, 0.045, high, 5).translate(-wide / 2 + i * each, 0, 0.25), WOOD(b), at);
      b.add(bar([-wide / 2, 0.1, out + 0.05], [-wide / 2 + each * 2, 4.4, out + 0.05], 0.06, 3), WOOD(b), at);
      b.add(bar([wide / 2, 0.1, out + 0.05], [wide / 2 - each, 2.4, out + 0.05], 0.06, 3), WOOD(b), at);
      // A sheet hung out against the dust, what the men left up there, and the ladder.
      b.things.part('curtain', within(at, wide / 2 - each / 2, out, 0, 4.3), each, 1.8, INDIGO, 1);
      dyed(b, sheet(each - 0.1, 1.85, wide / 2 - each / 2, 4.32, out + 0.03), INDIGO, at);
      crate(b, within(at, -wide / 2 + each * 0.6, 0.75, 0.1, 2.4), 0.8, 0.45, 0.6);
      bucket(b, within(at, 0.3, 0.9, 0.4, 2.4));
      bucket(b, within(at, wide / 2 - 0.5, 0.8, 0.4, 4.4));
      for (const s of [-1, 1]) b.add(bar([wide / 2 - each * 0.5 + s * 0.2, 0, out + 0.5], [wide / 2 - each * 0.5 + s * 0.2, 2.9, out - 0.1], 0.05, 3), WOOD(b), at);
      for (let k = 1; k < 7; k++) b.add(block(0.4, 0.045, 0.045, wide / 2 - each * 0.5, k * 0.38, out + 0.5 - k * 0.078), WOOD(b), at);
    },
    { at, radius: 0, low: 2 }
  );
  for (let i = 0; i <= bays; i++) {
    const here = within(at, -wide / 2 + i * each, out);
    b.things.one(
      () => {
        b.things.part('post', here, high);
        b.add(round(0.045, 0.055, high, 6), WOOD(b), here, LINE);
        solid.push({ x: here.elements[12], z: here.elements[14], radius: 0.25 });
      },
      { at: here, radius: 0.25, claims: solid, of: top, holds: true }
    );
  }
}

// ---- Stone and wood that a square stands round.

/** The well: a ring of stone, dark water, a boarded roof on two posts, a pulley and its bucket. It does not break (about 420). */
export function roofedWell(b: TownBuilder, at: THREE.Matrix4): void {
  b.add(turned([[1.02, 0], [1.0, 0.7], [0.74, 0.7], [0.74, 0.3]], 9), STONE(b), at, LINE);
  slight(b, round(1.025, 1.03, 0.03, 9, 0.34), DARK(b), at);
  slight(b, lid(0.75, 9, 0.34), DARK(b), at);
  b.add(block(3.3, 0.06, 3.3, 0, -0.01, 0), STONE(b), at, 0, false);
  for (const s of [-1, 1]) b.add(block(0.17, 2.5, 0.17, s * 1.25), TIMBER(b), at, BOLD);
  b.add(block(2.8, 0.15, 0.15, 0, 2.2, 0), TIMBER(b), at);
  gable(b, at, 3.5, 2.4, 2.45, 0.75);
  b.add(lend('pulley', () => new THREE.CylinderGeometry(0.15, 0.15, 0.07, 8)).rotateX(Math.PI / 2).translate(0, 1.95, 0), WOOD(b), at, LINE);
  slight(b, bar([0.15, 1.95, 0], [0.15, 0.4, 0], 0.025, 3), ROPE(b), at);
  slight(b, bar([-0.15, 1.95, 0], [-0.84, 1.07, 0.1], 0.025, 3), ROPE(b), at);
  const pail = within(at, -0.86, 0.1, 0.5, 0.7);
  b.add(round(0.17, 0.14, 0.28, 8), b.planks(), pail, LINE);
}

/** A small roof of boards with a dark ridge, its ridge along x (about 90). */
export function gable(b: TownBuilder, at: THREE.Matrix4, long: number, deep: number, eave: number, rise: number): void {
  const half = deep / 2;
  const slope = Math.hypot(half, rise);
  for (const s of [-1, 1]) {
    const side = tiled(block(long, 0.07, slope + 0.05, 0, -0.035), long / 1.8, 1);
    side.rotateX(s * Math.atan2(rise, half)).translate(0, eave + rise / 2, (s * half) / 2);
    b.add(side, b.planks(), at, BOLD);
  }
  b.add(block(long + 0.12, 0.14, 0.24, 0, eave + rise - 0.02, 0), TIMBER(b), at, LINE);
}

/** The board of notices, on its bank of stone: blank wood under a roof (about 260). Post and board break. */
export function notices(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('fence', within(at, 0, 0, 0, 0.9), 2.5, 1.1, 2);
  b.things.part('sign', within(at, 0, 0.1, 0, 1.6), DYES[0]);
  for (const s of [-1, 1]) b.things.part('post', within(at, s * 1.3, 0, 0, 0.22), 2.5);
  b.add(block(3.4, 0.22, 1.3), STONE(b), at, LINE);
  for (const s of [-1, 1]) b.add(block(0.16, 2.5, 0.16, s * 1.3, 0.22, 0), TIMBER(b), at, LINE);
  b.add(tiled(block(2.44, 1.2, 0.06, 0, 1.2, 0), 1.4), b.planks(), at, LINE);
  for (const [x, tall, wide] of [[-0.86, 0.62, 0.42], [-0.3, 0.8, 0.5], [0.3, 0.56, 0.44], [0.85, 0.72, 0.4]]) b.add(block(wide, tall, 0.03, x, 2.3 - tall, 0.045), PALE(b), at);
  // (A small square seal in the corner of the longest: a round one in the middle of it would be a flag.)
  slight(b, sheet(0.11, 0.11, -0.15, 1.68, 0.062), b.cloth(MADDER), at);
  gable(b, at, 3.5, 1.4, 2.6, 0.42);
}
