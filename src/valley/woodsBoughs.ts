import type { Steps } from './woodsSteps';

/**
 * The boughs: the pictures a crown is put together from. A tree near by is a dark heart with some forty of these stood
 * round it, each a handful of leaves painted one by one, so that the edge of a crown is made of leaves and not of the
 * edges of triangles. They are painted here by code, once, in numbers and not in colours, so that the season and the
 * hour can still do what they like with them:
 *
 *   red    how light it is there, of LIGHTEST: the light a leaf has from above, the dark between two, the line round it
 *   green  how this one leaf is tilted, so that light breaks over a crown leaf by leaf and not along a line
 *   blue   how thin it is there: one leaf alone lets the sun through, five behind each other do not
 *   alpha  whether there is anything
 *
 * One picture of 512 x 512. Along its left side stand two strips that go on for ever upwards, bark and massed leaves, for
 * whatever is a solid shape; the rest are twelve places for boughs.
 */
export const LIGHTEST = 1.8;
export const BOUGHS = 512;

/** Always the same number, 0 to 1, for the same three. */
export const chance = (a: number, b: number, c: number): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 1597334677);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/** A place on a picture, in its dots from the lower left. */
export interface Place {
  x: number;
  y: number;
  wide: number;
  high: number;
}
const place = (column: number, row: number, wide = 1, high = 1): Place => ({ x: 128 + column * 128, y: row * 128, wide: wide * 128, high: high * 128 });
export const BOUGH = {
  bark: { x: 0, y: 0, wide: 64, high: BOUGHS },
  mass: { x: 64, y: 0, wide: 64, high: BOUGHS },
  cedarA: place(0, 3),
  cedarB: place(1, 3),
  broadA: place(2, 3),
  pine: place(0, 2, 2),
  broadB: place(2, 2),
  maple: place(0, 1),
  cherry: place(1, 1),
  bamboo: place(0, 0),
  twigs: place(1, 0),
  willow: place(2, 0, 1, 2),
} as const;
export type BoughName = keyof typeof BOUGH;
/**
 * The outline of each bough on its place: the four corners, going round from the lower left, of the smallest shape of four
 * sides that holds it. Only that much of it is drawn: a phone looks at every dot of a picture, the empty ones too. (Whoever
 * paints one anew looks here whether it still fits.)
 */
export const FILLS: Partial<Record<BoughName, readonly [number, number, number, number, number, number, number, number]>> = {
  cedarA: [2, 2, 126, 2, 109, 126, 2, 101],
  cedarB: [2, 2, 126, 2, 125, 117, 2, 117],
  broadA: [2, 24, 120, 10, 120, 118, 2, 118],
  broadB: [2, 9, 123, 15, 110, 123, 9, 112],
  maple: [7, 9, 124, 35, 124, 107, 7, 107],
  cherry: [5, 18, 116, 23, 118, 116, 14, 116],
  pine: [2, 26, 241, 31, 241, 100, 32, 86],
  bamboo: [2, 24, 125, 2, 125, 104, 2, 104],
  twigs: [2, 10, 126, 10, 126, 125, 2, 102],
  willow: [2, 15, 125, 15, 125, 243, 6, 250],
};

/** One picture and its smaller copies. */
export interface Mip {
  data: Uint8Array;
  width: number;
  height: number;
}

type Leaf = 'leaf' | 'round' | 'lance' | 'star' | 'line';
/** How wide a leaf is, so far along it (-1 its stalk, 1 its tip), of its widest. */
const WIDTH: Record<Leaf, (a: number) => number> = {
  leaf: (a) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a - 0.1 * (1 - a * a)), 1.7)), 0.85),
  round: (a) => Math.sqrt(Math.max(0, 1 - a * a)),
  lance: (a) => Math.sin(Math.PI * Math.pow((a + 1) / 2, 0.62)),
  star: () => 1,
  line: (a) => 1 - 0.75 * Math.max(0, a),
};

/** Paints one place, twice as fine as the picture it becomes. */
class Brush {
  private w: number;
  private h: number;
  private tone: Float32Array;
  private tilt: Float32Array;
  private many: Float32Array;
  constructor(private at: Place) {
    this.w = at.wide * 2;
    this.h = at.high * 2;
    this.tone = new Float32Array(this.w * this.h);
    this.tilt = new Float32Array(this.w * this.h).fill(0.5);
    this.many = new Float32Array(this.w * this.h);
  }
  /**
   * One leaf, laid over what is there: its middle, half its length and half its width in dots of the picture, which way it
   * points (0 to the right, a quarter turn up), how light, and how strong the dark line round it is.
   */
  leaf(x: number, y: number, long: number, wide: number, way: number, tone: number, tilt: number, shape: Leaf = 'leaf', ink = 0.5): void {
    const [c, s] = [Math.cos(way), Math.sin(way)];
    const [rx, ry] = [Math.abs(c) * long + Math.abs(s) * wide, Math.abs(s) * long + Math.abs(c) * wide];
    const [x0, x1] = [Math.max(4, Math.floor((x - rx) * 2)), Math.min(this.w - 5, Math.ceil((x + rx) * 2))];
    const [y0, y1] = [Math.max(4, Math.floor((y - ry) * 2)), Math.min(this.h - 5, Math.ceil((y + ry) * 2))];
    const width = WIDTH[shape];
    // (The line is as broad as half a dot of the picture, however large the leaf.)
    const line = Math.min(0.4, 0.75 / wide);
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const dx = (i + 0.5) / 2 - x;
        const dy = (j + 0.5) / 2 - y;
        const a = (dx * c + dy * s) / long;
        const b = (dy * c - dx * s) / wide;
        if (a < -1 || a > 1 || b < -1 || b > 1) continue;
        let out: number;
        if (shape === 'star') {
          if (a * a + b * b > 1) continue;
          // Five points, the stalk's side short.
          const turn = Math.atan2(b, a);
          out = Math.hypot(a, b) / ((0.36 + 0.64 * Math.pow(Math.abs(Math.cos(turn * 2.5)), 1.5)) * (0.78 + 0.22 * Math.cos(turn)));
        } else {
          out = Math.abs(b) / Math.max(width(a), 1e-3);
        }
        if (out > 1) continue;
        const k = j * this.w + i;
        // Light along the upper half of it, a rib down its middle, and the line where it ends.
        const upper = b * (c >= 0 ? 1 : -1) > 0 ? 1.06 : 0.93;
        const rib = shape !== 'line' && wide > 2.6 && Math.abs(b) < 0.14 && a < 0.7 ? 0.86 : 1;
        this.tone[k] = tone * upper * rib * (out > 1 - line || (shape !== 'star' && Math.abs(a) > 0.97) ? 1 - ink : 1);
        this.tilt[k] = tilt;
        this.many[k] += 1;
      }
  }
  /** Set it down in the picture. */
  *onto(picture: Uint8Array): Steps {
    for (let y = 0; y < this.at.high; y += 16) {
      this.rows(picture, y, y + 16);
      yield;
    }
  }
  private rows(picture: Uint8Array, from: number, to: number): void {
    const { at, w } = this;
    for (let y = from; y < to; y++)
      for (let x = 0; x < at.wide; x++) {
        let [some, tone, tilt, many] = [0, 0, 0, 0];
        for (let k = 0; k < 4; k++) {
          const i = (y * 2 + (k >> 1)) * w + x * 2 + (k & 1);
          if (!this.many[i]) continue;
          some++;
          tone += this.tone[i];
          tilt += this.tilt[i];
          many += this.many[i];
        }
        if (!some) continue;
        const o = ((at.y + y) * BOUGHS + at.x + x) * 4;
        picture[o] = Math.min(255, (tone / some / LIGHTEST) * 255);
        picture[o + 1] = Math.min(255, Math.max(0, (tilt / some) * 255));
        picture[o + 2] = 255 / (1 + 0.55 * Math.max(0, many / some - 1));
        picture[o + 3] = (some / 4) * 255;
      }
  }
}

/** A head of leaves: several round lobes, the leaves of each pointing outward and a little down, the ones behind dark and laid first. */
function* head(brush: Brush, seed: number, lobes: Array<[number, number, number]>, many: number, long: number, wide: number, shape: Leaf): Steps {
  for (let i = 0; i < many; i++) {
    const own = (k: number) => chance(seed, i, k);
    const t = i / many;
    // (From the back to the front: first whole lobes in the dark, then fewer and lighter ones toward the top of each.)
    const [lx, ly, r] = lobes[Math.floor(own(1) * lobes.length)];
    const a = own(2) * Math.PI * 2;
    const out = Math.sqrt(own(3)) * (1 - 0.28 * t);
    const [ux, uy] = [Math.cos(a) * out, Math.sin(a) * out + 0.16 * t];
    const [x, y] = [lx + ux * r, ly + uy * r];
    const way = Math.atan2(uy - 0.35, ux) + (own(4) - 0.5) * 1.1;
    const high = 0.5 + 0.5 * uy;
    const tone = (0.46 + 0.36 * t + 0.4 * high * (0.35 + 0.65 * t)) * (0.88 + 0.26 * own(5));
    const size = 0.8 + 0.45 * own(6);
    brush.leaf(x, y, long * size, wide * size, way, tone, 0.5 + 0.42 * (own(7) - 0.5) + 0.3 * uy, shape, 0.2 + 0.18 * t);
    if (i % (shape === 'star' ? 3 : 5) === 2) yield;
  }
}

/**
 * A cedar's spray: a firm tuft like a small steep roof, close-set fronds one over the other from the eaves up to the ridge.
 * Each goes down and outward and ends in a point; hanging long and loose they made a willow of the tree.
 */
function* cedarSpray(brush: Brush, seed: number): Steps {
  const MANY = 46;
  for (let k = 0; k < MANY; k++) {
    const own = (n: number) => chance(seed, k, n);
    // (From the eaves, which are wide and dark, up to the ridge, narrow and light; from side to side in no order one sees.)
    const t = k / (MANY - 1);
    const half = 45 - 36 * t;
    const side = (((k * 0.618) % 1) * 2 - 1) * (0.92 + 0.16 * own(1));
    const [x0, y0] = [64 + side * half, 33 + 80 * t - 5 * side * side + 7 * (own(2) - 0.5)];
    const [out, long] = [side * 0.72 + 0.34 * (own(3) - 0.5), (27 - 7 * t) * (0.85 + 0.3 * own(4))];
    const way = -Math.PI / 2 + out;
    const STEPS = 8;
    for (let i = 0; i < STEPS; i++) {
      const s = i / (STEPS - 1);
      // (It lifts a little again toward its end.)
      const a = way + 0.42 * out * s * s;
      const [x, y] = [x0 + Math.cos(a) * long * s, y0 + Math.sin(a) * long * s];
      const wide = 11 - 6.5 * s;
      const tone = (0.36 + 0.4 * t + 0.36 * s * s) * (0.88 + 0.24 * own(5));
      for (const turned of i === STEPS - 1 ? [0] : [1, -1]) {
        const turn = a + turned * (0.66 - 0.28 * s);
        brush.leaf(x + Math.cos(turn) * wide * 0.45, y + Math.sin(turn) * wide * 0.45, wide * 0.78, 2.9, turn, tone * (turned * (out || 1) > 0 ? 1.12 : 0.9), 0.4 + 0.2 * t + 0.26 * (own(6) - 0.5), 'leaf', 0.24);
      }
    }
    if (k % 2) yield;
  }
}

/** A cloud of a red pine's needles: nearly flat below, domed above, tufts standing up out of it like brushes. */
function* pineCloud(brush: Brush): Steps {
  for (let k = 0; k < 74; k++) {
    const own = (n: number) => chance(83, k, n);
    const t = k / 74;
    const across = (own(1) - 0.5) * 2;
    const dome = Math.sqrt(Math.max(0, 1 - across * across));
    const [x, y] = [128 + across * 98, 32 + dome * 52 * (0.1 + 0.9 * (1 - t) * own(2) + 0.55 * t * own(3))];
    const up = Math.PI / 2 - across * 0.75;
    const lift = (y - 30) / 60;
    for (let i = 0; i < 11; i++) {
      const s = ((i + 0.5) / 11 - 0.5) * 2;
      const n = chance(84, k, i);
      const long = 12.5 * (0.8 + 0.4 * n) * (1 - 0.18 * Math.abs(s));
      const way = up + s * 1.45;
      const tone = (0.44 + 0.34 * lift + 0.24 * t + 0.16 * Math.sin(way)) * (0.86 + 0.28 * n);
      brush.leaf(x + Math.cos(way) * long * 0.8, y + Math.sin(way) * long * 0.8, long, 1.7, way, tone, 0.45 + 0.25 * lift + 0.2 * (own(5) - 0.5), 'line', 0.12);
    }
    yield;
  }
}

/** Bamboo: twigs that bow over, a hand of long pointed leaves hanging from every joint. */
function* bambooSpray(brush: Brush): Steps {
  for (let k = 0; k < 40; k++) {
    const own = (n: number) => chance(91, k, n);
    const t = k / 40;
    const a = own(1) * Math.PI * 2;
    const out = Math.sqrt(own(2));
    const [x, y] = [64 + Math.cos(a) * out * 36, 72 + Math.sin(a) * out * 34];
    const outward = (x - 64) / 40;
    for (let i = 0; i < 5; i++) {
      const n = chance(92, k, i);
      const way = -Math.PI / 2 + outward * 0.8 + (i - 2) * 0.42 + 0.3 * (n - 0.5);
      const long = 11 + 6 * n;
      const tone = (0.5 + 0.34 * t + 0.3 * ((y - 30) / 80)) * (0.84 + 0.32 * chance(93, k, i));
      brush.leaf(x + Math.cos(way) * long, y + Math.sin(way) * long, long, 2.7, way, tone, 0.5 + 0.5 * (n - 0.5), 'lance', 0.26);
    }
    yield;
  }
}

/** A curtain of a willow: strands that hang, small leaves down both sides of each. */
function* willowCurtain(brush: Brush): Steps {
  for (let k = 0; k < 19; k++) {
    const own = (n: number) => chance(95, k, n);
    const t = k / 19;
    const x0 = 16 + 96 * ((k * 7) % 19) / 18 + 5 * (own(1) - 0.5);
    const [top, foot] = [246 - 12 * own(2), 14 + 105 * own(3) ** 1.4];
    const drift = 13 * (own(4) - 0.5) + (x0 - 64) * 0.1;
    const steps = Math.round((top - foot) / 6.5);
    for (let i = 0; i < steps; i++) {
      const s = i / steps;
      const [x, y] = [x0 + drift * s * s, top + (foot - top) * s];
      const side = i % 2 ? 1 : -1;
      const n = chance(96, k, i);
      const way = -Math.PI / 2 + side * (0.42 + 0.3 * n);
      const long = 8 * (1 - 0.35 * s) * (0.85 + 0.3 * n);
      brush.leaf(x + Math.cos(way) * long * 0.7, y + Math.sin(way) * long * 0.7, long, 2.4, way, (0.5 + 0.36 * t + 0.22 * s) * (0.88 + 0.24 * n), 0.5 + 0.5 * (own(5) - 0.5), 'leaf', 0.22);
      if (i % 9 === 8) yield;
    }
    yield;
  }
}

/** Bare twigs, for winter: boughs that fork and fork again. What lies along the upper side of each is told as tilted up, for the snow. */
function* twigs(brush: Brush): Steps {
  const branch = (x: number, y: number, way: number, long: number, thick: number, deep: number, seed: number): void => {
    const [ex, ey] = [x + Math.cos(way) * long, y + Math.sin(way) * long];
    brush.leaf((x + ex) / 2, (y + ey) / 2, long / 2 + thick, thick, way, 0.72 + 0.1 * deep, 0.2, 'line', 0.1);
    // (The light on its upper side.)
    if (thick > 0.9) brush.leaf((x + ex) / 2, (y + ey) / 2 + thick * 0.55, long / 2, thick * 0.5, way, 1.2, 1, 'line', 0);
    if (!deep) return;
    const many = deep > 2 ? 3 : 2;
    for (let i = 0; i < many; i++) {
      const own = chance(97, seed * 5 + i, deep);
      const t = i === 0 ? 1 : 0.45 + 0.4 * own;
      branch(x + (ex - x) * t, y + (ey - y) * t, way + (i === 0 ? 0.3 : i === 1 ? -0.62 : 0.72) * (0.7 + 0.6 * own) * (seed % 2 ? 1 : -1), long * (0.62 + 0.18 * own), Math.max(0.75, thick * 0.66), deep - 1, seed * 5 + i);
    }
  };
  for (const [x, way, seed] of [[62, 2.05, 3], [66, 1.1, 4], [64, 1.6, 6]]) {
    branch(x, 14, way, 36, 2.6, 4, seed);
    yield;
  }
}

/** The two strips that go on upwards for ever. */
function* strips(picture: Uint8Array): Steps {
  const put = (x: number, y: number, tone: number, tilt: number) => {
    const o = ((y & (BOUGHS - 1)) * BOUGHS + x) * 4;
    picture[o] = Math.min(255, (tone / LIGHTEST) * 255);
    picture[o + 1] = tilt * 255;
    picture[o + 2] = 0;
    picture[o + 3] = 255;
  };
  // Bark: long plates with a dark crack between them, a light edge on one side of each.
  for (let y = 0; y < BOUGHS; y++) {
    for (let x = 0; x < 64; x++) {
      const wave = (n: number, k: number) => Math.sin((y / BOUGHS) * Math.PI * 2 * n + k);
      const at = x / 10.7 + 0.34 * wave(5, Math.floor(x / 10.7) * 1.7) + 0.16 * wave(17, 2);
      const plate = Math.floor(at);
      const t = at - plate;
      const step = Math.floor(y / 32 + chance(plate, 0, 61) * 8);
      const own = chance(((plate % 6) + 6) % 6, step & 15, 62);
      const crack = t < 0.16 ? 0.52 : t < 0.32 ? 1.2 : 1;
      put(x, y, (0.82 + 0.34 * own) * crack * (0.94 + 0.12 * chance(x, y >> 2, 63)), 0.5);
    }
    if (y % 8 === 7) yield;
  }
  // Massed leaves: dabs one over the other, for a hedge, a stone, a stake and the heart of a crown.
  for (let y = 0; y < BOUGHS; y++) for (let x = 64; x < 128; x++) put(x, y, 0.8, 0.5);
  yield;
  for (let k = 0; k < 620; k++) {
    const own = (n: number) => chance(k, n, 77);
    const [x, y, long, wide] = [own(1) * 64, own(2) * BOUGHS, 5 + 4 * own(3), 2.4 + 1.6 * own(4)];
    const turn = Math.PI / 2 + (own(5) - 0.5) * 1.7;
    const [c, s, tone, tilt] = [Math.cos(turn), Math.sin(turn), [0.74, 0.92, 1.04, 1.24][Math.floor(own(6) * 4)], 0.25 + 0.5 * own(7)];
    for (let j = -9; j <= 9; j++)
      for (let i = -9; i <= 9; i++) {
        const [a, b] = [(i * c + j * s) / long, (j * c - i * s) / wide];
        const d = a * a + b * b;
        if (d <= 1) put(64 + ((Math.floor(x + i) + 64) & 63), Math.floor(y + j) + BOUGHS, d > 0.62 && b > 0 ? tone * 0.84 : tone, tilt);
      }
    if (k % 16 === 15) yield;
  }
}

/** Give what is empty the numbers of what stands next to it, so that nothing dark is mixed into an edge. */
export function* spread({ data, width, height }: Mip, times: number): Steps {
  const was = new Uint8Array(data.length);
  yield;
  for (let go = 0; go < times; go++) {
    const rows = (first: number, last: number) => {
      // (As it was before this time over: each row is kept before it or the next one is changed.)
      was.set(data.subarray((first === 1 ? 0 : first + 1) * width * 4, (last + 1) * width * 4), (first === 1 ? 0 : first + 1) * width * 4);
      for (let y = first; y < last; y++)
        for (let o = (y * width + 1) * 4, end = o + (width - 2) * 4; o < end; o += 4) {
          if (was[o] || was[o + 3]) continue;
          const from = was[o - 4] ? o - 4 : was[o + 4] ? o + 4 : was[o - width * 4] ? o - width * 4 : o + width * 4;
          data[o] = was[from], data[o + 1] = was[from + 1], data[o + 2] = was[from + 2];
        }
    };
    for (let y = 1; y < height - 1; y += 16) {
      rows(y, Math.min(height - 1, y + 16));
      yield;
    }
  }
}
/**
 * The next smaller copy of a picture that was `whole` dots wide at first. Left to itself a drawing with holes in it grows
 * thinner in every smaller copy, and a far wood would dissolve: so in each the edge is moved until as much of every place
 * is there as in the first.
 */
export function* smaller(from: Mip, places: readonly Place[], shares: number[], whole: number): Steps<Mip> {
  const [width, height] = [from.width >> 1, from.height >> 1];
  const data = new Uint8Array(width * height * 4);
  yield;
  const rows = (first: number, last: number) => {
    for (let y = first; y < last; y++)
      for (let x = 0; x < width; x++) {
        const o = (y * width + x) * 4;
        let r = 0, g = 0, b = 0, a = 0, r1 = 0, g1 = 0, b1 = 0;
        for (let k = 0; k < 4; k++) {
          const i = ((y * 2 + (k >> 1)) * from.width + x * 2 + (k & 1)) * 4;
          const w = from.data[i + 3];
          (r += from.data[i] * w), (g += from.data[i + 1] * w), (b += from.data[i + 2] * w), (a += w);
          (r1 += from.data[i]), (g1 += from.data[i + 1]), (b1 += from.data[i + 2]);
        }
        data[o] = a ? r / a : r1 / 4;
        data[o + 1] = a ? g / a : g1 / 4;
        data[o + 2] = a ? b / a : b1 / 4;
        data[o + 3] = a / 4;
      }
  };
  for (let y = 0; y < height; y += 8) {
    rows(y, Math.min(height, y + 8));
    yield;
  }
  const by = whole / width;
  for (const [k, { x, y, wide, high }] of places.entries()) {
    const [x0, x1, y0, y1] = [x / by, (x + wide) / by, y / by, (y + high) / by];
    const much = new Uint32Array(256);
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) much[data[(j * width + i) * 4 + 3]]++;
    const want = shares[k] * (x1 - x0) * (y1 - y0);
    let edge = 255;
    for (let have = 0; edge > 8 && have + much[edge] < want; edge--) have += much[edge];
    const more = 128 / edge;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) data[(j * width + i) * 4 + 3] = Math.min(255, data[(j * width + i) * 4 + 3] * more);
    yield;
  }
  return { data, width, height };
}
/** All the copies of a picture whose places are these. */
export function* withSmaller(first: Mip, places: readonly Place[], many: number): Steps<Mip[]> {
  yield* spread(first, 3);
  const shares: number[] = [];
  for (const { x, y, wide, high } of places) {
    let there = 0;
    for (let j = y; j < y + high; j++) for (let i = x; i < x + wide; i++) if (first.data[(j * first.width + i) * 4 + 3] >= 128) there++;
    shares.push(there / (wide * high));
    yield;
  }
  const mips = [first];
  while (mips.length < many) mips.push(yield* smaller(mips[mips.length - 1], places, shares, first.width));
  return mips;
}

/** Paint all of them. */
export function* paintBoughs(): Steps<Mip[]> {
  const picture = new Uint8Array(BOUGHS * BOUGHS * 4);
  yield* strips(picture);
  const LOBES: Array<[number, number, number]> = [[42, 52, 30], [84, 50, 30], [62, 78, 32], [36, 78, 22], [92, 76, 22]];
  const make: Array<[Place, (brush: Brush) => Steps]> = [
    [BOUGH.cedarA, (brush) => cedarSpray(brush, 11)],
    [BOUGH.cedarB, (brush) => cedarSpray(brush, 12)],
    [BOUGH.broadA, (brush) => head(brush, 21, LOBES, 210, 10.5, 5.2, 'leaf')],
    [BOUGH.broadB, (brush) => head(brush, 22, [[46, 44, 28], [84, 58, 30], [52, 80, 30], [88, 84, 18], [28, 62, 18]], 210, 10.5, 5.2, 'leaf')],
    [BOUGH.maple, (brush) => head(brush, 23, [[34, 56, 22], [66, 50, 24], [96, 58, 22], [52, 76, 24], [82, 80, 20]], 230, 9.5, 9.5, 'star')],
    [BOUGH.cherry, (brush) => head(brush, 24, [[38, 50, 28], [86, 52, 28], [62, 80, 30], [32, 80, 18], [94, 82, 18]], 250, 6.8, 6.2, 'round')],
    [BOUGH.pine, pineCloud],
    [BOUGH.bamboo, bambooSpray],
    [BOUGH.willow, willowCurtain],
    [BOUGH.twigs, twigs],
  ];
  for (const [at, paint] of make) {
    const brush = new Brush(at);
    yield;
    yield* paint(brush);
    yield* brush.onto(picture);
  }
  return yield* withSmaller({ data: picture, width: BOUGHS, height: BOUGHS }, make.map(([at]) => at), 6);
}
