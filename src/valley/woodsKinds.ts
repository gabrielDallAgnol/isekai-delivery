import * as THREE from 'three';
import type { Steps } from './woodsSteps';

/**
 * What grows in the valley, one kind after another: how each is built, close by, out of as few triangles as still read
 * as that tree. Every shape is made here in code, one thing of its usual size standing at 0, and is drawn many times
 * over (woods.ts). The same shapes are what the cards for further off are drawn from (woodsCards.ts), so that a tree
 * and its card are one tree.
 *
 * All of them are solid: no see-through leaves, which a phone would pay for once for each layer it looks through.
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

/** Always the same number, 0 to 1, for the same three. */
export const chance = (a: number, b: number, c: number): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 1597334677);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

type Rgb = readonly [number, number, number];
type P = readonly [number, number, number];
const grey = (v: number): Rgb => [v, v, v];

/** Gathers one shape. Colours are as the light finds them (linear); a leaf's is only how light it is, and the season gives it the rest. */
class Shape {
  pos: number[] = [];
  nrm: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  leaf: number[] = [];
  index: number[] = [];

  point(p: P, n: P, c: Rgb, leaf: number, u: number, v: number): number {
    const long = Math.hypot(...n) || 1;
    this.pos.push(...p);
    this.nrm.push(n[0] / long, n[1] / long, n[2] / long);
    this.col.push(...c);
    this.uv.push(u, v);
    this.leaf.push(leaf);
    return this.leaf.length - 1;
  }
  tri(a: number, b: number, c: number): void {
    this.index.push(a, b, c);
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
        this.point([p[0] + c * thick[k], p[1], p[2] + s * thick[k]], [c, 0.12, s], [colour[0] * shade, colour[1] * shade, colour[2] * shade], 0, (i / sides) * 0.7, p[1] * 0.22);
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
   * A clump of leaves: two uneven rings between a top and a foot. It is lit as part of the whole crown (whose middle is
   * given), so that a crown of several has one light side and one dark, and is darker underneath.
   */
  clump(mid: P, wide: number, high: number, crown: P, seed: number, sides = 6, tone = 1, flat = 0, sprays = 0): void {
    const ring = (y: number, r: number, turn: number, k: number): number => {
      const from = this.leaf.length;
      for (let i = 0; i <= sides; i++) {
        const j = i % sides;
        const a = ((j + turn) / sides) * Math.PI * 2;
        const out = r * (0.84 + 0.32 * chance(seed, k, j));
        const p: P = [mid[0] + Math.cos(a) * out * wide, mid[1] + (y + 0.12 * (chance(seed, k + 5, j) - 0.5)) * high, mid[2] + Math.sin(a) * out * wide];
        this.leafPoint(p, mid, crown, tone * (y > 0 ? 0.98 : 0.68), flat);
      }
      return from;
    };
    const top = this.leafPoint([mid[0], mid[1] + high, mid[2]], mid, crown, tone * 1.12, flat);
    const a = ring(0.42, 0.8, 0, 1);
    const b = ring(-0.3, 1, 0.5, 2);
    const foot = this.leafPoint([mid[0], mid[1] - high * 0.72, mid[2]], mid, crown, tone * 0.42, flat);
    // Sprays of leaves that stand off it, so that its edge against the sky is a crown's and not a ball's.
    for (let i = 0; i < sprays; i++) {
      const t = ((i + 0.6 * chance(seed, i, 21)) / sprays) * Math.PI * 2;
      const rise = -0.25 + 0.75 * chance(seed, i, 22);
      const [round, half] = [Math.sqrt(1 - rise * rise * 0.8), 0.34 + 0.16 * chance(seed, i, 23)];
      const at = (b: number, out: number, y: number): P => [mid[0] + Math.cos(t + b) * round * out * wide, mid[1] + y * high, mid[2] + Math.sin(t + b) * round * out * wide];
      const p = this.leafPoint(at(half, 0.8, rise + 0.16), mid, crown, tone * (0.86 + 0.2 * rise), flat);
      const q = this.leafPoint(at(-half, 0.8, rise + 0.1), mid, crown, tone * (0.86 + 0.2 * rise), flat);
      const r = this.leafPoint(at(0.1, 1.2, rise - 0.26), mid, crown, tone * 1.1, flat);
      this.tri(p, q, r);
    }
    for (let i = 0; i < sides; i++) {
      this.tri(top, a + i + 1, a + i);
      this.tri(a + i, a + i + 1, b + i);
      this.tri(a + i + 1, b + i + 1, b + i);
      this.tri(b + i, b + i + 1, foot);
    }
  }
  private leafPoint(p: P, mid: P, crown: P, tone: number, flat: number): number {
    const own: P = [p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]];
    const all: P = [p[0] - crown[0], p[1] - crown[1], p[2] - crown[2]];
    const [lo, la] = [Math.hypot(...own) || 1, Math.hypot(...all) || 1];
    return this.point(p, [own[0] / lo + (0.7 * all[0]) / la, own[1] / lo + (0.7 * all[1]) / la + flat, own[2] / lo + (0.7 * all[2]) / la], grey(tone), 1, (p[0] + p[1] * 0.45) * 0.36, (p[2] + p[1] * 0.85) * 0.36);
  }

  /** One storey of a cedar: a skirt with a torn hem, and its own dark underside. */
  skirt(top: number, hem: number, wide: number, points: number, turn: number, seed: number, tone: number): void {
    const lit: number[] = [];
    const dark: number[] = [];
    for (let i = 0; i <= points; i++) {
      const j = i % points;
      const a = ((j + turn) / points) * Math.PI * 2;
      const long = j % 2 ? 0.7 : 1;
      const r = wide * long * (0.86 + 0.28 * chance(seed, 1, j));
      const y = hem + (1 - long) * (top - hem) * 0.75 + (chance(seed, 2, j) - 0.5) * 0.5;
      const p: P = [Math.cos(a) * r, y, Math.sin(a) * r];
      lit.push(this.point(p, [Math.cos(a), 0.5, Math.sin(a)], grey(tone * (long === 1 ? 1.16 : 0.8)), 1, (i / points) * 3, y * 0.3));
      dark.push(this.point(p, [Math.cos(a), -0.2, Math.sin(a)], grey(0.46), 1, (i / points) * 3, y * 0.3));
    }
    for (let i = 0; i < points; i++) {
      const a = ((i + 0.5 + turn) / points) * Math.PI * 2;
      const tip = this.point([0, top, 0], [Math.cos(a), 0.7, Math.sin(a)], grey(tone * 0.72), 1, ((i + 0.5) / points) * 3, top * 0.3);
      this.tri(tip, lit[i + 1], lit[i]);
    }
    const under = this.point([0, hem + (top - hem) * 0.45, 0], [0, -1, 0], grey(0.3), 1, 0.5, 0.5);
    for (let i = 0; i < points; i++) this.tri(under, dark[i], dark[i + 1]);
  }

  done(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('leaf', new THREE.Float32BufferAttribute(this.leaf, 1));
    geo.setIndex(this.index);
    return geo;
  }
}

/** Wood, straw and stone, as linear colours. */
const CEDAR_BARK: Rgb = [0.115, 0.07, 0.048];
const RED_BARK: Rgb = [0.2, 0.1, 0.06];
export const BARK: Rgb = [0.105, 0.075, 0.055];
const CHERRY_BARK: Rgb = [0.12, 0.07, 0.06];
const STRAW: Rgb = [0.62, 0.45, 0.2];
const ROCK_GREY: Rgb = [0.2, 0.195, 0.185];

function cedar(): THREE.BufferGeometry {
  const s = new Shape();
  s.tube([[0, -0.6, 0], [0, 2, 0], [0, 9, 0]], [0.62, 0.42, 0.26], 5, CEDAR_BARK);
  const storeys = [[7.6, 2.7, 3.7], [10.8, 5.4, 3.35], [13.8, 8.4, 2.75], [16.6, 11.4, 2.05], [19, 14.2, 1.3]];
  storeys.forEach(([top, hem, wide], k) => s.skirt(top, hem, wide, k < 3 ? 10 : 8, k * 0.37, 11 + k, 0.86 + 0.07 * k));
  return s.done();
}

function pine(): THREE.BufferGeometry {
  const s = new Shape();
  s.tube([[0, -0.6, 0], [0.35, 2.6, 0.1], [-0.35, 5.6, -0.2], [0.5, 8.6, 0.2]], [0.4, 0.28, 0.22, 0.1], 5, RED_BARK);
  s.tube([[0.1, 4.0, 0], [2.6, 5.6, 0.7]], [0.13, 0.05], 3, RED_BARK, 0.9);
  s.tube([[-0.3, 5.2, -0.1], [-2.7, 6.9, -0.6]], [0.13, 0.05], 3, RED_BARK, 0.9);
  const crown: P = [0.1, 5.4, 0];
  const pads: Array<[P, number, number]> = [[[2.9, 6.0, 0.8], 1.9, 0.72], [[-3.0, 7.1, -0.7], 1.95, 0.74], [[0.7, 7.5, -1.7], 1.75, 0.66], [[0.2, 8.4, 1.5], 1.9, 0.74], [[0.6, 9.9, 0], 2.05, 1.0]];
  pads.forEach(([p, wide, high], k) => s.clump(p, wide, high, crown, 31 + k, 5, 0.92 + 0.05 * (k % 3), 0.5, 7));
  return s.done();
}

/** A round-headed tree: how many clumps, how far they stand out, how wide the whole is. */
function round(seed: number, high: number, fork: number, wide: number, clumps: Array<[number, number, number, number]>, bark: Rgb, squash = 0.8): THREE.BufferGeometry {
  const s = new Shape();
  const lean = (chance(seed, 1, 1) - 0.5) * 0.9;
  s.tube([[0, -0.6, 0], [lean * 0.4, fork, 0.1], [lean, high * 0.72, 0]], [0.034 * high, 0.024 * high, 0.008 * high], 5, bark);
  const crown: P = [lean, high * 0.52, 0];
  clumps.forEach(([a, out, y, r], k) => {
    const at: P = [lean + Math.cos(a * Math.PI * 2) * out * wide, y * high, Math.sin(a * Math.PI * 2) * out * wide];
    if (k < 2) s.tube([[lean * 0.4, fork, 0.1], [at[0] * 0.8, at[1] - r * 0.4, at[2] * 0.8]], [0.017 * high, 0.007 * high], 3, bark, 0.9);
    s.clump(at, r, r * squash, crown, seed + k, k ? 5 : 6, 0.9 + 0.06 * (k % 3), 0, k === 4 ? 9 : 8);
  });
  return s.done();
}

function willow(): THREE.BufferGeometry {
  const s = new Shape();
  s.tube([[0, -0.6, 0], [0.25, 3, 0], [-0.1, 6.2, 0.1]], [0.34, 0.24, 0.12], 5, BARK);
  const crown: P = [0, 5, 0];
  s.clump([0, 6.7, 0], 2.7, 1.5, crown, 71, 6, 1);
  // Its branches hang: strips in two rounds, the outer ones nearly to the ground, each lit on both sides.
  for (let i = 0; i < 15; i++) {
    const outer = i % 3 !== 0;
    const a = ((i + 0.4 * chance(7, i, 1)) / 15) * Math.PI * 2;
    const [r0, r1] = outer ? [2.1, 3.5] : [1.4, 2.2];
    const [top, foot] = [7.1 - 0.4 * chance(7, i, 2), (outer ? 2.0 : 3.0) + 1.6 * chance(7, i, 3)];
    const half = 0.17 + 0.05 * chance(7, i, 4);
    const at = (r: number, b: number, y: number): P => [Math.cos(b) * r, y, Math.sin(b) * r];
    const n: P = [Math.cos(a), 0.35, Math.sin(a)];
    const p = [
      s.point(at(r0, a - half * 1.6, top), n, grey(0.95), 1, 0, 0),
      s.point(at(r0, a + half * 1.6, top), n, grey(0.95), 1, 0.5, 0),
      s.point(at(r1, a - half, (top + foot) / 2 + 0.7), n, grey(1.05), 1, 0, 1),
      s.point(at(r1, a + half, (top + foot) / 2 + 0.7), n, grey(1.05), 1, 0.5, 1),
      s.point(at(r1 * 0.98, a, foot), n, grey(0.72), 1, 0.25, 2),
    ];
    s.tri(p[0], p[2], p[1]), s.tri(p[1], p[2], p[3]), s.tri(p[2], p[4], p[3]);
    s.tri(p[0], p[1], p[2]), s.tri(p[1], p[3], p[2]), s.tri(p[2], p[3], p[4]);
  }
  return s.done();
}

/** A stand of bamboo: a handful of bare poles that end in plumes and lean apart at the top. */
function bamboo(): THREE.BufferGeometry {
  const s = new Shape();
  const crown: P = [0, 8, 0];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + chance(9, i, 1);
    const r = 0.5 + 1.3 * chance(9, i, 2);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const high = 9.2 + 2.4 * chance(9, i, 3);
    const lean = 0.7 + 0.9 * chance(9, i, 4);
    const top: P = [x + Math.cos(a) * lean, high, z + Math.sin(a) * lean];
    // (Its poles are green all their length, and count as leaf: they turn with the year as the leaves do, which is not at all.)
    const from = s.leaf.length;
    s.tube([[x, -0.4, z], [x + Math.cos(a) * lean * 0.3, high * 0.55, z + Math.sin(a) * lean * 0.3], top], [0.075, 0.065, 0.03], 3, [1.0, 0.98, 0.72], 0.6);
    for (let k = from; k < s.leaf.length; k++) s.leaf[k] = 1;
    s.clump([top[0] + Math.cos(a) * 0.25, high - 1.2 - 0.5 * (i % 2), top[2] + Math.sin(a) * 0.25], 0.95 + 0.3 * chance(9, i, 5), 1.9, crown, 91 + i, 4, 0.86 + 0.08 * (i % 3), 0, 11);
  }
  return s.done();
}

/** Any of the round-headed ones in winter. */
export function bareTree(): THREE.BufferGeometry {
  const s = new Shape();
  const bark: Rgb = [0.12, 0.09, 0.075];
  s.tube([[0, -0.6, 0], [0.15, 2.6, 0], [-0.05, 5, 0.1]], [0.3, 0.22, 0.14], 5, bark);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.6 * chance(5, i, 1);
    const [y, out, up] = [2.8 + 0.42 * i, 1.7 + 0.5 * chance(5, i, 2), 2.4 + 0.9 * chance(5, i, 3)];
    const [c, sn] = [Math.cos(a), Math.sin(a)];
    const elbow: P = [c * out, y + up * 0.62, sn * out];
    s.tube([[0.1, y, 0], elbow], [0.12, 0.07], 3, bark, 0.9);
    for (let k = 0; k < 3; k++) {
      const b = a + (k - 1) * 0.75 + 0.3 * (chance(5, i, 6 + k) - 0.5);
      const far = 1.7 + 0.8 * chance(5, i, 9 + k);
      s.tube([elbow, [elbow[0] + Math.cos(b) * far, elbow[1] + 1.2 + 1.2 * chance(5, i, 12 + k), elbow[2] + Math.sin(b) * far]], [0.055, 0], 3, bark, 1);
    }
  }
  return s.done();
}

/** What the picture of each grass shows, metres: a tuft, a stand of silver grass, a length of rice and of high grass. */
export const GRASS_BOX: Record<number, { wide: number; high: number }> = {};
/** A bush for its picture: leaves by the hundred, over a dark middle, the upper ones light. */
function leafy(s: Shape, wide: number, high: number): THREE.BufferGeometry {
  for (let i = 0; i < 420; i++) {
    const own = (k: number) => chance(BUSH, i, k);
    // (Three humps, the middle one the highest.)
    const hump = Math.floor(own(1) * 3);
    const [mx, r, tall] = [[-0.27, 0.22, 0.68], [0.02, 0.27, 0.93], [0.28, 0.2, 0.6]][hump];
    const [a, out] = [own(2) * Math.PI, Math.sqrt(own(3))];
    const [x, y, deep] = [(mx + Math.cos(a) * out * r) * wide, 0.05 + Math.sin(a) * out * tall * high * 0.9, i / 420 + own(4)];
    const [turn, long] = [own(5) * Math.PI * 2, 0.085 + 0.06 * own(6)];
    const [c, q] = [Math.cos(turn) * long, Math.sin(turn) * long];
    const tone = (0.42 + 0.62 * (y / high)) * (0.6 + 0.35 * deep) * (0.85 + 0.35 * own(7));
    // (How much it faces up is what the snow goes by: it lies on the uppermost leaves of each hump.)
    const up = Math.min(1, Math.max(0, Math.sin(a) * out * 1.05 - 0.25 + 0.2 * own(10)));
    const n: P = [Math.sqrt(1 - up * up), up, 0];
    const p = [[x - c, y - q], [x + q * 0.55, y - c * 0.55], [x + c, y + q], [x - q * 0.55, y + c * 0.55]].map(([u, v]) => s.point([u, Math.max(0, v), deep], n, grey(tone), 1, own(8), own(9)));
    s.tri(p[0], p[1], p[2]), s.tri(p[0], p[2], p[3]);
  }
  return s.done();
}
/** A grass as it is drawn for its picture, blade by blade, seen from the front with its foot in the middle. (woodsCards.ts; close by it is that picture, on two or four triangles.) */
export function grassShape(kind: number): THREE.BufferGeometry {
  const s = new Shape();
  const { wide, high } = GRASS_BOX[kind];
  if (kind === BUSH) return leafy(s, wide, high);
  const [blades, thick, leans, spread] = kind === RICE ? [150, 0.045, 0.2, 1] : kind === SWATHE ? [190, 0.05, 0.4, 1] : kind === PLUME ? [44, 0.05, 0.55, 0.62] : [26, 0.03, 0.32, 0.6];
  const plumed = kind === SWATHE ? 34 : kind === PLUME ? 9 : 0;
  const tall = plumed ? 0.7 : 0.97;
  const curve = (x: number, z: number, up: number, lean: number, w: number, foot: number, tip: number) => {
    // Three triangles: up, and over. (They are told as facing aside, so that no snow is drawn on them.)
    const at = (t: number): P => [x + lean * t * t, up * (t - 0.12 * Math.abs(lean) * t * t), z];
    const n: P = [1, 0.1, 0];
    const [m, e] = [at(0.6), at(1)];
    const a = s.point([x - w / 2, 0, z], n, grey(foot), 1, 0, 0);
    const b = s.point([x + w / 2, 0, z], n, grey(foot), 1, 0.1, 0);
    const c = s.point([m[0] - w * 0.4, m[1], z], n, grey((foot + tip) / 2), 1, 0, 0.1);
    const d = s.point([m[0] + w * 0.4, m[1], z], n, grey((foot + tip) / 2), 1, 0.1, 0.1);
    const t = s.point(e, n, grey(tip), 1, 0.05, 0.2);
    s.tri(a, b, c), s.tri(b, d, c), s.tri(c, d, t);
  };
  for (let i = 0; i < blades; i++) {
    const own = (n: number) => chance(kind, i, n);
    const x = ((i + own(1)) / blades - 0.5) * (wide - 0.2) * spread;
    // (A tuft is highest in its middle and falls apart to its sides.)
    const out = spread < 1 ? x / (wide * 0.5 * spread) : 0;
    const deep = own(2);
    curve(x, deep, high * tall * (0.55 + 0.45 * own(3)) * (1 - 0.35 * out * out), (out * 0.55 + (own(4) - 0.5)) * leans * (kind === RICE || kind === TUFT ? 1 : 1.3), thick * (0.7 + 0.6 * own(5)), 0.38 + 0.2 * deep, (0.82 + 0.3 * own(6)) * (0.75 + 0.35 * deep));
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
/** The picture stood up on the ground: along x from 0, or two of them crossed about the middle. Whoever dresses it knows where on the sheet it is. */
function grass(kind: number): THREE.BufferGeometry {
  const s = new Shape();
  const { wide, high } = GRASS_BOX[kind];
  const crossed = kind === PLUME || kind === TUFT || kind === BUSH;
  for (const a of kind === BUSH ? [0.2, 1.25, 2.3] : crossed ? [0.3, 1.87] : [0]) {
    const [c, q] = [Math.cos(a) * wide, Math.sin(a) * wide];
    const from = crossed ? -0.5 : 0;
    const p = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => s.point([(from + u) * c, v * high, (from + u) * q], [0, 1, 0], grey(1), 1, u, v));
    s.tri(p[0], p[1], p[2]), s.tri(p[1], p[3], p[2]);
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
      s.point([Math.cos(a) * out, yy, Math.sin(a) * out * 0.82], [Math.cos(a), k ? 0.7 : 0.05, Math.sin(a)], [ROCK_GREY[0] * v, ROCK_GREY[1] * v, ROCK_GREY[2] * v], 0, (i / sides) * 2, yy);
    }
    return from;
  };
  const a = ring(-0.15, 1, 0);
  const b = ring(0.52, 0.74, 1);
  const top = s.point([0.08, 0.7, 0], [0.1, 1, 0], [ROCK_GREY[0] * 1.35, ROCK_GREY[1] * 1.35, ROCK_GREY[2] * 1.35], 0, 0.5, 0.5);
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
    const p = [[0, y - 0.05], [FENCE_LONG, y - 0.05], [0, y + 0.05], [FENCE_LONG, y + 0.05]].map(([x, h]) => s.point([x, h, 0], [0, 0.9, 0.4], c, 0, x * 0.3, h));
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
  for (const [end, x] of [[0, 0], [1, TEA_LONG]]) cut.forEach(([z, y, v], i) => s.point([x + (y > 0.5 ? (end ? -0.35 : 0.35) : 0), y, z], [end ? 0.3 : -0.3, y > 0.2 ? y : 0.1, z], grey(v), 1, x * 0.28, i * 0.3));
  for (let i = 0; i < 5; i++) s.tri(i, i + 1, i + 6), s.tri(i + 1, i + 7, i + 6);
  s.tri(0, 4, 1), s.tri(1, 3, 2), s.tri(1, 4, 3), s.tri(0, 5, 4);
  s.tri(6, 7, 10), s.tri(7, 8, 9), s.tri(7, 9, 10), s.tri(6, 10, 11);
  return s.done();
}
/** Every kind's shape, in the order of KINDS. */
export function* buildKinds(): Steps<THREE.BufferGeometry[]> {
  const make: Record<KindName, () => THREE.BufferGeometry> = {
    cedar,
    pine,
    broad: () => round(41, 10.5, 3.2, 3.0, [[0.05, 0.75, 0.6, 2.5], [0.55, 0.72, 0.56, 2.35], [0.3, 0.7, 0.68, 2.15], [0.8, 0.72, 0.7, 2.2], [0, 0.05, 0.84, 2.4]], BARK),
    maple: () => round(47, 7.6, 2.0, 2.8, [[0.1, 0.8, 0.55, 2.0], [0.58, 0.85, 0.5, 1.95], [0.35, 0.65, 0.66, 1.75], [0.85, 0.75, 0.64, 1.8], [0, 0.05, 0.83, 1.75]], BARK, 0.66),
    cherry: () => round(53, 7.2, 1.7, 3.1, [[0.15, 0.85, 0.56, 2.15], [0.62, 0.85, 0.54, 2.2], [0.4, 0.6, 0.7, 1.9], [0.9, 0.75, 0.66, 1.95], [0, 0.05, 0.84, 1.75]], CHERRY_BARK, 0.62),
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
    all.push(make[name]());
    yield;
  }
  return all;
}
/** Drawn from both sides, and lit from above whichever is seen. */
export const THIN = new Set<number>([BUSH, TUFT, PLUME, FENCE, RICE, SWATHE]);
