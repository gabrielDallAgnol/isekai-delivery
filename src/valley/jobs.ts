import type * as THREE from 'three';
import type { LabDrive } from '../car/labDrive';
import { DeliveryOf, type News } from '../garage/delivery';
import { yen } from '../garage/goods';
import { Kite } from '../garage/kite';
import { SQUARES } from '../map/valley';
import type { Broke } from './dressing';
import type { Lot } from './housesPlan';
import { better, keepBests, readBests } from './jobsBest';
import { asksFor, clock, makeCards } from './jobsCards';
import { BELL, KETTLE, SHARES, VALLEY_JOBS, valleyJob, type ValleyJob, type ValleyJobName } from './jobsList';
import { doorAt, HAND_OVER, type DoorPlace } from './jobsPlace';
import { JobThings } from './jobsThings';
import { ON_BRIDGE, type ValleyLand } from './valleyLand';

/**
 * The deliveries of the valley, while nobody lives in it. A load is taken in a ring on the ground and handed in at the
 * door where the kite flies: the car stops in the ring there, the door slides, a lantern is lit and there is a note.
 * What a delivery is worth is counted as the garage counts it (garage/delivery.ts), by each small step of the car.
 *
 * It goes through four states: `idle` (nothing on the roof; the kite flies over a load that waits near by, if one does),
 * `ready` (loaded, and the clock not yet running: it waits for the wheels to turn), `on`, and `done` (handed in, the
 * paper about to be shown). Whatever happens to the car, one of these is still true: a car that is put back on the road
 * keeps its load, a little shaken; one that is put somewhere nearer to the door, by the map, has left its load behind.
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
  mark(at: { x: number; z: number; title: string } | null): void;
  /** Send the hour toward the evening or the day. */
  evening(on: boolean): void;
  /** Put the car somewhere. */
  go(x: number, z: number, heading: number): void;
  /** Stand up again whatever was broken: asked when a job begins that is paid for breaking it. */
  mend?(): void;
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
  state(): Record<string, unknown>;
}

/** A car put this much nearer to its door than it was, metres, has been taken there by the map. */
const CARRIED = 60;
/** What being put back on the road does to the load. */
const PUT_BACK = 0.06;
/** Seconds between two looks at how far off the road the car is (and two writings of the line), and between two at what waits near by. */
const LOOKS = 0.1;
const NEAR_BY = 0.5;
/** A load that waits is shown from this far, metres. */
const WAITS_WITHIN = 420;
/** Seconds from the hand-over to the paper: time to see the door slide. */
const PAPER_AFTER = 1.3;
/**
 * A drop from the crest of a bridge taken fast: the car falls away from under its load quicker than the load can fall, and
 * the load comes down on the roof. By how fast the two part, metres a second: its ropes hold so much of that, and the
 * rest hurts. What it comes to on the five arches at one speed and another is said by scripts/runs/valley_jobs.js.
 */
const DROP_HELD = 1.4;
const DROP_HURTS = 0.037;
/** North of here a thing that breaks is the city's, and counts for whoever asked for trouble. */
const CITY = -500;

type Phase = 'idle' | 'ready' | 'on' | 'done';

export function makeJobs({ land, lots, drive, scene, camera, car, mark, evening, go, mend }: JobsAsks): Jobs {
  const things = new JobThings(land, car);
  const kite = new Kite();
  scene.add(things.group, kite.group);
  const places = new Map<ValleyJobName, { from: DoorPlace; to: DoorPlace }>(VALLEY_JOBS.map((job) => [job.name, { from: doorAt(land, lots, job.from), to: doorAt(land, lots, job.to) }]));
  const bests = readBests();

  let phase: Phase = 'idle';
  let job: ValleyJob = VALLEY_JOBS[0];
  let delivery = new DeliveryOf<ValleyJob>(null, 1);
  /** Trouble: the worth of what is down. */
  let down = 0;
  let until = 0;
  let looked: DoorPlace | null = null;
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
  let short = false;
  const was = { x: drive.x, z: drive.z, y: drive.y, up: 0, fell: 0 };

  const nextOf = (name: ValleyJobName | null): ValleyJobName => VALLEY_JOBS[(VALLEY_JOBS.findIndex((j) => j.name === name) + 1) % VALLEY_JOBS.length].name;
  const fly = (kind: ValleyJob['kind'], at: DoorPlace) => {
    // (Its string is tied to the lantern's arm, at the left of the door.)
    kite.fly(kind, at.door.x + at.out.x * 0.68 - at.out.z * 1.23, at.door.y + 2.4, at.door.z + at.out.z * 0.68 + at.out.x * 1.23, at.roof);
  };
  const here = () => Object.assign(was, { x: drive.x, z: drive.z, y: drive.y, up: 0, fell: 0 });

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
  };
  const begin = (name: ValleyJobName) => {
    leave();
    job = valleyJob(name)!;
    const { from, to } = places.get(name)!;
    // (Taken while standing in its ring, it is only loaded.)
    if (Math.hypot(drive.x - from.x, drive.z - from.z) > HAND_OVER || Math.abs(drive.speed) > 0.8) go(from.x, from.z, Math.atan2(-job.faces.x, -job.faces.z));
    if (job.kind === 'trouble') mend?.();
    delivery = new DeliveryOf(job, 1);
    down = off = 0;
    short = bridge = false;
    refused = looked = null;
    here();
    things.carry(name);
    things.hang(to);
    things.mark(to);
    fly(job.kind, to);
    mark({ x: to.x, z: to.z, title: to.called });
    evening(job.hour !== 'day');
    cards.line(job);
    cards.say('to', to.called);
    phase = 'ready';
    line();
    cards.news(job.load ? 'Roped on. The clock waits for your wheels.' : 'The clock waits for your wheels.');
  };
  const giveUp = () => {
    if (phase === 'idle') return;
    last = job.name;
    leave();
    things.hang(null);
    // (It stands in its own ring still, perhaps: the paper is not pushed at whoever has just given it up.)
    refused = job;
    cards.news('Given up. Nobody saw.');
  };

  /** Which mark it comes to as things stand: 0 the best, 3 none. */
  const markNow = (): number => {
    const marks = job.marks!;
    if (job.kind === 'clock') return delivery.heat;
    if (job.kind === 'careful') return delivery.whole >= marks[0] && delivery.seconds <= KETTLE ? 0 : delivery.whole >= marks[1] ? 1 : delivery.whole >= marks[2] ? 2 : 3;
    const got = job.kind === 'sideways' ? delivery.slides : down;
    const at = marks.findIndex((least) => got >= least);
    return at < 0 ? 3 : at;
  };
  const percent = () => `${Math.round(delivery.whole * 100)}%`;

  /** The line while driving. */
  const line = () => {
    const { to } = places.get(job.name)!;
    const far = Math.hypot(drive.x - to.x, drive.z - to.z);
    cards.say('far', `${far > 100 ? Math.round(far / 10) * 10 : Math.round(far)} m`);
    const now = markNow();
    const { seconds } = delivery;
    let left = Infinity;
    if (job.kind === 'clock') {
      left = now < 3 ? job.marks![now] - seconds : 0;
      cards.say('how', now < 3 ? clock(Math.ceil(left)) : job.words[3]);
    } else if (job.kind === 'careful') {
      if (now === 0) left = KETTLE - seconds;
      cards.say('how', now === 0 ? `${percent()}  ${clock(Math.ceil(left))}` : percent());
    } else if (job.kind === 'sideways') cards.say('how', `${delivery.slides} of ${job.most}`);
    else {
      left = Math.max(0, BELL - seconds);
      cards.say('how', `${down}  ${clock(Math.ceil(left))}`);
    }
    cards.got(3 - now, left < 6 || delivery.whole < 0.6);
  };

  /** Handed in; or, for trouble, the bell has rung first. */
  const hand = (inTime: boolean) => {
    phase = 'done';
    until = inTime ? PAPER_AFTER : 0.5;
    things.carry(null);
    things.mark(null);
    cards.line(false);
    mark(null);
    if (!inTime) return kite.land();
    kite.letGo();
    things.open();
    looked = places.get(job.name)!.to;
  };
  const paper = () => {
    const mark = job.kind === 'trouble' && !looked ? 3 : markNow();
    const { seconds } = delivery;
    const rows: Array<[string, string]> = [];
    let paid: number;
    if (job.kind === 'trouble') {
      // (Trouble that was not made is not paid for at all.)
      paid = mark < 3 ? Math.round((job.pays * SHARES[mark]) / 100) * 100 : 0;
      rows.push(['Brought down', `${down} pots’ worth`], looked ? ['Over the river', `${clock(BELL - seconds)} before the bell`] : ['Over the river', 'not when the bell rang']);
    } else {
      const pay = delivery.pay();
      paid = pay.sum;
      if (job.kind === 'sideways') rows.push(['Clean slides', `${delivery.slides} of ${job.most}, ${yen(pay.slides)}`], ['Brought there', yen(pay.load)]);
      else {
        rows.push(['Time', `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}${job.kind === 'careful' ? (seconds <= KETTLE ? ', before the kettle' : ', after the kettle') : ''}`]);
        if (job.kind === 'careful' || delivery.whole < 0.995) rows.push(['The load', `${percent()} whole`]);
      }
    }
    if (mark > 0) rows.push(['For one mark more', asksFor(job, (mark - 1) as 0 | 1 | 2)]);
    const old = bests[job.name];
    const best = paid > 0 && better({ mark, paid }, old);
    if (best) keepBests(Object.assign(bests, { [job.name]: { mark, paid } }));
    last = job.name;
    phase = 'idle';
    refused = null;
    sinceNear = 0;
    cards.finish({ job, mark, rows, paid, best, was: old?.paid ?? null }, nextOf(job.name));
  };

  const cards = makeCards({
    take: begin,
    giveUp,
    show: () => show(true),
    shut() {
      looked = null;
      delivery.moved();
      here();
    },
  });
  const show = (open: boolean) => {
    if (open === cards.open) return;
    if (!open) return cards.shut();
    const busy = phase === 'ready' || phase === 'on';
    cards.list(bests, busy ? job.name : (waits?.name ?? nextOf(last)), busy ? job.name : null);
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyJ' && !e.repeat && !(e.target instanceof HTMLTextAreaElement)) show(!cards.open);
  });

  const told = (news: News) => {
    if (news.kind === 'slide') cards.news(`Clean slide, ${yen(news.by)}`, true);
    else if (news.kind === 'spoilt' && job.kind === 'sideways') cards.news('That one touched something');
    else if (news.kind === 'knock' && job.load && news.by > 0.03) cards.news(`A knock: ${percent()} whole`);
  };
  /** Looked at a few times a second: how far off the road it is, or on a square, which is all road. */
  const lookRound = () => {
    const at = land.roadAt(drive.x, drive.z);
    off = at ? at.far - at.road.width / 2 : 10;
    bridge = !!at && at.road.on[at.i] === ON_BRIDGE;
    for (const { x, z, wide, deep } of SQUARES) if (Math.abs(drive.x - x) < wide / 2 && Math.abs(drive.z - z) < deep / 2) off = 0;
  };
  /** The car is not where its last step left it: it was put there. */
  const carried = () => {
    const { to } = places.get(job.name)!;
    const gained = Math.hypot(was.x - to.x, was.z - to.z) - Math.hypot(drive.x - to.x, drive.z - to.z);
    delivery.moved();
    here();
    if (gained > CARRIED) {
      giveUp();
      cards.news('The load stayed where you left it. It waits under Jobs.');
    } else if (phase === 'on') {
      delivery.shaken(PUT_BACK);
      if (job.load) cards.news(`Put back on the road: ${percent()} whole`);
    }
  };

  /** Idle: the nearest load that waits has its kite up and its ring on the ground, and its paper comes when the car stops there. */
  const lookNear = () => {
    let least = WAITS_WITHIN;
    let near: ValleyJob | null = null;
    for (const each of VALLEY_JOBS) {
      const { from } = places.get(each.name)!;
      const far = Math.hypot(drive.x - from.x, drive.z - from.z);
      if (far < least) (least = far), (near = each);
    }
    if (near !== waits) {
      waits = near;
      if (near) {
        const { from } = places.get(near.name)!;
        things.mark(from, 0xf0b04a);
        fly(near.kind, from);
      } else {
        things.mark(null);
        kite.land();
      }
    }
    if (refused && least > HAND_OVER * 2) refused = null;
    if (waits && waits !== refused && least < HAND_OVER && Math.abs(drive.speed) < 0.8) {
      refused = waits;
      show(true);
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
    stepped(dt) {
      if ((phase !== 'on' && phase !== 'ready') || cards.open) return;
      const far = Math.hypot(drive.x - was.x, drive.z - was.z);
      if (far > 1 + Math.abs(drive.speed) * dt * 3) return carried();
      if (phase === 'ready') {
        if (Math.abs(drive.speed) < 0.4) return;
        phase = 'on';
      }
      if ((sinceLook += dt) >= LOOKS) (sinceLook = 0), lookRound();
      delivery.step(drive, dt, off, false, told);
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
        const { to } = places.get(job.name)!;
        const there = Math.hypot(drive.x - to.x, drive.z - to.z) < HAND_OVER;
        if (job.kind === 'trouble' && delivery.seconds >= BELL) hand(false);
        else if (!there) short = false;
        else if (Math.abs(drive.speed) < 0.8) {
          if (job.kind !== 'trouble' || markNow() < 3) hand(true);
          else if (!short) {
            short = true;
            cards.news('Hardly a dent yet. The market is back over the river.');
          }
        }
      }
      if (phase === 'on' || phase === 'ready') {
        if ((sinceLine += dt) >= LOOKS) (sinceLine = 0), line();
        things.slip(1 - delivery.whole);
      } else if (phase === 'done') {
        if ((until -= dt) <= 0) paper();
      } else if (!cards.open && (sinceNear += dt) >= NEAR_BY) (sinceNear = 0), lookNear();
      things.update(dt, drive.x, drive.z);
      kite.update(dt, camera);
      cards.update(dt);
    },
    broke({ worth, z }) {
      if (phase !== 'on' || job.kind !== 'trouble' || z > CITY) return;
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
      whole: +delivery.whole.toFixed(3),
      slides: delivery.slides,
      down,
      waits: waits?.name ?? null,
      bests: structuredClone(bests),
      places: Object.fromEntries(places),
    }),
  };
}
