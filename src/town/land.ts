import * as THREE from 'three';
import type { RoadPoint } from '../look/ground';

/**
 * The land's shape: flat where the town stands, rolling hills round it, a ridge to the south that the highway
 * climbs in bends, and every road cut level into whatever it crosses.
 *
 * The land is a grid of heights. The picture of the ground is made from that grid, and the car asks the same grid how
 * high the ground is, corner for corner and triangle for triangle, so a wheel is never above or below what is drawn.
 */

export interface LandPlan {
  /** The middle of the land and the length of its side, metres: the same as the ground's painted sheet. */
  x: number;
  z: number;
  size: number;
  /** How many squares the grid has along a side. */
  cells: number;
  /** The ground that is kept flat: the town and its fields. (Not used when `wild` is given.) */
  flat: { x0: number; x1: number; z0: number; z1: number };
  /**
   * The land as it lies before any road is cut, if it is a real place read from a file: left out, the land is the
   * made-up valley (flat in the middle, hills round it, a ridge to the south).
   */
  wild?: (x: number, z: number) => number;
  /** Roads. Each is cut level across its width, and follows the land's own rise and fall, smoothed, along its length. */
  roads: Array<{ points: RoadPoint[]; width: number }>;
  seed?: number;
}

const smooth = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** A road as a line of close points, each with how far along it is and how high the road is there. */
interface Line {
  x: Float32Array;
  z: Float32Array;
  h: Float32Array;
  half: number;
  /** The box round it, for passing over it quickly. */
  box: [number, number, number, number];
}

export class Land {
  readonly size: number;
  readonly cells: number;
  private x0: number;
  private z0: number;
  private step: number;
  private heights: Float32Array;

  constructor(readonly plan: LandPlan) {
    this.size = plan.size;
    this.cells = plan.cells;
    this.x0 = plan.x - plan.size / 2;
    this.z0 = plan.z - plan.size / 2;
    this.step = plan.size / plan.cells;
    const seed = plan.seed ?? 77;
    const hash = (ix: number, iz: number) => {
      let h = (Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ seed) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const noise = (x: number, z: number) => {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = x - ix;
      const fz = z - iz;
      const sx = fx * fx * (3 - 2 * fx);
      const sz = fz * fz * (3 - 2 * fz);
      const a = hash(ix, iz) + (hash(ix + 1, iz) - hash(ix, iz)) * sx;
      const b = hash(ix, iz + 1) + (hash(ix + 1, iz + 1) - hash(ix, iz + 1)) * sx;
      return a + (b - a) * sz;
    };
    const { flat } = plan;
    const half = plan.size / 2;
    /** The land as it lies before any road is cut. */
    const madeUp = (x: number, z: number) => {
      // Flat in the town, rising over a hundred metres into the hills.
      const out = Math.hypot(Math.max(flat.x0 - x, 0, x - flat.x1), Math.max(flat.z0 - z, 0, z - flat.z1));
      const open = smooth(8, 120, out);
      // (The painted sheet fades out at its rim, into plain flat ground: the hills come down to meet it.)
      const rim = 1 - smooth(0.74, 0.9, Math.hypot(x - plan.x, z - plan.z) / half);
      const rolling = noise(x / 130 + 3.1, z / 130 + 7.7) + 0.45 * noise(x / 58 + 11.3, z / 58 + 2.9) + 0.16 * noise(x / 23, z / 23);
      const hills = 15 * Math.max(0, rolling - 0.55) + 3.2 * noise(x / 40 + 5, z / 40 + 1);
      // The ridge to the south, which the highway has to climb.
      const ridge = 30 * smooth(flat.z1 + 20, flat.z1 + 250, z) * (0.72 + 0.4 * noise(x / 150 + 20, z / 150 + 4));
      return (hills + ridge) * open * rim;
    };
    const wild = plan.wild ?? madeUp;

    // The roads: close points along each, the wild land's height at each, smoothed along the road.
    const lines: Line[] = [];
    for (const road of plan.roads) {
      const xs: number[] = [];
      const zs: number[] = [];
      for (let i = 0; i + 1 < road.points.length; i++) {
        const [a, b] = [road.points[i], road.points[i + 1]];
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3));
        for (let k = i === 0 ? 0 : 1; k <= steps; k++) {
          xs.push(a.x + ((b.x - a.x) * k) / steps);
          zs.push(a.z + ((b.z - a.z) * k) / steps);
        }
      }
      const raw = xs.map((x, i) => wild(x, zs[i]));
      // (Smoothed over about forty metres either way, three times: a road has no sharp crest or dip.)
      let h = raw;
      for (let pass = 0; pass < 3; pass++) {
        const next = h.slice();
        for (let i = 0; i < h.length; i++) {
          let sum = 0;
          let n = 0;
          for (let k = Math.max(0, i - 7); k <= Math.min(h.length - 1, i + 7); k++) {
            sum += h[k];
            n++;
          }
          next[i] = sum / n;
        }
        h = next;
      }
      const reach = road.width / 2 + 26;
      lines.push({ x: Float32Array.from(xs), z: Float32Array.from(zs), h: Float32Array.from(h), half: road.width / 2, box: [Math.min(...xs) - reach, Math.max(...xs) + reach, Math.min(...zs) - reach, Math.max(...zs) + reach] });
    }
    const shaped = (x: number, z: number) => {
      let h = wild(x, z);
      for (const line of lines) {
        if (x < line.box[0] || x > line.box[1] || z < line.box[2] || z > line.box[3]) continue;
        // The nearest place on the road, and the road's height there.
        let best = Infinity;
        let at = 0;
        for (let i = 0; i + 1 < line.x.length; i++) {
          const ax = line.x[i];
          const az = line.z[i];
          const bx = line.x[i + 1] - ax;
          const bz = line.z[i + 1] - az;
          const t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
          const d = Math.hypot(x - ax - bx * t, z - az - bz * t);
          if (d < best) {
            best = d;
            at = line.h[i] + (line.h[i + 1] - line.h[i]) * t;
          }
        }
        // Level across the road and a little past its edge, then banks that meet the land within twenty metres.
        const cut = 1 - smooth(line.half + 2.5, line.half + 22, best);
        h += (at - h) * cut;
      }
      return h;
    };
    const n = plan.cells + 1;
    this.heights = new Float32Array(n * n);
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) this.heights[iz * n + ix] = shaped(this.x0 + ix * this.step, this.z0 + iz * this.step);
  }

  /** How high the ground is: read off the same triangles that are drawn. */
  height = (x: number, z: number): number => {
    const n = this.cells + 1;
    const gx = Math.min(this.cells - 1e-4, Math.max(0, (x - this.x0) / this.step));
    const gz = Math.min(this.cells - 1e-4, Math.max(0, (z - this.z0) / this.step));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const u = gx - ix;
    const v = gz - iz;
    const a = this.heights[iz * n + ix];
    const b = this.heights[iz * n + ix + 1];
    const c = this.heights[(iz + 1) * n + ix];
    const d = this.heights[(iz + 1) * n + ix + 1];
    // (Each square is two triangles, split from its +x corner to its +z corner.)
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };

  /** The ground's own shape, to wear the painted sheet: corners where they stand in the world. */
  geometry(): THREE.BufferGeometry {
    const n = this.cells + 1;
    const pos = new Float32Array(n * n * 3);
    const uv = new Float32Array(n * n * 2);
    for (let iz = 0; iz < n; iz++) {
      for (let ix = 0; ix < n; ix++) {
        const i = iz * n + ix;
        pos[i * 3] = this.x0 + ix * this.step;
        pos[i * 3 + 1] = this.heights[i];
        pos[i * 3 + 2] = this.z0 + iz * this.step;
        uv[i * 2] = ix / this.cells;
        uv[i * 2 + 1] = 1 - iz / this.cells;
      }
    }
    const index = new Uint32Array(this.cells * this.cells * 6);
    let k = 0;
    for (let iz = 0; iz < this.cells; iz++) {
      for (let ix = 0; ix < this.cells; ix++) {
        const a = iz * n + ix;
        const b = a + 1;
        const c = a + n;
        const d = c + 1;
        index.set([a, c, b, b, c, d], k);
        k += 6;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(index, 1));
    geo.computeVertexNormals();
    return geo;
  }
}

/** A road through these points as a smooth line of many: a curve that passes through each, a point every few metres. `round` is for one whose last point is its first: it closes with no corner. */
export function winding(points: RoadPoint[], every = 4, round = false): RoadPoint[] {
  const out: RoadPoint[] = [];
  const n = points.length - 1;
  const at = (i: number) => (round ? points[(i + n) % n] : points[Math.min(n, Math.max(0, i))]);
  for (let i = 0; i + 1 < points.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const steps = Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.z - p1.z) / every));
    for (let k = i === 0 ? 0 : 1; k <= steps; k++) {
      const t = k / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const one = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push({ x: one(p0.x, p1.x, p2.x, p3.x), z: one(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  return out;
}
