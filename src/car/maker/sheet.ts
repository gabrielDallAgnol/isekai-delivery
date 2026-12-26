import * as THREE from 'three';
import { weldedNormals } from '../../look/toon';
import { atOnce, type Steps } from '../../steps';
import { straighter, thinning } from '../thin';
import type { Beside } from '../thinBeside';
import { facing, meet, settle, type Skin, type V3 } from './skin';

/**
 * Panels cut from a skin (skin.ts). A joint is one curve on the skin; a panel is what lies inside a ring of joints. Two
 * panels that meet are cut along the very same curve, so nothing has to be made to fit, and the black line between
 * them is drawn along that curve too: it is a thin ribbon lying on the car, not a picture of a line.
 */
export type Path = V3[];
/** How a panel is looked at while it is cut: any two numbers that say where on it a place is, and the line of sight there. */
export interface View {
  to(p: V3): [number, number];
  sight(u: number, v: number): [V3, V3];
}
const unit = (v: V3): V3 => {
  const long = Math.hypot(...v);
  return [v[0] / long, v[1] / long, v[2] / long];
};
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Seen from far off in a direction. */
export function from(way: V3): View {
  const w = unit(way);
  const u = unit(cross(Math.abs(w[1]) > 0.95 ? [0, 0, -1] : [0, 1, 0], w));
  const v = cross(w, u);
  return { to: (p) => [dot(p, u), dot(p, v)], sight: (a, b) => [[u[0] * a + v[0] * b + w[0] * 3, u[1] * a + v[1] * b + w[1] * 3, u[2] * a + v[2] * b + w[2] * 3], [-w[0], -w[1], -w[2]]] };
}
/** Seen from all round an upright pole at `z`, on the side of the nose (1) or the tail (-1): for what goes round a corner. */
export function round(z: number, end: 1 | -1, far = 1): View {
  return {
    to: (p) => [Math.atan2(p[0], (p[2] - z) * end) * far, p[1]],
    sight(a, y) {
      const [s, c] = [Math.sin(a / far), Math.cos(a / far) * end];
      return [[s * 2.2, y, z + c * 2.2], [-s, 0, -c]];
    },
  };
}
export const VIEWS = { side: from([1, 0, 0]), front: from([0, 0, 1]), back: from([0, 0, -1]), top: from([0, 1, 0]) };

/** The place on the skin seen at a place in one of a drawing's views. */
export const seen = (skin: Skin) => ({
  side: (z: number, y: number): V3 => meet(skin, [1.6, y, z], [-1, 0, 0]),
  front: (x: number, y: number): V3 => meet(skin, [x, y, 3], [0, 0, -1]),
  back: (x: number, y: number): V3 => meet(skin, [x, y, -3], [0, 0, 1]),
  top: (x: number, z: number): V3 => meet(skin, [x, 2, z], [0, -1, 0]),
});

/** One clean curve on the skin through a few places: as smooth as the skin is, from wherever it is looked at. */
export function joint(skin: Skin, through: V3[], most = 0.045): Path {
  const bend = new THREE.CatmullRomCurve3(through.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const many = Math.max(2, Math.ceil(bend.getLength() / 0.006));
  const fine = bend.getSpacedPoints(many).map((p, i): V3 => (i === 0 ? through[0] : i === many ? through[through.length - 1] : settle(skin, [p.x, p.y, p.z])));
  // (Many places where it bends, few where it is straight.)
  const out: Path = [fine[0]];
  let [far, turned] = [0, 0];
  for (let i = 1; i < many; i++) {
    const [a, b, c] = [fine[i - 1], fine[i], fine[i + 1]];
    const [u, v] = [unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), unit([c[0] - b[0], c[1] - b[1], c[2] - b[2]])];
    far += 0.006;
    turned += Math.acos(Math.min(1, dot(u, v)));
    if (far > most || turned > 0.11) out.push(b), (far = turned = 0);
  }
  return [...out, fine[many]];
}
export const back = (path: Path): Path => [...path].reverse();
/** Paths laid end to end. */
export function chain(...paths: Path[]): Path {
  const out: Path = [];
  for (const path of paths) for (const p of path) if (!out.length || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1], p[2] - out[out.length - 1][2]) > 1e-5) out.push(p);
  return out;
}
/** A path moved sideways on the skin, to the left of the way it goes (as seen from outside). `by` may change along it, from 0 to 1. */
export function beside(skin: Skin, path: Path, by: number | ((t: number) => number), ring = false): Path {
  return path.map((p, i) => {
    const n = path.length;
    const same = ring && Math.hypot(path[0][0] - path[n - 1][0], path[0][1] - path[n - 1][1], path[0][2] - path[n - 1][2]) < 1e-5;
    const a = path[i > 0 ? i - 1 : ring ? n - (same ? 2 : 1) : 0];
    const b = path[i < n - 1 ? i + 1 : ring ? (same ? 1 : 0) : n - 1];
    const along = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const out = cross(facing(skin, p), along);
    const far = typeof by === 'number' ? by : by(i / (n - 1));
    return settle(skin, [p[0] + out[0] * far, p[1] + out[1] * far, p[2] + out[2] * far]);
  });
}

/** What a place on a panel is: the car's paint, or a colour of its own that no spray gun changes. */
export interface Stuff {
  paint: number;
  colour: THREE.Color;
  /** 1 for glass, which shines as glass does; 2 for metal. */
  glass: number;
}
const stuff = (hex: number, paint = 0, glass = 0): Stuff => ({ paint, colour: new THREE.Color(hex), glass });
export const STUFF = {
  paint: stuff(0xc94539, 1),
  /** The car's paint in the shade: in a hollow. */
  shade: stuff(0x140c0c, 0.5),
  glass: stuff(0x232a31, 0, 1),
  frame: stuff(0x2f2e30),
  pillar: stuff(0x4a4845),
  dark: stuff(0x141316),
  under: stuff(0x1b191b),
  plate: stuff(0xd9d8d0),
  steel: stuff(0x9ba0a4, 0, 2),
  /** The town smith's: plates beaten black, and what holds them. */
  iron: stuff(0x4d5359, 0, 2),
  brass: stuff(0xc99b45, 0, 2),
  lens: stuff(0xc9ccca),
  lensCore: stuff(0xf1f1ec),
  yellow: stuff(0xe9ae35),
  yellowCore: stuff(0xffdc7c),
  /** The dark red glass over the tail lamps. */
  lamp: stuff(0x5e1512, 0.22),
  red: stuff(0xa3191b),
  redCore: stuff(0xe0342f),
  amber: stuff(0x8a5a50),
  mirror: stuff(0x54616c, 0, 1),
} satisfies Record<string, Stuff>;

export type Side = 1 | -1;
export interface Laid {
  skin: Skin;
  as: Stuff;
  /** Which sides of the car it is on: both, unless said. */
  sides?: Side[];
  /** Sunk below the skin by so much (or standing proud of it, less than nothing). */
  deep?: number;
  /** How big its faces are, metres: along the view, and up it. */
  cell?: [number, number];
  /** Its edge is not one that can be seen by opening something. */
  inlaid?: boolean;
}

/**
 * The same faces for a car that is driven, over the same corners: as many as can be told apart from the camera behind it,
 * which is never nearer than a few metres. On the road a dot of the picture is 5 mm of the car at the least.
 */
export interface Lighter {
  skin: ArrayLike<number>;
  ink: ArrayLike<number>;
  /** The lines along its joints, over their own corners. */
  line: ArrayLike<number>;
}
export const LIGHTER = { skin: { within: 0.002, alike: 0.9995 }, ink: { within: 0.002, alike: 0.9 }, line: 0.0004 };

/** What has been cut so far, laid together: panels, and the lines along their joints. */
export class Sheet {
  private at: number[] = [];
  private face: number[] = [];
  private tint: number[] = [];
  private glass: number[] = [];
  private index: number[] = [];
  /** Which faces have the ink of the car's outline round them, and which way each corner is moved out for it. */
  private inked: number[] = [];
  private swell: number[] = [];
  /** The cut edges of its panels, turned in by the thickness of a door: only seen when something stands open. */
  private edges: number[] = [];
  private lineAt: number[] = [];
  private lineOut: number[] = [];
  private lineIndex: number[] = [];

  corner(p: V3, n: V3, as: Stuff, swell = n): number {
    this.at.push(...p);
    this.face.push(...n);
    this.swell.push(...swell);
    this.tint.push(as.colour.r, as.colour.g, as.colour.b, as.paint);
    this.glass.push(as.glass);
    return this.at.length / 3 - 1;
  }
  /** One face, turned to look the way its corners say. */
  triangle(a: number, b: number, c: number, ink = false): void {
    const p = (i: number): V3 => [this.at[i * 3], this.at[i * 3 + 1], this.at[i * 3 + 2]];
    const [pa, pb, pc] = [p(a), p(b), p(c)];
    const n = cross([pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]]);
    if (Math.hypot(...n) < 1e-9) return;
    const out = [0, 1, 2].reduce((sum, k) => sum + n[k] * (this.face[a * 3 + k] + this.face[b * 3 + k] + this.face[c * 3 + k]), 0);
    const face = out >= 0 ? [a, b, c] : [a, c, b];
    this.index.push(...face);
    // (A sliver that stands on its edge has no ink: moved out, it would come up through the panel beside it as a scratch.)
    if (ink && Math.abs(out) > 1.8 * Math.hypot(...n)) this.inked.push(...face);
  }
  /** A panel: what lies inside a ring, less what lies inside each of `holes`. */
  panel(ring: Path, view: View, { skin, as, sides = [1, -1], deep = 0, cell = [0.06, 0.035], inlaid = false }: Laid, holes: Path[] = []): void {
    if (!deep && !inlaid) for (const s of sides) this.thicken(ring, skin, s);
    let flat = ring.map((p): Corner => [...view.to(p), p]);
    if (Math.hypot(flat[0][0] - flat[flat.length - 1][0], flat[0][1] - flat[flat.length - 1][1]) < 1e-6) flat.pop();
    // (A hole is joined to the ring by a cut with no width, so that all of it is one outline.)
    for (const hole of holes) flat = bridge(flat, hole.map((p): Corner => [...view.to(p), p]));
    const [us, vs] = [flat.map((c) => c[0]), flat.map((c) => c[1])];
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    // (On the car's middle line a face must end just there: the grid is laid from u = 0.)
    const [i0, i1, j0, j1] = [Math.floor(u0 / cell[0] + 1e-6), Math.ceil(u1 / cell[0] - 1e-6), Math.floor(v0 / cell[1]), Math.ceil(v1 / cell[1])];
    const known = new Map<string, number[]>();
    const place = ([u, v, p]: Corner): number[] => {
      const id = `${Math.round(u * 1e5)},${Math.round(v * 1e5)}`;
      const had = known.get(id);
      if (had) return had;
      const on = p ?? meet(skin, ...view.sight(u, v));
      const n = facing(skin, on);
      const q: V3 = [on[0] - n[0] * deep, on[1] - n[1] * deep, on[2] - n[2] * deep];
      const made = sides.map((s) => this.corner([q[0] * s, q[1], q[2]], [n[0] * s, n[1], n[2]], as));
      known.set(id, made);
      return made;
    };
    for (let i = i0; i < i1; i++) {
      const slab = clip(clip(flat, 0, i * cell[0], 1), 0, (i + 1) * cell[0], -1);
      if (slab.length < 3) continue;
      for (let j = j0; j < j1; j++) {
        const bit = tidy(clip(clip(slab, 1, j * cell[1], 1), 1, (j + 1) * cell[1], -1));
        if (bit.length < 3) continue;
        const faces = bit.length === 4 && round4(bit) ? this.halves(bit.map((c) => place(c)[0])) : THREE.ShapeUtils.triangulateShape(bowed(bit), []);
        for (const [a, b, c] of faces) {
          const [pa, pb, pc] = [bit[a], bit[b], bit[c]];
          if (Math.abs((pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1])) < 1e-13) continue;
          const [ka, kb, kc] = [place(pa), place(pb), place(pc)];
          sides.forEach((_, s) => this.triangle(ka[s], kb[s], kc[s], !deep));
        }
      }
    }
  }
  private thicken(ring: Path, skin: Skin, s: Side): void {
    const same = Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1], ring[0][2] - ring[ring.length - 1][2]) < 1e-5;
    const path = same ? ring : [...ring, ring[0]];
    const inner = path.map((p): V3 => { const n = facing(skin, p); return [p[0] - n[0] * 0.035, p[1] - n[1] * 0.035, p[2] - n[2] * 0.035]; });
    for (let i = 0; i + 1 < path.length; i++) {
      // (There is no edge along the middle of the car.)
      if (path[i][0] < 1e-6 && path[i + 1][0] < 1e-6) continue;
      for (const [x, y, z] of [path[i], path[i + 1], inner[i], path[i + 1], inner[i + 1], inner[i]]) this.edges.push(x * s, y, z);
    }
  }
  /** Which way to cut a four-cornered face: between the two corners that look most alike, so that light has a clean edge on it. */
  private halves(k: number[]): number[][] {
    const alike = (a: number, b: number) => [0, 1, 2].reduce((sum, n) => sum + this.face[a * 3 + n] * this.face[b * 3 + n], 0);
    return alike(k[0], k[2]) >= alike(k[1], k[3]) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
  }
  /** A strip between two paths of the same length. `across`: which way it looks, if not the way the skin does. */
  strip(one: Path, two: Path, { skin, as, sides = [1, -1], deep = 0 }: Laid, across?: (t: number) => V3, rows = 1, ink = false): void {
    for (const s of sides) {
      const ids = Array.from({ length: rows + 1 }, (_, r) =>
        one.map((a, i) => {
          const b = two[i];
          const t = r / rows;
          let p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
          if (!across && r > 0 && r < rows) p = settle(skin, p);
          const n = across ? across(i / (one.length - 1)) : facing(skin, p);
          // (Along the edge it hangs from, its ink goes the way that panel's does, or the outline would open there.)
          const swell = ink && r === 0 ? facing(skin, a) : undefined;
          return this.corner([(p[0] - n[0] * deep) * s, p[1] - n[1] * deep, p[2] - n[2] * deep], [n[0] * s, n[1], n[2]], as, swell && [swell[0] * s, swell[1], swell[2]]);
        })
      );
      for (let r = 0; r < rows; r++) {
        for (let i = 0; i + 1 < one.length; i++) {
          this.triangle(ids[r][i], ids[r][i + 1], ids[r + 1][i], ink);
          this.triangle(ids[r][i + 1], ids[r + 1][i + 1], ids[r + 1][i], ink);
        }
      }
    }
  }
  /** A plain solid, given whole; or its likeness for the other side of the car. Its stuff may change from corner to corner. */
  solid(geometry: THREE.BufferGeometry, as: Stuff | ((at: V3) => Stuff), other = false, ink = true): void {
    const s = other ? -1 : 1;
    const [at, n] = [geometry.getAttribute('position'), geometry.getAttribute('normal')];
    const out = weldedNormals(geometry).getAttribute('normal');
    const first = this.at.length / 3;
    for (let i = 0; i < at.count; i++) this.corner([at.getX(i) * s, at.getY(i), at.getZ(i)], [n.getX(i) * s, n.getY(i), n.getZ(i)], typeof as === 'function' ? as([at.getX(i), at.getY(i), at.getZ(i)]) : as, [out.getX(i) * s, out.getY(i), out.getZ(i)]);
    const { index } = geometry;
    const which = (i: number) => first + (index ? index.getX(i) : i);
    for (let i = 0; i < (index ? index.count : at.count); i += 3) {
      const face = [which(i), which(i + (other ? 2 : 1)), which(i + (other ? 1 : 2))];
      this.index.push(...face);
      if (ink) this.inked.push(...face);
    }
  }
  /** A line of ink along a path. `wide` is all its width, metres. */
  line(path: Path, skin: Skin, wide = 0.0065, sides: Side[] = [1, -1], deep = 0): void {
    for (const s of sides) {
      const first = this.lineAt.length / 3;
      path.forEach((p, i) => {
        const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
        const n = facing(skin, p);
        const across = unit(cross(n, unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])));
        const lift = 0.0016 - deep;
        const q: V3 = [(p[0] + n[0] * lift) * s, p[1] + n[1] * lift, p[2] + n[2] * lift];
        for (const way of [1, -1]) {
          this.lineAt.push(...q);
          this.lineOut.push(across[0] * way * s * wide * 0.5, across[1] * way * wide * 0.5, across[2] * way * wide * 0.5);
        }
        if (i > 0) {
          const k = first + i * 2;
          this.lineIndex.push(k - 2, k - 1, k, k - 1, k + 1, k);
        }
      });
    }
  }
  /** Take in what another sheet has. */
  add(other: Sheet): void {
    const [first, line] = [this.at.length / 3, this.lineAt.length / 3];
    const all = (into: number[], more: number[], by = 0) => {
      for (let i = 0; i < more.length; i++) into.push(more[i] + by);
    };
    all(this.at, other.at);
    all(this.face, other.face);
    all(this.tint, other.tint);
    all(this.glass, other.glass);
    all(this.index, other.index, first);
    all(this.swell, other.swell);
    all(this.inked, other.inked, first);
    all(this.edges, other.edges);
    all(this.lineAt, other.lineAt);
    all(this.lineOut, other.lineOut);
    all(this.lineIndex, other.lineIndex, line);
  }
  /** How many corners it has. */
  get corners(): number {
    return this.at.length / 3;
  }
  get lineCorners(): number {
    return this.lineAt.length / 3;
  }
  private light: Lighter | null = null;
  /** Whether that has been worked out. */
  get isLighter(): boolean {
    return !!this.light || !this.index.length;
  }
  /** Its faces for the road, worked out once: some milliseconds. (It is asked of a sheet that nothing is added to any more.) */
  lighter(): Lighter {
    return (this.light ??= atOnce(this.lighten()));
  }
  /** The same, a little at a time. */
  *lighten(): Steps<Lighter> {
    return (this.light ??= { skin: yield* thinning(this.at, this.face, this.index, LIGHTER.skin), ink: yield* thinning(this.at, this.swell, this.inked, LIGHTER.ink), line: straighter(this.lineAt, this.lineOut, this.lineIndex, LIGHTER.line) });
  }
  /** The same, worked out beside the page. (If nobody can, it is left to whoever asks for it.) */
  async lightenBeside(beside: Beside): Promise<void> {
    if (this.isLighter) return;
    const [skin, ink] = await Promise.all([beside(this.at, this.face, this.index, LIGHTER.skin), beside(this.at, this.swell, this.inked, LIGHTER.ink)]);
    if (skin && ink) this.light ??= { skin, ink, line: straighter(this.lineAt, this.lineOut, this.lineIndex, LIGHTER.line) };
  }
  /** The same, turned or moved on the left side of the car, and its mirror image on the right. */
  turned(by: THREE.Matrix4): Sheet {
    const out = new Sheet();
    out.add(this);
    const other = new THREE.Matrix4().makeScale(-1, 1, 1);
    const right = other.clone().multiply(by).multiply(other);
    const v = new THREE.Vector3();
    const move = (list: number[], at: number[], way: boolean): number[] => {
      const moved: number[] = [];
      for (let i = 0; i < list.length; i += 3) {
        const m = at[i] < 0 ? right : by;
        v.set(list[i], list[i + 1], list[i + 2]);
        if (way) v.transformDirection(m).multiplyScalar(Math.hypot(list[i], list[i + 1], list[i + 2]));
        else v.applyMatrix4(m);
        moved.push(v.x, v.y, v.z);
      }
      return moved;
    };
    [out.face, out.swell, out.at] = [move(out.face, out.at, true), move(out.swell, out.at, true), move(out.at, out.at, false)];
    [out.lineOut, out.lineAt, out.edges] = [move(out.lineOut, out.lineAt, true), move(out.lineAt, out.lineAt, false), move(out.edges, out.edges, false)];
    return out;
  }
  skinGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.face, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.at.length / 3) * 2).fill(0.5), 2));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.tint, 4));
    g.setAttribute('aGlass', new THREE.Float32BufferAttribute(this.glass, 1));
    g.setIndex(this.index);
    return g;
  }
  /** The same corners as the skin's, to be drawn a little larger and dark behind it. */
  inkGeometry(skin: THREE.BufferGeometry): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', skin.getAttribute('position'));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.swell, 3));
    g.setIndex(this.inked);
    return g;
  }
  edgeGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.edges, 3));
    g.computeVertexNormals();
    return g;
  }
  lineGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.lineAt, 3));
    g.setAttribute('aOut', new THREE.Float32BufferAttribute(this.lineOut, 3));
    g.setIndex(this.lineIndex);
    return g;
  }
}

/** A corner of a flat outline, with its place on the skin if that is known already. */
type Corner = [number, number, V3?];
/** What of an outline lies on one side of a line of the grid. */
function clip(poly: Corner[], k: 0 | 1, at: number, way: 1 | -1): Corner[] {
  const out: Corner[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i], poly[(i + 1) % poly.length]];
    const [da, db] = [(a[k] - at) * way, (b[k] - at) * way];
    if (da >= 0) out.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) {
      const t = da / (da - db);
      const c: Corner = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      c[k] = at;
      // (Between two near places on a joint it lies on the straight line between them, as it does for the panel on the
      // other side, whose cells cut the joint elsewhere. Settled on the skin, each would leave the other by a hair.)
      const [p, q] = [a[2], b[2]];
      if (p && q && Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.0075) c[2] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      out.push(c);
    }
  }
  return out;
}
/** Without corners that are said twice running. */
function tidy(poly: Corner[]): Corner[] {
  return poly.filter((c, i) => {
    const d = poly[(i + 1) % poly.length];
    return Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) > 1e-7;
  });
}
const round4 = (p: Corner[]): boolean => {
  const turns = p.map((b, i) => {
    const [a, c] = [p[(i + 3) % 4], p[(i + 1) % 4]];
    const turn = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    return Math.abs(turn) < 1e-10 ? 0 : Math.sign(turn);
  });
  return turns[0] !== 0 && turns.every((t) => t === turns[0]);
};
/**
 * A face's corners, to be cut into triangles. Close places in a row along a joint are laid on the straight line between
 * the first and the last of them and drawn in by a hair, so that every one of them is joined to the far side of the face.
 * Left as they are, a straight row would be left out, and a curved one cut into slivers out of three of its own places:
 * those stand across the skin like a small ledge, and from above or below the car shows a crack there.
 */
function bowed(p: Corner[]): THREE.Vector2[] {
  const n = p.length;
  const flat = p.map(([u, v]) => new THREE.Vector2(u, v));
  const gentle = p.map((b, i) => {
    const [a, c] = [p[(i + n - 1) % n], p[(i + 1) % n]];
    const [x0, y0, x1, y1] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
    const [turn, on, l0, l1] = [Math.abs(x0 * y1 - y0 * x1), x0 * x1 + y0 * y1, Math.hypot(x0, y0), Math.hypot(x1, y1)];
    return on > 0 && (turn < 1e-7 * (l0 + l1) || (!!b[2] && l0 < 0.0075 && l1 < 0.0075 && turn < 0.2 * l0 * l1));
  });
  const first = gentle.indexOf(false);
  if (first < 0 || !gentle.includes(true)) return flat;
  const inward = Math.sign(area(p));
  for (let k = 0; k < n; k++) {
    const from = (first + k) % n;
    if (gentle[from]) continue;
    let many = 1;
    while (gentle[(from + many) % n]) many++;
    if (many === 1) continue;
    const [a, c] = [p[from], p[(from + many) % n]];
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [x, y] = [(c[0] - a[0]) / long, (c[1] - a[1]) / long];
    const off = (q: Corner): number => ((q[1] - a[1]) * x - (q[0] - a[0]) * y) * inward;
    const row = Array.from({ length: many - 1 }, (_, m) => (from + m + 1) % n);
    // (Not where the face is so thin that its far side would be in the way.)
    const far = p.filter((q, i) => q !== a && q !== c && !row.includes(i)).map(off);
    if (far.some((d) => d < 2 * Math.max(...row.map((i) => Math.abs(off(p[i])))) + 2e-5)) continue;
    for (const i of row) {
      const t = ((p[i][0] - a[0]) * x + (p[i][1] - a[1]) * y) / long;
      const by = 4e-5 * t * (1 - t) * inward;
      flat[i].set(a[0] + x * long * t - y * by, a[1] + y * long * t + x * by);
    }
  }
  return flat;
}
const area = (p: Corner[]): number => p.reduce((sum, a, i) => sum + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) / 2;
function bridge(ring: Corner[], hole: Corner[]): Corner[] {
  let h = hole;
  if (Math.hypot(h[0][0] - h[h.length - 1][0], h[0][1] - h[h.length - 1][1]) < 1e-6) h = h.slice(0, -1);
  if (Math.sign(area(h)) === Math.sign(area(ring))) h = [...h].reverse();
  let best: [number, number, number] = [0, 0, Infinity];
  ring.forEach((a, i) => h.forEach((b, j) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < best[2]) best = [i, j, d]; }));
  const [i, j] = best;
  return [...ring.slice(0, i + 1), ...h.slice(j), ...h.slice(0, j + 1), ...ring.slice(i)];
}
