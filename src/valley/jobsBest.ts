import { isBoard } from './board';
import { valleyJob, VALLEY_JOBS, type ValleyJob, type ValleyJobName } from './jobsList';

/** The best each job has been done, kept in the browser under one key. The garage's save is not touched. */
export const BESTS = 'isekai-valley-jobs';
/** The garage's own save, which counts the better marks of each job (garage/save.ts): only looked into, for a record that is older than `times`. */
const GARAGE = 'isekai-garage-2';
/** The two ways the ice may go: over the five arches, or by the sea. */
export type Way = 'arches' | 'sea';
export const WAYS: ReadonlyArray<readonly [Way, string]> = [['arches', 'Over the arches'], ['sea', 'By the sea']];
export interface Best {
  /** 0 the best mark, 3 none; and what it paid. */
  mark: number;
  paid: number;
  /** The best figure it was done in, whatever it paid (`figureOf`); and for the ice, the best time by each way. An older record has neither. */
  figure?: number;
  ways?: Partial<Record<Way, number>>;
  /** How many times it has been done, as far as that opens further work. An older record does not say: as often as the garage has counted, or once. */
  times?: number;
}
export type Bests = Partial<Record<ValleyJobName, Best>>;
/**
 * WHAT WAS DONE OF THE DAY'S BOARD (board.ts) is kept here as well, under each one's own name, and so is seen again when a
 * clock is set back. It is not kept for ever: of more than KEPT the oldest go, and how many deliveries that were is kept
 * under GONE, since by their number further work has opened, which is not to close again.
 */
const GONE = 'day:gone';
const KEPT = 60;
function thinned(bests: Bests): Bests {
  const days = (Object.keys(bests) as ValleyJobName[]).filter((name) => isBoard(name) && name !== GONE);
  if (days.length <= KEPT) return bests;
  // (Those written first are the first in the list.)
  const gone = days.slice(0, days.length - KEPT + 10);
  const times = gone.reduce((sum, name) => sum + (bests[name]!.times ?? 1), bests[GONE]?.times ?? 0);
  for (const name of gone) delete bests[name];
  bests[GONE] = { mark: 3, paid: 0, times };
  return bests;
}

const fair = (v: unknown): v is number => Number.isFinite(v) && (v as number) >= 0;

/** (Whatever else has got into it is left out: it may have been written by an older game, or by nobody.) */
export function readBests(): Bests {
  const out: Bests = {};
  let counted: Record<string, unknown> = {};
  try {
    counted = (JSON.parse(localStorage.getItem(GARAGE) ?? 'null') as { done?: Record<string, unknown> } | null)?.done ?? {};
  } catch {
    // (No garage, or none that can be read.)
  }
  try {
    const kept = JSON.parse(localStorage.getItem(BESTS) ?? 'null') as Record<string, Partial<Best> | null> | null;
    const days = Object.keys(kept ?? {}).filter((name) => name === GONE || (isBoard(name) && valleyJob(name))) as ValleyJobName[];
    for (const name of [...VALLEY_JOBS.map((job) => job.name), ...days]) {
      const { mark, paid, figure, ways, times } = kept?.[name] ?? {};
      if (!Number.isInteger(mark) || !fair(mark) || mark > 3 || !fair(paid)) continue;
      const best: Best = (out[name] = { mark, paid });
      if (fair(figure)) best.figure = figure;
      const whole = (v: unknown): v is number => Number.isInteger(v) && fair(v);
      // (Its own count may be nought: a load that was brought and nothing done for it. The garage's counts every one.)
      best.times = whole(times) ? times : whole(counted[name]) ? Math.max(1, counted[name]) : 1;
      const by: Best = best;
      for (const [way] of WAYS) if (fair(ways?.[way])) (by.ways ??= {})[way] = ways[way];
    }
  } catch {
    // (Nothing kept, or nothing that can be read: it begins empty.)
  }
  return out;
}
export function keepBests(bests: Bests): void {
  try {
    localStorage.setItem(BESTS, JSON.stringify(thinned(bests)));
  } catch {
    // (A browser that keeps nothing: they last as long as the page.)
  }
}
/** How many deliveries that makes in all: by this the further ones open (jobsList.ts, `after`). */
export const doneIn = (bests: Bests): number => Object.values(bests).reduce((sum, best) => sum + (best ? (best.times ?? 1) : 0), 0);
/** Whether this is better than what there was: by its mark, and then by what it paid. */
export const better = (now: Best, was: Best | undefined): boolean => !was || now.mark < was.mark || (now.mark === was.mark && now.paid > was.paid);
/** The better of two figures of a job: the shorter time, or the more of anything else. */
export const topOf = (kind: ValleyJob['kind'], now: number, was: number | undefined): number => (was === undefined ? now : kind === 'clock' ? Math.min(now, was) : Math.max(now, was));
/** A time to a tenth of a second. */
export const time = (seconds: number): string => {
  const tenths = Math.round(seconds * 10);
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
};
/** How whole, in percent: always rounded down, or a load of 89.5% would read as the 90% that a mark asks for. */
export const percentOf = (whole: number): string => `${Math.floor(whole * 100 + 1e-6)}%`;
/** A job's figure in words: what there is to beat when all its marks have been had. */
export const figureOf = ({ kind, unit }: Pick<ValleyJob, 'kind' | 'unit'>, figure: number): string =>
  kind === 'clock' ? time(figure) : kind === 'careful' ? `${percentOf(figure)} ${unit ?? 'whole'}` : kind === 'sideways' ? `${figure} clean ${figure === 1 ? 'slide' : 'slides'}` : `${figure} pots’ worth`;
