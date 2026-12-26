import * as THREE from 'three';
import { BOUGH, BOUGHS, chance, FILLS, type BoughName } from './woodsBoughs';
import type { Steps } from './woodsSteps';

export { chance };

/**
 * What grows in the valley, one kind after another: how each is built, close by, out of as few triangles as still read
 * as that tree. Every shape is made here in code, one thing of its usual size standing at 0, and is drawn many times
 * over (woods.ts). The same shapes are what the cards for further off are drawn from (woodsCards.ts), so that a tree
 * and its card are one tree.
 *
 * A tree is three things. Its trunk is a ribbon that always turns to the eye and is lit as if it were round. The heart of
 * its crown is a dark solid shape, so that nothing is seen through it and little is painted twice. And round that stand
 * the boughs (woodsBoughs.ts): pictures of a few leaves, each turned to the eye about its own middle but lit as the part
 * of the crown it is, so that light rolls over the whole of it and its edge against the sky is made of leaves.
 */

/** Those with a card for further off, in the order of their pictures. */
export const TREES = ['cedar', 'pine', 'broad', 'maple', 'cherry', 'willow', 'bamboo'] as const;
/** What is only drawn near a road. */
export const SMALL = ['bush', 'tuft', 'plume', 'stone', 'rock', 'post', 'fence', 'mile', 'tea', 'rice', 'swathe'] as const;
export type TreeName = (typeof TREES)[number];
export type SmallName = (typeof SMALL)[number];
export type KindName = TreeName | SmallName;
export const KINDS: readonly KindName[] = [...TREES, ...SMALL];
export const CEDAR = 0;
export const PINE = 1;
export const BROAD = 2;
export const MAPLE = 3;
export const CHERRY = 4;
export const WILLOW = 5;
export const BAMBOO = 6;
/** The picture of a tree that has lost its leaves: of any that lose them. */
export const BARE = 7;
export const [BUSH, TUFT, PLUME, STONE, ROCK, POST, FENCE, MILE, TEA, RICE, SWATHE] = SMALL.map((_, i) => TREES.length + i);

/** How high a tree of each kind is as it is built, metres, and how wide the box is that its card shows. */
export const TREE_SIZE: Array<{ high: number; wide: number }> = [
  { high: 19, wide: 8.4 },
  { high: 11, wide: 10.4 },
  { high: 10.5, wide: 9.6 },
  { high: 7.6, wide: 8.6 },
  { high: 7.2, wide: 9.4 },
  { high: 8.2, wide: 8.6 },
  { high: 12.5, wide: 9 },
  { high: 9, wide: 9 },
];
/** The trunk to run into, metres, for a tree of its usual size. (Bamboo gives way; it stands thick enough to look at.) */
export const TRUNK = [0.42, 0.3, 0.3, 0.22, 0.24, 0.26, 0];

type Rgb = readonly [number, number, number];
type P = readonly [number, number, number];
const grey = (v: number): Rgb => [v, v, v];
/** Where on the picture of boughs a place across one of its two endless strips is. */
const strip = (at: { x: number; wide: number }, across: number) => (at.x + 2 + across * (at.wide - 4)) / BOUGHS;
interface Head {
  /** How many boughs, how large each is for the head's own width, and how much wider than high. */
  many?: number;
  size?: number;
  long?: number;
  names: BoughName[];
  tone?: number;
  /** How far down its side they stand: -1 its very foot. */
  low?: number;
}

/**
 * Gathers one shape. Colours are as the light finds them (linear); a leaf's is only how light it is, and the season gives
 * it the rest. What turns to the eye has a middle to turn about (`mid`) and says how far off it each corner lies, to the
 * right and up as the eye sees it (`corner`); `pos` is then only where it lies for the sun, whose shadows are drawn
 * without any turning.
 */
class Shape {
  pos: number[] = [];
  nrm: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  leaf: number[] = [];
  /** The triangles of what is solid, and those of the boughs, which are pictures with holes: they are drawn by two paints (woods.ts). */
  solid: number[] = [];
  boughs: number[] = [];
  mid: number[] = [];
  corner: number[] = [];
  /** Where each corner goes when a tree gives way to its card (woodsSwap.ts): a heart into its middle. Of a bough the first is a number of its own, 0 to 1, by which some go before others. */
  core: number[] = [];

  point(p: P, n: P, c: Rgb, leaf: number, u: number, v: number): number {
    const long = Math.hypot(...n) || 1;
    this.pos.push(...p);
    this.nrm.push(n[0] / long, n[1] / long, n[2] / long);
    this.col.push(...c);
    this.uv.push(u, v);
    this.leaf.push(leaf);
    this.mid.push(...p);
    this.corner.push(0, 0);
    this.core.push(...p);
    return this.leaf.length - 1;
  }
  /** A corner of something that turns to the eye about `mid`, this far to its right and up. */
  private turning(mid: P, right: number, up: number, still: P, n: P, c: Rgb, leaf: number, u: number, v: number): number {
    const k = this.point(still, n, c, leaf, u, v);
    this.mid.splice(k * 3, 3, ...mid);
    this.corner.splice(k * 2, 2, right, up);
    return k;
  }

  /** One bough: its middle, how wide and high it is, which way the part of the crown looks that it belongs to, and how light it is at its top and foot. */
  bough(mid: P, wide: number, high: number, way: P, name: BoughName, top: number, foot: number, turned = 0, back = false, leaf = 1, hue: Rgb = [1, 1, 1]): void {
    const { x, y, wide: w, high: h } = BOUGH[name];
    const fills = FILLS[name] ?? [0, 0, w, 0, w, h, 0, h];
    const long = Math.hypot(...way) || 1;
    const n: P = [way[0] / long, way[1] / long, way[2] / long];
    // (For the sun it lies flat against the crown.)
    const flat = Math.hypot(n[0], n[2]);
    const right: P = flat > 0.05 ? [-n[2] / flat, 0, n[0] / flat] : [1, 0, 0];
    const up: P = [n[1] * right[2], n[2] * right[0] - n[0] * right[2], -n[1] * right[0]];
    const [c, s] = [Math.cos(turned), Math.sin(turned)];
    const own = chance(this.boughs.length, Math.round(mid[1] * 40), 401);
    const k = [0, 1, 2, 3].map((i) => {
      const [across, along] = [fills[i * 2] / w, fills[i * 2 + 1] / h];
      const [a, b] = [((back ? 1 - across : across) - 0.5) * wide, (along - 0.5) * high];
      const [r, t] = [a * c - b * s, a * s + b * c];
      const [u, v] = [(x + across * w) / BOUGHS, (y + along * h) / BOUGHS];
      const at = this.turning(mid, r, t, [mid[0] + right[0] * r + up[0] * t, mid[1] + right[1] * r + up[1] * t, mid[2] + right[2] * r + up[2] * t], n, dim(hue, foot + (top - foot) * Math.min(1, Math.max(0, along * 1.25 - 0.12))), leaf, u, v);
      this.core[at * 3] = own;
      return at;
    });
    // (Seen the other way round, its corners go the other way about.)
    if (back) this.boughs.push(k[1], k[0], k[3], k[1], k[3], k[2]);
    else this.boughs.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }

  /** A whole picture that turns to the eye, its place on it from 0 to 1 each way. */
  sheetCard(mid: P, wide: number, high: number, n: P, tone: number): void {
    const flat = Math.hypot(n[0], n[2]) || 1;
    const k = CUT_BUSH.map(([u, v]) => {
      const [r, t] = [(u - 0.5) * wide, (v - 0.5) * high];
      return this.turning(mid, r, t, [mid[0] - (n[2] / flat) * r, mid[1] + t, mid[2] + (n[0] / flat) * r], n, grey(tone), 1, u, v);
    });
    this.fan(k);
  }
  /** Any shape without a hollow, its corners going round it. */
  fan(k: number[]): void {
    for (let i = 2; i < k.length; i++) this.tri(k[0], k[i - 1], k[i]);
  }

  /** A trunk or a pole that turns to the eye: points up it, half its width at each, and its colour there. */
  ribbon(points: P[], thick: number[], colours: Rgb[], leaf = 0, turn = 0): void {
    let last: number[] = [];
    points.forEach((p, k) => {
      // (For the sun it is twisted as it rises, so that it throws a shadow whichever way the sun stands.)
      const a = turn + (k * Math.PI) / 2;
      const now = [-1, 1].map((i) => this.turning(p, i * thick[k], 0, [p[0] + Math.cos(a) * i * thick[k], p[1], p[2] + Math.sin(a) * i * thick[k]], [0, 1, 0], colours[k], leaf, strip(BOUGH.bark, i > 0 ? 0.92 : 0.08), p[1] * 0.11));
      if (last.length) {
        this.tri(last[0], last[1], now[0]);
        this.tri(last[1], now[1], now[0]);
      }
      last = now;
    });
  }
  /** Roots that run out from the foot of a trunk: so it stands in the ground and not on it. */
  roots(wide: number, colour: Rgb, seed: number, high = 1.1): void {
    for (let i = 0; i < 3; i++) {
      const a = ((i + 0.6 * chance(seed, i, 3)) / 3) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const out = wide * (2.2 + 0.7 * chance(seed, i, 4));
      const low: Rgb = [colour[0] * 0.75, colour[1] * 0.75, colour[2] * 0.75];
      const at = (r: number, b: number, y: number, col: Rgb, u: number, v: number) => this.point([c * r - s * b, y, s * r + c * b], [c * 0.7 - s * b * 2, 0.45, s * 0.7 + c * b * 2], col, 0, strip(BOUGH.bark, u), v);
      const [p, q, r] = [at(wide * 0.5, 0, high, colour, 0.5, 0), at(out, wide * 0.75, -0.25, low, 0.1, 0.12), at(out, -wide * 0.75, -0.25, low, 0.9, 0.12)];
      this.tri(p, q, r);
    }
  }
  /** The dark heart of a part of a crown: a ring between a top and a foot. */
  heart(mid: P, wide: number, high: number, tone: number, sides: number, low = high): void {
    const at = (x: number, y: number, z: number, v: number, u: number) => this.cored(mid, this.point([mid[0] + x * wide, mid[1] + y, mid[2] + z * wide], [x, (y / high) * 0.8 + 0.1, z], grey(v), 1, strip(BOUGH.mass, u), (mid[1] + y) * 0.14 + u * 0.3));
    const top = at(0, high, 0, tone * 1.25, 0.5);
    const foot = at(0, -low, 0, tone * 0.6, 0.5);
    const ring = Array.from({ length: sides + 1 }, (_, i) => at(Math.cos((i / sides) * Math.PI * 2), 0, Math.sin((i / sides) * Math.PI * 2), tone, i % 2 ? 0.95 : 0.05));
    for (let i = 0; i < sides; i++) this.tri(top, ring[i + 1], ring[i]), this.tri(foot, ring[i], ring[i + 1]);
  }
  tri(a: number, b: number, c: number): void {
    this.solid.push(a, b, c);
  }
  /** Say where a corner goes when its tree gives way to its card. */
  private cored(core: P, k: number): number {
    this.core.splice(k * 3, 3, ...core);
    return k;
  }

  /** A trunk or a branch through these points, each with its own thickness: open at both ends, or drawn to a point. */
  tube(points: P[], thick: number[], sides: number, colour: Rgb, foot = 0.62): void {
    const from = this.leaf.length;
    points.forEach((p, k) => {
      const along = k / (points.length - 1);
      const shade = foot + (1 - foot) * Math.min(1, along * 2);
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        this.cored(p, this.point([p[0] + c * thick[k], p[1], p[2] + s * thick[k]], [c, 0.12, s], [colour[0] * shade, colour[1] * shade, colour[2] * shade], 0, strip(BOUGH.bark, i / sides), p[1] * 0.11));
      }
    });
    for (let k = 0; k + 1 < points.length; k++)
      for (let i = 0; i < sides; i++) {
        const a = from + k * (sides + 1) + i;
        const b = a + sides + 1;
        this.tri(a, b, a + 1);
        if (thick[k + 1] > 0) this.tri(a + 1, b, b + 1);
      }
  }

  /**
   * A head of leaves: its dark heart, and boughs all over it but for its underside. It is lit as part of the whole crown
   * (whose middle is given), so that a crown of several has one light side and one dark.
   */
  head(mid: P, wide: number, high: number, crown: P, seed: number, { many = 12, size = 1, long = 1, names, tone = 1, low = -0.5 }: Head): void {
    const off: P = [mid[0] - crown[0], 0, mid[2] - crown[2]];
    const aside = Math.hypot(...off);
    for (let i = 0; i < many; i++) {
      const own = (k: number) => chance(seed, i, k);
      const y = 1 - ((1 - low) * (i + 0.5)) / many;
      const a = i * 2.39996 + seed + 0.5 * own(1);
      const flat = Math.sqrt(Math.max(0, 1 - y * y));
      let [x, z] = [Math.cos(a) * flat, Math.sin(a) * flat];
      // (None where another head of the same crown stands: it goes to the other side.)
      if (aside > 0.4 && (x * off[0] + z * off[2]) / aside < -0.45) (x = -x), (z = -z);
      const at: P = [mid[0] + x * wide * 0.74, mid[1] + y * high * 0.72, mid[2] + z * wide * 0.74];
      const all: P = [at[0] - crown[0], at[1] - crown[1], at[2] - crown[2]];
      const la = Math.hypot(...all) || 1;
      const s = wide * size * (0.9 + 0.3 * own(2));
      const light = tone * (0.86 + 0.26 * y) * (0.92 + 0.16 * own(3));
      this.bough(at, s * long, s, [x * 0.9 + (0.7 * all[0]) / la, y * 0.9 + (0.7 * all[1]) / la + 0.12, z * 0.9 + (0.7 * all[2]) / la], names[i % names.length], light * 1.16, light * 0.72, (own(4) - 0.5) * 0.7, own(5) > 0.5);
    }
  }

  done(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('leaf', new THREE.Float32BufferAttribute(this.leaf, 1));
    if (this.corner.some((v) => v)) {
      geo.setAttribute('mid', new THREE.Float32BufferAttribute(this.mid, 3));
      geo.setAttribute('corner', new THREE.Float32BufferAttribute(this.corner, 2));
      geo.setAttribute('core', new THREE.Float32BufferAttribute(this.core, 3));
    }
    geo.setIndex([...this.solid, ...this.boughs]);
    // (What is solid comes first, so that what is behind it is never painted; so many corners of the list are its.)
    geo.userData.solid = this.solid.length;
    return geo;
  }
}

/** Wood, straw and stone, as linear colours. */
const CEDAR_BARK: Rgb = [0.142, 0.09, 0.064];
const RED_BARK: Rgb = [0.27, 0.115, 0.055];
/** Below a man's height the red of a red pine is under old grey plates. */
const PINE_FOOT: Rgb = [0.15, 0.1, 0.075];
export const BARK: Rgb = [0.105, 0.075, 0.055];
const CHERRY_BARK: Rgb = [0.12, 0.07, 0.06];
const STRAW: Rgb = [0.62, 0.45, 0.2];
const ROCK_GREY: Rgb = [0.2, 0.195, 0.185];

const dim = (c: Rgb, v: number): Rgb => [c[0] * v, c[1] * v, c[2] * v];

/**
 * Tall, close and pointed, as the cedars of Japan are: a narrow cone of sprays in storeys, the lowest wide and dark, each
 * a little smaller than the one under it, and at the top one straight leader against the sky.
 */
function* cedar(): Steps<THREE.BufferGeometry> {
  const s = new Shape();
  s.ribbon([[0, -0.6, 0], [0, 0.35, 0], [0, 1.5, 0], [0, 8, 0]], [0.72, 0.53, 0.42, 0.3], [dim(CEDAR_BARK, 0.6), dim(CEDAR_BARK, 0.95), dim(CEDAR_BARK, 1.15), dim(CEDAR_BARK, 0.5)]);
  s.roots(0.44, CEDAR_BARK, 3, 0.75);
  s.heart([0, 5.3, 0], 2.25, 12.2, 0.46, 6, 0.35);
  // [how high, how far out, how many, how wide, how high each is]
  const storeys: Array<[number, number, number, number, number]> = [[4.7, 2.3, 6, 3.4, 3.0], [6.4, 2.15, 5, 3.5, 3.2], [8.2, 1.9, 5, 3.25, 3.2], [9.9, 1.6, 5, 2.85, 3.1], [11.5, 1.28, 4, 2.65, 3.0], [13.0, 0.95, 4, 2.15, 2.8], [14.5, 0.62, 3, 1.75, 2.7], [16.0, 0.28, 3, 1.35, 2.7], [17.5, 0, 1, 0.95, 2.9]];
  yield;
  for (const [k, [y, out, many, wide, tall]] of storeys.entries()) {
    for (let i = 0; i < many; i++) {
      const own = (n: number) => chance(k, i, n + 11);
      const a = ((i + (k % 2) * 0.5 + 0.35 * (own(1) - 0.5)) / many) * Math.PI * 2;
      const [c, q] = [Math.cos(a), Math.sin(a)];
      const r = out * (0.9 + 0.2 * own(2));
      const light = (0.8 + 0.055 * k) * (0.92 + 0.16 * own(3));
      const size = 0.94 + 0.16 * own(4);
      // (Each leans outward at its foot, so that the storey stands out over the one below as the eaves of a roof do.)
      s.bough([c * r, y + 0.45 * (own(5) - 0.5), q * r], wide * size, tall * size, [c, 0.42 + 0.05 * k, q], i % 2 ? 'cedarA' : 'cedarB', light * 1.12, light * 0.92, (own(6) - 0.5) * (k > 6 ? 0.08 : 0.22), own(7) > 0.5);
      if (i % 3 === 2) yield;
    }
  }
  // (What grows in its shade about its foot: a cedar wood seen from the road is then no row of poles.)
  for (const [x, z, size, at] of [[0.95, 0.5, 1.9, 0.55], [-0.85, 0.75, 1.6, 0.42], [-0.15, -1.05, 2.0, 0.6]]) s.bough([x, at, z], size * 1.3, size, [x * 0.6, 0.6, z * 0.6], x > 0 ? 'broadA' : 'broadB', 0.92, 0.4, 0, z > 0.6, 1, [1.55, 1.12, 0.62]);
  return s.done();
}

/** A red pine: a trunk that bends, grey at its foot and orange above, and flat clouds of needles one over the other. */
function* pine(): Steps<THREE.BufferGeometry> {
  const s = new Shape();
  const up: P[] = [[0, -0.6, 0], [0.2, 1, 0.05], [0.4, 3.2, 0.1], [-0.3, 5.8, -0.2], [0.5, 8.8, 0.2]];
  s.ribbon(up, [0.62, 0.38, 0.29, 0.22, 0.1], [dim(PINE_FOOT, 0.7), PINE_FOOT, dim(RED_BARK, 0.95), dim(RED_BARK, 1.35), dim(RED_BARK, 1.2)]);
  s.roots(0.36, PINE_FOOT, 5, 0.9);
  const crown: P = [0, 5.6, 0];
  const pads: Array<[P, number, number, P]> = [[[2.75, 5.5, 0.8], 1.75, 0.6, [0.2, 4.2, 0]], [[-2.7, 6.7, -0.8], 1.85, 0.62, [-0.2, 5.4, -0.1]], [[1.5, 7.5, -1.7], 1.7, 0.6, [0, 6.4, 0]], [[-0.7, 7.9, 1.7], 1.75, 0.6, [0, 6.9, 0]], [[1.9, 8.9, 0.7], 1.5, 0.58, [0.4, 8, 0.1]], [[-0.2, 9.8, -0.1], 1.75, 0.78, [0.5, 8.6, 0.2]]];
  pads.forEach(([p, wide, high]) => s.heart([p[0], p[1] + 0.05, p[2]], wide * 0.72, high * 0.8, 0.46, 5, high * 0.26));
  yield;
  for (const [k, [p, wide, high, from]] of pads.entries()) {
    if (k < 5) s.tube([from, [p[0], p[1] - high * 0.35, p[2]]], [0.13, 0], 3, dim(RED_BARK, 1.1), 0.9);
    // (Four round its edge, two on its top.)
    for (let i = 0; i < 6; i++) {
      const own = (n: number) => chance(31 + k, i, n);
      const top = i > 3;
      const a = ((i + 0.4 * own(1)) / (top ? 2 : 4)) * Math.PI * 2 + k;
      const r = wide * (top ? 0.24 : 0.68);
      const at: P = [p[0] + Math.cos(a) * r, p[1] + high * (top ? 0.62 : 0.06 + 0.24 * own(2)), p[2] + Math.sin(a) * r];
      const size = wide * (1.18 + 0.2 * own(3));
      const light = (top ? 1.12 : 0.9) * (0.93 + 0.03 * k) * (0.94 + 0.12 * own(4));
      s.bough(at, size * 1.45, size * 0.98, [Math.cos(a) * (top ? 0.35 : 0.8) + (at[0] - crown[0]) * 0.12, 0.85, Math.sin(a) * (top ? 0.35 : 0.8) + (at[2] - crown[2]) * 0.12], 'pine', light * 1.2, light * 0.7, (own(5) - 0.5) * 0.16, own(6) > 0.5);
      if (i % 4 === 3) yield;
    }
  }
  return s.done();
}

/** A round-headed tree: how high it forks, how wide the whole is, and its heads of leaves (which way each stands out, how far, how high, how large). */
function* round(seed: number, high: number, fork: number, wide: number, heads: Array<[number, number, number, number]>, bark: Rgb, squash: number, look: Head): Steps<THREE.BufferGeometry> {
  const s = new Shape();
  const lean = (chance(seed, 1, 1) - 0.5) * 0.9;
  s.ribbon([[0, -0.6, 0], [lean * 0.15, fork * 0.3, 0.02], [lean * 0.4, fork, 0.1], [lean, high * 0.72, 0]], [0.062 * high, 0.036 * high, 0.027 * high, 0.012 * high], [dim(bark, 0.65), bark, dim(bark, 1.1), dim(bark, 0.6)]);
  s.roots(0.036 * high, bark, seed, fork * 0.36);
  const crown: P = [lean, high * 0.5, 0];
  const places = heads.map(([a, out, y]): P => [lean + Math.cos(a * Math.PI * 2) * out * wide, y * high, Math.sin(a * Math.PI * 2) * out * wide]);
  const lights = heads.map(([, , y]) => (look.tone ?? 1) * (0.84 + (0.3 * (y - 0.5)) / 0.35));
  // (All the hearts before any bough: what is behind one is then never painted.)
  heads.forEach(([, , , r], k) => s.heart(places[k], r * 0.74, r * squash * 0.74, 0.5 * lights[k], 4));
  yield;
  for (const [k, [, , , r]] of heads.entries()) {
    const at = places[k];
    if (k < 3) s.tube([[lean * 0.4, fork * 0.92, 0.1], [at[0] * 0.85, at[1] - r * 0.25, at[2] * 0.85]], [0.019 * high, 0], 3, dim(bark, 0.95), 0.9);
    s.head(at, r, r * squash, crown, seed + k, { ...look, tone: lights[k] });
    yield;
  }
  return s.done();
}

function* willow(): Steps<THREE.BufferGeometry> {
  const s = new Shape();
  s.ribbon([[0, -0.6, 0], [0.1, 0.9, 0], [0.3, 3.2, 0], [-0.1, 6.2, 0.1]], [0.6, 0.36, 0.26, 0.14], [dim(BARK, 0.65), BARK, dim(BARK, 1.1), dim(BARK, 0.7)]);
  s.roots(0.34, BARK, 7, 0.9);
  for (const [x, z] of [[1.5, 0.5], [-1.4, -0.7]]) s.tube([[0.25, 3, 0], [x, 5.9, z]], [0.15, 0], 3, BARK, 0.9);
  const crown: P = [0, 4.6, 0];
  s.heart([0, 6.25, 0], 1.74, 1.07, 0.5, 6);
  s.head([0, 6.25, 0], 2.35, 1.45, crown, 71, { many: 13, size: 0.92, names: ['cherry', 'broadB'], tone: 1.02, low: 0.05 });
  yield;
  // Its branches hang: curtains in three rounds, the outer ones nearly to the ground, light where they end.
  for (let i = 0; i < 38; i++) {
    const own = (n: number) => chance(7, i, n);
    const ring = i < 9 ? 0 : i < 22 ? 1 : 2;
    const many = [9, 13, 16][ring];
    const a = ((i + 0.5 * own(1)) / many) * Math.PI * 2;
    const [c, q] = [Math.cos(a), Math.sin(a)];
    const r = [1.5, 2.3, 3.0][ring] * (0.92 + 0.16 * own(2));
    const [top, foot] = [[6.9, 6.7, 6.1][ring] - 0.5 * own(3), [2.7, 1.7, 1.0][ring] + 1.3 * own(4)];
    const light = [0.62, 0.86, 1.06][ring] * (0.92 + 0.16 * own(5));
    s.bough([c * r, (top + foot) / 2, q * r], 1.6 + 0.3 * own(6), top - foot, [c, 0.3, q], 'willow', light * 0.92, light * 1.16, 0, own(7) > 0.5);
    if (i % 5 === 4) yield;
  }
  return s.done();
}

/** A stand of bamboo: many thin poles, green all their length, that bow apart under their own leaves. */
function* bamboo(): Steps<THREE.BufferGeometry> {
  const s = new Shape();
  for (let i = 0; i < 12; i++) {
    const own = (n: number) => chance(9, i, n);
    const a = (i / 12) * Math.PI * 2 + own(1);
    const r = 0.35 + 1.75 * own(2);
    const [c, q] = [Math.cos(a), Math.sin(a)];
    const high = 9.4 + 2.5 * own(3);
    const lean = 0.5 + 1.0 * own(4);
    const at = (t: number): P => [c * (r + lean * t * t), high * t, q * (r + lean * t * t)];
    const thick = 0.055 + 0.03 * own(5);
    // (Its poles count as leaf: they turn with the year as the leaves do, which is hardly at all.)
    const shade = 0.75 + 0.5 * own(6);
    s.ribbon([[c * r, -0.4, q * r], at(0.55), at(1)], [thick, thick * 0.9, thick * 0.4], [[0.62 * shade, 0.62 * shade, 0.62 * shade], [1.3 * shade, 1.3 * shade, 1.3 * shade], [0.9, 0.9, 0.9]], 1);
    const many = 6;
    for (let k = 0; k < many; k++) {
      const n = (m: number) => chance(91 + i, k, m);
      const t = 0.5 + 0.5 * ((k + 0.6 * n(1)) / many);
      const p = at(t);
      const b = n(2) * Math.PI * 2;
      const out = 0.75 * (1.25 - t);
      const size = 2.0 + 0.6 * n(3) - 0.9 * (t - 0.5);
      const light = (0.6 + 0.62 * t) * (0.9 + 0.2 * n(4));
      s.bough([p[0] + Math.cos(b) * out, p[1] - 0.25, p[2] + Math.sin(b) * out], size, size, [c * 0.8 + Math.cos(b) * 0.5, 0.25 + 0.6 * (t - 0.5), q * 0.8 + Math.sin(b) * 0.5], 'bamboo', light * 1.05, light * 0.95, (n(5) - 0.5) * 0.5, n(6) > 0.5);
    }
    yield;
  }
  return s.done();
}

/** Any of the round-headed ones in winter. */
export function bareTree(): THREE.BufferGeometry {
  const s = new Shape();
  const bark: Rgb = [0.13, 0.1, 0.085];
  s.ribbon([[0, -0.6, 0], [0.05, 0.8, 0], [0.15, 2.6, 0], [-0.05, 5.6, 0.1]], [0.55, 0.32, 0.24, 0.1], [dim(bark, 0.7), bark, bark, bark]);
  s.roots(0.32, bark, 5, 0.9);
  for (let i = 0; i < 7; i++) {
    const own = (n: number) => chance(5, i, n);
    const a = (i / 7) * Math.PI * 2 * 2 + 0.6 * own(1);
    const [y, out, up] = [2.4 + 0.4 * i, 2.1 - 0.16 * i + 0.4 * own(2), 1.5 + 0.7 * own(3)];
    const [c, q] = [Math.cos(a), Math.sin(a)];
    const end: P = [c * out, y + up, q * out];
    s.tube([[0.1, y, 0], end], [0.13, 0.05], 3, bark, 0.9);
    for (let k = 0; k < 3; k++) {
      const [t, b] = [1 - 0.36 * k, a + (k - 1) * 0.9];
      const size = 2.7 + 0.7 * own(6 + k) - 0.5 * k;
      const at: P = [c * out * t + Math.cos(b) * 0.4, y + up * t + size * 0.4, q * out * t + Math.sin(b) * 0.4];
      s.bough(at, size, Math.min(size, 2 * (8.7 - at[1])), [c, 0.5, q], 'twigs', 0.17, 0.14, (own(9 + k) - 0.5) * 0.5, own(12 + k) > 0.5, 0);
    }
  }
  return s.done();
}

/** Low growth so many metres long, for the foot of a stand of trees far off (woodsCards.ts). */
export function thicket(long: number): THREE.BufferGeometry {
  const s = new Shape();
  const many = Math.round(long * 0.9);
  for (let i = 0; i < many; i++) {
    const own = (n: number) => chance(301, i, n);
    const size = 1.9 + 1.1 * own(1);
    const x = ((i + own(2)) / many - 0.5) * (long - 3);
    s.bough([x, 0.35 + size * 0.3, own(3)], size * 1.25, size, [x * 0.01, 0.55, 0.8], i % 2 ? 'broadA' : 'broadB', 0.98 + 0.2 * own(4), 0.5, 0, own(5) > 0.5);
  }
  return s.done();
}

/** What of its picture a bush and a tuft fill, corner by corner round it: the empty dots over their shoulders are not drawn (see FILLS). */
const CUT_BUSH: ReadonlyArray<readonly [number, number]> = [[0, 0], [1, 0], [1, 0.4], [0.78, 0.94], [0.3, 0.94], [0, 0.44]];
const CUT_TUFT: ReadonlyArray<readonly [number, number]> = [[0.17, 0], [0.82, 0], [1, 0.6], [0.72, 0.99], [0.38, 0.99], [0, 0.55]];
const WHOLE: ReadonlyArray<readonly [number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** What the picture of each grass shows, metres: a tuft, a stand of silver grass, a length of rice and of high grass. */
export const GRASS_BOX: Record<number, { wide: number; high: number }> = {};
/** The pictures there are of a bush, one beside the other, and of a tuft: which one a bush wears goes by where it stands. */
export const BUSHES = 4;
export const TUFTS = 2;
/** In a picture of a grass: what has the season's colour, what is straw or plume, and what is a flower, where its season has any (woodsLook.ts). */
const [LEAFY, PLUMY, FLOWERS] = [1, 0, 0.5];

/** A leaf or a petal in a grass's picture, flat to whoever looks. */
function flake(s: Shape, x: number, y: number, deep: number, long: number, wide: number, way: number, tone: number, up: number, what = LEAFY): void {
  const [c, q] = [Math.cos(way), Math.sin(way)];
  const n: P = [Math.sqrt(1 - up * up), up, 0];
  const p = [[-1, 0], [0.1, 1], [1, 0], [0.1, -1]].map(([a, b]) => s.point([x + a * long * c - b * wide * q, Math.max(0, y + a * long * q + b * wide * c), deep], n, grey(tone * (b > 0 ? 1.08 : b < 0 ? 0.86 : 1)), what, 0, 0));
  s.tri(p[0], p[1], p[2]), s.tri(p[0], p[2], p[3]);
}
/** A fern's frond: a bowed rib and small leaves down both its sides, shorter toward its tip. */
function frond(s: Shape, x: number, deep: number, long: number, way: number, bow: number, tone: number): void {
  let [px, py, a] = [x, 0.02, way];
  const many = 13;
  for (let i = 0; i < many; i++) {
    const t = i / many;
    a += bow / many;
    (px += (Math.cos(a) * long) / many), (py += (Math.sin(a) * long) / many);
    const size = 0.2 * long * Math.sin(Math.PI * Math.min(1, 0.22 + 0.8 * t)) * (1 - 0.35 * t);
    for (const side of [1, -1]) flake(s, px + Math.cos(a + side * 1.15) * size * 0.8, Math.max(0.02, py + Math.sin(a + side * 1.15) * size * 0.8), deep + t * 0.02, size, size * 0.24, a + side * 1.15, tone * (0.62 + 0.55 * t) * (side > 0 ? 1.06 : 0.92), Math.min(0.9, 0.35 + 0.5 * t));
  }
}
/** The four pictures of a bush: a round one, one that flowers, ferns with a few leaves among them, and broad low bamboo grass. */
function leafy(s: Shape, wide: number, high: number, which: number): THREE.BufferGeometry {
  const x0 = (which - (BUSHES - 1) / 2) * wide;
  const HUMPS = [[-0.24, 0.23, 0.72], [0.04, 0.25, 0.96], [0.27, 0.19, 0.64]];
  if (which < 2)
    for (let i = 0; i < 400; i++) {
      const own = (k: number) => chance(BUSH + which * 100, i, k);
      // (Three humps, the middle one the highest; the leaves behind are laid first and are dark.)
      const [mx, r, tall] = HUMPS[Math.floor(own(1) * 3)];
      const [a, out, t] = [own(2) * Math.PI, Math.sqrt(own(3)), i / 400];
      const reach = out * (1 - 0.22 * t);
      const [x, y] = [x0 + (mx + Math.cos(a) * reach * r) * wide, 0.04 + Math.sin(a) * reach * tall * high * 0.88];
      const way = Math.atan2(Math.sin(a) - 0.25, Math.cos(a)) + (own(5) - 0.5) * 1.3;
      const tone = (0.36 + 0.36 * t + 0.62 * (y / high) * (0.4 + 0.6 * t)) * (0.86 + 0.3 * own(7));
      // (How much it faces up is what the snow goes by: it lies on the uppermost leaves of each hump.)
      const up = Math.min(1, Math.max(0, Math.sin(a) * out * 1.05 - 0.2 + 0.2 * own(10)));
      const blooms = which === 1 && t > 0.35 && own(8) < 0.42 && y > high * 0.24;
      if (blooms) for (let k = 0; k < 4; k++) flake(s, x + Math.cos(k * 1.57 + own(9) * 6) * 0.026, y + Math.sin(k * 1.57 + own(9) * 6) * 0.026, t + 0.5, 0.034, 0.024, k * 1.57 + own(9) * 6, 0.95 + 0.4 * (y / high), up, FLOWERS);
      else flake(s, x, y, t, 0.07 + 0.045 * own(6), 0.032 + 0.016 * own(4), way, tone, up);
    }
  else if (which === 2)
    for (let i = 0; i < 25; i++) {
      const own = (k: number) => chance(BUSH + 200, i, k);
      const t = i / 25;
      const aside = ((i * 7) % 25) / 12 - 1;
      frond(s, x0 + aside * 0.2 * wide, t, (0.86 - 0.25 * Math.abs(aside) * t) * high * (0.78 + 0.3 * own(1)) * (1 - 0.3 * t), Math.PI / 2 - aside * 0.75 + 0.3 * (own(2) - 0.5), -(aside + 0.4 * (own(3) - 0.5)) * 1.5, 0.66 + 0.42 * t);
    }
  else
    for (let i = 0; i < 150; i++) {
      const own = (k: number) => chance(BUSH + 300, i, k);
      const t = i / 150;
      const aside = own(1) * 2 - 1;
      const y = 0.06 + own(2) * high * (0.86 - 0.42 * aside * aside) * (1 - 0.25 * t);
      const way = Math.PI / 2 - aside * 1.1 + (own(3) - 0.5) * 2;
      flake(s, x0 + aside * 0.4 * wide, y, t, 0.17 + 0.06 * own(4), 0.03 + 0.012 * own(5), way, (0.4 + 0.3 * t + 0.62 * (y / high)) * (0.84 + 0.32 * own(6)), Math.min(1, 0.15 + 0.9 * (y / high) * own(7)));
    }
  return s.done();
}
type BladeOf = [x: number, z: number, up: number, lean: number, w: number, foot: number, tip: number];
/** A blade: three triangles, up and over, dark at its foot and light at its tip. (They are told as facing aside, so that no snow is drawn on them.) */
function blade(s: Shape, ...[x, z, up, lean, w, foot, tip]: BladeOf): void {
  const at = (t: number): P => [x + lean * t * t, up * (t - 0.12 * Math.abs(lean) * t * t), z];
  const n: P = [1, 0.1, 0];
  const [m, e] = [at(0.6), at(1)];
  const a = s.point([x - w / 2, 0, z], n, grey(foot), 1, 0, 0);
  const b = s.point([x + w / 2, 0, z], n, grey(foot), 1, 0, 0);
  const c = s.point([m[0] - w * 0.4, m[1], z], n, grey((foot + tip) / 2), 1, 0, 0);
  const d = s.point([m[0] + w * 0.4, m[1], z], n, grey((foot + tip) / 2), 1, 0, 0);
  const t = s.point(e, n, grey(tip), 1, 0, 0);
  s.tri(a, b, c), s.tri(b, d, c), s.tri(c, d, t);
}
/** The two pictures of a tuft: blades with flowers standing in them, and lower ones with broad leaves at their foot. */
function tufts(s: Shape, wide: number, high: number): THREE.BufferGeometry {
  for (let which = 0; which < TUFTS; which++) {
    const x0 = (which - (TUFTS - 1) / 2) * wide;
    for (let i = 0; i < 34; i++) {
      const own = (n: number) => chance(TUFT + which * 50, i, n);
      const out = ((i + own(1)) / 34 - 0.5) * 2;
      const deep = own(2);
      blade(s, x0 + out * 0.27 * wide, deep, high * (which ? 0.74 : 0.95) * (0.55 + 0.45 * own(3)) * (1 - 0.35 * out * out), (out * 0.6 + (own(4) - 0.5)) * 0.36, 0.036 * (0.7 + 0.6 * own(5)), 0.32 + 0.18 * deep, (1 + 0.36 * own(6)) * (0.76 + 0.36 * deep));
    }
    if (which) for (let i = 0; i < 22; i++) {
      const own = (n: number) => chance(TUFT + 90, i, n);
      const out = own(1) * 2 - 1;
      flake(s, x0 + out * 0.36 * wide, 0.05 + 0.26 * own(2) * (1 - 0.4 * Math.abs(out)), 1 + i / 22, 0.1 + 0.04 * own(3), 0.04, Math.PI / 2 - out * 1.2 + 0.7 * (own(4) - 0.5), 0.62 + 0.5 * own(5), 0.3);
    }
    else for (let i = 0; i < 8; i++) {
      const own = (n: number) => chance(TUFT + 95, i, n);
      const [x, y] = [x0 + (own(1) - 0.5) * 0.72 * wide, high * (0.5 + 0.42 * own(2))];
      for (let k = 0; k < 5; k++) flake(s, x + Math.cos(k * 1.257 + own(3)) * 0.03, y + Math.sin(k * 1.257 + own(3)) * 0.026, 1.5, 0.034, 0.022, k * 1.257 + own(3), 1 + 0.3 * own(4), 0.4, FLOWERS);
    }
  }
  return s.done();
}
/** A grass as it is drawn for its picture, blade by blade, seen from the front with its foot in the middle. (woodsCards.ts; close by it is that picture, on two or four triangles.) Those of a bush are made one at a time: `which`. */
export function grassShape(kind: number, which = 0): THREE.BufferGeometry {
  const s = new Shape();
  const { wide, high } = GRASS_BOX[kind];
  if (kind === BUSH) return leafy(s, wide, high, which);
  if (kind === TUFT) return tufts(s, wide, high);
  const [blades, thick, leans, spread] = kind === RICE ? [170, 0.05, 0.2, 1] : kind === SWATHE ? [200, 0.055, 0.4, 1] : [52, 0.055, 0.55, 0.62];
  const plumed = kind === SWATHE ? 34 : kind === PLUME ? 9 : 0;
  const tall = plumed ? 0.7 : 0.97;
  const curve = (...told: BladeOf) => blade(s, ...told);
  for (let i = 0; i < blades; i++) {
    const own = (n: number) => chance(kind, i, n);
    const x = ((i + own(1)) / blades - 0.5) * (wide - 0.2) * spread;
    // (A tuft is highest in its middle and falls apart to its sides.)
    const out = spread < 1 ? x / (wide * 0.5 * spread) : 0;
    const deep = own(2);
    curve(x, deep, high * tall * (0.55 + 0.45 * own(3)) * (1 - 0.35 * out * out), (out * 0.55 + (own(4) - 0.5)) * leans * (kind === RICE ? 1 : 1.3), thick * (0.7 + 0.6 * own(5)), 0.3 + 0.16 * deep, (1.02 + 0.36 * own(6)) * (0.74 + 0.36 * deep));
  }
  for (let i = 0; i < plumed; i++) {
    const own = (n: number) => chance(kind + 40, i, n);
    const x = ((i + own(1)) / plumed - 0.5) * (wide - 0.7) * (spread < 1 ? 0.8 : 1);
    const [top, over] = [high * (0.78 + 0.2 * own(2)), 0.16 + 0.2 * own(3)];
    const n: P = [1, 0.1, 0];
    const v = 0.85 + 0.35 * own(4);
    // (The plumes are the wood of it: the season does not colour them.)
    const p = [[x, top - 0.62, 0.9], [x + 0.02, top - 0.62, 0.9], [x - 0.045 + over * 0.25, top - 0.24, 1.3], [x + 0.06 + over * 0.3, top - 0.26, 1.3], [x + over, top, 1.3]] as P[];
    const k = p.map((q, j) => s.point(q, n, grey(j < 2 ? 0.5 * v : j === 4 ? 1.15 * v : v), 0, 0, 0));
    s.tri(k[0], k[1], k[2]), s.tri(k[1], k[3], k[2]), s.tri(k[2], k[3], k[4]);
  }
  return s.done();
}
/**
 * The picture stood up on the ground: along x from 0, or two of them crossed about the middle. A bush is three that turn to
 * the eye, one behind the other, so that it is round from wherever it is seen. Whoever dresses it knows where on the sheet
 * it is.
 */
function grass(kind: number): THREE.BufferGeometry {
  const s = new Shape();
  const { wide, high } = GRASS_BOX[kind];
  if (kind === BUSH) {
    for (const [x, y, z, w, h, tone] of [[-0.12, 0.1, -0.5, 0.92, 1.02, 0.86], [0.52, -0.02, 0.05, 0.74, 0.78, 0.98], [-0.42, -0.04, 0.32, 0.78, 0.74, 1.06]]) {
      const mid: P = [x, y + (h * high) / 2, z];
      const long = Math.hypot(x, 0.6, z);
      s.sheetCard(mid, w * wide, h * high, [x / long, 0.6 / long, z / long], tone);
    }
    return s.done();
  }
  const crossed = kind === PLUME || kind === TUFT;
  for (const a of crossed ? [0.3, 1.87] : [0]) {
    const [c, q] = [Math.cos(a) * wide, Math.sin(a) * wide];
    const from = crossed ? -0.5 : 0;
    s.fan((kind === TUFT ? CUT_TUFT : WHOLE).map(([u, v]) => s.point([(from + u) * c, v * high, (from + u) * q], [0, 1, 0], grey(1), 1, u, v)));
  }
  return s.done();
}
function stone(seed: number, sides: number): THREE.BufferGeometry {
  const s = new Shape();
  const ring = (y: number, r: number, k: number): number => {
    const from = s.leaf.length;
    for (let i = 0; i <= sides; i++) {
      const j = i % sides;
      const a = ((j + k * 0.4) / sides) * Math.PI * 2;
      const out = r * (0.78 + 0.44 * chance(seed, k, j));
      const yy = y + 0.16 * (chance(seed, k + 3, j) - 0.5);
      const v = k ? 1.12 : 0.62;
      s.point([Math.cos(a) * out, yy, Math.sin(a) * out * 0.82], [Math.cos(a), k ? 0.7 : 0.05, Math.sin(a)], [ROCK_GREY[0] * v, ROCK_GREY[1] * v, ROCK_GREY[2] * v], 0, strip(BOUGH.mass, i / sides), yy * 0.2);
    }
    return from;
  };
  const a = ring(-0.15, 1, 0);
  const b = ring(0.52, 0.74, 1);
  const top = s.point([0.08, 0.7, 0], [0.1, 1, 0], [ROCK_GREY[0] * 1.35, ROCK_GREY[1] * 1.35, ROCK_GREY[2] * 1.35], 0, strip(BOUGH.mass, 0.5), 0.2);
  for (let i = 0; i < sides; i++) s.tri(a + i, b + i, a + i + 1), s.tri(a + i + 1, b + i, b + i + 1), s.tri(b + i, top, b + i + 1);
  return s.done();
}
/** A stake with straw rope round its head, pale enough to be seen from far off. */
function post(): THREE.BufferGeometry {
  const s = new Shape();
  s.tube([[0, -0.3, 0], [0, 0.78, 0]], [0.06, 0.055], 4, [0.2, 0.13, 0.08], 0.7);
  s.tube([[0, 0.72, 0], [0, 0.98, 0], [0, 1.08, 0]], [0.095, 0.095, 0], 4, STRAW, 1);
  return s.done();
}
/** One length of roadside fence, 3 m of it along x: a stake, and two poles of split bamboo. The next length brings the next stake. */
export const FENCE_LONG = 3;
function fence(): THREE.BufferGeometry {
  const s = new Shape();
  s.tube([[0, -0.4, 0], [0, 0.94, 0]], [0.062, 0.055], 4, [0.24, 0.16, 0.1], 0.7);
  s.tube([[0, 0.88, 0], [0, 1.02, 0]], [0.085, 0], 4, STRAW, 1);
  for (const [y, v] of [[0.78, 1.1], [0.42, 0.85]]) {
    const c: Rgb = [STRAW[0] * v, STRAW[1] * v, STRAW[2] * v];
    const p = [[0, y - 0.05], [FENCE_LONG, y - 0.05], [0, y + 0.05], [FENCE_LONG, y + 0.05]].map(([x, h]) => s.point([x, h, 0], [0, 0.9, 0.4], c, 0, strip(BOUGH.bark, h > y ? 0.45 : 0.55), x * 0.1));
    s.tri(p[0], p[1], p[2]), s.tri(p[1], p[3], p[2]);
  }
  return s.done();
}
/** A stone by the road that says how far it is, for whoever can read what the rain has left of it. */
function mile(): THREE.BufferGeometry {
  const s = new Shape();
  const pale: Rgb = [0.34, 0.33, 0.3];
  s.tube([[0, -0.3, 0], [0, 0.95, 0], [0, 1.12, 0]], [0.21, 0.17, 0], 4, pale, 0.75);
  s.tube([[0, -0.3, 0], [0, 0.14, 0], [0, 0.16, 0]], [0.36, 0.34, 0], 4, pale, 0.6);
  return s.done();
}
/** Lengths of tea hedge, of rice, and of high grass, each along x from 0. */
export const TEA_LONG = 9;
export const RICE_LONG = 7;
export const SWATHE_LONG = 9;
GRASS_BOX[RICE] = { wide: RICE_LONG, high: 0.85 };
GRASS_BOX[SWATHE] = { wide: SWATHE_LONG, high: 1.9 };
GRASS_BOX[PLUME] = { wide: 2.1, high: 1.95 };
GRASS_BOX[TUFT] = { wide: 1.15, high: 0.66 };
GRASS_BOX[BUSH] = { wide: 2.1, high: 1.15 };
function tea(): THREE.BufferGeometry {
  const s = new Shape();
  const cut: Array<[number, number, number]> = [[-0.52, 0, 0.42], [-0.58, 0.4, 0.8], [-0.3, 0.68, 1.12], [0.3, 0.68, 1.12], [0.58, 0.4, 0.8], [0.52, 0, 0.42]];
  for (const [end, x] of [[0, 0], [1, TEA_LONG]]) cut.forEach(([z, y, v], i) => s.point([x + (y > 0.5 ? (end ? -0.35 : 0.35) : 0), y, z], [end ? 0.3 : -0.3, y > 0.2 ? y : 0.1, z], grey(v), 1, strip(BOUGH.mass, i / 5), x * 0.12));
  for (let i = 0; i < 5; i++) s.tri(i, i + 1, i + 6), s.tri(i + 1, i + 7, i + 6);
  s.tri(0, 4, 1), s.tri(1, 3, 2), s.tri(1, 4, 3), s.tri(0, 5, 4);
  s.tri(6, 7, 10), s.tri(7, 8, 9), s.tri(7, 9, 10), s.tri(6, 10, 11);
  return s.done();
}
/** Every kind's shape, in the order of KINDS. */
export function* buildKinds(): Steps<THREE.BufferGeometry[]> {
  const make: Record<KindName, () => THREE.BufferGeometry | Steps<THREE.BufferGeometry>> = {
    cedar,
    pine,
    broad: () => round(41, 10.5, 3.2, 3.0, [[0.03, 0.62, 0.53, 2.0], [0.37, 0.62, 0.55, 2.0], [0.7, 0.62, 0.51, 2.05], [0.2, 0.36, 0.7, 2.0], [0.7, 0.34, 0.72, 1.95], [0.45, 0.04, 0.82, 1.85]], BARK, 0.84, { names: ['broadA', 'broadB'], size: 1.18, many: 8 }),
    maple: () => round(47, 7.6, 2.0, 2.8, [[0.03, 0.66, 0.5, 1.75], [0.37, 0.68, 0.53, 1.75], [0.7, 0.66, 0.47, 1.8], [0.2, 0.42, 0.69, 1.65], [0.7, 0.42, 0.67, 1.6], [0.45, 0.06, 0.83, 1.5]], BARK, 0.6, { names: ['maple'], size: 0.98, long: 1.35, low: -0.35, many: 8 }),
    cherry: () => round(53, 7.2, 1.7, 3.1, [[0.05, 0.68, 0.51, 1.8], [0.39, 0.7, 0.53, 1.8], [0.73, 0.68, 0.49, 1.85], [0.22, 0.42, 0.7, 1.7], [0.72, 0.42, 0.69, 1.7], [0.5, 0.06, 0.82, 1.5]], CHERRY_BARK, 0.66, { names: ['cherry'], size: 1.12, long: 1.12, tone: 1.06, many: 8 }),
    willow,
    bamboo,
    bush: () => grass(BUSH),
    tuft: () => grass(TUFT),
    plume: () => grass(PLUME),
    stone: () => stone(13, 5),
    rock: () => stone(29, 7),
    post,
    fence,
    mile,
    tea,
    rice: () => grass(RICE),
    swathe: () => grass(SWATHE),
  };
  const all: THREE.BufferGeometry[] = [];
  for (const name of KINDS) {
    const made = make[name]();
    all.push('next' in made ? yield* made : made);
    yield;
  }
  return all;
}
/** Drawn from both sides, and lit from above whichever is seen. */
export const THIN = new Set<number>([BUSH, TUFT, PLUME, FENCE, RICE, SWATHE]);
