import type { ValleyLand } from './valleyLand';

/**
 * THE FLOODED FIELDS of the terraces: where they lie and how they are cut. No three.js here, only places, for the woods
 * have to ask too (no row of rice may grow through the water). They are built in landmarksHills.ts.
 *
 * Nothing is laid out by hand but the ground they may take (GROUNDS). The land there falls from the mountains to the
 * dike road in great steps with nearly level treads. It is cut along its own contours, one every LIFT metres of height:
 * between two contours lies one level of still water, as high as the upper contour, and along the lower one stands the
 * bank that holds it. So a steep place has bank above bank, a level one a wide sheet with low ridges across it, and every
 * bank is about as high as its neighbour, which is what makes a hillside of rice read as steps from half a kilometre.
 *
 * The outermost bank goes round the whole of it and stops a car: 8 metres and more from every road, so that a slide that
 * went wide ends in the grass before it ends in the stones. Within it nothing has to.
 */

/** Metres from one level of water to the next. The treads of the land are four of these apart (`terraced` in shape.ts). */
export const LIFT = 2.6 / 4;
/** Where the contours are, over whole LIFTs: a hand over the treads, so that the water on them is shallow, its bank low, and the driver sees over it. */
const FROM = 0.17;
/** The least there is between the outermost bank and the edge of a road; and of a short cut, which is only a track. */
const OFF_A_ROAD = 8.6;
const OFF_A_TRACK = 4.6;
/** Metres along each side of a square the land is cut by: the land's own. */
const CELL = 5;
/** One piece of the fields is built at a time: a square of this many cells. */
const CELLS = 23;
export const PIECE = CELL * CELLS;

type Corner = readonly [x: number, z: number];
/** The ground the fields may take: clear of the farms, which stand along the roads. */
const GROUNDS: Corner[][] = [
  // Below the terrace sweep, down to the dike road.
  [[-1669, -198], [-1522, -198], [-1522, -216], [-1412, -216], [-1412, -78], [-1432, -78], [-1432, 46], [-1622, 46], [-1650, 24], [-1650, -72], [-1669, -76]],
  // Above it, toward the hamlet.
  [[-1641, -446], [-1462, -446], [-1462, -262], [-1641, -262]],
  // Within the square that the dike road goes round, on both sides of the track.
  [[-1392, -218], [-1308, -218], [-1308, -62], [-1346, -62], [-1376, -98], [-1392, -98]],
];
/** What stands on that ground and keeps a little of it dry: x, z and how far. */
const DRY: Array<readonly [x: number, z: number, radius: number]> = [[-1545, -130, 13]];

/** How far a place is within a piece of ground: less than 0 outside it. */
function inside(ground: Corner[], x: number, z: number): number {
  let [is, least] = [false, Infinity];
  for (let i = 0, j = ground.length - 1; i < ground.length; j = i++) {
    const [[ax, az], [bx, bz]] = [ground[j], ground[i]];
    if (az > z !== bz > z && x < ((ax - bx) * (z - bz)) / (az - bz) + bx) is = !is;
    const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    least = Math.min(least, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return is ? least : -least;
}
const BOXES = GROUNDS.map((ground) => [Math.min(...ground.map((c) => c[0])), Math.min(...ground.map((c) => c[1])), Math.max(...ground.map((c) => c[0])), Math.max(...ground.map((c) => c[1]))]);

/** How far within the fields a place is, metres: less than 0 outside them, and -9 is far outside. */
export function paddied(land: ValleyLand, x: number, z: number): number {
  let most = -9;
  // (Asked for every tree there is: so nothing is made for the asking.)
  for (let k = 0; k < BOXES.length; k++) {
    const box = BOXES[k];
    if (x > box[0] - 9 && x < box[2] + 9 && z > box[1] - 9 && z < box[3] + 9) most = Math.max(most, inside(GROUNDS[k], x, z));
  }
  if (most <= -9) return -9;
  for (const [cx, cz, radius] of DRY) most = Math.min(most, Math.hypot(cx - x, cz - z) - radius);
  const road = land.roadAt(x, z, 40, (each) => each.kind !== 'cut');
  if (road) most = Math.min(most, road.far - road.road.width / 2 - OFF_A_ROAD);
  const track = land.roadAt(x, z, 20, (each) => each.kind === 'cut');
  if (track) most = Math.min(most, track.far - track.road.width / 2 - OFF_A_TRACK);
  return Math.max(-9, most);
}

/** What stands in a field: nothing but water, young rice in it, or rice so thick that no water is seen. */
export const [OPEN, YOUNG, THICK] = [0, 1, 2];

export interface PaddyWater {
  /** Corners, anticlockwise from above. */
  at: Array<readonly [x: number, z: number]>;
  y: number;
  crop: number;
}
export interface PaddyBank {
  /** From place to place along it, the lower ground on its right. */
  line: Array<readonly [x: number, z: number]>;
  /** The height of its crown, a little over the water that it holds: at each place of the line. */
  crowns: number[];
  /** The outermost, which stops a car; the others are only seen. */
  outer: boolean;
  /** Where one that is not the outermost runs out into that: which way the outermost goes there, at its first place and at its last. */
  ends?: [Along | null, Along | null];
}
/** A direction over the ground, one metre long. */
export type Along = readonly [dx: number, dz: number];
export interface Paddies {
  water: PaddyWater[];
  banks: PaddyBank[];
  /** Low ridges across a level field, straight: from, to, and the water's height. */
  ridges: Array<readonly [ax: number, az: number, bx: number, bz: number, y: number]>;
}

const levelOf = (n: number) => n * LIFT + FROM;
const bandAt = (h: number) => Math.floor((h - FROM) / LIFT);
/** The water lies a little over the ground at its upper edge, and a bank's crown so much over the water. */
export const OVER = 0.05;
const surface = (band: number) => levelOf(band + 1) + OVER;
/** A bank's crown over its water, and over how many metres the outermost goes down from one level to the next. */
const CROWN = 0.13;
const SLOPE = 2;

const dice = (a: number, b: number, k: number): number => {
  let h = (Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(k + 7, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Which field a cell belongs to, and what stands in that: fields lie in rows, 25 to 35 m long, no row in line with the next. */
function fieldOf(i: number, j: number, band: number): number {
  const row = Math.floor(j / 6);
  return Math.floor((i + Math.floor(5 * dice(row, band, 1))) / (5 + Math.floor(3 * dice(row, band, 2)))) * 4096 + row * 8 + (((band % 8) + 8) % 8);
}
const NONE = -(2 ** 31);
const cropOf = (field: number): number => {
  const t = dice(field, 3, 5);
  return t < 0.52 ? OPEN : t < 0.76 ? YOUNG : THICK;
};

/** The squares there is something in: their corners, the same ones every time. */
export function paddyPieces(): Array<readonly [x: number, z: number]> {
  const out: Array<readonly [number, number]> = [];
  for (const [x0, z0, x1, z1] of BOXES) for (let i = Math.floor(x0 / PIECE); i <= Math.floor(x1 / PIECE); i++) for (let j = Math.floor(z0 / PIECE); j <= Math.floor(z1 / PIECE); j++) if (!out.some(([x, z]) => x === i * PIECE && z === j * PIECE)) out.push([i * PIECE, j * PIECE]);
  return out;
}

interface Spot {
  x: number;
  z: number;
  h: number;
  m: number;
}
const between = (a: Spot, b: Spot, t: number): Spot => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, h: a.h + (b.h - a.h) * t, m: a.m + (b.m - a.m) * t });
/** The part of a flat piece of ground where something is 0 or more. */
function clip(those: Spot[], of: (spot: Spot) => number): Spot[] {
  const out: Spot[] = [];
  for (let i = 0; i < those.length; i++) {
    const [a, b] = [those[i], those[(i + 1) % those.length]];
    const [u, v] = [of(a), of(b)];
    if (u >= 0) out.push(a);
    if (u >= 0 !== v >= 0) out.push(u >= 0 ? between(a, b, u / (u - v)) : between(b, a, v / (v - u)));
  }
  return out;
}

/** Everything in one square, a row of cells at a time. */
export function* paddiesIn(land: ValleyLand, x0: number, z0: number): Generator<void, Paddies> {
  const n = CELLS;
  const spots: Spot[] = [];
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const [x, z] = [x0 + i * CELL, z0 + j * CELL];
      spots.push({ x, z, h: land.height(x, z), m: paddied(land, x, z) });
    }
    if (j % 6 === 5) yield;
  }
  const out: Paddies = { water: [], banks: [], ridges: [] };
  if (!spots.some((spot) => spot.m > 0)) return out;
  /** Pieces of bank before they are joined: by the band whose water they hold, and whether they are the outermost. */
  const pieces = new Map<string, Array<[Spot, Spot, number]>>();
  const piece = (band: number, outer: boolean, a: Spot, b: Spot, lowX: number, lowZ: number) => {
    if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-3) return;
    // (The outermost is one from end to end, whatever level it holds: it goes down with the hill and has no gaps.)
    const key = outer ? 'outer' : `${band}`;
    // (The lower ground on the right of whoever goes from the first to the second.)
    const right = (b.x - a.x) * lowZ - (b.z - a.z) * lowX > 0;
    (pieces.get(key) ?? pieces.set(key, []).get(key)!).push(right ? [a, b, band] : [b, a, band]);
  };
  /** The cells that lie wholly in one level of water: which field each is of, or NONE. */
  const whole = new Int32Array(n * n).fill(NONE);
  const bands = new Int16Array(n * n);
  const [gi, gj] = [Math.round(x0 / CELL), Math.round(z0 / CELL)];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i;
      const four = [spots[k], spots[k + 1], spots[k + n + 1], spots[k + n + 2]];
      if (four.every((spot) => spot.m <= 0)) continue;
      const [low, high] = [bandAt(Math.min(...four.map((s) => s.h))), bandAt(Math.max(...four.map((s) => s.h)))];
      if (low === high && four.every((spot) => spot.m > 0)) {
        whole[j * n + i] = fieldOf(gi + i, gj + j, low);
        bands[j * n + i] = low;
        continue;
      }
      // (The same two triangles as the land's own: split from the corner at +x to the one at +z.)
      for (const three of [[four[0], four[2], four[1]], [four[3], four[1], four[2]]]) {
        const [a, b, c] = three;
        const across = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
        const slope = (of: (s: Spot) => number) => [((of(b) - of(a)) * (c.z - a.z) - (of(c) - of(a)) * (b.z - a.z)) / across, ((of(c) - of(a)) * (b.x - a.x) - (of(b) - of(a)) * (c.x - a.x)) / across];
        const [hx, hz] = slope((s) => s.h);
        const [mx, mz] = slope((s) => s.m);
        for (let band = bandAt(Math.min(a.h, b.h, c.h)); band <= bandAt(Math.max(a.h, b.h, c.h)); band++) {
          const [foot, head] = [levelOf(band), levelOf(band + 1)];
          const left = clip(clip(clip(three, (s) => s.h - foot), (s) => head - s.h), (s) => s.m);
          if (left.length < 3) continue;
          out.water.push({ at: left.map((s) => [s.x, s.z] as const), y: surface(band), crop: cropOf(fieldOf(gi + i, gj + j, band)) });
          for (let e = 0; e < left.length; e++) {
            const [p, q] = [left[e], left[(e + 1) % left.length]];
            if (Math.abs(p.m) < 1e-4 && Math.abs(q.m) < 1e-4) piece(band, true, p, q, -mx, -mz);
            else if (Math.abs(p.h - foot) < 1e-4 && Math.abs(q.h - foot) < 1e-4) piece(band, false, p, q, -hx, -hz);
          }
        }
      }
    }
    yield;
  }
  // The whole cells, joined to as large sheets as lie in one field, and a ridge wherever two fields of one level meet.
  const done = new Uint8Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const at = j * n + i;
      if (whole[at] === NONE || done[at]) continue;
      let [wide, deep] = [1, 1];
      while (i + wide < n && whole[at + wide] === whole[at] && !done[at + wide]) wide++;
      for (let more = true; more && j + deep < n; ) {
        for (let k = 0; k < wide; k++) if (whole[at + deep * n + k] !== whole[at] || done[at + deep * n + k]) more = false;
        if (more) deep++;
      }
      for (let b = 0; b < deep; b++) for (let a = 0; a < wide; a++) done[at + b * n + a] = 1;
      const [xa, za, xb, zb] = [x0 + i * CELL, z0 + j * CELL, x0 + (i + wide) * CELL, z0 + (j + deep) * CELL];
      out.water.push({ at: [[xa, zb], [xb, zb], [xb, za], [xa, za]], y: surface(bands[at]), crop: cropOf(whole[at]) });
    }
  yield;
  for (const across of [true, false])
    for (let row = 0; row + 1 < n; row++) {
      let from = -1;
      for (let k = 0; k <= n; k++) {
        const [p, q] = across ? [row * n + k, (row + 1) * n + k] : [k * n + row, k * n + row + 1];
        const is = k < n && whole[p] !== NONE && whole[q] !== NONE && whole[p] !== whole[q] && bands[p] === bands[q];
        if (is && from < 0) from = k;
        if (is || from < 0) continue;
        const y = surface(bands[across ? row * n + from : from * n + row]);
        const [far, a, b] = [(row + 1) * CELL, from * CELL, k * CELL];
        out.ridges.push(across ? [x0 + a, z0 + far, x0 + b, z0 + far, y] : [x0 + far, z0 + a, x0 + far, z0 + b, y]);
        from = -1;
      }
    }
  yield;
  // The pieces of bank, joined end to end.
  const name = (s: Spot) => `${Math.round(s.x * 50)} ${Math.round(s.z * 50)}`;
  /** Which way the outermost bank goes on from each of its places. */
  const ways = new Map<string, Along>();
  for (const [a, b] of pieces.get('outer') ?? []) {
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const way: Along = [(b.x - a.x) / long, (b.z - a.z) / long];
    ways.set(name(a), way);
    if (!ways.has(name(b))) ways.set(name(b), way);
  }
  for (const [key, those] of pieces) {
    const outer = key === 'outer';
    const from = new Map<string, number>();
    const into = new Set<string>();
    those.forEach(([a, b], k) => (from.set(name(a), k), into.add(name(b))));
    const used = new Uint8Array(those.length);
    // (First what begins somewhere, then what goes round and has no beginning.)
    for (const open of [true, false])
      for (let k = 0; k < those.length; k++) {
        if (used[k] || (open && into.has(name(those[k][0])))) continue;
        const line: Array<readonly [number, number]> = [[those[k][0].x, those[k][0].z]];
        const crowns: number[] = [];
        let last = those[k][1];
        for (let on: number | undefined = k; on !== undefined && !used[on]; on = from.get(name(last))) {
          const [a, b, band] = those[on];
          used[on] = 1;
          last = b;
          const crown = surface(band) + CROWN;
          const was = crowns[crowns.length - 1];
          if (was === undefined) crowns.push(crown);
          else if (Math.abs(was - crown) > 0.01) {
            // Where the level changes it goes down in a short slope, on the lower side of the place: what lies above is held to the very end.
            const long = Math.hypot(b.x - a.x, b.z - a.z);
            if (was > crown) {
              const t = Math.min(0.5, SLOPE / long);
              line.push([a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]);
              crowns.push(crown);
            } else {
              const [px, pz] = line[line.length - 2];
              const t = Math.min(0.5, SLOPE / (Math.hypot(a.x - px, a.z - pz) || 1));
              line.splice(line.length - 1, 0, [a.x + (px - a.x) * t, a.z + (pz - a.z) * t]);
              crowns[crowns.length - 1] = was;
              crowns.push(crown);
            }
          }
          line.push([b.x, b.z]);
          crowns.push(crown);
        }
        out.banks.push({ line, crowns, outer, ends: outer ? undefined : [ways.get(name(those[k][0])) ?? null, ways.get(name(last)) ?? null] });
      }
    yield;
  }
  return out;
}
