import Work from './helperWork?worker';
import { BY, expect, type HelperAsks } from './helper';

/**
 * Two helpers are set to work (helper.ts says on what, and what for). It is the very first thing the page does: while the
 * page is still busy with its own code and the car, the phone's other cores have nothing to do. `light`: a phone's settings.
 * `garage`: its sheets are wanted too, before anything of the valley.
 */
export function startHelpers(light: boolean, garage: boolean): void {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
  try {
    const { port1, port2 } = new MessageChannel();
    const helpers = (['places', 'pictures'] as const).map((who, k) => {
      const worker = new Work();
      const land = [port1, port2][k];
      // (A build has the garage's sheets cut up already: look/readyArt.ts.)
      const names = BY[who].filter((name) => (garage && !import.meta.env.VITE_READY_ART) || !name.startsWith('art/'));
      worker.postMessage({ who, light, land, names, base: new URL(import.meta.env.BASE_URL, document.baseURI).href } satisfies HelperAsks, [land]);
      return { names, worker };
    });
    expect(helpers);
  } catch (error) {
    // (A host may forbid it. Then the page does it all, as it always could.)
    console.warn('The valley is made without helpers.', error);
  }
}
