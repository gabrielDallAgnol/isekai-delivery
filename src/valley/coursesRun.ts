import type { LabDrive } from '../car/labDrive';
import { onCourse, type Course, type On } from './coursesLine';
import { SlideCount } from './coursesSlide';
import { Taking } from './coursesTape';

/**
 * One go at a road, from its first pair of poles to its last: the clock, how far one has come, the slides, and what the car did,
 * for the ghost. It is told of each small step of the car and of nothing else, so the test bench runs it as the game does.
 *
 * The clock is read where the car's own middle goes through between the poles, inside a step and not at its end: two runs that
 * were alike have the same time to a hundredth, however many pictures the phone draws.
 */
export type RunState = 'on' | 'home' | 'left';
/** So far beside the road, metres past its edge, or so long without coming on, seconds, and he has gone somewhere else; and so far back, metres. */
const BESIDE = 9;
const GONE = 2.5;
const STOOD = 14;
const BACK = 40;
/** How far on the road is looked for him, points of two metres: a hairpin's other leg lies further on than this, so nobody takes the short way down the bank. */
const AHEAD = 13;
const BEHIND = 26;
/** Its way changes faster than tyres could change it, m/s in a step of a hundred and twentieth of a second: it has run into something (as garage/delivery.ts has it). */
const KNOCK = 0.45;

export class Run {
  state: RunState = 'on';
  seconds = 0;
  /** The furthest along the road he has been, metres from its first pair of poles. */
  far = 0;
  knocks = 0;
  readonly slide: SlideCount;
  readonly tape = new Taking();
  readonly on: On;
  private was = { x: 0, z: 0, vx: 0, vz: 0, known: 0 };
  private gone = 0;
  private stood = 0;

  /** `late`: how long ago he went through between the poles, seconds. */
  constructor(readonly course: Course, drive: LabDrive, late = 0) {
    this.slide = new SlideCount(course);
    this.on = onCourse(course, drive.x, drive.z, Math.round(course.from / 2), 12, 12);
    this.seconds = late;
    this.far = Math.max(0, this.on.s - course.from);
    this.was.x = drive.x;
    this.was.z = drive.z;
    this.tape.take(0, drive);
  }
  get length(): number {
    return this.course.to - this.course.from;
  }
  /** He is beside the road, and it is not yet known whether he comes back to it. */
  get beside(): boolean {
    return this.gone > 0;
  }
  /** The car has been put back on the road: what it was doing a moment ago says nothing. */
  moved(drive: LabDrive): void {
    this.was.known = 0;
    this.was.x = drive.x;
    this.was.z = drive.z;
    if (this.slide.open > 0) this.slide.step({ x: 0, z: 0, slip: 0, speed: 0, going: 0 }, 1, this.on, 0, true);
  }
  step(drive: LabDrive, dt: number): RunState {
    if (this.state !== 'on') return this.state;
    const { was, course, on } = this;
    const [vx, vz] = [(drive.x - was.x) / dt, (drive.z - was.z) / dt];
    const knocked = was.known > 1 && Math.hypot(vx - was.vx, vz - was.vz) > KNOCK * dt * 120;
    if (knocked) this.knocks++;
    Object.assign(was, { x: drive.x, z: drive.z, vx, vz });
    was.known++;
    onCourse(course, drive.x, drive.z, on.i, BEHIND, AHEAD, on);
    const s = on.s - course.from;
    const ahead = Math.max(0, s - this.far);
    this.slide.step(drive, dt, on, ahead, knocked);
    this.seconds += dt;
    if (s >= this.length) {
      // (So much of the last step was past the poles.)
      const over = ahead > 1e-6 ? Math.min(1, (s - this.length) / ahead) : 0;
      this.seconds -= over * dt;
      this.far = this.length;
      this.slide.finish();
      this.tape.take(this.seconds, drive, true);
      return (this.state = 'home');
    }
    this.far += ahead;
    this.tape.take(this.seconds, drive);
    const room = course.half[on.i] + BESIDE + (on.aside < 0 ? course.left[on.i] : course.right[on.i]);
    this.gone = Math.abs(on.aside) > room ? this.gone + dt : 0;
    this.stood = ahead > 0 ? 0 : this.stood + dt;
    if (this.gone > GONE || this.stood > STOOD || s < this.far - BACK) this.state = 'left';
    return this.state;
  }
}

/** Which of three marks a time or a number of points comes to: 0 the best, 3 none. */
export const markOf = (marks: readonly number[], figure: number, less: boolean): number => {
  const at = marks.findIndex((mark) => (less ? figure <= mark : figure >= mark));
  return at < 0 ? marks.length : at;
};
