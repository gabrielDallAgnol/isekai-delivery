import type { Block, LabDrive, Post } from '../car/labDrive';
import { DeliveryOf } from '../garage/delivery';
import { KINDS } from '../garage/goods';
import { PRESETS } from '../garage/tuning';
import { valleyJob, type ValleyJobName } from '../valley/jobsList';
import type { ValleyLand } from '../valley/valleyLand';
import type { DriveInput } from '../input';
import { allAt, fittedOf, plain, Rig, STEP, type Build } from './rig';
import { FINGERS, streetSlider, THUMB, type Hands, type StreetSpot, type Things } from './streetSlider';

/**
 * THE SIDEWAYS DELIVERIES, on the bench: the real streets of the valley with the walls and things that stand in them, recorded
 * from the built page (src/bench/streets.json, `npm run bench -- streets record`), and the slider of streetSlider.ts who takes
 * the umbrellas and the letter through them. The slides are counted by the game's own delivery (src/garage/delivery.ts).
 *
 * One go says little: a hand's breadth decides whether a slide counts. So he goes many times, each time a little braver or more
 * careful, sooner or later, with quicker hands or slower ones, and what is said is the mean of them all.
 */
interface Kept {
  line: number[][];
  begins: { x: number; z: number; heading: number };
  to: { x: number; z: number };
  posts: number[][];
  blocks: number[][];
  roads: Array<{ half: number; p: number[][] }>;
  /** The ground's height, metres, at every even place near the way: "x/2,z/2". */
  ground: Record<string, number>;
}
export type KeptStreets = Record<string, Kept>;

/** One way of the built valley, as it is kept: its line, what stands near it, the roads and the ground. The car stands where it begins. (scripts/runs/valley_jobs.js asks for it.) */
export function keep(line: StreetSpot[], { posts, blocks }: Things, land: ValleyLand, drive: LabDrive, to: { x: number; z: number }): Kept {
  const n = (v: number) => +v.toFixed(3);
  const near = (x: number, z: number, far: number) => line.some((p) => Math.hypot(p.x - x, p.z - z) < far);
  const ground: Record<string, number> = {};
  for (const p of line)
    for (let a = -8; a <= 8; a++)
      for (let b = -8; b <= 8; b++) {
        const [i, j] = [Math.round(p.x / 2) + a, Math.round(p.z / 2) + b];
        ground[`${i},${j}`] ??= +land.height(i * 2, j * 2).toFixed(2);
      }
  return {
    line: line.map((p) => [n(p.x), n(p.z), n(p.half)]),
    begins: { x: n(drive.x), z: n(drive.z), heading: n(drive.heading) },
    to: { x: n(to.x), z: n(to.z) },
    posts: posts.filter((p) => near(p.x, p.z, p.radius + 14)).map((p) => [n(p.x), n(p.z), n(p.radius), p.soft ? 1 : 0]),
    blocks: blocks.filter((b) => near(b.x, b.z, Math.hypot(b.halfW, b.halfD) + 14)).map((b) => [n(b.x), n(b.z), n(b.halfW), n(b.halfD), n(b.angle), b.soft ? 1 : 0]),
    roads: land.roads.filter((r) => Array.from(r.x).some((x, i) => near(x, r.z[i], 30))).map((r) => ({ half: r.width / 2, p: Array.from(r.x, (x, i) => [n(x), n(r.z[i])]) })),
    ground,
  };
}

export interface Gone { slides: number; spoilt: number; knocks: number; whole: number; seconds: number; done: boolean }
const DT = 1 / 60;

/** One delivery, from its ring to its door. */
export function deliver(build: Build, name: ValleyJobName, kept: Kept, hands: Hands): Gone {
  const line = kept.line.map(([x, z, half]) => ({ x, z, half }));
  const posts: Post[] = kept.posts.map(([x, z, radius, soft]) => ({ x, z, radius, soft: !!soft }));
  const blocks: Block[] = kept.blocks.map(([x, z, halfW, halfD, angle, soft]) => ({ x, z, halfW, halfD, angle, soft: !!soft }));
  const rig = new Rig(build);
  const { drive } = rig;
  const high = (i: number, j: number) => kept.ground[`${i},${j}`] ?? 0;
  drive.ground = (x, z) => {
    const [i, j] = [Math.floor(x / 2), Math.floor(z / 2)];
    const [a, b] = [x / 2 - i, z / 2 - j];
    return (high(i, j) * (1 - a) + high(i + 1, j) * a) * (1 - b) + (high(i, j + 1) * (1 - a) + high(i + 1, j + 1) * a) * b;
  };
  // (What is soft breaks when it is run into, and is gone.)
  const broken = new Set<unknown>();
  drive.gives = (thing) => {
    broken.add(thing);
    drive.posts = drive.posts.filter((p) => p !== thing);
    return 0.9;
  };
  drive.place(kept.begins.x, kept.begins.z, kept.begins.heading);
  /** How far beyond the edge of every road. (Only the pieces near him are looked at, found again every eight metres.) */
  const pieces = kept.roads.flatMap(({ half, p }) => p.slice(1).map(([bx, bz], i) => ({ ax: p[i][0], az: p[i][1], dx: bx - p[i][0], dz: bz - p[i][1], half })));
  let near = pieces;
  let [nx, nz] = [Infinity, Infinity];
  const beside = (piece: (typeof pieces)[number], x: number, z: number): number => {
    const { ax, az, dx, dz, half } = piece;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * t - x, az + dz * t - z) - half;
  };
  const off = (x: number, z: number): number => {
    if (Math.hypot(x - nx, z - nz) > 8) {
      [nx, nz] = [x, z];
      near = pieces.filter((piece) => beside(piece, x, z) < 30);
    }
    let least = Infinity;
    for (const piece of near) least = Math.min(least, beside(piece, x, z));
    return least;
  };
  const load = new DeliveryOf(valleyJob(name)!, fittedOf(build).cargo);
  const pilot = streetSlider(build, line, { posts, blocks }, hands);
  const out: Gone = { slides: 0, spoilt: 0, knocks: 0, whole: 1, seconds: 0, done: false };
  let [gx, gz, still, backs] = [Infinity, Infinity, 0, -2];
  for (; out.seconds < 90; out.seconds += DT) {
    if (Math.hypot(drive.x - gx, drive.z - gz) > 6) {
      [gx, gz] = [drive.x, drive.z];
      drive.posts = posts.filter((p) => !broken.has(p) && Math.hypot(p.x - gx, p.z - gz) < p.radius + 10);
      drive.blocks = blocks.filter((b) => Math.hypot(b.x - gx, b.z - gz) < Math.hypot(b.halfW, b.halfD) + 10);
    }
    let asked: DriveInput = pilot(drive);
    // (Stuck for a while, he backs out, as anyone would.)
    const there = Math.hypot(drive.x - kept.to.x, drive.z - kept.to.z) < 3.4;
    still = Math.abs(drive.speed) < 0.7 && out.seconds > 2 && !there ? still + DT : 0;
    if (still > 0.8 && backs < -1.5) backs = 1.3;
    if ((backs -= DT) > 0) asked = { steer: -asked.steer, throttle: 0, brake: 1, handbrake: 0, reset: false };
    for (let k = 0; k < 2; k++) {
      rig.step(asked);
      load.step(drive, STEP, off(drive.x, drive.z), false, (news) => {
        if (news.kind === 'knock') out.knocks++;
        if (news.kind === 'spoilt') out.spoilt++;
      });
    }
    if (there && Math.abs(drive.speed) < 0.8) {
      out.done = true;
      break;
    }
  }
  return { ...out, slides: load.slides, whole: load.whole };
}

/** Everybody who goes: bolder or not, sooner or later, with quicker hands or slower. */
function* everybody(who: Hands, lates: number[], soon: number): Iterable<Hands> {
  for (const dares of [0.8, 0.9, 1]) for (const sooner of [-soon, 0, soon]) for (const late of lates) yield { ...who, dares, soon: sooner, late };
}
export interface StreetRow { title: string; of: Array<{ name: string; hands: string; mean: Gone }> }
/** What the cars come to: as found, with everything at each stage, with the best of each part alone, and each ECU preset on the full car. */
export function* streetsReport(streets: KeptStreets, which: 'stages' | 'all'): Iterable<StreetRow> {
  const cars: Array<[string, Build]> = [['As found', plain()], ...[1, 2, 3].map((stage): [string, Build] => [`Everything at ${stage}`, { ...plain(), stages: allAt(stage) }])];
  if (which === 'all') {
    cars.push(...KINDS.map((kind): [string, Build] => [`${kind.title} 3`, { ...plain(), stages: { [kind.name]: 3 } }]));
    cars.push(...PRESETS.slice(1).map((preset): [string, Build] => [`All 3, ${preset.title.toLowerCase()}`, { ...plain(), stages: allAt(3), dials: preset.dials }]));
  }
  for (const [title, build] of cars) {
    const row: StreetRow = { title, of: [] };
    for (const [hands, all] of [['thumb', [...everybody(THUMB, [0.05, 0.1, 0.15], 0.05)]], ['keys', [...everybody(FINGERS, [0.05, 0.12], 0.04)]]] as Array<[string, Hands[]]>)
      for (const [name, kept] of Object.entries(streets)) {
        const went = all.map((who) => deliver(build, name as ValleyJobName, kept, who));
        const mean = (of: (g: Gone) => number) => went.reduce((sum, g) => sum + of(g), 0) / went.length;
        row.of.push({ name, hands, mean: { slides: mean((g) => g.slides), spoilt: mean((g) => g.spoilt), knocks: mean((g) => g.knocks), whole: mean((g) => g.whole), seconds: mean((g) => g.seconds), done: went.every((g) => g.done) } });
      }
    yield row;
  }
}
