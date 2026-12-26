import type { LabDrive } from '../car/labDrive';
import type { Steps } from '../steps';
import type { ValleyLand } from './valleyLand';
import { waySteps, type WayThere } from './wayTo';

/**
 * The way on the small map. The mark on its rim says where a thing lies, straight across; but there is a river between the
 * two towns, with a bridge here and there, and a mountain with one road up. So the way by road is drawn on it as well, from
 * the car to the rim, as on the large map, and whoever leaves it for another road has it anew from there: it proposes, and
 * nobody has to keep to it.
 *
 * It is looked for while the car is being driven, so only a little of the search is done in any one frame.
 */
/** Milliseconds of a frame for the search. */
const A_WHILE = 1;
/** Further from the way than this, metres, and for so long, seconds, and he has chosen another. */
const LEFT_IT = 38;
const FOR = 0.8;
/** So near to the end of it the kite and the ring say enough. */
const THERE = 12;

export class WayLine {
  private way: WayThere | null = null;
  private to: { x: number; z: number } | null = null;
  private search: Steps<WayThere | null> | null = null;
  /** The point of the way the car has come to, and for how long it has been away from it. */
  private at = 0;
  private astray = 0;
  /** Where he was when it was last looked for: out on the sand every way is far, and is not looked for again on the spot. */
  private asked = { x: 0, z: 0 };

  constructor(private land: ValleyLand, private drive: LabDrive) {}

  /** Whether there is a way to be drawn. */
  get shows(): boolean {
    return !!this.way;
  }
  /** Where to, or nowhere. */
  set(to: { x: number; z: number } | null): void {
    if (to?.x === this.to?.x && to?.z === this.to?.z) return;
    this.to = to && { x: to.x, z: to.z };
    this.way = null;
    this.look();
  }
  private look(): void {
    this.astray = 0;
    this.asked = { x: this.drive.x, z: this.drive.z };
    this.search = this.to && waySteps(this.land, this.drive, this.to);
  }

  /** Once a frame. Whether there is another line to draw than before. */
  update(dt: number): boolean {
    const { search, drive } = this;
    if (search) {
      const until = performance.now() + A_WHILE;
      do {
        const { done, value } = search.next();
        if (!done) continue;
        this.search = null;
        this.way = value;
        this.at = 0;
        return true;
      } while (performance.now() < until);
    }
    const { way } = this;
    if (!way) return false;
    // (The nearest point from where he was on it to some way further on, or a little way back if he has turned round.)
    let least = Infinity;
    for (let i = Math.max(0, this.at - 12), to = Math.min(way.x.length, this.at + 40), best = this.at; i < to; i++) {
      const far = (way.x[i] - drive.x) ** 2 + (way.z[i] - drive.z) ** 2;
      if (far < least) (least = far), (best = i), (this.at = best);
    }
    this.astray = least > LEFT_IT ** 2 ? this.astray + dt : 0;
    if (this.astray > FOR && !this.search && Math.hypot(drive.x - this.asked.x, drive.z - this.asked.z) > LEFT_IT) this.look();
    return false;
  }

  /** Onto a canvas set to metres: from the car on, as far as `reach`. */
  trace(g: CanvasRenderingContext2D, reach: number): boolean {
    const { way, drive, to } = this;
    if (!way || !to || Math.hypot(to.x - drive.x, to.z - drive.z) < THERE) return false;
    g.beginPath();
    // (Its nearest point may lie behind the car: the line begins with the one after that.)
    const from = Math.min(this.at + 1, way.x.length - 1);
    g.moveTo(way.x[from], way.z[from]);
    for (let i = from + 1; i < way.x.length; i++) {
      g.lineTo(way.x[i], way.z[i]);
      if (Math.hypot(way.x[i] - drive.x, way.z[i] - drive.z) > reach) return true;
    }
    g.lineTo(to.x, to.z);
    return true;
  }
}
