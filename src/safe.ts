/**
 * THE SAVE, KEPT SAFE. Whatever a player has done is written in the browser's own store (localStorage), under a few names
 * that begin with `isekai-`: the garage (garage/save.ts), the deliveries (valley/jobsBest.ts), what was found
 * (valley/found.ts), and what comes to be added. That store may lose a thing or hold half of it, a phone may clear it, and
 * some browsers refuse it. So beside it there are
 *
 *   - one EARLIER copy of all the names together, a few minutes old, in the same store. A name that cannot be read is read
 *     from there;
 *   - a SECOND HOME in the browser's other store (IndexedDB), written a moment after the first. It is looked into when the
 *     first is empty or broken as the game opens. What found no room in the first stands only here, and in the first there
 *     is an empty text under its name, which says so;
 *   - what was SET ASIDE when a save code took its place (saveCode.ts), to be brought back.
 *
 * To keep something new: write it with `keepText` and read it with `readKept`, under a name that begins with `isekai-`. It
 * is then in all of the above and in the save code, with nothing more to do. What belongs to this phone and not to the
 * player (how much it can draw) goes into STAYS.
 */
const OURS = /^isekai-[a-z0-9-]{1,40}$/;
/** Said without the word in front, since it is older than the rule. */
const ALSO = ['handling'];
/** Kept by this file for itself. */
const EARLIER = 'isekai-earlier';
const ASIDE = 'isekai-aside';
/** Only of use to this phone, or older than the save itself. */
const STAYS = [EARLIER, ASIDE, 'isekai-valley-more', 'isekai-valley-runs', 'isekai-valley-ghost', 'isekai-garage-1', 'isekai-asked', 'isekai-bench'];
export const isOurs = (name: string): boolean => (OURS.test(name) || ALSO.includes(name)) && !STAYS.includes(name);

/** Everything there is, by name, and when it was so. */
export interface Kept {
  at: number;
  kept: Record<string, string>;
}

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const GARAGE = 'isekai-garage-2';
/**
 * Whether what stands under a name can be what was written there. A text that was cut off is no JSON any more, so this finds
 * it; and a garage with no money and no car in it is none, whatever it is. (What is odd inside is seen to by whoever reads
 * it: he leaves out what he does not know.)
 */
const LOOKS_RIGHT: Record<string, (x: unknown) => boolean> = {
  [GARAGE]: (x) => isObject(x) && typeof x.money === 'number' && Number.isFinite(x.money) && isObject(x.cars),
  'isekai-valley-jobs': isObject,
  'isekai-valley-found': Array.isArray,
  'isekai-valley-roads': isObject,
  'isekai-valley-runs': isObject,
  'isekai-valley-time': isObject,
};
/** What stands in a text, or undefined if it is not to be trusted. */
export function sound(name: string, text: string | null | undefined): unknown {
  if (typeof text !== 'string') return undefined;
  if (ALSO.includes(name)) return text;
  try {
    const is: unknown = JSON.parse(text);
    return (LOOKS_RIGHT[name] ?? ((x: unknown) => x !== null))(is) ? is : undefined;
  } catch {
    return undefined;
  }
}

// ---- The first home: the browser's own store, or this page's memory where it is refused.
const memory = new Map<string, string>();
const peek = (name: string): string | null => {
  // (What there was no room for is newer than what still stands in the store.)
  if (memory.has(name)) return memory.get(name)!;
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
};
const put = (name: string, text: string): boolean => {
  // (If there is no room, the copies make some: what is being written goes before them. The last save code's is the last to go, and is
  // asked for in the second home then. For what is not the player's own, the ghost's runs for one, nothing makes room.)
  for (const less of STAYS.includes(name) && name !== ASIDE ? [null] : [null, EARLIER, ASIDE]) {
    try {
      if (less === name) break;
      if (less) localStorage.removeItem(less);
      if (less === ASIDE) localStorage.setItem(ASIDE, '');
      localStorage.setItem(name, text);
      memory.delete(name);
      return true;
    } catch {
      // (No room, or no store at all.)
    }
  }
  memory.set(name, text);
  return false;
};
const drop = (name: string): void => {
  memory.delete(name);
  try {
    localStorage.removeItem(name);
  } catch {
    // (There is nothing to take away, then.)
  }
};
const names = (): string[] => {
  const all = new Set(memory.keys());
  try {
    for (let i = 0; i < localStorage.length; i++) all.add(localStorage.key(i)!);
  } catch {
    // (Refused: there is only the memory.)
  }
  return [...all].filter(isOurs).sort();
};
/** Everything of the player's that can be trusted, as it is now. */
export const allKept = (): Kept => ({ at: Date.now(), kept: Object.fromEntries(names().map((name) => [name, peek(name)!] as const).filter(([name, text]) => sound(name, text) !== undefined)) });

const readSet = (name: string): Kept | null => {
  try {
    const is: unknown = JSON.parse(peek(name) ?? 'null');
    return isSet(is) ? is : null;
  } catch {
    return null;
  }
};
export const isSet = (x: unknown): x is Kept => isObject(x) && typeof x.at === 'number' && isObject(x.kept) && Object.values(x.kept).every((text) => typeof text === 'string');

// ---- The second home.
const HOME = 'isekai-delivery';
const ROOM = 'kept';
/** The second home answers or it does not: nobody waits longer than this for it, ms. But where the garage is known to be in it and nowhere else, one waits as long as it may take a phone that has just been woken. */
const ANSWERS = 1500;
const SURELY = 6000;
const orNothing = <T>(work: Promise<T | null>, ms: number): Promise<T | null> => Promise.race([work, new Promise<null>((done) => setTimeout(done, ms, null))]);
let door: Promise<IDBDatabase | null> | null = null;
/** Whether it has taken something in: then nothing is lost, even where the first home is refused. */
let takes = false;
const open = (): Promise<IDBDatabase | null> =>
  (door ??= new Promise((done) => {
    try {
      const ask = indexedDB.open(HOME, 1);
      ask.onupgradeneeded = () => void ask.result.createObjectStore(ROOM);
      ask.onsuccess = () => {
        // (A later version of the game may want to build it anew, and could not while this page holds it.)
        ask.result.onversionchange = () => (ask.result.close(), (door = null));
        // (A phone may shut it on a page that has been away for long: then it is opened again.)
        ask.result.onclose = () => (door = null);
        done(ask.result);
      };
      ask.onerror = ask.onblocked = () => done(null);
    } catch {
      // (A page in another site's frame may have none.)
      done(null);
    }
  }));
/** (An entry that is not there is undefined; null is no answer.) */
async function atHome<T>(mode: IDBTransactionMode, does: (room: IDBObjectStore) => IDBRequest<T>, ms = ANSWERS): Promise<T | null> {
  const asks = open().then(
    (home) =>
      home &&
      new Promise<T | null>((done) => {
        try {
          const work = home.transaction(ROOM, mode);
          const ask = does(work.objectStore(ROOM));
          work.oncomplete = () => done(ask.result);
          work.onerror = work.onabort = () => done(null);
        } catch {
          // (It has been shut in the meantime.)
          door = null;
          done(null);
        }
      })
  );
  return orNothing(asks, ms);
}
let last = '';
/** Take everything there is to the second home. */
async function second(): Promise<void> {
  const now = allKept();
  const is = JSON.stringify(now.kept);
  if (is === last || is === '{}') return;
  last = is;
  const key = await atHome('readwrite', (room) => room.put(now, 'now'));
  if (key === null) return void (last = '');
  takes = true;
  // (What the first home had no room for is still there as it was before, and would be believed the next time: so that goes, and an
  // empty text says where to look. Nothing is taken away before it is safe here.)
  for (const [name, text] of memory) {
    if (name !== ASIDE && text !== now.kept[name]) continue;
    try {
      localStorage.removeItem(name);
      localStorage.setItem(name, '');
    } catch {
      // (No store at all. Then there is nothing in it to be believed either.)
    }
  }
}

// ---- The earlier copy.
/** Older than this and it is written anew, ms: so little is lost with it, and yet not the last thing done, which may be what went wrong. */
const OLD = 3 * 60_000;
let earlierAt = 0;
function earlier(): void {
  const now = allKept();
  if (!(GARAGE in now.kept)) return;
  earlierAt = now.at;
  put(EARLIER, JSON.stringify(now));
}

// ---- What the game calls.
let opened = false;
let shut = false;
let soon: ReturnType<typeof setTimeout> | undefined;
/** Whether something had to be taken from a copy, for whoever tells the player. */
export const mended = { is: false };

/** Write something under its name. False if it will be gone with the page: the browser refuses to keep it, and the second home does as well. */
export function keepText(name: string, text: string): boolean {
  // (Another save has just taken this one's place, and the page is about to begin again: this one is not written over it.)
  if (shut) return true;
  if (opened && Date.now() - earlierAt > OLD) earlier();
  const kept = put(name, text);
  clearTimeout(soon);
  // (What the first home did not take must not wait for it.)
  soon = setTimeout(() => void second(), kept ? 700 : 0);
  return kept || takes;
}
/** Read it: what was written, or, if that is broken, what stood there a little earlier; or undefined. */
export function readKept(name: string): unknown {
  const text = peek(name);
  const is = sound(name, text);
  if (is !== undefined || text === null) return is;
  const before = sound(name, readSet(EARLIER)?.kept[name]);
  if (before !== undefined) mended.is = true;
  return before;
}

/**
 * As the game opens, before anything is read. If all is well this is done at once and only makes the earlier copy. If a
 * name is broken, or nothing is there at all, the second home is asked, and what is missing is put back.
 */
export async function openSafe(): Promise<void> {
  const before = readSet(EARLIER);
  const wanted = new Set([GARAGE, ...names(), ...Object.keys(before?.kept ?? {}).filter(isOurs)]);
  const bad = [...wanted].filter((name) => sound(name, peek(name)) === undefined);
  const asideAway = peek(ASIDE) === '';
  if (bad.length || asideAway) {
    const there = await atHome('readonly', (room) => room.get('now') as IDBRequest<unknown>, wanted.size > 1 || peek(GARAGE) !== null ? SURELY : ANSWERS);
    const home = isSet(there) ? there : null;
    const aside = !peek(ASIDE) && home && (await atHome('readonly', (room) => room.get('aside') as IDBRequest<unknown>));
    if (isSet(aside)) put(ASIDE, JSON.stringify(aside));
    // (If the first home has lost the garage, it may have lost other names without a trace.)
    if (bad.includes(GARAGE)) bad.push(...Object.keys(home?.kept ?? {}).filter((name) => isOurs(name) && peek(name) === null && !bad.includes(name)));
    for (const name of bad) {
      // (The second home is a second behind, and the earlier copy some minutes.)
      const text = [home?.kept[name], before?.kept[name]].find((each) => sound(name, each) !== undefined);
      if (text === undefined) continue;
      // (An empty text is only the word that there was no room: nothing was damaged, and nothing is said.)
      if (name === GARAGE && peek(name) !== '') mended.is = true;
      put(name, text);
    }
  }
  opened = true;
  earlier();
  void second();
  // (A phone may drop the page as soon as it is out of sight, with the last second not yet taken home.)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && void second());
  // (Another save was put in place on another of the browser's pages: what this one still knows of the old one would get into it.)
  addEventListener('storage', (e) => e.key === ASIDE && e.newValue && ((shut = true), location.reload()));
}

/** Another save takes this one's place, all of it; what there was is set aside. The page has to be opened again after it. */
export async function replaceAll(by: Kept): Promise<boolean> {
  const was = allKept();
  const aside = () => atHome('readwrite', (room) => room.put(was, 'aside'));
  // (If there is no room for what was, nothing is changed.)
  const room = put(ASIDE, JSON.stringify(was));
  if (!room && (await aside()) === null) return drop(ASIDE), false;
  // (All of this in one go: another page that is open begins again as soon as it hears of ASIDE, and must not find half of it.)
  const all = ({ kept }: Kept) => {
    for (const name of names()) drop(name);
    for (const [name, text] of Object.entries(kept)) if (isOurs(name) && sound(name, text) !== undefined) put(name, text);
    earlier();
    last = '';
  };
  all(by);
  if (room) await aside();
  await second();
  // (It found room in neither home, and would be gone when the page begins again: so all is as it was.)
  if (!last && names().some((name) => memory.has(name))) return all(was), await second(), false;
  shut = true;
  return true;
}
/** What was there before the last save code, if there was one. */
export const setAside = (): Kept | null => readSet(ASIDE);

/**
 * Ask the browser to keep all this when it runs out of room. Firefox puts the question to the player, the others decide by
 * themselves: so it is asked once there is something to lose, when his first pay lies in the tin, and never twice.
 */
export function askToKeep(): void {
  const asked = 'isekai-asked';
  if (peek(asked)) return;
  try {
    void navigator.storage?.persisted?.().then(async (is) => {
      if (!is) await navigator.storage.persist();
      put(asked, '1');
    }).catch(() => {});
  } catch {
    // (A page in a frame may not even ask.)
  }
}
