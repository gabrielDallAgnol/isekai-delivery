import { CARS, type CarName } from '../car/cars';
import { KINDS, type Job, type Kind, type KindName, type Stage } from '../garage/goods';
import { PRESETS } from '../garage/tuning';
import { drive, once, SKILLS, skillNamed, type SkillName } from './driver';
import { feel, type Feel } from './handling';
import { measure, MEASURES, type MeasureName, type Pad } from './pad';
import { allAt, plain, type Build } from './rig';
import { RATED, WORK, type Route } from './roads';

/**
 * What the bench says about the game's cars, parts and jobs. Each report is a generator that stops for breath after
 * every car, so that a page can show how far it has got; `all` runs one to its end.
 */
export type Slowly<T> = Generator<number, T>;
export function all<T>(work: Slowly<T>): T {
  for (;;) {
    const next = work.next();
    if (next.done) return next.value;
  }
}

// ---- The rating.
/**
 * One number for how quick a car is, made the way the big games make theirs: the same driver takes it round the same
 * roads. The coupe as it was found is 100, and a car that gets round in nine tenths of its time is 111. He drives the
 * quick driver's way (with the nitro, if the car has any), which is the steadiest thing to measure by: the same car with its engine changed
 * by a thousandth gives the same number to about 0.1.
 */
export interface Rated {
  rating: number;
  /** Seconds for each of the rated roads. */
  roads: Record<string, number>;
}
/** A difference smaller than this in the rating is the bench's own shake, and says nothing. */
export const SHAKE = 0.2;
const RATER = skillNamed('quick');
let first: Record<string, number> | null = null;
export const forgetRating = (): void => void (first = null);
const rounds = (build: Build) => Object.fromEntries(RATED.map((road) => {
  const run = once(build, road, RATER, 1, false);
  return [road.name, run.done ? run.seconds : Infinity];
}));
export function rate(build: Build): Rated {
  first ??= rounds(plain());
  const roads = rounds(build);
  return { roads, rating: (100 * RATED.reduce((sum, { name }) => sum + first![name] / roads[name], 0)) / RATED.length };
}

// ---- The cars, as found and with everything at each stage.
export interface CarRow {
  car: CarName;
  title: string;
  stage: number;
  price: number;
  pad: Pad;
  rated: Rated;
}
export const priceAt = (stage: number): number => (stage ? KINDS.reduce((sum, kind) => sum + kind.stages[stage - 1].price, 0) : 0);
export function* carsReport(easy = true): Slowly<CarRow[]> {
  const out: CarRow[] = [];
  for (const car of CARS) for (let stage = 0; stage <= 3; stage++) {
    const build: Build = { ...plain(car.name), stages: allAt(stage), easy };
    out.push({ car: car.name, title: car.title, stage, price: car.price + priceAt(stage), pad: measure(build), rated: rate(build) });
    yield out.length / (CARS.length * 4);
  }
  return out;
}

// ---- The parts.
/** What each kind of part is bought for: the test it ought to do better in. */
export const MEANT_FOR: Record<KindName, MeasureName> = { tyres: 'mid', engine: 'to100', turbo: 'pull', brakes: 'stop', springs: 'load', diff: 'angle', steering: 'answers', shell: 'to100', nitro: 'nitro' };
/** A part that betters its own test by less than this many per cent, and the car's times by next to nothing, is one a player would hardly notice. (A guess at what is noticed.) */
const FELT = 6;
export interface PartRow {
  kind: Kind;
  stage: number;
  part: Stage;
  /** What the test pad says with this one part on the car as it was found. */
  pad: Pad;
  /** By how many per cent it is better at what it is for, on its own. */
  better: number;
  /** What it adds to the rating of the car as it was found. */
  adds: number;
  /** What the car with the best of everything loses when this kind goes back to this stage (0 for the last stage). */
  short: number;
  /** What is odd about it, in words; empty when nothing is. */
  odd: string[];
}
export interface PartsReport {
  found: { pad: Pad; rated: Rated };
  best: Rated;
  /** The best car with one kind left as it was found: what each kind is worth to it. */
  without: Record<string, number>;
  rows: PartRow[];
}
/** By how many per cent the second is better than the first (for a slide's angle, which is a matter of taste: deeper). */
export const gain = (name: MeasureName, was: number, is: number): number => (MEASURES.find((m) => m.name === name)!.better < 0 ? was / is - 1 : is / was - 1) * 100;

export function* partsReport(car: CarName = 'coupe', easy = true): Slowly<PartsReport> {
  const base: Build = { ...plain(car), easy };
  const of = KINDS.length * 7 + 2;
  let at = 0;
  const found = { pad: measure(base), rated: rate(base) };
  yield ++at / of;
  const best = rate({ ...base, stages: allAt(3) });
  yield ++at / of;
  const rows: PartRow[] = [];
  const without: Record<string, number> = {};
  for (const kind of KINDS) {
    without[kind.name] = best.rating - rate({ ...base, stages: { ...allAt(3), [kind.name]: 0 } }).rating;
    yield ++at / of;
    for (let stage = 1; stage <= 3; stage++) {
      const build: Build = { ...base, stages: { [kind.name]: stage } };
      const pad = measure(build);
      const adds = rate(build).rating - found.rated.rating;
      yield ++at / of;
      const short = stage === 3 ? 0 : best.rating - rate({ ...base, stages: { ...allAt(3), [kind.name]: stage } }).rating;
      yield ++at / of;
      const better = gain(MEANT_FOR[kind.name], found.pad[MEANT_FOR[kind.name]], pad[MEANT_FOR[kind.name]]);
      const before = rows[rows.length - 1];
      const odd: string[] = [];
      if (better < 1) odd.push('Does not do what it is for');
      else if (better < FELT && adds < 2 * SHAKE) odd.push('Hardly to be felt');
      if (adds < -SHAKE) odd.push('Makes the car slower on the road');
      if (stage > 1) {
        if (better < before.better + 0.5) odd.push('No better at its job than the stage before');
        if (adds < before.adds - SHAKE) odd.push('Slower on the road than the stage before');
      }
      rows.push({ kind, stage, part: kind.stages[stage - 1], pad, better, adds, short, odd });
    }
  }
  return { found, best, without, rows };
}

// ---- The handling.
export interface HandlingRow {
  title: string;
  build: Build;
  feel: Feel;
}
/** How the car answers as found, with everything at each stage, with each kind of part alone at its best, and with each of the ECU's presets on the best car. */
export function* handlingReport(car: CarName = 'coupe', easy = true): Slowly<HandlingRow[]> {
  const base: Build = { ...plain(car), easy };
  const builds: Array<[string, Build]> = [
    ['As found', base],
    ...[1, 2, 3].map((stage): [string, Build] => [`Everything at ${stage}`, { ...base, stages: allAt(stage) }]),
    ...KINDS.map((kind): [string, Build] => [`${kind.title} 3`, { ...base, stages: { [kind.name]: 3 } }]),
    ...PRESETS.slice(1).map((preset): [string, Build] => [`All 3, ${preset.title.toLowerCase()}`, { ...base, stages: allAt(3), dials: preset.dials }]),
  ];
  const out: HandlingRow[] = [];
  for (const [title, build] of builds) {
    out.push({ title, build, feel: feel(build) });
    yield out.length / builds.length;
  }
  return out;
}

// ---- The jobs.
export interface JobRow {
  route: Route;
  job: Job;
  /** Seconds for each driver in the car at each stage: times[stage][driver]. Not a number if he did not get there. */
  times: Array<Record<SkillName, number>>;
  /** How whole the load came, the same way. */
  whole: Array<Record<SkillName, number>>;
}
export function* jobsReport(car: CarName = 'coupe', easy = true): Slowly<JobRow[]> {
  const out: JobRow[] = [];
  let at = 0;
  for (const route of WORK) {
    const row: JobRow = { route, job: route.job!, times: [], whole: [] };
    for (let stage = 0; stage <= 3; stage++) {
      const times = {} as Record<SkillName, number>;
      const whole = {} as Record<SkillName, number>;
      for (const { name } of SKILLS) {
        const run = drive({ ...plain(car), stages: allAt(stage), easy }, route, name);
        times[name] = run.done ? run.seconds : NaN;
        whole[name] = run.whole;
      }
      row.times.push(times);
      row.whole.push(whole);
      yield ++at / (WORK.length * 4);
    }
    out.push(row);
  }
  return out;
}

/**
 * Three times to beat, from the least time there is: Trackmania's shares for its gold, silver and bronze (1.06, 1.2
 * and 1.5 times the best), to the whole second above (the half, under ten). `stage` is the car they are meant to be a fair test for.
 */
export const SHARES = [1.06, 1.2, 1.5] as const;
export const marksFrom = (row: JobRow, stage: number): [number, number, number] => SHARES.map((share) => {
  const mark = row.times[stage].best * share;
  return mark < 10 ? Math.ceil(mark * 2) / 2 : Math.ceil(mark);
}) as [number, number, number];
/** Which mark a time earns: 0 the best, 3 none. */
export const earns = (marks: readonly number[], seconds: number): number => {
  const at = marks.findIndex((mark) => seconds <= mark);
  return at < 0 ? marks.length : at;
};
