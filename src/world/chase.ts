import * as THREE from 'three';
import type { Block, LabDrive } from '../car/labDrive';

/** What the camera has to know of the world it is in. */
export interface ChaseWorld {
  drive: LabDrive;
  scene: THREE.Scene;
  land: { height(x: number, z: number): number };
  /** What stands near the car: the camera does not go into those that are taller than it. */
  walls?: readonly Block[];
}

/** The camera keeps this far out of a wall, metres, clear of the eaves; nearer only where the car itself is nearer. */
const CLEAR = 1.3;

/**
 * The camera that follows the car: behind it and a little above, swinging round to where the car is going more than
 * to where its nose points, so that a slide is seen from the side. The faster the car goes the wider it sees, the
 * lower it sits and the more it trembles, and it is pressed back when the car pulls and carried forward when it
 * brakes: that, more than the number on the dial, is what fast looks like. It can also stand high over the car and look
 * down the street, or be put anywhere at all by a run file.
 */
export class Chase {
  readonly camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.3, 7000);
  /** The heading the camera stands behind, which lags the car's own. */
  behind = 0;
  /** High over the car, looking down the street: the town as a map that is also a picture. */
  above = false;
  /** Look from [x, y, z] at [x, y, z] (six numbers), or null to follow the car. */
  view: number[] | null = null;
  /** Something worth looking at while the car stands: the camera turns to it, and back when this is null again. */
  glance: { x: number; y: number; z: number } | null = null;
  /** Where in the picture it is looked at, from the middle to the right and up, in halves of the page: a paper stands in the middle. */
  beside = { right: 0, up: 0 };
  private glancing = 0;
  private toward = new THREE.Vector3();
  /** How fast the car is going, 0 to 1 of what it can do and past 1 on nitro, eased; how hard it is pulling, eased; and the time, for the tremble. */
  private pace = 0;
  private pull = 0;
  private clock = 0;
  /** Where the car was a frame ago. */
  private was = { x: 0, z: 0 };
  /** Whoever has asked their machine for less motion gets none that is only for show. */
  private still = matchMedia('(prefers-reduced-motion: reduce)');
  private spot = new THREE.Vector3();
  private ahead = new THREE.Vector3();

  constructor(private world: ChaseWorld) {
    const { drive } = world;
    this.snap(drive.x, drive.z, drive.heading, 7);
  }

  /** Stand behind the car at once, with no swing. */
  snap(x: number, z: number, heading: number, back = 6.4): void {
    this.behind = heading;
    this.pace = this.pull = this.glancing = 0;
    this.was.x = x;
    this.was.z = z;
    this.camera.position.set(x + Math.sin(heading) * back, 2.35 + this.world.land.height(x, z), z + Math.cos(heading) * back);
  }

  /** The window's shape, when it changes. */
  shape(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(dt: number): void {
    const { camera, world, spot, ahead } = this;
    const { drive, land } = world;
    const high = drive.y;
    // (A car that has been put somewhere else is stood behind at once: the camera does not fly there.)
    if (!this.view && Math.hypot(camera.position.x - drive.x, camera.position.z - drive.z) > 90) this.snap(drive.x, drive.z, drive.heading);
    const lag = 1 - Math.exp(-dt * 3.2);
    let turn = drive.follow - this.behind;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.behind += turn * lag;
    // (On an upright phone the view is narrow: the camera stands further back and a little higher.)
    const tall = Math.min(1.9, Math.max(1, 1 / camera.aspect)) ** 0.85;
    // What the car is doing, eased: a camera that jumps with the pedal is a camera nobody can look through.
    const going = drive.going / drive.top;
    this.pace += (Math.min(1.25, going) + (drive.burning ? 0.22 : 0) - this.pace) * Math.min(1, dt * 3);
    this.pull += (THREE.MathUtils.clamp(drive.lean.fore, -1.2, 1) - this.pull) * Math.min(1, dt * 4);
    this.clock = (this.clock + dt) % 1000;
    const fast = Math.min(1, this.pace);
    const back = (6.2 - 0.7 * fast + (this.pull > 0 ? 0.9 : 0.6) * this.pull) * tall;
    // It goes with the car for most of the way the car went, and makes up the rest: left to catch up by itself it
    // falls further behind the faster the car goes (four metres at 40 m/s), which is the look of slowing down.
    const [mx, mz] = [drive.x - this.was.x, drive.z - this.was.z];
    this.was.x = drive.x;
    this.was.z = drive.z;
    if (!this.view && !this.above && Math.hypot(mx, mz) < 5) {
      camera.position.x += mx * 0.8;
      camera.position.z += mz * 0.8;
    }
    if (this.view) {
      const v = this.view;
      camera.position.set(v[0], v[1], v[2]);
      camera.lookAt(v[3], v[4], v[5]);
    } else if (this.above) {
      spot.set(drive.x + Math.sin(this.behind) * 46, high + 58, drive.z + Math.cos(this.behind) * 46);
      camera.position.lerp(spot, 1 - Math.exp(-dt * 5));
      ahead.set(drive.x - Math.sin(this.behind) * 14, high, drive.z - Math.cos(this.behind) * 14);
      camera.lookAt(ahead);
    } else {
      spot.set(drive.x + Math.sin(this.behind) * back, (2.3 - 0.45 * fast) * (1 + 0.3 * (tall - 1)), drive.z + Math.cos(this.behind) * back);
      // (Over the land: as high above its own ground as it would be on the flat, and never under a rise behind the car.)
      spot.y += Math.max(high, land.height(spot.x, spot.z) - 1.2);
      spot.y += 0.9 * this.glancing;
      camera.position.lerp(spot, 1 - Math.exp(-dt * 9));
      this.keepOut();
      const look = 3.2 + 4.5 * fast;
      ahead.set(drive.x - Math.sin(drive.heading + drive.slip) * look, 1.05 + 0.15 * fast, drive.z - Math.cos(drive.heading + drive.slip) * look);
      ahead.y += land.height(ahead.x, ahead.z);
      const tremble = this.still.matches ? 0 : 0.035 * THREE.MathUtils.smoothstep(this.pace, 0.72, 1.2);
      if (tremble > 0) {
        ahead.x += tremble * Math.sin(this.clock * 53);
        ahead.y += tremble * (Math.sin(this.clock * 67 + 1) + 0.5 * Math.sin(this.clock * 31));
        ahead.z += tremble * Math.sin(this.clock * 59 + 2);
      }
      this.glancing += ((this.glance ? 1 : 0) - this.glancing) * (1 - Math.exp(-dt * (this.glance ? 1.6 : 5)));
      if (this.glance) this.toward.copy(this.glance as THREE.Vector3).sub(camera.position).setLength(look);
      if (this.glancing > 0.002) ahead.lerp(spot.copy(camera.position).add(this.toward), this.glancing);
      camera.lookAt(ahead);
      if (this.glancing > 0.002 && (this.beside.right || this.beside.up)) {
        const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        camera.rotateY(Math.atan(half * camera.aspect * this.beside.right) * this.glancing);
        camera.rotateX(-Math.atan(half * this.beside.up) * this.glancing);
      }
    }
    // (From above the haze is pushed back, or it would hide the far half of the town.)
    (world.scene.fog as THREE.Fog).near = this.above || this.view ? 200 : 70;
    const wide = this.above ? 46 : 54 + 22 * Math.min(1.25, this.pace) ** 1.4;
    if (Math.abs(camera.fov - wide) > 0.05) {
      camera.fov += (wide - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }

  /** Out of the houses: where a wall stands between the car and the camera, the camera comes up to it, and higher over the car the nearer it is. */
  private keepOut(): void {
    const { camera, world } = this;
    if (!world.walls?.length) return;
    const { x, z } = world.drive;
    const [dx, dz] = [camera.position.x - x, camera.position.z - z];
    let free = 1;
    for (const wall of world.walls) {
      if (!wall.tall) continue;
      const [cos, sin] = [Math.cos(wall.angle), Math.sin(wall.angle)];
      const [ax, az] = [x - wall.x, z - wall.z];
      // The line from the car to the camera, in the wall's own frame.
      const [px, pz] = [ax * cos - az * sin, ax * sin + az * cos];
      const [wx, wz] = [dx * cos - dz * sin, dx * sin + dz * cos];
      const clear = Math.min(CLEAR, Math.max(Math.abs(px) - wall.halfW, Math.abs(pz) - wall.halfD) - 0.05);
      let [from, to] = [0, free];
      for (const [p, w, half] of [[px, wx, wall.halfW + clear], [pz, wz, wall.halfD + clear]]) {
        if (Math.abs(w) < 1e-6) {
          if (Math.abs(p) > half) to = -1;
          continue;
        }
        from = Math.max(from, Math.min((-half - p) / w, (half - p) / w));
        to = Math.min(to, Math.max((-half - p) / w, (half - p) / w));
      }
      if (from < to) free = from;
    }
    if (free === 1) return;
    const lost = (1 - free) * Math.hypot(dx, dz);
    camera.position.x = x + dx * free;
    camera.position.z = z + dz * free;
    camera.position.y += 0.3 * lost;
  }
}
