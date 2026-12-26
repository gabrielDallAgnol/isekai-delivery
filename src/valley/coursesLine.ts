import { COURSES, type CourseDef } from './coursesList';
import { shoulderAt } from './slides';
import type { ValleyLand, ValleyRoad } from './valleyLand';

/**
 * A road that is driven for its driving, as one line down its middle: how far along it a place is, how wide it is there,
 * and where it bends. Worked out from the land alone, so that the game and the test bench have the very same. No three.js.
 */
export interface Course {
  def: CourseDef;
  /** Points every two metres, more or less; how far along each is; and half the road's width there. */
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  s: Float64Array;
  half: Float32Array;
  /** The firm shoulder beside it for whoever slides wide (slides.ts), metres: on its left and on its right. */
  left: Float32Array;
  right: Float32Array;
  /** How much a slide counts there, 0 on a straight to 1 in a bend; and which of the road's bends it is, counted from 1 (0: none). */
  bends: Float32Array;
  /** Which way it bends there: 1 to the right of whoever drives it, -1 to the left. */
  sides: Int8Array;
  which: Uint8Array;
  /** Where along it the two pairs of poles stand, and how many bends there are between them. */
  from: number;
  to: number;
  many: number;
  /** Where one road is left for another: there houses, walls and gates stand in the corner. */
  joints: Array<{ x: number; z: number }>;
}
/** Metres between two points. */
export const EVERY = 2;
/** Where the poles stand if the road does not say: the first pair leaves room to roll up to it, the second to brake. */
const FROM = 46;
const TO = 26;
/** Where one road is left for another the middle is a round bend: it is evened out this far before and after, metres, by the mean of so much. */
const JOINS = 26;
const MEAN = 11;
/** A round one goes on over its own beginning for this long. */
const OVER = 40;
/**
 * What is a bend: over so many metres before and after a place the road turns by more than the first of these, radians, and a
 * slide counts in full from the second on. The long bends of the ring are none. (A slide has room on a bend of up to
 * about 110 m; on a wider one the car would only be thrown from side to side, and that is what must not count.)
 */
const LOOKS = 20;
const FROM_TURN = 0.27;
const FULL_TURN = 0.52;

const smooth = (t: number, from: number, to: number): number => {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const nearest = (road: ValleyRoad, [x, z]: [number, number]): number => {
  let [best, least] = [0, Infinity];
  for (let i = 0; i < road.x.length; i++) {
    const far = (road.x[i] - x) ** 2 + (road.z[i] - z) ** 2;
    if (far < least) (least = far), (best = i);
  }
  return best;
};

function* lay(land: ValleyLand, def: CourseDef): Generator<void, Course> {
  interface P { x: number; y: number; z: number; half: number; left: number; right: number }
  const corners: P[] = [];
  const joints: Array<{ x: number; z: number }> = [];
  for (const [name, from, to] of def.along) {
    const road = land.roads.find((r) => r.name === name);
    if (!road) throw new Error(`${def.title}: no road is called ${name}`);
    const last = road.x.length - 1;
    let [a, b] = [nearest(road, from), nearest(road, to)];
    // (Right round a ring: from its first point to its last, which is the same place.)
    if (road.round && Math.hypot(from[0] - to[0], from[1] - to[1]) < 1) [a, b] = [0, last];
    if (corners.length) joints.push({ x: road.x[a], z: road.z[a] });
    const index = land.roads.indexOf(road);
    const along = [0];
    for (let i = 1; i <= last; i++) along.push(along[i - 1] + Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]));
    const way = Math.sign(b - a);
    for (let i = a; ; i += way) {
      corners.push({ x: road.x[i], y: road.y[i], z: road.z[i], half: road.width / 2, left: shoulderAt(land, index, along[i], -way), right: shoulderAt(land, index, along[i], way) });
      if (i === b) break;
    }
  }
  if (def.round) {
    joints.push({ x: corners[0].x, z: corners[0].z });
    // (It ends where it begins, and is carried on from there, so that one can run out of it.)
    const first = corners[0];
    if (Math.hypot(first.x - corners[corners.length - 1].x, first.z - corners[corners.length - 1].z) > 0.5) corners.push({ ...first });
    let long = 0;
    for (let i = 1; long < (def.from ?? FROM) + OVER; i++) long += Math.hypot(corners[i].x - corners[i - 1].x, corners[i].z - corners[i - 1].z), corners.push({ ...corners[i] });
  }
  yield;
  // A point every two metres.
  const line: P[] = [];
  let left = 0;
  for (let i = 0; i + 1 < corners.length; i++) {
    const [p, q] = [corners[i], corners[i + 1]];
    const long = Math.hypot(q.x - p.x, q.z - p.z);
    let at = left;
    for (; at < long; at += EVERY) line.push({ x: p.x + ((q.x - p.x) * at) / long, y: p.y + ((q.y - p.y) * at) / long, z: p.z + ((q.z - p.z) * at) / long, half: (at / long < 0.5 ? p : q).half, left: p.left + ((q.left - p.left) * at) / long, right: p.right + ((q.right - p.right) * at) / long });
    left = at - long;
  }
  // Round the corners where one road is left for another.
  const own = line.map((p) => ({ ...p }));
  for (const [i, p] of line.entries()) {
    let near = Infinity;
    for (const j of joints) near = Math.min(near, Math.hypot(j.x - own[i].x, j.z - own[i].z));
    if (near > JOINS) continue;
    const k = Math.min(Math.round((MEAN * smooth(JOINS - near, 0, 10)) / EVERY) * 1, i, line.length - 1 - i);
    let [x, z, y, n] = [0, 0, 0, 0];
    for (let d = -k; d <= k; d++) (x += own[i + d].x), (z += own[i + d].z), (y += own[i + d].y), n++;
    Object.assign(p, { x: x / n, y: y / n, z: z / n });
  }
  yield;
  const n = line.length;
  const s = new Float64Array(n);
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z);
  const way = (i: number) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(n - 1, i + 1)]];
    return Math.atan2(b.z - a.z, b.x - a.x);
  };
  // (Which way it runs at each point, without the jump at half a turn: how far it turns between two of them is then one from the other.)
  const ways = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const now = way(i);
    const by = i ? now - ways[i - 1] : 0;
    ways[i] = i ? ways[i - 1] + Math.atan2(Math.sin(by), Math.cos(by)) : now;
  }
  const bends = new Float32Array(n);
  const sides = new Int8Array(n);
  const which = new Uint8Array(n);
  const reach = Math.round(LOOKS / EVERY);
  let [many, side] = [0, 0];
  for (let i = 0; i < n; i++) {
    const turn = ways[Math.min(n - 1, i + reach)] - ways[Math.max(0, i - reach)];
    bends[i] = smooth(Math.abs(turn), FROM_TURN, FULL_TURN);
    sides[i] = Math.sign(turn);
    const now = bends[i] > 0.05 ? Math.sign(turn) : 0;
    if (now && now !== side) many++;
    side = now;
    if (now) which[i] = many;
  }
  const from = def.from ?? FROM;
  return {
    def, s, bends, sides, which, many, from, joints,
    x: Float64Array.from(line, (p) => p.x), y: Float64Array.from(line, (p) => p.y), z: Float64Array.from(line, (p) => p.z), half: Float32Array.from(line, (p) => p.half),
    left: Float32Array.from(line, (p) => p.left), right: Float32Array.from(line, (p) => p.right),
    // (Round, the last pair is the first: what was laid over the beginning is as long as the way to it, and a little more.)
    to: s[n - 1] - (def.round ? OVER : (def.to ?? TO)),
  };
}

const laid = new WeakMap<ValleyLand, Course[]>();
/** Every one of them, on this land. (A few milliseconds the first time: `laysCourses` takes them one at a time.) */
export function coursesOf(land: ValleyLand): Course[] {
  for (const lays = laysCourses(land); !lays.next().done; );
  return laid.get(land)!;
}
export function* laysCourses(land: ValleyLand): Generator<void, void> {
  if (laid.has(land)) return;
  const all: Course[] = [];
  for (const def of COURSES) all.push(yield* lay(land, def)), yield;
  laid.set(land, all);
}

/** A place on a course: between which of its points, and how far along; how far to the right of the middle; and which way the road runs there. */
export interface On {
  i: number;
  s: number;
  aside: number;
  dx: number;
  dz: number;
}
/** Where a place lies on the course, looked for from this point of it on, so many points back and ahead; the nearest there is. */
export function onCourse(c: Course, x: number, z: number, near: number, back: number, ahead: number, into: On = { i: 0, s: 0, aside: 0, dx: 0, dz: 0 }): On {
  let least = Infinity;
  const last = c.x.length - 2;
  for (let i = Math.max(0, near - back), to = Math.min(last, near + ahead); i <= to; i++) {
    const [ax, az] = [c.x[i], c.z[i]];
    const [bx, bz] = [c.x[i + 1] - ax, c.z[i + 1] - az];
    const long = Math.hypot(bx, bz) || 1e-6;
    // (Before its first point and past its last the line goes straight on.)
    let t = ((x - ax) * bx + (z - az) * bz) / (long * long);
    if (i > 0 && t < 0) t = 0;
    if (i < last && t > 1) t = 1;
    const [ox, oz] = [x - ax - bx * t, z - az - bz * t];
    const far = ox * ox + oz * oz;
    if (far >= least) continue;
    least = far;
    into.i = i;
    into.s = c.s[i] + long * t;
    into.dx = bx / long;
    into.dz = bz / long;
    into.aside = oz * into.dx - ox * into.dz;
  }
  return into;
}
/** The place so far along a course: its point before that, and the place and the way itself. */
export function placeAt(c: Course, s: number): { i: number; x: number; y: number; z: number; dx: number; dz: number; half: number } {
  let i = 0;
  while (i < c.s.length - 2 && c.s[i + 1] < s) i++;
  const long = c.s[i + 1] - c.s[i] || 1e-6;
  const t = (s - c.s[i]) / long;
  const [dx, dz] = [(c.x[i + 1] - c.x[i]) / long, (c.z[i + 1] - c.z[i]) / long];
  return { i, x: c.x[i] + dx * long * t, y: c.y[i] + (c.y[i + 1] - c.y[i]) * t, z: c.z[i] + dz * long * t, dx, dz, half: c.half[i] };
}
