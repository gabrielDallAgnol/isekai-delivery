import { C, chance, Kit, paint, TILES, type Paint, type Point } from './landmarksKit';
import { mast } from './landmarksBridges';
import type { Site } from './landmarksSites';
import { foamRound } from './waterFoam';
import type { ValleyLand } from './valleyLand';

/**
 * The harbour's landmarks: the light at the end of Anchor Street, the traders at their moorings, the edge of the great quay,
 * and the lanterns over the canal. What stands about on the quay and in the streets is in districts/harbour.ts.
 *
 * They are what a driver sees between two rows of storehouses, or over their roofs: so what matters of a ship is her mast and
 * the colour of her sail, and of the light its dark outline.
 */

const SEA = -8;

/** The sails' dyes, always beside undyed cloth. (Never red: red and white cloth means a short cut.) */
const INDIGO = paint(0x2f4f8f);
const PERSIMMON = paint(0xc8792f);
const MOSS = paint(0x5f7f3a);
const TAN = paint(0xa5703f);
/** Fire, which is a lamp in the evening like any other. */
const FLAME = paint(0xf0a63c, 0);
const ROOF = { top: paint(0x4f5764, TILES), edge: C.timberDark, under: C.timberDark };

// ---- The light.

/** The harbour light: 18 m of dark timber on a foot of stone, boarded to its gallery, and over that a fire in an iron basket under a tiled roof. */
export function harbourLight(k: Kit, far: boolean): void {
  if (far) k.taper(C.stone, 6.4, 6.4, 5.4, 5.4, 3, 0, -1.6, 0);
  else k.stones(3.2, 3.2, 2.7, 2.7, -1.6, 3, 4, 3);
  // Its body leans in as it climbs, in three lengths of boards with a band between them.
  const wide = (y: number) => 4.4 - 0.17 * y;
  const bands = [1.4, 5, 8.6, 12];
  for (let i = 0; i + 1 < bands.length; i++) {
    const [a, b] = [bands[i], bands[i + 1]];
    k.taper(C.tarred, wide(a), wide(a), wide(b), wide(b), b - a, 0, a, 0, 0, false, i % 2 ? 1 : 1.18);
    if (!far) k.box(C.timber, wide(b) + 0.34, 0.26, wide(b) + 0.34, 0, b - 0.26, 0, 0, true);
  }
  if (!far) {
    // Its corners, a door to the street's side, and a small window in each length with a light in it.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.beam(C.timber, [(sx * wide(1.4)) / 2, 1.4, (sz * wide(1.4)) / 2], [(sx * wide(12)) / 2, 12, (sz * wide(12)) / 2], 0.3, 0.3, false);
    for (const s of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
      k.within(0, 0, 0, s, () => {
        const at = (y: number) => wide(y) / 2 + 0.06;
        for (const y of s === 0 ? [6.4, 9.7] : [3, 6.4, 9.7]) {
          k.quad([-0.42, y, at(y)], [0.42, y, at(y)], [0.42, y + 0.95, at(y + 0.95)], [-0.42, y + 0.95, at(y + 0.95)], C.lamp);
          k.box(C.timberPale, 1.1, 0.12, 0.16, 0, y - 0.12, at(y));
        }
        if (s === 0) k.box(C.timberPale, 1.3, 2.3, 0.12, 0, 1.4, at(1.4) + 0.02);
      });
  }
  // The gallery.
  k.box(C.timberPale, 4.6, 0.24, 4.6, 0, 12, 0, 0, true);
  if (!far)
    for (const [ax, az, bx, bz] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) {
      k.rail(C.timber, [ax * 2.15, 13.05, az * 2.15], [bx * 2.15, 13.05, bz * 2.15], 0.12, 0.12);
      k.box(C.timber, 0.16, 1.2, 0.16, ax * 2.15, 12.2, az * 2.15);
      // (Struts under it, which give it its outline.)
      k.beam(C.timber, [ax * 1.2, 10.6, az * 1.2], [ax * 2.1, 12, az * 2.1], 0.18, 0.18, false);
    }
  // Its fire, seen between four posts.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(C.timberDark, 0.24, 2.9, 0.24, sx * 1.25, 12.2, sz * 1.25);
  k.taper(C.iron, 0.7, 0.7, 1.5, 1.5, 0.75, 0, 12.6, 0, 0, true);
  k.taper(FLAME, 1.25, 1.25, 0.9, 0.9, 0.8, 0, 13.35, 0);
  k.taper(FLAME, 0.9, 0.9, 0.12, 0.12, 0.95, 0, 14.15, 0, 0.6);
  k.hip({ w: 2.5, d: 2.5, y: 15.1, w1: 0.05, d1: 0.05, y1: 17.4, curl: 0.35, cols: far ? 2 : 4, rows: far ? 1 : 2, thick: 0.24, wallW: 1.3, wallD: 1.3 }, ROOF);
  k.rod(C.bronze, 0.14, 0.05, 1, 0, 17.3, 0, 5, false);
  k.stopBox(0, 0, 3, 3, 0, true);
}

// ---- The ships.

/** Each trader's dye, and how far her sail is let down: 1 is all of it. */
const CREWS: Array<[dye: Paint, down: number]> = [[INDIGO, 0.62], [PERSIMMON, 0.45], [MOSS, 0.6], [INDIGO, 0.4], [TAN, 0.66], [PERSIMMON, 0.55]];

/**
 * A trader of the coast at her moorings: a deep hull that climbs to both ends, a house and a lantern on her stern, and one
 * mast of 20 m with her sail half taken in. The quay hides all of her but what is over 9 m from the water, so that is where
 * her colour is: a sail in lengths of a dye and of undyed cloth. Her bow is toward +z.
 */
export function harbourShip(k: Kit, site: Site): void {
  // (By where she lies, so that no two neighbours have the same.)
  const [dye, down] = CREWS[Math.round(-site.z / 60) % CREWS.length];
  k.stand(k.world(0, 0)[0], SEA, k.world(0, 0)[1], k.facing);
  // [along, half her width at the rail, the rail's height, half her width at the water]
  const ribs = [[-11, 2.5, 5.9, 1.4], [-7, 3.3, 4, 2.4], [0, 3.6, 3.1, 2.8], [6, 2.9, 3.7, 1.7], [10, 1, 5.4, 0.35], [11.5, 0.1, 6.5, 0.1]];
  for (let i = 0; i + 1 < ribs.length; i++) {
    const [[z0, w0, y0, b0], [z1, w1, y1, b1]] = [ribs[i], ribs[i + 1]];
    for (const s of [1, -1]) {
      const [a, b, c, d]: Point[] = [[s * b0, -0.8, z0], [s * b1, -0.8, z1], [s * w1, y1, z1], [s * w0, y0, z0]];
      const [e, f]: Point[] = [[s * w1, y1 - 0.8, z1], [s * w0, y0 - 0.8, z0]];
      // (Her planks, and a paler strake under the rail, seen from inside as well.)
      if (s > 0) k.quad(b, a, f, e, C.timber);
      else k.quad(a, b, e, f, C.timber);
      k.sheet(f, e, c, d, C.timberPale);
    }
    k.quad([-w0, y0 - 0.8, z0], [w0, y0 - 0.8, z0], [w1, y1 - 0.8, z1], [-w1, y1 - 0.8, z1], C.plank);
  }
  k.quad([-1.4, -0.8, -11], [1.4, -0.8, -11], [2.5, 5.9, -11], [-2.5, 5.9, -11], C.timber, 0.9);
  k.quad([2.5, 5.9, -11], [1.4, -0.8, -11], [-1.4, -0.8, -11], [-2.5, 5.9, -11], C.timber, 0.9);
  // The house on her stern with the lantern behind it, and what she carries.
  k.box(C.ivoryDim, 4.2, 2.1, 4, 0, 3.1, -7.2);
  k.gable({ w: 2.5, d: 2.7, y: 5.2, rise: 1.1, cols: 2, rows: 1, thick: 0.18 }, { top: C.barkLaid, edge: C.timberDark, under: C.timberDark }, C.timber);
  k.box(C.timberDark, 0.16, 3.6, 0.16, 0, 5.4, -10.6);
  k.paperLantern(0, 9.1, -10.6, 0.42, 1.2, 8);
  for (const [x, z] of [[-1.1, 3], [1, 3.6], [0, 5.1]]) k.box(C.rope, 1.8, 1.5, 1.4, x, 2.5, z, x);
  // Mast and yard. The sail hangs in seven lengths; its lower half is gathered into a thick fold.
  k.rod(C.timberPale, 0.38, 0.2, 19.4, 0, 1.6, -1, 6, true);
  const [half, yard] = [5.6, 18.2];
  k.beam(C.timberPale, [-half - 0.5, yard, -0.4], [half + 0.5, yard, -0.4], 0.32, 0.32);
  const n = 7;
  const foot = yard - 9.5 * down;
  const across = (i: number, up: number): Point => {
    const out = (i / n) * 2 - 1;
    return [out * half, mix(foot, yard - 0.1, up) + 0.5 * (1 - up) * Math.abs(Math.sin(i * 1.7)), -0.1 + 1.5 * Math.sin((1 - up) * 2.3) * (1 - 0.4 * out * out)];
  };
  for (let i = 0; i < n; i++) {
    const tone = i % 2 ? dye : C.ivory;
    for (const up of [0, 0.5]) k.sheet(across(i, up), across(i + 1, up), across(i + 1, up + 0.5), across(i, up + 0.5), tone, up ? 1 : 0.94);
    // (The fold.)
    const [p, q] = [across(i, 0), across(i + 1, 0)];
    k.beam(tone, [p[0], p[1], p[2]], [q[0], q[1], q[2]], 0.75, 0.62, i === 0 || i === n - 1, 0.9);
  }
  // A lantern at each end of the yard: at dusk that is all there is of her from the street.
  for (const s of [-1, 1]) k.paperLantern(s * (half + 0.2), yard - 1.5, -0.4, 0.36, 1.05, 7);
  for (const z of [-10.6, 10.4]) k.beam(C.rope, [0, 20.6, -1], [0, 6, z], 0.09, 0.09, false);
  for (const s of [-1, 1]) k.beam(C.rope, [0, 19.6, -1], [s * 3.4, 3.4, -4.4], 0.07, 0.07, false);
  if (k.tells) k.undo.push(foamRound(...k.world(0, 0), 3.4));
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// ---- The quay.

/** The open quay, where it is paved to the street: from z to z, and how far to either side of the long bridge's middle it is left as it lies. */
const PAVED = { from: -1044, to: -856, bridge: -975, clear: 8.5 };
/** Where the paving begins: a hand off Quay Street's edge. */
const STREET = 957.6;
/** Its slabs, trodden and salted. */
const SLAB = paint(0x877e70);
const WORN = paint(0xa39880);

/** Where the quay's ground ends at this z: x of the last of it before it falls to the sea. */
function brink(land: ValleyLand, z: number): number {
  let x = 966;
  while (x < 1000 && land.height(x + 0.5, z) > -1.55) x += 0.5;
  return x;
}

/**
 * A length of the great quay's edge: a wall of fitted stone down into the water, a walk of slabs along its top with a kerb on
 * its brink, posts to moor at, lanterns, and one flight of steps down to the boats. Between the two storehouse rows the
 * whole ground is laid with slabs, a missing one here and there.
 */
export function* quayEdge(k: Kit, site: Site, land: ValleyLand): Generator<void> {
  k.stand(0, 0, 0);
  const [from, to] = [site.z - site.halfD, site.z + site.halfD];
  const EACH = 2.5;
  const n = Math.round((to - from) / EACH);
  const zAt = (i: number) => from + ((to - from) * i) / n;
  const xs = Array.from({ length: n + 1 }, (_, i) => brink(land, zAt(i)) + 0.7);
  const TOP = -0.9;
  // (The land falls to the sea over five metres and not in one: so the wall stands out beyond that, with a lower landing on it
  // where the boats are unloaded.)
  const LANDING = -2.5;
  const OUT = 4.9;
  const rows = [-10.5, -7.6, -5.8, -4.1, LANDING];
  const stairs = Math.round(n * 0.3);
  const face = (xa: number, xb: number, za: number, zb: number, y0: number, y1: number, tone: Paint, shade: number) => {
    // (It leans in as it climbs.)
    const lean = (y: number) => (LANDING - y) * 0.08;
    k.quad([xb + lean(y0), y0, zb], [xa + lean(y0), y0, za], [xa + lean(y1), y1, za], [xb + lean(y1), y1, zb], tone, shade);
  };
  for (let i = 0; i < n; i++) {
    const [za, zb, xa, xb] = [zAt(i), zAt(i + 1), xs[i], xs[i + 1]];
    // (Each stone is its own grey.)
    for (let j = 0; j + 1 < rows.length; j++) face(xa + OUT, xb + OUT, za, zb, rows[j], rows[j + 1], rows[j] < -7.7 ? C.stoneDark : C.stone, 0.8 + 0.32 * chance(i, j, site.z));
    k.quad([xa, LANDING, za], [xb, LANDING, zb], [xb + OUT, LANDING, zb], [xa + OUT, LANDING, za], C.stonePale, 0.8 + 0.2 * chance(i, 9, site.z));
    k.quad([xb, LANDING, zb], [xa, LANDING, za], [xa, TOP, za], [xb, TOP, zb], C.stone, 0.8 + 0.3 * chance(i, 8, site.z));
    // The kerb, two hands high, and the walk behind it.
    const open = i > stairs && i <= stairs + 3;
    if (!open) k.rail(i % 2 ? C.stonePale : C.stone, [xa - 0.4, TOP - 0.1, za], [xb - 0.4, TOP - 0.1, zb], 0.8, 0.52, 0.94 + 0.12 * chance(i, 3));
    for (const [off, wide] of [[0.75, 1.7], [2.5, 1.7]]) {
      const [p, q]: [number, number] = [off, off + wide - 0.06];
      const y = (x: number, z: number) => Math.max(TOP - 0.05, land.height(x, z) + 0.06);
      k.quad([xb - q, y(xb - q, zb), zb], [xb - p, y(xb - p, zb), zb], [xa - p, y(xa - p, za), za], [xa - q, y(xa - q, za), za], C.stonePale, 0.86 + 0.24 * chance(i, off, site.z));
    }
    if (i % 12 === 11) yield;
  }
  // What the car runs into: the kerb, and a rail across the head of the steps.
  for (let i = 0; i < n; i += 4) {
    const j = Math.min(n, i + 4);
    const [dx, dz] = [xs[j] - xs[i], zAt(j) - zAt(i)];
    k.stopBox((xs[i] + xs[j]) / 2 - 0.4, (zAt(i) + zAt(j)) / 2, 0.42, Math.hypot(dx, dz) / 2, Math.atan2(dx, dz));
  }
  // Steps down to the boats, as wide as three stones, and a skiff's rope at their foot.
  const [s0, s1] = [zAt(stairs + 1), zAt(stairs + 4)];
  const sx = Math.max(xs[stairs + 1], xs[stairs + 4]);
  for (let j = 0; j < 4; j++) k.box(j % 2 ? C.stone : C.stonePale, 0.62, 1.6, s1 - s0, sx + 0.3 + j * 0.6, TOP - 1.95 - j * 0.32, (s0 + s1) / 2, 0, false, 0.95 + 0.1 * chance(j, 2));
  for (let j = 0; j < 7; j++) k.box(j % 2 ? C.stone : C.stonePale, 0.72, 1.6, s1 - s0, sx + OUT + 0.3 + j * 0.7, LANDING - 2.1 - j * 0.76, (s0 + s1) / 2, 0, false, 0.95 + 0.1 * chance(j, 6));
  k.rail(C.timber, [sx - 0.5, TOP + 0.75, s0], [sx - 0.5, TOP + 0.75, s1], 0.12, 0.12);
  for (const z of [s0, (s0 + s1) / 2, s1]) k.box(C.timber, 0.18, 0.95, 0.18, sx - 0.5, TOP, z);
  yield;
  // Posts to moor at every twelve metres, and between them, now and then, a lantern on a mast.
  for (let i = 2, m = 0; i < n; i += 5, m++) {
    const [x, z] = [xs[i] - 1.7, zAt(i)];
    if (Math.abs(i - stairs - 2) < 3) continue;
    const y = land.height(x, z);
    if (m % 3 === 1) {
      mast(k, x, Math.max(y, TOP) - 0.1, z, 4.6);
      k.stopPost(x, z, 0.2);
      continue;
    }
    k.rod(C.timberDark, 0.3, 0.26, 1.5, x, y - 0.3, z, 7, true, 0, 0);
    k.rod(C.rope, 0.36, 0.36, 0.3, x, y + 0.45, z, 7, false);
    k.stopPost(x, z, 0.32);
  }
  yield;
  // ---- The slabs of the open quay.
  const LONG = 2.6;
  const DEEP = 1.95;
  // (Its joints are the earth between the stones. A pen's line round each would be all one sees from further off.)
  for (let z = Math.max(from, PAVED.from); z + DEEP <= Math.min(to, PAVED.to) + 0.01; z += DEEP) {
    if (Math.abs(z + DEEP / 2 - PAVED.bridge) < PAVED.clear) continue;
    const row = Math.round(z / DEEP);
    const end = brink(land, z + DEEP / 2) - 3.6;
    for (let x = STREET - (row & 1 ? LONG / 2 : 0); x < end; x += LONG) {
      const [a, b] = [Math.max(STREET, x) + 0.05, Math.min(end, x + LONG) - 0.05];
      // (Toward the street the paving is worn away, a slab at a time.)
      if (b - a < 0.8 || chance(x, z, 5) < 0.05 + 0.4 * Math.max(0, 1 - (a - STREET) / 9)) continue;
      const y = (px: number, pz: number) => land.height(px, pz) + 0.05;
      const [z0, z1] = [z + 0.05, z + DEEP - 0.05];
      k.plain(() => k.quad([a, y(a, z1), z1], [b, y(b, z1), z1], [b, y(b, z0), z0], [a, y(a, z0), z0], chance(x, z, 6) < 0.35 ? SLAB : WORN, 0.86 + 0.22 * chance(x, z, 7)));
    }
    if (row % 6 === 0) yield;
  }
}

// ---- The canal.

/**
 * A lantern low over the canal, on a pole that leans out from the bank. There is one every 25 m, from the rice market to
 * where the canal bends away; under the canal bridge's roof their row is lost, and so is whoever follows it. Its front (+z)
 * looks across the water.
 */
export function canalLamp(k: Kit, site: Site): void {
  // (Its place is as high as the water. It hangs just over the bank's edge, or whoever drives along the bank would see none of them.)
  const foot = k.floor(0, 0);
  const head = Math.max(foot + 3.4, 4.9);
  k.beam(C.timberDark, [0, foot - 0.7, 0], [0, head, 2.2], 0.2, 0.2, true);
  k.beam(C.timberDark, [0, head - 0.15, 1.8], [0, head - 0.3, 3.6], 0.14, 0.14, true);
  k.paperLantern(0, head - 1.7, 3.3, 0.42, 1.25, 8);
  if (chance(site.x, site.z) > 0.5) k.rod(C.timber, 0.13, 0.1, 1.7, 1.6, foot - 0.6, 1.4, 5, true, 0.1);
}
