import * as THREE from 'three';
import type { Dust } from '../car/dust';
import type { Block, LabDrive, Post } from '../car/labDrive';
import type { Footprint } from './builder';
import { DARK, PAPER, SHARD, type Pieces } from './pieces';
import type { PartKind, Ring, Thing, Things } from './things';
import { trouble as theTrouble, type Trouble } from './trouble';
import { wreck, type Blow } from './wreckage';

/**
 * Things break. This is the part that runs while the car is driven: it decides whether what the car has touched
 * gives way, and when it does, takes the thing out of the town, throws its pieces and counts the trouble.
 *
 * What can break was marked while the town was made (things.ts). Breaking a thing is three small acts. Its corners
 * in the town's joined meshes are folded onto one point, which draws nothing, and only those stretches of the meshes
 * are sent to the graphics chip again: the town stays the few dozen meshes it was. Its circle is taken off the list
 * the car is kept out of, so it never stops the car again. And its pieces are thrown (wreckage.ts, pieces.ts).
 *
 * The car meets a thing in two ways. The drive keeps the car out of circles and boxes as one circle of its own
 * (labDrive.ts), and asks here before it stops the car on anything that might give way. But the car is longer than
 * that circle, and in a slide its tail swings wide of it: so each frame the car's own outline is also laid over the
 * things near it, and whatever a corner of it is moving into fast enough breaks too. A tail swung through a row of
 * barrels clears the row.
 *
 * Nothing breaks below a walking pace: the car is stopped, as it always was. What will not break at any speed was
 * never marked: stone, the well, the watch tower, a house.
 *
 * A house's wall always stops the car. But the car's nose goes a little way into a wall before the car's circle is
 * stopped by the building's box, and where that is a paper screen in the building's front, the paper is torn there:
 * a ragged hole is stuck on the wall, and stays.
 *
 * A town is there from beginning to end. A valley is not: what stands along its streets is made ahead of the car and let
 * go behind it (valley/dress.ts). So things can be taken in and dropped again by LOADS, a piece of ground at a time, and
 * only the loads near the car are looked at. The town is one load, always near.
 */

/**
 * For each kind of part: how fast it must be hit to break (metres a second), what it weighs (kilograms, near
 * enough), and what breaking it is worth in trouble (trouble.ts: ten fill a mark).
 */
const KINDS: Record<PartKind, [needs: number, weighs: number, worth: number]> = {
  barrel: [3.5, 60, 2],
  pails: [3.5, 12, 2],
  tub: [3.5, 45, 2],
  bucket: [2, 4, 1],
  cask: [3.5, 45, 2],
  bale: [3, 30, 1],
  crate: [3.5, 35, 2],
  cart: [5, 110, 5],
  lantern: [2, 1, 1],
  curtain: [2, 1, 0],
  banner: [2.5, 6, 2],
  sign: [2, 8, 0],
  firewood: [3.5, 70, 2],
  ladder: [2.5, 10, 1],
  broom: [2, 1, 1],
  pine: [2.5, 12, 1],
  trough: [4, 70, 2],
  bench: [3.5, 20, 2],
  tray: [2, 1, 1],
  parasol: [3, 8, 2],
  fence: [5, 60, 2],
  stack: [3, 45, 3],
  post: [6, 35, 2],
  leanto: [6, 0, 12],
  shed: [9, 450, 15],
  // (Hardly more than a walking pace: it stops nobody, and below that the car would go through it like a ghost.)
  rail: [1.4, 6, 0],
  snow: [1.4, 60, 0],
};
/** What a kind is called when the trouble is told of it, where that is not its own name. */
const CALLED: Partial<Record<PartKind, string>> = { leanto: 'lean-to', pails: 'rain barrel', pine: 'pot', stack: 'straw stack', rail: 'fence' };

/** The car pays for what it breaks out of the square of its speed: this much for each kilogram. A barrel at 6 m/s costs it 1 m/s, at 18 m/s 0.3. */
const PER_KILO = 0.18;
/** And however heavy the thing, it is left with at least this share of its speed: it breaks through, it is not stopped. */
const KEEPS = 0.6;
/**
 * Where a street is raced down and nobody stands in it, what is heavy has to be felt, or there is no reason to steer round
 * it (`felt` below: the valley asks for it). Each part of these kinds takes this share of the speed the car comes with,
 * all of it from HEAVY_FROM metres a second on, and the thing as a whole no more than HEAVY_MOST. What is not listed (a basket, a bench, an
 * umbrella, cloth) costs what it weighs and no more: that is the fun of it. (A length of roadside fence weighs nothing to
 * speak of, but it stands where the road ends, and has to say so: some two kilometres an hour each, and a slide that goes wide takes three or four.)
 */
const HEAVY: Partial<Record<PartKind, number>> = { cart: 0.13, firewood: 0.08, cask: 0.045, trough: 0.05, crate: 0.04, bale: 0.03, barrel: 0.03, stack: 0.06, rail: 0.03, snow: 0.05 };
const HEAVY_MOST = 0.18;
const HEAVY_FROM = 14;
/** And it throws the nose this far aside, radians, for the whole of its speed: about two degrees for a cart. */
const SHOVES = 0.25;
/** Pushed against for this long at full throttle, seconds, a thing gives way however slowly the car goes (`felt` again). */
const PUSHED = 0.3;
/** A thing brushed in passing is hit this hard, as a share of the car's whole speed, if that is more than its speed straight into it. */
const GRAZE = 0.6;
/** The car's own outline, from its middle: to its nose and tail, and to each side. And how high it reaches. */
const HALF_LONG = 2.12;
const HALF_WIDE = 0.86;
const REACHES = 1.45;
/** Paper tears when the nose goes into it at this speed or more; a tear is this wide and this high, its middle this far up the wall; and two are never nearer than this. */
const TEARS_AT = 3;
const TEAR_WIDE = 0.95;
const TEAR_HIGH = 0.8;
const TEAR_UP = 1.2;
const TEARS_APART = 0.75;
/** What a torn screen is worth in trouble. */
const A_TEAR = 1;

/** Paper screens in the front of a building: where the front wall stands, and which stretches of it are paper the car's nose can tear. */
export interface Screen {
  /** The middle of the front wall, on the ground, and how high the ground is there. */
  x: number;
  z: number;
  y: number;
  /** The way the wall looks, radians, as a building is turned: 0 looks toward +z. */
  angle: number;
  /** The stretches of paper: the middle of each along the wall, from the wall's own middle, and how wide it is. */
  paper: Array<{ x: number; width: number }>;
}

/** A thing as it is kept while the car is driven. */
interface Live {
  thing: Thing;
  needs: number;
  weighs: number;
  worth: number;
  what: string;
  /** The share of the car's speed it takes besides, if it is heavy. */
  heavy: number;
  /** How many things hold it up, and how many of them are gone. */
  held: number;
  gone: number;
  /** What comes down with it. */
  with: Live[];
  /** Its box as the drive has it, if it has one. */
  block: Block | null;
  /** Where the car's outline can find it: its own circles, or for a thing that is a box, the circle that fits inside the box. */
  found: Ring[];
  /** Its corners as they were, kept from the moment it broke, so that it can be mended. */
  were: Float32Array[];
  /** Whoever handed it over, if he wants to know when it breaks. */
  tell?: (thing: Thing) => void;
}

/** A paper screen as it is kept while the car is driven. */
interface LiveScreen extends Screen {
  cos: number;
  sin: number;
  turned: THREE.Quaternion;
  torn: number[];
}

/** The things of one piece of ground, taken in and dropped together. */
export interface Load {
  things: Thing[];
  /** (A screen that is dropped and taken in again, as the same object, is still torn where it was.) */
  screens?: Screen[];
  /** The middle of the ground, and how far from it any of them is. Left out, it is always near. */
  x?: number;
  z?: number;
  reach?: number;
  /** Told when one of them breaks: for whoever draws them some other way than with corners in a mesh, and has to take them out of sight himself. */
  broke?: (thing: Thing) => void;
}
interface LiveLoad {
  load: Load;
  lives: Live[];
  screens: LiveScreen[];
  /** Its circles are on `posts`, and are kept there and taken off by what is done here: the town's. */
  listed: boolean;
}

export interface Breaking {
  /** The boxes the car is kept out of, in place of the buildings' own: give these to the drive. */
  blocks: Block[];
  /** Everything that can break, for run files and for whoever else breaks things. */
  things: readonly Thing[];
  /** Once a frame, after the drive has moved the car. */
  update(dt: number): void;
  /** Break a thing, as if hit by something going this fast over the ground; or with no blow, as if it had only fallen down. */
  smash(thing: Thing, blow?: Blow | null): void;
  /** How many things are broken, and how many tears there are in paper screens. */
  broken(): number;
  torn(): number;
  /**
   * More things that can break, for as long as they are there. Whoever hands them over has made them, and sees to it that
   * the car is kept out of their circles, and out of a broken one's no longer (`onBroken`). A thing marked `broken` is
   * taken in as broken: it stands no more, holds nothing up and cannot break again.
   */
  take(load: Load): void;
  /** Those things are not there any more. */
  drop(load: Load): void;
  /** Put everything back as it was made, and tidy every piece away. (The trouble is left as it is.) */
  mend(): void;
}

export interface BreakingNeeds {
  things: Things;
  /** The plan's own lists: circles are added to the one and taken from it as things break. */
  posts: Ring[];
  footprints: Footprint[];
  drive: LabDrive;
  pieces: Pieces;
  dust?: Dust | null;
  trouble?: Pick<Trouble, 'add'>;
  /** What is heavy is felt, and what can break does so too when it is only pushed against for a moment. */
  felt?: boolean;
  /** How high the ground is, where it is not all at 0. */
  ground?: (x: number, z: number) => number;
  /** Told of every thing as it breaks. */
  onBroken?: (thing: Thing) => void;
}

export function makeBreaking({ things, posts, footprints, drive, pieces, dust = null, trouble = theTrouble, ground = () => 0, felt = false, onBroken }: BreakingNeeds): Breaking {
  const loads: LiveLoad[] = [];
  const byThing = new Map<Thing, Live>();
  /** Whose each circle and each box is: asked only when the car touches one. */
  const owner = new Map<Post | Block, Live>();
  const lively = (thing: Thing): Live => {
    let needs = 0;
    let weighs = 0;
    let worth = 0;
    let heavy = 0;
    let most = -1;
    let what = '';
    let heaviest = -1;
    for (const part of thing.parts) {
      const [partNeeds, partWeighs, partWorth] = KINDS[part.kind];
      needs = Math.max(needs, partNeeds);
      weighs += partWeighs;
      worth += partWorth;
      if (felt) heavy = Math.min(HEAVY_MOST, heavy + (HEAVY[part.kind] ?? 0));
      // (It is called after what is worth most in it, or of two the same the heavier: a cart with bales on it is a cart.)
      if (partWorth > most || (partWorth === most && partWeighs > heaviest)) {
        most = partWorth;
        heaviest = partWeighs;
        what = CALLED[part.kind] ?? part.kind;
      }
    }
    const live: Live = { thing, needs, weighs, worth, what, heavy, held: 0, gone: 0, with: [], block: null, found: thing.rings, were: [] };
    byThing.set(thing, live);
    return live;
  };
  /** Out of sight: every corner of it, in every mesh it has corners in, goes to where its first corner is. */
  const hide = ({ thing, were }: Live) => {
    for (const span of thing.spans) {
      const corners = span.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const array = corners.array as Float32Array;
      const from = span.start * 3;
      const to = from + span.count * 3;
      were.push(array.slice(from, to));
      for (let i = from + 3; i < to; i += 3) {
        array[i] = array[from];
        array[i + 1] = array[from + 1];
        array[i + 2] = array[from + 2];
      }
      corners.addUpdateRange(from, to - from);
      corners.needsUpdate = true;
    }
  };
  const taken = (load: Load, listed: boolean): LiveLoad => {
    const lives = load.things.map(lively);
    for (const live of lives) {
      const thing = live.thing;
      live.tell = load.broke;
      const over = thing.of ? byThing.get(thing.of) : undefined;
      if (over) {
        over.with.push(live);
        if (thing.holds) {
          over.held++;
          if (thing.broken) over.gone++;
        }
      }
      if (thing.broken) hide(live);
      if (thing.slight) continue;
      for (const ring of thing.rings) {
        ring.soft = true;
        owner.set(ring, live);
      }
    }
    const all = { load, lives, screens: (load.screens ?? []).map(liveScreen), listed };
    loads.push(all);
    return all;
  };
  /** Screens that have been torn: remembered for as long as whoever made them keeps them. */
  let tornAt = new WeakMap<Screen, number[]>();
  const liveScreen = (screen: Screen): LiveScreen => {
    const cos = Math.cos(screen.angle);
    const sin = Math.sin(screen.angle);
    // (A tear lies on the wall as a piece lies on the ground: its own up is the way the wall looks.)
    const turned = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(cos, 0, -sin), new THREE.Vector3(sin, 0, cos), new THREE.Vector3(0, -1, 0)));
    const torn = tornAt.get(screen) ?? [];
    tornAt.set(screen, torn);
    return { ...screen, cos, sin, turned, torn };
  };
  // The town, taken in once and for good. Its paper screens are in the fronts of its buildings.
  const screens: Screen[] = footprints
    .filter((f) => f.front?.bays.some((bay) => bay.kind === 'shoji'))
    .map((f) => {
      const front = f.front!;
      const out = front.d / 2 - front.forward;
      return { x: f.x + Math.sin(f.angle) * out, z: f.z + Math.cos(f.angle) * out, y: 0, angle: f.angle, paper: front.bays.filter((bay) => bay.kind === 'shoji') };
    });
  if (things.all.length || screens.length) {
    const listed = new Set<Ring>(posts);
    // (What stood under a lean-to had no circle of the plan's: the building's box was round it. It has its own now.)
    for (const { thing } of taken({ things: things.all, screens }, true).lives) if (!thing.slight) for (const ring of thing.rings) if (!listed.has(ring)) posts.push(ring);
  }
  // The boxes. A shed's can give way. A building with a lean-to is kept out of by its walls alone, where its box
  // took in the lean-to: the posts and the goods under it have circles of their own now, and can be driven through.
  const blocks: Block[] = footprints.map((f) => {
    const live = f.thing ? byThing.get(f.thing) : undefined;
    if (live) {
      live.block = { x: f.x, z: f.z, halfW: f.halfW, halfD: f.halfD, angle: f.angle, soft: true };
      live.found = [{ x: f.x, z: f.z, radius: Math.min(f.halfW, f.halfD) }];
      owner.set(live.block, live);
      return live.block;
    }
    const forward = f.front?.leanTo ? f.front.forward : 0;
    if (!forward) return f;
    return { x: f.x - Math.sin(f.angle) * forward, z: f.z - Math.cos(f.angle) * forward, halfW: f.halfW, halfD: f.halfD - forward, angle: f.angle };
  });

  /** Whether anything of a load is near enough to the car to be touched. */
  const isNear = ({ load: { x = 0, z = 0, reach = Infinity } }: LiveLoad) => Math.hypot(x - drive.x, z - drive.z) < reach + 14;

  let tears = 0;
  const turned = new THREE.Quaternion();
  const roll = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);

  let count = 0;
  /** Circles and boxes of broken things are still on the drive's lists until the frame is over. */
  let stale = false;
  // (Its own run of chance, so a break throws the same pieces each time it is played for a picture.)
  let seed = 7919;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** How the car is moving over the ground and turning, from where it was a frame ago. */
  const going = { x: 0, z: 0, turn: 0, known: false, wasX: 0, wasZ: 0, wasHeading: 0 };
  const blow: Blow = { vx: 0, vz: 0 };

  const smash = (live: Live, by: Blow | null, counted = true) => {
    const thing = live.thing;
    if (thing.broken) return;
    thing.broken = true;
    count++;
    stale = true;
    hide(live);
    const foot = ground(thing.x, thing.z);
    for (const part of thing.parts) wreck(pieces, part, by, chance, foot);
    if (dust) {
      // (A puff or two where it stood; more for what is big.)
      const puffs = Math.min(5, 1 + Math.round(live.weighs / 40));
      for (let i = 0; i < puffs; i++) {
        const ring = thing.rings.length ? thing.rings[i % thing.rings.length] : null;
        const wide = ring ? ring.radius : 1.5;
        dust.puff((ring?.x ?? thing.x) + (chance() - 0.5) * wide * 1.6, foot + 0.25 + chance() * 0.3, (ring?.z ?? thing.z) + (chance() - 0.5) * wide * 1.6, 1.2 + Math.min(1.6, live.weighs / 60) * chance());
      }
    }
    // (What only came down with something else is not counted again.)
    if (counted) trouble.add(live.worth, thing.x, thing.z, live.what);
    onBroken?.(thing);
    live.tell?.(thing);
    // What it held up loses a prop, and comes down when half of them are gone. What stood on it or under it comes
    // down with it, quietly: it was not hit.
    const over = thing.of ? byThing.get(thing.of) : undefined;
    if (over && thing.holds && !over.thing.broken && ++over.gone * 2 >= over.held) smash(over, by && { vx: by.vx * 0.2, vz: by.vz * 0.2 });
    for (const other of live.with) smash(other, null, false);
  };

  /** What the car is left with after breaking something, as a share of its speed. */
  const leaves = ({ weighs, heavy }: Live, speed: number): number => {
    if (speed < 0.1) return 1;
    const kept = Math.sqrt(Math.max(speed * speed - weighs * PER_KILO, (KEEPS * speed) ** 2)) / speed;
    return Math.min(kept, 1 - heavy * Math.min(1, speed / HEAVY_FROM));
  };
  /** Something heavy throws the nose away from the side it was hit on: harder the further off to that side it was. */
  const shoved = ({ thing, heavy }: Live, speed: number) => {
    if (!heavy) return;
    const left = -(thing.x - drive.x) * Math.cos(drive.heading) + (thing.z - drive.z) * Math.sin(drive.heading);
    drive.heading -= Math.sign(left) * Math.max(0.4, Math.min(1, Math.abs(left) / HALF_WIDE)) * SHOVES * heavy * Math.min(1, speed / HEAVY_FROM);
  };

  drive.gives = (obstacle, into, speed) => {
    const live = owner.get(obstacle);
    if (!live) return -1;
    // (Already broken, and not yet off the list: there is nothing there.)
    if (live.thing.broken) return 1;
    // (Leant on for a moment with the pedal down, it goes over: it would be a wall otherwise, to a car without a run-up.)
    const pushed = felt && drive.pinned > PUSHED;
    if (Math.max(into, speed * GRAZE) < live.needs && !pushed) return -1;
    // The pieces go the way the car is going.
    const known = Math.hypot(going.x, going.z);
    if (known > 0.5) {
      blow.vx = (going.x / known) * speed;
      blow.vz = (going.z / known) * speed;
    } else {
      // (Only pushed over, it is thrown no harder than the slowest hit that would have broken it.)
      const by = pushed ? live.needs : drive.speed;
      blow.vx = -Math.sin(drive.heading) * by;
      blow.vz = -Math.cos(drive.heading) * by;
    }
    smash(live, blow);
    if (pushed) return 0;
    shoved(live, speed);
    return leaves(live, speed);
  };

  const update = (dt: number) => {
    if (dt > 0) {
      // How the car is moving, from where it was (nothing, if it has just been put here).
      let vx = going.known ? (drive.x - going.wasX) / dt : 0;
      let vz = going.known ? (drive.z - going.wasZ) / dt : 0;
      let turn = going.known ? Math.atan2(Math.sin(drive.heading - going.wasHeading), Math.cos(drive.heading - going.wasHeading)) / dt : 0;
      if (Math.hypot(vx, vz) > 60) vx = vz = turn = 0;
      going.x = vx;
      going.z = vz;
      going.turn = turn;
      going.wasX = drive.x;
      going.wasZ = drive.z;
      going.wasHeading = drive.heading;
      going.known = true;
      // The car's own outline over the things near it. (Forward is (-sin, -cos) and left is (-cos, sin).)
      // (Not if the drive has been given some other list than the town's: a run file has put the car on open
      // ground of its own, where the town is not.)
      const speed = drive.posts === posts ? Math.hypot(vx, vz) : 0;
      if (speed > 1.4 || (speed > 0 && Math.abs(turn) > 0.6)) {
        const sin = Math.sin(drive.heading);
        const cos = Math.cos(drive.heading);
        for (const all of loads) if (isNear(all)) for (const live of all.lives) {
          const thing = live.thing;
          if (thing.broken || thing.low > REACHES || Math.abs(thing.x - drive.x) + Math.abs(thing.z - drive.z) > 9) continue;
          for (const ring of live.found) {
            const dx = ring.x - drive.x;
            const dz = ring.z - drive.z;
            const fore = -dx * sin - dz * cos;
            const left = -dx * cos + dz * sin;
            // The nearest point of the car to it, and how that point of the car is moving: the car's own way, and
            // its turning, which is what swings a tail.
            const nearFore = Math.min(HALF_LONG, Math.max(-HALF_LONG, fore));
            const nearLeft = Math.min(HALF_WIDE, Math.max(-HALF_WIDE, left));
            const gap = Math.hypot(fore - nearFore, left - nearLeft);
            if (gap >= ring.radius) continue;
            const px = vx + turn * (-cos * nearFore + sin * nearLeft);
            const pz = vz + turn * (sin * nearFore + cos * nearLeft);
            const hard = Math.hypot(px, pz);
            // (Moving into it, not away from it.)
            const toward = px * (dx + sin * nearFore + cos * nearLeft) + pz * (dz + cos * nearFore - sin * nearLeft);
            if (hard < live.needs || (gap > 1e-3 && toward <= 0)) continue;
            blow.vx = px;
            blow.vz = pz;
            smash(live, blow);
            drive.knock(leaves(live, Math.max(speed, hard)));
            shoved(live, speed);
            break;
          }
        }
      }
      // The nose (or, backing, the tail) into a paper screen.
      if (speed >= TEARS_AT) {
        const way = drive.speed < 0 ? -1 : 1;
        const noseX = drive.x - Math.sin(drive.heading) * HALF_LONG * way;
        const noseZ = drive.z - Math.cos(drive.heading) * HALF_LONG * way;
        for (const all of loads) if (isNear(all)) for (const screen of all.screens) {
          const dx = noseX - screen.x;
          const dz = noseZ - screen.z;
          if (Math.abs(dx) + Math.abs(dz) > 14) continue;
          // (The nose in the building's own place: across its front, and out from its middle.)
          const across = dx * screen.cos - dz * screen.sin;
          const out = dx * screen.sin + dz * screen.cos;
          if (out > -0.05 || out < -1.2) continue;
          for (const bay of screen.paper) {
            const room = bay.width / 2 - TEAR_WIDE * 0.4;
            if (Math.abs(across - bay.x) > bay.width / 2 || room <= 0) continue;
            const at = Math.min(bay.x + room, Math.max(bay.x - room, across));
            if (screen.torn.some((other) => Math.abs(other - at) < TEARS_APART)) continue;
            screen.torn.push(at);
            tears++;
            const x = screen.x + at * screen.cos + 0.015 * screen.sin;
            const z = screen.z - at * screen.sin + 0.015 * screen.cos;
            // (No two tears alike: each is turned in the wall's own plane, and a little bigger or smaller.)
            const big = 0.85 + chance() * 0.3;
            const y = screen.y + TEAR_UP;
            pieces.stick(DARK, PAPER, x, y, z, TEAR_WIDE * big, 0.5, TEAR_HIGH * big, turned.copy(screen.turned).multiply(roll.setFromAxisAngle(UP, (chance() - 0.5) * 1.2 + (chance() < 0.5 ? Math.PI : 0))));
            // (A few scraps of it come back out into the street.)
            for (let i = 0; i < 4; i++) pieces.toss(SHARD, PAPER, PAPER, x + screen.sin * 0.2, y + (chance() - 0.5) * 0.5, z + screen.cos * 0.2, 0.16 + chance() * 0.14, 0.012, 0.14 + chance() * 0.1, screen.turned, screen.sin * (1 + chance() * 2) + (chance() - 0.5) * 2, 1 + chance() * 2, screen.cos * (1 + chance() * 2) + (chance() - 0.5) * 2, 6, 20, 0.9);
            trouble.add(A_TEAR, x, z, 'paper screen');
          }
        }
      }
    }
    if (stale) {
      // Off the drive's lists, now that it is not in the middle of reading them.
      let kept = 0;
      for (let i = 0; i < posts.length; i++) {
        const ring = posts[i];
        if (!owner.get(ring)?.thing.broken) posts[kept++] = ring;
      }
      posts.length = kept;
      kept = 0;
      for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        if (!owner.get(block)?.thing.broken) blocks[kept++] = block;
      }
      blocks.length = kept;
      stale = false;
    }
  };

  const mend = () => {
    update(0);
    // (Paper torn in a street that is not there now is whole again as well.)
    tornAt = new WeakMap();
    for (const { load, lives, screens, listed } of loads) {
      for (const live of lives) {
        const thing = live.thing;
        live.gone = 0;
        if (!thing.broken) continue;
        thing.broken = false;
        thing.spans.forEach((span, i) => {
          const corners = span.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
          (corners.array as Float32Array).set(live.were[i], span.start * 3);
          corners.addUpdateRange(span.start * 3, span.count * 3);
          corners.needsUpdate = true;
        });
        live.were = [];
        if (listed && !thing.slight) for (const ring of thing.rings) posts.push(ring);
        if (live.block) blocks.push(live.block);
      }
      screens.forEach((screen, i) => tornAt.set(load.screens![i], (screen.torn = [])));
    }
    count = 0;
    tears = 0;
    pieces.clear();
  };

  const drop = (load: Load) => {
    const at = loads.findIndex((all) => all.load === load);
    if (at < 0) return;
    for (const { thing } of loads[at].lives) {
      byThing.delete(thing);
      for (const ring of thing.rings) owner.delete(ring);
    }
    loads.splice(at, 1);
  };

  return {
    blocks,
    things: things.all,
    update,
    smash: (thing, by = null) => {
      const live = byThing.get(thing);
      if (live) smash(live, by);
    },
    broken: () => count,
    torn: () => tears,
    take: (load) => void taken(load, false),
    drop,
    mend,
  };
}
