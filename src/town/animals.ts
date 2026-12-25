import * as THREE from 'three';
import type { Part, World } from '../world/world';
import { ANIMAL_KINDS, GROWN } from './animalKinds';
import { CAR_LONG, CAR_WIDE, CREEPING } from './carWay';
import { Figures, type Figure } from './figures';
import { loadSheet } from './peopleSheet';

/**
 * The animals of the valley and the traffic on its roads: hens in the farmyards and at the foot of walls, a dog or
 * two at a door on the main street, and pack horses and ox carts going at a walk along the roads.
 *
 * Nothing here is ever hit. Everything asks the world's own way of seeing the car (carWay.ts) and is clear of it
 * before it comes: hens burst up and outward, a dog keeps to the walkway and never runs ahead of the car, and a
 * horse or a cart, which was at the road's edge already, pulls in to the verge and stands. After everything has
 * moved there is a last rule, as the people have: whatever is still where the car's body is, is put out by the side
 * it is on, or is gone in a puff of dust if a wall leaves it nowhere to go. Each use of that rule is counted.
 *
 * Where everything is comes from the place's own plan and its seed, so it is the same valley each visit. All of it
 * is one set of figures (figures.ts): two things to draw, and only those near the eye are shown.
 *
 * `&animals=0` in the address leaves them all out, for measuring what they cost.
 */

export interface AnimalStats {
  /** The nearest any animal or cart was to the car's body while it was driven, metres, and which it was. */
  nearest: number;
  nearestWas: string;
  /** Hens that burst up, times a horse or a cart pulled in and stood, times one was pressed further off the road, runs a dog made and its longest. */
  scattered: number;
  pulledIn: number;
  pressed: number;
  dogRuns: number;
  dogRan: number;
  /** The last rule: times something was put out by the car's side at once, and times something was hidden because a wall left it nowhere to go. */
  putOut: number;
  hidden: number;
  /** Frames in which any figure stood inside a wall. */
  insideWalls: number;
  /** How far a horse or a cart ever was from the lane it keeps while walking, and how far beyond the road's own edge its middle ever was. */
  strayed: number;
  /** The least distance at which the car first had a clear sight of a horse or cart it then passed, and the least time from that sight to passing it. */
  leastSight: number;
  leastSightFor: number;
  /** The narrowest road left beside a standing horse or cart as the car passed it. */
  narrowest: number;
  mostShown: number;
}

const NOTHING: AnimalStats = { nearest: Infinity, nearestWas: '', scattered: 0, pulledIn: 0, pressed: 0, dogRuns: 0, dogRan: 0, putOut: 0, hidden: 0, insideWalls: 0, strayed: 0, leastSight: Infinity, leastSightFor: Infinity, narrowest: Infinity, mostShown: 0 };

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

/** A road as traffic walks it: a point every two metres, which way it runs there, and where along each edge a horse may go. */
interface Route {
  n: number;
  width: number;
  x: Float32Array;
  z: Float32Array;
  tx: Float32Array;
  tz: Float32Array;
  /** How far from the middle a traveller's own middle is when it keeps the left edge and the right (left of the way the points run). */
  edgeL: Float32Array;
  edgeR: Float32Array;
  /** And how far it may go when it pulls in: onto the verge, where there is one. */
  vergeL: Float32Array;
  vergeR: Float32Array;
  /** Where it walks going up the list and going down it, as a distance to the left of the middle. */
  laneUp: Float32Array;
  laneDown: Float32Array;
  /** The stretch traffic uses, metres along. */
  from: number;
  to: number;
}

const STEP = 2;
/** Half the width of a horse with its load, or a cart, and how fast they walk. */
const BODY = 0.95;
const WALK = 1.15;

type Going = 'walk' | 'pull' | 'stand' | 'gone';

interface Traveller {
  fig: Figure;
  kind: 'packhorse' | 'oxcart';
  route: Route;
  /** How far along its road it is, which way it goes, and how far left of the middle. */
  s: number;
  dir: 1 | -1;
  off: number;
  x: number;
  z: number;
  /** Half its length, for asking about both its ends. */
  half: number;
  going: Going;
  /** Seconds it has stood, and seconds since the car last gave it cause to. */
  stood: number;
  quiet: number;
  /** When the car first had a clear sight of it this time, and from how far; whether the car has passed it since. */
  seenFrom: number;
  seenAt: number;
  passed: boolean;
  /** How far toward the middle it has moved to pass another that it met. */
  shy: number;
  /** Whether the car has come at where it stood since it last walked on. */
  pressed: boolean;
}

type HenDoing = 'peck' | 'stroll' | 'burst' | 'run' | 'wait' | 'back' | 'gone';

interface Hen {
  fig: Figure;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  doing: HenDoing;
  /** Seconds into what it is doing, and how long that lasts. */
  t: number;
  lasts: number;
  hop: number;
  roll: () => number;
}

interface Flock {
  x: number;
  z: number;
  r: number;
  hens: Hen[];
  /** Whether anything in it is other than pecking: a flock at peace far from the car is hardly looked at. */
  stirred: boolean;
  where: string;
}

type DogDoing = 'sit' | 'bark' | 'chase' | 'watch' | 'home' | 'gone';

interface Dog {
  fig: Figure;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  homeHeading: number;
  /** The way its street runs. */
  ax: number;
  az: number;
  doing: DogDoing;
  t: number;
  /** Which way along the street it is chasing, how far it has run, and how long it has been held back. */
  way: 1 | -1;
  ran: number;
  held: number;
  /** Seconds before it will chase again. */
  tired: number;
}

export interface Animals extends Part {
  name: 'animals';
  stats: AnimalStats;
  /** Put the counts back to nothing. */
  reset(): void;
  /** For run files: where everything is and what it is doing. */
  list(): Array<{ kind: string; x: number; z: number; doing: string; shown: boolean }>;
  flocks(): Array<{ x: number; z: number; hens: number; where: string }>;
  /** Put a horse or a cart somewhere along its road, for a run file that wants one at a known place: which one, metres along, which way. */
  put(which: number, s: number, dir: 1 | -1): { x: number; z: number } | null;
  routes(): Array<{ from: number; to: number; points: number }>;
  sheet: HTMLCanvasElement | null;
}

export async function makeAnimals(world: World): Promise<Animals> {
  const stats: AnimalStats = { ...NOTHING };
  const none: Animals = { name: 'animals', stats, reset: () => Object.assign(stats, NOTHING), list: () => [], flocks: () => [], put: () => null, routes: () => [], sheet: null, state: () => ({ out: 0 }) };
  if (new URLSearchParams(location.search).get('animals') === '0' || world.proving) return none;

  const { plan, way, dust, light } = world;
  const walks = world.walks;
  const sheet = await loadSheet(world.base, ANIMAL_KINDS, light);
  const figures = new Figures(sheet, 112);
  figures.mesh.name = 'animals';
  world.scene.add(figures.mesh);
  const r = seeded((world.seed || 1603) * 31 + 7);
  const between = (a: number, b: number) => a + (b - a) * r();

  // ---- Walls, posts and roads.
  /** Is a place inside a wall as the walls now stand, for something that takes this much room? (As the watch asks: watch.ts.) */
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
  // (The posts as they stood when the place was made: gate posts, the well, barrels, stacks of straw.)
  const posts = plan.posts.map((p) => ({ x: p.x, z: p.z, radius: p.radius }));
  const atPost = (x: number, z: number, room: number): boolean => {
    for (let i = 0; i < posts.length; i++) if (Math.abs(posts[i].x - x) < 3 && Math.hypot(posts[i].x - x, posts[i].z - z) < posts[i].radius + room) return true;
    return false;
  };

  const buildRoute = (road: { points: Array<{ x: number; z: number }>; width: number }, nth = 0): Route | null => {
    const xs: number[] = [];
    const zs: number[] = [];
    let carry = 0;
    for (let i = 0; i + 1 < road.points.length; i++) {
      const a = road.points[i];
      const b = road.points[i + 1];
      const long = Math.hypot(b.x - a.x, b.z - a.z);
      let d = carry;
      for (; d < long; d += STEP) {
        xs.push(a.x + ((b.x - a.x) * d) / long);
        zs.push(a.z + ((b.z - a.z) * d) / long);
      }
      carry = d - long;
    }
    const n = xs.length;
    if (n < 30) return null;
    const route: Route = { n, width: road.width, x: Float32Array.from(xs), z: Float32Array.from(zs), tx: new Float32Array(n), tz: new Float32Array(n), edgeL: new Float32Array(n), edgeR: new Float32Array(n), vergeL: new Float32Array(n), vergeR: new Float32Array(n), laneUp: new Float32Array(n), laneDown: new Float32Array(n), from: 0, to: (n - 1) * STEP };
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 2);
      const b = Math.min(n - 1, i + 2);
      const long = Math.hypot(xs[b] - xs[a], zs[b] - zs[a]) || 1;
      route.tx[i] = (xs[b] - xs[a]) / long;
      route.tz[i] = (zs[b] - zs[a]) / long;
    }
    // Each edge: the road's own, or where the walkway's channel begins in the town; less where a post stands in it.
    const lim = plan.limits;
    // Traffic keeps to the open road, and comes and goes at the town's gate. In the town's own streets a cart is two
    // metres of a road five and a half metres wide between the channels: measured, it had to be shoved aside for the
    // car on two dozen frames of one minute, and could leave less than the car's width beside it. So a road's
    // stretch for traffic is a run of it that is inside the land and not between the town's walkways: the longest,
    // or with `nth` the next longest, which for a road through the town is its other side.
    let first = -1;
    let last = -1;
    let runFrom = -1;
    const runs: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      const [x, z, nx, nz] = [xs[i], zs[i], route.tz[i], -route.tx[i]];
      const inTown = walks ? walks.kind(x, z) === 'road' : false;
      if (!inTown && x > lim.minX + 10 && x < lim.maxX - 10 && z > lim.minZ + 10 && z < lim.maxZ - 10) {
        if (runFrom < 0) {
          runFrom = i;
          runs.push([i, i]);
        }
        runs[runs.length - 1][1] = i;
      } else runFrom = -1;
      for (const side of [1, -1]) {
        let half = road.width / 2;
        if (inTown) for (let o = 0.75; o <= half; o += 0.25) if (walks!.kind(x + nx * o * side, z + nz * o * side) !== 'road') {
          half = o - 0.25;
          break;
        }
        const edge = Math.max(0.4, half - BODY - 0.2);
        let verge = edge;
        if (!inTown && !inWall(x + nx * (edge + 0.8) * side, z + nz * (edge + 0.8) * side, 1.3) && (!walks || walks.kind(x + nx * (edge + 1.8) * side, z + nz * (edge + 1.8) * side) === 'none')) verge = edge + 0.8;
        (side > 0 ? route.edgeL : route.edgeR)[i] = edge;
        (side > 0 ? route.vergeL : route.vergeR)[i] = verge;
      }
    }
    runs.sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
    if (runs[nth]) [first, last] = runs[nth];
    if (first < 0 || last - first < 30) return null;
    route.from = first * STEP;
    route.to = last * STEP;
    for (const p of posts) {
      for (let i = 0; i < n; i++) {
        const dx = p.x - xs[i];
        const dz = p.z - zs[i];
        if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue;
        const along = dx * route.tx[i] + dz * route.tz[i];
        const lat = dx * route.tz[i] - dz * route.tx[i];
        if (Math.abs(along) > 2.4 || Math.abs(lat) > road.width / 2 + 2.2) continue;
        const room = Math.max(0.3, Math.abs(lat) - p.radius - BODY - 0.3);
        const edge = lat > 0 ? route.edgeL : route.edgeR;
        const verge = lat > 0 ? route.vergeL : route.vergeR;
        edge[i] = Math.min(edge[i], room);
        verge[i] = Math.min(verge[i], room);
      }
    }
    // (An edge gives way a few metres before whatever narrows it.)
    for (const line of [route.edgeL, route.edgeR, route.vergeL, route.vergeR]) {
      const was = Float32Array.from(line);
      for (let i = 0; i < n; i++) for (let k = -2; k <= 2; k++) line[i] = Math.min(line[i], was[Math.min(n - 1, Math.max(0, i + k))]);
    }
    // Which edge it keeps: its own left; but round a bend the outside of it, going either way, where a driver
    // coming round sees it from furthest off. It crosses on the straight before, at a walk.
    const bends = new Float32Array(n);
    const outside = new Int8Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 6);
      const b = Math.min(n - 1, i + 6);
      bends[i] = Math.acos(Math.max(-1, Math.min(1, route.tx[a] * route.tx[b] + route.tz[a] * route.tz[b])));
      const toLeft = (route.tx[b] - route.tx[a]) * route.tz[i] - (route.tz[b] - route.tz[a]) * route.tx[i];
      outside[i] = toLeft > 0 ? -1 : 1;
    }
    const raw = (dir: 1 | -1, lane: Float32Array): void => {
      for (let i = 0; i < n; i++) {
        let side: number = dir;
        let most = 0.4;
        for (let k = -6; k <= 6; k++) {
          const j = Math.min(n - 1, Math.max(0, i + k));
          if (bends[j] > most) {
            most = bends[j];
            side = outside[j];
          }
        }
        lane[i] = side > 0 ? route.edgeL[i] : -route.edgeR[i];
      }
      const was = Float32Array.from(lane);
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let k = -7; k <= 7; k++) sum += was[Math.min(n - 1, Math.max(0, i + k))];
        lane[i] = Math.max(-route.edgeR[i], Math.min(route.edgeL[i], sum / 15));
      }
    };
    raw(1, route.laneUp);
    raw(-1, route.laneDown);
    return route;
  };
  const routes: Route[] = [];
  for (const road of plan.roads) {
    // (The two old roads and a pass's own road: not the lanes behind the houses, which are too narrow to pass a cart in.)
    if (road.width < 6) continue;
    for (const nth of [0, 1]) {
      const route = buildRoute(road, nth);
      if (route) routes.push(route);
    }
  }
  /** A place along a road, read into `spot`. */
  const spot = { x: 0, z: 0, tx: 0, tz: 1, lane: 0, edgeL: 0, edgeR: 0, vergeL: 0, vergeR: 0 };
  const read = (route: Route, s: number, dir: 1 | -1): void => {
    const at = Math.max(0, Math.min(route.n - 1.001, s / STEP));
    const i = Math.floor(at);
    const f = at - i;
    const mix = (line: Float32Array) => line[i] + (line[i + 1] - line[i]) * f;
    spot.x = mix(route.x);
    spot.z = mix(route.z);
    spot.tx = mix(route.tx);
    spot.tz = mix(route.tz);
    spot.lane = mix(dir > 0 ? route.laneUp : route.laneDown);
    spot.edgeL = mix(route.edgeL);
    spot.edgeR = mix(route.edgeR);
    spot.vergeL = mix(route.vergeL);
    spot.vergeR = mix(route.vergeR);
  };
  const onRoad = (x: number, z: number, room: number): boolean => {
    for (const road of plan.roads) for (let i = 0; i < road.points.length; i++) if (Math.hypot(road.points[i].x - x, road.points[i].z - z) < road.width / 2 + room) return true;
    if (walks && walks.kind(x, z) !== 'none') return true;
    return false;
  };

  // ---- Traffic: a few on each road, the same ones each visit.
  const travellers: Traveller[] = [];
  const traveller = (route: Route, s: number, dir: 1 | -1, kind: 'packhorse' | 'oxcart'): void => {
    const fig = figures.add(kind);
    fig.pace = 1.7;
    read(route, s, dir);
    travellers.push({ fig, kind, route, s, dir, off: spot.lane, x: spot.x, z: spot.z, half: kind === 'oxcart' ? 1.7 : 1.0, going: 'walk', stood: 0, quiet: 9, seenFrom: 0, seenAt: 0, passed: false, shy: 0, pressed: false });
  };
  routes.forEach((route, which) => {
    const long = route.to - route.from;
    // (About one to every hundred and seventy metres of road: on the town's long road, two or three on the pass and two below it.)
    const count = Math.max(2, Math.min(5, Math.round(long / 170)));
    for (let k = 0; k < count; k++) {
      let s = route.from + (long * (k + between(0.3, 0.7))) / count;
      // (Not within sight of where the car begins.)
      read(route, s, 1);
      if (Math.hypot(spot.x - plan.start.x, spot.z - plan.start.z) < 45) s = Math.min(route.to - 20, s + 70);
      traveller(route, s, (k + which) % 2 ? 1 : -1, (k + which) % 2 ? 'oxcart' : 'packhorse');
    }
  });

  // ---- Hens: a flock in each farmyard, and a few at the foot of a wall behind the streets.
  const flocks: Flock[] = [];
  const flock = (x: number, z: number, radius: number, where: string): void => {
    const hens: Hen[] = [];
    const count = 3 + Math.floor(r() * 4);
    for (let k = 0; k < count * 6 && hens.length < count; k++) {
      const a = r() * Math.PI * 2;
      const far = Math.sqrt(r()) * radius;
      const hx = x + Math.cos(a) * far;
      const hz = z + Math.sin(a) * far;
      if (inWall(hx, hz, 0.3) || atPost(hx, hz, 0.3) || hens.some((h) => Math.hypot(h.x - hx, h.z - hz) < 0.45)) continue;
      const fig = figures.add('hen');
      fig.size = (1 / GROWN.hen) * between(0.9, 1.08);
      fig.heading = r() * Math.PI * 2;
      hens.push({ fig, x: hx, z: hz, homeX: hx, homeZ: hz, fromX: hx, fromZ: hz, toX: hx, toZ: hz, doing: 'peck', t: 0, lasts: between(0.3, 2), hop: 0, roll: seeded(Math.floor(r() * 1e9)) });
    }
    if (hens.length >= 2) flocks.push({ x, z, r: radius, hens, stirred: false, where });
    else for (const h of hens) figures.remove(h.fig);
  };
  if (!world.pass) {
    for (const yard of plan.yards) {
      // (A farm's yard is known by its size: plan.ts lays each farm one of eleven metres by ten.)
      if (yard.halfX !== 11 || yard.halfZ !== 10) continue;
      for (let k = 0; k < 14; k++) {
        const a = r() * Math.PI * 2;
        const far = between(5.5, 8);
        const x = yard.x + Math.cos(a) * far;
        const z = yard.z + Math.sin(a) * far;
        if (inWall(x, z, 1.6) || onRoad(x, z, 3) || world.fields?.at(x, z)) continue;
        flock(x, z, 2.2, 'farmyard');
        break;
      }
    }
    const homely = ['farmhouse', 'long farmhouse', 'shed', 'storehouse', 'row house'];
    const walls = plan.footprints.filter((f) => homely.includes(f.name) && Math.abs(f.x) < 70 && f.z > -130 && f.z < 100);
    for (let tries = 0, made = 0; tries < 60 && made < 5 && walls.length; tries++) {
      const f = walls[Math.floor(r() * walls.length)];
      const cos = Math.cos(f.angle);
      const sin = Math.sin(f.angle);
      const quarter = Math.floor(r() * 4);
      const reach = (quarter < 2 ? f.halfW : f.halfD) + 1.5;
      const sign = quarter % 2 ? 1 : -1;
      const x = f.x + (quarter < 2 ? cos : sin) * reach * sign;
      const z = f.z + (quarter < 2 ? -sin : cos) * reach * sign;
      if (inWall(x, z, 1.0) || onRoad(x, z, 1.5) || world.fields?.at(x, z) || flocks.some((each) => Math.hypot(each.x - x, each.z - z) < 30)) continue;
      flock(x, z, 1.3, `by a ${f.name}`);
      made++;
    }
  }

  /** A dog running along the main street's walkway: how far to one side it must go to get on (round a barrel), or null if nothing is open. */
  const roomAhead = (x: number, z: number, sign: number): number | null => {
    for (const aside of [0, 0.45, -0.45, 0.9, -0.9]) {
      const [ax, az] = [x + aside, z + sign * 0.8];
      if (walks!.kind(ax, az) === 'walk' && !inWall(ax, az, 0.3) && !atPost(ax, az, 0.4)) return aside;
    }
    return null;
  };

  // ---- Dogs: one or two at a door on the main street.
  const dogs: Dog[] = [];
  if (walks) {
    const doors = walks.fronts.filter((f) => f.door && f.side >= 0 && walks.sides[f.side].along === 'z' && walks.sides[f.side].at === 0);
    /** How far along the walkway a dog can run from a place before a crossing, a wall or a barrel stops it. */
    const clearRun = (x: number, z: number, sign: number): number => {
      let far = 0;
      for (; far < 32; far += 0.5) {
        const aside = roomAhead(x, z + sign * far, sign);
        if (aside === null) break;
        x += aside;
      }
      return far;
    };
    for (let tries = 0; tries < 160 && dogs.length < 2 && doors.length; tries++) {
      const f = doors[Math.floor(r() * doors.length)];
      const door = f.door!;
      const along = r() < 0.5 ? 1 : -1;
      const out = [0.8, 1.2, 0.5][tries % 3];
      const x = door.x + f.out.x * out + -f.out.z * 1.0 * along;
      const z = door.z + f.out.z * out + f.out.x * 1.0 * along;
      if (walks.kind(x, z) !== 'walk' || inWall(x, z, 0.3) || atPost(x, z, 0.45) || dogs.some((d) => Math.abs(d.homeZ - z) < 70)) continue;
      // (A door with a good stretch of clear walkway each way, while there are tries left to be choosy with.)
      if (tries < 130 && Math.min(clearRun(x, z, 1), clearRun(x, z, -1)) < 18) continue;
      const fig = figures.add('dog');
      fig.size = 1 / GROWN.dog;
      const homeHeading = Math.atan2(-f.out.x, -f.out.z);
      fig.heading = homeHeading;
      fig.pose = 'sit';
      dogs.push({ fig, x, z, homeX: x, homeZ: z, homeHeading, ax: 0, az: 1, doing: 'sit', t: 0, way: 1, ran: 0, held: 0, tired: 0 });
    }
  }

  // ---- The last rule, for anything: how far it must be moved along the car's left to be out of its body, or nothing.
  const outOfBody = (x: number, z: number, room: number, dt: number): number => {
    if (!way.known) return 0;
    const look = Math.max(dt, 1 / 30) * 1.2;
    const vf = way.vx * way.fx + way.vz * way.fz;
    const vl = way.vx * way.lx + way.vz * way.lz;
    const ahead = (x - way.x) * way.fx + (z - way.z) * way.fz;
    const aside = (x - way.x) * way.lx + (z - way.z) * way.lz;
    const long = CAR_LONG + room + 0.1 + Math.max(0, Math.sign(ahead) * vf) * look;
    const wide = CAR_WIDE + room + 0.08 + Math.max(0, Math.sign(aside) * vl) * look;
    if (Math.abs(ahead) >= long || Math.abs(aside) >= wide) return 0;
    const side = aside >= 0 ? 1 : -1;
    return side * (wide + 0.12) - aside;
  };
  const measure = (x: number, z: number, what: string): void => {
    if (way.putDown > 0 || way.speed < CREEPING) return;
    const gap = way.fromBody(x, z);
    if (gap < stats.nearest) {
      stats.nearest = gap;
      stats.nearestWas = what;
    }
  };
  /** Can the car see a place over the land between? */
  const sight = (x: number, z: number): boolean => {
    const from = world.land.height(way.x, way.z) + 1.1;
    const to = world.land.height(x, z) + 1.2;
    for (let k = 1; k < 10; k++) {
      const f = k / 10;
      if (world.land.height(way.x + (x - way.x) * f, way.z + (z - way.z) * f) > from + (to - from) * f + 0.15) return false;
    }
    return true;
  };

  let clock = 0;

  // ---- A hen.
  const flee = (hen: Hen, fx: number, fz: number, nx: number, nz: number, lat: number): void => {
    // Out to the side of the car's path that she is on, and outward from the middle of the flock.
    const side = Math.abs(lat) < 0.25 ? (hen.roll() < 0.5 ? 1 : -1) : Math.sign(lat);
    let ox = hen.x - fx;
    let oz = hen.z - fz;
    const far = Math.hypot(ox, oz) || 1;
    ox /= far;
    oz /= far;
    const want = CAR_WIDE + 1.7 + hen.roll() * 2.4;
    for (const [aside, outward, share] of [[1, 0.6, 1], [1, 0, 1], [1, 0.6, 0.6], [1, 0, 0.5], [-1, 0, 1]] as const) {
      // (To the other side of the car's path only from very near the middle of it.)
      if (aside < 0 && Math.abs(lat) > 0.6) continue;
      let dx = nx * side * aside + ox * outward;
      let dz = nz * side * aside + oz * outward;
      const long = Math.hypot(dx, dz) || 1;
      dx /= long;
      dz /= long;
      const gain = Math.max(0.5, (dx * nx + dz * nz) * side * aside);
      const go = Math.min(7, Math.max(2.5, (want - Math.abs(lat) * aside) / gain)) * share;
      const tx = hen.x + dx * go;
      const tz = hen.z + dz * go;
      if (inWall(tx, tz, 0.3) || inWall(hen.x + dx * go * 0.5, hen.z + dz * go * 0.5, 0.25) || atPost(tx, tz, 0.3)) continue;
      hen.fromX = hen.x;
      hen.fromZ = hen.z;
      hen.toX = tx;
      hen.toZ = tz;
      if (hen.doing !== 'burst') stats.scattered++;
      hen.doing = 'burst';
      // (Not all at the same instant: a flock goes up over a tenth of a second.)
      hen.t = -hen.roll() * 0.1;
      hen.lasts = 0.5 + hen.roll() * 0.2;
      hen.hop = 0.5 + hen.roll() * 0.5;
      hen.fig.heading = Math.atan2(-dx, -dz);
      return;
    }
  };
  const henStep = (hen: Hen, f: Flock, dt: number, near: boolean): void => {
    const fig = hen.fig;
    hen.t += dt;
    if (hen.doing === 'gone') {
      // Hidden: back in her yard once the car has gone.
      if (hen.t > 4 && Math.hypot(way.x - hen.homeX, way.z - hen.homeZ) > 25) {
        hen.x = hen.homeX;
        hen.z = hen.homeZ;
        hen.doing = 'peck';
        hen.t = 0;
        hen.lasts = 1;
      }
      return;
    }
    if (near && hen.doing !== 'burst' && way.inTheWay(hen.x, hen.z, 0.2, hen.doing === 'peck' || hen.doing === 'stroll' || hen.doing === 'back')) flee(hen, f.x, f.z, way.found.nx, way.found.nz, way.found.lat);
    if (hen.doing === 'burst') {
      const u = Math.min(1, Math.max(0, hen.t / hen.lasts));
      // Most of the way in the air, quickly at first.
      const gone = (1 - (1 - u) * (1 - u)) * 0.7;
      hen.x = hen.fromX + (hen.toX - hen.fromX) * gone;
      hen.z = hen.fromZ + (hen.toZ - hen.fromZ) * gone;
      fig.lift = hen.hop * Math.sin(Math.PI * u);
      fig.pose = hen.t < 0 ? 'stand' : Math.floor(hen.t * 16) % 3 === 2 ? 'run' : 'flap';
      fig.rock = Math.sin(hen.t * 31) * 0.2;
      if (u >= 1) {
        hen.doing = 'run';
        hen.t = 0;
        fig.lift = 0;
        fig.rock = 0;
      }
    } else if (hen.doing === 'run' || hen.doing === 'back' || hen.doing === 'stroll') {
      const speed = hen.doing === 'run' ? 3.4 : hen.doing === 'back' ? 0.9 : 0.55;
      const dx = hen.toX - hen.x;
      const dz = hen.toZ - hen.z;
      const far = Math.hypot(dx, dz);
      if (far <= speed * dt + 0.03) {
        hen.x = hen.toX;
        hen.z = hen.toZ;
        hen.t = 0;
        if (hen.doing === 'run') {
          hen.doing = 'wait';
          hen.lasts = 2.5 + hen.roll() * 3;
        } else {
          hen.doing = 'peck';
          hen.lasts = 0.4 + hen.roll() * 1.5;
        }
        fig.pose = 'stand';
      } else {
        hen.x += (dx / far) * speed * dt;
        hen.z += (dz / far) * speed * dt;
        fig.heading = Math.atan2(-dx, -dz);
        fig.pose = Math.floor(hen.t * (hen.doing === 'run' ? 11 : 5)) % 2 ? 'stand' : 'run';
      }
    } else if (hen.doing === 'wait') {
      fig.pose = 'stand';
      // She drifts back once the car is well off, or has stopped.
      if (hen.t > hen.lasts && (way.speed < CREEPING || way.fromBody(hen.x, hen.z) > 14)) {
        hen.doing = 'back';
        hen.t = 0;
        hen.toX = hen.homeX;
        hen.toZ = hen.homeZ;
      }
    } else if (hen.t > hen.lasts) {
      // Pecking, looking up, or a few steps to another place in the flock's ground.
      hen.t = 0;
      const what = hen.roll();
      if (what < 0.55) {
        fig.pose = 'peck';
        hen.lasts = 0.35 + hen.roll() * 0.9;
      } else if (what < 0.82) {
        fig.pose = 'stand';
        hen.lasts = 0.4 + hen.roll() * 1.6;
        if (hen.roll() < 0.4) fig.heading += (hen.roll() - 0.5) * 2;
      } else {
        const a = hen.roll() * Math.PI * 2;
        const far = Math.sqrt(hen.roll()) * f.r;
        const tx = f.x + Math.cos(a) * far;
        const tz = f.z + Math.sin(a) * far;
        if (!inWall(tx, tz, 0.3) && !atPost(tx, tz, 0.3)) {
          hen.doing = 'stroll';
          hen.toX = hen.homeX = tx;
          hen.toZ = hen.homeZ = tz;
        }
      }
    }
    // The last rule.
    if (near) {
      const shift = outOfBody(hen.x, hen.z, 0.2, dt);
      if (shift) {
        const x = hen.x + way.lx * shift;
        const z = hen.z + way.lz * shift;
        if (inWall(x, z, 0.25)) {
          dust.puff(hen.x, world.ground(hen.x, hen.z) + 0.3, hen.z, 0.9);
          hen.doing = 'gone';
          hen.t = 0;
          stats.hidden++;
        } else {
          hen.x = hen.fromX = hen.toX = x;
          hen.z = hen.fromZ = hen.toZ = z;
          hen.doing = 'wait';
          hen.t = 0;
          hen.lasts = 2;
          fig.lift = 0;
          stats.putOut++;
        }
      }
      if (hen.doing !== 'gone') measure(hen.x, hen.z, 'a hen');
    }
  };

  // ---- A horse or a cart.
  const walled = (t: Traveller, x: number, z: number, hx: number, hz: number): boolean => inWall(x, z, 0.7) || inWall(x + hx * t.half, z + hz * t.half, 0.6) || inWall(x - hx * t.half, z - hz * t.half, 0.6);
  const travel = (t: Traveller, dt: number): void => {
    const route = t.route;
    const fig = t.fig;
    read(route, t.s, t.dir);
    const nx = spot.tz;
    const nz = -spot.tx;
    const hx = spot.tx * t.dir;
    const hz = spot.tz * t.dir;
    const far = Math.hypot(way.x - t.x, way.z - t.z);
    if (t.going === 'gone') {
      // Hidden by the last rule: on the road again once the car is well away.
      if (far > 45) {
        t.going = 'walk';
        t.off = spot.lane;
      }
      t.x = spot.x + nx * t.off;
      t.z = spot.z + nz * t.off;
      return;
    }
    const moving = way.known && way.speed >= CREEPING;
    const closing = (t.x - way.x) * way.vx + (t.z - way.z) * way.vz > 0;
    // The car is coming if it is within a few seconds and closing, or is simply close.
    const coming = moving && ((closing && far < 34 + way.speed * 2.4) || far < 16);
    t.quiet = coming ? 0 : t.quiet + dt;
    const side = Math.abs(t.off) > 0.3 ? Math.sign(t.off) : spot.lane >= 0 ? 1 : -1;
    const verge = side > 0 ? spot.vergeL : spot.vergeR;
    let want = spot.lane;
    let pace = WALK;
    if (coming || (t.going !== 'walk' && t.quiet < 1.6)) {
      // It pulls in to the edge it is nearest and stands there.
      if (t.going === 'walk') {
        t.going = 'pull';
        stats.pulledIn++;
      }
      want = side * verge;
      pace = Math.abs(t.off - want) > 0.12 ? 0.6 : 0;
      if (!pace) t.going = 'stand';
    } else if (t.going !== 'walk') {
      // The car has gone, or has stopped: on again, unless it is standing in the way.
      const aheadX = t.x + hx * (t.half + 2.5);
      const aheadZ = t.z + hz * (t.half + 2.5);
      if (way.fromBody(aheadX, aheadZ) > 1.6 && way.fromBody(t.x + hx * t.half, t.z + hz * t.half) > 1.2) t.going = 'walk';
      else pace = 0;
      want = side * verge;
    }
    // Pressed: the car is coming at where it stands, edge or no. Further off the road, on the side that takes it from the car's line.
    let pressed = false;
    if (moving && far < 60) {
      for (const k of [1, -1, 0]) {
        if (!way.inTheWay(t.x + hx * t.half * k, t.z + hz * t.half * k, 0.9, t.going === 'walk')) continue;
        const outward = (nx * way.found.nx + nz * way.found.nz) * side * Math.sign(way.found.lat || side) >= 0 ? 1 : -1;
        want = side * (verge + 2.2) * (outward > 0 ? 1 : 0.2);
        pressed = true;
        pace = 0;
        if (t.going === 'walk') {
          t.going = 'pull';
          stats.pulledIn++;
        }
        break;
      }
    }
    if (pressed && !t.pressed) stats.pressed++;
    t.pressed = pressed || (t.pressed && t.going !== 'walk');
    // Another coming the other way on the same edge: the one going up the road passes inside it.
    let shy = 0;
    if (t.dir > 0 && t.going === 'walk') {
      for (const other of travellers) if (other !== t && other.route === route && other.dir < 0 && Math.abs(other.s - t.s) < 12 && Math.abs(other.off - t.off) < 2.4) shy = 2.3;
    }
    t.shy += Math.max(-dt * 0.5, Math.min(dt * 0.5, shy - t.shy));
    if (t.going === 'walk') want -= Math.sign(want || 1) * t.shy;
    // Sideways, and on.
    const most = (pressed ? 2.6 : t.going === 'walk' ? 0.45 : 1.3) * dt;
    const next = t.off + Math.max(-most, Math.min(most, want - t.off));
    if (!walled(t, spot.x + nx * next, spot.z + nz * next, hx, hz)) t.off = next;
    if (pace) {
      t.s += t.dir * pace * dt;
      // At the road's end it turns about, when nobody is near to see it cross.
      if ((t.s >= route.to && t.dir > 0) || (t.s <= route.from && t.dir < 0)) {
        t.s = Math.max(route.from, Math.min(route.to, t.s));
        if (far > 110) t.dir = t.dir > 0 ? -1 : 1;
        else pace = 0;
      }
    }
    t.x = spot.x + nx * t.off;
    t.z = spot.z + nz * t.off;
    t.stood = pace ? 0 : t.stood + dt;
    fig.heading = Math.atan2(-hx, -hz);
    fig.pose = pace ? 'walk' : moving && far < 30 ? 'look' : 'stand';
    fig.pace = 1.7 * (pace / WALK);
    // How far it is from where it should be: from its lane while it walks, and beyond the road's edge at any time.
    if (t.going === 'walk' && !t.shy) stats.strayed = Math.max(stats.strayed, Math.abs(t.off - spot.lane) > 3 ? 0 : Math.abs(t.off - spot.lane));
    // The last rule: both its ends and its middle.
    for (const k of [0, 1, -1]) {
      const px = t.x + hx * t.half * k;
      const pz = t.z + hz * t.half * k;
      const shift = outOfBody(px, pz, k ? 0.6 : 0.8, dt);
      if (!shift) continue;
      const x = t.x + way.lx * shift;
      const z = t.z + way.lz * shift;
      const lat = (x - spot.x) * nx + (z - spot.z) * nz;
      if (walled(t, x, z, hx, hz) || Math.abs(lat) > route.width / 2 + 5) {
        dust.puff(t.x, world.ground(t.x, t.z) + 0.8, t.z, 2.4);
        t.going = 'gone';
        stats.hidden++;
      } else {
        t.off = lat;
        t.x = spot.x + nx * lat;
        t.z = spot.z + nz * lat;
        stats.putOut++;
      }
      break;
    }
    if (t.going === 'gone') return;
    for (const k of [0, 1, -1]) measure(t.x + hx * t.half * k, t.z + hz * t.half * k, t.kind === 'oxcart' ? 'an ox cart' : 'a pack horse');
    // Was it fair? From how far the car first saw it, and how long before it passed.
    if (way.putDown > 0 || !moving || far > 150) {
      t.seenFrom = 0;
      t.passed = false;
    } else if (!t.seenFrom && far < 140 && closing && sight(t.x, t.z)) {
      t.seenFrom = far;
      t.seenAt = clock;
    } else if (t.seenFrom && !t.passed && far < 7 && way.speed > 6) {
      t.passed = true;
      stats.leastSight = Math.min(stats.leastSight, t.seenFrom);
      stats.leastSightFor = Math.min(stats.leastSightFor, clock - t.seenAt);
      // (From its inner side to the road's other edge.)
      stats.narrowest = Math.min(stats.narrowest, (side > 0 ? spot.edgeR : spot.edgeL) + 0.2 + Math.abs(t.off));
    }
  };

  // ---- A dog.
  // Where the eye was and which way it looked when the figures were last shown: nothing, until they have been.
  const eyeAt = { known: false, x: 0, z: 0, fx: 0, fz: 0 };
  /** True of a place behind the eye, or too far from it for a dog to be drawn there. */
  const unseen = (x: number, z: number): boolean => !eyeAt.known || (x - eyeAt.x) * eyeAt.fx + (z - eyeAt.z) * eyeAt.fz < 0 || Math.hypot(x - eyeAt.x, z - eyeAt.z) > 110;
  const dog = (d: Dog, dt: number): void => {
    const fig = d.fig;
    d.t += dt;
    d.tired = Math.max(0, d.tired - dt);
    const far = Math.hypot(way.x - d.x, way.z - d.z);
    if (d.doing === 'gone') {
      if (d.t > 5 && far > 30) {
        d.x = d.homeX;
        d.z = d.homeZ;
        d.doing = 'sit';
        fig.heading = d.homeHeading;
      }
      return;
    }
    const moving = way.known && way.speed >= CREEPING;
    const alongSpeed = way.vx * d.ax + way.vz * d.az;
    fig.rock = 0;
    fig.lift = 0;
    if (d.doing === 'sit') {
      fig.pose = 'sit';
      if (moving && !d.tired && way.speed > 3 && Math.abs(alongSpeed) > 2.5 && way.fromBody(d.x, d.z) < 15) {
        d.doing = 'bark';
        d.t = 0;
        d.way = alongSpeed > 0 ? 1 : -1;
      }
    } else if (d.doing === 'bark') {
      // Up, and barking at it.
      fig.pose = 'bark';
      fig.heading = Math.atan2(-(way.x - d.x), -(way.z - d.z));
      fig.lift = Math.abs(Math.sin(d.t * 14)) * 0.05;
      if (d.t > 0.4) {
        d.doing = 'chase';
        d.t = 0;
        d.ran = 0;
        d.held = 0;
        stats.dogRuns++;
      }
    } else if (d.doing === 'chase') {
      // Alongside on the walkway, never ahead of the car's own middle, and no further than thirty metres or the walkway's end.
      const behind = ((way.x - d.x) * d.ax + (way.z - d.z) * d.az) * d.way;
      let speed = Math.min(7.5, Math.abs(alongSpeed) * 0.9);
      // (Until the car has gone by, it barks where it stands.)
      const waiting = behind < 0.6;
      if (waiting) speed = 0;
      const aside = roomAhead(d.x, d.z, d.way);
      const open = aside !== null;
      if (!open || alongSpeed * d.way < 1) speed = 0;
      // (Round whatever stands on the walkway.)
      if (speed && aside) d.x += Math.sign(aside) * Math.min(Math.abs(aside), 3.5 * dt);
      d.held = speed || (waiting && !d.ran && d.t < 5) ? 0 : d.held + dt;
      d.x += d.ax * d.way * speed * dt;
      d.z += d.az * d.way * speed * dt;
      d.ran += speed * dt;
      fig.heading = speed ? Math.atan2(-d.ax * d.way, -d.az * d.way) : Math.atan2(-(way.x - d.x), -(way.z - d.z));
      fig.pose = speed ? 'run' : 'bark';
      if (!speed) fig.lift = Math.abs(Math.sin(d.t * 14)) * 0.05;
      fig.pace = Math.max(4, speed * 1.5);
      if (d.ran >= 30 || d.held > 0.5 || (!open && !waiting)) {
        d.doing = 'watch';
        d.t = 0;
        stats.dogRan = Math.max(stats.dogRan, d.ran);
      }
    } else if (d.doing === 'watch') {
      // It stops, barks after the car, and watches it go.
      if (far > 1) fig.heading = Math.atan2(-(way.x - d.x), -(way.z - d.z));
      fig.pose = d.t < 1.4 ? 'bark' : 'sit';
      if (d.t < 1.4) fig.lift = Math.abs(Math.sin(d.t * 14)) * 0.05;
      if (d.t > 4.5 && (far > 25 || !moving)) {
        d.doing = 'home';
        d.t = 0;
      }
    } else if (d.doing === 'home') {
      // (Home is a straight line from here, through whatever stands on the walkway, so it does not walk it. It sits
      // where it stopped until nobody is looking, is gone, and is next seen sitting at its door.)
      if (unseen(d.x, d.z)) {
        d.doing = 'gone';
        d.t = 0;
        return;
      }
      fig.pose = 'sit';
    }
    // The car is coming at where it is (it is on the walkway): aside, toward the wall or away from the car's line.
    if (moving && far < 40 && way.inTheWay(d.x, d.z, 0.35, d.doing === 'sit' || d.doing === 'home')) {
      const side = Math.sign(way.found.lat) || 1;
      for (const go of [1.3, 0.7]) {
        const x = d.x + way.found.nx * side * go * Math.min(1, dt * 6);
        const z = d.z + way.found.nz * side * go * Math.min(1, dt * 6);
        if (inWall(x, z, 0.3)) continue;
        d.x = x;
        d.z = z;
        break;
      }
      if (d.doing === 'sit' || d.doing === 'home') {
        d.doing = 'watch';
        d.t = 0;
      }
    }
    // The last rule.
    const shift = outOfBody(d.x, d.z, 0.35, dt);
    if (shift) {
      const x = d.x + way.lx * shift;
      const z = d.z + way.lz * shift;
      if (inWall(x, z, 0.3)) {
        dust.puff(d.x, world.ground(d.x, d.z) + 0.4, d.z, 1.2);
        d.doing = 'gone';
        d.t = 0;
        stats.hidden++;
        return;
      }
      d.x = x;
      d.z = z;
      if (d.doing !== 'chase') {
        d.doing = 'watch';
        d.t = 0;
      }
      stats.putOut++;
    }
    measure(d.x, d.z, 'a dog');
  };

  // ---- Who is shown: only what is near the eye, and no more than a phone can spare.
  const most = light ? 40 : 84;
  const show = (eye: THREE.Camera): void => {
    const e = eye.matrixWorld.elements;
    const [ex, ez] = [e[12], e[14]];
    (eyeAt.known = true), (eyeAt.x = ex), (eyeAt.z = ez), (eyeAt.fx = -e[8]), (eyeAt.fz = -e[10]);
    let shown = 0;
    for (const t of travellers) {
      t.fig.shown = t.going !== 'gone' && Math.hypot(t.x - ex, t.z - ez) < (light ? 240 : 320);
      if (!t.fig.shown) continue;
      t.fig.x = t.x;
      t.fig.z = t.z;
      t.fig.y = world.ground(t.x, t.z);
      shown++;
    }
    for (const d of dogs) {
      d.fig.shown = d.doing !== 'gone' && Math.hypot(d.x - ex, d.z - ez) < 110;
      if (!d.fig.shown) continue;
      d.fig.x = d.x;
      d.fig.z = d.z;
      d.fig.y = world.ground(d.x, d.z);
      shown++;
    }
    for (const f of flocks) {
      const near = Math.hypot(f.x - ex, f.z - ez) < (light ? 75 : 100) && shown + f.hens.length <= most;
      for (const hen of f.hens) {
        hen.fig.shown = near && hen.doing !== 'gone';
        if (!hen.fig.shown) continue;
        hen.fig.x = hen.x;
        hen.fig.z = hen.z;
        hen.fig.y = world.ground(hen.x, hen.z);
        shown++;
      }
    }
    stats.mostShown = Math.max(stats.mostShown, shown);
  };

  return {
    name: 'animals',
    stats,
    sheet: sheet.canvas,
    reset: () => Object.assign(stats, NOTHING),
    step(dt: number): void {
      if (dt <= 0) return;
      clock += dt;
      for (const t of travellers) travel(t, dt);
      for (const d of dogs) dog(d, dt);
      for (const f of flocks) {
        const far = Math.hypot(way.x - f.x, way.z - f.z);
        const near = far < 45;
        // A flock in peace far from the car and from the eye is left as it is.
        if (!near && !f.stirred && !f.hens[0].fig.shown) continue;
        // The whole flock goes up together when the car is coming at any of its ground.
        if (near && way.speed >= CREEPING && way.inTheWay(f.x, f.z, f.r + 0.5)) {
          const { nx, nz, lat } = way.found;
          for (const hen of f.hens) if (hen.doing === 'peck' || hen.doing === 'stroll') flee(hen, f.x, f.z, nx, nz, lat + (hen.x - f.x) * nx + (hen.z - f.z) * nz);
        }
        f.stirred = false;
        for (const hen of f.hens) {
          henStep(hen, f, dt, near);
          if (hen.doing !== 'peck' && hen.doing !== 'stroll') f.stirred = true;
        }
      }
      // (Nothing that is shown may stand in a wall: counted, for the run file.)
      let inAWall = false;
      for (const t of travellers) if (t.going !== 'gone' && t.fig.shown && inWall(t.x, t.z, 0.3)) inAWall = true;
      for (const d of dogs) if (d.doing !== 'gone' && d.fig.shown && inWall(d.x, d.z, 0.1)) inAWall = true;
      for (const f of flocks) if (f.stirred || f.hens[0].fig.shown) for (const hen of f.hens) if (hen.doing !== 'gone' && inWall(hen.x, hen.z, 0.05)) inAWall = true;
      if (inAWall) stats.insideWalls++;
    },
    see(dt: number, eye: THREE.PerspectiveCamera): void {
      show(eye);
      figures.update(dt, eye);
    },
    list: () => [
      ...travellers.map((t) => ({ kind: t.kind, x: +t.x.toFixed(2), z: +t.z.toFixed(2), doing: t.going, shown: t.fig.shown, s: +t.s.toFixed(1), dir: t.dir, off: +t.off.toFixed(2), route: routes.indexOf(t.route) })),
      ...dogs.map((d) => ({ kind: 'dog', x: +d.x.toFixed(2), z: +d.z.toFixed(2), doing: d.doing, shown: d.fig.shown })),
      ...flocks.flatMap((f) => f.hens.map((hen) => ({ kind: 'hen', x: +hen.x.toFixed(2), z: +hen.z.toFixed(2), doing: hen.doing, shown: hen.fig.shown, lift: +hen.fig.lift.toFixed(2) }))),
    ],
    flocks: () => flocks.map((f) => ({ x: +f.x.toFixed(1), z: +f.z.toFixed(1), hens: f.hens.length, where: f.where })),
    routes: () => routes.map((route) => ({ from: route.from, to: route.to, points: route.n })),
    put(which: number, s: number, dir: 1 | -1) {
      const t = travellers[which];
      if (!t) return null;
      t.s = Math.max(t.route.from, Math.min(t.route.to, s));
      t.dir = dir;
      read(t.route, t.s, dir);
      t.off = spot.lane;
      t.x = spot.x + spot.tz * t.off;
      t.z = spot.z - spot.tx * t.off;
      t.going = 'walk';
      t.quiet = 9;
      return { x: t.x, z: t.z };
    },
    state: () => ({
      hens: flocks.reduce((sum, f) => sum + f.hens.length, 0),
      flocks: flocks.length,
      dogs: dogs.length,
      traffic: travellers.length,
      shown: figures.shown,
      drawn: sheet.drawn.map((yes, i) => `${sheet.members[i].name}: ${yes ? 'the owner\'s' : 'a stand-in'}`),
      ...stats,
    }),
  };
}
