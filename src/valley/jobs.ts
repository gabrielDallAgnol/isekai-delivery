import type * as THREE from 'three';
import type { LabDrive } from '../car/labDrive';
import { DeliveryOf, type News } from '../garage/delivery';
import { yen } from '../garage/goods';
import { Kite } from '../garage/kite';
import { SQUARES } from '../map/valley';
import type { Broke } from './dressing';
import type { Lot } from './housesPlan';
import { heardOf } from '../kept';
import type { Season } from '../look/season';
import type { Steps } from '../steps';
import { boardOn, dateOf, dayOf, FIVE, isBoard, isDone, type BoardName } from './board';
import { better, BESTS, doneIn, figureOf, keepBests, percentOf, readBests, time, topOf, WAYS, type Best, type Way } from './jobsBest';
import { clock, makeCards, type Finished } from './jobsCards';
import { desk } from './jobsDesk';
import { asksFor, openedBy, paysAgain, SHARES, TOO_LATE, VALLEY_JOBS, valleyJob, type ValleyJob, type ValleyJobName, type WrittenJob } from './jobsList';
import { byTheRoad, doorAt, HAND_OVER, type DoorPlace } from './jobsPlace';
import { JobThings } from './jobsThings';
import { ON_BRIDGE, type ValleyLand } from './valleyLand';
import type { Marked } from './valleyMap';
import { waySteps, type WayThere } from './wayTo';

/**
 * The deliveries of the valley, while nobody lives in it. A load is taken in a ring on the ground and handed in at the
 * door where the kite flies: the car stops in the ring there, the door slides, a lantern is lit and there is a note.
 * What a delivery is worth is counted as the garage counts it (garage/delivery.ts), by each small step of the car.
 *
 * It goes through four states: `idle` (nothing on the roof; the kite flies over a load that waits near by, if one does),
 * `ready` (loaded, and nothing counted yet: that waits until the car has driven off, `OFF`), `on`, and `done` (handed in and
 * counted, the paper about to be shown). Whatever happens to the car, one of these is still true: a car that is put back
 * on the road keeps its load, a little shaken; one that the map takes somewhere has left its load behind (jobsDesk.ts).
 */

/** What the jobs are given by the page. */
export interface JobsAsks {
  land: ValleyLand;
  lots: Lot[];
  drive: LabDrive;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  base: string;
  light: boolean;
  /** The car's own group: a load is tied on its roof. */
  car: THREE.Group;
  /** Show a place on both maps, or nothing. */
  mark(at: Marked | null): void;
  /** Send the hour toward the evening or the day. */
  evening(on: boolean): void;
  /** Put the car somewhere. */
  go(x: number, z: number, heading: number): void;
  /** Stand up again whatever was broken: asked when a job begins, whether it is paid for breaking things or hurt by them. */
  mend?(): void;
  /** The box on the page that the papers are put into. */
  page: HTMLElement;
  /** How much of a knock reaches the load, by the car's springs: 1 is all of it. */
  cargo?(): number;
  /** Which job is in hand now, if any: taken, on the way to it, or on its way. */
  hand?(job: ValleyJob | null, loaded?: boolean): void;
  /** What one was paid when it was handed in, by which mark, and what it was worth, which is more when the trip to the load was left out. */
  paid?(sum: number, job: ValleyJob, mark: number, worth: number): void;
  /** How a slide is done with what is in his hands, in a sentence; and whether what he presses for it is to be lit. */
  slides?(): string;
  showSlide?(on: boolean): void;
  /** What is paid is only his once he is home. */
  home?: boolean;
  /** Turn the valley to a season for as long as a load wants it, or back (null). */
  season?(name: Season | null): void;
  /** What there is at home for whoever has done all five of the day, in a few words. */
  gift?(day?: number): string;
  /** How many hidden places nobody has found yet; and what is said, once, when the last of all the deliveries has been made for the first time. */
  hidden?(): number;
  round?(text: string): void;
}
export interface Jobs {
  /** Whether a card is open that the world should wait behind. */
  readonly open: boolean;
  /** Something to be looked at while the car stands: the door that has just been opened. */
  readonly look: { x: number; y: number; z: number } | null;
  /** Open or close the list of jobs. */
  show(open: boolean): void;
  /** Round each small step of the car, which is where a knock is felt. */
  stepped(dt: number): void;
  /** Once a frame. */
  update(dt: number): void;
  broke(what: Broke): void;
  /** For run files: begin a job (the car is put at its start), and leave the one under way. */
  begin(name: ValleyJobName): void;
  giveUp(): void;
  /** A job was taken at home: its load is fetched where it waits, and is on the roof as soon as the car stops there. Or none was. */
  fetch(name: string | null): void;
  /** What he has to know before all else, for as long as he does not: how the car is driven. '' when he does. */
  teach(text: string): void;
  /** A few words for a moment. */
  say(text: string): void;
  /** The name of a place that has just been found, and what lay there. */
  place(title: string, under: string): void;
  /** The car goes home: whatever was on its roof is where it came from again. */
  leave(): void;
  state(): Record<string, unknown>;
}

/** What being put back on the road does to the load. */
const PUT_BACK = 0.06;
/** Seconds between two looks at how far off the road the car is (and two writings of the line), and between two at what waits near by. */
const LOOKS = 0.1;
const NEAR_BY = 0.5;
/** A load that waits is shown from this far, metres. */
const WAITS_WITHIN = 420;
/** Whoever was put somewhere has come to a load by himself if it lies further from there than this, metres. */
const CAME_FROM = 500;
/** Whoever goes on to the next one and has further to it than this is told that he may be put there, metres. */
const A_LONG_WAY = 1000;
/** Seconds from the hand-over to the paper: time to turn to the door and see it slide. */
const PAPER_AFTER = 2.1;
/** So near to a ring, metres, somebody new is told to stop in it; and so long, seconds, he is told by what he finds the way there, or how a slide is done. */
const SEES_RING = 70;
const TOLD_FOR = 9;
/** So near to a place that a load has to go past, metres, he has been there: the whole road, and a car's length more. */
const GOES_PAST = 13;
/** For so many deliveries it is said that the money is his at home. */
const NEW_TO_IT = 2;
/**
 * A drop from the crest of a bridge taken fast: the car falls away from under its load quicker than the load can fall, and
 * the load comes down on the roof. By how fast the two part, metres a second: its ropes hold so much of that, and the
 * rest hurts. What it comes to on the five arches at one speed and another is said by scripts/runs/valley_jobs.js.
 */
const DROP_HELD = 1.4;
const DROP_HURTS = 0.037;
/** How long a slide has to be held to be paid for, seconds: as garage/delivery.ts has it. One shorter than the second was no try at all, and nothing is said of it. */
const HELD_FOR = 0.8;
const A_TRY = 0.3;
/** Less whole than this, a load that came in time is not called perfect. */
const AS_IT_WAS = 0.95;
/** How much of a load is broken, in words. */
const partGone = (whole: number): string => (whole > 0.85 ? 'some' : whole > 0.71 ? 'a quarter' : whole > 0.58 ? 'a third' : whole > 0.4 ? 'half' : 'most');
/** East of here whoever carries the ice has gone by the sea. */
const BY_THE_SEA = 780;
/** Water on the roof (`spills`): over how long a push has to go on to move it, seconds, and how much of it is lost in a second for each m/s² too many. */
const SWELLS = 0.22;
const SPILLS = 0.0107;
/** How much of the ground has to be sand for it to be as good as a road. */
const SANDY = 0.35;

/**
 * So far from where it was loaded the car has driven off, metres, and all that is counted begins. Whoever has fetched a
 * load often stands with its nose the wrong way in a narrow street, and turning round there takes an ordinary driver eight
 * seconds: on the clock, that was the eel's two better marks gone before he had set out.
 */
const OFF = 9;
/** And so far while his way still lies behind him, or he is on the other side of the ring from it: he has driven on to turn where it is wider. */
const OFF_BEHIND = 25;
/**
 * Trouble: how fast the way out of it is driven, m/s, all its corners taken together; and how many seconds more he needs to
 * turn round, and to stop. With so much left before the bell he is told to go. The way is by road: in the harbour's outer
 * streets that is up to 2.8 times as far as straight across, and by the straight line he was told when it was too late.
 */
const LEAVES = 17;
const TURNS_ROUND = 5;
/** It is looked for from so many seconds before the bell on, this often, seconds, and for this many milliseconds of a frame. */
const LAST = 60;
const LOOKS_HOME = 1;
const A_WHILE = 1;

type Phase = 'idle' | 'ready' | 'on' | 'done';

export function makeJobs({ land, lots, drive, scene, camera, car, mark, evening, go, mend, page, cargo, hand, paid, slides, showSlide, home, hidden, round, season, gift }: JobsAsks): Jobs {
  const things = new JobThings(land, car);
  const kite = new Kite();
  scene.add(things.group, kite.group);
  /** Where each begins and ends, and where it is done if that is on neither: looked for when it is first asked after, since the day's board has others every day. */
  const known = new Map<ValleyJobName, { from: DoorPlace; to: DoorPlace; first: DoorPlace | null }>();
  const places = {
    get(name: ValleyJobName) {
      let at = known.get(name);
      if (!at) {
        const { from, to, first } = valleyJob(name)!;
        known.set(name, (at = { from: doorAt(land, lots, from), to: doorAt(land, lots, to), first: !first ? null : first.how === 'stop' ? doorAt(land, lots, first) : byTheRoad(land, first.called, first.x, first.z) }));
      }
      return at;
    },
  };
  for (const { name } of VALLEY_JOBS) places.get(name);
  const bests = readBests();
  /** Written by another page of the game: what was done there is done here as well. */
  heardOf(BESTS, () => {
    for (const name of Object.keys(bests) as ValleyJobName[]) delete bests[name];
    Object.assign(bests, readBests());
    sinceNear = NEAR_BY;
  });

  let phase: Phase = 'idle';
  let job: ValleyJob = VALLEY_JOBS[0];
  let delivery = new DeliveryOf<ValleyJob>(null, 1);
  /** Trouble: the worth of what is down. */
  let down = 0;
  let until = 0;
  let looked: DoorPlace | null = null;
  /** What the job just handed in came to, for its paper. */
  let result: Finished | null = null;
  /** Which way the ice went, once it is known. */
  let way: Way | null = null;
  /** Whether the slide going on has touched something. */
  let touched = false;
  /** The place where the job is done is shown (`first`), and not yet the door. */
  let there: DoorPlace | null = null;
  /** There is no mark to be had any more, and it has been said. */
  let lost = false;
  /** Trouble: he has been told that it is time to go. */
  let hurried = false;
  /** The way out of it by road, metres, once it is known; the search for it, and how long ago that was begun. */
  let homeward = Infinity;
  let search: Steps<WayThere | null> | null = null;
  let sinceSearch = 0;
  /** Trouble: the way over is shown. */
  let over = false;
  /** Somebody who has never taken a load: he is shown where one waits. */
  let fresh = Object.keys(bests).length === 0;
  /** What the page teaches him before that; for how long he has been told the way, and how a slide is done; and whether he has done one. */
  let first = '';
  let toldWay = 0;
  let toldSlide = 0;
  let slid = VALLEY_JOBS.some(({ name, kind }) => kind === 'sideways' && (bests[name]?.figure ?? 0) > 0);
  /** The last job that was finished or given up: the list opens at the next. */
  let last: ValleyJobName | null = null;
  /** How far off any road the car is, and whether it is on a bridge: looked at a few times a second. */
  let off = 0;
  let bridge = false;
  let sinceLook = 0;
  let sinceNear = NEAR_BY;
  let sinceLine = 0;
  /** The load that waits near by, and the one whose paper was shown and not taken: it is not shown again until the car has left its ring. */
  let waits: ValleyJob | null = null;
  let refused: ValleyJob | null = null;
  /** The one that was taken at home and is still to be fetched: no other is shown until it is on the roof. */
  let wanted: ValleyJob | null = null;
  let short = false;
  /** What is still to be said at home of the round that has just been ended. */
  let ended = '';
  /** Where the car was last put, by a job or by the map, since it left home or handed something in; and what it handed in last. */
  let landed: { x: number; z: number } | null = null;
  let handed: ValleyJobName | null = null;
  /** Whether the load now in hand was come to by himself. */
  let came = true;
  const was = { x: drive.x, z: drive.z, y: drive.y, up: 0, fell: 0 };
  /** How the water on the roof is pushed, m/s² along x and z; how fast the car went a step ago; and what has been spilt since it was last told of. */
  const water = { x: 0, z: 0, vx: 0, vz: 0, known: false, spilt: 0, calm: 0 };
  /** The day's board (board.ts), as it stands now: whoever plays past midnight has another. */
  const today = () => boardOn(bests, doneIn(bests));
  /** The jobs that are to be had by now: the written ones, the day's, and what is in hand, of whatever day that is. */
  const opened = (): ValleyJob[] => {
    const holds = wanted ?? (phase !== 'idle' ? job : null);
    const { open, stones } = today();
    const board = [...open, ...stones].map((name) => valleyJob(name)!);
    if (holds?.board && !board.includes(holds)) board.push(holds);
    return [...openedBy(doneIn(bests), (name) => !!bests[name] || name === holds?.name), ...board];
  };

  /** From the car to where a load waits, straight across. */
  const from = (name: ValleyJobName) => Math.hypot(drive.x - places.get(name).from.x, drive.z - places.get(name).from.z);
  /** Whether he has come to this load by himself: not put there, and not back at the one he has just handed in. */
  const cameBy = (name: ValleyJobName) => {
    const { from: ring } = places.get(name);
    return handed !== name && (!landed || Math.hypot(landed.x - ring.x, landed.z - ring.z) > CAME_FROM);
  };
  /** Whether it would be paid as one done before if it were taken now: it would, if he has to be put there, too. */
  // (One of the day's is handed in once: after that only what is done better counts, however he comes to it.)
  const forLess = (name: ValleyJobName) => !!bests[name]?.paid && (isBoard(name) || !(from(name) <= HAND_OVER && cameBy(name)));
  /**
   * The one after this, of those that are open: the next that has never been done, which begins near where this one ends
   * (jobsList.ts). When all have been, it is the nearest of those that have a mark left to be had, or simply the nearest.
   */
  const nextOf = (name: ValleyJobName | null): ValleyJobName => {
    const open = opened();
    const after = open.findIndex((j) => j.name === name) + 1;
    const those = [...open.slice(after), ...open.slice(0, after)].filter((j) => j.name !== name);
    // (Then the day's, whichever is nearest; and when those are done, what lies under the stone.)
    const fresh = those.find((j) => !j.board && !bests[j.name]);
    if (fresh) return fresh.name;
    const board = those.filter((j) => j.board && !isDone(bests, j.name));
    if (board.length) return board.reduce((a, b) => (from(b.name) < from(a.name) ? b : a)).name;
    const left = those.filter((j) => !j.board && bests[j.name]!.mark > 0);
    const written = those.filter((j) => !j.board);
    return (left.length ? left : written).reduce((a, b) => (from(b.name) < from(a.name) ? b : a)).name;
  };
  const fly = (kind: ValleyJob['kind'], at: DoorPlace) => {
    // (Its string is tied to the lantern's arm, at the left of the door.)
    kite.fly(kind, at.door.x + at.out.x * 0.68 - at.out.z * 1.23, at.door.y + 2.4, at.door.z + at.out.z * 0.68 + at.out.x * 1.23, at.roof);
  };
  // (Flown once and pulled in: it has its paper, and is drawn with all else before anybody drives out.)
  fly(VALLEY_JOBS[0].kind, places.get(VALLEY_JOBS[0].name).from);
  kite.land();
  /** On the maps. Whoever is out for trouble is not shown the way over to the other side until he has made enough of it, or has to go. */
  const onMap = () => {
    const at = there ?? places.get(job.name).to;
    mark({ x: at.x, z: at.z, title: at.called, way: job.kind !== 'trouble' || over });
  };
  /** The kite, the maps and the line all say where to go now: to where the job is done, if that is not on the way, and then to its door. */
  const point = (first: DoorPlace | null) => {
    there = first;
    const at = first ?? places.get(job.name).to;
    fly(job.kind, at);
    // (One that has to be stopped at or gone past has the ring as well: it is what he drives at.)
    if (job.first?.how) things.mark(at);
    onMap();
    cards.say('to', first ? job.first!.goal : job.goal);
  };
  const here = () => {
    Object.assign(was, { x: drive.x, z: drive.z, y: drive.y, up: 0, fell: 0 });
    Object.assign(water, { x: 0, z: 0, known: false });
  };

  /** Nothing in hand any more. */
  const leave = () => {
    phase = 'idle';
    waits = null;
    sinceNear = NEAR_BY;
    things.carry(null);
    things.mark(null);
    kite.land();
    mark(null);
    cards.line(false);
    season?.(null);
  };
  const begin = (name: ValleyJobName) => {
    // (Whoever begins the one he has in hand again has come to it as he had before: nothing has been paid for it yet.)
    const anew = (phase === 'ready' || phase === 'on') && job.name === name;
    leave();
    wanted = null;
    job = valleyJob(name)!;
    hand?.(job, true);
    const { from: at, to } = places.get(name);
    // (What an earlier run has knocked out of the way stands there again: or each time would be easier than the one before.)
    mend?.();
    // (Taken while standing in its ring, it is only loaded.)
    if (from(name) > HAND_OVER || Math.abs(drive.speed) > 0.8) {
      go(at.x, at.z, Math.atan2(-job.faces.x, -job.faces.z));
      landed = { x: at.x, z: at.z };
    }
    if (!anew) came = cameBy(name);
    delivery = new DeliveryOf(job, cargo?.() ?? 1);
    down = off = 0;
    short = bridge = touched = lost = hurried = over = fresh = false;
    refused = looked = way = null;
    homeward = sinceSearch = Infinity;
    search = null;
    toldSlide = 0;
    here();
    things.carry(job.board ? `board ${job.board.look}` : (name as WrittenJob));
    season?.(job.board?.season ?? null);
    water.spilt = water.calm = 0;
    things.hang(to.bare ? null : to);
    things.mark(to);
    evening(job.hour !== 'day');
    cards.line(job);
    point(places.get(name).first);
    cards.held(0);
    phase = 'ready';
    line();
    // (Of a clock only where there is one; and of turning round only to whoever has the way behind him.)
    const behind = nose() < -0.2;
    const waits = job.first?.how ? `First ${job.first.how === 'pass' ? 'past ' : 'to '}${job.first.goal}, where the kite is.` : job.kind === 'sideways' ? (job.first ? `First to ${job.first.goal}, where the kite is.` : 'Every clean slide is paid.') : job.kind === 'trouble' ? 'Break what you can before the bell.' : behind ? 'Turn round, the clock waits.' : 'The clock starts when you drive off.';
    cards.news([job.load && 'Roped on.', waits].filter(Boolean).join(' '), false, 4);
  };
  const giveUp = () => {
    if (wanted) {
      // (Taken at home, and not fetched yet: nothing is on the roof.)
      refused = wanted;
      wanted = null;
      hand?.(null);
      cards.news('Given up. Nobody saw.');
      return leave();
    }
    if (phase === 'idle') return;
    last = job.name;
    leave();
    hand?.(null);
    things.hang(null);
    // (It stands in its own ring still, perhaps: the paper is not pushed at whoever has just given it up.)
    refused = job;
    cards.news('Given up. Nobody saw.');
  };

  /** Which mark it comes to as things stand: 0 the best, 3 none. */
  const markNow = (): number => {
    const marks = job.marks!;
    if (job.kind === 'clock') return delivery.heat;
    if (job.kind === 'careful') return delivery.whole >= marks[0] && delivery.seconds <= job.bell! ? 0 : delivery.whole >= marks[1] ? 1 : delivery.whole >= marks[2] ? 2 : 3;
    const got = job.kind === 'sideways' ? delivery.slides : down;
    const at = marks.findIndex((least) => got >= least);
    return at < 0 ? 3 : at;
  };
  const percent = () => percentOf(delivery.whole);

  /** The line while driving. */
  const line = () => {
    const to = there ?? places.get(job.name).to;
    const metres = Math.hypot(drive.x - to.x, drive.z - to.z);
    cards.say('far', far(metres));
    const now = markNow();
    const { seconds, whole } = delivery;
    let count = '';
    let left = Infinity;
    let says = '';
    if (job.kind === 'clock') {
      left = now < 3 ? job.marks![now] - seconds : 0;
      if (now === 3) says = `+${clock(seconds - job.marks![2])}`;
      if (whole < 0.9) count = percent();
    } else if (job.kind === 'careful') {
      count = percent();
      if (now === 0) left = job.bell! - seconds;
    } else if (job.kind === 'sideways') count = `${delivery.slides} of ${job.most}`;
    else {
      left = Math.max(0, job.bell! - seconds);
      count = `${down}`;
    }
    cards.say('count', count);
    cards.say('left', says || (left < Infinity ? clock(Math.ceil(left)) : ''));
    cards.got(3 - now, left < 6, whole < (job.kind === 'clock' ? 0.9 : 0.6));
    if (job.kind === 'trouble' && !hurried && now < 3 && left < homeward / LEAVES + TURNS_ROUND && homeward < Infinity) (hurried = true), cards.news(`Time to go: ${job.counts!.out.toLowerCase()} before the bell`, false, 3.5);
    if (job.kind === 'trouble' && !over && (now < 3 || hurried)) (over = true), onMap();
    // Nothing more to be had from this go: it is said once, and there is a quick way to begin again.
    if (job.name === 'bowls') things.carry(whole < job.marks![2] ? 'pieces' : 'bowls');
    const nothing = (job.kind === 'careful' || job.kind === 'clock') && (now === 3 || whole === 0);
    if (nothing && !lost) {
      cards.news(job.kind === 'careful' ? (whole === 0 ? job.gone! : job.poor!) : whole === 0 ? 'Nothing left of it to pay for.' : `${job.words[3]}. A little is still paid.`);
      cards.again();
    }
    lost ||= nothing;
  };
  /** How far it is home by road, looked for a little in each frame of the last minute before the bell. */
  const mindHome = (dt: number) => {
    if (hurried || job.bell! - delivery.seconds > LAST) return;
    if (!search && (sinceSearch += dt) >= LOOKS_HOME) (sinceSearch = 0), (search = waySteps(land, drive, places.get(job.name).to));
    const until = performance.now() + A_WHILE;
    while (search) {
      const { done, value } = search.next();
      if (done) (search = null), (homeward = value ? value.metres : homeward);
      else if (performance.now() > until) return;
    }
  };
  const far = (metres: number) => (metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${metres > 100 ? Math.round(metres / 10) * 10 : Math.round(metres)} m`);

  /** What it came to: counted and kept at once, whatever is done before its paper is seen. */
  const counted = (inTime: boolean): Finished => {
    const reached = markNow();
    const mark = inTime ? reached : 3;
    const { seconds } = delivery;
    const old = bests[job.name];
    const figure = job.kind === 'clock' ? seconds : job.kind === 'careful' ? delivery.whole : job.kind === 'sideways' ? delivery.slides : down;
    const rows: Array<[string, string]> = [];
    let paid: number;
    if (job.kind === 'trouble') {
      // (Trouble that was not made is not paid for at all; and what was made, but too late, as anything is that comes late.)
      paid = reached < 3 ? Math.round((job.pays * SHARES[mark]) / 100) * 100 : 0;
      rows.push(['Brought down', `${down} pots’ worth`], [job.counts!.out, inTime ? `${clock(job.bell! - seconds)} before the bell` : 'not when the bell rang']);
    } else {
      const pay = delivery.pay();
      paid = pay.sum;
      if (job.kind === 'sideways') rows.push(['Clean slides', `${delivery.slides} of ${job.most}, ${yen(pay.slides)}`], ['Brought there', yen(pay.load)]);
      else {
        rows.push(['Time', `${time(seconds)}${job.kind === 'careful' ? `, ${seconds <= job.bell! ? 'before' : 'after'} ${job.rings ?? 'the kettle'}` : ''}`]);
        const without = Math.round((job.pays * (job.kind === 'clock' ? SHARES[mark] : 1)) / 100) * 100 - pay.load;
        if (job.kind === 'careful' || delivery.whole < 0.995) rows.push(['The load', `${percent()} ${job.unit ?? 'whole'}${without > 0 ? `, minus ${yen(without)}` : ''}`]);
      }
    }
    const knocked = job.kind === 'clock' && mark < 3 && delivery.whole < AS_IT_WAS;
    if (knocked && mark === 0) rows.push([`For the whole ${yen(job.pays)}`, 'steer round what stands there']);
    if (mark > 0) rows.push(inTime ? ['For one mark more', asksFor(job, (mark - 1) as 0 | 1 | 2)] : ['For the marks', 'be in the ring before the bell']);
    // (A figure counts for what was brought in time, and the ice's for the way it went by as well: that quarrel is years old.)
    const worth = paid;
    const now: Best = better({ mark, paid: worth }, old) ? { mark, paid: worth } : { mark: old!.mark, paid: old!.paid };
    if (inTime) now.figure = topOf(job.kind, figure, old?.figure);
    else if (old?.figure !== undefined) now.figure = old.figure;
    if (old?.ways) now.ways = { ...old.ways };
    // (Whoever was asked to go sideways and did not once has brought it, and is paid for that: but it opens no further work,
    // or the salt maker's rake, whose two doors stand side by side, would open it all for driving down the street.)
    const counts = paid > 0 && !(job.kind === 'sideways' && mark === 3);
    now.times = (old?.times ?? 0) + (counts ? 1 : 0);
    if (paid > 0 && !counts && (job.board || openedBy(doneIn(bests)).length < VALLEY_JOBS.length)) rows.push([job.board ? 'Toward today’s five' : 'Toward new work', 'counts from the first mark on']);
    if (way) {
      for (const [each, called] of WAYS) {
        const before = old?.ways?.[each];
        if (each === way) rows.push([called, before === undefined ? 'your first time' : seconds < before ? `your best, was ${time(before)}` : `your best is ${time(before)}`]);
        else if (before !== undefined) rows.push([called, `your best is ${time(before)}`]);
      }
      now.ways = { ...now.ways, [way]: topOf('clock', seconds, old?.ways?.[way]) };
    } else if (inTime && old?.figure !== undefined) rows.push(['Your best', now.figure === old.figure ? figureOf(job, old.figure) : `this one, was ${figureOf(job, old.figure)}`]);
    const best = paid > 0 && better({ mark, paid }, old);
    let less = '';
    if (paid > 0 && old?.paid && (!came || job.board)) {
      const { sum, better, trip } = paysAgain(worth, old.paid);
      paid = sum;
      rows.push([`Worth ${yen(worth)}, paid before`, yen(old.paid)]);
      less = better ? `${yen(better)} better, and ${yen(trip)}` : 'for doing it again';
    }
    const had = opened();
    const before = today();
    if (paid > 0 || old) keepBests(Object.assign(bests, { [job.name]: now }));
    // (What this one has opened is said on its paper, where there is time to read it.)
    const more = opened().filter((j) => !had.includes(j));
    if (more.length) rows.push([more.every((j) => j.board && !before.five.includes(j.name as BoardName)) ? 'Under the stone' : 'New work', more.map((j) => `${j.title} (${j.part.replace(/^The /, '').toLowerCase()})`).join('; ')]);
    const tells: string[] = [];
    if (job.board && !isDone({ [job.name]: old }, job.name) && now.times) {
      // (By its own day, which is over if he was still on the road at midnight.)
      const { five, done } = boardOn(bests, Infinity, dayOf(job.name));
      const late = five.includes(job.name as BoardName) && before.day !== dayOf(job.name);
      if (five.includes(job.name as BoardName)) rows.push([late ? `The five of ${dateOf(dayOf(job.name))}` : 'Today’s five', done === FIVE ? 'all done' : `${done} of ${FIVE} done`]);
      if (five.includes(job.name as BoardName) && done === FIVE) tells.push(`That is the whole board. ${gift?.(dayOf(job.name)) ? `For all five there is something more at home: ${gift(dayOf(job.name))}.` : 'One more lies under the stone, if you like.'}`);
    }
    // (The end of the long round. It is said once, here and at home.)
    if (!old && !job.board && VALLEY_JOBS.every(({ name }) => bests[name])) {
      const got = VALLEY_JOBS.reduce((sum, { name }) => sum + 3 - bests[name]!.mark, 0);
      const left = hidden?.() ?? 0;
      const all = `Every door in the valley knows you now. ${got} of ${VALLEY_JOBS.length * 3} marks${left ? `, and ${left} hidden ${left === 1 ? 'thing' : 'things'} still to find` : ''}.`;
      tells.push(all);
      ended = all;
    }
    if (job.kind === 'sideways' && !delivery.slides && slides) tells.push(slides());
    if (home && paid > 0 && doneIn(bests) <= NEW_TO_IT) tells.push('Yours once you are home: the red gate, or Garage.');
    const word = inTime ? job.words[mark] : TOO_LATE.word;
    const note = knocked && inTime && job.hurt ? job.hurt.replace('{}', partGone(delivery.whole)) : inTime ? job.notes[mark < 2 ? 0 : 1] : TOO_LATE.notes[reached < 3 ? 0 : 1];
    if (paid > 0) (handed = job.name), (landed = null);
    return { job, mark, word, note, rows, paid, worth, best, was: old?.paid ?? null, less, tells };
  };
  /** Handed in; or, for trouble, the bell has rung first. */
  const handIn = (inTime: boolean) => {
    phase = 'done';
    result = counted(inTime);
    hand?.(null);
    paid?.(result.paid, job, result.mark, result.worth);
    if (ended) round?.(ended), (ended = '');
    last = job.name;
    until = inTime ? PAPER_AFTER : 0.5;
    things.carry(null);
    things.mark(null);
    cards.line(false);
    mark(null);
    if (!inTime) return kite.land();
    kite.letGo();
    things.open();
    looked = places.get(job.name).to;
  };
  const paper = () => {
    phase = 'idle';
    // (What came with the load goes when it has been handed in: he sees it go beside the paper.)
    season?.(null);
    refused = null;
    sinceNear = 0;
    const next = nextOf(job.name);
    cards.finish(result!, valleyJob(next)!, far(from(next)));
  };

  /** One that is wanted: its load is fetched where it waits. `on`: from here, and not out of the garage. */
  const fetch = (name: ValleyJobName | null, on = false) => {
    leave();
    // (He drives on: the door he has just been at is not looked at any more.)
    refused = looked = null;
    wanted = name && valleyJob(name)!;
    if (!wanted) return;
    evening(wanted.hour !== 'day');
    sinceNear = 0;
    lookNear();
    // (The kite is out of sight from most places, and behind the trees from the gate: the way on the small map never is.)
    if (on && from(wanted.name) > A_LONG_WAY) cards.news('A long way. Jobs can take you there.', false, 5);
    else if (!fresh) cards.news('Follow the orange line, and stop in its ring.', false, 4);
  };
  const cards = makeCards({
    page,
    take: begin,
    // (The next one is driven to, like one that was taken at home: the paper has said how far that is.)
    next(name) {
      fetch(name, true);
      hand?.(wanted);
    },
    giveUp,
    show: () => show(true),
    shut() {
      looked = null;
      // (Whatever took the car somewhere else behind a card is told of as it is on the road.)
      if ((phase === 'on' || phase === 'ready') && Math.hypot(drive.x - was.x, drive.z - was.z) > 1) carried();
    },
  });
  desk.inHand = () => (phase === 'on' || phase === 'ready' ? (job.load ? 'the load' : 'the job') : '');
  desk.carriedOff = ({ x, z }) => {
    looked = null;
    landed = { x, z };
    const what = desk.inHand();
    if (!what) return;
    giveUp();
    cards.news(`${what === 'the load' ? 'The load stayed where you left it. It' : 'That job'} waits under Jobs.`);
  };
  const show = (open: boolean) => {
    if (open === cards.open || desk.map) return;
    if (!open) return cards.shut();
    if (phase === 'done') return paper();
    const busy = phase === 'ready' || phase === 'on';
    const on = busy ? job.name : (wanted?.name ?? null);
    // (What lies beside the road is looked at first if it is new or he has stopped for it; one he has only passed and done before is not in the way of the day's.)
    const near = waits && (!bests[waits.name] || from(waits.name) < HAND_OVER) ? waits.name : null;
    cards.list(bests, opened(), on ?? near ?? nextOf(last), on, !busy, forLess, { ...today(), gift: gift?.() ?? '' });
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyJ' && !e.repeat && !desk.away && !(e.target instanceof HTMLTextAreaElement)) show(!cards.open);
  });

  /** Somebody new is led from one thing to the next, and is told one thing at a time. */
  const lead = (dt: number) => {
    const fetches = phase === 'idle' && fresh && waits;
    const brings = phase === 'on' && !Object.keys(bests).length;
    const learns = (phase === 'ready' || phase === 'on') && job.kind === 'sideways' && !slid && !!slides;
    showSlide?.(learns);
    let says = '';
    if (cards.open) says = '';
    else if (first) says = first;
    else if (learns && toldSlide < TOLD_FOR) (toldSlide += phase === 'on' ? dt : 0), (says = slides!());
    else if (fetches || brings) {
      const ring = fetches ? places.get(waits!.name).from : (there ?? places.get(job.name).to);
      if (Math.hypot(drive.x - ring.x, drive.z - ring.z) < SEES_RING) says = 'Stop in the ring.';
      else if (fetches && toldWay < TOLD_FOR) (toldWay += dt), (says = 'Follow the orange line on the small map.');
    }
    cards.stands(says);
  };

  const told = (news: News) => {
    if (news.kind === 'slide') {
      slid = true;
      cards.news(`Clean slide, ${yen(news.by)}`, true);
      // (One on the road to the dunes is paid for as well, but the dunes are still where the work is.)
      if (there && (delivery.slides >= delivery.most || land.cover('sand', drive.x, drive.z) > SANDY)) point(null);
    }
    if (news.kind === 'knock') touched = true;
    if (news.kind === 'knock' && job.load && news.by > 0.03) cards.news(job.kind === 'careful' && delivery.whole === 0 ? job.gone! : `A knock: ${percent()} ${job.unit ?? 'whole'}`);
  };
  /** A slide is over that had been held so long, and it was not paid for: why not. */
  const whyNot = (held: number) => {
    if (held < A_TRY) return;
    if (touched) cards.news('That one touched something');
    else if (held < HELD_FOR) cards.news('Too short. Hold it a little longer');
    else if (off > 0.5) cards.news('Off the street, so it does not count');
    else if (delivery.slides >= delivery.most) cards.news('That is all of them. Bring them home');
    else cards.news('You slid here already. Further on');
  };
  /** Looked at a few times a second: how far off the road it is, or on a square, which is all road. */
  const lookRound = () => {
    const at = land.roadAt(drive.x, drive.z);
    off = at ? at.far - at.road.width / 2 : 10;
    bridge = !!at && at.road.on[at.i] === ON_BRIDGE;
    for (const { x, z, wide, deep } of SQUARES) if (Math.abs(drive.x - x) < wide / 2 && Math.abs(drive.z - z) < deep / 2) off = 0;
    if (job.sand && off > 0 && land.cover('sand', drive.x, drive.z) > SANDY) off = 0;
    if (job.name === 'ice') way = drive.x > BY_THE_SEA ? 'sea' : bridge && Math.abs(drive.x) < 20 ? 'arches' : way;
  };
  /** Water does not turn with the car: a bend or a stop that is harder than it bears, for longer than a moment, and some of it goes over the side. */
  const sways = (dt: number) => {
    const [vx, vz] = [(drive.x - was.x) / dt, (drive.z - was.z) / dt];
    if (water.known) {
      const by = Math.min(1, dt / SWELLS);
      water.x += ((vx - water.vx) / dt - water.x) * by;
      water.z += ((vz - water.vz) / dt - water.z) * by;
    }
    Object.assign(water, { vx, vz, known: true });
    const over = Math.hypot(water.x, water.z) - job.spills!;
    const before = delivery.whole;
    if (over > 0) delivery.shaken(over * SPILLS * dt);
    water.spilt += before - delivery.whole;
    // (Told of once for a bend, when it is over: a running commentary would be read in place of the road.)
    water.calm = over > 0 ? 0 : water.calm + dt;
    if (water.calm > 0.35 && water.spilt > 0) {
      if (water.spilt > 0.015 && !lost) cards.news(`Some went over the side: ${percent()} ${job.unit ?? 'whole'}`);
      water.spilt = 0;
    }
  };
  /** The car is not where its last step left it: it was put back on the road. (What the map does is told beforehand: desk.carriedOff.) */
  /** How far the car's nose points along the way out of the ring: 1 along it, -1 against it. */
  const nose = () => -Math.sin(drive.heading) * job.faces.x - Math.cos(drive.heading) * job.faces.z;
  /** Whether he has set out: turned round, if he had to, and on that side of the ring that the way leads out of. */
  const setOut = () => {
    const { x, z } = places.get(job.name).from;
    return nose() > 0.3 && (drive.x - x) * job.faces.x + (drive.z - z) * job.faces.z > 0;
  };
  const carried = () => {
    delivery.moved();
    here();
    if (phase !== 'on') return;
    delivery.shaken(PUT_BACK);
    if (job.load && !lost) cards.news(`Put back on the road: ${percent()} ${job.unit ?? 'whole'}`);
  };

  /** The place in the middle: gone past, or stopped at to leave half of the load. Then it is on to the door. */
  const atFirst = (at: DoorPlace) => {
    const far = Math.hypot(drive.x - at.x, drive.z - at.z);
    if (job.first!.how === 'pass' ? far > GOES_PAST : far > HAND_OVER || Math.abs(drive.speed) > 0.8) return;
    point(null);
    things.mark(places.get(job.name).to);
    cards.news(job.first!.how === 'pass' ? `That is ${job.first!.goal}. Now to ${job.goal}` : job.first!.half!, true, 4);
  };

  /** Idle: the nearest load that waits has its kite up and its ring on the ground, and its paper comes when the car stops there. */
  const lookNear = () => {
    let least = wanted ? Infinity : WAITS_WITHIN;
    let near: ValleyJob | null = null;
    // (One of the day's that has been handed in is not offered again: it is only on the list.)
    for (const each of wanted ? [wanted] : opened().filter((j) => !j.board || !isDone(bests, j.name))) {
      const { from } = places.get(each.name);
      const metres = Math.hypot(drive.x - from.x, drive.z - from.z);
      if (metres < least) (least = metres), (near = each);
    }
    if (near !== waits) {
      waits = near;
      if (near) {
        const { from } = places.get(near.name);
        things.mark(from, 0xf0b04a);
        fly(near.kind, from);
        mark({ x: from.x, z: from.z, title: wanted ? near.load || near.title : near.title, waits: true, way: !!wanted || fresh });
      } else {
        things.mark(null);
        kite.land();
        mark(null);
      }
      // (Of one that has never been done the line says where it is, too, and pressing that opens the list. One that has been
      // has its kite and its ring, and no words.)
      const told = !!near && (!!wanted || !bests[near.name]);
      cards.line(told ? near! : false, true);
      if (told) cards.say('to', wanted ? `${wanted.load ? 'Fetch it' : 'It begins'} at ${wanted.from.short ?? wanted.from.called}` : waits!.load ? 'A load waits' : 'There is work');
    }
    if (waits && (wanted || !bests[waits.name])) cards.say('far', far(least));
    if (refused && least > HAND_OVER * 2) refused = null;
    if (waits && waits !== refused && least < HAND_OVER && Math.abs(drive.speed) < 0.8) {
      refused = waits;
      // (It was read and taken at home: it only has to be loaded.)
      if (wanted) begin(wanted.name);
      else show(true);
    }
  };

  return {
    get open() {
      return cards.open;
    },
    get look() {
      return looked?.door ?? null;
    },
    show,
    begin,
    giveUp,
    fetch(name) {
      fetch(name && valleyJob(name) ? (name as ValleyJobName) : null);
      last = null;
    },
    teach: (text) => void (first = text),
    say: (text) => cards.news(text, false, 4),
    place: (title, under) => cards.place(title, under),
    leave() {
      cards.shut();
      looked = refused = null;
      // (From home every load is come to.)
      landed = handed = null;
      things.hang(null);
      leave();
      // (What was said last on this trip is not the first word of the next.)
      cards.hush();
      showSlide?.(false);
      here();
    },
    stepped(dt) {
      if ((phase !== 'on' && phase !== 'ready') || cards.open) return;
      const far = Math.hypot(drive.x - was.x, drive.z - was.z);
      if (far > 1 + Math.abs(drive.speed) * dt * 3) return carried();
      if (phase === 'ready') {
        if (from(job.name) < (setOut() ? OFF : OFF_BEHIND)) return here();
        phase = 'on';
        // (Before that it was only being turned round.)
        delivery.moved();
      }
      if ((sinceLook += dt) >= LOOKS) (sinceLook = 0), lookRound();
      const { sliding, slides } = delivery;
      delivery.step(drive, dt, off, false, told);
      if (!delivery.sliding) {
        if (job.kind === 'sideways' && sliding > 0 && delivery.slides === slides) whyNot(sliding);
        touched = false;
      }
      if (job.spills) sways(dt);
      const up = (drive.y - was.y) / dt;
      if (bridge && job.kind === 'careful') {
        const parts = was.up - up - 9.81 * dt;
        was.fell = Math.max(0, was.fell + parts);
        // (It comes down again when the road has stopped falling away from it.)
        if (parts < 0 && was.fell > 0) {
          const before = delivery.whole;
          if (was.fell > DROP_HELD) delivery.shaken((was.fell - DROP_HELD) * DROP_HURTS);
          was.fell = 0;
          if (before - delivery.whole > 0.012) cards.news(`Off the arch: ${percent()} whole`);
        }
      }
      was.x = drive.x;
      was.z = drive.z;
      was.y = drive.y;
      was.up = up;
    },
    update(dt) {
      if (phase === 'on' && !cards.open) {
        const { to } = places.get(job.name);
        if (there && job.first?.how) atFirst(there);
        const arrived = Math.hypot(drive.x - to.x, drive.z - to.z) < HAND_OVER;
        if (job.kind === 'trouble' && delivery.seconds >= job.bell!) handIn(false);
        else if (!arrived) short = false;
        else if (Math.abs(drive.speed) < 0.8) {
          if (there && job.first?.how) {
            if (!short) (short = true), cards.news(`First ${job.first.how === 'pass' ? 'past ' : 'to '}${job.first.goal}`);
          } else if (job.kind !== 'trouble' || markNow() < 3) handIn(true);
          else if (!short) {
            short = true;
            cards.news(job.short!);
          }
        }
      }
      if (phase === 'on' || phase === 'ready') {
        if ((sinceLine += dt) >= LOOKS) (sinceLine = 0), line();
        if (job.kind === 'trouble' && phase === 'on' && !cards.open) mindHome(dt);
        if (job.kind === 'sideways') cards.held(touched ? 0 : Math.min(1, delivery.sliding / HELD_FOR));
        things.slip(1 - delivery.whole);
      } else if (phase === 'done') {
        if ((until -= dt) <= 0) paper();
      } else if (!cards.open && (sinceNear += dt) >= NEAR_BY) (sinceNear = 0), lookNear();
      lead(dt);
      things.update(dt, drive.x, drive.z);
      kite.update(dt, camera);
      cards.update(dt);
    },
    broke({ worth, x, z }) {
      // (Whoever breaks something before he has driven off has begun.)
      if (phase === 'ready' && job.kind === 'trouble') (phase = 'on'), here();
      if (phase !== 'on' || job.kind !== 'trouble' || x < job.counts!.x[0] || x > job.counts!.x[1] || z < job.counts!.z[0] || z > job.counts!.z[1]) return;
      const before = markNow();
      down += worth;
      const now = markNow();
      if (now < before) cards.news(`${job.words[now]}! ${now ? `${job.marks![now - 1] - down} more, or home` : 'Home, before the bell'}`, true);
    },
    state: () => ({
      phase,
      job: phase === 'idle' ? null : job.name,
      last,
      open: cards.open,
      seconds: +delivery.seconds.toFixed(2),
      /** The place he is sent to before the door, if there is still one. */
      first: phase !== 'idle' && there ? { x: there.x, z: there.z } : null,
      whole: +delivery.whole.toFixed(3),
      slides: delivery.slides,
      down,
      waits: waits?.name ?? null,
      way,
      opened: opened().map((j) => j.name),
      done: doneIn(bests),
      bests: structuredClone(bests),
      board: today(),
      places: Object.fromEntries(known),
    }),
  };
}
