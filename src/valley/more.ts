/**
 * WHAT A COMPUTER SHOWS MORE OF THAN A PHONE. A computer draws the same valley, with everything in it seen from further
 * off: the sun's shadows, trees as shapes and not as cards, the things at the doors, the small pieces of the houses. How
 * far each of them goes is written here and nowhere else, in steps from as much as a good machine draws with ease down to
 * what a phone draws.
 *
 * Which step it is changes while one drives: steady.ts looks at how long the frames take, and a machine that is too slow
 * gives these things up, one step after another and always in this order, before its picture gets blurred by much. Each
 * part reads `more` anew in every frame, so nothing has to be told and nothing is built again: a step down only draws
 * less of what is there, and a step up is laid in the time a frame has to spare.
 *
 * A phone never reads this file's numbers: its own stand in each part, as they did before there was this file.
 */
export interface More {
  /** The sun's shadows: half the width of the ground they cover, how many dots their picture has to a side, and how far ahead of the car the middle of that ground lies, metres. */
  shade: { reach: number; side: number; ahead: number };
  /** Up to where a tree is a shape, and up to where trees stand singly, metres; and how much further than on a phone the small growth is seen. */
  trees: { shape: number; cards: number; reach: number };
  /** From how far the things at the doors are there in full, and from how far they begin to come, metres. */
  dress: { from: number; to: number };
  /** A house's small pieces are drawn from the first on, and until the second, metres. */
  houses: [come: number, go: number];
}

/** From what a phone draws to all there is. The one before the last is what every computer drew at first. */
export const STEPS: readonly More[] = [
  { shade: { reach: 34, side: 1024, ahead: 0 }, trees: { shape: 78, cards: 300, reach: 1 }, dress: { from: 90, to: 112 }, houses: [230, 260] },
  { shade: { reach: 46, side: 2048, ahead: 0 }, trees: { shape: 125, cards: 430, reach: 1.45 }, dress: { from: 140, to: 170 }, houses: [380, 420] },
  { shade: { reach: 46, side: 2048, ahead: 14 }, trees: { shape: 165, cards: 560, reach: 1.7 }, dress: { from: 200, to: 240 }, houses: [560, 610] },
  { shade: { reach: 88, side: 4096, ahead: 46 }, trees: { shape: 210, cards: 680, reach: 2 }, dress: { from: 250, to: 290 }, houses: [720, 780] },
];
/** All there is. */
export const ALL = STEPS.length - 1;
/** What there has to be room for, whatever step it is just now. */
export const MOST: More = STEPS[ALL];

let step = ALL;
const copy = ({ shade, trees, dress, houses }: More): More => ({ shade, trees: { ...trees }, dress: { ...dress }, houses: [...houses] });
const now = copy(MOST);
/** What is drawn now. */
export const more = (): More => now;
export const moreStep = (): number => step;
/** How long it takes from one step to the next, seconds: down soon, since the frames are waiting for it, and up at leisure. */
const DOWN = 0.7;
const UP = 6;
/** What is still to go of the way to the step, and how fast. */
let [left, takes] = [0, 1];
let from = now;
/** Another step. Its trees and things draw back or come out over a moment (`comeMore`), so that no wood is gone from one frame to the next; `atOnce` for the start. */
export function setMore(to: number, atOnce = false): void {
  const wanted = Math.min(ALL, Math.max(0, Math.round(to)));
  if (wanted !== step) {
    takes = wanted < step ? DOWN : UP;
    step = wanted;
    from = copy(now);
    left = 1;
  }
  // (The shadows' picture is another one from now on: there is none between the two.)
  now.shade = STEPS[step].shade;
  if (atOnce) (left = 0), Object.assign(now, copy(STEPS[step]));
}
/** Once a frame, before the parts look. */
export function comeMore(dt: number): void {
  if (!left) return;
  left = Math.max(0, left - dt / takes);
  const to = STEPS[step];
  const at = (a: number, b: number) => b + (a - b) * left;
  now.trees = { shape: at(from.trees.shape, to.trees.shape), cards: at(from.trees.cards, to.trees.cards), reach: at(from.trees.reach, to.trees.reach) };
  now.dress = { from: at(from.dress.from, to.dress.from), to: at(from.dress.to, to.dress.to) };
  now.houses = [at(from.houses[0], to.houses[0]), at(from.houses[1], to.houses[1])];
}

/**
 * What this machine could draw the last time is kept, so that a weak one is not slow again for the first seconds of each
 * visit. (It is tried again after a while, in case only something else was in the way: steady.ts.)
 */
const KEPT = 'isekai-valley-more';
export function moreBefore(): number {
  try {
    const kept = Number(localStorage.getItem(KEPT) ?? ALL);
    return Number.isInteger(kept) && kept >= 0 && kept <= ALL ? kept : ALL;
  } catch {
    return ALL;
  }
}
export function keepMore(): void {
  try {
    localStorage.setItem(KEPT, String(step));
  } catch {
    // (Nothing kept: it finds out again the next time.)
  }
}
