import type { DriveInput } from '../input';

/**
 * A plain way to move a car about a flat lab: it goes where it is steered and never slides. It is here so pictures can
 * be looked at from a moving car, and it is NOT the game's handling (that is the first step in docs/concept.md, a
 * rear-drive car on a physics body). Nothing here should be tuned for feel.
 */

/** Something the car cannot drive through: a circle on the ground. */
export interface Post {
  x: number;
  z: number;
  radius: number;
}

export interface DriveLimits {
  /** The car is kept inside this box on the ground. */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const WHEELBASE = 2.55;
const TOP_SPEED = 20;
const BACK_SPEED = 5;
/** Lock at a standstill and at top speed, in radians. */
const LOCK_SLOW = 0.56;
const LOCK_FAST = 0.14;
/** The car's own size on the ground, as a circle. */
const BODY = 1.25;

export class LabDrive {
  x = 0;
  z = 0;
  /** Which way the nose points: 0 is toward -z, growing to the left (turning anticlockwise seen from above). */
  heading = 0;
  /** Metres a second along the nose; negative when backing up. */
  speed = 0;
  /** The front wheels' angle, radians, positive to the left. */
  steer = 0;
  /** How hard it is turning and speeding up, for the body's lean: sideways and forward, in g. */
  lean = { side: 0, fore: 0 };

  constructor(
    public posts: Post[] = [],
    public limits: DriveLimits | null = null
  ) {}

  place(x: number, z: number, heading: number): void {
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.speed = 0;
    this.steer = 0;
    this.lean.side = this.lean.fore = 0;
  }

  step(input: DriveInput, dt: number): void {
    const before = this.speed;
    const lock = LOCK_SLOW + (LOCK_FAST - LOCK_SLOW) * Math.min(1, Math.abs(this.speed) / TOP_SPEED);
    const wanted = -input.steer * lock;
    this.steer += (wanted - this.steer) * Math.min(1, dt * 7);

    if (input.throttle > 0 && this.speed >= -0.2) this.speed += input.throttle * 5.2 * dt * (1 - Math.max(0, this.speed) / TOP_SPEED);
    else if (input.throttle > 0) this.speed += 11 * dt;
    if (input.brake > 0) {
      if (this.speed > 0.3) this.speed = Math.max(0, this.speed - input.brake * 12 * dt);
      else this.speed = Math.max(-BACK_SPEED, this.speed - input.brake * 3.2 * dt);
    }
    if (input.throttle === 0 && input.brake === 0) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), (0.6 + Math.abs(this.speed) * 0.05) * dt);

    const turn = (this.speed / WHEELBASE) * Math.tan(this.steer);
    this.heading += turn * dt;
    this.x += -Math.sin(this.heading) * this.speed * dt;
    this.z += -Math.cos(this.heading) * this.speed * dt;

    for (const post of this.posts) {
      const dx = this.x - post.x;
      const dz = this.z - post.z;
      const gap = Math.hypot(dx, dz);
      const least = post.radius + BODY;
      if (gap < least && gap > 1e-4) {
        this.x = post.x + (dx / gap) * least;
        this.z = post.z + (dz / gap) * least;
        this.speed *= Math.max(0, 1 - dt * 6);
      }
    }
    if (this.limits) {
      const x = Math.min(this.limits.maxX, Math.max(this.limits.minX, this.x));
      const z = Math.min(this.limits.maxZ, Math.max(this.limits.minZ, this.z));
      if (x !== this.x || z !== this.z) this.speed *= Math.max(0, 1 - dt * 6);
      this.x = x;
      this.z = z;
    }

    const ease = Math.min(1, dt * 6);
    this.lean.side += ((this.speed * turn) / 9.81 - this.lean.side) * ease;
    this.lean.fore += ((this.speed - before) / Math.max(dt, 1e-4) / 9.81 - this.lean.fore) * ease;
  }
}
