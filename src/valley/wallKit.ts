import { prepare } from '../labs/house/pictures';
import { plasterColour, takeApart, type WallKit } from '../town/bays';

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
function onCanvas(from: ImageBitmap, by: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(from.width * by);
  canvas.height = Math.round(from.height * by);
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(from, 0, 0, canvas.width, canvas.height);
  from.close();
  return canvas;
}

let made: Promise<ValleyKit> | null = null;
export function valleyKit(base: string): Promise<ValleyKit> {
  return (made ??= (async () => {
    const [sheet, roof] = await Promise.all([picture(`${base}art/house/walls.jpg`), picture(`${base}art/house/roof.jpg`)]);
    // (Half the sheet's size is still twice what a wall here is drawn at, and is taken apart in a quarter of the time.)
    const half = onCanvas(sheet, 0.5);
    const cut = prepare('walls', half, half.width, half.height, 'file').walls;
    if (!cut?.front) throw new Error('no wall was found on the wall sheet (public/art/house/walls.jpg)');
    const walls = takeApart(cut.front, cut.side, 2.7);
    return { walls, straw: onCanvas(roof, 1), plaster: plasterColour(walls) };
  })());
}
