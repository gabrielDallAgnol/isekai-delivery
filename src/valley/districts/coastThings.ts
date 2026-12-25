import * as THREE from 'three';
import type { TownBuilder } from '../../town/builder';
import { PERSIMMON, tub, within } from '../../town/props';
import type { Stood } from '../dressStreetGround';
import type { Over } from '../dressStreetRows';
import { bar, block, dyed, heap, lend, LINE, PALE, ROPE, sheet, slight, TIMBER, turned, WOOD } from '../dressStreetShapes';
import { lampion } from '../dressStreetThings';

/**
 * What only the coast has: squid opened out to dry on lines and frames, salt in heaps, nets over poles, oars. The people
 * there live from the sea, and all of it hangs or lies outside, for the wind to have.
 */

const SQUID = 0xf6e6cc;
const SQUID_DARK = 0xe8b48c;
const SALT = 0xffffff;
const NET = 0x4d5a5c;

/** An opened squid as it hangs from its line: a broad body with two fins at the top, and its arms below. 0.62 wide, 1.05 long. */
function squid(b: TownBuilder, at: THREE.Matrix4, x: number, top: number, dark: boolean, size = 1): void {
  const geo = lend('squid on a line', () => {
    const shape = new THREE.Shape([[0.05, 0], [0.2, -0.07], [0.31, -0.2], [0.19, -0.33], [0.23, -0.52], [0.17, -0.7], [0.25, -1.04], [0.09, -0.79], [0, -1.08], [-0.09, -0.79], [-0.25, -1.04], [-0.17, -0.7], [-0.23, -0.52], [-0.19, -0.33], [-0.31, -0.2], [-0.2, -0.07], [-0.05, 0]].map(([px, py]) => new THREE.Vector2(px, py)));
    return new THREE.ShapeGeometry(shape);
  });
  dyed(b, geo.scale(size, size, 1).translate(x, top, 0), dark ? SQUID_DARK : SQUID, at);
}

/** Lines of squid across a street, one close behind the other, from eave to eave: against the sky they are what the fishers' street is known by. */
export const SQUID_LINES: Over = {
  weighs: (half) => 2 * (18 + 10 * Math.round(half * 1.5)),
  make(b, at, half, left, right, k) {
    for (const [z, down] of [[-0.55, 0], [0.55, 0.22]]) {
      const on = (t: number) => [-half + 2 * half * t, left + (right - left) * t - down - 1.1 * t * (1 - t), z];
      for (let i = 0; i < 3; i++) slight(b, bar(on(i / 3), on((i + 1) / 3), 0.04, 3), ROPE(b), at);
      const n = Math.round(half * 1.5);
      for (let i = 0; i < n; i++) {
        const [x, y] = on(0.08 + (0.84 * (i + 0.5)) / n);
        squid(b, within(at, 0, z), x, y, (i + k) % 4 === 0);
      }
    }
  },
};

/** A frame of poles as wide as a cart is long with squid on two bars. */
function squidFrame(b: TownBuilder, at: THREE.Matrix4, wide: number): void {
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, s * (wide / 2), 0), 2.3);
    for (const lean of [-1, 1]) b.add(bar([s * (wide / 2), 0, lean * 0.6], [s * (wide / 2), 2.4, -lean * 0.06], 0.085, 3), TIMBER(b), at);
  }
  b.things.part('curtain', within(at, 0, 0, 0, 2.2), wide, 1, PERSIMMON, 0);
  for (const [y, z] of [[2.28, 0], [1.24, 0.3]]) {
    b.add(bar([-wide / 2 - 0.25, y, z], [wide / 2 + 0.25, y, z], 0.06, 3), WOOD(b), at);
    const n = Math.round(wide / 0.62);
    for (let i = 0; i < n; i++) squid(b, within(at, 0, z), -wide / 2 + (i + 0.5) * (wide / n), y, (i + (z ? 1 : 0)) % 3 === 0, 0.92);
  }
}
export const squidRack: Stood[] = [{ make: (b, at) => squidFrame(b, at, 3), weighs: 175, feet: [[-1.3, 0, 0.5], [0, 0, 0.5], [1.3, 0, 0.5]] }];

/** A heap of white salt on its mat, a wooden rake lying up against it. */
function saltHeap(b: TownBuilder, at: THREE.Matrix4, radius: number, high: number): void {
  b.things.part('stack', at, radius, high);
  b.add(block(radius * 2.1, 0.08, radius * 2.1, 0, 0), WOOD(b), at, LINE);
  // (Round over the top, as anything lies that was poured: a pointed one is a tent.)
  dyed(b, turned([[radius * 0.98, 0.06], [radius * 0.84, high * 0.38], [radius * 0.52, high * 0.78], [0.02, high]], 9), SALT, at, LINE);
  b.add(bar([radius * 0.9, 0.1, radius * 0.8], [radius * 0.1, high * 1.15, radius * 0.25], 0.05, 3), WOOD(b), at);
  b.add(block(0.62, 0.09, 0.12, radius * 0.1, high * 1.12, radius * 0.25), WOOD(b), at);
}
export const saltPile = (radius = 1, high = 1.1): Stood[] => [{ make: (b, at) => saltHeap(b, at, radius, high), weighs: 96, feet: [[0, 0, radius * 0.85]] }];

/** Tubs: one with salt in it, two with the catch. */
function tubsOf(b: TownBuilder, at: THREE.Matrix4): void {
  for (const [x, z, white] of [[-0.95, 0.05, 1], [0, -0.1, 0], [0.92, 0.08, 1]]) {
    const here = within(at, x, z);
    tub(b, here);
    if (white) dyed(b, heap(0.36, 0.36, 7, 0.34), SALT, here);
  }
}
export const tubs: Stood[] = [{ make: tubsOf, weighs: 330, feet: [[-0.95, 0, 0.42], [0, 0, 0.42], [0.92, 0, 0.42]] }];

/** A net hung over a bar to be mended, its floats of wood along the top. */
function netFrame(b: TownBuilder, at: THREE.Matrix4, wide: number, high: number): void {
  for (const s of [-1, 1]) {
    b.things.part('post', within(at, s * (wide / 2), 0), high);
    b.add(bar([s * (wide / 2), 0, 0], [s * (wide / 2), high + 0.25, 0], 0.09, 4), TIMBER(b), at, LINE);
  }
  b.add(bar([-wide / 2 - 0.2, high, 0], [wide / 2 + 0.2, high, 0], 0.07, 3), WOOD(b), at);
  const n = Math.round(wide / 0.42);
  const low = (t: number) => 0.35 + 0.5 * Math.sin(t * Math.PI);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = -wide / 2 + wide * t;
    dyed(b, sheet(0.045, high - low(t), x, high, 0.05), NET, at);
    if (i < n) for (const u of [0.3, 0.62, 1]) dyed(b, bar([x, high - (high - low(t)) * u, 0.05], [x + wide / n, high - (high - low((i + 1) / n)) * u, 0.05], 0.045, 3), NET, at);
    if (i % 2) b.add(block(0.2, 0.13, 0.13, x, high - 0.02, 0.06), PALE(b), at);
  }
}
export const netRack: Stood[] = [{ make: (b, at) => netFrame(b, at, 3.4, 2.3), weighs: 260, feet: [[-1.4, 0, 0.42], [0, 0, 0.42], [1.4, 0, 0.42]] }];

/** What hangs under a fisher's eave: a cane with a few squid on it. The middle of the cane is at the place. */
export function eaveSquid(b: TownBuilder, at: THREE.Matrix4, wide: number): void {
  b.add(bar([-wide / 2 - 0.1, 0, 0], [wide / 2 + 0.1, 0, 0], 0.045, 3), WOOD(b), at);
  const n = Math.round(wide / 0.46);
  for (let i = 0; i < n; i++) squid(b, at, -wide / 2 + (i + 0.5) * (wide / n), -0.01, i % 3 === 1, 0.78);
}

/** Oars leaning against a wall, their blades up. `at` is the foot of the wall. */
export function oars(b: TownBuilder, at: THREE.Matrix4, count: number): void {
  b.things.part('ladder', at, 2.4);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.34;
    b.add(bar([x, 0, 0.6], [x + 0.08, 1.7, 0.2], 0.07, 3), WOOD(b), at);
    b.add(block(0.2, 0.85, 0.05, 0, 0).rotateX(-0.22).translate(x + 0.08, 1.62, 0.22), PALE(b), at, LINE);
  }
}

/** A lantern on a cane that leans out from the edge, for a gap in the row where no eave is to hang it from. */
function leanLamp(b: TownBuilder, at: THREE.Matrix4): void {
  b.things.part('post', at, 3.4);
  b.add(bar([0, 0, 0], [0, 3.4, 0], 0.1, 5), TIMBER(b), at, LINE);
  b.add(bar([0, 3.2, 0], [0, 3.55, 0.75], 0.06, 3), WOOD(b), at);
  lampion(b, within(at, 0, 0.7, 0, 3.5), 1.5);
}
export const lampOnCane: Stood[] = [{ make: leanLamp, weighs: 130, feet: [[0, 0, 0.16]] }];
