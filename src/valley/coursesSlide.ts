import { type Course, type On } from './coursesLine';

/**
 * WHAT A SLIDE IS WORTH on a road that is driven for its driving. Points are for angle times speed times the length of road
 * covered, and all three are asked for at once: slow and deep earns little, and so does fast and shallow.
 *
 *   - They are counted where the road bends (`Course.bends`). On a straight they are not, whatever the car does there: so nobody
 *     earns by weaving, but whoever swings the tail across between two bends keeps what he has going.
 *   - They are counted while the tail hangs out of the bend, as in a slide it does. Thrown the other way it earns nothing yet.
 *   - They are counted by the road that is left behind for the first time, and not by the ground the tyres cover: turning in
 *     circles, or going back to do a bend again, is worth nothing.
 *   - What is earned without straightening is one slide, and is only his when it is over. Each further bend of it makes
 *     all of it worth half as much again (`TIMES`), up to three times.
 *   - Going past something close, tail out, is worth a little by itself, once for each thing.
 *   - Whoever touches something, or goes right round, loses what is open. What is his already stays his.
 *
 * It looks at no road but the course's and at no car but by what it does, so the test bench counts with the same.
 */
/** The tail has to be out this far, radians, before it counts; at FULL a degree more is worth as much as any, and past MOST none is worth more. */
const D = Math.PI / 180;
const OUT = 12 * D;
const FULL = 30 * D;
const MOST = 48 * D;
/** Further round than this it is no slide any more, but a car going backwards. */
const SPUN = 100 * D;
/** Straight is less than this; and so long, seconds, may the tail be in while it is thrown across: then the slide is over. */
const IN = 8 * D;
const LINKS = 0.75;
/** And so many metres of road without a bend, whatever the tail does meanwhile: whoever swings it all the way down a straight has not linked two bends. */
const APART = 60;
/** Metres a second at which speed is worth one, and from which on it is worth anything. */
const FAST = 22;
const CRAWLS = 7;
/** What a metre of a bend is worth at that angle and that speed. */
const A_METRE = 10;
/** Another bend is one more when so many metres of it have been slid. */
const A_BEND = 8;
const HALF_MORE = 0.5;
const TIMES = 3;
/** Passed this close, metres from the car's own circle: and what that is worth. */
const CLOSE = 0.9;
const PASSED = 60;
/** The car's circle (BODY in labDrive.ts). */
const BODY = 1.25;
/** So long off the road, seconds, and the slide is over; it counts nothing there from the first moment on. */
const OFF = 0.35;
/** Under so many points nothing is said of a slide: it was a twitch. */
export const WORTH_A_WORD = 100;

/** What it has to know of the car: its slip, how fast it goes, and where it is. */
export interface Slides {
  x: number;
  z: number;
  slip: number;
  speed: number;
  readonly going: number;
}
export type SlideEnds = 'kept' | 'hit' | 'spun' | null;

export class SlideCount {
  /** What is his. */
  total = 0;
  /** What is open, before it is multiplied; how many bends it goes through; and the most one slide has brought. */
  open = 0;
  bends = 0;
  best = 0;
  /** How the last one ended, and what it came to: for whoever says so. */
  ended: SlideEnds = null;
  last = 0;
  /** Something has just been passed close by. */
  close = 0;
  private bend = -1;
  private inBend = 0;
  private straight = 0;
  private apart = 0;
  private off = 0;
  private passed = new Set<object>();

  constructor(private course: Course) {}
  get times(): number {
    return Math.min(TIMES, 1 + HALF_MORE * Math.max(0, this.bends - 1));
  }
  /** What the open slide would bring if it were over now. */
  get worth(): number {
    return Math.round(this.open * this.times);
  }
  private over(how: SlideEnds): void {
    this.last = this.worth;
    if (this.last >= WORTH_A_WORD || how !== 'kept') this.ended = this.last > 0 ? how : null;
    if (how === 'kept') (this.total += this.last), (this.best = Math.max(this.best, this.last));
    this.open = this.bends = this.inBend = this.straight = this.apart = 0;
    this.bend = -1;
  }
  /** What is still open when the road is at its end is his. */
  finish(): void {
    if (this.open > 0) this.over('kept');
  }

  /**
   * After each small step of the car. `on` is where it is on the course; `ahead` how much of the road it has covered with this step
   * that it had not before, metres; `knocked`, whether it has run into something.
   */
  step(car: Slides, dt: number, on: On, ahead: number, knocked: boolean): void {
    const c = this.course;
    const angle = Math.abs(car.slip);
    if (knocked) return void (this.open > 0 && this.over('hit'));
    if (this.open > 0 && angle > SPUN) return this.over('spun');
    const room = c.half[on.i] + 0.5 + (on.aside < 0 ? c.left[on.i] : c.right[on.i]);
    this.off = Math.abs(on.aside) > room ? this.off + dt : 0;
    this.apart = c.bends[on.i] > 0 ? 0 : this.apart + ahead;
    if (this.open > 0 && this.apart > APART) this.over('kept');
    const slides = angle > OUT && angle < SPUN && car.speed > 0 && car.going > CRAWLS;
    if (slides && this.off === 0) {
      this.straight = 0;
      // (Slip is more than 0 while it goes off to the left of its nose: that is how it slides round a bend to the right.)
      const counts = car.slip * c.sides[on.i] > 0 ? c.bends[on.i] : 0;
      if (counts > 0 && ahead > 0) {
        this.open += A_METRE * ahead * counts * (Math.min(angle, MOST) / FULL) * ((car.going - CRAWLS) / (FAST - CRAWLS));
        const which = c.which[on.i];
        if (which && which !== this.bend) (this.bend = which), (this.inBend = 0);
        const before = this.inBend;
        this.inBend += ahead;
        if (which && before < A_BEND && this.inBend >= A_BEND) this.bends++;
      }
      return;
    }
    if (this.open <= 0) return;
    if (angle < IN || !slides) this.straight += dt;
    if (this.straight > LINKS || this.off > OFF) this.over('kept');
  }

  /** Whether something stands close to the car while it slides through a bend. `far`: from the car's middle to the thing's nearest side. */
  near(thing: object, far: number, i: number): void {
    if (far > BODY + CLOSE || this.open <= 0 || this.straight > 0 || this.course.bends[i] < 0.5 || this.passed.has(thing)) return;
    this.passed.add(thing);
    this.open += PASSED;
    this.close++;
  }
}
