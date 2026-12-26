import * as THREE from 'three';
import type { TownBuilder } from '../town/builder';
import { DYES, MADDER, MOSS, PERSIMMON, within } from '../town/props';
import type { Thing } from '../town/things';
import { bar, block, BOLD, DARK, disc, dyed, heap, lend, lid, LINE, PALE, ROPE, round, sheet, slight, STRAW, tiled, TIMBER, turned, WOOD } from './dressStreetShapes';

/**
 * What stands at the doors of the valley's houses and hangs from them, besides what town/props.ts makes: in the same
 * manner, each a function that takes the builder and a place (on the ground, front toward +z, the wall behind it), and
 * says what it is thrown by when it breaks. Behind each is about what it comes to in triangles, its ink counted.
 */

/** The plain shapes a sign carries: a round, a ring, a square on its corner, a three-cornered leaf, a fan, a half round. (Two level bars were one of them once, and are a written two.) */
export type Shape = 'disc' | 'ring' | 'diamond' | 'leaf' | 'fan' | 'half';
const SHAPES: Shape[] = ['disc', 'ring', 'diamond', 'leaf', 'fan', 'half'];
export const shapeOf = (t: number): Shape => SHAPES[Math.min(5, Math.floor(t * 6))];
const mark = (shape: Shape, r: number) => lend(`mark ${shape} ${r}`, () => markOf(shape, r));
function markOf(shape: Shape, r: number): THREE.BufferGeometry {
  if (shape === 'disc') return new THREE.CircleGeometry(r, 10);
  if (shape === 'ring') return new THREE.RingGeometry(r * 0.58, r, 10, 1);
  if (shape === 'diamond') return new THREE.CircleGeometry(r * 1.1, 4);
  if (shape === 'leaf') return new THREE.CircleGeometry(r * 1.15, 3, Math.PI / 2);
  if (shape === 'fan') return new THREE.CircleGeometry(r * 1.5, 5, Math.PI / 4, Math.PI / 2).translate(0, -r * 0.8, 0);
  return new THREE.CircleGeometry(r * 1.2, 6, 0, Math.PI).translate(0, -r * 0.5, 0);
}

/** A shop's sign that stands out from the wall, across the street's own way, so that whoever drives down it sees its face (90). `at`: where its arm leaves the wall. */
export function sideSign(b: TownBuilder, at: THREE.Matrix4, dye: number, shape: Shape, coloured: boolean): void {
  const here = within(at, 0, 0.52, Math.PI / 2, -0.98);
  b.things.part('sign', here, dye);
  slight(b, block(0.06, 0.06, 0.92, 0, 0, 0.44), TIMBER(b), at);
  const board = block(0.62, 0.84, 0.06, 0, 0.08, 0);
  if (coloured) dyed(b, board, dye, here, LINE);
  else b.add(board, PALE(b), here, LINE);
  b.add(block(0.78, 0.06, 0.2, 0, 0.92, 0), TIMBER(b), here);
  for (const turn of [0, Math.PI]) {
    const face = within(here, 0, 0, turn);
    const paint = (geo: THREE.BufferGeometry) => slight(b, geo, coloured ? PALE(b) : b.cloth(dye), face);
    paint(mark(shape, 0.21).translate(0, 0.5, 0.034));
  }
}

/** The ball of cedar twigs a brewer hangs out when the new sake is ready (50). */
export function cedarBall(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('lantern', at, 1, 0);
  slight(b, bar([0, -0.3, 0], [0, 0, 0], 0.03, 3), ROPE(b), at);
  const ball = lend('cedar ball', () => {
    const twigs = new THREE.IcosahedronGeometry(0.32, 0);
    twigs.setAttribute('normal', twigs.getAttribute('position').clone());
    twigs.normalizeNormals();
    return twigs.translate(0, -0.56, 0);
  });
  dyed(b, ball, MOSS, at, LINE);
}

/** Glazed clay, or a tight roll of cloth, in the colour of a dye: seen from outside only, where cloth is seen from both sides. */
const glazed = (b: TownBuilder, dye: number) => b.flat(new THREE.Color(dye).lerp(new THREE.Color(0xb7a48c), 0.24).getHex(), 0.1, 0.08);

/** What lies on a shop's counter. */
export type Goods = 'cloth' | 'pots' | 'fruit' | 'boxes' | 'fans';

/** A shop's counter let down before its open front, and its goods on it (about 150). */
export function counter(b: TownBuilder, at: THREE.Matrix4, wide: number, goods: Goods, roll: () => number): void {
  b.things.part('crate', within(at, -wide / 4, 0.32), wide / 2, 0.44, 0.42);
  b.things.part('crate', within(at, wide / 4, 0.32), wide / 2, 0.44, 0.42);
  b.add(block(wide, 0.06, 0.5, 0, 0.4, 0.31), b.planks(), at, LINE);
  for (const s of [-1, 1]) b.add(block(0.07, 0.4, 0.4, s * (wide / 2 - 0.12), 0, 0.31), TIMBER(b), at);
  const n = goods === 'boxes' || goods === 'cloth' ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const x = -wide / 2 + ((i + 0.5) * wide) / n;
    const here = within(at, x, 0.31, 0, 0.46);
    const dye = DYES[Math.floor(roll() * 4)];
    if (goods === 'cloth') {
      // Rolls of cloth in a pile, their ends to the street.
      for (const [dx, up, k] of [[-0.085, 0, 0], [0.085, 0, 1], [0, 0.145, 2]]) {
        const of = DYES[(DYES.indexOf(dye) + k) % 4];
        b.add(round(0.083, 0.083, 0.44, 6, -0.22).rotateX(Math.PI / 2).translate(dx, 0.083 + up, 0), glazed(b, of), here);
        slight(b, disc(0.083, 6).translate(dx, 0.083 + up, 0.22), k === 1 ? b.cloth(of) : PALE(b), here);
      }
    } else if (goods === 'pots') b.add(turned([[0.09, 0], [0.17, 0.14], [0.1, 0.28], [0.12, 0.33]], 7), glazed(b, dye), here, LINE);
    else if (goods === 'fruit') {
      b.add(round(0.22, 0.17, 0.13, 7), STRAW(b), here);
      dyed(b, heap(0.21, 0.2, 7, 0.09), [PERSIMMON, MOSS, MADDER][i], here, LINE);
    } else if (goods === 'fans') {
      // Open fans stood up on the board.
      dyed(b, lend('fan', () => new THREE.CircleGeometry(0.34, 6, Math.PI * 0.12, Math.PI * 0.76).rotateX(-0.25)), DYES[i % 4], here);
      slight(b, lend('fan band', () => new THREE.RingGeometry(0.2, 0.25, 6, 1, Math.PI * 0.12, Math.PI * 0.76).rotateX(-0.25).translate(0, 0, 0.012)), PALE(b), here);
    } else {
      const high = 0.14 + 0.2 * roll();
      const box = block(0.26, high, 0.28);
      if (i % 2) dyed(b, box, dye, here, LINE);
      else b.add(box, PALE(b), here, LINE);
    }
  }
}

/** A tall jar of glazed clay with a lid of wood (100). */
export function jar(b: TownBuilder, at: THREE.Matrix4, dye: number, size = 1): void {
  b.things.part('tub', at);
  const s = size;
  b.add(turned([[0.17 * s, 0], [0.32 * s, 0.34 * s], [0.27 * s, 0.6 * s], [0.18 * s, 0.7 * s]], 8), glazed(b, dye), at, LINE);
  slight(b, lid(0.2 * s, 8, 0.71 * s), PALE(b), at);
}

/** Tubs as their maker shows them: a row, and on it a shorter one, all bottom up (55 each). */
export function tubStack(b: TownBuilder, at: THREE.Matrix4, rows: number[]): void {
  let y = 0;
  rows.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const here = within(at, (i - (n - 1) / 2) * 0.8, 0, i + k, y);
      b.things.part('tub', here);
      b.add(tiled(round(0.34, 0.38, 0.38, 9), 3), b.planks(), here, LINE);
      b.add(lid(0.34, 9, 0.38), b.planks(), here);
      slight(b, round(0.36, 0.366, 0.05, 9, 0.24), DARK(b), here);
    }
    y += 0.39;
  });
}

/** Long poles leaning on the wall behind `at`: a carpenter's laths, or bamboo (14 each). */
export function poles(b: TownBuilder, at: THREE.Matrix4, count: number, long: number, bamboo: boolean, roll: () => number): void {
  b.things.part('ladder', at, long);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.13;
    const tall = long * (0.86 + 0.14 * roll());
    const pole = bar([x, 0, 0.62 + 0.1 * roll()], [x + (roll() - 0.5) * 0.3, tall, 0.09], bamboo ? 0.07 : 0.09, bamboo ? 5 : 4);
    if (bamboo) dyed(b, pole, i % 3 ? MOSS : PERSIMMON, at);
    else b.add(pole, i % 3 ? WOOD(b) : PALE(b), at);
  }
  slight(b, block(count * 0.13 + 0.1, 0.05, 0.12, 0, long * 0.42, 0.36), ROPE(b), at);
}

/** Two trestles with a plank across them, half sawn, and shavings under it (110). */
export function sawhorse(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('bench', at, 0);
  for (const s of [-1, 1]) {
    b.add(block(0.09, 0.09, 0.62, s * 0.55, 0.5, 0), TIMBER(b), at);
    for (const lean of [-1, 1]) b.add(bar([s * 0.55, 0, lean * 0.28], [s * 0.55, 0.52, lean * 0.08], 0.06, 3), TIMBER(b), at);
  }
  b.add(block(2.1, 0.07, 0.3, 0.1, 0.59, 0), PALE(b), at, LINE);
  b.add(heap(0.34, 0.1, 7), PALE(b), at);
}

/** Lengths of dyed cloth hung from a pole under the eave to dry (12 each and the pole). `at` is the middle of the pole. */
export function longCloths(b: TownBuilder, at: THREE.Matrix4, wide: number, drop: number, dyes: number[]): void {
  const each = wide / dyes.length;
  b.add(bar([-wide / 2 - 0.15, 0, 0], [wide / 2 + 0.15, 0, 0], 0.05, 3), WOOD(b), at);
  dyes.forEach((dye, i) => {
    const x = -wide / 2 + (i + 0.5) * each;
    b.things.part('curtain', within(at, x, 0), each, drop, dye, i % 2);
    const long = drop * (i % 2 ? 0.88 : 1);
    dyed(b, sheet(each - 0.09, long, x, 0, i % 2 ? 0.05 : 0), dye, at);
    slight(b, sheet(each - 0.09, 0.12, x, -long * 0.8, i % 2 ? 0.063 : 0.013), PALE(b), at);
  });
}

/** Straw sandals and hats for whoever has far to walk, in rows on a line under the eave (about 8 a pair). `at` is the middle of the line. */
export function sandals(b: TownBuilder, at: THREE.Matrix4, wide: number): void {
  b.things.part('broom', within(at, 0, 0, 0, -1));
  slight(b, bar([-wide / 2, 0, 0], [wide / 2, 0, 0], 0.03, 3), ROPE(b), at);
  const n = Math.round(wide / 0.3);
  for (let i = 0; i < n; i++) {
    const x = -wide / 2 + (i + 0.5) * (wide / n);
    if (i % 4 === 2) {
      b.add(heap(0.21, 0.13, 8, -0.065).rotateX(Math.PI / 2).translate(x, -0.34, 0.03), STRAW(b), at);
      continue;
    }
    for (const y of [-0.2, -0.52]) for (const s of [-1, 1]) b.add(sheet(0.085, 0.25, x + s * 0.055, y + 0.12, 0.01), STRAW(b), at, 0, false, true);
  }
}

/** A blind of reeds let down from the eave to the ground, aslant, for shade (84). `at` is on the ground below the eave, `up` how high its upper edge is. */
export function reedScreen(b: TownBuilder, at: THREE.Matrix4, wide: number, up: number): void {
  b.things.part('bale', within(at, -wide / 4, 0.6));
  b.things.part('bale', within(at, wide / 4, 0.6));
  const lean = at.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(0.62, up)).setPosition(0, 0, 0.98));
  const long = Math.hypot(up, 0.62);
  // (Bundles of reeds side by side, no two of one yellow, and darker toward the eave and the ground.)
  const bundles = 12;
  for (const face of [0, Math.PI]) {
    const reeds = new THREE.PlaneGeometry(wide, long, bundles, 1).translate(0, long / 2, 0.012).rotateY(face);
    const tint = new Float32Array(reeds.getAttribute('position').count * 3);
    for (let i = 0; i < tint.length / 3; i++) {
      const [column, foot] = [i % (bundles + 1), i > bundles];
      const light = (0.76 + 0.24 * Math.abs(Math.sin(column * 7.3 + 1))) * (foot ? 0.86 : 0.78 + 0.2 * Math.abs(Math.sin(column * 3.1)));
      tint.set([light, light * 0.98, 0.1 + 0.86 * light], i * 3);
    }
    reeds.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
    b.add(reeds, b.flat(0xecca8a, 0.03, 0.14), lean);
  }
  // (Bound across with cord, and a lath along each end.)
  for (const t of [0.2, 0.4, 0.6, 0.8]) slight(b, sheet(wide, 0.025, 0, long * t, 0.02), ROPE(b), lean);
  for (const t of [0.02, 0.97]) slight(b, block(wide + 0.08, 0.05, 0.05, 0, long * t, 0), WOOD(b), lean);
}

/** An awning of dyed cloth, let down from the eave onto two poles of bamboo (80). `rise` is how much higher the wall's side of it is. */
export function clothAwning(b: TownBuilder, at: THREE.Matrix4, wide: number, out: number, high: number, dye: number, solid: Array<{ x: number; z: number; radius: number }>): Thing | null {
  const rise = 0.5;
  const strips = Math.max(3, Math.round(wide / 0.75));
  const each = wide / strips;
  const slope = Math.hypot(out - 0.25, rise);
  const roof = b.things.one(
    () => {
      for (let i = 0; i < strips; i++) {
        const x = -wide / 2 + (i + 0.5) * each;
        const colour = i % 2 ? 0xe4d6b6 : dye;
        dyed(b, sheet(each, slope, 0, slope / 2).rotateX(-Math.PI / 2 + Math.atan2(rise, out - 0.25)).translate(x, high + rise / 2, 0.25 + (out - 0.25) / 2), colour, at);
        dyed(b, sheet(each - 0.03, 0.3, x, high, out), colour, at);
      }
      b.things.part('curtain', within(at, 0, out, 0, high + 0.1), wide, 1.4, dye, 0);
      b.add(bar([-wide / 2 - 0.1, high, out], [wide / 2 + 0.1, high, out], 0.06, 4), WOOD(b), at, LINE);
    },
    { at: within(at, 0, out / 2), radius: 0, slight: true }
  );
  props(b, at, [-wide / 2 + 0.08, wide / 2 - 0.08], out - 0.03, high, roof, solid);
  return roof;
}

/** Posts that stand out in the light are the brown of the walls' timber. */
const post = (b: TownBuilder) => b.flat(0x66513f, 0.05, 0.12);
/** The posts that hold a roof up: each a thing by itself, and when half of them are gone the roof comes down (24 each). */
function props(b: TownBuilder, at: THREE.Matrix4, along: number[], out: number, high: number, roof: Thing | null, solid: Array<{ x: number; z: number; radius: number }>): void {
  for (const x of along) {
    const here = within(at, x, out, 0, -0.1);
    b.things.one(
      () => {
        b.things.part('post', here, high + 0.1);
        b.add(block(0.11, high + 0.1, 0.11), post(b), here, LINE);
        solid.push({ x: here.elements[12], z: here.elements[14], radius: 0.14 });
      },
      { at: here, radius: 0.14, of: roof, holds: true, claims: solid }
    );
  }
}

/** A lean-to of boards along a front, on posts (about 130): what the town's builder makes at a shop (town/builder.ts), and it comes down as that does. */
export function leanTo(b: TownBuilder, at: THREE.Matrix4, wide: number, out: number, high: number, dye: number, solid: Array<{ x: number; z: number; radius: number }>): Thing | null {
  const fall = 0.4;
  const slope = Math.hypot(out, fall);
  const roof = b.things.one(
    () => {
      b.things.part('leanto', at, wide - 0.4, 0, high, fall, out);
      const boards = block(wide, 0.07, slope, 0, -0.035).rotateX(Math.atan2(fall, out)).translate(0, high - fall / 2, out / 2);
      b.add(tiled(boards, wide / 3.2, 0.5), b.straw(0xb9ab98, 0.06, 0.12), at, BOLD);
      b.add(block(wide, 0.11, 0.11, 0, high - fall - 0.14, out - 0.16), post(b), at);
      // (A short cloth in strips hangs from its rail, over the head of whoever comes in.)
      const strips = Math.round(wide / 0.7);
      for (let i = 0; i < strips; i++) dyed(b, sheet(wide / strips - 0.05, 0.42, -wide / 2 + ((i + 0.5) * wide) / strips, high - fall - 0.13, out - 0.09), i % 2 ? 0xe4d6b6 : dye, at);
      // (Poles along it, and stones on the poles, against the wind.)
      for (const t of [0.35, 0.8]) slight(b, block(wide, 0.05, 0.06, 0, high - fall * t + 0.04, out * t), WOOD(b), at);
    },
    { at: within(at, 0, out / 2), radius: 0, slight: true }
  );
  const posts = Math.max(2, Math.round(wide / 3) + 1);
  props(b, at, Array.from({ length: posts }, (_, i) => (-0.5 + i / (posts - 1)) * (wide - 0.3)), out - 0.16, high - fall - 0.14, roof, solid);
  return roof;
}

/** A rail to tie a horse to (50). */
export function hitchingRail(b: TownBuilder, at: THREE.Matrix4): void {
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, s * 0.8, 0), 0.95);
    b.add(block(0.11, 0.95, 0.11, s * 0.8, 0, 0), TIMBER(b), at);
  }
  b.add(block(2.0, 0.09, 0.09, 0, 0.78, 0), WOOD(b), at, LINE);
}

/** A platform for drying things, on the slope of a roof (about 150). `at` is on the roof under its middle; the slope falls toward +z. */
export function dryingFloor(b: TownBuilder, at: THREE.Matrix4, pitch: number, dyes: number[]): void {
  const [wide, deep] = [2.6, 1.7];
  const up = 0.25 + pitch * 0.85;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const foot = -pitch * sz * deep * 0.46 - 0.12;
      b.add(block(0.1, up + 0.88 - foot, 0.1, sx * wide * 0.46, foot, sz * deep * 0.46), WOOD(b), at);
    }
  b.add(tiled(block(wide, 0.09, deep, 0, up, 0), 1.6), b.planks(), at, BOLD);
  for (const y of [up + 0.45, up + 0.85]) b.add(block(wide, 0.06, 0.06, 0, y, deep * 0.46), TIMBER(b), at);
  for (const s of [-1, 1]) b.add(block(0.06, 0.06, deep, s * wide * 0.46, up + 0.85, 0), TIMBER(b), at);
  // (A pole of washing over it.)
  for (const s of [-1, 1]) b.add(block(0.06, 1.7, 0.06, s * wide * 0.4, up, -0.2), WOOD(b), at);
  b.add(bar([-wide / 2 - 0.2, up + 1.66, -0.2], [wide / 2 + 0.2, up + 1.66, -0.2], 0.05, 3), WOOD(b), at);
  dyes.forEach((dye, i) => dyed(b, sheet(0.62, 1.0 - 0.2 * (i % 2), -wide * 0.3 + (i * wide * 0.6) / Math.max(1, dyes.length - 1), up + 1.64, -0.2), dye, at));
}
