import * as THREE from 'three';
import type { Car } from '../car/car';
import type { DriveInput, Input } from '../input';
import { Pace } from '../valley/pace';
import type { ValleyJob } from '../valley/jobsList';
import type { Valley } from '../valley/valley';
import { fittedFrom, type Fitted } from './goods';
import { DOOR, garageCamera } from './place';
import { Turbo } from './turbo';

/**
 * The way from the garage into the valley (src/valley/valley.ts) and back, and what makes it short: THE VALLEY IS MADE
 * WHILE THE CAR IS STILL BEING LOOKED AT. Its files are asked for as soon as the garage stands, and it is built, painted
 * and drawn once behind it, a few milliseconds after each picture (valley/pace.ts). Whoever presses Drive before it is done
 * sees the car turn to the door at once, and what is left is made as fast as it can be.
 *
 * The red gate stands for the garage's door: whatever is a metre in front of the one is a metre in front of the other, so
 * the car comes out of the gate as it went in at the door.
 */
export interface WayAsks {
  renderer: THREE.WebGLRenderer;
  input: Input;
  car: Car;
  light: boolean;
  easy: boolean;
  spins: boolean;
  home(): void;
  setUp(): void;
  /** What the car wears that moves: once a frame on the road, after it has been leant. `evening` is 0 by day and 1 at dusk; `roll` is how far its springs let it lean. */
  worn(dt: number, evening: number, roll: number): void;
  purse(): string;
  hand(job: ValleyJob | null, loaded?: boolean): void;
  paid(sum: number, job: ValleyJob, mark: number, worth: number): void;
  round(text: string): void;
  /** What there is for whoever has done the five of a day, by its name; empty when he has had it. */
  gift(day?: number): string;
  coins(sum: number, from?: string): void;
  /** The garage's picture, as wide to high; how many dots high the view through its open door is drawn; and whether it is evening out there, for the job in hand. */
  view: { shape: number; high: number };
  late(): boolean;
}

/** Milliseconds a frame for making the valley: while a finger is on the page, and once he wants to go. */
const BUSY = 2;
const GOING = 24;
/** And once the car stands at the shut door, where nothing moves any more: after so many ms. */
const STANDS = 600;
const ALL = 60;
/**
 * But never less than this share of the time a picture takes on this device: a slow one would otherwise spend nearly all
 * its time on a garage that nobody looks at any more. (At six pictures a second 60 ms is a third, at sixty it is all there is.)
 */
const GOING_SHARE = 0.6;
const ALL_SHARE = 4;
/**
 * At rest it is as much as the phone has left: a little more with each picture that comes in time, up to MOST, and much less
 * after one that came late. (A phone whose pictures are slow anyway gives it a share of that slowness, SHARE.)
 */
const LEAST = 4;
const MOST = 12;
const SHARE = 0.3;

/**
 * The valley's code, asked for while the garage's own pictures are still being cut up beside the page, which has nothing else to do
 * then. (If it does not come, it is asked for again when it is wanted.)
 */
export const askForValley = (): Promise<unknown> => import('../valley/valley').then((code) => code.askForParts(), () => {});

export class Way {
  valley: Valley | null = null;
  /** Everything round the gate is there: the door may go up. */
  ready = false;
  readonly pace = new Pace(true);
  private coming: Promise<void> | null = null;
  private fitted: Fitted = fittedFrom({});
  private turbo = new Turbo(this.fitted);
  /**
   * The view through the open door, and the hour it was last drawn at. It is drawn before the door is asked for: on the
   * page itself, before the garage is drawn over it, and copied from there. (On a picture of its own the chip would have to
   * make every shader of the valley ready a second time, since the page's picture has its edges softened and that one had
   * not: it was the longest piece of all.)
   */
  private door = new THREE.FramebufferTexture(1, 1);
  /** Which part of the garage's picture is the door, in shares of it from the lower left: only that much of the view is drawn. */
  readonly part = new THREE.Vector4();
  /** The hour it was drawn at. */
  private seen: number | null = null;
  failed = false;

  constructor(private asks: WayAsks) {
    this.door.minFilter = this.door.magFilter = THREE.LinearFilter;
    const box = new THREE.Box2();
    const eye = garageCamera();
    eye.aspect = asks.view.shape;
    eye.updateProjectionMatrix();
    for (const x of [DOOR.left, DOOR.right]) for (const y of [0, DOOR.top]) {
      const at = new THREE.Vector3(x, y, DOOR.z).project(eye);
      box.expandByPoint(new THREE.Vector2((at.x + 1) / 2, (at.y + 1) / 2));
    }
    // (A little more than the door, for its edges.)
    box.expandByScalar(0.002);
    this.part.set(box.min.x, box.min.y, box.max.x - box.min.x, box.max.y - box.min.y);
    // (A phone may take the graphics chip away from a page that lies behind another, and this view with it: it is drawn again.)
    asks.renderer.domElement.addEventListener('webglcontextrestored', () => (this.seen = null));
    addEventListener('online', () => this.failed && void this.open());
  }

  private rest = LEAST;
  /** How long a picture takes here when nothing holds it up, ms: the quickest of late. */
  private usual = 100;
  /** Once a frame while the car is at home, before the garage is drawn: some milliseconds for the valley. */
  give(sinceLast: number, busy: boolean): void {
    if (this.ready && this.seen !== this.hour()) this.look();
    this.usual = Math.min(this.usual * 1.002, Math.max(sinceLast, 6));
    if (sinceLast > this.usual * 1.5) this.rest = Math.max(LEAST, this.rest * 0.6);
    else this.rest = Math.min(MOST, this.rest + 0.25);
    this.goes = this.going ? this.goes + sinceLast : 0;
    this.pace.wanted = this.going && this.goes > STANDS;
    this.pace.drawnOn = false;
    // (He is on his way out, and this is drawn over at once. What does not get its turn here has it on the road.)
    if (this.ready && !busy) this.valley!.later();
    const { usual } = this;
    this.pace.give(this.going ? (this.goes > STANDS ? Math.max(ALL, usual * ALL_SHARE) : Math.max(GOING, usual * GOING_SHARE)) : busy ? BUSY : Math.max(this.rest, usual * SHARE));
  }
  /** The car has come to the shut door and stands there, and nobody has drawn on the page: the garage need not be drawn again, and all the time there is goes to the valley. */
  get stands(): boolean {
    return this.going && this.pace.wanted && !this.pace.drawnOn;
  }
  /** He has pressed Drive, and it is not there yet; and for how long, ms. */
  going = false;
  private goes = 0;

  private tries = 0;
  /** Begin to make it, or go on: whoever waits for it may wait for this. */
  open(): Promise<void> {
    return (this.coming ??= this.make().catch((error) => {
      console.error(error);
      this.coming = null;
      this.failed = true;
      // (Tried again by itself, less and less often.)
      setTimeout(() => void this.open(), Math.min(60, 3 * 2 ** this.tries++) * 1000);
    }));
  }
  private async make(): Promise<void> {
    this.failed = false;
    const { openValley } = await import('../valley/valley');
    const { asks, pace } = this;
    const valley = await openValley({ ...asks, base: import.meta.env.BASE_URL, season: 'summer', pace, cargo: () => this.fitted.cargo, worn: (dt, evening) => asks.worn(dt, evening, this.fitted.roll) });
    const { drive } = valley;
    // The turbo wakes and sleeps with each small step of the car.
    const step = drive.step.bind(drive);
    drive.step = (asked: DriveInput, dt: number): void => {
      this.turbo.step(asked.throttle, drive.tune, dt);
      step(asked, dt);
    };
    this.valley = valley;
    this.ready = true;
    this.going = false;
  }

  /** What time it is outside: the job's in hand, or what it is in the valley. */
  private hour(): number {
    return this.valley!.time.outside(this.asks.late());
  }
  /** What is seen through the open door, at that hour. */
  throughTheDoor(): THREE.Texture {
    if (this.seen !== this.hour()) this.look();
    return this.door;
  }
  private look(): void {
    const { part } = this;
    const { shape } = this.asks.view;
    // (It has to find room on the page's own picture, and the door is hardly more than a third as high as that: much finer than it is seen it would only glitter.)
    const page = this.asks.renderer.getDrawingBufferSize(new THREE.Vector2());
    const wide = (part.z / part.w) * shape;
    const high = Math.floor(Math.min(this.asks.view.high, 0.6 * page.y, page.x / wide));
    const width = Math.floor(high * wide);
    // (It stays the same picture, whatever its size: the garage may be showing it while he rolls in.)
    if (this.door.image.width !== width || this.door.image.height !== high) {
      this.door.dispose();
      Object.assign(this.door.image, { width, height: high });
      this.door.needsUpdate = true;
    }
    // The garage's eye, set down as far behind the gate as it is from the door, looking at no more than the door.
    const eye = garageCamera();
    eye.setViewOffset(shape, 1, shape * part.x, 1 - part.y - part.w, shape * part.z, part.w);
    eye.near = Math.abs(DOOR.z) * 0.93;
    eye.far = 12000;
    eye.applyMatrix4(new THREE.Matrix4().makeTranslation(-(DOOR.left + DOOR.right) / 2, 0, -DOOR.z));
    eye.updateProjectionMatrix();
    this.seen = this.hour();
    this.valley!.throughTheDoor(eye, this.asks.late(), this.door);
  }

  fit(fitted: Fitted): void {
    this.fitted = fitted;
    this.turbo = new Turbo(fitted);
    this.valley?.drive.fit(fitted.tune, fitted.nitro);
  }
  /** Out of the gate. */
  enter(fitted: Fitted, job: string | null, late: boolean, aside: number, speed: number, steer: number): void {
    const valley = this.valley!;
    this.fit(fitted);
    this.ready = false;
    valley.enter(aside, this.asks.car.length / 2 + 0.4, speed, steer, late);
    valley.jobs.fetch(job);
    // (The view through the door is a megabyte that nobody needs out here.)
    this.door.dispose();
  }
  /** Home again: and what stands round the gate is seen to at once, for the next time out. */
  leave(): void {
    const valley = this.valley!;
    valley.leave();
    this.seen = null;
    this.coming = valley.waitAtGate().then(() => void (this.ready = true));
    // (The door is open while the car rolls in: what there is of the view is seen at once, and all of it once it is made.)
    this.look();
    this.seen = null;
  }
}
