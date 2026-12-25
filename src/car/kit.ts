import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CarSpec } from './cars';
import type { Shape } from './measure';
import type { LookName } from './wardrobe';

/**
 * The shapes that can be bolted on: bumpers, skirts, arches, bonnets, wings, roofs, pipes and lamps. Each is made in
 * code to the measurements of the car it goes on (measure.ts), so nothing here says how big a car is, only how far a
 * thing stands off it. In the body's metres: nose toward +z, left +x.
 *
 * A shape is made of bits, each in one stuff; bits of one stuff are welded into one mesh, so a whole kit is a handful
 * of things to draw.
 */
export type Stuff = 'paint' | 'dark' | 'mesh' | 'iron' | 'brass' | 'wood' | 'steel' | 'pale' | 'red' | 'copper' | 'lens' | 'amber' | 'paper'
  /** What is fitted into the car's own joints (fitted.ts): in the car's paint and lines, black, or iron. */
  | 'skin' | 'darkskin' | 'ironskin';
export type P = [number, number, number];
/** A place on a path seen from above, and the way out from the car there. */
export interface Station { x: number; z: number; nx: number; nz: number }
/** A cut through a shape: how far out and how high, from its top edge down round its outside and in underneath. */
type Section = Array<[number, number]>;

export class Bits {
  private made = new Map<Stuff, THREE.BufferGeometry[]>();
  add(stuff: Stuff, geometry: THREE.BufferGeometry, whole = false): void {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!whole) for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    this.made.set(stuff, [...(this.made.get(stuff) ?? []), g]);
  }
  /** Everything of one stuff as one shape. */
  *welded(): Generator<[Stuff, THREE.BufferGeometry]> {
    for (const [stuff, all] of this.made) {
      const one = mergeGeometries(all);
      if (one) yield [stuff, one];
    }
  }

  /** Four-cornered strips between two rows of points. `out` says which way the first strip should face. */
  grid(stuff: Stuff, rows: P[][], out: P): void {
    const v = (p: P) => new THREE.Vector3(...p);
    let flip: boolean | null = null;
    const way = v(out);
    const smooth = new THREE.BufferGeometry();
    const at: number[] = [];
    const index: number[] = [];
    const wide = rows[0].length;
    for (const row of rows) for (const p of row) at.push(...p);
    for (let r = 0; r < rows.length - 1; r++) {
      for (let i = 0; i < wide - 1; i++) {
        const [a, b, c, d] = [r * wide + i, r * wide + i + 1, (r + 1) * wide + i, (r + 1) * wide + i + 1];
        if (flip === null) {
          const [pa, pb, pc] = [v(rows[r][i]), v(rows[r][i + 1]), v(rows[r + 1][i])];
          const normal = pb.sub(pa).cross(pc.sub(pa));
          if (normal.lengthSq() > 1e-14 && Math.abs(normal.dot(way)) > 1e-9) flip = normal.dot(way) < 0;
        }
        if (flip) index.push(a, c, b, b, c, d);
        else index.push(a, b, c, b, d, c);
      }
    }
    smooth.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    smooth.setIndex(index);
    smooth.computeVertexNormals();
    this.add(stuff, smooth);
  }
  /** Run a cut along a path. Its corners are hard, and the path is smooth. */
  run(stuff: Stuff, path: Station[], cut: Section | ((t: number) => Section), ends = true): void {
    const cuts = path.map((_, i) => (typeof cut === 'function' ? cut(path.length > 1 ? i / (path.length - 1) : 0) : cut));
    const point = (s: Station, [o, y]: [number, number]): P => [s.x + s.nx * o, y, s.z + s.nz * o];
    for (let k = 0; k < cuts[0].length - 1; k++) {
      const [o, y] = [cuts[0][k + 1][0] - cuts[0][k][0], cuts[0][k + 1][1] - cuts[0][k][1]];
      const s = path[0];
      this.grid(stuff, [path.map((p, i) => point(p, cuts[i][k])), path.map((p, i) => point(p, cuts[i][k + 1]))], [s.nx * -y, o, s.nz * -y]);
    }
    if (!ends) return;
    for (const [end, next] of [[0, 1], [path.length - 1, path.length - 2]]) {
      const [s, n] = [path[end], path[next]];
      const pts = cuts[end].map((c) => point(s, c));
      for (let k = 1; k < pts.length - 1; k++) this.grid(stuff, [[pts[0], pts[k]], [pts[0], pts[k + 1]]].map((r) => r as P[]), [s.x - n.x, 0, s.z - n.z]);
    }
  }
  box(stuff: Stuff, w: number, h: number, d: number, at: P, turn: P = [0, 0, 0]): void {
    this.add(stuff, new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(...at)));
  }
  /** A round bar from one point to another. */
  bar(stuff: Stuff, a: P, b: P, r: number, r2 = r, sides = 12, open = false): void {
    const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const long = from.distanceTo(to);
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    this.add(stuff, new THREE.CylinderGeometry(r2, r, long, sides, 1, open).applyQuaternion(turn).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
  }
  /** A bent bar through many points. */
  pipe(stuff: Stuff, points: P[], r: number): void {
    this.add(stuff, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), points.length * 6, r, 9));
    for (const end of [points[0], points[points.length - 1]]) this.ball(stuff, end, r);
  }
  ball(stuff: Stuff, at: P, r: number): void {
    this.add(stuff, new THREE.SphereGeometry(r, 10, 7).translate(...at));
  }
  /** The same on both sides: `make` is given 1 for the left and -1 for the right. */
  both(make: (side: 1 | -1) => void): void {
    make(1);
    make(-1);
  }
}

// ---- Reading paths off the car.
/** Round the nose (1) or the tail (-1), from one wheel arch to the other, clear of every bulge of the bumper that is there. */
function round(s: Shape, end: 1 | -1): Station[] {
  const from = end > 0 ? s.axles.front : -s.axles.rear;
  const clear = from + s.wheel.radius + 0.075;
  const out: Array<{ a: number; far: number }> = [];
  const heights = [0.32, 0.4, 0.48, 0.56];
  const zc = end > 0 ? s.axles.front : s.axles.rear;
  for (let deg = 14; deg <= 90; deg += 4) {
    const a = THREE.MathUtils.degToRad(deg) * end;
    let far = 0;
    for (const y of heights) {
      const p = s.edge(zc, y, a);
      const d = Math.hypot(p.x, p.z - zc);
      if (Math.abs(p.z) >= clear) far = Math.max(far, d);
    }
    if (far) out.push({ a: Math.abs(a), far });
  }
  for (let pass = 0; pass < 2; pass++) {
    const was = out.map((o) => o.far);
    out.forEach((o, i) => (o.far = (was[Math.max(0, i - 1)] + 2 * was[i] + was[Math.min(was.length - 1, i + 1)]) / 4));
  }
  const half = out.map((o) => ({ x: Math.cos(o.a) * o.far, z: zc + Math.sin(o.a) * o.far * end }));
  // (It starts square at the arch, wherever the first look happened to fall.)
  half.unshift({ x: half[0].x + (half[0].x - half[1].x) * 0.35, z: end * clear });
  const all = [...half, ...half.slice(0, -1).reverse().map((p) => ({ x: -p.x, z: p.z }))];
  return all.map((p, i) => {
    const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]];
    const [tx, tz] = [b.x - a.x, b.z - a.z];
    const long = Math.hypot(tx, tz) || 1;
    // (Going from the left round to the right, out is to the right-hand side behind and the left-hand side in front.)
    const [nx, nz] = [(tz / long) * end, (-tx / long) * end];
    return { ...p, nx, nz };
  });
}
/** The part of a path within so far of the car's middle line, ending exactly there. */
function within(path: Station[], x: number): Station[] {
  const out = path.filter((p) => Math.abs(p.x) < x);
  const i = path.indexOf(out[0]);
  if (i < 1) return out;
  const cut = (a: Station, b: Station): Station => {
    const t = (x - Math.abs(a.x)) / (Math.abs(b.x) - Math.abs(a.x) || 1);
    const mix = (k: keyof Station) => a[k] + (b[k] - a[k]) * t;
    return { x: mix('x'), z: mix('z'), nx: mix('nx'), nz: mix('nz') };
  };
  return [cut(path[i], path[i - 1]), ...out, cut(path[i + out.length - 1], path[i + out.length])];
}
/** Along a sill from the front arch to the back one. */
function along(s: Shape, side: 1 | -1, short = 0): Station[] {
  const [a, b] = [s.axles.front - s.wheel.radius - 0.085 - short, s.axles.rear + s.wheel.radius + 0.085 + short];
  const far = (z: number) => Math.max(s.side(z, s.sill + 0.1) ?? 0, s.side(z, s.sill + 0.2) ?? 0) || s.half;
  return Array.from({ length: 9 }, (_, i) => {
    const z = a + ((b - a) * i) / 8;
    const x = (far(z) + far(z - 0.1) + far(z + 0.1)) / 3;
    return { x: x * side, z, nx: side, nz: 0 };
  });
}
/** The top of the car, smoothed. */
const over = (s: Shape, x: number, z: number): number => {
  let [sum, n] = [0, 0];
  for (const dx of [-0.05, 0, 0.05]) for (const dz of [-0.05, 0, 0.05]) {
    const y = s.top(x + dx, z + dz);
    if (y !== null) (sum += y), n++;
  }
  return n ? sum / n : 0.8;
};
/**
 * The height of that lid: at its front it takes the shape of the glass it meets, and from there it falls to a flat back
 * edge that turns up a little.
 */
const lidAt = (s: Shape, lid: NonNullable<CarSpec['lid']>, x: number, z: number): number => {
  const v = Math.min(1, Math.max(0, (z - lid.front) / (lid.back - lid.front)));
  const u = Math.min(1, Math.abs(x) / lid.half);
  // (The glass there, read along its middle: its lower edge runs nearly straight across, and drops at the corners.)
  const glass = [0, 0.15, 0.3].flatMap((px) => [0.09, 0.13].map((dz) => over(s, px, lid.front + dz))).sort((p, q) => q - p);
  const meets = glass[2] - 0.022 - 0.085 * u ** 6;
  const back = lid.high + 0.012 * v ** 6 - 0.02 * u ** 5;
  return back + Math.max(0, meets - back) * (1 - v) ** 2;
};
/** The height of the tail for whatever stands on it. */
const deck = (s: Shape, spec: CarSpec, x: number, z: number): number => (spec.lid ? lidAt(s, spec.lid, x, z) : over(s, x, z));
/** A sheet lying on the top of the car, lifted by `lift` (u and v run from 0 to 1 across and forward), its edges turned down into it. */
function lying(b: Bits, stuff: Stuff, s: Shape, x: (v: number) => [number, number], z0: number, z1: number, lift: (u: number, v: number) => number, across = 12, long = 12): void {
  const rows: P[][] = [];
  for (let j = -1; j <= long + 1; j++) {
    const v = Math.min(1, Math.max(0, j / long));
    const [x0, x1] = x(v);
    const row: P[] = [];
    for (let i = -1; i <= across + 1; i++) {
      const u = Math.min(1, Math.max(0, i / across));
      const [px, pz] = [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v];
      const edge = i < 0 || j < 0 || i > across || j > long;
      row.push([px, over(s, px, pz) + (edge ? -0.02 : lift(u, v)), pz]);
    }
    rows.push(row);
  }
  // (Which way it faces is judged by its first strip: the edge turned down at the back.)
  b.grid(stuff, rows, [0, 0, -1]);
}

const rivets = (b: Bits, path: Station[], out: number, y: number, each: number, stuff: Stuff = 'brass', r = 0.013): void => {
  let left = each / 2;
  for (let i = 1; i < path.length; i++) {
    const [a, c] = [path[i - 1], path[i]];
    const long = Math.hypot(c.x - a.x, c.z - a.z);
    while (left < long) {
      const t = left / long;
      b.ball(stuff, [a.x + (c.x - a.x) * t + (a.nx + (c.nx - a.nx) * t) * out, y, a.z + (c.z - a.z) * t + (a.nz + (c.nz - a.nz) * t) * out], r);
      left += each;
    }
    left -= long;
  }
};
/** A blank plate: the car had one on the bumper that has been covered. */
const plate = (b: Bits, path: Station[], out: number, y: number): void => {
  const mid = path[path.length >> 1];
  b.box('dark', 0.36, 0.19, 0.02, [0, y, mid.z + mid.nz * (out + 0.004)]);
  b.box('pale', 0.33, 0.16, 0.02, [0, y, mid.z + mid.nz * (out + 0.012)]);
};

// ---- Bumpers.
type Make = (b: Bits, s: Shape, spec: CarSpec) => void;
/** The tubes and plates of the Trail kit, which stand clear of the body. */
export const trailNose = (b: Bits, s: Shape, tucked = false): void => {
  const z = s.front;
  const c = s.chin;
  // A plate that slopes back under the engine, with holes in it.
  // (Tucked: its front edge starts from the foot of a bumper that comes lower.)
  const [y, back, lean] = tucked ? [0.185, 0.19, -0.3] : [c + 0.03, 0.13, -0.42];
  b.box('steel', 0.92, 0.022, 0.5, [0, y, z - back], [lean, 0, 0]);
  for (const x of [-0.3, 0, 0.3]) b.box('dark', 0.16, 0.03, 0.1, [x, y + (tucked ? 0.031 : 0.045), z - back + 0.1], [lean, 0, 0]);
  // The bar, and two big lamps on it.
  const bar = (y: number, half: number, out: number): P[] => [[-half, y - 0.06, z - 0.2], [-half * 0.93, y, z + out * 0.6], [-half * 0.5, y, z + out], [half * 0.5, y, z + out], [half * 0.93, y, z + out * 0.6], [half, y - 0.06, z - 0.2]];
  b.pipe('steel', bar(0.44, 0.66, 0.13), 0.024);
  b.pipe('steel', bar(0.64, 0.5, 0.15), 0.024);
  b.both((side) => {
    b.bar('steel', [0.36 * side, 0.44, z + 0.13], [0.36 * side, 0.64, z + 0.15], 0.018);
    b.bar('dark', [0.2 * side, 0.665, z + 0.08], [0.2 * side, 0.665, z + 0.17], 0.105, 0.115, 20);
    b.bar('amber', [0.2 * side, 0.665, z + 0.16], [0.2 * side, 0.665, z + 0.184], 0.095, 0.09, 20);
  });
};
export const trailTail = (b: Bits, s: Shape): void => {
  const z = s.back;
  b.pipe('steel', [[-0.7, 0.36, z + 0.25], [-0.64, 0.42, z - 0.06], [-0.3, 0.42, z - 0.12], [0.3, 0.42, z - 0.12], [0.64, 0.42, z - 0.06], [0.7, 0.36, z + 0.25]], 0.024);
  b.box('red', 0.1, 0.09, 0.05, [0, 0.31, z - 0.09]);
  // Flaps behind the wheels, in the red of the gate.
  b.both((side) => b.box('red', 0.26, 0.3, 0.014, [side * (s.wheel.x + 0.02), 0.27, s.axles.rear - s.wheel.radius - 0.1], [0.12, 0, 0]));
};
/** Tubes along the sills, on brackets. */
export const trailRails = (b: Bits, s: Shape): void => b.both((side) => {
  const path = along(s, side);
  const [a, z] = [path[0], path[path.length - 1]];
  const x = side * (s.half + 0.07);
  b.pipe('steel', [[a.x - side * 0.05, s.sill + 0.02, a.z], [x, s.sill, a.z - 0.12], [x, s.sill, z.z + 0.12], [z.x - side * 0.05, s.sill + 0.02, z.z]], 0.03);
  for (const t of [0.3, 0.7]) b.bar('steel', [x, s.sill, a.z + (z.z - a.z) * t], [x - side * 0.16, s.sill + 0.03, a.z + (z.z - a.z) * t], 0.018);
});
const FRONT: Record<string, Make> = {
  street(b, s) {
    const c = s.chin;
    b.run('paint', round(s, 1), [[-0.06, c + 0.12], [0.014, c + 0.1], [0.03, c + 0.02], [0.05, c - 0.035], [-0.12, c - 0.035]]);
    b.run('dark', round(s, 1), [[-0.05, c - 0.03], [0.062, c - 0.034], [0.062, c - 0.05], [-0.15, c - 0.05]]);
  },
  pass(b, s) {
    const path = round(s, 1);
    const c = s.chin;
    b.run('paint', path, [[-0.12, 0.575], [0.016, 0.565], [0.032, 0.46], [0.034, 0.36], [0.06, 0.24], [0.075, c - 0.045], [-0.2, c - 0.045]]);
    b.run('mesh', within(path, 0.5), [[0.02, 0.385], [0.04, 0.38], [0.07, 0.215], [0.02, 0.21]]);
    b.run('paint', within(path, 0.5), [[0.02, 0.31], [0.062, 0.31], [0.068, 0.285], [0.02, 0.28]]);
    b.both((side) => {
      const bay = path.filter((p) => p.x * side > 0.56 && p.x * side < 0.82);
      if (bay.length > 1) b.run('mesh', bay, [[0.0, 0.37], [0.042, 0.365], [0.066, 0.225], [0.0, 0.22]]);
      // (Fins at each corner, one over the other.)
      for (const [y, long] of [[0.4, 0.2], [0.29, 0.26]]) {
        const p = path.find((q) => q.x * side > 0.7 && q.x * side < 0.86) ?? path[side > 0 ? 2 : path.length - 3];
        b.box('dark', long * 0.6, 0.014, 0.15, [p.x + p.nx * 0.06, y, p.z + p.nz * 0.06 - 0.02], [0.24, 0.62 * side, 0]);
      }
    });
    b.run('dark', path, [[-0.1, c - 0.04], [0.15, c - 0.04], [0.15, c - 0.062], [-0.2, c - 0.062]]);
    b.both((side) => b.bar('steel', [0.34 * side, c - 0.045, s.front + 0.17], [0.34 * side, 0.29, s.front + 0.04], 0.008));
    plate(b, path, 0.04, 0.46);
  },
  broad(b, s) {
    const path = round(s, 1);
    const c = s.chin;
    b.run('paint', path, [[-0.12, 0.59], [0.045, 0.585], [0.075, 0.55], [0.08, 0.2], [0.05, c - 0.05], [-0.2, c - 0.05]]);
    b.run('mesh', within(path, 0.5), [[0.04, 0.455], [0.086, 0.45], [0.09, 0.2], [0.04, 0.195]]);
    for (const y of [0.4, 0.33, 0.26]) b.run('steel', within(path, 0.48), [[0.06, y + 0.012], [0.1, y + 0.01], [0.1, y - 0.01], [0.06, y - 0.012]]);
    b.both((side) => {
      const p = path.find((q) => q.x * side > 0.55 && q.x * side < 0.74) ?? path[4];
      const at = (out: number, y: number): P => [p.x + p.nx * out, y, p.z + p.nz * out];
      b.bar('dark', at(0.05, 0.36), at(0.1, 0.36), 0.075, 0.075, 18);
      b.bar('lens', at(0.09, 0.36), at(0.112, 0.36), 0.055, 0.055, 18);
    });
    b.run('dark', path, [[-0.1, c - 0.045], [0.12, c - 0.045], [0.12, c - 0.075], [-0.2, c - 0.075]]);
    plate(b, path, 0.08, 0.52);
  },
  trail(b, s) {
    const path = round(s, 1);
    const c = s.chin;
    b.run('dark', path, [[-0.1, 0.5], [0.035, 0.49], [0.05, 0.42], [0.05, 0.34], [0.01, 0.27], [-0.2, 0.25]]);
    trailNose(b, s);
    plate(b, path, 0.075, 0.54);
  },
  smith(b, s) {
    const path = round(s, 1);
    const c = s.chin;
    const n = path.length - 1;
    // Five plates, the middle one over its neighbours, each beaten to the curve.
    for (const [from, to, out] of [[0, 0.24, 0.02], [0.76, 1, 0.02], [0.19, 0.42, 0.034], [0.58, 0.81, 0.034], [0.37, 0.63, 0.05]]) {
      const bit = path.slice(Math.round(from * n), Math.round(to * n) + 1);
      b.run('iron', bit, [[-0.08, 0.545], [out, 0.54], [out + 0.02, 0.4], [out + 0.035, c - 0.03], [-0.12, c - 0.03]]);
      for (const y of [0.5, c + 0.015]) rivets(b, bit, out + (y > 0.4 ? 0.01 : 0.034), y, 0.12);
    }
    b.run('mesh', within(path, 0.3), [[0.03, 0.36], [0.084, 0.355], [0.092, 0.25], [0.03, 0.245]]);
    for (let i = -3; i <= 3; i++) b.box('brass', 0.016, 0.115, 0.014, [i * 0.08, 0.302, path[path.length >> 1].z + 0.09]);
    plate(b, path, 0.066, 0.45);
  },
};
const REAR: Record<string, Make> = {
  street(b, s) {
    const c = s.hem;
    b.run('paint', round(s, -1), [[-0.06, c + 0.12], [0.012, c + 0.1], [0.026, c + 0.02], [0.03, c - 0.05], [-0.12, c - 0.05]]);
    b.run('dark', within(round(s, -1), 0.5), [[-0.05, c + 0.0], [0.036, c - 0.0], [0.038, c - 0.07], [-0.12, c - 0.07]]);
  },
  pass(b, s) {
    const path = round(s, -1);
    const c = s.hem;
    b.run('paint', path, [[-0.12, 0.6], [0.014, 0.59], [0.03, 0.5], [0.034, 0.36], [0.05, c - 0.07], [-0.2, c - 0.07]]);
    b.run('dark', within(path, 0.56), [[0.02, 0.33], [0.045, 0.325], [0.066, 0.2], [-0.25, 0.2]]);
    for (let i = -3; i <= 3; i++) b.box('dark', 0.014, 0.16, 0.3, [i * 0.155, 0.235, s.back + 0.03], [0.16, 0, 0]);
    b.both((side) => b.box('mesh', 0.02, 0.15, 0.12, [side * 0.79, 0.42, s.back + 0.16], [0, side * -0.55, 0]));
    plate(b, path, 0.032, 0.44);
  },
  broad(b, s) {
    const path = round(s, -1);
    const c = s.hem;
    b.run('paint', path, [[-0.12, 0.62], [0.05, 0.615], [0.075, 0.58], [0.075, 0.28], [0.045, c - 0.09], [-0.2, c - 0.09]]);
    b.run('dark', within(path, 0.5), [[0.05, 0.31], [0.083, 0.305], [0.07, 0.175], [-0.2, 0.17]]);
    b.both((side) => {
      for (const y of [0.52, 0.46]) b.box('dark', 0.2, 0.03, 0.02, [side * 0.62, y, path[Math.round(path.length * (side > 0 ? 0.22 : 0.78))].z - 0.085], [0, side * -0.3, 0]);
    });
    plate(b, path, 0.075, 0.44);
  },
  trail(b, s) {
    const path = round(s, -1);
    b.run('dark', path, [[-0.1, 0.52], [0.03, 0.51], [0.045, 0.45], [0.045, 0.37], [0.0, 0.3], [-0.2, 0.28]]);
    trailTail(b, s);
    plate(b, path, 0.05, 0.42);
  },
  smith(b, s) {
    const path = round(s, -1);
    const c = s.hem;
    const n = path.length - 1;
    for (const [from, to, out] of [[0, 0.3, 0.018], [0.7, 1, 0.018], [0.25, 0.75, 0.036]]) {
      const bit = path.slice(Math.round(from * n), Math.round(to * n) + 1);
      b.run('iron', bit, [[-0.08, 0.57], [out, 0.565], [out + 0.018, 0.45], [out + 0.026, c - 0.06], [-0.12, c - 0.06]]);
      for (const y of [0.53, c - 0.02]) rivets(b, bit, out + (y > 0.4 ? 0.008 : 0.026), y, 0.12);
    }
    plate(b, path, 0.05, 0.42);
  },
};

// ---- Skirts, on each side between the wheels.
const SIDES: Record<string, Make> = {
  street(b, s) {
    b.both((side) => b.run('paint', along(s, side), [[-0.05, s.sill + 0.09], [0.014, s.sill + 0.07], [0.035, s.sill - 0.03], [0.02, s.sill - 0.05], [-0.12, s.sill - 0.05]]));
  },
  pass(b, s) {
    b.both((side) => {
      b.run('paint', along(s, side), (t) => [[-0.05, s.sill + 0.16], [0.012, s.sill + 0.14], [0.05 + 0.03 * t, s.sill + 0.01], [0.055 + 0.03 * t, s.sill - 0.055], [-0.12, s.sill - 0.055]]);
      b.run('dark', along(s, side), [[-0.05, s.sill - 0.05], [0.13, s.sill - 0.052], [0.13, s.sill - 0.072], [-0.12, s.sill - 0.072]]);
      b.box('dark', 0.014, 0.13, 0.2, [side * (s.half + 0.12), s.sill + 0.0, s.axles.rear + s.wheel.radius + 0.2]);
    });
  },
  broad(b, s) {
    b.both((side) => {
      b.run('paint', along(s, side), [[-0.05, s.sill + 0.19], [0.06, s.sill + 0.18], [0.085, s.sill + 0.15], [0.085, s.sill - 0.03], [0.05, s.sill - 0.06], [-0.12, s.sill - 0.06]]);
      b.run('dark', along(s, side, 0.12), [[0.05, s.sill + 0.09], [0.092, s.sill + 0.088], [0.092, s.sill + 0.05], [0.05, s.sill + 0.048]]);
    });
  },
  trail(b, s) {
    trailRails(b, s);
    b.both((side) => {
      const path = along(s, side);
      b.run('dark', path, [[-0.04, s.sill + 0.12], [0.012, s.sill + 0.11], [0.012, s.sill - 0.02], [-0.1, s.sill - 0.02]]);
    });
  },
  smith(b, s) {
    b.both((side) => {
      const path = along(s, side);
      for (let i = 0; i < 4; i++) {
        const bit = path.slice(i * 2, i * 2 + 3);
        const out = i % 2 ? 0.036 : 0.022;
        b.run('iron', bit, [[-0.05, s.sill + 0.15], [out, s.sill + 0.145], [out + 0.014, s.sill - 0.045], [-0.12, s.sill - 0.045]]);
        for (const y of [s.sill + 0.115, s.sill - 0.012]) rivets(b, bit, out + 0.008, y, 0.13);
      }
    });
  },
};

// ---- Wheel arches: a hoop over each wheel.
/** `cut` is run round the wheel: how far from its middle, and how far out from the body's side. */
function hoop(b: Bits, stuff: Stuff, s: Shape, cut: Array<[number, number]>, square = 0, rivet = 0): void {
  for (const zc of [s.axles.front, s.axles.rear]) {
    const [from, to, n] = [-6, 186, 26];
    const flat: number[] = [];
    let last = s.half;
    for (let i = 0; i <= n; i++) {
      const a = THREE.MathUtils.degToRad(from + ((to - from) * i) / n);
      const r = s.wheel.radius + 0.15;
      const here = s.side(zc + Math.cos(a) * r, Math.min(s.wheel.radius + Math.sin(a) * r, s.wheel.radius + 0.42));
      if (here !== null && here > s.half * 0.82) last = here;
      flat.push(last);
    }
    const even = flat.map((_, i) => [-2, -1, 0, 1, 2].reduce((sum, d) => sum + flat[Math.min(n, Math.max(0, i + d))], 0) / 5);
    b.both((side) => {
      const at = (i: number, [r, out]: [number, number]): P => {
        const a = THREE.MathUtils.degToRad(from + ((to - from) * i) / n);
        // (Squared off: the hoop reaches further at its corners.)
        const corner = 1 + square * Math.sin(a * 2) ** 2 * (Math.sin(a) > 0 ? 1 : 0);
        return [side * (even[i] + out), s.wheel.radius + Math.sin(a) * r * corner, zc + Math.cos(a) * r * corner];
      };
      for (let k = 0; k < cut.length - 1; k++) {
        const [dr, dx] = [cut[k + 1][0] - cut[k][0], cut[k + 1][1] - cut[k][1]];
        const rows = [cut[k], cut[k + 1]].map((c) => Array.from({ length: n + 1 }, (_, i) => at(i, c)));
        const a0 = THREE.MathUtils.degToRad(from + 0.5 * ((to - from) / n));
        b.grid(stuff, rows, [side * -dr, dx * Math.sin(a0), dx * Math.cos(a0)]);
      }
      if (rivet) for (let i = 2; i < n - 1; i += 3) b.ball(stuff === 'dark' ? 'steel' : 'brass', at(i, [rivet, cut[1][1] * 0.75]), 0.012);
    });
  }
}
const ARCHES: Record<string, Make> = {
  flare: (b, s) => {
    const r = s.wheel.radius;
    hoop(b, 'paint', s, [[r + 0.19, -0.02], [r + 0.15, 0.008], [r + 0.08, 0.05], [r + 0.045, 0.062], [r + 0.04, 0.03], [r + 0.045, -0.06]]);
  },
  bolted: (b, s) => {
    const r = s.wheel.radius;
    hoop(b, 'dark', s, [[r + 0.165, -0.02], [r + 0.155, 0.014], [r + 0.11, 0.024], [r + 0.075, 0.085], [r + 0.04, 0.09], [r + 0.04, -0.06]], 0, r + 0.135);
  },
  box: (b, s) => {
    const r = s.wheel.radius;
    hoop(b, 'paint', s, [[r + 0.2, -0.03], [r + 0.185, 0.07], [r + 0.16, 0.1], [r + 0.05, 0.105], [r + 0.04, 0.095], [r + 0.04, -0.06]], 0.1);
  },
  smith: (b, s) => {
    const r = s.wheel.radius;
    hoop(b, 'iron', s, [[r + 0.15, -0.02], [r + 0.145, 0.03], [r + 0.06, 0.07], [r + 0.04, 0.07], [r + 0.04, -0.06]], 0, r + 0.12);
  },
};

// ---- Bonnets.
const BONNET: Record<string, Make> = {
  scoop(b, s) {
    const { from, to } = s.bonnet;
    const mid = from + (to - from) * 0.36;
    lying(b, 'paint', s, () => [-0.26, 0.26], mid - 0.26, mid + 0.3, (u, v) => 0.01 + 0.075 * Math.min(1, v * 1.5) * Math.min(1, Math.min(u, 1 - u) * 7));
    b.box('mesh', 0.42, 0.06, 0.02, [0, over(s, 0, mid + 0.3) + 0.042, mid + 0.302], [-0.12, 0, 0]);
  },
  vents(b, s) {
    const { from, to } = s.bonnet;
    const mid = from + (to - from) * 0.5;
    b.both((side) => {
      lying(b, 'dark', s, (v) => (side > 0 ? [0.2 + v * 0.06, 0.42 + v * 0.06] : [-0.42 - v * 0.06, -0.2 - v * 0.06]), mid - 0.22, mid + 0.2, () => 0.006, 4, 6);
      for (let i = 0; i < 4; i++) {
        const z = mid - 0.16 + i * 0.1;
        const x = side * (0.31 + (i / 4) * 0.06);
        b.box('paint', 0.2, 0.012, 0.07, [x, over(s, x, z) + 0.022, z], [-0.32, side * -0.12, side * -0.03]);
      }
    });
  },
  black(b, s) {
    const { from, to } = s.bonnet;
    lying(b, 'dark', s, (v) => [-(0.62 - 0.05 * v), 0.62 - 0.05 * v], from + 0.05, to - 0.16, () => 0.016, 14, 14);
    for (const x of [-0.28, 0.28]) b.bar('steel', [x, over(s, x, to - 0.24), to - 0.24], [x, over(s, x, to - 0.24) + 0.03, to - 0.24], 0.022);
  },
  louvre(b, s) {
    const { from, to } = s.bonnet;
    const [a, z] = [from + 0.12, to - 0.22];
    lying(b, 'iron', s, () => [-0.44, 0.44], a, z, () => 0.012, 10, 10);
    for (let i = 0; i < 5; i++) {
      const at = a + 0.12 + (i * (z - a - 0.24)) / 4;
      b.both((side) => b.box('iron', 0.3, 0.016, 0.08, [side * 0.19, over(s, side * 0.19, at) + 0.035, at], [-0.4, 0, side * -0.02]));
    }
    for (const x of [-0.4, 0.4]) for (let i = 0; i < 6; i++) {
      const at = a + 0.04 + (i * (z - a - 0.08)) / 5;
      b.ball('brass', [x, over(s, x, at) + 0.014, at], 0.014);
    }
  },
};

// ---- Wings.
/** A long thing across the car: `at` gives its middle for each place across (-1 to 1), `cut` its section, closed. */
function across(b: Bits, stuff: Stuff, half: number, at: (u: number) => { y: number; z: number }, cut: Array<[number, number]>, steps = 14): void {
  const loop = [...cut, cut[0]];
  const xs = Array.from({ length: steps + 1 }, (_, i) => -1 + (2 * i) / steps);
  const p = (u: number, [dz, dy]: [number, number]): P => [u * half, at(u).y + dy, at(u).z + dz];
  const [mz, my] = [cut.reduce((s, c) => s + c[0], 0) / cut.length, cut.reduce((s, c) => s + c[1], 0) / cut.length];
  for (let k = 0; k < loop.length - 1; k++) {
    const [ez, ey] = [(loop[k][0] + loop[k + 1][0]) / 2 - mz, (loop[k][1] + loop[k + 1][1]) / 2 - my];
    b.grid(stuff, [xs.map((u) => p(u, loop[k])), xs.map((u) => p(u, loop[k + 1]))], [0, ey, ez]);
  }
  for (const u of [-1, 1]) for (let k = 1; k < cut.length - 1; k++) b.grid(stuff, [[p(u, cut[0]), p(u, cut[k])], [p(u, cut[0]), p(u, cut[k + 1])]], [u, 0, 0]);
}
/** The cut through a blade: thick at the front, thin behind (the car's back is -z). */
const blade = (long: number, thick: number, tilt: number): Array<[number, number]> => ([[long / 2, 0], [long * 0.3, thick * 0.6], [-long / 2, thick * 0.3], [-long / 2, -thick * 0.1], [long * 0.25, -thick * 0.4]] as Array<[number, number]>).map(([z, y]) => [z * Math.cos(tilt) + y * Math.sin(tilt), y * Math.cos(tilt) - z * Math.sin(tilt)]);
const WING: Record<string, Make> = {
  duck(b, s, spec) {
    const z = s.deck.from + 0.12;
    across(b, 'paint', 0.665, (u) => ({ y: deck(s, spec, u * 0.665, z + 0.05) - 0.02 * u ** 4, z: z + 0.05 * u * u }), [[0.2, 0.0], [0.04, 0.04], [-0.12, 0.13], [-0.15, 0.12], [-0.11, -0.02], [0.16, -0.03]]);
  },
  blade(b, s, spec) {
    const z = s.deck.from + 0.12;
    const y = s.high + 0.02;
    across(b, 'dark', 0.78, () => ({ y, z }), blade(0.27, 0.04, 0.16));
    b.both((side) => {
      b.box('dark', 0.014, 0.2, 0.32, [side * 0.785, y - 0.03, z]);
      const foot = deck(s, spec, 0.42, z + 0.08);
      b.box('steel', 0.022, y - foot, 0.09, [side * 0.42, (y + foot) / 2 - 0.01, z + 0.05], [0.1, 0, 0]);
      b.box('steel', 0.08, 0.02, 0.18, [side * 0.42, foot + 0.01, z + 0.09]);
    });
  },
  double(b, s, spec) {
    const z = s.deck.from + 0.13;
    const foot = deck(s, spec, 0.5, z + 0.08);
    const y = foot + 0.3;
    across(b, 'paint', 0.76, () => ({ y, z }), blade(0.25, 0.045, 0.14));
    across(b, 'paint', 0.74, () => ({ y: y - 0.13, z: z + 0.08 }), blade(0.17, 0.03, 0.1));
    b.both((side) => {
      b.box('paint', 0.026, 0.24, 0.3, [side * 0.755, y - 0.07, z + 0.03]);
      b.box('dark', 0.03, y - foot, 0.11, [side * 0.5, (y + foot) / 2 - 0.015, z + 0.05]);
    });
  },
  swan(b, s, spec) {
    const z = s.deck.from + 0.08;
    const y = s.high - 0.06;
    across(b, 'dark', 0.8, () => ({ y, z }), blade(0.3, 0.04, 0.2));
    b.both((side) => {
      b.box('red', 0.014, 0.17, 0.34, [side * 0.805, y - 0.01, z]);
      const foot = deck(s, spec, 0.34, z + 0.3);
      b.pipe('steel', [[side * 0.34, foot, z + 0.34], [side * 0.34, foot + (y - foot) * 0.7, z + 0.27], [side * 0.34, y + 0.1, z + 0.14], [side * 0.34, y + 0.075, z + 0.03], [side * 0.34, y + 0.02, z]], 0.016);
    });
  },
  plank(b, s, spec) {
    const z = s.deck.from + 0.13;
    const foot = deck(s, spec, 0.45, z + 0.05);
    const y = foot + 0.17;
    across(b, 'wood', 0.74, () => ({ y, z }), [[0.13, -0.018], [0.13, 0.018], [-0.13, 0.05], [-0.13, 0.014]]);
    b.both((side) => {
      b.box('iron', 0.05, 0.02, 0.29, [side * 0.45, y + 0.032, z], [0.12, 0, 0]);
      b.box('iron', 0.04, 0.17, 0.03, [side * 0.45, y - 0.08, z + 0.08]);
      b.box('iron', 0.04, 0.17, 0.03, [side * 0.45, y - 0.07, z - 0.07]);
      for (const dz of [-0.09, 0.09]) b.ball('brass', [side * 0.45, y + 0.046 - dz * 0.12, z + dz], 0.014);
    });
  },
  gate(b, s, spec) {
    // The red gate on the pass, small: two leaning pillars, a tie between them, and a long top beam with turned-up ends.
    const z = s.deck.from + 0.13;
    const foot = deck(s, spec, 0.46, z);
    const y = foot + 0.42;
    b.both((side) => {
      b.bar('red', [side * 0.52, foot - 0.02, z], [side * 0.46, y, z], 0.034, 0.028, 14);
      b.bar('dark', [side * 0.522, foot - 0.02, z], [side * 0.516, foot + 0.045, z], 0.042, 0.042, 14);
    });
    across(b, 'red', 0.6, () => ({ y: y - 0.12, z }), [[0.022, -0.022], [0.022, 0.022], [-0.022, 0.022], [-0.022, -0.022]], 2);
    const lift = (u: number) => 0.075 * Math.abs(u) ** 2.6;
    across(b, 'red', 0.76, (u) => ({ y: y + 0.01 + lift(u), z }), [[0.08, -0.022], [0.09, 0.02], [-0.09, 0.02], [-0.08, -0.022]], 20);
    across(b, 'dark', 0.8, (u) => ({ y: y + 0.045 + lift(u), z }), [[0.11, -0.016], [0.1, 0.014], [0, 0.03], [-0.1, 0.014], [-0.11, -0.016]], 20);
    b.box('red', 0.05, 0.1, 0.03, [0, y - 0.05, z]);
  },
};

// ---- Roofs. (The load is roped to the middle of the roof: these keep to its front and back edges, or lie under it.)
const ROOF: Record<string, Make> = {
  vane(b, s) {
    const z = s.roof.from - 0.1;
    across(b, 'paint', 0.52, (u) => ({ y: over(s, u * 0.5, z) + 0.015, z: z + 0.07 * u * u }), [[0.12, -0.01], [0.0, 0.03], [-0.14, 0.05], [-0.15, 0.03], [0.05, -0.03]]);
  },
  rack(b, s) {
    const [a, z] = [s.roof.to - 0.12, s.roof.from + 0.0];
    const y = s.high + 0.05;
    b.both((side) => {
      b.box('iron', 0.028, 0.028, a - z, [side * 0.5, y, (a + z) / 2]);
      for (const at of [a - 0.08, z + 0.1]) b.box('iron', 0.03, 0.1, 0.03, [side * 0.5, y - 0.05, at]);
    });
    for (let i = 0; i < 6; i++) b.box('wood', 1.04, 0.022, 0.09, [0, y + 0.012, z + 0.06 + (i * (a - z - 0.12)) / 5]);
  },
  scoop(b, s) {
    const z = s.roof.to - 0.02;
    lying(b, 'paint', s, (v) => [-0.13 - 0.04 * v, 0.13 + 0.04 * v], z - 0.22, z + 0.06, (u, v) => 0.012 + 0.07 * v * Math.min(1, Math.min(u, 1 - u) * 6), 10, 8);
    b.box('mesh', 0.27, 0.056, 0.016, [0, over(s, 0, z + 0.06) + 0.04, z + 0.063]);
  },
  lamps(b, s) {
    const z = s.roof.to + 0.03;
    const y = s.high + 0.055;
    b.bar('dark', [-0.48, y - 0.06, z - 0.03], [0.48, y - 0.06, z - 0.03], 0.014);
    for (const x of [-0.36, -0.12, 0.12, 0.36]) {
      b.bar('dark', [x, y, z - 0.04], [x, y, z + 0.04], 0.07, 0.088, 18);
      b.bar('lens', [x, y, z + 0.035], [x, y, z + 0.052], 0.072, 0.066, 18);
    }
    b.both((side) => b.box('steel', 0.03, 0.09, 0.03, [side * 0.46, y - 0.08, z - 0.03]));
  },
  sign(b, s) {
    const z = s.roof.to - 0.0;
    const y = s.high + 0.065;
    b.box('dark', 0.5, 0.03, 0.17, [0, y - 0.07, z]);
    b.box('paper', 0.44, 0.13, 0.12, [0, y, z]);
    b.both((side) => b.box('red', 0.03, 0.135, 0.125, [side * 0.21, y, z]));
    // (A crate, drawn on its face: what she does for a living.)
    for (const [w, h, x, dy] of [[0.13, 0.012, 0, 0.032], [0.13, 0.012, 0, -0.032], [0.012, 0.076, -0.06, 0], [0.012, 0.076, 0.06, 0], [0.012, 0.064, 0, 0]] as const) b.box('red', w, h, 0.006, [x, y + dy, z + 0.062]);
  },
  lantern(b, s) {
    const z = s.roof.to + 0.02;
    const y = s.high + 0.1;
    b.bar('wood', [-0.56, y + 0.09, z], [0.56, y + 0.09, z], 0.014);
    b.both((side) => b.bar('wood', [side * 0.5, s.high - 0.06, z], [side * 0.5, y + 0.09, z], 0.014));
    for (const x of [-0.33, -0.11, 0.11, 0.33]) {
      const g = new THREE.SphereGeometry(0.07, 14, 9).scale(1, 0.95, 1).translate(x, y, z);
      b.add('paper', g);
      for (const dy of [-0.062, 0.062]) b.bar('dark', [x, y + dy - 0.008, z], [x, y + dy + 0.008, z], 0.034);
    }
  },
};

// ---- Pipes.
const pipeEnd = (b: Bits, stuff: Stuff, x: number, y: number, z: number, r: number, tilt = 0.1): void => {
  b.bar(stuff, [x, y, z + 0.3], [x, y + tilt * 0.12, z - 0.05], r, r * 1.05, 18);
  b.bar('dark', [x, y + tilt * 0.1, z - 0.04], [x, y + tilt * 0.12, z - 0.054], r * 0.82, r * 0.82, 18);
};
const EXHAUST: Record<string, Make> = {
  single: (b, s) => pipeEnd(b, 'steel', -0.52, s.hem - 0.02, s.back - 0.05, 0.072, 0.4),
  twin: (b, s) => b.both((side) => [0.42, 0.56].forEach((x) => pipeEnd(b, 'steel', side * x, s.hem - 0.02, s.back - 0.05, 0.05))),
  centre: (b, s) => b.both((side) => pipeEnd(b, 'steel', side * 0.075, s.hem - 0.0, s.back - 0.07, 0.062)),
  bamboo(b, s) {
    for (const x of [-0.58, -0.44]) {
      pipeEnd(b, 'copper', x, s.hem - 0.02, s.back - 0.07, 0.056, 0.3);
      for (const dz of [0.0, 0.12]) b.bar('copper', [x, s.hem - 0.02, s.back + dz - 0.06], [x, s.hem - 0.02, s.back + dz - 0.035], 0.066, 0.066, 18);
    }
  },
  side(b, s) {
    b.both((side) => {
      const x = side * (s.half + 0.055);
      const [a, z] = [s.axles.front - 0.62, s.axles.rear + 0.56];
      b.pipe('steel', [[x - side * 0.12, s.sill + 0.02, a], [x, s.sill + 0.02, a - 0.12], [x, s.sill + 0.02, z + 0.1], [x + side * 0.03, s.sill + 0.02, z]], 0.038);
      for (let i = 0; i < 5; i++) b.box('dark', 0.012, 0.03, 0.09, [x + side * 0.034, s.sill + 0.03, a - 0.3 - i * 0.14]);
    });
  },
};

// ---- Lamps that lift out of the bonnet.
const lids = (rise: number, lens: Stuff): Make => (b, s, spec) => {
  const at = spec.popups;
  if (!at) return;
  b.both((side) => {
    const x = side * at.x;
    const y = over(s, at.x, at.z);
    b.box('paint', at.wide, rise + 0.1, at.long, [x, y + rise / 2 - 0.05, at.z], [0.02, side * 0.1, 0]);
    b.box('dark', at.wide * 0.9, rise * 0.84, 0.012, [x + side * 0.011, y + rise / 2, at.z + at.long / 2 + 0.003], [0.02, side * 0.1, 0]);
    b.box(lens, at.wide * 0.76, rise * 0.62, 0.014, [x + side * 0.012, y + rise / 2, at.z + at.long / 2 + 0.008], [0.02, side * 0.1, 0]);
  });
};
const LAMPS: Record<string, Make> = { up: lids(0.115, 'lens'), sleepy: lids(0.06, 'lens'), yellow: lids(0.115, 'amber') };

/** The boot lid that closes the body where its own wing has been taken off. */
const cover: Make = (b, s, { lid }) => {
  if (!lid) return;
  const rows: P[][] = [];
  for (let j = -1; j <= 13; j++) {
    const row: P[] = [];
    for (let i = -1; i <= 17; i++) {
      const u = Math.min(1, Math.max(-1, (i / 16) * 2 - 1));
      // (Its front corners reach forward, to where the shoulders of the body begin.)
      const v = Math.min(1, Math.max(0, j / 12));
      const z = lid.front + 0.1 * u ** 4 + (lid.back - lid.front - 0.1 * u ** 4) * v;
      const side = i < 0 || i > 16;
      const x = u * lid.half * (1 - 0.09 * v ** 5);
      // (Its sides run out and down to the shoulders, over the edge the wing left there.)
      const shoulder = side && v < 0.9 ? Math.sign(u) * Math.max(Math.abs(x), (s.side(z, lid.high - 0.1) ?? 0) + 0.004) : x;
      row.push([shoulder, side ? lid.high - 0.1 : lidAt(s, lid, x, z) - (j < 0 ? 0.03 : j > 12 ? 0.075 : 0), z + 0.05 * u ** 8 * v]);
    }
    rows.push(row);
  }
  b.grid('paint', rows, [0, 0, -1]);
};
for (const [name, make] of Object.entries(WING)) WING[name] = (b, s, spec) => (cover(b, s, spec), make(b, s, spec));
WING.none = cover;

const MAKES: Partial<Record<LookName, Record<string, Make>>> = { front: FRONT, sides: SIDES, rear: REAR, arches: ARCHES, bonnet: BONNET, wing: WING, roof: ROOF, exhaust: EXHAUST, lamps: LAMPS };
/** The looks that are shapes, and not colours or numbers. */
export const SHAPED = Object.keys(MAKES) as LookName[];

/** Make one thing for one car, or nothing if there is nothing to make (what the car came with). */
export function bolt(look: LookName, name: string, shape: Shape, spec: CarSpec): Bits | null {
  const make = MAKES[look]?.[name];
  if (!make) return null;
  const bits = new Bits();
  make(bits, shape, spec);
  return bits;
}
