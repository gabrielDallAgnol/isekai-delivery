import { drive as drives, driverFor, lineOf, skillNamed, type Skill, type SkillName } from './driver';
import { plain, Rig, STEP, type Build } from './rig';
import type { Route } from './roads';
import { drawsAt } from './streetSlider';
import type { Course } from '../valley/coursesLine';
import { Run } from '../valley/coursesRun';
import type { SlideCount } from '../valley/coursesSlide';
import type { LabDrive } from '../car/labDrive';
import type { DriveInput } from '../input';

/**
 * The roads one drives for their driving (src/valley/coursesList.ts), on the bench. For the clock they have the bench's own four
 * drivers. For the slide they need one who slides on purpose, and he is here. The points are counted by the game's own
 * counting (src/valley/coursesRun.ts), step by step, so a number changed there is changed here.
 *
 * What the bench does not know: the lanterns, fences and houses beside the road. A run that leaves the road is called unclean.
 */
export function routeOf(course: Course): Route {
  // (Where one street is left for another something stands in the corner: nobody cuts that one.)
  const corner = (x: number, z: number) => course.joints.some((j) => Math.hypot(j.x - x, j.z - z) < 24);
  const line = Array.from(course.x, (x, i) => ({ x, z: course.z[i], y: course.y[i], half: corner(x, course.z[i]) ? 2.4 : course.half[i] }));
  return { name: course.def.name, title: course.def.title, line, length: course.s[course.s.length - 1], enters: 12, stops: false, job: null, posts: [], blocks: [], roads: [], square: null };
}
const routes = new WeakMap<Course, Route>();
export const routeFor = (course: Course): Route => routes.get(course) ?? (routes.set(course, routeOf(course)), routes.get(course)!);

/** How one slides: how far out he wants the tail, radians; how late his hands are, seconds; how much of what a slide can hold he dares; and whether he swings her across from bend to bend. */
export interface Slider {
  title: string;
  out: number;
  late: number;
  dares: number;
  links: boolean;
  /** He slides nothing gentler than a bend that turns by so much, radians. */
  from: number;
}
export type SliderName = 'fair' | 'good' | 'master';
const D = Math.PI / 180;
/** GUESSES, as the bench's other drivers are: somebody who has done the road a few times, somebody who does it well, and one who has nothing left to learn. */
export const SLIDERS: Record<SliderName, Slider> = {
  fair: { title: 'Fair', out: 24 * D, late: 0.14, dares: 0.78, links: false, from: 0.7 },
  good: { title: 'Good', out: 30 * D, late: 0.09, dares: 0.92, links: true, from: 0.45 },
  master: { title: 'Master', out: 36 * D, late: 0.03, dares: 1, links: true, from: 0.35 },
};

export interface Slid {
  done: boolean;
  seconds: number;
  points: number;
  best: number;
  bends: number;
  /** Seconds he was off the road and its shoulder. */
  off: number;
  /** How many slides he began, and how many of them went right round. */
  slides: number;
  spun: number;
}

const turnOf = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** What a car draws its way in by, m/s², when it slides with its tail so far out (measured with the bench's rig in the car as found: 11 at 14 degrees, 14 at 20, 17 at 27, 20 at 35). */
const holds = (out: number): number => 4.6 + (out / D) * 0.45;
const outFor = (pull: number): number => ((pull - 4.6) / 0.45) * D;
/** How much harder than the car as found this one draws its way in with its tail as far out. He knows his car: he comes to a bend as fast as this one goes round it sideways. */
const harder = (build: Build): number => drawsAt(build, 30 * D) / drawsAt({ ...plain(), easy: build.easy }, 30 * D);
interface Bend { from: number; to: number; side: number; turn: number }

/**
 * One who slides on purpose: asked sixty times a second, he says what his hands do. (As the bench's other driver is, driver.ts: so a run
 * file can put him into the real game.)
 */
export function sliderFor(course: Course, name: SliderName, pace = 1, weaves = false, build: Build = plain()): { look(drive: LabDrive): DriveInput; readonly slides: number } {
  const how = { ...SLIDERS[name], dares: SLIDERS[name].dares * pace };
  const route = routeFor(course);
  const line = lineOf(route, 0.45);
  const n = line.s.length;
  const more = harder(build);
  // The bends he slides: where the line turns, taken together.
  const bends: Bend[] = [];
  for (let i = 2; i < n - 2; i++) {
    if (Math.abs(line.bend[i]) < 1 / 95) continue;
    const side = Math.sign(line.bend[i]);
    const from = i;
    let turn = 0;
    for (; i < n - 2 && line.bend[i] * side > 1 / 130; i++) turn += Math.abs(line.bend[i]) * (line.s[i + 1] - line.s[i]);
    if (turn > how.from) bends.push({ from: line.s[from], to: line.s[i], side, turn });
  }
  // How fast each place may be come to, from the end backwards.
  const v = new Float64Array(n);
  for (let i = 0; i < n; i++) v[i] = Math.min(60, Math.sqrt((holds(how.out) * more * how.dares) / Math.max(1e-4, Math.abs(line.bend[i]))));
  const gentle = 5.5 * how.dares;
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * gentle * (line.s[i + 1] - line.s[i])));


  let at = 1;
  let clock = 0;
  let slides = 0;
  let now: { side: number; t: number } | null = null;
  let was = 0;
  let wasWay: number | null = null;
  const queue: DriveInput[] = [];
  const wait = Math.round(how.late * 60);
  const look = (drive: LabDrive): DriveInput => {
    const going = Math.max(3, drive.going);
    // (He knows his own hands are late, and looks at where the car is about to be.)
    const goes = drive.heading + drive.slip;
    const way = goes + turnOf(goes - (wasWay ?? goes)) * 60 * how.late;
    wasWay = goes;
    const [px, pz] = [drive.x - Math.sin((way + goes) / 2) * going * how.late, drive.z - Math.cos((way + goes) / 2) * going * how.late];
    let i = at;
    while (i < n - 3 && (line.x[i + 1] - px) * (line.x[i + 1] - line.x[i]) + (line.z[i + 1] - pz) * (line.z[i + 1] - line.z[i]) < 0) i++;
    const here = line.s[i];
    const [dx, dz] = [line.x[i + 1] - line.x[i], line.z[i + 1] - line.z[i]];
    const long = Math.hypot(dx, dz) || 1;
    const left = -((pz - line.z[i]) * dx - (px - line.x[i]) * dz) / long;
    const lineWay = Math.atan2(-dx, -dz);
    const across = turnOf(lineWay - way);
    const reach = now ? 0.32 : 0.27;
    let j = i;
    while (j < n - 2 && line.s[j] < here + going * reach) j++;
    const settles = 4 + going * 0.6;
    const wants = line.bend[j] + (2 * Math.sin(across)) / settles - left / settles ** 2;
    const pull = wants * going * going;
    const bend = bends.find((b) => b.to > here + 2);
    const over = drive.speed - v[Math.min(n - 1, i + 2 + Math.round((going * 0.1) / 2))];
    const pedals = { throttle: over < -0.3 ? 1 : over < 0.4 ? 0.5 : 0, brake: over > 0.6 ? Math.min(1, over * 0.4) : 0 };
    if (weaves) {
      // (For the count's own sake: he swings her from side to side all the way, bend or no bend, and keeps to the road.)
      const beat = Math.floor(clock / 1.1) % 2 ? 1 : -1;
      const back = Math.abs(left) > 1.5 && Math.sign(left) === -beat;
      return { steer: Math.max(-1, Math.min(1, -wants * 8 + (back ? 0.1 : 0.8) * beat)), throttle: drive.speed < 17 ? 0.9 : 0.35, brake: drive.speed > 20 ? 0.5 : 0, handbrake: clock % 1.1 < 0.2 ? 1 : 0, reset: false };
    }
    if (!now && bend && going > 8 && here > bend.from - going * 0.42 && here < bend.to - Math.max(6, going * 0.45)) {
      now = { side: bend.side, t: 0 };
      slides++;
    }
    if (!now) return { ...pedals, steer: Math.max(-1, Math.min(1, -wants * (9 + going * 0.62))), handbrake: 0, reset: false };
    now.t += 1 / 60;
    const out = drive.slip;
    // (To the left of him is more than 0: the bend's side; her tail then hangs out to the other, and the slip has the other sign.)
    const seen = -out * now.side;
    const rate = (seen - was) * 60;
    was = seen;
    const held = seen + rate * how.late * 0.7;
    const next = bends.find((b) => b.from > (bend?.from ?? here));
    // (Over, too, when the line does not ask for it any more, or she comes too near the inside.)
    const room = route.line[i].half - 1.2;
    const tight = left * now.side > room && across * now.side < 0.1;
    const ends = !bend || bend.side !== now.side || here > bend.to - going * 0.3 || (now.t > 0.7 && (pull * now.side < 3.5 || tight));
    if (ends) {
      const then = bend && bend.side !== now.side ? bend : next;
      if (how.links && then && then.side !== now.side && then.from - here < going * 0.55) {
        now = { side: then.side, t: 0.2 };
        was = -out * now.side;
      } else if (held < 0.12 || now.t > 9) {
        now = null;
        return { ...pedals, steer: 0, handbrake: 0, reset: false };
      } else {
        // (He is done with it: he lifts and lets her come straight.)
        return { steer: Math.max(-1, Math.min(1, -wants * 8)), throttle: 0.15, brake: over > 2 ? 0.4 : 0, handbrake: 0, reset: false };
      }
    }
    const target = Math.max(13 * D, Math.min(52 * D, outFor(Math.max(0, pull * now.side) / more)));
    let hand = held < 6 * D ? 1 : Math.max(-1, Math.min(1, (target - held) * 5.2 - rate * 1.05 + 0.3 + target * 0.5));
    if (now.t < 0.34 && held < 14 * D) hand = 1;
    return { steer: -now.side * hand, throttle: over < 1 ? 1 : 0.35, brake: over > 3.5 && now.t > 0.4 ? 0.3 : 0, handbrake: now.t < 0.16 ? 1 : 0, reset: false };
  };
  return {
    get slides() {
      return slides;
    },
    look(drive) {
      clock += 1 / 60;
      let best = Infinity;
      for (let i = Math.max(0, at - 6), to = Math.min(n - 2, at + 10), from = i; i <= to; i++) {
        const far = Math.hypot(line.x[i] - drive.x, line.z[i] - drive.z) + (i - from) * 1e-6;
        if (far < best) (best = far), (at = i);
      }
      queue.push(look(drive));
      return queue.length > wait ? queue.shift()! : { steer: 0, throttle: 1, brake: 0, handbrake: 0, reset: false };
    },
  };
}

/** One go of his at a road. `each` is told of every step. */
export function slide(build: Build, course: Course, name: SliderName, pace = 1, each?: (rig: Rig, run: Run | null) => void, weaves = false): Slid {
  const route = routeFor(course);
  const { line } = route;
  const n = line.length;
  const his = sliderFor(course, name, pace, weaves, build);
  const rig = new Rig(build);
  const { drive } = rig;
  let at = 1;
  drive.ground = (x, z) => {
    const i = Math.min(n - 2, Math.max(1, at));
    const [a, b] = [line[i - 1], line[i + 1]];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    return a.y + ((b.y - a.y) * ((x - a.x) * dx + (z - a.z) * dz)) / Math.max(1e-6, dx * dx + dz * dz);
  };
  drive.place(line[0].x, line[0].z, Math.atan2(-(line[2].x - line[0].x), -(line[2].z - line[0].z)));
  drive.speed = route.enters;
  let run: Run | null = null;
  let [off, spun, half] = [0, 0, 0];
  let asked: DriveInput = { steer: 0, throttle: 1, brake: 0, handbrake: 0, reset: false };
  const limit = 90 + route.length / 5;
  while (rig.seconds < limit) {
    let best = Infinity;
    for (let i = Math.max(0, at - 6), to = Math.min(n - 2, at + 10), from = i; i <= to; i++) {
      const far = Math.hypot(line[i].x - drive.x, line[i].z - drive.z) + (i - from) * 1e-6;
      if (far < best) (best = far), (at = i);
    }
    if (half++ % 2 === 0) asked = his.look(drive);
    rig.step(asked);
    if (run) {
      const { slide } = run;
      const ended = slide.ended;
      run.step(drive, STEP);
      if (slide.ended === 'spun' && ended !== 'spun') spun++;
      slide.ended = null;
      const { on } = run;
      const room = course.half[on.i] + (on.aside < 0 ? course.left[on.i] : course.right[on.i]);
      if (Math.abs(on.aside) > room) off += STEP;
      each?.(rig, run);
      if (run.state !== 'on') break;
    } else {
      if (at * 2 > course.from - 14 && at * 2 < course.from + 30) {
        const [dx, dz] = [course.x[at + 1] - course.x[at], course.z[at + 1] - course.z[at]];
        const far = course.s[at] + ((drive.x - course.x[at]) * dx + (drive.z - course.z[at]) * dz) / (Math.hypot(dx, dz) || 1);
        if (far >= course.from) run = new Run(course, drive);
      }
      each?.(rig, null);
    }
  }
  const count: SlideCount | undefined = run?.slide;
  return { done: run?.state === 'home', seconds: run?.seconds ?? 0, points: count?.total ?? 0, best: count?.best ?? 0, bends: course.many, off, slides: his.slides, spun };
}

/** What he comes to when he has tried it a few times, some of them slower: the run with the most points of those that stayed on the road, but for a moment. */
export function slideBest(build: Build, course: Course, name: SliderName): Slid & { pace: number } {
  let best: (Slid & { pace: number }) | null = null;
  const good = (r: Slid) => r.done && r.off < 1.2;
  for (const pace of [1, 0.92, 0.84, 0.76, 0.68, 0.6]) {
    const run = { ...slide(build, course, name, pace), pace };
    if (!best || (good(run) && !good(best)) || (good(run) === good(best) && (good(run) ? run.points > best.points : run.done === best.done ? run.off < best.off : run.done))) best = run;
  }
  return best!;
}

/** The bench's own driver on a road, by the course's clock: from the one pair of poles to the other, and not from where he set off. */
export function clocked(build: Build, course: Course, name: SkillName): { seconds: number; points: number; clean: boolean } {
  const route = routeFor(course);
  const run = drives(build, route, name, true);
  // (His times are kept sixty times a second and laid against the line again.)
  let [from, to] = [0, 0];
  const n = course.s.length;
  let at = 0;
  for (const t of run.trace) {
    for (let k = at, least = Infinity; k < Math.min(n - 1, at + 8); k++) {
      const far = Math.hypot(course.x[k] - t.x, course.z[k] - t.z);
      if (far < least) (least = far), (at = k);
    }
    const [dx, dz] = [course.x[at + 1] - course.x[at], course.z[at + 1] - course.z[at]];
    const s = course.s[at] + ((t.x - course.x[at]) * dx + (t.z - course.z[at]) * dz) / (Math.hypot(dx, dz) || 1);
    if (!from && s >= course.from) from = t.t;
    if (!to && s >= course.to) to = t.t;
  }
  return { seconds: to ? to - from : NaN, points: 0, clean: run.done && !run.hits && run.off < 0.35 };
}
export type { Skill };
export { driverFor, skillNamed };
