import { mast } from './landmarksBridges';
import { C, chance, paint, type Kit, type Paint, type Point } from './landmarksKit';
import type { Site } from './landmarksSites';
import { patch, THATCH } from './landmarksWalls';
import type { ValleyLand } from './valleyLand';
import { foamRound } from './waterFoam';

/**
 * The coast's own sights: the great gate that stands in the sea beside the causeway, the stakes and nets that go by out in
 * the water, the slips between the boat houses, the salt yard, the wreck and the three marks on the sand, the sea cave and
 * the two rocks.
 *
 * The causeway is 550 m of nothing but speed, and speed is only seen by what goes by. A thing of the dressing is there from
 * 112 m, under two seconds at that pace; so what stands in the bay is a landmark, and is seen from the other end of it.
 */

const SEA = -8;
const QUARTER = Math.PI / 2;

/** What the coast is coloured with, besides the valley's own: cloth of persimmon and of indigo, salt, and wood the sea has been at. */
const PERSIMMON = paint(0xd97b2a);
const INDIGO = paint(0x34508f);
const SALT = paint(0xf3f1ea);
const DRIFT = paint(0x9a8c78, 251 / 255);
const DRIFT_DARK = paint(0x6f6355, 251 / 255);
const NET = paint(0x8d8467);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// ---- The gate in the sea.

/**
 * The great red gate, twice as large as any other and as near to the causeway as the deep water lets it stand: whoever comes
 * up from the south has it before him for most of the way, and goes by under it at the end.
 */
export function seaGate(k: Kit, far: boolean, site: Site): void {
  k.stand(site.x, SEA, site.z, site.turn);
  k.size = 2;
  const [half, high] = [9.2, 23];
  k.shrineGate(half, high, 1.05, far ? 0 : 12, C.red, -4);
  for (const s of [1, -1])
    for (const e of [1, -1]) {
      k.rod(C.red, 0.68, 0.6, 15, s * half, -4, e * 5.4, far ? 4 : 9, false);
      k.taper(C.black, 1.9, 1.9, 0.5, 0.5, 0.8, s * half, 11, e * 5.4, 0, !far);
    }
  for (const s of [1, -1]) for (const y of far ? [7.6] : [4.4, 8.2]) k.box(C.red, 0.55, 0.85, 12.6, s * half, y, 0, 0, true);
  if (far) {
    for (const s of [1, -1]) k.box(C.stoneDark, 3.6, 4.6, 13, s * half, -4, 0);
    k.size = 1;
    return;
  }
  // Its six feet stand on footings of fitted stone that come out of the water, black with weed below and white with salt where it dries.
  for (const s of [1, -1])
    for (const [e, r] of [[-5.4, 1.35], [0, 2], [5.4, 1.35]]) {
      k.rod(C.stoneDark, r * 1.28, r * 1.16, 4.1, s * half, -4, e, 10, false);
      k.rod(C.stonePale, r * 1.16, r * 1.08, 0.75, s * half, 0.1, e, 10, true);
      k.undo.push(foamRound(...k.world(s * half, e), r * 2.55));
    }
  // The board between its beams is bare gold: there is nothing to be read on it. A little roof runs along the top.
  k.box(C.goldDim, 2.6, 3.2, 0.5, 0, high * 0.79, 0);
  k.box(C.black, 3, 0.3, 0.7, 0, high * 0.79 + 3.2, 0);
  k.rope([-half + 1, high * 0.7, 0.2], [half - 1, high * 0.7, 0.2], 1.1, 0.5, 5);
  k.size = 1;
}

// ---- What stands in the bay.

/** Metres from one group of stakes to the next, on each side; and from one light on the rail to the next, which the causeway's own stone lanterns stand between. */
const STAKES = 40;
const LIGHTS = 48;

/** A net on poles, `long` metres of it along x: a rope that hangs between them, and from it thin cords slantwise both ways, or it would be a railing. */
function hungNet(k: Kit, a: Point, b: Point, drop: number, sag: number, cols = 6): void {
  const at = (t: number, down: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t) * (1 - 0.25 * down) - drop * down, mix(a[2], b[2], t)];
  const cord = (p: Point, q: Point, w: number) => k.sheet([p[0], p[1] - w, p[2]], [q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [p[0], p[1] + w, p[2]], NET);
  k.plain(() => {
    for (const down of [0, 1]) for (let i = 0; i < cols; i++) cord(at(i / cols, down), at((i + 1) / cols, down), down ? 0.03 : 0.05);
    // (Each goes on from one side of the net to the other or to its foot; the holes are a little higher than they are wide.)
    const lean = Math.min(0.9, (0.75 * drop) / (Math.hypot(b[0] - a[0], b[2] - a[2]) || 1));
    const step = 1 / (cols + 2);
    for (const s of [1, -1])
      for (let t = -lean + step * 0.5; t < 1; t += step) {
        const [d0, d1] = [Math.max(0, -t / lean), Math.min(1, (1 - t) / lean)];
        if (d1 - d0 < 0.06) continue;
        const on = (d: number): Point => at(s > 0 ? t + lean * d : 1 - t - lean * d, d);
        const half = (d0 + d1) / 2;
        cord(on(d0), on(half), 0.026);
        cord(on(half), on(d1), 0.026);
      }
  });
}

/** Three tall stakes in a row with a net between them; `up` is how high they come out over the sea. */
function stakes(k: Kit, up: number, seed: number, cloth: Paint | null, lamp: boolean): void {
  const step = 3.4;
  const tops = [-1, 0, 1].map((i) => up + 0.9 * (chance(seed, i, 1) - 0.5));
  for (const i of [-1, 0, 1]) {
    k.rod(i ? DRIFT : DRIFT_DARK, 0.15, 0.09, tops[i + 1] + 2.2, i * step, -2.2, 0, 5, true, 0.5 * (chance(seed, i, 2) - 0.5), 0.5 * (chance(seed, i, 3) - 0.5));
  }
  hungNet(k, [-step, tops[0] - 0.5, 0], [0, tops[1] - 0.4, 0], up * 0.52, 0.75, 5);
  hungNet(k, [0, tops[1] - 0.4, 0], [step, tops[2] - 0.5, 0], up * 0.52, 0.75, 5);
  // A strip of dyed cloth says whose they are.
  if (cloth) k.sheet([-step - 0.05, tops[0] - 2.3, 0], [-step - 0.85, tops[0] - 2, 0.2], [-step - 0.85, tops[0] - 0.1, 0.1], [-step - 0.05, tops[0] - 0.05, 0], cloth);
  if (lamp) {
    k.beam(C.timberDark, [step, tops[2] - 0.15, 0], [step + 0.9, tops[2] - 0.15, 0], 0.09, 0.09);
    k.paperLantern(step + 0.75, tops[2] - 1.35, 0, 0.36, 1.05, 7);
  }
}

/** A hut on stilts, and before it the great square net that is let down into the sea on four bent canes and drawn up again. Its open side and the net are toward +z. */
function liftNet(k: Kit, seed: number): void {
  const floor = 4.6;
  for (const x of [-1.7, 1.7]) for (const z of [-3.6, -0.4]) k.rod(C.timberDark, 0.17, 0.15, floor + 2.4, x, -2.4, z, 5, false);
  k.beam(C.timber, [-1.7, 1.2, -0.4], [1.7, 3.9, -0.4], 0.12, 0.12, false);
  k.beam(C.timber, [-1.7, 1.2, -3.6], [1.7, 3.9, -3.6], 0.12, 0.12, false);
  k.box(C.plankOld, 4.6, 0.18, 5, 0, floor, -1.6, 0, true);
  k.box(DRIFT, 3.4, 2, 2.9, 0, floor + 0.18, -2.4);
  patch(k, C.lamp, 0.55, floor + 0.7, -0.93, 1.3, 1.1);
  patch(k, C.hollow, -0.85, floor + 0.2, -0.93, 0.9, 1.8);
  k.gable({ w: 2.4, d: 2.3, y: floor + 2.2, rise: 1.7, sag: 0.15, cols: 3, rows: 1, thick: 0.3, inset: 0.5 }, THATCH, DRIFT);
  k.paperLantern(1.95, floor + 1.1, -0.6, 0.3, 0.85, 7);
  // The mast that leans out over the water, and the four arms that hold the net open.
  const tip: Point = [0, 10.4, 6.2];
  k.beam(DRIFT, [0, floor + 0.2, 0.6], tip, 0.2, 0.2, false);
  k.beam(C.rope, tip, [0, floor + 2.2, -3.4], 0.06, 0.06, false);
  const low = 3.4 + 0.8 * chance(seed, 4);
  const corner = (i: number): Point => [i % 3 ? 3.6 : -3.6, low, i < 2 ? 9.8 : 2.6];
  const heart: Point = [0, low + 3.2, 6.2];
  k.beam(C.rope, tip, heart, 0.07, 0.07, false);
  for (let i = 0; i < 4; i++) {
    const c = corner(i);
    const mid: Point = [c[0] * 0.62, low + 2.5, mix(6.2, c[2], 0.62)];
    k.beam(DRIFT, heart, mid, 0.11, 0.11, false);
    k.beam(DRIFT, mid, c, 0.09, 0.09, false);
  }
  // (It hangs in a belly: rings of cord round its lowest point, and cords from there to the arms.)
  const belly = (t: number, i: number): Point => {
    const a = corner(i % 4);
    return [mix(0, a[0], t), low - 1.5 * (1 - t * t), mix(6.2, a[2], t)];
  };
  k.plain(() => {
    for (const t of [0.34, 0.67, 1])
      for (let i = 0; i < 4; i++) {
        const [p, q] = [belly(t, i), belly(t, i + 1)];
        k.sheet([p[0], p[1] - 0.05, p[2]], [q[0], q[1] - 0.05, q[2]], [q[0], q[1] + 0.05, q[2]], [p[0], p[1] + 0.05, p[2]], NET);
        for (const u of [0.25, 0.5, 0.75]) {
          const inner = belly(Math.max(0, t - 0.33), i);
          const innerNext = belly(Math.max(0, t - 0.33), i + 1);
          const [a, b]: Point[] = [[mix(p[0], q[0], u), mix(p[1], q[1], u), mix(p[2], q[2], u)], [mix(inner[0], innerNext[0], u), mix(inner[1], innerNext[1], u), mix(inner[2], innerNext[2], u)]];
          k.sheet([a[0] - 0.04, a[1], a[2] - 0.04], [b[0] - 0.04, b[1], b[2] - 0.04], [b[0] + 0.04, b[1], b[2] + 0.04], [a[0] + 0.04, a[1], a[2] + 0.04], NET);
        }
      }
  });
}

/**
 * A hundred metres of the bay to both sides of the causeway: stakes and nets every 40 m, first the one side and then the
 * other, 9 to 14 m out, now and then a hut with a lift net, and lights on the rail wherever the bridge has none of its own.
 */
export function* bayStakes(k: Kit, _far: boolean, site: Site, land: ValleyLand): Generator<void> {
  const road = land.roads.find((each) => each.name === 'The valley ring')!;
  k.stand(0, 0, 0);
  let far = 0;
  for (let i = 0; i + 1 < road.x.length; i++) {
    const [dx, dz] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(dx, dz);
    if (!road.on[i] || !road.on[i + 1] || road.z[i] < 290 || road.z[i] > 800) continue;
    const from = far;
    far += long;
    // (Five of these stand one behind the other down the bay, and each has a hundred metres of it.)
    if (road.z[i] <= site.z - 50 || road.z[i] > site.z + 50) continue;
    const at = (d: number, out: number): Point => [road.x[i] + (dx * d - dz * out) / long, road.y[i], road.z[i] + (dz * d + dx * out) / long];
    for (let n = Math.ceil(from / (STAKES / 2)); n * (STAKES / 2) < far; n++) {
      const side = n % 2 ? 1 : -1;
      const [x, , z] = at(n * (STAKES / 2) - from, side * (road.width / 2 + 9 + 5 * chance(n, 3)));
      if (land.height(x, z) > SEA - 1.2) continue;
      const hut = n % 7 === 3;
      k.within(x, SEA, z, Math.atan2(-dz, dx) + (hut ? (side > 0 ? 0 : Math.PI) : 0.35 * (chance(n, 5) - 0.5)), () => {
        if (hut) liftNet(k, n);
        else stakes(k, 9.2, n, n % 4 < 2 ? (n % 8 < 4 ? PERSIMMON : INDIGO) : null, n % 3 !== 1);
      });
    }
    for (let n = Math.ceil(from / LIGHTS); n * LIGHTS < far; n++) {
      const [x, y, z] = at(n * LIGHTS - from, (n % 2 ? 1 : -1) * (road.width / 2 + 1.05));
      mast(k, x, y - 0.7, z, 4.6);
    }
    if (i % 3 === 0) yield;
  }
}

// ---- The slips between the boat houses.

/** A fisher's boat for the open sea: a broad stern, a long raking bow, `long` metres, its bow toward +z, its keel at 0. With a cloth over what is in it. */
function seaBoat(k: Kit, long: number, cloth: Paint | null): void {
  // [along, half her width at the water, half at the rail, the bottom, the rail]
  const ribs = [[-0.5, 0.5, 0.72, 0.16, 0.95], [-0.22, 0.62, 0.92, 0.02, 0.82], [0.12, 0.56, 0.9, 0.02, 0.86], [0.34, 0.26, 0.62, 0.2, 1.12], [0.52, 0.03, 0.1, 0.95, 1.75]].map(([z, w, r, b, t]) => [z * long, w * long * 0.14, r * long * 0.14, b, t]);
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [[z0, w0, r0, b0, t0], [z1, w1, r1, b1, t1]] = [ribs[i], ribs[i + 1]];
    for (const s of [1, -1]) {
      const [a, b, c, d]: Point[] = [[s * w0, b0, z0], [s * w1, b1, z1], [s * r1, t1, z1], [s * r0, t0, z0]];
      const [e, f]: Point[] = [[s * mix(w1, r1, 0.72), mix(b1, t1, 0.72), z1], [s * mix(w0, r0, 0.72), mix(b0, t0, 0.72), z0]];
      if (s > 0) k.quad(b, a, f, e, C.timberPale);
      else k.quad(a, b, e, f, C.timberPale);
      // (A dark strake under the rail; from inside only plain wood is seen.)
      if (s > 0) k.quad(e, f, d, c, C.timberDark);
      else k.quad(f, e, c, d, C.timberDark);
      if (s > 0) k.quad(a, b, c, d, C.timber);
      else k.quad(b, a, d, c, C.timber);
    }
    k.quad([-w0, b0 + 0.12, z0], [w0, b0 + 0.12, z0], [w1, b1 + 0.12, z1], [-w1, b1 + 0.12, z1], C.plankOld);
  }
  const [z, w, r, b, t] = ribs[0];
  k.sheet([w, b, z], [-w, b, z], [-r, t + 0.12, z], [r, t + 0.12, z], C.timberPale, 0.92);
  k.beam(C.timberDark, [0, 0.9, long * 0.5], [0, 2.15, long * 0.57], 0.16, 0.2);
  for (const u of [-0.3, -0.05, 0.2]) k.box(C.timber, long * 0.235, 0.12, 0.26, 0, 0.72, u * long, 0, true);
  // Her oar over the stern, and the cloth that is tied down over the nets.
  k.beam(C.bamboo, [0.35, 1.15, -long * 0.62], [-0.2, 1.2, long * 0.2], 0.1, 0.1);
  if (!cloth) return;
  const half = long * 0.115;
  for (const s of [1, -1]) k.sheet([s * half, 0.8, -long * 0.02], [s * half, 0.8, long * 0.26], [0, 1.4, long * 0.24], [0, 1.4, 0], cloth, s > 0 ? 1 : 0.88);
}

/**
 * A gap in Boat House Lane: down a slip of trunks one looks out of the street onto the bay, and may drive
 * there. One boat lies beside it, drawn up, with the winch that draws her; on the other side stay five metres of open sand.
 * The street is behind (-z), the sea ahead (+z). A tall cloth at the street's edge is seen from down the lane.
 */
export function* boatSlip(k: Kit, _far: boolean, site: Site): Generator<void> {
  const own = Math.round(site.x) % 5;
  const cloth = [PERSIMMON, INDIGO, C.moss, PERSIMMON, INDIGO][own];
  const side = own % 2 ? 1 : -1;
  const at = (x: number, z: number, up = 0): Point => [x, k.floor(x, z) + up, z];
  // The slip runs as far as there is dry sand, and a little into the sea.
  let end = 10;
  while (end < 62 && k.floor(0, end) + site.y > SEA - 0.5) end += 2;
  for (let z = -10; z < end; ) {
    // (Trunks laid across, each a little off from the last: evenly spaced, and with beams under them, they would be a railway.)
    const [reach, off] = [1.7 + 0.5 * chance(z, 5), 0.5 * (chance(z, 6) - 0.5)];
    const [a, b] = [at(off - reach, z + 0.5 * (chance(z, 2) - 0.5)), at(off + reach, z + 0.5 * (chance(z, 3) - 0.5))];
    k.beam(z > end - 12 ? C.pineDark : chance(z, 7) < 0.4 ? DRIFT_DARK : DRIFT, [a[0], a[1] + 0.02, a[2]], [b[0], b[1] + 0.02, b[2]], 0.26, 0.16, true, 0.86 + 0.26 * chance(z, 4));
    z += z < 6 ? 0.75 + 0.5 * chance(z, 8) : 1.5 + 1.3 * chance(z, 8);
  }
  yield;
  // The boat on her blocks, and her winch up by the street.
  const [bx, bz] = [side * 4.7, 3.5];
  const [stern, bow] = [k.floor(bx, bz - 3), k.floor(bx, bz + 3)];
  k.within(bx, (stern + bow) / 2 + 0.55, bz, Math.PI + side * 0.12, () => seaBoat(k, 8.6, cloth));
  for (const z of [-2.4, 2.2]) k.box(C.timberDark, 2.2, 0.75, 0.4, bx, k.floor(bx, bz + z) - 0.1, bz + z);
  k.stopBox(bx, bz, 1.25, 4.2, side * 0.12);
  const [wx, wz] = [side * 4.4, -7];
  const wy = k.floor(wx, wz);
  for (const x of [-1, 1]) k.box(C.timberDark, 0.24, 1.7, 0.24, wx + x, wy - 0.2, wz);
  k.box(C.timberDark, 2.6, 0.22, 0.3, wx, wy + 1.4, wz, 0, true);
  k.rod(C.timber, 0.3, 0.26, 1.35, wx, wy + 0.05, wz, 7, false);
  k.rod(C.rope, 0.38, 0.38, 0.5, wx, wy + 0.35, wz, 7, true);
  k.beam(C.timberPale, [wx - 1.5, wy + 1, wz + 0.8], [wx + 1.5, wy + 1, wz - 0.8], 0.14, 0.14);
  k.beam(C.rope, [wx, wy + 0.6, wz + 0.3], [bx, Math.max(stern, bow) + 1.1, bz - 4.3], 0.07, 0.07, false);
  k.stopPost(wx, wz, 0.8);
  yield;
  // Nets hung up along the wall of the next house, and the tall cloth at the street's edge.
  const nx = side * 6.7;
  for (const z of [-2, 2.2, 6.4]) k.rod(DRIFT, 0.12, 0.09, 4.3, nx, k.floor(nx, z) - 0.3, z, 5, false), k.stopPost(nx, z, 0.15);
  hungNet(k, at(nx, -2, 3.8), at(nx, 2.2, 3.8), 2.5, 0.5, 5);
  hungNet(k, at(nx, 2.2, 3.8), at(nx, 6.4, 3.8), 2.5, 0.5, 5);
  const fx = -side * 6.6;
  const fy = k.floor(fx, -10.4);
  k.rod(C.timberPale, 0.13, 0.07, 8.6, fx, fy - 0.3, -10.4, 5, false);
  k.stopPost(fx, -10.4, 0.2);
  // (It hangs out over the street's edge, square across the way of whoever comes down the lane: indigo and white at every one
  // of the five, so that after the first a driver knows what it says.)
  k.beam(C.timberPale, [fx, fy + 8.05, -10.4], [fx, fy + 8.05, -12.1], 0.08, 0.08);
  for (let i = 0; i < 4; i++) k.sheet([fx, fy + 3.6 + i * 1.1, -10.5], [fx, fy + 3.6 + i * 1.1, -12], [fx, fy + 4.7 + i * 1.1, -12], [fx, fy + 4.7 + i * 1.1, -10.5], i % 2 ? C.ivoryDim : INDIGO);
}

// ---- Salt.

/** A heap of new salt, higher than a man. */
function saltHeap(k: Kit, x: number, z: number, r: number, h: number): void {
  const y = k.floor(x, z);
  // (Round over the top, as anything lies that was poured.)
  for (const [from, to, low, high] of [[1, 0.86, 0, 0.36], [0.86, 0.54, 0.36, 0.76], [0.54, 0.02, 0.76, 1]]) k.rod(SALT, r * from, r * to, h * (high - low), x, y + h * low - 0.15, z, 10, false);
}
/** The yard of the salt makers: a boiling house of thatch, open to the lane, its white heaps under it and before it, and pans of sea water drying on the ground. The lane is toward +z. */
export function* saltYard(k: Kit): Generator<void> {
  k.within(-4.4, k.floor(-4.4, 0), -1.4, 0, () => {
    for (const x of [-3.6, 0, 3.6]) for (const z of [-2.6, 2.4]) k.box(DRIFT_DARK, 0.3, 3.7, 0.3, x, -0.6, z), k.stopPost(x, z, 0.25);
    k.box(DRIFT, 7.6, 2.8, 0.2, 0, -0.4, -2.7);
    k.gable({ w: 5, d: 4, y: 3, rise: 3.3, sag: 0.15, cols: 5, rows: 2, thick: 0.45, inset: 1 }, THATCH, DRIFT);
    k.paperLantern(1.8, 1.5, 2.9, 0.34, 1, 8);
  });
  for (const [x, z, r, h] of [[-6.2, -1.2, 1.6, 1.7], [-2.8, -1.6, 1.7, 1.9]]) saltHeap(k, x, z, r, h), k.stopPost(x, z, r * 0.8);
  yield;
  // Two great heaps in the open, white from as far as the ring road; and before them the pans: low frames of board with the
  // sea standing in them, one of them white already.
  for (const [x, z, r, h] of [[3.2, -2.6, 2.1, 2.3], [7.1, -2.4, 1.9, 1.9]]) saltHeap(k, x, z, r, h), k.stopPost(x, z, r * 0.8);
  k.beam(C.timberPale, [4.6, k.floor(4.6, -0.6), -0.6], [3.4, k.floor(3.2, -2.6) + 2.5, -1.7], 0.08, 0.08);
  k.box(C.timberPale, 1, 0.12, 0.16, 3.4, k.floor(3.2, -2.6) + 2.45, -1.7);
  for (const [n, x, z] of [[0, 3.6, 1.9], [2, 6.9, 1.9]]) {
    const y = k.floor(x, z);
    k.box(DRIFT, 3, 0.34, 2.9, x, y - 0.1, z);
    k.quad([x - 1.35, y + 0.26, z + 1.3], [x + 1.35, y + 0.26, z + 1.3], [x + 1.35, y + 0.26, z - 1.3], [x - 1.35, y + 0.26, z - 1.3], n > 1 ? SALT : C.water);
  }
}

// ---- The sand.

/** Ribs of a boat standing out of the sand along z, heeled over: `long` metres of her, `count` pairs, `high` at her middle. */
function deadRibs(k: Kit, long: number, count: number, wide: number, high: number, seed: number): void {
  const heel = 0.2;
  const base = k.floor(0, 0) - 0.3;
  const p = (x: number, y: number, z: number): Point => [x * Math.cos(heel) - y * Math.sin(heel), base + y * Math.cos(heel) + x * Math.sin(heel), z];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count * 2 - 1;
    const w = wide * (1 - 0.75 * Math.abs(t) ** 2.4);
    for (const s of [1, -1]) {
      // (Here and there one is broken off short.)
      const up = (high + 1.1 * t * t) * (chance(i, s, seed) < 0.24 ? 0.5 : 0.9 + 0.2 * chance(i, s, seed + 1));
      const z = (t * long) / 2;
      const tone = 0.86 + 0.24 * chance(i, s, seed + 2);
      const line = [p(0, 0, z), p(s * w * 0.7, up * 0.18, z), p(s * w, up * 0.6, z), p(s * w * 1.02, up, z + 0.1 * t)];
      for (let j = 0; j < 3; j++) k.beam(DRIFT, line[j], line[j + 1], 0.24 - 0.03 * j, 0.3 - 0.04 * j, j === 2, tone);
    }
  }
}

/**
 * The wreck the sand has half taken: her ribs stand up out of it, some of her planks are left on the side that leans, and her
 * mast, with a rag on it, is what one steers for from the other end of the dunes.
 */
export function* wreck(k: Kit): Generator<void> {
  const long = 17;
  deadRibs(k, long, 10, 3, 3.3, 5);
  yield;
  const y = k.floor(0, 0) - 0.3;
  // Her keel, the stem that climbs out of the sand, and the board of her stern.
  k.beam(DRIFT_DARK, [0, y + 0.2, -long * 0.52], [0, y + 0.2, long * 0.45], 0.45, 0.4);
  k.beam(DRIFT_DARK, [0, y + 0.1, long * 0.44], [-0.9, y + 5.6, long * 0.64], 0.5, 0.42);
  k.sheet([1.9, y + 0.5, -long * 0.5], [-1.9, y - 0.2, -long * 0.5], [-3.1, y + 2.9, -long * 0.54], [1.5, y + 3.9, -long * 0.54], DRIFT, 0.92);
  // (Three strakes of her planking, each a little longer than the one above.)
  for (let j = 0; j < 3; j++)
    for (let i = j; i < 7 - j; i++) {
      if (chance(i, j, 4) < 0.16) continue;
      const side = (t: number, up: number): Point => {
        const w = 3.05 * (1 - 0.75 * Math.abs(t) ** 2.4) * (0.7 + 0.34 * Math.min(1, up / 1.6));
        return [w * 0.98 - up * 0.2, y + up + w * 0.2, (t * long) / 2];
      };
      const [t0, t1] = [i / 4 - 0.92, (i + 1) / 4 - 0.93];
      k.sheet(side(t0, 0.35 + j * 0.78), side(t1, 0.35 + j * 0.78), side(t1, 1.05 + j * 0.78), side(t0, 1.05 + j * 0.78), DRIFT, 0.8 + 0.2 * chance(i, j, 6));
    }
  yield;
  const [foot, top]: Point[] = [[0, y + 0.2, 1], [-3.6, y + 13.2, -0.6]];
  const mast = (t: number, x = 0, z = 0): Point => [mix(foot[0], top[0], t) + x, mix(foot[1], top[1], t), mix(foot[2], top[2], t) + z];
  k.rod(DRIFT_DARK, 0.34, 0.17, top[1] - foot[1], foot[0], foot[1], foot[2], 7, true, top[0] - foot[0], top[2] - foot[2]);
  // (Her yard hangs far down on one side: straight across, mast and yard would be a cross.)
  const [a, b] = [mast(0.95, 0.5, 2.7), mast(0.68, 0.4, -4)];
  k.beam(DRIFT_DARK, a, b, 0.2, 0.2);
  // What is left of the sail: strips of it, long and short.
  for (let i = 0; i < 7; i++) {
    if (i === 4) continue;
    const at = (t: number): Point => [mix(b[0], a[0], t), mix(b[1], a[1], t) - 0.12, mix(b[2], a[2], t)];
    const [p, q] = [at(i / 7 + 0.01), at((i + 1) / 7 - 0.02)];
    const drop = 1.4 + 3.2 * chance(i, 8);
    const blown = 0.5 + 0.9 * chance(i, 9);
    k.sheet([p[0] - blown, p[1] - drop, p[2]], [q[0] - blown, q[1] - drop * 0.8, q[2]], q, p, i % 3 === 1 ? PERSIMMON : C.ivoryDim, 0.94);
  }
  k.beam(C.rope, mast(0.97), [0.4, y + 0.6, -long * 0.48], 0.07, 0.07, false);
  k.beam(C.rope, mast(0.97), [-0.7, y + 5, long * 0.61], 0.07, 0.07, false);
  // Sand blown up against her.
  for (const [x, z, r] of [[3.6, -3, 3.4], [2.8, 5, 2.8]]) k.plain(() => k.pad(HEAPED, HEAPED, x, k.floor(x, z) - 0.25, z, r, 1.1, 9, z));
  k.stopBox(-0.2, -0.2, 2.6, 8.4);
}
const HEAPED = paint(0xd9c391);

/** The three marks, each to be gone round with the tail out, and each to be told from the others from right across the dunes. */
export function sandRibs(k: Kit): void {
  deadRibs(k, 9, 6, 1.9, 2.7, 11);
  k.beam(DRIFT_DARK, [0, k.floor(0, 4.4) - 0.2, 4.3], [-0.5, k.floor(0, 4.4) + 4.1, 5.8], 0.34, 0.3);
  k.stopBox(0, 0, 1.6, 4.4);
}
/** A pine that the wind has bent over away from the sea. */
export function sandPine(k: Kit): void {
  const y = k.floor(0, 0);
  const line: Point[] = [[0, y - 0.6, 0], [0.5, y + 2.4, 0.1], [-0.9, y + 4.7, -0.2], [-3.3, y + 6.2, 0.1], [-5.6, y + 6.7, 0.3]];
  for (let i = 0; i < 4; i++) k.rod(C.bark, 0.52 - 0.1 * i, 0.42 - 0.1 * i, line[i + 1][1] - line[i][1], ...line[i], 6, false, line[i + 1][0] - line[i][0], line[i + 1][2] - line[i][2]);
  for (const [x, up, z, r, h] of [[-6.2, 6.3, 0.4, 2.3, 1.1], [-3.9, 7, -1.2, 2.2, 1.2], [-3.4, 6.6, 1.7, 2, 1.05], [-1.4, 6, -0.4, 1.9, 1.1], [-7.6, 5.6, -0.6, 1.5, 0.8]]) k.pad(C.pine, C.pineDark, x, y + up, z, r, h, 8, x + z);
  // Its roots, bare on the side the sand has gone from, and a rope that somebody has tied round it.
  for (const a of [0.4, 1.7, 2.9, 4.4, 5.5]) k.beam(C.bark, [0, y + 0.5, 0], [Math.sin(a) * 1.9, k.floor(Math.sin(a) * 1.9, Math.cos(a) * 1.9) - 0.1, Math.cos(a) * 1.9], 0.26, 0.22, false, 0.9);
  k.rod(C.rope, 0.58, 0.56, 0.4, 0.2, y + 1.2, 0, 8, true);
  k.stopPost(0.1, 0, 0.75);
}
/** A pole in a heap of stones with a long cloth in the wind, set up by whoever has lost his way here before. */
export function sandCloth(k: Kit): void {
  const y = k.floor(0, 0);
  k.rod(C.timberPale, 0.17, 0.1, 10, 0, y - 0.4, 0, 6, true, 0.35);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    k.rock(i % 2 ? C.stone : C.stonePale, Math.sin(a) * 0.95, k.floor(Math.sin(a) * 0.95, Math.cos(a) * 0.95) - 0.3, Math.cos(a) * 0.95, 0.75, 1 + 0.4 * chance(i, 2), 0.7, i + 3, 5, 2, 0.3);
  }
  // (Two of them, one over the other, each in four pieces that wave.)
  for (const [top, wide, long, tone] of [[9.3, 1.3, 5.4, PERSIMMON], [7.6, 1, 3.8, INDIGO]] as const)
    for (let i = 0; i < 4; i++) {
      const at = (j: number, up: number): Point => [0.34 + (j / 4) * long, y + top - 0.16 * j * j * 0.5 - wide * up * (1 - 0.1 * j), 0.45 * Math.sin(j * 1.7 + top)];
      k.sheet(at(i, 1), at(i + 1, 1), at(i + 1, 0), at(i, 0), tone, i % 2 ? 0.9 : 1.04);
    }
  k.stopPost(0, 0, 1.2);
}

// ---- The headland.

/**
 * The sea cave, in its bank: a bluff of dark rock that the slope runs on over, with a mouth in it as wide as a cart and a
 * half, a rope of straw across, pines on its brow. The road is toward +z. It goes through: out at the back one comes up on
 * the headland, on the way to the lookout and the two rocks.
 */
export function* seaCave(k: Kit): Generator<void> {
  const [half, high, long] = [4, 5.1, 19];
  const [n, m] = [10, 6];
  const floorAt = (z: number) => k.floor(0, z);
  /** The way through: `i` round it from its left foot to its right one, `j` along it. */
  const inner = (i: number, j: number): Point => {
    const a = (i / n) * Math.PI - QUARTER;
    const z = (0.5 - j / m) * long;
    const rough = 0.94 + 0.13 * chance(i, j, 5);
    const x = Math.sin(a) * half * rough;
    return [x, i === 0 || i === n ? k.floor(x, z) - 0.6 : floorAt(z) + Math.cos(a) * high * rough, z];
  };
  /** The bluff over it, broad at its foot, and sunk back into the slope behind. */
  const outer = (i: number, j: number): Point => {
    const a = (i / n) * Math.PI - QUARTER;
    const z = (0.5 - j / m) * long + (j === 0 ? 0.6 : 0) + 1.4 * (chance(i, j, 6) - 0.5);
    const end = j === 0 ? 0.86 : j === m ? 0.7 : 1;
    const wide = (half + 6.4 + 2.8 * chance(i, j, 7)) * end;
    const tall = (high + 3.4 + 1.8 * chance(i, j, 8)) * end;
    const x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8 * wide;
    return [x, i === 0 || i === n ? k.floor(x, z) - 1.4 : Math.max(k.floor(x, z) - 0.4, floorAt(z) + Math.cos(a) ** 0.75 * tall), z];
  };
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      k.plain(() => {
        const tone = 0.8 + 0.3 * chance(i, j, 9);
        const top = i > 1 && i < n - 2 && j > 0 ? C.moss : j % 2 ? C.basalt : C.stoneDark;
        k.tri(outer(i, j), outer(i + 1, j), outer(i + 1, j + 1), top, tone);
        k.tri(outer(i, j), outer(i + 1, j + 1), outer(i, j + 1), top, tone * (0.9 + 0.16 * chance(i, j, 10)));
        k.quad(inner(i, j + 1), inner(i + 1, j + 1), inner(i + 1, j), inner(i, j), C.stoneDark, 0.42 + 0.12 * chance(i, j, 11));
      });
    }
  yield;
  // Its two faces, in two rings of broken rock, the inner one standing out like a brow.
  for (const j of [0, m]) {
    const out = j ? -1 : 1;
    const ring = (i: number): Point => {
      const [p, q] = [inner(i, j), outer(i, j)];
      const t = 0.36 + 0.24 * chance(i, j, 12);
      return [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t) + out * (0.7 + 1.3 * chance(i, j, 13))];
    };
    k.plain(() => {
      for (let i = 0; i < n; i++)
        for (const [from, to] of [[inner, ring], [ring, outer]] as Array<Array<(i: number, j: number) => Point>>) {
          const four = [from(i, j), from(i + 1, j), to(i + 1, j), to(i, j)];
          if (out < 0) four.reverse();
          k.quad(four[0], four[1], four[2], four[3], from === inner ? C.basalt : C.stoneDark, 0.82 + 0.36 * chance(i, j + (from === inner ? 50 : 0), 14));
        }
    });
  }
  yield;
  // Boulders where it has come down on either side, ferns of moss over its brow, and the pines on it.
  for (const [x, z, r] of [[-6.6, 11.4, 2.1], [6.8, 11, 2.6], [-9.4, 8.6, 2.9], [10.2, 8.4, 2.4], [5.9, 13.6, 1.1], [-6.4, 14, 0.9]]) k.rock(chance(x, z) > 0.5 ? C.basalt : C.stoneDark, x, k.floor(x, z) - 0.7, z, r, r * 1.5, r * 0.9, x + z, 7, 3, 0.36, C.moss), k.stopPost(x, z, r * 0.8);
  for (const [x, up, z, r] of [[-2.6, 1.2, 9.3, 1.5], [0.4, 1.5, 9.4, 1.7], [3, 1, 9.2, 1.4]]) k.pad(C.moss, C.leafDark, x, floorAt(9) + high + up, z, r, 0.8, 7, x);
  for (const [x, z, h, up] of [[-5.4, 3.6, 9, 6], [4.6, 5.4, 7.5, 6.8], [1, -3.4, 10, 8], [-9.6, 4, 8, 0], [9.6, 0, 9, 1]]) k.pineTree(x, Math.max(k.floor(x, z), floorAt(z) + up), z, h, x * 3, 5);
  // The rope across its mouth, on two posts; the two rocks out in the sea wear the same one. And light, for whoever comes by in the evening.
  const y = floorAt(11.6);
  for (const s of [1, -1]) k.box(C.timber, 0.34, 5.2, 0.34, s * 4.3, y - 0.6, 11.6), k.stopPost(s * 4.3, 11.6, 0.3);
  k.rope([-4.7, y + 4.4, 11.6], [4.7, y + 4.4, 11.6], 0.7, 0.42, 5);
  for (const s of [1, -1]) k.stoneLantern(s * 5.9, k.floor(s * 5.9, 15.4) - 0.1, 15.4, 2.6);
  for (const z of [5.5, -1, -7]) k.paperLantern(z > 0 ? -2.2 : 2.2, floorAt(z) + 3, z, 0.36, 1, 8);
  for (const s of [1, -1]) k.stopBox(s * (half + 4), 0, 4, long / 2, 0, true);
}

/** Two rocks in the sea, tied to each other with a rope of straw: large enough to look over the brow of the headland at whoever comes round it by the road. */
export function* ropeRocks(k: Kit, far: boolean, site: Site): Generator<void> {
  k.stand(site.x, SEA, site.z, site.turn);
  k.size = 1.8;
  const rock = (x: number, r: number, high: number, seed: number) => k.rock(C.stoneDark, x, -4, 0, r, high + 4, r * 0.86, seed, far ? 6 : 10, far ? 2 : 6, 0.34, C.stone);
  rock(-10, 12, 23, 11);
  rock(14, 8, 17, 23);
  k.rope([-3, 18, 1], [11.5, 15, 1], 1.7, 1.05, 0);
  if (!far) {
    // (Its streamers are large ones: they are read from the headland.)
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      const [x, y] = [-3 + 14.5 * t, 18 - 3 * t - 6.8 * t * (1 - t)];
      for (let j = 0; j < 3; j++) k.sheet([x - 0.5 + (j % 2) * 0.4, y - 1.4 - j, 1], [x + 0.4 + (j % 2) * 0.4, y - 1.4 - j, 1], [x + 0.4 + (j % 2) * 0.4, y - 0.4 - j, 1], [x - 0.5 + (j % 2) * 0.4, y - 0.4 - j, 1], C.paper);
    }
    for (const x of [-9.7, 14]) k.rod(C.rope, x < 0 ? 7.6 : 5, x < 0 ? 7.2 : 4.7, 1, x, x < 0 ? 17.2 : 14.2, 0, 10, false);
    for (const [x, z, r] of [[-22, 5, 3.4], [4, 6, 2.4], [23, 3, 3], [-6, 11, 2.2]]) k.rock(C.basalt, x, -3, z, r, r + 3.4, r, x, 7, 3, 0.4), k.undo.push(foamRound(...k.world(x, z), r * 1.8));
    for (const [x, r] of [[-10, 11.4], [14, 7.8]]) k.undo.push(foamRound(...k.world(x, 0), r * 1.8));
    k.within(-10, 22, 0, 0, () => k.shrineGate(1.7, 4.2, 0.22, 6));
    k.pineTree(-13.5, 19, -2, 6, 3, 4);
    k.pineTree(15, 14.5, -2, 5, 8, 3);
  } else k.within(-10, 22, 0, 0, () => k.shrineGate(1.7, 4.2, 0.22, 0));
  k.size = 1;
}
