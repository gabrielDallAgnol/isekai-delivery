import { carNamed, type CarName } from '../car/cars';
import { LabDrive, type Tune } from '../car/labDrive';
import { fittedFrom, KINDS, type Fitted, type Stages } from '../garage/goods';
import { setUp, type Dials } from '../garage/tuning';
import { Turbo } from '../garage/turbo';
import type { DriveInput } from '../input';

/**
 * The test bench (docs/bench.md): the game's own car, driven with no world round it. Nothing in src/bench/ says how a
 * car behaves. It puts together the same pieces the road does (the drive, the parts, the ECU, the turbo, the pay of a
 * delivery), gives them pedals, and reads what comes out. So a number changed in the game is changed here.
 */
export interface Build {
  car: CarName;
  stages: Stages;
  dials: Dials;
  /** Street handling, or the drift tuning. */
  easy: boolean;
  /** Street handling with nothing to lean on far out (`LabDrive.spins`). */
  spins?: boolean;
  /** For trying things: more multipliers, on top of everything. No car in the game has them. */
  extra?: Partial<Tune>;
}
export const plain = (car: CarName = 'coupe'): Build => ({ car, stages: {}, dials: {}, easy: true });
/** Every kind of part at one stage. */
export const allAt = (stage: number): Stages => Object.fromEntries(KINDS.map((k) => [k.name, stage]));

export function fittedOf(build: Build): Fitted {
  const out = setUp(fittedFrom(build.stages, carNamed(build.car).tune), build.dials);
  for (const [key, by] of Object.entries(build.extra ?? {}) as Array<[keyof Tune, number]>) out.tune[key] *= by;
  return out;
}

export const REST: DriveInput = { steer: 0, throttle: 0, brake: 0, handbrake: 0, reset: false };
/** The step the world moves the car by (src/world/world.ts). */
export const STEP = 1 / 120;

/** A car on the bench: stepped as the garage's road steps it. */
export class Rig {
  readonly drive = new LabDrive();
  readonly fitted: Fitted;
  readonly turbo: Turbo;
  seconds = 0;
  constructor(readonly build: Build) {
    this.fitted = fittedOf(build);
    this.turbo = new Turbo(this.fitted);
    this.drive.easy = build.easy;
    this.drive.spins = !!build.spins;
    this.drive.fit(this.fitted.tune, this.fitted.nitro);
    this.drive.nitro = this.fitted.nitro ? 0.6 : 0;
  }
  step(asked: DriveInput): void {
    this.turbo.step(asked.throttle, this.drive.tune, STEP);
    this.drive.step(asked, STEP);
    this.seconds += STEP;
  }
  /** Hold these pedals for so many seconds, or until `each` says false. How long it took. */
  hold(asked: Partial<DriveInput>, seconds: number, each?: (t: number) => boolean | void): number {
    const all = { ...REST, ...asked };
    const steps = Math.round(seconds / STEP);
    for (let i = 1; i <= steps; i++) {
      this.step(all);
      if (each?.(i * STEP) === false) return i * STEP;
    }
    return seconds;
  }
  /** How fast it is going over the ground, whichever way it points. */
  get going(): number {
    return this.drive.going;
  }
}
