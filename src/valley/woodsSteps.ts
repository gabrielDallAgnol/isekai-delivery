import type { Pace } from './pace';

/**
 * Work that can be left lying between two of its steps: a function that says `yield` wherever that may be, as often as
 * it likes, about every half millisecond. The woods are made of such steps, so that the page they are made behind stays
 * smooth (pace.ts).
 */
export type Steps<T = void> = Generator<void, T>;

/** Do all of it, resting between two steps whenever the time given is used up. */
export async function atPace<T>(pace: Pace, work: Steps<T>): Promise<T> {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
    if (pace.due) await pace.rest();
  }
}
