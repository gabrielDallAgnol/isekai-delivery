import type { LabDrive } from '../car/labDrive';
import { HEAT, MOST_SLIDES, TROUBLE_DOCKS, TROUBLE_LEAST, type Job } from './goods';

/**
 * One delivery, and what it pays. Every job is paid for one thing done well (goods.ts, JobKind): a careful one for
 * how whole the load is, a sideways one for clean slides on the way, hot food for how soon it is there, and a job
 * that asks for trouble for the thing brought down and nothing else.
 *
 * TIME IS LOOKED AT FOR HOT FOOD AND FOR NOTHING ELSE. Until 25 December 2026 it was looked at nowhere, on purpose,
 * and the first concept ruled clocks out. The owner then asked for "the deliveries, which means the races": so one
 * kind of job has a clock, and every other may still be taken as slowly as anyone likes (docs/garage.md, "Pay").
 *
 * The load is hurt by knocks (the car's speed changing faster than tyres could change it: a post, a wall, a tree), by
 * being thrown about off the road, and by going into the ford fast. The road's own bumps do not hurt it: nobody can
 * steer round those. Nor does sliding.
 *
 * A slide is clean when the tail is well out for a while at a fair pace, it is gathered up again without touching
 * anything, and it began well away from where any slide already paid for began or ended: so turning in circles pays
 * once.
 */
const OUT = (15 * Math.PI) / 180;
const BACK_IN = (8 * Math.PI) / 180;
const FAIR = 7;
const HELD_FOR = 0.8;
/** Metres between where one paid slide began or ended and where the next may begin. */
const APART = 22;
/** Faster than this into the water and the load feels it, m/s. */
export const FORD_FAST = 7;
/** Where the stream crosses the road down from the pass on the job that asks for it, how wide it is either way, and how hard its water drags: strongly at speed, hardly at all at a crawl. (The test bench reads it too: src/bench/.) */
export const FORD = { z: 137, half: 3.6, drag: 0.09 };

/** As much of a job as a delivery has to know: whoever has jobs of their own (valley/jobs.ts) needs no more than this. */
export type Paid = Pick<Job, 'kind' | 'load' | 'pays' | 'slide' | 'most' | 'tender' | 'marks'>;
export type News = { kind: 'knock' | 'rough' | 'splash' | 'slide' | 'spoilt'; by: number };

export class DeliveryOf<J extends Paid> {
  whole = 1;
  slides = 0;
  /** The slide going on now: how long it has been held. */
  sliding = 0;
  /** Seconds since the load was taken. Only hot food is paid by it. */
  seconds = 0;
  /** Trouble made where it was asked for, and anywhere else, in trouble's own worth (town/trouble.ts). Whoever knows where tells. */
  asked = 0;
  other = 0;
  /** How many slides can be paid for on this run. */
  readonly most: number;
  private spoilt = false;
  private gathered = 0;
  /** Where each paid slide began and ended: x and z, four numbers a slide. */
  private paid: Float32Array;
  private began = { x: 0, z: 0 };
  private was = { x: 0, z: 0, vx: 0, vz: 0, known: 0 };
  private wasWet = false;
  private roughFor = 0;

  constructor(
    readonly job: J | null,
    /** How much of a knock reaches the load (the springs). */
    public springs: number
  ) {
    this.most = job?.most ?? MOST_SLIDES;
    this.paid = new Float32Array(this.most * 4);
  }

  private hurt(by: number): void {
    // (A job with nothing on the roof has nothing to hurt.)
    if (this.job && !this.job.load) return;
    this.whole = Math.max(0, this.whole - by * (this.job?.tender ?? 1) * this.springs);
  }

  /** Something else than a knock got at the load: a drop from the crest of a bridge, river water. */
  shaken(by: number): void {
    this.hurt(by);
  }

  /** The car has been put somewhere: what it was doing a moment ago says nothing. */
  moved(): void {
    this.was.known = 0;
  }

  /** Has no slide been paid for near here? */
  private fresh(x: number, z: number): boolean {
    for (let i = 0; i < this.slides * 4; i += 2) if (Math.hypot(this.paid[i] - x, this.paid[i + 1] - z) < APART) return false;
    return true;
  }

  /**
   * After each small step of the drive. `off` is how far the car is past the edge of the nearest road; `wet` whether
   * it stands in the ford.
   */
  step(drive: LabDrive, dt: number, off: number, wet: boolean, tell: (news: News) => void): void {
    const { was } = this;
    this.seconds += dt;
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
    was.x = drive.x;
    was.z = drive.z;
    was.vx = vx;
    was.vz = vz;
    was.known++;

    // ---- Slides.
    const angle = Math.abs(drive.slip);
    if (angle > OUT && speed > FAIR && drive.speed > 0) {
      if (this.sliding === 0) (this.began.x = drive.x), (this.began.z = drive.z);
      this.sliding += dt;
      this.gathered = 0;
    } else if (this.sliding > 0 && angle < BACK_IN) {
      this.gathered += dt;
      if (this.gathered > 0.25) {
        if (this.sliding >= HELD_FOR) {
          if (this.spoilt || off > 0.5) tell({ kind: 'spoilt', by: 0 });
          else if (this.job?.slide && this.slides < this.most && this.fresh(this.began.x, this.began.z)) {
            this.paid.set([this.began.x, this.began.z, drive.x, drive.z], this.slides * 4);
            this.slides++;
            tell({ kind: 'slide', by: this.job.slide });
          }
        }
        this.sliding = this.gathered = 0;
        this.spoilt = false;
      }
    } else if (this.sliding === 0) this.spoilt = false;
  }

  /** For hot food: which of the marks has been beaten so far (0 the best), or 3 when none is. */
  get heat(): number {
    const marks = this.job?.marks;
    if (!marks) return 0;
    const at = marks.findIndex((seconds) => this.seconds <= seconds);
    return at < 0 ? marks.length : at;
  }

  /**
   * What it comes to: for the job itself and for the slides. A careful load and a sideways one are paid by how whole
   * they are; hot food by how hot, and then by how whole; trouble in full, less what else was broken.
   */
  pay(): { load: number; slides: number; sum: number } {
    const job = this.job;
    if (!job) return { load: 0, slides: 0, sum: 0 };
    const share = job.kind === 'clock' ? HEAT[this.heat].share : 1;
    const full = job.kind === 'trouble' ? Math.max(job.pays * TROUBLE_LEAST, job.pays - this.other * TROUBLE_DOCKS) : job.pays * share * this.whole;
    const load = Math.round(full / 100) * 100;
    const slides = this.slides * job.slide;
    return { load, slides, sum: load + slides };
  }
}
/** One of the garage's own. */
export class Delivery extends DeliveryOf<Job> {}
