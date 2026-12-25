import type { ValleyEye } from './part';
import type { ValleyLand } from './valleyLand';

/**
 * What the land hides. A hill between the eye and a quarter of the city hides all of it, and what cannot be seen is
 * not drawn: a graphics chip is spared some thirty things and sixty thousand triangles at the far ends of the valley.
 *
 * Whatever is far off and large (a block of houses, a castle) says where its highest corners are. The land's height is
 * read along the line from the eye to each of them, and if every line runs into a hill the thing is hidden. Each answer
 * leans toward "seen": the eye is taken to be higher than it is and the corners too, since the answer has to do
 * until the eye is some way further on.
 */

/** Things nearer than this are never asked about, metres. */
const FROM = 600;
/** Metres between two looks at the land along a line. */
const STRIDE = 40;
/** The eye and what it looks at are taken to be higher than they are, by this much, metres. */
const EYE_UP = 2;
const TOP_UP = 2;
/** The eye has to have gone this far before anything is asked again; after a jump of more than the second, all of it is asked at once. */
const STIR = 12;
const JUMP = 60;
/** Lines followed in one frame, or a few more: a thing once begun is finished. */
const LINES = 80;

/** Something far off that may be hidden. */
export interface Far {
  hidden: boolean;
}
interface Watched extends Far {
  x: number;
  z: number;
  r: number;
  /** Its highest corners: x, y, z, x, y, z, ... */
  tops: number[];
  /** The one that was seen last time: as a rule it still is. */
  last: number;
  told: (hidden: boolean) => void;
}

export class Hidden {
  private all: Watched[] = [];
  private next = 0;
  private left = 0;
  private x = NaN;
  private y = 0;
  private z = 0;
  constructor(private land: ValleyLand) {}

  /** Watch something whose corners are these. `told` is called when it goes out of sight behind the land, and when it comes back. */
  watch(tops: number[], told: (hidden: boolean) => void): Far {
    let [x, z, r] = [0, 0, 0];
    for (let i = 0; i < tops.length; i += 3) (x += tops[i] / (tops.length / 3)), (z += tops[i + 2] / (tops.length / 3));
    for (let i = 0; i < tops.length; i += 3) r = Math.max(r, Math.hypot(tops[i] - x, tops[i + 2] - z));
    const thing = { x, z, r, tops, last: 0, hidden: false, told };
    this.all.push(thing);
    return thing;
  }
  /** The same for a box: the four corners of its top, and the middle of it. */
  static topOf(x0: number, x1: number, y: number, z0: number, z1: number): number[] {
    return [(x0 + x1) / 2, y, (z0 + z1) / 2, x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1];
  }

  /** Once a frame. */
  update(eye: ValleyEye): void {
    const gone = Math.abs(eye.x - this.x) + Math.abs(eye.y - this.y) + Math.abs(eye.z - this.z);
    if (!(gone < STIR)) {
      [this.x, this.y, this.z] = [eye.x, eye.y, eye.z];
      this.left = this.all.length;
    }
    let lines = gone < JUMP ? LINES : Infinity;
    for (; this.left > 0 && lines > 0; this.left--) {
      const thing = this.all[(this.next = (this.next + 1) % this.all.length)];
      let hidden = Math.hypot(thing.x - eye.x, thing.z - eye.z) - thing.r > FROM;
      const n = thing.tops.length;
      for (let k = 0; hidden && k < n; k += 3, lines--) {
        const i = (thing.last + k) % n;
        if (this.between(eye, thing.tops[i], thing.tops[i + 1], thing.tops[i + 2])) continue;
        thing.last = i;
        hidden = false;
      }
      if (hidden !== thing.hidden) thing.told((thing.hidden = hidden));
    }
  }

  /** Whether the land comes up over the line from the eye to a place. */
  private between(eye: ValleyEye, x: number, y: number, z: number): boolean {
    const { land } = this;
    const [dx, dy, dz] = [x - eye.x, y + TOP_UP - eye.y - EYE_UP, z - eye.z];
    const n = Math.ceil(Math.hypot(dx, dz) / STRIDE);
    for (let i = 1; i < n; i++) if (land.height(eye.x + (dx * i) / n, eye.z + (dz * i) / n) > eye.y + EYE_UP + (dy * i) / n) return true;
    return false;
  }
}
