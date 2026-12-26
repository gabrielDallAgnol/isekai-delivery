import { C, chance, Kit, paint, TURF, type Point } from './landmarksKit';
import { BARK, patch, walls } from './landmarksWalls';
import { LIFT, OPEN, paddiesIn, paddyPieces, PIECE, THICK, type Along, type PaddyBank } from './paddies';
import { MOUND, type Site } from './landmarksSites';
import type { ValleyLand } from './valleyLand';

/**
 * What the hills are known by from far off: the flooded steps of the terraces (where they lie is in paddies.ts), the temple on
 * its stage, the long fall with the way behind it, and the mile mounds of the west highway.
 * Whatever is smaller is only there when the car is near, and stands in districts/hills.ts.
 */

// ---- The terraces.

/** Grass on a bank, in the greens of the meadow at its foot. */
const GRASS = paint(0x75883f, TURF);
const GRASS_LOW = paint(0x687c39, TURF);
/** Field stones, browner than a castle's. */
const STONES = [paint(0x8d8270, C.stone[3]), paint(0x7c7263, C.stone[3]), paint(0x968d7c, C.stone[3])];
/** Metres of bank in one piece: long enough that stones are drawn on it, short enough to go round a bend. */
const LENGTH = 5.4;
/** From a bank's own line: where its crown begins and ends, and where its foot stands. (The lower ground is on its right.) */
const [IN, OUT, FOOT] = [-0.42, 0.34, 0.6];

type Place = [x: number, z: number, crown: number];
/** A line in even pieces, its two ends where they were. */
function even({ line, crowns }: PaddyBank): Place[] {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = far[far.length - 1];
  const count = Math.max(1, Math.round(long / LENGTH));
  let i = 0;
  return Array.from({ length: count + 1 }, (_, k) => {
    const at = (k / count) * long;
    while (i < far.length - 2 && far[i + 1] < at) i++;
    const t = (at - far[i]) / (far[i + 1] - far[i] || 1);
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t, crowns[0]];
  });
}
/** A line with every corner it has, and every change of its height, but no more places on what is straight than the ground asks for. */
function cornered({ line, crowns }: PaddyBank): Place[] {
  const last = line.length - 1;
  const kept = new Set([0, last]);
  // (On a ring the place that is furthest from its beginning, or there would be no line to measure from.)
  const between = (a: number, b: number): void => {
    if (b - a < 2) return;
    const [dx, dz] = [line[b][0] - line[a][0], line[b][1] - line[a][1]];
    const long = Math.hypot(dx, dz);
    let [most, at] = [0, a];
    for (let i = a + 1; i < b; i++) {
      const [x, z] = [line[i][0] - line[a][0], line[i][1] - line[a][1]];
      const off = Math.max(long < 0.1 ? Math.hypot(x, z) : Math.abs(x * dz - z * dx) / long, 6 * Math.abs(crowns[i] - crowns[a] - ((crowns[b] - crowns[a]) * (i - a)) / (b - a)));
      if (off > most) (most = off), (at = i);
    }
    if (most < 0.35) return;
    kept.add(at);
    between(a, at);
    between(at, b);
  };
  between(0, last);
  const out: Place[] = [];
  let from = -1;
  for (let i = 0; i <= last; i++) {
    if (!kept.has(i)) continue;
    if (from >= 0) {
      // (It stands on the ground, so a long piece is cut where the ground may have changed under it.)
      const many = Math.ceil(Math.hypot(line[i][0] - line[from][0], line[i][1] - line[from][1]) / (LENGTH * 1.6));
      for (let k = 1; k < many; k++) out.push([line[from][0] + ((line[i][0] - line[from][0]) * k) / many, line[from][1] + ((line[i][1] - line[from][1]) * k) / many, crowns[from] + ((crowns[i] - crowns[from]) * k) / many]);
    }
    out.push([line[i][0], line[i][1], crowns[i]]);
    from = i;
  }
  return out;
}

/** One bank: a face of fitted stone with a path of grass on it, or the grassy bank that goes round all of them. */
function bank(k: Kit, one: PaddyBank): void {
  const { outer, ends } = one;
  const at = outer ? cornered(one) : even(one);
  const n = at.length;
  if (Math.hypot(at[0][0] - at[n - 1][0], at[0][1] - at[n - 1][1]) < 0.4 && n < 3) return;
  const round = Math.hypot(at[0][0] - at[n - 1][0], at[0][1] - at[n - 1][1]) < 0.05;
  /** To the right of the line at each of its points: square to it, and in a corner as far out as the corner of what is as broad on both sides. */
  const side = at.map(([, ,], i): Along => {
    const way = (a: number, b: number): Along => {
      const long = Math.hypot(at[b][0] - at[a][0], at[b][1] - at[a][1]) || 1;
      return [(at[b][0] - at[a][0]) / long, (at[b][1] - at[a][1]) / long];
    };
    const into = i ? way(i - 1, i) : round ? way(n - 2, n - 1) : way(0, 1);
    const onto = i < n - 1 ? way(i, i + 1) : round ? way(0, 1) : into;
    const [dx, dz] = [into[0] + onto[0], into[1] + onto[1]];
    const long = Math.hypot(dx, dz) || 1;
    const wider = outer ? Math.min(1.5, 2 / long) : 1;
    const square: Along = [(-dz / long) * wider, (dx / long) * wider];
    // (One that runs out into the outermost ends along that one's crown, however slanting it comes to it, or a corner of stone would stick out of the grass.)
    const last = ends?.[i === 0 ? 0 : 1];
    if (!last || (i > 0 && i < n - 1)) return square;
    const on = last[0] * square[0] + last[1] * square[1];
    return Math.abs(on) < 0.25 ? square : [last[0] / on, last[1] / on];
  });
  const place = (i: number, off: number, y: number): Point => [at[i][0] + side[i][0] * off, y, at[i][1] + side[i][1] * off];
  const wide = outer ? 1.5 : FOOT;
  const foot = at.map(([x, z, crown], i) => (outer ? Math.min(crown - 0.25, k.ground(x + side[i][0] * wide, z + side[i][1] * wide)) - 0.12 : crown - LIFT - 0.32));
  for (let i = 0; i + 1 < n; i++) {
    const [ax, az, a] = at[i];
    const [bx, bz, b] = at[i + 1];
    const shade = outer ? 0.94 + 0.1 * chance(ax, az, 3) : 0.86 + 0.26 * chance(ax, az, 3);
    const face = () => k.quad(place(i, wide, foot[i]), place(i + 1, wide, foot[i + 1]), place(i + 1, OUT, b), place(i, OUT, a), outer ? GRASS_LOW : STONES[Math.floor(3 * chance(ax, az, 5))], shade);
    if (outer) k.plain(face);
    else face();
    k.plain(() => {
      k.quad(place(i, OUT, a), place(i + 1, OUT, b), place(i + 1, IN, b), place(i, IN, a), GRASS, 0.95 + 0.1 * chance(ax, az, 4));
      // (Down to the lower water of the two, where it goes from one level to the next.)
      const under = Math.min(a, b) - 0.22;
      k.quad(place(i + 1, IN, under), place(i, IN, under), place(i, IN, a), place(i + 1, IN, b), GRASS_LOW, 0.8);
    });
    if (outer) k.stopBox((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2 + 0.1, 0.5, Math.atan2(-(bz - az), bx - ax));
  }
  // Its two ends are closed, wherever they are to be seen: against the land, or where a level runs out on the slope.
  if (round) return;
  for (const [i, s] of [[0, -1], [n - 1, 1]] as const) {
    if (!outer && !ends?.[s < 0 ? 0 : 1]) continue;
    const crown = at[i][2];
    const four = [place(i, IN, foot[i]), place(i, wide, foot[i]), place(i, OUT, crown), place(i, IN, crown)];
    if (s > 0) four.reverse();
    k.quad(four[0], four[1], four[2], four[3], outer ? GRASS_LOW : STONES[0], 0.9);
  }
}

/** The fields in one square of ground. */
function* paddies(k: Kit, land: ValleyLand, x0: number, z0: number): Generator<void> {
  const work = paddiesIn(land, x0, z0);
  let step = work.next();
  while (!step.done) {
    yield;
    step = work.next();
  }
  const { water, banks, ridges } = step.value;
  k.stand(0, 0, 0);
  for (const [i, { at, y, crop }] of water.entries()) {
    const tone = crop === OPEN ? C.still : crop === THICK ? C.stillThick : C.stillYoung;
    const p = at.map(([x, z]): Point => [x, y, z]);
    k.plain(() => {
      if (p.length === 4) k.quad(p[0], p[1], p[2], p[3], tone);
      else for (let e = 1; e + 1 < p.length; e++) k.tri(p[0], p[e], p[e + 1], tone);
    });
    if (i % 60 === 59) yield;
  }
  yield;
  for (const [i, one] of banks.entries()) {
    bank(k, one);
    if (i % 4 === 3) yield;
  }
  // The low ridges between two fields of one level: a path one foot wide.
  for (const [ax, az, bx, bz, y] of ridges) {
    const [dx, dz] = [Math.sign(bz - az) * 0.42, Math.sign(bx - ax) * 0.42];
    const top = y + 0.15;
    k.plain(() => {
      k.quad([ax - dx, y - 0.05, az + dz], [bx - dx, y - 0.05, bz + dz], [bx, top, bz], [ax, top, az], GRASS);
      k.quad([bx + dx, y - 0.05, bz - dz], [ax + dx, y - 0.05, az - dz], [ax, top, az], [bx, top, bz], GRASS_LOW);
    });
  }
}

/** All of the terraces, in pieces that landmarks.ts puts with what else stands near. */
export function hillWorks(land: ValleyLand): Array<{ x: number; y: number; z: number; r: number; work: (k: Kit) => Generator<void> }> {
  return paddyPieces().map(([x, z]) => {
    const [mx, mz] = [x + PIECE / 2, z + PIECE / 2];
    return { x: mx, y: land.height(mx, mz), z: mz, r: PIECE * 0.71, work: (k) => paddies(k, land, x, z) };
  });
}

// ---- The temple on its stage.

const POST = paint(0x3d2f27);
const TIE = paint(0x4b3a2f);

/**
 * A hall on the hillside, and before it a floor on posts as thick as old trees. They are few and dark, because it is seen
 * from a road a hundred and forty metres off, where many thin ones are a grey haze. Downhill is +z.
 */
export function* stageTemple(k: Kit, far: boolean): Generator<void> {
  const FLOOR = 11.5;
  const [halfX, front] = [15, 16];
  const xs = far ? [-14, 0, 14] : [-14, -7, 0, 7, 14];
  const zs = far ? [14.8] : [14.8, 8, 1.2];
  for (const z of zs) {
    for (const x of xs) {
      const y = k.floor(x, z);
      if (FLOOR - y < 0.6) continue;
      if (far) k.box(POST, 1.5, FLOOR - y + 1, 1.5, x, y - 1, z);
      else k.rod(POST, 0.78, 0.68, FLOOR - y + 0.6, x, y - 0.6, z, 7, false), k.rock(C.stoneDark, x, y - 0.5, z, 1.25, 0.8, 1.25, x + z, 6, 2, 0.2);
    }
    yield;
  }
  // The timbers that tie them, let through the posts and longer than they need to be.
  const low = k.floor(0, front);
  for (let y = FLOOR - 4.4; y > low + 1.4; y -= 4.8) {
    for (const z of far ? [14.8] : [14.8, 8]) if (k.floor(0, z) < y) k.box(TIE, halfX * 2 + 1.4, 0.75, 0.42, 0, y, z, 0, !far);
    if (!far)
      for (const x of xs) {
        // (Each runs back only as far as the hillside.)
        let back = 14.8;
        while (back > -4 && k.floor(x, back) < y) back -= 2;
        if (back < 13) k.box(TIE, 0.42, 0.75, 16.2 - back, x, y - 0.8, (16.2 + back) / 2);
      }
  }
  yield;
  // The stage, its edge pale against the dark under it, and the rail.
  k.box(C.plank, halfX * 2 + 1.6, 0.6, front + 6, 0, FLOOR - 0.1, front / 2 - 2.6, 0, true);
  k.box(TIE, halfX * 2 + 0.8, 0.8, front + 5, 0, FLOOR - 0.9, front / 2 - 2.6, 0, true);
  const rail = (y: number) => {
    for (const s of [1, -1]) k.rail(C.red, [s * halfX, y, 4], [s * halfX, y, front - 0.2], 0.26, 0.24);
    k.rail(C.red, [-halfX, y, front - 0.2], [halfX, y, front - 0.2], 0.26, 0.24);
  };
  rail(FLOOR + 1.55);
  if (!far) {
    rail(FLOOR + 1);
    for (const s of [1, -1]) for (let z = 5; z < front; z += 3.6) k.box(C.red, 0.28, 1.5, 0.28, s * halfX, FLOOR + 0.4, z);
    for (let x = -halfX; x <= halfX; x += 3.75) k.box(C.red, 0.28, 1.6, 0.28, x, FLOOR + 0.4, front - 0.2);
  }
  // At dusk the stage is lit: a lamp on a post at every other length of its rail.
  for (const x of far ? [-14, 0, 14] : [-14.4, -7.5, 0, 7.5, 14.4]) {
    k.box(POST, 0.22, 2.9, 0.22, x, FLOOR + 0.4, front - 0.8);
    k.rod(C.lamp, 0.46, 0.46, 1.15, x, FLOOR + 2.7, front - 0.8, far ? 4 : 7, true);
  }
  yield;
  // The hall: red posts, white between them, open to the front under a wide roof of bark, and light behind its screens.
  const [w, d, z] = [12.5, 7.5, -4];
  k.within(0, 0, z, 0, () => {
    k.footing(C.stone, w + 1, d + 0.5, FLOOR + 0.4, 0, 12);
    k.box(C.ivory, w * 2, 6, d * 2, 0, FLOOR + 0.4, 0);
    walls(k, w, d, (reach, out, side) => {
      if (side === 0) {
        patch(k, C.hollow, 0, FLOOR + 0.5, out + 0.04, reach * 1.9, 4.6);
        for (const u of [-0.62, 0, 0.62]) patch(k, C.lamp, u * reach, FLOOR + 1, out + 0.08, reach * 0.42, 3);
      }
      if (far) return;
      const n = Math.round(reach / 2);
      for (let i = 0; i <= n; i++) k.box(C.red, 0.5, 5.9, 0.5, (i / n - 0.5) * reach * 1.96, FLOOR + 0.4, out + 0.2);
      patch(k, C.redDeep, 0, FLOOR + 5.2, out + 0.1, reach * 2, 0.5);
    });
    k.hipGable({ w: w + 4.2, d: d + 4.2, y: FLOOR + 6.3, rise: 9, wallW: w, wallD: d, curl: 1.2, cols: far ? 2 : 12, thick: 0.6, hipped: 0.5 }, BARK, C.redDeep);
  });
}

// ---- The long fall.

const WET = paint(0x47484a);
const CRAG = paint(0x5d5b57);
const CRAG_PALE = paint(0x716e67);
/** Earth that is seldom driven on: darker than a road's. */
const WORN = paint(0x8a7656, 0.88);
/** Moss is painted as grass is: it goes brown in winter, and has no ink of its own, which was so many dark lines across the brow. */
const MOSS = paint(0x4c5d36, TURF);
const MOSS_DARK = paint(0x435434, TURF);
/** Metres from its foot to its brow, half the width of the river at its lip, and the pool's own height in the world. */
const HIGH = 37;
const LIP = 5.2;
const POOL = 9;

/**
 * The long fall: a headland of dark rock that stands out of the hillside, whose foot is hollow behind the water. Downhill
 * is +z. At both its ends the rock lies in the hill's own surface, so there is no edge where the one stops and the other
 * goes on. A worn track leads to it from the road, with a lantern at the end that is seen from the bridge.
 */
export function* longFall(k: Kit, far: boolean, site: Site): Generator<void> {
  const cols = far ? 12 : 34;
  const rows = far ? 3 : 6;
  const WIDE = 50;
  /** How far in the hill's own surface has this height, on a line up the slope. */
  const slopeAt = (x: number, y: number): number => {
    let z = 6;
    while (z > -64 && k.floor(x, z) < y) z -= 1.5;
    return z;
  };
  const grid: Point[][] = [];
  for (let i = 0; i <= cols; i++) {
    const u = (i / cols) * 2 - 1;
    const x = u * WIDE;
    const side = Math.abs(u);
    // (Up and down along the brow, and as deep in the hill as it has come out of it.)
    const brow = HIGH - 13 * side ** 2.4 + (side > 0.13 ? 3.6 * (chance(i, 3, 1) - 0.35) : -0.6);
    // Behind the water the rock hangs over: there its foot is a roof.
    const under = side < 0.3 ? 5.8 * (1 - (side / 0.3) ** 4) : 0;
    // (Every third or so stands out as a pillar, from the foot to the brow: that is how such rock breaks.)
    const crag = side < 0.12 || i === 0 || i === cols ? 0 : 4.6 * (chance(i, 7, 2) - 0.5);
    grid.push(
      Array.from({ length: rows + 1 }, (_, j): Point => {
        const v = j / rows;
        const foot = under > 0 ? under : k.floor(x, slopeAt(x, 1)) - 3;
        const y = foot + (brow - foot) * v;
        const hill = slopeAt(x, Math.max(1, y)) - 1.2;
        const front = -5.5 - 3 * v - 1.4 * (chance(i, j, 4) - 0.5) * (j && j < rows ? 2 : 0) + crag * (0.5 + v * 0.5);
        const t = Math.min(1, side ** 2.6 + (side > 0.93 ? 1 : 0));
        return [x + (j && j < rows ? 2 * (chance(i, j, 5) - 0.5) : 0), y, Math.max(hill, front + (hill - front) * t)];
      })
    );
    if (i % 5 === 4) yield;
  }
  for (let i = 0; i < cols; i++) {
    const wet = Math.abs(((i + 0.5) / cols) * 2 - 1) < 0.2;
    for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
      const own = chance(i * 3 + j, j * 5, 7);
      const column = chance(i, 31, 9);
      // Moss hangs down from the brow, in some of its clefts further than in others, and creeps up from the wet foot.
      const hangs = rows * (0.12 + 0.5 * Math.max(0, chance(i, 5, 6) - 0.45));
      const tone = j >= rows - hangs || (j === 0 && column > 0.5) ? (own > 0.5 ? MOSS : MOSS_DARK) : wet ? WET : column > 0.55 ? CRAG : CRAG_PALE;
      const shade = 0.8 + 0.2 * column + 0.08 * own;
      k.tri(a, b, c, tone, shade);
      k.tri(a, c, d, tone, shade * 0.94);
    }
    // Its top, back to where the hill is as high.
    const [a, b] = [grid[i][rows], grid[i + 1][rows]];
    const back = (p: Point): Point => {
      const z = Math.min(p[2] - 0.5, slopeAt(p[0], p[1] - 0.4) - 3);
      return [p[0], Math.max(p[1] - 0.2, k.floor(p[0], z) - 0.6), z];
    };
    k.quad(a, b, back(b), back(a), MOSS, 0.86 + 0.2 * chance(i, 5));
    // And the roof over the way behind the water, dark.
    if (!far && Math.abs(((i + 0.5) / cols) * 2 - 1) < 0.32) {
      const [p, q] = [grid[i][0], grid[i + 1][0]];
      k.plain(() => k.quad([p[0], p[1] - 1.4, p[2] - 9], [q[0], q[1] - 1.4, q[2] - 9], q, p, WET, 0.6 + 0.12 * chance(i, 12)));
    }
    if (i % 4 === 3) yield;
  }
  // What the car runs into: boxes along the rock's own face, and square ones behind them to where the hill is as high as its brow. All of it
  // has to be shut: what drives round an end of it, or comes down from above, would be under its top, on a slope it cannot
  // climb, with nothing but dark hillside to see. (Behind the water the face stands further back, so that one can drive in.)
  if (!far) {
    const face = (i: number): [number, number] => {
      const [low, high] = [grid[i][0], grid[i][1]];
      if (Math.abs(low[0]) < 0.3 * WIDE) return [low[0], -5.6];
      const t = Math.min(1, Math.max(0, (k.floor(low[0], low[2]) + 1 - low[1]) / (high[1] - low[1])));
      return [low[0] + (high[0] - low[0]) * t, low[2] + (high[2] - low[2]) * t];
    };
    for (let i = 2; i + 3 < cols; i += 3) {
      const [[ax, az], [bx, bz]] = [face(i), face(i + 3)];
      const turn = Math.atan2(az - bz, bx - ax);
      k.stopBox((ax + bx) / 2 - Math.sin(turn) * 3, (az + bz) / 2 - Math.cos(turn) * 3, Math.hypot(bx - ax, bz - az) / 2 + 0.1, 3, turn);
      const front = Math.min(az, bz) - 1;
      const deep = (front - slopeAt((ax + bx) / 2, grid[i + 1][rows][1] - 0.7)) / 2;
      if (deep > 0) k.stopBox((ax + bx) / 2, front - deep, (bx - ax) / 2 + 0.1, deep);
    }
  }

  // The river to the lip, then out and down in one long sheet, and a thin one beside it.
  k.quad([-LIP, HIGH - 1.1, -8], [LIP, HIGH - 1.1, -8], [LIP * 0.8, HIGH + 0.6, -50], [-LIP * 0.8, HIGH + 0.6, -50], C.water);
  const [drops, strips] = far ? [3, 2] : [9, 5];
  // (Wrapped round the lip, its two sides further back than its middle: the road that passes it sees it from beside, where a flat sheet is a line.)
  const fall = (u: number, v: number): Point => {
    const t = Math.sqrt(v);
    return [u * (LIP + 1.8 * v), HIGH - 1 - (HIGH + 4.4) * v, -7.6 + 14.5 * t - 5.5 * u * u * Math.min(1, 0.4 + v * 2) + (far ? 0 : 0.5 * Math.sin(u * 7 + v * 4))];
  };
  for (let j = 0; j < drops; j++) for (let i = 0; i < strips; i++) k.sheet(fall((i / strips) * 2 - 1, (j + 1) / drops), fall(((i + 1) / strips) * 2 - 1, (j + 1) / drops), fall(((i + 1) / strips) * 2 - 1, j / drops), fall((i / strips) * 2 - 1, j / drops), C.fall, 1);
  const thread = (x: number, wide: number, top: number, foot: number): void => {
    const n = far ? 1 : 4;
    const at = (v: number): Point => [x + 0.7 * Math.sin(v * 5), top + (foot - top) * v, -5.6 + 1.4 * Math.sqrt(v)];
    for (let j = 0; j < n; j++) {
      const [p, q] = [at(j / n), at((j + 1) / n)];
      k.sheet([q[0] - wide, q[1], q[2]], [q[0] + wide, q[1], q[2]], [p[0] + wide * 0.7, p[1], p[2]], [p[0] - wide * 0.7, p[1], p[2]], C.fall, 0.96);
    }
  };
  thread(9.6, 0.9, HIGH - 4, k.floor(9.6, -4.2) - 0.4);
  yield;
  // Pines along the brow, bent over the edge.
  for (const [x, high] of far ? [[-15, 12], [16, 11], [33, 12]] : [[-10, 9], [-17, 12], [-27, 10], [-38, 12], [11, 11], [19, 12], [30, 10], [41, 13]]) {
    const i = Math.round(((x / WIDE + 1) / 2) * cols);
    const edge = grid[i][rows];
    k.pineTree(x, edge[1] - 0.6, edge[2] - 4.5, high, x, far ? 2 : 5);
  }
  // The rope that is hung across the top of a fall that is prayed to.
  k.rope([-LIP - 2.6, HIGH + 0.8, -7.4], [LIP + 2.6, HIGH + 0.8, -7.4], 1.4, far ? 0.7 : 0.5, far ? 0 : 4);
  if (far) return;
  yield;

  // Where it lands: white water down the bank into the pool, spray that stands over it, and boulders.
  const water = POOL - site.y;
  const run = (u: number, v: number): Point => {
    const [x, z] = [u * (8 - 1.6 * v + 0.8 * Math.sin(v * 9 + u)), 5 + 11 * v];
    return [x, Math.max(water + 0.12, k.floor(x, z)) + 0.4 * (1 - u * u) - 0.05, z];
  };
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) k.quad(run(i / 2 - 1, (j + 1) / 5), run((i + 1) / 2 - 1, (j + 1) / 5), run((i + 1) / 2 - 1, j / 5), run(i / 2 - 1, j / 5), C.fall);
  // (Low and broad, or the foam is a heap of snow: one row where the sheet meets the ground, the rest out in the pool.)
  for (let i = 0; i < 9; i++) {
    const [x, z] = [(i / 4 - 1) * 7.4, 7.6 - 4.6 * (i / 4 - 1) ** 2];
    k.pad(C.fall, C.fall, x, k.floor(x, z) + 0.12, z, 1.15 + 0.4 * chance(i, 21), 0.75 + 0.5 * chance(i, 22), 7, i);
  }
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    const [x, z] = [Math.sin(a) * (4 + 5 * chance(i, 1)), 13.5 + Math.cos(a) * 4.5];
    k.pad(C.fall, C.fall, x, Math.max(water, k.floor(x, z)) + 0.1, z, 1.4 + 1.3 * chance(i, 4), 0.6 + 0.6 * chance(i, 6), 8, i);
  }
  for (const [x, z, r] of [[-12, 10, 2.8], [12.5, 11, 3], [-16, 13, 1.9], [15.5, 14, 1.8], [-9.6, 17, 1.5], [10.4, 17, 1.6], [-22, 9, 2.4], [21, 11, 2]]) k.rock(CRAG, x, k.floor(x, z) - 0.8, z, r, r * 1.1, r * 0.9, x + z, 6, 3, 0.35, MOSS), k.stopPost(x, z, r * 0.8);
  yield;
  yield* trackBehindTheWater(k, site);
}

/** The worn track to the fall: from the road beyond the bridge along the bank, in under the water and out at its other side. Everything here is in the world's own places. */
function* trackBehindTheWater(k: Kit, site: Site): Generator<void> {
  // (Off the road just beyond the end of the bridge's rail, and down.)
  const way: Array<[number, number]> = [[-1447.5, -782], [-1452.5, -778.2], [-1458, -773.6], [-1463, -769.2], [-1468, -765.4]];
  for (let x = -1474; x >= -1586; x -= 6) {
    // It keeps to one height, a little over the river; and rises to the road at its beginning.
    const y = 10.7 + Math.max(0, -1522 - x) * 0.03;
    let z = -738;
    while (z > -775 && k.ground(x, z) < y) z -= 0.5;
    // (Under the cliff it leaves the bank, and goes in behind the sheet: near enough to the rock for the car's camera to go behind it too.)
    const near = Math.max(0, Math.min(1, (31 - Math.abs(x - site.x)) / 17));
    way.push([x, z + (site.z - 2.2 - z) * near * near * (3 - 2 * near)]);
  }
  k.stand(0, 0, 0);
  /** A place so far to the left of the way at one of its points, on the ground: across the way there, so that its pieces meet. */
  const at = (i: number, off: number, up: number): Point => {
    const [[ax, az], [bx, bz]] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]];
    const long = Math.hypot(bx - ax, bz - az) || 1;
    const [x, z] = [way[i][0] + ((bz - az) / long) * off, way[i][1] - ((bx - ax) / long) * off];
    return [x, k.ground(x, z) + up, z];
  };
  for (let i = 0; i + 1 < way.length; i++) {
    // (Trodden earth between the grass, as wide as the car, thinning out at both its ends, and in it two ruts.)
    const wide = (n: number) => 1.55 * Math.min(1, 0.35 + n * 0.3, 0.35 + (way.length - 1 - n) * 0.3) + 0.25 * (chance(n, 41) - 0.5);
    k.plain(() => {
      k.quad(at(i, wide(i), 0.07), at(i, -wide(i), 0.07), at(i + 1, -wide(i + 1), 0.07), at(i + 1, wide(i + 1), 0.07), WORN, 0.96 + 0.08 * chance(i, 2));
      if (i > 0 && i + 2 < way.length) for (const off of [0.75, -0.75]) k.quad(at(i, off + 0.22, 0.09), at(i, off - 0.22, 0.09), at(i + 1, off - 0.22, 0.09), at(i + 1, off + 0.22, 0.09), WORN, 0.82);
    });
    if (i % 6 === 5) yield;
  }
  // The lanterns: one small where the track leaves the road, one tall under the cliff, and one behind the water itself.
  for (const [n, side, high] of [[1, -3.4, 1.9], [15, -3.4, 3], [20, -3.2, 2.2]] as const) {
    const [x, z] = way[Math.min(n, way.length - 1)];
    k.stoneLantern(x, k.ground(x, z + side) - 0.1, z + side, high);
  }
  yield;
}

// ---- The mile mounds of the west highway.

/** One of the two: a round mound of grass, steep enough that nobody drives over it, with stones round its foot. The old tree on its top is one of the woods' own (woodsPlan.ts): so it has their leaves, and turns and stands in snow as they do. */
export function mileMound(k: Kit, site: Site): void {
  const RINGS: Array<[number, number]> = [[5.4, -0.6], [4.7, 0.9], [3.5, 2.1], [2, 2.9], [0, MOUND + 0.1]];
  const n = 14;
  const at = (ring: number, i: number): Point => {
    const [r, y] = RINGS[ring];
    const a = (i / n) * Math.PI * 2;
    const own = 1 + 0.13 * (chance(i % n, ring, site.z) - 0.5);
    return [Math.sin(a) * r * own, y + (ring && r ? 0.3 * (chance(i % n, ring, site.z + 5) - 0.5) : 0), Math.cos(a) * r * own];
  };
  k.plain(() => {
    for (let ring = 0; ring + 1 < RINGS.length; ring++)
      for (let i = 0; i < n; i++) {
        const tone = 0.95 + 0.08 * chance(i, ring, 3);
        if (ring + 2 === RINGS.length) k.tri(at(ring, i), at(ring, i + 1), at(ring + 1, 0), GRASS, tone);
        else k.quad(at(ring, i), at(ring, i + 1), at(ring + 1, i + 1), at(ring + 1, i), ring ? GRASS : GRASS_LOW, tone);
      }
  });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    k.rock(C.stone, Math.sin(a) * 5.2, -0.4, Math.cos(a) * 5.2, 0.85 + 0.3 * chance(i, 2), 1 + 0.4 * chance(i, 5), 0.7, i, 5, 2, 0.25);
  }
  k.stopPost(0, 0, 5.4);
}
