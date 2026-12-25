import { CELL, type Sheet } from '../town/peopleSheet';

/**
 * A face for a card: the head of a kind of person's standing figure, cut from the same picture the town's people are
 * drawn from (town/peopleSheet.ts). So whoever is at the car's window has the face they have in the street, and the
 * owner's drawings are the portraits without his drawing anything more. Each is cut once and kept.
 */
const kept = new Map<string, string>();

export function faceOf(sheet: Sheet, who: number, px = 132): string {
  const member = sheet.members[who];
  const had = kept.get(member.name);
  if (had) return had;
  const { canvas } = sheet;
  // The first of a kind's drawings is the one that stands still, seen from the front: [left, bottom, width, height] as shares of the picture.
  const cell = sheet.cells[who];
  const x0 = Math.round(cell[0] * canvas.width);
  const wide = Math.round(cell[2] * canvas.width);
  const high = Math.round(cell[3] * canvas.height);
  const y0 = Math.round((1 - cell[1] - cell[3]) * canvas.height);
  const feet = high * (1 - CELL.ground / CELL.tall);
  // The top of whatever is drawn in it (a hat stands above the head it is on).
  const { data } = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(x0, y0, wide, high);
  let top = 0;
  find: for (; top < high; top++) for (let x = 0; x < wide; x++) if (data[(top * wide + x) * 4 + 3] > 60) break find;
  // A head and its hat are the top third and a little of the figure, and no wider than that is tall.
  const side = Math.max(8, (feet - top) * 0.37);
  const face = Object.assign(document.createElement('canvas'), { width: px, height: px });
  const g = face.getContext('2d')!;
  g.fillStyle = '#e3d3ae';
  g.fillRect(0, 0, px, px);
  g.imageSmoothingQuality = 'high';
  g.drawImage(canvas, x0 + wide / 2 - side / 2, y0 + top - side * 0.04, side, side, 0, 0, px, px);
  const url = face.toDataURL('image/png');
  kept.set(member.name, url);
  return url;
}
