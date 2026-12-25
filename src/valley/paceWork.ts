import type { Pace } from './pace';

/**
 * Work that can be laid down between two pieces (pace.ts): a function that says `yield` wherever it could be left for a
 * moment. The same work is then done in one go by whoever cannot wait (a script, a graphics chip that has lost a
 * picture), and a little at a time by whoever makes the valley behind a page that has to stay smooth.
 */
export type Work<T> = Generator<void, T>;

/** All of it, now. */
export function atOnce<T>(work: Work<T>): T {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** All of it, as fast as the pace allows. */
export async function paced<T>(pace: Pace, work: Work<T>): Promise<T> {
  for (;;) {
    const step = work.next();
    if (pace.due) await pace.rest();
    if (step.done) return step.value;
  }
}

/**
 * Has a canvas drawn on by now what it was told to draw. By itself it only takes note, and does all of it in one piece
 * when it is first looked at. So whoever draws much on one asks this before each `yield`: a single point is taken from it.
 */
export function drawn(canvas: HTMLCanvasElement): void {
  // (Phones from before 2021 cannot be asked, and draw all of it at the end. And a helper beside the page draws in one go, where asking only costs.)
  if (typeof window !== 'undefined' && typeof createImageBitmap === 'function') void createImageBitmap(canvas, 0, 0, 1, 1).then((point) => point.close(), () => {});
}
