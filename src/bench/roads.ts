import type { Block, Post } from '../car/labDrive';
import { ERRANDS, errandJob, marksFor } from '../garage/errands';
import { JOBS, type Job } from '../garage/goods';
import saved from './roads.json';

/**
 * The game's own roads, for the bench: the town's and its valley's, and the real pass. They were recorded from the
 * built world by scripts/runs/bench_roads.js and are read from roads.json, so nothing has to be built here. When a
 * road, a building or a door moves, `npm run bench -- roads` records them again (docs/bench.md).
 */
type Three = [number, number, number];
interface Recorded {
  start: number[];
  roads: Array<{ width: number; points: number[][] }>;
  posts: number[][];
  blocks: number[][];
}
const town = saved.town as Recorded & { square: { x0: number; x1: number; z0: number; z1: number }; jobs: Record<string, number[]>; errands: Record<string, { from: number[]; to: number[] }>; asks: Record<string, string> };
const pass = saved.pass as Recorded;

/** One place on the way: the middle of the road there, its height, and half its width. */
export interface Spot {
  x: number;
  z: number;
  y: number;
  half: number;
}
export interface Route {
  name: string;
  title: string;
  /** Close points along the middle of the road, about two metres apart, and how long it is. */
  line: Spot[];
  length: number;
  /** How fast the car is going when it starts, metres a second. */
  enters: number;
  /** It ends with the car stood still at a door, and not by going past a line. */
  stops: boolean;
  /** What is being carried, if it is a job or an errand. */
  job: Job | null;
  posts: Post[];
  blocks: Block[];
  /** Every road of the place, for how far off one the car is; and the square, which counts as road. */
  roads: Recorded['roads'];
  square: { x0: number; x1: number; z0: number; z1: number } | null;
}

const EVERY = 2;
/** The car comes out of the red gate already rolling: 10.2 m/s with the throttle down all the way from the turntable (scripts/runs/bench_check.js). */
const OUT_OF_THE_GATE = 10.2;
/** The car's middle stands this far down the road from the gate when the clock starts (road.ts, `enter`). */
const PAST_THE_GATE = 2.6;

/** Points about as close together as the bench wants them, evenly, from the first place to the last exactly. */
function close(points: Spot[]): { line: Spot[]; length: number } {
  const far = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.z - points[i].z));
  const length = far.reduce((a, b) => a + b, 0);
  const parts = Math.max(1, Math.round(length / EVERY));
  const line: Spot[] = [];
  let i = 0;
  let past = 0;
  for (let k = 0; k < parts; k++) {
    const at = (k * length) / parts;
    while (i < far.length - 1 && past + far[i] < at) past += far[i++];
    const [a, b] = [points[i], points[i + 1]];
    const t = far[i] ? (at - past) / far[i] : 0;
    line.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, half: Math.min(a.half, b.half) });
  }
  line.push(points[points.length - 1]);
  return { line, length };
}

const spots = (road: { width: number; points: number[][] }): Spot[] => (road.points as Three[]).map(([x, z, y]) => ({ x, z, y, half: road.width / 2 }));

function route(name: string, title: string, place: Recorded, points: Spot[], more: { enters?: number; stops?: boolean; job?: Job | null } = {}): Route {
  const { line, length } = close(points);
  const by = (x: number, z: number, reach: number) => line.some((p) => Math.hypot(p.x - x, p.z - z) < p.half + reach);
  return {
    name,
    title,
    line,
    length,
    enters: more.enters ?? 0,
    stops: more.stops ?? false,
    job: more.job ?? null,
    posts: place.posts.filter(([x, z, r]) => by(x, z, r + 8)).map(([x, z, radius]) => ({ x, z, radius })),
    blocks: place.blocks.filter(([x, z, w, d]) => by(x, z, Math.hypot(w, d) + 4)).map(([x, z, halfW, halfD, angle]) => ({ x, z, halfW, halfD, angle })),
    roads: place.roads,
    square: place === town ? town.square : null,
  };
}

/** The town's two old roads: the main street (x = 0) and the cross street. Every door is on one of them or on the square between. */
const MAIN = town.roads[0];
const CROSS = town.roads[1];
const crossing = CROSS.points[0][1];
/** Where a car turns off the main street onto the square. */
const INTO_SQUARE = -28;
const flat = (x: number, z: number, half: number): Spot => ({ x, z, y: 0, half });
const onMain = (p: number[]) => Math.abs(p[0]) < 1;
const onCross = (p: number[]) => Math.abs(p[1] - crossing) < 1;

/** From one place in the town to another, by its streets. */
function streets(from: number[], to: number[]): Spot[] {
  const [main, cross] = [MAIN.width / 2, CROSS.width / 2];
  const half = (p: number[]) => (onMain(p) ? main : onCross(p) ? cross : 5);
  const out = [flat(from[0], from[1], half(from))];
  const turn = (x: number, z: number) => {
    const last = out[out.length - 1];
    if (Math.hypot(last.x - x, last.z - z) > 1) out.push(flat(x, z, Math.min(main, cross)));
  };
  // (Out of the square and into it by its south side: the notice board stands in the way further up.)
  const way = [from, to].map((p) => (onMain(p) || onCross(p) ? p : [0, INTO_SQUARE]));
  if (way[0] !== from) turn(from[0], INTO_SQUARE), turn(0, INTO_SQUARE);
  if (onMain(way[0]) !== onMain(way[1])) turn(0, crossing);
  if (way[1] !== to) turn(0, INTO_SQUARE), turn(to[0], INTO_SQUARE);
  out.push(flat(to[0], to[1], half(to)));
  return out;
}

/** Down from the red gate, which stands six points below where the town's own page starts its car, to a place in the town. */
function fromTheGate(to: number[]): Spot[] {
  const points = spots(MAIN);
  // (Going up the list is going up the pass. Between recorded points are others, so the gate is found by how far it is.)
  let top = 0;
  for (let i = 0; i < points.length; i++) if (Math.hypot(points[i].x - town.start[0], points[i].z - town.start[1]) < Math.hypot(points[top].x - town.start[0], points[top].z - town.start[1])) top = i;
  const down = points.slice(0, top - 6 + 1).reverse();
  const town0 = down.findIndex((p) => p.z < 125);
  // (To a door on this street the way ends level with it, and to any other it leaves the street where the streets meet.)
  return [...down.slice(0, town0), ...streets([0, down[town0].z], to)];
}

const upTo = (points: Spot[], back: number): Spot[] => {
  // The first `back` metres left off.
  const { line } = close(points);
  return line.slice(Math.round(back / EVERY));
};

/** Jobs and errands that are new, or whose door is another, since the roads were recorded: the new are left out, and the others go to the old door. */
export const UNRECORDED: string[] = [
  ...JOBS.filter((j) => town.asks[j.name] !== JSON.stringify(j.door)).map((j) => j.name),
  ...ERRANDS.filter((e) => town.asks[`errand:${e.name}`] !== JSON.stringify([e.from.door, e.to.door])).map((e) => `errand:${e.name}`),
];
const jobRoutes = JOBS.filter((job) => town.jobs[job.name]).map((job) => route(job.name, job.title, town, upTo(fromTheGate(town.jobs[job.name]), PAST_THE_GATE), { enters: OUT_OF_THE_GATE, stops: job.kind !== 'trouble', job }));
const errandRoutes = ERRANDS.filter((errand) => town.errands[errand.name]).map((errand) => {
  const { from, to } = town.errands[errand.name];
  // (Hot food's marks go by how far it is, as senders.ts reckons them.)
  const far = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1]);
  return route(`errand:${errand.name}`, errand.load, town, streets(from, to), { stops: true, job: errandJob(errand, marksFor(far)) });
});

/** The three roads a car is rated on: a wide fast one, a narrow twisting one, and the one every job begins with. */
export const RATED: Route[] = [
  route('loop', 'The loop round the town', town, spots(town.roads[town.roads.length - 1])),
  route('pass', 'The real pass, downhill', pass, spots(pass.roads[0]).slice(6, -14)),
  { ...jobRoutes.find((r) => r.name === 'hot')!, name: 'valley', title: 'Red gate to the far inn', job: null },
];
export const WORK: Route[] = [...jobRoutes, ...errandRoutes];
export const ROUTES: Route[] = [...RATED, ...WORK];
export const routeNamed = (name: string): Route => ROUTES.find((r) => r.name === name) ?? RATED[0];

/** What the roads were recorded from: a mark that changes when the files that lay them out do (scripts/bench.mjs). */
export const RECORDED: string = saved.from;

/** How far this place is past the edge of the nearest road; nothing, or less, is on one. */
export function offRoad(route: Route, x: number, z: number): number {
  const { square } = route;
  if (square && x > square.x0 && x < square.x1 && z > square.z0 && z < square.z1) return 0;
  let off = Infinity;
  for (const { points, width } of route.roads) {
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i], points[i + 1]];
      if (Math.min(Math.abs(a[0] - x), Math.abs(b[0] - x)) > 30 || Math.min(Math.abs(a[1] - z), Math.abs(b[1] - z)) > 30) continue;
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / Math.max(1e-6, dx * dx + dz * dz)));
      off = Math.min(off, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) - width / 2);
    }
    if (off <= 0) return off;
  }
  return off;
}
