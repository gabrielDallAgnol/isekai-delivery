import * as THREE from 'three';
import { LIGHTEST, paintBoughs, withSmaller, type Mip, type Place } from './woodsBoughs';
import { BAMBOO, BARE, bareTree, BROAD, BUSH, BUSHES, CEDAR, chance, CHERRY, GRASS_BOX, grassShape, MAPLE, PINE, PLUME, RICE, SWATHE, thicket, TREE_SIZE, TUFT, TUFTS } from './woodsKinds';
import type { Steps } from './woodsSteps';

/**
 * The pictures of the trees further off: each kind once by itself, and beyond that a stand of them as one picture.
 * They are drawn here, once at the start, from the very shapes that stand close by, so that nothing is seen to change
 * when the one takes the other's place; and they are drawn in numbers and not in colours, so that the season and the
 * hour can still do to a card what they do to a tree:
 *
 *   red    how light it is there, of LIGHTEST
 *   green  wood (0), or leaf: 0.4 where the crown is turned to the left there, 0.7 to the eye, 1 to the right
 *   blue   how much it faces up: 0 down, 1 up
 *   alpha  whether there is anything
 *
 * So light falls on a far crown as it does on a near one, on each head of its leaves by itself, and the snow lies on both alike.
 *
 * One sheet of 1024 x 768: eight trees, under them eight stands, then the grasses, and at its foot four bushes. Those are
 * pictures close by too: a handful of triangles for each blade would cost more than all the trees. (In them the green is
 * only what of it is what: straw or plume 0, a flower a half, leaf 1.)
 */
export const SHEET = { wide: 1024, high: 768 } as const;
export { LIGHTEST };
/** What one stand's picture shows, metres, when it is as large as it is drawn. */
export const STAND = { wide: 30, high: 15 } as const;
/** The stands, by the kind of tree most of them are. The second of cedar is for not seeing the same one twice in a row. */
export const STANDS = [CEDAR, CEDAR, PINE, BROAD, MAPLE, CHERRY, BAMBOO, BARE] as const;

/** Where on the sheet a picture is, in dots from its lower left. */
const treeCell = (kind: number): Place => ({ x: kind * 128, y: 512, wide: 128, high: 256 });
const standCell = (k: number): Place => ({ x: (k % 4) * 256, y: 384 - Math.floor(k / 4) * 128, wide: 256, high: 128 });

/** The same for a shader: from which picture it is (`cell`: a tree 0 to 7, a stand 8 to 15) and where on it, 0 to 1 each way. Whoever reads the sheet reads it by this. */
export const ON_SHEET = 'vec2 onSheet(float cell, vec2 on) { return cell < 7.5 ? vec2((cell + on.x) / 8.0, (2.0 + on.y) / 3.0) : vec2((mod(cell - 8.0, 4.0) + on.x) / 4.0, (on.y + (cell < 11.5 ? 3.0 : 2.0)) / 6.0); }';

/**
 * How much of its place each picture fills, as four rows from its foot to its top, each with where it begins and ends from
 * left to right, all of them 0 to 1. A card is cut out along these: a cedar is a cone and a pine a pole with a roof on it, and
 * every empty dot beside them is one the phone would look at for nothing, many times over in a wood.
 */
export const ROWS = 4;
/** (A little wider than what is there, since in its smaller copies a picture is a little wider too.) */
const ROOM = 2.5;
function outlineOf(data: Uint8Array, { x, y, wide, high }: Place): number[] {
  const [left, right] = [new Float32Array(high).fill(Infinity), new Float32Array(high).fill(Infinity)];
  let [foot, top] = [high, 0];
  // (How far in from each side the picture begins: the less, the wider it is there.)
  for (let j = 0; j < high; j++) {
    const at = (i: number) => data[((y + j) * SHEET.wide + x + i) * 4 + 3] >= 60;
    for (let i = 0; i < wide; i++) if (at(i)) { left[j] = i; break; }
    if (left[j] === Infinity) continue;
    for (let i = wide - 1; ; i--) if (at(i)) { right[j] = wide - 1 - i; break; }
    foot = Math.min(foot, j);
    top = Math.max(top, j);
  }
  top++;
  const knots = (breaks: number[], side: Float32Array): number[] => {
    const f = breaks.map(() => Infinity);
    for (let k = 0; k + 1 < breaks.length; k++) {
      const [a, b] = [breaks[k], breaks[k + 1]];
      f[k] = Math.min(f[k], side[Math.min(a, top - 1)]);
      f[k + 1] = Math.min(f[k + 1], side[b - 1]);
      let over = 0;
      for (let j = a; j < b; j++) over = Math.max(over, f[k] + ((f[k + 1] - f[k]) * (j + 0.5 - a)) / (b - a) - side[j]);
      (f[k] -= over), (f[k + 1] -= over);
    }
    return f.map((v) => Math.max(0, v - ROOM));
  };
  let [least, best]: [number, number[]] = [Infinity, []];
  const STEP = (top - foot) / 14;
  for (let a = 1; a < 13; a++)
    for (let b = a + 1; b < 14; b++) {
      const breaks = [foot, Math.round(foot + a * STEP), Math.round(foot + b * STEP), top];
      const [l, r] = [knots(breaks, left), knots(breaks, right)];
      let much = 0;
      for (let k = 0; k < 3; k++) much += ((2 * wide - l[k] - r[k] + (2 * wide - l[k + 1] - r[k + 1])) / 2) * (breaks[k + 1] - breaks[k]);
      // (Never drawn from more than its own place: two lines that would cross are no outline.)
      if (much < least) (least = much), (best = breaks.flatMap((at, k) => [Math.min(1, Math.max(0, (at + (k === 3 ? 1.5 : k ? 0 : -foot)) / high)), l[k] / wide, 1 - r[k] / wide]));
    }
  return best;
}
/** The same for a shader: where on its picture a corner of a card lies (`corner`: which side, and which of the rows; `over`: -1 if it is seen the other way round). */
export const ON_CARD = `uniform vec3 uEdges[${16 * ROWS}];
vec2 onCard(float cell, vec3 corner, float over) { vec3 row = uEdges[int(cell) * ${ROWS} + int(corner.y)]; return vec2(corner.x * over < 0.0 ? row.y : row.z, row.x); }`;

/** The grasses: where each one's picture is; those of a tuft and of a bush are several, side by side. */
export const GRASSES = [RICE, SWATHE, PLUME, TUFT, BUSH] as const;
const grassCell = (k: number): Place => ({ x: [0, 256, 576, 768, 0][k], y: k === 4 ? 0 : 128, wide: [256, 320, 192, 256, 1024][k], high: 128 });
/** How many pictures there are of a grass. */
export const pictures = (kind: number) => (kind === BUSH ? BUSHES : kind === TUFT ? TUFTS : 1);
/** Lay a grass's own shape (its picture from 0 to 1 each way) on that place: on the first of them, if there are several. */
export function placeGrass(geo: THREE.BufferGeometry, kind: number): void {
  const cell = grassCell(GRASSES.indexOf(kind as (typeof GRASSES)[number]));
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell.x + (uv.getX(i) * cell.wide) / pictures(kind)) / SHEET.wide, (cell.y + uv.getY(i) * cell.high) / SHEET.high);
}

/** The boughs as a picture: its strips go on upwards for ever. */
export function strokesPicture(boughs: Mip[]): THREE.DataTexture {
  const tex = pictureOf(boughs);
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 2;
  return tex;
}

/** How light a kind's wood is, so that a card's can be told as a share of it. */
const light = (c: ArrayLike<number>, i: number) => c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11;

/**
 * How the light finds what turns to the eye: how much is left of the way its part of the crown looks, how far it is bent out
 * toward each edge of the picture, and how far toward the eye. The shader does the same (woodsLook.ts).
 */
export const BENT = { leaf: [1, 0.55, 0.22], wood: [0.12, 0.8, 0.55] } as const;
/** A bough on the far side of a crown is not drawn at all: from where it is turned away this much. */
export const TURNED_AWAY = -0.1;

/** Drawn in one step: triangles until the boxes round them hold this many places, counting each as some places more for what it takes to begin it. */
const PLACES = 12000;
const EACH = 200;

/** A place to draw in, twice as fine as the picture it becomes. */
class Drawing {
  readonly w: number;
  readonly h: number;
  private cell: Place;
  private boughs: Mip[];
  private deep: Float32Array;
  private shade: Float32Array;
  private leaf: Float32Array;
  private aside: Float32Array;
  private up: Float32Array;
  constructor(cell: Place, boughs: Mip[]) {
    this.cell = cell;
    this.boughs = boughs;
    this.w = cell.wide * 2;
    this.h = cell.high * 2;
    const n = this.w * this.h;
    this.deep = new Float32Array(n).fill(-Infinity);
    this.shade = new Float32Array(n);
    this.leaf = new Float32Array(n);
    this.aside = new Float32Array(n);
    this.up = new Float32Array(n);
  }
  /**
   * Draw a shape, a few triangles in each step, as it is seen from the front, standing at (x, z), this large, turned; the
   * picture is `wide` x `high` metres with its foot in the middle. What turns to the eye is turned to it, and lit as the
   * shader near by lights it (woodsLook.ts). `plain`: a grass, which has no picture of its own yet.
   */
  *draw(geo: THREE.BufferGeometry, wood: number, x: number, z: number, scale: number, turn: number, wide: number, high: number, tone = 1, plain = false): Steps {
    const [p, n, c, uv, leaf] = ['position', 'normal', 'color', 'uv', 'leaf'].map((name) => geo.getAttribute(name).array);
    const mid = geo.getAttribute('mid')?.array ?? p;
    const corner = geo.getAttribute('corner')?.array;
    const index = geo.index!.array;
    const [ct, st] = [Math.cos(turn), Math.sin(turn)];
    const count = p.length / 3;
    const at = new Float32Array(count * 3);
    const way = new Float32Array(count * 2);
    const hidden = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const [cx, cy] = corner ? [corner[i * 2], corner[i * 2 + 1]] : [0, 0];
      at[i * 3] = ((x + (mid[i * 3] * ct + mid[i * 3 + 2] * st + cx) * scale) / wide + 0.5) * this.w;
      at[i * 3 + 1] = (1 - ((mid[i * 3 + 1] + cy) * scale) / high) * this.h;
      at[i * 3 + 2] = z + (mid[i * 3 + 2] * ct - mid[i * 3] * st) * scale;
      let [nx, ny, nz] = [n[i * 3] * ct + n[i * 3 + 2] * st, n[i * 3 + 1], n[i * 3 + 2] * ct - n[i * 3] * st];
      const off = Math.hypot(cx, cy);
      if (off) {
        hidden[i] = leaf[i] && cy && nz < TURNED_AWAY ? 1 : 0;
        const [keep, splay, front] = leaf[i] ? BENT.leaf : BENT.wood;
        (nx = nx * keep + (cx / off) * splay), (ny = ny * keep + (cy / off) * splay), (nz = nz * keep + front);
        const long = Math.hypot(nx, ny, nz) || 1;
        (nx /= long), (ny /= long);
      }
      (way[i * 2] = nx), (way[i * 2 + 1] = ny);
    }
    yield;
    // (As fine a copy of the boughs as the drawing can show.)
    const fine = Math.min(this.boughs.length - 1, Math.max(0, Math.round(Math.log2((58 * wide) / (scale * this.w)))));
    const told: Told = { way, c, uv, leaf, hidden, at, index, wood, tone, picture: plain ? null : this.boughs[fine] };
    for (let t = 0; t < index.length; ) {
      t = this.triangles(told, t);
      yield;
    }
  }
  /** One step's worth of them, from one on; tells which is the next. */
  private triangles({ way, c, uv, leaf, hidden, at, index, wood, tone, picture }: Told, from: number): number {
    const m = picture?.width ?? 0;
    let [t, places] = [from, 0];
    for (; t < index.length && places < PLACES; t += 3) {
      places += EACH;
      const [a, b, d] = [index[t], index[t + 1], index[t + 2]];
      if (hidden[a]) continue;
      const [ax, ay, bx, by, dx, dy] = [at[a * 3], at[a * 3 + 1], at[b * 3], at[b * 3 + 1], at[d * 3], at[d * 3 + 1]];
      const area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      // (Seen from in front, y down the picture: what turns this way is a front. A blade of grass has no back.)
      if (!picture ? Math.abs(area) < 1e-6 : area >= -1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, dx)));
      const x1 = Math.min(this.w - 1, Math.ceil(Math.max(ax, bx, dx)));
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, dy)));
      const y1 = Math.min(this.h - 1, Math.ceil(Math.max(ay, by, dy)));
      places += Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
      const isLeaf = leaf[a];
      const [sa, sb, sd] = [light(c, a * 3), light(c, b * 3), light(c, d * 3)].map((v) => (tone * v) / (isLeaf || !picture ? 1 : wood));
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
          let mark = 1;
          if (picture) {
            const mu = Math.floor((uv[a * 2] * u + uv[b * 2] * v + uv[d * 2] * w) * m) & (m - 1);
            const mv = Math.floor((uv[a * 2 + 1] * u + uv[b * 2 + 1] * v + uv[d * 2 + 1] * w) * m) & (m - 1);
            const o = (mv * m + mu) * 4;
            if (picture.data[o + 3] < 128) continue;
            mark = (picture.data[o] / 255) * LIGHTEST;
          }
          this.deep[k] = deep;
          this.shade[k] = mark * (sa * u + sb * v + sd * w);
          this.leaf[k] = isLeaf;
          this.aside[k] = way[a * 2] * u + way[b * 2] * v + way[d * 2] * w;
          this.up[k] = way[a * 2 + 1] * u + way[b * 2 + 1] * v + way[d * 2 + 1] * w;
        }
      }
    }
    return t;
  }
  /** Set it down on the sheet at half its size. */
  *onto(sheet: Uint8Array, plain = false): Steps {
    for (let y = 0; y < this.cell.high; y += 16) {
      this.rows(sheet, y, Math.min(this.cell.high, y + 16), plain);
      yield;
    }
  }
  private rows(sheet: Uint8Array, from: number, to: number, plain: boolean): void {
    const { cell, w } = this;
    for (let y = from; y < to; y++)
      for (let x = 0; x < cell.wide; x++) {
        let some = 0, shade = 0, leaf = 0, up = 0;
        for (let k = 0; k < 4; k++) {
          const i = (y * 2 + (k >> 1)) * w + x * 2 + (k & 1);
          if (this.deep[i] === -Infinity) continue;
          some++;
          shade += this.shade[i];
          leaf += plain ? this.leaf[i] : this.leaf[i] * (0.7 + 0.3 * Math.max(-1, Math.min(1, this.aside[i])));
          up += this.up[i];
        }
        // (Nothing may touch the edge of its place, or it would show at its neighbour's.)
        if (!some || x < 2 || y < 2 || x >= cell.wide - 2 || y >= cell.high - 1) continue;
        // (The sheet is kept from its foot up, as a picture's v runs.)
        const o = ((cell.y + cell.high - 1 - y) * SHEET.wide + cell.x + x) * 4;
        sheet[o] = Math.min(255, (shade / some / LIGHTEST) * 255);
        sheet[o + 1] = (leaf / some) * 255;
        sheet[o + 2] = (0.5 + (0.5 * up) / some) * 255;
        sheet[o + 3] = (some / 4) * 255;
      }
  }
}
interface Told {
  way: Float32Array;
  c: ArrayLike<number>;
  uv: ArrayLike<number>;
  leaf: ArrayLike<number>;
  hidden: Uint8Array;
  at: Float32Array;
  index: ArrayLike<number>;
  wood: number;
  tone: number;
  picture: Mip | null;
}

/** The sheet and the boughs, as a helper beside the page sends them (helper.ts). */
export interface CardsSent {
  marks: Mip[];
  sheet: Mip[];
  /** The outlines of the trees and the stands on it: three numbers for each row, four rows for each picture. */
  outlines: Float32Array;
}
function pictureOf(mips: Mip[]): THREE.DataTexture {
  const tex = new THREE.DataTexture(mips[0].data, mips[0].width, mips[0].height, THREE.RGBAFormat);
  tex.mipmaps = mips as unknown as typeof tex.mipmaps;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
/** The sheet as a picture: it, and its smaller copies. */
export const sheetPicture = (mips: Mip[]): THREE.DataTexture => pictureOf(mips);
/** Draw the sheet. `kinds` are the shapes in their order, `bare` a tree in winter, `woods` how light each one's bark is. */
function* drawSheet(kinds: THREE.BufferGeometry[], bare: THREE.BufferGeometry, woods: number[], marks: Mip[]): Steps<{ sheet: Mip[]; outlines: Float32Array }> {
  const sheet = new Uint8Array(SHEET.wide * SHEET.high * 4);
  const shapes = [...kinds.slice(0, BARE), bare];
  const cells: Place[] = [];
  yield;
  for (const [k, geo] of shapes.entries()) {
    const cell = treeCell(k);
    cells.push(cell);
    const drawing = new Drawing(cell, marks);
    yield;
    yield* drawing.draw(geo, woods[k], 0, 0, 0.97, 0.4, TREE_SIZE[k].wide, TREE_SIZE[k].high);
    yield* drawing.onto(sheet);
  }
  const low = thicket(STAND.wide);
  yield;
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
    // (And low growth along its foot, so that a wood ends in a bank of leaves and not in a row of poles.)
    if (kind !== BAMBOO) yield* drawing.draw(low, 1, 0, 40, 1, 0, STAND.wide, STAND.high, kind === BARE ? 0.8 : 1);
    yield* drawing.onto(sheet);
  }
  for (const [k, kind] of GRASSES.entries()) {
    const cell = grassCell(k);
    cells.push(cell);
    const drawing = new Drawing(cell, marks);
    yield;
    for (let which = 0; which < (kind === BUSH ? BUSHES : 1); which++) {
      const blades = grassShape(kind, which);
      yield;
      yield* drawing.draw(blades, 1, 0, 0, 1, 0, GRASS_BOX[kind].wide * pictures(kind), GRASS_BOX[kind].high, 1, true);
    }
    yield* drawing.onto(sheet, true);
  }
  const outlines: number[] = [];
  for (const [k, cell] of cells.slice(0, 16).entries()) {
    const rows = outlineOf(sheet, cell);
    // (A stand is as good as full: a box, as wide everywhere as it is at its widest.)
    const [l, r] = [Math.min(rows[1], rows[4], rows[7], rows[10]), Math.max(rows[2], rows[5], rows[8], rows[11])];
    if (k > BARE) for (let i = 0; i < ROWS; i++) (rows[i * 3 + 1] = l), (rows[i * 3 + 2] = r);
    outlines.push(...rows);
    yield;
  }
  return { sheet: yield* withSmaller({ data: sheet, width: SHEET.wide, height: SHEET.high }, cells, 6), outlines: new Float32Array(outlines) };
}
/** The sheet of trees as cards, drawn from their shapes and the colours of their bark, and the boughs they are put together from. */
export function* drawCards(shapes: THREE.BufferGeometry[], barks: ReadonlyArray<ArrayLike<number>>): Steps<CardsSent> {
  const bare = bareTree();
  const marks = yield* paintBoughs();
  return { marks, ...(yield* drawSheet(shapes, bare, barks.map((c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11), marks)) };
}
