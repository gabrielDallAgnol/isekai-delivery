import { C, chance, Kit, paint, type Point } from './landmarksKit';
import { type Site } from './landmarksSites';
import { BARK, patch, TILED, tower, turret, walls, whiteWall } from './landmarksWalls';
import type { ValleyLand } from './valleyLand';

/**
 * The gates one drives through on the way from the post town to the castle, and what stands beside them: the wooden gate
 * where the town begins, the great gate of the city, the castle's own, and the bank of the moat from which it is seen.
 *
 * A great gate is two shoulders of fitted stone with a way through between them, and a guard room that lies across the
 * top of both. What makes it deep is what passes over the car: rows of posts, beams one after another, lanterns.
 *
 * In a gate's own space the way through runs along z, and +z is the side one arrives from.
 */

const INDIGO = paint(0x2f4f8f);

interface GreatGate {
  /** Half the way through. */
  half: number;
  /** Half the guard room, along the wall and through it. */
  reach: number;
  deep: number;
  /** What passes under it: the height of its lowest beam. */
  high: number;
  /** The guard room's own height, and its roof's. */
  room: number;
  rise: number;
}

/** A door as tall as a house: planks, four straps of iron and rows of studs. It lies along z from its hinge at 0, its face to -x on the right and to +x on the left. */
function leaf(k: Kit, s: number, long: number, high: number): void {
  k.box(C.timber, 0.34, high, long, 0, 0.15, -long / 2, 0, true);
  const x = -s * 0.18;
  // (Each on the one side that is seen from the way through.)
  const face = (c: typeof C.iron, z0: number, z1: number, y: number, h: number, out: number) => {
    const at = x - s * out;
    if (s > 0) k.quad([at, y, z1], [at, y, z0], [at, y + h, z0], [at, y + h, z1], c);
    else k.quad([at, y, z0], [at, y, z1], [at, y + h, z1], [at, y + h, z0], c);
  };
  const straps = 4;
  for (let i = 0; i < straps; i++) {
    const y = 0.5 + ((high - 1) * i) / (straps - 1);
    face(C.iron, 0, -long + 0.1, y, 0.34, 0.03);
    for (let z = -0.7; z > -long + 0.3; z -= 1.05) k.taper(C.bronze, 0.24, 0.24, 0.08, 0.08, 0.1, x - s * 0.08, y + 0.08, z, 0, false, 1.1);
  }
}

function* greatGate(k: Kit, far: boolean, o: GreatGate): Generator<void> {
  const { half, reach, deep, high, room, rise } = o;
  const over = high + 1.15;
  const floor = over + 1.15;
  for (const s of [1, -1]) {
    // The shoulders.
    const w = (reach - half - 0.9) / 2;
    const x = s * (half + 0.9 + w);
    k.stones(w + 0.7, deep + 0.8, w, deep - 0.1, -1, floor + 0.5, far ? 1 : Math.round(w * 1.3), far ? 1 : 6, C.stonePale, x, 0);
    k.stopBox(x, 0, w + 0.45, deep + 0.5, 0, true);
    // The posts, shod and banded with iron, and a brace from each up to its beam.
    for (const z of far ? [deep - 0.6] : [deep - 0.6, 0, 0.6 - deep]) {
      k.box(C.timber, 1.15, high + 1.4, 1.15, s * (half + 0.55), -1, z);
      if (far) continue;
      k.box(C.iron, 1.27, 1.7, 1.27, s * (half + 0.55), -1, z);
      k.box(C.iron, 1.23, 0.3, 1.23, s * (half + 0.55), high - 2.3, z);
      k.beam(C.timberPale, [s * (half + 0.2), high - 1.75, z], [s * (half - 1.9), high + 0.15, z], 0.5, 0.5, false);
    }
    if (far) continue;
    // The doors: folded back against the stone, a little proud of it, so that whoever arrives sees their iron.
    k.within(s * (half - 0.05), 0, deep - 1.3, s * -0.05, () => leaf(k, s, deep * 2 - 2.9, high - 0.5));
  }
  yield;
  // The beams across the way, one behind the other, and the joists that lie on them with their ends out over the front, whitened.
  const wide = half * 2 + 3.4;
  if (far) k.box(C.timber, wide, 1.2, deep * 2 - 0.8, 0, high, 0, 0, true);
  else {
    for (const z of [deep - 0.6, 0, 0.6 - deep]) k.box(C.timber, wide, 1.15, 1, 0, high, z, 0, true);
    for (const z of [deep / 2 - 0.3, 0.3 - deep / 2]) k.box(C.timberDark, wide, 0.6, 0.6, 0, high + 0.55, z, 0, true);
    k.quad([-half - 1, over + 0.5, -deep], [half + 1, over + 0.5, -deep], [half + 1, over + 0.5, deep], [-half - 1, over + 0.5, deep], C.timberDark, 1.15);
    const n = Math.round((reach * 2) / 1.75);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * reach * 2;
      const inside = Math.abs(x) < half + 1;
      for (const s of [1, -1]) {
        const [z0, z1] = [s * (deep + 1), inside ? 0 : s * (deep - 0.4)];
        k.beam(C.timber, [x, over + 0.25, s > 0 ? z1 : z0], [x, over + 0.25, s > 0 ? z0 : z1], 0.42, 0.5, false);
        const e = s * (deep + 1.01);
        const [l, r] = s > 0 ? [x - 0.21, x + 0.21] : [x + 0.21, x - 0.21];
        k.quad([l, over, e], [r, over, e], [r, over + 0.5, e], [l, over + 0.5, e], C.ivory);
      }
    }
  }
  k.box(C.timber, reach * 2 + 1.6, 0.6, deep * 2 + 1.5, 0, over + 0.5, 0, 0, true);
  yield;
  // The guard room: boards below, plaster above, and a long row of barred windows with paper behind them.
  k.box(C.timberDark, reach * 2, room * 0.4, deep * 2 - 0.4, 0, over + 1.1, 0);
  const sill = over + 1.1 + room * 0.4;
  k.box(C.ivory, reach * 2 - 0.1, room * 0.6 + 0.3, deep * 2 - 0.5, 0, sill, 0);
  if (!far) {
    walls(k, reach, deep - 0.2, (half, out, side) => {
      const n = Math.max(2, Math.round(half / 1.75));
      const bay = (half * 2) / n;
      k.quad([-half, sill - 0.12, out + 0.09], [half, sill - 0.12, out + 0.09], [half, sill + 0.16, out + 0.09], [-half, sill + 0.16, out + 0.09], C.timber);
      for (let i = 0; i <= n; i++) patch(k, C.timber, (i - n / 2) * bay * 0.995, sill, out + 0.07, 0.34, room * 0.6 + 0.2);
      for (let i = 0; i < n; i++) {
        if (side % 2 === 0 && i % 4 === 3) continue;
        const x = (i + 0.5 - n / 2) * bay;
        const [w, h] = [bay * 0.62, room * 0.34];
        patch(k, C.timberDark, x, sill + 0.34, out + 0.03, w + 0.3, h + 0.3);
        patch(k, C.lamp, x, sill + 0.49, out + 0.05, w, h);
        for (let b = 0; b < 4; b++) patch(k, C.timber, x + ((b + 0.5) / 4 - 0.5) * w, sill + 0.49, out + 0.08, 0.13, h);
      }
    });
    yield;
  }
  const eave = sill + room * 0.6 + 0.1;
  const roof = { w: reach + 2.7, d: deep + 2.5 };
  k.hipGable({ ...roof, y: eave, rise, wallW: reach, wallD: deep - 0.2, curl: 1.1, cols: far ? 2 : 14, thick: 0.42 }, TILED, C.ivory);
  // A small gable that stands out of the middle of each long side: from the front it is what the roof is known by.
  const g = Math.min(4.4, reach * 0.24);
  for (const side of [0, Math.PI]) k.within(0, 0, 0, side, () => k.within(0, 0, roof.d - 3.1, Math.PI / 2, () => k.gable({ w: 2.7, d: g, y: eave + 0.5, rise: g * 0.78, sag: 0.35, curl: 0.25, cols: far ? 1 : 3, rows: far ? 1 : 2, thick: 0.34, under: false, inset: 0.45 }, TILED, C.ivory)));
  if (!far)
    for (const side of [0, Math.PI])
      k.within(0, 0, 0, side, () => {
        const z = roof.d - 0.79;
        patch(k, C.timber, 0, eave + 0.62, z, g * 0.9, 0.3);
        patch(k, C.timber, 0, eave + 0.9, z, 0.26, g * 0.5);
        patch(k, C.bronze, 0, eave + 0.55 + g * 0.42, z + 0.03, 0.8, 0.55);
      });
  // A fish of bronze at either end of the ridge.
  for (const s of [1, -1]) {
    const x = s * (roof.w - roof.d * 0.45);
    k.taper(C.bronze, 0.75, 0.6, 0.55, 0.45, 1, x, eave + rise + 0.3, 0);
    k.taper(C.bronze, 0.55, 0.45, 1.05, 0.14, 1.2, x + s * 0.12, eave + rise + 1.3, 0);
  }
}

/** The great gate of the city, over the avenue at the end of its bridge, with its two walls and the towers they end in. */
export function* cityGate(k: Kit, far: boolean, site: Site): Generator<void> {
  k.stand(site.x, site.y, site.z, site.turn + Math.PI);
  const [half, reach, deep, high] = [10.2, 23, 6, 7.3];
  yield* greatGate(k, far, { half, reach, deep, high, room: 4.6, rise: 7 });
  for (const s of [1, -1]) {
    whiteWall(k, s * (reach - 0.5), 0, s * (reach + 11), 0, 5);
    turret(k, s * (reach + 14), 0, 0, 1.2, far);
    if (far) continue;
    yield;
    // Two tall cloths on the shoulders (blue: red and white ones say that there is a short cut), and a stone lantern as high as a man on a horse at either side of the way.
    for (const [x, tone, other] of [[13.6, INDIGO, C.ivory], [20.6, C.ivory, INDIGO]] as const) {
      const z = deep + 2.2;
      const y = k.floor(s * x, z);
      k.rod(C.timberDark, 0.11, 0.07, 8.6, s * x, y - 0.3, z, 5, false);
      k.beam(C.timberDark, [s * x, y + 8, z], [s * (x + 1.25), y + 8, z], 0.09, 0.09);
      for (let i = 0; i < 4; i++) k.sheet([s * (x + 0.08), y + 2.2 + i * 1.42, z], [s * (x + 1.2), y + 2.2 + i * 1.42, z], [s * (x + 1.2), y + 3.62 + i * 1.42, z], [s * (x + 0.08), y + 3.62 + i * 1.42, z], i === 2 ? other : tone);
    }
    k.stoneLantern(s * 12.2, k.floor(s * 12.2, 11.5) - 0.1, 11.5, 3.6);
    k.stoneLantern(s * 12.2, k.floor(s * 12.2, -10) - 0.1, -10, 3.6);
    // Pines before the white wall.
    for (const [x, z, h] of [[28, 6.5, 8.5], [40.5, 8, 7]]) k.pineTree(s * x, k.floor(s * x, z), z, h * (s > 0 ? 1 : 0.9), x + s, 5), k.stopPost(s * x, z, 0.4);
  }
  if (far) return;
  yield;
  // One lantern as big as a cart over the middle of the way, and smaller ones all along it.
  k.beam(C.timberDark, [0, high + 0.2, deep + 0.35], [0, high - 0.35, deep + 0.35], 0.16, 0.16, false);
  k.paperLantern(0, high - 2.75, deep + 0.35, 1.15, 2.5, 12);
  for (const z of [deep / 2 - 0.3, 0.3 - deep / 2, 0.6 - deep]) for (const x of [-7, -3.5, 3.5, 7]) k.paperLantern(x, high - 1.15, z, 0.48, 1.3, 8);
}

/** The city's wall, on from the gate's towers to where the houses begin. */
export function cityWall(k: Kit): void {
  for (let i = 0; i < 4; i++) {
    const [a, b] = [-25 + i * 12.5, -12.5 + i * 12.5];
    whiteWall(k, a, 0, b, 0, 3.6);
    if (i % 2) k.pineTree(a, k.floor(a, 3.4), 3.4, 6 + 2 * chance(a, i), i);
  }
}

/** A gate of the castle, where a street comes over the outer moat. */
export function* castleGate(k: Kit): Generator<void> {
  k.within(0, 0, 0, Math.PI, () => {
    const make = greatGate(k, false, { half: 5.3, reach: 11.2, deep: 4, high: 5.6, room: 3.4, rise: 4.6 });
    while (!make.next().done);
    for (const x of [-2.6, 2.6]) k.paperLantern(x, 4.3, 4.3, 0.5, 1.4, 9);
  });
  yield;
}

/** A tower of two storeys on the castle's outer wall, its stone foot in the moat. */
export function* wallTower(k: Kit): Generator<void> {
  k.stones(8, 7.4, 6.4, 5.8, -6, 9.4, 7, 6, C.stonePale);
  k.stopBox(0, 0, 6.6, 6, 0, true);
  yield* tower(k, false, 3.3, [[5.9, 5.2, 4.2], [4.6, 3.9, 3.6]], 3.8, 1.5, 1);
}

/** Where the avenue ends: a low wall along the water, old pines that lean over it, and the castle on the other side. */
export function* moatFront(k: Kit, _far: boolean, _site: Site, land: ValleyLand): Generator<void> {
  k.stand(0, 0, 0);
  const [KX, KZ] = [0, -1080];
  const at = (x: number, r: number): Point => {
    const z = KZ + Math.sqrt(r * r - (x - KX) ** 2);
    return [x, land.height(x, z), z];
  };
  const EDGE = 310.8;
  // (Whoever comes down the avenue too fast meets this wall, and has to be able to slide along it to the bridge or into
  // the street. So nothing stands before it: the lanterns are on it, the pines on its other side over the water, and at
  // each end it comes forward to the bridge's post or to the front of the house there, so that no corner holds a car.)
  const spot = (x: number, z: number): Point => [x, land.height(x, z), z];
  const run = (from: number, to: number) => Array.from({ length: (to - from) / 4 + 1 }, (_, i) => at(from + i * 4, EDGE));
  const lengths = [
    [spot(-51.2, -764.4), spot(-45.5, -768.2), ...run(-40, -32), at(-28.7, 313.2)],
    [at(-15.3, 313.2), ...run(-12, 48), spot(54.5, -770), spot(61.4, -765.8)],
  ];
  for (const line of lengths)
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]];
      // (Cut stones, no two of a height, and a coping on them.)
      const h = 0.62 + 0.1 * chance(i, 3);
      const top = Math.max(p[1], q[1]) + h;
      k.rail(C.stone, [p[0], p[1] - 1.6, p[2]], [q[0], q[1] - 1.6, q[2]], 0.8, top - Math.max(p[1], q[1]) + 1.6, 0.92 + 0.16 * chance(i, 5));
      k.rail(C.stonePale, [p[0], top - 0.02, p[2]], [q[0], top - 0.02, q[2]], 1.02, 0.2);
      const [mx, mz, dx, dz] = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, q[0] - p[0], q[2] - p[2]];
      k.stopBox(mx, mz, 0.5, Math.hypot(dx, dz) / 2 + 0.1, Math.atan2(dx, dz));
      if ([-10, 6, 18].includes(Math.round(mx))) k.stoneLantern(mx, top + 0.16, mz, 2.5, false);
    }
  yield;
  for (const [x, high] of [[-45, 9.5], [-36.5, 7], [31, 7.5], [40, 10], [54, 7.5]]) {
    const p = at(x, EDGE - 1.6);
    k.pineTree(p[0], p[1], p[2], high, x, 6);
  }
  yield;
  // The street's end of the bridge: two posts with caps of bronze and a lantern on each.
  for (const x of [-28.2, -15.8]) {
    const p = at(x, 313.5);
    k.box(C.timberDark, 0.55, 4.3, 0.55, p[0], p[1] - 0.4, p[2]);
    k.taper(C.bronze, 0.8, 0.8, 0.16, 0.16, 0.42, p[0], p[1] + 3.9, p[2], 0, true);
    k.paperLantern(p[0], p[1] + 2, p[2] + 0.62, 0.34, 0.95, 8);
    k.box(C.timberDark, 0.12, 0.12, 0.9, p[0], p[1] + 3.05, p[2] + 0.5, 0, true);
    k.stopPost(p[0], p[2], 0.35);
  }
}

/** The wooden gate where the post town begins: two posts at the corners of the last houses, and a small roof over the street. */
export function townGate(k: Kit): void {
  const [w, high] = [6.5, 5.1];
  for (const s of [1, -1]) {
    const y = k.floor(s * w, 0) - 0.4;
    k.box(C.timber, 0.56, high + 1.6 - y, 0.56, s * w, y, 0);
    k.box(C.iron, 0.64, 1.2, 0.64, s * w, y, 0);
    k.stopPost(s * w, 0, 0.36);
    // (Stays behind it, and its leaf of boards folded back along the house.)
    k.beam(C.timber, [s * w, high - 1.2, 0], [s * (w - 1.5), high + 0.1, 0], 0.26, 0.26, false);
    for (const z of [1, -1]) k.beam(C.timber, [s * w, high + 1.2, z * 1.15], [s * w, high + 0.5, 0], 0.22, 0.22, false);
    for (const z of [0.4, -0.4]) k.paperLantern(s * 4.1, high - 1.55, z, 0.46, 1.35, 10);
  }
  k.box(C.timber, w * 2 + 1.7, 0.5, 0.42, 0, high, 0, 0, true);
  k.box(C.timber, w * 2 + 2.3, 0.34, 0.34, 0, high + 0.95, 0, 0, true);
  // Uprights between the two, and in the middle a board with a plain ring on it.
  for (const x of [-4.4, -2.2, 2.2, 4.4]) k.box(C.timber, 0.24, 0.5, 0.24, x, high + 0.48, 0);
  for (const s of [1, -1])
    k.within(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
      k.box(C.timberPale, 1.9, 1.15, 0.14, 0, high + 0.2, 0.3, 0, true);
      for (let i = 0; i < 8; i++) {
        const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2];
        const p = (t: number, r: number): Point => [Math.sin(t) * r, high + 0.78 + Math.cos(t) * r, 0.385];
        k.plain(() => k.quad(p(a, 0.42), p(a, 0.28), p(b, 0.28), p(b, 0.42), C.redDeep));
      }
    });
  k.rope([-w + 0.4, high - 0.05, 0.28], [w - 0.4, high - 0.05, 0.28], 0.16, 0.2, 7);
  k.gable({ w: w + 1.7, d: 1.75, y: high + 1.45, rise: 1.15, sag: 0.25, curl: 0.2, cols: 8, rows: 1, thick: 0.2 }, BARK, C.timberDark);
}

