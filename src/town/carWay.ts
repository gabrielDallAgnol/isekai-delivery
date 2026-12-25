import type { LabDrive } from '../car/labDrive';

/**
 * Where the car is, how it is moving over the ground, and whether a place is in its way: what anything that lives
 * in the world needs to keep clear of it. Nobody is ever hit in this game, so everything that walks, rides or pecks
 * asks this before the car arrives, and gets out of the way.
 *
 * It is the townspeople's own way of seeing the car (town/people.ts keeps a copy of its own for now), made into one
 * thing that the world tracks once a frame (`world.way`) and whoever likes may ask.
 *
 * The car is taken to go on as it is going: along the bend its path is making, its body turning as it is turning.
 * Its body is looked for at eight moments between now and the warning time, so a car that is swerving, or sliding
 * with its tail out, is seen coming where it will really be.
 */

/** The car's body on the ground, from its middle: half its length and half its width. */
export const CAR_LONG = 2.25;
export const CAR_WIDE = 0.9;
/** Below this the car is taken to be standing, and nothing flees it. Above the second it is fast: a leap, not a step. */
export const CREEPING = 0.6;
export const FAST = 7;
/** How long before the car would arrive a thing starts to move: for a slow car, and for a fast one (which also gets a little more for each metre a second). */
const WARN_SLOW = 2.0;
const WARN_FAST = 0.9;

export class CarWay {
  x = 0;
  z = 0;
  /** Which way its nose points, and its left. */
  fx = 0;
  fz = 1;
  lx = 1;
  lz = 0;
  /** How it is moving over the ground, which in a slide is not the way its nose points. */
  vx = 0;
  vz = 0;
  speed = 0;
  heading = 0;
  /** How fast its body is turning and how fast its path is bending, radians a second. */
  turning = 0;
  going = 0;
  bending = 0;
  /** Seconds left of the moment after it was put somewhere (not driven there), in which nothing should be measured against it. */
  putDown = 0;
  known = false;

  /** What the last `inTheWay` that said yes found: how soon the car would be there, which way is left of its path
   * then (nx, nz), how far to that side the place is, and how wide the car is across its path. */
  readonly found = { soon: Infinity, lat: 0, wide: CAR_WIDE, nx: 0, nz: 0 };

  /** Once a frame, after the car has moved. */
  track(drive: LabDrive, dt: number): void {
    const vx = this.known && dt > 0 ? (drive.x - this.x) / dt : 0;
    const vz = this.known && dt > 0 ? (drive.z - this.z) / dt : 0;
    const jumped = Math.hypot(vx, vz) > 90;
    this.putDown = jumped || !this.known ? 0.5 : Math.max(0, this.putDown - dt);
    this.vx = jumped ? 0 : vx;
    this.vz = jumped ? 0 : vz;
    this.speed = Math.hypot(this.vx, this.vz);
    // How fast it is turning, eased over a few frames: a key's steering is all or nothing.
    const turned = Math.atan2(Math.sin(drive.heading - this.heading), Math.cos(drive.heading - this.heading));
    this.turning = jumped || !this.known || dt <= 0 ? 0 : this.turning + (turned / dt - this.turning) * Math.min(1, dt * 10);
    this.heading = drive.heading;
    // And how its path is bending.
    const going = this.speed > 2 ? Math.atan2(this.vz, this.vx) : this.going;
    const bent = Math.atan2(Math.sin(going - this.going), Math.cos(going - this.going));
    this.bending = jumped || !this.known || dt <= 0 || this.speed <= 2 ? 0 : this.bending + (Math.max(-3, Math.min(3, bent / dt)) - this.bending) * Math.min(1, dt * 10);
    this.going = going;
    this.x = drive.x;
    this.z = drive.z;
    this.fx = -Math.sin(drive.heading);
    this.fz = -Math.cos(drive.heading);
    this.lx = -Math.cos(drive.heading);
    this.lz = Math.sin(drive.heading);
    this.known = true;
  }

  /** How far a place is from the car's body: nothing if it is inside it. */
  fromBody(x: number, z: number): number {
    const ahead = (x - this.x) * this.fx + (z - this.z) * this.fz;
    const aside = (x - this.x) * this.lx + (z - this.z) * this.lz;
    return Math.hypot(Math.max(0, Math.abs(ahead) - CAR_LONG), Math.max(0, Math.abs(aside) - CAR_WIDE));
  }

  /** Which side of the car's line a place is on: 1 its left, -1 its right. */
  side(x: number, z: number): 1 | -1 {
    return (x - this.x) * this.lx + (z - this.z) * this.lz >= 0 ? 1 : -1;
  }

  /**
   * Is a place in the car's way? `room` is how much room the thing standing there takes, as a circle (a person
   * 0.28, a horse 0.6). `wary` is for one who has not yet moved: it keeps a wider berth, the wider the further
   * ahead, since the driver may yet turn; one who has already got out of the way asks without it. If the answer is
   * yes, `found` says how.
   */
  inTheWay(x: number, z: number, room = 0.28, wary = true): boolean {
    const found = this.found;
    found.soon = Infinity;
    if (this.speed < CREEPING) return false;
    const warn = this.speed < FAST ? WARN_SLOW : WARN_FAST + 0.012 * this.speed;
    // (Nothing further off than the car could come in that time is asked about.)
    if (Math.hypot(x - this.x, z - this.z) > this.speed * warn + CAR_LONG + 4) return false;
    const going = Math.atan2(this.vz, this.vx);
    for (let k = 1; k <= 8; k++) {
      const t = (k / 8) * warn;
      // Where its middle will be, and which way it will be going.
      const then = going + this.bending * t;
      let cx = this.x + this.vx * t;
      let cz = this.z + this.vz * t;
      if (Math.abs(this.bending) > 0.02) {
        cx = this.x + (this.speed / this.bending) * (Math.sin(then) - Math.sin(going));
        cz = this.z + (this.speed / this.bending) * (Math.cos(going) - Math.cos(then));
      }
      // Which way its nose and its left will point.
      const cos = Math.cos(this.turning * t);
      const sin = Math.sin(this.turning * t);
      const fx = this.fx * cos + this.lx * sin;
      const fz = this.fz * cos + this.lz * sin;
      const ahead = (x - cx) * fx + (z - cz) * fz;
      const aside = (x - cx) * (this.lx * cos - this.fx * sin) + (z - cz) * (this.lz * cos - this.fz * sin);
      if (Math.abs(ahead) > CAR_LONG + room + 0.5 || Math.abs(aside) > CAR_WIDE + room + (wary ? 0.8 + 0.03 * this.speed * t : 0.3)) continue;
      found.soon = Math.max(0, t - (CAR_LONG + room + 0.5 - Math.abs(ahead)) / this.speed);
      // (Left of the way it is going.)
      found.nx = Math.sin(then);
      found.nz = -Math.cos(then);
      found.lat = (x - cx) * found.nx + (z - cz) * found.nz;
      const along = Math.abs(Math.cos(then) * fx + Math.sin(then) * fz);
      found.wide = CAR_WIDE * along + CAR_LONG * Math.sqrt(Math.max(0, 1 - along * along));
      return true;
    }
    return false;
  }
}
