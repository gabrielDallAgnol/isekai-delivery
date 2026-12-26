import { C, chance, Kit, paint, TILES, type Paint, type Point, type RoofPaints } from './landmarksKit';
import type { Site } from './landmarksSites';
import { patch, TILED } from './landmarksWalls';

/**
 * What the samurai quarter is told by from further off than its dressing is seen: a tower of black boards where the fires
 * of the city are watched for, a stand of long spears over a barrack's roof, and two gates that are gates and not pictures
 * of one. Each of the three streets that break step has one of them, or the keep, over the wall straight ahead.
 */

/** Sand from the river, as pale as straw. */
const SAND = paint(0xcbb283, 0.94);
const TRACK = paint(0xbfa577, 0.94);
const BLUE = paint(0x34467a);
/** The tiles of the two gates: grey, as on the walls and the long houses beside them. (The castle's own are blue.) */
const GREY_TILES: RoofPaints = { top: paint(0x74757a, TILES), edge: paint(0x54555a), under: C.timberDark };

/** The fire-watch tower: a tall black box that grows narrower, an open room on top with a bell and a light in it. Fourteen metres to the end of its roof. */
export function fireTower(k: Kit, far: boolean): void {
  const FLOOR = 9.6;
  const [w0, w1] = [4.3, 2.9];
  k.taper(C.stone, w0 + 0.7, w0 + 0.7, w0 + 0.4, w0 + 0.4, 1.3, 0, -0.7, 0);
  k.taper(C.black, w0, w0, w1, w1, FLOOR - 0.6, 0, 0.6, 0);
  const wide = (y: number) => w0 + ((w1 - w0) * (y - 0.6)) / (FLOOR - 0.6);
  if (!far) {
    for (const y of [2.6, 4.9, 7.2]) k.taper(C.timberPale, wide(y) + 0.14, wide(y) + 0.14, wide(y + 0.2) + 0.14, wide(y + 0.2) + 0.14, 0.2, 0, y, 0);
    for (let side = 0; side < 4; side++)
      k.within(0, 0, 0, (side * Math.PI) / 2, () => {
        for (const s of [1, -1]) k.beam(C.timber, [(s * w0) / 2, 0.6, w0 / 2], [(s * w1) / 2, FLOOR, w1 / 2], 0.26, 0.26, false);
        // A window with paper in it, half way up: somebody is on the stairs.
        const z = wide(6) / 2 + 0.05;
        patch(k, C.timberPale, 0, 5.5, z, 0.95, 1.15);
        patch(k, C.lamp, 0, 5.62, z + 0.03, 0.7, 0.9);
        patch(k, C.timber, 0, 5.62, z + 0.06, 0.1, 0.9);
      });
  }
  // The room on top: a floor that stands out, a rail, four posts, and the light that never goes out.
  k.box(C.timberPale, w1 + 1.5, 0.28, w1 + 1.5, 0, FLOOR, 0, 0, true);
  const [p, high] = [w1 / 2 + 0.25, 2.35];
  for (const x of [-p, p]) for (const z of [-p, p]) k.box(C.timber, 0.24, high, 0.24, x, FLOOR + 0.28, z);
  if (far) k.box(C.timber, w1 + 0.8, 0.8, w1 + 0.8, 0, FLOOR + 0.28, 0);
  else {
    const r = w1 / 2 + 0.6;
    for (let side = 0; side < 4; side++)
      k.within(0, 0, 0, (side * Math.PI) / 2, () => {
        for (const y of [0.5, 0.95]) k.rail(C.timberPale, [-r, FLOOR + 0.28 + y - 0.1, r], [r, FLOOR + 0.28 + y - 0.1, r], 0.12, 0.12);
        for (const x of [-r, 0]) k.box(C.timberPale, 0.13, 1, 0.13, x, FLOOR + 0.28, r);
      });
    // The bell hangs in the middle, a lantern to each side of it.
    k.rod(C.bronze, 0.42, 0.3, 0.75, 0, FLOOR + 1.35, 0, 8);
    k.box(C.timber, 0.14, 0.6, 0.14, 0, FLOOR + 2.05, 0);
    for (const s of [1, -1]) k.paperLantern(s * 0.95, FLOOR + 1.35, s * 0.95, 0.3, 0.85, 8);
  }
  const y = FLOOR + 0.28 + high;
  k.hip({ w: w1 / 2 + 1.15, d: w1 / 2 + 1.15, y, w1: 0.12, d1: 0.12, y1: y + 1.75, curl: 0.4, sag: 0.4, cols: far ? 1 : 4, rows: far ? 1 : 2, thick: 0.24, wallW: p, wallD: p }, TILED);
  k.taper(C.bronze, 0.34, 0.34, 0.06, 0.06, 0.9, 0, y + 1.6, 0);
  if (!far) k.stopBox(0, 0, w0 / 2 + 0.3, w0 / 2 + 0.3, 0, true);
}

/** The guard's long spears, in a frame behind the barrack at the end of Spear Street: nine of them, as high as a house and half as high again. The frame's length lies along x. */
export function spearStand(k: Kit): void {
  const n = 9;
  const step = 0.95;
  const w = ((n - 1) * step) / 2 + 0.7;
  for (const s of [1, -1]) {
    k.box(C.timber, 0.4, 5.6, 0.4, s * w, -0.4, 0);
    for (const z of [1, -1]) k.beam(C.timber, [s * w, 3.4, 0], [s * w, -0.3, z * 1.3], 0.24, 0.24, false);
    k.stopPost(s * w, 0, 0.3);
  }
  for (const y of [2, 4.9]) k.box(C.timber, w * 2 + 0.9, 0.3, 0.3, 0, y, -0.12, 0, true);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * step;
    // (The tallest in the middle: from the far end of the street it is one fan.)
    const up = 9.6 - 0.32 * Math.abs(i - (n - 1) / 2) + 0.15 * chance(i, 4);
    const lean = x * 0.07;
    k.rod(i % 2 ? C.black : C.redDeep, 0.085, 0.07, up, x, 0, 0.12, 5, false, lean);
    const top = x + lean;
    // A tassel, a guard and the blade: a long flat leaf of steel.
    k.taper(C.cloth, 0.2, 0.2, 0.52, 0.52, 0.12, top, up - 0.95, 0.12);
    k.taper(C.cloth, 0.52, 0.52, 0.16, 0.16, 0.75, top, up - 0.83, 0.12);
    for (const s of [1, -1]) {
      const [l, r, m] = [[top - s * 0.19, up + 0.35, 0.12], [top + s * 0.19, up + 0.35, 0.12], 0.12 + s * 0.05] as [Point, Point, number];
      k.quad([top, up - 0.1, m], r, [top, up + 1.55, m], l, C.ivory, s > 0 ? 1 : 0.86);
    }
  }
  // Two short banners of the guard, white over black, where the frame ends.
  for (const s of [1, -1]) {
    const [x, y] = [s * (w + 0.1), 5.2];
    k.rod(C.timberDark, 0.08, 0.06, 4.6, x, y - 0.2, 0, 5, false);
    k.beam(C.timberDark, [x, y + 4.2, 0], [x + s * 1.05, y + 4.2, 0], 0.08, 0.08);
    for (const [low, tall, tone] of [[0.6, 1.2, C.black], [1.8, 2.35, C.ivory]] as const) k.sheet([x + s * 0.06, y + low, 0], [x + s * 1, y + low, 0], [x + s * 1, y + low + tall, 0], [x + s * 0.06, y + low + tall, 0], tone);
  }
}

/** One of the two leaves of a gate: planks, straps of iron, and studs of bronze in rows. Its middle is at x. */
function leafOf(k: Kit, x: number, wide: number, high: number, z: number): void {
  k.box(C.timber, wide, high, 0.16, x, 0.12, z);
  for (const y of [0.45, high / 2, high - 0.55]) {
    k.box(C.iron, wide - 0.06, 0.24, 0.06, x, y, z + 0.1);
    for (const u of [-0.36, -0.12, 0.12, 0.36]) k.taper(C.bronze, 0.2, 0.2, 0.08, 0.08, 0.08, x + u * wide, y + 0.03, z + 0.17, 0, false, 1.1);
  }
}

/**
 * A gate with barracks to its sides: a high middle with a deep doorway, guard rooms with barred windows that stand out of
 * the wall, and lower wings that run on along the street. It is built round the lot that stands there in the plan of the houses
 * (housesPlan.ts), whose front is at z 0: a load is fetched at that house's door.
 */
export function barrackGate(k: Kit, _far: boolean, site: Site): void {
  const [half, out, back] = [5.3, 0.55, -4.4];
  const [door, eave] = [2.35, 4.35];
  const mid = (out + back) / 2;
  const deep = out - back;
  // ---- The middle: boards below, plaster above, on a foot of stone, to either side of the doorway.
  for (const s of [1, -1]) {
    const w = half - door;
    const x = s * (door + w / 2);
    k.box(C.stonePale, w + 0.16, 0.75, deep + 0.16, x, -0.4, mid);
    k.box(C.black, w, 1.35, deep, x, 0.35, mid);
    k.box(C.ivory, w, eave - 1.5, deep, x, 1.7, mid);
    k.box(C.timber, w, 0.16, 0.12, x, 1.66, out + 0.04);
    // The guard room's window: a box of bars that stands out of the wall, paper behind them.
    const wx = s * (door + 0.62 + (w - 0.62) / 2);
    k.box(C.timber, 1.8, 1.55, 0.4, wx, 1.95, out + 0.18, 0, true);
    patch(k, C.lamp, wx, 2.12, out + 0.395, 1.5, 1.2);
    for (let i = 0; i < 6; i++) k.box(C.timberDark, 0.11, 1.3, 0.09, wx + (i - 2.5) * 0.29, 2.08, out + 0.42);
    k.box(GREY_TILES.top, 2.1, 0.12, 0.7, wx, 3.52, out + 0.28);
    // The gate's own posts, as thick as a man, shod with iron.
    k.box(C.timber, 0.62, eave, 0.62, s * (door + 0.05), 0, out + 0.12);
    k.box(C.iron, 0.7, 0.9, 0.7, s * (door + 0.05), 0, out + 0.12);
    k.box(C.iron, 0.68, 0.2, 0.68, s * (door + 0.05), 2.4, out + 0.12);
    k.paperLantern(s * (door + 0.06), 2.55, out + 0.82, 0.3, 0.95, 9);
    k.beam(C.timberDark, [s * (door + 0.06), 3.62, out + 0.35], [s * (door + 0.06), 3.62, out + 0.95], 0.1, 0.1);
    leafOf(k, (s * door) / 2, door - 0.16, 3.3, 0.14);
  }
  // The lintel, a heavy one, and what fills the wall over the doors.
  k.box(C.timberDark, door * 2, 0.9, 0.5, 0, 3.42, 0.25, 0, true);
  k.box(C.timber, half * 2 + 0.3, 0.52, 0.72, 0, 3.72, out + 0.1, 0, true);
  k.box(C.stonePale, door * 2, 0.14, 1.1, 0, -0.02, 0.35);
  k.within(0, 0, mid, 0, () => k.gable({ w: half + 0.9, d: deep / 2 + 1.25, y: eave, rise: 2.6, sag: 0.25, curl: 0.3, cols: 8, thick: 0.3, inset: 0.8 }, GREY_TILES, C.ivory));
  // ---- The wings.
  for (const s of [1, -1]) {
    // (To the left of the gate in Archers' Row there is a long house already.)
    if (s < 0 && Math.abs(site.turn) < 0.1) continue;
    const [from, to, z] = [half - 0.1, half + 6.9, 0.35];
    const [x, w, d] = [(s * (from + to)) / 2, to - from, z - back];
    k.box(C.stonePale, w + 0.1, 0.6, d + 0.12, x, -0.4, (z + back) / 2);
    k.box(C.black, w, 1.2, d, x, 0.2, (z + back) / 2);
    k.box(C.ivory, w, 1.9, d, x, 1.4, (z + back) / 2);
    k.box(C.timber, w, 0.13, 0.1, x, 1.36, z + 0.04);
    for (let i = 0; i < 3; i++) {
      const wx = x + (i - 1) * 2.25;
      patch(k, C.timber, wx, 1.7, z + 0.03, 1.4, 0.95);
      patch(k, C.lamp, wx, 1.8, z + 0.05, 1.2, 0.75);
      for (let b = 0; b < 5; b++) patch(k, C.timberDark, wx + (b - 2) * 0.24, 1.78, z + 0.075, 0.1, 0.8);
    }
    k.within(x, 0, (z + back) / 2, 0, () => k.gable({ w: w / 2 + 0.35, d: d / 2 + 0.95, y: 3.3, rise: 1.75, sag: 0.2, cols: 5, thick: 0.24, inset: 0.5 }, GREY_TILES, C.ivory));
  }
  const wide = Math.abs(site.turn) < 0.1 ? [-half, half + 6.9] : [-half - 6.9, half + 6.9];
  k.stopBox((wide[0] + wide[1]) / 2, mid, (wide[1] - wide[0]) / 2, deep / 2, 0, true);
}

/** The sand of the riding ground (its rail and its targets are the dressing's, districts/samurai.ts): ninety metres long, its edge ragged where hooves have carried it into the grass. Along x. */
export function ridingSand(k: Kit): void {
  const [n, half] = [36, 45];
  // (It lies on the ground as the ground is, a hand's breadth over it: one that cuts into it flickers.)
  const at = (i: number, v: number): Point => {
    const x = (i / n - 0.5) * 2 * half;
    return [x, k.floor(x, v) + 0.07, v];
  };
  // Its ends are round, and its sides go in and out like the edge of a puddle.
  const edge = (i: number, s: number) => {
    const from = Math.min(i, n - i) / 3;
    return s * (from < 1 ? 3 + 3.2 * Math.sqrt(from) : 6.2) + 0.55 * Math.sin(i * 0.9 + s) + 0.5 * (chance(i, s + 7) - 0.5);
  };
  // The track is darker, and wanders a little: where they all ride.
  const track = (i: number, s: number) => s * 1.5 + 0.7 * Math.sin(i * 0.55) + 0.4 * (chance(i, s + 3) - 0.5);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((c) => [edge(c, -1), track(c, -1), track(c, 1), edge(c, 1)]);
    for (let j = 0; j < 3; j++) k.quad(at(i, a[j + 1]), at(i + 1, b[j + 1]), at(i + 1, b[j]), at(i, a[j]), j === 1 ? TRACK : SAND);
  }
}

/**
 * Where the riding is watched from: a floor of boards at the height of a rider's stirrup, a high roof over its middle and a lower
 * one to either side, and cloth in broad stripes hung below the eaves and drawn up between the posts. It stands across the
 * sand from Inner moat street, so that whoever goes round there has the sand, the rail and the bright front behind them in one look.
 */
export function ridingStand(k: Kit): void {
  const FLOOR = 1.25;
  k.footing(C.stone, 9.9, 2.6, 0.25);
  k.box(C.timberDark, 19.4, 0.24, 4.9, 0, FLOOR - 0.24, 0, 0, true);
  k.box(C.plank, 19.6, 0.1, 5.1, 0, FLOOR, 0);
  // Below the floor: cloth in stripes as broad as a man, indigo and undyed.
  for (let i = 0; i < 16; i++) k.quad([-9.6 + i * 1.2, 0.2, 2.48], [-8.4 + i * 1.2, 0.2, 2.48], [-8.4 + i * 1.2, FLOOR - 0.05, 2.56], [-9.6 + i * 1.2, FLOOR - 0.05, 2.56], i % 2 ? C.ivory : BLUE);
  for (const [x, half, eave, rise] of [[0, 3.4, 5.4, 2.7], [-6.5, 3, 4.2, 1.7], [6.5, 3, 4.2, 1.7]]) {
    for (const px of [-half + 0.15, half - 0.15]) for (const z of [-2.2, 2.2]) k.box(C.timber, 0.3, eave - FLOOR, 0.3, x + px, FLOOR, z);
    // A back of gold paper: it is what shines from across the moat.
    k.box(C.gold, half * 2 - 0.3, eave - FLOOR - 1.1, 0.1, x, FLOOR + 0.1, -2.1);
    k.box(C.timberDark, half * 2 + 0.3, 0.3, 0.3, x, eave - 0.3, 2.2, 0, true);
    k.within(x, 0, 0, 0, () => k.hipGable({ w: half + 1, d: 3.5, y: eave, rise, wallW: half, wallD: 2.3, curl: 0.35, cols: 5, thick: 0.24 }, GREY_TILES, C.ivory));
    // The curtain, drawn up in the middle of each bay with a cord.
    const n = 6;
    const low = (i: number) => eave - 0.45 - (x === 0 ? 1.5 : 1.15) * (0.35 + 0.65 * Math.abs((i / n) * 2 - 1));
    for (let i = 0; i < n; i++) {
      const [a, b] = [x - half + 0.2 + ((half * 2 - 0.4) * i) / n, x - half + 0.2 + ((half * 2 - 0.4) * (i + 1)) / n];
      k.sheet([a, low(i), 2.42], [b, low(i + 1), 2.42], [b, eave - 0.25, 2.36], [a, eave - 0.25, 2.36], i % 2 ? C.ivory : BLUE);
    }
    for (const px of [-half + 0.5, half - 0.5]) k.paperLantern(x + px, eave - 1.3, 2.95, 0.3, 0.85, 7);
  }
  // A rail in front of whoever sits there, and steps at the middle.
  for (const s of [-1, 1]) k.rail(C.red, [s * 1.4, FLOOR + 0.75, 2.45], [s * 9.7, FLOOR + 0.75, 2.45], 0.12, 0.12);
  for (let i = 0; i < 3; i++) k.box(C.timberPale, 2.2, 0.38 * (3 - i), 0.45, 0, 0.02, 2.75 + i * 0.42);
  k.stopBox(0, 0.3, 9.9, 2.9, 0, true);
  // Three long banners at either end, higher than its roof: by them it is found from the far side of the ring.
  for (const s of [-1, 1])
    for (const [i, x] of [11.2, 13, 14.8].entries()) {
      const [top, foot] = [11.6 - i * 0.9, k.floor(s * x, 1.4)];
      k.rod(C.timberPale, 0.1, 0.07, top - foot, s * x, foot, 1.4, 5, true);
      k.beam(C.timberPale, [s * x, top - 0.25, 1.4], [s * x + 1.25, top - 0.25, 1.4], 0.07, 0.07, false);
      const cloth = (y0: number, y1: number, tone: Paint) => k.sheet([s * x + 0.08, y0, 1.4], [s * x + 1.2, y0, 1.4 + 0.12 * (top - y0) * 0.2], [s * x + 1.2, y1, 1.4 + 0.12 * (top - y1) * 0.2], [s * x + 0.08, y1, 1.4], tone);
      const tone = [BLUE, C.gold, BLUE][i];
      cloth(top - 1.5, top - 0.25, C.ivory);
      cloth(top - 6, top - 1.5, tone);
      k.stopPost(s * x, 1.4, 0.18);
    }
}
