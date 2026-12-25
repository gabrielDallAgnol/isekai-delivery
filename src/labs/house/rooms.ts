import * as THREE from 'three';
import type { DriveLimits, LabDrive } from '../../car/labDrive';
import { doorInPicture, type Door, type DoorNumbers } from './door';
import { INSIDE_ASKED, INSIDE_DOOR, type InsideView } from './insideRoom';
import { PaintedScene } from './paintedScene';
import type { Picture } from './pictures';

/**
 * Driving into the house. Two painted scenes with a door between them: the yard, with the farmhouse seen from
 * outside, and the inside, the earthen-floored room behind its big door, seen from the back of the room looking at
 * that same door. Each is a still picture; the car is the one thing that moves, but for the yard's door, which
 * slides open as the car comes up to it.
 *
 * In both, the door is in the wall the eye looks at, so both work the same way: on the eye's side of the wall the car
 * drives freely; it cannot pass the wall except at the door; past the wall it is kept to the door's width; and once
 * it is well past, the picture fades to black and the other scene fades in with the car just beyond its door, turned
 * half round (it is the same door seen from the other side), still moving the same way at the same speed.
 */
export type Room = 'yard' | 'inside';

/** The car's width (docs/car.md), and how near a post it may come. */
const CAR_WIDTH = 1.78;
const CLEAR = 0.05;
/**
 * A car that comes to the door a little out of line is not sent away: within this much of fitting, it waits at the
 * wall and is slid across (so many metres a second) until it does.
 */
const NEARLY = 0.35;
const SLIDE = 1.5;
/** How deep in the wall an end of the car can be found in one step of the drive (it moves 17 cm at its fastest). */
const SKIN = 0.3;
/** How far past a post an end can have drifted in one step while it is in the door. */
const RUBS = 0.04;
/** Past the wall this far, measured at the car's middle, it has gone through: or sooner, once its whole length is past. */
const WELL_PAST = 2.5;
/** How far beyond the other scene's door the car's leading end is put. */
const BEYOND = 0.3;
/** Seconds to black, and seconds back. */
const FADE = 0.2;
/**
 * The yard's door slides open when the car is this near its foot (metres, and half a metre more for each metre a
 * second the car is doing, so a fast car finds it open), shut again once the car is this much further off, and takes
 * this long over either.
 */
const OPENS_AT = 4.2;
const SHUTS_BEYOND = 1.5;
const SLIDING = 0.5;

/** The two places the car is held by: the middles of its front and back, each a wheel's track from the sides. */
function ends(length: number, drive: LabDrive): [{ x: number; z: number }, { x: number; z: number }] {
  const reach = Math.max(0.2, length / 2 - CAR_WIDTH / 2);
  const fx = -Math.sin(drive.heading);
  const fz = -Math.cos(drive.heading);
  return [
    { x: drive.x + fx * reach, z: drive.z + fz * reach },
    { x: drive.x - fx * reach, z: drive.z - fz * reach },
  ];
}

/** How far to each side of the door's middle the car's own middle line may be, once in the door. */
export function between(door: Door): [number, number] {
  const lo = door.left + CAR_WIDTH / 2 + CLEAR;
  const hi = door.right - CAR_WIDTH / 2 - CLEAR;
  // (A door narrower than the car: the car goes down its middle, and the unseen wall hides what would not fit.)
  return lo <= hi ? [lo, hi] : [(door.left + door.right) / 2, (door.left + door.right) / 2];
}

/**
 * Keep the car out of the wall and in the door. Called after each small step of the drive.
 *
 * The car is held at two round ends, front and back, each as wide as the car. An end that is past the wall's plane
 * must be between the door's posts. Coming to the wall beside the door, it is stopped there. Coming to it nearly in
 * line, it waits at the wall and is slid across until it fits. Deep in the door it can only rub along a post, which
 * turns the car straight.
 */
export function holdToDoor(door: Door, length: number, drive: LabDrive, dt: number): void {
  const r = CAR_WIDTH / 2;
  const [lo, hi] = between(door);
  const at = ends(length, drive);
  const deeper = -Math.cos(drive.heading) * drive.speed < 0;
  let back = 0;
  let moved = false;
  for (const end of at) {
    const depth = door.z - (end.z - r);
    if (depth <= 0) continue;
    const over = end.x - Math.min(hi, Math.max(lo, end.x));
    if (over === 0) continue;
    moved = true;
    // In the door (or leaving it along a post): only a post can be touched, and it is rubbed along.
    if (depth > SKIN || Math.abs(over) <= RUBS) end.x -= over;
    // Beside the door: the wall.
    else if (Math.abs(over) > NEARLY) back = Math.max(back, depth);
    // Nearly in line: it waits at the wall, and while it pushes on it is slid across.
    else {
      const slid = deeper ? Math.sign(over) * Math.min(Math.abs(over), SLIDE * dt) : 0;
      end.x -= slid;
      if (Math.abs(over - slid) > 1e-4) back = Math.max(back, depth);
    }
  }
  if (!moved) return;
  if (back > 0) {
    for (const end of at) end.z += back;
    drive.speed *= Math.max(0, 1 - dt * 6);
  }
  // The car is where its two ends are.
  const turned = Math.atan2(-(at[0].x - at[1].x), -(at[0].z - at[1].z)) - drive.heading;
  drive.heading += Math.atan2(Math.sin(turned), Math.cos(turned));
  drive.x = (at[0].x + at[1].x) / 2;
  drive.z = (at[0].z + at[1].z) / 2;
}

export class Rooms {
  readonly inside: PaintedScene;
  room: Room = 'yard';
  /** The stand-in for the inside, once made: its picture, for the lab's panel. */
  standIn: InsideView | null = null;
  private fading: 'out' | 'in' | null = null;
  private faded = 0;
  /** The yard's door: whether it is wanted open, and how far along its slide it is (0 shut, 1 open). */
  private opening = false;
  private slide = 0;
  private insidePicture: Picture | undefined;
  private insideDoor: DoorNumbers | null = null;
  private insideWears: HTMLCanvasElement | null = null;
  /** The inside is wanted (the painted scene has been opened), and what it shows is out of date. */
  private wanted = false;
  private stale = true;

  /**
   * @param yard the painted scene the lab already has: the farmhouse from outside
   * @param car what is driven: moved from scene to scene with the driver
   * @param makeStandIn draws the inside in code, for as long as no picture of it has been drawn; it is given the
   *   house's side wall as the owner drew it, if he has, to wear on a wall of the room
   */
  constructor(
    readonly yard: PaintedScene,
    private car: { group: THREE.Object3D; length: number },
    shadowSize: number,
    private makeStandIn: (wears: HTMLCanvasElement | null) => InsideView
  ) {
    this.inside = new PaintedScene(shadowSize, true);
    this.inside.setFit(INSIDE_ASKED);
  }

  /** The scene being shown. */
  get shown(): PaintedScene {
    return this.room === 'yard' ? this.yard : this.inside;
  }
  private get other(): PaintedScene {
    return this.room === 'yard' ? this.inside : this.yard;
  }

  /**
   * The inside's picture and where its door is. With no picture, a stand-in made in code is shown: unlike the lab's
   * other stand-ins it is shown whether or not they are asked for, because without it there is nowhere to arrive.
   * A drawn picture whose door has not been measured starts with its door where the prompt puts it.
   * (`wears` is for the stand-in: the drawn side wall of the house, or null.)
   */
  setInside(picture: Picture | undefined, door: DoorNumbers | null, wears: HTMLCanvasElement | null): void {
    const same = picture === this.insidePicture && door === this.insideDoor && (picture || wears === this.insideWears);
    this.insidePicture = picture;
    this.insideDoor = door;
    this.insideWears = wears;
    if (same) return;
    this.stale = true;
    if (this.wanted) this.ready();
  }

  private ready(): void {
    if (!this.stale) return;
    this.stale = false;
    if (this.insidePicture) {
      this.inside.setPicture(this.insidePicture, this.insideDoor ?? doorInPicture(INSIDE_DOOR, INSIDE_ASKED, 16 / 9));
      return;
    }
    this.standIn = this.makeStandIn(this.insideWears);
    this.inside.setPicture(this.standIn.picture, this.standIn.door);
  }

  /** Put the driver in a room, the fade forgotten. (Where in it the car stands is the caller's to say.) */
  enter(room: Room): void {
    this.wanted = true;
    this.ready();
    this.fading = null;
    this.faded = 0;
    this.yard.veil = this.inside.veil = 0;
    this.room = room;
    this.shown.scene.add(this.car.group);
    this.opening = false;
    this.yard.doorOpen = this.slide = 0;
  }

  /** Where a car put straight into the inside stands: on the floor in the middle of the room, as if it had just driven in. */
  get parked(): { x: number; z: number; heading: number } {
    const door = this.inside.door;
    const limits = this.insideLimits();
    return { x: door ? (door.left + door.right) / 2 : 0, z: Math.max(limits.maxZ - 0.6, door ? door.z + this.car.length / 2 + 0.6 : -8), heading: Math.PI };
  }

  /** The floor of the inside that the car may stand on: in front of the door, no nearer the eye than the page shows. */
  insideLimits(): DriveLimits {
    const inside = this.inside;
    const door = inside.door;
    const middle = door ? (door.left + door.right) / 2 : 0;
    const wall = door ? door.z : -11;
    // The page's bottom edge meets the floor this far from the eye's foot; the car's nose stays a little beyond it.
    const below = THREE.MathUtils.degToRad(inside.fit.pitch + inside.camera.fov / 2);
    let nearest = (below > 0.02 ? inside.fit.height / Math.tan(below) : 3) + 0.3;
    // And on a tall, narrow page (a phone held upright) no nearer than where the page is wide enough for the car.
    const widens = inside.halfWidthAt(1) - inside.halfWidthAt(0);
    if (widens > 1e-4) nearest = Math.max(nearest, (CAR_WIDTH * 0.7 - inside.halfWidthAt(0)) / widens);
    const maxZ = Math.max(wall + 1, -(nearest + this.car.length / 2));
    return { minX: middle - 1.2, maxX: middle + 1.2, minZ: wall - 30, maxZ };
  }

  /** Keep the car out of the wall and in the door. Called after each small step of the drive. */
  hold(drive: LabDrive, dt: number): void {
    if (this.shown.door) holdToDoor(this.shown.door, this.car.length, drive, dt);
  }

  /** Has the car gone through the door: well past the wall, and still going deeper? */
  private gone(drive: LabDrive, door: Door): boolean {
    const along = -Math.cos(drive.heading);
    if (along * drive.speed > -0.05) return false;
    return door.z - drive.z >= Math.min(WELL_PAST, (this.car.length / 2) * Math.abs(along) + 0.15);
  }

  /**
   * Once a frame: fade out when the car has gone through the door, change scene in the dark, fade in. True on the
   * frame the scene changes, for the lab to set the new room's limits.
   */
  step(drive: LabDrive, dt: number): boolean {
    this.slideDoor(drive, dt);
    if (this.fading === 'out') {
      // (A door can be taken away in the middle of a fade, with its picture: then there is nowhere to go.)
      if (!this.shown.door || !this.other.door) {
        this.fading = 'in';
        return false;
      }
      this.faded = Math.min(1, this.faded + dt / FADE);
      this.shown.veil = this.faded;
      if (this.faded < 1) return false;
      this.cross(drive);
      this.fading = 'in';
      return true;
    }
    if (this.fading === 'in') {
      this.faded = Math.max(0, this.faded - dt / FADE);
      this.shown.veil = this.faded;
      if (this.faded <= 0) this.fading = null;
      return false;
    }
    const door = this.shown.door;
    if (door && this.other.door && this.gone(drive, door)) {
      this.fading = 'out';
      this.faded = 0;
    }
    return false;
  }

  /** The yard's door opens for a car that comes near it and shuts when the car has gone. */
  private slideDoor(drive: LabDrive, dt: number): void {
    const door = this.yard.door;
    if (!door) return;
    if (this.room === 'yard') {
      const away = Math.hypot(drive.x - (door.left + door.right) / 2, drive.z - door.z);
      const near = OPENS_AT + Math.abs(drive.speed) * 0.5;
      if (away < near || drive.z < door.z) this.opening = true;
      else if (away > near + SHUTS_BEYOND) this.opening = false;
    }
    this.slide = Math.min(1, Math.max(0, this.slide + (this.opening ? dt : -dt) / SLIDING));
    // (Eased at both ends: a heavy door starts and stops slowly.)
    this.yard.doorOpen = this.slide * this.slide * (3 - 2 * this.slide);
  }

  /** Take the car through to the other scene: the same door from its other side, so everything is turned half round. */
  private cross(drive: LabDrive): void {
    const from = this.shown.door!;
    const to = this.other.door!;
    const { speed, steer } = drive;
    const aside = drive.x - (from.left + from.right) / 2;
    const heading = drive.heading + Math.PI;
    this.shown.veil = 0;
    this.room = this.room === 'yard' ? 'inside' : 'yard';
    const [lo, hi] = between(to);
    const x = Math.min(hi, Math.max(lo, (to.left + to.right) / 2 - aside));
    drive.place(x, to.z - ((this.car.length / 2) * Math.abs(Math.cos(heading)) + BEYOND), heading);
    drive.speed = speed;
    drive.steer = steer;
    this.shown.veil = 1;
    this.shown.scene.add(this.car.group);
    // (The door it comes back out of is standing open; the one it went in at shuts behind it, unseen.)
    this.opening = this.room === 'yard';
    this.slide = this.opening ? 1 : 0;
    this.yard.doorOpen = this.slide;
  }
}
