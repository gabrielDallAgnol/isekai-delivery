import type { CutSent, Slot } from '../garage/art';
import type { AtlasSent } from './housesAtlas';
import type { HouseBlock } from './housesBlocks';
import type { Lot } from './housesPlan';
import type { Pace } from './pace';
import type { Table } from './table';
import type { GroundNumbers } from './terrainMaps';
import type { LandSent } from './valleyLand';
import type { MapSent } from './valleyMapPaint';
import type { KitSent } from './wallKit';
import type { CardsSent } from './woodsCards';
import type { StandsSent } from './woodsFar';
import type { WoodsTables } from './woodsPlan';

/**
 * What is worked out BESIDE the page. Nearly everything the valley needs before it can be drawn is only numbers and
 * pictures: where the seven thousand houses stand, how far each point of the ground is from a road, how a cedar looks from
 * three hundred metres. Two helpers (workers, helperWork.ts) make all that on other cores of the phone, from the first
 * moment the page is there, and before it they cut up the garage's own sheets. The garage loses nothing by it, and the
 * page is left with what only it can do: to join the numbers into shapes and hand them to the graphics chip.
 *
 * THE SAME CODE makes it here or there. Whoever needs something asks for it with `helped`, and is given it, or null: then
 * there is no helper (an old phone, or a host that allows none) or it could not do it, and he makes it himself as he
 * always did. So nothing depends on the helpers, and nothing can be out of date: there is no file that could be.
 *
 * To add something: its name and what is sent in `Made`, how it is made in helperWork.ts, and `helped` where it is wanted.
 */
type Sheets = { [K in Exclude<Slot, 'room'> as `art/${K}`]: CutSent };
/** The garage's own sheets (garage/art.ts), and what the valley is made of. */
export interface Made extends Sheets {
  land: LandSent;
  /** Every lot of the valley (housesPlan.ts), and the houses on them, block by block. */
  lots: Table<Lot>;
  blocks: HouseBlock[];
  /** The owner's wall sheet taken apart, and the picture all houses wear. */
  kit: KitSent;
  atlas: AtlasSent;
  /** What the ground is painted from, and its three painted tiles. */
  ground: GroundNumbers;
  tiles: Record<'turf' | 'earth' | 'mould', Uint8ClampedArray>;
  /** What is worked out once about where woods grow, the stands of trees far off, and the sheet of trees as cards. */
  woods: WoodsTables;
  stands: StandsSent[];
  cards: CardsSent;
  /** The maps, painted. */
  map: MapSent;
}
export type MadeName = keyof Made;

/** What a helper is told, once. */
export interface HelperAsks {
  who: 'places' | 'pictures';
  /** Where the page's files are, in full. */
  base: string;
  light: boolean;
  /** What is wanted of it, in order. */
  names: MadeName[];
  /** The land goes from the one helper to the other by this. */
  land: MessagePort;
}
/** The other thing it may be told, later: the helper that reads the land is gone and never passed it on, so nobody need wait for it. */
export interface LandIsLost {
  lost: true;
}
/** And what it says: that it is there, that something is made or could not be, that it has done all it has to do. */
export type HelperSays = { here: true } | { name: MadeName; made: unknown; took: number } | { name: MadeName; wrong: string } | { done: true };

/** Who makes what, in this order: the garage is seen first, so its sheets go before all of the valley. (And the valley's in the order in which the page asks for them: the ground first of all.) */
export const BY: Record<HelperAsks['who'], MadeName[]> = {
  places: ['art/parts', 'art/tables', 'art/walls', 'art/decor', 'art/frames', 'art/wheels', 'art/nitro', 'art/apps', 'land', 'lots', 'woods', 'ground', 'stands', 'blocks'],
  pictures: ['art/doors', 'art/icons', 'art/small', 'art/large', 'art/wheels_2', 'art/rare', 'tiles', 'kit', 'atlas', 'cards', 'map'],
};
/** A helper says that it is there every so often, ms, also while it waits for the network. One that has not said a word for SILENT is given up. */
export const BEAT = 2000;
const SILENT = 15000;
/**
 * But before its first word its code has to arrive, and on a slow line that waits behind the garage's pictures. A file that
 * is not there is told at once (`onerror`), so this long wait is only for one that is really on its way.
 */
const ARRIVES = 90000;

const due = new Map<MadeName, { made: Promise<unknown>; tell(made: unknown): void }>();
/** How long each thing took to make beside the page, ms: for run files. */
export const helperTook: Partial<Record<MadeName, number>> = {};

/** Whoever has started the helpers hands them over here (helperStart.ts). */
export function expect(helpers: Array<{ names: MadeName[]; worker: Worker }>): void {
  for (const { names, worker } of helpers) {
    const left = new Set(names);
    for (const name of left) {
      let tell!: (made: unknown) => void;
      due.set(name, { made: new Promise((done) => (tell = done)), tell });
    }
    const tell = (name: MadeName, made: unknown) => (left.delete(name), due.get(name)?.tell(made));
    /** It is gone: whatever it still had to do is done by the page. */
    const end = (why?: string) => {
      clearTimeout(silent);
      if (why && left.size) console.warn(`The valley is made without a helper: ${why}`);
      // (The other one has its land from this one, and would wait for it for ever: the map would never be there, and the
      // valley never open. If it has come by after all, being told so does nothing.)
      if (left.has('land')) for (const { worker: other } of helpers) if (other !== worker) other.postMessage({ lost: true } satisfies LandIsLost);
      for (const name of left) tell(name, null);
      worker.terminate();
    };
    const listen = (wait: number) => setTimeout(() => end('nothing has been heard of it'), wait);
    let silent = listen(ARRIVES);
    worker.onerror = (event) => (event.preventDefault(), end(event.message || 'it did not start'));
    worker.onmessageerror = () => end('what it said cannot be read');
    worker.onmessage = ({ data }: MessageEvent<HelperSays>) => {
      clearTimeout(silent);
      silent = listen(SILENT);
      if ('done' in data) end();
      else if ('wrong' in data) console.warn(`A helper could not make "${data.name}": ${data.wrong}`), tell(data.name, null);
      else if ('name' in data) (helperTook[data.name] = data.took), tell(data.name, data.made);
    };
  }
}

/** Whether a helper has it in hand. */
export const isComing = (name: MadeName): boolean => due.has(name);
/**
 * What a helper has made, or will have in a moment; null if it has to be made here. It is given once: whoever wants it for
 * longer keeps it.
 */
export async function helped<K extends MadeName>(name: K, pace?: Pace): Promise<Made[K] | null> {
  const coming = due.get(name);
  if (!coming) return null;
  const made = (await coming.made) as Made[K] | null;
  due.delete(name);
  if (!pace) return made;
  // (It comes at any moment, and is seen to when it is the page's turn.)
  pace.fresh();
  if (pace.limited) await pace.rest();
  return made;
}
