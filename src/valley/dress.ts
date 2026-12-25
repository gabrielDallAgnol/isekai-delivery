import * as THREE from 'three';
import { airUniforms } from '../look/air';
import { makeBreaking, type Breaking, type Load, type Screen } from '../town/breaking';
import type { TownBuilder } from '../town/builder';
import { laidOn, makeLoosePools, poolOf, type Pool } from '../town/lights';
import { makePieces, type Pieces } from '../town/pieces';
import type { Circle } from '../town/props';
import { Things, type Thing } from '../town/things';
import { houseItems, screenOf } from './dressHouses';
import type { Broke, DressItem, DressPart } from './dressing';
import { DressKit, type Joined } from './dressKit';
import { streetItems } from './dressStreet';
import { lotsOf, type Lot } from './housesPlan';
import type { ValleyAsks, ValleyEye } from './part';
import { valleyKit } from './wallKit';

/**
 * What stands at the doors and in the streets, there only when the car is near: dressing.ts says what it is and what the
 * rules are, dressKit.ts how it is made into shapes. This file says WHEN.
 *
 * The ground is cut into CELLS of 40 m. The items of a cell are built one after another, as many in a frame as there is
 * time for, and when the last is done they are joined into one mesh and its ink. Cells are begun nearest first, those
 * ahead before those to the side, and further ahead the faster the car goes, so that one is always finished before the
 * eye comes near enough to see it. Behind the car they are let go.
 *
 * NOTHING IS SEEN TO APPEAR. A thing is there in full only from `from` metres on, and not at all beyond `to`: between
 * the two it comes in dot by dot, by how far off it is and not by the clock. At that distance a barrel is three dots of
 * a phone's picture high. (Should a cell ever be late, it comes in the same way over half a second.)
 *
 * WHAT WAS BROKEN STAYS BROKEN. A place is always built the same, so a broken thing is known by its item and by which of
 * the item's things it was. When the cell is built again it is built with it, and then folded away as it was the first time.
 */

/** A cell's side, metres. */
const CELL = 40;
/** How far most items reach out of the cell their middle is in. (A rope of lanterns reaches further, and is let come a little later.) */
const SPILLS = 4;
/** From how far things are there in full, and from how far they begin to come. */
const SEEN = { light: { from: 90, to: 112 }, full: { from: 140, to: 170 } };
/** A cell is kept until it is this much further off than where it would be begun. */
const KEEPS = 28;
/** How long ahead of the car a cell is begun, seconds, and how much sooner in any case, metres. */
const AHEAD = 1.6;
const SOONER = 12;
/** Shadows are asked for only from cells this near: the sun's picture reaches no further. */
const SHADES = 60;
/** How long a cell that is late takes to come, seconds. */
const LATE = 0.5;
/** How many pools of light there can be at once, and how far off they are lit. */
const POOLS = { light: 160, full: 320 };
const LIT = 95;

interface Cell {
  /** Its corner on the ground. */
  x: number;
  z: number;
  items: DressItem[];
  lots: Lot[];
  /** The paper screens in its houses' fronts, made with it the first time and then kept, tears and all. */
  screens: Screen[] | null;
  /** What has been broken in it: for each item, which of its things. */
  gone: Map<DressItem, Set<number>>;
  /** What stands there now, if it is built. */
  up: Standing | null;
}
interface Standing {
  solid: THREE.Mesh;
  ink: THREE.Mesh | null;
  joined: Joined;
  box: THREE.Box3;
  load: Load;
  /** Which item each thing that can break is part of, and which of its things it is. */
  from: Map<Thing, [DressItem, number]>;
  /** The circles the car is kept out of. */
  rings: Circle[];
  pools: Pool[];
  /** How much of it has come, if it was late; and the paint that says so. */
  late: { come: { value: number }; paint: THREE.Material } | null;
}

export interface Dress extends DressPart {
  /** Everything that was broken stands again. */
  mend(): void;
}

export async function makeDress({ land, base, light, obstacles }: ValleyAsks): Promise<Dress> {
  const kit = await valleyKit(base);
  const lots = lotsOf(land);
  const seen = light ? SEEN.light : SEEN.full;
  const maker = new DressKit(kit, light, seen);
  const object = new THREE.Group();
  object.name = 'Dress';

  // ---- Everything there is, by the cell its middle is in.
  const cells = new Map<number, Cell>();
  const keyOf = (gx: number, gz: number) => gx * 8192 + gz;
  const cellAt = (x: number, z: number): Cell => {
    const [gx, gz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    const key = keyOf(gx, gz);
    return cells.get(key) ?? cells.set(key, { x: gx * CELL, z: gz * CELL, items: [], lots: [], screens: null, gone: new Map(), up: null }).get(key)!;
  };
  const items = [houseItems, streetItems].flatMap((make) => make({ land, lots, light }));
  for (const item of items) cellAt(item.x, item.z).items.push(item);
  for (const lot of lots) cells.get(keyOf(Math.floor((lot.x[0] + lot.x[1]) / 2 / CELL), Math.floor((lot.z[0] + lot.z[1]) / 2 / CELL)))?.lots.push(lot);
  const up = new Set<Cell>();

  // ---- The light on the ground, and the paints. (One small triangle of each, never seen, so that all of them are made ready while the page loads.)
  const pools = makeLoosePools(light ? POOLS.light : POOLS.full, LIT);
  object.add(pools.mesh);
  let poolsStale = false;
  const atRim = maker.coming({ value: 1 });
  const lates = [0, 1, 2].map(() => {
    const come = { value: 0 };
    return { come, paint: maker.coming(come) };
  });
  {
    const flat = new THREE.Matrix4();
    maker.box(maker.planks(), flat, 1, 1, 1, 0, 0, 0, 0.02);
    const { solid, ink } = maker.join(new THREE.Mesh());
    maker.clear();
    for (const [shape, paint] of [[solid, maker.paint], [solid, atRim], [ink!, maker.ink]] as const) {
      const sample = new THREE.Mesh(shape, paint);
      sample.visible = false;
      object.add(sample);
    }
  }

  // ---- Breaking, once there is a car.
  let breaking: Breaking | null = null;
  let pieces: Pieces | null = null;
  const onBroke: Array<(what: Broke) => void> = [];

  // ---- Building a cell, a little at a time.
  let making: { cell: Cell; next: number; solid: Circle[]; from: Map<Thing, [DressItem, number]> } | null = null;
  /** What a thousand triangles, and joining a cell, have lately cost, milliseconds: a step that is not likely to fit is left for the next frame. */
  let thousand = 0.6;
  let joins = 0.3;
  const costs = () => {
    const item = making!.cell.items[making!.next];
    return item ? (item.weighs / 1000) * thousand : joins;
  };

  /** Do the next step of a cell. True when it is finished. */
  const step = (): boolean => {
    const { cell, solid, from } = making!;
    const began = performance.now();
    const item = cell.items[making!.next++];
    if (item) {
      const first = maker.things.all.length;
      maker.foot = land.height(item.x, item.z);
      // (A kit that does what `Maker` lists, given as the builder it stands in for.)
      item.build(maker as unknown as TownBuilder, solid);
      maker.things.all.slice(first).forEach((thing, k) => {
        from.set(thing, [item, k]);
        thing.broken = cell.gone.get(item)?.has(k) ?? false;
      });
      thousand += ((performance.now() - began) / Math.max(0.05, item.weighs / 1000) - thousand) * 0.05;
      return false;
    }
    raise(cell, solid, from);
    making = null;
    joins += (performance.now() - began - joins) * 0.1;
    return true;
  };

  const raise = (cell: Cell, solid: Circle[], from: Map<Thing, [DressItem, number]>) => {
    const mesh = new THREE.Mesh();
    const joined = maker.join(mesh);
    mesh.geometry = joined.solid;
    mesh.material = maker.paint;
    mesh.name = 'Dress_cell';
    mesh.receiveShadow = true;
    const box = new THREE.Box3().setFromArray(joined.solid.getAttribute('position').array);
    shadeNear(mesh, box, joined.casts);
    let ink: THREE.Mesh | null = null;
    if (joined.ink) {
      ink = new THREE.Mesh(joined.ink, maker.ink);
      ink.name = 'Dress_ink';
      ink.renderOrder = -1;
    }
    // (Whether they are in sight is worked out below, from the box.)
    for (const each of [mesh, ink]) {
      if (!each) continue;
      each.frustumCulled = each.matrixAutoUpdate = false;
      object.add(each);
    }
    // What the car is kept out of: what the items said, and the circle of any thing that has one of its own.
    const things = maker.things.all;
    const rings = new Set<Circle>(solid);
    for (const thing of things) {
      if (thing.slight || thing.broken) for (const ring of thing.rings) rings.delete(ring);
      else for (const ring of thing.rings) rings.add(ring);
    }
    cell.screens ??= cell.lots.flatMap((lot) => screenOf(lot) ?? []);
    const [x, z] = [cell.x + CELL / 2, cell.z + CELL / 2];
    const load: Load = { things, screens: cell.screens, x, z, reach: Math.max(0, ...[...things, ...cell.screens].map((each) => Math.hypot(each.x - x, each.z - z))) };
    breaking?.take(load);
    for (const ring of rings) obstacles.post(ring);
    const standing: Standing = { solid: mesh, ink, joined, box, load, from, rings: [...rings], pools: poolsOf(cell), late: null };
    cell.up = standing;
    up.add(cell);
    poolsStale = true;
    maker.clear();
  };

  /** The light of a cell's lanterns, and before its paper screens. */
  const poolsOf = (cell: Cell): Pool[] => {
    const all = maker.lamps.map((lamp) => {
      // (A lantern that hangs at a front throws its light out into the street, not back through the wall.)
      const wall = cell.lots.map(frontOf).find(({ x, z, ux, uz, long }) => {
        const [dx, dz] = [lamp.x - x, lamp.z - z];
        const out = dz * ux - dx * uz;
        return Math.abs(dx * ux + dz * uz) < long / 2 + 0.7 && out > -1 && out < 2.6;
      });
      return poolOf(lamp, wall ? { x: -wall.uz, z: wall.ux } : null, land.height);
    });
    for (const { x, z, angle, paper } of cell.screens ?? []) {
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      for (const each of paper) all.push(laidOn({ x: x + cos * each.x, z: z - sin * each.x, out: { x: sin, z: cos }, half: each.width / 2 + 0.8, reach: 4.6, bright: 0.55, thing: null }, land.height));
    }
    return all;
  };

  const letGo = (cell: Cell) => {
    const { solid, ink, joined, load, rings, late } = cell.up!;
    object.remove(solid);
    if (ink) object.remove(ink);
    joined.solid.dispose();
    joined.ink?.dispose();
    breaking?.drop(load);
    obstacles.clearPosts(rings);
    if (late) lates.push(late);
    cell.up = null;
    up.delete(cell);
    poolsStale = true;
  };

  // ---- Which cell next.
  /** How far off a cell is begun: further ahead, the faster the car goes. */
  const reachTo = (cell: Cell, eye: ValleyEye) => seen.to + SOONER + AHEAD * eye.speed * Math.max(0, aheadOf(cell, eye));
  const wanted = (eye: ValleyEye, spare: number): { cell: Cell | null; waiting: number; nearest: number } => {
    let best: Cell | null = null;
    let least = Infinity;
    let waiting = 0;
    let nearest = Infinity;
    const reach = Math.ceil((seen.to + SOONER + AHEAD * eye.speed) / CELL);
    const [cx, cz] = [Math.floor(eye.x / CELL), Math.floor(eye.z / CELL)];
    for (let gx = cx - reach; gx <= cx + reach; gx++)
      for (let gz = cz - reach; gz <= cz + reach; gz++) {
        const cell = cells.get(keyOf(gx, gz));
        if (!cell || cell.up || !cell.items.length) continue;
        const far = farTo(cell, eye);
        if (far > reachTo(cell, eye)) continue;
        const ahead = aheadOf(cell, eye);
        if (far < seen.to) waiting++;
        if (far < nearest && ahead > 0) nearest = far;
        const turn = far + (spare === Infinity ? 0 : (1 - ahead) * 40);
        if (turn < least) (least = turn), (best = cell);
      }
    return { cell: best, waiting, nearest };
  };

  // ---- What is drawn of what is there.
  const view = new THREE.Frustum();
  const both = new THREE.Matrix4();
  const show = (eye: ValleyEye, dt: number) => {
    const { camera } = eye;
    view.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const cell of up) {
      const { solid, ink, joined, box } = cell.up!;
      const { min, max } = box;
      const far = Math.hypot(Math.max(min.x - eye.x, 0, eye.x - max.x), Math.max(min.y - eye.y, 0, eye.y - max.y), Math.max(min.z - eye.z, 0, eye.z - max.z));
      const farthest = Math.hypot(Math.max(max.x - eye.x, eye.x - min.x), Math.max(max.z - eye.z, eye.z - min.z), Math.max(max.y - eye.y, eye.y - min.y));
      const sees = far < seen.to && view.intersectsBox(box);
      solid.castShadow = joined.casts > 0 && far < SHADES;
      solid.visible = sees || solid.castShadow;
      // (One that is there for its shadow alone has nothing of itself drawn.)
      joined.solid.setDrawRange(0, sees ? Infinity : -1);
      const { late } = cell.up!;
      if (late) {
        late.come.value = Math.min(1, late.come.value + dt / LATE);
        if (late.come.value === 1) lates.push(late), (cell.up!.late = null);
      }
      solid.material = cell.up!.late?.paint ?? (farthest > seen.from ? atRim : maker.paint);
      if (!ink) continue;
      ink.visible = sees && !cell.up!.late && far < Math.max(joined.boldTo, joined.thinTo);
      joined.ink!.setDrawRange(0, far < joined.thinTo ? Infinity : joined.bold);
    }
  };

  let last = { waiting: 0, nearest: Infinity };
  return {
    name: 'dress',
    object,
    update(eye, dt, spare) {
      const began = performance.now();
      const left = () => spare - (performance.now() - began);
      for (const cell of up) if (farTo(cell, eye) > reachTo(cell, eye) + KEEPS) letGo(cell);
      let next = wanted(eye, spare);
      // (Whatever a frame has to spare, one step is done in it: a slow phone gets there too.)
      for (let steps = 0; making || next.cell; steps++) {
        if (!making) making = { cell: next.cell!, next: 0, solid: [], from: new Map() };
        if (steps && left() < costs()) break;
        const { cell } = making;
        if (!step()) continue;
        next = wanted(eye, spare);
        if (dt > 0 && farTo(cell, eye) < seen.from && lates.length) {
          const late = lates.pop()!;
          late.come.value = 0;
          cell.up!.late = late;
        }
      }
      last = next;
      show(eye, dt);
      if (poolsStale && airUniforms.uLamp.value > 0) {
        poolsStale = false;
        const near = [...up].sort((a, b) => farTo(a, eye) - farTo(b, eye));
        pools.set(near.flatMap((cell) => cell.up!.pools));
      }
      // (While the sun is still on the street its light is laid over by the lamps' only a little.)
      pools.update(dt, airUniforms.uLamp.value * (0.32 + 0.68 * airUniforms.uNight.value));
      return next.waiting > 0;
    },
    counts: () => {
      let [triangles, bytes, things] = [0, 0, 0];
      for (const { up: standing } of up) {
        triangles += (standing!.joined.solid.index!.count + (standing!.joined.ink?.index!.count ?? 0)) / 3;
        bytes += standing!.joined.bytes;
        things += standing!.load.things.length;
      }
      let [built, weighs] = [0, 0];
      for (const cell of up) {
        built += cell.items.length;
        for (const item of cell.items) weighs += item.weighs;
      }
      return {
        cells: up.size,
        built,
        waiting: last.waiting,
        /** How far off the nearest cell ahead is that should be there and is not (-1: none). */
        nearest: Number.isFinite(last.nearest) ? Math.round(last.nearest) : -1,
        items: items.length,
        triangles: Math.round(triangles),
        /** What the items said they would come to: it should be near the last. */
        weighs: Math.round(weighs),
        bytes,
        things,
        broken: breaking?.broken() ?? 0,
        torn: breaking?.torn() ?? 0,
      };
    },
    meet(drive, dust) {
      const ground = (x: number, z: number) => land.ground(x, z, drive.y);
      pieces = makePieces(kit.walls, kit.straw, kit.plaster, light ? 12000 : 24000, ground);
      object.add(pieces.group);
      breaking = makeBreaking({
        things: new Things(),
        posts: obstacles.nearPosts,
        footprints: [],
        drive,
        pieces,
        dust,
        ground,
        trouble: { add: (worth, x, z, what = '') => onBroke.forEach((tell) => tell({ what, worth, x, z })) },
        onBroken: (thing) => {
          // (It has to be one that stands: the cell it is in is the only one that knows it.)
          for (const cell of up) {
            const whose = cell.up!.from.get(thing);
            if (!whose) continue;
            const [item, which] = whose;
            (cell.gone.get(item) ?? cell.gone.set(item, new Set()).get(item)!).add(which);
            obstacles.clearPosts(thing.rings);
            if (cell.up!.pools.some((pool) => pool.thing === thing)) poolsStale = true;
          }
        },
      });
      for (const cell of up) breaking.take(cell.up!.load);
    },
    after(dt) {
      breaking?.update(dt);
      pieces?.update(dt);
    },
    mend() {
      for (const cell of up) {
        const { load, rings } = cell.up!;
        for (const thing of load.things) {
          if (!thing.broken || thing.slight) continue;
          for (const ring of thing.rings) {
            obstacles.post(ring);
            // (One that was broken already when its cell was built is not on the cell's list yet.)
            if (!rings.includes(ring)) rings.push(ring);
          }
        }
      }
      breaking?.mend();
      for (const cell of cells.values()) cell.gone.clear();
      poolsStale = true;
    },
    onBroke,
  };
}

/** How far it is from the eye to the nearest side of a cell, metres. */
function farTo({ x, z }: Cell, eye: ValleyEye): number {
  return Math.hypot(Math.max(x - SPILLS - eye.x, 0, eye.x - x - CELL - SPILLS), Math.max(z - SPILLS - eye.z, 0, eye.z - z - CELL - SPILLS));
}

/** Where a cell is as the eye looks: 1 straight ahead, -1 behind. */
function aheadOf({ x, z }: Cell, eye: ValleyEye): number {
  const [dx, dz] = [x + CELL / 2 - eye.x, z + CELL / 2 - eye.z];
  return (dx * eye.dx + dz * eye.dz) / (Math.hypot(dx, dz) || 1);
}

/** A lot's front: its middle, the way it runs, and how long it is. (Its street is on the side of (-uz, ux).) */
function frontOf({ x, z }: Lot): { x: number; z: number; ux: number; uz: number; long: number } {
  const long = Math.hypot(x[1] - x[0], z[1] - z[0]) || 1;
  return { x: (x[0] + x[1]) / 2, z: (z[0] + z[1]) / 2, ux: (x[1] - x[0]) / long, uz: (z[1] - z[0]) / long, long };
}

/** For the shadows only what throws one is drawn, and only if the sun's picture reaches the cell at all. */
function shadeNear(mesh: THREE.Mesh, box: THREE.Box3, casts: number): void {
  const m = box.getCenter(new THREE.Vector3());
  const h = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const was = { start: 0, count: 0 };
  mesh.onBeforeShadow = (_renderer, _object, _camera, sun, geometry) => {
    Object.assign(was, geometry.drawRange);
    const { right, top, matrixWorldInverse } = sun as THREE.OrthographicCamera;
    const e = matrixWorldInverse.elements;
    const reaches =
      Math.abs(e[0] * m.x + e[4] * m.y + e[8] * m.z + e[12]) < right + Math.abs(e[0]) * h.x + Math.abs(e[4]) * h.y + Math.abs(e[8]) * h.z &&
      Math.abs(e[1] * m.x + e[5] * m.y + e[9] * m.z + e[13]) < top + Math.abs(e[1]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[9]) * h.z;
    // (With less than nothing in it, a run is not even asked for.)
    geometry.setDrawRange(0, reaches ? casts : -1);
  };
  mesh.onAfterShadow = (_renderer, _object, _camera, _sun, geometry) => geometry.setDrawRange(was.start, was.count);
}
