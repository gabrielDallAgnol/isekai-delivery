import { VALLEY_JOBS, type ValleyJobName } from './jobsList';

/** The best each job has been done, kept in the browser under one key. The garage's save is not touched. */
const KEY = 'isekai-valley-jobs';
export interface Best {
  /** 0 the best mark, 3 none; and what it paid. */
  mark: number;
  paid: number;
}
export type Bests = Partial<Record<ValleyJobName, Best>>;

/** (Whatever else has got into it is left out: it may have been written by an older game, or by nobody.) */
export function readBests(): Bests {
  const out: Bests = {};
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, Partial<Best> | null> | null;
    for (const { name } of VALLEY_JOBS) {
      const { mark, paid } = kept?.[name] ?? {};
      if (Number.isInteger(mark) && mark! >= 0 && mark! <= 3 && Number.isFinite(paid) && paid! >= 0) out[name] = { mark: mark!, paid: paid! };
    }
  } catch {
    // (Nothing kept, or nothing that can be read: it begins empty.)
  }
  return out;
}
export function keepBests(bests: Bests): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(bests));
  } catch {
    // (A browser that keeps nothing: they last as long as the page.)
  }
}
/** Whether this is better than what there was: by its mark, and then by what it paid. */
export const better = (now: Best, was: Best | undefined): boolean => !was || now.mark < was.mark || (now.mark === was.mark && now.paid > was.paid);
