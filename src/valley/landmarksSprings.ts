import { C, chance, HOT, Kit, paint, type Paint, type Point } from './landmarksKit';
import { boat } from './landmarksRiver';
import { BARK, THATCH } from './landmarksWalls';
import type { Site } from './landmarksSites';
import { foamRound } from './waterFoam';
import type { ValleyLand } from './valleyLand';

/**
 * The sights of the hot springs and of the road round the white mountain: the steaming field in the middle of the inns,
 * the jetty from which ice is cut on the lake, the cairns of the moor, and the caves in the old lava. What stands about them
 * and is only seen from near is in districts/springs.ts; the steam over them is in steam.ts.
 */

/** What hot water leaves on wood and stone in a hundred years. */
const CRUST = paint(0xdcd3a0);
/** Milky green, and paler where it runs. */
const SPRING = paint(0x86cdbf, HOT);
const SPRING_DEEP = paint(0x5fb3a6, HOT);
const ICE = paint(0xbfe3ee);
const ICE_DEEP = paint(0x93c6da);
/** Old lava as it lies on the slopes there, by its three tones, the palest on top; with patches and small stones on it, as beaten earth has them. */
const SCREE: Paint[] = [paint(0x595451, 0.88), paint(0x65605d, 0.88), paint(0x726b66, 0.88)];

/** A lamp on a post, under a roof of its own. */
function lamp(k: Kit, x: number, y: number, z: number, high = 2.7): void {
  k.box(C.timberDark, 0.26, high, 0.26, x, y, z);
  k.box(C.lamp, 0.62, 0.72, 0.62, x, y + high, z);
  k.hip({ w: 0.62, d: 0.62, y: y + high + 0.74, w1: 0.05, d1: 0.05, y1: y + high + 1.16, cols: 1, rows: 1, thick: 0.08 }, BARK);
}

/**
 * The steaming field. The hot water comes up under a little roof at the high end, is led side by side through seven long
 * wooden troughs until it has cooled enough to be borne, and falls into a green pool at the low end. It follows the slope,
 * so whoever comes down Steam Street looks along all of it. The street is on its -z side.
 */
export function* springField(k: Kit): Generator<void> {
  const [from, to] = [-11.5, 4.6];
  const ends = [k.floor(from, 0) + 1.35, k.floor(to, 0) + 1.35];
  const top = (x: number) => ends[0] + ((ends[1] - ends[0]) * (x - from)) / (to - from);
  // Three steps of fitted stone under the troughs.
  const STEPS = 3;
  for (let i = 0; i < STEPS; i++) {
    const [a, b] = [from + ((to - from) * i) / STEPS, from + ((to - from) * (i + 1)) / STEPS];
    const y = top(b) - 0.62;
    k.taper(C.stone, b - a + 0.5, 14.3, b - a, 13.8, y + 4, (a + b) / 2, -4, 0);
    k.quad([a + 0.1, y + 0.02, 6.7], [b - 0.1, y + 0.02, 6.7], [b - 0.1, y + 0.02, -6.7], [a + 0.1, y + 0.02, -6.7], CRUST, 0.94 + 0.06 * (i % 2));
    for (const x of [a + 0.7, b - 0.7]) k.box(C.timber, 0.3, 0.5, 13.2, x, Math.min(y + 0.1, top(x) - 0.6), 0);
  }
  yield;
  const PITCH = 1.86;
  for (let i = 0; i < 7; i++) {
    const z = (i - 3) * PITCH;
    const [a, b] = [ends[0], ends[1]];
    // The trough: its two sides stand up out of the water, crusted along their edges.
    for (const s of [1, -1]) {
      k.beam(C.timberPale, [from, a, z + s * 0.6], [to, b, z + s * 0.6], 0.16, 0.5, true, i % 2 ? 0.94 : 1.06);
      k.quad([from, a + 0.26, z + s * 0.6 + 0.08], [to, b + 0.26, z + s * 0.6 + 0.08], [to, b + 0.26, z + s * 0.6 - 0.08], [from, a + 0.26, z + s * 0.6 - 0.08], CRUST);
    }
    k.quad([from, a + 0.08, z + 0.54], [to, b + 0.08, z + 0.54], [to, b + 0.08, z - 0.54], [from, a + 0.08, z - 0.54], SPRING, i % 2 ? 0.97 : 1.05);
    // (It falls a good way out into the pool, and is seen from the street as seven white lines.)
    const low = k.floor(9, 0) + 0.5;
    k.sheet([to + 1, low, z + 0.62], [to + 1, low, z - 0.62], [to + 0.1, b + 0.1, z - 0.54], [to + 0.1, b + 0.1, z + 0.54], C.fall);
    if (i % 3 === 2) yield;
  }
  // The pool, in a ring of rocks.
  const level = k.floor(9, 0) + 0.45;
  k.quad([to + 0.2, level, 6.6], [13, level, 5], [13, level, -5], [to + 0.2, level, -6.6], SPRING_DEEP);
  k.quad([to + 0.25, level + 0.03, 6.2], [to + 2.4, level + 0.03, 5.8], [to + 2.4, level + 0.03, -5.8], [to + 0.25, level + 0.03, -6.2], SPRING);
  for (let i = 0; i < 13; i++) {
    const a = -1.45 + (2.9 * i) / 12;
    const [x, z] = [6 + Math.cos(a) * 7.6, Math.sin(a) * 7.2];
    const r = 1 + 0.55 * chance(i, 5);
    k.rock(i % 3 ? C.stoneDark : C.basalt, x, Math.min(k.floor(x, z), level) - 0.6, z, r * 1.15, r * 0.6 + 0.8, r, i + 30, 7, 2, 0.4, i % 4 ? C.stone : CRUST);
  }
  yield;
  // Where it comes up: a deep box of timber under a roof of bark.
  const y = ends[0] - 0.4;
  k.box(C.timberDark, 2.6, 1.5, 9.4, from - 1.2, y - 0.4, 0);
  k.quad([from - 2.3, y + 1.12, 4.5], [from - 0.1, y + 1.12, 4.5], [from - 0.1, y + 1.12, -4.5], [from - 2.3, y + 1.12, -4.5], SPRING);
  for (const z of [-3.6, 3.6]) for (const x of [from - 2.2, from - 0.2]) k.box(C.timber, 0.26, 3.3, 0.26, x, y + 0.6, z);
  k.within(from - 1.2, y + 3.8, 0, Math.PI / 2, () => k.gable({ w: 4.8, d: 2.3, y: 0, rise: 1.3, cols: 6, thick: 0.2 }, BARK, C.timber));
  // A low fence on stone posts, and lamps along the street's side of it.
  for (const s of [-1, 1]) {
    const z = s * 7.7;
    const n = 7;
    const at = (i: number) => from + ((to + 0.5 - from) * i) / n;
    for (let i = 0; i <= n; i++) k.box(C.stone, 0.42, 1.25, 0.42, at(i), top(at(i)) - 0.75, z);
    for (const up of [0.28, 0.02]) k.rail(C.timber, [from, top(from) + up, z], [to + 0.5, top(to) + up, z], 0.14, 0.13);
    for (const i of [0, 3, 6]) lamp(k, at(i) + 1.1, top(at(i) + 1.1) - 0.7, z + s * 0.35, 2.5);
  }
  k.stopBox(-1, 0, 13.4, 8.2);
  k.stopPost(10, 0, 5.2);
}

/**
 * Where the lake's ice is cut in winter and landed: a jetty with a thatched shed at its end, and a slide of timber up the
 * bank to the road, a block on its way up. The ice keeps under straw into the summer. The lake is on its +z side.
 */
export function* iceJetty(k: Kit, site: Site, land: ValleyLand): Generator<void> {
  const lake = land.lake - site.y;
  const deck = lake + 0.85;
  // The slide: two long beams from the bank's brow to the deck, and rungs over them.
  const [head, foot]: [Point, Point] = [[0, k.floor(0, -16) + 0.25, -16], [0, deck + 0.05, 2]];
  const on = (t: number, x = 0, up = 0): Point => [x, head[1] + (foot[1] - head[1]) * t + up, head[2] + (foot[2] - head[2]) * t];
  for (const x of [-1.15, 1.15]) {
    k.beam(C.timber, on(0, x), on(1, x), 0.34, 0.4);
    for (const t of [0.3, 0.55, 0.8]) {
      const [, y, z] = on(t);
      k.box(C.timberDark, 0.26, Math.max(0.3, y - k.floor(x, z) + 0.5), 0.26, x, k.floor(x, z) - 0.5, z);
    }
  }
  for (let i = 0; i < 12; i++) k.beam(C.timberPale, on((i + 0.5) / 12, -1.4, 0.24), on((i + 0.5) / 12, 1.4, 0.24), 0.36, 0.12, true, i % 2 ? 0.94 : 1.05);
  const block = (x: number, y: number, z: number, turn: number, s = 1) => {
    k.taper(ICE, 1.3 * s, 0.9 * s, 1.26 * s, 0.86 * s, 0.72 * s, x, y, z, turn);
    k.quad([x - 0.4 * s, y + 0.74 * s, z + 0.2 * s], [x + 0.3 * s, y + 0.74 * s, z + 0.3 * s], [x + 0.4 * s, y + 0.74 * s, z - 0.1 * s], [x - 0.2 * s, y + 0.74 * s, z - 0.25 * s], C.ivory);
  };
  const going = on(0.42, 0, 0.32);
  block(going[0], going[1], going[2], 0.06, 1.15);
  k.beam(C.rope, [0, going[1] + 0.5, going[2] - 0.5], [0, head[1] + 0.9, head[2] - 0.5], 0.09, 0.09, false);
  yield;
  // The windlass at its head.
  for (const s of [1, -1]) k.box(C.timberDark, 0.26, 1.5, 0.26, s * 1.7, k.floor(s * 1.7, -16.5) - 0.2, -16.5), k.stopPost(s * 1.7, -16.5, 0.25);
  k.beam(C.timberPale, [-2.1, head[1] + 0.95, -16.5], [2.1, head[1] + 0.95, -16.5], 0.42, 0.42);
  for (const s of [1, -1]) k.beam(C.timber, [s * 2.05, head[1] + 0.3, -16.9], [s * 2.05, head[1] + 1.6, -16.1], 0.12, 0.12);
  // The jetty.
  for (let i = 0; i < 13; i++) k.box(i % 2 ? C.plank : C.plankOld, 2.8, 0.16, 0.92, 0, deck - 0.1, 2 + i, 0, true, 0.92 + 0.14 * chance(i, 4));
  for (let z = 3; z < 15; z += 3.6) for (const s of [1, -1]) k.box(C.timberDark, 0.26, 4.2, 0.26, s * 1.3, deck - 3.7, z);
  yield;
  // Its end is broad, with the shed on it.
  const Z = 17.6;
  k.box(C.plankOld, 9, 0.2, 6, 0, deck - 0.12, Z, 0, true);
  for (const x of [-4.2, 0, 4.2]) for (const z of [-2.7, 2.7]) k.box(C.timberDark, 0.32, 4.4, 0.32, x, deck - 4, Z + z);
  k.undo.push(foamRound(...k.world(0, Z), 3.6));
  for (const x of [-3.6, 3.6]) for (const z of [-2.2, 2.2]) k.box(C.timber, 0.26, 2.9, 0.26, x, deck, Z + z);
  k.box(C.timber, 7.2, 2.1, 0.16, 0, deck, Z + 2.3);
  for (const s of [1, -1]) k.box(C.timber, 0.16, 1.2, 4.4, s * 3.6, deck, Z);
  k.gable({ w: 4.6, d: 3.4, y: deck + 2.7, rise: 2.9, sag: 0.1, cols: 6, thick: 0.46 }, THATCH, C.timber);
  for (const [x, up, z, t] of [[-2.3, 0, 1, 0.1], [-0.9, 0, 1.2, -0.06], [0.6, 0, 1, 0.05], [-1.6, 0.72, 1.1, 0.02], [-0.2, 0.72, 1.1, -0.1], [2.2, 0, 1.2, 0.2]]) block(x, deck + 0.05 + up, Z + z, t);
  k.quad([-3, deck + 0.02, Z - 0.3], [3, deck + 0.02, Z - 0.3], [3, deck + 0.02, Z - 1.6], [-3, deck + 0.02, Z - 1.6], ICE_DEEP, 0.9);
  k.pad(C.rope, C.thatch, 2.2, deck + 0.3, Z + 0.9, 1.1, 1.1, 7, 3);
  lamp(k, -3.9, deck, Z - 2.7, 2.5);
  boat(k, 5.9, lake - 0.12, Z - 1.5, 0.08, 6.6);
}

/** One of the moor's cairns: flat dark stones, each a little further to one side than the one under it, a pale one on the top. There are one, two and three of them, so that they can be counted from the car. */
export function cairns(k: Kit, x: number): void {
  const many = x < -920 ? 1 : x < -780 ? 2 : 3;
  for (let i = 0; i < many; i++) {
    // (In a slant from the road, or whoever comes along it would see one before the other and count one.)
    const [cx, cz] = [(i - (many - 1) / 2) * 4.6, (i - (many - 1) / 2) * 2.7];
    const lean = (chance(i, x) > 0.5 ? 1 : -1) * (0.16 + 0.06 * chance(x, i));
    // (On a slope it stands as low as the lowest of its edges.)
    let y = Math.min(...[[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].map(([ax, az]) => k.floor(cx + ax, cz + az))) - 0.25;
    let off = 0;
    const stones = [[1.75, 1.25], [1.45, 1], [1.2, 0.95], [1.05, 0.75], [0.7, 0.8]];
    stones.forEach(([r, h], j) => {
      const last = j === stones.length - 1;
      // (Each is as broad below as above: a slab and not a heap.)
      const turn = chance(j, i + x) * 3;
      k.taper(last ? C.ivory : j % 2 ? C.basalt : C.stoneDark, r * 1.7, r * 1.35, r * 1.95, r * 1.6, h * 0.45, cx + off, y, cz, turn);
      k.taper(last ? C.ivory : j % 2 ? C.basalt : C.stoneDark, r * 1.95, r * 1.6, r * 1.45, r * 1.15, h * 0.55, cx + off, y + h * 0.45, cz, turn);
      y += h * 0.97;
      off += lean * h * 1.1;
    });
    k.stopPost(cx, cz, 1.4);
  }
  // (Between two of them is a gap a hand wider than the car: whoever slid into it was held between the stones for good. So the row is one thing to run into.)
  if (many > 1) k.stopBox(0, 0, ((many - 1) * Math.hypot(4.6, 2.7)) / 2, 1.3, -Math.atan2(2.7, 4.6));
}

/**
 * The lava caves: a way through a hump of the old flow. The hump runs out into the scree on both sides, so that all there is
 * to find it by is a dark mouth and a little steam. Its front is toward the road.
 */
export function lavaCave(k: Kit): void {
  const [HALF, HIGH, LONG] = [4.1, 5, 8.6];
  const arch = (x: number) => HIGH * Math.sqrt(Math.max(0, 1 - (x / HALF) ** 2));
  /** How high the hump is over the ground beneath it, by how far out to the side. (Where the solid part of it ends, at 16, it is no higher than a kerb.) */
  const hump = (x: number, z: number) => {
    const a = Math.abs(x);
    return (a < 6.5 ? 6.9 - 0.045 * a * a : 5 * Math.max(0, 1 - (a - 6.5) / 10.5) ** 1.3) * (0.86 + 0.3 * chance(x * 3, z * 2, 4)) - 0.35;
  };
  const cols = [-20, -15, -10.5, -6.5, -4.1, -3.2, -1.6, 0, 1.6, 3.2, 4.1, 6.5, 10.5, 15, 20];
  const rows = [-2, -LONG, -LONG / 2, 0, LONG / 2, LONG, 2];
  const at = (i: number, j: number): Point => {
    const x = cols[i];
    if (j > 0 && j < rows.length - 1) {
      const z = rows[j] + (Math.abs(x) > 5 ? 1.6 * (chance(x, j, 8) - 0.5) : 0);
      return [x, k.floor(x, z) + (i === 0 || i === cols.length - 1 ? -0.6 : hump(x, z)), z];
    }
    // The two ends: round the mouth they stand up straight, and beside it they run out as scree does.
    const s = j ? 1 : -1;
    if (Math.abs(x) <= HALF) return [x, Math.abs(x) === HALF ? k.floor(x, s * LONG) - 0.6 : k.floor(0, s * LONG) + arch(x), s * (LONG + 0.5)];
    const z = s * (LONG + 1.2 + 4.6 * Math.min(1, (Math.abs(x) - 5) / 6) * (0.8 + 0.4 * chance(x, s, 2)));
    return [x, k.floor(x, z) - 0.6, z];
  };
  k.plain(() => {
    for (let i = 0; i + 1 < cols.length; i++)
      for (let j = 0; j + 1 < rows.length; j++) {
        const [a, b, c, d] = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)];
        const tone = SCREE[Math.min(2, Math.floor(3 * chance(i * 5, j * 3, 6)))];
        const shade = 0.9 + 0.2 * chance(i, j, 7);
        k.tri(a, b, c, tone, shade);
        k.tri(a, c, d, tone, shade * (0.94 + 0.12 * chance(j, i, 9)));
      }
    // Inside it is dark.
    const n = 8;
    const ring = (i: number, z: number): Point => {
      const a = (i / n) * Math.PI - Math.PI / 2;
      const x = Math.sin(a) * HALF;
      return [x, i % n ? k.floor(0, z) + Math.cos(a) * HIGH : k.floor(x, z) - 0.6, z];
    };
    for (let i = 0; i < n; i++) for (const [z0, z1] of [[-LONG - 0.5, 0], [0, LONG + 0.5]]) k.quad(ring(i, z0), ring(i + 1, z0), ring(i + 1, z1), ring(i, z1), C.stoneDark, 0.42 + 0.12 * chance(i, z0));
  });
  for (const [x, z, r] of [[6.6, 10.4, 1.7], [-6.4, 10.8, 1.3], [-7.4, -10.6, 1.8], [7, -10.2, 1.2], [12.5, 11.5, 1], [-12, 5, 1.5], [10, -3, 1.6], [-9, 0, 1.2], [-13.2, -4, 1.7], [14.6, 3.5, 1.4], [-15.6, 8, 1.1], [-10.8, 9.4, 1.6], [16.4, -7.5, 1.2], [9.4, 6.2, 1.1], [-5.2, 4.2, 0.9]]) {
    const inside = Math.abs(z) < LONG;
    k.rock(SCREE[r > 1.4 ? 0 : 1], x, k.floor(x, z) + (inside ? hump(x, z) - 0.7 : -0.5), z, r, r * 1.1, r * 0.95, x + z, 6, 2, 0.4, SCREE[2]);
    if (!inside) k.stopPost(x, z, r * 0.8);
  }
  for (const s of [1, -1]) k.stopBox(s * 10.2, 0, 5.8, LONG);
}
