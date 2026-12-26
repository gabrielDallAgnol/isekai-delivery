import { deflateSync, inflateSync, strFromU8, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { allKept, isOurs, isSet, sound, type Kept } from '../safe';
import { VALLEY_JOBS } from '../valley/jobsList';
import { KEY, readSave } from './save';

/**
 * THE SAVE AS A LINE OF TEXT, to be sent to oneself and pasted on another phone: `ISEKAI1.<all that is kept, packed>.<a sum
 * over it>`. It takes in whatever safe.ts counts as the player's, so a new thing that is kept there is in the code by
 * itself. It holds no name and nothing about the phone.
 *
 * What is pasted may be anything: half a code, a code with a greeting round it, or one that somebody has made up. So it
 * is read with care, shown before it replaces anything, and never trusted to be more than numbers and plain words.
 */
const MARK = 'ISEKAI';
const VERSION = 1;
/** One name with more text than this is left on the phone it is on (a run that is kept point by point, say): a code has to fit into a message. */
const LONGEST = 24_000;
/** No code of ours is nearly as long. */
const MOST = 200_000;

/** The sum: seven letters and digits, so that a code with a piece missing or a letter changed is known for one. */
function sumOf(text: string): string {
  let [a, b] = [0x811c9dc5, 0x1234567];
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
    b = Math.imul(b + text.charCodeAt(i), 0x2c1b3c6d) ^ (b >>> 13);
  }
  return (((a >>> 0) ^ (b >>> 0)) >>> 0).toString(36).padStart(7, '0');
}
// (No _ and no ~ in it: a messenger would take them for a wish to have the words slanted or struck out.)
const packed = (bytes: Uint8Array): string => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replaceAll('/', '-').replaceAll('=', '');
const unpacked = (text: string): Uint8Array => Uint8Array.from(atob(text.replaceAll('-', '/')), (c) => c.charCodeAt(0));

export function codeOf(all: Kept = allKept()): string {
  const kept = Object.fromEntries(Object.entries(all.kept).filter(([, text]) => text.length <= LONGEST));
  const body = packed(deflateSync(strToU8(JSON.stringify({ at: all.at, kept })), { level: 9 }));
  return `${MARK}${VERSION}.${body}.${sumOf(body)}`;
}

/** Words that would be read as part of the page are made plain. */
const plain = (x: unknown, deep = 0): unknown => {
  if (typeof x === 'string') return x.replace(/[<>]/g, '').slice(0, 2000);
  if (!x || typeof x !== 'object') return x;
  if (deep > 12) return null;
  if (Array.isArray(x)) return x.map((each) => plain(each, deep + 1));
  return Object.fromEntries(Object.entries(x).map(([name, value]) => [plain(name) as string, plain(value, deep + 1)]));
};

/** What a code holds, or what is wrong with it, in a sentence for the player. */
export function readCode(pasted: string): Kept | string {
  // (A messenger breaks long lines, puts in marks nobody sees, and somebody has written "here it is" in front.)
  const text = pasted.replace(/[\s\u00ad\u200b-\u200f\u2060\ufeff]/g, '');
  if (!text) return 'Paste the code into the box first.';
  const at = text.indexOf(MARK);
  if (at < 0) return 'That is not a save code. One begins with ISEKAI1.';
  const PIECE = 'A piece of the code is missing. Copy all of it, from ISEKAI1 to the very end.';
  if (text.length > MOST) return 'That is too long to be a save code.';
  const [, version, body, sum] = /^ISEKAI(\d+)\.([A-Za-z0-9+-]+)\.([0-9a-z]{7})/.exec(text.slice(at)) ?? [];
  if (!body) return PIECE;
  if (Number(version) > VERSION) return 'This code is from a newer game than this one. Close the game, open it again, and try once more.';
  if (sumOf(body) !== sum) return PIECE;
  try {
    const is: unknown = JSON.parse(strFromU8(inflateSync(unpacked(body))));
    if (!isSet(is)) return PIECE;
    const kept: Record<string, string> = {};
    for (const [name, was] of Object.entries(is.kept)) {
      const good = isOurs(name) ? sound(name, was) : undefined;
      // (The one name whose words are no JSON is one word.)
      if (good !== undefined) kept[name] = good === was ? was.replace(/[^a-z]/g, '').slice(0, 20) : JSON.stringify(plain(good));
    }
    if (!(KEY in kept)) return 'There is no garage in this code.';
    return { at: is.at, kept };
  } catch {
    return PIECE;
  }
}

export interface Holds {
  money: number;
  loads: number;
  jobs: number;
  parts: number;
  things: number;
  found: number;
  marks: number;
}
/** What a save comes to, in the few numbers a player knows his by. */
export function holds({ kept }: Kept): Holds {
  const read = (name: string) => sound(name, kept[name]);
  const save = readSave(read(KEY) ?? {});
  const bests = (read('isekai-valley-jobs') ?? {}) as Record<string, unknown>;
  const found = read('isekai-valley-found');
  // (Three for the time and three for the slide on each of the valley's timed roads: valley/coursesKept.ts.)
  const roads = Object.values((read('isekai-valley-roads') ?? {}) as Record<string, { got?: Record<string, unknown> } | null>);
  const marks = roads.flatMap((road) => [road?.got?.clock, road?.got?.slide]).reduce((sum: number, n) => sum + (Number.isInteger(n) ? Math.min(3, Math.max(0, n as number)) : 0), 0);
  return {
    money: save.money + (save.owed?.pay ?? 0),
    loads: save.trips,
    jobs: VALLEY_JOBS.filter(({ name }) => bests[name]).length,
    parts: Object.values(save.cars).reduce((sum, car) => sum + Object.values(car?.bought ?? {}).reduce((a, b) => a + (b ?? 0), 0), 0),
    things: save.decor.length,
    found: Array.isArray(found) ? found.length : 0,
    marks,
  };
}
/** When it was, as one says it: on this phone's clock. */
export function when(at: number): string {
  const day = new Date(at);
  if (Number.isNaN(day.getTime())) return 'some time ago';
  const time = day.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return day.toDateString() === new Date().toDateString() ? `today at ${time}` : `${day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}, ${time}`;
}
