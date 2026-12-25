/**
 * The drawn walls taken apart into bays, so that many kinds of building can be put together from the one sheet.
 *
 * A timber-framed wall is a row of bays between posts: a plastered bay, a pair of plank doors, a run of paper
 * screens, a slatted window. The owner's wall sheet (public/art/house/walls.jpg) has one of each. This finds the posts
 * in a drawn wall, cuts out what stands between them, says what each bay is, and puts bays back together in any
 * order and number as a new wall: post, bay, post, bay, post.
 *
 * Nothing here is drawn by the code. Every pixel of a wall put together here is the owner's.
 */

import { atOnce, type Steps } from '../steps';

export type BayKind = 'plaster' | 'door' | 'shoji' | 'lattice';

export interface Bay {
  kind: BayKind;
  /** The bay alone, without the posts on either side of it. */
  canvas: HTMLCanvasElement;
  /** Its width in metres, at the scale the wall was drawn to. */
  width: number;
}

export interface WallKit {
  /** Every bay found, front wall first. A kind can have more than one (a wide plastered bay and a narrow one). */
  bays: Bay[];
  /** A post, cut from the drawing. */
  post: HTMLCanvasElement;
  postWidth: number;
  /** Pixels to a metre in the bays' canvases, and the height of a wall in pixels and metres. */
  scale: number;
  pixelsHigh: number;
  height: number;
  /** False when no bays could be told apart: the whole front is then the one bay there is. */
  found: boolean;
}

/** A wall put together from bays. */
export interface WallStrip {
  canvas: HTMLCanvasElement;
  /** White where the wall is paper, so a lamp can be behind it in the evening; none if it has no paper. */
  paper?: HTMLCanvasElement;
  /** Metres. */
  width: number;
  height: number;
}

/** Where a storey's wall is cut: the whole wall, or without the boards at its foot (an upper storey stands on a roof). */
export type Storey = 'ground' | 'upper';
/** The share of a wall's height that an upper storey keeps (everything above the boarded foot). */
const UPPER_SHARE = 0.72;

function pixels(canvas: HTMLCanvasElement): ImageData {
  return canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height);
}

function crop(canvas: HTMLCanvasElement, x: number, w: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(w));
  out.height = canvas.height;
  out.getContext('2d')!.drawImage(canvas, Math.round(x), 0, out.width, canvas.height, 0, 0, out.width, canvas.height);
  return out;
}

/** Dark, as timber is drawn: well below the plaster and the paper. */
const dark = (d: Uint8ClampedArray, i: number) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 150;

/** The share of dark pixels in each column, between two heights given as shares of the wall's height. */
function darkByColumn(image: ImageData, from: number, to: number): Float32Array {
  const { width, height, data } = image;
  const y0 = Math.floor(height * from);
  const y1 = Math.ceil(height * to);
  const share = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    let n = 0;
    for (let y = y0; y < y1; y++) if (dark(data, (y * width + x) * 4)) n++;
    share[x] = n / (y1 - y0);
  }
  return share;
}

/**
 * The posts of a drawn wall: where it is timber both in the band of small panels under the top beam and across the
 * middle of the wall. (A door is timber across the middle but has plaster above it; the little post over the paper
 * screens stops at their top.)
 */
function findPosts(image: ImageData): Array<[number, number]> {
  const high = darkByColumn(image, 0.09, 0.19);
  const mid = darkByColumn(image, 0.34, 0.6);
  const posts: Array<[number, number]> = [];
  let start = -1;
  for (let x = 0; x <= image.width; x++) {
    const on = x < image.width && high[x] > 0.8 && mid[x] > 0.8;
    if (on && start < 0) start = x;
    else if (!on && start >= 0) {
      if (x - start >= image.width * 0.008) posts.push([start, x]);
      start = -1;
    }
  }
  return posts;
}

function kindOf(image: ImageData, x0: number, x1: number): BayKind {
  const { width, height, data } = image;
  const share = (from: number, to: number) => {
    let n = 0;
    let darkOnes = 0;
    for (let y = Math.floor(height * from); y < height * to; y++) {
      for (let x = x0; x < x1; x++) {
        n++;
        if (dark(data, (y * width + x) * 4)) darkOnes++;
      }
    }
    return darkOnes / Math.max(1, n);
  };
  // Across the middle a door is all timber and stays so lower down; a slatted window is dark across the middle with
  // plaster under it; paper screens are pale with a grid of thin bars; plaster is pale.
  const middle = share(0.3, 0.5);
  const lower = share(0.56, 0.67);
  if (middle > 0.85 && lower > 0.7) return 'door';
  return middle > 0.4 ? 'lattice' : middle > 0.1 ? 'shoji' : 'plaster';
}

/**
 * Take the drawn walls apart. `wallHeight` is the height in metres a drawn wall stands for; widths follow from it.
 */
export const takeApart = (front: HTMLCanvasElement, side: HTMLCanvasElement | null, wallHeight: number): WallKit => atOnce(takingApart(front, side, wallHeight));

/** The same a piece at a time. */
export function* takingApart(front: HTMLCanvasElement, side: HTMLCanvasElement | null, wallHeight: number): Steps<WallKit> {
  const pixelsHigh = front.height;
  const scale = pixelsHigh / wallHeight;
  const bays: Bay[] = [];
  let post: HTMLCanvasElement | null = null;
  for (const wall of [front, side]) {
    if (!wall) continue;
    // (The side wall is brought to the front's height, so every bay is on one scale.)
    let canvas = wall;
    if (wall.height !== pixelsHigh) {
      canvas = document.createElement('canvas');
      canvas.height = pixelsHigh;
      canvas.width = Math.round((wall.width * pixelsHigh) / wall.height);
      canvas.getContext('2d')!.drawImage(wall, 0, 0, canvas.width, canvas.height);
    }
    const image = pixels(canvas);
    yield;
    const posts = findPosts(image);
    yield;
    for (let i = 0; i + 1 < posts.length; i++) {
      const x0 = posts[i][1];
      const x1 = posts[i + 1][0];
      if (x1 - x0 < pixelsHigh * 0.15) continue;
      bays.push({ kind: kindOf(image, x0, x1), canvas: crop(canvas, x0, x1 - x0), width: (x1 - x0) / scale });
      yield;
    }
    // (An inner post, not an end one: the ends are drawn a little heavier.)
    if (!post && posts.length > 2) post = crop(canvas, posts[1][0], posts[1][1] - posts[1][0]);
  }
  if (bays.length < 2 || !post) {
    // Nothing could be told apart: the whole front is one bay, and a strip of its left edge is the post.
    const edge = Math.max(4, Math.round(front.width * 0.015));
    return { bays: [{ kind: 'plaster', canvas: crop(front, edge, front.width - edge * 2), width: (front.width - edge * 2) / scale }], post: crop(front, 0, edge), postWidth: edge / scale, scale, pixelsHigh, height: wallHeight, found: false };
  }
  return { bays, post, postWidth: post.width / scale, scale, pixelsHigh, height: wallHeight, found: true };
}

/** The bays of a kind, widest first. If there is none of that kind, the nearest thing there is. */
export function baysOf(kit: WallKit, kind: BayKind): Bay[] {
  const order: Record<BayKind, BayKind[]> = { plaster: ['plaster', 'lattice', 'shoji', 'door'], door: ['door', 'plaster', 'shoji', 'lattice'], shoji: ['shoji', 'lattice', 'plaster', 'door'], lattice: ['lattice', 'shoji', 'plaster', 'door'] };
  for (const k of order[kind]) {
    const found = kit.bays.filter((b) => b.kind === k).sort((a, b) => b.width - a.width);
    if (found.length) return found;
  }
  return kit.bays;
}

/** A bay as asked for: a kind, or a kind and which of them ("plaster:1" is the second widest plastered bay). */
export type BayAsk = BayKind | `${BayKind}:${number}`;

function pick(kit: WallKit, ask: BayAsk): Bay {
  const [kind, which] = ask.split(':') as [BayKind, string | undefined];
  const of = baysOf(kit, kind);
  return of[Math.min(of.length - 1, Number(which ?? 0))];
}

/** How wide a wall of these bays is, in metres, before it is made. */
export function widthOf(kit: WallKit, asks: BayAsk[]): number {
  return asks.reduce((sum, ask) => sum + pick(kit, ask).width, 0) + kit.postWidth * (asks.length + 1);
}

export interface StripOptions {
  storey?: Storey;
  /** Plaster made pale, for a storehouse: 0 leaves it as drawn, 1 is nearly white. */
  whiten?: number;
  /** A soft shade along the top, as under eaves (the drawings have none: the roof is a separate piece). */
  eaves?: boolean;
  /** Half the size, for a phone. */
  light?: boolean;
}

const made = new Map<string, WallStrip>();

/** A wall put together from bays, left to right as seen from outside. The same asking gives the same wall back. */
export function wallStrip(kit: WallKit, asks: BayAsk[], options: StripOptions = {}): WallStrip {
  const o = { storey: 'ground' as Storey, whiten: 0, eaves: true, light: false, ...options };
  const key = `${asks.join(',')}|${o.storey}|${o.whiten}|${o.eaves}|${o.light}`;
  const had = made.get(key);
  if (had) return had;
  const bays = asks.map((ask) => pick(kit, ask));
  const share = o.storey === 'upper' ? UPPER_SHARE : 1;
  const shrink = o.light ? 0.5 : 1;
  const wide = bays.reduce((sum, bay) => sum + bay.canvas.width, 0) + kit.post.width * (bays.length + 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(wide * shrink));
  canvas.height = Math.max(2, Math.round(kit.pixelsHigh * share * shrink));
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  const sourceHigh = kit.pixelsHigh * share;
  let x = 0;
  const lay = (piece: HTMLCanvasElement) => {
    // (A hair wider than its place, so no seam of paper shows between two pieces.)
    g.drawImage(piece, 0, 0, piece.width, sourceHigh, x * shrink, 0, piece.width * shrink + 1, canvas.height);
    x += piece.width;
  };
  for (const bay of bays) {
    lay(kit.post);
    lay(bay.canvas);
  }
  lay(kit.post);
  if (o.storey === 'upper') {
    // The cut foot of an upper storey is closed with a rail: the wall's own top beam, laid along the bottom.
    const rail = Math.round(kit.pixelsHigh * 0.045);
    g.drawImage(canvas, 0, 0, canvas.width, rail * shrink, 0, canvas.height - rail * shrink, canvas.width, rail * shrink);
  }
  if (o.whiten > 0) {
    const image = g.getImageData(0, 0, canvas.width, canvas.height);
    const d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      const luma = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      // (Only what is already pale: the timber stays as it was drawn.)
      const t = Math.min(1, Math.max(0, (luma - 150) / 40)) * o.whiten;
      d[i] += (244 - d[i]) * t;
      d[i + 1] += (240 - d[i + 1]) * t;
      d[i + 2] += (230 - d[i + 2]) * t;
    }
    g.putImageData(image, 0, 0);
  }
  if (o.eaves) {
    const shade = g.createLinearGradient(0, 0, 0, canvas.height * 0.36);
    shade.addColorStop(0, 'rgba(38,32,52,0.5)');
    shade.addColorStop(0.45, 'rgba(38,32,52,0.26)');
    shade.addColorStop(1, 'rgba(38,32,52,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, canvas.width, canvas.height * 0.36);
  }
  const strip: WallStrip = { canvas, paper: paperOf(kit, bays, wide, sourceHigh), width: wide / kit.scale, height: kit.height * share };
  made.set(key, strip);
  return strip;
}

/** Which of a wall is paper: the pale parts of its bays of screens, inside their bars. Small, for it is only a glow. */
function paperOf(kit: WallKit, bays: Bay[], wide: number, sourceHigh: number): HTMLCanvasElement | undefined {
  if (!bays.some((bay) => bay.kind === 'shoji')) return undefined;
  const shrink = 0.5;
  const out = document.createElement('canvas');
  out.width = Math.max(2, Math.round(wide * shrink));
  out.height = Math.max(2, Math.round(sourceHigh * shrink));
  const g = out.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, out.width, out.height);
  let x = kit.post.width;
  for (const bay of bays) {
    if (bay.kind === 'shoji') g.drawImage(bay.canvas, 0, 0, bay.canvas.width, sourceHigh, x * shrink, 0, bay.canvas.width * shrink, out.height);
    x += bay.canvas.width + kit.post.width;
  }
  const image = g.getImageData(0, 0, out.width, out.height);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    // (The panels above the screens are plaster, and stay dark.)
    const y = Math.floor(i / 4 / out.width) / (sourceHigh === kit.pixelsHigh ? out.height : out.height / UPPER_SHARE);
    const luma = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    d[i] = d[i + 1] = d[i + 2] = y > 0.2 ? 255 * Math.min(1, Math.max(0, (luma - 165) / 45)) : 0;
  }
  g.putImageData(image, 0, 0);
  return out;
}

/** The boards at the foot of a plastered bay, as a tile that repeats sideways: for fences and gates. */
export function boards(kit: WallKit): HTMLCanvasElement {
  const bay = baysOf(kit, 'plaster')[0].canvas;
  const out = document.createElement('canvas');
  const top = Math.round(bay.height * 0.745);
  out.width = bay.width;
  out.height = Math.round(bay.height * 0.2);
  out.getContext('2d')!.drawImage(bay, 0, top, bay.width, out.height, 0, 0, out.width, out.height);
  return out;
}

/** The colour of the plaster, as drawn: for a gable's flat end. */
export function plasterColour(kit: WallKit): number {
  const bay = baysOf(kit, 'plaster')[0].canvas;
  const d = bay.getContext('2d', { willReadFrequently: true })!.getImageData(Math.round(bay.width * 0.3), Math.round(bay.height * 0.35), Math.max(1, Math.round(bay.width * 0.4)), Math.max(1, Math.round(bay.height * 0.2))).data;
  let r = 0;
  let gr = 0;
  let b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    gr += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return (Math.round(r / n) << 16) | (Math.round(gr / n) << 8) | Math.round(b / n);
}
