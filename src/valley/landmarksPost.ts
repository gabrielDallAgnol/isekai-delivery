import { boat } from './landmarksBoats';
import { C, chance, Kit, paint, type Point } from './landmarksKit';
import type { Site } from './landmarksSites';
import { patch, THATCH, TILED } from './landmarksWalls';
import type { ValleyLand } from './valleyLand';

/**
 * What stands at the end of a road round the post town, so that whoever drives there at speed has something ahead to
 * drive at: the wards' watch towers on the roofs, the water mill in the middle of the long river road and the masts that
 * stand over the river's bank, a lantern of stone where that road meets the sea, and the fishers' lookout on its stilts
 * at the end of the east highway.
 */

/** A ward's watch tower: four legs astride the roof of a house, a floor, a bell under a small roof, two lanterns. Its foot is on the ground, and the lowest four metres of it are inside the house. */
export function roofWatch(k: Kit, far: boolean, site: Site): void {
  // (One in the middle of the town and lower ones at its ends would hide behind each other: they are all of one height, and each stands turned a little otherwise.)
  const FLOOR = 11.2;
  const [low, high] = [1.75, 1.05];
  const own = chance(site.x, site.z, 3);
  // The two that Upper Post Street runs at are seen from four hundred metres, and are larger.
  k.size = Math.abs(site.x) > 400 ? 1.3 : 1.1;
  k.within(0, 0, 0, (own - 0.5) * 0.24, () => {
    for (const x of [1, -1]) for (const z of [1, -1]) k.beam(C.timberDark, [x * low, 3.2, z * low], [x * high, FLOOR, z * high], 0.24, 0.24, false);
    const wide = (y: number) => low + ((high - low) * (y - 3.2)) / (FLOOR - 3.2);
    if (!far)
      for (let side = 0; side < 4; side++)
        k.within(0, 0, 0, (side * Math.PI) / 2, () => {
          for (const y of [6.9, 9.1]) k.beam(C.timber, [-wide(y), y, wide(y)], [wide(y), y, wide(y)], 0.14, 0.16, false);
          k.beam(C.timber, [-wide(6.9), 6.9, wide(6.9)], [wide(9.1), 9.1, wide(9.1)], 0.12, 0.12, false);
          // A rail round the floor.
          k.rail(C.timberPale, [-1.6, FLOOR + 1.05, 1.6], [1.6, FLOOR + 1.05, 1.6], 0.11, 0.11);
          k.box(C.timberPale, 0.13, 1.1, 0.13, -1.6, FLOOR + 0.1, 1.6);
        });
    k.box(C.timberPale, 3.6, 0.22, 3.6, 0, FLOOR, 0, 0, true);
    for (const x of [1, -1]) for (const z of [1, -1]) k.box(C.timberDark, 0.17, 2.5, 0.17, x * 1.1, FLOOR + 0.2, z * 1.1);
    if (!far) {
      k.rod(C.bronze, 0.36, 0.26, 0.7, 0, FLOOR + 1.35, 0, 8);
      k.box(C.timber, 0.1, 0.6, 0.1, 0, FLOOR + 2, 0);
      // The ladder leans on the side away from the street's middle.
      for (const x of [-0.25, 0.25]) k.beam(C.bamboo, [x, 5.6, -2.2], [x, FLOOR + 1, -1.35], 0.09, 0.09, false);
      for (let y = 6.2; y < FLOOR; y += 0.7) k.box(C.bamboo, 0.55, 0.07, 0.07, 0, y, -2.2 + (0.85 * (y - 5.6)) / (FLOOR - 4.6));
    }
    // Its two lanterns are as large as a man, for they are read from the other end of the street.
    for (const s of [1, -1]) k.paperLantern(s * 1.45, FLOOR - 1.35, s * 1.45, 0.42, 1.15, far ? 5 : 9);
    const y = FLOOR + 2.65;
    k.hip({ w: 2.25, d: 2.25, y, w1: 0.1, d1: 0.1, y1: y + 1.35, curl: 0.3, sag: 0.25, cols: far ? 1 : 3, rows: far ? 1 : 2, thick: 0.18, wallW: 1.1, wallD: 1.1 }, TILED);
    k.taper(C.bronze, 0.24, 0.24, 0.05, 0.05, 0.7, 0, y + 1.25, 0);
  });
  k.size = 1;
}

/** What the sails of the barges are dyed with, those that are. */
const INDIGO = paint(0x34508f);
const PERSIMMON = paint(0xc4703a);

// ---- The mill on the river road.

/** The axle's height, and how far the wheel reaches from it. */
const [AXLE, WHEEL] = [4.35, 4.15];

/** A mill wheel, its axle along x: two rims, their spokes, and the boards between them that the water falls on. */
function wheel(k: Kit, x: number, far: boolean): void {
  const n = far ? 8 : 16;
  const on = (a: number, r: number, dx: number): Point => [x + dx, AXLE + Math.sin(a) * r, Math.cos(a) * r];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    for (const s of [0.55, -0.55]) {
      // Each rim is a flat ring, seen from both its sides, and dark with wet at its foot.
      const wet = Math.sin(a) < -0.45 ? 0.72 : 1;
      k.sheet(on(a, WHEEL, s), on(b, WHEEL, s), on(b, WHEEL - 0.75, s), on(a, WHEEL - 0.75, s), C.timberPale, wet * (s > 0 ? 1 : 0.92));
      if (!far && i % 2 === 0) k.beam(C.timber, on(a, 0.3, s * 0.9), on(a, WHEEL - 0.4, s), 0.17, 0.17, false);
    }
    k.sheet(on(a, WHEEL - 0.72, -0.55), on(a, WHEEL - 0.72, 0.55), on(b, WHEEL - 0.74, 0.55), on(b, WHEEL - 0.74, -0.55), C.timberDark);
    // (A board stands slantwise in each part of the rim.)
    if (!far) k.sheet(on(a, WHEEL - 0.72, -0.53), on(a, WHEEL - 0.72, 0.53), on(a + 0.16, WHEEL + 0.03, 0.53), on(a + 0.16, WHEEL + 0.03, -0.53), C.timber);
  }
  if (far) for (const a of [0, Math.PI / 2]) k.beam(C.timber, on(a, WHEEL - 0.4, 0), on(a + Math.PI, WHEEL - 0.4, 0), 0.25, 0.25, false);
  k.beam(C.timberDark, [x - 0.95, AXLE, 0], [x + 0.95, AXLE, 0], 0.62, 0.62);
}

/** A trough of planks that carries water from a to b along z or x, its floor at y. */
export function trough(k: Kit, a: Point, b: Point): void {
  const [dx, dz] = [Math.abs(b[0] - a[0]) > 0.1 ? 1 : 0, Math.abs(b[2] - a[2]) > 0.1 ? 1 : 0];
  k.beam(C.timberPale, a, b, 1.15, 0.14);
  for (const s of [0.55, -0.55]) k.beam(C.timber, [a[0] + dz * s, a[1] + 0.3, a[2] + dx * s], [b[0] + dz * s, b[1] + 0.3, b[2] + dx * s], 0.13, 0.62);
  k.beam(C.water, [a[0], a[1] + 0.4, a[2]], [b[0], b[1] + 0.4, b[2]], 0.98, 0.06, false);
}

/**
 * The mill: a wheel at either gable, so that it is seen turned toward whoever comes from either side, and the water for
 * both comes over the road on a tall trestle from the town's channel. The road goes under it in the middle of its longest straight.
 */
export function* mill(k: Kit, far: boolean): Generator<void> {
  const [w, d, eave] = [4.6, 4, 4.6];
  k.stones(w + 2.6, d + 0.7, w + 2.4, d + 0.5, -1.2, 1.5, far ? 2 : 7, 1);
  k.box(C.plankOld, w * 2, 2.6, d * 2, 0, 0.2, 0);
  k.box(C.ivoryDim, w * 2, eave - 2.2, d * 2, 0, 2.7, 0);
  if (!far) {
    for (const x of [-w, -w / 2, 0, w / 2, w]) for (const s of [1, -1]) k.box(C.timberDark, 0.26, eave, 0.2, x * 0.98, 0.2, s * d);
    k.box(C.timberDark, w * 2 + 0.2, 0.24, d * 2 + 0.2, 0, 2.6, 0, 0, true);
    // The door to the road, a light in it, and two windows of paper.
    patch(k, C.hollow, 0, 0.3, d + 0.03, 2.2, 2.3);
    k.box(C.timberPale, 1.3, 2.3, 0.12, 1.6, 0.3, d + 0.12);
    for (const x of [-w * 0.74, w * 0.74]) patch(k, C.timberDark, x, 3, d + 0.05, 1.7, 1.25), patch(k, C.lamp, x, 3.1, d + 0.08, 1.5, 1.05), patch(k, C.timberDark, x, 3.1, d + 0.1, 0.1, 1.05);
    k.paperLantern(-1.5, 1.7, d + 0.5, 0.38, 1.05, 9);
    for (const x of [-3.6, -2.7, -3.1]) k.rod(C.ivoryDim, 0.45, 0.4, 0.95, x, x === -3.1 ? 1.15 : 0.25, d + 1.1, 7);
    k.stopBox(0, 0, w + 1.7, d + 0.5, 0, true);
  }
  yield;
  k.hipGable({ w: w + 0.9, d: d + 1.4, y: eave, rise: 4.2, wallW: w, wallD: d, curl: 0.12, cols: far ? 1 : 6, thick: 0.6 }, THATCH, C.timber);
  for (const s of [1, -1]) wheel(k, s * (w + 1.35), far);
  yield;
  // The water: over the road, then to either side before the roof, and down onto the wheels.
  const top = AXLE + WHEEL + 0.42;
  const [front, from] = [6.6, 47];
  const side = w + 1.35;
  trough(k, [0, top + 0.3, front + 0.4], [0, top + 0.3, from]);
  // Where it comes from: a cistern of planks on a tower of boards, for a trough that begins in the air has its water from nowhere.
  k.within(0, 0, from + 1.5, 0, () => {
    k.stones(2.3, 2.3, 2.1, 2.1, -1, 1.7, far ? 1 : 4, 1);
    k.taper(C.plankOld, 3.7, 3.7, 3.3, 3.3, top - 1.1, 0, 0.7, 0);
    k.box(C.timberPale, 4.1, 2, 4.1, 0, top - 0.5, 0);
    k.box(C.water, 3.6, 0.1, 3.6, 0, top + 1.42, 0);
    if (far) return;
    for (const y of [top - 0.4, top + 1.1]) k.box(C.timberDark, 4.3, 0.22, 4.3, 0, y, 0, 0, true);
    for (const x of [1, -1]) for (const z of [1, -1]) k.beam(C.timberDark, [x * 1.95, 0.6, z * 1.95], [x * 1.8, top - 0.5, z * 1.8], 0.3, 0.3, false);
    k.stopBox(0, 0, 2.3, 2.3);
  });
  for (const s of [1, -1]) {
    trough(k, [s * 0.3, top, front], [s * (side + 0.5), top, front]);
    trough(k, [s * side, top - 0.06, front + 0.4], [s * side, top - 0.06, 0.9]);
    for (const x of [s * (side + 0.75)]) k.box(C.timberDark, 0.28, top + 0.8, 0.28, x, -0.8, front), k.stopPost(x, front, 0.25);
    // Where it goes: under the wheel it runs in a gutter of stone, over the grass to the river and down its bank.
    k.plain(() => {
      const [lawn, bank] = [-20, [-24, -28, -32, -36, -41]];
      const ends = [d + 1.6, -4, -12, lawn, ...bank];
      for (let i = 0; i + 1 < ends.length; i++) {
        const [z0, z1] = [ends[i], ends[i + 1]];
        const [y0, y1] = [z0, z1].map((z) => k.floor(s * side, z) + 0.1);
        k.sheet([s * side - 0.75, y0, z0], [s * side + 0.75, y0, z0], [s * side + 0.75, y1, z1], [s * side - 0.75, y1, z1], z0 > lawn ? C.water : C.fall, z0 > lawn ? 0.74 : 1);
        if (!far) for (const e of [-0.95, 0.95]) k.beam(i % 2 ? C.stone : C.stonePale, [s * side + e, y0 - 0.12, z0], [s * side + e, y1 - 0.12, z1], 0.44, 0.5, false);
      }
    });
    if (far) continue;
    // What falls on the wheel, and what runs down from it.
    k.sheet([s * side - 0.42, top + 0.3, 0.85], [s * side + 0.42, top + 0.3, 0.85], [s * side + 0.42, AXLE + 2, -2.9 + 6.6], [s * side - 0.42, AXLE + 2, -2.9 + 6.6], C.fall);
    k.sheet([s * side - 0.5, AXLE + 2.2, 3.75], [s * side + 0.5, AXLE + 2.2, 3.75], [s * side + 0.5, 0.35, 4.1], [s * side - 0.5, 0.35, 4.1], C.fall);
  }
  // The trestles: a pair of legs on either side of the road, and more behind it. The road is ten metres wide and its middle is nineteen from the mill's.
  for (const z of [front + 2.2, 12.2, 25.8, 34, 42]) {
    for (const s of [1, -1]) {
      const [a, b]: Point[] = [[s * 1.7, k.floor(s * 1.7, z) - 0.5, z], [s * 0.62, top + 0.15, z]];
      k.beam(C.timberDark, a, b, 0.3, 0.3, false);
      if (!far) k.stopPost(s * 1.6, z, 0.3);
    }
    if (far) continue;
    for (const y of [2.9, 6]) k.beam(C.timber, [-1.7 + y * 0.12, y, z], [1.7 - y * 0.12, y, z], 0.18, 0.2);
  }
  // (Struts reach out over the road's edges to its middle, for the longest length of the trough has nothing under it.)
  for (const [z0, z1] of [[12.2, 15.6], [25.8, 22.4]]) for (const s of [0.6, -0.6]) k.beam(C.timberDark, [s, top - 2.9, z0], [s, top + 0.15, z1], 0.2, 0.22, false);
  if (!far) for (const s of [1, -1]) k.paperLantern(s * 0.95, top - 2.3, 19, 0.36, 1, 9), k.beam(C.timber, [s * 0.95, top - 1.3, 19], [s * 0.5, top + 0.2, 19], 0.08, 0.08, false);
}

// ---- The river's boats.

/** How high the river stands beside a place. */
function riverLevel(land: ValleyLand, x: number, z: number): number {
  let [best, level] = [Infinity, 0];
  for (const river of land.rivers)
    for (let i = 0; i < river.x.length; i++) {
      const far = Math.hypot(river.x[i] - x, river.z[i] - z);
      if (far < best) [best, level] = [far, river.level[i]];
    }
  return level;
}
/** Barges tied up under the bank: from the road their hulls are not seen, only the masts and the sails that stand over the edge. Three or four lie together; `halfW` of the site says over how long a stretch. */
export function riverBoats(k: Kit, far: boolean, site: Site, land: ValleyLand): void {
  const level = riverLevel(land, site.x, site.z);
  const sails = [C.ivory, INDIGO, C.ivoryDim, PERSIMMON];
  for (let i = 0, x = -site.halfW + 7; x < site.halfW - 5; i++, x += 15 + 7 * chance(site.x + i, 4)) {
    const z = 3 * (chance(site.x + i, 5) - 0.5);
    k.within(x, level - site.y - 0.35, z, Math.PI / 2 + 0.16 * (chance(site.x + i, 6) - 0.5), () => boat(k, { long: 12.5, mast: [0.9, 0.35, 0.7, 0.55][(i + Math.round(site.x)) & 3], sail: sails[(i * 3 + Math.round(site.z)) & 3], plain: true }));
    if (!far) k.stopBox(x, z, 6.4, 1.6);
  }
}

// ---- Where two roads meet the sea.

/** A lantern of stone and plaster as tall as a house of three floors: the head of the river road, and a light on the shore. */
export function shoreLantern(k: Kit, far: boolean, site: Site): void {
  // (It is read from the far end of a straight of two hundred metres. The one on the headland is read from across the bay, and stands on a step more.)
  const cape = site.z > 500;
  k.size = cape ? 1.8 : 1.45;
  if (cape) k.stones(5.4, 5.4, 4.7, 4.7, -2.6, 3.4, far ? 1 : 6, far ? 1 : 3, C.stone);
  k.stones(3.6, 3.6, 2.5, 2.5, -1.6, 6.8, far ? 1 : 5, far ? 1 : 6, C.stonePale);
  k.box(C.stone, 5.8, 0.4, 5.8, 0, 5.1, 0, 0, true);
  k.taper(C.ivory, 3.9, 3.9, 3.5, 3.5, 3.4, 0, 5.5, 0);
  for (let side = 0; side < 4; side++)
    k.within(0, 0, 0, (side * Math.PI) / 2, () => {
      patch(k, C.timberDark, 0, 6.15, 1.99, 2.3, 2.2);
      patch(k, C.lamp, 0, 6.3, 2.02, 2, 1.9);
      if (far) return;
      for (const x of [-0.5, 0, 0.5]) patch(k, C.timberDark, x, 6.3, 2.05, 0.09, 1.9);
      patch(k, C.timberDark, 0, 7.2, 2.05, 2, 0.09);
      k.rail(C.timber, [-2.7, 6.35, 2.7], [2.7, 6.35, 2.7], 0.13, 0.13);
      for (const x of [-2.7, 0]) k.box(C.timber, 0.16, 1, 0.16, x, 5.4, 2.7);
    });
  k.hip({ w: 3.5, d: 3.5, y: 8.8, w1: 0.2, d1: 0.2, y1: 11.6, curl: 0.55, sag: 0.4, cols: far ? 2 : 5, rows: far ? 1 : 3, thick: 0.3, wallW: 1.75, wallD: 1.75 }, TILED);
  k.taper(C.bronze, 0.5, 0.5, 0.1, 0.1, 1.3, 0, 11.4, 0);
  if (!far) for (let i = 0; i < 5; i++) k.box(i % 2 ? C.stonePale : C.stone, 1.9, 0.34 * (i + 1), 0.5, 0, -0.1, 3.5 + (4 - i) * 0.5);
  k.stopBox(0, 0, 3.7, 3.7, 0, true);
  k.size = 1;
}

// ---- Over and beside the valley ring.

/**
 * A roof of wisteria over the valley ring: thirteen frames of posts one after another, leaves on top of them, and the
 * flowers hanging down between them like a rain that has stopped. One drives out of the sun into it, for a second and a
 * half, in the middle of the longest wood there is. The road runs along z.
 */
export function* wisteria(k: Kit, far: boolean): Generator<void> {
  const [half, high, frames, step] = [9.6, 6.3, far ? 7 : 13, far ? 10 : 5];
  const long = (frames - 1) * step;
  for (let f = 0; f < frames; f++) {
    const z = f * step - long / 2;
    const [l, r] = [k.floor(-half, z), k.floor(half, z)];
    const top = Math.max(l, r, 0) + high;
    for (const [s, y] of [[-1, l], [1, r]]) {
      k.box(C.timberDark, 0.34, top - y + 0.4, 0.34, s * half, y - 0.4, z);
      if (far) continue;
      k.stopPost(s * half, z, 0.32);
      // A stem climbs every second post, as thick as an arm and wound once about it. (It is as green as the leaves above it, and as dry in winter.)
      if ((f + s) & 1) for (let i = 0; i < 4; i++) k.beam(C.arbour, [s * half + 0.3 * Math.cos(i * 1.9), y + ((top - y) * i) / 4, z + 0.3 * Math.sin(i * 1.9)], [s * half + 0.3 * Math.cos(i * 1.9 + 1.9), y + ((top - y) * (i + 1)) / 4, z + 0.3 * Math.sin(i * 1.9 + 1.9)], 0.17, 0.17, false);
      k.beam(C.timber, [s * half, top - 1.7, z], [s * (half - 1.7), top, z], 0.18, 0.2, false);
    }
    k.beam(C.timber, [-half - 0.8, top + 0.12, z], [half + 0.8, top + 0.12, z], 0.24, 0.3);
    // (The ground falls and climbs a little under them, so each length of the roof goes from its own frame to the next.)
    if (f === frames - 1) continue;
    const next = Math.max(k.floor(-half, z + step), k.floor(half, z + step), 0) + high;
    const up = (t: number) => top + (next - top) * t;
    // (At its edges they hang over, thick and uneven: that is what one sees of it from outside and in front.)
    if (!far)
      for (const s of [-1, 1]) for (const t of [0.2, 0.7]) k.pad(C.arbour, C.arbour, s * (half + 0.3 + 0.5 * chance(f, s + t, 11)), up(t) + 0.42, z + step * t, 1.5 + 0.4 * chance(f, s + t, 12), 0.62, 7, f + t);
    if (!far && (f === 0 || f === frames - 2)) for (let i = 0; i < 6; i++) k.pad(C.arbour, C.arbour, ((i + 0.5) / 6 - 0.5) * half * 2, up(f ? 1 : 0) + 0.45, z + (f ? step + 0.3 : -0.3), 1.5 + 0.4 * chance(f, i, 13), 0.6, 7, i);
    const strips = far ? 2 : 5;
    for (let i = 0; i < strips; i++) {
      // The leaves lie on it in lengths, with the sky between them, so that the light on the road is in patches.
      const x = ((i + 0.5) / strips - 0.5) * (half * 2 + 1);
      // (No two of its edges are in line: straight ones would make a ceiling of it.)
      const w = (half * 1.95) / strips / 2;
      const off = (n: number) => (far ? 0 : 1.5 * (chance(f * 8 + n, i, 9) - 0.5));
      const lift = 0.35 + 0.3 * chance(f, i, 2);
      if (!far && chance(f, i, 3) < 0.12) continue;
      const [a, b, c, d]: Point[] = [[x - w + off(1), up(1) + lift, z + step + off(2)], [x + w + off(3), up(1) + lift, z + step + off(4)], [x + w + off(5), up(0) + lift + 0.12, z + off(6)], [x - w + off(7), up(0) + lift + 0.12, z + off(8)]];
      k.quad(a, b, c, d, C.arbour, 0.9 + 0.3 * chance(f, i, 4));
      const under = ([px, py, pz]: Point): Point => [px, py - 0.08, pz];
      k.quad(under(d), under(c), under(b), under(a), C.arbour, 0.75);
      if (!far) for (const s of [0.35, 0.8]) k.beam(C.timberPale, [x, up(0) + 0.28, z], [x, up(1) + 0.28, z + step], 0.1, 0.1, false, s);
    }
    // The flowers: long ones at the sides, short ones over the middle, where a load on the roof has to pass.
    const many = far ? 4 : 13;
    for (let j = 0; j < (far ? 1 : 2); j++)
      for (let i = 0; i < many; i++) {
        const u = ((i + 0.5 + 0.5 * (chance(f * 2 + j, i, 5) - 0.5)) / many) * 2 - 1;
        const deep = (0.75 + 1.7 * u * u) * (0.75 + 0.5 * chance(f * 2 + j, i, 6));
        const [x, zz] = [u * (half - 0.4), z + ((j + 0.3 + 0.4 * chance(i, f, 7)) * step) / (far ? 1 : 2)];
        const y = up((zz - z) / step) + 0.3;
        const wide = far ? 1.1 : 0.32;
        const turn = chance(f, i, 8) * 3.14;
        for (const a of far ? [Math.PI / 2] : [turn, turn + 1.57]) {
          const [cx, cz] = [Math.sin(a) * wide, Math.cos(a) * wide];
          // (Pale and broad above, dark and pointed below.)
          k.sheet([x - cx, y - deep * 0.45, zz - cz], [x + cx, y - deep * 0.45, zz + cz], [x + cx * 0.75, y, zz + cz * 0.75], [x - cx * 0.75, y, zz - cz * 0.75], C.violetPale);
          k.sheet([x - cx * 0.12, y - deep, zz - cz * 0.12], [x + cx * 0.12, y - deep, zz + cz * 0.12], [x + cx, y - deep * 0.45, zz + cz], [x - cx, y - deep * 0.45, zz - cz], C.violet);
        }
      }
    if (f % 4 === 3) yield;
  }
}

/** Stone lanterns on both sides of the valley ring, two by two, eleven metres from one pair to the next and as tall as two men, for the road is a wide one: they count for whoever drives past, and all of them burn in the evening. The road runs along z. */
export function lanternRow(k: Kit, _far: boolean, site: Site, land: ValleyLand): void {
  for (let z = -site.halfD + 4; z < site.halfD; z += 11) {
    // (Each stands by the road as it is there, which bends.)
    const [wx, wz] = k.world(0, z);
    const at = land.roadAt(wx, wz, 40, (road) => road.name === 'The valley ring');
    if (!at) continue;
    const { road, i, t } = at;
    const [mx, mz] = [road.x[i] + (road.x[i + 1] - road.x[i]) * t, road.z[i] + (road.z[i + 1] - road.z[i]) * t];
    const long = Math.hypot(at.dx, at.dz) || 1;
    for (const s of [1, -1]) {
      const [x, zz] = [mx + (s * (road.width / 2 + 2.1) * at.dz) / long, mz - (s * (road.width / 2 + 2.1) * at.dx) / long];
      const [dx, dz] = [x - site.x, zz - site.z];
      const [lx, lz] = [dx * Math.cos(site.turn) - dz * Math.sin(site.turn), dx * Math.sin(site.turn) + dz * Math.cos(site.turn)];
      k.stoneLantern(lx, k.floor(lx, lz) - 0.1, lz, 4);
    }
  }
}

/** The fishers' lookout: a hut of thatch on four bending trunks as high as a mast, from which the shoals are watched for. A long pole leans out of it with its streamers of blue. */
export function fishWatch(k: Kit, far: boolean): void {
  const FLOOR = 9.4;
  const feet = [[3.1, 2.8], [-3, 3.1], [-3.2, -2.7], [2.9, -3]];
  feet.forEach(([x, z], i) => {
    const y = k.floor(x, z) - 0.6;
    const knee: Point = [x * 0.68, FLOOR * 0.5, z * 0.7];
    k.beam(C.timber, [x, y, z], knee, 0.36, 0.36, false);
    k.beam(C.timber, knee, [Math.sign(x) * 1.35, FLOOR + 0.1, Math.sign(z) * 1.35], 0.31, 0.31, false);
    const [nx, nz] = feet[(i + 1) & 3];
    k.beam(C.timberPale, [x * 0.82, FLOOR * 0.27, z * 0.84], [nx * 0.62, FLOOR * 0.62, nz * 0.64], 0.17, 0.17, false);
    if (!far) k.beam(C.timberPale, [nx * 0.82, FLOOR * 0.27, nz * 0.84], [x * 0.62, FLOOR * 0.62, z * 0.64], 0.15, 0.15, false);
    k.stopPost(x, z, 0.4);
  });
  k.box(C.timberPale, 4.4, 0.25, 4.4, 0, FLOOR, 0, 0, true);
  k.box(C.plankOld, 3, 1.1, 3, 0, FLOOR + 0.2, 0);
  k.box(C.lamp, 2.5, 1.1, 2.5, 0, FLOOR + 1.2, 0);
  for (const x of [1, -1]) for (const z of [1, -1]) k.box(C.timberDark, 0.2, 2.4, 0.2, x * 1.45, FLOOR + 0.2, z * 1.45);
  if (!far) {
    for (let side = 0; side < 4; side++)
      k.within(0, 0, 0, (side * Math.PI) / 2, () => {
        k.rail(C.timber, [-2.1, FLOOR + 1.1, 2.1], [2.1, FLOOR + 1.1, 2.1], 0.1, 0.1);
        k.box(C.timber, 0.12, 1.1, 0.12, -2.1, FLOOR + 0.1, 2.1);
        for (const x of [-0.5, 0.5]) k.box(C.timberDark, 0.1, 1.1, 0.06, x, FLOOR + 1.2, 1.28);
      });
    for (const x of [-0.3, 0.3]) k.beam(C.bamboo, [x + 0.4, k.floor(0, 3.6), 4.1], [x + 0.4, FLOOR + 0.9, 2.15], 0.11, 0.11, false);
    for (let i = 1; i < 13; i++) k.box(C.bamboo, 0.7, 0.08, 0.08, 0.4, (i / 13) * FLOOR, 4.1 - (1.95 * i) / 13);
  }
  k.hip({ w: 2.75, d: 2.75, y: FLOOR + 2.4, w1: 0.12, d1: 0.12, y1: FLOOR + 5, sag: 0.1, cols: far ? 1 : 3, rows: 1, thick: 0.4, wallW: 1.5, wallD: 1.5 }, THATCH);
  // (Its streamers: blue and undyed, and no red in them, for red and white is a short cut's.)
  k.beam(C.bamboo, [-1.2, FLOOR + 0.6, 1.4], [-4.6, FLOOR + 7.4, 3.2], 0.14, 0.14, false);
  for (let i = 0; i < 4; i++) {
    const t = 0.98 - i * 0.13;
    const [x, y, z] = [-1.2 - 3.4 * t, FLOOR + 0.6 + 6.8 * t, 1.4 + 1.8 * t];
    k.sheet([x, y, z], [x, y - 0.55, z], [x - 3 + i * 0.35, y - 1.0, z + 0.7], [x - 3 + i * 0.35, y - 0.6, z + 0.6], i % 2 ? C.ivory : C.tile);
  }
}
