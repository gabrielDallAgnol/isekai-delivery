import * as THREE from 'three';
import { Bits, trailNose, trailTail, trailRails, type P, type Station, type Stuff } from './kit';
import type { Shape } from './measure';
import type { LookName, Wears } from './wardrobe';

/**
 * Body kits that are part of the car and not stuck on it (docs/car.md, "Kits that keep her shape"). Three rules, read
 * off how the kits of the old street racers sat on their cars:
 *
 *   A kit panel takes the place of a panel. It begins on the joint the design already has (JOINT below), level with
 *   the body there, and only leaves the body's shape as it goes down from it. The body behind it is drawn in, so
 *   nothing shows through.
 *   A wide arch is the body itself, swollen (`swell`). The lines drawn on the car are looked up where a place was before
 *   it was swollen, so the door and the bumper keep their lines, bent over the new shape.
 *   Only a real cut in the body gets a line the design does not have, and it is then drawn as one (linework.ts).
 *
 * Every joint is a black line: `aSeam` is 1 on a panel's edge and falls to nothing 5 cm in, and the shader inks it.
 * In the body's metres: nose +z, left +x, up +y.
 */

type Line = Array<[number, number]>;
const DEG = THREE.MathUtils.degToRad(1);
/** A curve through points that never swings past them (a monotone cubic). */
function curve(pts: Line): (u: number) => number {
  const n = pts.length - 1;
  const slope = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const lean = pts.map((_, i) => (i === 0 ? slope[0] : i === n ? slope[n - 1] : slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i])));
  return (u) => {
    if (u <= pts[0][0]) return pts[0][1];
    if (u >= pts[n][0]) return pts[n][1];
    let i = 0;
    while (u > pts[i + 1][0]) i++;
    const long = pts[i + 1][0] - pts[i][0];
    const t = (u - pts[i][0]) / long;
    return pts[i][1] * (1 + 2 * t) * (1 - t) ** 2 + lean[i] * long * t * (1 - t) ** 2 + pts[i + 1][1] * t * t * (3 - 2 * t) - lean[i + 1] * long * t * t * (1 - t);
  };
}

/** The door's edge, from the model sheet, as [z, y]: linework.ts draws it, and a skirt's top runs along its foot. */
export const DOOR: Line = [[0.575, 0.9], [0.63, 0.86], [0.663, 0.78], [0.674, 0.65], [0.67, 0.48], [0.655, 0.385], [0.61, 0.322], [0.54, 0.302], [0, 0.302], [-0.42, 0.302], [-0.515, 0.33], [-0.575, 0.405], [-0.605, 0.48], [-0.638, 0.62], [-0.657, 0.75], [-0.652, 0.87], [-0.62, 0.945]];
/** The joints of the design, from the model sheet. */
export const JOINT = {
  /**
   * The front bumper: level with the bonnet's edge across the nose, under each lamp's lid, and from the lid's outer
   * corner in one bend down to a straight line back to the arch, which it meets at `corner` (so far out from the middle).
   */
  nose: { arch: 0.569, level: 0.66, corner: 0.8 },
  /** The rear one: level under the lamps and round the corner to a straight upright cut at the lamps' edge, and from that level to the arch. */
  tail: { level: 0.648, cut: -1.99, arch: 0.486 },
  /** The crease along the car's foot, which is a skirt's top between the arch and the door. */
  crease: 0.48,
  /** The lower edges, where a lip goes on. */
  chin: 0.236,
  skirt: 0.228,
  hem: 0.262,
};
/** The lids over the headlamps as the sheet's front view has them, left one, [x, y] from the joint up and round to the joint again. Their outer edge is the bonnet's. */
export const LID: Line = [[0.422, 0.66], [0.423, 0.735], [0.428, 0.755], [0.445, 0.767], [0.56, 0.761], [0.716, 0.75], [0.703, 0.7], [0.69, 0.66]];
/** The front bumper's whole top edge from its corner to the middle, [x, y]: the bend, round under the lid, and level. */
export const NOSE_TOP: Line = [
  ...Array.from({ length: 10 }, (_, i): [number, number] => [0.8 - 0.109 * (1 - Math.cos((i / 9) * 90 * DEG)), 0.569 + 0.091 * Math.sin((i / 9) * 90 * DEG)]),
  [0.69, 0.66], [0.6885, 0.648], [0.684, 0.634], [0.674, 0.623], [0.658, 0.616], [0.62, 0.614], [0.58, 0.614], [0.54, 0.614], [0.5, 0.614], [0.458, 0.614], [0.44, 0.617], [0.428, 0.627], [0.423, 0.642], [0.422, 0.66],
  ...Array.from({ length: 12 }, (_, i): [number, number] => [0.4 * (1 - i / 11), 0.66]),
];
const NOSE_IN = [...NOSE_TOP].reverse();
/** Where the bonnet opens: along the same edge, as [x, z]. */
export const BONNET: Line = [[-0.72, 0.86], [0.72, 0.86], [0.722, 1.78], [0.69, 1.885], [0.6, 1.965], [0.4, 2.04], [0.2, 2.068], [-0.2, 2.068], [-0.4, 2.04], [-0.6, 1.965], [-0.69, 1.885], [-0.722, 1.78]];
const between = (line: Line, u: number): number => {
  if (u <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (u <= line[i][0]) return THREE.MathUtils.mapLinear(u, line[i - 1][0], line[i][0], line[i - 1][1], line[i][1]);
  return line[line.length - 1][1];
};
/** A skirt's top, front to back: [z, y], the lower part of the door's edge between two straight ends. */
const DOORSTEP: Line = (() => {
  const foot = DOOR.filter(([, y]) => y <= JOINT.crease);
  const bend = new THREE.CatmullRomCurve3(foot.map(([z, y]) => new THREE.Vector3(z, y, 0)), false, 'centripetal').getPoints(72).map((p): [number, number] => [p.x, p.y]);
  return [[foot[0][0] + 0.0005, JOINT.crease], ...bend, [foot[foot.length - 1][0] - 0.0005, JOINT.crease]];
})();
const DOORSTEP_UP = [...DOORSTEP].reverse();

const ease = THREE.MathUtils.smoothstep;
/** Where a panel stops short of a wheel: this far from its middle. */
const ARCH = 0.416;

// ---- The fair shape.
/*
 * The generated body is right to a centimetre or two and wavy within that, and a joint or an edge laid on it waves too:
 * an S where the design has one clean curve. So the car's sides, nose and tail are said here as such curves, read off the
 * body (each lies within about 1.5 cm of it) and drawn fair: seen from above, an end is one curve that only ever bends
 * one way (a superellipse); from the side, few points far apart. The body is moved on to them (`makeFair`) and every
 * panel is made on them, so the two meet along a clean line.
 */
/** Half the width at the middle, by height; and how much of it is gone further along. */
const SIDE = curve([[0.1, 0.8], [0.2, 0.812], [0.3, 0.834], [0.4, 0.853], [0.48, 0.871], [0.56, 0.88], [0.64, 0.885], [0.72, 0.887], [0.78, 0.885], [0.84, 0.879], [0.9, 0.858], [0.96, 0.82]]);
/** Its shoulder turns over sooner toward the nose: by how much sooner. */
const SHOULDER = curve([[-1.9, 0.1], [-0.9, 0], [0, 0.17], [0.5, 0.45], [1, 0.75], [1.4, 1.05]]);
const sideX = (z: number, y: number): number => SIDE(y > 0.72 ? 0.72 + (y - 0.72) * (1 + SHOULDER(z)) : y) - 0.006 * (z + 0.6) ** 2;
/** How far the nose and the tail reach beyond their axles, by height. The tail's bumper has a ledge, on which the lamps stand. */
const NOSE = curve([[0.1, 0.85], [0.2, 0.868], [0.3, 0.884], [0.4, 0.895], [0.5, 0.9], [0.56, 0.897], [0.6, 0.88], [0.64, 0.835], [0.68, 0.77], [0.72, 0.705], [0.76, 0.64], [0.8, 0.57]]);
const LAMPS = curve([[0.6, 0.84], [0.7, 0.8395], [0.8, 0.835], [0.92, 0.822]]);
const TAIL = curve([[0.1, 0.8], [0.2, 0.83], [0.3, 0.865], [0.4, 0.905], [0.5, 0.93], [0.58, 0.938], [0.61, 0.935], [0.628, 0.922], [0.64, 0.885], [0.648, 0.84]]);
/** How square its corners are: 2 is an oval. */
const SQUARE = { nose: 2.8, tail: 5.2, lamps: 7.8 };
interface Plan { x: number; z: number; n: number }
/** The outline of an end at a height, about its axle. `panel`: of the rear bumper, and not of the body that is behind and over it. */
function plan(s: Shape, end: 1 | -1, y: number, panel: boolean): Plan {
  if (end > 0) return { x: sideX(s.axles.front, y), z: NOSE(y), n: SQUARE.nose };
  const x = sideX(s.axles.rear, y) * 0.985;
  return panel ? { x, z: TAIL(y), n: SQUARE.tail + (SQUARE.lamps - SQUARE.tail) * ease(y, 0.62, 0.648) } : { x, z: LAMPS(y), n: SQUARE.lamps };
}
/** How far out that outline is, this way round (0 is square to the side); and at this far beyond the axle. */
const far = ({ x, z, n }: Plan, a: number): number => (Math.max(0, Math.cos(a) / x) ** n + Math.max(0, Math.sin(a) / z) ** n) ** (-1 / n);
const wide = ({ x, z, n }: Plan, dz: number): number => x * Math.max(0, 1 - (Math.min(dz, z) / z) ** n) ** (1 / n);
/** The side of the car anywhere along it. Beyond an axle it goes over into the outline of that end. */
const ENDS = 0.42;
function fairX(s: Shape, z: number, y: number, panel = false): number {
  const end = z > 0 ? 1 : -1;
  const dz = end > 0 ? z - s.axles.front : s.axles.rear - z;
  if (dz <= 0) return sideX(z, y);
  const t = ease(dz, 0, ENDS);
  return sideX(z, y) * (1 - t) + wide(plan(s, end, y, panel), dz) * t;
}
/** Move the body on to its fair shape, once, before anything is cut from it or put on it. Its places and facings are changed as they stand. */
export function makeFair(s: Shape, at: Float32Array, facing: Float32Array): void {
  for (let i = 0; i < at.length; i += 3) {
    const [x, y, z] = [at[i], at[i + 1], at[i + 2]];
    const way = x < 0 ? -1 : 1;
    const end = z > 0 ? 1 : -1;
    const dz = end > 0 ? z - s.axles.front : s.axles.rear - z;
    // (Where the top begins to turn over, the body is left as it is: lower toward the nose, whose bonnet falls.)
    const over = end > 0 ? 0.86 - 0.05 * ease(z, 0.2, 1.2) - 0.13 * ease(dz, 0.25, ENDS) : 0.86 + 0.01 * ease(dz, 0, ENDS);
    let much = (1 - ease(y, over, over + 0.07)) * (1 - ease(-facing[i + 1], 0.6, 0.85));
    if (much <= 0 && !(end < 0 && dz > ENDS && y > over && y < 0.98)) continue;
    const to: P = [x, y, z];
    let face: P;
    if (dz < ENDS) {
      const want = fairX(s, z, y);
      const off = Math.abs(x) - want;
      much *= 1 - ease(Math.abs(off), 0.045, 0.075);
      to[0] = way * want;
      const by = 0.01;
      face = [way, -(fairX(s, z, y + by) - fairX(s, z, y - by)) / (2 * by), -(fairX(s, z + by, y) - fairX(s, z - by, y)) / (2 * by)];
    } else {
      const shape = plan(s, end, y, false);
      const [r, a] = [Math.hypot(x, dz), Math.atan2(dz, Math.abs(x))];
      const want = far(shape, a);
      // (The old bumper's ledge stands well out from the lamps' plane, and all of it goes in behind the new one.)
      much *= r > want ? 1 - ease(r - want, end < 0 ? 0.13 : 0.06, end < 0 ? 0.17 : 0.1) : 1 - ease(want - r, 0.045, 0.08);
      to[0] = (x / r) * want;
      to[2] = (end > 0 ? s.axles.front : s.axles.rear) + ((dz * end) / r) * want;
      const swells = (far(plan(s, end, y + 0.01, false), a) - far(plan(s, end, y - 0.01, false), a)) / 0.02;
      const [u, w] = [(Math.cos(a) * want) / shape.x, (Math.sin(a) * want) / shape.z];
      const [gx, gz] = [u ** (shape.n - 1) / shape.x, w ** (shape.n - 1) / shape.z];
      // (Across the outline, and leaning as its reach changes with height.)
      face = [way * gx, -swells * (gx * Math.cos(a) + gz * Math.sin(a)), end * gz];
    }
    // (The light is given one level edge along the whole flank and across the tail, as the sheet has it: a side so nearly
    // upright is otherwise in two minds about it, and the edge wanders.)
    const flat = Math.hypot(face[0], face[2]) || 1;
    face = [face[0] / flat, face[1] / flat + THREE.MathUtils.clamp((y - 0.74) * 1.1, -0.12, 0.6) + (end < 0 && dz > ENDS ? Math.max(0, y - 0.87) * 7 : 0), face[2] / flat];
    const long = Math.hypot(...face);
    // (Over the tail that goes on a little higher than the shape does, up to the deck and the feet of the wing.)
    let light = much;
    if (end < 0 && dz > ENDS && y > over && y < 0.98) light = Math.max(much, (1 - ease(y, 0.94, 0.98)) * ease((facing[i] * face[0] + facing[i + 1] * face[1] + facing[i + 2] * face[2]) / long, 0.2, 0.5));
    if (light <= 0) continue;
    const blend = [0, 1, 2].map((k) => facing[i + k] * (1 - light) + (face[k] / long) * light);
    const whole = Math.hypot(...blend) || 1;
    for (let k = 0; k < 3; k++) {
      at[i + k] += (to[k] - at[i + k]) * much;
      facing[i + k] = blend[k] / whole;
    }
  }
}

/** Mark what is left of the body's own ragged edge round each wheel as the dark of the arch: the clean one lies over it. */
export function darkArches(s: Shape, at: ArrayLike<number>, faces: Float32Array): void {
  for (let i = 0; i < at.length; i += 3) if (Math.hypot(at[i + 2] - (at[i + 2] > 0 ? s.axles.front : s.axles.rear), at[i + 1] - s.wheel.radius) < 0.432) faces.set([0, -1, 0], i);
}

// ---- The body, swollen and drawn in.
interface Swell { front: number; rear: number; flat: number; to: number }
/** How far each arch stands out, how far from the wheel's middle it does so fully, and where it has come back to the body. */
const SWELLS: Record<string, Swell> = {
  flare: { front: 0.042, rear: 0.052, flat: 0.45, to: 0.72 },
  box: { front: 0.095, rear: 0.115, flat: 0.49, to: 0.72 },
  own: { front: 0, rear: 0, flat: 0.5, to: 0.51 },
  bolted: { front: 0.012, rear: 0.016, flat: 0.5, to: 0.7 },
  smith: { front: 0.012, rear: 0.016, flat: 0.5, to: 0.7 },
};
const FULL = new Set(['pass', 'broad', 'trail', 'smith']);
/** The body is drawn in behind a panel right from its joint, or its paint shows there: how far below it has begun to, and has. */
const SOON: [number, number] = [0, 0.03];
/** Behind a painted skirt a little later, or the foot of the door is drawn in with it. */
const LATER: [number, number] = [0.03, 0.08];
/** What of a car's dress changes its shape, or what is drawn on it. */
export type Cut = Pick<Wears, 'front' | 'sides' | 'rear' | 'arches' | 'exhaust'>;
export const cutOf = (w: Wears): Cut => ({ front: w.front, sides: w.sides, rear: w.rear, arches: w.arches, exhaust: w.exhaust });
export const hasFull = (option: string): boolean => FULL.has(option);
/** How much further out the wheels stand, to fill the arches. */
export const outBy = (arches: string, front: boolean): number => (SWELLS[arches]?.[front ? 'front' : 'rear'] ?? 0) * 0.75;

/** The top edge of the car's bumpers over a place: this far out, and this far along. */
const topOf = (end: 1 | -1, x: number, z: number): number => (end > 0 ? between(NOSE_IN, x) : z < JOINT.tail.cut ? JOINT.tail.level : JOINT.tail.arch);
const skirtTop = (option: string, z: number): number => (FULL.has(option) ? (z > DOORSTEP[0][0] || z < DOORSTEP_UP[0][0] ? JOINT.crease : between(DOORSTEP_UP, z)) : JOINT.skirt);
/** The lowest an edge is within a hand's breadth: the body is drawn in only where a panel surely covers it. */
const lowest = (top: (z: number) => number, z: number): number => Math.min(top(z), top(z - 0.05), top(z + 0.05));

/**
 * Move points to where the kit has them. `shell`: they are the body's own, which is also drawn in behind the panels that
 * cover it. `from` and `facing` are as the body was; `to` and `turned` are filled in.
 */
export function reshape(s: Shape, cut: Cut, shell: boolean, from: ArrayLike<number>, facing: ArrayLike<number> | null, to: Float32Array, turned: Float32Array | null): void {
  const swell = SWELLS[cut.arches];
  const sides = shell && cut.sides !== 'own';
  for (let i = 0; i < from.length; i += 3) {
    let [x, z] = [from[i], from[i + 2]];
    const y = from[i + 1];
    const off = Math.abs(x);
    const way = x < 0 ? -1 : 1;
    let [nx, ny, nz] = facing ? [facing[i], facing[i + 1], facing[i + 2]] : [0, 0, 0];
    const front = z > 0;
    const zc = front ? s.axles.front : s.axles.rear;
    const [dz, dy] = [z - zc, y - s.wheel.radius];
    const r = Math.hypot(dz, dy);
    if (swell && r < swell.to && off > 0.6) {
      const much = swell[front ? 'front' : 'rear'] * ease(off, 0.66, 0.8);
      const t = THREE.MathUtils.clamp((r - swell.flat) / (swell.to - swell.flat), 0, 1);
      x += way * much * (1 - t * t * (3 - 2 * t));
      // (A surface pushed outward by a height turns by how fast that height changes.)
      const falls = (much * -6 * t * (1 - t)) / (swell.to - swell.flat) / (r || 1);
      // (Less so up and down, or the light's level edge along the flank would dip and climb over each arch.)
      ny -= way * falls * dy * nx * 0.35;
      nz -= way * falls * dz * nx;
      const long = Math.hypot(nx, ny, nz) || 1;
      [nx, ny, nz] = [nx / long, ny / long, nz / long];
    }
    // (Its own ragged edge round each wheel goes in behind the clean one that is put there.)
    if (shell && off > 0.6 && r < 0.43) x -= way * 0.07 * (1 - ease(r, 0.37, 0.43));
    if (shell && Math.abs(dz) > 0.2 && dz > 0 === front) {
      const deep = 0.055 * ease(lowest((u) => (front ? topOf(1, u, 0) : topOf(-1, 0, u)), front ? Math.abs(from[i]) : from[i + 2]) - y, ...SOON) * ease(r, 0.4, 0.46);
      const long = Math.hypot(x, dz) || 1;
      x -= (x / long) * deep;
      z -= (dz / long) * deep;
    } else if (sides && Math.abs(from[i + 2]) < 0.95) x -= way * 0.05 * ease(lowest((u) => skirtTop(cut.sides, u), from[i + 2]) - y, ...(cut.sides === 'trail' || cut.sides === 'smith' ? SOON : LATER)) * ease(off, 0.6, 0.7) * ease(r, 0.4, 0.46);
    to[i] = x;
    to[i + 1] = y;
    to[i + 2] = z;
    if (turned) turned.set([nx, ny, nz], i);
  }
}

// ---- Cloth: a sheet of points with its inked edges, wearing the lines that are drawn on the car.
/** `facing` is which way it faces, where that is known better than its corners tell; `seam` says how far each point is from an edge that is inked, metres; `looks` which of the drawn views is seen there. */
function cloth(b: Bits, stuff: Stuff, rows: P[][], out: P, seam: (r: number, i: number) => number, looks: (r: number, i: number) => P, facing?: (r: number, i: number) => P): void {
  const one = new Bits();
  one.grid(stuff, rows, out);
  const [, g] = one.welded().next().value as [Stuff, THREE.BufferGeometry];
  // (The grid comes back with its corners laid out face by face, two faces to a square: found again by where they are.)
  const at = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const found = new Map<string, [number, P, P | undefined]>();
  const key = (x: number, y: number, z: number) => `${Math.fround(x)},${Math.fround(y)},${Math.fround(z)}`;
  rows.forEach((row, r) => row.forEach((p, i) => found.set(key(...p), [Math.max(0, 1 - seam(r, i) / 0.05), looks(r, i), facing?.(r, i)])));
  const [seams, faces] = [new Float32Array(at.count), new Float32Array(at.count * 3)];
  for (let k = 0; k < at.count; k++) {
    const [edge, face, turned] = found.get(key(at.getX(k), at.getY(k), at.getZ(k)))!;
    seams[k] = edge;
    faces.set(face, k * 3);
    if (turned) n.setXYZ(k, ...turned);
  }
  g.setAttribute('aSeam', new THREE.BufferAttribute(seams, 1));
  g.setAttribute('aFaces', new THREE.BufferAttribute(faces, 3));
  b.add(stuff, g, true);
}

/** How far a point is from a line of points. */
function toLine(p: P, line: P[]): number {
  const [a, b, near] = [new THREE.Line3(), new THREE.Vector3(...p), new THREE.Vector3()];
  let least = 9;
  for (let i = 1; i < line.length; i++) {
    a.start.set(...line[i - 1]);
    a.end.set(...line[i]);
    least = Math.min(least, a.closestPointToPoint(b, true, near).distanceTo(b));
  }
  return least;
}

type Profile = Array<[number, number]>;
/** How far out a panel stands, by how far down it is (0 at its joint, 1 at its foot). */
interface Panel { foot: number; out: Profile; stuff?: Stuff; /** From this way round to that (degrees from square to the side; 90 is the middle). */ part?: [number, number] }
/** Rows of a panel: close together at the joint, where it leaves the body and where its line is. */
const DOWN = [0, 0.018, 0.04, 0.08, 0.13, 0.2, 0.28, 0.37, 0.46, 0.55, 0.64, 0.73, 0.82, 0.91, 1];

const FINE = DOWN.flatMap((v, i) => (i ? [(v + DOWN[i - 1]) / 2, v] : [v]));
/** A bumper's: fine where the light's edge runs over it, under the joint, and wide apart on its plain lower half. */
const ROWS = [...FINE.filter((v) => v <= 0.28), 0.4, 0.55, 0.7, 0.85, 1];

/** One upright line of a bumper's points: where its top is, and which way round it stands at a height. */
interface Column { top: number; way: (y: number) => number }
/** The columns of half a bumper, from the arch to the middle, with one at every point where its joint turns. */
function columns(s: Shape, end: 1 | -1, option: string): Column[] {
  const at = (y: number) => plan(s, end, y, true);
  /** The way round to what is this far beyond the axle, and to what is this far out from the middle. */
  const beyond = (dz: number, y: number) => Math.atan2(dz, wide(at(y), dz));
  const across = (x: number, y: number) => { const { x: x0, z, n } = at(y); return Math.atan2(wide({ x: z, z: x0, n }, x), x); };
  const arch = (y: number) => beyond(Math.sqrt(Math.max(0.02, ARCH ** 2 - (y - s.wheel.radius) ** 2)), y);
  const run = (many: number, top: number, from: (y: number) => number, to: (y: number) => number, whole = true): Column[] => Array.from({ length: many + (whole ? 1 : 0) }, (_, i) => ({ top, way: (y) => from(y) + (to(y) - from(y)) * (i / many) }));
  const middle = () => 90 * DEG;
  if (option === 'street') return run(42, end > 0 ? JOINT.chin : JOINT.hem, arch, middle);
  if (end < 0) {
    // (A column to either side of the upright cut, a hair apart.)
    const cut = s.axles.rear - JOINT.tail.cut;
    return [...run(12, JOINT.tail.arch, arch, (y) => beyond(cut - 0.0004, y)), ...run(30, JOINT.tail.level, (y) => beyond(cut + 0.0004, y), middle)];
  }
  // (Below the joint each goes down, and those crowded together at the upright side of a lid spread out as they do.)
  let even = NOSE_TOP.map(([x]) => x);
  for (let n = 0; n < 12; n++) even = even.map((x, i) => (i && i < even.length - 1 ? (even[i - 1] + 2 * x + even[i + 1]) / 4 : x));
  const inner = NOSE_TOP.map(([x, top], i): Column => ({ top, way: (y) => across(Math.max(x + (even[i] - x) * ease(top - y, 0, 0.12), 1e-6), Math.max(y, 0.56)) }));
  return [...run(8, JOINT.nose.arch, arch, inner[0].way, false), ...inner];
}
/** A bumper: from its joint down to its foot, and round from one arch to the other. Gives back its foot, to hang things on. */
function bumper(b: Bits, s: Shape, end: 1 | -1, option: string, { foot, out, stuff = 'skin', part }: Panel): Station[] {
  const zc = end > 0 ? s.axles.front : s.axles.rear;
  const stands = curve(out);
  let half = columns(s, end, option);
  if (part) {
    // (A plate of it: the columns within it, and one at each end that is not an arch.)
    const [a0, a1] = [part[0] * DEG, part[1] * DEG];
    // (All the way down it: one that crosses the end's own would turn the plate inside out.)
    half = half.filter((c) => [c.top, foot].every((y) => c.way(y) >= a0 && c.way(y) <= a1 + 1e-6));
    if (part[0]) half.unshift({ top: half[0].top, way: () => a0 });
    if (part[1] < 90) half.push({ top: half[half.length - 1].top, way: () => a1 });
  }
  /** How far out it is this way round and at this height, under this column's top. */
  const reach = (c: Column, a: number, y: number): number => {
    // (In front how far it stands out goes by height alone, so that it is one surface under the turns of its edge.)
    const top = end > 0 && option !== 'street' ? JOINT.nose.level : c.top;
    return far(plan(s, end, y, true), a) + 0.007 + stands((top - y) / (top - foot));
  };
  const place = (side: number, c: Column, v: number, more = 0): P => {
    const y = c.top + (foot - c.top) * v;
    const a = c.way(y);
    const r = reach(c, a, y) + more;
    return [side * Math.cos(a) * r, y, zc + Math.sin(a) * r * end];
  };
  /** Which way it faces there: reckoned from the curves, so that the light runs evenly over it whatever its columns do. */
  const faces = (side: number, c: Column, v: number): P => {
    const y = c.top + (foot - c.top) * v;
    const a = c.way(y);
    const h = 0.004;
    const [r, round, up] = [reach(c, a, y), (reach(c, a + h, y) - reach(c, a - h, y)) / (2 * h), (reach(c, a, y + h) - reach(c, a, y - h)) / (2 * h)];
    const [across, along] = [Math.cos(a) + (round / r) * Math.sin(a), Math.sin(a) - (round / r) * Math.cos(a)];
    const long = Math.hypot(across, up, along);
    return [(side * across) / long, -up / long, (end * along) / long];
  };
  type Stand = [number, Column];
  const [left, right] = [half.map((c): Stand => [1, c]), [...half].reverse().map((c): Stand => [-1, c])];
  const strips = part && part[1] !== 90 ? [left, right] : [[...left, ...right.slice(1)]];
  for (const strip of strips) {
    const rows = ROWS.map((v) => strip.map(([side, c]) => place(side, c, v)));
    const last = strip.length - 1;
    const across = (r: number, i: number) => Math.min(Math.hypot(...rows[r][i].map((n, k) => n - rows[r][0][k]) as P), Math.hypot(...rows[r][i].map((n, k) => n - rows[r][last][k]) as P));
    const view = (r: number, i: number): P => ((end > 0 ? Math.abs(rows[r][i][0]) < JOINT.nose.corner : rows[r][i][2] < JOINT.tail.cut) ? [0, 0, end] : [Math.sign(rows[r][i][0]), 0, 0]);
    // (The upright cut goes on down to the hem, a joint like the others.)
    const cuts = end < 0 && option !== 'street' ? strip.flatMap(([, c], i) => (i && c.top !== strip[i - 1][1].top ? [rows.map((row) => row[i])] : [])) : [];
    cloth(b, stuff, rows, faces(...strip[0], 0), (r, i) => Math.min(toLine(rows[r][i], rows[0]), across(r, i), ...cuts.map((line) => toLine(rows[r][i], line) + 0.004)), view, (r, i) => faces(...strip[i], ROWS[r]));
    // Its thickness: in under the foot, and in at the arches.
    const under = strip.map(([side, c]) => { const p = place(side, c, 1, -0.1); return [p[0], p[1] + 0.004, p[2]] as P; });
    cloth(b, stuff, [rows[rows.length - 1], under], [0, -1, 0], () => 1, () => [0, -1, 0]);
    for (const i of [0, last]) cloth(b, stuff, [rows.map((row) => row[i]), rows.map((row): P => [row[i][0] * 0.9, row[i][1], row[i][2]])], [0, 0, -end], () => 0, () => [0, -1, 0]);
  }
  const all = strips.flat().map(([side, c]) => place(side, c, 1));
  return all.map((p, i) => {
    const [a, c] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]];
    const [tx, tz] = [c[0] - a[0], c[2] - a[2]];
    const long = Math.hypot(tx, tz) || 1;
    return { x: p[0], z: p[2], nx: (tz / long) * end, nz: (-tx / long) * end };
  });
}

/** A skirt on each side: from the design's joint under the door to its foot, arch to arch. Gives back the left one's foot. */
function skirt(b: Bits, s: Shape, option: string, { foot, out, stuff = 'skin' }: Panel, between01: [number, number] = [0, 1]): Station[] {
  // (Evenly along, and at every point of the joint's own line.)
  const [head, tail] = [s.axles.front - 0.4, s.axles.rear + 0.4];
  const [t0, t1] = between01;
  const own = FULL.has(option) ? DOORSTEP.map(([z]) => (z - head) / (tail - head)) : [];
  const line = [...Array.from({ length: 25 }, (_, i) => t0 + ((t1 - t0) * i) / 24), ...own.filter((t) => t > t0 && t < t1)].sort((a, c) => a - c).filter((t, i, all) => i === 0 || t - all[i - 1] > 1e-5);
  const stands = curve(out);
  const place = (t: number, v: number, way: number, more = 0): P => {
    let z = head + (tail - head) * t;
    const top = skirtTop(option, z);
    const y = top + (foot - top) * v;
    // (Its two ends are on the circles of the arches; from the door's edges on, its points spread out to meet them.)
    const gap = Math.sqrt(Math.max(0.02, ARCH ** 2 - (y - s.wheel.radius) ** 2));
    if (z > 0.7) z = THREE.MathUtils.mapLinear(z, 0.7, head, 0.7, s.axles.front - gap);
    if (z < -0.7) z = THREE.MathUtils.mapLinear(z, -0.7, tail, -0.7, s.axles.rear + gap);
    return [way * (sideX(z, y) + 0.006 + stands(1 - THREE.MathUtils.clamp((y - foot) / (Math.min(0.292, top) - foot), 0, 1)) + more), y, z];
  };
  b.both((way) => {
    const rows = FINE.map((v) => line.map((t) => place(t, v, way)));
    const last = line.length - 1;
    cloth(b, stuff, rows, [way, 0, 0], (r, i) => Math.min(toLine(rows[r][i], rows[0]), Math.abs(rows[r][i][2] - rows[r][0][2]), Math.abs(rows[r][i][2] - rows[r][last][2])), () => [way, 0, 0]);
    cloth(b, stuff, [rows[rows.length - 1], line.map((t) => place(t, 1, way, -0.12))], [0, -1, 0], () => 1, () => [0, -1, 0]);
    for (const i of [0, last]) cloth(b, stuff, [rows.map((row) => row[i]), rows.map((row): P => [row[i][0] * 0.9, row[i][1], row[i][2]])], [0, 0, i ? -1 : 1], () => 0, () => [0, -1, 0]);
  });
  return line.map((t) => { const p = place(t, 1, 1); return { x: p[0], z: p[2], nx: 1, nz: 0 }; });
}
const other = (path: Station[]): Station[] => path.map((p) => ({ ...p, x: -p.x, nx: -p.nx }));

/**
 * The edge of an arch: a true circle round each wheel, from the opening out to `to`. `cut`: how far from the wheel's
 * middle, and how far out. A painted one ends level on the joint of whatever panel is beside the wheel, which has the
 * opening's edge itself from there down; a bolted one (`over`) goes on over the panels to its foot.
 */
function lip(b: Bits, stuff: Stuff, s: Shape, kit: Cut, cut: Array<[number, number]>, over: boolean, bolts?: { stuff: Stuff; at: number; out: number; each: number }): void {
  const N = 46;
  [s.axles.front, s.axles.rear].forEach((zc, w) => b.both((way) => {
    const end = w ? -1 : 1;
    const skirted = FULL.has(kit.sides) ? JOINT.crease : null;
    const place = (i: number, [r, out]: [number, number]): P => {
      const down = (joint: number | null) => (over || joint === null ? -23 * DEG : Math.asin((joint - s.wheel.radius) / r));
      const [a0, a1] = [down(w ? JOINT.tail.arch : JOINT.nose.arch), 180 * DEG - down(skirted)];
      const a = a0 + ((a1 - a0) * i) / N;
      const [y, z] = [s.wheel.radius + Math.sin(a) * r, zc + end * Math.cos(a) * r];
      return [way * (fairX(s, z, y) + out), y, z];
    };
    const line = Array.from({ length: N + 1 }, (_, i) => i);
    // (Corners are kept hard by making each strip a cloth of its own, but the light is let run over the crown.)
    // (Past its edge it turns in, so that nothing is seen behind it where the car curves away.)
    const edge = cut[cut.length - 1][0];
    const rows = [...cut, [edge + 0.004, cut[cut.length - 1][1] - 0.05] as [number, number]].map((c) => line.map((i) => place(i, c)));
    cloth(b, stuff, rows, [way, 0, 0], (r) => (r < cut.length ? edge - cut[r][0] : 0), () => [0, 1, 0]);
    cloth(b, stuff, [rows[0], line.map((i) => place(i, [cut[0][0], cut[0][1] - 0.12]))], [0, 1, 0], () => 0, () => [0, -1, 0]);
    if (bolts) for (let i = 3; i < N - 2; i += bolts.each) b.ball(bolts.stuff, place(i, [bolts.at, bolts.out]), 0.011);
  }));
}

// ---- What hangs on them.
/** The part of a path within so far of the middle line. */
const middle = (path: Station[], x: number): Station[] => path.filter((p) => Math.abs(p.x) <= x);
/** A flat blade along a foot: the splitter in front, or a board along a skirt. */
const board = (b: Bits, path: Station[], y: number, out: number, thick = 0.018, stuff: Stuff = 'dark'): void => b.run(stuff, path, [[-0.1, y + 0.002], [out, y - 0.002], [out, y - thick], [-0.12, y - thick]]);
/** A thin fin on a bumper's corner, swept up and back. */
const canard = (b: Bits, path: Station[], y: number, long: number): void => b.both((way) => {
  const near = path.filter((p) => p.x * way > 0.7 && p.x * way < 0.9);
  const bit = near.slice(0, Math.max(3, Math.round(near.length * long)));
  if (bit.length < 2) return;
  // (Seen from above it is widest in its middle; from the side it climbs toward the wheel.)
  const last = bit.length - 1;
  const grow = (i: number) => Math.sin(Math.PI * Math.min(0.93, Math.max(0.07, i / last)));
  const climb = (i: number) => 0.06 * (way > 0 ? 1 - i / last : i / last);
  b.run('dark', bit, (t) => { const i = t * last; return [[-0.05, y + climb(i) + 0.007], [0.075 * grow(i) + 0.012, y + climb(i) + 0.013], [0.075 * grow(i) + 0.012, y + climb(i) + 0.001], [-0.05, y + climb(i) - 0.005]]; });
});
const fins = (b: Bits, path: Station[], xs: number[], y: number, high: number, long: number): void => {
  const mid = path[path.length >> 1];
  for (const x of xs) b.box('dark', 0.014, high, long, [x, y, mid.z + long * 0.42], [0.1, 0, 0]);
};
const rivets = (b: Bits, path: Station[], out: number, y: number): void => {
  // (Evenly along, whatever the path's points are.)
  let gone = 0.05;
  for (let i = 1; i < path.length - 1; i++) if ((gone += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)) >= 0.1) (gone = 0), b.ball('brass', [path[i].x + path[i].nx * out, y, path[i].z + path[i].nz * out], 0.012);
};

type Make = (b: Bits, s: Shape, kit: Cut) => void;
const ownNose = (b: Bits, s: Shape): void => void bumper(b, s, 1, 'own', { foot: 0.195, out: [[0, 0], [0.12, 0.006], [0.7, 0.006], [1, -0.012]] });
const ownTail = (b: Bits, s: Shape): void => void bumper(b, s, -1, 'own', { foot: 0.215, out: [[0, 0], [0.12, 0.004], [0.8, 0.004], [1, -0.014]] });
const MAKES: Partial<Record<LookName, Record<string, Make>>> = {
  front: {
    // Her own, with the dents of the generated shape taken out of it; and that with a lip under it.
    own: (b, s) => void ownNose(b, s),
    street: (b, s) => (ownNose(b, s), board(b, bumper(b, s, 1, 'street', { foot: 0.15, out: [[0, 0.012], [0.5, 0.02], [1, 0.036]] }), 0.152, 0.022)),
    pass(b, s) {
      const foot = bumper(b, s, 1, 'pass', { foot: 0.145, out: [[0, 0], [0.12, 0.01], [0.5, 0.012], [0.8, 0.028], [1, 0.034]] });
      board(b, foot, 0.147, 0.075);
      canard(b, foot, 0.4, 0.8);
      canard(b, foot, 0.285, 1);
    },
    broad(b, s) {
      const foot = bumper(b, s, 1, 'broad', { foot: 0.135, out: [[0, 0], [0.1, 0.004], [0.2, 0.01], [0.42, 0.032], [0.62, 0.036], [0.78, 0.05], [1, 0.056]] });
      board(b, foot, 0.137, 0.045, 0.024);
    },
    trail(b, s) {
      bumper(b, s, 1, 'trail', { foot: 0.24, out: [[0, 0.007], [0.12, 0.014], [0.6, 0.02], [1, 0.0]], stuff: 'darkskin' });
      trailNose(b, s, true);
    },
    smith(b, s) {
      // Three plates: the middle one laid over the two at the corners.
      const out = (more: number): Profile => [[0, 0.007 + more], [0.12, 0.014 + more], [0.8, 0.03 + more], [1, 0.034 + more]];
      const foot = bumper(b, s, 1, 'smith', { foot: 0.16, out: out(0), stuff: 'ironskin', part: [0, 66] });
      bumper(b, s, 1, 'smith', { foot: 0.155, out: out(0.02), stuff: 'ironskin', part: [64, 90] });
      rivets(b, foot, 0.004, 0.19);
    },
  },
  rear: {
    own: (b, s) => void ownTail(b, s),
    street: (b, s) => (ownTail(b, s), void bumper(b, s, -1, 'street', { foot: 0.17, out: [[0, 0.01], [0.5, 0.018], [1, 0.03]] })),
    pass(b, s) {
      const foot = bumper(b, s, -1, 'pass', { foot: 0.185, out: [[0, 0], [0.12, 0.01], [0.6, 0.014], [1, 0.026]] });
      board(b, middle(foot, 0.6), 0.187, 0.05);
      fins(b, foot, [-0.36, -0.18, 0, 0.18, 0.36], 0.185, 0.13, 0.3);
    },
    broad(b, s) {
      const foot = bumper(b, s, -1, 'broad', { foot: 0.17, out: [[0, 0], [0.1, 0.012], [0.35, 0.03], [0.7, 0.032], [1, 0.05]] });
      board(b, middle(foot, 0.64), 0.172, 0.03, 0.022);
      fins(b, foot, [-0.3, -0.1, 0.1, 0.3], 0.175, 0.11, 0.26);
    },
    trail(b, s) {
      bumper(b, s, -1, 'trail', { foot: 0.29, out: [[0, 0.007], [0.12, 0.014], [0.6, 0.018], [1, 0.0]], stuff: 'darkskin' });
      trailTail(b, s);
    },
    smith(b, s) {
      const out = (more: number): Profile => [[0, 0.007 + more], [0.12, 0.014 + more], [1, 0.024 + more]];
      const foot = bumper(b, s, -1, 'smith', { foot: 0.2, out: out(0), stuff: 'ironskin', part: [0, 66] });
      bumper(b, s, -1, 'smith', { foot: 0.195, out: out(0.02), stuff: 'ironskin', part: [64, 90] });
      rivets(b, foot, 0.002, 0.23);
    },
  },
  sides: {
    street: (b, s) => void skirt(b, s, 'street', { foot: 0.15, out: [[0, 0], [0.5, 0.014], [1, 0.03]] }),
    pass(b, s) {
      const foot = skirt(b, s, 'pass', { foot: 0.145, out: [[0, 0], [0.3, 0.012], [0.75, 0.032], [1, 0.045]] });
      for (const path of [foot, other(foot)]) board(b, path, 0.147, 0.045);
    },
    broad(b, s) {
      const foot = skirt(b, s, 'broad', { foot: 0.135, out: [[0, 0], [0.25, 0.018], [0.6, 0.04], [0.75, 0.062], [1, 0.066]] });
      for (const path of [foot, other(foot)]) board(b, path, 0.137, 0.018, 0.02);
    },
    trail(b, s) {
      skirt(b, s, 'trail', { foot: 0.19, out: [[0, 0], [0.3, 0.012], [1, 0.012]], stuff: 'darkskin' });
      trailRails(b, s);
    },
    smith(b, s) {
      for (const [i, more] of [0, 0.012, 0].entries()) {
        const foot = skirt(b, s, 'smith', { foot: 0.16, out: [[0, more], [0.3, 0.014 + more], [1, 0.03 + more]], stuff: 'ironskin' }, [[0, 0.36], [0.33, 0.67], [0.64, 1]][i] as [number, number]);
        for (const path of [foot, other(foot)]) rivets(b, path, 0.004, 0.185);
      }
    },
  },
  arches: {
    own: (b, s, kit) => lip(b, 'skin', s, kit, [[0.416, 0.0], [0.422, 0.007], [0.45, 0.007], [0.464, 0.001]], false),
    flare: (b, s, kit) => lip(b, 'skin', s, kit, [[0.416, 0.01], [0.424, 0.018], [0.45, 0.018], [0.468, 0.002]], false),
    box: (b, s, kit) => lip(b, 'skin', s, kit, [[0.416, 0.016], [0.424, 0.026], [0.458, 0.026], [0.476, 0.003]], false),
    bolted: (b, s, kit) => lip(b, 'darkskin', s, kit, [[0.416, 0.058], [0.424, 0.066], [0.446, 0.064], [0.478, 0.03], [0.5, 0.022], [0.545, 0.016], [0.553, 0]], true, { stuff: 'steel', at: 0.523, out: 0.02, each: 4 }),
    smith: (b, s, kit) => lip(b, 'ironskin', s, kit, [[0.416, 0.05], [0.424, 0.058], [0.47, 0.05], [0.53, 0.022], [0.538, 0]], true, { stuff: 'brass', at: 0.505, out: 0.034, each: 4 }),
  },
};

/** What else a look's shape hangs on: an arch ends on a skirt's joint, if there is one. */
export const fitsBeside = (look: LookName, kit: Cut): string => (look === 'arches' && FULL.has(kit.sides) ? 'skirted' : '');

/** A kit panel made to sit in the car's own joints, or undefined if this look is made the usual way. */
export function fit(look: LookName, option: string, s: Shape, kit: Cut): Bits | undefined {
  const make = MAKES[look]?.[option];
  if (!make) return undefined;
  const bits = new Bits();
  make(bits, s, kit);
  return bits;
}
