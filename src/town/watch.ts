import * as THREE from 'three';
import { TROUBLE_DOCKS, yen } from '../garage/goods';
import { wantsTouch, type DriveInput } from '../input';
import type { Part, World } from '../world/world';
import { CAR_LONG, CAR_WIDE, FAST } from './carWay';
import type { Figure } from './figures';

/**
 * The town's watch: what answers when the car makes trouble in the town. Watchmen on foot with forked poles, and
 * an officer of the watch on a small horse, as the owner drew them (watchKinds.ts).
 *
 * The whole of it. A forked pole hooks a car that passes within reach and is NOT SIDEWAYS. Whoever hooks on hangs
 * on the car and slows it. A slide throws them all off: the men tumble and get up shaking a fist, the horse rears.
 * Three on the car at once, or two for four seconds, and the car is caught: a fine, a fade, and the top of the pass.
 *
 * Who comes. From one mark of trouble, four watchmen in two pairs bar the two ends of the stretch of street where
 * the last thing was broken, and run at a car that will not move. From three marks a rider follows the car's own
 * tracks, comes up beside its bonnet and hooks on. Outside the town, with none of them near for a while, they give
 * up.
 *
 * NOBODY IS EVER HIT. No place the watch stands or rides is in the car's lane; whoever is in the car's way leaps,
 * steps or shies out of it before it comes (the world's `way`, as the townspeople use it); and at the end of every
 * frame whoever would be where the car is has been put out by its side, or, with a wall there, is in the air over
 * it. One who has hold of the car is not in its way: he is carried beside it, in the car's own frame.
 *
 * It is a part of the world (world.ts), so it is in every page that has a town with people in it, and it speaks on
 * the page with its own few elements. Its figures are cards in the people's one mesh. Nothing is made while it runs.
 */

// ---- The hook.
/** What each one hanging on the car takes off its speed, a second, for each metre a second: with one on, a car held flat out settles near 11.7 m/s in easy handling; with two, near 7. */
const HOOK_DRAG = 0.3;
/** The same in street handling, whose engine pulls harder: it leaves the car as fast, or as slow. */
const HOOK_DRAG_STREET = 0.62;
/** While the handbrake is held they are swung off their heels and take nothing off the car's speed: with their drag on it, a car with two men on (7.6 m/s) could not be made to slide at all, which was measured. */
const SWUNG = 0;
/** Caught is this many on the car at once, or two for this long. */
const CAUGHT_AT = 3;
const TWO_FOR = 4;
/** A man on foot cannot hold on longer than this. A rider can. */
const MAN_HOLDS = 5;
/** How near the car's body a pole reaches. */
const REACH = 1.6;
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
/** The car's rear axle is this far behind its middle: a pole is judged as the axle goes by. */
const AXLE_BACK = 1.3;

// ---- Sideways: what throws them off.
/** How far the car must be going off its nose to count as sideways: easy handling slides less deep than the drift tuning, in which any firm steering is a slide. */
const SIDEWAYS_EASY = (8 * Math.PI) / 180;
const SIDEWAYS_DRIFT = (20 * Math.PI) / 180;
const SIDEWAYS_SPEED = 3.5;
/** A slide held this long is stale and throws nobody: doughnuts are not a safe place. It is fresh again after this long nearly straight. */
const STALE_AFTER = 2.5;
const FRESH_AFTER = 0.5;
const STRAIGHT = (5 * Math.PI) / 180;
/** Sideways this long in a row shakes them off; and a pole does not hook a car that was sideways this short a time ago. */
const SHAKES = 0.2;
const WAS = 0.25;
/**
 * The tail being swung counts as sideways to a waiting pole before the car has had time to come round. A slide takes
 * about 0.8 s from the handbrake to show (measured), which at 19 m/s is fifteen metres: begun that early in a street
 * four and a half metres wide, the car is in the shop fronts before it reaches the men, and no held key ever slid
 * clean through a line. So for this long after the handbrake and the steering go on together, at this pace or more,
 * a pole misses: the driver who flicks the tail as he passes has done the thing asked of him. It throws nobody off
 * who already has hold; only a real slide does that.
 */
const SWING_COUNTS = 0.9;
const SWING_PACE = 6;
/** And for this long after the swing is let go: the tail passes the men a moment after the thumb has come off. */
const SWING_LINGERS = 0.45;

// ---- Caught: the seconds of it.
const CARD_AT = 0.4;
const DARK_AT = 2.6;
const HOME_AT = 3.0;
const BACK_AT = 3.4;
const CAUGHT_DRAG = 3;

// ---- When they come, and when they stop.
/** The trouble that calls the watchmen out, that brings the rider, and under which they stand down. */
const OUT_AT = 10;
const RIDER_AT = 30;
const DOWN_UNDER = 5;
/** The town, as a box. Outside it the watch does not belong. */
const BOX = { x0: -90, x1: 90, z0: -138, z1: 110 };
/** Outside the town with no figure of the watch nearer than this for this long, they give up, and the trouble is no more than this afterwards. */
const NEAR = 60;
const GIVE_UP = 6;
const HEAT_AFTER = 8;
/** A hooked man lets go this far outside the town; a rider pulls up this far outside it. */
const MAN_LEASH = 25;
const RIDER_LEASH = 110;
/** How uneasy the town is kept while the watch is out: nobody comes out of doors into a chase. */
const UNREST = 2.9;

// ---- Watchmen.
/** How much room a man and a horse take, as circles, among walls and before the car. */
const MAN_ROOM = 0.3;
const HORSE_ROOM = 0.6;
/** A pair stands this far either side of the street's middle. */
const STAND_OUT = 2.2;
/** A man is sent to his mark when the car is at least this far from it and this long from reaching it; or when the car has been slow for a while. */
const ISSUE_FAR = 22;
const ISSUE_SOON = 2.2;
const RUNS = 6;
/** A car slower than this for this long is one that will not move: they run at it, from as far as this. They leave it alone again once it has been faster than the second speed for a second. */
const SLOW = 6;
const SLOW_FOR = 2;
const RUN_AT = 5.5;
const RUN_AT_FAR = 70;
const OFF_AGAIN = 8;
/** A car slower than this, within a pole's reach of a ready man for this long, is hooked where it stands. */
const CRAWLING = 3;
const CRAWL_FOR = 0.4;
/** How fast a leap goes and a step, as the townspeople's; a horse shies faster. */
const LEAPS = 7;
const STEPS = 2.6;
const SHIES = 8;
/** A tumble: how far out across the car's way, how high. It goes at a leap's speed from its first moment, so that a tail swinging round after him does not reach him. */
const TUMBLE_FAR = 2.5;
const TUMBLE_HIGH = 0.6;
/** A shaken fist lasts this long, and a man is not ready with his pole again until this long after he let go or was made to leap. */
const FIST = 1.6;
const UNREADY = 3;
/** He runs back to his mark from no further than this; from further, he waits to be out of sight and comes out again. */
const RUN_BACK_FAR = 30;
/** With a wall at his side and the car on him, a figure goes over it: this high. */
const OVER_HIGH = 1.5;

// ---- The rider.
const RIDERS = 1;
/** A horse rears this long, then stands a moment. */
const REARS = 2.2;
const STANDS = 0.4;
/** The car's tracks are kept as a ring of places, one each so many metres: the rider's road. */
const RING = 128;
const TRACK_EVERY = 2;
/** He comes in this far back along the tracks, at least this far from the car. */
const ENTER_BACK = 70;
const ENTER_FAR = 40;
/** Within this of the car he leaves its tracks for its quarter. */
const LEAVES_TRAIL = 12;
/** How fast he goes, metres a second, inside the town and outside it. A horse is no match for the car on a straight: he gains on it in the corners, and whenever it stops. A better engine brings a better horse. */
const RIDER_FAST = 23;
const RIDER_OUTSIDE = 14;
/** And this fast round a corner. */
const RIDER_CORNER = 8;
/** He comes up from the quarter to the bow no faster than this against the car, and gives it up after this long. */
const REACHES = 4;
const REACH_FOR = 4;
/** A sliding car makes a horse rear from this far behind it, or this near it anywhere. */
const SPOOK_BEHIND = 9;
const SPOOK_NEAR = 4;


type ManState = 'away' | 'runout' | 'set' | 'runat' | 'hooked' | 'tumble' | 'fist' | 'runback' | 'down';
type RiderState = 'away' | 'trail' | 'close' | 'quarter' | 'reach' | 'hooked' | 'spooked' | 'halt' | 'home';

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
  /** While it is carried by the car or rides beside it: which side (1 the car's left), and its place in the car's own frame, metres ahead of the car's middle and to its left. */
  side: 1 | -1;
  ca: number;
  cl: number;
  /** A move out of the way (a leap, a step, a shy, a tumble): from where to where, how far through, how long, how high, and whether it is a leap. */
  shifting: boolean;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  through: number;
  lasts: number;
  high: number;
  leapt: boolean;
  /** Seconds since it last got out of the car's way: one who has just done so keeps a narrower berth. */
  moved: number;
  /** In the air over the car, there being nowhere else. */
  over: boolean;
  lift: number;
  rock: number;
  pose: string;
  pace: number;
}

interface Man extends One {
  rider: false;
  state: ManState;
  /** Which pair he is of, and which side of the street's middle he stands. */
  pair: 0 | 1;
  across: 1 | -1;
  /** Seconds until he is ready with his pole again. */
  unready: number;
  /** Hooked: how far behind the first man on his side; whether a wall at the flank has him behind the tail, and for how long the flank has been clear. */
  back: number;
  behind: boolean;
  clearFor: number;
  dustIn: number;
  /** His mark: where he stands, the corner he comes round to it, where he comes from out of sight, and which way he faces there. */
  marked: boolean;
  standX: number;
  standZ: number;
  viaX: number;
  viaZ: number;
  startX: number;
  startZ: number;
  face: number;
  leg: number;
  /** His mark has moved, or he cannot get back to it: he is gone as soon as nobody is looking, and comes out again. */
  hop: boolean;
  homeward: boolean;
  wait: number;
  waited: number;
  askIn: number;
  setFor: number;
  /** How far ahead of the car's rear axle he was a frame ago, along its way of going; and how long a crawling car has been within his reach. */
  ahead: number;
  nearFor: number;
  /** Whether the way to the car is clear of walls, asked twice a second. */
  lineIn: number;
  lineClear: boolean;
}

interface Rider extends One {
  rider: true;
  state: RiderState;
  speed: number;
  /** The number of the place on the car's tracks he is riding to. */
  at: number;
  askIn: number;
  waited: number;
  /** Seconds since his horse last reared, and since he last let go. */
  reared: number;
  letGo: number;
  walledFor: number;
}

export interface WatchStats {
  /** The nearest any figure not holding the car has been to its body when the car came to where it is, before the figure had moved; and at the end of a frame, once everyone has. Metres. */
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
  /** Times the last rule had to move someone at once; times someone went over the car because a wall left nowhere else; times someone was hidden because the car was creeping onto him against a wall. */
  putOut: number;
  over: number;
  hidden: number;
  /** Frames with any shown figure inside a wall, and inside a post, a tree or the like. */
  insideWalls: number;
  insidePosts: number;
  mostShown: number;
}

/** What happened, for whoever keeps the money: the garage reads the fines from here. */
export interface WatchEvent {
  what: 'out' | 'rider' | 'caught' | 'gave in' | 'escaped' | 'stood down';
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
  /** Times caught and times got away this visit, and the fines run up, in yen: the watch takes them from nobody, and the garage's page pays them on the way home. */
  readonly caught: number;
  readonly escapes: number;
  readonly fines: number;
  /** What happened, newest last. */
  readonly happened: readonly WatchEvent[];
  stats: WatchStats;
  list(): Array<{ kind: string; state: string; x: number; z: number; speed: number; shown: boolean }>;
  state(): unknown;
  /** The page is leaving the road (the garage's car goes home): a catch that is under way is finished at once, so that its fine is counted before anyone pays it, and nothing of the watch is left on the page. */
  leaveRoad(): void;
  /** For run files. */
  test: {
    /** A real break of whatever is missing to bring the trouble to this much, at the car or the place given. */
    call(heat: number, x?: number, z?: number): void;
    /** The first pair set across the way of a car heading so (degrees), at a place; nobody else comes until `reset`. */
    line(x: number, z: number, degrees: number): void;
    /** So many hooked on at once: watchmen, or riders. */
    hook(n: number, kind?: 'watchman' | 'rider'): void;
    /** The rider on the car's tracks, so far behind it. */
    rider(metresBehind: number): void;
    /** The car cannot be caught. */
    noCatch: boolean;
    /** The watch stays at home whatever is broken: for measuring something else. */
    rest: boolean;
    /** Everything forgotten: nobody out, nothing counted. */
    reset(): void;
  };
}

const NOBODY: WatchStats = { nearest: Infinity, nearestAfter: Infinity, nearestWas: '', leaps: 0, steps: 0, shies: 0, forcedLeaps: 0, hooks: 0, thrownOff: 0, spooks: 0, putOut: 0, over: 0, hidden: 0, insideWalls: 0, insidePosts: 0, mostShown: 0 };

/** The way to face to look from one place at another. */
const toward = (fromX: number, fromZ: number, toX: number, toZ: number) => Math.atan2(-(toX - fromX), -(toZ - fromZ));
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const approach = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

/** A street as the watch knows it: its line, and the places along it where another street meets it or it ends. */
interface Node {
  t: number;
  end: boolean;
  crossWidth: number;
  /** How far the street that crosses here reaches to either side. */
  low: number;
  high: number;
}
interface Street {
  along: 'z' | 'x';
  at: number;
  low: number;
  high: number;
  nodes: Node[];
}

export function makeWatch(world: World): Watch {
  const { people, drive, way, trouble, dust } = world;
  const stats: WatchStats = { ...NOBODY };
  const happened: WatchEvent[] = [];
  const lines = (world.plan as { streets?: Array<{ along: 'z' | 'x'; at: number; from: number; to: number; width: number }> }).streets;
  if (!people || !lines?.length) {
    // No town with people in it, so nobody to keep its peace: a part that does nothing.
    return { name: 'watch', there: false, out: false, riders: 0, hooks: 0, sideways: false, caught: 0, escapes: 0, fines: 0, happened, stats, list: () => [], state: () => ({ there: false }), leaveRoad() {}, test: { call() {}, line() {}, hook() {}, rider() {}, noCatch: false, rest: false, reset() {} } };
  }

  // ---- The streets, and where each is met by another: a stretch is the ground between two such places.
  const streets: Street[] = lines.map((s) => {
    const low = Math.min(s.from, s.to);
    const high = Math.max(s.from, s.to);
    const nodes: Node[] = [];
    for (const o of lines) {
      if (o.along === s.along || o.at < low - 0.01 || o.at > high + 0.01) continue;
      const [from, to] = [Math.min(o.from, o.to), Math.max(o.from, o.to)];
      if (s.at < from - 0.01 || s.at > to + 0.01) continue;
      nodes.push({ t: o.at, end: false, crossWidth: o.width, low: s.at - from, high: to - s.at });
    }
    for (const t of [low, high]) if (!nodes.some((n) => Math.abs(n.t - t) < 0.01)) nodes.push({ t, end: true, crossWidth: 0, low: 0, high: 0 });
    nodes.sort((a, b) => a.t - b.t);
    nodes[0].end = nodes[nodes.length - 1].end = true;
    return { along: s.along, at: s.at, low, high, nodes };
  });

  // ---- Who there is: four watchmen and a rider, none shown until called.
  const one = (kind: 'watchman' | 'rider', id: number): One => ({ figure: people.figures.add(kind), rider: kind === 'rider', id, x: 0, z: 0, heading: 0, t: 0, side: 1, ca: 0, cl: 0, shifting: false, fromX: 0, fromZ: 0, toX: 0, toZ: 0, through: 0, lasts: 1, high: 0, leapt: false, moved: 9, over: false, lift: 0, rock: 0, pose: 'stand', pace: 2 });
  const men: Man[] = [0, 1, 2, 3].map((id) => ({ ...one('watchman', id), rider: false as const, state: 'away' as ManState, pair: (id < 2 ? 0 : 1) as 0 | 1, across: (id % 2 ? -1 : 1) as 1 | -1, unready: 0, back: 0, behind: false, clearFor: 0, dustIn: 0, marked: false, standX: 0, standZ: 0, viaX: 0, viaZ: 0, startX: 0, startZ: 0, face: 0, leg: 0, hop: false, homeward: false, wait: 0, waited: 0, askIn: 0, setFor: 0, ahead: NaN, nearFor: 0, lineIn: 0, lineClear: false }));
  const riders: Rider[] = Array.from({ length: RIDERS }, (_, id) => ({ ...one('rider', id), rider: true as const, state: 'away' as RiderState, speed: 0, at: 0, askIn: 0, waited: 0, reared: 9, letGo: 9, walledFor: 0 }));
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
  let gaveIn = false;
  let handHeld = false;
  /** The handbrake and the steering held together, and for how long (see SWING_COUNTS). */
  let swinging = false;
  let swingFor = 0;
  let sinceSwing = Infinity;
  let noCatch = false;
  let rest = false;
  /** A run file has set a line by hand: nobody is sent or stood down by the trouble. */
  let staged = false;
  /** The trouble as it was a frame ago; where the last real thing was broken; and which stretch of which street that is. */
  let total = trouble.total;
  const scene = { has: false, x: 0, z: 0 };
  let stretch = -1;
  const pairHooked = [-9, -9];
  let pinIn = 0;
  let awayFor = 0;
  let slowFor = 0;
  let fastFor = 0;
  let driven = false;
  // Sideways.
  let sliding = false;
  let sideFor = 0;
  let straightFor = 0;
  let stale = false;
  let sidewaysNow = false;
  let nowFor = 0;
  let sinceSideways = Infinity;
  let wasSideways = false;
  let shaken = false;
  // The car's tracks.
  const trackX = new Float32Array(RING);
  const trackZ = new Float32Array(RING);
  let laid = 0;
  // The eye, once the page has shown it.
  let eye: THREE.PerspectiveCamera | null = null;
  const spot = new THREE.Vector3();

  // ---- The page: a line of words, a card, and the dark. Touched only when something changes.
  const words = document.createElement('div');
  words.id = 'watch-words';
  words.style.cssText = 'position:fixed;left:8px;right:8px;text-align:center;pointer-events:none;z-index:4;display:none';
  // Where the line stands: 136 px down, which is nobody's on a page wider than it is tall. On a phone held upright
  // that is the job's paper and its buttons (on the town's own page, the instructions), and everything from there
  // down to the pedals is somebody's: the toast's, the pointer's, the car's. So there it stands just over
  // the wheel and the stick, under the car, which nothing else uses while the car is out.
  const placing = document.createElement('style');
  placing.textContent = '#watch-words{top:136px}@media (orientation:portrait) and (pointer:coarse){#watch-words{top:auto;bottom:calc(232px + env(safe-area-inset-bottom))}}';
  document.head.appendChild(placing);
  const line = document.createElement('span');
  line.style.cssText = 'display:inline-block;padding:6px 12px;border-radius:8px;background:rgba(20,22,30,.78);color:#fff;font:600 14px/1.35 ui-sans-serif,system-ui,sans-serif';
  words.appendChild(line);
  const card = document.createElement('div');
  card.id = 'watch-card';
  card.style.cssText = 'position:fixed;left:50%;top:30%;transform:translateX(-50%) rotate(-1.5deg);padding:14px 22px;border-radius:3px;background:#efe6cf;color:#2a2422;box-shadow:0 0 0 2px #2a2422,0 6px 18px rgba(0,0,0,.45);font:700 19px/1.4 ui-serif,Georgia,serif;pointer-events:none;z-index:7;display:none;max-width:80vw;text-align:center;white-space:pre-line';
  const dark = document.createElement('div');
  dark.id = 'watch-dark';
  dark.style.cssText = 'position:fixed;inset:0;background:#0f0d0c;opacity:0;transition:opacity .4s linear;pointer-events:none;z-index:6';
  document.body.append(dark, words, card);
  let saying = '';
  let sayFor = 0;
  let cardFor = 0;
  const say = (text: string, seconds: number): void => {
    if (text !== saying) {
      line.textContent = text;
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

  // ---- Walls and posts, the town's box, what the eye sees, and the car's own frame.
  /** Is a place inside a wall as the walls now stand, for something that takes this much room? */
  const inWall = (x: number, z: number, room: number): boolean => {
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
  // (The posts, trees, lanterns and the like, sorted once into squares of ground. One that has since been broken still counts: no harm.)
  const SQUARE = 8;
  const squareOf = (x: number, z: number) => (Math.floor(x / SQUARE) + 512) * 1024 + Math.floor(z / SQUARE) + 512;
  const posts = new Map<number, Array<{ x: number; z: number; radius: number }>>();
  for (const post of world.plan.posts) {
    const key = squareOf(post.x, post.z);
    if (!posts.has(key)) posts.set(key, []);
    posts.get(key)!.push(post);
  }
  const inPost = (x: number, z: number, room: number): boolean => {
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const here = posts.get(squareOf(x + i * SQUARE, z + j * SQUARE));
        if (!here) continue;
        for (let k = 0; k < here.length; k++) if (Math.hypot(x - here[k].x, z - here[k].z) < here[k].radius + room) return true;
      }
    }
    return false;
  };
  const walled = (x: number, z: number, room: number): boolean => inWall(x, z, room) || inPost(x, z, room);
  /** Is the straight way between two places clear of walls and posts? Dear: asked seldom. */
  const clearLine = (x0: number, z0: number, x1: number, z1: number, room: number): boolean => {
    const far = Math.hypot(x1 - x0, z1 - z0);
    for (let gone = 0.5; gone < far; gone += 0.5) if (walled(x0 + ((x1 - x0) * gone) / far, z0 + ((z1 - z0) * gone) / far, room)) return false;
    return true;
  };
  /** How far outside the town a place is: nothing inside it. */
  const outside = (x: number, z: number) => Math.hypot(Math.max(BOX.x0 - x, 0, x - BOX.x1), Math.max(BOX.z0 - z, 0, z - BOX.z1));
  /** Can the eye see a place? (In front of it, inside the picture, and not far off. Not whether a house stands between.) */
  const inView = (x: number, z: number): boolean => {
    if (!eye) return false;
    spot.set(x, world.ground(x, z) + 1, z);
    if (spot.distanceTo(eye.position) > 120) return false;
    spot.project(eye);
    return spot.z < 1 && Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 1.1;
  };
  /** A place in the car's own frame, on the ground: so far ahead of its middle, so far to its left. Left in `atX`, `atZ`. */
  let atX = 0;
  let atZ = 0;
  const beside = (ahead: number, left: number): void => {
    atX = way.x + way.fx * ahead + way.lx * left;
    atZ = way.z + way.fz * ahead + way.lz * left;
  };
  /** Move one who is carried toward a place in the car's frame without cutting the car's corner: back first when the place is further back, out first when it is further forward. */
  const easeBeside = (who: One, ahead: number, left: number, dt: number, alongBy: number, acrossBy: number): void => {
    if (ahead < who.ca - 0.02) {
      who.ca = Math.max(ahead, who.ca - alongBy * dt);
      if (who.ca <= ahead + 0.02) who.cl = approach(who.cl, left, acrossBy * dt);
    } else {
      who.cl = approach(who.cl, left, acrossBy * dt);
      if (Math.abs(who.cl - left) < 0.02) who.ca = Math.min(ahead, who.ca + alongBy * dt);
    }
  };
  /** Which way is left of the way the car is going (which in a slide is not its own left). Left in `nx`, `nz`. */
  let nx = 0;
  let nz = 0;
  const acrossItsWay = (): void => {
    nx = way.speed > 1 ? way.vz / way.speed : way.lx;
    nz = way.speed > 1 ? -way.vx / way.speed : way.lz;
  };

  // ---- Moving out of the way.
  /** Begin a move from where it is to a place, at a steady speed from its first moment. */
  const shift = (who: One, x: number, z: number, lasts: number, high: number, leapt: boolean): void => {
    who.fromX = who.x;
    who.fromZ = who.z;
    who.toX = x;
    who.toZ = z;
    who.through = 0;
    who.lasts = lasts;
    who.high = high;
    who.leapt = leapt;
    who.shifting = Math.hypot(x - who.x, z - who.z) > 0.01;
  };
  const advance = (who: One, dt: number): void => {
    who.through = Math.min(1, who.through + dt / who.lasts);
    who.x = who.fromX + (who.toX - who.fromX) * who.through;
    who.z = who.fromZ + (who.toZ - who.fromZ) * who.through;
    who.lift = who.high * 4 * who.through * (1 - who.through);
    if (who.through >= 1) {
      who.shifting = false;
      who.lift = 0;
      who.moved = 0;
    }
  };
  /** Thrown or sent out across the car's way of going, on the side it is on, short of any wall. */
  const outward = (who: One, far: number, speed: number, high: number, room: number): void => {
    acrossItsWay();
    const s = (who.x - way.x) * nx + (who.z - way.z) * nz >= 0 ? 1 : -1;
    let gone = 0;
    while (gone < far && !walled(who.x + nx * s * (gone + 0.25), who.z + nz * s * (gone + 0.25), room)) gone += 0.25;
    gone = Math.min(far, gone);
    shift(who, who.x + nx * s * gone, who.z + nz * s * gone, Math.max(0.12, gone / speed), high, true);
  };
  /** Send one out of the car's way. It is already known to be in it (`way.found` holds how). After the townspeople's own (people.ts). */
  const dodge = (who: Man | Rider): void => {
    const room = who.rider ? HORSE_ROOM : MAN_ROOM;
    const { lat, wide, soon } = way.found;
    const [fx, fz] = [way.found.nx, way.found.nz];
    const fast = way.speed >= FAST;
    const speed = who.rider ? SHIES : fast ? LEAPS : STEPS;
    const safe = wide + room + 1.0;
    // To the side it is already on, unless a wall there leaves too little room and the other side can be reached in time.
    const near = lat >= 0 ? 1 : -1;
    let bestX = 0;
    let bestZ = 0;
    let bestClear = -Infinity;
    for (let k = 0; k < 2; k++) {
      const s = k ? -near : near;
      const need = safe - s * lat;
      let gone = 0;
      while (gone < need && !walled(who.x + fx * s * (gone + 0.25), who.z + fz * s * (gone + 0.25), room)) gone += 0.25;
      gone = Math.min(need, gone);
      const clearBy = s * lat + gone - wide - room;
      // (The far side is only worth it if there is time to cross in front of the car.)
      if (k && gone / speed >= soon - 0.12) continue;
      if (clearBy > bestClear + 0.2) {
        bestClear = clearBy;
        bestX = who.x + fx * s * gone;
        bestZ = who.z + fz * s * gone;
      }
      if (clearBy >= 0.3) break;
    }
    if (bestClear === -Infinity) return;
    const long = Math.hypot(bestX - who.x, bestZ - who.z);
    if (who.shifting && Math.hypot(bestX - who.toX, bestZ - who.toZ) < 0.4) return;
    if (long < 0.05) return;
    // (Counted once, however many times the car turns after it.)
    if (!who.shifting) {
      if (who.rider) stats.shies++;
      else if (fast) stats.leaps++;
      else stats.steps++;
    }
    const lasts = who.rider ? clamp(long / SHIES, 0.2, 0.9) : fast ? clamp(long / LEAPS, 0.26, 0.6) : clamp(long / STEPS, 0.35, 1.2);
    shift(who, bestX, bestZ, lasts, !who.rider && fast ? 0.5 : 0, who.rider || fast);
  };
  /** Whoever is in the car's way gets out of it, before it comes. */
  const keepClear = (who: Man | Rider): void => {
    if (!driven) return;
    const room = who.rider ? HORSE_ROOM : MAN_ROOM;
    if (who.shifting) {
      // (Already going: only if where it is going is in the way too.)
      if (way.inTheWay(who.toX, who.toZ, room, false) && way.inTheWay(who.x, who.z, room, true)) dodge(who);
    } else if (way.inTheWay(who.x, who.z, room, who.moved > 2)) dodge(who);
  };
  const hide = (who: Man | Rider): void => {
    who.state = 'away';
    who.t = 0;
    who.shifting = false;
    who.over = false;
    who.lift = 0;
    who.figure.shown = false;
    if (!who.rider) {
      who.hop = false;
      who.waited = 0;
      who.askIn = 0;
    } else {
      who.waited = 0;
      who.askIn = 0.5;
    }
  };
  /**
   * The last rule: nobody is where the car is, or where it will be by the next frame. Whoever would be is put out
   * by the car's side at once. With a wall there, or the car sliding that way, he goes over it and is set down when
   * it has gone; only a car creeping onto him against a wall has him gone in a puff of dust.
   */
  const lastRule = (who: Man | Rider, dt: number): void => {
    const room = who.rider ? HORSE_ROOM : MAN_ROOM;
    const look = Math.max(dt, 1 / 30) * 1.2;
    const vf = way.vx * way.fx + way.vz * way.fz;
    const vl = way.vx * way.lx + way.vz * way.lz;
    const ahead = (who.x - way.x) * way.fx + (who.z - way.z) * way.fz;
    const aside = (who.x - way.x) * way.lx + (who.z - way.z) * way.lz;
    const grown = who.over ? 0.3 + room : room - 0.15;
    const long = CAR_LONG + grown + Math.max(0, Math.sign(ahead) * vf) * look;
    const wide = CAR_WIDE + grown + Math.max(0, Math.sign(aside) * vl) * look;
    if (Math.abs(ahead) >= long || Math.abs(aside) >= wide) {
      who.over = false;
      return;
    }
    if (who.over) return;
    // Out by the side it is on; from dead ahead, by whichever side is open. Never across the car, and not to a side
    // the car is sliding toward, where it would only be pushed along.
    const near = aside >= 0 ? 1 : -1;
    for (let k = 0; k < (Math.abs(aside) < 0.3 ? 2 : 1); k++) {
      const s = k ? -near : near;
      if (s * vl > 2.5) continue;
      const off = s * (CAR_WIDE + room + 0.1 + Math.max(0, s * vl) * look) - aside;
      const x = who.x + way.lx * off;
      const z = who.z + way.lz * off;
      if (walled(x, z, room)) continue;
      who.x = x;
      who.z = z;
      who.shifting = false;
      who.lift = 0;
      who.moved = 0;
      stats.putOut++;
      return;
    }
    if (way.speed >= 3) {
      who.over = true;
      who.shifting = false;
      stats.over++;
      return;
    }
    dust.puff(who.x, world.ground(who.x, who.z) + 0.6, who.z, 1.4);
    hide(who);
    if (!who.rider) who.wait = 2;
    stats.hidden++;
  };

  // ---- Hooking on, and coming off.
  const record = (what: WatchEvent['what'], fined?: number): void => {
    if (happened.length >= 60) happened.shift();
    happened.push(fined === undefined ? { what, at: +clock.toFixed(2) } : { what, at: +clock.toFixed(2), fine: fined });
  };
  const hookOn = (who: Man | Rider): void => {
    // Where he is, in the car's own frame: he is carried from there to his place.
    who.ca = (who.x - way.x) * way.fx + (who.z - way.z) * way.fz;
    who.cl = (who.x - way.x) * way.lx + (who.z - way.z) * way.lz;
    who.side = who.cl >= 0 ? 1 : -1;
    if (who.ca > -(CAR_LONG + 0.5) && Math.abs(who.cl) < CAR_WIDE + 0.5) who.cl = who.side * (CAR_WIDE + 0.5);
    who.shifting = false;
    who.over = false;
    if (!who.rider) {
      // (A second man on the same side hangs on behind the first.)
      let before = 0;
      for (const other of men) if (other !== who && other.state === 'hooked' && other.side === who.side) before++;
      who.back = MAN_BEHIND * before;
      who.behind = false;
      who.clearFor = 0;
      who.dustIn = 0;
      who.hop = false;
    }
    who.state = 'hooked';
    who.t = 0;
    stats.hooks++;
    if (!hinted) {
      hinted = true;
      say(wantsTouch() ? 'Hooked! Slide: handbrake + steer' : 'Hooked! Slide: Space + steer', 3);
    }
  };
  /** A man lets go, or has landed, and shakes his fist after the car. */
  const letGo = (man: Man): void => {
    man.state = 'fist';
    man.t = 0;
    man.unready = UNREADY;
    man.ahead = NaN;
    man.nearFor = 0;
  };
  /** A man thrown off by a slide: out across the car's way, heels over head, at a leap's speed from the first. */
  const tumble = (man: Man): void => {
    man.unready = UNREADY;
    stats.thrownOff++;
    outward(man, TUMBLE_FAR, LEAPS, TUMBLE_HIGH, MAN_ROOM);
    if (man.shifting) {
      man.state = 'tumble';
      man.t = 0;
    } else letGo(man);
  };
  /** The nearest place of the car's tracks to somewhere: its number, or -1 if there are none. */
  const nearestTrack = (x: number, z: number): number => {
    let best = -1;
    let far = Infinity;
    for (let n = Math.max(0, laid - RING + 1); n < laid; n++) {
      const d = Math.hypot(trackX[n % RING] - x, trackZ[n % RING] - z);
      if (d < far) {
        far = d;
        best = n;
      }
    }
    return best;
  };
  /** A horse that has had enough of a sliding car: it rears, getting out from beside the car as it does. */
  const spook = (rider: Rider): void => {
    rider.state = 'spooked';
    rider.t = 0;
    rider.speed = 0;
    rider.reared = 0;
    stats.spooks++;
    if (way.fromBody(rider.x, rider.z) < 3.5) outward(rider, TUMBLE_FAR, SHIES, 0, HORSE_ROOM);
  };
  /** Back on the car's tracks, from wherever he is. */
  const toTrail = (rider: Rider): void => {
    rider.state = 'trail';
    rider.t = 0;
    rider.at = nearestTrack(rider.x, rider.z) + 1;
  };
  /** He turns for home, back down the car's tracks, and is gone as soon as nobody is looking. */
  const goHome = (rider: Rider): void => {
    rider.state = 'home';
    rider.t = 0;
    rider.at = Math.min(nearestTrack(rider.x, rider.z), laid - 7);
  };

  // ---- Where the watchmen stand: the two ends of the stretch of street where the last thing was broken.
  const place = (s: Street, t: number, across: number): void => {
    atX = s.along === 'z' ? s.at + across : t;
    atZ = s.along === 'z' ? t : s.at + across;
  };
  const mark = (pair: 0 | 1, s: Street, node: Node, dir: 1 | -1): void => {
    // At a meeting of streets, just inside the stretch; at a street's end, a little way out beyond it, or as near that as is clear.
    let t = node.end ? node.t - dir * 5 : node.t + dir * (node.crossWidth / 2 + 1.5);
    for (let k = 0; node.end && k < 3; k++) {
      place(s, t, STAND_OUT);
      const one = walled(atX, atZ, MAN_ROOM);
      place(s, t, -STAND_OUT);
      if (!one && !walled(atX, atZ, MAN_ROOM)) break;
      t += dir * 3;
    }
    for (const man of men) {
      if (man.pair !== pair) continue;
      place(s, t, man.across * STAND_OUT);
      man.standX = atX;
      man.standZ = atZ;
      man.face = s.along === 'z' ? (dir > 0 ? Math.PI : 0) : dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      if (node.end) {
        // He comes from round the side, out of whatever is clear there.
        man.viaX = atX;
        man.viaZ = atZ;
        for (const far of [8, 6, 4]) {
          place(s, t, man.across * (STAND_OUT + far));
          if (!walled(atX, atZ, MAN_ROOM)) break;
        }
        // (With a wall at each of those, or between one of them and his mark, he comes out where he stands: nobody starts inside a wall or runs out through one.)
        if (walled(atX, atZ, MAN_ROOM) || !clearLine(atX, atZ, man.viaX, man.viaZ, MAN_ROOM)) place(s, t, man.across * STAND_OUT);
      } else {
        // He comes up the street that crosses here, from his own side if it reaches that far, and round the corner.
        place(s, node.t, man.across * STAND_OUT);
        man.viaX = atX;
        man.viaZ = atZ;
        const own = man.across > 0 ? node.high : node.low;
        const other = man.across > 0 ? node.low : node.high;
        place(s, node.t, (own >= 8 || other < 8 ? man.across : -man.across) * 8);
      }
      man.startX = atX;
      man.startZ = atZ;
      man.marked = true;
      // (One who is out at an old mark is gone as soon as nobody is looking, and comes out at the new one.)
      if (man.state !== 'away' && man.state !== 'hooked' && man.state !== 'tumble') man.hop = true;
    }
  };
  const setMarks = (x: number, z: number): void => {
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < streets.length; i++) {
      const s = streets[i];
      const t = s.along === 'z' ? z : x;
      const far = Math.hypot((s.along === 'z' ? x : z) - s.at, Math.max(0, s.low - t, t - s.high));
      if (far < least) {
        least = far;
        best = i;
      }
    }
    const s = streets[best];
    const t = s.along === 'z' ? z : x;
    let i = 0;
    while (i < s.nodes.length - 2 && t > s.nodes[i + 1].t) i++;
    if (best * 16 + i === stretch) return;
    stretch = best * 16 + i;
    mark(0, s, s.nodes[i], 1);
    mark(1, s, s.nodes[i + 1], -1);
  };

  // ---- Caught, giving up, standing down.
  const standDown = (): void => {
    out = false;
    ridersOut = 0;
    twoFor = 0;
    awayFor = 0;
    for (const man of men) {
      if (man.state === 'hooked') letGo(man);
      else if (man.state === 'set' || man.state === 'runout' || man.state === 'runback' || man.state === 'runat') toDown(man);
    }
    for (const rider of riders) if (rider.state !== 'away' && rider.state !== 'spooked' && rider.state !== 'home') goHome(rider);
  };
  /** The top of the pass, the town calm, nobody about. Nothing is mended. */
  const rideHome = (): void => {
    world.restart();
    trouble.calm();
    total = trouble.total;
    scene.has = false;
    stretch = -1;
    for (const who of all) hide(who);
    for (const man of men) man.marked = false;
    hooks = 0;
    out = false;
    ridersOut = 0;
    twoFor = awayFor = 0;
    staged = false;
    fines += fine;
    caught++;
  };
  /**
   * The fine, in yen: everything broken since the town was last calm (5 at least), at the price the garage's trouble
   * job docks for a point of what was not asked for. Worked out here and nowhere else, so that the card and whoever
   * takes the money name the same sum.
   */
  const fineNow = (): number => Math.max(5, Math.round(trouble.total)) * TROUBLE_DOCKS;
  const catchIt = (): void => {
    if (noCatch || caughtFor >= 0) return;
    caughtFor = 0;
    fine = fineNow();
    carded = darkened = rodeHome = false;
  };
  /**
   * The page is leaving the road, and after this nobody steps the watch: so whatever it would have done in its next
   * few seconds is done now. A catch that is under way ends here, with its fine counted, and the card, the dark and
   * the words come off the page.
   */
  const leaveRoad = (): void => {
    if (caughtFor >= 0 && !rodeHome) {
      rodeHome = true;
      rideHome();
      record('caught', fine);
    }
    caughtFor = -1;
    dark.style.opacity = '0';
    card.style.display = 'none';
    words.style.display = 'none';
    saying = '';
    sayFor = cardFor = 0;
  };

  // ---- A watchman, for this frame.
  /** Walk toward a place; true once there. */
  const walk = (who: One, x: number, z: number, speed: number, dt: number): boolean => {
    const dx = x - who.x;
    const dz = z - who.z;
    const far = Math.hypot(dx, dz);
    const step = speed * dt;
    if (far <= Math.max(step, 0.06)) {
      who.x = x;
      who.z = z;
      return true;
    }
    who.x += (dx / far) * step;
    who.z += (dz / far) * step;
    who.heading = toward(0, 0, dx, dz);
    return false;
  };
  const issue = (man: Man): void => {
    man.x = man.startX;
    man.z = man.startZ;
    man.state = 'runout';
    man.t = 0;
    man.leg = 0;
    man.hop = false;
    man.waited = 0;
    man.unready = 0;
    man.moved = 9;
    man.heading = toward(man.x, man.z, man.viaX, man.viaZ);
  };
  /** Stood down: back the way he came if that is near and clear, and gone as soon as nobody is looking. */
  function toDown(man: Man): void {
    man.state = 'down';
    man.t = 0;
    man.leg = 1;
    man.askIn = 0.5;
    man.homeward = man.marked && Math.hypot(man.viaX - man.x, man.viaZ - man.z) <= RUN_BACK_FAR && clearLine(man.x, man.z, man.viaX, man.viaZ, MAN_ROOM);
  }
  /** What a man does once he has shaken his fist: back to his mark if it is still his and near and the way is clear. */
  const resume = (man: Man): void => {
    if (!out) {
      toDown(man);
      return;
    }
    if (man.marked && !man.hop && Math.hypot(man.standX - man.x, man.standZ - man.z) <= RUN_BACK_FAR && clearLine(man.x, man.z, man.standX, man.standZ, MAN_ROOM)) {
      man.state = 'runback';
      man.t = 0;
      return;
    }
    man.hop = true;
    if (man.state !== 'down') toDown(man);
    man.homeward = false;
  };
  /** The car's rear axle going by a ready man: his pole takes it, unless it is sideways. */
  const passing = (man: Man): void => {
    const ahead = ((man.x - way.x) * way.vx + (man.z - way.z) * way.vz) / way.speed + AXLE_BACK;
    if (man.ahead > 0 && ahead <= 0 && Math.hypot(man.x - way.x, man.z - way.z) < 12) {
      const gap = way.fromBody(man.x, man.z);
      if (gap <= REACH && !wasSideways) {
        // (Below three marks only one of a pair takes a passing car; the other shakes his fist.)
        if (trouble.heat < RIDER_AT && clock - pairHooked[man.pair] < 1.5) letGo(man);
        else {
          pairHooked[man.pair] = clock;
          hookOn(man);
        }
      } else if (gap <= 3 && wasSideways) {
        // A sliding tail: he jumps back from it, and can only shout.
        stats.forcedLeaps++;
        letGo(man);
        outward(man, 1.6, LEAPS, 0.5, MAN_ROOM);
      }
    }
    man.ahead = ahead;
  };
  const stepMan = (man: Man, dt: number): void => {
    man.t += dt;
    man.unready = Math.max(0, man.unready - dt);
    man.moved += dt;
    man.rock = 0;
    if (man.state === 'away') {
      if (!out || staged || !man.marked || caughtFor >= 0) return;
      if ((man.wait -= dt) > 0 || (man.askIn -= dt) > 0) return;
      man.askIn = 0.5;
      // Only when he can be standing there before the car comes, or the car is going nowhere.
      const far = Math.hypot(man.standX - way.x, man.standZ - way.z);
      const closing = (way.vx * (man.standX - way.x) + way.vz * (man.standZ - way.z)) / Math.max(far, 0.01);
      if (!(far >= ISSUE_FAR && far >= closing * ISSUE_SOON) && slowFor < SLOW_FOR) return;
      // And from out of sight, or after a moment's wait if nowhere is.
      man.waited += 0.5;
      if (inView(man.startX, man.startZ) && man.waited < 2) return;
      issue(man);
      return;
    }
    if (man.state === 'hooked') {
      // Carried at the car's flank, heels dug in; behind its tail while a wall or a post is at that flank.
      beside(-(MAN_BACK + man.back), man.side * MAN_OUT);
      const blocked = walled(atX, atZ, MAN_ROOM);
      man.clearFor = blocked ? 0 : man.clearFor + dt;
      if (blocked) man.behind = true;
      else if (man.behind && man.clearFor > 0.5) man.behind = false;
      if (man.behind) easeBeside(man, -(TAIL_BACK + man.back), 0, dt, 20, 12);
      else easeBeside(man, -(MAN_BACK + man.back), man.side * MAN_OUT, dt, 20, 12);
      beside(man.ca, man.cl);
      man.x = atX;
      man.z = atZ;
      man.heading = way.heading;
      man.pose = 'block';
      man.lift = 0;
      man.rock = 0.05 * Math.sin(22 * clock + man.id);
      // (Dust at his heels, but not in a slide: the car's own dust has the few puffs there are.)
      if (way.speed > 3 && drive.sliding < 0.3 && (man.dustIn -= dt) <= 0) {
        man.dustIn = 0.25;
        dust.puff(man.x, world.ground(man.x, man.z) + 0.1, man.z, 0.7);
      }
      if (shaken) tumble(man);
      else if (man.t >= MAN_HOLDS || drive.speed < -0.5 || outside(way.x, way.z) > MAN_LEASH) {
        letGo(man);
        // (Let go behind the tail of a car that is backing: out to the side.)
        if (man.behind) outward(man, 1.6, LEAPS, 0, MAN_ROOM);
      }
      return;
    }
    keepClear(man);
    if (man.shifting) {
      advance(man, dt);
      man.pose = man.leapt ? 'leap' : 'run';
      man.pace = 5;
      if (man.state === 'tumble') man.rock = man.side * 0.5 * Math.sin(Math.PI * man.through);
      if (man.shifting) return;
      if (man.state === 'tumble') {
        dust.puff(man.x, world.ground(man.x, man.z) + 0.2, man.z, 1.3);
        letGo(man);
      }
      man.ahead = NaN;
    }
    const far = Math.hypot(man.x - way.x, man.z - way.z);
    const ready = man.unready <= 0 && caughtFor < 0;
    switch (man.state) {
      case 'tumble':
        letGo(man);
        break;
      case 'fist':
        man.heading = toward(man.x, man.z, way.x, way.z);
        man.pose = man.t < FIST ? 'fist' : 'stand';
        if (man.t < FIST) man.rock = 0.075 * Math.sin(17 * clock + man.id);
        else if (man.unready <= 0 || !out) resume(man);
        break;
      case 'runout':
      case 'runback': {
        const first = man.state === 'runout' && man.leg === 0;
        man.pose = 'run';
        man.pace = RUNS;
        if (walk(man, first ? man.viaX : man.standX, first ? man.viaZ : man.standZ, RUNS, dt)) {
          if (first) man.leg = 1;
          else {
            man.state = 'set';
            man.t = 0;
            man.setFor = 0;
            man.ahead = NaN;
            man.nearFor = 0;
            man.lineIn = 0;
            dust.puff(man.x, world.ground(man.x, man.z) + 0.1, man.z, 0.8);
          }
        }
        break;
      }
      case 'set': {
        man.setFor += dt;
        man.pose = 'block';
        man.heading = far < NEAR ? toward(man.x, man.z, way.x, way.z) : man.face;
        if (!ready || man.setFor < 0.3) break;
        // A car that will not move: he goes to it, if the way is clear.
        if (slowFor >= SLOW_FOR && far <= RUN_AT_FAR && (man.lineIn -= dt) <= 0) {
          man.lineIn = 0.5;
          if (clearLine(man.x, man.z, way.x, way.z, MAN_ROOM)) {
            man.state = 'runat';
            man.t = 0;
            man.side = way.side(man.x, man.z);
            break;
          }
        }
        if (driven && way.speed >= CRAWLING) passing(man);
        else man.ahead = NaN;
        man.nearFor = driven && way.speed < CRAWLING && way.fromBody(man.x, man.z) <= REACH && !sidewaysNow ? man.nearFor + dt : 0;
        if (man.nearFor >= CRAWL_FOR) hookOn(man);
        break;
      }
      case 'runat': {
        // To the car's flank on the side he is on; behind whoever is there already.
        let before = 0;
        for (const other of men) if (other !== man && other.side === man.side && (other.state === 'hooked' || (other.state === 'runat' && other.id < man.id))) before++;
        beside(-(MAN_BACK + MAN_BEHIND * before), man.side * MAN_OUT);
        const there = walk(man, atX, atZ, RUN_AT, dt);
        man.pose = there ? 'block' : 'run';
        man.pace = RUN_AT;
        if (there) man.heading = toward(man.x, man.z, way.x, way.z);
        if (fastFor >= 1 || Math.hypot(man.x - man.standX, man.z - man.standZ) > RUN_AT_FAR + 10) {
          resume(man);
          break;
        }
        if (!ready) break;
        if (driven && way.speed >= CRAWLING) passing(man);
        else man.ahead = NaN;
        man.nearFor = driven && way.speed < CRAWLING && way.fromBody(man.x, man.z) <= REACH && !sidewaysNow ? man.nearFor + dt : 0;
        if (man.nearFor >= CRAWL_FOR) hookOn(man);
        break;
      }
      case 'down': {
        man.pose = 'stand';
        if (out && !staged && (man.askIn -= dt) <= 0) {
          man.askIn = 0.5;
          resume(man);
          if (man.state !== 'down') break;
        }
        if (!man.homeward) {
          if (far < NEAR) man.heading = toward(man.x, man.z, way.x, way.z);
          break;
        }
        man.pose = 'run';
        man.pace = RUNS;
        if (walk(man, man.leg ? man.viaX : man.startX, man.leg ? man.viaZ : man.startZ, RUNS, dt)) {
          if (man.leg) man.leg = 0;
          else {
            hide(man);
            man.wait = 1;
          }
        }
        break;
      }
    }
    // One whose mark is no longer his, or who has stood down, is gone as soon as nobody is looking.
    const state = man.state as string;
    if ((man.hop || state === 'down') && state !== 'hooked' && state !== 'tumble' && state !== 'away' && !inView(man.x, man.z)) {
      hide(man);
      man.wait = 1;
    }
  };

  // ---- The rider, for this frame.
  /** How fast he may go where he is. */
  const riderCap = (rider: Rider) => drive.tune.top * (outside(rider.x, rider.z) > 0 ? RIDER_OUTSIDE : RIDER_FAST);
  /** Ride toward a place, gathering or shedding speed toward what is wanted; how far is left. */
  const ride = (rider: Rider, x: number, z: number, want: number, dt: number): number => {
    rider.speed += clamp(want - rider.speed, -14 * dt, 7 * dt);
    const dx = x - rider.x;
    const dz = z - rider.z;
    const far = Math.hypot(dx, dz);
    const go = Math.min(far, rider.speed * dt);
    if (far > 1e-4) {
      rider.x += (dx / far) * go;
      rider.z += (dz / far) * go;
      if (far > 0.4) {
        const turn = toward(0, 0, dx, dz) - rider.heading;
        rider.heading += clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -8 * dt, 8 * dt);
      }
    }
    return far - go;
  };
  /** Come in on the car's tracks, well back and out of sight. */
  const enter = (rider: Rider): boolean => {
    const oldest = Math.max(0, laid - RING + 1);
    let n = -1;
    for (let k = laid - 1 - ENTER_BACK / TRACK_EVERY; k >= oldest && n < 0; k--) {
      const [x, z] = [trackX[k % RING], trackZ[k % RING]];
      if (Math.hypot(x - way.x, z - way.z) >= ENTER_FAR && !inView(x, z)) n = k;
    }
    // (A car that has gone round and round has no tracks that far back: then the oldest of them that is out of sight.)
    for (let k = oldest; rider.waited >= 3 && k < laid - 8 && n < 0; k++) {
      const [x, z] = [trackX[k % RING], trackZ[k % RING]];
      if (Math.hypot(x - way.x, z - way.z) >= 15 && !inView(x, z)) n = k;
    }
    if (n < 0) return false;
    rider.x = trackX[n % RING];
    rider.z = trackZ[n % RING];
    rider.at = n + 1;
    rider.heading = n + 1 < laid ? toward(rider.x, rider.z, trackX[(n + 1) % RING], trackZ[(n + 1) % RING]) : toward(rider.x, rider.z, way.x, way.z);
    rider.state = 'trail';
    rider.t = 0;
    rider.speed = RIDER_CORNER;
    rider.waited = 0;
    rider.moved = 9;
    rider.reared = rider.letGo = 9;
    return true;
  };
  /** The quarter on his side if it is clear, or the other; false if neither is. Left in `atX`, `atZ`. */
  const quarter = (rider: Rider): boolean => {
    for (let k = 0; k < 2; k++) {
      const s = (k ? -rider.side : rider.side) as 1 | -1;
      beside(-QUARTER_BACK, s * HORSE_OUT);
      if (walled(atX, atZ, HORSE_ROOM + 0.3)) continue;
      rider.side = s;
      return true;
    }
    return false;
  };
  const stepRider = (rider: Rider, dt: number): void => {
    rider.t += dt;
    rider.moved += dt;
    rider.reared += dt;
    rider.letGo += dt;
    rider.rock = 0;
    rider.lift = 0;
    if (rider.state === 'away') {
      if (rider.id >= ridersOut || caughtFor >= 0 || (rider.askIn -= dt) > 0) return;
      rider.askIn = 0.5;
      rider.waited += 0.5;
      // (Not while the townspeople are still getting indoors, unless that takes too long.)
      if (people.out > 0 && rider.waited < 12) return;
      enter(rider);
      return;
    }
    const far = Math.hypot(rider.x - way.x, rider.z - way.z);
    const cap = riderCap(rider);
    const carried = rider.state === 'quarter' || rider.state === 'reach' || rider.state === 'hooked';
    // A sliding car close by: the horse will have none of it.
    if (driven && sidewaysNow && caughtFor < 0 && rider.reared > REARS + STANDS && (rider.state === 'hooked' ? shaken : carried || rider.state === 'close' || rider.state === 'trail')) {
      const behind = -((rider.x - way.x) * way.vx + (rider.z - way.z) * way.vz) / Math.max(way.speed, 0.01);
      if (rider.state === 'hooked' || far < SPOOK_NEAR || (far < SPOOK_BEHIND && behind > far * 0.64)) {
        if (rider.state === 'hooked' || rider.state === 'reach') rider.letGo = 0;
        spook(rider);
      }
    }
    if (carried && rider.state !== 'spooked') {
      // Beside the car, in the car's own frame: at its quarter, coming up to its bow, or hooked on there.
      let [ahead, left] = [-QUARTER_BACK, rider.side * HORSE_OUT];
      let alongBy = 6;
      beside(BOW_AHEAD, rider.side * HORSE_OUT);
      const bowWalled = walled(atX, atZ, HORSE_ROOM + 0.3);
      if (rider.state === 'hooked') {
        ahead = BOW_AHEAD;
        rider.walledFor = bowWalled ? rider.walledFor + dt : 0;
        if (drive.speed < -0.5 || rider.walledFor > 0.3) {
          rider.state = 'quarter';
          rider.t = 0;
          rider.letGo = 0;
        } else if (outside(rider.x, rider.z) > RIDER_LEASH) {
          rider.state = 'halt';
          rider.t = 0;
          rider.letGo = 0;
        }
      } else if (rider.state === 'reach') {
        ahead = BOW_AHEAD;
        alongBy = clamp(cap - way.speed, 0, REACHES);
        if (rider.t > REACH_FOR || bowWalled) {
          rider.state = 'quarter';
          rider.t = 0;
          rider.letGo = 0;
        } else if (Math.hypot(rider.ca - BOW_AHEAD, rider.cl - rider.side * HORSE_OUT) < 0.6 && !sidewaysNow && caughtFor < 0) hookOn(rider);
      } else if (!quarter(rider)) {
        // (Walls at both quarters: he hangs back on the car's line.)
        [ahead, left] = [-8, 0];
      } else {
        left = rider.side * HORSE_OUT;
        if (rider.t > 0.5 && rider.reared >= 3 && rider.letGo >= 1.5 && !wasSideways && !bowWalled && caughtFor < 0 && out && Math.abs(rider.ca + QUARTER_BACK) < 0.3 && Math.abs(rider.cl - left) < 0.3) {
          rider.state = 'reach';
          rider.t = 0;
        }
      }
      easeBeside(rider, ahead, left, dt, alongBy, 6);
      beside(rider.ca, rider.cl);
      if (inWall(atX, atZ, 0)) {
        // A building stands where the car would carry him: he is not carried into it. The horse is pulled up where it is, and the car goes on without him.
        rider.state = 'halt';
        rider.t = 0;
        rider.letGo = 0;
      } else {
        rider.x = atX;
        rider.z = atZ;
      }
      rider.heading = way.heading;
      rider.speed = way.speed;
      // (A car too fast for him leaves him behind, on its tracks again; so does one that has gone outside the town.)
      if (rider.state !== 'hooked' && way.speed > cap + 0.5) toTrail(rider);
      if (rider.state === 'halt') rider.speed = 0;
    } else {
      keepClear(rider);
      if (rider.shifting) {
        const gone = rider.through * Math.hypot(rider.toX - rider.fromX, rider.toZ - rider.fromZ);
        advance(rider, dt);
        rider.speed = 0;
        if (rider.state !== 'spooked') {
          rider.pose = gone < 2 ? 'rear' : 'gallop';
          rider.pace = 5;
          return;
        }
      }
      switch (rider.state) {
        case 'trail': {
          if (rider.at <= laid - RING) {
            // (The car has gone round so far that his place on its tracks is no more.)
            hide(rider);
            break;
          }
          if (far < LEAVES_TRAIL || rider.at >= laid) {
            rider.state = 'close';
            rider.t = 0;
            rider.side = way.side(rider.x, rider.z);
            break;
          }
          // Slower where the tracks turn sharply a little way on.
          let want = cap;
          if (rider.at + 7 < laid) {
            const a = (n: number) => Math.atan2(trackZ[(n + 1) % RING] - trackZ[n % RING], trackX[(n + 1) % RING] - trackX[n % RING]);
            const bend = a(rider.at + 6) - a(rider.at);
            if (Math.abs(Math.atan2(Math.sin(bend), Math.cos(bend))) > 0.7) want = Math.min(want, RIDER_CORNER);
          }
          if (ride(rider, trackX[rider.at % RING], trackZ[rider.at % RING], want, dt) < 1.2) rider.at++;
          if (outside(rider.x, rider.z) > RIDER_LEASH) {
            rider.state = 'halt';
            rider.t = 0;
          }
          break;
        }
        case 'close': {
          // Off its tracks and up to its quarter; no faster than the car if walls leave him only its line.
          if (far > 25 && rider.at < laid) {
            toTrail(rider);
            break;
          }
          const open = quarter(rider);
          if (!open) beside(-8, 0);
          const left = ride(rider, atX, atZ, Math.min(cap, open ? way.speed + 6 : way.speed), dt);
          if (open && left < 0.5) {
            rider.state = 'quarter';
            rider.t = 0;
            rider.ca = -QUARTER_BACK;
            rider.cl = rider.side * HORSE_OUT;
          }
          break;
        }
        case 'spooked':
          // Rearing, twice up; then standing a moment; then after the car again.
          if (rider.t < REARS) {
            rider.lift = 0.25 * Math.abs(Math.sin((rider.t / REARS) * Math.PI * 2));
            rider.rock = 0.08 * Math.sin(9 * rider.t);
          } else if (rider.t > REARS + STANDS) {
            if (rider.id < ridersOut) toTrail(rider);
            else goHome(rider);
          }
          break;
        case 'halt':
          // Far enough: the horse is pulled up, and he looks after the car a while.
          rider.speed = 0;
          rider.heading = toward(rider.x, rider.z, way.x, way.z);
          if (rider.t > 0.8 + 10) goHome(rider);
          break;
        case 'home': {
          const n = rider.at;
          if (n < Math.max(0, laid - RING + 1) || rider.t > 1 && (far >= 70 || !inView(rider.x, rider.z))) {
            hide(rider);
            break;
          }
          // (A moment to pull up, then back down the tracks.)
          if (rider.t < 1) rider.speed = Math.max(0, rider.speed - 14 * dt);
          else if (ride(rider, trackX[n % RING], trackZ[n % RING], cap * (RIDER_OUTSIDE / RIDER_FAST), dt) < 1.2) rider.at--;
          break;
        }
      }
    }
    const state = rider.state as string;
    if (state === 'away') return;
    rider.pose = state === 'spooked' ? (rider.t < REARS ? 'rear' : 'stand') : state === 'halt' ? (rider.t < 0.8 ? 'rear' : 'stand') : rider.speed < 1.5 ? 'stand' : 'gallop';
    rider.pace = clamp(rider.speed / 3, 2, 7);
  };

  const step = (dt: number): void => {
    if (dt <= 0) return;
    clock += dt;
    // The car was put somewhere, not driven there: nobody can have kept hold of it, and its tracks begin again.
    const jumped = way.putDown >= 0.5 - 1e-6;
    driven = way.putDown <= 0;
    if (jumped) {
      for (const who of all) if (who.state === 'hooked' || who.rider) hide(who);
      laid = 0;
      slowFor = fastFor = 0;
      sliding = false;
      sideFor = nowFor = 0;
    }
    // He pressed R while they were after him: that is giving himself up.
    if (gaveIn) {
      gaveIn = false;
      fine = fineNow();
      showCard(`The watch has you.\nFine: ${yen(fine)}.`, 3);
      rideHome();
      record('gave in', fine);
    }

    // ---- Sideways. (In easy handling a slide is one begun with the handbrake: a car scraping along a wall with its nose turned in is not sliding.)
    const slip = Math.abs(drive.slip);
    const deep = slip >= (drive.easy ? SIDEWAYS_EASY : SIDEWAYS_DRIFT) && way.speed >= SIDEWAYS_SPEED;
    sliding = deep && (sliding || !drive.easy || drive.drifting);
    sideFor = sliding ? sideFor + dt : 0;
    straightFor = slip < STRAIGHT ? straightFor + dt : 0;
    if (sideFor >= STALE_AFTER) stale = true;
    else if (stale && straightFor >= FRESH_AFTER) stale = false;
    sidewaysNow = sliding && !stale;
    nowFor = sidewaysNow ? nowFor + dt : 0;
    sinceSideways = sidewaysNow ? 0 : sinceSideways + dt;
    swingFor = swinging && way.speed >= SWING_PACE ? swingFor + dt : 0;
    sinceSwing = swingFor > 0 && swingFor <= SWING_COUNTS ? 0 : sinceSwing + dt;
    wasSideways = sinceSideways <= WAS || sinceSwing <= SWING_LINGERS;
    // (Once the car is caught nothing is thrown off it.)
    shaken = nowFor >= SHAKES && caughtFor < 0;
    slowFor = driven && way.speed < SLOW ? slowFor + dt : 0;
    fastFor = way.speed >= OFF_AGAIN ? fastFor + dt : 0;

    // ---- The car's tracks: a place each couple of metres, but none while it only goes round where it has been.
    if (driven && (laid === 0 || Math.hypot(way.x - trackX[(laid - 1) % RING], way.z - trackZ[(laid - 1) % RING]) >= TRACK_EVERY)) {
      if (laid < 20 || Math.hypot(way.x - trackX[(laid - 20) % RING], way.z - trackZ[(laid - 20) % RING]) >= 15) {
        trackX[laid % RING] = way.x;
        trackZ[laid % RING] = way.z;
        laid++;
      }
    }

    // ---- The trouble: where the last real thing was broken, and whether that calls them out.
    if (trouble.total > total) {
      const last = trouble.latest[0];
      if (last && last.worth > 0) {
        scene.has = true;
        scene.x = last.x;
        scene.z = last.z;
      }
    }
    total = trouble.total;
    if (!rest && !staged && caughtFor < 0) {
      if (!out && scene.has && trouble.heat >= OUT_AT && outside(scene.x, scene.z) <= 0) {
        out = true;
        pinIn = 0;
        record('out');
      }
      if (out && scene.has) setMarks(scene.x, scene.z);
      if (out && ridersOut < RIDERS && trouble.heat >= RIDER_AT) {
        ridersOut = RIDERS;
        record('rider');
      }
    }

    // ---- How near anyone is, before they have moved.
    if (driven) {
      for (const who of all) {
        if (who.state === 'away' || who.state === 'hooked' || who.over) continue;
        const near = way.fromBody(who.x, who.z);
        if (near < stats.nearest) {
          stats.nearest = near;
          stats.nearestWas = `${who.rider ? 'rider' : 'watchman'} ${who.state}`;
        }
      }
    }

    // ---- Everyone moves; and then the last rule.
    for (const man of men) stepMan(man, dt);
    for (const rider of riders) stepRider(rider, dt);
    let shown = 0;
    let nearShown = false;
    let inAWall = false;
    let inAPost = false;
    for (const who of all) {
      if (who.state === 'away') continue;
      shown++;
      const carried = who.state === 'hooked' || who.state === 'quarter' || who.state === 'reach';
      if (!carried && driven) lastRule(who, dt);
      // (The rule may have hidden it.)
      if ((who.state as string) === 'away') continue;
      if (Math.hypot(who.x - way.x, who.z - way.z) < NEAR) nearShown = true;
      if (driven && !carried && !who.over) stats.nearestAfter = Math.min(stats.nearestAfter, way.fromBody(who.x, who.z));
      if (inWall(who.x, who.z, 0)) inAWall = true;
      else if (inPost(who.x, who.z, 0)) inAPost = true;
    }
    if (inAWall) stats.insideWalls++;
    if (inAPost) stats.insidePosts++;
    stats.mostShown = Math.max(stats.mostShown, shown);

    // ---- Who has hold of the car, what it costs, and whether that is caught.
    const before = hooks;
    hooks = 0;
    for (const who of all) if (who.state === 'hooked') hooks++;
    twoFor = hooks >= 2 ? twoFor + dt : 0;
    if (hooks >= CAUGHT_AT || twoFor >= TWO_FOR) catchIt();
    if (hooks >= 2 && before < 2 && !hintedTwo && caughtFor < 0) {
      hintedTwo = true;
      say('Two on! Slide or be stopped', 3);
    }
    drive.drag += (drive.easy ? HOOK_DRAG_STREET : HOOK_DRAG) * hooks * (handHeld ? SWUNG : 1);
    if (caughtFor >= 0) {
      caughtFor += dt;
      if (caughtFor < HOME_AT) drive.drag += CAUGHT_DRAG;
      if (!carded && caughtFor >= CARD_AT) {
        carded = true;
        showCard(`The watch has you.\nFine: ${yen(fine)}.`, 4.4);
      }
      if (!darkened && caughtFor >= DARK_AT) {
        darkened = true;
        dark.style.opacity = '1';
      }
      if (!rodeHome && caughtFor >= HOME_AT) {
        rodeHome = true;
        rideHome();
        record('caught', fine);
        dark.style.opacity = '0';
      }
      if (caughtFor >= BACK_AT) caughtFor = -1;
    }

    // ---- While they are out: the town stays indoors, the trouble does not cool under their eyes, and far enough away they give up.
    if (out && caughtFor < 0) {
      if ((pinIn -= dt) <= 0) {
        pinIn = 1;
        if (people.unrest < UNREST) people.trouble(way.x, way.z, UNREST - people.unrest);
      }
      if (nearShown) trouble.quiet = 0;
      if (!staged) {
        awayFor = outside(way.x, way.z) > 0 && !nearShown ? awayFor + dt : 0;
        if (awayFor >= GIVE_UP) {
          say('They have given up.', 2.5);
          trouble.heat = Math.min(trouble.heat, HEAT_AFTER);
          standDown();
          escapes++;
          record('escaped');
        } else if (trouble.heat < DOWN_UNDER && hooks === 0) {
          standDown();
          record('stood down');
        }
      }
    }

    // ---- The cards.
    for (const who of all) {
      const f = who.figure;
      f.shown = who.state !== 'away';
      if (!f.shown) continue;
      f.x = who.x;
      f.z = who.z;
      f.y = world.ground(who.x, who.z);
      f.heading = who.heading;
      f.pose = who.over ? (who.rider ? 'gallop' : 'leap') : who.pose;
      f.pace = who.over ? 0 : who.pace;
      f.lift = who.over ? OVER_HIGH : who.lift;
      f.rock = who.rock;
    }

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

    /** Once it has the car, the watch has the pedals: the car is held on the handbrake until it is home. And R, pressed while they are after him, is giving himself up. */
    pedals(asked: DriveInput): void {
      if (asked.reset && caughtFor < 0 && !noCatch && (out || hooks > 0)) gaveIn = true;
      handHeld = asked.handbrake > 0.2;
      swinging = handHeld && Math.abs(asked.steer) > 0.35;
      if (caughtFor < 0) return;
      asked.throttle = 0;
      asked.brake = 0;
      asked.handbrake = 1;
      asked.steer = 0;
    },
    step,
    leaveRoad,
    /** One who has hold of the car is turned by the eye, not by the car: a little toward the car for a man, so that his fork is on the car's side whichever way the street has bent, and a little away from it for a horse. */
    see(_dt: number, camera: THREE.PerspectiveCamera): void {
      eye = camera;
      camera.updateMatrixWorld();
      camera.getWorldDirection(spot);
      const looks = Math.atan2(-spot.x, -spot.z);
      for (const who of all) if (who.state === 'hooked') who.figure.heading = looks + (who.rider ? 0.25 : -0.25) * who.side;
    },
    list: () => all.map((who) => ({ kind: who.rider ? 'rider' : 'watchman', state: who.shifting ? `${who.state} (moving)` : who.state, x: +who.x.toFixed(2), z: +who.z.toFixed(2), speed: who.rider ? +(who as Rider).speed.toFixed(2) : 0, shown: who.figure.shown })),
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
        trouble.add(Math.max(0.01, heat - trouble.heat), x, z, 'test');
      },
      line(x: number, z: number, degrees: number): void {
        const heading = (degrees * Math.PI) / 180;
        staged = true;
        out = true;
        for (const man of men) {
          if (man.pair !== 0) continue;
          // (Left of the way the car is heading, and right of it; facing the car as it comes.)
          man.standX = man.viaX = man.startX = man.x = x - Math.cos(heading) * STAND_OUT * man.across;
          man.standZ = man.viaZ = man.startZ = man.z = z + Math.sin(heading) * STAND_OUT * man.across;
          man.face = man.heading = heading + Math.PI;
          man.marked = true;
          man.hop = false;
          man.state = 'set';
          man.t = 0;
          man.setFor = 1;
          man.unready = 0;
          man.ahead = NaN;
          man.nearFor = 0;
          man.shifting = false;
          man.moved = 9;
        }
      },
      hook(n: number, kind: 'watchman' | 'rider' = 'watchman'): void {
        let side: 1 | -1 = 1;
        for (const who of kind === 'rider' ? [...riders, ...men] : [...men, ...riders]) {
          if (n <= 0) break;
          if (who.state === 'hooked') continue;
          // (Put where he will hang, so that he is on the right side of the car to begin with.)
          let behind = 0;
          for (const other of men) if (!who.rider && other.state === 'hooked' && other.side === side) behind++;
          beside(who.rider ? BOW_AHEAD : -MAN_BACK - MAN_BEHIND * behind, side * (who.rider ? HORSE_OUT : MAN_OUT));
          who.x = atX;
          who.z = atZ;
          hookOn(who);
          side = side === 1 ? -1 : 1;
          n--;
        }
      },
      rider(metresBehind: number): void {
        const rider = riders[0];
        beside(-metresBehind, 0);
        rider.x = atX;
        rider.z = atZ;
        rider.heading = way.heading;
        rider.speed = Math.min(way.speed, riderCap(rider));
        rider.shifting = false;
        rider.over = false;
        rider.moved = 9;
        rider.reared = rider.letGo = 9;
        out = true;
        staged = staged || !scene.has;
        ridersOut = RIDERS;
        toTrail(rider);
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
        for (const man of men) {
          man.marked = false;
          man.wait = 0;
        }
        out = false;
        ridersOut = 0;
        twoFor = awayFor = 0;
        staged = false;
        scene.has = false;
        stretch = -1;
        hooks = 0;
        caughtFor = -1;
        gaveIn = false;
        caught = escapes = fines = 0;
        happened.length = 0;
        Object.assign(stats, NOBODY);
        dark.style.opacity = '0';
        card.style.display = 'none';
        words.style.display = 'none';
        saying = '';
        sayFor = cardFor = 0;
        hinted = hintedTwo = false;
        stale = sliding = false;
        sideFor = nowFor = 0;
        sinceSideways = Infinity;
        total = trouble.total;
      },
    },
  };
  return watch;
}
