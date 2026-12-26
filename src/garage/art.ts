import { bottle } from './drawn';
import { DECOR_SHEETS, type DecorName, type KindName } from './goods';
import { PICTURE } from './place';
import { aMoment } from '../steps';
import { READY, readyFile, type CutBefore } from '../look/readyArt';
import { helped } from '../valley/helper';
import { blank, piecesOf, small, WAYS, type Cut, type ICONS, type SheetName } from './sheets';

/**
 * The garage's pictures (docs/garage.md): the room, and sheets of things on white. Each is looked for in
 * public/art/garage. The room, the wheels, the parts and the first sheet of decorations have a stand-in made in code
 * until then; what is on the other sheets is not in the shop until its sheet is drawn. How a sheet is cut up into its
 * drawings is in sheets.ts. A build has them cut already (look/readyArt.ts).
 */
export { cutSheet } from './sheets';
export type Slot = 'room' | SheetName;
export const SLOTS: Slot[] = ['room', 'wheels', 'wheels_2', 'parts', 'nitro', 'icons', 'frames', 'apps', ...DECOR_SHEETS];
export type IconName = (typeof ICONS)[number];

/**
 * The room's picture, for whoever takes something from it. It is nine million dots, 36 MB, and the page keeps them once at
 * most: as a canvas (the owner's own file, or the stand-in), or only until they are with the graphics chip (`chip`, upside
 * down as the chip wants it), and from then on not at all.
 */
export interface RoomPicture {
  readonly width: number;
  readonly height: number;
  readonly canvas: HTMLCanvasElement | null;
  readonly chip: ImageBitmap | null;
  /** All of it, drawn so large at that place. Not after `chip` has been closed. */
  onto(g: CanvasRenderingContext2D, x: number, y: number, wide: number, high: number): void;
  /** The same as `chip` once more, for a graphics chip that has it no longer: whole, or only so many dots wide. */
  again(wide?: number): Promise<ImageBitmap>;
}
export interface Art {
  /** The room as painted, or null: then the stand-in is drawn. */
  room: RoomPicture | null;
  wheels: Map<string, HTMLCanvasElement>;
  parts: Map<KindName, HTMLCanvasElement>;
  /** Every decoration that there is a picture of. */
  decor: Map<DecorName, HTMLCanvasElement>;
  /** The names of all there will be, once `rest` is there: what is not wanted at once comes after the garage has been seen. */
  known: ReadonlySet<DecorName>;
  rest: Promise<void> | null;
  /**
   * The shop's pictures are 85 MB once they are unpacked, more than all the valley's together, and out on the road nobody
   * sees one. Let go of all but these; and bring them all back, from the files as they came (which are small, and kept).
   */
  letGo(but: ReadonlySet<string>): void;
  bringBack(): Promise<void>;
  /** For the page itself (ui.ts, skin.ts): empty until they are drawn, and then used in place of what is made in code. */
  icons: Map<IconName, HTMLCanvasElement>;
  frames: Map<string, HTMLCanvasElement>;
  /** The computer's programs (computer.ts), likewise. */
  apps: Map<string, HTMLCanvasElement>;
  /** What each slot came from, and what is wrong with it if anything is. */
  says: Record<Slot, string>;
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

/** A picture file on white, no larger than is of use. */
export const toCanvas = async (blob: Blob): Promise<HTMLCanvasElement> => onCanvas(await createImageBitmap(blob));
function onCanvas(bitmap: ImageBitmap): HTMLCanvasElement {
  const scale = Math.min(1, 3456 / Math.max(bitmap.width, bitmap.height));
  const canvas = blank(bitmap.width * scale, bitmap.height * scale);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** One sheet found and cut up. `at` is where the page's files are. */
export const cutUp = async (slot: SheetName, at: string, given?: HTMLCanvasElement): Promise<Cut> => piecesOf(slot, given ?? (await find(slot, at)));

/** One of the sheets that were cut up beforehand (look/readyArt.ts), or null. */
const before = (slot: SheetName): CutBefore | null => {
  const cut = READY?.sheets[slot];
  // (The things of the shop may have been given other names since.)
  return cut && cut.names.join() === WAYS[slot].names.join() ? cut : null;
};
/** The files as they came, for whoever wants a sheet again (`bringBack`). */
const files = new Map<string, Blob>();
async function cutBefore({ file, says, pieces }: CutBefore, at: string, priority?: RequestPriority): Promise<Cut> {
  if (!pieces.length) return { says, pieces: [] };
  const packed = files.get(file) ?? (await readyFile(file, at, priority));
  files.set(file, packed);
  const all = await createImageBitmap(packed);
  const cut: Cut['pieces'] = [];
  for (const [name, x, y, wide, high] of pieces) {
    const out = blank(wide, high);
    // (Many are read back when they are put into the picture: dressing.ts.)
    out.getContext('2d', { willReadFrequently: true })!.drawImage(all, x, y, wide, high, 0, 0, wide, high);
    cut.push([name, out]);
    await aMoment();
  }
  all.close();
  return { says, pieces: cut };
}
/** A room that lies on a canvas. */
export const roomOn = (canvas: HTMLCanvasElement): RoomPicture => ({
  width: canvas.width,
  height: canvas.height,
  canvas,
  chip: null,
  onto: (g, x, y, wide, high) => g.drawImage(canvas, x, y, wide, high),
  again: (wide) => createImageBitmap(canvas, wide ? { ...FOR_CHIP, resizeWidth: wide } : FOR_CHIP),
});
const FOR_CHIP: ImageBitmapOptions = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
/**
 * The room as painted: as the graphics chip wants it, upside down and with nothing left to be worked out, and laid on no
 * canvas at all. (From a canvas it held up the page's first picture by a fifth of a second and more, and the canvas itself
 * was 36 MB for as long as the page was open.) `canvas`: it is wanted as one all the same.
 */
async function roomPainted(at: string, canvas: boolean): Promise<RoomPicture | null> {
  if (READY && !canvas)
    try {
      const file = await readyFile(READY.room, at);
      const again = (wide?: number) => createImageBitmap(file, wide ? { ...FOR_CHIP, resizeWidth: wide } : FOR_CHIP);
      const chip = await again();
      const { width, height } = chip;
      const shape = PICTURE.width / PICTURE.height;
      // (An image model gives the shape it has nearest to the guide's. As the chip lays it out over the guide's own shape,
      // that is undone by itself: the picture need only say that it has it. One that is quite another goes on a canvas.)
      if (Math.abs(width / height / shape - 1) <= 0.02)
        return {
          width: Math.round(height * shape), height, canvas: null, chip, again,
          onto(g, x, y, wide, high) {
            g.save();
            g.translate(x, y + high);
            g.scale(1, -1);
            g.drawImage(chip, 0, 0, wide, high);
            g.restore();
          },
        };
      chip.close();
    } catch (error) {
      console.warn(error);
    }
  const found = await find('room', at);
  return found && roomOn(found);
}

/** The same as a helper sends it (valley/helper.ts): cutting takes a phone some seconds in all, and is done beside the page. */
export interface CutSent {
  pieces: Array<[string, ImageBitmap]>;
  says: string;
}

/**
 * Everything ready to use. `given` are pictures dropped on the page, which go before those in the folder. `wanted` are the
 * things that are seen as soon as the garage is (the rim he drives on, whatever hangs on his walls): only the sheets that
 * have one of them are waited for, and the shop's others come while he looks round (`rest`). `framed` is told of the page's
 * own plates as soon as they are there, which is long before the room is; `canvas`: the room is wanted as a canvas; `after`: the
 * shop's others are not sent for before that.
 */
export async function loadArt(given: Partial<Record<Slot, HTMLCanvasElement>> = {}, wanted: ReadonlySet<string> | null = null, { framed, canvas = false, after = null }: { framed?(frames: Art['frames']): void | Promise<void>; canvas?: boolean; after?: Promise<unknown> | null } = {}): Promise<Art> {
  const at = import.meta.env.BASE_URL;
  const says = {} as Art['says'];
  const cut = async <T extends string>(slot: SheetName, priority?: RequestPriority): Promise<Array<[T, HTMLCanvasElement]>> => {
    const ready = given[slot] ? null : before(slot);
    // (One that does not arrive is cut from its sheet, like one that is not there.)
    const had = ready && (await cutBefore(ready, at, priority).catch((error) => (console.warn(error), null)));
    const sent = had || given[slot] ? null : await helped(`art/${slot}`);
    const { pieces, says: said } = had ?? (sent ? { says: sent.says, pieces: sent.pieces.map(([name, piece]) => [name, unpacked(piece)] as const) } : await cutUp(slot, at, given[slot]));
    says[slot] = said;
    return pieces as Array<[T, HTMLCanvasElement]>;
  };
  // What only the shop shows. (Of a sheet that has not been cut up nobody knows yet what is on it.)
  const [wheels, decor] = [new Map<string, HTMLCanvasElement>(), new Map<DecorName, HTMLCanvasElement>()];
  const known = new Set<DecorName>();
  const shop: Array<{ slot: SheetName; into: Map<string, HTMLCanvasElement> }> = [...(['wheels', 'wheels_2'] as const).map((slot) => ({ slot, into: wheels })), ...DECOR_SHEETS.map((slot) => ({ slot, into: decor }))];
  const later: typeof shop = [];
  const gone = new Set<SheetName>();
  const first: typeof shop = [];
  for (const one of shop) {
    const names = (!given[one.slot] && before(one.slot)?.pieces.map(([name]) => name)) || null;
    (wanted && names && !names.some((name) => wanted.has(name)) ? later : first).push(one);
    if (names && one.into === decor) for (const name of names) known.add(name as DecorName);
  }
  const bring = ({ slot, into }: (typeof shop)[number], priority?: RequestPriority) =>
    cut(slot, priority).then((pieces) => {
      for (const [name, piece] of pieces) {
        // (One that was never let go of stays the one it was: it may be on a wall.)
        if (!into.has(name)) into.set(name, piece);
        if (into === decor) known.add(name as DecorName);
      }
    });
  const plates = cut('frames').then(async (pieces) => {
    const frames = new Map(pieces);
    await framed?.(frames);
    return frames;
  });
  const [painted, parts, nitro, icons, frames, apps] = await Promise.all([given.room ? roomOn(given.room) : roomPainted(at, canvas), cut<KindName>('parts'), cut('nitro'), cut<IconName>('icons'), plates, cut('apps'), ...first.map((one) => bring(one))]);
  // An image model gives the shape it has nearest to the guide's, and squeezes the picture a little to fit: that is undone here, too.
  const shape = PICTURE.width / PICTURE.height;
  const wide = painted ? painted.width / painted.height / shape : 1;
  let room = painted;
  if (painted?.canvas && Math.abs(wide - 1) <= 0.02 && wide !== 1) {
    const right = blank(painted.height * shape, painted.height);
    painted.onto(right.getContext('2d')!, 0, 0, right.width, right.height);
    room = roomOn(right);
  }
  says.room = !room ? 'stand-in' : Math.abs(wide - 1) > 0.02 ? 'drawn, but not 4 to 3: the car will not sit right in it' : 'drawn';
  return {
    room,
    wheels,
    icons: new Map(icons),
    frames,
    apps: new Map(apps),
    parts: new Map(parts).set('nitro', nitro[0]?.[1] ?? small(bottle())),
    decor,
    known,
    letGo(but) {
      for (const { slot, into } of shop) {
        // (Only what can be had again without cutting a sheet up.)
        if (given[slot] || !before(slot)) continue;
        for (const [name] of before(slot)!.pieces) if (!but.has(name) && into.delete(name)) gone.add(slot);
      }
    },
    async bringBack() {
      const all = shop.filter(({ slot }) => gone.delete(slot));
      await Promise.all(all.map((one) => bring(one, 'low')));
    },
    rest: later.length ? Promise.resolve(after).then(() => Promise.all(later.map((one) => bring(one, 'low')))).then(() => {}) : null,
    says,
  };
}
/** A picture a helper sent, as a canvas like any other. */
function unpacked(piece: ImageBitmap): HTMLCanvasElement {
  const out = blank(piece.width, piece.height);
  out.getContext('2d', { willReadFrequently: true })!.drawImage(piece, 0, 0);
  piece.close();
  return out;
}
