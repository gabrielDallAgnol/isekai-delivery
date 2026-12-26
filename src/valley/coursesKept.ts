import { heardOf } from '../kept';
import { keepText, readKept } from '../safe';
import { COURSES, type CourseName } from './coursesList';

/**
 * What is kept of the roads: for each the best time and the most points, how many marks have been had for either, and the two
 * runs themselves, for the ghost. The figures have a name of their own in what is kept safe (safe.ts); the garage's save and the
 * deliveries' know nothing of them, so an old save goes on as it was. The runs lie under another name that stays on this phone: a save
 * code that somebody copies by hand must not grow by a hundred kilobytes for them. Where they are missing there is no ghost until the
 * next run, and the figures are what they were.
 *
 * A run of a minute is some eight kilobytes, the longest of the eight roads thirteen, and there are two to a road: at most some 150
 * kilobytes of the five megabytes a page may keep. If there is no room for them, the figures are kept without them.
 */
export type Way = 'clock' | 'slide';
export interface Kept {
  /** Seconds, and points. */
  clock?: number;
  slide?: number;
  /** How many marks have been had, 0 to 3: once had they are had, whatever is asked for later. */
  got: Record<Way, number>;
  /** The best run by either (coursesTape.ts). */
  runs: Partial<Record<Way, string>>;
}
export type KeptAll = Partial<Record<CourseName, Kept>>;

export const KEPT = 'isekai-valley-roads';
export const RUNS = 'isekai-valley-runs';
const fair = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

function read(): KeptAll {
  const out: KeptAll = {};
  const kept = readKept(KEPT) as Record<string, Partial<Kept> | null> | null | undefined;
  const runs = readKept(RUNS) as Record<string, Kept['runs'] | null> | null | undefined;
  for (const { name } of COURSES) {
    const was = kept?.[name];
    if (!was || typeof was !== 'object') continue;
    const mine: Kept = (out[name] = { got: { clock: 0, slide: 0 }, runs: {} });
    for (const way of ['clock', 'slide'] as const) {
      if (fair(was[way]) && (way === 'slide' || was[way]! > 1)) mine[way] = was[way];
      const got = was.got?.[way];
      if (Number.isInteger(got) && fair(got)) mine.got[way] = Math.min(3, got);
      const run = runs?.[name]?.[way];
      if (typeof run === 'string') mine.runs[way] = run;
    }
  }
  return out;
}

export function keepsCourses() {
  let all = read();
  heardOf(KEPT, () => (all = read()));
  const write = () => {
    // (The marks first: they have been paid for, and matter more than the runs if there is not room for both.)
    keepText(KEPT, JSON.stringify(Object.fromEntries(Object.entries(all).map(([name, { runs: _, ...figures }]) => [name, figures]))));
    keepText(RUNS, JSON.stringify(Object.fromEntries(Object.entries(all).map(([name, { runs }]) => [name, runs]))));
  };
  return {
    of: (name: CourseName): Kept | undefined => all[name],
    /** Another run is home. What was the best before it, what it has beaten, and which marks it is the first to have, each by its number (0 the best). */
    home(name: CourseName, seconds: number, points: number, marks: Record<Way, number>, run: () => string): { was: { clock?: number; slide?: number }; better: Record<Way, boolean>; first: Record<Way, number[]> } {
      const mine = (all[name] ??= { got: { clock: 0, slide: 0 }, runs: {} });
      const was = { clock: mine.clock, slide: mine.slide };
      const better = { clock: was.clock === undefined || seconds < was.clock, slide: points > (was.slide ?? 0) };
      const first: Record<Way, number[]> = { clock: [], slide: [] };
      let text: string | null = null;
      for (const way of ['clock', 'slide'] as const) {
        const got = 3 - marks[way];
        for (let k = mine.got[way]; k < got; k++) first[way].push(2 - k);
        mine.got[way] = Math.max(mine.got[way], got);
        if (!better[way]) continue;
        mine[way] = way === 'clock' ? Math.round(seconds * 1000) / 1000 : points;
        mine.runs[way] = text ??= run();
      }
      if (better.clock || better.slide) write();
      return { was, better, first };
    },
  };
}
export type CoursesKept = ReturnType<typeof keepsCourses>;
