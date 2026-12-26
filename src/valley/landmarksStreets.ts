import { C, chance, Kit, paint, type Paint, type Point, type RoofPaints } from './landmarksKit';
import type { Site } from './landmarksSites';

/**
 * What stands at the ends of the merchants' and craftsmen's long streets, and over them: each of these streets runs dead
 * straight for up to fourteen hundred metres, and at its end there was sky. Now a driver sees from far off which street he is in
 * and how much of it is left: a great ship on the stocks at the end of Long Street, the shears that lift her masts at the end
 * of Paper Street, the dyers' tower at the end of Cloth Street, paper kites over the paper makers' roofs, a gate where one
 * ward of the city ends and the next begins, and the gate of Fan Island at the head of the long bridge.
 *
 * All of it is large and plain and has few triangles: it is seen over roofs from four hundred metres.
 */

/** The dyes, always beside undyed cloth. (Never red: red and white cloth means a short cut.) */
const INDIGO = paint(0x2f4f8f);
const PERSIMMON = paint(0xd0802c);
const MOSS = paint(0x5f7f3a);
const NEW_WOOD = paint(0xa88a62);
const TARRED: RoofPaints = { top: C.bark, edge: C.timberDark, under: C.timberDark };
/** Fan Island's own roofs are red with a yellow in it, and so is its gate's. */
const ISLAND: RoofPaints = { top: paint(0xb8552f), edge: paint(0x8d3f26), under: C.timberDark };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// ---- The shipyard.

/** Half her length; from here (counted from her middle toward her bow) back to her stern she has only her ribs yet. */
const HALF = 14;
const PLANKED = -3;
/** Her lines at a place along her, -1 at the stern and 1 at the bow: half her width at the rail, the height of the rail, and how much fuller she is there. */
function lines(t: number): { half: number; rail: number; foot: number } {
  const bow = Math.max(0, t);
  const stern = Math.max(0, -t);
  return { half: 4.4 * (1 - bow ** 2.6) * (1 - 0.32 * stern ** 3) + 0.12, rail: 6.2 + 3.6 * bow ** 2.2 + 2.2 * stern ** 2, foot: 1.5 + 2.6 * bow ** 4 + 0.7 * stern ** 3 };
}
/** From her keel up to her rail on one side, `up` 0 to 1: she is full below and nearly upright above. */
function skin(z: number, up: number, side: number): Point {
  const { half, rail, foot } = lines(z / HALF);
  return [side * half * Math.sin(Math.min(1, up * 1.15) * 1.45) ** 0.8, mix(foot, rail, up), z];
}

/** A trader of the coast being built: planked from the bow to a little behind her middle, and from there on only ribs, with the sky between them. Her bow is toward +z. */
export function stocks(k: Kit, far: boolean): void {
  // (As large as the ones that lie at the quay. She has to fill the end of a street that is 700 m long.)
  k.size = 1.5;
  const rows = far ? 2 : 4;
  const step = far ? 4.25 : 2.125;
  for (const s of [1, -1]) {
    for (let z = PLANKED; z < HALF - 0.1; z += step)
      for (let i = 0; i < rows; i++) {
        const [a, b, c, d] = [skin(z, i / rows, s), skin(z + step, i / rows, s), skin(z + step, (i + 1) / rows, s), skin(z, (i + 1) / rows, s)];
        // (New planks are pale, and the uppermost strakes are dark already: they have been tarred.)
        const tone = i === rows - 1 ? C.timberDark : i % 2 ? NEW_WOOD : C.timberPale;
        k.sheet(s > 0 ? b : a, s > 0 ? a : b, s > 0 ? d : c, s > 0 ? c : d, tone, 0.96 + 0.08 * chance(Math.round(z), i));
      }
    // Her ribs, and the battens that hold them to her lines.
    for (let z = PLANKED - 1.35, n = 0; z > -HALF; z -= far ? 2.7 : 1.35, n++) {
      const at = [0, 0.3, 0.62, 1].map((up) => skin(z, up, s));
      const top: Point = [at[3][0], at[3][1] + (n % 2 ? 0.9 : 0.35), z];
      for (const [p, q] of [[at[0], at[1]], [at[1], at[2]], [at[2], top]]) k.beam(C.timberPale, p, q, 0.3, 0.3, false, n % 2 ? 0.94 : 1.06);
    }
    if (!far) for (const up of [0.36, 0.7]) for (let z = PLANKED; z > -HALF + 0.5; z -= 3.6) k.beam(NEW_WOOD, skin(z, up, s), skin(Math.max(-HALF + 0.3, z - 3.6), up, s), 0.14, 0.24, false);
  }
  // Her keel, the stem that stands up over everything, and the post at her stern.
  k.beam(C.timber, [0, 1.35, -HALF], [0, 1.35, HALF * 0.72], 0.6, 0.6);
  k.beam(C.timber, [0, 1.4, HALF * 0.7], [0, 5, HALF * 0.97], 0.6, 0.7, false);
  k.beam(C.timber, [0, 4.8, HALF * 0.965], [0, 12.4, HALF * 1.12], 0.55, 0.7);
  k.beam(C.timber, [0, 1.3, -HALF], [0, 9.6, -HALF * 1.07], 0.5, 0.6);
  // A pole at each end with a long pennant, as the yard puts up on the day the stem is raised.
  for (const [z, y, dye] of [[HALF * 1.1, 11.8, PERSIMMON], [-HALF * 1.05, 9.2, INDIGO]] as const) {
    k.rod(C.timberDark, 0.1, 0.06, 6.4, 0, y, z, 5, false);
    for (const i of [0, 1, 2, 3]) k.sheet([0.1, y + 1.4 + i * 1.2, z], [1.35 - i * 0.05, y + 1.3 + i * 1.2, z + 0.5], [1.35, y + 2.5 + i * 1.2, z + 0.3], [0.1, y + 2.6 + i * 1.2, z], i % 2 ? C.ivory : dye);
  }
  // The stocks: blocks under the keel, shores against her sides, and a stage of poles and planks down either side.
  for (let z = -12; z <= 10; z += far ? 11 : 4.4) {
    k.box(C.timberDark, 2, 1.9, 0.9, 0, -0.8, z);
    if (!far) for (const s of [1, -1]) k.beam(C.timberPale, [s * 7, -0.6, z], skin(z, 0.62, s), 0.26, 0.26, false);
  }
  for (const s of [1, -1]) {
    const x = s * 6.1;
    for (let z = -12.5; z <= 9; z += far ? 10.75 : 5.375) {
      k.rod(C.timberPale, 0.14, 0.1, 9.6 + 0.8 * chance(Math.round(z), s + 2), x, -0.7, z, 5, false);
      if (!far) k.beam(C.timberPale, [x, 3.4, z], [x - s * 1.7, 3.4, z], 0.16, 0.16, false);
    }
    for (const y of far ? [6.5] : [3.5, 6.5]) k.box(C.plank, 1.5, 0.14, 21.6, x - s * 0.75, y, -1.75, 0, true);
    if (!far) {
      k.rail(C.timberPale, [x, 7.5, -12.5], [x, 7.5, 9], 0.12, 0.12);
      // (A slope of planks up to the stage, and a cloth against the sun hung from it.)
      k.beam(C.plankOld, [x + s * 1.2, -0.5, -13], [x - s * 0.5, 3.5, -4], 1.1, 0.14);
      for (let i = 0; i < 4; i++) k.sheet([x + s * 0.12, 4.1, 0.6 + i * 1.7], [x + s * 0.12, 4.1, 2.2 + i * 1.7], [x + s * 0.12, 6.4, 2.2 + i * 1.7], [x + s * 0.12, 6.4, 0.6 + i * 1.7], i % 2 ? C.ivory : MOSS);
    }
  }
  if (!far) {
    k.stopBox(0, -1, 5.2, 13, 0, true);
    k.stopBox(0, 13.4, 1.2, 1.6, 0, true);
  }
  k.size = 1;
}

/** The shears by which a ship's mast is lifted: two spars of 24 m that lean together, with a mast in their tackle. Whoever comes down Paper Street sees between their feet. */
export function shears(k: Kit, far: boolean): void {
  const [half, high] = [5.2, 24];
  for (const s of [1, -1]) {
    const foot: Point = [s * half, k.floor(s * half, 0) - 0.4, 0];
    k.beam(C.timber, foot, [-s * 0.7, high, 1.6], 0.62, 0.62);
    // (Each is spliced: three broad bands of rope.)
    if (!far) for (const t of [0.3, 0.55, 0.8]) k.box(C.rope, 0.86, 0.9, 0.86, mix(foot[0], -s * 0.7, t), mix(foot[1], high, t), 1.6 * t);
    k.box(C.stoneDark, 1.8, 1, 1.8, s * half, foot[1] - 0.2, 0);
    // The ropes that hold them back.
    k.beam(C.rope, [0, high - 0.6, 1.6], [s * 3.2, k.floor(s * 3.2, -13) - 0.2, -13], 0.12, 0.12, false);
    if (!far) k.stopPost(s * half, 0, 0.9);
  }
  k.beam(C.timber, [-half * 0.62, high * 0.36, 0.6], [half * 0.62, high * 0.36, 0.6], 0.4, 0.4);
  k.box(C.timberDark, 1, 1.2, 0.8, 0, high - 1.2, 1.9);
  k.beam(C.rope, [0, high - 1, 2], [0.3, 18.2, 2.2], 0.16, 0.16, false);
  // The mast in the tackle, its foot not yet off the ground's height, and a pennant at the shears' head.
  k.beam(NEW_WOOD, [1.6, 4.6, 2.2], [-0.4, 20.4, 2.2], 0.66, 0.66);
  k.rod(C.timberDark, 0.1, 0.06, 5, 0, high - 0.4, 1.6, 5, false);
  for (const i of [0, 1, 2]) k.sheet([0.1, high + 1 + i * 1.15, 1.6], [2.6 - i * 0.3, high + 1.3 + i * 1.15, 1.9], [2.6 - i * 0.3, high + 2.4 + i * 1.15, 1.9], [0.1, high + 2.15 + i * 1.15, 1.6], i % 2 ? C.ivory : INDIGO);
}

// ---- The dyers' tower.

/** Five lengths of cloth, each its own dye, as wide as a cart is long. */
const LENGTHS: Paint[] = [INDIGO, C.ivory, PERSIMMON, MOSS, C.ivory, INDIGO];

/** Where the dyers let their long cloth dry: a scaffold on the canal's bank, 20 m high, with ten metres of cloth down each of its broad sides. Its broad sides look along Cloth Street and down the canal's other bank. */
export function dyersTower(k: Kit, far: boolean): void {
  const FOOT = -3.4;
  const TOP = 21.5;
  const at = (y: number) => mix(2, 1.5, (y - FOOT) / (TOP - FOOT));
  for (const x of [1, -1]) for (const z of [1, -1]) k.beam(C.timber, [x * at(FOOT), FOOT, z * at(FOOT)], [x * at(TOP), TOP, z * at(TOP)], 0.4, 0.4, false);
  for (const y of far ? [9.5] : [3.2, 9.5, 15.5]) {
    k.box(C.plank, at(y) * 2 + 1, 0.2, at(y) * 2 + 1, 0, y, 0, 0, true);
    if (!far) for (const s of [1, -1]) for (const x of [1, -1]) k.beam(C.timberPale, [x * at(y), y, s * at(y)], [-x * at(y + 6), y + 6, s * at(y + 6)], 0.2, 0.2, false);
  }
  // The yard the cloth hangs from stands out far on both sides, on struts; a small roof keeps its wheels dry.
  k.box(C.timberPale, 0.4, 0.4, 0.4, 0, TOP, 0);
  for (const s of [1, -1]) {
    k.beam(C.timber, [-5.4, TOP - 0.6, s * 1.7], [5.4, TOP - 0.6, s * 1.7], 0.36, 0.42);
    for (const x of [1, -1]) k.beam(C.timber, [x * 1.6, TOP - 4, s * 1.55], [x * 4.6, TOP - 0.7, s * 1.65], 0.24, 0.24, false);
    LENGTHS.forEach((dye, i) => {
      const x = (i - (LENGTHS.length - 1) / 2) * 1.72;
      const drop = [10.4, 9.2, 11, 9.8, 10.7, 9.4][s > 0 ? i : LENGTHS.length - 1 - i];
      // (The wind stands a little in it: it hangs in three pieces, the lowest of them furthest out.)
      const out = (t: number) => s * (1.95 + 0.95 * Math.sin(t * 1.9 + i * 0.7) * t);
      const cuts = far ? [0, 1] : [0, 0.4, 0.75, 1];
      for (let j = 0; j + 1 < cuts.length; j++) {
        const [a, b] = [cuts[j], cuts[j + 1]];
        const [ya, yb] = [TOP - 0.7 - drop * a, TOP - 0.7 - drop * b];
        k.sheet([x - 0.76, yb, out(b)], [x + 0.76, yb, out(b)], [x + 0.76, ya, out(a)], [x - 0.76, ya, out(a)], dye, 1 - 0.07 * j);
      }
    });
  }
  k.gable({ w: 5.9, d: 2.9, y: TOP, rise: 1.7, cols: far ? 1 : 6, rows: 1, thick: 0.2, curl: 0.25 }, TARRED, C.timberDark);
  if (!far) k.stopBox(0, 0, 2.3, 2.3, 0, true);
}

// ---- The paper makers' kites.

/** Six corners round the middle, [across, up]: the kites of the north are made so. */
const SIX: Array<[number, number]> = [[0, 2.7], [2.05, 1.35], [2.05, -1.35], [0, -2.7], [-2.05, -1.35], [-2.05, 1.35]];
/** What each is painted with: a field, and a broad band across it. Nothing that is anybody's sign. */
const PAINTED: Array<[field: Paint, band: Paint]> = [[PERSIMMON, C.ivory], [INDIGO, C.ivory], [C.ivory, MOSS]];

/** Two or three paper kites, each larger than a cart, over the middle of the street: on strings that go down behind the houses. The street is toward +x, the wind along z. */
export function kites(k: Kit, site: Site): void {
  const which = Math.round(Math.abs(site.x) / 37);
  const many = 2 + (which % 2);
  for (let i = 0; i < many; i++) {
    const [field, band] = PAINTED[(which + i) % PAINTED.length];
    const big = [2, 1.6, 1.3][i];
    const [x, y, z] = [[15, 26, -3], [9.5, 34, 13], [21, 38, 26]][i];
    const roll = 0.16 * (chance(which, i) - 0.5) * 2;
    // (It lies back in the wind, so its foot is further out than its head.)
    const on = (a: number, up: number): Point => {
      const [c, s] = [Math.cos(roll) * big, Math.sin(roll) * big];
      const h = a * s + up * c;
      return [x + a * c - up * s, y + h, z + 0.35 * h];
    };
    for (const [a, b, tone] of [[1.35, 2.7, field], [-1.35, 1.35, band], [-2.7, -1.35, field]] as const) {
      const wide = (up: number) => (Math.abs(up) > 2 ? 0.02 : 2.05);
      k.sheet(on(-wide(a), a), on(wide(a), a), on(wide(b), b), on(-wide(b), b), tone);
    }
    // One broad bar down its middle, and the canes behind it.
    k.within(0, 0, 0.06, 0, () => k.sheet(on(-0.45, -1.35), on(0.45, -1.35), on(0.45, 1.35), on(-0.45, 1.35), band === C.ivory ? field : INDIGO));
    for (let j = 0; j < 6; j++) k.beam(C.timberPale, on(...SIX[j]), on(...SIX[(j + 1) % 6]), 0.13, 0.13, false);
    // Two tails of paper that wave, and the string.
    for (const s of [1, -1]) {
      const tail = (t: number): Point => {
        const [tx, ty, tz] = on(s * 1.2, -2);
        return [tx + 0.5 * Math.sin(t * 7 + i * 2 + s), ty - 4.4 * t * big, tz + 1.6 * t];
      };
      for (let j = 0; j < 4; j++) {
        const [p, q] = [tail(j / 4), tail((j + 1) / 4)];
        k.sheet([q[0] - 0.24, q[1], q[2]], [q[0] + 0.24, q[1], q[2]], [p[0] + 0.24, p[1], p[2]], [p[0] - 0.24, p[1], p[2]], j % 2 ? C.ivory : field);
      }
    }
    k.beam(C.rope, on(0, 0), [0, 1, 0], 0.07, 0.07, false);
  }
}

// ---- Between two wards.

/**
 * The gate of a ward: shut at night, and open now. Two posts, a beam under a narrow roof, its two leaves folded back along the
 * street, a lantern on each side. Its foot is as high as a storey, and it is as wide as the street with its gutters.
 */
export function wardGate(k: Kit): void {
  const [w, high] = [4.95, 5.7];
  for (const s of [1, -1]) {
    k.box(C.timber, 0.46, high + 0.9, 0.46, s * w, -0.5, 0);
    k.box(C.iron, 0.54, 1.1, 0.54, s * w, -0.4, 0);
    for (const z of [1, -1]) k.beam(C.timber, [s * w, 2.6, 0], [s * w, -0.2, z * 1.25], 0.24, 0.24, false);
    k.stopPost(s * w, 0, 0.34);
    k.beam(C.timber, [s * w, high - 1.3, 0], [s * (w - 1.35), high, 0], 0.22, 0.22, false);
    // (On both faces, so that it is the same gate from either side.)
    for (const z of [0.42, -0.42]) k.paperLantern(s * 3.5, high - 1.42, z, 0.4, 1.25, 8);
  }
  k.box(C.timber, w * 2 + 1.5, 0.46, 0.4, 0, high, 0, 0, true);
  // Bars over the beam, with the evening sky between them.
  for (let i = -4; i <= 4; i++) k.box(C.timberPale, 0.18, 0.95, 0.12, i * 1.12, high + 0.44, 0);
  k.box(C.timber, w * 2 + 0.9, 0.26, 0.3, 0, high + 1.36, 0);
  k.gable({ w: w + 1.05, d: 1.35, y: high + 1.6, rise: 0.95, sag: 0.18, curl: 0.18, cols: 7, rows: 1, thick: 0.18 }, { top: C.tile, edge: C.tileDark, under: C.timberDark }, C.timberDark);
}

// ---- Fan Island's gate.

/**
 * The gate of the foreign traders' island: two white watch rooms on feet of stone, a gallery over the way between them, and over
 * each a flagstaff as high as a ship's mast. It is what one sees from the great quay and all along the long bridge.
 */
export function islandGate(k: Kit, far: boolean): void {
  const [x0, high] = [9.4, 6.6];
  for (const s of [1, -1]) {
    const x = s * x0;
    const y = Math.min(k.floor(x, 2.2), k.floor(x, -2.2), k.floor(x + s * 2, 0)) - 0.5;
    if (far) k.taper(C.stone, 5, 5, 4.6, 4.6, 1.6 - y, x, y, 0);
    else k.stones(2.5, 2.5, 2.3, 2.3, y, 1.6 - y, 4, 2, C.stone, x, 0);
    k.box(C.ivory, 4.2, high - 1.6 + 2.6, 4.2, x, 1.6, 0);
    if (!far) {
      k.box(C.timber, 4.4, 0.24, 4.4, x, high - 0.3, 0);
      // Tall windows, higher than any in the city, with the lamp lit behind them.
      for (const z of [1, -1]) for (const dx of [-0.95, 0.95]) {
        k.box(C.timberDark, 1, 1.75, 0.1, x + dx, high + 0.45, z * 2.1);
        k.box(C.lamp, 0.76, 1.5, 0.14, x + dx, high + 0.57, z * 2.1);
      }
      k.box(C.timberDark, 1.3, 2.4, 0.12, x, 1.6, 2.1);
      k.box(C.timberDark, 1.3, 2.4, 0.12, x, 1.6, -2.1);
      k.stopBox(x, 0, 2.5, 2.5, 0, true);
    }
    k.within(x, 0, 0, 0, () => k.hip({ w: 2.95, d: 2.95, y: high + 2.6, w1: 0.1, d1: 0.1, y1: high + 5.4, curl: 0.15, cols: far ? 1 : 4, rows: far ? 1 : 2, thick: 0.22, wallW: 2.1, wallD: 2.1 }, ISLAND));
    // The staff: a mast in two lengths, a yard across it, and a long pennant that the sea wind holds.
    const mast = high + 4.6;
    k.rod(C.ivory, 0.26, 0.18, 8, x, mast, 0, 6, false);
    k.rod(C.timberPale, 0.15, 0.08, 6.5, x, mast + 7.4, 0, 5, false);
    k.beam(C.timberPale, [x - 2.3, mast + 7.2, 0], [x + 2.3, mast + 7.2, 0], 0.2, 0.2);
    const dyes = s > 0 ? [PERSIMMON, C.ivory, MOSS] : [MOSS, C.ivory, PERSIMMON];
    const foot = mast + 9.6;
    const n = far ? 2 : 4;
    const wave = (t: number, up: number): Point => [x + 0.14 + 7.4 * t, foot + up * (1 - 0.72 * t) + 1.1 * t * 0.7 + 0.35 * Math.sin(t * 5 + s), 0.7 * Math.sin(t * 6 + s) * t];
    dyes.forEach((dye, i) => {
      for (let j = 0; j < n; j++) k.sheet(wave(j / n, i * 0.95), wave((j + 1) / n, i * 0.95), wave((j + 1) / n, (i + 1) * 0.95), wave(j / n, (i + 1) * 0.95), dye);
    });
    if (!far) for (const e of [1, -1]) k.beam(C.rope, [x, mast + 7.6, 0], [x + e * 2.4, high + 3.2, 0], 0.07, 0.07, false);
  }
  // The gallery over the way: a floor, a rail on each side, and four round lanterns under it.
  const reach = x0 - 2.1;
  k.box(C.timber, reach * 2, 0.5, 1.9, 0, high - 0.1, 0, 0, true);
  for (const z of [1, -1]) {
    k.beam(C.ivory, [-reach, high + 1.35, z * 0.85], [reach, high + 1.35, z * 0.85], 0.2, 0.16);
    if (!far) {
      for (let i = -6; i <= 6; i++) k.box(C.ivory, 0.12, 0.95, 0.12, i * 1.12, high + 0.4, z * 0.85);
      for (const u of [-1, 1]) k.beam(C.timber, [u * reach, high - 2, z * 0.6], [u * (reach - 1.9), high - 0.05, z * 0.6], 0.24, 0.24, false);
    }
  }
  if (!far) for (const x of [-4.6, -1.6, 1.6, 4.6]) k.paperLantern(x, high - 1.5, 0, 0.5, 1.2, 9);
}
