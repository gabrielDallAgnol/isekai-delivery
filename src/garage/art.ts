import { clearPaper, findPaper } from '../labs/house/pictures';
import { bottle, decorSheet, partSheet, RIMS, wheelSheet, wheelSheet2 } from './drawn';
import { DECOR, DECOR_SHEETS, KINDS, type DecorName, type DecorSheet, type KindName } from './goods';
import { PICTURE } from './place';
import { FRAMES } from './skin';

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
  const near = (p: number) => !paper[p] && Math.abs(data[p * 4] - colour[0]) <= 7 && Math.abs(data[p * 4 + 1] - colour[1]) <= 7 && Math.abs(data[p * 4 + 2] - colour[2]) <= 7;
  const least = w * h * 0.000007;
  const seen = new Uint8Array(w * h);
  const patch: number[] = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !near(start)) continue;
    patch.length = 0;
    patch.push(start);
    seen[start] = 1;
    for (let i = 0; i < patch.length; i++) {
      const p = patch[i];
      for (const [next, on] of [[p - 1, p % w > 0], [p + 1, p % w < w - 1], [p - w, p >= w], [p + w, p < w * (h - 1)]] as const) {
        if (!on || seen[next] || !near(next)) continue;
        seen[next] = 1;
        patch.push(next);
      }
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

/** Everything ready to use. `given` are pictures dropped on the page, which go before those in the folder. */
export async function loadArt(given: Partial<Record<Slot, HTMLCanvasElement>> = {}): Promise<Art> {
  const [painted, wheels, wheels2, parts, nitro, icons, frames, apps, ...sheets] = await Promise.all(SLOTS.map(async (slot) => given[slot] ?? (await find(slot))));
  const says = {} as Art['says'];
  const cut = <T extends string>(slot: Exclude<Slot, 'room'>, drawn: HTMLCanvasElement | null, standIn: (() => HTMLCanvasElement) | null, names: T[], make = (c: HTMLCanvasElement) => c): Map<T, HTMLCanvasElement> => {
    const out = new Map<T, HTMLCanvasElement>();
    // (A rim's gaps are drawn dark, and a picture for the door or the turntable may have a white moon in it.)
    const holes = slot === 'parts' || slot === 'nitro' || slot === 'icons' || slot === 'apps' || slot === 'rare' || slot === 'decor' || slot === 'small' || slot === 'large' || slot === 'walls';
    const fill = (sheet: HTMLCanvasElement) => cutSheet(sheet, ...GRID[slot], holes).forEach((piece, i) => piece && names[i] && !out.has(names[i]) && out.set(names[i], make(piece)));
    if (drawn) fill(drawn);
    const missing = names.filter((name) => !out.has(name));
    says[slot] = drawn ? (missing.length ? `drawn, but nothing was found for: ${missing.join(', ')}` : 'drawn') : standIn ? 'stand-in' : 'not drawn yet';
    // (What a drawn sheet lacks is filled from the stand-in, so nothing in the shop is ever invisible.)
    if (missing.length && standIn) fill(standIn());
    return out;
  };
  // An image model gives the shape it has nearest to the guide's, and squeezes the picture a little to fit: that is undone.
  const shape = PICTURE.width / PICTURE.height;
  const wide = painted ? painted.width / painted.height / shape : 1;
  let room = painted;
  if (painted && Math.abs(wide - 1) <= 0.02 && wide !== 1) {
    room = blank(painted.height * shape, painted.height);
    room.getContext('2d')!.drawImage(painted, 0, 0, room.width, room.height);
  }
  says.room = !room ? 'stand-in' : Math.abs(wide - 1) > 0.02 ? 'drawn, but not 4 to 3: the car will not sit right in it' : 'drawn';
  // The nitro bottle came after the sheet of parts was drawn, and has a sheet to itself: seen from six sides, of which the shop uses the first.
  const drawnBottle = nitro ? cut('nitro', nitro, null, ['front']).get('front') : undefined;
  says.nitro ??= 'stand-in';
  const decor = new Map(DECOR_SHEETS.flatMap((slot, i) => [...cut(slot, sheets[i], slot === 'decor' ? decorSheet : null, DECOR.filter((d) => d.sheet === slot).map((d) => d.name), slot === 'tables' ? squared : slot === 'doors' ? slatted : small)]));
  if (decor.has('fan')) seeThrough(decor.get('fan')!);
  return {
    room,
    wheels: new Map([...cut('wheels', wheels, wheelSheet, RIMS.slice(0, 6), squared), ...cut('wheels_2', wheels2, wheelSheet2, RIMS.slice(6), squared)]),
    icons: cut('icons', icons, null, [...ICONS]),
    frames: cut('frames', frames, null, [...FRAMES]),
    apps: cut('apps', apps, null, ['work', 'market', 'hairpins', 'roof', 'book', 'walls'], small),
    parts: cut('parts', parts, partSheet, KINDS.slice(0, 8).map((k) => k.name)).set('nitro', drawnBottle ?? small(bottle())),
    decor,
    says,
  };
}
