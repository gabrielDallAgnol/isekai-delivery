import * as THREE from 'three';
import { FIRES } from '../look/lamplight';
import { WIDE } from '../look/wideShade';
import { makeSmoke } from './districts/templesSmoke';
import { greens } from './greens';
import { Hidden } from './housesHidden';
import { buildBridge, farBridges, findBridges, type Deck } from './landmarksBridges';
import { hillWorks } from './landmarksHills';
import { bytesOf, flow, Kit, kitMaterial, shade } from './landmarksKit';
import { smallGate, SIGHT_KINDS } from './landmarksSights';
import { gateSites, landmarkSites, offRoad, type Lookout, type Mouth, type Site } from './landmarksSites';
import { drawRuns, type Run } from './landmarksRuns';
import { hide, lookout, mouth } from './landmarksSmall';
import { farLamps, templeThings } from './landmarksTemples';
import { inkOf } from './dressKit';
import { FEET_SEEN, feetOf } from './landmarksFoot';
import { watersOf } from './landmarksPaint';
import { bankWall, wallGate, whiteWall } from './landmarksWalls';
import { paced, type Work as Slow } from './paceWork';
import type { ValleyAsks, ValleyEye, ValleyPart } from './part';
import { FarSights, type PlainSight } from './landmarksFar';
import type { ValleyLand } from './valleyLand';

/**
 * Every bridge of the valley and each of its sights: what the player finds the way by. On the way from the post town to
 * the castle they are finished (landmarksGates.ts, landmarksRiver.ts); elsewhere a sight is still a stand-in.
 *
 *   - Things that stand near each other are one group and one thing to draw. A group is made when the eye comes within
 *     reach of it, a little in each frame, and let go of again when it is far behind.
 *   - The tall sights have a second, plain version for beyond that (landmarksSights.ts). All of those together are a few
 *     thousand triangles, are made at the start, and are one thing to draw (landmarksFar.ts). One that a hill hides is not drawn (housesHidden.ts).
 *   - The bridges' plain version is one thing for the whole valley and always there: it draws nothing where the real ones are.
 *   - The thousand gates are one gate drawn many times.
 *
 * Where everything stands is in landmarksSites.ts, which others may ask in order to keep off.
 */

/** Small things and bridges are grouped by squares of ground this large, and seen from this far off on a phone; a desk sees all of it further. */
const SQUARE = 230;
const SEES = 430;
const FURTHER = 1.45;
/** A group is made this much before it is wanted, and kept this much longer. */
const EARLY = 130;
const LATE = 330;
/** How far the eye goes before it is asked again what is near it. */
const STEP = 9;
/** And before it is asked again which of them houses stand before. */
const ASKS = 0.5;

type Work = (k: Kit) => Generator<void> | void;
interface Group {
  name: string;
  works: Work[];
  x: number;
  y: number;
  z: number;
  /** How far the things in it reach from its middle. */
  r: number;
  sees: number;
  mesh: THREE.Mesh | null;
  /** Which of the plain versions is its own: less than 0, none. */
  far: number;
  /** The land lies between it and the eye. */
  hidden: boolean;
  /** What it stops the car with has been said. */
  told: boolean;
  /** The soft dark on the ground at its foot. */
  feet?: THREE.Mesh;
  gap: number;
  /** Each of its works in the finished shape. */
  runs: Run[];
  undo?: Array<() => void>;
}

export async function makeLandmarks({ land, light, obstacles, pace }: ValleyAsks): Promise<ValleyPart> {
  const object = new THREE.Group();
  object.name = 'Landmarks';
  watersOf(land);
  const material = kitMaterial(0, !light);
  const soft = inkOf();
  const ground = land.height;
  const groups: Group[] = [];
  const more = light ? 1 : FURTHER;
  const mesh = (geometry: THREE.BufferGeometry, name: string, near: boolean): THREE.Mesh => {
    const made = new THREE.Mesh(geometry, material);
    made.name = name;
    made.castShadow = made.receiveShadow = near;
    made.customDepthMaterial = shade;
    made.layers.enable(WIDE);
    made.matrixAutoUpdate = false;
    object.add(made);
    return made;
  };
  /** Finish something before anything else is done: the far versions. */
  const whole = function* (work: Work): Slow<THREE.BufferGeometry | null> {
    const k = new Kit(null, ground);
    k.leafy = false;
    yield* work(k) || [];
    return yield* k.finishing();
  };

  // ---- What stands where.
  const sites = landmarkSites(land);
  if (pace.due) await pace.rest();
  // (The fires at the feet of the castle and of the two pagodas, by night.)
  [['white_castle', 46], ['pagoda', 34], ['fall_pagoda', 16]].forEach(([name, up], k) => {
    const site = sites.find((each) => each.name === name);
    if (site) FIRES.uFires.value[k].set(site.x, site.y, site.z, up as number);
  });
  const behind = new Hidden(land);
  const plains: PlainSight[] = [];
  const small: Array<{ x: number; y: number; z: number; r: number; work: Work }> = [];
  for (const site of sites) {
    const kind = SIGHT_KINDS[site.name];
    const at = (make: (k: Kit) => Generator<void> | void): Work => (k) => (k.stand(site.x, site.y, site.z, site.turn), make(k));
    const r = Math.hypot(site.halfW, site.halfD);
    if (!kind) {
      const work = site.name.startsWith('lookout') ? at((k) => lookout(k, site as Lookout, land)) : site.name.startsWith('mouth') ? at((k) => mouth(k, site as Mouth, land)) : at((k) => hide(k, site, land));
      small.push({ x: site.x, y: site.y, z: site.z, r: r + (site.name.startsWith('lookout') ? 9 : 12), work });
      continue;
    }
    const near = at((k) => kind.make(k, false, site, land));
    if (!kind.far && kind.sees <= SEES) {
      small.push({ x: site.x, y: site.y, z: site.z, r, work: near });
      continue;
    }
    const plain = kind.far ? await paced(pace, whole(at((k) => kind.make(k, true, site, land)))) : null;
    groups.push({ name: site.name, works: [near], x: site.x, y: site.y, z: site.z, r, sees: kind.sees * more, mesh: null, far: plain ? plains.push({ geometry: plain, x: site.x, z: site.z, r }) - 1 : -1, hidden: false, told: false, gap: 0, runs: [] });
    if (!plain) continue;
    const group = groups[groups.length - 1];
    plain.computeBoundingBox();
    const { min, max } = plain.boundingBox!;
    behind.watch(Hidden.topOf(min.x, max.x, max.y, min.z, max.z), (is) => ((group.hidden = is), show(group)));
  }
  const far = new FarSights();
  await paced(pace, far.take(plains));
  mesh(far.geometry, 'sights far', false).frustumCulled = false;
  if (pace.due) await pace.rest();
  const decks: Deck[] = [];
  const bridges = findBridges(land);
  if (pace.due) await pace.rest();
  for (const bridge of bridges) small.push({ x: bridge.x, y: bridge.y, z: bridge.z, r: bridge.r + 4, work: (k) => buildBridge(k, land, bridge, k.tells ? decks : null) });
  for (const wall of castleWalls(land)) small.push(wall);
  small.push(...(await paced(pace, templeThings(land))));
  for (const field of hillWorks(land)) small.push(field);
  // The small things, by the square of ground they are on.
  const squares = new Map<string, typeof small>();
  for (const thing of small) {
    const key = `${Math.floor(thing.x / SQUARE)} ${Math.floor(thing.z / SQUARE)}`;
    (squares.get(key) ?? squares.set(key, []).get(key)!).push(thing);
  }
  for (const [key, things] of squares) {
    const [x, y, z] = (['x', 'y', 'z'] as const).map((axis) => (Math.min(...things.map((t) => t[axis])) + Math.max(...things.map((t) => t[axis]))) / 2);
    const r = Math.max(...things.map((t) => Math.hypot(t.x - x, t.z - z) + t.r));
    groups.push({ name: `square ${key}`, works: things.map((t) => t.work), x, y, z, r, sees: SEES * more, mesh: null, far: -1, hidden: false, told: false, gap: 0, runs: [] });
  }
  if (pace.due) await pace.rest();
  const over = await paced(pace, whole(function* (k) {
    yield* farBridges(k, land, bridges) || [];
    // (With the light of the temple quarter's lamps: it takes no more to draw.)
    yield* farLamps(k, land);
  }));
  if (over) mesh(over, 'bridges far', false).material = kitMaterial(SEES * more - 5);
  const gates = await paced(pace, thousandGates(land, material, object, (x, z, radius) => obstacles.post({ x, z, radius }), more));
  const smoke = makeSmoke(land);
  object.add(smoke.mesh);
  if (pace.due) await pace.rest();

  // ---- As the eye goes about.
  let bytes = 0;
  object.traverse((o) => (o instanceof THREE.Mesh ? (bytes += bytesOf(o.geometry)) : 0));
  let job: { group: Group; k: Kit; at: number; from: { mark: number; corner: number }; runs: Run[]; going: Generator<void> | null; finishing: Slow<THREE.BufferGeometry | null> | null; made?: THREE.BufferGeometry | null; feet?: Slow<THREE.BufferGeometry | null> } | null = null;
  const seen = new THREE.Vector3(NaN, 0, 0);
  /** Whether houses stand before all of a thing (the eye can say: part.ts), and where the eye was when it was last asked. */
  let hides: ValleyEye['hides'];
  const asked = new THREE.Vector3(NaN, 0, 0);
  const wanted: Group[] = [];
  const nearest = (a: Group, b: Group) => a.gap - b.gap;
  const letGo = (group: Group) => {
    bytes -= bytesOf(group.mesh!.geometry);
    group.mesh!.geometry.dispose();
    for (const undo of group.undo ?? []) undo();
    group.undo = undefined;
    object.remove(group.mesh!);
    if (group.feet) {
      bytes -= bytesOf(group.feet.geometry);
      group.feet.geometry.dispose();
      object.remove(group.feet);
      group.feet = undefined;
    }
    group.mesh = null;
  };
  const show = (group: Group) => {
    const near = group.mesh !== null && group.gap < group.sees;
    if (group.mesh) group.mesh.visible = near;
    if (group.feet) group.feet.visible = near && group.gap < FEET_SEEN;
    if (group.far >= 0) far.show(group.far, !near && !group.hidden);
  };
  const lookRound = (eye: ValleyEye) => {
    seen.set(eye.x, eye.y, eye.z);
    // (What is shown again was last asked about somewhere else.)
    asked.x = NaN;
    wanted.length = 0;
    for (const group of groups) {
      // (From high up everything is further off.)
      group.gap = Math.max(0, Math.hypot(eye.x - group.x, eye.z - group.z, Math.max(0, eye.y - group.y - 60)) - group.r);
      if (group.mesh && group.gap > group.sees + LATE) letGo(group);
      if (!group.mesh && group.gap < group.sees + EARLY) wanted.push(group);
      show(group);
    }
    wanted.sort(nearest);
    // (What is begun is finished, or half of what it stops the car with would be said again.)
    if (job && !wanted.includes(job.group)) wanted.unshift(job.group);
    gates.look(eye);
    smoke.look(eye);
  };
  /** Go on with what is being made, until there is no more time or nothing more is wanted. */
  const build = (spare: number) => {
    const from = performance.now();
    while (wanted.length) {
      if (!job) {
        const group = wanted[0];
        job = { group, k: new Kit(group.told ? null : obstacles, ground), at: 0, from: { mark: 0, corner: 0 }, runs: [], going: null, finishing: null };
      }
      const { group, k } = job;
      if (job.going) {
        if (job.going.next().done) job.going = null;
      } else if (job.runs.length < job.at) {
        // (The last one is done: where it lies in the list, and the room it takes up.)
        const { mark, corner } = job.from;
        job.runs.push({ from: mark, count: k.laid - mark, box: k.roomFrom(corner), hidden: false });
      } else if (job.at < group.works.length) {
        job.from = { mark: k.laid, corner: k.corners };
        // (One that is made in one go may have moved to a place of its own.)
        job.going = group.works[job.at++](k) || null;
      } else {
        if (job.made === undefined) {
          job.finishing ??= k.finishing();
          const { done, value } = job.finishing.next();
          if (done) job.made = value;
          if (performance.now() - from >= spare) return;
          continue;
        }
        // And the dark on the ground along its foot (landmarksFoot.ts).
        const geometry = job.made;
        if (geometry) {
          job.feet ??= feetOf(geometry, ground);
          const { done, value } = job.feet.next();
          if (!done) {
            if (performance.now() - from >= spare) return;
            continue;
          }
          if (value) {
            bytes += bytesOf(value);
            group.feet = new THREE.Mesh(value, soft);
            group.feet.name = `${group.name} foot`;
            group.feet.renderOrder = -1;
            group.feet.matrixAutoUpdate = false;
            object.add(group.feet);
          }
        }
        group.told = true;
        group.undo = k.undo;
        // (Its boughs are drawn with all others of the valley.)
        greens.plant(k.greens, () => group.mesh?.visible ?? false);
        group.undo.push(() => greens.clear(k.greens));
        if (geometry) bytes += bytesOf(geometry);
        group.mesh = mesh(geometry ?? new THREE.BufferGeometry(), group.name, true);
        group.runs = job.runs;
        drawRuns(group.mesh, job.runs);
        if (hides) for (const run of job.runs) run.hidden = hides(run.box);
        wanted.splice(wanted.indexOf(group), 1);
        job = null;
        show(group);
      }
      if (performance.now() - from >= spare) return;
    }
  };
  const behindRows = (eye: ValleyEye) => {
    hides = eye.hides;
    if (!hides || Math.abs(eye.x - asked.x) + Math.abs(eye.y - asked.y) + Math.abs(eye.z - asked.z) < ASKS) return;
    asked.set(eye.x, eye.y, eye.z);
    for (const group of groups) if (group.mesh?.visible) for (const run of group.runs) run.hidden = hides(run.box);
  };
  /** Railings are for a car on the deck, and piers for one under it. */
  const heedDecks = (eye: ValleyEye) => {
    for (const deck of decks) {
      if (Math.abs(eye.x - deck.x) > deck.r + 40 || Math.abs(eye.z - deck.z) > deck.r + 40) continue;
      // (The eye is two metres over the car's wheels, or more.)
      const is = eye.y > deck.y + 0.5;
      if (is === deck.over && deck.told) continue;
      deck.over = is;
      deck.told = true;
      for (const { thing, x } of deck.above) thing.x = is ? x : AWAY;
      for (const { thing, x } of deck.below) thing.x = is ? AWAY : x;
    }
  };

  return {
    name: 'landmarks',
    object,
    update(eye, dt, spare) {
      flow.value = (flow.value + dt) % 600;
      if (!(Math.hypot(eye.x - seen.x, eye.y - seen.y, eye.z - seen.z) < STEP)) lookRound(eye);
      behind.update(eye);
      far.look(eye);
      behindRows(eye);
      if (wanted.length) build(spare);
      heedDecks(eye);
      return wanted.length > 0;
    },
    counts: () => ({
      groups: groups.length,
      made: groups.filter((g) => g.mesh).length,
      shown: groups.filter((g) => g.mesh?.visible).length,
      kilobytes: Math.round(bytes / 1024),
      triangles: object.children.reduce((sum, o) => sum + (o instanceof THREE.Mesh && o.visible && !(o instanceof THREE.InstancedMesh) ? (o.geometry.index?.count ?? 0) / 3 : 0), 0),
    }),
  };
}
/** Where a thing goes that is not there for now: nobody drives this far. */
const AWAY = 1e7;

/** The white wall on the inner bank of the outer moat, in lengths, on its foot of fitted stone, and open wherever a street comes through it. */
function castleWalls(land: ValleyLand): Array<{ x: number; y: number; z: number; r: number; work: Work }> {
  const [KX, KZ, R, N] = [0, -1080, 261, 128];
  const out: Array<{ x: number; y: number; z: number; r: number; work: Work }> = [];
  const at = (i: number, r = R): [number, number] => [KX + Math.sin((i / N) * Math.PI * 2) * r, KZ + Math.cos((i / N) * Math.PI * 2) * r];
  const PARTS = 16;
  for (let part = 0; part < PARTS; part++) {
    const [from, to] = [(part * N) / PARTS, ((part + 1) * N) / PARTS];
    const [mx, mz] = at((from + to) / 2);
    out.push({
      x: mx,
      y: land.height(mx, mz),
      z: mz,
      r: 58,
      work: function* (k) {
        for (let i = from; i < to; i++) {
          const [p, q] = [at(i), at(i + 1)];
          k.stand(0, 0, 0);
          // (Cut finely where a street is near, so that the wall ends close beside it.)
          const cuts = offRoad(land, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2) < 12 ? 6 : 1;
          let run: [number, number] | null = null;
          for (let c = 0; c <= cuts; c++) {
            const t = c / cuts;
            const [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
            const free = cuts === 1 || offRoad(land, x, z) > 2.2;
            if (free && !run) run = [x, z];
            if (run && (!free || c === cuts)) {
              const e = free ? t : (c - 1) / cuts;
              const [ex, ez] = [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e];
              if (Math.hypot(ex - run[0], ez - run[1]) > 0.5) whiteWall(k, run[0], run[1], ex, ez, 3.1);
              run = null;
            }
          }
          if (i % 4 === 3) yield;
        }
        yield;
        // The fitted stone under it, down into the water.
        for (let i = from; i < to; i++) bankWall(k, land, at, i);
        // A small gate where the short cut through the castle's garden crosses it. (The four great ones are sights of their own.)
        for (const road of land.roads) {
          if (road.name !== 'Through the castle garden') continue;
          for (let i = 0; i + 1 < road.x.length; i++) {
            const [a, b] = [Math.hypot(road.x[i] - KX, road.z[i] - KZ), Math.hypot(road.x[i + 1] - KX, road.z[i + 1] - KZ)];
            if (a > R === b > R) continue;
            const t = (R - a) / (b - a);
            const [x, z] = [road.x[i] + (road.x[i + 1] - road.x[i]) * t, road.z[i] + (road.z[i + 1] - road.z[i]) * t];
            const turn = Math.atan2(x - KX, z - KZ);
            const mine = Math.floor((((turn / (Math.PI * 2)) % 1) + 1) % 1 * PARTS);
            if (mine !== part) continue;
            k.stand(x, land.height(x, z), z, Math.atan2(road.x[i] - road.x[i + 1], road.z[i] - road.z[i + 1]));
            wallGate(k, road.width / 2 + 1, true);
          }
        }
      },
    });
  }
  return out;
}

/** The tunnel of red gates: one gate, drawn as often as there are gates, in lengths that are left out when out of sight. */
function* thousandGates(land: ValleyLand, material: THREE.Material, object: THREE.Group, post: (x: number, z: number, radius: number) => void, more: number) {
  const shape = (n: number) => {
    const k = new Kit(null, () => 0);
    smallGate(k, n);
    return k.finish()!;
  };
  const near = shape(7);
  yield;
  const far = shape(0);
  yield;
  const all = gateSites(land);
  yield;
  const LENGTH = 25;
  const lengths: Array<{ x: number; z: number; r: number; near: THREE.InstancedMesh; far: THREE.InstancedMesh }> = [];
  const m = new THREE.Matrix4();
  for (let from = 0; from < all.length; from += LENGTH) {
    const some = all.slice(from, from + LENGTH);
    const make = (geometry: THREE.BufferGeometry, casts: boolean) => {
      const mesh = new THREE.InstancedMesh(geometry, material, some.length);
      some.forEach((gate, i) => mesh.setMatrixAt(i, m.makeRotationY(gate.turn).setPosition(gate.x, gate.y, gate.z)));
      mesh.computeBoundingSphere();
      mesh.castShadow = mesh.receiveShadow = casts;
      mesh.customDepthMaterial = shade;
      mesh.layers.enable(WIDE);
      mesh.name = 'red gates';
      mesh.matrixAutoUpdate = false;
      object.add(mesh);
      return mesh;
    };
    const pair = { near: make(near, true), far: make(far, false) };
    const { center, radius } = pair.near.boundingSphere!;
    lengths.push({ ...pair, x: center.x, z: center.z, r: radius });
    yield;
  }
  for (const { x, z, turn } of all) for (const s of [1, -1]) post(x + Math.cos(turn) * 3.35 * s, z - Math.sin(turn) * 3.35 * s, 0.3);
  return {
    look(eye: ValleyEye) {
      for (const length of lengths) {
        const gap = Math.hypot(eye.x - length.x, eye.z - length.z) - length.r;
        length.near.visible = gap < 130 * more;
        length.far.visible = !length.near.visible && gap < 1100 * more;
      }
    },
  };
}
