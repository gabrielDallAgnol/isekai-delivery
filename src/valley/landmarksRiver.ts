import { C, chance, Kit, type Point } from './landmarksKit';
import { offRoad } from './landmarksSites';
import { THATCH } from './landmarksWalls';
import { foamRound } from './waterFoam';
import type { ValleyLand } from './valleyLand';

/**
 * What is seen from the river: the timbers under the five arches, and the fishers' landing on the gravel bank below them,
 * which the short cut down the river bed runs past.
 */

/** The five arches: from here to there along z, as shape.ts has them. */
export const ARCHES = { z0: -466, z1: -377, count: 5 };
const SPAN = (ARCHES.z1 - ARCHES.z0) / ARCHES.count;
/** From the deck down to the top of a pier, and to the crown of an arch. */
const SPRING = 2.75;
const CROWN = 0.95;

const deckAt = (land: ValleyLand, z: number): number => land.roadAt(0, z, 4, (road) => road.name === 'The great avenue')?.y ?? 0.4;

/**
 * The five arches under the great avenue. Four piers of fitted stone, sharp to the stream on both sides; from the
 * shoulder of each, ribs of beams laid one over the other spring to the next, with ties across them from side to side and
 * uprights to the deck. `half` is half the deck; `leg` is told where a car below runs into something.
 */
export function* archWorks(k: Kit, land: ValleyLand, half: number, leg: (x: number, z: number, r: number) => void): Generator<void> {
  k.stand(0, 0, 0);
  for (let i = 0; i <= ARCHES.count; i++) {
    const z = ARCHES.z0 + i * SPAN;
    const deck = deckAt(land, z);
    const top = deck - SPRING;
    const bed = Math.min(land.height(-half, z), land.height(0, z), land.height(half, z)) - 0.6;
    if (top - bed > 0.8) {
      const [w0, w1, d0, d1] = [half + 1.7, half + 0.7, 2.2, 1.45];
      k.stones(w0, d0, w1, d1, bed, top - bed, 9, 6, C.stonePale, 0, z);
      // The two edges that part the stream.
      const rows = 5;
      for (const s of [1, -1])
        for (const e of [1, -1])
          for (let j = 0; j < rows; j++) {
            const at = (out: number, t: number): Point => {
              const lean = 1 - (1 - t) ** 1.7;
              const foot = w0 + (w1 - w0) * lean;
              const deep = d0 + (d1 - d0) * lean;
              return [s * (foot - 0.1 + out * (2.5 - 0.6 * lean)), bed + (top - bed) * t, z + e * deep * (1 - out)];
            };
            const [a, b, c, d] = [at(0, j / rows), at(1, j / rows), at(1, (j + 1) / rows), at(0, (j + 1) / rows)];
            if (s * e > 0) k.quad(a, b, c, d, C.stonePale, 0.84 + 0.24 * chance(i, j, e + 2));
            else k.quad(b, a, d, c, C.stonePale, 0.84 + 0.24 * chance(i, j, e + 2));
          }
      // A cap of cut stone on it, and the row of short posts between that and the deck.
      k.box(C.stone, half * 2 + 2.2, 0.36, 3.4, 0, top - 0.02, z, 0, true);
      for (const s of [1, -1]) {
        const [p, q, r]: Point[] = [[s * (half + 1.1), top + 0.34, z + 1.7], [s * (half + 1.1), top + 0.34, z - 1.7], [s * (half + 3), top + 0.2, z]];
        if (s > 0) k.tri(p, r, q, C.stone);
        else k.tri(p, q, r, C.stone);
        k.undo.push(foamRound(s * (half + 2.4), z, 1.5));
      }
      for (let j = 0; j < 6; j++) k.box(C.timber, 0.5, SPRING - 0.9, 0.5, (j / 5 - 0.5) * (half * 2 - 0.9), top + 0.3, z);
      k.box(C.timber, half * 2 + 0.3, 0.45, 0.7, 0, deck - 1.05, z, 0, true);
      for (const x of [-half, -half / 2, 0, half / 2, half]) leg(x, z, 1.8);
    }
    if (i === ARCHES.count) continue;
    yield;
    // The ribs, from shoulder to shoulder.
    const n = 8;
    const [from, to] = [z + 1.3, z + SPAN - 1.3];
    const zAt = (j: number) => from + ((to - from) * j) / n;
    const up = zAt(0);
    const rise = SPRING - CROWN - 0.25;
    const y = (j: number) => {
      const t = j / n;
      const line = deckAt(land, up) * (1 - t) + deckAt(land, zAt(n)) * t;
      const arch = line - SPRING + 0.3 + rise * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) ** 0.9;
      // (Never into the planks, which dip a little between two humps.)
      return Math.min(arch, deckAt(land, zAt(j)) - CROWN);
    };
    const free = (x: number, j: number) => land.height(x, zAt(j)) < y(j) + 0.2;
    for (const x of [-half + 0.28, -half * 0.36, half * 0.36, half - 0.28]) {
      const outer = Math.abs(x) > half * 0.8;
      for (let j = 0; j < n; j++) {
        if (!free(x, j) && !free(x, j + 1)) continue;
        const [p, q]: Point[] = [[x, y(j), zAt(j)], [x, y(j + 1), zAt(j + 1)]];
        k.beam(outer ? C.timberPale : C.timber, p, q, 0.46, 0.42, false, j % 2 ? 0.94 : 1.04);
        if (!outer) continue;
        // (The beam that lies over it, and an upright from there to the deck.)
        const [r, s]: Point[] = [[x, y(j) + 0.36, zAt(j)], [x, y(j + 1) + 0.36, zAt(j + 1)]];
        k.beam(C.timber, r, s, 0.34, 0.3, false, j % 2 ? 1.04 : 0.94);
        const high = deckAt(land, zAt(j)) - 0.6 - r[1];
        if (j && high > 0.25) k.box(C.timber, 0.24, high, 0.24, x, r[1], zAt(j));
      }
    }
    yield;
    // The ties across.
    for (let j = 1; j < n; j++) if (free(0, j)) k.beam(C.timberDark, [-half - 0.15, y(j) + 0.3, zAt(j)], [half + 0.15, y(j) + 0.3, zAt(j)], 0.3, 0.26, true);
    // The joists under the planks, with light between them.
    for (let d = 0.8; d < SPAN; d += 1.78) k.beam(C.timber, [-half + 0.05, deckAt(land, z + d) - 0.3, z + d], [half - 0.05, deckAt(land, z + d) - 0.3, z + d], 0.3, 0.42, false);
    yield;
  }
}

/** The lanterns that stand outside the railing over the four piers: the bridge is known by them after dark, and they are what passes when one crosses it fast. */
export function archLamps(k: Kit, land: ValleyLand, half: number): void {
  k.stand(0, 0, 0);
  for (let i = 1; i < ARCHES.count; i++) {
    const z = ARCHES.z0 + i * SPAN;
    const y = deckAt(land, z);
    for (const s of [1, -1]) {
      const x = s * (half + 0.42);
      k.box(C.timber, 0.34, 4.9, 0.34, x, y - 1, z);
      k.beam(C.timber, [x + s * 0.5, y + 3.35, z], [x - s * 1.15, y + 3.6, z], 0.2, 0.2);
      k.beam(C.timber, [x, y + 2.55, z], [x - s * 0.75, y + 3.45, z], 0.14, 0.14, false);
      k.taper(C.bronze, 0.5, 0.5, 0.1, 0.1, 0.4, x, y + 3.9, z, 0, true);
      k.paperLantern(x - s * 0.88, y + 2.2, z, 0.42, 1.2, 9);
    }
  }
}

/**
 * The way under the first arch: along the foot of the south bank a car just fits between the earth and the timbers. What
 * gives it away, from either side, is a lantern on the pier, a small cloth on a pole where one has to turn in, and a boat tied up in its shade.
 */
export function underArch(k: Kit, land: ValleyLand, half: number): void {
  k.stand(0, 0, 0);
  const pier = ARCHES.z1 - SPAN;
  for (const s of [1, -1]) {
    const x = s * (half + 0.9);
    const y = deckAt(land, pier) - SPRING;
    k.beam(C.timber, [x, y + 0.7, pier + 1.2], [x + s * 0.5, y + 0.95, pier + 2.7], 0.16, 0.16);
    k.paperLantern(x + s * 0.42, y - 0.25, pier + 2.5, 0.34, 1, 9);
    const [fx, fz] = [s * 23, -390.8];
    const foot = land.height(fx, fz);
    k.rod(C.bamboo, 0.07, 0.05, 3.6, fx, foot - 0.3, fz, 5, false);
    k.beam(C.bamboo, [fx, foot + 3.2, fz], [fx, foot + 3.2, fz + 0.85], 0.06, 0.06);
    for (let i = 0; i < 3; i++) k.sheet([fx, foot + 1.4 + i * 0.6, fz], [fx, foot + 1.4 + i * 0.6, fz + 0.8], [fx, foot + 2 + i * 0.6, fz + 0.8], [fx, foot + 2 + i * 0.6, fz], i % 2 ? C.ivory : C.red);
  }
  boat(k, -4, -5.45, pier - 3.6, Math.PI / 2 + 0.05, 7, true);
}

/** The arches from far off: the bow under each span, both sides. */
export function farArches(k: Kit, land: ValleyLand, half: number): void {
  k.stand(0, 0, 0);
  const n = 4;
  for (let i = 0; i < ARCHES.count; i++)
    for (let j = 0; j < n; j++) {
      const at = (t: number): [number, number, number] => {
        const z = ARCHES.z0 + (i + t) * SPAN;
        const y = deckAt(land, z);
        return [z, y - 0.5, y - SPRING + (SPRING - CROWN) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) - 0.35];
      };
      const [p, q] = [at(j / n), at((j + 1) / n)];
      for (const s of [1, -1]) {
        const x = s * half;
        const [a, b, c, d]: Point[] = [[x, p[2], p[0]], [x, q[2], q[0]], [x, q[1], q[0]], [x, p[1], p[0]]];
        if (s < 0) k.quad(a, b, c, d, C.timber);
        else k.quad(b, a, d, c, C.timber);
      }
    }
}

/** A flat river boat, `long` from end to end, its bottom at y; along z before it is turned. With `straw` it has a roof of matting. */
export function boat(k: Kit, x: number, y: number, z: number, turn: number, long = 7, straw = false): void {
  k.within(x, y, z, turn, () => {
    const n = 6;
    const at = (j: number) => {
      const t = (j / n) * 2 - 1;
      const w = 1.02 * (1 - 0.72 * Math.abs(t) ** 3);
      return { z: (t * long) / 2, w, low: 0.62 * w, foot: 0.02 + 0.34 * t ** 4, top: 0.62 + 0.42 * t * t };
    };
    for (let j = 0; j < n; j++) {
      const [p, q] = [at(j), at(j + 1)];
      for (const s of [1, -1]) {
        const [a, b, c, d]: Point[] = [[s * p.low, p.foot, p.z], [s * q.low, q.foot, q.z], [s * q.w, q.top, q.z], [s * p.w, p.top, p.z]];
        const inner = (v: Point): Point => [v[0] - s * 0.09, v[1] + 0.04, v[2]];
        if (s < 0) (k.quad(a, b, c, d, C.timberPale), k.quad(inner(b), inner(a), inner(d), inner(c), C.timber));
        else (k.quad(b, a, d, c, C.timberPale), k.quad(inner(a), inner(b), inner(c), inner(d), C.timber));
      }
      k.quad([-p.low, p.foot + 0.08, p.z], [-q.low, q.foot + 0.08, q.z], [q.low, q.foot + 0.08, q.z], [p.low, p.foot + 0.08, p.z], C.plankOld);
    }
    for (const e of [at(0), at(n)]) {
      const s = Math.sign(e.z);
      const [a, b, c, d]: Point[] = [[-s * e.low, e.foot, e.z], [s * e.low, e.foot, e.z], [s * e.w, e.top, e.z], [-s * e.w, e.top, e.z]];
      k.quad(a, b, c, d, C.timberPale);
      k.quad(b, a, d, c, C.timber);
    }
    for (const t of [-0.28, 0.42]) k.box(C.timberPale, 1.75, 0.08, 0.34, 0, 0.52, (t * long) / 2, 0, true);
    // The pole it is pushed with, laid along it.
    k.beam(C.bamboo, [0.3, 0.72, -long * 0.42], [-0.35, 0.95, long * 0.56], 0.08, 0.08, false);
    if (!straw) return;
    const arc = 5;
    const hoop = (i: number, r: number): [number, number] => [-Math.cos((i / arc) * Math.PI) * r, 0.55 + Math.sin((i / arc) * Math.PI) * r * 1.05];
    for (let i = 0; i < arc; i++) {
      const [p, q] = [hoop(i, 0.98), hoop(i + 1, 0.98)];
      k.sheet([p[0], p[1], 1.3], [p[0], p[1], -0.7], [q[0], q[1], -0.7], [q[0], q[1], 1.3], C.thatch, i % 2 ? 0.92 : 1.06);
    }
  });
}

/** Reeds in a clump: blades that lean every way, and a brown head or two. */
export function reeds(k: Kit, x: number, y: number, z: number, seed: number): void {
  k.plain(() => {
    for (let i = 0; i < 6; i++) {
      const a = chance(x + i, z, seed) * Math.PI * 2;
      const off = 0.8 * chance(x, z + i, seed + 1);
      const h = 0.8 + 1.1 * chance(x, z, seed + i * 3);
      const lean = 0.25 + 0.4 * chance(i, x, seed);
      const [bx, bz] = [x + Math.cos(a) * off, z + Math.sin(a) * off];
      const [wx, wz] = [-Math.sin(a) * 0.08, Math.cos(a) * 0.08];
      const [l, r, top]: Point[] = [[bx - wx, y - 0.4, bz - wz], [bx + wx, y - 0.4, bz + wz], [bx + Math.cos(a) * lean, y + h, bz + Math.sin(a) * lean]];
      const tone = i % 3 ? C.bamboo : C.leaf;
      k.tri(l, r, top, tone, 0.8 + 0.35 * chance(i, z, seed));
      k.tri(r, l, top, tone, 0.8 + 0.35 * chance(i, z, seed));
      if (i === 4) k.rod(C.bark, 0.045, 0.04, 0.26, top[0], top[1] - 0.12, top[2], 4, false);
    }
  });
}

/** The fishers' landing: a hut on stilts at the edge of the still water behind the gravel bank, boats, nets hung to dry, and reeds along the water. */
export function* fishers(k: Kit, _far: boolean, site: { x: number; z: number }, land: ValleyLand): Generator<void> {
  const LEVEL = -5.5;
  k.stand(0, 0, 0);
  // The hut, over the water with its back to the bank.
  k.within(site.x, 0, site.z, 0, () => {
    const floor = -2.5;
    for (const x of [-2.6, 0, 2.6]) for (const z of [-2.2, 1.9]) k.rod(C.timberDark, 0.17, 0.15, floor + 8, x, -8, z, 6, false);
    k.box(C.plankOld, 6.4, 0.18, 6.6, 0, floor, -0.7, 0, true);
    k.box(C.timberPale, 5, 2.3, 3.6, 0, floor + 0.18, 0.4);
    // (Its open side looks at the river: a paper door, a dark one, and a lantern between them.)
    k.quad([0.5, floor + 0.2, -1.43], [-2.1, floor + 0.2, -1.43], [-2.1, floor + 2.1, -1.43], [0.5, floor + 2.1, -1.43], C.lamp);
    for (const x of [0.5, -0.36, -1.23, -2.1]) k.box(C.timber, 0.1, 1.95, 0.08, x, floor + 0.2, -1.46);
    k.quad([2, floor + 0.2, -1.43], [1, floor + 0.2, -1.43], [1, floor + 2, -1.43], [2, floor + 2, -1.43], C.hollow);
    k.paperLantern(2.45, floor + 1.15, -2, 0.26, 0.75, 8);
    k.gable({ w: 3.5, d: 3.2, y: floor + 2.45, rise: 2.4, sag: 0.2, cols: 5, rows: 2, thick: 0.4, inset: 0.7 }, THATCH, C.timberPale);
    for (const s of [1, -1]) k.rail(C.timber, [s * 3.1, floor + 0.85, -3.9], [s * 3.1, floor + 0.85, -1.4], 0.1, 0.1), k.box(C.timber, 0.12, 1, 0.12, s * 3.1, floor, -3.9);
    // A plank down to the gravel, and one back to the bank.
    k.beam(C.plank, [-2, floor + 0.05, -3.8], [-6.6, land.height(site.x - 6.6, site.z - 5.4) + 0.1, -5.4], 0.8, 0.1);
    k.beam(C.plank, [0, floor + 0.05, 2.4], [0, land.height(site.x, site.z + 6.5) + 0.1, 6.5], 0.9, 0.12);
  });
  yield;
  boat(k, site.x + 8.5, LEVEL - 0.18, site.z - 6.5, 1.25, 7.4, true);
  boat(k, site.x + 14.5, LEVEL - 0.18, site.z - 4.6, 1.75, 6);
  const [dryX, dryZ] = [66.5, -397];
  boat(k, dryX, land.height(dryX, dryZ) + 0.05, dryZ, 1.05, 6.4);
  k.stopBox(dryX, dryZ, 0.9, 2.9, 1.05);
  // Nets between poles, up on the dry gravel.
  for (const [x, z] of [[47.5, -396.5], [52.6, -393.6]]) {
    const y = land.height(x, z);
    k.rod(C.timber, 0.09, 0.07, 3.3, x, y - 0.3, z, 5, true);
  }
  const net = (t: number, up: number): Point => {
    const [x, z] = [47.5 + 5.1 * t, -396.5 + 2.9 * t];
    return [x, land.height(x, z) + 2.75 - (1 - up) * 1.9 - 0.5 * Math.sin(Math.PI * t), z];
  };
  for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) k.sheet(net(i / 12, j / 5), net((i + 1) / 12, j / 5), net((i + 1) / 12, (j + 1) / 5), net(i / 12, (j + 1) / 5), C.thatchEdge, 0.86 + 0.1 * chance(i, j));
  yield;
  // Stakes of a fish weir, out into the stream.
  for (let i = 0; i < 11; i++) {
    const [x, z] = [104 + i * 1.5, -434.5 - i * 0.62];
    k.rod(C.timberDark, 0.1, 0.08, 3.4 + 0.5 * chance(i, 4), x, -7.6, z, 5, true, 0.2 * (chance(i, 1) - 0.5), 0.2 * (chance(i, 2) - 0.5));
  }
  // Reeds in thick stands, wherever the water is a hand deep.
  let made = 0;
  for (let x = 30; x < 170; x += 1.5)
    for (let z = -436; z < -388; z += 1.5) {
      const [px, pz] = [x + 1.8 * chance(x, z, 21), z + 1.8 * chance(x, z, 22)];
      const deep = LEVEL - (x - 80) * 0.003 - land.height(px, pz);
      if (deep < -0.12 || deep > 0.55 || chance(x, z, 23) > 0.9 * chance(Math.floor(x / 11), Math.floor(z / 14), 24) - 0.02 || offRoad(land, px, pz) < 1.8) continue;
      reeds(k, px, land.height(px, pz), pz, made);
      if (++made % 24 === 0) yield;
    }
}
