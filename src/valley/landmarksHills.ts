import { C, chance, Kit, paint, type Point } from './landmarksKit';
import { LIFT, OPEN, paddiesIn, paddyPieces, PIECE, THICK, type PaddyBank } from './paddies';
import type { ValleyLand } from './valleyLand';

/**
 * What the hills are known by from far off: the flooded steps of the terraces. Where they lie is in paddies.ts.
 * Whatever is smaller is only there when the car is near, and stands in districts/hills.ts.
 */

// ---- The terraces.

/** Grass on a bank, a colour that is right in every season but winter, which lays its own over it. */
const GRASS = paint(0x9b9558);
const GRASS_LOW = paint(0x87814c);
/** Field stones, browner than a castle's. */
const STONES = [paint(0x8d8270, C.stone[3]), paint(0x7c7263, C.stone[3]), paint(0x968d7c, C.stone[3])];
/** Metres of bank in one piece: long enough that stones are drawn on it, short enough to go round a bend. */
const LENGTH = 5.4;
/** From a bank's own line: where its crown begins and ends, and where its foot stands. (The lower ground is on its right.) */
const [IN, OUT, FOOT] = [-0.42, 0.34, 0.6];

/** A line in even pieces, its two ends where they were. */
function even(line: PaddyBank['line']): Array<[number, number]> {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = far[far.length - 1];
  const count = Math.max(1, Math.round(long / LENGTH));
  let i = 0;
  return Array.from({ length: count + 1 }, (_, k) => {
    const at = (k / count) * long;
    while (i < far.length - 2 && far[i + 1] < at) i++;
    const t = (at - far[i]) / (far[i + 1] - far[i] || 1);
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t];
  });
}

/** One bank: a face of fitted stone with a path of grass on it, or the grassy bank that goes round all of them. */
function bank(k: Kit, { line, crown, outer }: PaddyBank): void {
  const at = even(line);
  const n = at.length;
  if (Math.hypot(at[0][0] - at[n - 1][0], at[0][1] - at[n - 1][1]) < 0.4 && n < 3) return;
  const round = Math.hypot(at[0][0] - at[n - 1][0], at[0][1] - at[n - 1][1]) < 0.05;
  /** To the right of the line at each of its points, square to it. */
  const side = at.map((_, i) => {
    const [a, b] = [at[i ? i - 1 : round ? n - 2 : 0], at[i < n - 1 ? i + 1 : round ? 1 : n - 1]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
  });
  const place = (i: number, off: number, y: number): Point => [at[i][0] + side[i][0] * off, y, at[i][1] + side[i][1] * off];
  const wide = outer ? 1.5 : FOOT;
  const foot = at.map((_, i) => (outer ? Math.min(crown - 0.25, k.ground(at[i][0] + side[i][0] * wide, at[i][1] + side[i][1] * wide)) - 0.12 : crown - LIFT - 0.32));
  for (let i = 0; i + 1 < n; i++) {
    const [ax, az] = at[i];
    const shade = 0.86 + 0.26 * chance(ax, az, 3);
    const face = () => k.quad(place(i, wide, foot[i]), place(i + 1, wide, foot[i + 1]), place(i + 1, OUT, crown), place(i, OUT, crown), outer ? GRASS_LOW : STONES[Math.floor(3 * chance(ax, az, 5))], shade);
    if (outer) k.plain(face);
    else face();
    k.plain(() => {
      k.quad(place(i, OUT, crown), place(i + 1, OUT, crown), place(i + 1, IN, crown), place(i, IN, crown), GRASS, 0.92 + 0.16 * chance(ax, az, 4));
      k.quad(place(i + 1, IN, crown - 0.22), place(i, IN, crown - 0.22), place(i, IN, crown), place(i + 1, IN, crown), GRASS_LOW, 0.8);
    });
    if (!outer) continue;
    const [bx, bz] = at[i + 1];
    k.stopBox((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2 + 0.1, 0.5, Math.atan2(-(bz - az), bx - ax));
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
