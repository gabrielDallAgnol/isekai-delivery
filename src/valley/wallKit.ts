import { preparing } from '../labs/house/pictures';
import { inPieces, type Steps } from '../steps';
import { plasterColour, takingApart, type WallKit } from '../town/bays';
import type { Pace } from './pace';

/** The owner's wall sheet taken apart, and his thatch: what the houses' one picture, the things at their doors and the pieces of what breaks are all made from. Made once. */
export interface ValleyKit {
  walls: WallKit;
  straw: HTMLCanvasElement;
  plaster: number;
}

async function picture(url: string): Promise<ImageBitmap> {
  const res = await fetch(url);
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

let made: Promise<ValleyKit> | null = null;
export function valleyKit(base: string, pace: Pace): Promise<ValleyKit> {
  return (made ??= (async () => {
    const [sheet, roof] = await Promise.all([picture(`${base}art/house/walls.jpg`), picture(`${base}art/house/roof.jpg`)]);
    pace.fresh();
    // (Half the sheet's size is still twice what a wall here is drawn at, and is taken apart in a quarter of the time.)
    const half = await inPieces(onCanvas(sheet, 0.5), pace);
    const cut = (await inPieces(preparing('walls', half, half.width, half.height, 'file'), pace)).walls;
    if (!cut?.front) throw new Error('no wall was found on the wall sheet (public/art/house/walls.jpg)');
    const walls = await inPieces(takingApart(cut.front, cut.side, 2.7), pace);
    const straw = await inPieces(onCanvas(roof, 1), pace);
    return { walls, straw, plaster: plasterColour(walls) };
  })().catch((error) => {
    // (A picture that did not come once is asked for again by the next one who wants it.)
    made = null;
    throw error;
  }));
}
