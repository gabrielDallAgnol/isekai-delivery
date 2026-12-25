/**
 * How a road of the plan is drawn: straights, and arcs of a circle where they meet. A road that wanders takes the
 * speed out of driving; a straight and a round bend keep it, and a tight corner is then tight because it was meant.
 */
export interface Spot {
  x: number;
  z: number;
}
/** A corner of the road, and how wide the bend round it is (its radius, metres). */
export type Corner = [x: number, z: number, radius?: number];

export interface Bent {
  line: Spot[];
  /** Every bend: its radius as it came out, and how long it is. */
  bends: Array<{ radius: number; long: number; x: number; z: number }>;
}

/** Through these corners: a point about every `every` metres. Where two bends do not both fit on a straight, each is made as wide as there is room for. */
export function bend(corners: Corner[], usual: number, round = false, every = 6): Bent {
  const n = corners.length;
  const line: Spot[] = [];
  const bends: Bent['bends'] = [];
  const put = (x: number, z: number) => {
    const last = line[line.length - 1];
    if (!last) return void line.push({ x, z });
    const long = Math.hypot(x - last.x, z - last.z);
    if (long < 0.05) return;
    for (let i = 1, k = Math.ceil(long / every); i <= k; i++) line.push({ x: last.x + ((x - last.x) * i) / k, z: last.z + ((z - last.z) * i) / k });
  };
  const at = (i: number) => corners[(i + n) % n];
  /** How far back from each corner its bend begins, if there is room. */
  const wants = corners.map((c, i) => {
    if (!round && (i === 0 || i === n - 1)) return 0;
    const [a, b] = [at(i - 1), at(i + 1)];
    const one = Math.atan2(c[1] - a[1], c[0] - a[0]);
    const two = Math.atan2(b[1] - c[1], b[0] - c[0]);
    const turn = Math.abs(Math.atan2(Math.sin(two - one), Math.cos(two - one)));
    return (c[2] ?? usual) * Math.tan(turn / 2);
  });
  const long = (i: number) => Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1]);
  const share = (i: number) => Math.min(1, long(i) / Math.max(1e-6, wants[(i + n) % n] + wants[(i + 1 + n) % n]));
  for (let i = 0; i < n; i++) {
    const c = corners[i];
    const back = wants[i] * (round || i > 0 ? share(i - 1) : 1) * 1;
    const cut = Math.min(back, wants[i] * (round || i < n - 1 ? share(i) : 1));
    if (cut < 0.5) {
      put(c[0], c[1]);
      continue;
    }
    const [a, b] = [at(i - 1), at(i + 1)];
    const la = Math.hypot(a[0] - c[0], a[1] - c[1]);
    const lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const [ax, az, bx, bz] = [(a[0] - c[0]) / la, (a[1] - c[1]) / la, (b[0] - c[0]) / lb, (b[1] - c[1]) / lb];
    const radius = ((c[2] ?? usual) * cut) / wants[i];
    const [mx, mz] = [ax + bx, az + bz];
    const m = Math.hypot(mx, mz);
    const far = Math.hypot(radius, cut);
    const [ox, oz] = [c[0] + (mx / m) * far, c[1] + (mz / m) * far];
    const from = Math.atan2(c[1] + az * cut - oz, c[0] + ax * cut - ox);
    let turn = Math.atan2(c[1] + bz * cut - oz, c[0] + bx * cut - ox) - from;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    put(c[0] + ax * cut, c[1] + az * cut);
    const k = Math.max(3, Math.ceil((Math.abs(turn) * radius) / every));
    for (let j = 1; j <= k; j++) line.push({ x: ox + Math.cos(from + (turn * j) / k) * radius, z: oz + Math.sin(from + (turn * j) / k) * radius });
    bends.push({ radius, long: Math.abs(turn) * radius, x: c[0], z: c[1] });
  }
  if (round) put(line[0].x, line[0].z);
  return { line, bends };
}

/** The corners of a true arc about a middle, from one angle to another (degrees, clockwise from east on the map). */
export function arc(x: number, z: number, radius: number, from: number, to: number): Corner[] {
  const k = Math.max(1, Math.round(Math.abs(to - from) / 20));
  const step = ((to - from) / k) * (Math.PI / 180);
  const out = radius / Math.cos(step / 2);
  return Array.from({ length: k }, (_, i): Corner => {
    const a = (from * Math.PI) / 180 + step * (i + 0.5);
    return [x + Math.cos(a) * out, z + Math.sin(a) * out, radius];
  });
}

/** Where a road that goes on from `a` through `b` first meets any of these lines, or null. */
export function meets(a: Spot, b: Spot, lines: Spot[][], most = 2600): Spot | null {
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  const [dx, dz] = [(b.x - a.x) / long, (b.z - a.z) / long];
  let best = most;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const [ex, ez] = [q.x - p.x, q.z - p.z];
      const across = dx * ez - dz * ex;
      if (Math.abs(across) < 1e-9) continue;
      const t = ((p.x - a.x) * ez - (p.z - a.z) * ex) / across;
      const u = ((p.x - a.x) * dz - (p.z - a.z) * dx) / across;
      if (t > 0.5 && t < best && u >= -0.001 && u <= 1.001) best = t;
    }
  }
  return best < most ? { x: a.x + dx * best, z: a.z + dz * best } : null;
}
