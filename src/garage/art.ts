import { clearPaper, findPaper } from '../labs/house/pictures';
import { decorSheet, partSheet, RIMS, wheelSheet, wheelSheet2 } from './drawn';
import { DECOR, KINDS, type DecorName, type KindName } from './goods';
import { PICTURE } from './place';

/**
 * The garage's pictures. Five are to be drawn (docs/garage.md): the room, and four sheets of things on white. Each is
 * looked for in public/art/garage; until it is there a stand-in made in code is used. A sheet is cut up here: the
 * paper is taken off, and each drawing goes to the cell of the grid its middle lies in, trimmed to itself, so drawings
 * need not stand exactly in line.
 */
export type Slot = 'room' | 'wheels' | 'wheels_2' | 'parts' | 'decor';
export const SLOTS: Slot[] = ['room', 'wheels', 'wheels_2', 'parts', 'decor'];
const GRID: Record<Exclude<Slot, 'room'>, [number, number]> = { wheels: [3, 2], wheels_2: [3, 3], parts: [4, 2], decor: [3, 3] };

export interface Art {
  /** The room as painted, or null: then the stand-in is drawn. */
  room: HTMLCanvasElement | null;
  wheels: Map<string, HTMLCanvasElement>;
  parts: Map<KindName, HTMLCanvasElement>;
  decor: Map<DecorName, HTMLCanvasElement>;
  /** What each slot came from, and what is wrong with it if anything is. */
  says: Record<Slot, string>;
}

const blank = (w: number, h: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** Cut a sheet into its cells, left to right and down. A cell with nothing in it is null. */
export function cutSheet(sheet: HTMLCanvasElement, across: number, down: number): Array<HTMLCanvasElement | null> {
  const { width: w, height: h } = sheet;
  const g = sheet.getContext('2d', { willReadFrequently: true })!;
  const image = g.getImageData(0, 0, w, h);
  const { paper, colour } = findPaper(image.data, w, h);
  // Which drawings there are, found on a coarse copy: a square is drawn if any of it is.
  const coarse = 4;
  const cw = Math.ceil(w / coarse);
  const ch = Math.ceil(h / coarse);
  const drawn = new Uint8Array(cw * ch);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!paper[y * w + x]) drawn[((y / coarse) | 0) * cw + ((x / coarse) | 0)] = 1;
  interface Box { x0: number; y0: number; x1: number; y1: number }
  const cells = new Array<Box | null>(across * down).fill(null);
  const owner = new Int16Array(cw * ch).fill(-1);
  const queue = new Int32Array(cw * ch);
  for (let start = 0; start < drawn.length; start++) {
    if (drawn[start] !== 1) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    drawn[start] = 2;
    const box: Box = { x0: cw, y0: ch, x1: 0, y1: 0 };
    while (head < tail) {
      const p = queue[head++];
      const [x, y] = [p % cw, (p / cw) | 0];
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y);
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= cw || ny >= ch || drawn[ny * cw + nx] !== 1) continue;
        drawn[ny * cw + nx] = 2;
        queue[tail++] = ny * cw + nx;
      }
    }
    // (A speck of ink, or a line ruled between the cells, is no drawing.)
    const [bw, bh] = [box.x1 - box.x0 + 1, box.y1 - box.y0 + 1];
    if (tail < cw * ch * 0.0002 || Math.min(bw, bh) < 3 || bw > cw * 0.8 || bh > ch * 0.8) continue;
    const cell = Math.min(down - 1, Math.floor(((box.y0 + box.y1) / 2 / ch) * down)) * across + Math.min(across - 1, Math.floor(((box.x0 + box.x1) / 2 / cw) * across));
    for (let i = 0; i < tail; i++) owner[queue[i]] = cell;
    const had = cells[cell];
    cells[cell] = had ? { x0: Math.min(had.x0, box.x0), y0: Math.min(had.y0, box.y0), x1: Math.max(had.x1, box.x1), y1: Math.max(had.y1, box.y1) } : box;
  }
  clearPaper(image, paper, colour);
  return cells.map((box, cell) => {
    if (!box) return null;
    const x0 = box.x0 * coarse;
    const y0 = box.y0 * coarse;
    const out = blank(Math.min(w, (box.x1 + 1) * coarse) - x0, Math.min(h, (box.y1 + 1) * coarse) - y0);
    const og = out.getContext('2d')!;
    const piece = og.createImageData(out.width, out.height);
    for (let y = 0; y < out.height; y++) {
      for (let x = 0; x < out.width; x++) {
        // (What reaches in from the next cell's drawing is left out.)
        if (owner[(((y + y0) / coarse) | 0) * cw + (((x + x0) / coarse) | 0)] !== cell) continue;
        const from = ((y + y0) * w + x + x0) * 4;
        const to = (y * out.width + x) * 4;
        for (let c = 0; c < 4; c++) piece.data[to + c] = image.data[from + c];
      }
    }
    og.putImageData(piece, 0, 0);
    return out;
  });
}

/** A rim is made square, so that it is laid on the wheel round whatever a trim or a drawing did to it. */
function squared(rim: HTMLCanvasElement): HTMLCanvasElement {
  const out = blank(512, 512);
  out.getContext('2d')!.drawImage(rim, 0, 0, 512, 512);
  return out;
}

async function find(slot: Slot): Promise<HTMLCanvasElement | null> {
  const base = `${import.meta.env.BASE_URL}art/garage/${slot}`;
  let kinds = ['jpg', 'png', 'webp', 'jpeg'];
  let fresh = '';
  if (import.meta.env.DEV) {
    // (The development server says what is there, and is asked afresh each time: a picture just saved must show.)
    try {
      const names = (await (await fetch('/__art/garage')).json()) as string[];
      kinds = kinds.filter((kind) => names.includes(`${slot}.${kind}`));
      fresh = `?t=${Date.now()}`;
    } catch {
      // (Every kind is tried instead.)
    }
  }
  for (const kind of kinds) {
    try {
      const res = await fetch(`${base}.${kind}${fresh}`);
      if (!res.ok) continue;
      const blob = await res.blob();
      if (!(res.headers.get('content-type') ?? blob.type).startsWith('image/')) continue;
      return await toCanvas(blob);
    } catch {
      // (Not there, or not a picture: the next kind.)
    }
  }
  return null;
}

/** A picture file on white, no larger than is of use. */
export async function toCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, 2752 / Math.max(bitmap.width, bitmap.height));
  const canvas = blank(bitmap.width * scale, bitmap.height * scale);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** Everything ready to use. `given` are pictures dropped on the page, which go before those in the folder. */
export async function loadArt(given: Partial<Record<Slot, HTMLCanvasElement>> = {}): Promise<Art> {
  const [room, wheels, wheels2, parts, decor] = await Promise.all(SLOTS.map(async (slot) => given[slot] ?? (await find(slot))));
  const says = {} as Art['says'];
  const cut = <T extends string>(slot: Exclude<Slot, 'room'>, drawn: HTMLCanvasElement | null, standIn: () => HTMLCanvasElement, names: T[], make = (c: HTMLCanvasElement) => c): Map<T, HTMLCanvasElement> => {
    const out = new Map<T, HTMLCanvasElement>();
    const fill = (sheet: HTMLCanvasElement) => cutSheet(sheet, ...GRID[slot]).forEach((piece, i) => piece && names[i] && !out.has(names[i]) && out.set(names[i], make(piece)));
    if (drawn) fill(drawn);
    const missing = names.filter((name) => !out.has(name));
    says[slot] = drawn ? (missing.length ? `drawn, but nothing was found for: ${missing.join(', ')}` : 'drawn') : 'stand-in';
    // (What a drawn sheet lacks is filled from the stand-in, so nothing in the shop is ever invisible.)
    if (missing.length) fill(standIn());
    return out;
  };
  const wide = room ? room.width / room.height / (PICTURE.width / PICTURE.height) : 1;
  says.room = !room ? 'stand-in' : Math.abs(wide - 1) > 0.02 ? 'drawn, but not 4 to 3: the car will not sit right in it' : 'drawn';
  return {
    room,
    wheels: new Map([...cut('wheels', wheels, wheelSheet, RIMS.slice(0, 6), squared), ...cut('wheels_2', wheels2, wheelSheet2, RIMS.slice(6), squared)]),
    parts: cut('parts', parts, partSheet, KINDS.map((k) => k.name)),
    decor: cut('decor', decor, decorSheet, DECOR.map((d) => d.name)),
    says,
  };
}
