import * as THREE from 'three';
import { BAMBOO, BARE, bareTree, BROAD, BUSH, CEDAR, chance, CHERRY, GRASS_BOX, grassShape, MAPLE, PINE, PLUME, RICE, SWATHE, TREE_SIZE, TUFT } from './woodsKinds';
import type { Steps } from './woodsSteps';

/**
 * The pictures of the trees further off: each kind once by itself, and beyond that a stand of them as one picture.
 * They are drawn here, once at the start, from the very shapes that stand close by, so that nothing is seen to change
 * when the one takes the other's place; and they are drawn in numbers and not in colours, so that the season and the
 * hour can still do to a card what they do to a tree:
 *
 *   red    how light it is there, of LIGHTEST
 *   green  leaf (1) or wood (0)
 *   blue   how much it faces up, for the snow
 *   alpha  whether there is anything
 *
 * One sheet of 1024 x 640: eight trees, under them eight stands, and at its foot the grasses and the bush, which are
 * drawn as pictures close by too: a handful of triangles for each blade would cost more than all the trees.
 */
export const SHEET = { wide: 1024, high: 640 } as const;
export const LIGHTEST = 1.8;
/** What one stand's picture shows, metres, when it is as large as it is drawn. */
export const STAND = { wide: 30, high: 15 } as const;
/** The stands, by the kind of tree most of them are. The second of cedar is for not seeing the same one twice in a row. */
export const STANDS = [CEDAR, CEDAR, PINE, BROAD, MAPLE, CHERRY, BAMBOO, BARE] as const;

interface Cell {
  x: number;
  y: number;
  wide: number;
  high: number;
}
/** Where on the sheet a picture is, in pixels from its top left. */
export const treeCell = (kind: number): Cell => ({ x: kind * 128, y: 0, wide: 128, high: 256 });
export const standCell = (k: number): Cell => ({ x: (k % 4) * 256, y: 256 + Math.floor(k / 4) * 128, wide: 256, high: 128 });

/** The grasses: where each one's picture is. */
export const GRASSES = [RICE, SWATHE, PLUME, TUFT, BUSH] as const;
const grassCell = (k: number): Cell => ({ x: [0, 256, 576, 768, 896][k], y: 512, wide: [256, 320, 192, 128, 128][k], high: 128 });
/** Lay a grass's own shape (its picture from 0 to 1 each way) on that place. */
export function placeGrass(geo: THREE.BufferGeometry, kind: number): void {
  const cell = grassCell(GRASSES.indexOf(kind as (typeof GRASSES)[number]));
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell.x + uv.getX(i) * cell.wide) / SHEET.wide, (uv.getY(i) * cell.high) / SHEET.high);
}

const strokesWide = 128;
/** Brush marks, over and over: 1 where they change nothing. On the leaves and bark of what is near, and in the cards. */
function* strokes(): Steps<Float32Array> {
  const n = strokesWide;
  const out = new Float32Array(n * n).fill(0.8);
  for (let k = 0; k < 330; k++) {
    const [x, y] = [chance(k, 1, 77) * n, chance(k, 2, 77) * n];
    const [long, wide] = [7 + 7 * chance(k, 3, 77), 2.6 + 2.4 * chance(k, 4, 77)];
    const turn = Math.PI / 2 + (chance(k, 5, 77) - 0.5) * 1.5;
    const tone = [0.76, 0.94, 1.04, 1.24][Math.floor(chance(k, 6, 77) * 4)];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let j = -14; j <= 14; j++)
      for (let i = -14; i <= 14; i++) {
        const [a, b] = [(i * c + j * s) / long, (j * c - i * s) / wide];
        const d = a * a + b * b;
        if (d > 1) continue;
        // (Each has a dark lower edge, as a dab of paint has where it dried.)
        out[((Math.floor(y + j) + n) % n) * n + ((Math.floor(x + i) + n) % n)] = d > 0.62 && b > 0 ? tone * 0.86 : tone;
      }
    if (k % 16 === 15) yield;
  }
  return out;
}
export function strokesPicture(marks: Float32Array): THREE.DataTexture {
  const data = new Uint8Array(marks.length);
  marks.forEach((v, i) => (data[i] = Math.min(255, v * 128)));
  const tex = new THREE.DataTexture(data, strokesWide, strokesWide, THREE.RedFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

/** How light a kind's wood is, so that a card's can be told as a share of it. */
const light = (c: ArrayLike<number>, i: number) => c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11;

/** Drawn in one step: triangles until the boxes round them hold this many places, counting each as some places more for what it takes to begin it. */
const PLACES = 12000;
const EACH = 200;

/** A place to draw in, twice as fine as the picture it becomes. */
class Drawing {
  readonly w: number;
  readonly h: number;
  private deep: Float32Array;
  private shade: Float32Array;
  private leaf: Float32Array;
  private up: Float32Array;
  constructor(
    private cell: Cell,
    private marks: Float32Array
  ) {
    this.w = cell.wide * 2;
    this.h = cell.high * 2;
    const n = this.w * this.h;
    this.deep = new Float32Array(n).fill(-Infinity);
    this.shade = new Float32Array(n);
    this.leaf = new Float32Array(n);
    this.up = new Float32Array(n);
  }
  /** Draw a shape, a few triangles in each step, as it is seen from the front, standing at (x, z), this large, turned; the picture is `wide` x `high` metres with its foot in the middle. */
  *draw(geo: THREE.BufferGeometry, wood: number, x: number, z: number, scale: number, turn: number, wide: number, high: number, tone = 1, both = false): Steps {
    const [p, n, c, uv, leaf] = ['position', 'normal', 'color', 'uv', 'leaf'].map((name) => geo.getAttribute(name).array);
    const index = geo.index!.array;
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    const count = p.length / 3;
    const at = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      at[i * 3] = ((x + (p[i * 3] * ct + p[i * 3 + 2] * st) * scale) / wide + 0.5) * this.w;
      at[i * 3 + 1] = (1 - (p[i * 3 + 1] * scale) / high) * this.h;
      at[i * 3 + 2] = z + (p[i * 3 + 2] * ct - p[i * 3] * st) * scale;
    }
    yield;
    for (let t = 0; t < index.length; ) {
      t = this.triangles([n, c, uv, leaf], index, at, wood, tone, both, t);
      yield;
    }
  }
  /** One step's worth of them, from one on; tells which is the next. */
  private triangles([n, c, uv, leaf]: ArrayLike<number>[], index: ArrayLike<number>, at: Float32Array, wood: number, tone: number, both: boolean, from: number): number {
    const m = strokesWide;
    let [t, places] = [from, 0];
    for (; t < index.length && places < PLACES; t += 3) {
      places += EACH;
      const [a, b, d] = [index[t], index[t + 1], index[t + 2]];
      const [ax, ay, bx, by, dx, dy] = [at[a * 3], at[a * 3 + 1], at[b * 3], at[b * 3 + 1], at[d * 3], at[d * 3 + 1]];
      const area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      // (Seen from in front, y down the picture: what turns this way is a front.)
      if (both ? Math.abs(area) < 1e-6 : area >= -1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, dx)));
      const x1 = Math.min(this.w - 1, Math.ceil(Math.max(ax, bx, dx)));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, dy)));
      const y1 = Math.min(this.h - 1, Math.ceil(Math.max(ay, by, dy)));
      places += Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
      const isLeaf = leaf[a];
      const [sa, sb, sd] = [light(c, a * 3), light(c, b * 3), light(c, d * 3)].map((v) => (tone * v) / (isLeaf ? 1 : wood));
      const [za, zb, zd] = [at[a * 3 + 2], at[b * 3 + 2], at[d * 3 + 2]];
      // (How much of each corner there is changes by the same amount from one place to the next: worked out once for a row.)
      const du = (by - dy) / area;
      const dv = (dy - ay) / area;
      for (let y = y0; y <= y1; y++) {
        const [gx, gy] = [x0 + 0.5, y + 0.5];
        let u = ((bx - gx) * (dy - gy) - (by - gy) * (dx - gx)) / area - du;
        let v = ((dx - gx) * (ay - gy) - (dy - gy) * (ax - gx)) / area - dv;
        for (let k = y * this.w + x0, end = k + x1 - x0; k <= end; k++) {
          u += du;
          v += dv;
          const w = 1 - u - v;
          if (u < 0 || v < 0 || w < 0) continue;
          const deep = za * u + zb * v + zd * w;
          if (deep <= this.deep[k]) continue;
          this.deep[k] = deep;
          const mu = Math.floor((uv[a * 2] * u + uv[b * 2] * v + uv[d * 2] * w) * m) & (m - 1);
          const mv = Math.floor((uv[a * 2 + 1] * u + uv[b * 2 + 1] * v + uv[d * 2 + 1] * w) * m) & (m - 1);
          this.shade[k] = this.marks[mv * m + mu] * (sa * u + sb * v + sd * w);
          this.leaf[k] = isLeaf;
          this.up[k] = n[a * 3 + 1] * u + n[b * 3 + 1] * v + n[d * 3 + 1] * w;
        }
      }
    }
    return t;
  }
  /** Set it down on the sheet at half its size. */
  *onto(sheet: Uint8Array): Steps {
    for (let y = 0; y < this.cell.high; y += 16) {
      this.rows(sheet, y, Math.min(this.cell.high, y + 16));
      yield;
    }
  }
  private rows(sheet: Uint8Array, from: number, to: number): void {
    const { cell, w } = this;
    for (let y = from; y < to; y++)
      for (let x = 0; x < cell.wide; x++) {
        let some = 0, shade = 0, leaf = 0, up = 0;
        for (let k = 0; k < 4; k++) {
          const i = (y * 2 + (k >> 1)) * w + x * 2 + (k & 1);
          if (this.deep[i] === -Infinity) continue;
          some++;
          shade += this.shade[i];
          leaf += this.leaf[i];
          up += this.up[i];
        }
        // (Nothing may touch the edge of its place, or it would show at its neighbour's.)
        if (!some || x < 2 || y < 2 || x >= cell.wide - 2 || y >= cell.high - 1) continue;
        // (The sheet is kept from its foot up, as a picture's v runs.)
        const o = ((SHEET.high - 1 - cell.y - y) * SHEET.wide + cell.x + x) * 4;
        sheet[o] = Math.min(255, (shade / some / LIGHTEST) * 255);
        sheet[o + 1] = (leaf / some) * 255;
        sheet[o + 2] = Math.max(0, up / some) * 255;
        sheet[o + 3] = (some / 4) * 255;
      }
  }
}

interface Mip {
  data: Uint8Array;
  width: number;
  height: number;
}
/** Give what is empty the numbers of what stands next to it, so that nothing dark is mixed into an edge. */
function* spread({ data, width, height }: Mip, times: number): Steps {
  const was = new Uint8Array(data.length);
  yield;
  for (let go = 0; go < times; go++) {
    const rows = (first: number, last: number) => {
      // (As it was before this time over: each row is kept before it or the next one is changed.)
      was.set(data.subarray((first === 1 ? 0 : first + 1) * width * 4, (last + 1) * width * 4), (first === 1 ? 0 : first + 1) * width * 4);
      for (let y = first; y < last; y++)
        for (let o = (y * width + 1) * 4, end = o + (width - 2) * 4; o < end; o += 4) {
          if (was[o] || was[o + 3]) continue;
          const from = was[o - 4] ? o - 4 : was[o + 4] ? o + 4 : was[o - width * 4] ? o - width * 4 : o + width * 4;
          data[o] = was[from], data[o + 1] = was[from + 1], data[o + 2] = was[from + 2];
        }
    };
    for (let y = 1; y < height - 1; y += 32) {
      rows(y, Math.min(height - 1, y + 32));
      yield;
    }
  }
}
/**
 * The next smaller copy. Left to itself a drawing with holes in it grows thinner in every smaller copy, and a far wood
 * would dissolve: so in each the edge is moved until as much of every picture is there as in the first.
 */
function* smaller(from: Mip, cells: Cell[], shares: number[]): Steps<Mip> {
  const [width, height] = [from.width >> 1, from.height >> 1];
  const data = new Uint8Array(width * height * 4);
  yield;
  const rows = (first: number, last: number) => {
    for (let y = first; y < last; y++)
      for (let x = 0; x < width; x++) {
        const o = (y * width + x) * 4;
        let r = 0, g = 0, b = 0, a = 0, r1 = 0, g1 = 0, b1 = 0;
        for (let k = 0; k < 4; k++) {
          const i = ((y * 2 + (k >> 1)) * from.width + x * 2 + (k & 1)) * 4;
          const w = from.data[i + 3];
          (r += from.data[i] * w), (g += from.data[i + 1] * w), (b += from.data[i + 2] * w), (a += w);
          (r1 += from.data[i]), (g1 += from.data[i + 1]), (b1 += from.data[i + 2]);
        }
        data[o] = a ? r / a : r1 / 4;
        data[o + 1] = a ? g / a : g1 / 4;
        data[o + 2] = a ? b / a : b1 / 4;
        data[o + 3] = a / 4;
      }
  };
  for (let y = 0; y < height; y += 8) {
    rows(y, Math.min(height, y + 8));
    yield;
  }
  const by = SHEET.wide / width;
  const cut = (cell: Cell, k: number) => {
    const [x0, x1] = [cell.x / by, (cell.x + cell.wide) / by];
    const [y0, y1] = [(SHEET.high - cell.y - cell.high) / by, (SHEET.high - cell.y) / by];
    const much = new Uint32Array(256);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) much[data[(y * width + x) * 4 + 3]]++;
    const want = shares[k] * (x1 - x0) * (y1 - y0);
    let edge = 255;
    for (let have = 0; edge > 8 && have + much[edge] < want; edge--) have += much[edge];
    const more = 128 / edge;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) data[(y * width + x) * 4 + 3] = Math.min(255, data[(y * width + x) * 4 + 3] * more);
  };
  for (const [k, cell] of cells.entries()) {
    cut(cell, k);
    yield;
  }
  return { data, width, height };
}

/** The sheet and the marks, as a helper beside the page sends them (helper.ts). */
export interface CardsSent {
  marks: Float32Array;
  sheet: Mip[];
}
/** The sheet as a picture: it, and its smaller copies. */
export function sheetPicture(mips: Mip[]): THREE.DataTexture {
  const tex = new THREE.DataTexture(mips[0].data, SHEET.wide, SHEET.high, THREE.RGBAFormat);
  tex.mipmaps = mips as unknown as typeof tex.mipmaps;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
/** Draw the sheet. `kinds` are the shapes in their order, `bare` a tree in winter, `woods` how light each one's bark is. */
function* drawSheet(kinds: THREE.BufferGeometry[], bare: THREE.BufferGeometry, woods: number[], marks: Float32Array): Steps<Mip[]> {
  const sheet = new Uint8Array(SHEET.wide * SHEET.high * 4);
  const shapes = [...kinds.slice(0, BARE), bare];
  const cells: Cell[] = [];
  yield;
  for (const [k, geo] of shapes.entries()) {
    const cell = treeCell(k);
    cells.push(cell);
    const drawing = new Drawing(cell, marks);
    yield;
    yield* drawing.draw(geo, woods[k], 0, 0, 0.97, 0.4, TREE_SIZE[k].wide, TREE_SIZE[k].high);
    yield* drawing.onto(sheet);
  }
  for (const [k, kind] of STANDS.entries()) {
    const cell = standCell(k);
    cells.push(cell);
    const drawing = new Drawing(cell, marks);
    yield;
    // Three rows, the furthest first: tall ones behind, and the front ones low enough to close the foot of it.
    const across = Math.max(5, Math.round((STAND.wide / (TREE_SIZE[kind].wide * (STAND.high / TREE_SIZE[kind].high))) * 1.25));
    for (let line = 0; line < 3; line++)
      for (let i = 0; i < across; i++) {
        const at = (n: number) => chance(k * 7 + line, i, n);
        const scale = (STAND.high / TREE_SIZE[kind].high) * ([0.95, 0.84, 0.64][line] - 0.24 * at(1));
        const reach = (STAND.wide - TREE_SIZE[kind].wide * scale) / 2 - 0.3;
        const x = Math.max(-reach, Math.min(reach, ((i + 0.5 + 0.7 * (at(2) - 0.5)) / across - 0.5) * STAND.wide));
        yield* drawing.draw(shapes[kind], woods[kind], x, line * 9 + at(3) * 3, scale, at(4) * 6.28, STAND.wide, STAND.high, [0.78, 0.92, 1][line]);
      }
    yield* drawing.onto(sheet);
  }
  for (const [k, kind] of GRASSES.entries()) {
    const cell = grassCell(k);
    cells.push(cell);
    const drawing = new Drawing(cell, marks);
    yield;
    const blades = grassShape(kind);
    yield;
    yield* drawing.draw(blades, 1, 0, 0, 1, 0, GRASS_BOX[kind].wide, GRASS_BOX[kind].high, 1, true);
    yield* drawing.onto(sheet);
  }
  const first: Mip = { data: sheet, width: SHEET.wide, height: SHEET.high };
  yield* spread(first, 3);
  const share = (cell: Cell) => {
    let there = 0;
    for (let y = 0; y < cell.high; y++) for (let x = 0; x < cell.wide; x++) if (sheet[((SHEET.high - 1 - cell.y - y) * SHEET.wide + cell.x + x) * 4 + 3] >= 128) there++;
    return there / (cell.wide * cell.high);
  };
  const shares: number[] = [];
  for (const cell of cells) {
    shares.push(share(cell));
    yield;
  }
  const mips = [first];
  while (mips.length < 6) mips.push(yield* smaller(mips[mips.length - 1], cells, shares));
  return mips;
}
/** The sheet of trees as cards, drawn from their shapes and the colours of their bark, and the marks of the brush on it. */
export function* drawCards(shapes: THREE.BufferGeometry[], barks: ReadonlyArray<ArrayLike<number>>): Steps<CardsSent> {
  const bare = bareTree();
  const marks = yield* strokes();
  return { marks, sheet: yield* drawSheet(shapes, bare, barks.map((c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11), marks) };
}
