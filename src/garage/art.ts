import { clearPaper, findPaper } from '../labs/house/pictures';
import { bottle, decorSheet, partSheet, RIMS, wheelSheet, wheelSheet2 } from './drawn';
import { DECOR, DECOR_SHEETS, KINDS, type DecorName, type DecorSheet, type KindName } from './goods';
import { PICTURE } from './place';
import { FRAMES } from './skin';
import { helped } from '../valley/helper';

/**
 * The garage's pictures (docs/garage.md): the room, and sheets of things on white. Each is looked for in
 * public/art/garage. The room, the wheels, the parts and the first sheet of decorations have a stand-in made in code
 * until then; what is on the other sheets is not in the shop until its sheet is drawn. A sheet is cut up here: the
 * paper is taken off, and each drawing goes to the cell of the grid its middle lies in, trimmed to itself, so drawings
 * need not stand exactly in line.
 */
export type Slot = 'room' | 'wheels' | 'wheels_2' | 'parts' | 'nitro' | 'icons' | 'frames' | 'apps' | DecorSheet;
export const SLOTS: Slot[] = ['room', 'wheels', 'wheels_2', 'parts', 'nitro', 'icons', 'frames', 'apps', ...DECOR_SHEETS];
/** The things on the page's shelf, in the order they stand on their sheet. (The fifth, the car, is always a photograph of the player's own.) */
export const ICONS = ['jobs', 'parts', 'ecu', 'room'] as const;
export type IconName = (typeof ICONS)[number];
const GRID: Record<Exclude<Slot, 'room'>, [number, number]> = { wheels: [3, 2], wheels_2: [3, 3], parts: [4, 2], nitro: [3, 2], icons: [2, 2], frames: [3, 2], apps: [3, 2], rare: [3, 3], decor: [3, 3], small: [3, 3], large: [3, 3], walls: [3, 3], doors: [3, 2], tables: [3, 2] };

export interface Art {
  /** The room as painted, or null: then the stand-in is drawn. */
  room: HTMLCanvasElement | null;
  wheels: Map<string, HTMLCanvasElement>;
  parts: Map<KindName, HTMLCanvasElement>;
  /** Every decoration that there is a picture of. */
  decor: Map<DecorName, HTMLCanvasElement>;
  /** For the page itself (ui.ts, skin.ts): empty until they are drawn, and then used in place of what is made in code. */
  icons: Map<IconName, HTMLCanvasElement>;
  frames: Map<string, HTMLCanvasElement>;
  /** The computer's programs (computer.ts), likewise. */
  apps: Map<string, HTMLCanvasElement>;
  /** What each slot came from, and what is wrong with it if anything is. */
  says: Record<Slot, string>;
}

const blank = (w: number, h: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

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
function small(piece: HTMLCanvasElement): HTMLCanvasElement {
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

async function find(slot: Slot, at: string): Promise<HTMLCanvasElement | null> {
  const base = `${at}art/garage/${slot}`;
  let kinds = ['jpg', 'png', 'webp', 'jpeg'];
  let fresh = '';
  // (A build knows which pictures there are: asking a host for those that are not costs a phone a tenth of a second each.)
  let names = import.meta.env.VITE_GARAGE_ART?.split(' ');
  if (import.meta.env.DEV) {
    // (The development server says what is there, and is asked afresh each time: a picture just saved must show.)
    try {
      names = (await (await fetch('/__art/garage')).json()) as string[];
      fresh = `?t=${Date.now()}`;
    } catch {
      // (Every kind is tried instead.)
    }
  }
  if (names) kinds = kinds.filter((kind) => names.includes(`${slot}.${kind}`));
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

/** A picture file on white, no larger than is of use. */
export async function toCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, 3456 / Math.max(bitmap.width, bitmap.height));
  const canvas = blank(bitmap.width * scale, bitmap.height * scale);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

type Sheet = Exclude<Slot, 'room'>;
interface Way {
  names: string[];
  /** What is drawn in code for whatever the sheet lacks. */
  standIn?: () => HTMLCanvasElement;
  make?: (piece: HTMLCanvasElement) => HTMLCanvasElement;
}
/** How each sheet is cut up. */
const WAYS: Record<Sheet, Way> = {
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
const HOLED: Sheet[] = ['parts', 'nitro', 'icons', 'apps', 'rare', 'decor', 'small', 'large', 'walls'];

interface Cut {
  pieces: Array<[string, HTMLCanvasElement]>;
  says: string;
}
/** One sheet found and cut up. `at` is where the page's files are. */
export async function cutUp(slot: Sheet, at: string, given?: HTMLCanvasElement): Promise<Cut> {
  const drawn = given ?? (await find(slot, at));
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
/** The same as a helper sends it (valley/helper.ts): cutting takes a phone some seconds in all, and is done beside the page. */
export interface CutSent {
  pieces: Array<[string, ImageBitmap]>;
  says: string;
}

/** Everything ready to use. `given` are pictures dropped on the page, which go before those in the folder. */
export async function loadArt(given: Partial<Record<Slot, HTMLCanvasElement>> = {}): Promise<Art> {
  const at = import.meta.env.BASE_URL;
  const says = {} as Art['says'];
  const cut = async <T extends string>(slot: Sheet): Promise<Array<[T, HTMLCanvasElement]>> => {
    const sent = given[slot] ? null : await helped(`art/${slot}`);
    const { pieces, says: said } = sent ? { says: sent.says, pieces: sent.pieces.map(([name, piece]) => [name, unpacked(piece)] as const) } : await cutUp(slot, at, given[slot]);
    says[slot] = said;
    return pieces as Array<[T, HTMLCanvasElement]>;
  };
  const [painted, wheels, wheels2, parts, nitro, icons, frames, apps, ...sheets] = await Promise.all([
    given.room ?? find('room', at),
    cut('wheels'),
    cut('wheels_2'),
    cut<KindName>('parts'),
    cut('nitro'),
    cut<IconName>('icons'),
    cut('frames'),
    cut('apps'),
    ...DECOR_SHEETS.map((slot) => cut(slot)),
  ]);
  // An image model gives the shape it has nearest to the guide's, and squeezes the picture a little to fit: that is undone.
  const shape = PICTURE.width / PICTURE.height;
  const wide = painted ? painted.width / painted.height / shape : 1;
  let room = painted;
  if (painted && Math.abs(wide - 1) <= 0.02 && wide !== 1) {
    room = blank(painted.height * shape, painted.height);
    room.getContext('2d')!.drawImage(painted, 0, 0, room.width, room.height);
  }
  says.room = !room ? 'stand-in' : Math.abs(wide - 1) > 0.02 ? 'drawn, but not 4 to 3: the car will not sit right in it' : 'drawn';
  return {
    room,
    wheels: new Map([...wheels, ...wheels2]),
    icons: new Map(icons),
    frames: new Map(frames),
    apps: new Map(apps),
    parts: new Map(parts).set('nitro', nitro[0]?.[1] ?? small(bottle())),
    decor: new Map(sheets.flat()),
    says,
  };
}
/** A picture a helper sent, as a canvas like any other. */
function unpacked(piece: ImageBitmap): HTMLCanvasElement {
  const out = blank(piece.width, piece.height);
  out.getContext('2d')!.drawImage(piece, 0, 0);
  piece.close();
  return out;
}
