import * as THREE from 'three';
import { wantsTouch, type DriveInput } from '../input';
import type { Part, World } from '../world/world';
import { CAR_LONG, CAR_WIDE, CREEPING, FAST } from './carWay';
import type { Figure } from './figures';

/**
 * The town's watch: what answers when the car makes trouble in the town. Watchmen on foot with forked poles, and
 * officers of the watch on small horses, as the owner drew them (watchKinds.ts).
 *
 * The whole of it. A forked pole hooks a car that passes within reach and is NOT SIDEWAYS. Whoever hooks on hangs
 * on the car and slows it. A slide throws them all off: the men tumble and get up shaking a fist, the horses rear.
 * Three on the car at once, or two for four seconds, and the car is caught: a fine, a fade, and the top of the pass.
 *
 * Who comes. From one mark of trouble, four watchmen in two pairs bar the two ends of the stretch of street where
 * the last thing was broken. From three marks two riders follow the car's own tracks, come up beside its bonnet and
 * hook on; from four, a third. Outside the town, with none of them near for a while, they give up.
 *
 * NOBODY IS EVER HIT. No place the watch stands or rides is in the car's lane, whoever is in the car's way leaps,
 * steps or shies out of it before it comes (the world's `way`, as the townspeople use it), and at the end of every
 * frame whoever would be where the car is has been put out by its side. One who has hold of the car is not in its
 * way: he is carried beside it, in the car's own frame.
 *
 * It is a part of the world (world.ts), so it is in every page that has a town with people in it, and it speaks on
 * the page with its own few elements. All seven figures are cards in the people's one mesh. Nothing is made while
 * it runs.
 */

// ---- The hook.
/** What each one hanging on the car takes off its speed, a second, for each metre a second: with one on, a car held flat out settles near 11.7 m/s in easy handling; with two, near 7. */
const HOOK_DRAG = 0.3;
/** Caught is this many on the car at once, or two for this long. */
const CAUGHT_AT = 3;
const TWO_FOR = 4;
/** A man on foot cannot hold on longer than this. A rider can. */
const MAN_HOLDS = 5;
/** Where a man hangs on, in the car's own frame: this far behind its middle, this far out from its line. A second man on the same side hangs on behind the first. */
const MAN_BACK = 0.6;
const MAN_OUT = 1.6;
const MAN_BEHIND = 1.3;
/** Where he is dragged if a wall is at that flank: behind the tail, on the car's line. */
const TAIL_BACK = 3.2;
/** A rider's two places beside the car: the quarter he comes up to, behind; and the bow, by the bonnet, where he hooks on. */
const QUARTER_BACK = 3.5;
const BOW_AHEAD = 2.0;
const HORSE_OUT = 2.3;

// ---- Sideways: what throws them off.
/** How far the car must be going off its nose to count as sideways: easy handling slides less deep than the drift tuning, in which any firm steering is a slide. */
const SIDEWAYS_EASY = (10 * Math.PI) / 180;
const SIDEWAYS_DRIFT = (20 * Math.PI) / 180;
const SIDEWAYS_SPEED = 3.5;
/** A slide held this long is stale and throws nobody: doughnuts are not a safe place. It is fresh again after this long nearly straight. */
const STALE_AFTER = 2.5;
const FRESH_AFTER = 0.5;
const STRAIGHT = (5 * Math.PI) / 180;
/** Sideways this long in a row shakes them off; and a pole does not hook a car that was sideways this short a time ago. */
const SHAKES = 0.2;
const WAS = 0.25;

// ---- Caught: the seconds of it.
const CARD_AT = 0.4;
const DARK_AT = 2.6;
const HOME_AT = 3.0;
const BACK_AT = 3.4;
const CAUGHT_DRAG = 3;

// ---- The figures.
/** How much room a man and a horse take, as circles, among walls and before the car. */
const MAN_ROOM = 0.3;
const HORSE_ROOM = 0.6;
/** A tumble: how long, how far out from the car, how high. */
const TUMBLE = 0.6;
const TUMBLE_FAR = 2.5;
const TUMBLE_HIGH = 0.6;
/** A shaken fist lasts this long, and a man is not ready with his pole again until this long after he let go or was made to leap. */
const FIST = 1.6;
const UNREADY = 3;
/** A horse rears this long, then stands a moment. */
const REARS = 2.2;
const STANDS = 0.4;
/** Being made a fool of adds to the trouble: a watchman, a horse. Each figure at most once in this long. */
const FOOLED_MAN = 1;
const FOOLED_HORSE = 2;
const FOOLED_EVERY = 6;

// ---- The engine's numbers, as car/labDrive.ts has them: the riders' speed is set against the car's own top speed.
const TOP_SPEED = 26;
const EASY_TOP = 0.77;

type ManState = 'away' | 'hooked' | 'tumble' | 'fist';
type RiderState = 'away' | 'hooked' | 'spooked';

/** What every figure of the watch has. */
interface One {
  figure: Figure;
  rider: boolean;
  id: number;
  x: number;
  z: number;
  heading: number;
  /** Seconds in the state it is in. */
  t: number;
  /** Hooked: which side of the car (1 its left), how far behind its middle, and how far it has eased to its place. */
  side: 1 | -1;
  back: number;
  eased: number;
  /** Seconds since it last added to the trouble. */
  fooled: number;
  /** A tumble, a leap, a step, a shy: from where to where, how far through, how long. */
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  through: number;
  lasts: number;
  lift: number;
  rock: number;
  pose: string;
  pace: number;
}

interface Man extends One {
  rider: false;
  state: ManState;
  /** Seconds until he is ready with his pole again. */
  unready: number;
  /** Hooked with a wall at the flank: dragged behind the tail, and for how long the flank has been clear. */
  behind: boolean;
  clearFor: number;
  dustIn: number;
}

interface Rider extends One {
  rider: true;
  state: RiderState;
  speed: number;
}

export interface WatchStats {
  /** The nearest any figure not holding the car has been to its body when the car came to where it is, before the figure had moved; and at the end of a frame, once everyone has. Metres, and never 0. */
  nearest: number;
  nearestAfter: number;
  nearestWas: string;
  leaps: number;
  steps: number;
  shies: number;
  forcedLeaps: number;
  hooks: number;
  thrownOff: number;
  spooks: number;
  /** Times the last rule had to move someone at once, and times someone was hidden because there was nowhere to go. */
  putOut: number;
  hidden: number;
  /** Frames with any shown figure inside a wall. */
  insideWalls: number;
  mostShown: number;
}

/** What happened, for whoever keeps the money: the garage reads the fines from here. */
export interface WatchEvent {
  what: 'out' | 'riders' | 'caught' | 'escaped' | 'stood down';
  /** Seconds since the world began. */
  at: number;
  fine?: number;
}

export interface Watch extends Part {
  name: 'watch';
  /** Whether there is a watch here at all: there is none where the town has no people. */
  there: boolean;
  /** Called out, and how many riders with them. */
  readonly out: boolean;
  readonly riders: number;
  /** How many have hold of the car. */
  readonly hooks: number;
  readonly sideways: boolean;
  /** Times caught and times got away this visit, and the fines run up: a bare number, taken from nobody yet. */
  readonly caught: number;
  readonly escapes: number;
  readonly fines: number;
  /** What happened, newest last. */
  readonly happened: readonly WatchEvent[];
  stats: WatchStats;
  list(): Array<{ kind: string; state: string; x: number; z: number; speed: number }>;
  state(): unknown;
  /** For run files. */
  test: {
    /** A real break of whatever is missing to bring the trouble to this much, at the car or the place given. */
    call(heat: number, x?: number, z?: number): void;
    /** So many hooked on at once: watchmen, or riders. */
    hook(n: number, kind?: 'watchman' | 'rider'): void;
    /** The car cannot be caught. */
    noCatch: boolean;
    /** The watch stays at home whatever is broken: for measuring something else. */
    rest: boolean;
    /** Everything forgotten: nobody out, nothing counted. */
    reset(): void;
  };
}

const NOBODY: WatchStats = { nearest: Infinity, nearestAfter: Infinity, nearestWas: '', leaps: 0, steps: 0, shies: 0, forcedLeaps: 0, hooks: 0, thrownOff: 0, spooks: 0, putOut: 0, hidden: 0, insideWalls: 0, mostShown: 0 };

/** The way to face to look from one place at another. */
const toward = (fromX: number, fromZ: number, toX: number, toZ: number) => Math.atan2(-(toX - fromX), -(toZ - fromZ));

export function makeWatch(world: World): Watch {
  const { people, drive, way, trouble, dust } = world;
  const stats: WatchStats = { ...NOBODY };
  const happened: WatchEvent[] = [];
  if (!people) {
    // No town with people in it, so nobody to keep its peace: a part that does nothing.
    return { name: 'watch', there: false, out: false, riders: 0, hooks: 0, sideways: false, caught: 0, escapes: 0, fines: 0, happened, stats, list: () => [], state: () => ({ there: false }), test: { call() {}, hook() {}, noCatch: false, rest: false, reset() {} } };
  }

  // ---- Who there is: four watchmen and three riders, none shown until called.
  const one = (kind: 'watchman' | 'rider', id: number): One => ({ figure: people.figures.add(kind), rider: kind === 'rider', id, x: 0, z: 0, heading: 0, t: 0, side: 1, back: MAN_BACK, eased: 0, fooled: FOOLED_EVERY, fromX: 0, fromZ: 0, toX: 0, toZ: 0, through: 0, lasts: 1, lift: 0, rock: 0, pose: 'stand', pace: 2 });
  const men: Man[] = [0, 1, 2, 3].map((id) => ({ ...one('watchman', id), rider: false as const, state: 'away' as ManState, unready: 0, behind: false, clearFor: 0, dustIn: 0 }));
  const riders: Rider[] = [0, 1, 2].map((id) => ({ ...one('rider', id), rider: true as const, state: 'away' as RiderState, speed: 0 }));
  const all: Array<Man | Rider> = [...men, ...riders];

  // ---- What is kept.
  let clock = 0;
  let out = false;
  let ridersOut = 0;
  let hooks = 0;
  let twoFor = 0;
  let caught = 0;
  let escapes = 0;
  let fines = 0;
  /** Caught: seconds since, or less than 0 when not; the fine this time; and which of its moments have been. */
  let caughtFor = -1;
  let fine = 0;
  let carded = false;
  let darkened = false;
  let rodeHome = false;
  let noCatch = false;
  let rest = false;
  /** The trouble as it was a frame ago. */
  let total = trouble.total;
  // Sideways.
  let sideFor = 0;
  let straightFor = 0;
  let stale = false;
  let sidewaysNow = false;
  let nowFor = 0;
  let sinceSideways = Infinity;
  let wasSideways = false;
  let shaken = false;

  // ---- The page: a line of words, a card, and the dark. Touched only when something changes.
  const words = document.createElement('div');
  words.id = 'watch-words';
  words.style.cssText = 'position:fixed;left:50%;top:23%;transform:translateX(-50%);padding:6px 12px;border-radius:8px;background:rgba(20,22,30,.78);color:#fff;font:600 14px/1.35 ui-sans-serif,system-ui,sans-serif;pointer-events:none;z-index:4;display:none;max-width:84vw;text-align:center';
  const card = document.createElement('div');
  card.id = 'watch-card';
  card.style.cssText = 'position:fixed;left:50%;top:34%;transform:translateX(-50%) rotate(-1.5deg);padding:14px 22px;border-radius:3px;background:#efe6cf;color:#2a2422;box-shadow:0 0 0 2px #2a2422,0 6px 18px rgba(0,0,0,.45);font:700 19px/1.4 ui-serif,Georgia,serif;pointer-events:none;z-index:7;display:none;max-width:80vw;text-align:center;white-space:pre-line';
  const dark = document.createElement('div');
  dark.id = 'watch-dark';
  dark.style.cssText = 'position:fixed;inset:0;background:#0f0d0c;opacity:0;transition:opacity .4s linear;pointer-events:none;z-index:6';
  document.body.append(dark, words, card);
  let saying = '';
  let sayFor = 0;
  let cardFor = 0;
  const say = (text: string, seconds: number): void => {
    if (text !== saying) {
      words.textContent = text;
      words.style.display = 'block';
      saying = text;
    }
    sayFor = seconds;
  };
  const showCard = (text: string, seconds: number): void => {
    card.textContent = text;
    card.style.display = 'block';
    cardFor = seconds;
  };
  let hinted = false;
  let hintedTwo = false;

  // ---- Walls, and the car's own frame.
  /** Is a place inside a wall as the walls now stand, for something that takes this much room? */
  const walled = (x: number, z: number, room: number): boolean => {
    const blocks = world.breaking.blocks;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const dx = x - b.x;
      const dz = z - b.z;
      if (Math.abs(dx) + Math.abs(dz) > 1.42 * (b.halfW + b.halfD + 2 * room)) continue;
      const cos = Math.cos(b.angle);
      const sin = Math.sin(b.angle);
      if (Math.abs(dx * cos - dz * sin) < b.halfW + room && Math.abs(dx * sin + dz * cos) < b.halfD + room) return true;
    }
    return false;
  };
  /** A place in the car's own frame, on the ground: so far ahead of its middle, so far to its left. Left in `atX`, `atZ`. */
  let atX = 0;
  let atZ = 0;
  const beside = (ahead: number, left: number): void => {
    atX = way.x + way.fx * ahead + way.lx * left;
    atZ = way.z + way.fz * ahead + way.lz * left;
  };

  // ---- Being made a fool of.
  const fooledBy = (who: One): void => {
    if (who.fooled < FOOLED_EVERY) return;
    who.fooled = 0;
    trouble.add(who.rider ? FOOLED_HORSE : FOOLED_MAN, who.x, who.z, who.rider ? 'rider' : 'watchman');
  };

  // ---- Hooking on, and coming off.
  const hookOn = (who: Man | Rider): void => {
    who.side = way.side(who.x, who.z);
    // (A second on the same side hangs on behind the first.)
    let before = 0;
    for (const other of all) if (other !== who && other.state === 'hooked' && other.rider === who.rider && other.side === who.side) before++;
    who.back = who.rider ? -BOW_AHEAD : MAN_BACK + MAN_BEHIND * before;
    who.state = 'hooked';
    who.t = 0;
    who.eased = 0;
    who.fromX = who.x;
    who.fromZ = who.z;
    if (!who.rider) {
      who.behind = false;
      who.clearFor = 0;
      who.dustIn = 0;
    }
    stats.hooks++;
    if (!hinted) {
      hinted = true;
      say(`${who.rider ? 'A rider' : 'A watchman'} has hold of the car. Slide to throw him off: ${wantsTouch() ? 'roll up onto DRIFT and steer.' : 'hold Space and steer.'}`, 3);
    }
  };
  /** A man thrown off by a slide: out from the car in a cartwheel. */
  const tumble = (man: Man): void => {
    man.state = 'tumble';
    man.t = 0;
    man.through = 0;
    man.lasts = TUMBLE;
    man.unready = UNREADY;
    man.fromX = man.x;
    man.fromZ = man.z;
    // As far out as there is room, short of a wall.
    let far = 0;
    while (far < TUMBLE_FAR && !walled(man.x + way.lx * man.side * (far + 0.25), man.z + way.lz * man.side * (far + 0.25), MAN_ROOM)) far += 0.25;
    man.toX = man.x + way.lx * man.side * far;
    man.toZ = man.z + way.lz * man.side * far;
    stats.thrownOff++;
    fooledBy(man);
  };
  /** A man lets go, and shakes his fist after the car. */
  const letGo = (man: Man): void => {
    man.state = 'fist';
    man.t = 0;
    man.unready = UNREADY;
  };
  /** A horse that has had enough of a sliding car: it rears where it is. */
  const spook = (rider: Rider): void => {
    rider.state = 'spooked';
    rider.t = 0;
    rider.speed = 0;
    stats.spooks++;
    fooledBy(rider);
  };
  const hide = (who: Man | Rider): void => {
    who.state = 'away';
    who.t = 0;
    who.figure.shown = false;
  };

  // ---- Caught, and the ride home.
  const record = (what: WatchEvent['what'], fined?: number): void => {
    if (happened.length >= 60) happened.shift();
    happened.push(fined === undefined ? { what, at: +clock.toFixed(2) } : { what, at: +clock.toFixed(2), fine: fined });
  };
  const standDown = (): void => {
    out = false;
    ridersOut = 0;
    twoFor = 0;
  };
  /** The top of the pass, the town calm, nobody about. Nothing is mended. */
  const rideHome = (): void => {
    world.restart();
    trouble.calm();
    total = trouble.total;
    for (const who of all) hide(who);
    hooks = 0;
    standDown();
    fines += fine;
    caught++;
    record('caught', fine);
  };
  const catchIt = (): void => {
    if (noCatch || caughtFor >= 0) return;
    caughtFor = 0;
    fine = Math.max(5, Math.round(trouble.total));
    carded = darkened = rodeHome = false;
  };

  // ---- Each frame.
  /** One man, for this frame. */
  const stepMan = (man: Man, dt: number): void => {
    man.t += dt;
    man.unready = Math.max(0, man.unready - dt);
    man.lift = 0;
    man.rock = 0;
    if (man.state === 'away') return;
    if (man.state === 'hooked') {
      // Carried at the car's flank, heels dug in; behind its tail while a wall is at that flank.
      beside(-man.back, man.side * MAN_OUT);
      const blocked = walled(atX, atZ, MAN_ROOM);
      man.clearFor = blocked ? 0 : man.clearFor + dt;
      if (blocked) man.behind = true;
      else if (man.behind && man.clearFor > 0.5) man.behind = false;
      if (man.behind) beside(-TAIL_BACK - (man.back - MAN_BACK), 0);
      man.eased = Math.min(1, man.eased + dt / 0.15);
      man.x = man.fromX + (atX - man.fromX) * man.eased;
      man.z = man.fromZ + (atZ - man.fromZ) * man.eased;
      if (man.eased >= 1) {
        man.fromX = atX;
        man.fromZ = atZ;
      }
      man.heading = way.heading;
      man.pose = 'block';
      man.rock = 0.05 * Math.sin(22 * clock + man.id);
      if (way.speed > 3 && (man.dustIn -= dt) <= 0) {
        man.dustIn = 0.12;
        dust.puff(man.x, world.ground(man.x, man.z) + 0.1, man.z, 0.7);
      }
      if (shaken) tumble(man);
      else if (man.t >= MAN_HOLDS) letGo(man);
      return;
    }
    if (man.state === 'tumble') {
      man.through = Math.min(1, man.through + dt / man.lasts);
      const eased = 1 - (1 - man.through) * (1 - man.through);
      man.x = man.fromX + (man.toX - man.fromX) * eased;
      man.z = man.fromZ + (man.toZ - man.fromZ) * eased;
      man.pose = 'leap';
      man.lift = TUMBLE_HIGH * 4 * man.through * (1 - man.through);
      // (Head over heels, twice.)
      man.rock = man.side * man.through * Math.PI * 4;
      if (man.through >= 1) {
        dust.puff(man.x, world.ground(man.x, man.z) + 0.2, man.z, 1.3);
        letGo(man);
      }
      return;
    }
    // A shaken fist, turned to the car.
    man.heading = toward(man.x, man.z, way.x, way.z);
    man.pose = man.t < FIST ? 'fist' : 'stand';
    man.rock = man.t < FIST ? 0.075 * Math.sin(17 * clock + man.id) : 0;
    if (man.t > FIST + 1) hide(man);
  };
  /** One rider, for this frame. */
  const stepRider = (rider: Rider, dt: number): void => {
    rider.t += dt;
    rider.lift = 0;
    rider.rock = 0;
    if (rider.state === 'away') return;
    if (rider.state === 'hooked') {
      beside(-rider.back, rider.side * HORSE_OUT);
      rider.eased = Math.min(1, rider.eased + dt / 0.15);
      rider.x = rider.fromX + (atX - rider.fromX) * rider.eased;
      rider.z = rider.fromZ + (atZ - rider.fromZ) * rider.eased;
      if (rider.eased >= 1) {
        rider.fromX = atX;
        rider.fromZ = atZ;
      }
      rider.heading = way.heading;
      rider.speed = way.speed;
      rider.pose = way.speed < 1.5 ? 'stand' : 'gallop';
      rider.pace = Math.min(7, Math.max(2, way.speed / 3));
      if (shaken) spook(rider);
      return;
    }
    // Rearing, twice up; then standing a moment.
    rider.pose = rider.t < REARS ? 'rear' : 'stand';
    if (rider.t < REARS) {
      rider.lift = 0.25 * Math.abs(Math.sin((rider.t / REARS) * Math.PI * 2));
      rider.rock = 0.08 * Math.sin(9 * rider.t);
    }
    if (rider.t > REARS + STANDS) hide(rider);
  };

  const step = (dt: number): void => {
    if (dt <= 0) return;
    clock += dt;
    // The car was put somewhere, not driven there: nobody can have kept hold of it.
    const jumped = way.putDown >= 0.5 - 1e-6;
    if (jumped) for (const who of all) if (who.state === 'hooked') hide(who);

    // ---- Sideways.
    const slip = Math.abs(drive.slip);
    const side = slip >= (drive.easy ? SIDEWAYS_EASY : SIDEWAYS_DRIFT) && way.speed >= SIDEWAYS_SPEED;
    sideFor = side ? sideFor + dt : 0;
    straightFor = slip < STRAIGHT ? straightFor + dt : 0;
    if (sideFor >= STALE_AFTER) stale = true;
    else if (stale && straightFor >= FRESH_AFTER) stale = false;
    sidewaysNow = side && !stale;
    nowFor = sidewaysNow ? nowFor + dt : 0;
    sinceSideways = sidewaysNow ? 0 : sinceSideways + dt;
    wasSideways = sinceSideways <= WAS;
    shaken = nowFor >= SHAKES;

    // ---- Everyone moves.
    for (const who of all) who.fooled += dt;
    for (const man of men) stepMan(man, dt);
    for (const rider of riders) stepRider(rider, dt);

    // ---- Who has hold of the car, what it costs, and whether that is caught.
    const before = hooks;
    hooks = 0;
    for (const who of all) if (who.state === 'hooked') hooks++;
    twoFor = hooks >= 2 ? twoFor + dt : 0;
    if (hooks >= CAUGHT_AT || twoFor >= TWO_FOR) catchIt();
    if (hooks >= 2 && before < 2 && !hintedTwo && caughtFor < 0) {
      hintedTwo = true;
      say('Two have hold. Slide, or they stop you.', 3);
    }
    drive.drag += HOOK_DRAG * hooks;
    if (caughtFor >= 0) {
      caughtFor += dt;
      if (caughtFor < HOME_AT) drive.drag += CAUGHT_DRAG;
      if (!carded && caughtFor >= CARD_AT) {
        carded = true;
        showCard(`The watch has you.\nFine: ${fine}.`, 4.4);
      }
      if (!darkened && caughtFor >= DARK_AT) {
        darkened = true;
        dark.style.opacity = '1';
      }
      if (!rodeHome && caughtFor >= HOME_AT) {
        rodeHome = true;
        rideHome();
        dark.style.opacity = '0';
      }
      if (caughtFor >= BACK_AT) caughtFor = -1;
    }
    total = trouble.total;

    // ---- The cards.
    let shown = 0;
    for (const who of all) {
      const f = who.figure;
      f.shown = who.state !== 'away';
      if (!f.shown) continue;
      shown++;
      f.x = who.x;
      f.z = who.z;
      f.y = world.ground(who.x, who.z);
      f.heading = who.heading;
      f.pose = who.pose;
      f.pace = who.pace;
      f.lift = who.lift;
      f.rock = who.rock;
    }
    stats.mostShown = Math.max(stats.mostShown, shown);

    // ---- The page.
    if (sayFor > 0 && (sayFor -= dt) <= 0) {
      words.style.display = 'none';
      saying = '';
    }
    if (cardFor > 0 && (cardFor -= dt) <= 0) card.style.display = 'none';
  };

  const watch: Watch = {
    name: 'watch',
    there: true,
    get out() {
      return out;
    },
    get riders() {
      return ridersOut;
    },
    get hooks() {
      return hooks;
    },
    get sideways() {
      return sidewaysNow;
    },
    get caught() {
      return caught;
    },
    get escapes() {
      return escapes;
    },
    get fines() {
      return fines;
    },
    happened,
    stats,

    /** Once it has the car, the watch has the pedals: the car is held on the handbrake until it is home. */
    pedals(asked: DriveInput): void {
      if (caughtFor < 0) return;
      asked.throttle = 0;
      asked.brake = 0;
      asked.handbrake = 1;
      asked.steer = 0;
    },
    step,
    list: () => all.map((who) => ({ kind: who.rider ? 'rider' : 'watchman', state: who.state, x: +who.x.toFixed(2), z: +who.z.toFixed(2), speed: who.rider ? +(who as Rider).speed.toFixed(2) : 0 })),
    state() {
      return {
        there: true,
        out,
        riders: ridersOut,
        hooks,
        sideways: sidewaysNow,
        stale,
        caught,
        caughtFor: +caughtFor.toFixed(2),
        escapes,
        fines,
        happened: happened.map((each) => ({ ...each })),
        list: watch.list(),
        stats: { ...stats, nearest: Number.isFinite(stats.nearest) ? +stats.nearest.toFixed(2) : null, nearestAfter: Number.isFinite(stats.nearestAfter) ? +stats.nearestAfter.toFixed(2) : null },
        words: saying,
        card: cardFor > 0 ? card.textContent : '',
      };
    },
    test: {
      call(heat: number, x = way.x, z = way.z): void {
        trouble.add(Math.max(0, heat - trouble.heat), x, z, 'test');
      },
      hook(n: number, kind: 'watchman' | 'rider' = 'watchman'): void {
        let side: 1 | -1 = 1;
        for (const who of kind === 'rider' ? [...riders, ...men] : [...men, ...riders]) {
          if (n <= 0) break;
          if (who.state === 'hooked') continue;
          // (Put where he will hang, so that he is on the right side of the car to begin with.)
          beside(who.rider ? BOW_AHEAD : -MAN_BACK, side * (who.rider ? HORSE_OUT : MAN_OUT));
          who.x = atX;
          who.z = atZ;
          hookOn(who);
          side = side === 1 ? -1 : 1;
          n--;
        }
      },
      get noCatch() {
        return noCatch;
      },
      set noCatch(on: boolean) {
        noCatch = on;
      },
      get rest() {
        return rest;
      },
      set rest(on: boolean) {
        rest = on;
      },
      reset(): void {
        for (const who of all) hide(who);
        standDown();
        hooks = 0;
        caughtFor = -1;
        caught = escapes = fines = 0;
        happened.length = 0;
        Object.assign(stats, NOBODY);
        dark.style.opacity = '0';
        card.style.display = 'none';
        words.style.display = 'none';
        saying = '';
        sayFor = cardFor = 0;
        hinted = hintedTwo = false;
        stale = false;
        sideFor = nowFor = 0;
        total = trouble.total;
      },
    },
  };
  // (Kept for the stages to come: what the watch will ask of the car's way and the eye.)
  void [CAR_LONG, CAR_WIDE, CREEPING, FAST, HORSE_ROOM, QUARTER_BACK, TOP_SPEED, EASY_TOP, THREE, rest, total, escapes, wasSideways, record];
  return watch;
}
