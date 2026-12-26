import { clearPaper, findPaper } from '../labs/house/pictures';
import { decorSheet, partSheet, RIMS, wheelSheet, wheelSheet2 } from './drawn';
import { DECOR, DECOR_SHEETS, KINDS, type DecorSheet } from './goods';
import { FRAMES } from './skin';

/**
 * How a sheet of drawings on white is cut up into its drawings: the paper is taken off, and each drawing goes to the cell
 * of the grid its middle lies in, trimmed to itself, so drawings need not stand exactly in line.
 *
 * A PLAYER'S PHONE DOES NOT DO THIS. It took one several seconds, before the garage could be seen. The pieces are cut
 * beforehand by this very code (look/readyArt.ts). Whoever changes a sheet, or anything in this file, runs
 * `node scripts/ready_art.mjs` again. Until he does the build says so, and the page cuts the sheets up itself, as it does
 * on the development server.
 */
export type SheetName = 'wheels' | 'wheels_2' | 'parts' | 'nitro' | 'icons' | 'frames' | 'apps' | DecorSheet;
/** The things on the page's shelf, in the order they stand on their sheet. (The fifth, the car, is always a photograph of the player's own.) */
export const ICONS = ['jobs', 'parts', 'ecu', 'room'] as const;
const GRID: Record<SheetName, [number, number]> = { wheels: [3, 2], wheels_2: [3, 3], parts: [4, 2], nitro: [3, 2], icons: [2, 2], frames: [3, 2], apps: [3, 2], rare: [3, 3], decor: [3, 3], small: [3, 3], large: [3, 3], walls: [3, 3], doors: [3, 2], tables: [3, 2] };

export const blank = (w: number, h: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/**
 * The paper seen through a hole in a drawing (between the spokes of a steering wheel) is not joined to the paper round
 * it, so it is looked for by itself: a patch of the paper's own colour, too even and too large to be a shine.
 */
function clearHoles(data: Uint8ClampedArray, w: number, h: number, paper: Uint8Array, colour: [number, number, number]): void {
  // What is as good as paper and has not been looked at yet: a byte a pixel, so that five million of them are soon asked.
  const [red, green, blue] = colour.map((c) => Uint8Array.from({ length: 256 }, (_, v) => (Math.abs(v - c) <= 7 ? 1 : 0)));
  const left = new Uint8Array(w * h);
  for (let p = 0, i = 0; p < w * h; p++, i += 4) left[p] = red[data[i]] & green[data[i + 1]] & blue[data[i + 2]] & (paper[p] ^ 1);
  const least = w * h * 0.000007;
  const last = w * (h - 1);
  const patch: number[] = [];
  const take = (p: number) => {
    left[p] = 0;
    patch.push(p);
  };
  for (let start = 0; start < w * h; start++) {
    if (!left[start]) continue;
    patch.length = 0;
    take(start);
    for (let i = 0; i < patch.length; i++) {
      const p = patch[i];
      const x = p % w;
      if (x > 0 && left[p - 1]) take(p - 1);
      if (x < w - 1 && left[p + 1]) take(p + 1);
      if (p >= w && left[p - w]) take(p - w);
      if (p < last && left[p + w]) take(p + w);
    }
    if (patch.length >= least) for (const p of patch) paper[p] = 1;
  }
}

/** Cut a sheet into its cells, left to right and down. A cell with nothing in it is null. `holes`: see clearHoles. */
export function cutSheet(sheet: HTMLCanvasElement, across: number, down: number, holes = false): Array<HTMLCanvasElement | null> {
  const { width: w, height: h } = sheet;
  const g = sheet.getContext('2d', { willReadFrequently: true })!;
  const image = g.getImageData(0, 0, w, h);
  const { paper, colour } = findPaper(image.data, w, h);
  if (holes) clearHoles(image.data, w, h, paper, colour);
  // Which drawings there are, found on a coarse copy: a square is drawn if any of it is.
  const coarse = 4;
  const cw = Math.ceil(w / coarse);
  const ch = Math.ceil(h / coarse);
  const drawn = new Uint8Array(cw * ch);
  for (let y = 0, p = 0; y < h; y++) for (let x = 0, row = ((y / coarse) | 0) * cw; x < w; x++, p++) if (!paper[p]) drawn[row + ((x / coarse) | 0)] = 1;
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
      if (x > 0 && drawn[p - 1] === 1) (drawn[p - 1] = 2), (queue[tail++] = p - 1);
      if (x < cw - 1 && drawn[p + 1] === 1) (drawn[p + 1] = 2), (queue[tail++] = p + 1);
      if (y > 0 && drawn[p - cw] === 1) (drawn[p - cw] = 2), (queue[tail++] = p - cw);
      if (y < ch - 1 && drawn[p + cw] === 1) (drawn[p + cw] = 2), (queue[tail++] = p + cw);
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
    // (Four bytes in one: a pixel is taken whole.)
    const [all, own] = [new Int32Array(image.data.buffer), new Int32Array(piece.data.buffer)];
    for (let y = 0; y < out.height; y++) {
      const row = (((y + y0) / coarse) | 0) * cw;
      for (let x = 0, from = (y + y0) * w + x0, to = y * out.width; x < out.width; x++, from++, to++) {
        // (What reaches in from the next cell's drawing is left out.)
        if (owner[row + (((x + x0) / coarse) | 0)] === cell) own[to] = all[from];
      }
    }
    og.putImageData(piece, 0, 0);
    return out;
  });
}

/** A rim is made square, so that it is laid on the wheel round whatever a trim or a drawing did to it. */
function squared(rim: HTMLCanvasElement): HTMLCanvasElement {
  const side = Math.min(768, Math.max(512, rim.width));
  const out = blank(side, side);
  out.getContext('2d')!.drawImage(rim, 0, 0, side, side);
  return out;
}

/** No larger than a phone can use. */
export function small(piece: HTMLCanvasElement): HTMLCanvasElement {
  const scale = Math.min(1, 640 / Math.max(piece.width, piece.height));
  if (scale === 1) return piece;
  const out = blank(piece.width * scale, piece.height * scale);
  out.getContext('2d')!.drawImage(piece, 0, 0, out.width, out.height);
  return out;
}

/** A flat picture made into one painted on a roller door: the slats are laid over it, each lit on top and dark below. */
function slatted(piece: HTMLCanvasElement): HTMLCanvasElement {
  const out = blank(768, 654);
  const g = out.getContext('2d')!;
  // (The ink round the picture is left off: the door's own rails stand there.)
  const [inX, inY] = [piece.width * 0.012, piece.height * 0.012];
  g.drawImage(piece, inX, inY, piece.width - inX * 2, piece.height - inY * 2, 0, 0, out.width, out.height);
  const slats = 21;
  const high = out.height / slats;
  for (let i = 0; i < slats; i++) {
    const y = i * high;
    const shade = g.createLinearGradient(0, y, 0, y + high);
    shade.addColorStop(0, 'rgba(255,244,220,0.16)');
    shade.addColorStop(0.45, 'rgba(255,244,220,0)');
    shade.addColorStop(0.8, 'rgba(30,22,20,0.16)');
    shade.addColorStop(1, 'rgba(30,22,20,0.5)');
    g.fillStyle = shade;
    g.fillRect(0, y, out.width, high);
    g.fillStyle = 'rgba(30,22,20,0.62)';
    g.fillRect(0, y + high - 2, out.width, 2);
  }
  // (The door is in the shade of the box above it.)
  const box = g.createLinearGradient(0, 0, 0, 90);
  box.addColorStop(0, 'rgba(24,18,20,0.45)');
  box.addColorStop(1, 'rgba(24,18,20,0)');
  g.fillStyle = box;
  g.fillRect(0, 0, out.width, 90);
  return out;
}

/** A drawing seen through everywhere (a fan's guard), whose gaps are too narrow to be found one by one: all its white goes. */
function seeThrough(piece: HTMLCanvasElement): void {
  const g = piece.getContext('2d')!;
  const image = g.getImageData(0, 0, piece.width, piece.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    const [least, most] = [Math.min(data[i], data[i + 1], data[i + 2]), Math.max(data[i], data[i + 1], data[i + 2])];
    // (White on ink is grey: it goes by as much as it is white, and what is left of it is the ink.)
    if (most - least > 26) continue;
    const white = Math.min(1, Math.max(0, (least - 130) / 100));
    data[i + 3] *= 1 - white;
    for (let c = 0; c < 3; c++) data[i + c] *= 1 - white * 0.7;
  }
  g.putImageData(image, 0, 0);
}

interface Way {
  names: string[];
  /** What is drawn in code for whatever the sheet lacks. */
  standIn?: () => HTMLCanvasElement;
  make?: (piece: HTMLCanvasElement) => HTMLCanvasElement;
}
/** How each sheet is cut up. */
export const WAYS: Record<SheetName, Way> = {
  wheels: { names: RIMS.slice(0, 6), standIn: wheelSheet, make: squared },
  wheels_2: { names: RIMS.slice(6), standIn: wheelSheet2, make: squared },
  parts: { names: KINDS.slice(0, 8).map((k) => k.name), standIn: partSheet },
  // (The nitro bottle came after the sheet of parts was drawn, and has a sheet to itself: seen from six sides, of which the shop uses the first.)
  nitro: { names: ['front'] },
  icons: { names: [...ICONS] },
  frames: { names: [...FRAMES] },
  apps: { names: ['work', 'market', 'hairpins', 'roof', 'book', 'walls'], make: small },
  ...(Object.fromEntries(DECOR_SHEETS.map((slot) => [slot, { names: DECOR.filter((d) => d.sheet === slot).map((d) => d.name), standIn: slot === 'decor' ? decorSheet : undefined, make: slot === 'tables' ? squared : slot === 'doors' ? slatted : small }])) as Record<DecorSheet, Way>),
};
/** A rim's gaps are drawn dark, and a picture for the door or the turntable may have a white moon in it: only these have holes. */
const HOLED: SheetName[] = ['parts', 'nitro', 'icons', 'apps', 'rare', 'decor', 'small', 'large', 'walls'];

export interface Cut {
  pieces: Array<[string, HTMLCanvasElement]>;
  says: string;
}
/** One sheet cut up: the drawn one, or null, if there is none. */
export function piecesOf(slot: SheetName, drawn: HTMLCanvasElement | null): Cut {
  const { names, standIn, make } = WAYS[slot];
  const out = new Map<string, HTMLCanvasElement>();
  const fill = (sheet: HTMLCanvasElement) => cutSheet(sheet, ...GRID[slot], HOLED.includes(slot)).forEach((piece, i) => piece && names[i] && !out.has(names[i]) && out.set(names[i], make ? make(piece) : piece));
  if (drawn) fill(drawn);
  const missing = names.filter((name) => !out.has(name));
  // (What a drawn sheet lacks is filled from the stand-in, so nothing in the shop is ever invisible.)
  if (missing.length && standIn) fill(standIn());
  if (out.has('fan')) seeThrough(out.get('fan')!);
  return { pieces: [...out], says: drawn ? (missing.length ? `drawn, but nothing was found for: ${missing.join(', ')}` : 'drawn') : standIn || slot === 'nitro' ? 'stand-in' : 'not drawn yet' };
}
