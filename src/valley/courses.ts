import * as THREE from 'three';
import type { Car } from '../car/car';
import type { LabDrive } from '../car/labDrive';
import { wantsTouch } from '../input';
import { hasPad } from '../pad';
import { makeGhost } from './coursesGhost';
import { keepsCourses, type Way } from './coursesKept';
import { gatesOf, makeLights, type Gate } from './coursesLights';
import { coursesOf, laysCourses, placeAt, type Course } from './coursesLine';
import { COURSES, PAYS, type CourseName } from './coursesList';
import { makePaper, makeRoadList, points } from './coursesPaper';
import { markOf, Run } from './coursesRun';
import { unpacked } from './coursesTape';
import { time } from './jobsBest';
import { desk } from './jobsDesk';
import type { Pace } from './pace';
import type { Obstacles } from './part';
import type { ValleyLand } from './valleyLand';

/**
 * ROADS TO DRIVE WELL. Eight of the valley's roads begin and end between two tall lanterns (coursesLights.ts). Whoever drives through
 * the first pair is on one: a clock runs, his slides are counted, and his own best run drives ahead of him. Nobody asks him whether he wants
 * to, and he need not say when he no longer does: he turns off, and it is over. What each road asks for is in coursesList.ts, how
 * one go at it is judged in coursesRun.ts and coursesSlide.ts, and docs/courses.md says what it was all measured with.
 *
 * WITH SOMETHING IN HAND it all stays quiet: the lanterns are dark and nothing counts. A delivery has a line, a clock and marks of its
 * own, and two clocks at once would be read for one another. Nor could "again" be offered, because the load would stay behind.
 * On the way to fetch a load nothing is lost yet, and there it counts.
 */
export type GhostOf = 'clock' | 'slide' | 'off';
export interface CoursesAsks {
  land: ValleyLand;
  drive: LabDrive;
  car: Car;
  obstacles: Obstacles;
  page: HTMLElement;
  camera: THREE.Camera;
  pace: Pace;
  go(x: number, z: number, heading: number): void;
  /** Stand up again whatever has been knocked over. */
  mend(): void;
  /** A place's name, quietly, and a few words, as soon as nothing else is being said; no name takes back what still waits. */
  place(title: string, under: string): void;
  /** The road he is on, for the small map; null when he no longer is. */
  follow(way: { x: ArrayLike<number>; z: ArrayLike<number> } | null): void;
  /** Marks had for the first time are worth this much, if there is a tin. */
  coins?(sum: number, from: string): void;
}
const GHOST = 'isekai-valley-ghost';
/** So far from its first lanterns a gate is looked at in every step. */
const NEAR = 60;
/** Nobody begins slower than this, metres a second: he may be turning round there. */
const ROLLS = 3;
/** The car has not driven this far in a step: it was put there. */
const PUT = 4;
/** "Again" puts him so far before the lanterns, rolling as fast as he came to them, but no slower or faster than this. */
const BEFORE = 44;
const ENTERS = [12, 20] as const;
/** The line is written so often, seconds. */
const WRITES = 0.06;
/** The ghost waits at the lanterns for whoever comes nearer than this. */
const WAITS = 110;

export async function makeCourses(asks: CoursesAsks) {
  const { land, drive, obstacles, pace } = asks;
  for (const lays = laysCourses(land); !lays.next().done; ) if (pace.due) await pace.rest();
  const courses = coursesOf(land);
  const { gates, ends } = gatesOf(courses);
  const lights = makeLights(land, gates, obstacles);
  if (pace.due) await pace.rest();
  const ghost = makeGhost(land, asks.car, drive);
  const kept = keepsCourses();
  const object = new THREE.Group();
  object.name = 'Courses';
  object.add(lights.object, ghost.object);

  let run: Run | null = null;
  /** The road whose run is being driven or has just been, for "again"; and how fast he came to it. */
  let last: Course | null = null;
  let entered = 14;
  /** Whose run the ghost has. */
  let shown: { course: Course; which: GhostOf } | null = null;
  let ghostIs: GhostOf = 'clock';
  try {
    const was = localStorage.getItem(GHOST);
    if (was === 'slide' || was === 'off') ghostIs = was;
  } catch {
    // (A browser that keeps nothing: it is the best time's.)
  }
  /** A gate that has just been gone through shines for a moment. */
  let shines: { gate: Gate; left: number } | null = null;
  let near: Course[] = [];
  let looked = Infinity;
  let wrote = 0;
  let homeAt = -1;
  /** How far the ghost is in its run, seconds. */
  let ghosts = 0;
  /** The ghost stands at the lanterns ahead of him. */
  let waits = false;
  const was = { x: drive.x, z: drive.z, known: false };
  const busy = () => desk.inHand() !== '';

  const paper = makePaper(asks.page, () => void again());
  /** The ghost for this road, by what he has chosen; of one that has only the other run, that. */
  const haunt = (course: Course | null) => {
    if (course && shown?.course === course && shown.which === ghostIs) return;
    shown = course ? { course, which: ghostIs } : null;
    const runs = course && ghostIs !== 'off' ? kept.of(course.def.name)?.runs : null;
    ghost.take(unpacked(runs?.[ghostIs as Way] ?? null) ?? unpacked(runs?.clock ?? runs?.slide ?? null), course);
  };
  // (What begins here is said when there is room for words. If there was none until now, it is said no more.)
  const over = () => ((run = null), paper.line(false), asks.follow(null), asks.place('', ''));
  const leave = (word = '') => {
    if (!run) return;
    over();
    if (word) asks.place(word, 'It counts again from the lanterns.');
  };
  const begin = (course: Course, late: number) => {
    // (The ghost is taken before the clock starts: reading it takes a moment.)
    haunt(course);
    run = new Run(course, drive, late);
    last = course;
    entered = drive.going;
    shines = { gate: ends.get(course)!.from, left: 1 };
    paper.line(true);
    asks.follow(course);
    // (On the next round the last one's paper is still up, and says all there is to say.)
    if (paper.open && homeAt === COURSES.indexOf(course.def)) return paper.soon();
    paper.shut();
    const mine = kept.of(course.def.name);
    const next = (way: Way) => {
      const got = mine?.got[way] ?? 0;
      return got < 3 ? course.def[way][2 - got] : null;
    };
    const [clock, slide] = [next('clock'), next('slide')];
    const under = [clock && time(clock), slide && `${points(slide)} by sliding`].filter(Boolean).join(', or ');
    // (Whoever comes upon it for the first time is told what this is.)
    asks.place(course.def.title, !COURSES.some(({ name }) => kept.of(name)) ? 'From here to the next two tall lanterns, against the clock. Slides count, too.' : under ? `For the next mark: ${under}` : `Your best: ${time(mine!.clock!)} and ${points(mine!.slide ?? 0)}`);
  };
  const home = (done: Run) => {
    const { def } = done.course;
    const marks = { clock: markOf(def.clock, done.seconds, true), slide: markOf(def.slide, done.slide.total, false) };
    const { was, better, first } = kept.home(def.name, done.seconds, done.slide.total, marks, () => done.tape.packed());
    const pays = (['clock', 'slide'] as const).reduce((sum, way) => sum + first[way].reduce((a, k) => a + PAYS[way][k], 0), 0);
    // (At home it is said as "From the marks on the cloud road".)
    if (pays) asks.coins?.(pays, `the marks ${def.title.replace(/^The /, 'on the ').replace(/^Round /, 'round ').replace(', ', ' ')}`);
    shines = { gate: ends.get(done.course)!.to, left: 1.6 };
    homeAt = COURSES.indexOf(def);
    paper.home({ def, seconds: done.seconds, points: done.slide.total, marks, was, better, pays, tin: !!asks.coins }, wantsTouch() ? '' : hasPad() ? ' (Y)' : ' (T)');
    // (He has a better ghost now, for the next time.)
    if (better.clock || better.slide) shown = null;
    over();
  };

  /** Back to the start, rolling: the car stands before the lanterns when the page is drawn next. */
  const again = (): boolean => {
    const course = run?.course ?? (paper.open ? last : null);
    if (!course || busy()) return false;
    const far = Math.hypot(course.x[0] - drive.x, course.z[0] - drive.z);
    const goes = () => {
      leave();
      paper.shut();
      const { x, z, heading } = startOf(course);
      // (The cart in the road that he ran down the last time stands there again, or each go would be easier than the one before.)
      asks.mend();
      asks.go(x, z, heading);
      drive.speed = Math.min(ENTERS[1], Math.max(ENTERS[0], entered));
      was.known = false;
      looked = Infinity;
      haunt(course);
    };
    // (From far off it takes a moment to build what stands there: the button says so first.)
    if (far < 250) goes();
    else paper.waits(), requestAnimationFrame(() => setTimeout(goes, 30));
    return true;
  };
  const startOf = (course: Course) => {
    const { x, z, dx, dz } = placeAt(course, Math.max(0, course.from - BEFORE));
    return { x, z, heading: Math.atan2(-dx, -dz) };
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyT' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !desk.away && !desk.map && !desk.waits && !(e.target instanceof HTMLTextAreaElement)) again();
  });

  const lit = (gate: Gate): number => {
    if (shines?.gate === gate) return 1 + shines.left;
    if (busy()) return 0;
    if (run) return ends.get(run.course)!.to === gate ? 1 : 0.18;
    const far = Math.hypot(gate.x - drive.x, gate.z - drive.z);
    return courses.some((c) => ends.get(c)!.from === gate) ? 0.62 + 0.38 * Math.max(0, 1 - far / 140) : 0.3;
  };

  const all = {
    object,
    courses,
    gates,
    kept,
    ghost,
    get run() {
      return run;
    },
    get paper() {
      return paper.open;
    },
    startOf: (name: CourseName) => startOf(courses.find((c) => c.def.name === name)!),
    /** After each small step of the car. */
    stepped(dt: number): void {
      const moved = Math.hypot(drive.x - was.x, drive.z - was.z);
      const put = was.known && moved > PUT;
      const [wx, wz, known] = [was.x, was.z, was.known && !put];
      Object.assign(was, { x: drive.x, z: drive.z, known: true });
      if (run) {
        if (busy()) return leave();
        // (Put back on the road he goes on, and the clock has run on; taken somewhere else by the map he does not.)
        if (put) return moved < NEAR ? run.moved(drive) : leave();
        for (const post of obstacles.nearPosts) if (Math.abs(post.x - drive.x) < 4 && Math.abs(post.z - drive.z) < 4) run.slide.near(post, Math.hypot(post.x - drive.x, post.z - drive.z) - post.radius, run.on.i);
        const state = run.step(drive, dt);
        const { slide } = run;
        if (slide.ended) paper.closed(slide.ended === 'kept', slide.last), (slide.ended = null);
        if (state === 'left') leave(run.course.def.title);
        else if (state === 'home') home(run);
        // (Whoever turns off on to another of the eight comes to its lanterns sooner than this one is over: it begins there all the same.)
        if (run && !run.beside) return;
      }
      if (!known || !near.length || drive.speed < ROLLS || busy()) return;
      for (const course of near) {
        if (course === run?.course) continue;
        const { x, y, z, dx, dz, left, right } = ends.get(course)!.begins;
        const [then, now] = [(wx - x) * dx + (wz - z) * dz, (drive.x - x) * dx + (drive.z - z) * dz];
        if (then >= 0 || now < 0 || Math.abs(drive.y - y) > 4) continue;
        const aside = (drive.z - z) * dx - (drive.x - x) * dz;
        if (aside < -left || aside > right) continue;
        return begin(course, (now / (now - then)) * dt);
      }
    },
    /** Once a frame. */
    update(dt: number, evening: number): void {
      if ((looked += dt) > 0.3) {
        looked = 0;
        near = courses.filter((c) => Math.hypot(ends.get(c)!.from.x - drive.x, ends.get(c)!.from.z - drive.z) < Math.max(NEAR, drive.going * 2));
        // (Who comes to a road's beginning is met there by his own best run.)
        if (!run && !busy()) {
          const [fx, fz] = [-Math.sin(drive.heading), -Math.cos(drive.heading)];
          const next = courses.find((c) => {
            const { x, z, dx, dz } = ends.get(c)!.begins;
            const along = (drive.x - x) * dx + (drive.z - z) * dz;
            return along < 2 && along > -WAITS && Math.hypot(drive.x - x, drive.z - z) < WAITS && fx * dx + fz * dz > 0.3;
          });
          if (next) haunt(next);
          else if (!ghost.object.visible) haunt(null);
          waits = !!next;
        }
      }
      if (shines && (shines.left -= dt * 1.3) <= 0) shines = null;
      if (run && (wrote += dt) > WRITES) {
        wrote = 0;
        const { slide, seconds, far } = run;
        const mine = ghostIs === 'clock' ? ghost.behind(far, seconds) : null;
        paper.shows({ seconds, points: slide.total, behind: mine, open: slide.worth, times: slide.times });
      }
      paper.update(dt);
      lights.update(dt, drive.x, drive.z, evening, lit);
      ghosts = run ? run.seconds : waits ? 0 : ghosts + dt;
      ghost.update(dt, ghosts, ghostIs !== 'off' && !busy() && (!!run || waits), asks.camera.position);
    },
    again,
    /** The page is the garage's again. */
    leave: () => (leave(), paper.shut(), (was.known = false)),
    /** Which run the ghost has, or none: the button's words, and the next of the three. */
    ghostSays: () => `Ghost: ${{ clock: 'best time', slide: 'best slide', off: 'off' }[ghostIs]}`,
    ghostNext(): void {
      ghostIs = ghostIs === 'clock' ? 'slide' : ghostIs === 'slide' ? 'off' : 'clock';
      shown = null;
      if (run) haunt(run.course);
      try {
        localStorage.setItem(GHOST, ghostIs);
      } catch {
        // (It lasts as long as the page.)
      }
    },
    /** The list beside the map: `mark` is told of the road he has pressed there. */
    list: (mark: (road: { x: number; z: number; heading: number; title: string; way: { x: ArrayLike<number>; z: ArrayLike<number> } }) => void) => {
      const list = makeRoadList(COURSES, kept.of, (name) => {
        const course = courses.find((c) => c.def.name === name)!;
        list.write(name);
        mark({ ...startOf(course), title: course.def.title, way: course });
      });
      return { el: list.el, write: (title: string | undefined) => list.write(COURSES.find((c) => c.title === title)?.name ?? null) };
    },
  };
  return all;
}
export type Courses = Awaited<ReturnType<typeof makeCourses>>;
