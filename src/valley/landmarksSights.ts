import { castleGate, cityGate, cityWall, moatFront, townGate, wallTower } from './landmarksGates';
import { canalLamp, harbourLight, harbourShip, quayEdge } from './landmarksHarbour';
import { dyersTower, islandGate, kites, shears, stocks, wardGate } from './landmarksStreets';
import { fishers } from './landmarksRiver';
import { bayStakes, boatSlip, ropeRocks, saltYard, sandCloth, sandPine, sandRibs, seaGate, wreck } from './landmarksCoast';
import { boatHouse } from './landmarksBoats';
import { fishWatch, lanternRow, mill, riverBoats, roofWatch, shoreLantern, wisteria } from './landmarksPost';
import { longFall, mileMound, stageTemple } from './landmarksHills';
import { C, chance, Kit, type Paint, type Point, type RoofPaints } from './landmarksKit';
import { foamRound } from './waterFoam';
import { cliffFire, logSlide, mountainGate, ringCedar, rockWall, ropeCedars, snowCutting } from './landmarksMountain';
import { landmarkSites, offRoad, type Site } from './landmarksSites';
import { festivalStage, goldPond, pagodaCourt } from './landmarksTemples';
import { cairns, iceJetty, springField } from './landmarksSprings';
import { BARK, COPPER, patch, PLASTERED, THATCH, TILED, tower, turret, wallGate, walls, whiteWall } from './landmarksWalls';
import { barrackGate, fireTower, ridingSand, ridingStand, spearStand } from './landmarksSamurai';
import { bellCourt, clothGate, CRAFT_NAMES, craftSign, drumGate, lanternGate, moatView, streetGate } from './landmarksWards';
import { inkPine, needleEye, seaView, waterBridge } from './landmarksReached';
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

// ---- The castle.

function* castle(k: Kit, far: boolean): Generator<void> {
  // (Half as large again as it would be, on ground that has room for it: from the end of the avenue it has to be the greatest thing in the city.)
  k.size = 1.4;
  // A platform of fitted stone on the mound, and the keep's own high foot on that.
  k.stones(35, 31, 31, 27, -5, 9, far ? 3 : 14, far ? 1 : 5);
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
  k.size = 1;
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

/** On a base of fitted stone as high as a house's eaves: the city's roofs are eight metres, and what rings over them has to be seen over them. */
function* bellTower(k: Kit, far: boolean): Generator<void> {
  const BASE = 3.9;
  k.footing(C.stone, 5, 5, 0.1);
  if (far) k.taper(C.stone, 10, 10, 8.4, 8.4, BASE, 0, 0, 0);
  else {
    k.stones(5, 5, 4.2, 4.2, 0, BASE, 5, 4);
    // Steps up its front, between two low walls.
    for (let i = 0; i < 7; i++) k.box(C.stonePale, 2.4, 0.56 * (i + 1), 0.36, 0, 0, 6.6 - i * 0.36, 0, false, 0.92 + 0.04 * (i % 3));
    for (const x of [-1.4, 1.4]) k.taper(C.stone, 0.4, 2.8, 0.4, 0.6, BASE + 0.3, x, 0, 5.4);
    k.stopBox(0, 6, 1.6, 0.9);
  }
  k.box(C.stonePale, 8.7, 0.24, 8.7, 0, BASE - 0.1, 0);
  yield;
  k.raise(BASE - 0.55);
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
  k.raise(0.55 - BASE);
  k.stopBox(0, 0, 5.1, 5.1);
}

// ---- Gates.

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
  // The pond is the temple quarter's (landmarksTemples.ts).
  yield* goldPond(k, far);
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
}

// ---- Rock and water.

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
  for (const x of [-1, 1]) for (const z of open ? [-1, 1] : [1]) k.box(C.timber, 0.24, 2.7, 0.24, x * (w - 0.3), 0.2, z * (d - 0.3)), open || k.stopPost(x * (w - 0.3), z * (d - 0.3), 0.2);
  k.hipGable({ w: w + 0.9, d: d + 0.9, y: 2.8, rise: d * 0.95, wallW: w - 0.4, wallD: d - 0.4, curl: 0.15, cols: 6, thick: 0.34 }, roof, C.ivoryDim);
  for (const x of [-0.5, 0.5]) {
    k.box(C.timber, w * 0.72, 0.36, 0.9, x * w, 0.25, d - 0.9);
    k.box(C.cloth, w * 0.74, 0.08, 0.96, x * w, 0.61, d - 0.9);
  }
  k.rod(C.lamp, 0.24, 0.24, 0.66, w - 0.3, 1.9, d + 0.25, 7, true);
  // (One without walls is solid as far as its floor goes, which stands a knee high: between its four posts a car went in up to the doors, or was held.)
  if (open) k.stopBox(0, 0, w, d);
  else k.stopBox(0, -d * 0.45, w - 0.4, d * 0.5);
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

function monkeyPool(k: Kit): void {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    k.tri([Math.sin(a) * 6.4, 0.55, Math.cos(a) * 5.4], [Math.sin(b) * 6.4, 0.55, Math.cos(b) * 5.4], [0, 0.55, 0], C.hot);
    const r = 1.3 + chance(i, 5);
    k.rock(C.stone, Math.sin(a) * 7, k.floor(Math.sin(a) * 7, Math.cos(a) * 6) - 0.5, Math.cos(a) * 6, r, r * 1.2 + 0.6, r * 0.9, i + 30, 6, 2, 0.3, C.stonePale);
    k.stopPost(Math.sin(a) * 7, Math.cos(a) * 6, r * 0.75);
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
/**
 * Houses with the sea for a ground floor, along the inner shore of the bay: wall to wall like a street, whose road is
 * water. They leave a gap before each slip of Boat House Lane, and one here and there of their own.
 */
function* boatHouses(k: Kit, far: boolean, _site: Site, land: ValleyLand): Generator<void> {
  const slips = landmarkSites(land).filter((site) => site.name === 'boat_slip');
  let done = 0;
  for (let i = 0, z = 424; z < 700; i++) {
    const [w, d] = [4.2 + 0.7 * chance(i, 2), 6.1 + 0.6 * chance(i, 5)];
    z += w;
    let x = 740;
    while (x < 930 && land.height(x, z) > SEA - 0.1) x += 1;
    const at = z;
    z += w + 0.5 + (chance(i, 7) < 0.24 ? 9 : 0);
    if (offRoad(land, x - 6, at) < 9) continue;
    // (A slip looks out over the bay along its own line, and nothing may stand on that.)
    if (slips.some((s) => Math.abs((x - s.x) * Math.cos(s.turn) - (at - s.z) * Math.sin(s.turn)) < w + 3.4 && (x - s.x) * Math.sin(s.turn) + (at - s.z) * Math.cos(s.turn) < 90)) continue;
    // Each stands at right angles to the shore, which bends round the bay.
    let [x0, x1] = [x, x];
    while (x0 > 720 && x0 < 960 && land.height(x0, at - 9) > SEA - 0.1) x0 += 1;
    while (x1 > 720 && x1 < 960 && land.height(x1, at + 9) > SEA - 0.1) x1 += 1;
    while (x0 > 720 && land.height(x0 - 1, at - 9) < SEA - 0.1) x0 -= 1;
    while (x1 > 720 && land.height(x1 - 1, at + 9) < SEA - 0.1) x1 -= 1;
    k.stand(x, SEA, at, QUARTER + Math.max(-0.7, Math.min(0.7, Math.atan2(x0 - x1, 18))) + 0.08 * (chance(i, 1) - 0.5));
    boatHouse(k, far, w, d, i, (eave) =>
      k.within(0, 0, 0, QUARTER, () => k.gable({ w: d + 1.5, d: w + 0.5, y: eave, rise: 3 + 0.5 * chance(i, 3), cols: far ? 1 : 5, rows: far ? 1 : 2, sag: 0.12, thick: 0.24, inset: 1.45 }, i % 4 === 1 ? THATCH : TILED, i % 4 === 2 ? C.ivoryDim : i % 3 === 1 ? C.plankOld : C.timber))
    );
    if (++done % 3 === 0) yield;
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
  pagoda: {
    make: function* (k, far) {
      yield* pagoda(k, far, 5, 6.6, C.ivory, 1.5);
      if (!far) yield* pagodaCourt(k);
    },
    sees: 420,
    far: true,
  },
  festival: { make: (k) => festivalStage(k), sees: 420 },
  fall_pagoda: { make: (k, far) => pagoda(k, far, 3, 3.9, C.red), sees: 380, far: true },
  bell_tower: { make: bellTower, sees: 360, far: true },
  checkpoint: { make: cityGate, sees: 480, far: true },
  city_wall: { make: (k) => cityWall(k), sees: 420 },
  castle_gate: { make: (k) => castleGate(k), sees: 420 },
  wall_tower: { make: (k) => wallTower(k), sees: 420 },
  moat_front: { make: moatFront, sees: 420 },
  bell_court: { make: (k) => bellCourt(k), sees: 420 },
  riding_stand: { make: (k) => ridingStand(k), sees: 420 },
  moat_view: { make: (k, _far, site, land) => moatView(k, site, land), sees: 420 },
  // (Nothing is built in the gap at the diagonal's end: it is there to be looked and driven through.)
  yard_view: { make: () => {}, sees: 420 },
  sea_view: { make: (k, _far, site, land) => seaView(k, site, land), sees: 420 },
  ink_pine: { make: (k) => inkPine(k), sees: 420 },
  needle_eye: { make: (k, _far, site) => needleEye(k, site.street! - 0.4), sees: 420 },
  fishers: { make: fishers, sees: 420 },
  town_gate: { make: (k) => townGate(k), sees: 420 },
  sea_gate: { make: seaGate, sees: 420, far: true },
  stage_temple: { make: stageTemple, sees: 420, far: true },
  old_pine: { make: oldPine, sees: 360, far: true },
  gold_pavilion: { make: goldPavilion, sees: 360, far: true },
  waterfall: { make: longFall, sees: 700, far: true },
  pine_islands: { make: pineIslands, sees: 480, far: true },
  rope_rocks: { make: ropeRocks, sees: 420, far: true },
  boat_houses: { make: boatHouses, sees: 420, far: true },
  roof_watch: { make: roofWatch, sees: 420, far: true },
  river_mill: { make: mill, sees: 420, far: true },
  river_boats: { make: riverBoats, sees: 420, far: true },
  shore_lantern: { make: shoreLantern, sees: 420, far: true },
  wisteria: { make: wisteria, sees: 420, far: true },
  lantern_row: { make: lanternRow, sees: 420 },
  fish_watch: { make: fishWatch, sees: 420, far: true },
  red_gate: { make: (k, far) => (far ? k.shrineGate(8.7, 15.5, 0.66, 0) : gateOverRoad(k, 8.7, 15.5, 0.66, true)), sees: 420, far: true },
  shrine_gate_south: { make: (k, far) => (far ? k.shrineGate(5.6, 11.5, 0.46, 0) : gateOverRoad(k, 5.6, 11.5, 0.46, true)), sees: 380, far: true },
  shrine_gate_north: { make: (k, far) => (far ? k.shrineGate(5.6, 11.5, 0.46, 0) : gateOverRoad(k, 5.6, 11.5, 0.46, true)), sees: 380, far: true },
  rope_cedars: { make: (k) => ropeCedars(k), sees: 420 },
  ring_cedar: { make: (k) => ringCedar(k), sees: 420 },
  rock_wall: { make: rockWall, sees: 420 },
  snow_cutting: { make: snowCutting, sees: 420 },
  mountain_gate: { make: (k, far) => mountainGate(k, far), sees: 420, far: true },
  snow_gate: { make: (k, far) => mountainGate(k, far, 8.4), sees: 420, far: true },
  water_bridge: { make: (k) => waterBridge(k), sees: 420 },
  log_slide: { make: (k) => logSlide(k), sees: 420 },
  cliff_fire: { make: cliffFire, sees: 520, far: true },
  spear_stand: { make: (k) => spearStand(k), sees: 420 },
  fire_tower: { make: fireTower, sees: 420, far: true },
  riding_ground: { make: (k) => ridingSand(k), sees: 420 },
  barrack_gate: { make: barrackGate, sees: 420 },
  harbour_ship: { make: (k, _far, site) => harbourShip(k, site), sees: 420 },
  harbour_light: { make: (k, far) => harbourLight(k, far), sees: 420, far: true },
  quay_edge: { make: (k, _far, site, land) => quayEdge(k, site, land), sees: 420 },
  canal_lamp: { make: (k, _far, site) => canalLamp(k, site), sees: 420 },
  ship_stocks: { make: stocks, sees: 420, far: true },
  mast_shears: { make: shears, sees: 420, far: true },
  dyers_tower: { make: dyersTower, sees: 420, far: true },
  island_gate: { make: islandGate, sees: 420, far: true },
  kites: { make: (k, _far, site) => kites(k, site), sees: 420 },
  ward_gate: { make: (k) => wardGate(k), sees: 420 },
  cliff_gate: { make: (k) => gateOverRoad(k, 6, 10.5, 0.46, true), sees: 420 },
  mile_mound: { make: (k, _far, site) => mileMound(k, site), sees: 420 },
  cliff_shrine: { make: (k) => cliffShrine(k), sees: 420 },
  cliff_top: { make: (k) => cliffTop(k), sees: 420 },
  red_bridge: { make: (k) => redBridge(k), sees: 480 },
  hairpins: { make: (k) => hairpins(k), sees: 420 },
  rice_steps: { make: (k) => riceSteps(k), sees: 420 },
  tea_hills: { make: teaHills, sees: 420 },
  spring_field: { make: (k) => springField(k), sees: 420 },
  ice_jetty: { make: (k, _far, site, land) => iceJetty(k, site, land), sees: 420 },
  cairns: { make: (k, _far, site) => cairns(k, site.x), sees: 420 },
  monkey_pool: { make: (k) => monkeyPool(k), sees: 420 },
  cherry_hill: { make: (k) => cherryHill(k), sees: 480 },
  dunes: { make: (k) => wreck(k), sees: 420 },
  bay_stakes: { make: bayStakes, sees: 420 },
  boat_slip: { make: boatSlip, sees: 420 },
  salt_yard: { make: (k) => saltYard(k), sees: 420 },
  sand_ribs: { make: (k) => sandRibs(k), sees: 420 },
  sand_pine: { make: (k) => sandPine(k), sees: 420 },
  sand_cloth: { make: (k) => sandCloth(k), sees: 420 },
  // (`street` is from the middle to a post, and a little more: landmarksSites.ts.)
  drum_gate: { make: (k, _far, site) => drumGate(k, site.street! - 0.4), sees: 420 },
  street_gate: { make: (k, _far, site) => streetGate(k, site.street! - 0.4), sees: 420 },
  lantern_gate: { make: (k, _far, site) => lanternGate(k, site.street! - 0.4), sees: 420 },
  cloth_gate: { make: (k, _far, site) => clothGate(k, site.street! - 0.4, site.x), sees: 420 },
  ...Object.fromEntries(CRAFT_NAMES.map((name) => [`sign_${name}`, { make: (k: Kit, _far: boolean, site: Site) => craftSign(k, name, site.street! - 0.4), sees: 420 }])),
};
