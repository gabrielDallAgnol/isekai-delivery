import type * as THREE from 'three';

export interface Steady {
  /** Once a frame: how long since the last one, milliseconds. True when the picture's size was changed. */
  frame(between: number): boolean;
  /** How sharp the picture is now, as pixels to one of the page's. */
  readonly ratio: number;
  /** How much is drawn beside what a phone draws (more.ts): the number of its step. 0 on a phone. */
  readonly more: number;
  /** Off keeps the sharpest, and all there is. */
  on: boolean;
}

/**
 * Keeps the frames coming: when they are slow a smaller picture is drawn, and when there is room it is sharpened again.
 *
 * HOW IT DECIDES
 *
 * It looks at one second of frames at a time and takes their average without the two longest: one long frame (something
 * was built, a finger pulled the page's bar down) says nothing about how much there is to draw.
 *
 *   slower than SLOW         one step down in sharpness. Each step draws about a quarter less.
 *   faster than ROOM         counted. After several such seconds in a row, one step up.
 *   in between               it is left alone, and the count of quick seconds starts again.
 *
 * SLOW and ROOM lie well apart, and one step costs less than the way from one to the other, so a step up does not by
 * itself bring the next step down. And it remembers what each step down gained: if the same step up would, by that, be
 * too slow again, it is not taken until frames have been quick for a whole minute, and if that was wrong once more,
 * for two, and then four. So in a place it cannot quite manage the picture settles at once and stays, and out in the
 * open it comes back.
 *
 * Sometimes the picture's size is not what is slow: there may be too much to work out, or too many things to draw. Then
 * two steps down gain nothing, and what they gave up is given back, since a blurred picture at the same speed is only
 * worse. It is a while before that is tried again, and each time longer.
 *
 * A COMPUTER HAS MORE TO GIVE UP than its picture's sharpness: it draws much that a phone does not (more.ts). There a step
 * down is one of a ladder that is always gone down in the same order: first the furthest shadows, trees and things, one
 * step after another until no more is drawn than on a phone, and only then the picture's sharpness. If neither helps, all
 * of it is given back, as above.
 * What was given up of the things comes back more slowly than sharpness does, since trees that come and go are seen: only
 * after a whole minute of quick frames, and if that was too much, not again until the page is next opened.
 *
 * What it does not look at: the first seconds (everything is still being built), the first moment after a change, the
 * time the page was hidden, and a frame of over half a second or two (the car was put somewhere else).
 */

/** Milliseconds a frame: slower than the first is too slow, quicker than the second has room. A phone is to keep 30 frames a second, a computer 60. */
const PHONE = { slow: 37, room: 24 };
const COMPUTER = { slow: 21, room: 17.4 };
/** The least sharp it may be, and how much sharper each step is than the one under it. */
const LEAST = 0.8;
const EACH = 1.17;
/** Milliseconds not looked at: at the start, and after a change or a hidden page. */
const FIRST = 4000;
const AFTER = 500;
const LOOKS = 1000;
/** Quick seconds in a row before a step up; and before one that is expected to be too much, at first and at most; and how soon after it slow frames mean that it was. */
const WAITS = 6;
const DOUBTS = 60;
const DOUBTS_MOST = 240;
const TOO_SOON = 10000;
/** Two steps down that made the frames less than this much quicker were for nothing; and how many seconds before they are tried again, at first. */
const GAINS = 0.93;
/** So many times too slow, and a computer goes down two steps at once. */
const FAR_OFF = 1.8;
const FOR_NOTHING = 30;
/** Longer than this is no frame but a stop, unless every frame is so. */
const A_STOP = 500;

/** `more`: at which step of what is drawn beside what a phone draws it begins, and how many there are above the first (more.ts). Without it there are none. */
export function makeSteady(renderer: Pick<THREE.WebGLRenderer, 'getPixelRatio' | 'setPixelRatio'>, light: boolean, more?: { now: number; all: number }): Steady {
  const { slow, room } = light ? PHONE : COMPUTER;
  const most = renderer.getPixelRatio();
  const steps: number[] = [most];
  while (steps[0] / EACH > LEAST * 1.05) steps.unshift(steps[0] / EACH);
  if (steps[0] > LEAST) steps.unshift(LEAST);
  /** The whole ladder, the least first: how sharp, and how much is drawn. */
  const things = steps.map(() => 0);
  for (let k = 1; k <= (more?.all ?? 0); k++) steps.push(most), things.push(k);
  /** As far up as it goes. */
  let top = steps.length - 1;
  let at = more ? things.lastIndexOf(Math.min(more.now, more.all)) : top;
  /** The step up to there brings things, and leaves the picture as sharp as it is. */
  const onlyThings = (to: number) => things[to] !== things[to - 1];
  /** The steps that were given back once already. */
  const returned = new Set<number>();
  /** How long a frame took before the first of the steps down that were taken in one go. */
  let first = 0;
  /** What is not to be looked at yet, milliseconds. */
  let skip = FIRST;
  /** The second that is being looked at: its frames, their time, and the two longest. */
  let [frames, time, longest, second] = [0, 0, 0, 0];
  let quick = 0;
  let stops = 0;
  let doubts = DOUBTS;
  let clock = 0;
  let wentUp = -Infinity;
  /** How many times as long a frame takes at each step as at the one under it, as it was last seen; 0 is not seen yet. */
  const costs = steps.map(() => 0);
  /** What a frame took before the last step down, until it is known what one takes after it. */
  let before = 0;
  /** The run of steps down that is being tried: how many, and how long a frame took before it. */
  const tried = { steps: 0, before: 0 };
  let [leaveUntil, leave] = [0, FOR_NOTHING];

  const again = (wait: number) => {
    skip = Math.max(skip, wait);
    frames = time = longest = second = 0;
  };
  const go = (to: number): boolean => {
    at = to;
    quick = 0;
    again(AFTER);
    renderer.setPixelRatio(steps[at]);
    return true;
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => (again(AFTER * 2), (quick = 0)));

  /** A second has gone by, with this for a frame. */
  const judge = (took: number): boolean => {
    if (before) (costs[at + 1] = Math.max(1, before / took)), (before = 0);
    if (took > slow) {
      quick = 0;
      if (clock - wentUp < TOO_SOON) doubts = Math.min(DOUBTS_MOST, doubts * 2);
      wentUp = -Infinity;
      if (tried.steps >= 2 && took > tried.before * GAINS) {
        // Neither step helped: back to where it was, and leave it so for a while.
        let back = Math.min(top, at + tried.steps);
        // (And if giving up the things had not helped either, they come back as well.)
        if (first && took > first * GAINS) back = top;
        first = 0;
        tried.steps = 0;
        costs.fill(0);
        leaveUntil = clock + leave * 1000;
        // (A computer's far trees would go and come back each time it is tried: there it is left at that after the second time.)
        leave = more ? leave * 16 : Math.min(480, leave * 2);
        return go(back);
      }
      if (at === 0 || clock < leaveUntil) return false;
      if (tried.steps === 0 || tried.steps >= 2) Object.assign(tried, { steps: 0, before: took });
      if (more) {
        first ||= took;
        // (Things are given up whether each step helps or not: only what the picture's size does is judged by its last two steps.)
        if (onlyThings(at)) {
          const by = took > slow * FAR_OFF && at > 1 && onlyThings(at - 1) ? 2 : 1;
          tried.steps = 0;
          // (What was given back once and is too much again is not tried a third time, however long ago it was: between a
          // full street and open country the far trees would come and go for ever.)
          if (returned.has(at)) top = at - by;
          return go(at - by);
        }
      }
      tried.steps++;
      before = took;
      return go(at - 1);
    }
    first = 0;
    tried.steps = 0;
    quick = took < room ? quick + 1 : 0;
    if (at >= top || quick < (onlyThings(at + 1) || took * costs[at + 1] > slow * 0.95 ? doubts : WAITS)) return false;
    wentUp = clock;
    if (onlyThings(at + 1)) returned.add(at + 1);
    return go(at + 1);
  };

  return {
    on: true,
    get ratio() {
      return steps[at];
    },
    get more() {
      return things[at];
    },
    frame(between) {
      if (!this.on) return (before = tried.steps = 0), at < steps.length - 1 && go((top = steps.length - 1));
      clock += Math.min(between, A_STOP);
      stops = between > A_STOP ? stops + 1 : 0;
      if (stops === 1 || stops === 2) return again(AFTER), false;
      if (skip > 0) return (skip -= between), false;
      frames++;
      time += between;
      if (between > longest) (second = longest), (longest = between);
      else if (between > second) second = between;
      if (time < LOOKS || frames < 5) return false;
      const took = (time - longest - second) / (frames - 2);
      frames = time = longest = second = 0;
      return judge(took);
    },
  };
}
