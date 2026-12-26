import type { SheetName } from '../garage/sheets';

/**
 * The owner's pictures made ready BEFOREHAND (public/art/ready, by `node scripts/ready_art.mjs`), as a build gives them to
 * a player. They are the same pictures: the garage's sheets are cut up already, which took a phone several seconds before it
 * could show the garage; what the valley's houses use is as large as they use it; and all of them are packed closer (WebP),
 * at a fineness where no difference can be seen. Together 3.9 MB come over the network and not 7.3.
 *
 * Nothing can be out of date: the build puts the list in here only if it was made from the very pictures and the very code
 * that lie there now (scripts/ready_list.mjs). If not, this is null, the build says so, and the page takes the owner's
 * pictures and does all of it itself, as it does on the development server.
 */
export interface Ready {
  /** The garage's room, whole. */
  room: string;
  /** The thatch, half as large: for a phone, whose houses' picture is not finer. */
  straw: string;
  /** The wall sheet, half as large, which is how it is taken apart. */
  wall_sheet: string;
  sheets: Record<SheetName, CutBefore>;
}
/** One sheet cut up: a picture with its pieces side by side, on nothing, and where each lies in it. */
export interface CutBefore {
  /** Its file, if there is anything on it; and whom it was cut up for, whether they were found on it or not. */
  file: string;
  names: string[];
  says: string;
  pieces: Array<[name: string, x: number, y: number, wide: number, high: number]>;
}
export const READY: Ready | null = import.meta.env.VITE_READY_ART ? (JSON.parse(import.meta.env.VITE_READY_ART) as Ready) : null;

/** One of them, as a picture. (`at`: where the page's files are.) */
export async function readyPicture(file: string, at: string): Promise<ImageBitmap> {
  const res = await fetch(`${at}art/ready/${file}`);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return createImageBitmap(await res.blob());
}
