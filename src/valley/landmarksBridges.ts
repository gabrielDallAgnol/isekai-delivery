import type { Block, Post } from '../car/labDrive';
import { C, chance, Kit, type Paint, type Point } from './landmarksKit';
import { archLamps, archWorks, farArches, underArch } from './landmarksRiver';
import { alongRoad } from './landmarksSites';
import { foamRound } from './waterFoam';
import { ON_BRIDGE, ValleyLand, type ValleyRoad } from './valleyLand';

/**
 * Every bridge of the valley: wherever a road stands on ON_BRIDGE. The deck is drawn exactly where the car is carried
 * (ValleyLand.ground: the line of the road's own heights, level across, RAIL past its edge), so that no wheel floats.
 *
 * A bridge is cut into lengths of about a hundred metres, so that a long one is built and let go of a piece at a time.
 *
 * What the car runs into has no height, and a car may be driven along the bed under a high bridge: so the railings of
 * such a bridge are there only while the eye is above its deck, and its piers only while the eye is below it (`Deck`).
 */

export type BridgeStyle = 'arches' | 'red' | 'causeway' | 'vine' | 'walk' | 'moat' | 'harbour' | 'trestle' | 'plank';

export interface Bridge {
  road: ValleyRoad;
  /** From this point of its road to that one, the pieces between them being its deck. */
  from: number;
  to: number;
  /** Whether it goes on past each end (it is a length of a longer bridge). */
  before: boolean;
  after: boolean;
  style: BridgeStyle;
  x: number;
  y: number;
  z: number;
  r: number;
}

/** What a car above a deck runs into, and what a car under it does. */
export interface Deck {
  x: number;
  y: number;
  z: number;
  r: number;
  above: Array<{ thing: Post | Block; x: number }>;
  below: Array<{ thing: Post | Block; x: number }>;
  /** Whether the eye was above it when it was last looked at, and whether it ever was. */
  over: boolean;
  told: boolean;
}

const LENGTH = 16;
/** No pier goes further down than this: the floor of the sea is flat from there. */
const DEEPEST = -27;

function styleOf(road: ValleyRoad, x: number, z: number, points: number): BridgeStyle {
  if (road.name === 'The great avenue') return 'arches';
  if (road.name === 'The valley ring') return x < -1100 ? 'red' : z > 280 ? 'causeway' : 'trestle';
  if (road.name === 'Over the vine bridge') return 'vine';
  if (road.name === 'Along the canal') return 'walk';
  if (road.name === 'The long bridge' || road.name === 'The harbour bridge') return 'harbour';
  if (Math.hypot(x, z + 1080) < 320) return 'moat';
  return points > 8 ? 'trestle' : 'plank';
}

export function findBridges(land: ValleyLand): Bridge[] {
  const out: Bridge[] = [];
  for (const road of land.roads) {
    const n = road.x.length;
    for (let i = 0; i < n; i++) {
      if (road.on[i] !== ON_BRIDGE) continue;
      let j = i;
      while (j + 1 < n && road.on[j + 1] === ON_BRIDGE) j++;
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, j + 1)];
      const mid = (a + b) >> 1;
      const style = styleOf(road, road.x[mid], road.z[mid], b - a);
      const lengths = Math.max(1, Math.round((b - a) / LENGTH));
      for (let k = 0; k < lengths; k++) {
        const from = a + Math.round(((b - a) * k) / lengths);
        const to = a + Math.round(((b - a) * (k + 1)) / lengths);
        const m = (from + to) >> 1;
        const r = Math.max(Math.hypot(road.x[from] - road.x[m], road.z[from] - road.z[m]), Math.hypot(road.x[to] - road.x[m], road.z[to] - road.z[m])) + road.width / 2;
        out.push({ road, from, to, before: k > 0, after: k < lengths - 1, style, x: road.x[m], y: road.y[m], z: road.z[m], r });
      }
      i = j;
    }
  }
  return out;
}

interface Look {
  planks: Paint;
  side: Paint;
  post: Paint;
  rail: Paint;
  /** The big posts' caps. */
  cap: Paint | null;
  high: number;
  thick: number;
  /** Metres between two of its supports. */
  spans: number;
  legs: Paint;
}
const LOOKS: Record<BridgeStyle, Look> = {
  arches: { planks: C.deck, side: C.timber, post: C.timber, rail: C.timberPale, cap: C.bronze, high: 1.08, thick: 0.3, spans: 1e9, legs: C.stone },
  red: { planks: C.deckOld, side: C.red, post: C.red, rail: C.red, cap: C.bronze, high: 1.15, thick: 0.3, spans: 9, legs: C.redDeep },
  causeway: { planks: C.earth, side: C.stonePale, post: C.stone, rail: C.timberPale, cap: null, high: 0.86, thick: 0.34, spans: 12, legs: C.stoneDark },
  vine: { planks: C.deckOld, side: C.bark, post: C.bark, rail: C.vine, cap: null, high: 1.25, thick: 0.2, spans: 1e9, legs: C.bark },
  walk: { planks: C.deckOld, side: C.timber, post: C.timber, rail: C.rope, cap: null, high: 0.82, thick: 0.18, spans: 12, legs: C.timberDark },
  moat: { planks: C.deck, side: C.timberDark, post: C.timberDark, rail: C.timberDark, cap: C.bronze, high: 1.0, thick: 0.26, spans: 9, legs: C.timberDark },
  harbour: { planks: C.deckOld, side: C.timberDark, post: C.timberDark, rail: C.timber, cap: null, high: 1.0, thick: 0.28, spans: 12, legs: C.timberDark },
  trestle: { planks: C.deck, side: C.timber, post: C.timber, rail: C.timberPale, cap: null, high: 1.0, thick: 0.28, spans: 12, legs: C.timber },
  plank: { planks: C.deck, side: C.timber, post: C.timber, rail: C.timberPale, cap: null, high: 0.86, thick: 0.24, spans: 9, legs: C.timber },
};
/** Where two decks lie over each other the wider road's is on top, by this much for each kind. */
const LIFT = { highway: 0.05, road: 0.042, street: 0.034, cut: 0.024 };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The line of a road, and the way across it at each point. */
function lineOf(road: ValleyRoad, k: number): { x: number; y: number; z: number; sx: number; sz: number } {
  const n = road.x.length;
  const way = (i: number): [number, number] => {
    const [dx, dz] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
    const long = Math.hypot(dx, dz) || 1;
    return [dx / long, dz / long];
  };
  const a = way(Math.min(n - 2, Math.max(0, k - 1)));
  const b = way(Math.min(n - 2, k));
  // (Stretched at a corner, so that the edge stays as far off as it is along the straight.)
  const [mx, mz] = [a[0] + b[0], a[1] + b[1]];
  const long2 = (mx * mx + mz * mz) / 2 || 1;
  return { x: road.x[k], y: road.y[k], z: road.z[k], sx: -mz / long2, sz: mx / long2 };
}

/** Whether another road runs in over the edge of this one here. */
function joins(land: ValleyLand, road: ValleyRoad, x: number, y: number, z: number): boolean {
  const at = land.roadAt(x, z, 16, (other) => other !== road);
  return at !== null && at.far < at.road.width / 2 + ValleyLand.RAIL + 0.3 && Math.abs(at.y - y) < 2.4;
}

/** Build a length of a bridge. `decks` is told of what the car runs into, the first time. */
export function* buildBridge(k: Kit, land: ValleyLand, b: Bridge, decks: Deck[] | null): Generator<void> {
  const { road } = b;
  const look = LOOKS[b.style];
  const half = road.width / 2 + ValleyLand.RAIL;
  const lift = LIFT[road.kind];
  k.stand(0, 0, 0);
  const points: Array<ReturnType<typeof lineOf>> = [];
  for (let i = b.from; i <= b.to; i++) points.push(lineOf(road, i));
  // It runs on into the land a little at both ends, and down into it, so that no gap shows.
  // (Under a wheeled road that is a stone sill, straight across and a hair higher than the ground: where the land falls to one
  // side, planks came out from under it along a slant, and the bridge seemed to begin crooked.)
  const sill = b.style !== 'causeway' && b.style !== 'vine' && b.style !== 'walk' && b.style !== 'red' && road.width > 7;
  const on = (p: ReturnType<typeof lineOf>, q: ReturnType<typeof lineOf>) => {
    const long = Math.hypot(p.x - q.x, p.z - q.z) || 1;
    return { x: p.x + ((p.x - q.x) / long) * (sill ? 0.95 : 1.8), y: p.y - (sill ? 0.01 : lift + 0.1), z: p.z + ((p.z - q.z) / long) * 1.8, sx: p.sx, sz: p.sz };
  };
  const first = points[0];
  const last = points[points.length - 1];
  if (!b.before) points.unshift(on(first, points[1]));
  if (!b.after) points.push(on(last, points[points.length - 2]));
  let clear = 0;
  for (const p of points) clear = Math.max(clear, p.y - land.height(p.x, p.z));
  /** A car can go under it. */
  const high = clear > 3.4;
  const deck: Deck | null = decks && high ? { x: b.x, y: b.y, z: b.z, r: b.r, above: [], below: [], over: true, told: false } : null;

  // ---- What is walked on, its edges, and its underside.
  const at = (i: number, t: number, side: number, up: number): Point => {
    const [p, q] = [points[i], points[i + 1]];
    return [mix(p.x + p.sx * side, q.x + q.sx * side, t), mix(p.y, q.y, t) + up, mix(p.z + p.sz * side, q.z + q.sz * side, t)];
  };
  let along = 0;
  /** Metres from the start of this length to each point. */
  const upTo = [0];
  for (let i = 0; i + 1 < points.length; i++) upTo.push((along += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z)));
  for (let i = 0; i + 1 < points.length; i++) {
    const long = upTo[i + 1] - upTo[i];
    if (long < 0.05) continue;
    if (b.style === 'causeway') {
      // Beaten earth between two edges of stone.
      const inner = half - 0.9;
      // (Two lines of wheels each way, worn darker, whose edges wander: they are what goes by under a fast car.)
      const wander = (j: number, line: number) => (chance(points[j].x + line * 3.1, points[j].z, line) - 0.5) * 0.5;
      const lines = [-inner, ...[-0.66, -0.25, 0.25, 0.66].flatMap((share) => [share * inner - 0.42, share * inner + 0.42]), inner];
      const edge = (j: number, line: number) => (line % (lines.length - 1) ? lines[line] + wander(j, line) : lines[line]);
      for (let line = 0; line + 1 < lines.length; line++) {
        const [a0, a1, b0, b1] = [edge(i, line), edge(i + 1, line), edge(i, line + 1), edge(i + 1, line + 1)];
        k.quad(at(i, 0, b0, lift), at(i, 1, b1, lift), at(i, 1, a1, lift), at(i, 0, a0, lift), line % 2 ? C.rut : look.planks);
      }
      for (const s of [1, -1]) {
        const [o, q] = s > 0 ? [half, inner] : [-inner, -half];
        k.quad(at(i, 0, o, lift), at(i, 1, o, lift), at(i, 1, q, lift), at(i, 0, q, lift), look.side, i % 2 ? 0.94 : 1.02);
      }
    } else if (sill && ((i === 0 && !b.before) || (i + 2 === points.length && !b.after))) {
      const [up, end] = [lift + 0.012, i === 0 && !b.before ? 0 : 1];
      // Long stones side by side, and their face where the land lies lower than they do.
      const stones = Math.round(half);
      for (let j = 0; j < stones; j++) {
        const [l, r] = [half * (1 - (2 * (j + 1)) / stones), half * (1 - (2 * j) / stones)];
        const shade = 0.74 + 0.16 * chance(b.x + i, b.z, j);
        k.quad(at(i, 0, r, up), at(i, 1, r, up), at(i, 1, l, up), at(i, 0, l, up), C.stonePale, shade);
        if (end) k.quad(at(i, 1, r, -0.8), at(i, 1, l, -0.8), at(i, 1, l, up), at(i, 1, r, up), C.stone, shade);
        else k.quad(at(i, 0, l, -0.8), at(i, 0, r, -0.8), at(i, 0, r, up), at(i, 0, l, up), C.stone, shade);
      }
      for (const s of [1, -1]) k.quad(at(i, s > 0 ? 0 : 1, s * half, -0.8), at(i, s > 0 ? 1 : 0, s * half, -0.8), at(i, s > 0 ? 1 : 0, s * half, up), at(i, s > 0 ? 0 : 1, s * half, up), C.stone, 0.96);
      continue;
    } else {
      const planks = Math.max(1, Math.round(long / (b.style === 'vine' ? 0.6 : 0.85)));
      for (let j = 0; j < planks; j++) {
        const [t0, t1] = [j / planks, (j + 1) / planks];
        // (Between the vine bridge's boards one sees down, and under the others a little light falls through: when snow lies on
        // them, that is what still says that they are planks. Close over the ground they lie tight, or bright earth would shine up.)
        const gap = b.style === 'vine' ? 0.16 : b.style === 'arches' || (b.style !== 'walk' && points[i].y - land.height(points[i].x, points[i].z) > 1.2) ? 0.09 : 0;
        k.quad(at(i, t0, half, lift), at(i, t1 - gap * (t1 - t0), half, lift), at(i, t1 - gap * (t1 - t0), -half, lift), at(i, t0, -half, lift), look.planks, 0.84 + 0.2 * chance(points[i].x, points[i].z, j));
      }
    }
    const deep = b.style === 'causeway' ? 0.95 : b.style === 'vine' ? 0.35 : 0.62;
    if (clear > 0.7) {
      if (b.style !== 'arches') k.quad(at(i, 0, -half, -deep), at(i, 1, -half, -deep), at(i, 1, half, -deep), at(i, 0, half, -deep), C.timberDark, 0.8);
      k.quad(at(i, 0, half, -deep), at(i, 1, half, -deep), at(i, 1, half, lift), at(i, 0, half, lift), look.side, 0.92);
      k.quad(at(i, 1, -half, -deep), at(i, 0, -half, -deep), at(i, 0, -half, lift), at(i, 1, -half, lift), look.side, 0.92);
    }
    if (i % 4 === 3) yield;
  }

  // ---- The railings: posts every three metres and two rails, but not where another road comes in.
  const post = (p: Point, big: boolean) => {
    const t = look.thick;
    if (b.style === 'vine' || b.style === 'walk') k.rod(look.post, t * 0.6, t * 0.5, look.high + (big ? 0.5 : 0), p[0], p[1], p[2], 5, true);
    else {
      const w = big ? t * 1.35 : t * 0.75;
      const h = look.high + (big ? 0.24 : 0.02);
      k.box(look.post, w, h, w, p[0], p[1], p[2], turn);
      if (big && look.cap) {
        k.rod(look.cap, w * 0.42, w * 0.6, 0.2, p[0], p[1] + h, p[2], 6, false);
        k.rod(look.cap, w * 0.6, 0.02, 0.24, p[0], p[1] + h + 0.2, p[2], 6, false);
      } else if (big) k.taper(look.post, w * 1.25, w * 1.25, w * 0.3, w * 0.3, 0.14, p[0], p[1] + h, p[2], turn);
    }
  };
  let turn = 0;
  const rails = half - 0.26;
  for (const s of [1, -1]) {
    /** Where the straight run of railing that is being walked along began, for what the car runs into. */
    let run: { from: Point; to: Point } | null = null;
    const endRun = () => {
      if (run && decks) {
        const [dx, dz] = [run.to[0] - run.from[0], run.to[2] - run.from[2]];
        const block = k.stopBox((run.from[0] + run.to[0]) / 2, (run.from[2] + run.to[2]) / 2, 0.2, Math.hypot(dx, dz) / 2, alongRoad(dx, dz));
        if (block && deck) deck.above.push({ thing: block, x: block.x });
      }
      run = null;
    };
    let wasOpen = true;
    for (let i = 0; i + 1 < points.length; i++) {
      const long = upTo[i + 1] - upTo[i];
      if (long < 0.5) continue;
      const parts = Math.max(1, Math.round(long / 3));
      turn = alongRoad(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z);
      for (let j = 0; j < parts; j++) {
        const [t0, t1] = [j / parts, (j + 1) / parts];
        const [p, q] = [at(i, t0, s * rails, lift), at(i, t1, s * rails, lift)];
        const m = at(i, (t0 + t1) / 2, s * (rails + 0.3), lift);
        const open = joins(land, road, m[0], m[1], m[2]);
        if (open) {
          if (!wasOpen) post(p, true);
          endRun();
          wasOpen = true;
          continue;
        }
        const ends = wasOpen && !(i === 0 && b.before);
        post(p, ends || (look.cap !== null && j === 0 && i % 2 === 0));
        wasOpen = false;
        const last = i + 2 === points.length && j === parts - 1;
        if (last && !b.after) post(q, true);
        const lean = i % 2 ? 0.96 : 1.03;
        if (b.style === 'vine' || b.style === 'walk') {
          // Ropes that sag from post to post.
          const deep = b.style === 'vine' ? 0.16 : 0.12;
          const mid = (up: number): Point => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + up - deep, (p[2] + q[2]) / 2];
          for (const up of b.style === 'vine' ? [look.high - 0.08, 0.62] : [look.high - 0.1]) {
            const [a, c]: [Point, Point] = [[p[0], p[1] + up, p[2]], [q[0], q[1] + up, q[2]]];
            k.rail(look.rail, a, mid(up), 0.1, 0.1, lean);
            k.rail(look.rail, mid(up), c, 0.1, 0.1, 1);
          }
          if (b.style === 'vine') for (const t of [0.25, 0.5, 0.75]) k.rail(C.vine, [mix(p[0], q[0], t), p[1] - 0.05, mix(p[2], q[2], t)], [mix(p[0], q[0], t + 0.05), p[1] + look.high - 0.2, mix(p[2], q[2], t + 0.05)], 0.07, 0.05, 0.8);
        } else {
          const w = look.thick * 0.62;
          k.rail(look.rail, [p[0], p[1] + look.high - 0.2, p[2]], [q[0], q[1] + look.high - 0.2, q[2]], w * 1.2, 0.17, lean);
          k.rail(look.rail, [p[0], p[1] + look.high * 0.42, p[2]], [q[0], q[1] + look.high * 0.42, q[2]], w * 0.7, 0.13, lean * 0.95);
        }
        // What the car runs into: one thin box as far as the railing is straight.
        if (run) {
          const r: { from: Point; to: Point } = run;
          const [dx, dz] = [q[0] - r.from[0], q[2] - r.from[2]];
          const off = Math.abs((r.to[0] - r.from[0]) * dz - (r.to[2] - r.from[2]) * dx) / (Math.hypot(dx, dz) || 1);
          if (off > 0.12 || Math.hypot(dx, dz) > 30) endRun();
        }
        if (run) (run as { from: Point; to: Point }).to = q;
        else run = { from: p, to: q };
      }
      if (i % 3 === 2) yield;
    }
    endRun();
  }
  yield;

  // ---- What holds it up.
  const leg = (x: number, z: number, r: number) => {
    const thing = decks && deck ? k.stopPost(x, z, r) : null;
    if (thing && deck) deck.below.push({ thing, x: thing.x });
    k.undo.push(foamRound(...k.world(x, z), r));
  };
  if (b.style === 'arches') yield* archWorks(k, land, half, leg);
  else if (clear > 1.2 && look.spans < 1e6) {
    const count = Math.max(1, Math.round(along / look.spans));
    for (let j = b.before ? 1 : 0; j <= count; j++) {
      const d = Math.min(along - 0.01, (along * j) / count);
      let i = 0;
      while (i + 2 < upTo.length && upTo[i + 1] < d) i++;
      const t = (d - upTo[i]) / (upTo[i + 1] - upTo[i] || 1);
      const top = at(i, t, 0, -0.55);
      turn = alongRoad(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z);
      const stone = b.style === 'causeway';
      const wide = stone ? 0.8 : road.width > 10 ? 0.5 : 0.36;
      const legs = road.width > 13 ? [-0.86, -0.29, 0.29, 0.86] : road.width > 8 ? [-0.84, 0, 0.84] : [-0.8, 0.8];
      let stands = false;
      for (const share of legs) {
        const p = at(i, t, share * half, -0.55);
        const bed = land.height(p[0], p[2]);
        if (p[1] - bed < 0.7) continue;
        const foot = Math.max(bed - 0.5, DEEPEST);
        // (The outer ones lean out as they go down.)
        k.taper(look.legs, wide * 1.25, wide * 1.25, wide, wide, p[1] - foot, p[0], foot, p[2], turn);
        leg(p[0], p[2], wide * 0.7);
        stands = true;
      }
      if (!stands) continue;
      const [l, r] = [at(i, t, half * 0.98, -0.78), at(i, t, -half * 0.98, -0.78)];
      k.beam(look.legs, l, r, wide * 1.2, 0.42, true, 0.95);
      if (!stone && top[1] - land.height(top[0], top[2]) > 4) {
        const [e, f] = [at(i, t, half * 0.84, -2.9), at(i, t, -half * 0.84, -2.9)];
        k.beam(look.legs, e, f, wide * 0.7, 0.3, false, 0.9);
      }
    }
  }
  // ---- What each has besides.
  if (b.style === 'causeway' || b.style === 'harbour') {
    // Lights along the sea: stone lanterns on the causeway, paper ones on masts on the harbour's bridges.
    const every = b.style === 'causeway' ? 48 : 36;
    for (let d = every / 2; d < along; d += every) {
      let i = 0;
      while (i + 2 < upTo.length && upTo[i + 1] < d) i++;
      const s = Math.round(d / every) % 2 ? 1 : -1;
      const p = at(i, (d - upTo[i]) / (upTo[i + 1] - upTo[i]), s * (half + 0.45), 0);
      if (joins(land, road, p[0], p[1], p[2])) continue;
      if (b.style === 'causeway') {
        k.taper(C.stone, 1, 1, 1.3, 1.3, 1.1, p[0], p[1] - 1.05, p[2], 0, true);
        k.stoneLantern(p[0], p[1] + 0.05, p[2], 2.3, false);
      } else mast(k, p[0], p[1] - 0.6, p[2], 4.4);
    }
  }
  if (b.style === 'vine') {
    // Two tall trunks at each end, and the great vines that hang from them down to the middle.
    for (const [p, q, there] of [[first, last, !b.before], [last, first, !b.after]] as const) {
      if (!there) continue;
      for (const s of [1, -1]) {
        const [x, z] = [p.x + p.sx * s * (half + 0.5), p.z + p.sz * s * (half + 0.5)];
        k.rod(C.bark, 0.55, 0.32, 7.2, x, p.y - 1, z, 7);
        k.stopPost(x, z, 0.55);
        const t = 0.44;
        const mid: Point = [mix(p.x, q.x, t) + q.sx * s * half, mix(p.y, q.y, t) + 1.25, mix(p.z, q.z, t) + q.sz * s * half];
        for (const up of [5.9, 5.2]) k.rope([x, p.y + up, z], mid, 1.1, up > 5.5 ? 0.24 : 0.16, 0, C.vine);
        // From the upper one others hang down to the rail, so that the bridge is seen to hang.
        for (let i = 1; i < 8; i++) {
          const f = i / 8;
          const [hx, hy, hz] = [mix(x, mid[0], f), mix(p.y + 5.9, mid[1], f) - 4.4 * f * (1 - f), mix(z, mid[2], f)];
          const rail = mix(p.y, q.y, t * f) + 1.2;
          if (hy - rail < 0.5) continue;
          // (The great vine comes in from the trunk, which stands half a metre further out than the rail.)
          k.beam(C.vine, [hx - p.sx * s * 0.5 * (1 - f), rail - 0.1, hz - p.sz * s * 0.5 * (1 - f)], [hx, hy, hz], 0.11, 0.11, false);
        }
      }
      k.rope([p.x - p.sx * (half + 0.5), p.y + 5.6, p.z - p.sz * (half + 0.5)], [p.x + p.sx * (half + 0.5), p.y + 5.6, p.z + p.sz * (half + 0.5)], 0.5, 0.2, 4, C.vine);
      yield;
    }
  }
  if (b.style === 'arches') archLamps(k, land, half), underArch(k, land, half);
  if (b.style === 'arches' || b.style === 'red') {
    // Lamps at the four corners of the grand ones.
    for (const p of [first, last]) for (const s of [1, -1]) k.stoneLantern(p.x + p.sx * s * (half + 1.6), Math.max(p.y, land.height(p.x + p.sx * s * (half + 1.6), p.z + p.sz * s * (half + 1.6))) - 0.1, p.z + p.sz * s * (half + 1.6), 3.4, decks !== null);
  }
  if (deck) decks!.push(deck);
}

/** A paper lantern on a mast with an arm. */
export function mast(k: Kit, x: number, y: number, z: number, high: number): void {
  k.box(C.timberDark, 0.2, high, 0.2, x, y, z);
  k.box(C.timberDark, 1.1, 0.12, 0.12, x, y + high - 0.3, z, 0, true);
  k.taper(C.timberDark, 0.5, 0.5, 0.1, 0.1, 0.2, x, y + high, z);
  for (const s of [1, -1]) k.paperLantern(x + s * 0.42, y + high - 1.05, z, 0.24, 0.72, 7);
}

/** All the bridges as they are from far off: a plain deck on plain piers. */
export function* farBridges(k: Kit, land: ValleyLand, bridges: Bridge[]): Generator<void> {
  k.stand(0, 0, 0);
  const five = bridges.find((b) => b.style === 'arches');
  if (five) farArches(k, land, five.road.width / 2 + ValleyLand.RAIL);
  yield;
  for (const b of bridges) {
    if (b.road.width < 7 && b.style !== 'vine') continue;
    const look = LOOKS[b.style];
    const half = b.road.width / 2 + 0.3;
    for (let i = b.from; i < b.to; i += 3) {
      const [p, q] = [lineOf(b.road, i), lineOf(b.road, Math.min(b.to, i + 3))];
      const at = (o: typeof p, s: number, up: number): Point => [o.x + o.sx * half * s, o.y + up, o.z + o.sz * half * s];
      k.quad(at(p, 1, -0.1), at(q, 1, -0.1), at(q, -1, -0.1), at(p, -1, -0.1), look.planks);
      if (Math.max(p.y - land.height(p.x, p.z), q.y - land.height(q.x, q.z)) < 1.5) continue;
      k.quad(at(p, 1, -0.55), at(q, 1, -0.55), at(q, 1, -0.1), at(p, 1, -0.1), look.side);
      k.quad(at(q, -1, -0.55), at(p, -1, -0.55), at(p, -1, -0.1), at(q, -1, -0.1), look.side);
      const bed = Math.max(DEEPEST, land.height(p.x, p.z) - 0.3);
      if (p.y - bed > 2.5 && b.style !== 'vine') k.taper(look.legs, half * 1.5, 0.5, half * 1.5, 0.5, p.y - 0.6 - bed, p.x, bed, p.z, alongRoad(q.x - p.x, q.z - p.z));
    }
    yield;
  }
}
