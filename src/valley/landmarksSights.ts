import { C, chance, Kit, type Paint, type Point, type RoofPaints } from './landmarksKit';
import { foamRound } from './waterFoam';
import { offRoad, type Site } from './landmarksSites';
import type { ValleyLand } from './valleyLand';

/**
 * Stand-ins for the sights of the valley (SIGHTS in map/valley.ts): the right size, outline and colour, and little else.
 * The player finds the way by them, so the tall ones have more height than they strictly should.
 *
 * Each is made in its own space, its front toward +z and its foot at 0, where the site (landmarksSites.ts) puts it. The
 * ones that are seen from across the valley are made twice: `far` leaves out all that is too small to be seen from half a
 * kilometre, and keeps the outline and the colours.
 */
export type Make = (k: Kit, far: boolean, site: Site, land: ValleyLand) => Generator<void> | void;

const SEA = -8;
const QUARTER = Math.PI / 2;
export const TILED: RoofPaints = { top: C.tile, edge: C.tileDark, under: C.timberDark };
const PLASTERED: RoofPaints = { top: C.tile, edge: C.ridge, under: C.ivoryDim };
export const BARK: RoofPaints = { top: C.bark, edge: C.timberDark, under: C.timberDark };
export const THATCH: RoofPaints = { top: C.thatch, edge: C.thatchEdge, under: C.timberDark };
const COPPER: RoofPaints = { top: C.copper, edge: C.timberDark, under: C.timberDark };

/** The four walls of a storey, one after another: each time with +z out of the wall. `reach` is half the wall, `out` how far off the middle it is. */
function walls(k: Kit, w: number, d: number, make: (reach: number, out: number, side: number) => void): void {
  for (let side = 0; side < 4; side++) k.within(0, 0, 0, side * QUARTER, () => make(side % 2 ? d : w, side % 2 ? w : d, side));
}
/** A flat patch on a wall that looks toward +z. */
const patch = (k: Kit, c: Paint, x: number, y: number, z: number, w: number, h: number, shade = 1) => k.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], c, shade);

// ---- The castle.

/** One tower of a castle, storey on storey: half its size and its height at each, and a gable on some of its roofs. `slope` is how high the roof between two storeys climbs. */
function* tower(k: Kit, far: boolean, y: number, storeys: Array<[number, number, number]>, top: number, eaves: number, gables: number, slope = 1.7): Generator<void> {
  const cols = far ? 2 : 8;
  for (let i = 0; i < storeys.length; i++) {
    const [w, d, h] = storeys[i];
    k.box(C.ivory, w * 2, h + 0.4, d * 2, 0, y, 0);
    if (!far)
      walls(k, w, d, (reach, out) => {
        const n = Math.max(2, Math.round(reach / 1.7));
        for (let j = 0; j < n; j++) patch(k, C.hollow, ((j + 0.5) / n - 0.5) * reach * 1.86, y + h * 0.36, out + 0.05, 1.0, h * 0.3);
        patch(k, C.ivoryDim, 0, y, out + 0.04, reach * 2, 0.5);
        patch(k, C.timber, 0, y + h * 0.28, out + 0.06, reach * 1.95, 0.14);
      });
    const next = storeys[i + 1];
    if (!next) {
      k.hipGable({ w: w + eaves, d: d + eaves, y: y + h, rise: top, wallW: w, wallD: d, curl: 0.7, cols, thick: 0.34 }, PLASTERED, C.ivory);
      if (gables)
        for (const s of [1, -1]) {
          // Two golden fishes on the ridge, their tails in the air.
          const x = s * (w + eaves - (d + eaves) * 0.45);
          k.taper(C.gold, 0.6, 0.5, 0.45, 0.4, 0.9, x, y + h + top + 0.2, 0);
          k.taper(C.gold, 0.45, 0.4, 0.9, 0.12, 1.1, x + s * 0.1, y + h + top + 1.1, 0);
        }
      return;
    }
    k.hip({ w: w + eaves, d: d + eaves, y: y + h, w1: next[0], d1: next[1], y1: y + h + slope, curl: 0.55, cols, rows: far ? 1 : 2, thick: 0.34, wallW: w, wallD: d }, PLASTERED);
    // Gables that stand out of the roof: on the front and back of one, on the sides of the next.
    if (i < gables)
      for (const s of [0, 2]) {
        const side = (i % 2 + s) * QUARTER;
        const out = (i % 2 ? w : d) + eaves;
        const wide = Math.min(4.6, (i % 2 ? d : w) * 0.5);
        k.within(0, 0, 0, side, () => k.within(0, 0, out - 2.6, QUARTER, () => k.gable({ w: 2.3, d: wide, y: y + h + 0.35, rise: wide * 0.72, sag: 0.4, curl: 0.2, cols: far ? 1 : 2, rows: far ? 1 : 2, thick: 0.3, under: false, inset: 0.4 }, PLASTERED, C.ivory)));
      }
    y += h + slope - 0.2;
    yield;
  }
}

/** A white wall with a roof of tiles on a stone foot, from one place to another in the thing's own space. */
export function whiteWall(k: Kit, ax: number, az: number, bx: number, bz: number, high = 2.6, stops = true): void {
  const [ya, yb] = [k.floor(ax, az), k.floor(bx, bz)];
  // (Each length runs a hand's breadth into the next, so that no light comes through between them.)
  const long = Math.hypot(bx - ax, bz - az) || 1;
  const [ox, oz] = [((bx - ax) / long) * 0.12, ((bz - az) / long) * 0.12];
  const at = (up: number): [Point, Point] => [[ax - ox, ya + up, az - oz], [bx + ox, yb + up, bz + oz]];
  k.rail(C.stone, ...at(-0.8), 1.5, 1.8);
  k.rail(C.ivory, ...at(1), 0.7, high - 1);
  k.rail(C.tile, ...at(high), 1.5, 0.22);
  k.rail(C.tileDark, ...at(high + 0.22), 0.6, 0.24);
  if (stops) k.stopBox((ax + bx) / 2, (az + bz) / 2, 0.7, Math.hypot(bx - ax, bz - az) / 2, Math.atan2(bx - ax, bz - az));
}

/** A watch tower at a wall's corner. */
export function turret(k: Kit, x: number, z: number, turn: number, s = 1): void {
  k.within(x, k.floor(x, z), z, turn, () => {
    k.stones(5.2 * s, 4.6 * s, 4.2 * s, 3.6 * s, -1.6, 4.4 * s, 4, 3);
    k.box(C.ivory, 7.8 * s, 3.4 * s, 6.6 * s, 0, 2.8 * s, 0);
    walls(k, 3.9 * s, 3.3 * s, (reach, out) => {
      for (const u of [-0.45, 0.45]) patch(k, C.hollow, u * reach, 4.2 * s, out + 0.05, 0.8, 1.1);
    });
    k.hip({ w: 5.2 * s, d: 4.6 * s, y: 6.2 * s, w1: 3 * s, d1: 2.4 * s, y1: 7.3 * s, curl: 0.35, cols: 4, rows: 1, wallW: 3.9 * s, wallD: 3.3 * s }, PLASTERED);
    k.box(C.ivory, 5.6 * s, 2.7 * s, 4.4 * s, 0, 7 * s, 0);
    k.hipGable({ w: 4.1 * s, d: 3.5 * s, y: 9.5 * s, rise: 2.6 * s, wallW: 2.8 * s, wallD: 2.2 * s, curl: 0.4, cols: 4 }, PLASTERED, C.ivory);
    k.stopBox(0, 0, 4.6 * s, 4 * s);
  });
}

/** A gate in a castle's wall: dark timber, tiles over it, the car through its middle along z. `half` is half the way through. */
export function wallGate(k: Kit, half: number, open: boolean): void {
  const w = half + 0.7;
  for (const s of [1, -1]) {
    k.box(C.timberDark, 1.2, 6, 1.6, s * w, -0.4, 0);
    k.box(C.timberDark, 0.6, 4.4, 0.6, s * w, -0.4, -2.2);
    k.stopBox(s * w, -0.6, 0.6, 1.8);
    if (open) k.box(C.black, 0.24, 4.6, half * 0.9, s * (half - 0.1), 0, -half * 0.45 - 0.8);
  }
  if (!open) {
    k.box(C.black, half * 2 + 0.6, 4.8, 0.4, 0, -0.2, 0);
    for (const y of [0.9, 2.4, 3.9]) k.box(C.bronze, half * 2 + 0.4, 0.16, 0.48, 0, y, 0);
    k.stopBox(0, 0, half + 0.4, 0.5);
  }
  k.box(C.timberDark, w * 2 + 2.4, 0.9, 1.3, 0, 5, 0, 0, true);
  k.box(C.ivory, w * 2 + 0.6, 0.9, 0.9, 0, 5.9, 0);
  k.gable({ w: w + 2, d: 2.6, y: 6.5, rise: 1.9, sag: 0.35, curl: 0.35, cols: 6 }, TILED, C.ivory);
}

function* castle(k: Kit, far: boolean): Generator<void> {
  // A platform of fitted stone on the mound, and the keep's own high foot on that.
  k.stones(34, 30, 31, 27, -1, 5, far ? 3 : 14, far ? 1 : 3);
  // (A third higher than it would be: it has to look over the roofs of a street from its far end.)
  k.stones(21, 18.6, 17, 14.6, 4, 9.2, far ? 2 : 10, far ? 1 : 5, C.stonePale);
  if (!far) k.stopBox(0, 0, 33, 29);
  yield;
  yield* tower(k, far, 13.1, [[15.4, 13, 7.8], [13, 10.8, 7], [10.6, 8.7, 6.4], [8, 6.3, 6]], 8.6, 2.6, 3, 2.5);
  yield;
  // Three small towers at the platform's corners, and white galleries from each to the next.
  const small: Array<[number, number, number]> = [[-24, 18, 1], [-24, -18, 1.1], [24, -18, 1]];
  for (const [x, z, s] of small) {
    k.within(x, 0, z, 0, () => {
      const make = tower(k, far, 3.6, [[5.6 * s, 5 * s, 5.4], [4.4 * s, 3.8 * s, 4.2]], 3.4, 1.3, 0);
      while (!make.next().done);
    });
    yield;
  }
  const gallery = (x: number, z: number, long: number, turn: number) =>
    k.within(x, 0, z, turn, () => {
      k.box(C.ivory, long, 4.4, 4.6, 0, 3.8, 0);
      if (!far) for (let i = 0; i < 6; i++) patch(k, C.hollow, ((i + 0.5) / 6 - 0.5) * long, 5.6, 2.35, 0.8, 1.2), k.within(0, 0, 0, Math.PI, () => patch(k, C.hollow, ((i + 0.5) / 6 - 0.5) * long, 5.6, 2.35, 0.8, 1.2));
      k.gable({ w: long / 2, d: 3.4, y: 8.1, rise: 2, cols: far ? 1 : 8, rows: far ? 1 : 2, sag: 0.3 }, PLASTERED);
    });
  gallery(-25, 0, 27, QUARTER);
  gallery(0, -19.5, 38, 0);
  gallery(9, 24.5, 40, 0);
  if (far) return;
  yield;
  // The wall round the foot of the mound, with its towers, and a gate to the south.
  const R = 93;
  const n = 44;
  for (let i = 0; i < n; i++) {
    const [a, b] = [((i + 0.5) / n) * Math.PI * 2, ((i + 1.5) / n) * Math.PI * 2];
    if (i === n - 1) {
      for (const [p, s] of [[a, -1], [b, 1]] as const) whiteWall(k, Math.sin(p) * R, Math.cos(p) * R, s * 4.6, R, 3.4);
      continue;
    }
    whiteWall(k, Math.sin(a) * R, Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * R, 3.4);
    if (i % 11 === 10) yield;
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    turret(k, Math.sin(a) * (R - 1), Math.cos(a) * (R - 1), a, 1.15);
    yield;
  }
  k.within(0, k.floor(0, R), R, 0, () => wallGate(k, 3.4, true));
  // Steps up the mound.
  for (let i = 0; i < 14; i++) {
    const z = 84 - i * 3.2;
    k.box(i % 2 ? C.stone : C.stonePale, 9, 1.6, 3.3, 0, k.floor(0, z) - 0.7, z);
  }
  // The bridge over the inner moat. The gate at its street end is shut: nobody drives into a castle, nor round the gate's posts onto the planks.
  const y = k.floor(0, 146) + 0.2;
  const yard = k.floor(0, 96) + 0.2;
  for (let i = 0; i < 24; i++) {
    const [z0, z1] = [98 + i * 1.8, 98 + (i + 1) * 1.8];
    const h = (z: number) => yard + ((y - yard) * (z - 98)) / 43;
    k.quad([-3, h(z1), z1], [3, h(z1), z1], [3, h(z0), z0], [-3, h(z0), z0], C.plank, i % 2 ? 0.92 : 1.04);
  }
  for (const s of [1, -1]) {
    const [a, b]: [Point, Point] = [[s * 3.1, yard, 98], [s * 3.1, y, 141]];
    k.stopBox(s * 3.4, 121, 0.3, 20);
    k.rail(C.timberDark, [a[0], a[1] - 0.6, a[2]], [b[0], b[1] - 0.6, b[2]], 0.4, 0.75);
    k.rail(C.timberDark, [a[0], a[1] + 0.95, a[2]], [b[0], b[1] + 0.95, b[2]], 0.24, 0.18);
    for (let i = 0; i <= 10; i++) k.box(C.timberDark, 0.24, 1.1, 0.24, a[0], yard + ((y - yard) * i) / 10, 98 + i * 4.3);
    for (let i = 1; i < 5; i++) k.box(C.timberDark, 0.5, 11, 0.5, s * 2.7, y - 11.4, 98 + i * 8.6);
  }
  k.within(0, y - 0.2, 141, 0, () => wallGate(k, 3, false));
}

// ---- Towers.

/** A pagoda of so many roofs, each a little smaller than the one below, and a bronze spire. `tall`: how high its storeys are for their width. */
function* pagoda(k: Kit, far: boolean, storeys: number, half: number, wall: Paint, tall = 1.13): Generator<void> {
  k.footing(C.stone, half + 2.6, half + 2.6, 1.5);
  let y = 1.5;
  const step = half * tall;
  for (let i = 0; i < storeys; i++) {
    const w = half * (1 - 0.075 * i);
    const h = step * 0.62;
    k.box(wall, w * 2, h + 0.5, w * 2, 0, y, 0);
    if (!far) {
      walls(k, w, w, (reach, out) => {
        for (const u of [-1, -0.36, 0.36, 1]) patch(k, C.redDeep, u * (reach - 0.17), y, out + 0.05, 0.34, h);
        patch(k, C.redDeep, 0, y + h * 0.82, out + 0.07, reach * 2, 0.3);
        patch(k, C.timberDark, 0, y + 0.3, out + 0.04, reach * 0.62, h * 0.7);
        if (i) k.rail(C.red, [-reach - 0.75, y + 0.75, out + 0.75], [reach + 0.75, y + 0.75, out + 0.75], 0.14, 0.14);
      });
      if (i) k.box(C.timber, w * 2 + 1.7, 0.2, w * 2 + 1.7, 0, y + 0.02, 0);
    }
    const last = i === storeys - 1;
    const up = half * (1 - 0.075 * (i + 1));
    k.hip({ w: w + half * 0.62, d: w + half * 0.62, y: y + h, w1: last ? 0.3 : up, d1: last ? 0.3 : up, y1: y + h + step * (last ? 0.85 : 0.42), curl: half * 0.13, sag: last ? 0.5 : 0.35, cols: far ? 2 : 6, rows: far && !last ? 1 : 2, thick: 0.3, wallW: w, wallD: w }, TILED);
    y += step + (last ? step * 0.45 : 0);
    yield;
  }
  k.box(C.bronze, 0.9, 0.7, 0.9, 0, y - 0.3, 0);
  k.rod(C.bronze, 0.17, 0.08, half * 2, 0, y, 0, far ? 3 : 6, false);
  if (!far) for (let i = 0; i < 8; i++) k.rod(C.bronze, half * (0.17 - 0.011 * i), half * (0.17 - 0.011 * i), 0.16, 0, y + half * (0.36 + 0.16 * i), 0, 7, true);
  else k.taper(C.bronze, 1.1, 1.1, 0.5, 0.5, half * 1.2, 0, y + half * 0.35, 0);
  k.stopBox(0, 0, half + 2.8, half + 2.8);
}

function* bellTower(k: Kit, far: boolean): Generator<void> {
  k.footing(C.stone, 4.1, 4.1, 0.7);
  k.taper(C.timberDark, 7, 7, 5.6, 5.6, 9, 0, 0.7, 0);
  if (!far)
    walls(k, 3.15, 3.15, (reach, out) => {
      // Boards from post to post, and a barred window high up.
      for (const y of [2.4, 4.8, 7.2]) k.rail(C.timber, [-reach - 0.16, y, out + 0.34 - y * 0.075], [reach + 0.16, y, out + 0.34 - y * 0.075], 0.3, 0.24);
      patch(k, C.timber, 0, 0.8, out + 0.36, 2, 2.6);
      patch(k, C.paper, 0, 5.6, out - 0.02, 1.6, 1.1, 0.9);
    });
  k.hip({ w: 4.8, d: 4.8, y: 9.4, w1: 2.7, d1: 2.7, y1: 10.7, curl: 0.4, cols: far ? 2 : 6, rows: 1, wallW: 2.8, wallD: 2.8 }, COPPER);
  yield;
  // The open top: a rail, four posts, and the bell between them.
  k.box(C.timberDark, 5.4, 1.4, 5.4, 0, 10.3, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(C.timberDark, 0.45, 3.8, 0.45, x * 2.3, 11.6, z * 2.3);
  k.rod(C.bronze, 1.0, 0.82, 1.7, 0, 12.5, 0, far ? 5 : 9, true);
  k.box(C.timberDark, 4.6, 0.3, 0.3, 0, 14.6, 0, 0, true);
  k.hip({ w: 4.4, d: 4.4, y: 15.3, w1: 0.2, d1: 0.2, y1: 18.9, curl: 0.7, sag: 0.5, cols: far ? 2 : 6, wallW: 2.4, wallD: 2.4 }, COPPER);
  k.taper(C.bronze, 0.5, 0.5, 0.1, 0.1, 1.5, 0, 18.7, 0);
  k.stopBox(0, 0, 4.3, 4.3);
}

// ---- Gates.

/** The black gate of the city, over the great avenue at the end of its bridge. */
function* cityGate(k: Kit, far: boolean): Generator<void> {
  const IN = 10.4;
  for (const s of [1, -1]) {
    // Two rows of great posts each side of the way, and a stone foot between them.
    k.box(C.stone, 5.4, 1.4, 8.4, s * (IN + 3), -0.8, 0);
    for (const x of far ? [IN + 0.8] : [IN + 0.8, IN + 5]) for (const z of [-3.2, 0, 3.2]) k.box(C.timberDark, 1.3, 8, 1.3, s * x, 0, z);
    k.box(C.black, 3.4, 7.4, 6.2, s * (IN + 3), 0.4, 0);
    k.stopBox(s * (IN + 3), 0, 3, 4.3);
    if (!far) {
      // Its leaves stand open against the posts, bound with iron.
      k.box(C.black, 0.4, 6.4, 7.4, s * (IN - 0.1), 0.1, -7.2);
      for (const y of [1.2, 3.2, 5.2]) k.box(C.bronze, 0.5, 0.22, 7.2, s * (IN - 0.1), y, -7.2);
      k.stopBox(s * (IN + 0.2), -7.2, 0.4, 3.8);
    }
  }
  k.box(C.timberDark, IN * 2 + 13, 1.5, 7.6, 0, 7.6, 0, 0, true);
  yield;
  // The guard room over the way.
  k.box(C.timberDark, IN * 2 + 11, 1.6, 7.2, 0, 9.1, 0);
  k.box(C.ivory, IN * 2 + 10.4, 2.8, 6.7, 0, 10.7, 0);
  if (!far)
    walls(k, IN + 5.2, 3.35, (reach, out, side) => {
      const n = side % 2 ? 2 : 9;
      for (let i = 0; i < n; i++) patch(k, C.timberDark, ((i + 0.5) / n - 0.5) * reach * 1.94, 11.3, out + 0.05, 1.7, 1.5);
      for (let i = 0; i <= n; i++) patch(k, C.timber, (i / n - 0.5) * reach * 1.96, 10.7, out + 0.07, 0.35, 2.8);
    });
  k.hipGable({ w: IN + 8.4, d: 6.8, y: 13.3, rise: 6.4, wallW: IN + 5.2, wallD: 3.35, curl: 1, cols: far ? 2 : 14, thick: 0.4 }, TILED, C.ivory);
  yield;
  // The wall on either side, and a tower where it ends.
  for (const s of [1, -1]) {
    whiteWall(k, s * (IN + 5.4), 0, s * (IN + 15), 0, 4.6);
    if (far) continue;
    turret(k, s * (IN + 17.5), 0, 0, 0.95);
    yield;
    // Lamps under the guard room.
    for (const x of [3.4, 8]) k.rod(C.lamp, 0.5, 0.5, 1.3, s * x, 5.9, 3.2, 8, true), k.rod(C.black, 0.36, 0.36, 0.16, s * x, 7.2, 3.2, 6, false);
  }
}

/** The great red gate in the sea, on six feet. */
function seaGate(k: Kit, far: boolean): void {
  k.stand(1290, SEA, 110, QUARTER);
  const [half, high] = [9.2, 23];
  k.shrineGate(half, high, 1.05, far ? 0 : 10, C.red, -4);
  for (const s of [1, -1])
    for (const e of [1, -1]) {
      k.rod(C.red, 0.68, 0.6, 15, s * half, -4, e * 5.4, far ? 4 : 8, false);
      k.taper(C.black, 1.9, 1.9, 0.5, 0.5, 0.8, s * half, 11, e * 5.4, 0, !far);
      if (!far) k.rod(C.stoneDark, 0.95, 0.9, 4.9, s * half, -4, e * 5.4, 8, true);
    }
  for (const s of [1, -1]) for (const y of far ? [7.6] : [3.6, 8.2]) k.box(C.red, 0.55, 0.85, 12.6, s * half, y, 0, 0, true);
  if (far) return;
  for (const s of [1, -1]) for (const [e, r] of [[-5.4, 1], [0, 1.5], [5.4, 1]]) k.undo.push(foamRound(...k.world(s * half, e), r));
  // Weed and salt at its feet, and a roof of bark along the top.
  for (const s of [1, -1]) k.rod(C.pineDark, 1.5, 1.45, 5.1, s * half, -4, 0, 10, true);
  k.box(C.goldDim, 3, 3.4, 0.5, 0, high * 0.8, 0);
}

function gateOverRoad(k: Kit, half: number, high: number, r: number, lamps: boolean): void {
  k.shrineGate(half, high, r, 10, C.red, -1.2);
  const y = high * 0.72;
  k.rope([-half + r, y, r * 0.2], [half - r, y, r * 0.2], half * 0.13, r * 0.55, 5);
  if (lamps) for (const s of [1, -1]) k.stoneLantern(s * (half + 3), k.floor(s * (half + 3), 2.4), 2.4, 3.2);
}

/** One of the thousand gates, for making a hundred of: `n` as for every shrine gate. Six metres through and five high. */
export function smallGate(k: Kit, n: number): void {
  const [half, high, r] = [3.35, 5.6, 0.24];
  for (const s of [1, -1]) {
    k.rod(C.red, r, r * 0.92, high - 0.3, s * half, -0.4, 0, n || 3, false);
    if (n) k.rod(C.black, r * 1.25, r * 1.2, 0.95, s * half, -0.4, 0, n, false);
  }
  k.box(C.red, half * 2 + 1.1, 0.3, 0.2, 0, high - 1, 0, 0, n > 0);
  k.box(C.red, half * 2 + 1.7, 0.28, 0.3, 0, high - 0.35, 0, 0, n > 0);
  k.box(C.black, half * 2 + 2, 0.16, 0.44, 0, high - 0.07, 0);
}

// ---- Temples and shrines.

/** The temple on its stage: a hall on the hillside, and before it a floor on a forest of posts. Downhill is +z. */
function* stageTemple(k: Kit, far: boolean): Generator<void> {
  const FLOOR = 11.5;
  const [halfX, front] = [15, 16];
  // The posts, and the timbers that tie them.
  const xs = far ? [-14.4, 0, 14.4] : [-14.4, -10.3, -6.2, -2.1, 2.1, 6.2, 10.3, 14.4];
  const zs = far ? [15.2] : [15.2, 10.8, 6.4, 2, -2.4];
  for (const z of zs) {
    for (const x of xs) {
      const y = k.floor(x, z);
      if (FLOOR - y > 0.6) far ? k.box(C.timber, 1, FLOOR - y + 1, 1, x, y - 1, z) : k.rod(C.timber, 0.42, 0.38, FLOOR - y + 0.6, x, y - 0.6, z, 5, false);
    }
    yield;
  }
  const low = k.floor(0, front);
  for (let y = FLOOR - 4.2; y > low + 1; y -= 4.2) {
    for (const z of far ? [15.2] : [15.2, 10.8]) if (k.floor(0, z) < y) k.box(C.timberPale, halfX * 2 - 0.4, 0.42, 0.3, 0, y, z, 0, !far);
    for (const x of far ? [-14.4, 14.4] : xs) {
      // (Each runs back only as far as the hillside.)
      let back = 15.2;
      while (back > -6 && k.floor(x, back) < y) back -= 2.2;
      if (back < 13) k.box(C.timberPale, 0.3, 0.42, 15.6 - back, x, y - 0.4, (15.6 + back) / 2);
    }
  }
  yield;
  // The stage and its rail.
  k.box(C.plank, halfX * 2 + 1.2, 0.6, front + 6, 0, FLOOR - 0.1, front / 2 - 2.6, 0, true);
  for (const s of [1, -1]) {
    k.rail(C.timber, [s * halfX, FLOOR + 1.5, 4], [s * halfX, FLOOR + 1.5, front - 0.2], 0.24, 0.2);
    if (!far) for (let z = 5; z < front; z += 2.6) k.box(C.timber, 0.24, 1.3, 0.24, s * halfX, FLOOR + 0.4, z);
  }
  k.rail(C.timber, [-halfX, FLOOR + 1.5, front - 0.2], [halfX, FLOOR + 1.5, front - 0.2], 0.24, 0.2);
  if (!far) for (let x = -halfX; x <= halfX; x += 2.5) k.box(C.timber, 0.24, 1.3, 0.24, x, FLOOR + 0.4, front - 0.2);
  // The hall: red posts, white between them, open to the front under a wide roof of bark.
  const [w, d, z] = [12.5, 7.5, -4];
  k.within(0, 0, z, 0, () => {
    k.footing(C.stone, w + 1, d + 0.5, FLOOR + 0.4, 0, 12);
    k.box(C.ivory, w * 2, 6, d * 2, 0, FLOOR + 0.4, 0);
    walls(k, w, d, (reach, out, side) => {
      if (side === 0) patch(k, C.hollow, 0, FLOOR + 0.5, out + 0.04, reach * 1.9, 4.6);
      if (far) return;
      const n = Math.round(reach / 2);
      for (let i = 0; i <= n; i++) k.box(C.red, 0.5, 5.9, 0.5, (i / n - 0.5) * reach * 1.96, FLOOR + 0.4, out + 0.2);
      patch(k, C.redDeep, 0, FLOOR + 5.2, out + 0.1, reach * 2, 0.5);
      if (side === 0) for (const u of [-0.5, -0.17, 0.17, 0.5]) k.rod(C.lamp, 0.36, 0.36, 0.95, u * reach * 1.4, FLOOR + 3.6, out + 0.7, 7, true);
    });
    k.hipGable({ w: w + 4.2, d: d + 4.2, y: FLOOR + 6.3, rise: 9, wallW: w, wallD: d, curl: 1.2, cols: far ? 2 : 12, thick: 0.6, hipped: 0.5 }, BARK, C.redDeep);
  });
}

/** The old pine and its shrine beside the highway, on a terrace of stone with steps up to it. */
function* oldPine(k: Kit, far: boolean): Generator<void> {
  k.stones(7, 6.4, 6.4, 5.8, -0.8, 3.4, far ? 2 : 8, far ? 1 : 3);
  k.box(C.moss, 12.2, 0.12, 11, 0, 2.6, 0);
  if (!far) {
    for (let i = 0; i < 9; i++) k.box(i % 2 ? C.stonePale : C.stone, 3, 0.3 * (i + 1), 0.46, 0, -0.1, 6.2 + (8 - i) * 0.44);
    k.within(0, 0, 11.6, 0, () => k.shrineGate(2.1, 5, 0.24, 8));
    for (const s of [1, -1]) k.stoneLantern(s * 2.6, 2.7, 4.6, 2, false);
    k.stopBox(0, 0, 7, 6.4);
    k.stopBox(0, 8, 1.7, 2);
  }
  yield;
  k.within(2.2, 2.7, -2, 0, () => {
    k.box(C.stone, 5.6, 0.5, 4.6, 0, 0, 0);
    k.box(C.ivory, 4.4, 2.8, 3.4, 0, 0.5, 0);
    patch(k, C.hollow, 0, 0.6, 1.75, 2, 2);
    if (!far) for (const x of [-2.1, -0.95, 0.95, 2.1]) k.box(C.red, 0.26, 2.7, 0.26, x, 0.5, 1.8);
    k.hipGable({ w: 3.7, d: 3.1, y: 3.2, rise: 2.7, wallW: 2.2, wallD: 1.7, curl: 0.4, cols: far ? 2 : 6 }, TILED, C.ivory);
  });
  k.pineTree(-3.2, 2.6, -1.2, 21, 7, far ? 4 : 8);
  if (far) return;
  k.rod(C.rope, 1.0, 1.0, 0.45, -3.05, 4.4, -1.1, 8, true);
}

/** The gold pavilion at the edge of its pond, seen across the water from the road. */
function* goldPavilion(k: Kit, far: boolean): Generator<void> {
  // The pond, as a sheet of still water with a rim of stones.
  const n = far ? 8 : 16;
  let level = 0;
  const rim = (i: number, s = 1): Point => {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5);
    return [Math.sin(a) * 15.5 * r * s, level, 2 + Math.cos(a) * 14 * r * s];
  };
  // (As high as the highest of its banks, so that no ground stands out of it.)
  for (let i = 0; i < 16; i++) for (const s of [0.3, 0.65, 1]) level = Math.max(level, k.floor(rim((i * n) / 16, s)[0], rim((i * n) / 16, s)[2]) + 0.1);
  for (let i = 0; i < n; i++) k.tri(rim(i), rim(i + 1), [0, level, 2], C.water);
  if (!far)
    for (let i = 0; i < 34; i++) {
      const [x, , z] = rim((i / 34) * n, 1.02);
      k.rock(C.stone, x, k.floor(x, z) - 0.4, z, 1 + chance(i, 1), level + 0.8 + 0.8 * chance(i, 2), 0.9 + 0.6 * chance(i, 3), i, 5, 2, 0.3, C.moss);
    }
  k.stopBox(0, 2, 13, 11);
  yield;
  k.within(0, 0, -7, 0, () => {
    k.box(C.stonePale, 15, 1, 12.6, 0, -0.3, 0);
    // Below, plain timber and paper behind an open veranda; above, two storeys of soft old gold.
    k.box(C.ivory, 11, 3.6, 8.6, 0, 0.7, 0);
    if (!far) {
      walls(k, 5.5, 4.3, (reach, out) => {
        for (const u of [-0.5, 0, 0.5]) patch(k, C.timber, u * reach, 0.8, out + 0.04, reach * 0.34, 2.6);
      });
      for (const z of [-5.4, 5.4]) for (let x = -6.4; x < 6.6; x += 3.2) k.box(C.timber, 0.28, 3.6, 0.28, x, 0.7, z);
    }
    k.hip({ w: 7.8, d: 6.6, y: 4.3, w1: 5.6, d1: 4.4, y1: 5.1, curl: 0.35, cols: far ? 2 : 6, rows: 1, thick: 0.28, wallW: 5.5, wallD: 4.3 }, BARK);
    const storey = (w: number, d: number, y: number, h: number) => {
      k.box(C.gold, w * 2, h, d * 2, 0, y, 0);
      if (far) return;
      k.box(C.goldDim, w * 2 + 1.9, 0.2, d * 2 + 1.9, 0, y + 0.1, 0, 0, true);
      walls(k, w, d, (reach, out) => {
        k.rail(C.gold, [-reach - 0.85, y + 0.95, out + 0.85], [reach + 0.85, y + 0.95, out + 0.85], 0.12, 0.12);
        for (const u of [-0.95, -0.32, 0.32, 0.95]) patch(k, C.goldDim, u * reach, y, out + 0.05, 0.24, h);
        patch(k, C.timber, 0, y + 0.4, out + 0.04, reach * 0.5, h * 0.7);
      });
    };
    storey(5.2, 4.1, 5, 3.1);
    k.hip({ w: 7.4, d: 6.3, y: 8.1, w1: 3.4, d1: 3.2, y1: 9.6, curl: 0.5, cols: far ? 2 : 6, rows: 2, thick: 0.28, wallW: 5.2, wallD: 4.1 }, BARK);
    storey(3.2, 3, 9.3, 2.9);
    k.hip({ w: 5.2, d: 5, y: 12.2, w1: 0.2, d1: 0.2, y1: 14.6, curl: 0.6, sag: 0.5, cols: far ? 2 : 6, rows: 2, thick: 0.28, wallW: 3.2, wallD: 3 }, BARK);
    // A golden bird on the top of it.
    k.taper(C.gold, 0.3, 0.3, 0.2, 0.2, 0.8, 0, 14.4, 0);
    k.taper(C.gold, 0.3, 0.9, 0.1, 0.5, 0.6, 0, 15.1, 0);
    if (!far) for (const s of [1, -1]) k.sheet([0, 15.3, 0], [s * 0.9, 16, -0.3], [s * 0.7, 16.1, -0.6], [0, 15.6, -0.3], C.gold);
  });
  yield;
  if (far) return;
  k.pineTree(-13, 0, -9, 9, 3, 5);
  k.pineTree(12.5, 0, -8, 7.5, 5, 5);
  k.rock(C.stone, 8, -0.2, 6, 2.2, 1.1, 1.6, 77, 6, 2, 0.3, C.moss);
  k.pineTree(8, 0.6, 6, 3.4, 9, 3);
}

// ---- Rock and water.

/** The long fall: a wall of rock built out from the hillside, the river over its lip, and a way behind the water. Downhill is +z. */
function* waterfall(k: Kit, far: boolean): Generator<void> {
  const cols = far ? 8 : 18;
  const rows = far ? 3 : 7;
  const [WIDE, TOP] = [43, 37];
  const LIP = 5.5;
  const at = (i: number, j: number): Point => {
    const u = (i / cols) * 2 - 1;
    const v = j / rows;
    // Lower to both sides, where the hill takes over, with a notch in the middle that the river runs through.
    const brow = TOP * (1 - 0.72 * Math.abs(u) ** 2.6) + 4 * (chance(i, 3, 1) - 0.4) * Math.min(1, Math.abs(u) * 5);
    const x = u * WIDE + (j && j < rows ? 2.4 * (chance(i, j, 2) - 0.5) : 0);
    const y = -9 + (brow + 9) * v;
    const z = -1.5 - 6.5 * v - 9 * u * u + (j < rows ? 3.6 * (chance(i, j, 4) - 0.5) : 0) + (Math.abs(u) < 0.2 ? -1.6 : 0);
    return [x, y, z];
  };
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const shade = 0.78 + 0.34 * chance(i * 3 + j, j * 5, 7);
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const tone = j === rows - 1 && !far && chance(i, 9) > 0.45 ? C.moss : j % 3 === 1 ? C.stoneDark : C.stone;
      k.tri(a, b, c, tone, shade);
      k.tri(a, c, d, tone, shade * (0.92 + 0.14 * chance(i, j, 8)));
    }
    // Its top runs back into the hill.
    const [a, b] = [at(i, rows), at(i + 1, rows)];
    const back = (p: Point): Point => [p[0], Math.max(p[1] + 0.4, k.floor(p[0], -58)) - 0.6, -58];
    k.quad(a, b, back(b), back(a), C.moss, 0.9 + 0.15 * chance(i, 5));
    if (i % 6 === 5) yield;
  }
  if (!far) for (let i = -3; i < 4; i++) k.stopBox(i * 11, -3.5 - 9 * ((i * 11) / WIDE) ** 2, 5.6, 2.6, -Math.sign(i) * 0.12 * Math.abs(i));
  // The river to the lip, then out and down in one long sheet.
  k.quad([-LIP, TOP - 0.9, -7], [LIP, TOP - 0.9, -7], [LIP * 0.8, TOP + 0.9, -50], [-LIP * 0.8, TOP + 0.9, -50], C.water);
  const drops = far ? 3 : 9;
  const strips = far ? 2 : 4;
  // (Wrapped round the lip, its two sides further back than its middle: the road that passes it sees it from beside, where a flat sheet is a line.)
  const fall = (u: number, v: number): Point => {
    const t = Math.sqrt(v);
    return [u * (LIP + 1.4 * v), TOP - 0.9 - (TOP + 5.5) * v, -7 + 15 * t - 5.5 * u * u * Math.min(1, 0.4 + v * 2) + (far ? 0 : 0.5 * Math.sin(u * 7 + v * 4))];
  };
  for (let j = 0; j < drops; j++) for (let i = 0; i < strips; i++) k.sheet(fall((i / strips) * 2 - 1, (j + 1) / drops), fall(((i + 1) / strips) * 2 - 1, (j + 1) / drops), fall(((i + 1) / strips) * 2 - 1, j / drops), fall((i / strips) * 2 - 1, j / drops), C.fall, 1);
  yield;
  // Where it lands: white water down the bank into the pool, and boulders.
  if (!far) {
    const run = (u: number, v: number): Point => {
      const [x, z] = [u * (7.6 - 1.6 * v + 0.8 * Math.sin(v * 9 + u)), 4 + 16 * v];
      return [x, k.floor(x, z) + 0.45 * (1 - u * u) - 0.05, z];
    };
    for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) k.quad(run(i / 2 - 1, (j + 1) / 6), run((i + 1) / 2 - 1, (j + 1) / 6), run((i + 1) / 2 - 1, j / 6), run(i / 2 - 1, j / 6), C.fall);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      k.pad(C.fall, C.fall, Math.sin(a) * 6, k.floor(0, 21) + 0.3, 20 + Math.cos(a) * 3, 2.4 + chance(i, 4), 1.5 + chance(i, 6), 6, i);
    }
    for (const [x, z, r] of [[-11, 9, 2.6], [11.5, 11, 3], [-14, 15, 1.8], [13, 17, 1.7], [-8.6, 19, 1.4], [9, 20, 1.6]]) k.rock(C.stoneDark, x, k.floor(x, z) - 0.8, z, r, r * 1.05, r * 0.9, x + z, 6, 3, 0.35, C.moss), k.stopPost(x, z, r * 0.8);
  }
  // The rope that is hung across the top of a fall that is prayed to.
  k.rope([-LIP - 2.4, TOP + 1, -6.6], [LIP + 2.4, TOP + 1, -6.6], 1.4, far ? 0.7 : 0.5, far ? 0 : 4);
  for (const [x, h] of far ? [[-14, 12], [15, 11]] : [[-10, 9], [-19, 12], [-29, 10], [12, 11], [23, 12], [32, 9]]) k.pineTree(x, k.floor(x, -24) + 1, -24, h, x, far ? 2 : 5);
}

function sheer(k: Kit, x: number, z: number, r: number, high: number, seed: number, far: boolean, top: Paint = C.moss): void {
  k.rock(C.stoneDark, x, -4, z, r, high + 4, r * 0.86, seed, far ? 6 : 9, far ? 2 : 5, 0.36, top);
}
/** Islands with pines on them, off the harbour. */
function* pineIslands(k: Kit, far: boolean): Generator<void> {
  k.stand(1290, SEA, -1420);
  const isles: Array<[number, number, number, number]> = [[-66, 38, 17, 11], [-28, -30, 26, 18], [30, 30, 21, 15], [62, -44, 30, 21], [98, 26, 15, 12], [-96, -62, 13, 10], [6, 82, 14, 9], [-4, -92, 18, 13]];
  for (let i = 0; i < isles.length; i++) {
    const [x, z, r, high] = isles[i];
    sheer(k, x, z, r, high, i * 7 + 3, far);
    // (A skirt where the sea has eaten its foot away.)
    if (!far) k.rock(C.basalt, x, -4, z, r * 0.86, 5.5, r * 0.76, i + 50, 8, 1, 0.3);
    const trees = Math.round(r / 6.5);
    for (let t = 0; t < trees; t++) {
      const a = t * 2.4 + i;
      const off = t ? r * 0.36 : 0;
      k.pineTree(x + Math.sin(a) * off, high * (t ? 0.76 : 0.94), z + Math.cos(a) * off * 0.86, 10 + 6 * chance(i, t), i * 9 + t, far ? 2 : 4);
    }
    yield;
  }
  if (!far) k.within(30, 13, 41, 0, () => k.shrineGate(2.4, 5.4, 0.28, 6));
}
/** Two rocks in the sea, tied to each other with a rope of straw. */
function* ropeRocks(k: Kit, far: boolean): Generator<void> {
  k.stand(1568, SEA, 905, (-107 * Math.PI) / 180);
  sheer(k, -10, 0, 12, 23, 11, far, C.stone);
  sheer(k, 14, 1, 8, 17, 23, far, C.stone);
  yield;
  k.rope([-3, 17, 1], [11.5, 14, 1], 1.8, 0.95, 0);
  if (far) return;
  for (let i = 1; i < 5; i++) {
    // (Its streamers are large ones: they are read from the headland.)
    const t = i / 5;
    const [x, y] = [-3 + 14.5 * t, 17 - 3 * t - 7.2 * t * (1 - t)];
    for (let j = 0; j < 3; j++) k.sheet([x - 0.5 + (j % 2) * 0.4, y - 1.3 - j, 1], [x + 0.4 + (j % 2) * 0.4, y - 1.3 - j, 1], [x + 0.4 + (j % 2) * 0.4, y - 0.3 - j, 1], [x - 0.5 + (j % 2) * 0.4, y - 0.3 - j, 1], C.paper);
  }
  for (const x of [-9.7, 14]) k.rod(C.rope, x < 0 ? 8.4 : 6, x < 0 ? 8.1 : 5.7, 1, x, x < 0 ? 16.2 : 13.2, 0.4, 9, false);
  k.within(-10, 22, 0, 0, () => k.shrineGate(1.7, 4.2, 0.22, 6));
  k.pineTree(-13, 19, -2, 6, 3, 3);
}

/** A long low sea cave, or a hollow in old lava, or a house of earth: rock with a way through it along z. */
export function hollow(k: Kit, half: number, high: number, long: number, out: Paint, seed: number, top?: Paint): void {
  const [n, m] = [9, 4];
  const at = (i: number, j: number, grow: number): Point => {
    const a = (i / n) * Math.PI - QUARTER;
    const rough = grow ? 0.75 + 0.5 * chance(seed + i, j, 3) : 0.95 + 0.1 * chance(seed + i, j, 5);
    const taper = grow && (j === 0 || j === m) ? 0.55 : 1;
    const r = 1 + (grow / half) * rough * taper;
    const z = (j / m - 0.5) * long;
    const x = Math.sin(a) * half * r;
    return [x, i === 0 || i === n ? k.floor(x, z) - 1 : Math.cos(a) * high * (1 + (grow / high) * rough * taper * 0.8), z];
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const shade = 0.82 + 0.3 * chance(seed + i, j, 7);
      const tone = top && i > 1 && i < n - 2 ? top : out;
      k.quad(at(i, j + 1, 3.4), at(i + 1, j + 1, 3.4), at(i + 1, j, 3.4), at(i, j, 3.4), tone, shade);
      k.quad(at(i, j, 0), at(i + 1, j, 0), at(i + 1, j + 1, 0), at(i, j + 1, 0), C.stoneDark, 0.5);
    }
    k.quad(at(i, m, 0), at(i + 1, m, 0), at(i + 1, m, 3.4), at(i, m, 3.4), out, 0.9 + 0.15 * chance(i, seed));
    k.quad(at(i, 0, 3.4), at(i + 1, 0, 3.4), at(i + 1, 0, 0), at(i, 0, 0), out, 0.8 + 0.15 * chance(i, seed));
  }
  for (const s of [1, -1]) k.stopBox(s * (half + 1.5), 0, 1.6, long / 2);
}

/** A trader of the coast at her moorings: a deep hull that climbs to both ends, one mast, and her sail hung out to dry: that is what is seen of her from the street, over the quay's edge. Her bow is toward +z. */
function harbourShip(k: Kit): void {
  k.stand(k.world(0, 0)[0], SEA, k.world(0, 0)[1], k.facing);
  // [along, half her width at the rail, the rail's height, half her width at the water]
  const ribs = [[-9.5, 2.1, 4.6, 1.2], [-6, 2.9, 3, 2.1], [0, 3.1, 2.3, 2.4], [5, 2.5, 2.8, 1.5], [8.6, 0.9, 4.3, 0.3], [9.8, 0.1, 5.2, 0.1]];
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [[z0, w0, y0, b0], [z1, w1, y1, b1]] = [ribs[i], ribs[i + 1]];
    for (const s of [1, -1]) {
      const [a, b, c, d]: Point[] = [[s * b0, -0.8, z0], [s * b1, -0.8, z1], [s * w1, y1, z1], [s * w0, y0, z0]];
      const [e, f]: Point[] = [[s * w1, y1 - 0.7, z1], [s * w0, y0 - 0.7, z0]];
      // (Her planks, and a paler strake under the rail, seen from inside as well.)
      if (s > 0) k.quad(b, a, f, e, C.timber);
      else k.quad(a, b, e, f, C.timber);
      k.sheet(f, e, c, d, C.timberPale);
    }
    k.quad([-w0, y0 - 0.7, z0], [w0, y0 - 0.7, z0], [w1, y1 - 0.7, z1], [-w1, y1 - 0.7, z1], C.plank);
  }
  k.quad([-1.2, -0.8, -9.5], [1.2, -0.8, -9.5], [2.1, 4.6, -9.5], [-2.1, 4.6, -9.5], C.timber, 0.9);
  k.quad([2.1, 4.6, -9.5], [1.2, -0.8, -9.5], [-1.2, -0.8, -9.5], [-2.1, 4.6, -9.5], C.timber, 0.9);
  // The house on her stern, bales on her deck, and the mast.
  k.box(C.ivoryDim, 3.6, 1.7, 3.4, 0, 2.2, -6);
  k.gable({ w: 2.1, d: 2.3, y: 3.9, rise: 0.8, cols: 2, rows: 1, thick: 0.14 }, BARK, C.timber);
  for (const [x, z] of [[-1, 2.6], [0.9, 3.1], [0, 4.4]]) k.box(C.rope, 1.6, 1.3, 1.2, x, 1.7, z, x);
  k.rod(C.timberPale, 0.32, 0.2, 17, 0, 1.4, -1, 6, true);
  k.beam(C.timberPale, [-5.4, 17, -0.5], [5.4, 17, -0.5], 0.26, 0.26);
  // (Five lengths of cloth, fuller below than above.)
  const sail = (i: number, up: number): Point => [i * 2 - 5, 16.9 - 8.4 * up, -0.4 + 2.2 * Math.sin(up * 2.2) * (1 - 0.12 * Math.abs(i - 2.5))];
  for (let i = 0; i < 5; i++) for (const up of [0, 0.5]) k.sheet(sail(i, up + 0.5), sail(i + 1, up + 0.5), sail(i + 1, up), sail(i, up), i % 2 ? C.ivoryDim : C.ivory);
  for (const z of [-9.2, 8.8]) k.beam(C.rope, [0, 18.2, -1], [0, 4.6, z], 0.07, 0.07, false);
}

// ---- The cliff shrine.

/** The hall at the foot of the rock, open to whoever comes up the road, with a lantern at each side of its steps. */
function cliffShrine(k: Kit): void {
  const [w, d] = [5, 3.4];
  k.footing(C.stone, w + 1, d + 1, 1.2);
  for (let i = 0; i < 3; i++) k.box(i % 2 ? C.stonePale : C.stone, 4, 0.4 * (i + 1), 0.6, 0, 0, d + 2.6 - i * 0.6);
  k.box(C.ivory, w * 2, 3.8, d * 2, 0, 1.2, 0);
  walls(k, w, d, (reach, out, side) => {
    if (side === 0) patch(k, C.hollow, 0, 1.3, out + 0.04, reach * 1.5, 3);
    const n = Math.round(reach / 1.6);
    for (let i = 0; i <= n; i++) k.box(C.red, 0.36, 3.8, 0.36, (i / n - 0.5) * reach * 1.96, 1.2, out + 0.12);
  });
  k.rope([-w * 0.8, 4.7, d + 0.6], [w * 0.8, 4.7, d + 0.6], 0.5, 0.32, 5);
  k.hipGable({ w: w + 2.2, d: d + 2.2, y: 5, rise: 4.6, wallW: w, wallD: d, curl: 0.7, cols: 8, thick: 0.36 }, COPPER, C.redDeep);
  for (const s of [1, -1]) k.stoneLantern(s * (w + 1.4), k.floor(s * (w + 1.4), d + 3) - 0.1, d + 3, 2.9);
  k.stopBox(0, 0.6, w + 1, d + 2.4);
}
/** On the rock's very point: a red hall no larger than a cart, on a floor of planks that stands out over the drop. */
function cliffTop(k: Kit): void {
  const top = 1.6;
  for (const x of [-3.8, 0, 3.8]) for (const z of [-3.8, 0, 3.8]) {
    const y = Math.max(-9, k.floor(x, z));
    k.rod(C.timber, 0.24, 0.2, top - y + 0.4, x, y - 0.4, z, 5, false);
  }
  k.box(C.plank, 9, 0.35, 9, 0, top, 0, 0, true);
  walls(k, 4.3, 4.3, (reach, out) => {
    k.rail(C.red, [-reach, top + 1.2, out], [reach, top + 1.2, out], 0.16, 0.16);
    for (let u = -reach; u < reach - 0.1; u += reach) k.box(C.red, 0.22, 1.1, 0.22, u, top + 0.3, out);
  });
  k.box(C.red, 3.8, 3, 3.2, 0, top + 0.35, -0.6);
  patch(k, C.hollow, 0, top + 0.5, 1.05, 1.8, 2.2);
  k.hipGable({ w: 3.7, d: 3.4, y: top + 3.3, rise: 3.6, wallW: 1.9, wallD: 1.6, curl: 0.55, cols: 6 }, COPPER, C.redDeep);
}

// ---- Smaller sights.

/** A roof on posts with a bench under it; a red cloth on the bench and a red parasol beside it say that there is tea. */
export function teaHouse(k: Kit, w: number, d: number, roof: RoofPaints = THATCH, open = false): void {
  k.footing(C.stone, w, d, 0.25);
  if (!open) {
    k.box(C.ivory, w * 2 - 0.8, 2.6, d * 0.9, 0, 0.25, -d * 0.45);
    patch(k, C.hollow, -w * 0.3, 0.3, 0.02, w * 0.7, 2.1);
    patch(k, C.paper, w * 0.45, 0.9, 0.02, w * 0.6, 1.4);
  }
  for (const x of [-1, 1]) for (const z of open ? [-1, 1] : [1]) k.box(C.timber, 0.24, 2.7, 0.24, x * (w - 0.3), 0.2, z * (d - 0.3)), k.stopPost(x * (w - 0.3), z * (d - 0.3), 0.2);
  k.hipGable({ w: w + 0.9, d: d + 0.9, y: 2.8, rise: d * 0.95, wallW: w - 0.4, wallD: d - 0.4, curl: 0.15, cols: 6, thick: 0.34 }, roof, C.ivoryDim);
  for (const x of [-0.5, 0.5]) {
    k.box(C.timber, w * 0.72, 0.36, 0.9, x * w, 0.25, d - 0.9);
    k.box(C.cloth, w * 0.74, 0.08, 0.96, x * w, 0.61, d - 0.9);
  }
  k.rod(C.lamp, 0.24, 0.24, 0.66, w - 0.3, 1.9, d + 0.25, 7, true);
  if (!open) k.stopBox(0, -d * 0.45, w - 0.4, d * 0.5);
}
export function parasol(k: Kit, x: number, z: number, high = 2.9): void {
  const y = k.floor(x, z);
  k.rod(C.timber, 0.06, 0.05, high, x, y, z, 5, false);
  k.rod(C.cloth, 1.75, 0.05, 0.7, x, y + high - 0.5, z, 10, false);
  k.rod(C.redDeep, 0.05, 1.75, 0.02, x, y + high - 0.52, z, 10, false);
}
/** A maple: green, and red in autumn. */
function maple(k: Kit, x: number, z: number, high: number, seed: number): void {
  const y = k.floor(x, z);
  k.rod(C.timberDark, high * 0.035, high * 0.02, high * 0.6, x, y - 0.3, z, 5, false, high * 0.06);
  for (let i = 0; i < 4; i++) k.pad(C.maple, C.mapleLow, x + Math.sin(i * 1.7 + seed) * high * 0.2, y + high * (0.48 + 0.12 * i), z + Math.cos(i * 1.7 + seed) * high * 0.2, high * (0.34 - 0.045 * i), high * 0.27, 7, seed + i);
}
function hairpins(k: Kit): void {
  teaHouse(k, 4, 2.6, THATCH);
  parasol(k, -5.6, 2.6);
  maple(k, 7, -2, 7.5, 1);
  maple(k, -7.4, -3.4, 9, 2);
  maple(k, 1.5, -6.5, 8, 3);
}
function riceSteps(k: Kit): void {
  k.box(C.timber, 4.4, 2.2, 3.4, 0, -0.2, 0);
  k.gable({ w: 3.2, d: 2.8, y: 1.9, rise: 2.7, cols: 4 }, THATCH, C.timber);
  // Straw hung up to dry.
  for (const [x, z] of [[-7, 3], [7.5, -2], [6.5, 5]]) {
    const y = k.floor(x, z);
    for (const s of [-1.9, 1.9]) k.box(C.timber, 0.12, 1.9, 0.12, x + s, y, z);
    k.within(x, y, z, 0, () => k.gable({ w: 2, d: 0.55, y: 0.7, rise: 1.15, cols: 5, rows: 1, thick: 0.1 }, { top: C.rope, edge: C.thatch, under: C.thatchEdge }, C.thatch));
  }
  k.stopBox(0, 0, 2.3, 1.8);
}

/** Tea in clipped rows that follow the hill, with a path between two halves of them. */
function* teaHills(k: Kit, _far: boolean, _site: Site, land: ValleyLand): Generator<void> {
  const [halfX, halfZ] = [50, 63];
  const LONG = 10;
  for (let z = -halfZ, r = 0; z <= halfZ; z += 4.6, r++) {
    for (let x = -halfX; x < halfX; x += LONG) {
      if (Math.abs(x + LONG / 2) < LONG) continue;
      const [wx, wz] = k.world(x + LONG / 2, z);
      if (offRoad(land, wx, wz) < 7) continue;
      const [a, b] = [k.floor(x, z), k.floor(x + LONG, z)];
      const p = (e: number, side: number, up: number): Point => [x + LONG * e, (e ? b : a) + up, z + side];
      const shade = 0.94 + 0.12 * chance(r, x);
      k.quad(p(0, 1.1, -0.2), p(1, 1.1, -0.2), p(1, 0.7, 0.9), p(0, 0.7, 0.9), C.leafDark, shade);
      k.quad(p(0, 0.7, 0.9), p(1, 0.7, 0.9), p(1, -0.7, 0.9), p(0, -0.7, 0.9), C.leaf, shade);
      k.quad(p(1, -1.1, -0.2), p(0, -1.1, -0.2), p(0, -0.7, 0.9), p(1, -0.7, 0.9), C.leafDark, shade);
      if (x + LONG >= halfX || Math.abs(x + LONG * 1.5) < LONG) k.quad(p(1, 1.1, -0.2), p(1, -1.1, -0.2), p(1, -0.7, 0.9), p(1, 0.7, 0.9), C.leafDark, 0.9);
      if (x === -halfX || Math.abs(x - LONG / 2) < LONG) k.quad(p(0, -1.1, -0.2), p(0, 1.1, -0.2), p(0, 0.7, 0.9), p(0, -0.7, 0.9), C.leafDark, 0.9);
    }
    if (r % 7 === 6) yield;
  }
  k.within(0, k.floor(0, 0), 0, 0, () => teaHouse(k, 3, 2, THATCH, true));
}

/** Hot water run through wooden channels to cool it, side by side, into a green pool. */
function springField(k: Kit): void {
  const at = Math.max(k.floor(-14, 0), k.floor(14, 0), 0) + 0.3;
  k.footing(C.stone, 14.6, 7.4, at);
  k.box(C.timberPale, 26, 0.5, 12.6, 0, at, 0);
  // Nine channels, each on its trestles, sloping to the pool.
  for (let i = 0; i < 9; i++) {
    const z = (i - 4) * 1.32;
    const y = at + 1.35;
    k.beam(C.timberPale, [-12, y, z], [4.6, y - 0.5, z], 1.05, 0.34, true, i % 2 ? 0.94 : 1.04);
    k.quad([-11.9, y + 0.19, z + 0.36], [4.6, y - 0.31, z + 0.36], [4.6, y - 0.31, z - 0.36], [-11.9, y + 0.19, z - 0.36], C.hot);
    k.sheet([4.75, at + 0.5, z + 0.36], [4.75, at + 0.5, z - 0.36], [4.65, y - 0.32, z - 0.36], [4.65, y - 0.32, z + 0.36], C.fall);
  }
  for (const x of [-11, -5, 1, 4]) k.box(C.timber, 0.4, 0.8, 11.6, x, at + 0.3, 0);
  k.quad([4.7, at + 0.56, 6], [12.6, at + 0.56, 6], [12.6, at + 0.56, -6], [4.7, at + 0.56, -6], C.hot);
  // A rail all round, with lamps at its corners.
  walls(k, 14, 6.9, (reach, out) => {
    k.rail(C.timber, [-reach, at + 0.8, out], [reach, at + 0.8, out], 0.14, 0.14);
    for (let u = -reach; u < reach - 0.1; u += 2.8) k.box(C.timber, 0.2, 1, 0.2, u, at, out);
    k.box(C.timberDark, 0.3, 2.5, 0.3, reach, at, out);
    k.box(C.lamp, 0.6, 0.7, 0.6, reach, at + 2.5, out);
    k.hip({ w: 0.6, d: 0.6, y: at + 3.2, w1: 0.05, d1: 0.05, y1: at + 3.6, cols: 1, rows: 1, thick: 0.08 }, BARK);
  });
  k.stopBox(0, 0, 14.6, 7.4);
}
function monkeyPool(k: Kit): void {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    k.tri([Math.sin(a) * 6.4, 0.55, Math.cos(a) * 5.4], [Math.sin(b) * 6.4, 0.55, Math.cos(b) * 5.4], [0, 0.55, 0], C.hot);
    const r = 1.3 + chance(i, 5);
    k.rock(C.stone, Math.sin(a) * 7, k.floor(Math.sin(a) * 7, Math.cos(a) * 6) - 0.5, Math.cos(a) * 6, r, r * 1.2 + 0.6, r * 0.9, i + 30, 6, 2, 0.3, C.stonePale);
  }
  k.rock(C.stoneDark, -2, -0.4, -5.4, 4.6, 4.6, 2.6, 66, 7, 3, 0.35);
  k.sheet([-2.6, 0.5, -2.6], [-1.4, 0.5, -2.6], [-1.5, 3.4, -3.8], [-2.5, 3.4, -3.8], C.fall);
  k.within(8, k.floor(8, -6), -6, -0.6, () => teaHouse(k, 2.2, 1.7, BARK, true));
}
function cherryHill(k: Kit): void {
  teaHouse(k, 3.2, 3.2, BARK, true);
  parasol(k, 5.4, 1.5);
  parasol(k, -5.4, 0.6, 2.6);
  for (const x of [-5.6, 5.6]) k.box(C.timber, 2, 0.4, 0.8, x, k.floor(x, 2.6), 2.6), k.box(C.cloth, 2.05, 0.08, 0.85, x, k.floor(x, 2.6) + 0.4, 2.6);
}
/** The old bridge of the red sort, too steep for wheels, a little way down the stream from the one that is driven over. */
function redBridge(k: Kit): void {
  const [half, n, wide] = [13, 14, 1.9];
  const [a, b] = [k.floor(0, -half), k.floor(0, half)];
  const y = (t: number) => a + (b - a) * t + 3.9 * Math.sin(Math.PI * t) + 0.15;
  const at = (i: number, x: number, up: number): Point => [x, y(i / n) + up, (i / n) * 2 * half - half];
  for (let i = 0; i < n; i++) {
    k.quad(at(i, -wide, 0), at(i + 1, -wide, 0), at(i + 1, wide, 0), at(i, wide, 0), C.redDeep, i % 2 ? 0.92 : 1.05);
    k.quad(at(i, wide, -0.7), at(i + 1, wide, -0.7), at(i + 1, -wide, -0.7), at(i, -wide, -0.7), C.redDeep, 0.7);
    for (const s of [1, -1]) {
      k.beam(C.red, at(i, s * wide, -0.3), at(i + 1, s * wide, -0.3), 0.36, 0.85, false);
      k.beam(C.red, at(i, s * wide, 1), at(i + 1, s * wide, 1), 0.2, 0.2, false);
      k.beam(C.red, at(i, s * wide, 0.55), at(i + 1, s * wide, 0.55), 0.13, 0.13, false);
      if (i % 2 === 0) {
        const p = at(i, s * wide, 0);
        k.box(C.red, 0.3, 1.35, 0.3, p[0], p[1], p[2]);
        k.rod(C.bronze, 0.2, 0.03, 0.34, p[0], p[1] + 1.35, p[2], 6, false);
      }
    }
  }
  for (const z of [-0.36, 0.36]) for (const s of [1, -1]) k.box(C.redDeep, 0.5, 9, 0.5, s * wide * 0.8, y(0.5 + z / 2) - 9.6, z * half);
  for (const e of [1, -1]) k.stopBox(0, e * half, 2.2, 0.3);
}
/** A boat that the sand has half taken. */
function dunesBoat(k: Kit): void {
  const y = k.floor(0, 0);
  const rib = (z: number, w: number, up: number): [Point, Point, Point] => [[-w, y + up + 1.1, z], [0, y + up - 0.9, z], [w, y + up + 1.1 + 0.5, z]];
  const ribs = [rib(-6, 0.7, 0.9), rib(-3, 1.6, 0.4), rib(1, 1.9, 0.2), rib(4.4, 1.4, 0.6), rib(7, 0.12, 1.5)];
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [p, q] = [ribs[i], ribs[i + 1]];
    k.sheet(p[0], p[1], q[1], q[0], C.timberPale, 0.95);
    k.sheet(p[1], p[2], q[2], q[1], C.timberPale, 0.85);
  }
  k.rod(C.timber, 0.16, 0.09, 8, 0.2, y, 0.6, 5, true, 1.7, 0.6);
  k.beam(C.timber, [-1.2, y + 6.4, 0.4], [3.6, y + 5.5, 1.8], 0.12, 0.12);
  k.stopBox(0, 0, 1.7, 6);
}
/** Houses with the sea for a ground floor, along the inner shore of the bay. */
function* boatHouses(k: Kit, far: boolean, _site: Site, land: ValleyLand): Generator<void> {
  for (let i = 0; i < 10; i++) {
    const z = 436 + i * 27;
    let x = 740;
    while (x < 930 && land.height(x, z) > SEA - 0.1) x += 2;
    if (offRoad(land, x - 6, z) < 9) continue;
    k.stand(x, SEA, z, QUARTER + 0.12 * (chance(i, 1) - 0.5));
    const [w, d] = [4.3 + 0.7 * chance(i, 2), 6.2];
    const tone = i % 3 ? C.timber : C.timberPale;
    for (const s of [1, -1]) k.box(tone, 0.4, 5.6, d * 2, s * (w - 0.2), -2.4, 0);
    k.box(tone, w * 2, 5.6, 0.4, 0, -2.4, -d + 0.2);
    k.box(tone, w * 2, 2.9, d * 2, 0, 3.2, 0, 0, true, 0.95);
    if (!far) {
      patch(k, C.hollow, 0, 0, -d + 0.45, w * 1.8, 3);
      patch(k, C.paper, 0, 4, d + 0.05, w * 1.1, 1.3);
      patch(k, C.timberDark, 0, 3.2, d + 0.06, w * 2, 0.3);
      if (i % 2) {
        // Its boat, drawn in.
        k.taper(C.timberPale, 1, 4.6, 1.9, 6.2, 0.9, 0, -0.35, 1.8);
        k.taper(C.timberDark, 1.5, 5.4, 1.5, 5.4, 0.02, 0, 0.56, 1.8);
      }
    }
    k.within(0, 0, 0, QUARTER, () => k.gable({ w: d + 0.9, d: w + 0.9, y: 6, rise: 3.1, cols: far ? 1 : 6, rows: far ? 1 : 2, sag: 0.15, thick: 0.22, inset: 0.9 }, i % 3 === 1 ? THATCH : TILED, C.ivoryDim));
    if (i % 4 === 3) yield;
  }
}

// ---- Which is which, and from how far each is seen.

export interface SightKind {
  make: Make;
  /** Metres from which the whole of it is drawn; and whether it has a far version, for beyond that. */
  sees: number;
  far?: boolean;
}
export const SIGHT_KINDS: Record<string, SightKind> = {
  white_castle: { make: castle, sees: 620, far: true },
  pagoda: { make: (k, far) => pagoda(k, far, 5, 6.6, C.ivory, 1.5), sees: 420, far: true },
  fall_pagoda: { make: (k, far) => pagoda(k, far, 3, 3.9, C.red), sees: 380, far: true },
  bell_tower: { make: bellTower, sees: 360, far: true },
  checkpoint: { make: cityGate, sees: 480, far: true },
  sea_gate: { make: seaGate, sees: 420, far: true },
  stage_temple: { make: stageTemple, sees: 420, far: true },
  old_pine: { make: oldPine, sees: 360, far: true },
  gold_pavilion: { make: goldPavilion, sees: 360, far: true },
  waterfall: { make: waterfall, sees: 460, far: true },
  pine_islands: { make: pineIslands, sees: 480, far: true },
  rope_rocks: { make: ropeRocks, sees: 420, far: true },
  boat_houses: { make: boatHouses, sees: 420, far: true },
  red_gate: { make: (k, far) => (far ? k.shrineGate(8.7, 15.5, 0.66, 0) : gateOverRoad(k, 8.7, 15.5, 0.66, true)), sees: 420, far: true },
  shrine_gate_south: { make: (k, far) => (far ? k.shrineGate(5.6, 11.5, 0.46, 0) : gateOverRoad(k, 5.6, 11.5, 0.46, true)), sees: 380, far: true },
  shrine_gate_north: { make: (k, far) => (far ? k.shrineGate(5.6, 11.5, 0.46, 0) : gateOverRoad(k, 5.6, 11.5, 0.46, true)), sees: 380, far: true },
  harbour_ship: { make: (k) => harbourShip(k), sees: 420 },
  cliff_gate: { make: (k) => gateOverRoad(k, 6, 10.5, 0.46, true), sees: 420 },
  cliff_shrine: { make: (k) => cliffShrine(k), sees: 420 },
  cliff_top: { make: (k) => cliffTop(k), sees: 420 },
  red_bridge: { make: (k) => redBridge(k), sees: 480 },
  hairpins: { make: (k) => hairpins(k), sees: 420 },
  rice_steps: { make: (k) => riceSteps(k), sees: 420 },
  tea_hills: { make: teaHills, sees: 420 },
  spring_field: { make: (k) => springField(k), sees: 420 },
  monkey_pool: { make: (k) => monkeyPool(k), sees: 420 },
  cherry_hill: { make: (k) => cherryHill(k), sees: 480 },
  dunes: { make: (k) => dunesBoat(k), sees: 420 },
};
