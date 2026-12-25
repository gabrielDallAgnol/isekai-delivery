import type { RoadPoint } from '../look/ground';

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
