import { atOnce } from '../steps';
import { thinning, type Thinned } from './thin';

/** What is asked of it, and what it answers: the same faces, fewer (thin.ts). */
export interface ThinAsk {
  id: number;
  at: Float64Array;
  faces: Float64Array;
  index: Uint32Array;
  how: Thinned;
}
export interface ThinSays {
  id: number;
  index: Uint32Array;
}

/** The worker that thinBeside.ts sets to work. It has nothing but thin.ts in it, so it is there at once. */
self.onmessage = ({ data: { id, at, faces, index, how } }: MessageEvent<ThinAsk>) => {
  const thin = atOnce(thinning(at, faces, index, how));
  (self as unknown as Worker).postMessage({ id, index: thin } satisfies ThinSays, [thin.buffer as ArrayBuffer]);
};
