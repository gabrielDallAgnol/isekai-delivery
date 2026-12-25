import type { LabDrive } from '../car/labDrive';
import type { DriveInput } from '../input';
import { Delivery, FORD } from '../garage/delivery';
import { HAND_OVER } from '../garage/doors';
import { KMH, steering, stopping } from './pad';
import { fittedOf, Rig, STEP, type Build } from './rig';
import { offRoad, type Route, type Spot } from './roads';

/**
 * The bench's driver. Car games time their cars by having the same driver take each of them round the same road, and
 * so does this. Before he sets off he learns the car on the test pad (how tight a bend it can hold at each speed, how
 * hard it stops), draws a line down the road that cuts its bends, and works out from the end backwards how fast each
 * place on the line can be taken. Then he drives the real drive model down it, pedals and steering and nothing else.
 *
 * He holds the road by grip and never slides on purpose, so a player who drifts well may beat him in a tight bend.
 */
export interface Skill {
  name: SkillName;
  title: string;
  says: string;
  /** How much of the road's width he uses, of what the car can corner at, and of its brakes: 1 is all of it. */
  line: number;
  corners: number;
  brakes: number;
  /** Seconds between seeing a thing and doing it. */
  late: number;
  nitro: boolean;
  /** The fastest he cares to go, metres a second. */
  most: number;
}
export type SkillName = 'careful' | 'steady' | 'quick' | 'best';
/**
 * A GUESS, all but the last. Nobody has timed players yet: three kinds of player are written here as shares of what
 * the car can do. Drive a road yourself on the bench's page and it says which of them you are nearest to; when there
 * are real times, these numbers are the ones to set by them. The last is no guess: he is tried at many paces, and
 * his fastest run that touches nothing is kept, so he is about the least time that grip allows.
 */
export const SKILLS: Skill[] = [
  { name: 'careful', title: 'Careful', says: 'Keeps to the middle and never goes over 60 km/h.', line: 0.2, corners: 0.55, brakes: 0.4, late: 0.2, nitro: false, most: 60 / KMH },
  { name: 'steady', title: 'Steady', says: 'Brakes early, takes bends well inside what the car can do, forgets the nitro.', line: 0.5, corners: 0.7, brakes: 0.6, late: 0.15, nitro: false, most: 100 },
  { name: 'quick', title: 'Quick', says: 'Cuts the bends, brakes late, uses the nitro.', line: 0.85, corners: 0.85, brakes: 0.8, late: 0.08, nitro: true, most: 100 },
  { name: 'best', title: 'Best possible', says: 'The fastest clean run that was found.', line: 1, corners: 1, brakes: 0.95, late: 0.02, nitro: true, most: 100 },
];
export const skillNamed = (name: string): Skill => SKILLS.find((s) => s.name === name) ?? SKILLS[2];
/** What the best is chosen from: himself at many paces, with gentler brakes too (on a short street they stop him nearer the door), and the quick driver's own way, so that he is never beaten by him. */
const TRIES: Array<{ how: Skill; pace: number }> = [
  ...[0.8, 0.88, 0.95, 1, 1.05, 1.1].map((pace) => ({ how: skillNamed('best'), pace })),
  ...[0.85, 1, 1.1].map((pace) => ({ how: { ...skillNamed('best'), brakes: 0.8 }, pace })),
  ...[1, 1.1].map((pace) => ({ how: skillNamed('quick'), pace })),
];

// ---- What the car can do, learnt once for each build.
interface Knows {
  speeds: number[];
  /** How tight a bend each amount of steering gives (HANDS) at each of those speeds, one over its radius; the tightest of them; and how hard it stops from there. */
  hands: number[][];
  bends: number[];
  stops: number[];
}
const SPEEDS = [4, 8, 12, 16, 20, 25, 30, 36, 43];
const HANDS = [0, 0.1, 0.22, 0.38, 0.6, 1];
const known = new Map<string, Knows>();
export function learn(build: Build): Knows {
  const key = JSON.stringify([fittedOf(build), build.easy]);
  let it = known.get(key);
  if (!it) {
    it = { speeds: [], hands: [], bends: [], stops: [] };
    const top = new Rig(build).drive.top;
    for (const speed of SPEEDS) {
      if (speed > top * 0.95) break;
      const hands = steering(build, speed, HANDS);
      it.speeds.push(speed);
      it.hands.push(hands);
      it.bends.push(hands[hands.length - 1]);
      it.stops.push(stopping(build, speed).hard);
    }
    if (known.size > 400) known.clear();
    known.set(key, it);
  }
  return it;
}
function between(xs: number[], ys: number[], x: number): number {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
}
/** The same for bends, which go on past the fastest speed it was tried at (nitro goes there): the tyres hold as hard, so a bend is as much wider as the speed squared. */
const bending = (speeds: number[], bends: number[], speed: number): number => between(speeds, bends, speed) * Math.min(1, speeds[speeds.length - 1] / speed) ** 2;

/** How far to turn the wheel for a bend at this speed. */
function handFor(car: Knows, speed: number, bend: number): number {
  const wants = Math.abs(bend);
  let was = 0;
  for (let k = 1; k < HANDS.length; k++) {
    const gives = bending(car.speeds, car.hands.map((h) => h[k]), speed);
    if (gives >= wants) return Math.sign(bend) * (HANDS[k - 1] + ((HANDS[k] - HANDS[k - 1]) * (wants - was)) / Math.max(1e-9, gives - was));
    was = gives;
  }
  return Math.sign(bend);
}

// ---- The line.
export interface Line {
  x: Float64Array;
  z: Float64Array;
  /** How far along each point is, and how hard the line bends there: one over the radius, more than 0 to the left. */
  s: Float64Array;
  bend: Float64Array;
}
/** The car's half width and a little air: how far from the road's edge its middle is kept. */
const AIR = 1.7;
const lines = new WeakMap<Spot[], Map<number, Line>>();
/** The straightest line that stays inside the road: each point is moved to where the bend is spread most evenly, over and over, at first in long strides and then in short ones. */
export function lineOf(route: Route, share: number): Line {
  let had = lines.get(route.line);
  if (!had) lines.set(route.line, (had = new Map()));
  const kept = had.get(share);
  if (kept) return kept;
  const mid = route.line;
  const n = mid.length;
  const x = Float64Array.from(mid, (p) => p.x);
  const z = Float64Array.from(mid, (p) => p.z);
  for (const stride of [8, 4, 2, 1]) {
    const at: number[] = [];
    for (let i = 0; i < n - 1; i += stride) at.push(i);
    if (n - 1 - at[at.length - 1] < stride / 2 && at.length > 1) at.pop();
    at.push(n - 1);
    for (let go = 0; go < (stride === 1 ? 120 : 320); go++) {
      for (let k = 1; k + 1 < at.length; k++) {
        const [a, b, c, d, e] = [at[Math.max(0, k - 2)], at[k - 1], at[k], at[k + 1], at[Math.min(at.length - 1, k + 2)]];
        const p = mid[c];
        const room = Math.max(0.3, (p.half - AIR) * share);
        let nx = x[c] - 0.11 * (x[a] - 4 * x[b] + 6 * x[c] - 4 * x[d] + x[e]);
        let nz = z[c] - 0.11 * (z[a] - 4 * z[b] + 6 * z[c] - 4 * z[d] + z[e]);
        const off = Math.hypot(nx - p.x, nz - p.z);
        if (off > room) {
          nx = p.x + ((nx - p.x) * room) / off;
          nz = p.z + ((nz - p.z) * room) / off;
        }
        x[c] = nx;
        z[c] = nz;
      }
    }
    // The points between are laid on the line again, for the shorter strides to begin from.
    for (let k = 0; k + 1 < at.length; k++) {
      for (let i = at[k] + 1; i < at[k + 1]; i++) {
        const t = (i - at[k]) / (at[k + 1] - at[k]);
        x[i] = x[at[k]] + (x[at[k + 1]] - x[at[k]]) * t;
        z[i] = z[at[k]] + (z[at[k + 1]] - z[at[k]]) * t;
      }
    }
  }
  const s = new Float64Array(n);
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  const raw = new Float64Array(n);
  for (let i = 2; i < n - 2; i++) {
    const [ax, az, bx, bz] = [x[i] - x[i - 2], z[i] - z[i - 2], x[i + 2] - x[i], z[i + 2] - z[i]];
    raw[i] = -Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / Math.max(0.5, (s[i + 2] - s[i - 2]) / 2);
  }
  const bend = raw.map((_, i) => (raw[Math.max(0, i - 1)] + 2 * raw[i] + raw[Math.min(n - 1, i + 1)]) / 4);
  const line = { x, z, s, bend };
  had.set(share, line);
  return line;
}

/** How fast each place on the line may be taken, from the end backwards. */
function plan(route: Route, line: Line, build: Build, skill: Skill, pace: number): Float64Array {
  const car = learn(build);
  const n = line.s.length;
  const v = new Float64Array(n);
  const wet = !!route.job?.water;
  for (let i = 0; i < n; i++) {
    const bend = Math.abs(line.bend[i]);
    let most = skill.most;
    // The fastest at which the car still holds this bend.
    let [low, high] = [3, Math.min(80, most)];
    if (bending(car.speeds, car.bends, high) * skill.corners * pace < bend) {
      for (let k = 0; k < 18; k++) {
        const go = (low + high) / 2;
        if (bending(car.speeds, car.bends, go) * skill.corners * pace >= bend) low = go;
        else high = go;
      }
      most = low;
    }
    // (Whoever carries a tub of tofu knows to be slow into the stream.)
    if (wet && Math.abs(line.z[i] - FORD.z) < FORD.half + 1.5) most = Math.min(most, 6.8);
    v[i] = most;
  }
  if (route.stops) v[n - 1] = 0.4;
  for (let i = n - 2; i >= 0; i--) {
    // (A tyre that is cornering has less left to brake with.)
    const used = Math.min(1, Math.abs(line.bend[i]) / Math.max(1e-6, bending(car.speeds, car.bends, v[i + 1])));
    const hard = between(car.speeds, car.stops, v[i + 1]) * skill.brakes * Math.sqrt(Math.max(0.1, 1 - used * used));
    v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * hard * (line.s[i + 1] - line.s[i])));
  }
  return v;
}

// ---- A run.
/** Sixty times a second: where the car was, and what it was doing. */
export interface Trace {
  t: number;
  far: number;
  x: number;
  z: number;
  heading: number;
  speed: number;
  slip: number;
  gear: number;
  steer: number;
  throttle: number;
  brake: number;
  nitro: number;
  burning: boolean;
  side: number;
  fore: number;
}
export interface Run {
  route: string;
  /** It got there; and if so in how many seconds. */
  done: boolean;
  seconds: number;
  /** How many times it touched something, and the seconds it was half a metre or more off the road. */
  hits: number;
  off: number;
  fastest: number;
  /** What the delivery was worth, by the game's own rules: how whole the load is, clean slides, and the pay. */
  whole: number;
  slides: number;
  pay: number;
  trace: Trace[];
}

/** A car on a road, for whoever has the pedals: the bench's driver, or somebody at the keys. */
export class Outing {
  readonly rig: Rig;
  readonly delivery: Delivery;
  readonly trace: Trace[] = [];
  hits = 0;
  off = 0;
  fastest = 0;
  done = false;
  /** How far along the middle of the road it is, by the nearest of its points. */
  at = 0;
  private touching = 0;
  private wasX: number;
  private wasZ: number;
  private frame = 0;
  private aside = 0;
  private sideNow = 0;
  private stream: boolean;

  constructor(readonly build: Build, readonly route: Route, line: Line = lineOf(route, 0.2), readonly keeps = true) {
    this.rig = new Rig(build);
    const { drive } = this.rig;
    drive.posts = route.posts;
    drive.blocks = route.blocks;
    // (Each road is cut level from side to side, so its height is known by how far along it the car is.)
    drive.ground = (x, z) => this.height(x, z);
    drive.place(line.x[0], line.z[0], Math.atan2(-(line.x[2] - line.x[0]), -(line.z[2] - line.z[0])));
    drive.speed = route.enters;
    this.wasX = drive.x;
    this.wasZ = drive.z;
    this.delivery = new Delivery(route.job, this.rig.fitted.cargo);
    this.stream = !!route.job?.water;
  }
  private height(x: number, z: number): number {
    const { line } = this.route;
    const i = Math.min(line.length - 2, Math.max(1, this.at));
    const [a, b] = [line[i - 1], line[i + 1]];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    return a.y + ((b.y - a.y) * ((x - a.x) * dx + (z - a.z) * dz)) / Math.max(1e-6, dx * dx + dz * dz);
  }
  get seconds(): number {
    return this.rig.seconds;
  }
  /** One step of the world. True while the run goes on. */
  step(asked: DriveInput): boolean {
    const { rig, route } = this;
    const { drive } = rig;
    const [vx, vz] = [drive.x - this.wasX, drive.z - this.wasZ];
    this.wasX = drive.x;
    this.wasZ = drive.z;
    rig.step(asked);
    const wet = this.stream && Math.abs(drive.z - FORD.z) < FORD.half && Math.abs(drive.x) < 40;
    if (wet) drive.speed *= Math.exp(-STEP * FORD.drag * Math.abs(drive.speed));
    // Along the road: the nearest of its points, looked for a little either way.
    const { line } = route;
    let best = Infinity;
    for (let i = Math.max(0, this.at - 3), to = Math.min(line.length - 1, this.at + 6), from = this.at; i <= to; i++) {
      const far = Math.hypot(line[i].x - drive.x, line[i].z - drive.z) + Math.abs(i - from) * 1e-6;
      if (far < best) (best = far), (this.at = i);
    }
    const off = best < line[this.at].half - 0.5 ? 0 : offRoad(route, drive.x, drive.z);
    if (off > 0.5) this.off += STEP;
    // (A knock is what the delivery's own rule calls one: the way it moves changing faster than tyres could change it.)
    const knock = rig.seconds > 0.05 ? Math.hypot(drive.x - this.wasX - vx, drive.z - this.wasZ - vz) / STEP : 0;
    if (knock > 0.45 && this.touching <= 0) this.hits++;
    this.touching = knock > 0.45 ? 0.3 : this.touching - STEP;
    this.delivery.step(drive, STEP, off, wet, () => undefined);
    this.fastest = Math.max(this.fastest, drive.speed);
    const way = drive.heading + drive.slip;
    this.sideNow += ((((way - this.aside) / STEP) * rig.going) / 9.81 - this.sideNow) * 0.08;
    this.aside = way;
    if (this.keeps && this.frame++ % 2 === 0) this.note(asked);
    const end = line[line.length - 1];
    const there = Math.hypot(end.x - drive.x, end.z - drive.z);
    // (The hand-over is the road's own, road.ts: near enough the ring's middle, and all but stopped.)
    if (route.stops ? there < HAND_OVER && Math.abs(drive.speed) < 0.8 : this.at >= line.length - 2) {
      this.done = true;
      return false;
    }
    return true;
  }
  private note(asked: DriveInput): void {
    const { drive } = this.rig;
    const last = this.trace[this.trace.length - 1];
    this.trace.push({
      t: this.rig.seconds,
      far: last ? last.far + Math.hypot(drive.x - last.x, drive.z - last.z) : 0,
      x: drive.x,
      z: drive.z,
      heading: drive.heading,
      speed: drive.speed,
      slip: drive.slip,
      gear: drive.gear,
      steer: asked.steer,
      throttle: asked.throttle,
      brake: asked.brake,
      nitro: drive.nitro,
      burning: drive.burning,
      side: this.sideNow,
      fore: drive.lean.fore,
    });
  }
  result(): Run {
    const { delivery, route } = this;
    return { route: route.name, done: this.done, seconds: this.seconds, hits: this.hits, off: this.off, fastest: this.fastest, whole: delivery.whole, slides: delivery.slides, pay: delivery.pay().sum, trace: this.trace };
  }
}

// ---- Where the car is against the line.
const EVERY_ABOUT = 2;
/** The car takes this long to follow its wheels, seconds: he steers for the bend that far ahead. (Set, with how gently he comes back to his line, by sweeping both until the same car gave the same time to a tenth of a per cent.) */
const HANDS_AHEAD = 0.27;
const turnOf = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** A value between two points of the line. */
const at0 = (list: Float64Array, at: number): number => {
  const i = Math.min(list.length - 2, Math.floor(at));
  return list[i] + (list[i + 1] - list[i]) * (at - i);
};
const wayBetween = (line: Line, i: number): number => Math.atan2(-(line.x[i + 1] - line.x[i]), -(line.z[i + 1] - line.z[i]));
/** Which way the line runs at a place on it, turning evenly from one stretch to the next. */
function wayAt(line: Line, at: number): number {
  const i = Math.min(line.x.length - 2, Math.max(1, Math.round(at)));
  const [a, b] = [wayBetween(line, i - 1), wayBetween(line, i)];
  return a + turnOf(b - a) * Math.min(1, Math.max(0, at - i + 0.5));
}
/** The place on the line nearest to this one, and how far to the left of it this is. */
function along(line: Line, near: number, x: number, z: number): { at: number; left: number } {
  const last = line.x.length - 1;
  const i = Math.min(last - 1, Math.max(0, near));
  const part = (k: number) => {
    const [dx, dz] = [line.x[k + 1] - line.x[k], line.z[k + 1] - line.z[k]];
    return ((x - line.x[k]) * dx + (z - line.z[k]) * dz) / Math.max(1e-6, dx * dx + dz * dz);
  };
  let k = i;
  let t = part(k);
  if (t < 0 && k > 0) t = Math.min(1, part(--k));
  t = Math.max(0, Math.min(1, t));
  const way = wayAt(line, k + t);
  const [ox, oz] = [x - (line.x[k] + (line.x[k + 1] - line.x[k]) * t), z - (line.z[k] + (line.z[k + 1] - line.z[k]) * t)];
  return { at: k + t, left: -ox * Math.cos(way) + oz * Math.sin(way) };
}

/**
 * The driver himself, for whoever has a car on this road: asked sixty times a second, he says what his hands and
 * feet do. (The bench gives him its own car. scripts/runs/bench_check.js gives him the game's.)
 */
export function driverFor(build: Build, route: Route, skill: Skill, pace = 1): (drive: LabDrive) => DriveInput {
  const line = lineOf(route, skill.line);
  const speeds = plan(route, line, build, skill, pace);
  const car = learn(build);
  const last = line.s.length - 1;
  const asked: DriveInput = { steer: 0, throttle: 0, brake: 0, handbrake: 0, nitro: false, reset: false };
  const queue: Array<{ steer: number; throttle: number; brake: number; nitro: boolean }> = [];
  const wait = Math.round(skill.late * 60);
  let at = 0;
  let hand = 0;
  let wasWay: number | null = null;
  return (drive) => {
    // (Anyone who drives knows his own hands are late, and steers from where the car is about to be.)
    const v = Math.max(1, Math.hypot(drive.speed, Math.tan(drive.slip) * drive.speed));
    const goes = drive.heading + drive.slip;
    const way = goes + (goes - (wasWay ?? goes)) * 60 * skill.late;
    const mean = (way + goes) / 2;
    wasWay = goes;
    const [px, pz] = [drive.x - Math.sin(mean) * v * skill.late, drive.z - Math.cos(mean) * v * skill.late];
    let best = Infinity;
    for (let i = Math.max(0, at - 2), to = Math.min(last, at + 8); i <= to; i++) {
      const far = Math.hypot(line.x[i] - px, line.z[i] - pz);
      if (far < best) (best = far), (at = i);
    }
    // The line's own bend a moment ahead, and a little more for being off the line or pointed across it.
    const here = along(line, at, px, pz);
    const soonAt = Math.min(last - 1, here.at + (v * HANDS_AHEAD) / EVERY_ABOUT);
    const across = turnOf(wayAt(line, here.at) - way);
    const settles = 3.5 + v * 0.6;
    const wants = at0(line.bend, soonAt) + (2 * Math.sin(across)) / settles - here.left / settles ** 2;
    // (Hands take a moment to go from one lock to the other.)
    hand += Math.max(-0.14, Math.min(0.14, -handFor(car, v, wants) - hand));
    const soon = Math.min(last, at + 1 + Math.round((v * 0.06) / 2));
    // (In the ring, near enough stopped, anyone puts his foot on the brake and is done.)
    const there = route.stops && drive.speed < 6 && Math.hypot(line.x[last] - drive.x, line.z[last] - drive.z) < HAND_OVER - 0.5;
    const over = there ? 9 : drive.speed + drive.lean.fore * 9.81 * skill.late - Math.min(speeds[at], speeds[soon]);
    // (Nitro is for where nothing asks him to slow down for the next second or so.)
    let open = true;
    for (let i = at; open && i <= last && line.s[i] - line.s[at] < v * 1.2; i++) open = speeds[i] > drive.speed + 3;
    queue.push({ steer: hand, throttle: over < 0 ? Math.min(1, 0.25 - over * 1.2) : 0, brake: over > 0.4 ? Math.min(1, over * 0.6) : 0, nitro: skill.nitro && open && Math.abs(hand) < 0.25 && Math.abs(here.left) < 0.8 });
    return Object.assign(asked, queue.length > wait ? queue.shift()! : { steer: 0, throttle: 1, brake: 0, nitro: false });
  };
}

export function once(build: Build, route: Route, skill: Skill, pace: number, keeps: boolean): Run {
  const outing = new Outing(build, route, lineOf(route, skill.line), keeps);
  const looks = driverFor(build, route, skill, pace);
  const limit = 60 + route.length / 4;
  while (outing.seconds < limit) {
    const asked = looks(outing.rig.drive);
    if (!outing.step(asked) || !outing.step(asked)) break;
  }
  return outing.result();
}

/** A clean run: it got there, touched nothing, and was not off the road for longer than a wheel's width takes. */
export const clean = (run: Run): boolean => run.done && !run.hits && run.off < 0.35;

/** One driver, one car, one road. */
export function drive(build: Build, route: Route, name: SkillName, keeps = false): Run {
  const skill = skillNamed(name);
  if (name !== 'best') return once(build, route, skill, 1, keeps);
  let best: { run: Run; pace: number; how: Skill } | null = null;
  for (const { how, pace } of TRIES) {
    const run = once(build, route, how, pace, false);
    const better = !best || (clean(run) && (!clean(best.run) || run.seconds < best.run.seconds)) || (!clean(best.run) && run.done && (!best.run.done || run.hits < best.run.hits));
    if (better) best = { run, pace, how };
  }
  return keeps ? once(build, route, best!.how, best!.pace, true) : best!.run;
}
