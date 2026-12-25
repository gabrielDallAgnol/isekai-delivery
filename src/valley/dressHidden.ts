import type { Steps } from '../steps';
import type { Lot } from './housesPlan';
import { hipped, roofOf } from './housesShape';

/**
 * What the houses hide. Behind a closed row lies the next street, near enough and in the view, and nobody sees it: more
 * than half of what stood at the doors was drawn for nothing (dress.ts asks here before it draws a piece of a street).
 *
 * Round the eye the ground is cut into WAYS, like the spokes of a wheel. Along each way it is kept which rows of houses
 * stand across it, how far off, and how steeply one has to look up to see over them. A box is hidden if on every way that
 * leads to it a row stands before it that hides its top as well. The spokes are laid out again whenever the eye has gone
 * a step, all at once: it is a few hundred houses and costs less than drawing one of them.
 *
 * A house counts as a wall along its middle, as high as its ridge there: that is the least it hides. Where two rows leave
 * a gap between them there is no wall, and one looks through it.
 */

/** How many ways there are: at a hundred metres two of them are a little over a metre apart. */
const WAYS = 512;
/** The rows are looked at again when the eye has gone this far, metres. */
const STEP = 2;
/** Houses are kept by squares this wide, metres. */
const SQUARE = 48;
/** A row has to stand this much before a thing, and over it, to hide it, metres. */
const SURE = 0.5;

interface Wall {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  top: number;
}
export interface Boxed {
  min: { x: number; y: number; z: number };
  max: { x: number; y: number; z: number };
}

export class RowsHide {
  private squares = new Map<number, Wall[]>();
  /** Along each way: how far off each row is and how steeply one looks up at its top, one after the other. */
  private along: number[][] = Array.from({ length: WAYS }, () => []);
  private x = NaN;
  private y = 0;
  private z = 0;

  /** `reach`: nothing is asked about that is further off than this. */
  constructor(private reach: number) {}
  /** Take in all the houses there are. */
  *take(lots: readonly Lot[]): Steps<void> {
    for (const lot of lots) {
      if (lot.kind === 'wall') continue;
      yield;
      const { x, z } = lot;
      const { wall, ridge } = roofOf(lot);
      const [a, b] = [{ x: (x[0] + x[3]) / 2, z: (z[0] + z[3]) / 2 }, { x: (x[1] + x[2]) / 2, z: (z[1] + z[2]) / 2 }];
      const on = (t: number) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      if (lot.kind !== 'row') {
        this.stand(a, b, wall);
        continue;
      }
      // (Where a roof slopes down at an end as well, its ridge begins further in.)
      const slope = lot.deep / 2 / lot.wide;
      const [from, to] = [hipped(lot, 0) ? slope : 0, hipped(lot, 1) ? 1 - slope : 1];
      if (from > 0) this.stand(a, on(from), wall);
      if (to < 1) this.stand(on(to), b, wall);
      this.stand(on(from), on(to), ridge);
    }
  }
  private stand(a: { x: number; z: number }, b: { x: number; z: number }, top: number): void {
    const key = this.key((a.x + b.x) / 2, (a.z + b.z) / 2);
    (this.squares.get(key) ?? this.squares.set(key, []).get(key)!).push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, top: top - SURE });
  }
  private key(x: number, z: number): number {
    return Math.floor(x / SQUARE) * 8192 + Math.floor(z / SQUARE);
  }

  /** The eye is here now. True if the answers may be others than before. */
  look(x: number, y: number, z: number): boolean {
    if (Math.abs(x - this.x) + Math.abs(y - this.y) + Math.abs(z - this.z) < STEP) return false;
    Object.assign(this, { x, y, z });
    for (const way of this.along) way.length = 0;
    const many = Math.ceil(this.reach / SQUARE);
    const here = this.key(x, z);
    for (let a = -many; a <= many; a++) for (let b = -many; b <= many; b++) for (const wall of this.squares.get(here + a * 8192 + b) ?? []) this.across(wall);
    return true;
  }

  /** Note a wall on every way it stands across. */
  private across({ ax, az, bx, bz, top }: Wall): void {
    const [px, pz, qx, qz] = [ax - this.x, az - this.z, bx - this.x, bz - this.z];
    // (The way that is square to it is the shortest, and `turn` which side of the eye it goes by.)
    const turn = px * qz - pz * qx;
    if (Math.abs(turn) < 1e-3) return;
    const from = (Math.atan2(pz, px) / (2 * Math.PI)) * WAYS;
    let to = (Math.atan2(qz, qx) / (2 * Math.PI)) * WAYS;
    if (to - from > WAYS / 2) to -= WAYS;
    else if (from - to > WAYS / 2) to += WAYS;
    const [ex, ez] = [qx - px, qz - pz];
    for (let i = Math.ceil(Math.min(from, to)); i <= Math.max(from, to); i++) {
      const angle = (i / WAYS) * 2 * Math.PI;
      const far = turn / (Math.cos(angle) * ez - Math.sin(angle) * ex);
      if (far > 0.5 && far < this.reach) this.along[(i + WAYS) % WAYS].push(far, (top - this.y) / far);
    }
  }

  /** Whether houses stand before all of a box. */
  hides({ min, max }: Boxed): boolean {
    const [x0, x1, z0, z1] = [min.x - this.x, max.x - this.x, min.z - this.z, max.z - this.z];
    if (x0 < 0 && x1 > 0 && z0 < 0 && z1 > 0) return false;
    const high = max.y - this.y;
    // The ways that lead to it lie between those to its corners, as seen from the one to its middle.
    const middle = Math.atan2(z0 + z1, x0 + x1);
    let [least, most] = [0, 0];
    for (const x of [x0, x1])
      for (const z of [z0, z1]) {
        const off = Math.atan2(z, x) - middle;
        const turned = Math.atan2(Math.sin(off), Math.cos(off));
        least = Math.min(least, turned);
        most = Math.max(most, turned);
      }
    const per = WAYS / (2 * Math.PI);
    for (let i = Math.floor((middle + least) * per); i <= Math.ceil((middle + most) * per); i++) {
      const angle = i / per;
      const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
      // How far off the box begins on this way, and where it ends.
      const [ax, bx] = dx === 0 ? [-Infinity, Infinity] : dx > 0 ? [x0 / dx, x1 / dx] : [x1 / dx, x0 / dx];
      const [az, bz] = dz === 0 ? [-Infinity, Infinity] : dz > 0 ? [z0 / dz, z1 / dz] : [z1 / dz, z0 / dz];
      const near = Math.max(ax, az, 0.1);
      const end = Math.min(bx, bz);
      if (near > end) continue;
      const steep = high / (high > 0 ? near : end);
      const rows = this.along[(((i % WAYS) + WAYS) % WAYS) | 0];
      let held = false;
      for (let k = 0; k < rows.length && !held; k += 2) held = rows[k] < near - SURE && rows[k + 1] > steep;
      if (!held) return false;
    }
    return true;
  }
}
