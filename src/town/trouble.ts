/**
 * The trouble made in the town: one count that rises with everything that is broken and cools off when nothing new
 * happens. It is the handle between whoever makes trouble and whoever answers it. The car's breakages add to it
 * (breaking.ts); the page shows it as a row of marks; the town's watch, when there is one, reads how much there is
 * and where the latest was, and adds to it itself.
 *
 * The whole of it, for whoever reads it:
 *
 *   trouble.heat      how much there is now, from 0 (calm) to `Trouble.MOST`. It cools.
 *   trouble.marks     the same as the page shows it: 0 to `Trouble.MARKS`, with a fraction for the mark that is filling.
 *   trouble.total     everything added this visit. It never cools.
 *   trouble.quiet     seconds since anything was last added.
 *   trouble.latest    the last few places, newest first: where, what it was, what it was worth, how long ago.
 *   trouble.add(worth, x, z, what)   something happened here that is worth this much.
 *   trouble.cool(dt)  once a frame, by whoever runs the frame (the lab does).
 *   trouble.calm()    forget everything.
 *
 * What a thing is worth is the caller's to say. The car's breakages run from 1 (a pot, a broom) through 2 (a barrel,
 * a crate) and 5 (a handcart) to 12 (a shop's lean-to) and 15 (a shed), and ten of worth fill one mark.
 *
 * Nothing here knows about the car, the town or the page, and nothing in it is made while it runs.
 */

/** Somewhere trouble was made. */
export interface TroubleSpot {
  x: number;
  z: number;
  /** What it added to the count. */
  worth: number;
  /** What it was, in a word: 'barrel', 'lean-to'. Whoever adds trouble names it. */
  what: string;
  /** Seconds since. */
  ago: number;
}

export class Trouble {
  /** How many marks the page shows, how much trouble fills one, and the most there can be. */
  static readonly MARKS = 5;
  static readonly A_MARK = 10;
  static readonly MOST = Trouble.MARKS * Trouble.A_MARK;
  /** It stays as it is for this long after the last of it (seconds), and then falls by this much a second. */
  static readonly STAYS = 6;
  static readonly COOLS = 1;
  /** How many places are remembered. */
  static readonly REMEMBERED = 8;

  heat = 0;
  total = 0;
  quiet = Infinity;
  /** The places remembered, newest first. The same few objects are used over and over. */
  readonly latest: TroubleSpot[] = [];
  private spare: TroubleSpot[] = [];

  /** The count as marks: 2.5 is two marks full and the third half full. */
  get marks(): number {
    return this.heat / Trouble.A_MARK;
  }

  /** Something happened at (x, z) that is worth this much. Worth nothing, it still keeps the trouble from cooling. */
  add(worth: number, x: number, z: number, what = 'trouble'): void {
    const more = Math.max(0, worth);
    this.heat = Math.min(Trouble.MOST, this.heat + more);
    this.total += more;
    this.quiet = 0;
    const spot = this.latest.length >= Trouble.REMEMBERED ? this.latest.pop()! : (this.spare.pop() ?? { x: 0, z: 0, worth: 0, what: '', ago: 0 });
    spot.x = x;
    spot.z = z;
    spot.worth = more;
    spot.what = what;
    spot.ago = 0;
    this.latest.unshift(spot);
  }

  /** Time goes by: once a frame. */
  cool(dt: number): void {
    if (dt <= 0) return;
    this.quiet += dt;
    for (const spot of this.latest) spot.ago += dt;
    if (this.heat > 0 && this.quiet > Trouble.STAYS) this.heat = Math.max(0, this.heat - Trouble.COOLS * dt);
  }

  /** Forget everything: the town is as calm as when the visit began. */
  calm(): void {
    this.heat = this.total = 0;
    this.quiet = Infinity;
    while (this.latest.length) this.spare.push(this.latest.pop()!);
  }
}

/** The one count there is. */
export const trouble = new Trouble();
