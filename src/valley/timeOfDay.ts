import type { Hours } from '../look/hour';

/**
 * WHAT TIME IT IS IN THE VALLEY. It passes by itself while one drives: a quarter of an hour goes from a day over its
 * evening and its night to the next one. It stands while the car stands, so that nobody who reads a paper finds that it has
 * got dark; and most of the way it stands still too, for the light is best looked at when it does not move: day, evening,
 * night and morning each stay for a while, and between two of them it turns over in about a minute.
 *
 * The button holds it: passes, day, evening, night. And a delivery whose light belongs to it (`Job.hour`) has its evening for
 * as long as it takes. Then the time is what it was: held, if it was held, and otherwise it goes on from there.
 *
 * The hour itself, what each looks like, is look/hour.ts: this only turns its wheel (0 day, 1 evening, 2 night, 3 morning).
 */
export type Held = 'passes' | 'day' | 'evening' | 'night';
const HOLDS: readonly Held[] = ['passes', 'day', 'evening', 'night'];
const PLACES: Record<Exclude<Held, 'passes'>, number> = { day: 0, evening: 1, night: 2 };

/** How long each stays, seconds of driving, and how long it takes to turn into the next: day, evening, night, morning. 895 in all. */
const STAYS = [240, 160, 165, 70] as const;
const TURNS = [75, 75, 55, 55] as const;
/** By the button and for a delivery it goes from one to the next in so many seconds. */
const TURNS_OVER = 4;
/** While it passes, the sun is moved this often a second and not in each frame: nobody sees the steps, and each costs some work. */
const STEPS = 12;
/** Slower than this the car stands, metres a second. */
const STANDS = 1;
/** Kept by itself and not with what the garage keeps: it is worth nothing, and an old save knows nothing of it. */
const KEPT = 'isekai-valley-time';

export interface TimeOfDay {
  /** 0 day, 1 evening, 2 night, 3 morning, and what is between. */
  readonly at: number;
  /** How late it is: 0 by day, 1 in the evening and at night. */
  readonly late: number;
  readonly held: Held;
  /** Whether a delivery has the evening. */
  readonly wanted: boolean;
  /** What the button says. */
  says(): string;
  /** The button: the next of the four. */
  press(): void;
  /** A delivery wants an evening, or nothing: then the time is given back. */
  wants(evening: boolean): void;
  /** Once a frame. */
  update(dt: number, speed: number): void;
  /** What is seen now is seen again: after something else had the light. */
  again(): void;
  /** At once: at this place of the wheel, and held there. */
  put(at: number): void;
  /** Out of the garage: whether it is evening out there because a delivery wants it. It is that at once. */
  comesOut(evening: boolean): void;
  /** The place of the wheel for whoever comes out of the garage now. */
  outside(evening: boolean): number;
  /** The light there will be then, laid on for a look through the door. */
  asSeen(evening: boolean): void;
}

const isHeld = (x: unknown): x is Held => HOLDS.includes(x as Held);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** @param kept whether it is remembered from one visit to the next: in the game; `fresh` begins anew. */
export function makeTime(hours: Hours, start: { held: Held; at: number }, kept: { is: boolean; fresh: boolean }): TimeOfDay {
  let { held, at } = start;
  let wanted = false;
  /** Put somewhere by a run file or a lab, and it stays there until somebody asks for another hour. */
  let pinned = false;
  if (kept.is && !kept.fresh)
    try {
      const was = JSON.parse(localStorage.getItem(KEPT) ?? 'null') as { held?: unknown; at?: unknown } | null;
      if (isHeld(was?.held)) held = was.held;
      if (typeof was?.at === 'number' && was.at >= 0 && was.at < 4) at = was.at;
      if (held !== 'passes') at = PLACES[held];
    } catch {
      // (Nothing kept, or nothing that can be read: it is day.)
    }
  /** How long it has stayed where it is, seconds of driving. */
  let stayed = 0;
  let since = 0;
  let saved = '';
  const keep = () => {
    if (!kept.is) return;
    // (On the way from one to the next it is kept as the one it is going to.)
    const now = JSON.stringify({ held, at: Math.ceil(at - 1e-6) % 4 });
    if (now === saved) return;
    saved = now;
    try {
      localStorage.setItem(KEPT, now);
    } catch {
      // (It is day again the next time.)
    }
  };
  /** The wheel, with a gentle start and end to each quarter. */
  const show = (place = at) => hours.wheel(Math.floor(place) + smooth(place - Math.floor(place)));
  /** Where it has to be, if it has to be somewhere. */
  const goal = (): number | null => (wanted ? 1 : held === 'passes' ? null : PLACES[held]);
  /** (Nobody comes out between two hours: it is the one it was going to.) */
  const outside = (evening: boolean): number => (evening ? 1 : held === 'passes' ? Math.ceil(at - 1e-6) % 4 : PLACES[held]);
  show();

  return {
    get at() {
      return at;
    },
    get late() {
      return at <= 1 ? at : at < 2 ? 1 : at < 3 ? Math.max(0, 1 - (at - 2) * 1.6) : 0;
    },
    get held() {
      return held;
    },
    get wanted() {
      return wanted;
    },
    says: () => `Time: ${wanted ? 'evening' : held}`,
    press() {
      // (While a delivery has the evening, a press takes it from there: whoever presses wants another light now.)
      const from: Held = wanted ? 'evening' : held;
      wanted = pinned = false;
      held = HOLDS[(HOLDS.indexOf(from) + 1) % HOLDS.length];
      stayed = 0;
      keep();
    },
    wants(evening) {
      if (wanted && !evening) stayed = 0;
      wanted = evening;
      if (evening) pinned = false;
    },
    update(dt, speed) {
      if (dt <= 0 || pinned) return;
      const to = goal();
      if (to !== null) {
        if (at === to) return;
        // The shorter way round; and if both are as long, on and not back.
        let way = (((to - at) % 4) + 4) % 4;
        if (way > 2) way -= 4;
        const step = dt / TURNS_OVER;
        at = Math.abs(way) <= step ? to : (at + Math.sign(way) * step + 4) % 4;
        show();
        if (at === to) keep();
        return;
      }
      // (On its way it goes on to the next one, also when the car has stopped: a light that stands between two hours looks wrong.)
      const from = Math.floor(at);
      const under = at - from > 1e-6;
      if (!under) {
        if (Math.abs(speed) < STANDS) return;
        if ((stayed += dt) < STAYS[from]) return;
      }
      if ((since += dt) < 1 / STEPS) return;
      at += since / TURNS[from];
      since = 0;
      if (at >= from + 1) (at = (from + 1) % 4), (stayed = 0), keep();
      show();
    },
    again: () => show(),
    put(place) {
      at = ((place % 4) + 4) % 4;
      wanted = false;
      pinned = true;
      held = at === 0 ? 'day' : at === 1 ? 'evening' : at === 2 ? 'night' : held;
      show();
    },
    comesOut(evening) {
      at = outside(evening);
      wanted = evening;
      show();
    },
    outside,
    asSeen: (evening) => show(outside(evening)),
  };
}
