import Work from './thinWork?worker';
import type { Thinned } from './thin';
import type { ThinAsk, ThinSays } from './thinWork';

/**
 * The car's shapes made lighter BESIDE the page (thin.ts says how): it is nothing but numbers, and on a phone it was a
 * second and a half of the page's time between "Drive" and the road. A worker does it while the page is busy with other
 * things. What comes back is the very same list. Where there is no worker the answer is null, and whoever asked does it
 * himself, as he always could.
 */
export type Beside = (at: ArrayLike<number>, faces: ArrayLike<number>, index: ArrayLike<number>, how: Thinned) => Promise<Uint32Array | null>;

/** Longer than this nobody waits for one answer, ms. */
const PATIENCE = 20000;
let worker: Worker | null = null;
let refused = false;
let count = 0;
let timer = 0;
const waiting = new Map<number, (index: Uint32Array | null) => void>();

/** It is let go of a moment after its last answer: a car that is not being changed needs none. */
function rest(why: string | null): void {
  clearTimeout(timer);
  if (why) console.warn(`The car is made lighter without a helper: ${why}`), (refused = true);
  worker?.terminate();
  worker = null;
  for (const tell of waiting.values()) tell(null);
  waiting.clear();
}
function start(): Worker | null {
  if (worker || refused) return worker;
  try {
    worker = new Work();
    worker.onerror = (event) => (event.preventDefault(), rest(event.message || 'it did not start'));
    worker.onmessage = ({ data: { id, index } }: MessageEvent<ThinSays>) => {
      waiting.get(id)?.(index);
      waiting.delete(id);
      clearTimeout(timer);
      timer = window.setTimeout(() => rest(waiting.size ? 'nothing has been heard of it' : null), waiting.size ? PATIENCE : 3000);
    };
  } catch {
    refused = true;
  }
  return worker;
}

export const thinBeside: Beside = (at, faces, index, how) => {
  const to = start();
  if (!to) return Promise.resolve(null);
  return new Promise((done) => {
    const ask: ThinAsk = { id: ++count, at: Float64Array.from(at), faces: Float64Array.from(faces), index: Uint32Array.from(index), how };
    waiting.set(ask.id, done);
    clearTimeout(timer);
    timer = window.setTimeout(() => rest('nothing has been heard of it'), PATIENCE);
    to.postMessage(ask, [ask.at.buffer, ask.faces.buffer, ask.index.buffer]);
  });
};
