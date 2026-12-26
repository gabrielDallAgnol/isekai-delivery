import type { ValleyLand } from './valleyLand';

/**
 * Where a slide has room: the tight bends of the roads one drives for their bends. A car that slides goes wide at the
 * end of a bend, by 3 to 8 m if the driver is an ordinary one. With a fence 1.75 m from the edge and trees 8 m behind
 * it he lost there more than the slide had won, so on the outside of these bends
 *
 *   - the road itself has a worn, firm shoulder (terrainMaps.ts paints it, and nothing grows on it),
 *   - the fence stands behind that, and ends before the way out of the bend does,
 *   - no trunk and no rock stands where a car still goes that has broken the fence (woodsPlan.ts),
 *   - and stakes taller than a man stand along the fence, so that from far off one sees which way it turns.
 *
 * The roads' own lines are as they were: this says only what lies beside them. No three.js here, and everything is worked
 * out from the land alone, since the woods and the ground's pictures are made beside the page as well as on it.
 */
const ROADS = ['The shrine touge', 'The maple hairpins', 'The cloud road'];
/** A bend counts from this radius down, if it turns by more than this (radians). */
const TIGHT = 48;
const TURNS = 0.6;
/** Two halves of one hairpin have no more than this between them, metres. */
const HALVES = 40;
/** How wide the shoulder is; it has its whole width for this long before and after the bend, and is gone after so many metres more. */
export const SHOULDER = 4.2;
const WHOLE = 8;
const FADES = 20;
/** No trunk nearer to the edge than this beside the bend, and than that where the free ground ends, so many metres before and after it. */
const FREE = 17;
const FREE_END = 10;
const FREE_LONG = 56;

export interface Slide {
  /** Which road, and from where to where along it, metres. */
  road: number;
  from: number;
  to: number;
  /** The side a car goes off that is too fast: 1 is the right of whoever drives to the road's end. */
  out: 1 | -1;
}

interface Close {
  x: number;
  z: number;
  /** The way the road runs there, and the ground kept free past its edge on the outside. */
  dx: number;
  dz: number;
  free: number;
  half: number;
  out: number;
}
interface Known {
  slides: Slide[];
  /** Points along them, every 2 m, by squares of ground NET metres a side. */
  near: Map<number, Close[]>;
}
const NET = 32;
const keyOf = (x: number, z: number): number => Math.floor(x / NET) * 8192 + Math.floor(z / NET);
const known = new WeakMap<ValleyLand, Known>();

const ease = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

function find(land: ValleyLand): Known {
  const slides: Slide[] = [];
  const near: Known['near'] = new Map();
  for (const [r, road] of land.roads.entries()) {
    if (!ROADS.includes(road.name)) continue;
    // The road's middle, a point every 2 m.
    const [xs, zs]: [number[], number[]] = [[], []];
    let left = 0;
    for (let i = 0; i + 1 < road.x.length; i++) {
      const [bx, bz] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
      const long = Math.hypot(bx, bz);
      for (; left < long; left += 2) xs.push(road.x[i] + (bx * left) / long), zs.push(road.z[i] + (bz * left) / long);
      left -= long;
    }
    const n = xs.length;
    const way = (i: number) => {
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
      return Math.atan2(zs[b] - zs[a], xs[b] - xs[a]);
    };
    // How it bends over 16 m, one over the radius: more than 0 to the right.
    const bends = xs.map((_, i) => {
      const [a, b] = [Math.max(1, i - 4), Math.min(n - 2, i + 4)];
      const by = way(b) - way(a);
      return Math.atan2(Math.sin(by), Math.cos(by)) / (2 * (b - a) || 1);
    });
    const own: Slide[] = [];
    for (let i = 0; i < n; i++) {
      if (Math.abs(bends[i]) < 1 / 75) continue;
      const right = Math.sign(bends[i]);
      const from = i;
      let [turned, tightest] = [0, 0];
      for (; i < n && bends[i] * right > 1 / 90; i++) (turned += 2 * Math.abs(bends[i])), (tightest = Math.max(tightest, Math.abs(bends[i])));
      if (tightest < 1 / TIGHT || turned < TURNS) continue;
      const last = own[own.length - 1];
      if (last && last.out === -right && from * 2 - last.to < HALVES) last.to = i * 2;
      else own.push({ road: r, from: from * 2, to: i * 2, out: right > 0 ? -1 : 1 });
    }
    for (const slide of own) {
      for (let i = Math.max(1, (slide.from - FREE_LONG) / 2); i < Math.min(n - 1, (slide.to + FREE_LONG) / 2); i++) {
        const past = Math.max(0, slide.from - i * 2, i * 2 - slide.to);
        const a = way(i);
        const point = { x: xs[i], z: zs[i], dx: Math.cos(a), dz: Math.sin(a), free: FREE_END + (FREE - FREE_END) * (1 - ease((past - 8) / (FREE_LONG - 8))), half: road.width / 2, out: slide.out };
        const key = keyOf(point.x, point.z);
        (near.get(key) ?? near.set(key, []).get(key)!).push(point);
      }
    }
    slides.push(...own);
  }
  return { slides, near };
}
const of = (land: ValleyLand): Known => {
  const had = known.get(land);
  if (had) return had;
  const made = find(land);
  known.set(land, made);
  return made;
};

export const slidesOf = (land: ValleyLand): Slide[] => of(land).slides;

/** How wide the shoulder is beside a road, so many metres along it, on this side (1 its right). */
export function shoulderAt(land: ValleyLand, road: number, along: number, side: number): number {
  let most = 0;
  for (const slide of slidesOf(land)) {
    if (slide.road !== road || slide.out !== side) continue;
    most = Math.max(most, 1 - ease((Math.max(slide.from - along, along - slide.to) - WHOLE) / FADES));
  }
  return SHOULDER * most;
}

/** Whether a car that has slid too wide may still come here: nothing it could run into grows in such a place. */
export function runsOut(land: ValleyLand, x: number, z: number): boolean {
  const { near } = of(land);
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (const p of near.get(keyOf(x + a * NET, z + b * NET)) ?? []) {
        const [ox, oz] = [x - p.x, z - p.z];
        const right = oz * p.dx - ox * p.dz;
        if (right * p.out > 0 && ox * ox + oz * oz < (p.half + p.free) ** 2) return true;
      }
  return false;
}
