import type * as THREE from 'three';
import type { Block, Post } from '../car/labDrive';
import type { Load } from '../town/breaking';
import type { Pace } from './pace';
import type { ValleyLand } from './valleyLand';

/**
 * What the valley is put together from. Each kind of thing (the ground, the water, the woods, the houses, the
 * landmarks) is a part in its own file, made once from the land and then asked, once a frame, to have ready what can be
 * seen from where the eye is and to let go of the rest. A part never knows of another.
 *
 * THE RULE FOR EVERY PART: nothing is built that cannot be seen. Not the back of a row of houses, not the wall two
 * houses share, not the underside of a roof, not a tree's branches a street away. What is far off is made again with
 * less in it, and the change is hidden by distance.
 */

/** Where the eye is and what it can see, this frame. */
export interface ValleyEye {
  x: number;
  y: number;
  z: number;
  /** The way it looks along the ground, one long. */
  dx: number;
  dz: number;
  camera: THREE.PerspectiveCamera;
  /** Whether a row of houses near the eye stands before all of a box. Not there before the houses' own things are, which know it. */
  hides?: (box: THREE.Box3) => boolean;
  /** The middle of the ground that has the sun's shadows, and how far they reach from it to every side as the sun sees it, metres (look/daylight.ts). */
  shades?: { x: number; y: number; z: number; reach: number };
  /** Metres a second the car is going, for looking further ahead when it goes fast. */
  speed: number;
  /**
   * Leave out for now what is well behind: the car stands in the gate, the door waits for this, and nobody can have turned
   * round before it has been made on the way (`isBehind`).
   */
  frontOnly?: boolean;
  /**
   * The car has been set down again a few steps from where it was. What stands round it is there already: only what is
   * picked by the way one looks has to be picked at once, and what lies ahead goes on being made a little at a time.
   */
  fewSteps?: boolean;
}
/** So far off, metres, a thing may be missing behind the eye while only the front is asked for. The car's own length, its shadow and its way round in the street lie well within. */
const BEHIND = 70;
/** Whether something this far off, and this way from the eye, can wait until the car is on its way. */
export const isBehind = (eye: ValleyEye, dx: number, dz: number, far = Math.hypot(dx, dz)): boolean =>
  !!eye.frontOnly && far > BEHIND && dx * eye.dx + dz * eye.dz < -0.2 * Math.hypot(dx, dz);

export interface ValleyAsks {
  land: ValleyLand;
  /** Where the page's files are. */
  base: string;
  /** A phone's settings. */
  light: boolean;
  /** Where a part says what the car can run into. */
  obstacles: Obstacles;
  /** Asked between two pieces of work: the valley may be being made behind a page that has to stay smooth (pace.ts). */
  pace: Pace;
}

export interface ValleyPart {
  name: string;
  object: THREE.Object3D;
  /**
   * Once a frame, before it is drawn. Building is done here, a little at a time: no more than about `spare`
   * milliseconds of it in one call (Infinity: finish everything now, as at the start or after a jump). True while
   * something that should be there is not yet.
   */
  update(eye: ValleyEye, dt: number, spare: number): boolean;
  /** What a run file or the readout may want to know. */
  counts?(): Record<string, number>;
  /** Put up again whatever the car has broken. */
  mend?(): void;
}

export type MakePart = (asks: ValleyAsks) => ValleyPart | Promise<ValleyPart>;

/** Everything in the valley a car can run into, by the square of ground it is near: only a few are ever looked at. */
export class Obstacles {
  private static readonly BOX = 32;
  private posts = new Map<number, Post[]>();
  private blocks = new Map<number, Block[]>();
  private at = NaN;
  readonly nearPosts: Post[] = [];
  readonly nearBlocks: Block[] = [];

  /** What breaks when the car goes into it and never stops it, a square of ground at a time (the fences: woods.ts); and whoever sees to it that things break, once there is a car (dress.ts). */
  private frail = new Set<Load>();
  private breaks: { take(load: Load): void; drop(load: Load): void } | null = null;
  light(load: Load): void {
    this.frail.add(load);
    this.breaks?.take(load);
  }
  clearLight(load: Load): void {
    this.frail.delete(load);
    this.breaks?.drop(load);
  }
  brokenBy(breaks: { take(load: Load): void; drop(load: Load): void }): void {
    this.breaks = breaks;
    for (const load of this.frail) breaks.take(load);
  }

  private static key(x: number, z: number): number {
    return Math.floor(x / Obstacles.BOX) * 8192 + Math.floor(z / Obstacles.BOX);
  }
  post(post: Post): void {
    const key = Obstacles.key(post.x, post.z);
    (this.posts.get(key) ?? this.posts.set(key, []).get(key)!).push(post);
    this.at = NaN;
  }
  /** A box: (x, z) its middle, half its width and depth, and how it is turned. One longer than a square is put in every square it touches. */
  block(block: Block): void {
    const reach = Math.hypot(block.halfW, block.halfD);
    const B = Obstacles.BOX;
    for (let gx = Math.floor((block.x - reach) / B); gx <= Math.floor((block.x + reach) / B); gx++)
      for (let gz = Math.floor((block.z - reach) / B); gz <= Math.floor((block.z + reach) / B); gz++) {
        const key = gx * 8192 + gz;
        (this.blocks.get(key) ?? this.blocks.set(key, []).get(key)!).push(block);
      }
    this.at = NaN;
  }
  /** Take away the posts of a square of ground (32 m a side), when what stood there is let go. */
  clearPosts(posts: Post[]): void {
    for (const post of posts) {
      const those = this.posts.get(Obstacles.key(post.x, post.z));
      const i = those?.indexOf(post) ?? -1;
      if (i >= 0) those!.splice(i, 1);
    }
    this.at = NaN;
  }
  /** The same for boxes. */
  clearBlocks(blocks: Block[]): void {
    const B = Obstacles.BOX;
    for (const block of blocks) {
      const reach = Math.hypot(block.halfW, block.halfD);
      for (let gx = Math.floor((block.x - reach) / B); gx <= Math.floor((block.x + reach) / B); gx++)
        for (let gz = Math.floor((block.z - reach) / B); gz <= Math.floor((block.z + reach) / B); gz++) {
          const those = this.blocks.get(gx * 8192 + gz);
          const i = those?.indexOf(block) ?? -1;
          if (i >= 0) those!.splice(i, 1);
        }
    }
    this.at = NaN;
  }
  /** Bring `nearPosts` and `nearBlocks` up to date for a car here. Costs nothing while it stays in one square. */
  gather(x: number, z: number): void {
    const key = Obstacles.key(x, z);
    if (key === this.at) return;
    this.at = key;
    this.nearPosts.length = this.nearBlocks.length = 0;
    const seen = new Set<Block>();
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        for (const post of this.posts.get(key + a * 8192 + b) ?? []) this.nearPosts.push(post);
        for (const block of this.blocks.get(key + a * 8192 + b) ?? []) if (!seen.has(block)) seen.add(block), this.nearBlocks.push(block);
      }
  }
}
