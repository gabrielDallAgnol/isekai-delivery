import type { Tune } from '../car/labDrive';
import type { Fitted } from './goods';

/**
 * A turbo: it wakes only after the throttle has been held down for a while, and goes back to sleep much sooner when
 * the throttle is let go. All it does to the drive is change how hard the engine pushes from one step to the next.
 */
export class Turbo {
  /** How far it is awake, 0 to 1. */
  awake = 0;
  private held = 0;
  constructor(readonly fitted: Fitted) {}
  /** Before each step of the drive. */
  step(throttle: number, tune: Tune, dt: number): void {
    const { boost, tune: base } = this.fitted;
    if (!boost) return;
    this.held = throttle > 0.5 ? Math.min(boost.lag + 0.35, this.held + dt) : Math.max(0, this.held - dt * 3.5);
    const t = Math.min(1, Math.max(0, (this.held - boost.lag) / 0.35));
    this.awake = t * t * (3 - 2 * t);
    tune.push = base.push * (boost.idle + (boost.full - boost.idle) * this.awake);
  }
}
