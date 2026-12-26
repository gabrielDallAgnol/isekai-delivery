import { climbLamps, FESTIVAL, laneMouths, PAGODA, type Lane } from './districts/templesPlaces';
import { C, chance, Kit, paint, type Paint, type Point } from './landmarksKit';
import { alongRoad, offRoad } from './landmarksSites';
import { BARK, COPPER, TILED, walls } from './landmarksWalls';
import type { Work as Slow } from './paceWork';
import type { ValleyLand } from './valleyLand';

/**
 * What the temple quarter has that must be seen from further off than its streets are dressed (districts/temples.ts): the
 * stage of the festival, the court round the pagoda, the pond before the gold pavilion, the tall lamps at the mouths of the
 * lanes, and those that lead up the cherry hill. All of it is stone, or stands where no car goes, and none of it breaks.
 *
 * The lamps are what this quarter is in the evening. So beyond where they are drawn each has a plain light in the far version of
 * the bridges (landmarks.ts), and the way up the hill is seen from across the city.
 */
type Work = (k: Kit) => Generator<void> | void;
export interface TempleThing {
  x: number;
  y: number;
  z: number;
  r: number;
  work: Work;
}

const QUARTER = Math.PI / 2;
/** Gravel, raked: paler than the earth of the streets, with the same patches in it. */
const GRAVEL = paint(0xcabd9f, 0.88);
const GRAVEL_LINE = paint(0xb5a788, 0.88);
const CLOTH = paint(0xb8352a);
const PERSIMMON = paint(0xd9822e);
/** Grass that a hundred feet have gone over. */
const TRODDEN = paint(0xa68d67, 0.88);
/** Still water under trees: dark, so that what is gold stands on it twice. */
const POND = paint(0x24413f);
const POND_SKY = paint(0x4a6a70);
const GOLD_BELOW = paint(0x9a7c30);
const GOLD_DEEP = paint(0x6d6230);

/** A band of the ground round the middle, laid on it: from one radius to another. */
function ringOf(k: Kit, c: Paint, from: number, to: number, n: number, over: number, skip: (i: number) => boolean = () => false): void {
  const at = (i: number, r: number): Point => {
    const a = (i / n) * Math.PI * 2;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    return [x, k.floor(x, z) + over, z];
  };
  k.plain(() => {
    for (let i = 0; i < n; i++) if (!skip(i)) k.quad(at(i, to), at(i + 1, to), at(i + 1, from), at(i, from), c, i % 2 ? 0.97 : 1.02);
  });
}

// ---- The festival.

/**
 * The dancers' stage: a floor of boards behind red cloth, a second one above it with the great drum, and a roof over that,
 * eight metres and a half in all. Round it the grass is trodden to earth, which is the way a car goes: right round.
 */
export function* festivalStage(k: Kit): Generator<void> {
  const [low, high] = [2.5, 1.65];
  const [first, second, eaves] = [2.3, 4.5, 6.9];
  ringOf(k, TRODDEN, 2, 20.6, 36, 0.05);
  ringOf(k, C.rut, 11.4, 12.4, 32, 0.07, (i) => i % 7 === 3);
  ringOf(k, C.rut, 14.2, 15.2, 32, 0.07, (i) => i % 6 === 1);
  yield;
  k.box(C.stone, low * 2 + 1.1, 0.35, low * 2 + 1.1, 0, -0.05, 0);
  // Red cloth in deep folds all round its foot, a pale hem along the top of it.
  walls(k, low, low, (reach, out) => {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-reach + (i / n) * reach * 2, -reach + ((i + 1) / n) * reach * 2];
      const mid = (x0 + x1) / 2;
      k.quad([x0, 0.3, out], [mid, 0.3, out + 0.2], [mid, first - 0.35, out + 0.1], [x0, first - 0.35, out + 0.02], CLOTH, 1.05);
      k.quad([mid, 0.3, out + 0.2], [x1, 0.3, out], [x1, first - 0.35, out + 0.02], [mid, first - 0.35, out + 0.1], CLOTH, 0.82);
    }
    k.rail(C.ivory, [-reach - 0.1, first - 0.42, out + 0.16], [reach + 0.1, first - 0.42, out + 0.16], 0.1, 0.3);
    // The rail of the lower floor, and the same of the upper.
    for (const [r, y] of [[low + 0.35, first], [high + 0.3, second]]) {
      for (const up of [0.45, 0.85]) k.rail(C.red, [-r, y + up, r], [r, y + up, r], 0.11, 0.11);
      for (const u of [-1, -0.34, 0.34]) k.box(C.red, 0.13, 1, 0.13, u * r, y, r);
    }
    // Cloth hung from the upper floor in three swags, and a row of lanterns under the eaves.
    for (let i = 0; i < 3; i++) {
      const w = (high * 2 + 0.5) / 3;
      const x = (i - 1) * w;
      k.sheet([x - w * 0.34, second - 0.85, high + 0.36], [x + w * 0.34, second - 0.85, high + 0.36], [x + w * 0.5, second - 0.1, high + 0.36], [x - w * 0.5, second - 0.1, high + 0.36], i % 2 ? C.ivory : PERSIMMON);
    }
    for (const x of [-1.8, -0.6, 0.6, 1.8]) k.paperLantern(x * 1.1, eaves - 0.95, high + 1.05, 0.29, 0.78, 6);
    for (const x of [-2.1, 0, 2.1]) k.paperLantern(x * 1.15, first - 1.05, low + 0.62, 0.33, 0.9, 6);
  });
  yield;
  k.box(C.plank, low * 2 + 0.9, 0.2, low * 2 + 0.9, 0, first - 0.2, 0, 0, true);
  k.box(C.plank, high * 2 + 0.8, 0.18, high * 2 + 0.8, 0, second - 0.18, 0, 0, true);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(C.timberDark, 0.24, eaves, 0.24, x * high, 0.1, z * high);
  // The drum lies on its side in a cradle, a skin to the street and one to the grass.
  for (let i = 0; i < 10; i++) {
    const [a, b] = [(i / 10) * Math.PI * 2, ((i + 1) / 10) * Math.PI * 2];
    const at = (t: number, r: number, z: number): Point => [Math.sin(t) * r, second + 1.05 + Math.cos(t) * r, z];
    k.quad(at(a, 0.78, 0), at(a, 0.62, 0.72), at(b, 0.62, 0.72), at(b, 0.78, 0), C.redDeep, 1.1);
    k.quad(at(a, 0.62, -0.72), at(a, 0.78, 0), at(b, 0.78, 0), at(b, 0.62, -0.72), C.redDeep, 1.1);
    k.tri([0, second + 1.05, 0.73], at(b, 0.62, 0.73), at(a, 0.62, 0.73), C.paper);
    k.tri([0, second + 1.05, -0.73], at(a, 0.62, -0.73), at(b, 0.62, -0.73), C.paper);
  }
  for (const x of [-0.55, 0.55]) k.box(C.timberDark, 0.2, 0.5, 1.3, x, second, 0);
  k.hip({ w: 2.9, d: 2.9, y: eaves, w1: 0.12, d1: 0.12, y1: eaves + 1.7, curl: 0.45, sag: 0.5, cols: 4, rows: 2, thick: 0.2, wallW: high, wallD: high }, BARK);
  k.rod(C.gold, 0.2, 0.05, 0.6, 0, eaves + 1.65, 0, 6, false);
  // A ladder up its back.
  for (const x of [-0.4, 0.4]) k.beam(C.timberPale, [x, 0, -low - 1.3], [x, first + 0.7, -low - 0.35], 0.1, 0.1, false);
  for (let i = 1; i < 7; i++) k.box(C.timberPale, 0.8, 0.07, 0.07, 0, i * 0.36, -low - 1.3 + i * 0.12);
  k.stopBox(0, 0, low + 0.5, low + 0.5, 0, true);
  yield;
  // (Between the ropes of the poles, which come in at every thirty degrees from fifteen.)
  for (const a of [Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6]) {
    earOfLanterns(k, Math.sin(a) * 6.2, Math.cos(a) * 6.2, a);
    yield;
  }
}

/**
 * Lanterns in rows on a tall pole, as full as an ear of rice: three of them stand round the stage, fifteen metres high. The stage
 * is lower than the temples' roofs, and by these the festival is found from the ring, from the hill and from the castle.
 */
function earOfLanterns(k: Kit, x: number, z: number, turn: number): void {
  k.within(x, 0, z, turn, () => {
    const foot = k.floor(0, 0);
    k.box(C.stone, 0.9, 0.5, 0.9, 0, foot - 0.1, 0);
    k.beam(C.timberPale, [0, foot, 0], [0, 15.6, 0], 0.2, 0.2, false);
    for (const [row, many] of [2, 4, 5, 5, 4, 3].entries()) {
      const y = 14.6 - row * 1.55;
      const half = many * 0.52;
      k.rail(C.timberPale, [-half, y, 0], [half, y, 0], 0.09, 0.09);
      for (let i = 0; i < many; i++) k.paperLantern((i - (many - 1) / 2) * 1.04, y - 1.24, 0, 0.42, 1.2, 6);
    }
    // White paper in folds at its top.
    for (const s of [-1, 1]) k.sheet([s * 0.1, 15.1, 0], [s * 0.75, 14.75, 0.1], [s * 0.6, 15.5, 0], [0, 15.7, 0], C.ivory);
    k.stopPost(0, 0, 0.45);
  });
}

// ---- The pagoda's court.

/** Half the court, across and deep, and how far it is from the pagoda's middle to the edge of Temple Street. (landmarksSites.ts leaves it so much ground.) */
const COURT = { w: 20, d: 20, street: 40 };

/** Raked gravel right round the pagoda, room for a car on all four sides of it; steps, four great lanterns, pines at its back, and a paved way out to the street. */
export function* pagodaCourt(k: Kit): Generator<void> {
  const over = (x: number, z: number, y: number): Point => [x, k.floor(x, z) + y, z];
  const slab = (c: Paint, x0: number, z0: number, x1: number, z1: number, y: number, shade = 1) => k.quad(over(x0, z1, y), over(x1, z1, y), over(x1, z0, y), over(x0, z0, y), c, shade);
  k.plain(() => {
    for (let x = -COURT.w; x < COURT.w; x += 8) for (let z = -COURT.d; z < COURT.d; z += 8) if (Math.max(Math.abs(x + 4), Math.abs(z + 4)) > 5) slab(GRAVEL, x, z, x + 8, z + 8, 0.05);
    for (let z = COURT.d; z < COURT.street; z += 5) slab(GRAVEL, -7.4, z, 7.4, z + 5, 0.05);
    // The lines of the rake, once round.
    for (const r of [11.6, 12.6, 18.4]) for (let side = 0; side < 4; side++) k.within(0, 0, 0, side * QUARTER, () => slab(GRAVEL_LINE, -r, r - 0.16, r, r + 0.16, 0.08));
  });
  yield;
  // The way in: broad slabs, no two rows with one joint.
  for (let z = 10.2, i = 0; z < COURT.street - 0.6; z += 1.7, i++) for (const x of i % 2 ? [-1.3, 0.75] : [-0.75, 1.3]) k.box(C.stonePale, Math.abs(x) > 1 ? 1.5 : 2.6, 0.12, 1.6, x, k.floor(x, z) - 0.02, z + 0.8, 0, false, 0.9 + 0.2 * chance(i, x));
  // A kerb round the court, open where the ways come in.
  walls(k, COURT.w, COURT.d, (reach, out, side) => {
    const open = side === 0 ? 7.4 : side === 3 ? 5 : 0;
    for (const s of open ? [-1, 1] : [0]) {
      const long = s ? reach - open : reach * 2;
      const x = s ? s * (open + long / 2) : 0;
      k.box(C.stone, long, 0.55, 0.5, x, k.floor(x, out) - 0.25, out);
    }
  });
  yield;
  // The pagoda's own foot: steps up each side of the platform, and a low rail.
  walls(k, 9.2, 9.2, (_, out) => {
    for (let i = 0; i < 4; i++) k.box(C.stonePale, 4.4, 0.4, 0.55, 0, 1.08 - i * 0.38, out - 0.1 + i * 0.5);
    for (const s of [-1, 1]) {
      k.rail(C.red, [s * 2.6, 2.2, out - 0.5], [s * 8.6, 2.2, out - 0.5], 0.14, 0.14);
      k.rail(C.red, [s * 2.6, 1.85, out - 0.5], [s * 8.6, 1.85, out - 0.5], 0.09, 0.09);
      for (const x of [2.6, 5.6, 8.6]) k.box(C.red, 0.2, 1, 0.2, s * x, 1.45, out - 0.5);
    }
  });
  for (const [x, z] of [[-6.2, 17.2], [6.2, 17.2], [-6.2, 36], [6.2, 36]]) k.stoneLantern(x, k.floor(x, z), z, z > 30 ? 3.6 : 4.2);
  // The great burner stands in the middle of the way, and one passes it on either side.
  const y = k.floor(0, PAGODA.burner);
  k.taper(C.stone, 2.3, 2.3, 1.9, 1.9, 0.6, 0, y - 0.1, PAGODA.burner);
  for (const a of [0.5, 2.6, 4.7]) k.rod(C.bronze, 0.13, 0.17, 0.8, Math.sin(a) * 0.72, y + 0.5, PAGODA.burner + Math.cos(a) * 0.72, 5, false);
  for (const [r0, r1, h, up] of [[0.55, 1, 0.45, 1], [1, 1.05, 0.5, 1.45], [1.05, 0.85, 0.25, 1.95], [0.85, 1.12, 0.18, 2.2]]) k.rod(C.bronze, r0, r1, h, 0, y + up, PAGODA.burner, 10, up > 2);
  k.stopPost(0, PAGODA.burner, 1.15);
  yield;
  // Pines behind it and beside it, outside the kerb: the lower roofs stand against something dark.
  for (const [x, z, high] of [[-17, -17, 9], [16.8, -17.2, 11], [18, 9.5, 7.5], [-12.5, 25, 7.5]]) {
    k.pineTree(x, k.floor(x, z), z, high, Math.round(x), 5);
    k.stopPost(x, z, 0.45);
    k.rock(C.stone, x + 1.1, k.floor(x, z) - 0.2, z + 0.7, 0.9, 0.7, 0.8, x, 5, 2, 0.3, C.moss);
  }
}

// ---- The gold pavilion's pond.

/** The pond's middle before the pavilion, and half of it: across and toward the road. */
const WATER = { z: 3.5, w: 29, d: 19 };
/** Its shore: `s` 1 is the edge of the water. Never a circle, and nearer to the road on the side where the road turns away. */
const shore = (a: number, s = 1): [number, number] => {
  const r = s * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5 + 0.4));
  const [x, z] = [Math.sin(a) * WATER.w * r, Math.cos(a) * WATER.d * r];
  return [x, WATER.z + z + 0.12 * x * Math.max(0, Math.cos(a))];
};

/** Dark water toward the road with the gold lying in it, stones and moss along its edge, two islets with a pine each, and a clipped hedge behind. */
export function* goldPond(k: Kit, far: boolean): Generator<void> {
  const n = far ? 14 : 36;
  const step = (Math.PI * 2) / n;
  // (As high as the highest of its banks, so that no ground stands out of it.)
  let level = 0;
  for (let i = 0; i < 24; i++) for (const s of [0, 0.35, 0.7, 1]) level = Math.max(level, k.floor(...shore((i / 24) * Math.PI * 2, s)) + 0.08);
  const on = (a: number, s: number, up = 0): Point => {
    const [x, z] = shore(a, s);
    return [x, level + up, z];
  };
  k.plain(() => {
    for (let i = 0; i < n; i++) k.tri(on(i * step, 1), on((i + 1) * step, 1), [0, level, WATER.z], POND);
    // Where the land falls away from it: a bank of grass, down to the ground.
    for (let i = 0; i < n; i++) {
      const down = (a: number): Point => {
        const [x, z] = shore(a, 1.14);
        return [x, Math.min(level, k.floor(x, z)) - 0.15, z];
      };
      k.quad(down(i * step), down((i + 1) * step), on((i + 1) * step, 1.015, 0.05), on(i * step, 1.015, 0.05), C.moss, i % 2 ? 0.94 : 1);
    }
    // What the water shows: the sky along its far side, and the pavilion upside down, storey by storey, broken by the ripples.
    const lie = (c: Paint, x: number, z: number, w: number, d: number, up = 0.03) => k.quad([x - w, level + up, z + d], [x + w, level + up, z + d], [x + w * 0.86, level + up, z - d], [x - w * 0.86, level + up, z - d], c);
    for (const [x, z, w] of [[-17, 0, 6], [18, -1, 5], [-20, 4.5, 4.4], [21, 5, 3.4], [-12, 15, 3.4], [15, 14.5, 4], [-3, 19.3, 4]]) lie(POND_SKY, x, z, w, 0.22);
    for (const [z, w, d, c] of [[1.2, 5.6, 0.5, C.ivoryDim], [3.3, 7.4, 0.55, GOLD_DEEP], [5, 5.7, 0.75, GOLD_BELOW], [7.2, 5.2, 0.7, GOLD_BELOW], [9.2, 6.6, 0.36, GOLD_DEEP], [11, 3.9, 0.75, GOLD_BELOW], [13, 3.2, 0.5, GOLD_BELOW], [14.7, 1.9, 0.3, GOLD_DEEP], [16.4, 0.9, 0.24, GOLD_BELOW]] as const) lie(c, 0.4 * Math.sin(z * 2.1), z, w, d);
  });
  yield;
  // The hedge behind the pavilion and along both ends: the gold stands against a dark green.
  const hedge = (a0: number, a1: number, high: number, s: number) => {
    const cuts = far ? 4 : 12;
    for (let i = 0; i < cuts; i++) {
      const [p, q] = [shore(a0 + ((a1 - a0) * i) / cuts, s), shore(a0 + ((a1 - a0) * (i + 1)) / cuts, s)];
      const y = Math.min(k.floor(...p), k.floor(...q)) - 0.3;
      const [mx, mz, long, turn] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.3, Math.atan2(p[1] - q[1], q[0] - p[0])];
      k.box(i % 2 ? C.pine : C.leafDark, long, level + high - y, 1.3, mx, y, mz, turn);
      // (It holds a car, and the camera stays out of it: it is higher than both.)
      if (!far) k.stopBox(mx, mz, long / 2, 0.65, turn, true);
    }
  };
  hedge(1.95, Math.PI * 2 - 1.95, 2.1, 1.13);
  if (far) return;
  yield;
  // Stones along the edge, and here and there a clipped bush; on the road's side they are low, for that is where one looks in.
  for (let i = 0; i < 44; i++) {
    const a = ((i + 0.6 * chance(i, 4)) / 44) * Math.PI * 2;
    const [x, z] = shore(a, 1.015);
    const low = Math.cos(a) > 0.1 ? 0.35 : 0.9;
    if (i % 5 === 2) k.rock(C.leafDark, x * 1.03, level - 0.1, z * 1.03, 1.2, 0.8 + low * 0.5, 1.1, i, 6, 2, 0.2, C.leaf);
    else k.rock(C.stone, x, level - 0.5, z, 0.8 + 0.8 * chance(i, 1), 0.75 + low * chance(i, 2), 0.8 + 0.5 * chance(i, 3), i, 5, 2, 0.3, i % 3 ? C.moss : C.stonePale);
  }
  yield;
  // Two islets, each with its pine: the one before the pavilion's shoulder, and a smaller one across the water from it.
  for (const [x, z, r, high] of [[-14.5, 9.5, 3.4, 6.4], [16, 6.5, 2.6, 4.8]]) {
    k.rock(C.stone, x, level - 0.4, z, r, 1.15, r * 0.72, x, 8, 2, 0.35, C.moss);
    k.rock(C.stoneDark, x + r * 0.9, level - 0.3, z + 0.6, 0.9, 0.9, 0.7, x + 3, 5, 2, 0.3);
    k.pineTree(x, level + 0.6, z, high, 3, 6);
  }
  k.pineTree(-21, k.floor(-21, -11), -11, 10, 3, 6);
  k.pineTree(19, k.floor(19, -13), -13, 8.5, 5, 5);
  // Nobody drives into it: the stones hold a car all along the shore.
  for (let i = 0; i < 20; i++) {
    const [p, q] = [shore((i / 20) * Math.PI * 2, 1), shore(((i + 1) / 20) * Math.PI * 2, 1)];
    k.stopBox((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + 0.2, 0.5, Math.atan2(p[1] - q[1], q[0] - p[0]));
  }
}

// ---- The lamps.

/** What each lane is known by, as a colour round the lamps at its mouth. */
const WORN: Record<Lane, Paint> = { 'Bell Lane': C.bronze, 'Incense Lane': paint(0x7a4a63), 'Stone Lantern Lane': C.ivory, 'Drum Lane': C.red, 'Moss Lane': paint(0x7f9a45) };
/** Where its light is over the ground. */
const MOUTH_LIGHT = 3.05;

/** A tall lamp of stone and black lacquer under a copper roof, 4.9 m: what says from down the street that a lane comes in here. */
function mouthLamp(k: Kit, lane: Lane): void {
  k.taper(C.stone, 1.15, 1.15, 0.85, 0.85, 0.7, 0, -0.15, 0);
  k.taper(C.black, 0.42, 0.42, 0.34, 0.34, 2.15, 0, 0.55, 0);
  k.box(WORN[lane], 0.56, 0.42, 0.56, 0, 1.75, 0);
  k.taper(C.black, 0.4, 0.4, 0.98, 0.98, 0.32, 0, 2.7, 0);
  k.taper(C.lamp, 0.72, 0.72, 0.84, 0.84, 1.05, 0, MOUTH_LIGHT, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.beam(C.black, [x * 0.37, MOUTH_LIGHT - 0.04, z * 0.37], [x * 0.43, MOUTH_LIGHT + 1.08, z * 0.43], 0.1, 0.1, false);
  walls(k, 0.4, 0.4, (_, out) => k.rail(C.black, [-0.38, MOUTH_LIGHT + 0.5, out + 0.01], [0.38, MOUTH_LIGHT + 0.5, out + 0.01], 0.06, 0.07));
  k.hip({ w: 0.98, d: 0.98, y: MOUTH_LIGHT + 1.06, w1: 0.1, d1: 0.1, y1: MOUTH_LIGHT + 1.62, curl: 0.2, sag: 0.5, cols: 2, rows: 1, thick: 0.1, wallW: 0.4, wallD: 0.4 }, COPPER);
  k.taper(C.bronze, 0.2, 0.2, 0.04, 0.04, 0.34, 0, MOUTH_LIGHT + 1.58, 0);
  k.stopPost(0, 0, 0.42);
}

/** One of those that lead up the hill: paper under a little roof on a red post, and a branch of blossom's colour tied to it. */
const CLIMB_LIGHT = 1.75;
function climbLamp(k: Kit): void {
  k.box(C.red, 0.17, CLIMB_LIGHT + 0.3, 0.17, 0, -0.3, 0);
  k.taper(C.lamp, 0.5, 0.5, 0.62, 0.62, 0.8, 0, CLIMB_LIGHT, 0, 0, true);
  walls(k, 0.29, 0.29, (_, out) => k.rail(C.redDeep, [-0.33, CLIMB_LIGHT - 0.03, out - 0.01], [0.33, CLIMB_LIGHT - 0.03, out - 0.01], 0.06, 0.08));
  k.hip({ w: 0.62, d: 0.62, y: CLIMB_LIGHT + 0.82, w1: 0.04, d1: 0.04, y1: CLIMB_LIGHT + 1.2, cols: 2, rows: 1, thick: 0.08, wallW: 0.3, wallD: 0.3 }, TILED);
}

/** The lamps and the red cloth of the quarter, for landmarks.ts to put with whatever else stands near them. */
export function* templeThings(land: ValleyLand): Slow<TempleThing[]> {
  const out: TempleThing[] = [];
  for (const { x, z, dx, dz, lane } of laneMouths(land)) {
    const y = land.height(x, z);
    out.push({ x, y, z, r: 3, work: (k) => void (k.stand(x, y, z, alongRoad(dx, dz)), mouthLamp(k, lane)) });
  }
  yield;
  const climb = land.roads.find((road) => road.name === 'The cherry climb')!;
  for (const { x, z, dx, dz, side } of climbLamps(land)) {
    const y = land.height(x, z);
    out.push({
      x,
      y,
      z,
      r: 6,
      work: (k) => {
        k.stand(x, y, z, alongRoad(dz * side, -dx * side));
        climbLamp(k);
        // Red cloth over the rail before it, a length to either side of the lamp, in folds and with a hem that hangs in bows.
        const rail = 0.98;
        const at = (u: number, up: number): Point | null => {
          // (The rail goes with the bend, 1.75 m past the road's edge: whatever is not there is moved there.)
          const [wx, wz] = k.world(u, rail);
          const off = offRoad(land, wx, wz, (road) => road === climb);
          return Math.abs(off - 1.75) < 1.2 ? [u, k.floor(u, rail) + up, rail + (off - 1.72)] : null;
        };
        // (Stakes of its own, for there is not a rail everywhere.)
        for (const u of [-3.1, 0, 3.1]) {
          const foot = at(u, -0.2);
          if (foot) k.box(C.redDeep, 0.1, 1.2, 0.1, ...foot);
        }
        const folds = 12;
        k.plain(() => {
          for (let i = 0; i < folds; i++) {
            const [u0, u1] = [(i / folds) * 6.2 - 3.1, ((i + 1) / folds) * 6.2 - 3.1];
            const hem = (j: number) => 0.4 + 0.13 * Math.abs(((j % 4) - 2) / 2);
            const [a, b, c, d] = [at(u0, hem(i)), at(u1, hem(i + 1)), at(u1, 0.93), at(u0, 0.93)];
            if (!a || !b || !c || !d) continue;
            const deep = (p: Point, j: number): Point => [p[0], p[1], p[2] + (j % 2 ? 0.17 : 0.04)];
            k.sheet(deep(a, i), deep(b, i + 1), c, d, CLOTH, i % 2 ? 0.8 : 1.08);
          }
        });
      },
    });
  }
  return out;
}

/** The light of each of them and of the festival, for whoever is too far off to be shown the lamps themselves. */
export function* farLamps(k: Kit, land: ValleyLand): Generator<void> {
  const light = (x: number, z: number, up: number, size: number) => {
    k.stand(0, 0, 0);
    k.box(C.lamp, size, size * 1.25, size, x, land.height(x, z) + up, z);
  };
  k.plain(() => {
    for (const { x, z } of climbLamps(land)) light(x, z, CLIMB_LIGHT, 2.2);
    for (const { x, z } of laneMouths(land)) light(x, z, MOUTH_LIGHT, 2);
    for (const [dx, dz] of [[2.4, 2.4], [-2.4, 2.4], [2.4, -2.4], [-2.4, -2.4]]) light(FESTIVAL.x + dx, FESTIVAL.z + dz, 5.6, 2.2);
  });
  yield;
}
