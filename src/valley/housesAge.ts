import type { Steps } from '../steps';

/**
 * What years, rain and the shade of the eaves have done to the houses' one picture (housesAtlas.ts), laid over the clean
 * drawing dot by dot, a few lines at a time. All of it is general and soft, what is always so whatever the hour: darkness
 * under the eaves and in the corners beside posts, soil splashed up from the street, paint that lies thicker here and
 * thinner there, moss on a roof. The sun's own shadows are not here: the light throws those.
 *
 * The large shapes matter most. A street is seen on a hand's breadth of glass, where a scratch is nothing and a wall that
 * is dark above, light in its middle and brown at its foot is a wall.
 */
export interface Age {
  /** The piece of the picture, in its own dots. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** How unevenly the paint lies, 0 to 1. */
  wash: number;
  /** The shade from above: how far down it reaches (0 to 1 of the height) and how dark it is at the top. */
  eave?: [reach: number, dark: number];
  /** Soil from below: how high (0 to 1 of the height), and how much. */
  soil?: [reach: number, much: number];
  /** Dots from one post's middle to the next, half a post, and how dark the corner beside it is. */
  posts?: [step: number, half: number, dark: number];
  /** How much moss grows on it, 0 to 1: most toward its lower edge. */
  moss?: number;
}

const SIDE = 64;
/** Even throws in a square, for cloudy noise; the same ones every time. */
const THROWS = (() => {
  const list = new Float32Array(SIDE * SIDE);
  let s = 4711;
  for (let i = 0; i < list.length; i++) list[i] = (s = (s * 16807) % 2147483647) / 2147483647;
  return list;
})();
/** One line of soft clouds, 0 to 1: `wide` and `high` dots to each, `other` for another sky. */
function clouds(into: Float32Array, from: number, y: number, wide: number, high: number, other: number): void {
  const v = y / high + other * 7.3;
  const j = Math.floor(v);
  let t = v - j;
  t = t * t * (3 - 2 * t);
  const [low, up] = [(j & (SIDE - 1)) * SIDE, ((j + 1) & (SIDE - 1)) * SIDE];
  let [i, a, b] = [-1, 0, 0];
  for (let x = 0; x < into.length; x++) {
    const u = (from + x) / wide + other * 3.7;
    const k = Math.floor(u);
    if (k !== i) {
      i = k;
      const [l, r] = [k & (SIDE - 1), (k + 1) & (SIDE - 1)];
      a = THROWS[low + l] * (1 - t) + THROWS[up + l] * t;
      b = THROWS[low + r] * (1 - t) + THROWS[up + r] * t;
    }
    const f = u - k;
    into[x] = a + (b - a) * f * f * (3 - 2 * f);
  }
}
const step = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Lines worked on in one go. */
const LINES = 10;

export function* aged(g: CanvasRenderingContext2D, scale: number, ages: Age[]): Steps<void> {
  for (const age of ages) {
    const [x0, y0, w, h] = [age.x, age.y, age.w, age.h].map((n) => Math.round(n * scale));
    const [large, small, fine, corner] = [new Float32Array(w), new Float32Array(w), new Float32Array(w), new Float32Array(w)];
    if (age.posts) {
      const [each, half, dark] = age.posts;
      for (let x = 0; x < w; x++) {
        const at = (age.x + x / scale) / each;
        const off = Math.abs(at - Math.round(at)) * each - half;
        corner[x] = off < 0 ? 0 : dark * Math.exp(-off / 5.5);
      }
    }
    const { wash, moss = 0 } = age;
    const [reach, dark] = age.eave ?? [1, 0];
    const [splash, soil] = age.soil ?? [1, 0];
    for (let top = 0; top < h; top += LINES) {
      const many = Math.min(LINES, h - top);
      const image = g.getImageData(x0, y0 + top, w, many);
      const d = image.data;
      for (let line = 0; line < many; line++) {
        const y = (y0 + top + line) / scale;
        const down = (top + line + 0.5) / h;
        clouds(large, x0 / scale, y, 74, 40, 1);
        clouds(small, x0 / scale, y, 21, 17, 2);
        // (Fine and drawn out downward, as rain runs.)
        clouds(fine, x0 / scale, y, 3.1, 24, 3);
        if (scale !== 1) stretch([large, small, fine], scale);
        const over = down < reach ? (1 - down / reach) ** 1.7 * dark : 0;
        for (let x = 0, i = line * w * 4; x < w; x++, i += 4) {
          const [a, b, c] = [large[x], small[x], fine[x]];
          const cloud = 0.6 * a + 0.4 * b;
          let k = 1 + wash * (0.62 * (cloud - 0.5) + 0.16 * (c - 0.5));
          // (Where a wash has dried its edge is a little darker than its middle.)
          const edge = Math.abs(cloud - 0.5);
          if (edge < 0.012) k *= 1 - 0.09 * wash * (1 - edge / 0.012);
          // (Thin places let the warm clay through, thick ones are paler and cooler.)
          const warm = wash * 0.15 * (0.62 - a);
          let [red, green, blue] = [d[i] * k * (1 + warm), d[i + 1] * k, d[i + 2] * k * (1 - warm)];
          if (moss) {
            const grown = moss * step(0.56, 0.78, 0.4 * a + 0.4 * b + 0.2 * c + 0.2 * (down - 0.6));
            const tone = (red + green + blue) / 3;
            red += (tone * 0.76 - red) * grown;
            green += (tone * 0.8 - green) * grown;
            blue += (tone * 0.52 - blue) * grown;
          }
          if (soil) {
            const thrown = soil * step(splash, 0, 1 - down + 0.12 * (b - 0.5) + 0.08 * (c - 0.5));
            red += (red * 0.42 + 46 - red) * thrown;
            green += (green * 0.36 + 34 - green) * thrown;
            blue += (blue * 0.3 + 24 - blue) * thrown;
          }
          // (Shade is cool: red goes first and blue last.)
          const shade = 1 - (1 - over * (0.86 + 0.28 * b)) * (1 - corner[x]);
          d[i] = red * (1 - shade);
          d[i + 1] = green * (1 - 0.97 * shade);
          d[i + 2] = blue * (1 - 0.8 * shade);
        }
      }
      g.putImageData(image, x0, y0 + top);
      yield;
    }
  }
}
/** The clouds are the same size whatever the picture's: read again at the picture's own finer dots. */
function stretch(lines: Float32Array[], scale: number): void {
  for (const line of lines) for (let x = line.length - 1; x >= 0; x--) line[x] = line[Math.floor(x / scale)];
}
