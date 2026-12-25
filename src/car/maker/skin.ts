/**
 * The skin of a car: one smooth surface, said as a formula. `skin(x, y, z)` is roughly how far a place is outside the
 * car, in metres (less than nothing inside it), and the car's surface is where that is nought. It is made of a few
 * curves read off a drawing, melted into one another, so there is nothing in it that could be lumpy.
 *
 * In the body's own metres: nose +z, left +x, up +y, the ground at 0. Both sides are alike.
 */
export type V3 = [number, number, number];
export type Skin = (x: number, y: number, z: number) => number;
export type Curve = (u: number) => number;

/** The smoothest curve through a few points (a natural cubic: neither its slope nor its bend ever jumps). Straight on beyond its ends. */
export function curve(pts: Array<[number, number]>): Curve {
  const p = [...pts].sort((a, b) => a[0] - b[0]);
  const n = p.length - 1;
  const h = Array.from({ length: n }, (_, i) => p[i + 1][0] - p[i][0]);
  const bend = new Array<number>(n + 1).fill(0);
  const [c, d] = [new Array<number>(n + 1).fill(0), new Array<number>(n + 1).fill(0)];
  for (let i = 1; i < n; i++) {
    const w = 2 * (h[i - 1] + h[i]) - h[i - 1] * c[i - 1];
    c[i] = h[i] / w;
    d[i] = (6 * ((p[i + 1][1] - p[i][1]) / h[i] - (p[i][1] - p[i - 1][1]) / h[i - 1]) - h[i - 1] * d[i - 1]) / w;
  }
  for (let i = n - 1; i > 0; i--) bend[i] = d[i] - c[i] * bend[i + 1];
  const slope = (i: number, end: 0 | 1) => (p[i + 1][1] - p[i][1]) / h[i] + (end ? (h[i] * (bend[i] + 2 * bend[i + 1])) / 6 : -(h[i] * (2 * bend[i] + bend[i + 1])) / 6);
  const [first, last] = [slope(0, 0), slope(n - 1, 1)];
  return (u) => {
    if (u <= p[0][0]) return p[0][1] + (u - p[0][0]) * first;
    if (u >= p[n][0]) return p[n][1] + (u - p[n][0]) * last;
    let i = 0;
    while (u > p[i + 1][0]) i++;
    const [a, b] = [(p[i + 1][0] - u) / h[i], (u - p[i][0]) / h[i]];
    return a * p[i][1] + b * p[i + 1][1] + (((a ** 3 - a) * bend[i] + (b ** 3 - b) * bend[i + 1]) * h[i] * h[i]) / 6;
  };
}

/** Where two shapes overlap, with the edge between them rounded; and the two of them together, with the corner between them filled. `k` is about how far the rounding reaches. */
export const within = (a: number, b: number, k: number): number => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + k * k));
export const together = (a: number, b: number, k: number): number => 0.5 * (a + b - Math.sqrt((a - b) ** 2 + k * k));
export const ease = (u: number, from: number, to: number): number => {
  const t = Math.min(1, Math.max(0, (u - from) / (to - from)));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Which way the skin faces at a place. */
export function facing(skin: Skin, [x, y, z]: V3, by = 0.003): V3 {
  const n: V3 = [skin(x + by, y, z) - skin(x - by, y, z), skin(x, y + by, z) - skin(x, y - by, z), skin(x, y, z + by) - skin(x, y, z - by)];
  const long = Math.hypot(...n) || 1;
  return [n[0] / long, n[1] / long, n[2] / long];
}
/** The nearest place on the skin to one that is a little off it. */
export function settle(skin: Skin, at: V3): V3 {
  let p = at;
  const by = 0.002;
  for (let i = 0; i < 6; i++) {
    const off = skin(...p);
    if (Math.abs(off) < 1e-6) break;
    const g = [skin(p[0] + by, p[1], p[2]) - skin(p[0] - by, p[1], p[2]), skin(p[0], p[1] + by, p[2]) - skin(p[0], p[1] - by, p[2]), skin(p[0], p[1], p[2] + by) - skin(p[0], p[1], p[2] - by)].map((d) => d / (2 * by));
    const steep = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1;
    // (What is on the middle line stays on it.)
    p = [at[0] === 0 ? 0 : p[0] - (off * g[0]) / steep, p[1] - (off * g[1]) / steep, p[2] - (off * g[2]) / steep];
  }
  return p;
}
/** The first place on the skin that a line meets, coming in from `from` along `way` (a unit long). */
export function meet(skin: Skin, from: V3, way: V3, most = 3.2): V3 {
  const at = (t: number): V3 => [from[0] + way[0] * t, from[1] + way[1] * t, from[2] + way[2] * t];
  const step = 0.05;
  let was = skin(...from);
  for (let t = step; t < most; t += step) {
    const now = skin(...at(t));
    if (now <= 0) {
      let [a, b, fa, fb] = [t - step, t, was, now];
      for (let i = 0; i < 24 && Math.abs(b - a) > 1e-7; i++) {
        const m = i % 3 === 2 ? (a + b) / 2 : a + ((b - a) * fa) / (fa - fb);
        const f = skin(...at(m));
        if (Math.abs(f) < 1e-8) return at(m);
        if (f > 0) [a, fa] = [m, f];
        else [b, fb] = [m, f];
      }
      return at((a + b) / 2);
    }
    was = now;
  }
  throw new Error(`Nothing of the car lies on the line from ${from.map((n) => n.toFixed(2))} along ${way.map((n) => n.toFixed(2))}`);
}
