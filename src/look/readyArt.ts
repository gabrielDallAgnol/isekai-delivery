import type { SheetName } from '../garage/sheets';

/**
 * The owner's pictures made ready BEFOREHAND (public/art/ready, by `node scripts/ready_art.mjs`), as a build gives them to
 * a player. They are the same pictures: the garage's sheets are cut up already, which took a phone several seconds before it
 * could show the garage; what the valley's houses use is as large as they use it; and all of them are packed closer (WebP),
 * at a fineness where no difference can be seen. The whole game then comes over the network
 * in 5.9 MB and not 8.5, and less than 2 MB of that has to be there before the garage is.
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

/** One of them, as a picture. `at` is where the page's files are; `priority` is low for what nobody is waiting for yet. */
export const readyPicture = async (file: string, at: string, priority?: RequestPriority): Promise<ImageBitmap> => createImageBitmap(await readyFile(file, at, priority));
/** Those the page asked for before any of its code was there (vite.config.ts): each is given once. */
const first = (globalThis as { FIRST_PICTURES?: Record<string, Promise<Blob>> }).FIRST_PICTURES ?? {};
/** They have all come, or will not: from then on the line is free for what is wanted later. */
export const firstPictures: Promise<unknown> = Promise.allSettled(Object.values(first));
export async function readyFile(file: string, at: string, priority: RequestPriority = 'auto'): Promise<Blob> {
  const early = first[file];
  delete first[file];
  const had = await early?.catch(() => null);
  if (had) return had;
  const ask = async (): Promise<Blob> => {
    const res = await fetch(`${at}art/ready/${file}`, { priority });
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    return res.blob();
  };
  // (Once more before it is given up: what is taken in its place is the owner's own picture, many times as large.)
  return ask().catch(ask);
}
