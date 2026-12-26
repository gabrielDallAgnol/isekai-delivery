import { preparing } from '../labs/house/pictures';
import { inPieces, type Steps } from '../steps';
import { plasterColour, takingApart, type Bay, type WallKit } from '../town/bays';
import { READY, readyPicture } from '../look/readyArt';
import { helped } from './helper';
import type { Pace } from './pace';

/** The owner's wall sheet taken apart, and his thatch: what the houses' one picture, the things at their doors and the pieces of what breaks are all made from. Made once. */
export interface ValleyKit {
  walls: WallKit;
  straw: HTMLCanvasElement;
  plaster: number;
}

async function picture(url: string): Promise<ImageBitmap> {
  const res = await fetch(url, { priority: 'low' });
  if (!res.ok) throw new Error(`the houses need a picture that did not arrive: ${url}`);
  return createImageBitmap(await res.blob());
}
/** So many lines of a picture are laid on its canvas in one go. */
const BAND = 256;
function* onCanvas(from: ImageBitmap, by: number): Steps<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(from.width * by);
  canvas.height = Math.round(from.height * by);
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  for (let y = 0; y < canvas.height; y += BAND) {
    g.drawImage(from, 0, y / by, from.width, BAND / by, 0, y, canvas.width, BAND);
    // (Looked at once, so that it is drawn here and now, and not together with whatever is done with it next.)
    g.getImageData(0, 0, 1, 1);
    yield;
  }
  from.close();
  return canvas;
}

/** The same as a helper beside the page sends it (helper.ts): each canvas as a picture. */
export interface KitSent {
  walls: Omit<WallKit, 'bays' | 'post'> & { bays: Array<Omit<Bay, 'canvas'> & { canvas: ImageBitmap }>; post: ImageBitmap };
  straw: ImageBitmap;
  plaster: number;
}
export async function kitToSend({ walls, straw, plaster }: ValleyKit): Promise<KitSent> {
  const bays = await Promise.all(walls.bays.map(async (bay) => ({ ...bay, canvas: await createImageBitmap(bay.canvas) })));
  return { walls: { ...walls, bays, post: await createImageBitmap(walls.post) }, straw: await createImageBitmap(straw), plaster };
}
function* kitSent({ walls, straw, plaster }: KitSent): Steps<ValleyKit> {
  const bays: Bay[] = [];
  for (const bay of walls.bays) bays.push({ ...bay, canvas: yield* onCanvas(bay.canvas, 1) });
  return { walls: { ...walls, bays, post: yield* onCanvas(walls.post, 1) }, straw: yield* onCanvas(straw, 1), plaster };
}

let made: Promise<ValleyKit> | null = null;
/** The wall sheet, half as large, and the thatch: from what was made ready beforehand, or from the owner's own files. */
async function drawnFor(base: string, light: boolean, pace: Pace): Promise<[HTMLCanvasElement, HTMLCanvasElement]> {
  const ready = async (file: string | undefined, whole: string, by: number) => {
    const had = file && (await readyPicture(file, base).catch(() => null));
    return had ? inPieces(onCanvas(had, 1), pace) : inPieces(onCanvas(await picture(`${base}art/house/${whole}`), by), pace);
  };
  // (Half the sheet's size is still twice what a wall here is drawn at, and is taken apart in a quarter of the time.)
  return Promise.all([ready(READY?.wall_sheet, 'walls.jpg', 0.5), ready(light ? READY?.straw : undefined, 'roof.jpg', 1)]);
}
export function valleyKit(base: string, light: boolean, pace: Pace): Promise<ValleyKit> {
  return (made ??= (async () => {
    const sent = await helped('kit', pace);
    if (sent) return inPieces(kitSent(sent), pace);
    const [half, straw] = await drawnFor(base, light, pace);
    pace.fresh();
    const cut = (await inPieces(preparing('walls', half, half.width, half.height, 'file'), pace)).walls;
    if (!cut?.front) throw new Error('no wall was found on the wall sheet (public/art/house/walls.jpg)');
    const walls = await inPieces(takingApart(cut.front, cut.side, 2.7), pace);
    return { walls, straw, plaster: plasterColour(walls) };
  })().catch((error) => {
    // (A picture that did not come once is asked for again by the next one who wants it.)
    made = null;
    throw error;
  }));
}
