import type { Pace } from './valley/pace';

/**
 * Work that can be laid down and taken up again. Whoever writes it says `yield` wherever that would do no harm, and
 * knows nothing of clocks. Whoever wants it done takes it all at once, or as much at a time as the page's pace allows
 * (valley/pace.ts). What comes out is the same either way.
 */
export type Steps<T> = Generator<void, T, void>;

/**
 * The page has a moment to itself: to draw, to answer a finger, to take in what has come over the network. Asked for between
 * two pieces of work that have nothing to do with each other, where there is no pace to ask.
 */
export const aMoment = (): Promise<void> =>
  new Promise((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => (port1.close(), done());
    port2.postMessage(0);
  });

/** All of it now. */
export function atOnce<T>(steps: Steps<T>): T {
  for (;;) {
    const { done, value } = steps.next();
    if (done) return value;
  }
}

/** All of it, resting whenever the time for this frame is used up. */
export async function inPieces<T>(steps: Steps<T>, pace: Pace): Promise<T> {
  for (;;) {
    const { done, value } = steps.next();
    if (done) return value;
    if (pace.due) await pace.rest();
  }
}

/**
 * Something several want and that is made once. It may be asked for while it is half made: whoever can wait works on it
 * together with the others, and whoever cannot finishes it there and then.
 */
export class Once<T> {
  private made: { value: T } | null = null;
  private wrong: { error: unknown } | null = null;
  constructor(private steps: Steps<T>) {}

  /** The next piece of it. What there is to have, once it is finished. */
  private step(): { value: T } | null {
    // (What has thrown once would seem to be finished if it were asked again, with nothing in its hands.)
    if (this.wrong) throw this.wrong.error;
    if (this.made) return this.made;
    try {
      const { done, value } = this.steps.next();
      return done ? (this.made = { value }) : null;
    } catch (error) {
      this.wrong = { error };
      throw error;
    }
  }
  now(): T {
    for (;;) {
      const made = this.step();
      if (made) return made.value;
    }
  }
  async soon(pace: Pace): Promise<T> {
    for (;;) {
      const made = this.step();
      if (made) return made.value;
      if (pace.due) await pace.rest();
    }
  }
}
