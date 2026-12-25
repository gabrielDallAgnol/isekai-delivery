import * as THREE from 'three';
import { atOnce, type Steps } from '../../steps';

/**
 * The drawn pictures of the house look test: where they are looked for, and how each is made ready (the paper cut
 * away, the picture trimmed to what is drawn, the sheet of walls cut into its walls). The pictures and their prompts
 * are in docs/house-look-test.md.
 */

export const SLOTS = {
  cutout: { says: 'The whole house from its front-right corner, on white', usedBy: 'the cut-out' },
  walls: { says: 'Front wall above, side wall below, both flat, on white', usedBy: 'the painted shell' },
  roof: { says: 'Thatch, a square that repeats', usedBy: 'the painted shell' },
  scene: { says: 'The yard and the road, one wide picture', usedBy: 'the painted scene' },
  inside: { says: 'Inside the house, from the back of the room toward the open door, one wide picture', usedBy: 'the painted scene, once the car has driven in at the door' },
} as const;

export type Slot = keyof typeof SLOTS;
export const SLOT_NAMES = Object.keys(SLOTS) as Slot[];
const KINDS = ['png', 'jpg', 'jpeg', 'webp'] as const;
/** The longest side a picture is kept at. A phone cannot hold larger, and nothing here is seen closer than this shows. */
const LONGEST = 2048;
/**
 * How near the paper's own colour a pixel must be, in each of red, green and blue, to be paper. Evolution's tools take
 * 242 and up as white (tools/check_turnaround_sheet.py); a drawing comes back with a faint haze on its paper, never
 * darker than about 250. Cream plaster is further off than this, so it stays even where the ink round it has a gap.
 */
const PAPER = 14;
/** So many pixels are looked at in one go when a picture is made ready while something else has to stay smooth. */
const AT_ONCE = 1 << 14;

export interface Picture {
  slot: Slot;
  /** The picture, made ready: the cut-out with its paper clear and trimmed; the others as drawn. */
  canvas: HTMLCanvasElement;
  /** Width over height of `canvas`. */
  aspect: number;
  /** For the walls: the front wall and the side wall, each trimmed to itself. */
  walls?: { front: HTMLCanvasElement; side: HTMLCanvasElement | null };
  /** For a scene made in code: its door, which it knows exactly, in the scene's own metres (door.ts). */
  door?: { z: number; left: number; right: number; top: number };
  /** Where it came from: a file in public/art/house, one dropped on the page, or a stand-in drawn in code. */
  from: 'file' | 'dropped' | 'stand-in';
  /** What is wrong with it, in words for the page; empty when nothing is. */
  trouble: string;
}

/** A canvas as a texture that is a painted picture: colour as drawn, sharp when seen at a slant. */
export function pictureTexture(canvas: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function toCanvas(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const scale = Math.min(1, LONGEST / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  // On white: a picture whose background was already cut away is clear there, and clear reads back as black, which
  // would be taken for the paper and eat every dark line. On white it is a drawing on paper like any other.
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Find the paper: everything the colour of the picture's edge that can be reached from the edge without crossing the
 * drawing. A pale wall inside an ink line is not paper, because the line keeps the search out; which is why the
 * prompts ask for a closed dark line round everything.
 *
 * Returns one byte per pixel (1: paper), the paper's colour, and how much of the picture's own edge was paper.
 */
export const findPaper = (data: Uint8ClampedArray, w: number, h: number): Found => atOnce(findingPaper(data, w, h));

interface Found {
  paper: Uint8Array;
  colour: [number, number, number];
  edgeShare: number;
}
function* findingPaper(data: Uint8ClampedArray, w: number, h: number): Steps<Found> {
  // The paper's colour is the commonest on the picture's edge, taken coarsely so a little haze does not split it.
  const votes = new Map<number, { n: number; r: number; g: number; b: number }>();
  const vote = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
    const v = votes.get(key) ?? votes.set(key, { n: 0, r: 0, g: 0, b: 0 }).get(key)!;
    v.n++;
    v.r += data[i];
    v.g += data[i + 1];
    v.b += data[i + 2];
  };
  for (let x = 0; x < w; x++) {
    vote(x, 0);
    vote(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    vote(0, y);
    vote(w - 1, y);
  }
  let best = { n: 0, r: 255, g: 255, b: 255 };
  for (const v of votes.values()) if (v.n > best.n) best = v;
  const colour: [number, number, number] = [best.r / Math.max(1, best.n), best.g / Math.max(1, best.n), best.b / Math.max(1, best.n)];

  // How far each pixel is from that colour, once for all that is asked below: 0 is paper, 1 a pale ring round the ink, 2 the
  // drawing. (By a table of the 256 values a channel can have, and then bytes only: a sheet has five million pixels, and
  // whoever opens the game waits for ten sheets.)
  const [red, green, blue] = colour.map((c) => Uint8Array.from({ length: 256 }, (_, v) => (Math.abs(v - c) <= PAPER ? 0 : Math.abs(v - c) <= PAPER * 3 ? 1 : 2)));
  const off = new Uint8Array(w * h);
  // (The loops over single pixels are in functions of their own: the browser runs them a quarter slower where they can be laid down.)
  const weigh = (from: number, to: number) => {
    for (let p = from, i = from * 4; p < to; p++, i += 4) {
      const [r, g, b] = [red[data[i]], green[data[i + 1]], blue[data[i + 2]]];
      off[p] = r > g ? (r > b ? r : b) : g > b ? g : b;
    }
  };
  for (let p = 0; p < w * h; p += AT_ONCE) {
    weigh(p, Math.min(w * h, p + AT_ONCE));
    yield;
  }
  const paper = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  let edge = 0;
  const start = (p: number) => {
    if (!paper[p] && !off[p]) {
      paper[p] = 1;
      queue[tail++] = p;
      edge++;
    }
  };
  for (let x = 0; x < w; x++) {
    start(x);
    start((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    start(y * w);
    start(y * w + w - 1);
  }
  const last = w * (h - 1);
  const spread = () => {
    let [from, to] = [head, tail];
    for (const until = from + AT_ONCE; from < to && from < until; ) {
      const p = queue[from++];
      const x = p % w;
      if (x > 0 && !paper[p - 1] && !off[p - 1]) (paper[p - 1] = 1), (queue[to++] = p - 1);
      if (x < w - 1 && !paper[p + 1] && !off[p + 1]) (paper[p + 1] = 1), (queue[to++] = p + 1);
      if (p >= w && !paper[p - w] && !off[p - w]) (paper[p - w] = 1), (queue[to++] = p - w);
      if (p < last && !paper[p + w] && !off[p + w]) (paper[p + w] = 1), (queue[to++] = p + w);
    }
    [head, tail] = [from, to];
  };
  while (head < tail) {
    spread();
    yield;
  }
  // Where ink meets paper a saved picture leaves a pale ring, a little too dark to be paper. The paper takes it back,
  // three pixels deep at most: a bite that size out of a pale wall is not seen, a pale ring round a house is.
  for (let round = 0; round < 3; round++) {
    const grown: number[] = [];
    const look = (from: number, to: number) => {
      for (let p = from; p < to; p++) {
        if (paper[p] || off[p] === 2) continue;
        const x = p % w;
        if ((x > 0 && paper[p - 1]) || (x < w - 1 && paper[p + 1]) || (p >= w && paper[p - w]) || (p < last && paper[p + w])) grown.push(p);
      }
    };
    for (let p = 0; p < w * h; p += AT_ONCE) {
      look(p, Math.min(w * h, p + AT_ONCE));
      yield;
    }
    for (const p of grown) paper[p] = 1;
    if (!grown.length) break;
  }
  return { paper, colour, edgeShare: edge / (2 * (w + h) - 4) };
}

/**
 * The box of the drawing itself, with stray marks beside it left out. Each pass keeps the rows and columns that are
 * drawn along more than a share of the box: SPECKS alone drops a dot of ink in a corner; A_THIRD after it drops a
 * numeral or a maker's mark beside a wall, which is solid, and must not be used on a house, whose eaves and corners
 * are thin. Without this a stray mark stretches the box: a cut-out comes out small and hanging in the air, a wall
 * keeps a strip of paper down its end.
 */
const SPECKS = 0.004;
const A_THIRD = 0.33;
function* mainBox(paper: Uint8Array, w: number, within: Box, shares: number[]): Steps<Box | null> {
  let box: Box = within;
  for (const share of shares) {
    const rows = new Float32Array(box.h);
    const cols = new Float32Array(box.w);
    const count = (y: number) => {
      for (let x = 0; x < box.w; x++) {
        if (paper[(box.y + y) * w + box.x + x]) continue;
        rows[y]++;
        cols[x]++;
      }
    };
    for (let y = 0; y < box.h; y++) {
      if (y % 16 === 0) yield;
      count(y);
    }
    const span = (counts: Float32Array, least: number): [number, number] | null => {
      let from = -1;
      let to = -1;
      for (let i = 0; i < counts.length; i++) {
        if (counts[i] <= least) continue;
        if (from < 0) from = i;
        to = i;
      }
      return from < 0 ? null : [from, to];
    };
    const y = span(rows, box.w * share);
    const x = span(cols, box.h * share);
    if (!x || !y) return share === shares[0] ? null : box;
    box = { x: box.x + x[0], y: box.y + y[0], w: x[1] - x[0] + 1, h: y[1] - y[0] + 1 };
  }
  return box;
}

/**
 * A wall's own box: the drawn box pulled in until each side is drawn nearly all the way along. A drawn wall's edge is
 * never quite straight, and a stray mark beside it would otherwise leave a strip of paper on the house.
 */
function solidBox(paper: Uint8Array, w: number, box: Box): Box {
  const full = 0.9;
  let { x, y, w: bw, h: bh } = box;
  const row = (yy: number) => {
    let n = 0;
    for (let xx = x; xx < x + bw; xx++) if (!paper[yy * w + xx]) n++;
    return n / bw;
  };
  const col = (xx: number) => {
    let n = 0;
    for (let yy = y; yy < y + bh; yy++) if (!paper[yy * w + xx]) n++;
    return n / bh;
  };
  const most = Math.floor(Math.min(bw, bh) * 0.2);
  for (let i = 0; i < most && bh > 8 && row(y) < full; i++) (y++, bh--);
  for (let i = 0; i < most && bh > 8 && row(y + bh - 1) < full; i++) bh--;
  for (let i = 0; i < most && bw > 8 && col(x) < full; i++) (x++, bw--);
  for (let i = 0; i < most && bw > 8 && col(x + bw - 1) < full; i++) bw--;
  return { x, y, w: bw, h: bh };
}

/** The drawings on a sheet that stand one above another: each a run of rows with something drawn in them. */
function* bands(paper: Uint8Array, w: number, h: number): Steps<Box[]> {
  const drawn = new Uint8Array(h);
  const count = (y: number) => {
    let n = 0;
    for (let x = 0; x < w; x++) if (!paper[y * w + x]) n++;
    drawn[y] = n > w * 0.02 ? 1 : 0;
  };
  for (let y = 0; y < h; y++) {
    if (y % 16 === 0) yield;
    count(y);
  }
  const runs: Array<[number, number]> = [];
  for (let y = 0; y < h; y++) {
    if (!drawn[y]) continue;
    const last = runs[runs.length - 1];
    // (A gap of a few rows inside one drawing is a line of pale paint, not the space between two drawings.)
    if (last && y - last[1] <= h * 0.015) last[1] = y;
    else runs.push([y, y]);
  }
  const boxes: Box[] = [];
  for (const [from, to] of runs) {
    if (to - from + 1 < h * 0.06) continue;
    const box = yield* mainBox(paper, w, { x: 0, y: from, w, h: to - from + 1 }, [SPECKS, A_THIRD]);
    if (box) boxes.push(solidBox(paper, w, box));
    yield;
  }
  return boxes;
}

function crop(canvas: HTMLCanvasElement, box: Box): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = box.w;
  out.height = box.h;
  out.getContext('2d')!.drawImage(canvas, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  return out;
}

/**
 * Make the paper clear. The drawing's outermost pixels are a blend of ink and paper; each keeps as much of itself as
 * it differs from the paper and gives the paper's share of its colour back, so no pale fringe is left round the line.
 */
export function clearPaper(image: ImageData, paper: Uint8Array, colour: [number, number, number]): void {
  const { data, width: w, height: h } = image;
  const far = 110;
  for (let p = 0, i = 0, x = 0; p < w * h; p++, i += 4, x = x + 1 === w ? 0 : x + 1) {
    if (paper[p]) {
      data[i + 3] = 0;
      continue;
    }
    const edge = (x > 0 && paper[p - 1]) || (x < w - 1 && paper[p + 1]) || (p >= w && paper[p - w]) || (p < w * (h - 1) && paper[p + w]);
    if (!edge) continue;
    const off = Math.max(Math.abs(data[i] - colour[0]), Math.abs(data[i + 1] - colour[1]), Math.abs(data[i + 2] - colour[2]));
    const a = Math.min(1, off / far);
    for (let c = 0; c < 3; c++) data[i + c] = Math.max(0, Math.min(255, (data[i + c] - (1 - a) * colour[c]) / Math.max(a, 0.05)));
    data[i + 3] = Math.round(a * 255);
  }
}

/** Make a picture ready for its slot. */
export const prepare = (slot: Slot, source: CanvasImageSource, width: number, height: number, from: Picture['from']): Picture => atOnce(preparing(slot, source, width, height, from));

/** The same a piece at a time. */
export function* preparing(slot: Slot, source: CanvasImageSource, width: number, height: number, from: Picture['from']): Steps<Picture> {
  let canvas = toCanvas(source, width, height);
  yield;
  let trouble = '';
  let walls: Picture['walls'];
  if (slot === 'cutout' || slot === 'walls') {
    const g = canvas.getContext('2d', { willReadFrequently: true })!;
    const image = g.getImageData(0, 0, canvas.width, canvas.height);
    yield;
    const found = yield* findingPaper(image.data, canvas.width, canvas.height);
    if (found.edgeShare < 0.5) {
      // A picture that fills its frame has no paper to find.
      trouble = slot === 'cutout' ? 'no plain paper round the house: it is shown as a whole rectangle' : 'no plain paper round the walls: the whole picture is used as the front wall';
      if (slot === 'walls') walls = { front: canvas, side: null };
    } else if (slot === 'cutout') {
      const box = yield* mainBox(found.paper, canvas.width, { x: 0, y: 0, w: canvas.width, h: canvas.height }, [SPECKS]);
      clearPaper(image, found.paper, found.colour);
      g.putImageData(image, 0, 0);
      if (box) canvas = crop(canvas, box);
      else trouble = 'nothing is drawn on it';
    } else {
      // The two largest drawings on the sheet are the walls; the one that is wider for its height is the front.
      const found2 = (yield* bands(found.paper, canvas.width, canvas.height)).sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 2);
      if (!found2.length) {
        trouble = 'no wall found on the sheet';
        walls = { front: canvas, side: null };
      } else {
        found2.sort((a, b) => b.w / b.h - a.w / a.h);
        walls = { front: crop(canvas, found2[0]), side: found2[1] ? crop(canvas, found2[1]) : null };
        if (!found2[1]) trouble = 'only one wall found on the sheet: the front is used for the side too';
      }
    }
  }
  return { slot, canvas, aspect: canvas.width / canvas.height, walls, from, trouble };
}

/** Read a picture file (from the folder, or dropped on the page). Null if it is not a picture. */
export async function readPicture(slot: Slot, blob: Blob, from: Picture['from']): Promise<Picture | null> {
  if (!blob.type.startsWith('image/')) return null;
  try {
    const bitmap = await createImageBitmap(blob);
    const picture = prepare(slot, bitmap, bitmap.width, bitmap.height, from);
    bitmap.close();
    return picture;
  } catch {
    return null;
  }
}

/**
 * Where each slot's picture may be: the development server says which files are in the folder; anywhere else each
 * kind of picture is a place to try.
 */
async function placesToLook(): Promise<Map<Slot, string[]>> {
  const base = `${import.meta.env.BASE_URL}art/house/`;
  if (import.meta.env.DEV) {
    try {
      const res = await fetch('/__art/house');
      if (res.ok) {
        const found = new Map<Slot, string[]>();
        for (const name of (await res.json()) as string[]) {
          const [slot, kind] = name.split('.');
          // (Asked for afresh each time: a picture just saved must not come from the browser's own store.)
          if ((SLOT_NAMES as string[]).includes(slot) && (KINDS as readonly string[]).includes(kind)) found.set(slot as Slot, [`${base}${name}?t=${Date.now()}`]);
        }
        return found;
      }
    } catch {
      // (No such address: try each name instead.)
    }
  }
  // (JPEG first: it is what the drawings come as, and each wrong guess is a request that finds nothing.)
  return new Map(SLOT_NAMES.map((slot) => [slot, ['jpg', 'png', 'webp', 'jpeg'].map((kind) => `${base}${slot}.${kind}`)]));
}

/**
 * Load every picture that is in the folder. Each is asked for plainly and judged by what comes back: some hosts
 * answer nothing but plain requests, and a missing file can come back as the page itself.
 */
export async function loadFolder(): Promise<Map<Slot, Picture>> {
  const pictures = new Map<Slot, Picture>();
  const places = await placesToLook();
  await Promise.all(
    [...places].map(async ([slot, urls]) => {
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const blob = await res.blob();
          if (!(res.headers.get('content-type') ?? blob.type).startsWith('image/')) continue;
          const picture = await readPicture(slot, blob, 'file');
          if (picture) {
            pictures.set(slot, picture);
            return;
          }
        } catch {
          // (Not there, or not a picture: the next place.)
        }
      }
    })
  );
  return pictures;
}

/**
 * Keep a dropped picture as the slot's file (public/art/house/<slot>.<kind>), so it is there on the next visit and can
 * be committed. Only the development server can write files; anywhere else the picture stays for this visit only.
 */
export async function keepInFolder(slot: Slot, file: Blob): Promise<boolean> {
  if (!import.meta.env.DEV) return false;
  const kind = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : null;
  if (!kind) return false;
  try {
    return (await fetch(`/__art/house/${slot}.${kind}`, { method: 'PUT', body: file })).ok;
  } catch {
    return false;
  }
}

/** Take a slot's file out of the folder again. */
export async function removeFromFolder(slot: Slot): Promise<boolean> {
  if (!import.meta.env.DEV) return false;
  try {
    return (await fetch(`/__art/house/${slot}`, { method: 'DELETE' })).ok;
  } catch {
    return false;
  }
}

/** The numbers kept beside a picture (public/art/house/<slot>.json), or null if there are none. */
export async function loadNumbers(slot: Slot): Promise<Record<string, number> | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}art/house/${slot}.json${import.meta.env.DEV ? `?t=${Date.now()}` : ''}`);
    if (!res.ok) return null;
    // (Judged by what it holds, not by what it was served as: a missing file that comes back as the page does not read as numbers.)
    const given = (await res.json()) as Record<string, unknown>;
    if (!given || typeof given !== 'object') return null;
    return Object.fromEntries(Object.entries(given).filter(([, value]) => typeof value === 'number' && Number.isFinite(value))) as Record<string, number>;
  } catch {
    return null;
  }
}

/** Keep numbers beside a picture, so they go wherever the picture goes. Only the development server can. */
export async function keepNumbers(slot: Slot, numbers: Record<string, number>): Promise<boolean> {
  if (!import.meta.env.DEV) return false;
  try {
    return (await fetch(`/__art/house/${slot}.json`, { method: 'PUT', body: JSON.stringify(numbers) })).ok;
  } catch {
    return false;
  }
}
