import type { LabDrive } from '../car/labDrive';
import { MOST_SLIDES, type Job } from './goods';

/**
 * One delivery, and what it pays: for how whole the load is, and for clean slides on the way. Time is not looked at
 * anywhere in here, on purpose (docs/garage.md, "Pay"): the road may be taken as slowly as anyone likes.
 *
 * The load is hurt by knocks (the car's speed changing faster than tyres could change it: a post, a wall, a tree), by
 * being thrown about off the road, and by going into the ford fast. The road's own bumps do not hurt it: nobody can
 * steer round those. Nor does sliding.
 *
 * A slide is clean when the tail is well out for a while at a fair pace, it is gathered up again without touching
 * anything, and it happened on a piece of road that has not been slid on before: so turning in circles pays once.
 */
const OUT = (15 * Math.PI) / 180;
const BACK_IN = (8 * Math.PI) / 180;
const FAIR = 7;
const HELD_FOR = 0.8;
/** Metres of new road between one paid slide and the next. */
const APART = 22;
/** Faster than this into the water and the load feels it, m/s. */
export const FORD_FAST = 7;

export type News = { kind: 'knock' | 'rough' | 'splash' | 'slide' | 'spoilt'; by: number };

export class Delivery {
  whole = 1;
  slides = 0;
  /** The slide going on now: how long it has been held, and its deepest angle. */
  sliding = 0;
  private spoilt = false;
  private gathered = 0;
  private paidTo = -Infinity;
  private began = 0;
  private was = { x: 0, z: 0, vx: 0, vz: 0, known: 0 };
  private wasWet = false;
  private roughFor = 0;

  constructor(
    readonly job: Job | null,
    /** How much of a knock reaches the load (the springs). */
    private springs: number
  ) {}

  private hurt(by: number): void {
    this.whole = Math.max(0, this.whole - by * (this.job?.tender ?? 1) * this.springs);
  }

  /** The car has been put somewhere: what it was doing a moment ago says nothing. */
  moved(): void {
    this.was.known = 0;
  }

  /**
   * After each small step of the drive. `along` is how far down the road the car is, in metres from the red gate;
   * `off` how far it is past the road's edge; `wet` whether it stands in the ford.
   */
  step(drive: LabDrive, dt: number, along: number, off: number, wet: boolean, tell: (news: News) => void): void {
    const { was } = this;
    const vx = (drive.x - was.x) / dt;
    const vz = (drive.z - was.z) / dt;
    const speed = Math.hypot(vx, vz);
    if (was.known > 1) {
      const knock = Math.hypot(vx - was.vx, vz - was.vz);
      // (The hardest braking changes the speed by about 0.1 m/s in a step.)
      if (knock > 0.45) {
        const by = Math.min(0.5, 0.015 + knock * 0.03);
        this.hurt(by);
        this.spoilt = true;
        tell({ kind: 'knock', by });
      }
    }
    if (off > 0.5 && speed > 3) {
      this.hurt(0.0024 * Math.min(speed, 16) * dt);
      this.roughFor += dt;
      if (this.roughFor > 0.4 && this.roughFor - dt <= 0.4) tell({ kind: 'rough', by: 0 });
    } else this.roughFor = 0;
    if (wet && !this.wasWet) {
      const over = Math.max(0, speed - FORD_FAST);
      this.hurt(over * 0.055);
      tell({ kind: 'splash', by: over * 0.055 });
    }
    this.wasWet = wet;
    Object.assign(was, { x: drive.x, z: drive.z, vx, vz, known: was.known + 1 });

    // ---- Slides.
    const angle = Math.abs(drive.slip);
    if (angle > OUT && speed > FAIR && drive.speed > 0) {
      if (this.sliding === 0) this.began = along;
      this.sliding += dt;
      this.gathered = 0;
    } else if (this.sliding > 0 && angle < BACK_IN) {
      this.gathered += dt;
      if (this.gathered > 0.25) {
        if (this.sliding >= HELD_FOR) {
          if (this.spoilt || off > 0.5) tell({ kind: 'spoilt', by: 0 });
          else if (this.job && this.slides < MOST_SLIDES && this.began > this.paidTo) {
            this.slides++;
            this.paidTo = Math.max(along, this.began) + APART;
            tell({ kind: 'slide', by: this.job.slide });
          }
        }
        this.sliding = this.gathered = 0;
        this.spoilt = false;
      }
    } else if (this.sliding === 0) this.spoilt = false;
  }

  pay(): { load: number; slides: number; sum: number } {
    const load = Math.round(((this.job?.pays ?? 0) * this.whole) / 100) * 100;
    const slides = this.slides * (this.job?.slide ?? 0);
    return { load, slides, sum: load + slides };
  }
}
