import { C, chance, Kit, paint, TURF, type Paint, type Point, type RoofPaints } from './landmarksKit';
import type { ValleyLand } from './valleyLand';

/**
 * What the sights and the gates are both made of: the colours of their roofs, the walls of a storey, castle towers, and
 * white walls with a roof of tiles.
 */
const QUARTER = Math.PI / 2;
export const TILED: RoofPaints = { top: C.tile, edge: C.tileDark, under: C.timberDark };
export const PLASTERED: RoofPaints = { top: C.tile, edge: C.ridge, under: C.ivoryDim };
export const BARK: RoofPaints = { top: C.barkLaid, edge: C.timberDark, under: C.timberDark };
export const THATCH: RoofPaints = { top: C.thatch, edge: C.thatchEdge, under: C.timberDark };
export const COPPER: RoofPaints = { top: C.copper, edge: C.timberDark, under: C.timberDark };

/** The four walls of a storey, one after another: each time with +z out of the wall. `reach` is half the wall, `out` how far off the middle it is. */
export function walls(k: Kit, w: number, d: number, make: (reach: number, out: number, side: number) => void): void {
  for (let side = 0; side < 4; side++) k.within(0, 0, 0, side * QUARTER, () => make(side % 2 ? d : w, side % 2 ? w : d, side));
}
/** A flat patch on a wall that looks toward +z. */
export const patch = (k: Kit, c: Paint, x: number, y: number, z: number, w: number, h: number, shade = 1) => k.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], c, shade);

/** One tower of a castle, storey on storey: half its size and its height at each, and a gable on some of its roofs. `slope` is how high the roof between two storeys climbs. */
export function* tower(k: Kit, far: boolean, y: number, storeys: Array<[number, number, number]>, top: number, eaves: number, gables: number, slope = 1.7): Generator<void> {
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

/** A white wall with a roof of tiles on a stone foot, from one place to another in the thing's own space. It is higher than the camera, which has to be told to stay out of it. */
export function whiteWall(k: Kit, ax: number, az: number, bx: number, bz: number, high = 2.6, stops = true): void {
  const [ya, yb] = [k.floor(ax, az), k.floor(bx, bz)];
  // (Each length runs a hand's breadth into the next, so that no light comes through between them.)
  const long = Math.hypot(bx - ax, bz - az) || 1;
  const [ox, oz] = [((bx - ax) / long) * 0.12, ((bz - az) / long) * 0.12];
  const at = (up: number): [Point, Point] => [[ax - ox, ya + up, az - oz], [bx + ox, yb + up, bz + oz]];
  k.rail(C.stone, ...at(-0.8), 1.5, 1.8);
  k.rail(C.ivory, ...at(1), 0.7, high - 1);
  // Its little roof: two slopes, the ends of their tiles, and a ridge.
  const [sx, sz] = [(-(bz - az) / long) * 0.8, ((bx - ax) / long) * 0.8];
  for (const s of [1, -1]) {
    const [a, b] = at(high).map((p): Point => [p[0] + sx * s, p[1], p[2] + sz * s]) as [Point, Point];
    const [c, d] = at(high + 0.42);
    const lower = (p: Point): Point => [p[0], p[1] - 0.18, p[2]];
    if (s > 0) (k.quad(a, b, d, c, C.tile), k.quad(lower(a), lower(b), b, a, C.tileDark));
    else (k.quad(b, a, c, d, C.tile, 0.94), k.quad(lower(b), lower(a), a, b, C.tileDark));
  }
  k.rail(C.tileDark, ...at(high + 0.34), 0.34, 0.26);
  if (stops) k.stopBox((ax + bx) / 2, (az + bz) / 2, 0.7, Math.hypot(bx - ax, bz - az) / 2, Math.atan2(bx - ax, bz - az), true);
}

/** A watch tower at a wall's corner. */
export function turret(k: Kit, x: number, z: number, turn: number, s = 1, far = false): void {
  k.within(x, k.floor(x, z), z, turn, () => {
    if (far) {
      k.taper(C.stone, 10.4 * s, 9.2 * s, 8.4 * s, 7.2 * s, 4.4 * s, 0, -1.6, 0);
      k.box(C.ivory, 7.8 * s, 3.4 * s, 6.6 * s, 0, 2.8 * s, 0);
      k.hip({ w: 5.2 * s, d: 4.6 * s, y: 6.2 * s, w1: 3 * s, d1: 2.4 * s, y1: 7.3 * s, cols: 1, rows: 1, wallW: 3.9 * s, wallD: 3.3 * s }, PLASTERED);
      k.box(C.ivory, 5.6 * s, 2.7 * s, 4.4 * s, 0, 7 * s, 0);
      k.hip({ w: 4.1 * s, d: 3.5 * s, y: 9.5 * s, w1: 2.6 * s, d1: 0.1, y1: 12.1 * s, cols: 1, rows: 1, wallW: 2.8 * s, wallD: 2.2 * s }, PLASTERED);
      return;
    }
    k.stones(5.2 * s, 4.6 * s, 4.2 * s, 3.6 * s, -1.6, 4.4 * s, 4, 3);
    k.box(C.ivory, 7.8 * s, 3.4 * s, 6.6 * s, 0, 2.8 * s, 0);
    walls(k, 3.9 * s, 3.3 * s, (reach, out) => {
      for (const u of [-0.45, 0.45]) patch(k, C.hollow, u * reach, 4.2 * s, out + 0.05, 0.8, 1.1);
    });
    k.hip({ w: 5.2 * s, d: 4.6 * s, y: 6.2 * s, w1: 3 * s, d1: 2.4 * s, y1: 7.3 * s, curl: 0.35, cols: 4, rows: 1, wallW: 3.9 * s, wallD: 3.3 * s }, PLASTERED);
    k.box(C.ivory, 5.6 * s, 2.7 * s, 4.4 * s, 0, 7 * s, 0);
    k.hipGable({ w: 4.1 * s, d: 3.5 * s, y: 9.5 * s, rise: 2.6 * s, wallW: 2.8 * s, wallD: 2.2 * s, curl: 0.4, cols: 4 }, PLASTERED, C.ivory);
    k.stopBox(0, 0, 4.6 * s, 4 * s, 0, true);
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

/** The stones of the bank came from more than one quarry. And the grass on top of them. */
const STONES = [C.stonePale, C.stonePale, C.stone, paint(0xa8987f, C.stone[3]), paint(0x8b9088, C.stone[3])];
const BANK = paint(0x6f8748, TURF);

/** A length of the stone that holds the castle's bank up over the outer moat: `at(i, r)` is a place on a ring round the keep. It lies in front of the earth, and leaves room under a bridge. */
export function bankWall(k: Kit, land: ValleyLand, at: (i: number, r: number) => [number, number], i: number): void {
  const TOP = 267.2;
  const FOOT = 272.2;
  const COLS = 7;
  const ROWS = 4;
  k.stand(0, 0, 0);
  const place = (c: number, row: number): Point => {
    const t = row / ROWS;
    // (Steep above and spreading below.)
    const r = FOOT + (TOP - FOOT) * (1 - (1 - t) ** 1.8);
    const [x, z] = at(i + c / COLS, r);
    const [ex, ez] = at(i + c / COLS, 262.5);
    // (Under a bridge it stops short of the planks.)
    const over = land.roadAt(x, z, 12);
    const top = Math.min(land.height(ex, ez) + 0.12, over && over.far < over.road.width / 2 + 1.4 ? over.y - 0.75 : 99);
    return [x, -5.4 + (top + 5.4) * t, z];
  };
  /** Where a joint is: each stone lies over the joint of two. */
  const joint = (c: number, row: number) => (c === 0 || c === COLS ? c : c + (row % 2 ? 0.25 : -0.2) + 0.35 * (chance(i * 7 + c, row, 6) - 0.5));
  for (let c = 0; c < COLS; c++) {
    for (let row = 0; row < ROWS; row++) {
      const [l, r] = [joint(c, row), joint(c + 1, row)];
      k.quad(place(l, row), place(r, row), place(r, row + 1), place(l, row + 1), STONES[Math.floor(chance(c, i * 5 + row, 2) * STONES.length)], 0.74 + 0.36 * chance(i * 7 + c, row, 4));
    }
    // The strip of earth between it and the wall.
    const [p, q] = [place(c, ROWS), place(c + 1, ROWS)];
    const [a, b] = [at(i + c / COLS, 261.4), at(i + (c + 1) / COLS, 261.4)];
    // (Without ink: a lawn has no joints.)
    k.plain(() => k.quad(p, q, [b[0], q[1] + 0.05, b[1]], [a[0], p[1] + 0.05, a[1]], BANK));
  }
}
