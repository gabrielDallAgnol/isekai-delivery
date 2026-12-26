import { C, chance, Kit, paint, type Paint, type Point } from './landmarksKit';
import { BARK, patch, whiteWall } from './landmarksWalls';
import { CEDARS, CUTTING, ROCK_WALL, type Site } from './landmarksSites';
import type { ValleyLand, ValleyRoad } from './valleyLand';

/**
 * What the long roads of the north are remembered by, one thing to a stretch, each seen from far down the road it stands on:
 * the two old cedars with a rope between them, where the wood ends and the moor begins; the deep cutting through the snow on
 * the north side of the white mountain; the woodcutters' slide, down which the trunks go over the road; and the fire on
 * its tower at the end of the long straight under the cliffs. And one in the south: the gate at the foot of the shrine touge.
 */

/** A road's own line from so far along it to so far, a place every few metres. */
interface OnLine {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  /** How far it is along the road. */
  s: number;
}
export function lineOf(road: ValleyRoad, from: number, to: number, every: number): OnLine[] {
  const out: OnLine[] = [];
  let [s, next] = [0, from];
  for (let i = 0; i + 1 < road.x.length && next <= to; i++) {
    const [ex, ez] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(ex, ez) || 1;
    for (; next < s + long && next <= to; next += every) {
      const t = (next - s) / long;
      out.push({ x: road.x[i] + ex * t, y: road.y[i] + (road.y[i + 1] - road.y[i]) * t, z: road.z[i] + ez * t, dx: ex / long, dz: ez / long, s: next });
    }
    s += long;
  }
  return out;
}

// ---- The two cedars.

/** The brown of the cedars of the woods. */
const OLD_BARK = paint(0x6a5548);

/** The foot of a cedar older than the road, and a girdle of rope with paper round it. The tree on it is the woods' own (CEDARS). */
function oldCedar(k: Kit, x: number, own: number): void {
  const { thick } = CEDARS;
  const y = k.floor(x, 0);
  // The trunk, with roots that stand out from it, over the thin one that a tree of the woods has.
  k.rod(OLD_BARK, thick * 1.2, thick * 0.92, 3, x, y - 0.6, 0, 9, false);
  k.rod(OLD_BARK, thick * 0.92, thick * 0.7, 8, x, y + 2.4, 0, 9, false, 0, 0, 0.92);
  // (And on up into the crown, thinner and in its shade, so that it is one trunk as far as it can be seen.)
  k.rod(OLD_BARK, thick * 0.7, thick * 0.4, 6.5, x, y + 10.4, 0, 9, false, 0, 0, 0.62);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + own;
    const [rx, rz] = [Math.sin(a), Math.cos(a)];
    const out = thick * (1.7 + 0.5 * chance(i, own));
    k.beam(OLD_BARK, [x + rx * thick * 0.75, y + 1.35, rz * thick * 0.75], [x + rx * out, k.floor(x + rx * out, rz * out) - 0.15, rz * out], 0.62, 0.62, false, 0.86);
  }
  // A girdle of rope round it, and paper on that.
  for (const up of [0, 0.42]) k.rod(C.rope, thick * 0.95 + 0.14, thick * 0.94 + 0.14, 0.34, x, y + 5.9 + up, 0, 9, true, 0, 0, up ? 1.05 : 0.9);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const r = thick + 0.24;
    const [px, pz] = [x + Math.sin(a) * r, Math.cos(a) * r];
    const [ux, uz] = [Math.cos(a) * 0.24, -Math.sin(a) * 0.24];
    k.sheet([px - ux, y + 4.5, pz - uz], [px + ux, y + 4.5, pz + uz], [px + ux, y + 5.9, pz + uz], [px - ux, y + 5.9, pz - uz], C.paper);
  }
  k.stopPost(x, 0, thick * 1.15);
}

/**
 * Two cedars older than the road, on either side of it, and between them a rope of straw as thick as a man, with paper hung
 * from it: this side is the wood and that side the mountain's. It is the end of the long way up between the trees, seen
 * all the way from the last bend, and from the open moor it is the door into the dark.
 */
export function ropeCedars(k: Kit): void {
  const { off } = CEDARS;
  for (const s of [1, -1]) {
    oldCedar(k, s * off, s);
    // A lantern before each on both sides, for the evening: they stand no nearer to the road than the trees.
    for (const z of [5.2, -5.2]) k.stoneLantern(s * (off - 1.3), k.floor(s * (off - 1.3), z) - 0.1, z, 2.6);
  }
  // The rope itself: thickest in its middle, where a straw tassel hangs on each side of it.
  const [a, b] = [k.floor(off, 0) + 7.7, k.floor(-off, 0) + 7.7];
  const at = (t: number): Point => [off - 0.9 - (2 * off - 1.8) * t, a + (b - a) * t - 5.2 * t * (1 - t), 0];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i / n), at((i + 1) / n)];
    const fat = 0.42 + 0.62 * Math.sin((Math.PI * (i + 0.5)) / n);
    k.beam(C.rope, p, q, fat, fat, i === 0 || i === n - 1, i % 2 ? 0.88 : 1.06);
  }
  for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
    const [x, y] = at(t);
    if (t === 0.35 || t === 0.65) {
      k.rod(C.rope, 0.5, 0.16, 1.25, x, y - 1.5, 0, 7, false);
      continue;
    }
    for (let j = 0; j < 3; j++) k.sheet([x - 0.32 + (j - 1) * 0.2, y - 0.9 - (j + 1) * 0.5, 0], [x + 0.32 + (j - 1) * 0.2, y - 0.9 - (j + 1) * 0.5, 0], [x + 0.32 + (j - 1) * 0.2, y - 0.4 - j * 0.5, 0], [x - 0.32 + (j - 1) * 0.2, y - 0.4 - j * 0.5, 0], C.paper);
  }
}

/**
 * The same tree by itself, in the middle of the valley ring: whoever laid the road did not dare to fell it. Behind the last
 * bridge there are thirty seconds of wood with the hands still; here one chooses a side, at full speed. It is seen for two
 * hundred metres both ways, a lantern before and behind it says at dusk where it stands, and a car that brushes it glances off.
 */
export function ringCedar(k: Kit): void {
  oldCedar(k, 0, 2);
  // (Stones round its roots, no wider than those: there are six metres of road to each side.)
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    const [x, z] = [Math.sin(a) * 1.75, Math.cos(a) * 3.7];
    k.rock(i % 3 ? C.stone : C.stonePale, x, k.floor(x, z) - 0.2, z, 0.5, 0.45 + 0.25 * chance(i, 4), 0.62, i, 5, 2, 0.3);
  }
  for (const z of [4.9, -4.9]) k.stoneLantern(0, k.floor(0, z) - 0.1, z, 3);
  for (const z of [2.2, -2.2]) k.stopPost(0, z, 1.5);
}

// ---- The cutting through the snow.

/** From the road's middle to the foot of the snow, and to where its back meets the ground again. */
const SNOW_FOOT = 8;
const SNOW_BACK = 18;
/** Every winter lies on the one before, with the dust of its summer between them. From below: blue ice, and at the top what fell last. */
const LAYERS: Array<[up: number, tone: Paint]> = [
  [0.2, paint(0x7f9eb2)],
  [0.23, paint(0x6b8ba1)],
  [0.45, paint(0x96b0c0)],
  [0.47, paint(0x839fb1)],
  [0.72, paint(0xadc0cb)],
  [0.74, paint(0x9bb0bd)],
  [1, paint(0xc6d3da)],
];
const SNOW_TOP = paint(0xd3dde3);
const SNOW_THIN = paint(0x8f9ea6);

/**
 * On the north side of the mountain the sun does not come to the road, and the snow of many winters is cut through and not
 * cleared away: two walls of it higher than a house's eave, straight for a hundred and sixty metres. One comes out of the wood
 * into blue light and out of that into the open. Both walls begin low and further out, so that nobody meets the end of one.
 */
export function* snowCutting(k: Kit, _far: boolean, _site: Site, land: ValleyLand): Generator<void> {
  const { from, to, rise, high } = CUTTING;
  const road = land.roads.find((r) => r.name === CUTTING.road)!;
  const line = lineOf(road, from, to, 4.1);
  k.stand(0, 0, 0);
  for (const side of [1, -1]) {
    /** How high it is at a place along it, 0 to 1. */
    const grown = (s: number) => {
      const t = Math.max(0, Math.min(1, Math.min(s - from, to - s) / rise));
      return t * t * (3 - 2 * t);
    };
    const section = (i: number): Point[] => {
      const { x, z, y, dx, dz, s } = line[i];
      const g = grown(s);
      const tall = high * g * (0.86 + 0.24 * chance(Math.floor(s / 13), side, 5) + 0.07 * chance(s, side, 6));
      const foot = SNOW_FOOT + 3.4 * (1 - g) ** 2 + 0.35 * (chance(s, side, 7) - 0.5);
      const at = (off: number, up: number): Point => {
        const [px, pz] = [x - dz * side * off, z + dx * side * off];
        return [px, Math.max(up < 0.02 ? k.ground(px, pz) : -Infinity, y + up), pz];
      };
      // (Dug with spades: nearly upright, each layer standing out a little or back a little from the one below it.)
      // (Every second one is only a line in it, where the snow of one year ends: now thicker and now thinner, and in places not
      // there at all. Both its edges stand out alike: one that lay back would have the winter's snow on it, and be all dashes.)
      const face = [0, ...LAYERS.map(([up]) => up)].map((up, j) => {
        const line = j > 0 && j % 2 === 0;
        const own = line ? j - 1 : j;
        const from = line ? LAYERS[j - 2][0] : up;
        const thick = line ? (up - from) * (chance(Math.floor(s / 11), side + 2, j) < 0.24 ? 0 : 0.35 + 1.1 * chance(s, side + 4, j)) : 0;
        const wave = j && own < LAYERS.length ? 0.035 * (chance(s, side + 6, own) - 0.5) : 0;
        return at(foot + 0.5 * from * g + (j ? 0.16 * (chance(s, own * 3, side + 8) - 0.5) : 0), tall * (from + thick + wave));
      });
      const slush = at(foot - 0.6 - (0.5 + 1.1 * chance(s, side, 9)) * g, 0);
      const back = foot + 1.7;
      const drop = (off: number, share: number): Point => {
        const p = at(off, 0);
        return [p[0], Math.max(k.ground(p[0], p[2]) - 0.25, share > 0 ? y + tall * share : -Infinity), p[2]];
      };
      return [[slush[0], slush[1] + 0.05, slush[2]], [face[0][0], face[0][1] + 0.12, face[0][2]], ...face.slice(1), drop(back, 1.04), drop(back + 3.4, 0.74), drop(SNOW_BACK + 1.5 * chance(s, side, 10), 0)];
    };
    let was = section(0);
    for (let i = 1; i < line.length; i++) {
      const is = section(i);
      const own = chance(line[i].s, side, 11);
      k.plain(() => {
        for (let j = 0; j + 1 < is.length; j++) {
          const tone = j === 0 ? SNOW_THIN : j <= LAYERS.length ? LAYERS[j - 1][1] : SNOW_TOP;
          const shade = j === 0 ? 1 : j <= LAYERS.length ? 0.93 + 0.12 * own : 1;
          if (side < 0) k.quad(was[j], is[j], is[j + 1], was[j + 1], tone, shade);
          else k.quad(is[j], was[j], was[j + 1], is[j + 1], tone, shade);
        }
      });
      was = is;
      // What has broken off lies before it, on the grass: a wall that ends in a line on green ground looks set down there.
      const { x, z, dx, dz, s } = line[i];
      if (grown(s) > 0.08)
        for (let n = 0; n < 2; n++) {
          const off = side * (SNOW_FOOT - 0.5 - 1.1 * chance(s, side + n, 12) + 3.4 * (1 - grown(s)) ** 2);
          const on = 4 * (chance(s, side + n, 13) - 0.5);
          const [px, pz] = [x - dz * off + dx * on, z + dx * off + dz * on];
          const big = 0.28 + 0.5 * chance(s, side + n, 14) ** 2;
          k.rock(n ? SNOW_THIN : SNOW_TOP, px, k.ground(px, pz) - 0.1, pz, big * 1.2, big, big, s + n, 5, 2, 0.4);
        }
      if (i % 6 === 5) yield;
    }
    // What the car slides along: the foot of the wall, in lengths, from where it is as high as a wheel.
    const piece = 3;
    for (let i = 0; i + piece < line.length; i += piece) {
      const [a, b] = [line[i], line[i + piece]];
      const g = Math.min(grown(a.s), grown(b.s));
      if (g < 0.12) continue;
      const deep = (SNOW_BACK - SNOW_FOOT) / 2 - 1.6;
      const off = side * (SNOW_FOOT + 3.4 * (1 - g) ** 2 + 0.1 + deep);
      const [mx, mz] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      const [ex, ez] = [b.x - a.x, b.z - a.z];
      const long = Math.hypot(ex, ez);
      k.stopBox(mx - (ez / long) * off, mz + (ex / long) * off, long / 2 + 0.3, deep, Math.atan2(-ez, ex));
    }
    yield;
  }
}

// ---- The rock.

/** Grown, and not laid: the kit's own stone has the joints of a wall drawn on it. */
const CLIFF = [paint(0x77706c), paint(0x868079), paint(0x67615f)];

/**
 * Where the road comes down from the lake, one bank for a hundred metres is bare rock, in upright slabs higher than the
 * lower branches, close to the road: the wood on the other side stays, and the picture is no longer the same on both.
 */
export function* rockWall(k: Kit, _far: boolean, _site: Site, land: ValleyLand): Generator<void> {
  const line = lineOf(land.roads.find((r) => r.name === ROCK_WALL.road)!, ROCK_WALL.from, ROCK_WALL.to, 6.2);
  k.stand(0, 0, 0);
  for (const [i, { x, z, y, dx, dz, s }] of line.entries()) {
    // (It grows out of the bank at either end.)
    const g = Math.min(1, 0.35 + 0.3 * Math.min(i, line.length - 1 - i));
    for (const back of [0, 1]) {
      const [wide, deep, high] = [4.4 + 1.6 * chance(s, back, 1), 3.4 + 0.8 * chance(s, back, 2), (back ? 10.5 : 6.4) * g * (0.6 + 0.75 * chance(s, back, 3))];
      const off = ROCK_WALL.off + 3.8 + back * 4.4 + 0.9 * chance(s, back, 4);
      const [px, pz] = [x - dz * off + dx * back * 3, z + dx * off + dz * back * 3];
      k.within(px, y - 1.2, pz, Math.atan2(-dz, dx) + 0.3 * (chance(s, back, 5) - 0.5), () => k.rock(CLIFF[Math.floor(3 * chance(s, back, 6))], 0, 0, 0, wide, high + 1.2, deep, i * 2 + back, 7, 4, 0.36, chance(s, back, 7) < 0.3 ? C.moss : undefined));
      if (!back) k.stopPost(px, pz, deep * 0.86);
    }
    if (i % 5 === 4) yield;
  }
}

// ---- The woodcutters' slide.

/** Fire is a lamp in the evening, and orange by day. */
const FLAME = paint(0xf28a3a, 0);
const LOG = paint(0x9a7550);
const LOG_END = paint(0xd9bd8c);

/**
 * A slide of split trunks from the wood on the slope down over the road to the yard on its other side, on trestles: what is
 * felled above goes down it by its own weight. It crosses high enough for any load, with a lamp at each of its two feet
 * by the road. Uphill is +x.
 */
export function logSlide(k: Kit): void {
  const [far, near] = [54, -21];
  // (Steep on the slope, nearly level over the road, steep again behind it.)
  const over = (x: number) => (x > 8 ? 8.4 + (x - 8) * 0.3 : x > -7 ? 8.4 + (x - 8) * 0.1 : 6.9 + (x + 7) * 0.42);
  /** The slide's bed at a place, never under the ground of the slope. */
  const bed = (x: number) => Math.max(over(x), k.floor(x, 0) + 0.7);
  const cuts = [near, -14, -7, 0.5, 8, 17, 26, 35, 44, far];
  const n = cuts.length - 1;
  const at = (i: number) => cuts[i];
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const [ya, yb] = [bed(a), bed(b)];
    k.beam(C.timber, [a, ya, 0], [b, yb, 0], 1.9, 0.3, i === 0 || i === n - 1, i % 2 ? 0.96 : 1.04);
    for (const s of [1, -1]) k.beam(C.timberPale, [a, ya + 0.42, s * 1.1], [b, yb + 0.42, s * 1.1], 0.4, 1.1, i === 0 || i === n - 1, i % 2 ? 1.04 : 0.95);
  }
  // Its trestles: two legs astride, a sill under the bed, and a brace across. None of them is nearer to the road than its trees are.
  for (const x of [-18.5, -8.8, 8.8, 19, 30, 41]) {
    const top = bed(x) - 0.1;
    const foot = Math.min(k.floor(x, 2.4), k.floor(x, -2.4));
    if (top - foot < 1.2) continue;
    const splay = 1.3 + (top - foot) * 0.2;
    for (const s of [1, -1]) {
      k.beam(C.timberDark, [x, k.floor(x, s * splay) - 0.5, s * splay], [x, top, s * 0.9], 0.62, 0.62, false);
      if (Math.abs(x) < 10) k.stopPost(x, s * splay, 0.4);
    }
    k.beam(C.timberDark, [x, top - 0.2, -1.9], [x, top - 0.2, 1.9], 0.5, 0.5, true);
    if (top - foot > 4) {
      const [y0, y1] = [foot + (top - foot) * 0.2, foot + (top - foot) * 0.72];
      const w = (y: number) => splay + (0.9 - splay) * ((y - foot) / (top - foot));
      k.beam(C.timber, [x + 0.24, y0, -w(y0)], [x + 0.24, y1, w(y1)], 0.32, 0.32, false);
      k.beam(C.timber, [x - 0.24, y0, w(y0)], [x - 0.24, y1, -w(y1)], 0.32, 0.32, false);
    }
    // (A lamp hangs from the sill on both sides of the road.)
    if (Math.abs(x) < 10) for (const s of [1, -1]) k.paperLantern(x - Math.sign(x) * 0.1, top - 1.95, s * 1.7, 0.5, 1.3, 8);
  }
  // Three trunks on their way down, and the yard with those that have arrived.
  for (const [x, long] of [[33, 7], [22, 7], [4.5, 6.4], [-11, 7]]) {
    const [a, b] = [x - long / 2, x + long / 2];
    const slope = (bed(b) - bed(a)) / long;
    const [p, q]: [Point, Point] = [[a, bed(x) + 0.5 - (slope * long) / 2, 0.1], [b, bed(x) + 0.5 + (slope * long) / 2, -0.08]];
    k.beam(LOG, p, q, 0.86, 0.86, false);
    for (const [end, d] of [[p, -1], [q, 1]] as const) k.box(LOG_END, 0.06, 0.8, 0.8, end[0] + d * 0.02, end[1] - 0.4, end[2]);
  }
  const yard = -25.5;
  const low = k.floor(yard, 0);
  [5, 4, 3].forEach((many, row) => {
    for (let i = 0; i < many; i++) {
      const [x, z] = [yard - (i - (many - 1) / 2) * 0.95, 0.4 * (chance(i, row) - 0.5)];
      k.beam(LOG, [x, low + 0.4 + row * 0.82, z - 3.4], [x, low + 0.4 + row * 0.82, z + 3.4], 0.84, 0.84, false, 0.9 + 0.18 * chance(i, row, 2));
      for (const s of [1, -1]) k.box(LOG_END, 0.74, 0.74, 0.06, x, low + 0.03 + row * 0.82, z + s * 3.42);
    }
  });
  k.stopBox(yard, 0, 2.5, 3.6);
}

// ---- The gate at the foot of the shrine touge.

/**
 * The outer gate of the temple on its stilts, two storeys of old timber over the road with a roof of bark: the way down
 * through the cedars ends in it, and whoever comes by on the valley ring sees that something begins here. A wider one, `open` metres to either side, stands over the white
 * mountain road, where the moor ends and the long wood begins that leads into the snow.
 */
export function mountainGate(k: Kit, far: boolean, open = 6.7): void {
  const [deep, first, second] = [2.7, 6, 3];
  // Six posts on stone feet, three to a side, and what binds them.
  for (const s of [1, -1]) {
    if (far) k.box(C.timberDark, 1.6, first, deep * 2, s * (open + 0.6), 0, 0);
    else {
      for (const z of [-deep, 0, deep]) {
        k.taper(C.stone, 1.5, 1.5, 1.15, 1.15, 0.9, s * (open + 0.6), -0.45, z);
        k.rod(C.timber, 0.42, 0.38, first - 0.4, s * (open + 0.6), 0.4, z, 9, false);
      }
      for (const y of [1.6, first - 1.1]) k.box(C.timberDark, 0.34, 0.42, deep * 2 + 1.2, s * (open + 0.6), y, 0, 0, true);
      k.box(C.timberDark, 0.16, 2.9, deep * 2, s * (open + 0.6), 1.9, 0);
      // The gate's own wall goes on into the wood for a few steps on either side.
      whiteWall(k, s * (open + 1.1), 0, s * (open + 7), 0, 2.4);
      // A lantern as large as a man hangs before each side, toward both ways one can come.
      for (const z of [-1, 1]) k.paperLantern(s * (open - 0.5), first - 2.5, z * (deep + 0.75), 0.62, 1.7, 10);
    }
    k.stopBox(s * (open + 0.6), 0, 0.75, deep + 0.6, 0, true);
  }
  for (const z of [-deep, deep]) {
    k.box(C.timber, open * 2 + 4.4, 0.62, 0.46, 0, first - 0.75, z, 0, true);
    if (!far) k.box(C.timberPale, open * 2 + 3.2, 0.3, 0.36, 0, first - 1.5, z, 0, true);
  }
  // The gallery that goes round the room over the road, and the room.
  k.box(C.timberPale, open * 2 + 4.6, 0.3, deep * 2 + 2.6, 0, first, 0, 0, true);
  const [w, d] = [open + 0.7, deep - 0.3];
  k.box(C.ivory, w * 2, second, d * 2, 0, first + 0.3, 0);
  if (!far)
    for (const s of [0, Math.PI])
      k.within(0, 0, 0, s, () => {
        for (const x of [-1, -0.6, -0.2, 0.2, 0.6, 1]) patch(k, C.timber, x * (w - 0.18), first + 0.3, d + 0.05, 0.36, second);
        for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) patch(k, x ? C.lamp : C.timberDark, x * (w - 0.18), first + 0.95, d + 0.04, w * 0.27, 1.5);
        for (const y of [0.55, 1.05]) k.rail(C.red, [-w - 1, first + 0.2 + y, deep + 1.15], [w + 1, first + 0.2 + y, deep + 1.15], 0.13, 0.13);
        for (let i = 0; i <= 8; i++) k.box(C.red, 0.15, 1.15, 0.15, (i / 4 - 1) * (w + 1), first + 0.3, deep + 1.15);
      });
  k.hipGable({ w: w + 2.7, d: d + 2.6, y: first + 0.3 + second, rise: 4.4, wallW: w, wallD: d, curl: 0.9, cols: far ? 2 : 8, thick: 0.42 }, BARK, C.timber);
}

// ---- The fire over the cliffs.

/**
 * A fire that is lit when a ship is late: a basket of iron on a tower of four leaning trunks, on a foot of fitted stone. It stands
 * beyond the bend at the end of the straight, higher than the trees, and says by day where the road turns and by night that
 * there is somebody up here.
 */
export function cliffFire(k: Kit, far: boolean): void {
  // (Half as large again as it is drawn here: it has to stand over cedars.)
  k.size = 1.5;
  const FLOOR = 13;
  const [w0, w1] = [3.3, 1.55];
  if (far) k.taper(C.stone, 9, 9, 7.6, 7.6, 3, 0, -1.4, 0);
  else k.stones(4.6, 4.6, 3.9, 3.9, -1.5, 3.1, 5, 4);
  const wide = (y: number) => w0 + ((w1 - w0) * (y - 1.6)) / (FLOOR - 1.6);
  for (const x of [1, -1])
    for (const z of [1, -1]) {
      if (far) k.beam(C.timberDark, [x * w0, 1.5, z * w0], [x * w1, FLOOR, z * w1], 0.6, 0.6, false);
      else k.rod(C.timberDark, 0.36, 0.26, FLOOR - 1.4, x * w0, 1.5, z * w0, 7, false, x * (w1 - w0), z * (w1 - w0));
    }
  for (let side = 0; side < 4; side++)
    k.within(0, 0, 0, (side * Math.PI) / 2, () => {
      for (const y of far ? [8.6] : [4.8, 8.6]) k.beam(C.timber, [-wide(y) - 0.4, y, wide(y)], [wide(y) + 0.4, y, wide(y)], 0.26, 0.3, true);
      if (far) return;
      for (const [a, b] of [[1.9, 4.7], [4.9, 8.5], [8.8, FLOOR - 0.2]]) {
        const s = side % 2 ? 1 : -1;
        k.beam(C.timber, [-s * wide(a), a, wide(a)], [s * wide(b), b, wide(b)], 0.18, 0.18, false);
      }
    });
  // The floor, its rail, the ladder up to it.
  k.box(C.timberPale, w1 * 2 + 2.6, 0.32, w1 * 2 + 2.6, 0, FLOOR, 0, 0, true);
  const r = w1 + 1.1;
  if (!far) {
    for (let side = 0; side < 4; side++)
      k.within(0, 0, 0, (side * Math.PI) / 2, () => {
        k.rail(C.timberPale, [-r, FLOOR + 1.2, r], [r, FLOOR + 1.2, r], 0.14, 0.14);
        for (const x of [-r, 0]) k.box(C.timberPale, 0.15, 1, 0.15, x, FLOOR + 0.3, r);
      });
    for (const s of [1, -1]) k.beam(C.timberPale, [s * 0.36, 1.6, w0 + 0.7], [s * 0.36, FLOOR + 0.9, w1 + 1.25], 0.12, 0.12, false);
    for (let y = 2.4; y < FLOOR; y += 0.85) k.box(C.timberPale, 0.72, 0.09, 0.1, 0, y, w0 + 0.7 + ((w1 + 0.55 - w0) * (y - 1.6)) / (FLOOR - 0.7));
  }
  // The basket: iron ribs that open upward, and the fire in it.
  k.rod(C.iron, 0.24, 0.3, 1.1, 0, FLOOR + 0.3, 0, far ? 4 : 7);
  k.rod(C.iron, 0.4, 1.15, 0.8, 0, FLOOR + 1.4, 0, far ? 5 : 9, false);
  k.rod(FLAME, 1.05, 0.1, 2.7, 0, FLOOR + 1.9, 0, far ? 4 : 7, false, 0.25, -0.15);
  if (!far) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      k.beam(C.iron, [Math.sin(a) * 1.1, FLOOR + 2.1, Math.cos(a) * 1.1], [Math.sin(a) * 1.32, FLOOR + 2.95, Math.cos(a) * 1.32], 0.09, 0.09, false);
    }
    // Wood for the night, under a roof of bark at its foot.
    k.within(7.4, k.floor(7.4, 0), 0, 0, () => {
      for (const x of [-1.5, 1.5]) for (const z of [-0.9, 0.9]) k.box(C.timber, 0.2, 2.2, 0.2, x, -0.4, z);
      k.gable({ w: 2.1, d: 1.5, y: 1.8, rise: 0.8, cols: 3, thick: 0.18 }, BARK, C.timber);
      for (let i = 0; i < 4; i++) k.box(LOG, 2.7, 0.42, 1.3, 0, 0.43 * i - 0.2, 0, 0, false, i % 2 ? 0.86 : 1);
      k.stopBox(0, 0, 1.8, 1.1);
    });
    k.stopBox(0, 0, 4.6, 4.6);
  }
  k.size = 1;
}
