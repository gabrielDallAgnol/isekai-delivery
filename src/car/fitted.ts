import * as THREE from 'three';
import { Bits, trailNose, trailTail, trailRails, type P, type Station, type Stuff } from './kit';
import type { Shape } from './measure';
import type { LookName, Wears } from './wardrobe';

/**
 * Body kits that are part of the car and not stuck on it (docs/car.md, "Kits that keep her shape"). Three rules, read
 * off how the kits of the old street racers sat on their cars:
 *
 *   A kit panel takes the place of a panel. It begins on the joint the design already has (JOINT below), level with
 *   the body there, and only leaves the body's shape as it goes down from it. The body behind it is drawn in, so
 *   nothing shows through.
 *   A wide arch is the body itself, swollen (`swell`). The lines drawn on the car are looked up where a place was before
 *   it was swollen, so the door and the bumper keep their lines, bent over the new shape.
 *   Only a real cut in the body gets a line the design does not have, and it is then drawn as one (linework.ts).
 *
 * Every joint is a black line: `aSeam` is 1 on a panel's edge and falls to nothing 5 cm in, and the shader inks it.
 * In the body's metres: nose +z, left +x, up +y.
 */

/** The joints of the design, from the model sheet: what linework.ts draws on the bare car. Along the sides as [z, y]. */
export const JOINT = {
  /** The front bumper: from the wheel arch, up round the corner lamp, and level across the nose. */
  nose: [[1.6, 0.572], [1.8, 0.575], [1.85, 0.6], [1.9, 0.64], [1.94, 0.652]] as Line,
  /** The rear one: low along the side, up at the edge of the tail lamp, and level across the tail under the lamps. */
  tail: [[-1.98, 0.637], [-1.965, 0.615], [-1.945, 0.52], [-1.925, 0.497], [-1.6, 0.486]] as Line,
  /** Under the door, and up behind and before it to the crease along the car's foot. */
  door: [[-0.95, 0.48], [-0.625, 0.48], [-0.6, 0.45], [-0.55, 0.37], [-0.5, 0.315], [-0.42, 0.292], [0.5, 0.292], [0.59, 0.3], [0.645, 0.345], [0.672, 0.44], [0.69, 0.472], [0.95, 0.472]] as Line,
  /** The lower edges, where a lip goes on. */
  chin: 0.236,
  skirt: 0.228,
  hem: 0.262,
};
type Line = Array<[number, number]>;
const between = (line: Line, u: number): number => {
  if (u <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (u <= line[i][0]) return THREE.MathUtils.mapLinear(u, line[i - 1][0], line[i][0], line[i - 1][1], line[i][1]);
  return line[line.length - 1][1];
};
const ease = THREE.MathUtils.smoothstep;
/** Where a panel stops short of a wheel: this far from its middle. */
const ARCH = 0.43;

// ---- The body, swollen and drawn in.
interface Swell { front: number; rear: number; flat: number; to: number }
/** How far each arch stands out, how far from the wheel's middle it does so fully, and where it has come back to the body. */
const SWELLS: Record<string, Swell> = {
  flare: { front: 0.042, rear: 0.052, flat: 0.45, to: 0.72 },
  box: { front: 0.095, rear: 0.115, flat: 0.5, to: 0.76 },
  own: { front: 0, rear: 0, flat: 0.5, to: 0.51 },
  bolted: { front: 0.012, rear: 0.016, flat: 0.5, to: 0.7 },
  smith: { front: 0.012, rear: 0.016, flat: 0.5, to: 0.7 },
};
const FULL = new Set(['pass', 'broad', 'trail', 'smith']);
/** Kits that are not painted: the body must be gone from behind them sooner, or its paint shows at the joint. How far below a joint it has begun to, and has. */
const OTHER = new Set(['trail', 'smith']);
const SOON: [number, number] = [0, 0.035];
const LATER: [number, number] = [0.03, 0.08];
/** What of a car's dress changes its shape, or what is drawn on it. */
export type Cut = Pick<Wears, 'front' | 'sides' | 'rear' | 'arches' | 'exhaust'>;
export const cutOf = (w: Wears): Cut => ({ front: w.front, sides: w.sides, rear: w.rear, arches: w.arches, exhaust: w.exhaust });
export const hasFull = (option: string): boolean => FULL.has(option);
/** How much further out the wheels stand, to fill the arches. */
export const outBy = (arches: string, front: boolean): number => (SWELLS[arches]?.[front ? 'front' : 'rear'] ?? 0) * 0.75;

/** The top edge of a bumper over a place seen from above. */
const topOf = (end: 1 | -1, option: string, z: number): number => (option !== 'street' ? between(end > 0 ? JOINT.nose : JOINT.tail, z) : end > 0 ? JOINT.chin : JOINT.hem);
/** The same, but the lowest it is within a hand's breadth: the body is drawn in only where a panel surely covers it. */
const lowest = (top: (z: number) => number, z: number): number => Math.min(top(z), top(z - 0.05), top(z + 0.05));
const skirtTop = (option: string, z: number): number => (FULL.has(option) ? between(JOINT.door, z) : JOINT.skirt);

/**
 * Move points to where the kit has them. `shell`: they are the body's own, which is also drawn in behind the panels that
 * cover it. `from` and `facing` are as the body was; `to` and `turned` are filled in.
 */
export function reshape(s: Shape, cut: Cut, shell: boolean, from: ArrayLike<number>, facing: ArrayLike<number> | null, to: Float32Array, turned: Float32Array | null): void {
  const swell = SWELLS[cut.arches];
  const sides = shell && cut.sides !== 'own';
  for (let i = 0; i < from.length; i += 3) {
    let [x, z] = [from[i], from[i + 2]];
    const y = from[i + 1];
    const far = Math.abs(x);
    const way = x < 0 ? -1 : 1;
    let [nx, ny, nz] = facing ? [facing[i], facing[i + 1], facing[i + 2]] : [0, 0, 0];
    const front = z > 0;
    const zc = front ? s.axles.front : s.axles.rear;
    const [dz, dy] = [z - zc, y - s.wheel.radius];
    const r = Math.hypot(dz, dy);
    if (swell && r < swell.to && far > 0.6) {
      const much = swell[front ? 'front' : 'rear'] * ease(far, 0.66, 0.8);
      const t = THREE.MathUtils.clamp((r - swell.flat) / (swell.to - swell.flat), 0, 1);
      x += way * much * (1 - t * t * (3 - 2 * t));
      // (A surface pushed outward by a height turns by how fast that height changes.)
      const falls = (much * -6 * t * (1 - t)) / (swell.to - swell.flat) / (r || 1);
      ny -= way * falls * dy * nx;
      nz -= way * falls * dz * nx;
      const long = Math.hypot(nx, ny, nz) || 1;
      [nx, ny, nz] = [nx / long, ny / long, nz / long];
    }
    // (Its own ragged edge round each wheel goes in behind the clean one that is put there.)
    if (shell && far > 0.6 && r < 0.43) x -= way * 0.07 * (1 - ease(r, 0.37, 0.43));
    if (shell && Math.abs(dz) > 0.2 && dz > 0 === front) {
      const deep = 0.055 * ease(lowest((u) => topOf(front ? 1 : -1, 'own', u), from[i + 2]) - y, ...(OTHER.has(front ? cut.front : cut.rear) ? SOON : LATER)) * ease(r, 0.4, 0.46);
      const long = Math.hypot(x, dz) || 1;
      x -= (x / long) * deep;
      z -= (dz / long) * deep;
    } else if (sides && Math.abs(from[i + 2]) < 0.95) x -= way * 0.05 * ease(lowest((u) => skirtTop(cut.sides, u), from[i + 2]) - y, ...(OTHER.has(cut.sides) ? SOON : LATER)) * ease(far, 0.6, 0.7) * ease(r, 0.4, 0.46);
    to[i] = x;
    to[i + 1] = y;
    to[i + 2] = z;
    if (turned) turned.set([nx, ny, nz], i);
  }
}

// ---- Cloth: a sheet of points with its inked edges, wearing the lines that are drawn on the car.
/** `seam` says how far each point is from an edge that is inked, metres; `looks` which of the drawn views is seen there. */
function cloth(b: Bits, stuff: Stuff, rows: P[][], out: P, seam: (r: number, i: number) => number, looks: (r: number, i: number) => P): void {
  const one = new Bits();
  one.grid(stuff, rows, out);
  const [, g] = one.welded().next().value as [Stuff, THREE.BufferGeometry];
  // (The grid comes back with its corners laid out face by face, two faces to a square: found again by where they are.)
  const at = g.getAttribute('position');
  const found = new Map<string, [number, P]>();
  const key = (x: number, y: number, z: number) => `${Math.fround(x)},${Math.fround(y)},${Math.fround(z)}`;
  rows.forEach((row, r) => row.forEach((p, i) => found.set(key(...p), [Math.max(0, 1 - seam(r, i) / 0.05), looks(r, i)])));
  const [seams, faces] = [new Float32Array(at.count), new Float32Array(at.count * 3)];
  for (let n = 0; n < at.count; n++) {
    const [edge, face] = found.get(key(at.getX(n), at.getY(n), at.getZ(n)))!;
    seams[n] = edge;
    faces.set(face, n * 3);
  }
  g.setAttribute('aSeam', new THREE.BufferAttribute(seams, 1));
  g.setAttribute('aFaces', new THREE.BufferAttribute(faces, 3));
  b.add(stuff, g, true);
}

/** How far a point is from a line of points. */
function toLine(p: P, line: P[]): number {
  const [a, b, near] = [new THREE.Line3(), new THREE.Vector3(...p), new THREE.Vector3()];
  let least = 9;
  for (let i = 1; i < line.length; i++) {
    a.start.set(...line[i - 1]);
    a.end.set(...line[i]);
    least = Math.min(least, a.closestPointToPoint(b, true, near).distanceTo(b));
  }
  return least;
}

/** Even out a table of numbers along both its ways. */
function evened(table: number[][], times: number): number[][] {
  let now = table;
  for (let t = 0; t < times; t++) {
    const was = now;
    const at = (r: number, i: number) => was[Math.min(was.length - 1, Math.max(0, r))][Math.min(was[0].length - 1, Math.max(0, i))];
    now = was.map((row, r) => row.map((v, i) => (v * 4 + 2 * at(r, i - 1) + (i === row.length - 1 ? 2 * at(r, i - 1) : 2 * at(r, i + 1)) + at(r - 1, i) + at(r + 1, i)) / 10));
  }
  return now;
}
/** A table read between its rows and columns. */
const read = (table: number[][], r: number, i: number): number => {
  const [r0, i0] = [Math.min(table.length - 2, Math.max(0, Math.floor(r))), Math.min(table[0].length - 2, Math.max(0, Math.floor(i)))];
  const [a, c] = [THREE.MathUtils.clamp(r - r0, 0, 1), THREE.MathUtils.clamp(i - i0, 0, 1)];
  return (table[r0][i0] * (1 - c) + table[r0][i0 + 1] * c) * (1 - a) + (table[r0 + 1][i0] * (1 - c) + table[r0 + 1][i0 + 1] * c) * a;
};
interface Skin { true: (u: number, y: number) => number; clear: (u: number, y: number) => number }
const LOW = 0.12;
const STEP = 0.03;
/** The nearest thing that was measured. */
function s0(row: Array<number | null>, k: number): number {
  for (let far = 1; far < row.length; far++) for (const j of [k + far, k - far]) if (row[j] != null) return row[j]!;
  return 0.85;
}
/** Heights of the body over a base line, as it is and with its dents and lumps bridged. */
function skin(columns: number, uOf: (u: number) => number, look: (column: number, y: number) => number | null, hollow: (column: number, y: number, by: (column: number) => number) => number | null): Skin {
  const heights = Array.from({ length: 21 }, (_, r) => LOW + r * STEP);
  const raw = heights.map((y) => {
    const row = Array.from({ length: columns }, (_, i) => look(i, y));
    // (Where a wheel's arch is, there is no body to measure: it goes on there as it does just beside it.)
    return row.map((v, i) => hollow(i, y, (k) => row[k] ?? s0(row, k)) ?? v);
  });
  const full = raw.map((row, r) => row.map((v, i) => {
    if (v !== null) return v;
    for (let k = 1; k < raw.length; k++) if (raw[r + k]?.[i] != null) return raw[r + k][i]!;
    return 0.8;
  }));
  // (Under the bumper's middle the body falls away. A panel does not: it goes on down.)
  const solid = full.map((row, r) => row.map((v, i) => Math.max(v, r < 9 ? full[9][i] - 0.02 : 0, full[r + 1]?.[i] ?? 0, r > 0 ? full[r - 1][i] : 0)));
  // (At its joint it lies on the body, never under it.)
  const near = evened(evened(full, 3).map((row, r) => row.map((v, i) => Math.max(v, full[r][i]))), 1);
  const clear = evened(solid, 10);
  const from = (t: number[][]) => (u: number, y: number) => read(t, (y - LOW) / STEP, uOf(u));
  return { true: from(near), clear: from(clear) };
}
const skins = new WeakMap<Shape, { nose: Skin; tail: Skin; side: Skin; arch: number[][] }>();
const DEG = THREE.MathUtils.degToRad(1);
function skinsOf(s: Shape) {
  const had = skins.get(s);
  if (had) return had;
  const end = (way: 1 | -1) => {
    const zc = way > 0 ? s.axles.front : s.axles.rear;
    return skin(42, (a) => (a / DEG - 8) / 2, (i, y) => {
      const p = s.edge(zc, y, (8 + i * 2) * DEG * way);
      const far = Math.hypot(p.x, p.z - zc);
      return far < 0.3 ? null : far;
    }, (i, y, by) => {
      const inArch = (k: number) => Math.hypot(Math.sin((8 + k * 2) * DEG) * by(k), y - s.wheel.radius) < 0.47 && k < 20;
      if (!inArch(i)) return null;
      let k = i;
      while (inArch(k)) k++;
      return (by(k) * Math.cos((8 + k * 2) * DEG)) / Math.cos((8 + i * 2) * DEG);
    });
  };
  const side = skin(41, (z) => (z + 1) / 0.05, (i, y) => {
    const x = s.side(-1 + i * 0.05, y);
    return x === null || x < s.half * 0.85 ? null : x;
  }, (i, y, by) => {
    const inArch = (k: number) => { const z = -1 + k * 0.05; return Math.hypot(z - (z > 0 ? s.axles.front : s.axles.rear), y - s.wheel.radius) < 0.47; };
    if (!inArch(i)) return null;
    let k = i;
    while (inArch(k)) k += i > 20 ? -1 : 1;
    return by(k);
  });
  const [nose, tail] = [end(1), end(-1)];
  // (Round each wheel, just out from the opening. Low down beside a bumper it is the bumper's own surface that is met.)
  const arch = [s.axles.front, s.axles.rear].map((zc, w) => {
    let last = s.half;
    return Array.from({ length: 47 }, (_, i) => {
      const a = (-23 + i * 4.92) * DEG;
      const [dz, y] = [Math.cos(a) * 0.46, s.wheel.radius + Math.sin(a) * 0.46];
      const out = w ? -dz : dz;
      if (out > 0 && y < (w ? 0.49 : 0.572)) {
        let x = s.half * 0.9;
        for (let k = 0; k < 6; k++) x = Math.sqrt((w ? tail : nose).clear(Math.atan2(out, x), y) ** 2 - out * out);
        return (last = x + 0.007);
      }
      if (out < 0 && y < 0.48) return (last = side.clear(zc + dz, y) + 0.007);
      const x = Math.max(...[0.455, 0.47, 0.485].map((r) => s.side(zc + Math.cos(a) * r, s.wheel.radius + Math.sin(a) * r) ?? 0));
      if (x > s.half * 0.8) last = x + 0.002;
      return last;
    });
  });
  const made = { nose, tail, side, arch: arch.map((row) => evened([row, row], 3)[0]) };
  skins.set(s, made);
  return made;
}

type Profile = Array<[number, number]>;
/** How far out a panel stands, by how far down it is (0 at its joint, 1 at its foot). */
interface Panel { foot: number; out: Profile; stuff?: Stuff; /** From this way round to that (degrees from square to the side; 90 is the middle). */ part?: [number, number] }
/** Rows of a panel: close together at the joint, where it leaves the body and where its line is. */
const DOWN = [0, 0.018, 0.04, 0.08, 0.13, 0.2, 0.28, 0.37, 0.46, 0.55, 0.64, 0.73, 0.82, 0.91, 1];

/** A bumper: from its joint down to its foot, and round from one arch to the other. Gives back its foot, to hang things on. */
function bumper(b: Bits, s: Shape, end: 1 | -1, option: string, { foot, out, stuff = 'skin', part }: Panel): Station[] {
  const { nose, tail } = skinsOf(s);
  const body = end > 0 ? nose : tail;
  const zc = end > 0 ? s.axles.front : s.axles.rear;
  const HALF = 44;
  const place = (t: number, v: number, more = 0): P => {
    const way = t < 0 ? 1 : -1;
    // (It starts on the circle of the arch, so a row's first point is further round the lower it is.)
    const side = topOf(end, option, zc + 0.4 * end);
    const gap = Math.sqrt(Math.max(0.02, ARCH ** 2 - (side + (foot - side) * v - s.wheel.radius) ** 2));
    let from = 0.45;
    for (let k = 0; k < 4; k++) from = Math.atan2(gap, Math.cos(from) * body.clear(from, 0.4));
    const [a0, a1] = part ? [Math.max(from, part[0] * DEG), part[1] * DEG] : [from, 90 * DEG];
    const a = a0 + (a1 - a0) * (1 - Math.abs(t)) ** 0.92;
    const top = topOf(end, option, zc + Math.sin(a) * end * body.clear(a, 0.55));
    const y = top + (foot - top) * v;
    const flush = ease(v, 0.02, 0.22);
    const r = body.true(a, y) * (1 - flush) + body.clear(a, y) * flush + 0.007 + between(out, v) + more;
    return [way * Math.cos(a) * r, y, zc + Math.sin(a) * r * end];
  };
  const ts = part && part[1] !== 90 ? null : Array.from({ length: HALF * 2 + 1 }, (_, i) => i / HALF - 1);
  const strips = ts ? [ts] : [Array.from({ length: HALF + 1 }, (_, i) => i / HALF - 1), Array.from({ length: HALF + 1 }, (_, i) => i / HALF)];
  for (const strip of strips) {
    // (A t of exactly 0 is the middle, or the inner edge of a part that stops short of it.)
    const line = strip.map((t) => (t === 0 && strip === strips[1] ? 1e-9 : t === 0 && strips.length > 1 ? -1e-9 : t));
    const rows = DOWN.map((v) => line.map((t) => place(t, v)));
    const across = (r: number, i: number) => Math.min(Math.hypot(...rows[r][i].map((n, k) => n - rows[r][0][k]) as P), Math.hypot(...rows[r][i].map((n, k) => n - rows[r][line.length - 1][k]) as P));
    const view = (r: number, i: number): P => (Math.abs(rows[r][i][0]) < 0.8 ? [0, 0, end] : [Math.sign(rows[r][i][0]), 0, 0]);
    const mid = rows[0][1];
    cloth(b, stuff, rows, [mid[0], 0, 0], (r, i) => Math.min(toLine(rows[r][i], rows[0]), across(r, i)), view);
    // Its thickness: in under the foot, and in at the arches.
    const under = line.map((t) => { const p = place(t, 1, -0.1); return [p[0], p[1] + 0.004, p[2]] as P; });
    cloth(b, stuff, [rows[rows.length - 1], under], [0, -1, 0], () => 1, () => [0, -1, 0]);
    for (const i of [0, line.length - 1]) cloth(b, stuff, [rows.map((row) => row[i]), rows.map((row): P => [row[i][0] * 0.9, row[i][1], row[i][2]])], [0, 0, -end], () => 0, () => [0, -1, 0]);
  }
  const all = Array.from({ length: HALF * 2 + 1 }, (_, i) => place(i / HALF - 1, 1));
  return all.map((p, i) => {
    const [a, c] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]];
    const [tx, tz] = [c[0] - a[0], c[2] - a[2]];
    const long = Math.hypot(tx, tz) || 1;
    return { x: p[0], z: p[2], nx: (tz / long) * end, nz: (-tx / long) * end };
  });
}

/** A skirt on each side: from the design's joint under the door to its foot, arch to arch. Gives back the left one's foot. */
function skirt(b: Bits, s: Shape, option: string, { foot, out, stuff = 'skin' }: Panel, between01: [number, number] = [0, 1]): Station[] {
  const { side } = skinsOf(s);
  const N = 40;
  const line = Array.from({ length: N + 1 }, (_, i) => between01[0] + ((between01[1] - between01[0]) * i) / N);
  const place = (t: number, v: number, way: number, more = 0): P => {
    let [y, z] = [0.35, 0];
    for (let k = 0; k < 4; k++) {
      const gap = Math.sqrt(Math.max(0.02, ARCH ** 2 - (y - s.wheel.radius) ** 2));
      const [a, c] = [s.axles.front - gap, s.axles.rear + gap];
      z = a + (c - a) * t;
      y = skirtTop(option, z) + (foot - skirtTop(option, z)) * v;
    }
    const flush = ease(v, 0.02, 0.3);
    return [way * (side.true(z, y) * (1 - flush) + side.clear(z, y) * flush + 0.006 + between(out, 1 - THREE.MathUtils.clamp((y - foot) / (Math.min(0.292, skirtTop(option, 0)) - foot), 0, 1)) + more), y, z];
  };
  b.both((way) => {
    const rows = DOWN.map((v) => line.map((t) => place(t, v, way)));
    const last = line.length - 1;
    cloth(b, stuff, rows, [way, 0, 0], (r, i) => Math.min(toLine(rows[r][i], rows[0]), Math.abs(rows[r][i][2] - rows[r][0][2]), Math.abs(rows[r][i][2] - rows[r][last][2])), () => [way, 0, 0]);
    cloth(b, stuff, [rows[rows.length - 1], line.map((t) => place(t, 1, way, -0.12))], [0, -1, 0], () => 1, () => [0, -1, 0]);
    for (const i of [0, last]) cloth(b, stuff, [rows.map((row) => row[i]), rows.map((row): P => [row[i][0] * 0.9, row[i][1], row[i][2]])], [0, 0, i ? -1 : 1], () => 0, () => [0, -1, 0]);
  });
  return line.map((t) => { const p = place(t, 1, 1); return { x: p[0], z: p[2], nx: 1, nz: 0 }; });
}
const other = (path: Station[]): Station[] => path.map((p) => ({ ...p, x: -p.x, nx: -p.nx }));

/** The edge of an arch: a true circle round each wheel, from the opening out to `to`. `cut`: how far from the wheel's middle, and how far out. */
function lip(b: Bits, stuff: Stuff, s: Shape, cut: Array<[number, number]>, bolts?: { stuff: Stuff; at: number; out: number; each: number }): void {
  const { arch } = skinsOf(s);
  const N = 46;
  [s.axles.front, s.axles.rear].forEach((zc, w) => b.both((way) => {
    const place = (i: number, [r, out]: [number, number]): P => {
      const a = (-23 + i * 4.92) * DEG;
      return [way * (arch[w][i] + out), s.wheel.radius + Math.sin(a) * r, zc + Math.cos(a) * r];
    };
    const line = Array.from({ length: N + 1 }, (_, i) => i);
    // (Corners are kept hard by making each strip a cloth of its own, but the light is let run over the crown.)
    // (Past its edge it turns in, so that nothing is seen behind it where the car curves away.)
    const edge = cut[cut.length - 1][0];
    const rows = [...cut, [edge + 0.004, cut[cut.length - 1][1] - 0.05] as [number, number]].map((c) => line.map((i) => place(i, c)));
    cloth(b, stuff, rows, [way, 0, 0], (r) => (r < cut.length ? edge - cut[r][0] : 0.03), () => [way, 0, 0]);
    cloth(b, stuff, [rows[0], line.map((i) => place(i, [cut[0][0], cut[0][1] - 0.12]))], [0, 1, 0], () => 0, () => [0, -1, 0]);
    if (bolts) for (let i = 3; i < N - 2; i += bolts.each) b.ball(bolts.stuff, place(i, [bolts.at, bolts.out]), 0.011);
  }));
}

// ---- What hangs on them.
/** The part of a path within so far of the middle line. */
const middle = (path: Station[], x: number): Station[] => path.filter((p) => Math.abs(p.x) <= x);
/** A flat blade along a foot: the splitter in front, or a board along a skirt. */
const board = (b: Bits, path: Station[], y: number, out: number, thick = 0.018, stuff: Stuff = 'dark'): void => b.run(stuff, path, [[-0.1, y + 0.002], [out, y - 0.002], [out, y - thick], [-0.12, y - thick]]);
/** A thin fin on a bumper's corner, swept up and back. */
const canard = (b: Bits, path: Station[], y: number, long: number): void => b.both((way) => {
  const near = path.filter((p) => p.x * way > 0.7 && p.x * way < 0.9);
  const bit = near.slice(0, Math.max(3, Math.round(near.length * long)));
  if (bit.length < 2) return;
  // (Seen from above it is widest in its middle; from the side it climbs toward the wheel.)
  const last = bit.length - 1;
  const grow = (i: number) => Math.sin(Math.PI * Math.min(0.93, Math.max(0.07, i / last)));
  const climb = (i: number) => 0.06 * (way > 0 ? 1 - i / last : i / last);
  b.run('dark', bit, (t) => { const i = t * last; return [[-0.05, y + climb(i) + 0.007], [0.075 * grow(i) + 0.012, y + climb(i) + 0.013], [0.075 * grow(i) + 0.012, y + climb(i) + 0.001], [-0.05, y + climb(i) - 0.005]]; });
});
const fins = (b: Bits, path: Station[], xs: number[], y: number, high: number, long: number): void => {
  const mid = path[path.length >> 1];
  for (const x of xs) b.box('dark', 0.014, high, long, [x, y, mid.z + long * 0.42], [0.1, 0, 0]);
};
const rivets = (b: Bits, path: Station[], out: number, y: number, each: number): void => {
  for (let i = 1; i < path.length - 1; i += each) b.ball('brass', [path[i].x + path[i].nx * out, y, path[i].z + path[i].nz * out], 0.012);
};

type Make = (b: Bits, s: Shape) => void;
const ownNose: Make = (b, s) => void bumper(b, s, 1, 'own', { foot: 0.195, out: [[0, 0], [0.12, 0.006], [0.7, 0.006], [1, -0.012]] });
const ownTail: Make = (b, s) => void bumper(b, s, -1, 'own', { foot: 0.215, out: [[0, 0], [0.12, 0.004], [0.8, 0.004], [1, -0.014]] });
const MAKES: Partial<Record<LookName, Record<string, Make>>> = {
  front: {
    // Her own, with the dents of the generated shape taken out of it; and that with a lip under it.
    own: (b, s) => void ownNose(b, s),
    street: (b, s) => (ownNose(b, s), board(b, bumper(b, s, 1, 'street', { foot: 0.15, out: [[0, 0.012], [0.5, 0.02], [1, 0.036]] }), 0.152, 0.022)),
    pass(b, s) {
      const foot = bumper(b, s, 1, 'pass', { foot: 0.145, out: [[0, 0], [0.12, 0.01], [0.5, 0.012], [0.8, 0.028], [1, 0.034]] });
      board(b, foot, 0.147, 0.075);
      canard(b, foot, 0.4, 0.8);
      canard(b, foot, 0.285, 1);
    },
    broad(b, s) {
      const foot = bumper(b, s, 1, 'broad', { foot: 0.135, out: [[0, 0], [0.1, 0.012], [0.3, 0.03], [0.62, 0.034], [0.78, 0.05], [1, 0.056]] });
      board(b, foot, 0.137, 0.045, 0.024);
    },
    trail(b, s) {
      bumper(b, s, 1, 'trail', { foot: 0.24, out: [[0, 0.007], [0.12, 0.014], [0.6, 0.02], [1, 0.0]], stuff: 'darkskin' });
      trailNose(b, s, true);
    },
    smith(b, s) {
      // Three plates: the middle one laid over the two at the corners.
      const out = (more: number): Profile => [[0, 0.007 + more], [0.12, 0.014 + more], [0.8, 0.03 + more], [1, 0.034 + more]];
      const foot = bumper(b, s, 1, 'smith', { foot: 0.16, out: out(0), stuff: 'ironskin', part: [0, 72] });
      bumper(b, s, 1, 'smith', { foot: 0.155, out: out(0.02), stuff: 'ironskin', part: [64, 90] });
      rivets(b, foot, 0.004, 0.19, 5);
    },
  },
  rear: {
    own: (b, s) => void ownTail(b, s),
    street: (b, s) => (ownTail(b, s), void bumper(b, s, -1, 'street', { foot: 0.17, out: [[0, 0.01], [0.5, 0.018], [1, 0.03]] })),
    pass(b, s) {
      const foot = bumper(b, s, -1, 'pass', { foot: 0.185, out: [[0, 0], [0.12, 0.01], [0.6, 0.014], [1, 0.026]] });
      board(b, middle(foot, 0.6), 0.187, 0.05);
      fins(b, foot, [-0.36, -0.18, 0, 0.18, 0.36], 0.185, 0.13, 0.3);
    },
    broad(b, s) {
      const foot = bumper(b, s, -1, 'broad', { foot: 0.17, out: [[0, 0], [0.1, 0.012], [0.35, 0.03], [0.7, 0.032], [1, 0.05]] });
      board(b, middle(foot, 0.64), 0.172, 0.03, 0.022);
      fins(b, foot, [-0.3, -0.1, 0.1, 0.3], 0.175, 0.11, 0.26);
    },
    trail(b, s) {
      bumper(b, s, -1, 'trail', { foot: 0.29, out: [[0, 0.007], [0.12, 0.014], [0.6, 0.018], [1, 0.0]], stuff: 'darkskin' });
      trailTail(b, s);
    },
    smith(b, s) {
      const out = (more: number): Profile => [[0, 0.007 + more], [0.12, 0.014 + more], [1, 0.024 + more]];
      const foot = bumper(b, s, -1, 'smith', { foot: 0.2, out: out(0), stuff: 'ironskin', part: [0, 72] });
      bumper(b, s, -1, 'smith', { foot: 0.195, out: out(0.02), stuff: 'ironskin', part: [64, 90] });
      rivets(b, foot, 0.002, 0.23, 5);
    },
  },
  sides: {
    street: (b, s) => void skirt(b, s, 'street', { foot: 0.15, out: [[0, 0], [0.5, 0.014], [1, 0.03]] }),
    pass(b, s) {
      const foot = skirt(b, s, 'pass', { foot: 0.145, out: [[0, 0], [0.3, 0.012], [0.75, 0.032], [1, 0.045]] });
      for (const path of [foot, other(foot)]) board(b, path, 0.147, 0.045);
    },
    broad(b, s) {
      const foot = skirt(b, s, 'broad', { foot: 0.135, out: [[0, 0], [0.25, 0.018], [0.6, 0.04], [0.75, 0.062], [1, 0.066]] });
      for (const path of [foot, other(foot)]) board(b, path, 0.137, 0.018, 0.02);
    },
    trail(b, s) {
      skirt(b, s, 'trail', { foot: 0.19, out: [[0, 0], [0.3, 0.012], [1, 0.012]], stuff: 'darkskin' });
      trailRails(b, s);
    },
    smith(b, s) {
      for (const [i, more] of [0, 0.012, 0].entries()) {
        const foot = skirt(b, s, 'smith', { foot: 0.16, out: [[0, more], [0.3, 0.014 + more], [1, 0.03 + more]], stuff: 'ironskin' }, [[0, 0.36], [0.33, 0.67], [0.64, 1]][i] as [number, number]);
        for (const path of [foot, other(foot)]) rivets(b, path, 0.004, 0.185, 6);
      }
    },
  },
  arches: {
    own: (b, s) => lip(b, 'skin', s, [[0.416, 0.0], [0.422, 0.007], [0.45, 0.007], [0.464, 0.001]]),
    flare: (b, s) => lip(b, 'skin', s, [[0.416, 0.01], [0.424, 0.018], [0.45, 0.018], [0.468, 0.002]]),
    box: (b, s) => lip(b, 'skin', s, [[0.416, 0.016], [0.424, 0.026], [0.458, 0.026], [0.476, 0.003]]),
    bolted: (b, s) => lip(b, 'darkskin', s, [[0.416, 0.058], [0.424, 0.066], [0.446, 0.064], [0.478, 0.03], [0.5, 0.022], [0.545, 0.016], [0.553, 0]], { stuff: 'steel', at: 0.523, out: 0.02, each: 4 }),
    smith: (b, s) => lip(b, 'ironskin', s, [[0.416, 0.05], [0.424, 0.058], [0.47, 0.05], [0.53, 0.022], [0.538, 0]], { stuff: 'brass', at: 0.505, out: 0.034, each: 4 }),
  },
};

/** A kit panel made to sit in the car's own joints, or undefined if this look is made the usual way. */
export function fit(look: LookName, option: string, s: Shape): Bits | undefined {
  const make = MAKES[look]?.[option];
  if (!make) return undefined;
  const bits = new Bits();
  make(bits, s);
  return bits;
}
