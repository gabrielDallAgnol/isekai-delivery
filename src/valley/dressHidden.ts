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
/** Each way's direction. (Both questions below are asked some hundred times in a frame: they work nothing out twice and leave nothing to be cleared away.) */
const TURN = (2 * Math.PI) / WAYS;
const COS = Float64Array.from({ length: WAYS }, (_, i) => Math.cos(i * TURN));
const SIN = Float64Array.from({ length: WAYS }, (_, i) => Math.sin(i * TURN));
/** The rows are looked at again when the eye has gone this far, metres. */
const STEP = 2;
/** So many rows are kept for a way at most. One more is not noted: then something is drawn that could have been left out. */
const ROWS = 48;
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
  /** The houses by the square their middle is in, and the walls they are taken for, worked out when the eye first comes near. */
  private lots = new Map<number, Lot[]>();
  private squares = new Map<number, Wall[]>();
  /** Along each way: how far off each row is and how steeply one looks up at its top, one after the other. */
  private along = new Float64Array(WAYS * ROWS * 2);
  /** How many of those numbers each way has. */
  private filled = new Uint16Array(WAYS);
  private x = NaN;
  private y = 0;
  private z = 0;

  /** `reach`: nothing is asked about that is further off than this. */
  constructor(private reach: number) {}
  /** Take in all the houses there are: only where they stand. */
  *take(lots: readonly Lot[]): Steps<void> {
    for (const lot of lots) {
      if (lot.kind === 'wall') continue;
      yield;
      const key = this.key((lot.x[0] + lot.x[2]) / 2, (lot.z[0] + lot.z[2]) / 2);
      (this.lots.get(key) ?? this.lots.set(key, []).get(key)!).push(lot);
    }
  }
  /** The walls of a square's houses. */
  private wallsOf(key: number): Wall[] {
    let walls = this.squares.get(key);
    if (walls) return walls;
    this.squares.set(key, (walls = []));
    const stand = (a: { x: number; z: number }, b: { x: number; z: number }, top: number) => walls!.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, top: top - SURE });
    for (const lot of this.lots.get(key) ?? []) {
      const { x, z } = lot;
      const { wall, ridge } = roofOf(lot);
      const [a, b] = [{ x: (x[0] + x[3]) / 2, z: (z[0] + z[3]) / 2 }, { x: (x[1] + x[2]) / 2, z: (z[1] + z[2]) / 2 }];
      const on = (t: number) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
      if (lot.kind !== 'row') {
        stand(a, b, wall);
        continue;
      }
      // (Where a roof slopes down at an end as well, its ridge begins further in.)
      const slope = lot.deep / 2 / lot.wide;
      const [from, to] = [hipped(lot, 0) ? slope : 0, hipped(lot, 1) ? 1 - slope : 1];
      if (from > 0) stand(a, on(from), wall);
      if (to < 1) stand(on(to), b, wall);
      stand(on(from), on(to), ridge);
    }
    return walls;
  }
  private key(x: number, z: number): number {
    return Math.floor(x / SQUARE) * 8192 + Math.floor(z / SQUARE);
  }

  /** The eye is here now. True if the answers may be others than before. */
  look(x: number, y: number, z: number): boolean {
    if (Math.abs(x - this.x) + Math.abs(y - this.y) + Math.abs(z - this.z) < STEP) return false;
    this.x = x;
    this.y = y;
    this.z = z;
    this.filled.fill(0);
    const many = Math.ceil(this.reach / SQUARE);
    const here = this.key(x, z);
    for (let a = -many; a <= many; a++) for (let b = -many; b <= many; b++) for (const wall of this.wallsOf(here + a * 8192 + b)) this.across(wall);
    return true;
  }

  /** Note a wall on every way it stands across. */
  private across(wall: Wall): void {
    const px = wall.ax - this.x;
    const pz = wall.az - this.z;
    const qx = wall.bx - this.x;
    const qz = wall.bz - this.z;
    // (The way that is square to it is the shortest, and `turn` which side of the eye it goes by.)
    const turn = px * qz - pz * qx;
    if (Math.abs(turn) < 1e-3) return;
    const from = Math.atan2(pz, px) / TURN;
    let to = Math.atan2(qz, qx) / TURN;
    if (to - from > WAYS / 2) to -= WAYS;
    else if (from - to > WAYS / 2) to += WAYS;
    const ex = qx - px;
    const ez = qz - pz;
    const last = Math.max(from, to);
    for (let i = Math.ceil(Math.min(from, to)); i <= last; i++) {
      const way = (i + WAYS) % WAYS;
      const far = turn / (COS[way] * ez - SIN[way] * ex);
      const at = this.filled[way];
      if (far <= 0.5 || far >= this.reach || at >= ROWS * 2) continue;
      this.along[way * ROWS * 2 + at] = far;
      this.along[way * ROWS * 2 + at + 1] = (wall.top - this.y) / far;
      this.filled[way] = at + 2;
    }
  }

  /** Whether houses stand before all of a box. */
  hides({ min, max }: Boxed): boolean {
    const x0 = min.x - this.x;
    const x1 = max.x - this.x;
    const z0 = min.z - this.z;
    const z1 = max.z - this.z;
    if (x0 < 0 && x1 > 0 && z0 < 0 && z1 > 0) return false;
    const high = max.y - this.y;
    // The ways that lead to it lie between those to its corners, as seen from the one to its middle.
    const middle = Math.atan2(z0 + z1, x0 + x1);
    let least = 0;
    let most = 0;
    for (let corner = 0; corner < 4; corner++) {
      let off = Math.atan2(corner & 1 ? z1 : z0, corner & 2 ? x1 : x0) - middle;
      if (off > Math.PI) off -= 2 * Math.PI;
      else if (off < -Math.PI) off += 2 * Math.PI;
      if (off < least) least = off;
      if (off > most) most = off;
    }
    const last = Math.ceil((middle + most) / TURN);
    for (let i = Math.floor((middle + least) / TURN); i <= last; i++) {
      const way = ((i % WAYS) + WAYS) % WAYS;
      const dx = COS[way];
      const dz = SIN[way];
      // How far off the box begins on this way, and where it ends.
      let near = 0.1;
      let end = Infinity;
      if (dx !== 0) {
        const a = x0 / dx;
        const b = x1 / dx;
        near = Math.max(near, Math.min(a, b));
        end = Math.max(a, b);
      }
      if (dz !== 0) {
        const a = z0 / dz;
        const b = z1 / dz;
        near = Math.max(near, Math.min(a, b));
        end = Math.min(end, Math.max(a, b));
      }
      if (near > end) continue;
      const steep = high / (high > 0 ? near : end);
      const rows = this.along;
      const from = way * ROWS * 2;
      const to = from + this.filled[way];
      let held = false;
      for (let k = from; k < to && !held; k += 2) held = rows[k] < near - SURE && rows[k + 1] > steep;
      if (!held) return false;
    }
    return true;
  }
}
