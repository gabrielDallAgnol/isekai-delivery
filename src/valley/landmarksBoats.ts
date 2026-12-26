import { C, type Kit, type Paint, type Point } from './landmarksKit';
import { patch } from './landmarksWalls';

/**
 * The boats of the coast and of the river, all of one build: a flat bottom, a strake that flares out from it, a second
 * that stands almost upright on that, thick beams that come out through the sides with their ends blackened, and a stem
 * like a sword. That build is what tells such a boat from any other, and it is what is seen from close by.
 */

/** Her wood where the sun has not bleached it yet, and where it has. */
const HULL: Paint = C.timberPale;
const HULL_LOW: Paint = C.plank;

/** Along her length (share), half the width of her bottom, of the edge between the two strakes and of her rail, and the heights of the three. For one ten metres long. */
const STATIONS = [
  [-0.5, 0.62, 0.9, 1.06, 0.42, 0.86, 1.5],
  [-0.3, 0.74, 1.06, 1.22, 0.14, 0.62, 1.22],
  [-0.05, 0.78, 1.14, 1.3, 0.05, 0.54, 1.12],
  [0.18, 0.64, 1.0, 1.2, 0.09, 0.6, 1.2],
  [0.37, 0.32, 0.62, 0.86, 0.36, 0.88, 1.52],
  [0.5, 0.04, 0.08, 0.13, 1.05, 1.5, 2.12],
];

export interface BoatLook {
  /** Metres from her stern to where her stem leaves the water. */
  long: number;
  /** What is tied down over her nets. */
  cloth?: Paint | null;
  /** Her mast: laid down along her with the sail rolled round its yard, or standing with the sail up by this share. */
  mast?: 'down' | number;
  sail?: Paint;
  /** Fewer sides and no small things, for one that is seen from over the bank only. */
  plain?: boolean;
}

/** One boat, her bow toward +z, her keel at 0. */
export function boat(k: Kit, { long, cloth = null, mast, sail = C.ivory, plain = false }: BoatLook): void {
  const s = long / 10;
  const at = STATIONS.map(([u, b, c, r, yb, yc, yr]) => ({ z: u * long, b: b * s, c: c * s, r: r * s, yb: yb * s, yc: yc * s, yr: yr * s }));
  for (let i = 0; i + 1 < at.length; i++) {
    const [p, q] = [at[i], at[i + 1]];
    for (const e of [1, -1]) {
      const [b0, b1]: Point[] = [[e * p.b, p.yb, p.z], [e * q.b, q.yb, q.z]];
      const [c0, c1]: Point[] = [[e * p.c, p.yc, p.z], [e * q.c, q.yc, q.z]];
      const [r0, r1]: Point[] = [[e * p.r, p.yr, p.z], [e * q.r, q.yr, q.z]];
      const out = (a: Point, b: Point, c: Point, d: Point, tone: Paint, shade = 1) => (e > 0 ? k.quad(b, a, d, c, tone, shade) : k.quad(a, b, c, d, tone, shade));
      out(b0, b1, c1, c0, HULL_LOW, 0.8);
      // The upper strake in two boards, so that her side has a line along it, and the black band under the rail.
      const part = (t: number, o = 0): [Point, Point] => [[c0[0] + (r0[0] - c0[0]) * t + e * o, c0[1] + (r0[1] - c0[1]) * t, p.z], [c1[0] + (r1[0] - c1[0]) * t + e * o, c1[1] + (r1[1] - c1[1]) * t, q.z]];
      const [m0, m1] = part(0.5);
      out(c0, c1, m1, m0, HULL, 0.93);
      out(m0, m1, r1, r0, HULL, 1.06);
      if (!plain) {
        const [[x0, x1], [y0, y1]] = [part(0.62, 0.025), part(0.9, 0.025)];
        out(x0, x1, y1, y0, C.black);
        // (Her inside: one board from the floor to the rail.)
        out(b1, b0, r0, r1, HULL_LOW, 0.86);
      } else out(b1, b0, r0, r1, C.timber);
      k.beam(plain ? C.timberDark : C.timber, [r0[0], r0[1], r0[2]], [r1[0], r1[1], r1[2]], 0.15 * s, 0.1 * s, false);
    }
    k.quad([-p.b, p.yb + 0.1, p.z], [p.b, p.yb + 0.1, p.z], [q.b, q.yb + 0.1, q.z], [-q.b, q.yb + 0.1, q.z], C.plankOld);
  }
  // Her stern: a broad board with a notch for the rudder.
  const stern = at[0];
  k.sheet([stern.b, stern.yb, stern.z], [-stern.b, stern.yb, stern.z], [-stern.r, stern.yr + 0.1, stern.z], [stern.r, stern.yr + 0.1, stern.z], HULL, 0.88);
  k.box(C.timberDark, 0.2 * s, 1.5 * s, 0.14, 0, 0.35 * s, stern.z - 0.08);
  // The stem: black, and higher than all the rest of her.
  k.beam(C.black, [0, 0.3 * s, long * 0.38], [0, 1.6 * s, long * 0.505], 0.17 * s, 0.24 * s, false);
  k.beam(C.black, [0, 1.5 * s, long * 0.5], [0, 2.75 * s, long * 0.575], 0.13 * s, 0.2 * s);
  // The beams through her sides.
  for (const u of plain ? [-0.05] : [-0.36, -0.14, 0.08, 0.28]) {
    const i = at.findIndex((a, j) => a.z <= u * long && (at[j + 1]?.z ?? Infinity) > u * long);
    const t = (u * long - at[i].z) / (at[i + 1].z - at[i].z);
    const [half, y] = [at[i].r + (at[i + 1].r - at[i].r) * t + 0.2 * s, at[i].yr + (at[i + 1].yr - at[i].yr) * t - 0.3 * s];
    k.box(C.timber, half * 2, 0.19 * s, 0.24 * s, 0, y, u * long, 0, true);
    if (!plain) for (const e of [1, -1]) k.box(C.black, 0.07, 0.24 * s, 0.29 * s, e * half, y - 0.02, u * long);
  }
  if (cloth) {
    // The cloth over her nets, higher in the middle and tied down at the rail.
    const [z0, z1, half, low, high] = [-0.33 * long, 0.04 * long, 1.16 * s, 1.22 * s, 1.85 * s];
    const zs = [z0, (z0 + z1) / 2, z1];
    for (let i = 0; i < 2; i++)
      for (const e of [1, -1]) {
        const [h0, h1] = [i ? high + 0.12 : high - 0.1, i ? high - 0.16 : high + 0.12];
        k.sheet([e * half, low, zs[i]], [e * half, low, zs[i + 1]], [e * 0.42 * s, h1, zs[i + 1]], [e * 0.42 * s, h0, zs[i]], cloth, e > 0 ? 1 : 0.86);
        if (e > 0) k.sheet([-0.42 * s, h0, zs[i]], [0.42 * s, h0, zs[i]], [0.42 * s, h1, zs[i + 1]], [-0.42 * s, h1, zs[i + 1]], cloth, 1.08);
      }
    for (const z of zs) k.beam(C.rope, [half, low + 0.03, z], [0.44 * s, high + 0.14, z], 0.05, 0.05, false), k.beam(C.rope, [-half, low + 0.03, z], [-0.44 * s, high + 0.14, z], 0.05, 0.05, false);
  }
  if (mast === 'down') {
    // The mast on its two forks, and the sail rolled round its yard beside it.
    for (const z of [-0.44, 0.31]) k.box(C.timberDark, 0.16, 1.05 * s, 0.16, 0, 1.0 * s, z * long);
    k.beam(C.plank, [0, 2.08 * s, -0.68 * long], [0, 2.14 * s, 0.4 * long], 0.17, 0.17);
    k.beam(sail, [0.3, 2.05 * s, -0.5 * long], [0.26, 2.1 * s, 0.14 * long], 0.36, 0.34);
    for (const z of [-0.4, -0.22, -0.04]) k.box(C.rope, 0.42, 0.42, 0.09, 0.28, 1.87 * s, z * long);
  } else if (mast) {
    // (One in the river carries a mast half as high again: she lies six metres under the road.)
    const high = (plain ? 1.42 : 0.98) * long;
    const z = 0.06 * long;
    k.rod(C.timberPale, 0.17 * s, 0.09 * s, high, 0, 0.2, z, 6, false);
    const [w, top] = [(plain ? 2.5 : 1.75) * s, high * 0.95];
    const foot = top - (top - 2.3 * s) * mast;
    // The sail in lengths of cloth, full of a little wind: the middle stands forward of its yard.
    const rows = 3;
    for (let i = 0; i < rows; i++) {
      const [y0, y1] = [foot + ((top - foot) * i) / rows, foot + ((top - foot) * (i + 1)) / rows];
      const belly = (y: number) => z + 0.25 + 1.1 * s * Math.sin((Math.PI * (top - y)) / (top - foot + 0.01)) * mast;
      for (const e of [-1, 0, 1]) k.sheet([(e - 0.47) * w * 0.72, y0, belly(y0)], [(e + 0.47) * w * 0.72, y0, belly(y0)], [(e + 0.47) * w * 0.72, y1, belly(y1)], [(e - 0.47) * w * 0.72, y1, belly(y1)], sail, e ? 0.95 : 1.04);
    }
    k.beam(C.timber, [-w * 1.2, top + 0.05, z + 0.2], [w * 1.2, top + 0.05, z + 0.2], 0.13, 0.13);
    if (mast < 0.9) k.beam(sail, [-w * 1.05, foot - 0.1, z + 0.3], [w * 1.05, foot - 0.1, z + 0.3], 0.34, 0.34);
    k.beam(C.rope, [0, high, z], [0, 2.7 * s, long * 0.56], 0.05, 0.05, false);
    k.beam(C.rope, [0, high, z], [0, 1.6 * s, -long * 0.49], 0.05, 0.05, false);
  }
  // Her oar, out over the stern.
  if (!plain) k.beam(C.bamboo, [0.5 * s, 1.5 * s, -0.66 * long], [0.36 * s, 1.36 * s, -0.12 * long], 0.12, 0.09), k.box(C.timberPale, 0.3, 0.06, 1.7 * s, 0.53 * s, 1.5 * s, -0.7 * long);
}

/** A house that stands with its feet in the sea and has its boat for a ground floor. Its open gable is toward +z, the sea at 0. */
export function boatHouse(k: Kit, far: boolean, w: number, d: number, own: number, roof: (rise: number) => void): void {
  const pale = own % 3 === 1;
  const plaster = own % 4 === 2;
  const wall = pale ? C.plankOld : C.timber;
  const [sill, eave] = [3.1, 5.9];
  // Its feet: three rows of posts on stones, boards down the sides and across the back.
  for (const s of [1, -1]) k.box(wall, 0.22, 5.4, d * 2 - 0.5, s * (w - 0.15), -2.4, -0.2, 0, false, 0.9);
  k.box(wall, w * 2, 5.4, 0.3, 0, -2.4, -d + 0.2, 0, false, 0.8);
  k.box(plaster ? C.ivoryDim : wall, w * 2, eave - sill + 0.3, d * 2, 0, sill, 0, 0, true);
  if (!far) {
    k.quad([-w + 0.3, -0.5, -d + 0.5], [w - 0.3, -0.5, -d + 0.5], [w - 0.3, sill, -d + 0.5], [-w + 0.3, sill, -d + 0.5], C.hollow);
    for (const x of [-w + 0.12, 0, w - 0.12]) k.box(C.timberDark, 0.34, sill + 3, 0.34, x, -2.9, d - 0.05);
    k.box(C.timberDark, w * 2 + 0.5, 0.34, 0.4, 0, sill - 0.16, d, 0, true);
    // A veranda hung out over the water, the length of the gable, with something put out to dry on its rail.
    k.box(C.timberPale, w * 2 - 0.3, 0.16, 1.25, 0, sill + 0.1, d + 0.6, 0, true);
    for (const x of [-w + 0.4, 0, w - 0.4]) k.box(C.timber, 0.13, 1.05, 0.13, x, sill + 0.2, d + 1.14), k.beam(C.timberDark, [x, sill - 1.1, d + 0.1], [x, sill + 0.12, d + 1.1], 0.15, 0.15, false);
    k.rail(C.timber, [-w + 0.3, sill + 1.15, d + 1.14], [w - 0.3, sill + 1.15, d + 1.14], 0.12, 0.1);
    const dye = [C.ivory, C.tile, C.thatch, C.ivoryDim][own % 4];
    k.sheet([w * 0.25, sill + 0.35, d + 1.23], [w * 0.75, sill + 0.35, d + 1.23], [w * 0.75, sill + 1.2, d + 1.23], [w * 0.25, sill + 1.2, d + 1.23], dye);
    // Two windows of paper with their bars, and the posts of the wall between.
    for (const x of [-w * 0.48, w * 0.48]) {
      patch(k, C.timberDark, x, sill + 0.75, d + 0.03, w * 0.74, 1.6);
      patch(k, C.lamp, x, sill + 0.87, d + 0.06, w * 0.66, 1.36);
      for (const u of [-0.5, 0, 0.5]) patch(k, C.timberDark, x + u * w * 0.33, sill + 0.87, d + 0.09, 0.08, 1.36);
      patch(k, C.timberDark, x, sill + 1.5, d + 0.09, w * 0.66, 0.08);
    }
    for (const x of [-w + 0.12, 0, w - 0.12]) patch(k, C.timberDark, x, sill, d + 0.1, 0.26, eave - sill + 0.3);
    for (const s of [1, -1])
      k.within(0, 0, 0, s * (Math.PI / 2), () => {
        for (const u of [-0.96, -0.5, 0, 0.5, 0.96]) patch(k, C.timberDark, u * d, sill, w + 0.04, 0.22, eave - sill);
        patch(k, C.lamp, d * 0.25, sill + 1, w + 0.05, 1.5, 1.1);
        for (const u of [-0.45, 0, 0.45]) patch(k, C.timberDark, d * 0.25 + u, sill + 1, w + 0.08, 0.1, 1.1);
      });
    // Its back, which is what the lane and the slips see of it: a door to the land up three steps, a window beside it.
    k.within(0, 0, 0, Math.PI, () => {
      for (const x of [-w + 0.12, 0, w - 0.12]) patch(k, C.timberDark, x, 0, d + 0.05, 0.24, eave);
      patch(k, C.timberDark, 0, sill - 0.1, d + 0.06, w * 2, 0.24);
      patch(k, C.timberPale, -w * 0.5, 0.6, d + 0.04, 1.5, 2.2);
      patch(k, C.lamp, w * 0.5, sill + 0.9, d + 0.04, w * 0.6, 1.2);
      for (const u of [-0.5, 0, 0.5]) patch(k, C.timberDark, w * 0.5 + u * w * 0.3, sill + 0.9, d + 0.07, 0.09, 1.2);
    });
    // Its boat, half in and half out, and every third house's is out at sea.
    if (own % 3 !== 2) k.within(-0.15, -0.45, d * 0.42, 0.03, () => boat(k, { long: 7.4, cloth: own % 2 ? C.moss : null }));
    k.stopBox(0, 0, w, d, 0, true);
    k.paperLantern(-w + 0.7, sill - 1.15, d + 0.75, 0.3, 0.8, 8);
  } else {
    // (From across the bay a house is its dark mouth, its pale windows and its roof.)
    patch(k, C.hollow, 0, 0, d + 0.02, w * 1.8, sill);
    patch(k, C.lamp, 0, sill + 0.9, d + 0.05, w * 1.5, 1.3);
  }
  roof(eave);
}
