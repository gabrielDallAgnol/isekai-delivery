import * as THREE from 'three';
import { skyUniforms } from '../look/sky';
import { FIRELIT, FIRES } from '../look/lamplight';
import { SEASON_GROUND, SNOW } from '../look/season';
import { toonMaterial } from '../look/toon';
import type { Block, Post } from '../car/labDrive';
import { CANE, cloud, LEAVES, NEEDLES, RED_LEAVES, type Clump, type Leafy } from './greens';
import { atOnce, type Work } from './paceWork';
import { DECK, DECKED, PAINT_PARS, paintUniforms, STONED, WETTED } from './landmarksPaint';
import type { Obstacles } from './part';
import { LIT_PAPER } from '../town/lights';

/**
 * What the bridges and the stand-ins for the sights are put together with (landmarks.ts): boxes, posts, beams, curved
 * roofs, rocks and ropes, all written into one growing list of corners that wear one material. So a whole
 * neighbourhood is one thing to draw, whatever stands in it.
 *
 * Nothing has a picture on it: colour is by the corner. Its fourth number says what kind of surface it is: 1 is plain, 0 is
 * a lamp (paper that glows in the evening), three quarters is leaves that turn in autumn, and nine tenths is beaten earth with its
 * patches and pebbles (a little more: where wheels go, which shows in the snow too). STILL is water with the sky in it, HOT is
 * hot water, on which no snow lies, FALLING is a fall, and TURF is grass that turns with the seasons as the ground does. A
 * hair under 1 are the four that are drawn on when they are near: STONEWORK, TIMBER, TILES and SHINGLES.
 *
 * The ink lines are drawn by the shader along the edges of each face, a pen's width wherever it stands, and cost no
 * triangles: every corner says how far across its face it is, and each face which of its edges are drawn. An edge that
 * only cuts a round thing or a long roof into pieces is not one of them.
 *
 * The underside of a box is left out unless it is asked for: nobody lies on their back under a stone.
 */

export type Point = readonly [number, number, number];
/** Red, green, blue as light is counted (not as a screen is told), and the kind of surface. */
export type Paint = readonly [number, number, number, number];

/** Kinds of surface (see above): fitted stone, sawn wood and roof tiles. */
const STONEWORK = 249 / 255;
const TIMBER = 251 / 255;
export const TILES = 253 / 255;
/** Bark and split wood, laid in courses on a roof. */
export const SHINGLES = 254 / 255;
/** And those that other files paint with: by their names, for a number written by hand once grew rice in the hot springs. */
export const [STILL, HOT, FALLING, TURF] = [0.3, 0.37, 0.5, 0.6];

/** Which edges of a face are inked: where across it is 0 and 1, and where up it is 0 and 1. ROUND is for what has no edge there, but turns away from the eye. */
const [LEFT, RIGHT, FOOT, HEAD, ROUND] = [1, 2, 4, 8, 16];
const ALL = LEFT | RIGHT | FOOT | HEAD;

const paints = new Map<number, Paint>();
const mixing = new THREE.Color();
/** A colour, by its name on the screen; `kind` as above. */
export function paint(hex: number, kind = 1): Paint {
  const key = hex * 4 + kind * 2;
  let made = paints.get(key);
  if (!made) paints.set(key, (made = [mixing.set(hex).r, mixing.g, mixing.b, kind]));
  return made;
}

/** The valley's own colours. White is warm ivory, never pure white; red lacquer is a warm vermilion. */
export const C = {
  red: paint(0xc4553a),
  redDeep: paint(0x8f3d2b),
  /** Boards that were tarred against the salt, long ago. */
  tarred: paint(0x5c483d, TIMBER),
  /** Forged iron: hinges, bands and studs. */
  iron: paint(0x37373d),
  black: paint(0x2f2826, TIMBER),
  ivory: paint(0xf1e8d6),
  ivoryDim: paint(0xd9cfbb),
  timber: paint(0x5a4231, TIMBER),
  timberDark: paint(0x4a372b, TIMBER),
  timberPale: paint(0x8d7354, TIMBER),
  plank: paint(0x8d7860, TIMBER),
  plankOld: paint(0x7f7363, TIMBER),
  /** The same on a bridge, where wheels go over it (landmarksPaint.ts). */
  deck: paint(0x97806a, DECK),
  deckOld: paint(0x867867, DECK),
  earth: paint(0xb29a74, 0.88),
  /** Where wheels have gone over it. */
  rut: paint(0x9c8562, 0.94),
  stone: paint(0x8f8a80, STONEWORK),
  stonePale: paint(0xaaa392, STONEWORK),
  stoneDark: paint(0x5f5d5a, STONEWORK),
  basalt: paint(0x55504e),
  tile: paint(0x5e6672, TILES),
  tileDark: paint(0x474d58),
  ridge: paint(0xc9c7bf),
  bark: paint(0x6d5442),
  /** The upper part of a red pine's trunk. */
  barkRed: paint(0x8e5a3e),
  /** The same laid on a roof. */
  barkLaid: paint(0x7d5f49, SHINGLES),
  thatch: paint(0xb09464),
  thatchEdge: paint(0x86704e),
  copper: paint(0x5e9382),
  bronze: paint(0x9a7a3c),
  gold: paint(0xe2b13c),
  goldDim: paint(0xb98a2c),
  paper: paint(0xf4ead2),
  lamp: paint(0xf2dcae, 0),
  rope: paint(0xd2b87e),
  vine: paint(0x5f6b3c),
  leaf: paint(0x5c7f3e),
  leafDark: paint(0x3f5f35),
  pine: paint(0x41643c),
  pineDark: paint(0x2f4a31),
  bamboo: paint(0x86a04c),
  /** Green, and red in autumn. */
  maple: paint(0x64803d, 0.75),
  mapleLow: paint(0x43592f, 0.75),
  /** Hanging flowers: they turn with the leaves in autumn, and in winter only their dry stalks and pods are left. */
  violet: paint(0x8a72c0, 0.69),
  violetPale: paint(0xb8a4de, 0.69),
  /** The leaves over them: dry in winter, where a maple's in this kit stay as they were. */
  arbour: paint(0x64803d, 0.69),
  moss: paint(0x62753f),
  water: paint(0x4f7f86),
  hot: paint(0x9fd0c6, HOT),
  fall: paint(0xe2eef0, FALLING),
  /**
   * Water that stands quite still and shallow, with the sky in it: a rice field, a pond. Its colour is not what is seen: its red says how thick
   * rice stands in it, by the season (0 none, 1 no water to be seen).
   */
  still: paint(0x003040, STILL),
  stillYoung: paint(0x803040, STILL),
  stillThick: paint(0xff3040, STILL),
  cloth: paint(0xb5392c),
  hollow: paint(0x1d1917),
} as const;

/** Which of these are leaves, and of what. */
const LEAVES_OF = new Map<Paint, Leafy>([[C.pine, NEEDLES], [C.leaf, LEAVES], [C.leafDark, LEAVES], [C.maple, RED_LEAVES], [C.bamboo, CANE], [C.arbour, LEAVES]]);
/** The dark inside a crown. */
const HEART = paint(0x26361f);
const SCALE = new THREE.Vector3();

/** A dice throw that is always the same for the same place. */
export function chance(x: number, z: number, k = 0): number {
  let h = (Math.imul(Math.round(x * 16), 374761393) ^ Math.imul(Math.round(z * 16), 668265263) ^ Math.imul(k + 1, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How a roof with four slopes is made. Sizes are half of what they measure. */
export interface Hip {
  /** The eaves: half along x and z, and their height. */
  w: number;
  d: number;
  y: number;
  /** The upper end of the slopes. */
  w1: number;
  d1: number;
  y1: number;
  /** How far the corners turn up. */
  curl?: number;
  /** 0 is a straight slope, 1 one that lies flat at the eaves and stands at the top. */
  sag?: number;
  /** Strips along each side and up each slope. */
  cols?: number;
  rows?: number;
  thick?: number;
  /** Half the walls it stands on: the underside runs in to them. */
  wallW?: number;
  wallD?: number;
}
export interface RoofPaints {
  top: Paint;
  edge: Paint;
  under: Paint;
}

const EVEN = [1, 1] as const;
const UP = [1.06, 1.06] as const;
const DOWN = [0.36, 0.36] as const;

export class Kit {
  private at = new Float32Array(3 * 2048);
  private way = new Int8Array(4 * 2048);
  private tint = new Uint8Array(4 * 2048);
  /** How far across and up its face a corner is (0 or 255), and how wide and high that face is (tenths of a metre). */
  private face = new Uint8Array(4 * 2048);
  private index = new Uint32Array(3 * 2048);
  /** Which edges of the faces being made are inked. */
  private inked = ALL;
  corners = 0;
  private marks = 0;
  /** Where the thing being made stands and how it is turned: its front is +z before that. */
  private ox = 0;
  private oy = 0;
  private oz = 0;
  private cos = 1;
  private sin = 0;
  private turn = 0;
  /** How much larger than it is written the thing being made is: places, heights and all. */
  size = 1;
  constructor(
    /** Who is told what the car runs into; nobody, once it has been said. */
    private obstacles: Obstacles | null,
    /** The height of the ground at a place in the world. */
    readonly ground: (x: number, z: number) => number
  ) {}
  /** Leaves are painted boughs (greens.ts); on the plain version, for from far off, they are the flat pads they stand for. */
  leafy = true;
  readonly greens: Clump[] = [];
  /** What is to be done when the thing is let go of again: the foam round it goes too. */
  readonly undo: Array<() => void> = [];
  get tells(): boolean {
    return this.obstacles !== null;
  }

  /** Stand here, turned so (radians, anticlockwise from above). */
  stand(x: number, y: number, z: number, turn = 0): this {
    [this.ox, this.oy, this.oz, this.turn] = [x, y, z, turn];
    this.cos = Math.cos(turn);
    this.sin = Math.sin(turn);
    return this;
  }
  /** Go on from so much higher up, or from lower down again. */
  raise(by: number): void {
    this.oy += by * this.size;
  }
  /** Do something in a place of its own, within the one stood in now. */
  within(x: number, y: number, z: number, turn: number, make: () => void): void {
    const was = [this.ox, this.oy, this.oz, this.turn] as const;
    const at = this.world(x, z);
    this.stand(at[0], was[1] + y * this.size, at[1], was[3] + turn);
    make();
    this.stand(...was);
  }
  /** A place in the thing's own space, in the world's. */
  world(x: number, z: number): [number, number] {
    return [this.ox + (x * this.cos + z * this.sin) * this.size, this.oz + (z * this.cos - x * this.sin) * this.size];
  }
  /** How it is turned: radians, anticlockwise from above. */
  get facing(): number {
    return this.turn;
  }
  /** The ground at a place in the thing's own space, as a height in that space. */
  floor(x: number, z: number): number {
    return (this.ground(...this.world(x, z)) - this.oy) / this.size;
  }

  // ---- What the car runs into.
  stopPost(x: number, z: number, radius: number): Post | null {
    if (!this.obstacles) return null;
    const [wx, wz] = this.world(x, z);
    const post = { x: wx, z: wz, radius: radius * this.size };
    this.obstacles.post(post);
    return post;
  }
  /** `tall`: higher than the camera, which is then kept out of it. */
  stopBox(x: number, z: number, halfW: number, halfD: number, turn = 0, tall = false): Block | null {
    if (!this.obstacles) return null;
    const [wx, wz] = this.world(x, z);
    const block = { x: wx, z: wz, halfW: halfW * this.size, halfD: halfD * this.size, angle: this.turn + turn, tall };
    this.obstacles.block(block);
    return block;
  }

  // ---- Corners and faces.
  private room(corners: number, marks: number): void {
    if ((this.corners + corners) * 3 > this.at.length) {
      const n = Math.max(this.at.length / 3 * 2, this.corners + corners);
      const [at, way, tint, face] = [new Float32Array(n * 3), new Int8Array(n * 4), new Uint8Array(n * 4), new Uint8Array(n * 4)];
      at.set(this.at);
      way.set(this.way);
      tint.set(this.tint);
      face.set(this.face);
      [this.at, this.way, this.tint, this.face] = [at, way, tint, face];
    }
    if (this.marks + marks > this.index.length) {
      const index = new Uint32Array(Math.max(this.index.length * 2, this.marks + marks));
      index.set(this.index);
      this.index = index;
    }
  }
  private corner(p: Point, nx: number, ny: number, nz: number, c: Paint, shade: number, u = 0.5, v = 0.5, wide = 0, high = 0): number {
    const k = this.corners++;
    const { cos, sin, size } = this;
    this.at[k * 3] = this.ox + (p[0] * cos + p[2] * sin) * size;
    this.at[k * 3 + 1] = this.oy + p[1] * size;
    this.at[k * 3 + 2] = this.oz + (p[2] * cos - p[0] * sin) * size;
    this.way[k * 4] = (nx * cos + nz * sin) * 127;
    this.way[k * 4 + 1] = ny * 127;
    this.way[k * 4 + 2] = (-nx * sin + nz * cos) * 127;
    this.way[k * 4 + 3] = this.inked;
    this.face[k * 4] = u * 255;
    this.face[k * 4 + 1] = v * 255;
    this.face[k * 4 + 2] = Math.min(255, wide * 10);
    this.face[k * 4 + 3] = Math.min(255, high * 10);
    // (What is in the shade is cool: its blue is the last to go.)
    this.tint[k * 4] = Math.min(255, Math.round(c[0] * shade * 255));
    this.tint[k * 4 + 1] = Math.min(255, Math.round(c[1] * shade * 255));
    this.tint[k * 4 + 2] = Math.min(255, Math.round(c[2] * (shade < 1 ? 0.18 + 0.82 * shade : shade) * 255));
    this.tint[k * 4 + 3] = c[3] * 255;
    return k;
  }
  private mark(a: number, b: number, c: number): void {
    this.index[this.marks++] = a;
    this.index[this.marks++] = b;
    this.index[this.marks++] = c;
  }
  /** Do something with only these edges of its faces inked. */
  private inkOnly(edges: number, make: () => void): void {
    const was = this.inked;
    this.inked = edges;
    make();
    this.inked = was;
  }
  /** Do something without ink: leaves, and what is only a piece of a smooth thing. */
  plain(make: () => void): void {
    this.inkOnly(0, make);
  }
  /**
   * How much light a face has at its foot and at its head, by how it stands: laid into its corners, for what is always so
   * whatever the hour. An upright one is dark at its foot, the more the taller it is; a white wall is darkest at its head,
   * because over every white wall there is an eave; what looks up has all the light and what looks down hardly any.
   */
  private formed(ny: number, high: number, tone: Paint): readonly [foot: number, head: number] {
    // (A paper window: its light stands on the floor behind it. Leaves, water and the ground have their own ways.)
    if (tone === C.lamp && high > 0.45 && Math.abs(ny) < 0.3) return [1.02, 0.7];
    if (tone[3] < 0.97) return EVEN;
    if (ny > 0.55) return UP;
    if (ny < -0.3) return DOWN;
    const tall = Math.min(1, Math.max(0, (high - 0.15) / 2.6));
    if (tone === C.ivory || tone === C.ivoryDim) return tall < 0.12 ? EVEN : [0.96, 1 - 0.62 * tall];
    return [1 - 0.24 * Math.min(1, high / 0.3) - 0.34 * tall, 1.05 + 0.08 * tall];
  }
  /** A flat face of four corners, anticlockwise as seen, the first two its foot. `head`: how light it is at its other two, if that is not as `formed` has it. */
  quad(a: Point, b: Point, c: Point, d: Point, tone: Paint, shade = 1, head?: number): void {
    const [ux, uy, uz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const [vx, vy, vz] = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const long = Math.hypot(nx, ny, nz) || 1;
    nx /= long;
    ny /= long;
    nz /= long;
    this.room(4, 6);
    const wide = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const high = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    const form = head === undefined ? this.formed(ny, Math.max(a[1], b[1], c[1], d[1]) - Math.min(a[1], b[1], c[1], d[1]), tone) : null;
    // (A timber laid upright or a face begun at its head: its foot is whichever end is the lower one.)
    const over = form && a[1] + b[1] > c[1] + d[1] + 0.01;
    const low = form ? shade * form[over ? 1 : 0] : shade;
    const top = form ? shade * form[over ? 0 : 1] : head!;
    let light = [low, low, top, top];
    // (The side of a beam that lies, or leans no more than a roof does: it is light along its upper edge and dark along its
    // lower one from end to end, and not darker toward one end, or a long beam made of pieces is a saw.)
    if (form && Math.abs(ny) < 0.55 && form !== EVEN && Math.abs(d[1] - a[1]) < 0.7 * high) {
      const [foot, brow] = [0.74 * shade, 1.06 * shade];
      const lean = b[1] - a[1];
      light = Math.abs(lean) < 0.02 ? [shade, shade, shade, shade] : lean > 0 ? [foot, brow, brow, foot] : [brow, foot, foot, brow];
    }
    const k = this.corner(a, nx, ny, nz, tone, light[0], 0, 0, wide, high);
    this.corner(b, nx, ny, nz, tone, light[1], 1, 0, wide, high);
    this.corner(c, nx, ny, nz, tone, light[2], 1, 1, wide, high);
    this.corner(d, nx, ny, nz, tone, light[3], 0, 1, wide, high);
    this.mark(k, k + 1, k + 2);
    this.mark(k, k + 2, k + 3);
  }
  tri(a: Point, b: Point, c: Point, tone: Paint, shade = 1): void {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const long = Math.hypot(nx, ny, nz) || 1;
    this.room(3, 3);
    const k = this.corner(a, nx / long, ny / long, nz / long, tone, shade);
    this.corner(b, nx / long, ny / long, nz / long, tone, shade);
    this.corner(c, nx / long, ny / long, nz / long, tone, shade);
    this.mark(k, k + 1, k + 2);
  }
  /** The same seen from both sides: paper, cloth. */
  sheet(a: Point, b: Point, c: Point, d: Point, tone: Paint, shade = 1): void {
    this.quad(a, b, c, d, tone, shade);
    this.quad(d, c, b, a, tone, shade);
  }

  // ---- Solids.
  /** A box `w` by `h` by `d`, its foot's middle at (x, y, z). `turn` is about its own middle. With an underside only if asked. */
  box(c: Paint, w: number, h: number, d: number, x: number, y: number, z: number, turn = 0, under = false, shade = 1): void {
    this.taper(c, w, d, w, d, h, x, y, z, turn, under, shade);
  }
  /** The same with a top of another size. */
  taper(c: Paint, w0: number, d0: number, w1: number, d1: number, h: number, x: number, y: number, z: number, turn = 0, under = false, shade = 1): void {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const p = (sx: number, sz: number, up: number): Point => {
      const [px, pz] = [(sx * (up ? w1 : w0)) / 2, (sz * (up ? d1 : d0)) / 2];
      return [x + px * cos + pz * sin, y + (up ? h : 0), z - px * sin + pz * cos];
    };
    const foot = [p(-1, 1, 0), p(1, 1, 0), p(1, -1, 0), p(-1, -1, 0)];
    const top = [p(-1, 1, 1), p(1, 1, 1), p(1, -1, 1), p(-1, -1, 1)];
    for (let i = 0; i < 4; i++) this.quad(foot[i], foot[(i + 1) % 4], top[(i + 1) % 4], top[i], c, shade);
    this.quad(top[0], top[1], top[2], top[3], c, shade);
    if (under) this.quad(foot[3], foot[2], foot[1], foot[0], c, shade);
  }
  /** A squared timber from one place to another, `w` across and `h` tall, its middle line on the two. `ends`: its cut ends too. */
  beam(c: Paint, a: Point, b: Point, w: number, h: number, ends = true, shade = 1): void {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const flat = Math.hypot(dx, dz);
    const long = Math.hypot(flat, dy) || 1;
    // (Across is level; up is square to both.)
    const [sx, sz] = flat > 1e-4 ? [dz / flat, -dx / flat] : [1, 0];
    const [ux, uy, uz] = flat > 1e-4 ? [(-dx / flat) * (dy / long), flat / long, (-dz / flat) * (dy / long)] : [0, 0, 1];
    const p = (o: Point, s: number, u: number): Point => [o[0] + (sx * s * w) / 2 + (ux * u * h) / 2, o[1] + (uy * u * h) / 2, o[2] + (sz * s * w) / 2 + (uz * u * h) / 2];
    const A = [p(a, -1, -1), p(a, 1, -1), p(a, 1, 1), p(a, -1, 1)];
    const B = [p(b, -1, -1), p(b, 1, -1), p(b, 1, 1), p(b, -1, 1)];
    // (Straight up is the one way in which those two lie the other way round.)
    const plain = flat > 1e-4 || dy < 0;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      if (plain) this.quad(A[i], A[j], B[j], B[i], c, shade);
      else this.quad(A[j], A[i], B[i], B[j], c, shade);
    }
    if (ends) {
      if (plain) (this.quad(A[3], A[2], A[1], A[0], c, shade), this.quad(B[0], B[1], B[2], B[3], c, shade));
      else (this.quad(A[0], A[1], A[2], A[3], c, shade), this.quad(B[3], B[2], B[1], B[0], c, shade));
    }
  }
  /** A rail from one place to another: what is seen of it from above and from both sides, and no more. */
  rail(c: Paint, a: Point, b: Point, w: number, h: number, shade = 1): void {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const flat = Math.hypot(dx, dz) || 1;
    const [sx, sz] = [((-dz / flat) * w) / 2, ((dx / flat) * w) / 2];
    const p = (o: Point, s: number, up: number): Point => [o[0] + sx * s, o[1] + up, o[2] + sz * s];
    this.quad(p(a, 1, 0), p(b, 1, 0), p(b, 1, h), p(a, 1, h), c, shade);
    this.quad(p(b, -1, 0), p(a, -1, 0), p(a, -1, h), p(b, -1, h), c, shade);
    this.quad(p(a, 1, h), p(b, 1, h), p(b, -1, h), p(a, -1, h), c, shade * 1.06);
  }
  /** A round post, thinner or thicker at its top, which may lean. Shaded round. */
  rod(c: Paint, r0: number, r1: number, h: number, x: number, y: number, z: number, n = 7, cap = true, leanX = 0, leanZ = 0, shade = 1): void {
    this.room(n * 2 + 2 + n, n * 9);
    const slope = (r0 - r1) / (h || 1);
    const first = this.corners;
    const was = this.inked;
    if (was) this.inked = FOOT | HEAD | ROUND;
    const form = this.formed(0, h, c);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const [s, k] = [Math.sin(a), Math.cos(a)];
      const long = Math.hypot(1, slope);
      this.corner([x + s * r0, y, z + k * r0], s / long, slope / long, k / long, c, shade * form[0], i / n, 0, r0 * 6, h);
      this.corner([x + leanX + s * r1, y + h, z + leanZ + k * r1], s / long, slope / long, k / long, c, shade * form[1], i / n, 1, r0 * 6, h);
    }
    for (let i = 0; i < n; i++) {
      const k = first + i * 2;
      this.mark(k, k + 2, k + 3);
      this.mark(k, k + 3, k + 1);
    }
    this.inked = was;
    if (!cap) return;
    const top = this.corners;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.corner([x + leanX + Math.sin(a) * r1, y + h, z + leanZ + Math.cos(a) * r1], 0, 1, 0, c, shade);
    }
    for (let i = 1; i + 1 < n; i++) this.mark(top, top + i, top + i + 1);
  }
  /** A cushion of leaves: domed above and nearly flat below. */
  pad(c: Paint, low: Paint, x: number, y: number, z: number, r: number, h: number, n = 7, seed = 0): void {
    const leaves = this.leafy && LEAVES_OF.get(c);
    if (leaves) {
      // (What is left of it is the dark heart, which throws its shadow.)
      this.greens.push(cloud(leaves, new THREE.Matrix4().makeRotationY(this.turn).scale(SCALE.setScalar(this.size)).setPosition(this.ox, this.oy, this.oz), this.size, x, y, z, r, h, seed));
      [c, low, r, h, n] = [low, HEART, r * 0.56, h * 0.66, 6];
    }
    const was = this.inked;
    this.inked = 0;
    const ring = (share: number, up: number): Point[] =>
      Array.from({ length: n }, (_, i) => {
        const a = ((i + 0.5 * share) / n) * Math.PI * 2;
        const wide = r * share * (0.82 + 0.36 * chance(x + i * 3.1, z + seed, i));
        return [x + Math.sin(a) * wide, y + up * h, z + Math.cos(a) * wide];
      });
    const [rim, brow] = [ring(1, 0), ring(0.66, 0.68)];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.quad(rim[i], rim[j], brow[j], brow[i], c, 0.86 + 0.16 * chance(x, z + i, seed));
      this.tri(brow[i], brow[j], [x, y + h, z], c, 1.08);
      this.tri(rim[j], rim[i], [x, y - h * 0.22, z], low);
    }
    this.inked = was;
  }
  /** A lump of rock, or a clipped bush: `n` round and `rows` high, each face a little lighter or darker. */
  rock(c: Paint, x: number, y: number, z: number, rx: number, ry: number, rz: number, seed = 1, n = 7, rows = 3, rough = 0.32, top?: Paint): void {
    const rings: Point[][] = [];
    for (let j = 0; j <= rows; j++) {
      // (Rounded over: the rings lie closer together toward the top.)
      const up = Math.sin((j / rows) * Math.PI * 0.5);
      const wide = Math.sqrt(Math.max(0, 1 - up ** 2.4)) * (1 - 0.08 * up);
      rings.push(
        Array.from({ length: n }, (_, i) => {
          const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2;
          const r = wide * (1 - rough / 2 + rough * chance(seed + i * 5.3, j * 7.7 + seed, i + j * 13));
          return [x + Math.sin(a) * rx * r, y + ry * up * (1 - rough * 0.25 * chance(seed + i, j, 5)), z + Math.cos(a) * rz * r];
        })
      );
    }
    const was = this.inked;
    this.inked = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        const shade = (0.62 + (0.46 * (j + 0.5)) / rows) * (0.84 + 0.3 * chance(seed + i * 2.7, j * 3.3 + seed, 9));
        const tone = top && j === rows - 1 ? top : c;
        if (j === rows - 1) this.tri(rings[j][i], rings[j][k], [x, y + ry, z], tone, shade);
        else this.quad(rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i], tone, shade * 0.88, shade * 1.1);
      }
    this.inked = was;
  }

  // ---- Roofs.
  /** Four slopes that lie flatter toward the eaves and turn up at the corners. */
  hip(o: Hip, c: RoofPaints): void {
    const { w, d, y, w1, d1, y1 } = o;
    const curl = o.curl ?? 0;
    const sag = o.sag ?? 0.35;
    const cols = o.cols ?? 6;
    const rows = o.rows ?? 2;
    const thick = o.thick ?? 0.22;
    const at = (side: number, u: number, v: number, down = 0): Point => {
      const [hw, hd] = [mix(w, w1, v), mix(d, d1, v)];
      const up = y + (y1 - y) * (v * (1 - sag) + v * v * sag) + curl * Math.abs(u) ** 3 * (1 - v) ** 2 - down;
      return side === 0 ? [u * hw, up, hd] : side === 1 ? [hw, up, -u * hd] : side === 2 ? [-u * hw, up, -hd] : [-hw, up, u * hd];
    };
    const [ww, wd] = [o.wallW ?? w * 0.7, o.wallD ?? d * 0.7];
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < cols; i++) {
        const [u0, u1] = [(i / cols) * 2 - 1, ((i + 1) / cols) * 2 - 1];
        // (Light at the ridge and dark at the eaves, and no strip quite like the next.)
        const own = 0.86 + 0.24 * chance(i * 3 + side * 17, w * 5 + y, 4);
        const lies = (v: number) => own * (0.66 + 0.5 * v);
        for (let j = 0; j < rows; j++) {
          const [a, b] = [at(side, u0, j / rows), at(side, u1, j / rows)];
          const [e, f] = [at(side, u1, (j + 1) / rows), at(side, u0, (j + 1) / rows)];
          if (j === rows - 1 && (side % 2 ? d1 : w1) < 0.01) this.tri(a, b, e, c.top, lies((j + 0.6) / rows));
          else this.inkOnly(j ? 0 : FOOT, () => this.quad(a, b, e, f, c.top, lies(j / rows), lies((j + 1) / rows)));
        }
        this.inkOnly(FOOT | HEAD, () => this.quad(at(side, u0, 0, thick), at(side, u1, 0, thick), at(side, u1, 0), at(side, u0, 0), c.edge));
        // The underside, in from the eave to the wall.
        const wall = (u: number): Point => (side === 0 ? [u * ww, y - thick, wd] : side === 1 ? [ww, y - thick, -u * wd] : side === 2 ? [-u * ww, y - thick, -wd] : [-ww, y - thick, u * wd]);
        this.inkOnly(FOOT, () => this.quad(wall(u0), wall(u1), at(side, u1, 0, thick), at(side, u0, 0, thick), c.under, 0.3, 0.85));
      }
    }
    // Heavier tiles down the four corners, where a far roof is read.
    if (cols > 2) for (let side = 0; side < 4; side++) for (let j = 0; j < rows; j++) this.beam(c.edge, at(side, 1, j / rows, -0.04), at(side, 1, (j + 1) / rows, -0.04), thick * 1.6, thick * 1.3, j === 0);
  }
  /** Two slopes and a ridge along x: `w` and `d` are half its eaves, `end` the colour of the wall under its ends (left out: open). */
  gable(o: { w: number; d: number; y: number; rise: number; sag?: number; curl?: number; cols?: number; rows?: number; thick?: number; under?: boolean; inset?: number }, c: RoofPaints, end?: Paint): void {
    const { w, d, y, rise } = o;
    const [sag, curl, cols, rows, thick] = [o.sag ?? 0.3, o.curl ?? 0, o.cols ?? 6, o.rows ?? 2, o.thick ?? 0.22];
    const at = (s: number, u: number, v: number, down = 0): Point => [u * w * s, y + rise * (v * (1 - sag) + v * v * sag) + curl * Math.abs(u) ** 3 * (1 - v * 0.6) - down, s * d * (1 - v)];
    for (const s of [1, -1]) {
      for (let j = 0; j < rows; j++) {
        const [v0, v1] = [j / rows, (j + 1) / rows];
        for (let i = 0; i < cols; i++) {
          const [u0, u1] = [(i / cols) * 2 - 1, ((i + 1) / cols) * 2 - 1];
          const ends = (i ? 0 : LEFT) | (i < cols - 1 ? 0 : RIGHT);
          const own = 0.86 + 0.24 * chance(i * 3 + s, w * 5 + y, 4);
          this.inkOnly(ends | (j ? 0 : FOOT), () => this.quad(at(s, u0, v0), at(s, u1, v0), at(s, u1, v1), at(s, u0, v1), c.top, own * (0.68 + 0.46 * v0), own * (0.68 + 0.46 * v1)));
          if (j === 0) this.inkOnly(ends | FOOT | HEAD, () => this.quad(at(s, u0, 0, thick), at(s, u1, 0, thick), at(s, u1, 0), at(s, u0, 0), c.edge));
          if (o.under !== false) this.plain(() => this.quad(at(s, u0, v1, thick), at(s, u1, v1, thick), at(s, u1, v0, thick), at(s, u0, v0, thick), c.under, 0.34, j ? 0.34 : 0.8));
        }
        // The boards up its two ends.
        this.quad(at(s, 1, v0, thick * 1.7), at(s, 1, v1, thick * 1.7), at(s, 1, v1), at(s, 1, v0), c.edge);
        this.quad(at(s, -1, v0), at(s, -1, v1), at(s, -1, v1, thick * 1.7), at(s, -1, v0, thick * 1.7), c.edge);
      }
      if (end) {
        const x = s * (w - (o.inset ?? 0.5));
        const mid = y + rise * (0.5 - 0.25 * sag);
        this.quad([x, y - thick, s * d * 0.9], [x, y - thick, -s * d * 0.9], [x, mid - thick, -s * d * 0.48], [x, mid - thick, s * d * 0.48], end, 1, 0.78);
        this.tri([x, mid - thick, s * d * 0.48], [x, mid - thick, -s * d * 0.48], [x, y + rise - thick, 0], end, 0.62);
      }
    }
    this.beam(c.edge, [-w - 0.1, y + rise + curl * 0.4 + thick * 0.4, 0], [0, y + rise + thick * 0.4, 0], thick * 2.4, thick * 2.2);
    this.beam(c.edge, [0, y + rise + thick * 0.4, 0], [w + 0.1, y + rise + curl * 0.4 + thick * 0.4, 0], thick * 2.4, thick * 2.2);
  }
  /** Four slopes below and a gable on top of them: temples, gates and castle towers. */
  hipGable(o: { w: number; d: number; y: number; rise: number; wallW: number; wallD: number; curl?: number; cols?: number; thick?: number; hipped?: number }, c: RoofPaints, end: Paint): void {
    const share = o.hipped ?? 0.45;
    const [w1, d1] = [o.w - o.d * share, o.d * (1 - share)];
    const y1 = o.y + o.rise * share * 0.82;
    this.hip({ w: o.w, d: o.d, y: o.y, w1, d1, y1, curl: o.curl, cols: o.cols, rows: 2, thick: o.thick, wallW: o.wallW, wallD: o.wallD }, c);
    this.gable({ w: w1 + 0.25, d: d1, y: y1, rise: o.y + o.rise - y1, sag: 0.12, cols: o.cols, rows: 1, thick: o.thick, under: false, inset: 0.45 }, c, end);
  }

  // ---- Small things many of them have.
  /** A rope that hangs between two places, with paper streamers on it. */
  rope(a: Point, b: Point, sag: number, thick: number, papers = 0, tone: Paint = C.rope): void {
    const n = 6;
    const at = (t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t), mix(a[2], b[2], t)];
    for (let i = 0; i < n; i++) this.beam(tone, at(i / n), at((i + 1) / n), thick, thick, false, i % 2 ? 0.9 : 1.05);
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const [ux, uz] = [(b[0] - a[0]) / long, (b[2] - a[2]) / long];
    for (let i = 0; i < papers; i++) {
      const [x, y, z] = at((i + 1) / (papers + 1));
      const [w, h] = [0.22, 0.34];
      // (Each is a strip folded twice, so that it hangs in steps.)
      for (let k = 0; k < 3; k++) {
        const off = (k - 1) * 0.13;
        const top = y - thick / 2 - k * h;
        this.sheet([x + ux * (off - w / 2), top - h, z + uz * (off - w / 2)], [x + ux * (off + w / 2), top - h, z + uz * (off + w / 2)], [x + ux * (off + w / 2), top, z + uz * (off + w / 2)], [x + ux * (off - w / 2), top, z + uz * (off - w / 2)], C.paper);
      }
    }
  }
  /** A paper lantern that hangs: `r` its widest and `h` its height, its foot at y; `n` how round. Its ribs are the ink between its rings. */
  paperLantern(x: number, y: number, z: number, r: number, h: number, n = 10): void {
    const rings = n > 9 ? 6 : 4;
    const wide = (t: number) => r * (0.5 + 0.5 * Math.sin(Math.PI * (0.06 + 0.88 * t)) ** 0.7);
    for (let i = 0; i < rings; i++) this.rod(C.lamp, wide(i / rings), wide((i + 1) / rings), (h * 0.84) / rings, x, y + h * (0.08 + (0.84 * i) / rings), z, n, false);
    this.rod(C.black, r * 0.42, r * 0.5, h * 0.09, x, y, z, n, false);
    this.rod(C.black, r * 0.5, r * 0.4, h * 0.1, x, y + h * 0.91, z, n, true);
  }
  /** A stone lantern as tall as this, its light a lamp in the evening. */
  stoneLantern(x: number, y: number, z: number, high = 2.2, stops = true): void {
    const s = high / 2.2;
    this.taper(C.stone, 0.8 * s, 0.8 * s, 0.6 * s, 0.6 * s, 0.3 * s, x, y, z);
    this.rod(C.stonePale, 0.17 * s, 0.14 * s, 0.85 * s, x, y + 0.3 * s, z, 6, false);
    this.taper(C.stone, 0.4 * s, 0.4 * s, 0.66 * s, 0.66 * s, 0.16 * s, x, y + 1.15 * s, z, 0, true);
    this.box(C.lamp, 0.42 * s, 0.38 * s, 0.42 * s, x, y + 1.31 * s, z);
    this.taper(C.stoneDark, 0.95 * s, 0.95 * s, 0.26 * s, 0.26 * s, 0.34 * s, x, y + 1.69 * s, z, 0, true);
    this.taper(C.stone, 0.2 * s, 0.2 * s, 0.04 * s, 0.04 * s, 0.2 * s, x, y + 2.03 * s, z);
    if (stops) this.stopPost(x, z, 0.35 * s);
  }
  /**
   * A shrine gate: two round pillars, a tie beam, and a lintel under a dark cap that rises to its ends. `half` is from its
   * middle to a pillar's, `high` to the top of the cap. `n`: how round its pillars are; 0 is for seeing from far off.
   */
  shrineGate(half: number, high: number, r: number, n = 8, red: Paint = C.red, foot = -1.5): void {
    const far = n === 0;
    const sides = far ? 4 : n;
    const thick = r * 1.5;
    for (const s of [1, -1]) {
      this.rod(red, r * 1.05, r * 0.9, high - thick - foot, s * half, foot, 0, sides, false, -s * half * 0.035);
      if (!far) this.rod(C.black, r * 1.3, r * 1.25, r * 1.7 - foot, s * half, foot, 0, sides, true);
      this.stopPost(s * half, 0, r * 1.25);
    }
    const tie = high * 0.76;
    this.box(red, half * 2 + r * 5, r * 1.3, r * 0.95, 0, tie, 0, 0, true);
    if (!far) this.box(red, r * 1.4, high - tie - thick * 1.6, r * 0.8, 0, tie + r * 1.2, 0);
    // The lintel and its cap, in pieces that climb toward the ends.
    const reach = half + r * 5.2;
    const cuts = far ? [-1, 0, 1] : [-1, -0.7, -0.36, 0, 0.36, 0.7, 1];
    const up = (u: number) => high - thick * 0.5 + (reach * 0.075) * u * u;
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [u0, u1] = [cuts[i], cuts[i + 1]];
      const ends = i === 0 || i === cuts.length - 2;
      this.beam(red, [u0 * reach * 0.955, up(u0) - thick * 0.62, 0], [u1 * reach * 0.955, up(u1) - thick * 0.62, 0], r * 1.35, thick * 0.7, ends);
      this.beam(C.black, [u0 * reach, up(u0), 0], [u1 * reach, up(u1), 0], r * 2.1, thick * 0.55, ends);
    }
  }
  /** A pine as they are drawn: a trunk that bends as it climbs, and cushions of needles on it. */
  pineTree(x: number, y: number, z: number, high: number, seed = 0, pads = 5): void {
    let [px, py, pz] = [x, y - 0.6, z];
    const lean = chance(x, z, seed) * Math.PI * 2;
    const r = high * 0.032;
    for (let i = 0; i < 3; i++) {
      const up = [0.36, 0.34, 0.26][i] * high;
      const bend = high * [0.13, -0.09, 0.07][i];
      const [nx, ny, nz] = [px + Math.sin(lean + i) * bend, py + up, pz + Math.cos(lean + i) * bend];
      this.rod(i ? C.barkRed : C.bark, r * (1.25 - i * 0.36), r * (0.92 - i * 0.34), ny - py, px, py, pz, 5, false, nx - px, nz - pz);
      [px, py, pz] = [nx, ny, nz];
    }
    // (Out to one side and then to the other, as branches are, and not one over the next.)
    for (let i = 0; i < pads; i++) {
      const t = i / Math.max(1, pads - 1);
      const a = lean + i * 2.5 + chance(x, z, seed + i) * 0.7;
      const off = high * (0.24 - 0.2 * t);
      const wide = high * (0.21 - 0.05 * t) * (0.85 + 0.35 * chance(x, i, seed));
      this.pad(C.pine, C.pineDark, x + (px - x) * (0.5 + 0.5 * t) + Math.sin(a) * off, y + high * (0.47 + 0.47 * t), z + (pz - z) * (0.5 + 0.5 * t) + Math.cos(a) * off, wide, high * 0.115, 7, seed + i);
    }
  }
  /** Stone under a building, down to the lowest ground beneath its corners. Half sizes; `top` in the thing's own heights. */
  footing(c: Paint, halfW: number, halfD: number, top: number, spread = 0.3, deepest = 9): void {
    let low = 0;
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) low = Math.min(low, this.floor(sx * halfW, sz * halfD));
    low = Math.max(low - 0.4, -deepest);
    const h = top - low;
    this.taper(c, halfW * 2 + spread * h, halfD * 2 + spread * h, halfW * 2, halfD * 2, h, 0, low, 0);
  }
  /** Fitted stone: a wall of blocks that leans in as it climbs, each its own tone. Half sizes at foot and top. */
  stones(w0: number, d0: number, w1: number, d1: number, y: number, h: number, cols: number, rows: number, c: Paint = C.stone, x = 0, z = 0): void {
    // (Steep at the top and spreading at the foot, as a castle's are.)
    const lean = (v: number) => 1 - (1 - v) ** 1.7;
    const at = (side: number, u: number, v: number): Point => {
      const [hw, hd] = [mix(w0, w1, lean(v)), mix(d0, d1, lean(v))];
      const up = y + h * v;
      return side === 0 ? [x + u * hw, up, z + hd] : side === 1 ? [x + hw, up, z - u * hd] : side === 2 ? [x - u * hw, up, z - hd] : [x - hw, up, z + u * hd];
    };
    // (Laid as stones are: no row as high as the next, and each stone over the joint of two.)
    const level = (row: number) => (row === 0 || row === rows ? row / rows : (row + 0.5 * (chance(row, w0, 2) - 0.5)) / rows);
    for (let side = 0; side < 4; side++)
      for (let j = 0; j < rows; j++) {
        const joint = (i: number) => (i <= 0 ? -1 : i >= cols ? 1 : ((i + (j % 2 ? 0.22 : -0.22) + 0.42 * (chance(i + side * 31, j * 3 + w0, 6) - 0.5)) / cols) * 2 - 1);
        for (let i = 0; i < cols; i++) {
          const [u0, u1, v0, v1] = [joint(i), joint(i + 1), level(j), level(j + 1)];
          // (Each stone its own tone, and the whole wall darker and damper toward its foot.)
          const tone = 0.72 + 0.5 * chance(i + side * 31, j * 3 + w0, 3);
          this.quad(at(side, u0, v0), at(side, u1, v0), at(side, u1, v1), at(side, u0, v1), c, tone * (0.5 + 0.5 * v0 ** 0.7), tone * (0.56 + 0.5 * v1 ** 0.7));
        }
      }
    this.quad([x - w1, y + h, z + d1], [x + w1, y + h, z + d1], [x + w1, y + h, z - d1], [x - w1, y + h, z - d1], c, 1.05);
  }

  /** How long the list is by now: what is made next begins here. */
  get laid(): number {
    return this.marks;
  }
  /** The room that everything takes up which was made since there were so many corners. */
  roomFrom(corner: number): THREE.Box3 {
    const box = new THREE.Box3();
    for (let k = corner * 3; k < this.corners * 3; k += 3) box.expandByPoint(spot.set(this.at[k], this.at[k + 1], this.at[k + 2]));
    return box;
  }

  /** What was made, as one shape; null if there is nothing. */
  finish(): THREE.BufferGeometry | null {
    return atOnce(this.finishing());
  }
  *finishing(): Work<THREE.BufferGeometry | null> {
    if (!this.marks) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.at.slice(0, this.corners * 3), 3));
    // (One list under two names: the fourth number, which edges are inked, is lost to whoever asks for a normal of three.)
    const way = new THREE.BufferAttribute(this.way.slice(0, this.corners * 4), 4, true);
    geo.setAttribute('normal', way);
    geo.setAttribute('aWay', way);
    geo.setAttribute('aFace', new THREE.BufferAttribute(this.face.slice(0, this.corners * 4), 4, true));
    geo.setAttribute('color', new THREE.BufferAttribute(this.tint.slice(0, this.corners * 4), 4, true));
    yield;
    const marks = this.index.subarray(0, this.marks);
    geo.setIndex(new THREE.BufferAttribute(this.corners < 65536 ? Uint16Array.from(marks) : marks.slice(), 1));
    yield;
    geo.computeBoundingSphere();
    return geo;
  }
}

const spot = new THREE.Vector3();

/** Bytes a shape takes. */
export const bytesOf = (geo: THREE.BufferGeometry): number => [...new Set(Object.values(geo.attributes))].reduce((sum, a) => sum + (a as THREE.BufferAttribute).array.byteLength, geo.index?.array.byteLength ?? 0);

/** Seconds that falling water has fallen. */
export const flow = { value: 0 };

/**
 * What all of it wears while the sun's shadows are drawn: it stands a little further from the sun than it is, the more
 * the steeper the light falls on it. Without that a wall lies in its own shadow in thin stripes.
 */
export const shade = new THREE.MeshDepthMaterial({ polygonOffset: true, polygonOffsetFactor: 2.5, polygonOffsetUnits: 4 });

/** Beaten earth: a darker patch here and there and small stones, as the roads on the land have; not far off, where it would only shimmer. */
const EARTH = /* glsl */ `
#ifdef USE_FOG
  if (vColor.a > 0.86 && vColor.a < 0.97) {
    vec3 earthAt = cameraPosition + vAirWay;
    float earthNear = 1.0 - smoothstep(50.0, 170.0, length(vAirWay));
    if (earthNear > 0.0) {
      float earthDark = smoothstep(0.5, 0.56, skyNoise(earthAt.xz * vec2(0.42, 0.42) + 0.35 * skyNoise(earthAt.xz * 2.3)));
      float earthStone = smoothstep(0.74, 0.8, skyNoise(earthAt.xz * 6.3));
      diffuseColor.rgb *= 1.0 - earthNear * (0.13 * earthDark - 0.16 * earthStone);
    }
  }
#endif`;
/**
 * What is drawn on a face: the grain and the boards of wood, the rolls of a roof's tiles, the joints of fitted stone, and the
 * ink along its edges. All of it goes out before it would be finer than the picture's own dots, so that nothing shimmers far off.
 */
const DRAWN = /* glsl */ `
#ifdef USE_FOG
  if (drawnFar < 150.0 && (vColor.a > 0.97 || vColor.a < 0.25)) {
    // Dots of the picture from one side of the face to the other, and metres to each dot.
    vec2 drawnDots = 1.0 / drawnStep;
    vec2 drawnSize = vFace.zw * 25.5;
    ${STONED}${DECKED}if (vColor.a > 0.988 && vColor.a < 0.9942) {
      vec2 drawnCount = max(vec2(1.0), floor(drawnSize / vec2(0.46, 0.44) + 0.5));
      vec2 drawnAt = fract(vFace.xy * drawnCount);
      vec2 drawnSee = smoothstep(vec2(2.0, 4.0), vec2(5.0, 10.0), drawnDots / drawnCount);
      float drawnRoll = smoothstep(0.5, 0.6, drawnAt.x) - smoothstep(0.9, 1.0, drawnAt.x);
      float drawnGap = smoothstep(0.36, 0.46, drawnAt.x) - smoothstep(0.5, 0.6, drawnAt.x);
      diffuseColor.rgb *= 1.0 + drawnSee.x * (0.2 * drawnRoll - 0.42 * drawnGap) - drawnSee.y * 0.24 * (1.0 - smoothstep(0.1, 0.2, drawnAt.y));
      // (Fired in many kilns and mended in many years: no two tiles of one grey, and the roof lies in larger patches.)
      vec3 roofAt = cameraPosition + vAirWay;
      float roofLies = skyNoise(vec2(roofAt.x - roofAt.z, roofAt.x + roofAt.z) * 0.21 + roofAt.y * 0.3);
      diffuseColor.rgb *= 1.0 + 0.2 * min(drawnSee.x, drawnSee.y) * (fract(sin(dot(floor(vFace.xy * drawnCount), vec2(12.9, 78.2)) + drawnSize.x) * 437.5) - 0.5);
      diffuseColor.rgb *= mix(vec3(0.80, 0.82, 0.80), vec3(1.10, 1.09, 1.08), smoothstep(0.30, 0.64, roofLies));
    } else if (vColor.a > 0.9942 && vColor.a < 0.998) {
      // Courses of bark: each lies over the next one down and throws a line of dark on it, no two pieces of one brown, and moss where it stays damp.
      vec2 drawnCount = max(vec2(1.0), floor(drawnSize / vec2(0.5, 0.52) + 0.5));
      float drawnRow = floor(vFace.y * drawnCount.y);
      float drawnUp = fract(vFace.y * drawnCount.y);
      float drawnLong = vFace.x * drawnCount.x + 0.5 * mod(drawnRow, 2.0);
      vec2 drawnSee = smoothstep(vec2(3.0, 2.5), vec2(9.0, 7.0), drawnDots / drawnCount);
      float drawnTone = fract(sin(floor(drawnLong) * 12.9 + drawnRow * 78.2 + drawnSize.x) * 437.5);
      diffuseColor.rgb *= 1.0 + drawnSee.y * (0.24 * (0.5 - drawnUp) - 0.42 * smoothstep(0.74, 0.96, drawnUp) + drawnSee.x * 0.3 * (drawnTone - 0.5));
      vec3 roofAt = cameraPosition + vAirWay;
      float roofLies = 0.7 * skyNoise(vec2(roofAt.x - roofAt.z, roofAt.x + roofAt.z) * 0.3 + roofAt.y * 0.4) + 0.3 * skyNoise(roofAt.xz * 1.7 + roofAt.y);
      diffuseColor.rgb *= mix(vec3(0.78), vec3(1.16, 1.12, 1.06), smoothstep(0.32, 0.62, roofLies));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.105, 0.115, 0.035) * (0.7 + 0.6 * roofLies), 0.6 * smoothstep(0.56, 0.66, roofLies));
    } else if (vColor.a > 0.98 && vColor.a < 0.988) {
      // (Along the longer side.)
      bool drawnTurned = drawnSize.y > drawnSize.x;
      vec2 drawnAt = drawnTurned ? vFace.yx * drawnSize.yx : vFace.xy * drawnSize;
      float drawnWide = min(drawnSize.x, drawnSize.y);
      float drawnDot = drawnWide * (drawnTurned ? drawnStep.x : drawnStep.y);
      // (By the face's size, which is one number all over it: its colour is not.)
      float drawnSeed = 3.1 * drawnWide + 1.7 * max(drawnSize.x, drawnSize.y);
      if (drawnWide > 0.9) {
        float drawnCount = floor(drawnWide / 0.42 + 0.5);
        float drawnBoard = drawnAt.y / drawnWide * drawnCount;
        drawnSeed += floor(drawnBoard) * 3.7;
        float drawnEdge = min(fract(drawnBoard), 1.0 - fract(drawnBoard)) * drawnWide / drawnCount;
        float drawnSee = 1.0 - smoothstep(0.03, 0.09, drawnDot);
        diffuseColor.rgb *= 1.0 + drawnSee * (0.3 * (fract(sin(drawnSeed) * 43.7) - 0.5) - 0.42 * (1.0 - smoothstep(0.012, 0.02 + drawnDot, drawnEdge)));
      }
      float drawnGrain = skyNoise(vec2(drawnAt.x * 0.55 + drawnSeed * 5.0, drawnAt.y * 11.0 + drawnSeed));
      diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.02, 0.06, drawnDot)) * 0.2 * smoothstep(0.52, 0.64, drawnGrain);
    } else if (vColor.a > 0.97 && vColor.a < 0.98 && max(drawnSize.x, drawnSize.y) > 4.5 && min(drawnSize.x, drawnSize.y) > 0.9) {
      vec2 drawnCount = max(vec2(1.0), floor(drawnSize / vec2(1.15, 0.62) + 0.5));
      float drawnRow = floor(vFace.y * drawnCount.y);
      float drawnLong = vFace.x * drawnCount.x + 0.5 * mod(drawnRow, 2.0) + 0.23 * sin(drawnRow * 5.1 + floor(vFace.x * drawnCount.x) * 2.3);
      vec2 drawnAt = vec2(fract(drawnLong), fract(vFace.y * drawnCount.y));
      vec2 drawnEdge = min(drawnAt, 1.0 - drawnAt) * drawnDots / drawnCount;
      float drawnSee = smoothstep(4.0, 10.0, min(drawnDots.x / drawnCount.x, drawnDots.y / drawnCount.y));
      float drawnTone = fract(sin(floor(drawnLong) * 12.9 + drawnRow * 78.2) * 437.5);
      // (Light on the upper edge of each block and dark on its lower one, and no two of one grey.)
      diffuseColor.rgb *= 1.0 + drawnSee * (0.44 * (drawnTone - 0.5) + 0.3 * (drawnAt.y - 0.5) - 0.5 * (1.0 - smoothstep(0.5, 1.6, min(drawnEdge.x, drawnEdge.y))));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.05, 1.0, 0.92), fract(drawnTone * 7.0));
    }
    if ((vColor.a > 0.998 || (vColor.a > 0.97 && vColor.a < 0.98)) && min(drawnSize.x, drawnSize.y) > 0.5) {
      // A plain wall, or stone: it is paler here and damper there, and rain has drawn that down.
      vec3 washAt = cameraPosition + vAirWay;
      float washLies = skyNoise(vec2((washAt.x + washAt.z) * 0.62, washAt.y * 0.34 + 0.4 * (washAt.x - washAt.z)));
      diffuseColor.rgb *= mix(vec3(0.84, 0.82, 0.80), vec3(1.07, 1.06, 1.04), smoothstep(0.28, 0.66, washLies));
    }
    // The ink: half the pen's width on this side of the edge, the other half on the face beyond it.
    vec4 drawnTo = vec4(vFace.xy, 1.0 - vFace.xy) * drawnDots.xyxy;
    int drawnOn = int(vInked + 0.5);
    vec4 drawnIs = vec4((drawnOn & 1) != 0, (drawnOn & 4) != 0, (drawnOn & 2) != 0, (drawnOn & 8) != 0);
    drawnTo += (1.0 - drawnIs) * 1e4;
    float drawnNear = min(min(drawnTo.x, drawnTo.y), min(drawnTo.z, drawnTo.w));
    float drawnPen = clamp(20.0 / drawnFar, 0.55, 1.7);
    drawnInk = (1.0 - smoothstep(drawnPen - 0.5, drawnPen + 0.6, drawnNear)) * smoothstep(3.0, 10.0, min(drawnDots.x, drawnDots.y));
    if ((drawnOn & 16) != 0) {
      float drawnTurn = abs(dot(normalize(vNormal), normalize(vViewPosition)));
      drawnInk = max(drawnInk, 1.0 - smoothstep(0.16, 0.26, drawnTurn));
    }
    // (Planks are told from each other by their tones and the dark between them: in black ink a bridge was a ladder.)
    if (vColor.a > 0.978 && vColor.a < 0.9824) drawnInk *= 0.35;
    drawnInk *= 0.82 * (1.0 - smoothstep(70.0, 150.0, drawnFar));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.009, 0.009), drawnInk);
  }
#endif`;
/** Still water: the sky in it with its clouds, paler and softer than they are overhead, or they lie on it like ice; and the rice that stands in it in rows. */
const MIRROR = /* glsl */ `
    vec3 stillAt = cameraPosition + vAirWay;
    float stillFar = length(vAirWay);
    vec3 stillWay = vAirWay / stillFar;
    vec2 stillStir = vec2(skyNoise(stillAt.xz * 0.7 + uFlow * 0.13), skyNoise(stillAt.zx * 0.9 - uFlow * 0.11)) - 0.5;
    vec3 stillBack = normalize(reflect(stillWay, normalize(vec3(stillStir.x * 0.035, 1.0, stillStir.y * 0.035))));
    float stillUp = clamp(stillBack.y, 0.01, 1.0);
    vec3 stillSky = mix(airAt(stillBack), uSkyHigh, pow(stillUp, 0.6));
    stillSky = mix(stillSky, vec3(0.80, 0.36, 0.33), uGolden * (1.0 - uNight) * 0.5 * exp(-(stillUp - 0.3) * (stillUp - 0.3) / 0.035));
    vec2 stillTo = stillBack.xz / (stillUp + 0.18) * 1.5 + uSkyTime * vec2(0.012, 0.007);
    float stillCloud = 0.62 * skyNoise(stillTo) + 0.38 * skyNoise(stillTo * 2.3 + 7.0);
    stillSky = mix(stillSky, mix(uCloud, uCloudLit, uGolden * (1.0 - 0.8 * uNight)) * mix(1.0, 0.22, uNight), 0.45 * smoothstep(0.44, 0.70, stillCloud) * smoothstep(0.02, 0.2, stillUp));
    vec3 stillHour = mix(mix(vec3(1.0), vec3(1.15, 0.72, 0.80), uGolden), vec3(0.16, 0.24, 0.50), uNight);
    float stillSquare = max(-stillWay.y, 0.0);
    vec3 stillBody = mix(vec3(0.10, 0.12, 0.085), vec3(0.055, 0.085, 0.075), smoothstep(0.4, 0.6, skyNoise(stillAt.xz * 0.23))) * stillHour;
    vec3 stillIs = mix(stillBody, stillSky * 0.80, 0.34 + 0.66 * pow(1.0 - stillSquare, 3.0));
    // Rice: rows of tufts, for as far as they can be told apart, and beyond that so much of its colour as it covers.
    float stillRice = step(0.12, vColor.r) * mix(0.42, 1.0, step(0.7, vColor.r));
    if (stillRice > 0.0) {
      vec2 stillRow = vec2(stillAt.x * 0.97 + stillAt.z * 0.24, stillAt.z * 0.97 - stillAt.x * 0.24) / vec2(0.62, 1.05);
      // (How coarse they are is asked before every other row is moved by half a tuft: that step would show as a dotted line.)
      float stillTell = 1.0 - smoothstep(0.25, 0.8, max(fwidth(stillRow.x), fwidth(stillRow.y)));
      stillRow.x += 0.5 * floor(stillRow.y);
      vec2 stillIn = (fract(stillRow) - 0.5) * vec2(1.0, 1.5);
      float stillGrown = stillRice * (0.55 * uSeason.x + uSeason.y + uSeason.z + 0.22 * uSeason.w);
      float stillOut = length(stillIn);
#ifdef FINE_RICE
      // (Close by, on a computer, a tuft is blades that lean out from its middle, and not a round leaf on the water.)
      float stillTurn = atan(stillIn.y, stillIn.x) + 6.28 * skyHash(floor(stillRow) + 3.0);
      stillOut *= 1.0 + 0.55 * stillTell * (0.5 + 0.5 * sin(stillTurn * 9.0)) * (0.6 + 0.4 * sin(stillTurn * 4.0 + 1.0)) * smoothstep(0.02, 0.2, stillOut);
#endif
      float stillTuft = 1.0 - smoothstep(0.02, 0.10, stillOut - 0.62 * sqrt(stillGrown) * (0.75 + 0.5 * skyHash(floor(stillRow))));
      float stillCover = clamp(mix(min(1.0, stillGrown * (1.0 + 0.9 * (1.0 - stillSquare))), stillTuft, stillTell), 0.0, 1.0);
      vec3 stillLeaf = vec3(0.21, 0.33, 0.075) * uSeason.x + vec3(0.155, 0.27, 0.06) * uSeason.y + vec3(0.50, 0.325, 0.095) * uSeason.z + vec3(0.42, 0.36, 0.25) * uSeason.w;
      stillLeaf *= stillHour * (0.80 + 0.4 * skyNoise(stillAt.xz * vec2(0.5, 1.7))) * mix(1.0, 0.72 + 0.5 * stillTuft, stillTell);
#ifdef FINE_RICE
      stillLeaf *= mix(1.0, (0.62 + 0.7 * smoothstep(0.0, 0.45, stillOut)) * (0.84 + 0.32 * step(0.0, sin(stillTurn * 9.0 + 1.6))), stillTell);
#endif
      stillIs = mix(stillIs, stillLeaf, stillCover);
    }
    // In winter there is ice on it with snow blown over that in patches.
    float stillSnow = uSeason.w * smoothstep(0.50, 0.53, 0.65 * skyNoise(stillAt.xz * 0.16 + 4.0) + 0.35 * skyNoise(stillAt.xz * 0.9));
    outgoingLight = mix(stillIs, vec3(0.64, 0.69, 0.78) * mix(vec3(1.0), stillHour, max(uGolden * 0.7, uNight)), 0.9 * stillSnow);`;
/**
 * Snow on what is built, as cool and uneven as it is painted on the ground (terrainSkin.ts), or a bridge is a cream board laid across
 * a blue road: and where wheels go, the planks and the earth come through it.
 */
const SNOWED = `${SNOW} * mix(vec3(0.80, 0.86, 0.96), vec3(0.93, 0.96, 1.02), smoothstep(0.42, 0.5, 0.7 * skyNoise(snAt.xz * 0.42 + 11.0) + 0.3 * skyNoise(snAt.xz * 1.9)))`;
const WHEELED = /* glsl */ `
#ifdef USE_FOG
  if (vColor.a > 0.91 && vColor.a < 0.97 && uSeason.w > 0.0) {
    vec3 wheelAt = cameraPosition + vAirWay;
    diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.0), vec3(0.86, 0.88, 0.92), uSeason.w), vColor.rgb, uSeason.w * smoothstep(0.44, 0.52, 0.6 * skyNoise(wheelAt.xz * 0.45) + 0.4 * skyNoise(wheelAt.xz * 1.7)));
  }
#endif
`;
/** Grass on what is built: in patches and blades, and with the seasons, as the meadows round it are painted (terrainSkin.ts); all but the snow, which lies here as on everything else. */
const GRASSED = /* glsl */ `
#ifdef USE_FOG
  if (vColor.a > 0.55 && vColor.a < 0.65) {
    vec3 grassAt = cameraPosition + vAirWay;
    float grassFar = length(vAirWay);
    float grassLies = 0.6 * skyNoise(grassAt.xz * 0.21) + 0.4 * skyNoise(grassAt.xz * 0.9 + 3.0);
    vec3 grassIs = mix(diffuseColor.rgb * 0.82, diffuseColor.rgb * vec3(1.14, 1.08, 1.05), smoothstep(0.30, 0.68, grassLies));
    float grassNear = 1.0 - smoothstep(30.0, 75.0, grassFar);
    if (grassNear > 0.0) {
      // (Blades hang down a bank: seen from the side they are longer than they are broad.)
      float grassBlade = 0.6 * skyNoise(vec2((grassAt.x + grassAt.z) * 9.7, (grassAt.x - grassAt.z) * 9.7 + grassAt.y * 3.0)) + 0.4 * skyNoise(grassAt.zx * 3.1 + grassAt.y);
      grassIs *= 1.0 + grassNear * 0.42 * (smoothstep(0.30, 0.70, grassBlade) - 0.5);
    }
    // (In winter what the snow leaves free on a steep side is dead grass.)
    grassIs = mix(grassIs, vec3(0.36, 0.33, 0.27) * (0.8 + 0.4 * grassLies), 0.85 * uSeason.w);
    diffuseColor.rgb = groundIn(grassIs, 0.0, grassAt, 1.0 - smoothstep(14.0, 38.0, grassFar), vec4(uSeason.xyz, 0.0)).rgb;
  }
#endif`;
const LIFT = 0.17;
/**
 * What the sun only grazes, or does not reach at all, is asked for no shadow: its own falls on it in thin stripes, and the
 * darkest of the four bands of light says all there is to say.
 */
const GRAZED = THREE.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\( directionalShadowMap.*\)) : 1\.0;/,
  'float grazed = dot(geometryNormal, directLight.direction);\n\t\tdirectLight.color *= ( directLight.visible && receiveShadow && grazed > 0.02 ) ? mix(1.0, $1, smoothstep(0.02, 0.16, grazed)) : 1.0;'
);

/**
 * The one material of everything here: the game's cel look with its colours by the corner, its lamps lit in the evening and its falling water falling.
 * With `beyond` it is for a plain version of things: nothing of that is drawn nearer than so many metres, where the real ones are.
 */
export function kitMaterial(beyond = 0, fine = false): THREE.MeshToonMaterial {
  const mat = toonMaterial({ rimStrength: 0.06 });
  if (fine) mat.defines = { ...mat.defines, FINE_RICE: '' };
  mat.vertexColors = true;
  // (Both sides cast: most things here have no underside, and some are a single sheet. See `shade` for what that asks for.)
  mat.shadowSide = THREE.DoubleSide;
  const toon = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    toon.call(mat, shader, renderer);
    Object.assign(shader.uniforms, { uFlow: flow }, paintUniforms, FIRES);
    // (The sky as the still water has it. Its other numbers every material knows already.)
    for (const name of ['uSkyHigh', 'uCloud', 'uCloudLit', 'uSkyTime'] as const) shader.uniforms[name] = skyUniforms[name];
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'attribute vec4 aWay;\nattribute vec4 aFace;\nvarying vec4 vFace;\nvarying float vInked;\nvoid main() {\n  vFace = aFace;\n  vInked = aWay.w * 127.0;');
    // (How fast a face goes by from dot to dot is asked for every dot, or a phone may answer nonsense.)
    const step = '\n#ifdef USE_FOG\n  float drawnFar = length(vAirWay);\n  vec2 drawnStep = max(fwidth(vFace.xy), vec2(1e-5));\n  float drawnInk = 0.0;\n#endif';
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${PAINT_PARS}uniform float uFlow;\nuniform vec4 uFires[4];\nuniform vec3 uSkyHigh;\nuniform vec3 uCloud;\nuniform vec3 uCloudLit;\nuniform float uSkyTime;\nvarying vec4 vFace;\nvarying float vInked;\n${SEASON_GROUND}\nvoid main() {${step}${beyond ? `\n#ifdef USE_FOG\n  if (length(vAirWay) < ${beyond.toFixed(1)}) discard;\n#endif` : ''}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vColor.a > 0.65 && vColor.a < 0.85) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.056, 0.018) * (0.55 + 3.0 * vColor.g), uSeason.z);\nif (vColor.a > 0.65 && vColor.a < 0.72) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.22, 0.15), uSeason.w);' + GRASSED + EARTH + DRAWN + WETTED)
      // Lifted a little by its own colour, as the houses are: dark timber in the shade is still timber.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vColor.a > 0.33 && vColor.a < 0.42) diffuseColor.rgb = vColor.rgb;' + WHEELED + 'totalEmissiveRadiance += diffuseColor.rgb * LIFT * (1.0 - 0.7 * uNight);'.replace('LIFT', LIFT.toFixed(2)))
      .replace(`diffuseColor.rgb, ${SNOW}, uSnows`, `diffuseColor.rgb, ${SNOWED}, uSnows`)
      .replace('#include <lights_fragment_begin>', GRAZED)
      // The edge of evening light belongs on what stands up. A deck is always seen along its edge, and would burn from end to end.
      .replace('smoothstep(0.02, 0.2, evFace) * uEdge;', 'smoothstep(0.02, 0.2, evFace) * uEdge * (1.0 - step(0.85, dot(evN, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
#if defined( USE_COLOR_ALPHA ) && defined( USE_FOG )
  if (vColor.a < 0.25) outgoingLight = mix(outgoingLight, vColor.rgb * ${LIT_PAPER} * (1.0 - 0.6 * drawnInk), uLamp);
  else if (vColor.a < 0.33) {${MIRROR}
  } else if (vColor.a > 0.42 && vColor.a < 0.55) {
    vec3 fallAt = cameraPosition + vAirWay;
    float fallN = 0.6 * skyNoise(vec2((fallAt.x + fallAt.z * 0.6) * 0.9, fallAt.y * 0.09 + uFlow * 1.5)) + 0.4 * skyNoise(vec2((fallAt.x - fallAt.z * 0.4) * 2.7, fallAt.y * 0.22 + uFlow * 2.6));
    outgoingLight *= mix(vec3(0.60, 0.74, 0.80), vec3(1.12), smoothstep(0.38, 0.52, fallN));
  }
#endif
${FIRELIT}`
      );
  };
  mat.customProgramCacheKey = () => `toon-landmarks-${beyond}`;
  return mat;
}
