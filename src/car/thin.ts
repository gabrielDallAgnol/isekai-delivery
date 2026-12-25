import { atOnce, type Steps } from '../steps';

/**
 * Fewer faces for a shape that is only seen as an edge or as a shadow: places are left out one after another wherever the
 * shape stays within a hair of what it was. What comes back is a new list of faces over the same corners, so several
 * lists can share one set of them, and nothing about a corner changes.
 *
 * Corners that are told apart in the list are left apart: the panels of the car (maker/sheet.ts) are each a piece by
 * themselves, and each comes back with the same edge, within a hair.
 */
export interface Thinned {
  /** How far off its old faces a corner may come to lie, metres. */
  within: number;
  /** How alike two corners must face for one to stand in for the other: the cosine between them. (-1: it does not matter.) */
  alike: number;
  /** No joint may open, not by a hair: corners that stand at one place are taken as one, whichever way they look, and an edge that is still open stays as it is. */
  shut?: boolean;
  /** What hangs together and is nowhere longer than this is left out altogether, metres. */
  least?: number;
}

/** `at` are the corners' places, `faces` the ways they look (any length), `index` which three make a face. */
export const thin = (...of: Parameters<typeof thinning>): Uint32Array => atOnce(thinning(...of));

/** The same, a little at a time. */
export function* thinning(at: ArrayLike<number>, faces: ArrayLike<number>, index: ArrayLike<number>, { within, alike, shut, least = 0 }: Thinned): Steps<Uint32Array> {
  const many = at.length / 3;
  let tri = Uint32Array.from(index);
  if (shut) {
    const places = new Map<number, number>();
    const low = [Infinity, Infinity, Infinity];
    for (let i = 0; i < many * 3; i++) if (at[i] < low[i % 3]) low[i % 3] = at[i];
    for (let i = 0; i < tri.length; i++) {
      const v = tri[i] * 3;
      const key = (Math.round((at[v] - low[0]) * 1e4) * 2 ** 17 + Math.round((at[v + 1] - low[1]) * 1e4)) * 2 ** 17 + Math.round((at[v + 2] - low[2]) * 1e4);
      const first = places.get(key);
      if (first === undefined) places.set(key, tri[i]);
      else tri[i] = first;
      if (i % 6000 === 5999) yield;
    }
    tri = yield* sealed(at, tri);
  }
  /** How alike two corners face. */
  const look = (i: number, j: number): number => {
    const [ax, ay, az, bx, by, bz] = [faces[i * 3], faces[i * 3 + 1], faces[i * 3 + 2], faces[j * 3], faces[j * 3 + 1], faces[j * 3 + 2]];
    return (ax * bx + ay * by + az * bz) / (Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz)) || 1);
  };

  const tiny = least ? islands(at, tri, least) : () => false;

  // ---- Which faces each corner has, and how far a place is from all of them, squared and added up (its ten numbers).
  const has: Array<number[] | null> = new Array(many).fill(null);
  const off = new Float64Array(many * 10);
  const gone = new Uint8Array(tri.length / 3);
  const plane = (v: number, a: number, b: number, c: number, d: number): void => {
    const o = v * 10;
    off[o] += a * a; off[o + 1] += a * b; off[o + 2] += a * c; off[o + 3] += a * d;
    off[o + 4] += b * b; off[o + 5] += b * c; off[o + 6] += b * d;
    off[o + 7] += c * c; off[o + 8] += c * d; off[o + 9] += d * d;
  };
  let [nx, ny, nz] = [0, 0, 0];
  /** Which way a face looks, into n; and twice how large it is. */
  const normal = (a: number, b: number, c: number): number => {
    const [ax, ay, az] = [at[a * 3], at[a * 3 + 1], at[a * 3 + 2]];
    const [ux, uy, uz] = [at[b * 3] - ax, at[b * 3 + 1] - ay, at[b * 3 + 2] - az];
    const [vx, vy, vz] = [at[c * 3] - ax, at[c * 3 + 1] - ay, at[c * 3 + 2] - az];
    nx = uy * vz - uz * vy;
    ny = uz * vx - ux * vz;
    nz = ux * vy - uy * vx;
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (long > 0) (nx /= long), (ny /= long), (nz /= long);
    return long;
  };
  for (let t = 0; t < gone.length; t++) {
    if (t % 1000 === 999) yield;
    const [a, b, c] = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]];
    if (normal(a, b, c) < 1e-10 || tiny(a)) {
      gone[t] = 1;
      continue;
    }
    const d = -(nx * at[a * 3] + ny * at[a * 3 + 1] + nz * at[a * 3 + 2]);
    for (const v of [a, b, c]) (has[v] ??= []).push(t), plane(v, nx, ny, nz, d);
  }
  /** Of the corners beside this one: how many faces lie on the edge between them. */
  const beside = new Map<number, number>();
  const round = (v: number, into: Map<number, number>): void => {
    into.clear();
    for (const t of has[v]!) for (let k = 0; k < 3; k++) if (tri[t * 3 + k] !== v) into.set(tri[t * 3 + k], (into.get(tri[t * 3 + k]) ?? 0) + 1);
  };
  // (An open edge is held where it is by a wall that stands on it.)
  for (let v = 0; v < many; v++) {
    if (!has[v]) continue;
    if (v % 500 === 499) yield;
    round(v, beside);
    for (const [u, n] of beside) {
      if (n !== 1 || u < v) continue;
      const t = has[v]!.find((f) => tri[f * 3] === u || tri[f * 3 + 1] === u || tri[f * 3 + 2] === u)!;
      normal(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]);
      const [ex, ey, ez] = [at[u * 3] - at[v * 3], at[u * 3 + 1] - at[v * 3 + 1], at[u * 3 + 2] - at[v * 3 + 2]];
      const [wx, wy, wz] = [ey * nz - ez * ny, ez * nx - ex * nz, ex * ny - ey * nx];
      const long = Math.sqrt(wx * wx + wy * wy + wz * wz) || 1;
      const d = -(wx * at[v * 3] + wy * at[v * 3 + 1] + wz * at[v * 3 + 2]) / long;
      plane(v, wx / long, wy / long, wz / long, d);
      plane(u, wx / long, wy / long, wz / long, d);
    }
  }
  const costs = (v: number, u: number): number => {
    const [o, x, y, z] = [v * 10, at[u * 3], at[u * 3 + 1], at[u * 3 + 2]];
    return x * (off[o] * x + 2 * (off[o + 1] * y + off[o + 2] * z + off[o + 3])) + y * (off[o + 4] * y + 2 * (off[o + 5] * z + off[o + 6])) + z * (off[o + 7] * z + 2 * off[o + 8]) + off[o + 9];
  };

  // ---- Each corner is moved on to the one beside it that changes least, the cheapest moves of all first (or nearly).
  const other = new Map<number, number>();
  const fits = (v: number, u: number, edge: boolean): boolean => {
    round(u, other);
    let shared = 0;
    for (const w of beside.keys()) if (other.has(w)) shared++;
    if (shared !== (edge ? 1 : 2)) return false;
    for (const t of has[v]!) {
      const [a, b, c] = [tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]];
      if (a === u || b === u || c === u) continue;
      normal(a, b, c);
      const [ox, oy, oz] = [nx, ny, nz];
      // (No face may turn over, or be left standing on its edge.)
      if (normal(a === v ? u : a, b === v ? u : b, c === v ? u : c) < 1e-8 || nx * ox + ny * oy + nz * oz < 0.6) return false;
    }
    return true;
  };
  for (const share of [1 / 64, 1 / 8, 1 / 2, 1, 1]) {
    const most = (within * share) ** 2;
    for (let v = 0; v < many; v++) {
      if (!has[v]) continue;
      if (v % 200 === 199) yield;
      round(v, beside);
      let open = 0;
      let bad = false;
      for (const n of beside.values()) n === 1 ? open++ : n > 2 && (bad = true);
      if (bad || (open !== 0 && (shut || open !== 2))) continue;
      // (Of its neighbours the cheapest that can be had.)
      const tried: Array<[number, number]> = [];
      for (const [u, n] of beside) {
        if (open && n !== 1) continue;
        const cost = costs(v, u);
        if (cost <= most && (alike <= -1 || look(v, u) >= alike)) tried.push([cost, u]);
      }
      if (tried.length > 1) tried.sort((p, q) => p[0] - q[0]);
      const to = tried.find(([, u]) => fits(v, u, open > 0));
      if (!to) continue;
      const u = to[1];
      for (const t of has[v]!) {
        const k = t * 3;
        if (tri[k] === u || tri[k + 1] === u || tri[k + 2] === u) {
          gone[t] = 1;
          for (let i = k; i < k + 3; i++) if (tri[i] !== v) { const list = has[tri[i]]!; list.splice(list.indexOf(t), 1); }
          continue;
        }
        for (let i = k; i < k + 3; i++) if (tri[i] === v) tri[i] = u;
        has[u]!.push(t);
      }
      for (let i = 0; i < 10; i++) off[u * 10 + i] += off[v * 10 + i];
      has[v] = null;
    }
  }
  const out: number[] = [];
  for (let t = 0; t < gone.length; t++) if (!gone[t]) out.push(tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]);
  return Uint32Array.from(out);
}

/** Whether what a corner belongs to is nowhere longer than `least`. */
function islands(at: ArrayLike<number>, tri: Uint32Array, least: number): (v: number) => boolean {
  const to = Uint32Array.from({ length: at.length / 3 }, (_, i) => i);
  const top = (v: number): number => {
    while (to[v] !== v) v = to[v] = to[to[v]];
    return v;
  };
  for (let i = 0; i < tri.length; i += 3) to[top(tri[i])] = to[top(tri[i + 1])] = top(tri[i + 2]);
  const box = new Map<number, number[]>();
  for (const v of tri) {
    const of = top(v);
    const b = box.get(of) ?? box.set(of, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]).get(of)!;
    for (let k = 0; k < 3; k++) {
      const p = at[v * 3 + k];
      if (p < b[k]) b[k] = p;
      if (p > b[k + 3]) b[k + 3] = p;
    }
  }
  return (v) => {
    const b = box.get(top(v))!;
    return Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) < least;
  };
}

/**
 * Two panels are cut along one curve, but each has corners on it that the other has not. Here every edge that is open is
 * divided at whatever corners lie on it, so that the two share all their edges and are one shape. (What cannot be closed
 * so is left open.)
 */
function* sealed(at: ArrayLike<number>, tri: Uint32Array<ArrayBuffer>): Steps<Uint32Array<ArrayBuffer>> {
  const HAIR = 2e-4;
  const BOX = 0.04;
  const many = at.length / 3;
  const edges = new Map<number, number>();
  const name = (a: number, b: number): number => (a < b ? a * many + b : b * many + a);
  for (let i = 0; i < tri.length; i += 3) {
    if (i % 6000 === 5997) yield;
    for (let k = 0; k < 3; k++) {
      const e = name(tri[i + k], tri[i + ((k + 1) % 3)]);
      edges.set(e, (edges.get(e) ?? 0) + 1);
    }
  }
  const box = (x: number, y: number, z: number): number => ((Math.floor(x / BOX) + 500) * 1000 + Math.floor(y / BOX) + 500) * 1000 + Math.floor(z / BOX) + 500;
  const near = new Map<number, Set<number>>();
  for (const [e, n] of edges)
    if (n === 1)
      for (const v of [Math.floor(e / many), e % many]) {
        const b = box(at[v * 3], at[v * 3 + 1], at[v * 3 + 2]);
        (near.get(b) ?? near.set(b, new Set()).get(b)!).add(v);
      }
  /** The corners that lie between two others, in their order. */
  const between = (a: number, b: number): number[] => {
    const [ax, ay, az] = [at[a * 3], at[a * 3 + 1], at[a * 3 + 2]];
    const [dx, dy, dz] = [at[b * 3] - ax, at[b * 3 + 1] - ay, at[b * 3 + 2] - az];
    const long = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const found: Array<[number, number]> = [];
    const seen = new Set<number>();
    for (let s = 0, steps = Math.ceil(long / (BOX / 2)); s <= steps; s++)
      for (const ox of [-HAIR, HAIR]) for (const oy of [-HAIR, HAIR]) for (const oz of [-HAIR, HAIR]) {
        const b_ = box(ax + (dx * s) / steps + ox, ay + (dy * s) / steps + oy, az + (dz * s) / steps + oz);
        if (seen.has(b_)) continue;
        seen.add(b_);
        for (const v of near.get(b_) ?? []) {
          if (v === a || v === b) continue;
          const [px, py, pz] = [at[v * 3] - ax, at[v * 3 + 1] - ay, at[v * 3 + 2] - az];
          const t = (px * dx + py * dy + pz * dz) / (long * long);
          if (t > 0 && t < 1 && (px - t * dx) ** 2 + (py - t * dy) ** 2 + (pz - t * dz) ** 2 < HAIR * HAIR) found.push([t, v]);
        }
      }
    return found.sort((p, q) => p[0] - q[0]).map(([, v]) => v);
  };
  const out: number[] = [];
  for (let i = 0; i < tri.length; i += 3) {
    if (i % 1500 === 1497) yield;
    const ring: number[] = [];
    let first = -1;
    for (let k = 0; k < 3; k++) {
      const [a, b] = [tri[i + k], tri[i + ((k + 1) % 3)]];
      ring.push(a);
      if (edges.get(name(a, b)) !== 1) continue;
      const on = between(a, b);
      if (on.length) first = first < 0 ? k : 3;
      ring.push(...on);
    }
    // (From the corner across from the one divided edge; or, if there are more, from the first corner that will do.)
    if (ring.length === 3) out.push(...ring);
    else {
      const from = first === 3 ? 0 : ring.indexOf(tri[i + ((first + 2) % 3)]);
      for (let k = 1; k + 1 < ring.length; k++) out.push(ring[from], ring[(from + k) % ring.length], ring[(from + k + 1) % ring.length]);
    }
  }
  return Uint32Array.from(out);
}

/**
 * A ribbon laid along a path (maker/sheet.ts, `line`) with fewer steps: as few as stay within a hair of it and turn no
 * more sharply than before. Two corners stand at each place, moved out to either side by `out` when it is drawn.
 */
export function straighter(at: ArrayLike<number>, out: ArrayLike<number>, index: ArrayLike<number>, within: number): number[] {
  const all: number[] = [];
  let path: Array<[number, number]> = [];
  const unlike = (a: number, b: number): boolean => {
    const [ax, ay, az, bx, by, bz] = [out[a * 3], out[a * 3 + 1], out[a * 3 + 2], out[b * 3], out[b * 3 + 1], out[b * 3 + 2]];
    return ax * bx + ay * by + az * bz < 0.985 * Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));
  };
  const far = (v: number, a: number, b: number): number => {
    const [dx, dy, dz] = [0, 1, 2].map((k) => at[b * 3 + k] - at[a * 3 + k]);
    const [px, py, pz] = [0, 1, 2].map((k) => at[v * 3 + k] - at[a * 3 + k]);
    const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1)));
    return Math.hypot(px - t * dx, py - t * dy, pz - t * dz);
  };
  const lay = (from: number, to: number): void => {
    let [worst, most] = [-1, within];
    for (let i = from + 1; i < to; i++) {
      const d = far(path[i][0], path[from][0], path[to][0]);
      if (d > most) [worst, most] = [i, d];
    }
    // (Near enough, but turned: halfway.)
    if (worst < 0 && to - from > 1 && path.slice(from, to).some((p, i) => unlike(p[0], path[from + i + 1][0]) || unlike(p[0], path[to][0]))) worst = (from + to) >> 1;
    if (worst > 0) return lay(from, worst), lay(worst, to);
    const [[a, b], [c, d]] = [path[from], path[to]];
    all.push(a, b, c, b, d, c);
  };
  for (let i = 0; i < index.length; i += 6) {
    const [a, b, c, d] = [index[i], index[i + 1], index[i + 2], index[i + 4]];
    if (!path.length) path.push([a, b]);
    path.push([c, d]);
    if (index[i + 6] !== c || index[i + 7] !== d) lay(0, path.length - 1), (path = []);
  }
  return all;
}
