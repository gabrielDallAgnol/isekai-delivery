import { C, chance, Kit, paint, type Paint, type Point } from './landmarksKit';
import { patch, TILED, walls } from './landmarksWalls';
import { KEEP } from '../map/valley';
import type { Site } from './landmarksSites';
import type { ValleyLand } from './valleyLand';

/**
 * What stands over the city's streets and is read against the sky, from one end of a street to the other.
 *
 *   - The WARD GATES. The three long streets of the merchants run a kilometre and more from east to west, and whoever drove
 *     them toward the morning had nothing ahead but sky. Each has a gate of its own now, where it meets the ring's side, the
 *     boulevard and the great avenue: a drum tower over Long Street, a dyer's drying frame over Cloth Street, a lantern as
 *     large as a cart over Paper Street. The street is narrower there and darker for a moment, and then it goes on.
 *   - The CRAFT SIGNS. The craftsmen's lanes, the short streets down from the castle and the four side streets of the post
 *     town are named after a trade, and looked all alike. Now each has at its mouth what it makes, as large as the frame
 *     that carries it: a salt heap, a brush, a skein, a bowl. Nothing is written on any of them: the shape is the word.
 *
 * All of them are seen from both sides alike, and nothing hangs lower than a car with a high load on it. Their posts stand
 * at the street's edges, where a house has its own corner posts.
 */

const INDIGO = paint(0x2f4f8f);
const SKY = paint(0x5f86b8);
const PALE = paint(0xa9bfd0);
const PERSIMMON = paint(0xc8792f);
const MOSS = paint(0x5d6a3c);
const UNDYED = paint(0xe9dcc0);
const STRAW = paint(0xd9a94e);
const LEAF = paint(0x8a9a4e);
/** Bamboo that has been cut and has dried: a green one shone out of the street like nothing else in it. */
const CANE = paint(0xb59a5e);
/** Lacquer, soot and the glaze of a jar: smooth things, without the grain that timber has. */
const LACQUER = paint(0xa8322a);
const SOOT = paint(0x2b2729);
const GLAZE = paint(0x8a4f2c);
const DRIP = paint(0x3f2c24);
const BOXWOOD = paint(0xcf9d55);
const STEEL = paint(0xb9bcc0);
const SALT = paint(0xf6f1e6);
const RAW_SILK = paint(0xecd28c);

// ---- Where the castle is seen from the street round it.

/**
 * A gap in the row on the water's side of Outer moat street, eighty metres long: the bend that has run between two walls
 * comes out on the water, with the white wall, a tower and the keep on its other side, and is shut again two seconds later.
 * Falcon Row ends on the one in the west, Ink Lane and the diagonal on the one in the east, so that each of the three has
 * the castle at its end. The verge is wide and quite empty: whoever dares takes the bend over it, along the low wall.
 */
export function* moatView(k: Kit, site: Site, land: ValleyLand): Generator<void> {
  k.stand(0, 0, 0);
  const mid = Math.atan2(site.z - KEEP.z, site.x - KEEP.x);
  const on = (along: number, r: number): Point => {
    const a = mid + along / 320;
    const [x, z] = [KEEP.x + Math.cos(a) * r, KEEP.z + Math.sin(a) * r];
    return [x, land.height(x, z), z];
  };
  // (At each end the wall comes forward to the front of the house there: no corner holds a car.)
  const EDGE = 311;
  const line = [on(-site.halfW - 1, 322.4), on(-site.halfW + 2.5, 314.5), ...Array.from({ length: 20 }, (_, i) => on((i / 19 - 0.5) * 2 * (site.halfW - 6), EDGE)), on(site.halfW - 2.5, 314.5), on(site.halfW + 1, 322.4)];
  for (let i = 0; i + 1 < line.length; i++) {
    if (i % 8 === 7) yield;
    const [p, q] = [line[i], line[i + 1]];
    const h = 0.6 + 0.1 * chance(i, 3);
    const [low, top] = [Math.min(p[1], q[1]) - 1, Math.max(p[1], q[1]) + h];
    k.rail(C.stone, [p[0], low, p[2]], [q[0], low, q[2]], 0.8, top - low, 0.92 + 0.16 * chance(i, 5));
    k.rail(C.stonePale, [p[0], top - 0.02, p[2]], [q[0], top - 0.02, q[2]], 1.02, 0.2);
    const [mx, mz, dx, dz] = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, q[0] - p[0], q[2] - p[2]];
    k.stopBox(mx, mz, 0.5, Math.hypot(dx, dz) / 2 + 0.1, Math.atan2(dx, dz));
    if (i === 5 || i === 11 || i === 17) k.stoneLantern(mx, top + 0.16, mz, 2.5, false);
  }
  yield;
  // Two old pines at either end, over the water: they are the frame, and between them there is nothing.
  for (const [along, high] of [[-site.halfW + 7, 9.5], [-site.halfW + 14, 7], [site.halfW - 7, 10]]) {
    const p = on(along, EDGE - 1.8);
    k.pineTree(p[0], p[1], p[2], high, along, 6);
  }
}

/** The yard before the bell tower: worn slabs from Cloth Street to the foot of its steps, a pair of lanterns, and a pine at either side of them. A car has room to turn in it. */
export function bellCourt(k: Kit): void {
  k.plain(() => {
    for (let z = -5, row = 0; z < 7; z += 1.5, row++)
      for (let x = -5.4 + (row % 2) * 0.9; x < 5; x += 1.8) {
        const over = (px: number, pz: number): Point => [px, k.floor(px, pz) + 0.05, pz];
        k.quad(over(x, z + 1.42), over(x + 1.72, z + 1.42), over(x + 1.72, z), over(x, z), C.stonePale, 0.8 + 0.24 * chance(row, x + 9, 4));
      }
  });
  for (const s of [-1, 1]) {
    k.stoneLantern(s * 5.2, k.floor(s * 5.2, 4.6), 4.6, 3);
    k.pineTree(s * 5, k.floor(s * 5, -4), -4, s > 0 ? 5.6 : 4.6, s * 9, 5);
    k.stopPost(s * 5, -4, 0.35);
  }
}

/** The lowest that anything hangs over the street, metres. */
const LOW = 5.1;

/** The two posts of whatever stands across a street, each on a foot of stone, down to its own ground. */
function posts(k: Kit, half: number, high: number, thick: number, z = 0): void {
  for (const s of [1, -1]) {
    const y = k.floor(s * half, z);
    k.box(C.stone, thick * 1.9, 0.75, thick * 1.9, s * half, y - 0.4, z);
    k.box(C.timberDark, thick, high - y, thick, s * half, y, z);
  }
}

// ---- The ward gates.

/** Long Street's: two pairs of legs, a skirt of tiles, and on top of it an open room with the drum that is beaten when the gates are shut. Twelve metres to its ridge. */
export function* drumGate(k: Kit, half: number): Generator<void> {
  const [deep, over] = [1.35, 5.3];
  for (const z of [deep, -deep]) {
    posts(k, half, over + 0.5, 0.46, z);
    k.box(C.timber, half * 2 + 1.5, 0.5, 0.42, 0, over, z, 0, true);
    for (const s of [1, -1]) k.beam(C.timber, [s * half, over - 1.7, z], [s * (half - 1.7), over + 0.1, z], 0.26, 0.26, false);
  }
  for (const s of [1, -1]) {
    k.stopBox(s * half, 0, 0.34, deep + 0.3);
    k.box(C.timber, 0.36, 0.4, deep * 2 + 1, s * half, over - 0.42, 0, 0, true);
    for (const x of [2.9, half - 1.5]) k.paperLantern(s * x, over - 1.05, 0, 0.42, 1.1, 8);
  }
  // Boards under it, so that the light goes for a moment; then the skirt of tiles.
  k.box(C.timberDark, half * 2 + 0.6, 0.16, deep * 2 + 0.2, 0, over + 0.5, 0, 0, true);
  k.hip({ w: half + 1.5, d: deep + 1.5, y: over + 0.95, w1: 3.1, d1: 1.6, y1: over + 2.1, curl: 0.35, sag: 0.4, cols: 6, rows: 1, thick: 0.24, wallW: half + 0.4, wallD: deep + 0.2 }, TILED);
  yield;
  const [y, w, d, room] = [over + 2, 2.6, 1.5, 2.5];
  k.box(C.black, w * 2 + 0.5, 0.95, d * 2 + 0.4, 0, y - 0.1, 0);
  for (const x of [-w, w]) for (const z of [-d, d]) k.box(C.timber, 0.3, room, 0.3, x, y + 0.8, z);
  walls(k, w, d, (reach, out) => patch(k, C.timberPale, 0, y + 1.05, out + 0.23, reach * 2 + 0.4, 0.16));
  // The drum lies with its two heads to the street's two ends.
  k.within(0, y + 2.05, 0, 0, () => {
    const [r, half1, n] = [0.98, 0.82, 12];
    const on = (i: number, z: number, far: number): Point => [Math.sin((i / n) * Math.PI * 2) * far, Math.cos((i / n) * Math.PI * 2) * far, z];
    k.plain(() => {
      for (let i = 0; i < n; i++) {
        const shade = 0.75 + 0.35 * Math.max(0, Math.cos(((i + 0.5) / n) * Math.PI * 2));
        k.quad(on(i, half1, r), on(i + 1, half1, r), on(i + 1, -half1, r), on(i, -half1, r), LACQUER, shade);
        for (const s of [1, -1]) {
          const [a, b] = s > 0 ? [i + 1, i] : [i, i + 1];
          k.tri(on(a, s * half1, r), on(b, s * half1, r), [0, 0, s * half1], UNDYED);
          k.quad(on(a, s * (half1 + 0.02), r), on(b, s * (half1 + 0.02), r), on(b, s * (half1 + 0.02), r * 0.86), on(a, s * (half1 + 0.02), r * 0.86), C.black);
        }
      }
    });
  });
  k.box(C.timber, 1.5, 0.3, 1.1, 0, y + 0.85, 0);
  yield;
  k.hipGable({ w: w + 1.5, d: d + 1.35, y: y + 0.8 + room, rise: 2.3, wallW: w, wallD: d, curl: 0.6, cols: 6, thick: 0.28 }, TILED, C.ivory);
}

/** A plain roofed gate, where Long Street comes out on the great avenue: three lanterns in a row under its beam. */
export function streetGate(k: Kit, half: number): void {
  posts(k, half, 6.7, 0.5);
  k.box(C.timber, half * 2 + 1.4, 0.5, 0.4, 0, 5.5, 0, 0, true);
  k.box(C.timber, half * 2 + 2, 0.34, 0.34, 0, 6.4, 0, 0, true);
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) k.box(C.timber, 0.24, 0.45, 0.24, x, 6, 0);
  for (const s of [1, -1]) {
    k.stopPost(s * half, 0, 0.34);
    k.beam(C.timber, [s * half, 4.1, 0], [s * (half - 1.5), 5.6, 0], 0.26, 0.26, false);
    for (const z of [1, -1]) k.beam(C.timber, [s * half, 6.6, z * 1.2], [s * half, 5.8, 0], 0.22, 0.22, false);
  }
  for (const x of [-3.1, 0, 3.1]) k.paperLantern(x, 4.2, 0, 0.48, 1.35, 9);
  k.gable({ w: half + 1.6, d: 1.9, y: 6.85, rise: 1.35, sag: 0.3, curl: 0.35, cols: 8, rows: 1, thick: 0.24 }, TILED, C.timberDark);
}

/** Paper Street's: a tall narrow gate, and all of it is there for one lantern. */
export function lanternGate(k: Kit, half: number): void {
  posts(k, half, 9.2, 0.5);
  for (const s of [1, -1]) {
    k.stopPost(s * half, 0, 0.34);
    k.beam(C.timber, [s * half, 7.1, 0], [s * (half - 1.4), 8.5, 0], 0.24, 0.24, false);
    for (const z of [1, -1]) k.beam(C.timber, [s * half, 9.1, z * 1.1], [s * half, 8.1, 0], 0.2, 0.2, false);
    // A smaller one before each post, at the height of an upper window.
    k.paperLantern(s * (half - 0.72), 5.2, 0, 0.4, 1.1, 8);
    k.box(C.timber, 0.9, 0.14, 0.14, s * (half - 0.5), 6.32, 0, 0, true);
  }
  k.box(C.timber, half * 2 + 1.5, 0.46, 0.4, 0, 8.4, 0, 0, true);
  k.paperLantern(0, 4.75, 0, 1.5, 3.65, 14);
  k.gable({ w: half + 1.5, d: 1.9, y: 9.25, rise: 1.45, sag: 0.3, curl: 0.4, cols: 7, rows: 1, thick: 0.24 }, TILED, C.timberDark);
}

/** What each ward of Cloth Street dyes with, as in the street itself (districts/stretch.ts), and undyed cloth between. (Never red beside undyed: that is a short cut's.) */
const DYED = {
  west: [INDIGO, UNDYED, SKY, PALE],
  middle: [PERSIMMON, UNDYED, STRAW, PERSIMMON],
  east: [MOSS, UNDYED, LEAF, UNDYED],
};
/** Cloth Street's: the dyers' drying frame, thirteen metres of bamboo across the street, two rows of cloth on it one over the other. */
export function clothGate(k: Kit, half: number, x: number): void {
  const seed = Math.abs(Math.round(x));
  const ward = x < 0 ? 'west' : x < 220 ? 'middle' : 'east';
  const high = 13;
  for (const s of [1, -1]) {
    const y = k.floor(s * half, 0);
    for (const z of [0.55, -0.55]) k.beam(CANE, [s * (half + 0.05), y - 0.3, z * 1.7], [s * half, high, z * 0.25], 0.24, 0.24);
    k.stopPost(s * half, 0.8, 0.22);
    k.stopPost(s * half, -0.8, 0.22);
    for (const up of [3.4, 8.6]) k.beam(CANE, [s * half, up, 0.95 - up * 0.06], [s * half, up, up * 0.06 - 0.95], 0.13, 0.13);
  }
  const dyes = DYED[ward];
  const many = 7;
  const each = (half * 2 - 0.7) / many;
  // (Seen from far off as two bands of colour over the roofs. No two next to each other are the red and the white of a short cut.)
  for (const [row, top, long] of [[0, 12.4, 3.5], [1, 8.5, 2.9]] as const) {
    k.beam(CANE, [-half - 0.8, top + 0.08, 0], [half + 0.8, top + 0.08, 0], 0.2, 0.2);
    for (let i = 0; i < many; i++) {
      const x = (i - (many - 1) / 2) * each;
      const [w, foot] = [each * 0.45, top - long + 0.55 * chance(seed + i, row, 3)];
      const mid = (top + foot) / 2;
      const tone = dyes[(i + row * 2 + seed) % dyes.length];
      // (It hangs over the pole, and the wind has the lower half of it.)
      const blown = 0.28 + 0.2 * chance(i, seed, row);
      k.sheet([x - w, mid, 0.05], [x + w, mid, 0.05], [x + w, top + 0.15, 0], [x - w, top + 0.15, 0], tone);
      k.sheet([x - w, foot, blown], [x + w, foot, blown + 0.1], [x + w, mid, 0.05], [x - w, mid, 0.05], tone, 0.93);
    }
  }
}

// ---- The craft signs.

/** Something round that lies on its side with its ends to the street's two ends. */
function drumOf(k: Kit, side: Paint, end: Paint, r: number, long: number, x: number, y: number, n = 10): void {
  const on = (i: number, z: number): Point => [x + Math.sin((i / n) * Math.PI * 2) * r, y + Math.cos((i / n) * Math.PI * 2) * r, z];
  k.plain(() => {
    for (let i = 0; i < n; i++) {
      k.quad(on(i, long / 2), on(i + 1, long / 2), on(i + 1, -long / 2), on(i, -long / 2), side, 0.8 + 0.3 * Math.max(0, Math.cos(((i + 0.5) / n) * Math.PI * 2)));
      k.tri(on(i + 1, long / 2), on(i, long / 2), [x, y, long / 2], end);
      k.tri(on(i, -long / 2), on(i + 1, -long / 2), [x, y, -long / 2], end);
    }
  });
}
/** A flat ring that stands across the street, seen from both sides. */
function ring(k: Kit, c: Paint, x: number, y: number, r: number, wide: number, n = 14): void {
  k.plain(() => {
    for (let i = 0; i < n; i++) {
      const p = (j: number, far: number): Point => [x + Math.sin((j / n) * Math.PI * 2) * far, y + Math.cos((j / n) * Math.PI * 2) * far, 0];
      k.sheet(p(i + 1, r - wide), p(i, r - wide), p(i, r), p(i + 1, r), c, i % 2 ? 0.9 : 1.05);
    }
  });
}

/** What each craft shows: made with its foot at `y`, about four metres wide and three high. `hung` is for what needs a beam over it. */
interface Craft {
  hung?: boolean;
  make: (k: Kit, y: number) => void;
}
const CRAFTS = {
  /** A heap of white salt on its board, a straw bag to either side. */
  salt: {
    make(k, y) {
      k.box(C.timberPale, 3.4, 0.22, 1.7, 0, y, 0, 0, true);
      k.rod(SALT, 1.4, 0.95, 0.95, 0, y + 0.22, 0, 11, false);
      k.rod(SALT, 0.95, 0.1, 1.55, 0, y + 1.17, 0, 11);
      for (const s of [1, -1]) {
        k.rod(C.thatch, 0.42, 0.5, 0.9, s * 1.95, y, 0, 8, false);
        k.rod(C.thatch, 0.5, 0.12, 0.4, s * 1.95, y + 0.9, 0, 8);
        k.rod(C.thatchEdge, 0.13, 0.3, 0.32, s * 1.95, y + 1.28, 0, 6);
      }
    },
  },
  /** A brush with its tip in the air, between two sticks of ink. */
  ink: {
    make(k, y) {
      k.rod(CANE, 0.24, 0.24, 1.75, 0, y, 0, 8, false);
      k.rod(C.gold, 0.32, 0.36, 0.26, 0, y + 1.7, 0, 9);
      k.rod(SOOT, 0.34, 0.52, 0.55, 0, y + 1.96, 0, 9, false);
      k.rod(SOOT, 0.52, 0.03, 1.35, 0, y + 2.51, 0, 9, false);
      for (const s of [1, -1]) {
        k.box(SOOT, 0.95, 1.9, 0.42, s * 1.55, y, 0);
        for (const z of [0.23, -0.23]) k.sheet([s * 1.55 - 0.3, y + 1.3, z], [s * 1.55 + 0.3, y + 1.3, z], [s * 1.55 + 0.3, y + 1.55, z], [s * 1.55 - 0.3, y + 1.55, z], C.gold);
      }
    },
  },
  /** Three hanks of silk, each twisted once in its middle as they are sold. (With a loose end under a knot they were three fishes.) */
  silk: {
    hung: true,
    make(k, y) {
      for (const [i, tone] of [PERSIMMON, RAW_SILK, INDIGO].entries()) {
        const x = (i - 1) * 1.75;
        const [size, top] = [i === 1 ? 1.12 : 0.95, y + 3.5];
        const rings = [[0.3, 0], [1.15, 0.65], [1.05, 1.15], [0.5, 1.62], [1.1, 2.1], [1.15, 2.55], [0.75, 3.05]];
        for (let j = 0; j + 1 < rings.length; j++) {
          const [[w1, up], [w0, down]] = [rings[j], rings[j + 1]];
          k.taper(tone, w0 * size, w0 * 0.45, w1 * size, w1 * 0.45, (down - up) * size, x, top - down * size, 0, 0, j === rings.length - 2, j % 2 ? 0.94 : 1.06);
        }
        k.box(C.gold, 0.62 * size, 0.2, 0.36, x, top - 1.72 * size, 0, 0, true);
      }
    },
  },
  /** A soup bowl for a giant, red under a black lid. */
  lacquer: {
    make(k, y) {
      k.rod(LACQUER, 0.95, 0.85, 0.4, 0, y, 0, 13, false);
      k.rod(LACQUER, 0.9, 1.75, 0.8, 0, y + 0.38, 0, 13, false);
      k.rod(LACQUER, 1.75, 2.05, 0.75, 0, y + 1.18, 0, 13, false, 0, 0, 1.08);
      k.rod(C.gold, 2.08, 2.08, 0.14, 0, y + 1.9, 0, 13);
      k.rod(SOOT, 1.92, 1.5, 0.45, 0, y + 2.04, 0, 13, false);
      k.rod(SOOT, 1.5, 0.6, 0.4, 0, y + 2.49, 0, 13);
      k.rod(SOOT, 0.62, 0.8, 0.36, 0, y + 2.8, 0, 12);
    },
  },
  lantern: {
    hung: true,
    make(k, y) {
      k.paperLantern(0, y - 0.1, 0, 1.35, 3.4, 13);
      for (const s of [1, -1]) k.paperLantern(s * 2.45, y + 1.6, 0, 0.55, 1.6, 9);
    },
  },
  /** A bobbin, full of moss-green thread. */
  weaver: {
    make(k, y) {
      for (const [up, tall] of [[0, 0.3], [2.75, 0.3]]) k.rod(C.timberPale, 1.35, 1.35, tall, 0, y + up, 0, 12);
      k.rod(MOSS, 0.62, 1.02, 1.05, 0, y + 0.3, 0, 12, false);
      k.rod(MOSS, 1.02, 0.62, 1.4, 0, y + 1.35, 0, 12, false, 0, 0, 1.12);
      k.rod(C.timber, 0.24, 0.24, 0.6, 0, y + 3.05, 0, 7);
      k.beam(MOSS, [0.95, y + 1.4, 0], [3.4, y + 0.1, 0], 0.09, 0.09);
    },
  },
  /** Five lengths out of the five vats, from the first dip to the last. */
  dyer: {
    hung: true,
    make(k, y) {
      for (const [i, tone] of [PALE, SKY, INDIGO, SKY, PALE].entries()) {
        const x = (i - 2) * 1.14;
        const foot = y + 0.9 - (i === 2 ? 0.9 : i % 2 ? 0.45 : 0);
        k.sheet([x - 0.5, foot, 0.22], [x + 0.5, foot, 0.12], [x + 0.5, y + 1.9, 0], [x - 0.5, y + 1.9, 0], tone, 0.95);
        k.sheet([x - 0.5, y + 1.9, 0], [x + 0.5, y + 1.9, 0], [x + 0.5, y + 3.5, 0], [x - 0.5, y + 3.5, 0], tone);
      }
    },
  },
  /** A jar for water, its dark glaze run down over the shoulder. */
  potter: {
    make(k, y) {
      k.rod(GLAZE, 0.72, 1.42, 1.15, 0, y, 0, 13, false);
      k.rod(GLAZE, 1.42, 1.5, 0.45, 0, y + 1.15, 0, 13, false, 0, 0, 1.08);
      k.rod(DRIP, 1.53, 1.3, 0.55, 0, y + 1.6, 0, 13, false);
      k.rod(DRIP, 1.3, 0.72, 0.5, 0, y + 2.15, 0, 13, false);
      k.rod(GLAZE, 0.7, 0.92, 0.42, 0, y + 2.65, 0, 13);
      // (The runs of it, each as long as it liked.)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        k.within(0, 0, 0, a, () => patch(k, DRIP, 0, y + 1.6 - 0.75 * chance(i, 2), 1.54, 0.34, 0.8 * chance(i, 2) + 0.05));
      }
    },
  },
  /** A cask of miso with the stones on its lid. */
  miso: {
    make(k, y) {
      k.rod(C.timberPale, 1.35, 1.5, 1.95, 0, y, 0, 13);
      for (const up of [0.3, 0.7, 1.55]) k.rod(CANE, 1.4 + up * 0.075, 1.41 + up * 0.075, 0.16, 0, y + up, 0, 13, false);
      for (const [x, z, r, seed] of [[-0.62, 0.2, 0.62, 3], [0.62, 0.1, 0.66, 7], [0, -0.3, 0.6, 5], [0.05, 0, 0.55, 9]] as const) k.rock(C.stonePale, x, y + (seed === 9 ? 2.45 : 1.95), z, r, r * 0.95, r, seed, 7, 3, 0.2);
    },
  },
  /** Three bales of rice, one on two. */
  rice: {
    make(k, y) {
      k.box(C.timberPale, 3.7, 0.2, 1.5, 0, y, 0, 0, true);
      for (const [x, up] of [[-0.86, 1.04], [0.86, 1.04], [0, 2.5]]) {
        drumOf(k, C.thatch, C.thatch, 0.84, 1.7, x, y + up, 11);
        for (const z of [0.5, -0.5]) k.within(0, 0, z, 0, () => ring(k, C.thatchEdge, x, y + up, 0.88, 0.09, 11));
        for (const z of [0.88, -0.88]) k.within(0, 0, z, 0, () => ring(k, C.thatchEdge, x, y + up, 0.5, 0.14, 11));
      }
    },
  },
  /** A tub, and behind it the hoop that will hold the next. */
  cooper: {
    make(k, y) {
      ring(k, CANE, 0, y + 1.75, 1.8, 0.2, 18);
      k.rod(C.timberPale, 0.95, 1.2, 1.25, 0, y, 0.35, 12, false);
      k.rod(C.hollow, 1.1, 1.1, 0.03, 0, y + 1.12, 0.35, 12);
      for (const up of [0.22, 0.85]) k.rod(CANE, 1.01 + up * 0.2, 1.03 + up * 0.2, 0.15, 0, y + up, 0.35, 12, false);
    },
  },
  /** An open fan. */
  fan: {
    make(k, y) {
      const n = 10;
      const at = (i: number, r: number, z = 0): Point => {
        const a = (i / n - 0.5) * 2.5;
        return [Math.sin(a) * r, y + 0.1 + Math.cos(a) * r, z];
      };
      for (let i = 0; i < n; i++) {
        // (Folded: each leaf of it stands a little to the other side.)
        const [a, b] = i % 2 ? [0.1, -0.1] : [-0.1, 0.1];
        k.sheet(at(i, 1.25, a), at(i + 1, 1.25, b), at(i + 1, 2.45, b), at(i, 2.45, a), UNDYED, i % 2 ? 0.92 : 1.05);
        k.sheet(at(i, 2.45, a), at(i + 1, 2.45, b), at(i + 1, 3.15, b), at(i, 3.15, a), INDIGO, i % 2 ? 0.92 : 1.05);
      }
      for (let i = 0; i <= n; i += 1) k.beam(i % n ? C.timberPale : C.timber, at(i, 0), at(i, i % n ? 1.4 : 3.2), 0.12, 0.09, false);
      k.rod(C.gold, 0.2, 0.2, 0.3, 0, y - 0.05, 0, 8);
    },
  },
  /** A comb of boxwood, for a head of hair four metres high. */
  comb: {
    make(k, y) {
      const n = 12;
      const wide = 2.1;
      const back = (x: number) => y + 1.5 + 1.35 * Math.sqrt(Math.max(0, 1 - (x / (wide + 0.12)) ** 2));
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n - 0.5) * 2 * wide, ((i + 1) / n - 0.5) * 2 * wide];
        for (const z of [0.17, -0.17]) {
          const [l, r] = z > 0 ? [a, b] : [b, a];
          k.plain(() => k.quad([l, y + 1.05, z], [r, y + 1.05, z], [r, back(r), z], [l, back(l), z], BOXWOOD));
        }
        k.quad([a, back(a), 0.17], [b, back(b), 0.17], [b, back(b), -0.17], [a, back(a), -0.17], BOXWOOD, 1.1);
        k.box(BOXWOOD, i === 0 || i === n - 1 ? 0.3 : 0.17, 1.1, 0.24, (a + b) / 2, y, 0, 0, false, 0.93);
      }
      for (const s of [1, -1]) k.sheet([-wide * 0.72, y + 1.45, s * 0.19], [wide * 0.72, y + 1.45, s * 0.19], [wide * 0.72, y + 1.6, s * 0.19], [-wide * 0.72, y + 1.6, s * 0.19], C.timber);
    },
  },
  /** A cushion with three needles in it, and thread in the eye of the longest. */
  needle: {
    make(k, y) {
      k.rock(MOSS, 0, y, 0, 1.45, 1.35, 1, 4, 12, 4, 0.05);
      for (const [x, lean, high] of [[-0.55, -0.75, 2.2], [0.05, 0.1, 3.1], [0.6, 0.8, 1.9]]) {
        k.rod(STEEL, 0.09, 0.15, high - 0.6, x, y + 0.95, 0, 6, true, lean);
        const [ex, ey] = [x + lean * 1.13, y + 0.6 + high];
        ring(k, STEEL, ex, ey, 0.32, 0.12, 8);
      }
      k.rope([0.2, y + 3.7, 0], [2.6, y + 1.2, 0], 0.75, 0.1, 0, PERSIMMON);
      k.rope([2.6, y + 1.2, 0], [3.3, y + 0.1, 0], -0.1, 0.1, 0, PERSIMMON);
    },
  },
} satisfies Record<string, Craft>;

export type CraftName = keyof typeof CRAFTS;
export const CRAFT_NAMES = Object.keys(CRAFTS) as CraftName[];

/** A trade's sign over the mouth of its street: two posts, a beam, and what the street makes. */
export function craftSign(k: Kit, name: CraftName, half: number): void {
  const craft: Craft = CRAFTS[name];
  const beam = LOW + 0.1;
  const top = craft.hung ? 9.2 : 6.1;
  posts(k, half, top, 0.42);
  for (const s of [1, -1]) {
    k.stopPost(s * half, 0, 0.3);
    k.taper(C.iron, 0.6, 0.6, 0.2, 0.2, 0.3, s * half, top, 0);
  }
  if (craft.hung) {
    k.box(C.timber, half * 2 + 1.3, 0.42, 0.36, 0, top - 0.55, 0, 0, true);
    for (const s of [1, -1]) k.beam(C.timber, [s * half, top - 1.9, 0], [s * (half - 1.2), top - 0.5, 0], 0.22, 0.22, false);
    craft.make(k, LOW + 0.05);
    return;
  }
  k.box(C.timber, half * 2 + 1.1, 0.44, 0.42, 0, beam, 0, 0, true);
  for (const s of [1, -1]) k.beam(C.timber, [s * half, beam - 1.3, 0], [s * (half - 1.3), beam + 0.05, 0], 0.22, 0.22, false);
  craft.make(k, beam + 0.44);
}
