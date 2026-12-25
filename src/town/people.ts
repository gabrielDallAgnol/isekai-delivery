import * as THREE from 'three';
import type { LabDrive } from '../car/labDrive';
import { Figures, type Figure } from './figures';
import { CAST, loadSheet, type Member, type Work } from './peopleSheet';
import type { TownPlan } from './plan';
import type { Front, GroundKind } from './walks';

/**
 * The people of the town: who they are, where they live, where they are going and what they do there, all thrown
 * from the town's own number, so it is the same town on every visit.
 *
 * They keep to the walkways (walks.ts) and cross the street where the two old roads cross and over the square. A
 * resident comes out of a door, goes to a shop front, the well, the notice board or a neighbour, stands there a
 * while, and goes home; a merchant keeps his shop front; a sweeper keeps her doorstep; porters and travellers come
 * in at one end of a road and go out at another, and a traveller may sit down at the tea house's bench on the way.
 *
 * NOBODY IS EVER HIT. A person in the car's way gets out of it, early enough to be seen doing it: a step aside for a
 * slow car, a leap for a fast one, then a turn to look and a shaken fist, then back to what they were doing. And
 * whatever the car does, at the end of every frame nobody is standing where the car is, or where it will be by the
 * next: whoever would be is moved out to its side at once, or indoors if there is nowhere to go.
 *
 * When there is trouble near them (`trouble`), they hurry to the nearest door and are no longer drawn; they come out
 * again when it has been quiet for a while. Enough trouble and the whole town goes in: the street emptying is how
 * the town says it has had enough.
 */

/** The car's body on the ground, from its middle: half its length and half its width. */
const CAR_LONG = 2.25;
const CAR_WIDE = 0.9;
/** How much room a person takes, as a circle. */
const ROOM = 0.28;
/** Below this the car is taken to be standing, and nobody leaps from it. Above the second it is fast: a leap, not a step. */
const CREEPING = 0.6;
const FAST = 7;
/** How long before the car would arrive a person starts to move: for a slow car, and for a fast one (which also gets a little more for each metre a second): at 16 m/s that is when the car is about twenty metres off. */
const WARN_SLOW = 2.0;
const WARN_FAST = 0.9;
/** How fast a step aside and a leap are, metres a second, and how high a leap goes. */
const STEP_SPEED = 2.6;
const LEAP_SPEED = 7;
const LEAP_HIGH = 0.5;
/** How much unrest sends the whole town indoors, and how little lets it out again. A person's own nerve scales both. */
const ENOUGH = 2;
const QUIET = 0.45;
/** How long the town's unrest takes to fall to about a third, seconds. */
const SETTLES = 22;

type Doing = 'away' | 'indoors' | 'walk' | 'dwell' | 'dodge' | 'look' | 'return';
type Errand = 'browse' | 'home' | 'sit' | 'talk' | 'sweep' | 'keep' | 'leave' | 'hide' | 'rest';

/** A place on the ground that people walk between. */
interface Node {
  x: number;
  z: number;
  /** Which walkway's line it is on, or -1 off them all. */
  line: number;
  links: number[];
}

/** Somewhere to go: the node it is reached from, where to stand there and which way to face, and for a door where indoors begins. */
interface Stop {
  kind: 'door' | 'shop' | 'well' | 'board' | 'seat' | 'talk' | 'gate';
  node: number;
  x: number;
  z: number;
  face: number;
  inside?: { x: number; z: number };
  front?: Front;
  /** How many are standing here or on their way here, and who is waiting here for someone to talk to. */
  here: number;
  waiting: Person | null;
}

interface Person {
  figure: Figure;
  member: Member;
  work: Work;
  x: number;
  z: number;
  heading: number;
  /** Its own pace, metres a second, and its own run of chance. */
  speed: number;
  roll: () => number;
  /** How readily it takes fright: under 1 sooner than most. */
  nerve: number;
  /** Its own door, if it lives here; those passing through have none. */
  home: number;
  doing: Doing;
  errand: Errand;
  goal: number;
  /** The nodes still to pass, and which is next. */
  route: Int16Array;
  hops: number;
  hop: number;
  /** After the last node: 0 walking to the place itself, 1 there. */
  arrived: boolean;
  /** Where the place itself is for this person (two at one shop front do not stand in one spot). */
  spotX: number;
  spotZ: number;
  timer: number;
  /** How many more errands before it goes home. */
  errands: number;
  hurried: boolean;
  hiding: boolean;
  /** A dodge: from where to where, how far through, how long, and whether it is a leap. */
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  through: number;
  lasts: number;
  leapt: boolean;
  /** Where it was and what it was doing, to go back to. */
  backX: number;
  backZ: number;
  was: Doing;
  wasHeading: number;
  /** A child by the hand follows this one, so far to its left. */
  leader: Person | null;
  beside: number;
  /** The one it is talking with. */
  partner: Person | null;
  /** The place it has taken a spot at, or -1. */
  claimed: number;
  /** Its number among the people. */
  id: number;
  stride: number;
}

export interface PeopleStats {
  /**
   * The nearest any person has been to the car's body when the car came to where it is by driving, before the
   * person had moved: metres, and never 0, which would be inside it. (A car put down somewhere, as a run file puts
   * it, has not driven there: nothing is measured for the half second after.)
   */
  nearest: number;
  /** The nearest at the end of a frame, once everyone has moved. */
  nearestAfter: number;
  steps: number;
  leaps: number;
  /** Who that was, and what it was doing. */
  nearestWas: string;
  /** Times the last rule had to move someone at once, and times someone was put indoors because there was nowhere else. */
  snatched: number;
  ducked: number;
  fled: number;
}

export interface People {
  /** Goes in the scene. */
  mesh: THREE.Mesh;
  /**
   * The cards themselves. Whoever draws someone the same way who is not a townsperson (the watch) adds a figure here
   * and moves it each frame: `const guard = people.figures.add('guard')`, then set guard.x, .z, .y, .heading, .pose,
   * .pace and .shown. Its kind has to be in the list of kinds the people were made with (`extra`).
   */
  figures: Figures;
  /** Once a frame, after the car has moved. */
  update(dt: number, car: LabDrive | null, eye: THREE.Camera): void;
  /**
   * There is trouble at this place, this bad: about 0.2 for a pot knocked over, 0.5 for a cart or a fence, 1 for a
   * shop front. Those near it hurry indoors; it adds up, fades with time, and enough of it empties the town.
   */
  trouble(x: number, z: number, bad: number): void;
  /** Is this place on the ground road, walkway, or neither? */
  where(x: number, z: number): GroundKind;
  /** How many people are out of doors now, how many there are, and how uneasy the town is (2 empties it). */
  readonly out: number;
  readonly count: number;
  readonly unrest: number;
  stats: PeopleStats;
  /** For looking at them: where each one is and what it is doing. */
  list(): Array<{ kind: string; x: number; z: number; doing: string; errand: string }>;
}

export interface PeopleOptions {
  /** Where the page's files are (import.meta.env.BASE_URL), for the drawn sheets. */
  base: string;
  /** The town's own number. */
  seed: number;
  /** A phone: fewer people, a smaller picture. */
  light: boolean;
  count?: number;
  /** Kinds that are not townspeople, to be drawn in the same mesh: the watch. Their figures are added by their owner. */
  extra?: Member[];
  /** Draw the stand-ins whatever is in the folder. */
  standIns?: boolean;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How many of each kind there are in a town of fifty-four, and how fast each walks. */
const TOWNSFOLK: Array<{ name: string; many: number; speed: number }> = [
  { name: 'townswoman', many: 10, speed: 1.1 },
  { name: 'farmer', many: 8, speed: 1.25 },
  { name: 'merchant', many: 6, speed: 1.05 },
  { name: 'sweeper', many: 5, speed: 0.9 },
  { name: 'elder', many: 4, speed: 0.66 },
  { name: 'child', many: 7, speed: 1.9 },
  { name: 'traveller', many: 7, speed: 1.3 },
  { name: 'porter', many: 7, speed: 1.5 },
];

/** Make the town's people. Null if the place has no walkways to put them on. */
export async function makePeople(plan: TownPlan, options: PeopleOptions): Promise<People | null> {
  const walks = plan.walks;
  if (!walks) return null;
  const members = [...CAST, ...(options.extra ?? [])];
  const sheet = await loadSheet(options.base, members, options.light, options.standIns);
  const count = options.count ?? (options.light ? 30 : 54);
  const figures = new Figures(sheet, count + 72);
  const roll = seeded(options.seed * 7919 + 31);
  const land = plan.land;
  const groundAt = (x: number, z: number) => land.height(x, z) + walks.rise(x, z);

  // ---- The walls of every house, for knowing where nobody can stand.
  const walls = plan.footprints
    .filter((f) => f.front)
    .map((f) => {
      const sin = Math.sin(f.angle);
      const cos = Math.cos(f.angle);
      return { x: f.x - sin * f.front!.forward, z: f.z - cos * f.front!.forward, sin, cos, halfW: f.front!.w / 2 + 0.12, halfD: f.front!.d / 2 + 0.12 };
    });
  const walled = (x: number, z: number): boolean => {
    for (const w of walls) {
      const dx = x - w.x;
      const dz = z - w.z;
      if (Math.abs(dx) + Math.abs(dz) > w.halfW + w.halfD + 1) continue;
      if (Math.abs(dx * w.cos - dz * w.sin) < w.halfW && Math.abs(dx * w.sin + dz * w.cos) < w.halfD) return true;
    }
    return false;
  };
  /** Can a person walk straight from one place to another: through no house, and round nothing that stands in the way? */
  const clear = (ax: number, az: number, bx: number, bz: number): boolean => {
    const long = Math.hypot(bx - ax, bz - az);
    if (long < 1e-3) return !walled(ax, az);
    for (let t = 0; t <= long; t += 0.4) if (walled(ax + ((bx - ax) * t) / long, az + ((bz - az) * t) / long)) return false;
    for (const post of plan.posts) {
      const along = Math.min(1, Math.max(0, ((post.x - ax) * (bx - ax) + (post.z - az) * (bz - az)) / (long * long || 1)));
      if (Math.hypot(ax + (bx - ax) * along - post.x, az + (bz - az) * along - post.z) < post.radius + 0.4) return false;
    }
    return true;
  };

  // ---- Where people walk: a line along each walkway, a little way in from the channel, and the places on it.
  const nodes: Node[] = [];
  const stops: Stop[] = [];
  const node = (x: number, z: number, line = -1): number => nodes.push({ x, z, line, links: [] }) - 1;
  const link = (a: number, b: number) => {
    if (a === b || nodes[a].links.includes(b)) return;
    nodes[a].links.push(b);
    nodes[b].links.push(a);
  };
  const stop = (kind: Stop['kind'], at: number, x: number, z: number, face: number, more: Partial<Stop> = {}): number => stops.push({ kind, node: at, x, z, face, here: 0, waiting: null, ...more }) - 1;
  /** The way to face to look from one place at another. */
  const toward = (fromX: number, fromZ: number, toX: number, toZ: number) => Math.atan2(-(toX - fromX), -(toZ - fromZ));
  const lines = walks.sides.map((side) => ({ side, lane: side.inner + 0.36, on: [] as Array<{ t: number; node: number }> }));
  const placeOn = (line: number, t: number): number => {
    const { side, lane, on } = lines[line];
    const known = on.find((n) => Math.abs(n.t - t) < 0.5);
    if (known) return known.node;
    const p = side.at + side.side * lane;
    const made = side.along === 'z' ? node(p, t, line) : node(t, p, line);
    on.push({ t, node: made });
    return made;
  };
  const square = walks.square;
  lines.forEach(({ side, lane }, i) => {
    // The two ends, where those who are passing through come in and go out.
    for (const t of [side.from + 1.5, side.to - 1.5]) {
      const at = placeOn(i, t);
      stop('gate', at, nodes[at].x, nodes[at].z, 0);
    }
    // Where it meets a line of the other street: a corner to turn at, which both lines share.
    lines.forEach((other, j) => {
      if (j <= i || other.side.along === side.along) return;
      const mine = other.side.at + other.side.side * other.lane;
      const theirs = side.at + side.side * lane;
      if (mine < side.from || mine > side.to || theirs < other.side.from || theirs > other.side.to) return;
      const at = placeOn(i, mine);
      other.on.push({ t: theirs, node: at });
    });
    // Along the square, a place every few strides to step off into it.
    const [p, lo, hi] = side.along === 'z' ? [side.at + side.side * lane, square.z0, square.z1] : [side.at + side.side * lane, square.x0, square.x1];
    const [pLo, pHi] = side.along === 'z' ? [square.x0, square.x1] : [square.z0, square.z1];
    if (Math.min(Math.abs(p - pLo), Math.abs(p - pHi)) < 4) for (let t = lo + 3; t < hi - 2; t += 7) placeOn(i, t);
  });
  // Every house on a walkway: the place before its door, and its door.
  for (const front of walks.fronts) {
    const door = front.door ?? { x: front.x, z: front.z };
    const inside = { x: door.x + front.out.x * 0.3, z: door.z + front.out.z * 0.3 };
    const trades = ['shop', 'inn', 'tea house', "merchant's house"].includes(front.print.name);
    let at: number;
    let standX: number;
    let standZ: number;
    if (front.side >= 0) {
      const { side, lane } = lines[front.side];
      at = placeOn(front.side, side.along === 'z' ? door.z : door.x);
      // (A browser stands off the line, toward the house, and never nearer its wall than a step.)
      const off = Math.min(front.wall - 0.4, lane + 0.5) - lane;
      standX = nodes[at].x + (side.along === 'z' ? side.side * off : 0);
      standZ = nodes[at].z + (side.along === 'z' ? 0 : side.side * off);
    } else {
      // A house on the square is reached over its terrace.
      at = node(door.x + front.out.x * 3.0, door.z + front.out.z * 3.0);
      standX = door.x + front.out.x * 2.0;
      standZ = door.z + front.out.z * 2.0;
    }
    stop(trades ? 'shop' : 'door', at, standX, standZ, toward(standX, standZ, door.x, door.z), { inside, front });
  }
  // The square's own places: the well, the notice board, the tea house's bench.
  const spots = plan.spots ?? {};
  const loose: number[] = [];
  const turned = (spot: { x: number; z: number; turn: number }, x: number, z: number) => ({ x: spot.x + x * Math.cos(spot.turn) + z * Math.sin(spot.turn), z: spot.z - x * Math.sin(spot.turn) + z * Math.cos(spot.turn) });
  if (spots.well) {
    for (const angle of [2.2, 3.5]) {
      const at = { x: spots.well.x + Math.cos(angle) * 2.3, z: spots.well.z - Math.sin(angle) * 2.3 };
      const n = node(at.x, at.z);
      loose.push(n);
      stop('well', n, at.x, at.z, toward(at.x, at.z, spots.well.x, spots.well.z));
    }
  }
  if (spots.board) {
    const at = turned(spots.board, 0, 1.6);
    const n = node(at.x, at.z);
    loose.push(n);
    stop('board', n, at.x, at.z, toward(at.x, at.z, spots.board.x, spots.board.z));
  }
  if (spots.seat) {
    // Two can sit on it, clear of the tray; they look the way the bench does.
    const before = turned(spots.seat, 0.5, 1.5);
    const n = node(before.x, before.z);
    loose.push(n);
    for (const x of [0.25, 0.75]) {
      const at = turned(spots.seat, x, 0.38);
      stop('seat', n, at.x, at.z, spots.seat.turn + Math.PI);
    }
  }
  for (const s of stops) if (s.front?.side === -1) loose.push(s.node);
  // Over the square people walk straight from one place to the next, wherever nothing stands between.
  const edge = nodes.map((n, i) => ({ n, i })).filter(({ n }) => n.line >= 0 && n.x > square.x0 - 3 && n.x < square.x1 + 3 && n.z > square.z0 - 3 && n.z < square.z1 + 3);
  for (const a of loose) {
    for (const b of loose) if (a < b && clear(nodes[a].x, nodes[a].z, nodes[b].x, nodes[b].z)) link(a, b);
    for (const { n, i } of edge) if (clear(nodes[a].x, nodes[a].z, n.x, n.z)) link(a, i);
  }
  // Along each line, each place to the next.
  for (const line of lines) {
    line.on.sort((a, b) => a.t - b.t);
    for (let i = 0; i + 1 < line.on.length; i++) link(line.on[i].node, line.on[i + 1].node);
  }
  // Places to stand and talk: before a few doors near the middle of the town, and by the well.
  const middle = lines.length ? { x: lines[0].side.along === 'z' ? lines[0].side.at : 0, z: lines[lines.length - 1].side.along === 'x' ? lines[lines.length - 1].side.at : 0 } : { x: 0, z: 0 };
  const near = (s: Stop) => Math.hypot(s.x - middle.x, s.z - middle.z);
  const doors = stops.map((s, i) => ({ s, i })).filter(({ s }) => (s.kind === 'door' || s.kind === 'shop') && s.front);
  const talkAt: number[] = [];
  for (const { s } of doors.filter((d) => d.s.front!.side >= 0).sort((a, b) => near(a.s) - near(b.s)).filter((_, i) => i % 5 === 2).slice(0, 7)) {
    const { side } = lines[s.front!.side];
    // (A few strides along from the door, so the doorway is left clear.)
    const along = 1.6;
    const x = nodes[s.node].x + (side.along === 'z' ? side.side * 0.42 : along);
    const z = nodes[s.node].z + (side.along === 'z' ? along : side.side * 0.42);
    if (walks.rise(x, z) > 0 && !walled(x, z)) talkAt.push(stop('talk', s.node, x, z, 0));
  }
  if (spots.well && loose.length) {
    const at = { x: spots.well.x - 3.4, z: spots.well.z + 2.6 };
    if (clear(at.x, at.z, nodes[loose[0]].x, nodes[loose[0]].z)) talkAt.push(stop('talk', loose[0], at.x, at.z, 0));
  }
  const gates = stops.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === 'gate');
  const seats = stops.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === 'seat');

  // ---- The way from one place to another, by the shortest of the lines.
  const far = new Float32Array(nodes.length);
  const from = new Int16Array(nodes.length);
  const done = new Uint8Array(nodes.length);
  const routeTo = (p: Person, start: number, end: number): boolean => {
    far.fill(Infinity);
    done.fill(0);
    far[start] = 0;
    from[start] = -1;
    for (;;) {
      let at = -1;
      for (let i = 0; i < nodes.length; i++) if (!done[i] && far[i] < Infinity && (at < 0 || far[i] < far[at])) at = i;
      if (at < 0) return false;
      if (at === end) break;
      done[at] = 1;
      for (const next of nodes[at].links) {
        const by = far[at] + Math.hypot(nodes[next].x - nodes[at].x, nodes[next].z - nodes[at].z);
        if (by < far[next]) {
          far[next] = by;
          from[next] = at;
        }
      }
    }
    let n = 0;
    for (let at = end; at >= 0; at = from[at]) n++;
    if (n > p.route.length) return false;
    p.hops = n;
    for (let at = end, i = n - 1; at >= 0; at = from[at], i--) p.route[i] = at;
    p.hop = 0;
    return true;
  };
  const nearestNode = (x: number, z: number): number => {
    let best = 0;
    for (let i = 1; i < nodes.length; i++) if (Math.hypot(nodes[i].x - x, nodes[i].z - z) < Math.hypot(nodes[best].x - x, nodes[best].z - z)) best = i;
    return best;
  };

  // ---- Who there is.
  const people: Person[] = [];
  const homes = doors.filter(({ s }) => s.kind === 'door');
  const shops = doors.filter(({ s }) => s.kind === 'shop');
  /** One of a list, the ones nearer the middle of the town for choice. */
  const pick = <T extends { s: Stop }>(list: T[], dice: () => number, from?: { x: number; z: number }): T => {
    let total = 0;
    const weights = list.map(({ s }) => (total += from ? 1 / (1 + (Math.hypot(s.x - from.x, s.z - from.z) / 12) ** 2) : 1 / (1 + near(s) / 45)));
    const at = dice() * total;
    return list[Math.max(0, weights.findIndex((w) => w >= at))];
  };
  const person = (name: string, speed: number): Person => {
    const dice = seeded(options.seed * 104729 + people.length * 7907 + 11);
    const who = members.findIndex((m) => m.name === name);
    const figure = figures.add(who);
    const p: Person = { figure, member: members[who], work: members[who].work, x: 0, z: 0, heading: 0, speed: speed * (0.9 + dice() * 0.2), roll: dice, nerve: 0.6 + dice() * 0.8, home: -1, doing: 'away', errand: 'leave', goal: -1, route: new Int16Array(96), hops: 0, hop: 0, arrived: false, spotX: 0, spotZ: 0, timer: dice() * 14, errands: 0, hurried: false, hiding: false, fromX: 0, fromZ: 0, toX: 0, toZ: 0, through: 0, lasts: 1, leapt: false, backX: 0, backZ: 0, was: 'walk', wasHeading: 0, leader: null, beside: 0, partner: null, claimed: -1, id: people.length, stride: dice() * 2 };
    people.push(p);
    return p;
  };
  if (homes.length && shops.length && gates.length) {
    const share = count / 54;
    let left = count;
    TOWNSFOLK.forEach((kind, k) => {
      const many = k === TOWNSFOLK.length - 1 ? left : Math.min(left, Math.max(1, Math.round(kind.many * share)));
      left -= many;
      for (let i = 0; i < many; i++) {
        const p = person(kind.name, kind.speed);
        if (kind.name === 'traveller' || kind.name === 'porter') continue;
        p.home = kind.name === 'merchant' ? pick(shops, roll).i : pick(homes, roll).i;
        p.doing = 'indoors';
        const home = stops[p.home];
        p.x = home.inside!.x;
        p.z = home.inside!.z;
      }
    });
    // Some of the children go by the hand of a woman of the town: where she goes, they go.
    const women = people.filter((p) => p.member.name === 'townswoman');
    people.filter((p) => p.member.name === 'child').forEach((child, i) => {
      if (i % 3 !== 0 || !women[i / 3]) return;
      child.leader = women[i / 3];
      child.beside = 0.44;
    });
  }

  // ---- What each does next.
  /** Give up the spot a person has taken at a place, if it has one. */
  const release = (p: Person): void => {
    if (p.claimed < 0) return;
    const s = stops[p.claimed];
    s.here = Math.max(0, s.here - 1);
    if (s.waiting === p) s.waiting = null;
    p.claimed = -1;
  };
  const setOut = (p: Person, goal: number, errand: Errand, hurried = false): boolean => {
    const s = stops[goal];
    if (!routeTo(p, nearestNode(p.x, p.z), s.node)) return false;
    release(p);
    p.goal = goal;
    p.errand = errand;
    p.doing = 'walk';
    p.arrived = false;
    p.hurried = hurried;
    p.spotX = s.x;
    p.spotZ = s.z;
    if (errand === 'home' || errand === 'hide') {
      p.spotX = s.inside?.x ?? s.x;
      p.spotZ = s.inside?.z ?? s.z;
    } else if (errand !== 'leave') {
      // Whoever comes to a place others are standing at stands beside them, not in them: a stride along the walkway.
      const slot = [0, 0.95, -0.95, 1.9][s.here % 4];
      const line = nodes[s.node].line >= 0 ? lines[nodes[s.node].line].side : null;
      p.spotX += line ? (line.along === 'x' ? slot : 0) : slot * 0.7;
      p.spotZ += line ? (line.along === 'z' ? slot : 0) : slot * 0.7;
      s.here++;
      p.claimed = goal;
    }
    return true;
  };
  const think = (p: Person): void => {
    const name = p.member.name;
    const dice = p.roll;
    p.partner = null;
    if (name === 'traveller' || name === 'porter') {
      // Passing through: in at one end, perhaps one call on the way, out at another.
      if (p.errands <= 0) {
        if (!setOut(p, gates[Math.floor(dice() * gates.length)].i, 'leave')) p.timer = 5;
        return;
      }
      p.errands--;
      if (name === 'traveller' && seats.length && dice() < 0.6) {
        const free = seats.find(({ s }) => s.here === 0);
        if (free && setOut(p, free.i, 'sit')) return;
      }
      if (setOut(p, pick(shops, dice, p).i, name === 'porter' ? 'rest' : 'browse')) return;
      p.timer = 3;
      return;
    }
    if (p.errands <= 0 && p.home >= 0) {
      if (setOut(p, p.home, name === 'merchant' ? 'keep' : name === 'sweeper' ? 'sweep' : 'home')) return;
    }
    p.errands--;
    const chance = dice();
    // Someone is waiting to talk, not far off: go and talk.
    const wanted = talkAt.find((i) => stops[i].waiting && stops[i].waiting !== p && stops[i].here < 2 && Math.hypot(stops[i].x - p.x, stops[i].z - p.z) < 60);
    if (wanted !== undefined && chance < 0.65 && name !== 'sweeper' && setOut(p, wanted, 'talk')) return;
    if (name === 'elder' && seats.length && chance < 0.5) {
      const free = seats.find(({ s }) => s.here === 0);
      if (free && setOut(p, free.i, 'sit')) return;
    }
    if (chance < 0.2 && talkAt.length && name !== 'sweeper') {
      const free = talkAt.filter((i) => !stops[i].waiting && stops[i].here === 0);
      if (free.length && setOut(p, free[Math.floor(dice() * free.length)], 'talk')) return;
    }
    const others = stops.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === 'well' || s.kind === 'board');
    if (chance < 0.42 && others.length && setOut(p, pick(others, dice, p).i, 'browse')) return;
    if (setOut(p, pick(chance < 0.9 ? shops : homes, dice, p).i, 'browse')) return;
    p.timer = 2;
  };
  /** A person has come to where it was going. */
  const arrive = (p: Person): void => {
    const s = stops[p.goal];
    const dice = p.roll;
    p.arrived = true;
    p.hurried = false;
    // (A merchant at his own shop front looks at the street, not at his shop.)
    p.heading = p.errand === 'keep' ? s.face + Math.PI : s.face;
    if (p.errand === 'home' || p.errand === 'hide' || p.errand === 'leave') {
      p.doing = p.errand === 'leave' ? 'away' : 'indoors';
      p.hiding = p.errand === 'hide';
      p.timer = p.errand === 'leave' ? 5 + dice() * 16 : p.errand === 'hide' ? 3 + dice() * 8 : 5 + dice() * 14;
      p.errands = p.errand === 'leave' ? 1 + Math.floor(dice() * 2) : 2 + Math.floor(dice() * 3);
      return;
    }
    p.doing = 'dwell';
    p.timer = p.errand === 'sit' ? 16 + dice() * 20 : p.errand === 'keep' ? 40 + dice() * 40 : p.errand === 'sweep' ? 35 + dice() * 35 : p.errand === 'talk' ? 55 : 8 + dice() * 12;
    if (p.errand === 'keep' || p.errand === 'sweep') p.errands = 1;
    if (p.errand === 'talk') {
      // The first to come waits; the second finds it waiting, and they turn to each other.
      const other = s.waiting;
      if (other && other !== p && other.doing === 'dwell') {
        s.waiting = null;
        p.partner = other;
        other.partner = p;
        p.timer = other.timer = 10 + dice() * 12;
        if (Math.hypot(p.x - other.x, p.z - other.z) < 0.7) {
          // (Two who were given the same spot: the one who came second stands a stride along from the first.)
          const line = nodes[s.node].line >= 0 ? lines[nodes[s.node].line].side : null;
          p.x += line && line.along === 'z' ? 0 : 0.95;
          p.z += line && line.along === 'z' ? 0.95 : 0;
        }
        p.heading = toward(p.x, p.z, other.x, other.z);
        other.heading = toward(other.x, other.z, p.x, p.z);
      } else s.waiting = p;
    }
  };
  /** A person leaves the place it has been standing at. */
  const leave = (p: Person): void => {
    release(p);
    if (p.partner) {
      // (The one left behind goes on its way too.)
      const other = p.partner;
      p.partner = null;
      other.partner = null;
      if (other.doing === 'dwell') other.timer = Math.min(other.timer, 0.6);
    }
  };
  /** The nearest door, to hurry in at. */
  const flee = (p: Person): void => {
    let best = -1;
    for (const { s, i } of doors) if (best < 0 || Math.hypot(s.x - p.x, s.z - p.z) < Math.hypot(stops[best].x - p.x, stops[best].z - p.z)) best = i;
    leave(p);
    if (best >= 0 && setOut(p, best, 'hide', true)) stats.fled++;
  };

  // ---- Trouble.
  const troubles = Array.from({ length: 12 }, () => ({ x: 0, z: 0, bad: 0, age: 1e9 }));
  let unrest = 0;
  const stats: PeopleStats = { nearest: Infinity, nearestAfter: Infinity, nearestWas: '', steps: 0, leaps: 0, snatched: 0, ducked: 0, fled: 0 };
  const afraid = (p: Person): boolean => {
    if (unrest > ENOUGH * p.nerve) return true;
    for (const t of troubles) if (t.age < 6 && Math.hypot(t.x - p.x, t.z - p.z) < 10 + 22 * Math.min(1.5, t.bad)) return true;
    return false;
  };
  const calm = (p: Person): boolean => {
    if (unrest > QUIET * p.nerve) return false;
    for (const t of troubles) if (t.age < 12 && Math.hypot(t.x - p.x, t.z - p.z) < 34) return false;
    return true;
  };

  // ---- The car, as the people see it.
  const car = { x: 0, z: 0, fx: 0, fz: 1, lx: 1, lz: 0, vx: 0, vz: 0, speed: 0, heading: 0, turning: 0, going: 0, bending: 0, putDown: 0, known: false };
  /** How far a place is from the car's body: nothing if it is inside it. */
  const fromBody = (x: number, z: number): number => {
    const ahead = (x - car.x) * car.fx + (z - car.z) * car.fz;
    const aside = (x - car.x) * car.lx + (z - car.z) * car.lz;
    return Math.hypot(Math.max(0, Math.abs(ahead) - CAR_LONG), Math.max(0, Math.abs(aside) - CAR_WIDE));
  };
  /**
   * Is a place in the car's way? The car is taken to go on as it is going: along the bend its path is making, its
   * body turning as it is turning. Its body is looked for at eight moments between now and the warning time, so a
   * car that is swerving, or sliding with its tail out, is seen coming where it will really be. If the place is in
   * the way, `way` says how soon the car would be there, which way is left of its path then, how far to that side
   * the place is, and how wide the car is across its path (a car going sideways takes more room than one going
   * straight).
   */
  const way = { soon: Infinity, lat: 0, wide: CAR_WIDE, nx: 0, nz: 0 };
  const inTheWay = (x: number, z: number, wary = true): boolean => {
    way.soon = Infinity;
    if (car.speed < CREEPING) return false;
    const warn = car.speed < FAST ? WARN_SLOW : WARN_FAST + 0.012 * car.speed;
    // (Nothing further off than the car could come in that time is asked about.)
    if (Math.hypot(x - car.x, z - car.z) > car.speed * warn + CAR_LONG + 4) return false;
    const going = Math.atan2(car.vz, car.vx);
    for (let k = 1; k <= 8; k++) {
      const t = (k / 8) * warn;
      // Where its middle will be, and which way it will be going.
      const then = going + car.bending * t;
      let cx = car.x + car.vx * t;
      let cz = car.z + car.vz * t;
      if (Math.abs(car.bending) > 0.02) {
        cx = car.x + (car.speed / car.bending) * (Math.sin(then) - Math.sin(going));
        cz = car.z + (car.speed / car.bending) * (Math.cos(going) - Math.cos(then));
      }
      // Which way its nose and its left will point.
      const cos = Math.cos(car.turning * t);
      const sin = Math.sin(car.turning * t);
      const fx = car.fx * cos + car.lx * sin;
      const fz = car.fz * cos + car.lz * sin;
      const ahead = (x - cx) * fx + (z - cz) * fz;
      const aside = (x - cx) * (car.lx * cos - car.fx * sin) + (z - cz) * (car.lz * cos - car.fz * sin);
      // (A little wider the further ahead, since the driver may yet turn. One who has already got out of the way
      // is not asked to get further out of it unless the car really is coming at where it now stands.)
      if (Math.abs(ahead) > CAR_LONG + ROOM + 0.5 || Math.abs(aside) > CAR_WIDE + ROOM + (wary ? 0.8 + 0.03 * car.speed * t : 0.3)) continue;
      way.soon = Math.max(0, t - (CAR_LONG + ROOM + 0.5 - Math.abs(ahead)) / car.speed);
      // (Left of the way it is going.)
      way.nx = Math.sin(then);
      way.nz = -Math.cos(then);
      way.lat = (x - cx) * way.nx + (z - cz) * way.nz;
      const along = Math.abs(Math.cos(then) * fx + Math.sin(then) * fz);
      way.wide = CAR_WIDE * along + CAR_LONG * Math.sqrt(Math.max(0, 1 - along * along));
      return true;
    }
    return false;
  };
  /** Send a person out of the car's way. It is already known to be in it (`way` holds how). */
  const dodge = (p: Person): void => {
    const fast = car.speed >= FAST;
    const safe = way.wide + ROOM + 1.0;
    // To the side it is already on, unless a wall there leaves it too little room and the other side can be reached in time.
    const side = way.lat >= 0 ? 1 : -1;
    let best: { x: number; z: number; clear: number } | null = null;
    for (const s of [side, -side]) {
      // How far it can go that way before a wall.
      const need = safe - s * way.lat;
      let gone = 0;
      while (gone < need && !walled(p.x + way.nx * s * (gone + 0.25), p.z + way.nz * s * (gone + 0.25))) gone += 0.25;
      gone = Math.min(need, gone);
      const clearBy = s * way.lat + gone - way.wide - ROOM;
      // (The far side is only worth it if there is time to cross in front of the car.)
      const time = gone / (fast ? LEAP_SPEED : STEP_SPEED);
      const reachable = s === side || time < way.soon - 0.12;
      if (!reachable) continue;
      if (!best || clearBy > best.clear + 0.2) best = { x: p.x + way.nx * s * gone, z: p.z + way.nz * s * gone, clear: clearBy };
      if (clearBy >= 0.3 && s === side) break;
    }
    if (!best) return;
    if (p.doing !== 'dodge' && p.doing !== 'look' && p.doing !== 'return') {
      p.was = p.doing;
      p.wasHeading = p.heading;
      p.backX = p.x;
      p.backZ = p.z;
    }
    const long = Math.hypot(best.x - p.x, best.z - p.z);
    if (p.doing === 'dodge' && Math.hypot(best.x - p.toX, best.z - p.toZ) < 0.4) return;
    if (long < 0.05 && p.doing === 'dodge') return;
    // (Counted once, however many times the car turns after it.)
    if (p.doing !== 'dodge' && fast) stats.leaps++;
    else if (p.doing !== 'dodge') stats.steps++;
    p.doing = 'dodge';
    p.fromX = p.x;
    p.fromZ = p.z;
    p.toX = best.x;
    p.toZ = best.z;
    p.through = 0;
    p.leapt = fast;
    p.lasts = fast ? Math.min(0.6, Math.max(0.26, long / LEAP_SPEED)) : Math.min(1.2, Math.max(0.35, long / STEP_SPEED));
    if (long > 0.05) p.heading = toward(p.x, p.z, best.x, best.z);
  };
  /** Put a person indoors at once: there was nowhere else to go. It comes out again later, at the nearest door. */
  const duck = (p: Person): void => {
    leave(p);
    let best = -1;
    for (const { s, i } of doors) if (best < 0 || Math.hypot(s.x - p.x, s.z - p.z) < Math.hypot(stops[best].x - p.x, stops[best].z - p.z)) best = i;
    if (best >= 0 && stops[best].inside) {
      p.x = stops[best].inside!.x;
      p.z = stops[best].inside!.z;
    }
    p.doing = 'indoors';
    p.hiding = false;
    p.timer = 4 + p.roll() * 6;
    p.errands = 1;
    stats.ducked++;
  };
  /**
   * The last rule: nobody is where the car is, or where it will be by the next frame. Whoever would be is moved out
   * by the car's side at once; one with a wall at its back, who cannot be, is indoors.
   */
  const snatch = (p: Person, dt: number): void => {
    const look = Math.max(dt, 1 / 30) * 1.2;
    const vf = car.vx * car.fx + car.vz * car.fz;
    const vl = car.vx * car.lx + car.vz * car.lz;
    const ahead = (p.x - car.x) * car.fx + (p.z - car.z) * car.fz;
    const aside = (p.x - car.x) * car.lx + (p.z - car.z) * car.lz;
    const long = CAR_LONG + 0.15 + Math.max(0, Math.sign(ahead) * vf) * look;
    const wide = CAR_WIDE + 0.12 + Math.max(0, Math.sign(aside) * vl) * look;
    if (Math.abs(ahead) >= long || Math.abs(aside) >= wide) return;
    // Out by the side it is on; from dead ahead, by whichever side is open. Never across the car, and not to a side
    // the car is sliding toward, where it would only be pushed along: then there is nowhere to go but in.
    const near = aside >= 0 ? 1 : -1;
    for (const s of Math.abs(aside) < 0.3 ? [near, -near] : [near]) {
      if (s * vl > 2.5) continue;
      const off = s * (CAR_WIDE + ROOM + 0.1 + Math.max(0, s * vl) * look) - aside;
      const x = p.x + car.lx * off;
      const z = p.z + car.lz * off;
      if (walled(x, z)) continue;
      if (p.doing !== 'dodge' && p.doing !== 'look' && p.doing !== 'return') {
        p.was = p.doing;
        p.wasHeading = p.heading;
        p.backX = p.x;
        p.backZ = p.z;
      }
      p.x = p.fromX = p.toX = x;
      p.z = p.fromZ = p.toZ = z;
      if (car.speed >= CREEPING) {
        p.doing = 'look';
        p.leapt = car.speed >= FAST;
        p.timer = p.leapt ? 1.6 + p.roll() * 0.8 : 0.7;
      }
      stats.snatched++;
      return;
    }
    duck(p);
  };

  // ---- Each frame.
  const walkTo = (p: Person, x: number, z: number, speed: number, dt: number): boolean => {
    const dx = x - p.x;
    const dz = z - p.z;
    const far2 = Math.hypot(dx, dz);
    const step = speed * dt;
    if (far2 <= Math.max(step, 0.06)) {
      p.x = x;
      p.z = z;
      return true;
    }
    p.x += (dx / far2) * step;
    p.z += (dz / far2) * step;
    // (It turns to the way it is going over a moment, not at once.)
    let turn = toward(0, 0, dx, dz) - p.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    p.heading += turn * Math.min(1, dt * 9);
    p.stride += (speed / (0.62 * p.figure.size)) * dt;
    return false;
  };
  const advance = (p: Person, dt: number, driven: boolean): void => {
    const f = p.figure;
    if (p.leader) return;
    if (p.doing === 'away' || p.doing === 'indoors') {
      f.shown = false;
      p.timer -= dt;
      // (Nobody comes out of a door, or into the town, while there is trouble about.)
      if (p.timer > 0 || !calm(p)) return;
      // (Nor does anyone step out of a door into the side of a passing car.)
      if (driven && p.doing === 'indoors' && car.speed > CREEPING && (fromBody(p.x, p.z) < 5 || inTheWay(p.x, p.z))) return;
      p.hiding = false;
      if (p.doing === 'away') {
        // In at one end of a road.
        const gate = stops[gates[Math.floor(p.roll() * gates.length)].i];
        p.x = gate.x;
        p.z = gate.z;
        p.errands = 1 + Math.floor(p.roll() * 2);
      }
      think(p);
      return;
    }
    f.shown = true;
    // The car first: out of its way before anything else.
    const moved = p.doing === 'dodge' || p.doing === 'look' || p.doing === 'return';
    if (driven && p.doing !== 'dodge' && inTheWay(p.x, p.z, !moved)) dodge(p);
    else if (driven && p.doing === 'dodge' && inTheWay(p.toX, p.toZ, false)) {
      // The car has turned after it: where it was leaping to is in the way too. On again, from where it is now.
      if (inTheWay(p.x, p.z)) dodge(p);
    }
    if (p.doing === 'dodge') {
      p.through = Math.min(1, p.through + dt / p.lasts);
      const eased = 1 - (1 - p.through) * (1 - p.through);
      p.x = p.fromX + (p.toX - p.fromX) * eased;
      p.z = p.fromZ + (p.toZ - p.fromZ) * eased;
      f.pose = p.leapt ? 'leap' : 'walk';
      f.pace = 5;
      f.lift = p.leapt ? LEAP_HIGH * 4 * p.through * (1 - p.through) : 0;
      f.rock = 0;
      if (p.through >= 1) {
        p.doing = 'look';
        p.timer = p.leapt ? 1.7 + p.roll() * 0.9 : 1.2 + p.roll() * 0.5;
      }
      return;
    }
    f.lift = 0;
    f.rock = 0;
    if (p.doing === 'look') {
      // A turn to look at the car and a shaken fist: at once from one who had to leap, after a moment's stare
      // from one who only stepped aside.
      if (car.known) p.heading = toward(p.x, p.z, car.x, car.z);
      p.timer -= dt;
      const shaking = p.leapt || p.timer < 0.7;
      f.pose = shaking ? 'fist' : 'stand';
      f.rock = shaking ? Math.sin(clock * 17 + p.id) * (p.leapt ? 0.075 : 0.05) : 0;
      // (It does not start back while the car is still coming, or still beside it.)
      if (p.timer <= 0 && car.known && car.speed > CREEPING && (fromBody(p.x, p.z) < 2.5 || inTheWay(p.backX, p.backZ))) p.timer = 0.25;
      if (p.timer <= 0) {
        if (afraid(p)) flee(p);
        else p.doing = 'return';
      }
      return;
    }
    if (p.doing === 'return') {
      // (Not while the car is standing where it was: it waits, and looks at it.)
      if (car.known && fromBody(p.backX, p.backZ) < 1) {
        f.pose = 'stand';
        p.heading = toward(p.x, p.z, car.x, car.z);
        return;
      }
      f.pose = 'walk';
      f.pace = p.speed / 0.62;
      if (walkTo(p, p.backX, p.backZ, p.speed, dt)) {
        p.doing = p.was === 'dwell' ? 'dwell' : 'walk';
        if (p.doing === 'dwell') p.heading = p.wasHeading;
      }
      return;
    }
    if (afraid(p) && p.errand !== 'hide') {
      flee(p);
      return;
    }
    if (p.doing === 'walk') {
      const speed = p.speed * (p.hurried ? 2.3 : 1);
      f.pose = 'walk';
      f.pace = (speed / 0.62) * (p.hurried ? 0.8 : 1);
      if (p.hop < p.hops) {
        const to = nodes[p.route[p.hop]];
        let x = to.x;
        let z = to.z;
        const before = p.hop > 0 ? nodes[p.route[p.hop - 1]] : null;
        if (before && before.line >= 0 && before.line === to.line) {
          // Along a walkway people keep to the left of the way they are going, so two who meet can pass.
          const long = Math.hypot(to.x - before.x, to.z - before.z) || 1;
          x += ((to.z - before.z) / long) * 0.15;
          z -= ((to.x - before.x) / long) * 0.15;
        }
        if (walkTo(p, x, z, speed, dt)) p.hop++;
      } else if (walkTo(p, p.spotX, p.spotZ, speed, dt)) arrive(p);
      return;
    }
    // Standing at a place, doing what is done there.
    p.timer -= dt;
    const s = stops[p.goal];
    if (p.errand === 'sit') f.pose = p.work === 'sit' ? 'work' : 'stand';
    else if (p.errand === 'sweep') {
      // Sweeping: the broom goes, and she shuffles along the front of her house and back.
      f.pose = Math.sin(p.timer * 2.4) > -0.3 ? 'work' : 'stand';
      const line = nodes[s.node].line >= 0 ? lines[nodes[s.node].line].side : null;
      const drift = Math.sin(p.timer * 0.35 + p.nerve * 9) * 1.3;
      if (line) {
        p.x = p.spotX + (line.along === 'x' ? drift : 0);
        p.z = p.spotZ + (line.along === 'z' ? drift : 0);
        p.heading = toward(0, 0, line.along === 'x' ? Math.cos(p.timer * 0.35 + p.nerve * 9) : -line.side * 0.4, line.along === 'z' ? Math.cos(p.timer * 0.35 + p.nerve * 9) : -line.side * 0.4);
      }
    } else if (p.errand === 'talk') {
      if (p.partner) {
        // Turn about: one speaks with a hand raised while the other listens.
        const mine = Math.sin(p.timer * 1.3) > 0 === p.id < p.partner.id;
        f.pose = mine && (p.work === 'talk' || p.work === 'wave' || p.work === 'bow') ? 'work' : 'stand';
      } else f.pose = 'stand';
    } else if (p.errand === 'keep') f.pose = p.work === 'bow' && Math.sin(p.timer * 0.9 + p.nerve * 5) > 0.72 ? 'work' : 'stand';
    else if (p.errand === 'rest') f.pose = 'work';
    else f.pose = (p.work === 'talk' || p.work === 'wave') && Math.sin(p.timer * 1.1 + p.nerve * 7) > 0.55 ? 'work' : 'stand';
    if (p.timer <= 0) {
      leave(p);
      think(p);
    }
  };
  /** A child by the hand: beside the one who leads it, doing as it does. */
  const follow = (p: Person): void => {
    const lead = p.leader!;
    const f = p.figure;
    f.shown = lead.figure.shown;
    p.doing = lead.doing;
    p.heading = lead.heading;
    // On the leader's left, which is the side away from the street, since people keep left. With the car near, on
    // whichever side of the leader is further from it.
    const lx = -Math.cos(lead.heading) * p.beside;
    const lz = Math.sin(lead.heading) * p.beside;
    const side = car.known && Math.hypot(lead.x - car.x, lead.z - car.z) < 8 && fromBody(lead.x - lx, lead.z - lz) > fromBody(lead.x + lx, lead.z + lz) ? -1 : 1;
    p.x = lead.x + lx * side;
    p.z = lead.z + lz * side;
    f.pose = lead.figure.pose === 'work' || lead.figure.pose === 'fist' ? 'stand' : lead.figure.pose;
    f.pace = lead.figure.pace * 1.4;
    f.lift = lead.figure.lift * 0.8;
    f.rock = 0;
  };

  let clock = 0;
  const step = (dt: number, drive: LabDrive | null): void => {
    clock += dt;
    unrest *= Math.exp(-dt / SETTLES);
    for (const t of troubles) t.age += dt;
    const driven = drive !== null && dt > 0;
    if (drive) {
      // How the car is moving over the ground, from where it was a frame ago (nothing, if it has just been put here).
      const vx = car.known && dt > 0 ? (drive.x - car.x) / dt : 0;
      const vz = car.known && dt > 0 ? (drive.z - car.z) / dt : 0;
      const jumped = Math.hypot(vx, vz) > 60;
      // (A car that has just been put somewhere has not driven there: for a moment nothing is measured against it.)
      car.putDown = jumped || !car.known ? 0.5 : Math.max(0, car.putDown - dt);
      car.vx = jumped ? 0 : vx;
      car.vz = jumped ? 0 : vz;
      car.speed = Math.hypot(car.vx, car.vz);
      // How fast it is turning, eased over a few frames: a key's steering is all or nothing.
      const turned = Math.atan2(Math.sin(drive.heading - car.heading), Math.cos(drive.heading - car.heading));
      car.turning = jumped || !car.known || dt <= 0 ? 0 : car.turning + (turned / dt - car.turning) * Math.min(1, dt * 10);
      car.heading = drive.heading;
      // And how its path is bending, which in a slide is not the same thing.
      const going = car.speed > 2 ? Math.atan2(car.vz, car.vx) : car.going;
      const bent = Math.atan2(Math.sin(going - car.going), Math.cos(going - car.going));
      car.bending = jumped || !car.known || dt <= 0 || car.speed <= 2 ? 0 : car.bending + (Math.max(-3, Math.min(3, bent / dt)) - car.bending) * Math.min(1, dt * 10);
      car.going = going;
      car.x = drive.x;
      car.z = drive.z;
      car.fx = -Math.sin(drive.heading);
      car.fz = -Math.cos(drive.heading);
      car.lx = -Math.cos(drive.heading);
      car.lz = Math.sin(drive.heading);
      car.known = true;
      // Where the car has come to, against where everyone was standing. (Not when the car has just been put
      // somewhere from somewhere else: that is not driving, and whoever it lands on is moved by the last rule below.)
      for (const p of people) {
        if (!p.figure.shown || car.putDown > 0) continue;
        const gap = fromBody(p.x, p.z);
        if (gap >= stats.nearest) continue;
        stats.nearest = gap;
        stats.nearestWas = `a ${p.member.name}${p.leader ? ' by the hand' : ''}, ${p.doing} (${p.errand}), the car at ${car.speed.toFixed(1)} m/s`;
      }
    }
    for (const p of people) advance(p, dt, driven);
    for (const p of people) if (p.leader) follow(p);
    for (const p of people) {
      const f = p.figure;
      if (!f.shown) continue;
      // (A child by the hand goes where its leader goes; if that is where the car is, it is behind her for a moment.)
      if (drive && p.leader) f.shown = fromBody(p.x, p.z) > 0.15;
      else if (drive) snatch(p, dt);
      if (!f.shown) continue;
      if (drive && p.doing !== 'indoors' && car.putDown <= 0) stats.nearestAfter = Math.min(stats.nearestAfter, fromBody(p.x, p.z));
      if (p.doing === 'indoors') f.shown = false;
      f.x = p.x;
      f.z = p.z;
      f.y = groundAt(p.x, p.z);
      f.heading = p.heading;
      // (A walk is two drawings; a little rise and fall between them keeps it from being two stamps.)
      if (f.pose === 'walk' && p.doing !== 'dodge') f.lift = Math.abs(Math.sin(p.stride * Math.PI)) * 0.03;
    }
  };
  // The town has been going on for a while before anyone drives into it.
  for (let i = 0; i < 360; i++) step(0.25, null);

  return {
    mesh: figures.mesh,
    figures,
    update(dt, drive, eye) {
      if (dt > 0) step(Math.min(dt, 0.05), drive);
      figures.update(dt, eye);
    },
    trouble(x, z, bad) {
      let oldest = troubles[0];
      for (const t of troubles) if (t.age > oldest.age) oldest = t;
      Object.assign(oldest, { x, z, bad, age: 0 });
      unrest += bad;
    },
    where(x, z) {
      const kind = walks.kind(x, z);
      if (kind !== 'none') return kind;
      // (Beyond the town's own streets: the road down from the pass, and any other the plan has.)
      for (const road of plan.roads) for (const point of road.points) if (Math.hypot(point.x - x, point.z - z) < road.width / 2) return 'road';
      return 'none';
    },
    get out() {
      return people.reduce((n, p) => n + (p.figure.shown ? 1 : 0), 0);
    },
    get count() {
      return people.length;
    },
    get unrest() {
      return unrest;
    },
    stats,
    list: () => people.map((p) => ({ kind: p.member.name, x: +p.x.toFixed(2), z: +p.z.toFixed(2), doing: p.doing, errand: p.errand })),
  };
}
