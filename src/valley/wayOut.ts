import type { LabDrive } from '../car/labDrive';
import type { DriveInput } from '../input';

/** The car as the drive keeps it out of things: a circle this big (BODY in labDrive.ts), and how near to a thing still counts as touching it. */
const BODY = 1.25;
const TOUCHES = 0.06;
/** Held in a corner below this speed, metres a second, the nose is turned out of it this fast, radians a second. */
const STUCK_UNDER = 3;
const TURNS_OUT = 2.6;
/** After standing there this long, seconds, the car is set back this far, metres, at this speed. */
const STANDS_FOR = 0.8;
const SET_BACK = 1.5;
const SETS_BACK_AT = 3;
/** Set back this often and still there, it is in a slot between two houses that is narrower than it is: it is put back on the road. */
const GIVES_UP = 2;

/**
 * Out of a corner. The drive turns the nose along whatever the car is pressed against, one thing at a time: between two
 * things (a gate's foot and a house, two houses) each turns it back toward the other, and the car stood there for as long
 * as the pedal was down. So where it touches two at once and hardly moves, the nose is turned here instead: one turn, away
 * from both together, to the side that is freer, and to that same side until the car is moving again. If that is not
 * enough it is set back a little. Called after each step, with the way the nose pointed before it. True: nothing helps.
 */
export function makeWayOut(drive: LabDrive): (asked: DriveInput, before: number, dt: number) => boolean {
  /** Which way it is being turned (1 left, -1 right), for how long it has stood, how much further it is to be set back, which way, and how often it was. */
  let side = 0;
  let stood = 0;
  let back = 0;
  let often = 0;
  const way = { x: 0, z: 0 };
  return (asked, before, dt) => {
    if (asked.throttle < 0.5 || Math.abs(drive.speed) > STUCK_UNDER) {
      side = stood = back = often = 0;
      return false;
    }
    let touched = 0;
    let [nx, nz] = [0, 0];
    for (const post of drive.posts) {
      const [dx, dz] = [drive.x - post.x, drive.z - post.z];
      const far = Math.hypot(dx, dz);
      if (far > post.radius + BODY + TOUCHES || far < 1e-3) continue;
      touched++;
      nx += dx / far;
      nz += dz / far;
    }
    for (const block of drive.blocks) {
      const [dx, dz] = [drive.x - block.x, drive.z - block.z];
      if (Math.abs(dx) + Math.abs(dz) > (block.halfW + block.halfD + BODY) * 1.5) continue;
      const [cos, sin] = [Math.cos(block.angle), Math.sin(block.angle)];
      const [lx, lz] = [dx * cos - dz * sin, dx * sin + dz * cos];
      const ox = lx - Math.max(-block.halfW, Math.min(block.halfW, lx));
      const oz = lz - Math.max(-block.halfD, Math.min(block.halfD, lz));
      const far = Math.hypot(ox, oz);
      if (far > BODY + TOUCHES) continue;
      touched++;
      // (Its middle is in the wall: that is no way out, but it is held.)
      if (far < 1e-3) continue;
      nx += (ox * cos + oz * sin) / far;
      nz += (-ox * sin + oz * cos) / far;
    }
    const [sin, cos] = [Math.sin(drive.heading), Math.cos(drive.heading)];
    const out = Math.hypot(nx, nz);
    // (Squeezed between two that face each other there is no way out but the one it came by.)
    if (out > 0.3) (nx /= out), (nz /= out);
    else [nx, nz] = [sin, cos];
    if (touched > 1) {
      if (Math.abs(drive.speed) < 1) stood += dt;
      const left = -nx * cos + nz * sin;
      // (Dead square into the corner there is no freer side: the steering says which.)
      side ||= Math.abs(left) > 0.12 ? Math.sign(left) : -Math.sign(asked.steer) || 1;
      if (stood > STANDS_FOR) {
        stood = 0;
        if (often++ === GIVES_UP) {
          side = often = 0;
          return true;
        }
        back = SET_BACK;
      }
    }
    if (!side) return false;
    // (Once it looks well out of the corner it is only driven.)
    const facing = -nx * sin - nz * cos;
    if (touched > 1 || back > 0) drive.heading = facing > 0.8 ? before : before + side * TURNS_OUT * dt;
    if (back <= 0) return false;
    const far = Math.min(back, SETS_BACK_AT * dt);
    back -= far;
    drive.speed = 0;
    if (touched) (way.x = nx), (way.z = nz);
    drive.x += way.x * far;
    drive.z += way.z * far;
    return false;
  };
}

/** Pedals held this far down, for this many seconds, and the car no further than this from one spot, metres: it does not get away by itself. */
const PRESSED = 0.5;
const HELD_FOR = 6;
const ONE_SPOT = 3;

/**
 * The last resort, whatever it is that holds the car: one tree on a slope too steep to climb, the back of a rock, a place
 * nobody has thought of. It does not ask what is touched, only whether somebody has tried for some seconds, forward or back,
 * and has got nowhere. True: put it back on the road. Changing from one pedal to the other does not begin it anew, and a
 * while with neither down is taken off again. (The handbrake is not counted: with it the car may well turn on one spot.)
 */
export function makeLastResort(drive: LabDrive): (read: DriveInput, dt: number) => boolean {
  const spot = { x: NaN, z: NaN };
  let held = 0;
  return (read, dt) => {
    // (Written so that the first time, when there is no spot yet, is a new spot, too.)
    if (!(Math.hypot(drive.x - spot.x, drive.z - spot.z) < ONE_SPOT)) {
      held = 0;
      spot.x = drive.x;
      spot.z = drive.z;
      return false;
    }
    if (read.handbrake > 0.2) return false;
    held = Math.max(0, held + (read.throttle > PRESSED || read.brake > PRESSED ? dt : -dt));
    if (held < HELD_FOR) return false;
    held = 0;
    return true;
  };
}
