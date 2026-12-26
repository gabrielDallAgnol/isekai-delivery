import * as THREE from 'three';
import type { Block } from '../car/labDrive';
import { airUniforms } from '../look/air';
import { makeBreaking, type Breaking, type Load, type Screen } from '../town/breaking';
import type { TownBuilder } from '../town/builder';
import { atOnce, inPieces, type Steps } from '../steps';
import { lanternsHang } from '../car/underfoot';
import { laidOn, makeLoosePools, poolsOf, type Lamp, type Pool } from '../town/lights';
import { makePieces, type Pieces } from '../town/pieces';
import type { Circle } from '../town/props';
import { Things, type Thing } from '../town/things';
import { DISTRICTS, districtsOf } from './districts';
import { farFrom, GRID, into, type District } from './districts/district';
import { itemsOf, middleOf } from './districts/items';
import { RowsHide } from './dressHidden';
import { screenOf } from './dressHouses';
import type { Broke, DressItem, DressPart } from './dressing';
import { DressKit, sheetsOf, type Joined } from './dressKit';
import { greens, type Clump } from './greens';
import { lotsSoon, type Lot } from './housesPlan';
import { more, MOST } from './more';
import { isBehind, type ValleyAsks, type ValleyEye } from './part';
import { valleyKit } from './wallKit';

/**
 * What stands at the doors and in the streets, there only when the car is near: dressing.ts says what it is and what the
 * rules are, dressKit.ts how it is made into shapes. This file says WHEN.
 *
 * The land is shared out among DISTRICTS (districts/). What there is in one, thousands of places and no shapes, is worked
 * out when the car comes toward its ground, a little in each frame like all else, and forgotten when it is far away again:
 * so the game begins no later for how much there is in the whole land.
 *
 * The ground is cut into CELLS of 40 m, each in one district. The items of a cell are built one after another, as many in a frame as there is
 * time for, and when the last is done they are joined into one mesh and its ink. Cells are begun nearest first, those
 * ahead before those to the side, and further ahead the faster the car goes, so that one is always finished before the
 * eye comes near enough to see it. Behind the car they are let go.
 *
 * A square holds what stands along ONE street: where two streets go through it, or run on either side of a row of houses,
 * each has a cell of its own there. So a cell that the row hides can be left out, and is built after those that are seen
 * (dressHidden.ts).
 *
 * NOTHING IS SEEN TO APPEAR. A thing is there in full only from `from` metres on, and not at all beyond `to`: between
 * the two it comes in dot by dot, by how far off it is and not by the clock. At that distance a barrel is three dots of
 * a phone's picture high. (Should a cell ever be late, it comes in the same way over half a second.)
 *
 * WHAT WAS BROKEN STAYS BROKEN. A place is always built the same, so a broken thing is known by its item and by which of
 * the item's things it was. When the cell is built again it is built with it, and then folded away as it was the first time.
 * A district that is forgotten leaves behind the numbers of its items that something was broken of.
 */

/** A cell's side, metres: the grid the districts' corners lie on. */
const CELL = GRID;
/** How far most items reach out of the cell their middle is in. (A rope of lanterns reaches further, and is let come a little later.) */
const SPILLS = 4;
/** From how far things are there in full, and from how far they begin to come. */
const SEEN = { from: 90, to: 112 };
/** A cell is kept until it is this much further off than where it would be begun. */
const KEEPS = 28;
/** How long ahead of the car a cell is begun, seconds, and how much sooner in any case, metres. */
const AHEAD = 1.6;
const SOONER = 12;
/** A district is begun this much further off than its first cell would be, metres, and so many seconds further ahead. */
const LAID_SOONER = 60;
const LAID_AHEAD = 4;
/** What is spent on it in every frame, whatever there is to spare, and at most while there is time enough, milliseconds: a district takes some fifty, and has three hundred frames at full speed. */
const LAID_LEAST = 0.4;
const LAID_MOST = 1;
/** And it is forgotten when its ground is further away than this, metres. */
const FORGET = 900;
/** How much later it is the turn of a cell that houses hide, as metres further off. */
const LATER = 60;
/** How far things reach out from where they stand, at most, metres: before they are built nobody knows. */
const ROOM = 6;
const NONE: Cell[] = [];
/** Fewer things than this at a street do not get a cell of their own. */
const FEW = 4;
/** Shadows are asked for only from cells this near: the sun's picture reaches no further. */
const SHADES = 60;
/** On a computer this much further than half the width of that picture, for its corners. */
const CORNERS = 14;
/** How long a cell that is late takes to come, seconds. */
const LATE = 0.5;
/** How many pools of light there can be at once, and how far off they are lit. */
const POOLS = { light: 160, full: 320 };
const LIT = 95;
/** The camera minds a scaffold only once the car is this far out from under it, metres. */
const CLEAR_OF = 3;

interface Cell {
  /** Its corner on the ground. */
  x: number;
  z: number;
  /** The ground its things' middles are on: its square, and a little more at the edge of a district. */
  over: [x0: number, z0: number, x1: number, z1: number];
  /** The streets it holds, each with its square, as they are looked up. */
  names: string[];
  items: DressItem[];
  lots: Lot[];
  /** About the room its things take up, before they are built: worked out when somebody first asks. */
  room: THREE.Box3 | null;
  /** Whether houses stand between it and the eye. */
  hidden: boolean;
  /** The paper screens in its houses' fronts, made with it the first time and then kept, tears and all. */
  screens: Screen[] | null;
  /** What has been broken in it: for each item, which of its things. */
  gone: Map<DressItem, Set<number>>;
  /** What stands there now, if it is built. */
  up: Standing | null;
}
/** A district, and what is known of it by now. */
interface Laid {
  district: District;
  /** The houses on its ground. */
  own: Lot[];
  /** The work on it, while it is being laid. */
  laying: Steps<void> | null;
  there: boolean;
  items: DressItem[];
  /** Its cells, by the square they are in: `cells` has the same ones. */
  squares: Map<number, Cell[]>;
  /** What was broken in it when it was forgotten: the number of the item, and which of its things. */
  broken: Array<[item: number, which: Set<number>]>;
}
interface Standing {
  solid: THREE.Mesh;
  ink: THREE.Mesh | null;
  joined: Joined;
  box: THREE.Box3;
  /** The room each of its items takes up, the one that was seen last before the others: as a rule it still is. */
  rooms: THREE.Box3[];
  /** It has only just been built, and nobody has asked yet whether it can be seen. */
  fresh: boolean;
  load: Load;
  /** Which item each thing that can break is part of, and which of its things it is. */
  from: Map<Thing, [DressItem, number]>;
  /** The circles the car is kept out of. */
  rings: Circle[];
  pools: Pool[];
  /** What the camera is to be kept out of, for as long as the thing stands. */
  tall: Array<{ thing: Thing; block: Block }>;
  /** How much of it has come, if it was late; and the paint that says so. */
  late: { come: { value: number }; paint: THREE.Material } | null;
  /** The boughs of what is green in it. */
  greens: Clump[];
}

export interface Dress extends DressPart {
  /** Everything that was broken stands again. */
  mend(): void;
}

export async function makeDress({ land, base, light, obstacles, pace }: ValleyAsks): Promise<Dress> {
  const kit = await valleyKit(base, light, pace);
  const lots = await lotsSoon(land, pace);
  // (On a phone it stays so. A computer sees further, and how far changes with how fast it draws: more.ts.)
  const seen = light ? { ...SEEN } : { ...more().dress };
  let shades = SHADES;
  const maker = new DressKit(kit, await inPieces(sheetsOf(kit, light), pace), seen);
  greens.rimAt(seen.from, seen.to);
  if (pace.due) await pace.rest();
  const object = new THREE.Group();
  object.name = 'Dress';

  // ---- Everything there is, by the square its middle is in and the street it stands at.
  const cells = new Map<number, Cell[]>();
  const keyOf = (gx: number, gz: number) => gx * 8192 + gz;
  const whose = districtsOf(land);
  const districts = DISTRICTS.map((district): Laid => ({ district, own: [], laying: null, there: false, items: [], squares: new Map(), broken: [] }));
  for (const lot of lots) {
    districts[whose(...middleOf(lot))].own.push(lot);
    if (pace.due) await pace.rest();
  }
  /** Work out what there is in a district, and in which cell. Nothing of it is there before all of it is. */
  function* lay(laid: Laid): Steps<void> {
    const items = yield* itemsOf(laid.district, { land, lots, own: laid.own, light });
    const byStreet = new Map<string, Cell>();
    const squares = new Map<number, Cell[]>();
    const nameOf = (gx: number, gz: number, x: number, z: number) => `${gx} ${gz} ${land.roadAt(x, z)?.index}`;
    for (const item of items) {
      // (What stands over the edge goes with the nearest of the district's own squares: the one it is in has its neighbour's cells.)
      const [ix, iz] = into(laid.district.ground, item.x, item.z);
      const [gx, gz] = [Math.floor(ix / CELL), Math.floor(iz / CELL)];
      const name = nameOf(gx, gz, item.x, item.z);
      let cell = byStreet.get(name);
      if (!cell) {
        cell = { x: gx * CELL, z: gz * CELL, over: [gx * CELL, gz * CELL, (gx + 1) * CELL, (gz + 1) * CELL], names: [name], items: [], lots: [], room: null, hidden: false, screens: null, gone: new Map(), up: null };
        byStreet.set(name, cell);
        const key = keyOf(gx, gz);
        (squares.get(key) ?? squares.set(key, []).get(key)!).push(cell);
      }
      cell.items.push(item);
      const { over } = cell;
      (over[0] = Math.min(over[0], item.x)), (over[1] = Math.min(over[1], item.z)), (over[2] = Math.max(over[2], item.x)), (over[3] = Math.max(over[3], item.z));
      yield;
    }
    // (Three things or fewer are not worth a cell, and so a call, of their own: they go with the most there is in the square.)
    for (const inSquare of squares.values()) {
      inSquare.sort((a, b) => b.items.length - a.items.length);
      while (inSquare.length > 1 && inSquare.at(-1)!.items.length < FEW) {
        const { items: few, names, over } = inSquare.pop()!;
        const mine = inSquare[0].over;
        inSquare[0].over = [Math.min(mine[0], over[0]), Math.min(mine[1], over[1]), Math.max(mine[2], over[2]), Math.max(mine[3], over[3])];
        inSquare[0].items.push(...few);
        for (const name of names) byStreet.set(name, inSquare[0]);
      }
      yield;
    }
    for (const lot of laid.own) {
      const [x, z] = middleOf(lot);
      const [gx, gz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
      // (Not where nothing is dressed: a cell with no things in it is no cell.)
      if (squares.has(keyOf(gx, gz))) byStreet.get(nameOf(gx, gz, x, z))?.lots.push(lot);
      yield;
    }
    if (laid.broken.length) {
      const was = new Map(laid.broken.map(([item, which]) => [items[item], which]));
      for (const inSquare of squares.values()) for (const cell of inSquare) for (const item of cell.items) if (was.has(item)) cell.gone.set(item, was.get(item)!);
    }
    for (const [key, inSquare] of squares) (cells.get(key) ?? cells.set(key, []).get(key)!).push(...inSquare);
    Object.assign(laid, { laying: null, there: true, items, squares, broken: [] });
  }
  const forget = (laid: Laid) => {
    const numbers = new Map(laid.items.map((item, i) => [item, i]));
    const broken: Laid['broken'] = [];
    for (const [key, inSquare] of laid.squares) {
      for (const cell of inSquare) {
        if (cell.up) letGo(cell);
        if (making?.cell === cell) {
          maker.clear();
          making = null;
        }
        for (const [item, which] of cell.gone) broken.push([numbers.get(item)!, which]);
      }
      const others = cells.get(key)!.filter((cell) => !inSquare.includes(cell));
      if (others.length) cells.set(key, others);
      else cells.delete(key);
    }
    Object.assign(laid, { there: false, items: [], squares: new Map(), broken });
  };
  /** Paper that has been torn stays torn: the screens of a house are the same ones each time it is come back to. */
  const screens = new Map<Lot, Screen | null>();
  const screenAt = (lot: Lot): Screen | null => {
    let screen = screens.get(lot);
    if (screen === undefined) screens.set(lot, (screen = screenOf(lot)));
    return screen;
  };
  const up = new Set<Cell>();
  const rows = new RowsHide(light ? seen.to : MOST.dress.to);
  await inPieces(rows.take(lots), pace);
  const roomOf = (cell: Cell): THREE.Box3 => {
    if (cell.up) return cell.up.box;
    if (cell.room) return cell.room;
    const box = (cell.room = new THREE.Box3());
    for (const { x, z } of cell.items) box.expandByPoint(spot.set(x, land.height(x, z), z));
    box.expandByScalar(ROOM);
    return box;
  };
  const spot = new THREE.Vector3();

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
  let making: { cell: Cell; next: number; solid: Circle[]; from: Map<Thing, [DressItem, number]>; pools: Pool[]; rooms: THREE.Box3[] } | null = null;
  /** What a thousand triangles, and joining a cell, have lately cost, milliseconds: a step that is not likely to fit is left for the next frame. */
  let thousand = 0.6;
  let joins = 0.3;
  const costs = () => {
    const item = making!.cell.items[making!.next];
    return item ? (item.weighs / 1000) * thousand : joins;
  };

  /** Do the next step of a cell. True when it is finished. */
  const step = (): boolean => {
    const { cell, solid, from, pools, rooms } = making!;
    const began = performance.now();
    const item = cell.items[making!.next++];
    if (item) {
      const first = maker.things.all.length;
      const lamp = maker.lamps.length;
      const corner = maker.laid;
      maker.foot = land.height(item.x, item.z);
      // (A kit that does what `Maker` lists, given as the builder it stands in for.)
      item.build(maker as unknown as TownBuilder, solid);
      maker.things.all.slice(first).forEach((thing, k) => {
        from.set(thing, [item, k]);
        thing.broken = cell.gone.get(item)?.has(k) ?? false;
      });
      if (maker.laid > corner) rooms.push(maker.roomFrom(corner));
      if (maker.lamps.length > lamp) pools.push(...poolsOf(maker.lamps.slice(lamp), wallBehind(cell), land.height));
      thousand += ((performance.now() - began) / Math.max(0.05, item.weighs / 1000) - thousand) * 0.05;
      return false;
    }
    raise(making!);
    making = null;
    joins += (performance.now() - began - joins) * 0.1;
    return true;
  };

  const raise = ({ cell, solid, from, pools, rooms }: NonNullable<typeof making>) => {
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
    cell.screens ??= cell.lots.flatMap((lot) => screenAt(lot) ?? []);
    const [x, z] = [cell.x + CELL / 2, cell.z + CELL / 2];
    const load: Load = { things, screens: cell.screens, x, z, reach: Math.max(0, ...[...things, ...cell.screens].map((each) => Math.hypot(each.x - x, each.z - z))) };
    breaking?.take(load);
    for (const ring of rings) obstacles.post(ring);
    const standing: Standing = { solid: mesh, ink, joined, box, rooms, fresh: true, load, from, rings: [...rings], pools: pools.concat(beforeScreens(cell)), tall: things.flatMap((thing) => scaffoldIn(thing, things) ?? []), late: null, greens: maker.greens };
    greens.plant(standing.greens, () => !cell.hidden && !standing.late, true);
    cell.up = standing;
    up.add(cell);
    poolsStale = true;
    maker.clear();
  };

  /** The way the wall looks that a lantern hangs at: it throws its light out into the street, not back through the wall. */
  const wallBehind = (cell: Cell) => (lamp: Lamp): Pool['out'] => {
    const wall = cell.lots.map(frontOf).find(({ x, z, ux, uz, long }) => {
      const [dx, dz] = [lamp.x - x, lamp.z - z];
      const out = dz * ux - dx * uz;
      return Math.abs(dx * ux + dz * uz) < long / 2 + 0.7 && out > -1 && out < 2.6;
    });
    return wall ? { x: -wall.uz, z: wall.ux } : null;
  };
  /** The light before a cell's paper screens. */
  const beforeScreens = (cell: Cell): Pool[] =>
    (cell.screens ?? []).flatMap(({ x, z, angle, paper }) => {
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      return paper.map((each) => laidOn({ x: x + cos * each.x, z: z - sin * each.x, out: { x: sin, z: cos }, half: each.width / 2 + 0.8, reach: 4.6, bright: 0.55, thing: null }, land.height));
    });

  const letGo = (cell: Cell) => {
    const { solid, ink, joined, load, rings, late } = cell.up!;
    object.remove(solid);
    if (ink) object.remove(ink);
    joined.solid.dispose();
    joined.ink?.dispose();
    greens.clear(cell.up!.greens);
    breaking?.drop(load);
    obstacles.clearPosts(rings);
    if (late) lates.push(late);
    cell.up = null;
    up.delete(cell);
    poolsStale = true;
  };

  // ---- Which district next.
  /** The nearest one that is not laid: how far off it is, and whether one of its cells could be wanted by now. */
  const unlaid = (eye: ValleyEye): { laid: Laid; far: number; due: boolean } | null => {
    let best: Laid | null = null;
    let least = seen.to + SOONER + SPILLS + LAID_SOONER + (AHEAD + LAID_AHEAD) * eye.speed;
    for (const laid of districts) {
      if (laid.there) continue;
      const { ground } = laid.district;
      const far = farFrom(ground, eye.x, eye.z);
      const [nx, nz] = into(ground, eye.x, eye.z);
      if (isBehind(eye, nx - eye.x, nz - eye.z, far)) continue;
      if (far < least) (least = far), (best = laid);
    }
    return best && { laid: best, far: least, due: least <= seen.to + SOONER + SPILLS + AHEAD * eye.speed };
  };
  /** Go on with a district, for so many milliseconds. True when it is there. */
  const layOn = (laid: Laid, most: number): boolean => {
    laid.laying ??= lay(laid);
    if (most === Infinity) atOnce(laid.laying);
    else for (const until = performance.now() + most; !laid.there && performance.now() < until; ) laid.laying!.next();
    return laid.there;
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
        // (By their numbers: a list gone through the short way leaves a scrap behind for every cell, in every frame.)
        const here = cells.get(keyOf(gx, gz)) ?? NONE;
        for (let k = 0; k < here.length; k++) {
          const cell = here[k];
          if (cell.up || !cell.items.length) continue;
          const far = farTo(cell, eye);
          if (far > reachTo(cell, eye) || isBehind(eye, cell.x + CELL / 2 - eye.x, cell.z + CELL / 2 - eye.z, far)) continue;
          const ahead = aheadOf(cell, eye);
          const hidden = far < seen.to && rows.hides(roomOf(cell));
          if (far < seen.to && !hidden) waiting++;
          if (far < nearest && ahead > 0 && !hidden) nearest = far;
          const turn = far + (spare === Infinity ? 0 : (1 - ahead) * 40 + (hidden ? LATER : 0));
          if (turn < least) (least = turn), (best = cell);
        }
      }
    return { cell: best, waiting, nearest };
  };

  // ---- What is drawn of what is there.
  /** Whether houses stand before every one of a cell's things. */
  const behindRows = ({ rooms }: Standing): boolean => {
    const at = rooms.findIndex((room) => !rows.hides(room));
    if (at > 0) [rooms[0], rooms[at]] = [rooms[at], rooms[0]];
    return at < 0;
  };
  const view = new THREE.Frustum();
  const both = new THREE.Matrix4();
  const show = (eye: ValleyEye, dt: number, moved: boolean) => {
    const { camera } = eye;
    view.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const cell of up) {
      const { solid, ink, joined, box } = cell.up!;
      const { min, max } = box;
      const far = long(Math.max(min.x - eye.x, 0, eye.x - max.x), Math.max(min.y - eye.y, 0, eye.y - max.y), Math.max(min.z - eye.z, 0, eye.z - max.z));
      const farthest = long(Math.max(max.x - eye.x, eye.x - min.x), Math.max(max.z - eye.z, eye.z - min.z), Math.max(max.y - eye.y, eye.y - min.y));
      if (moved || cell.up!.fresh) (cell.hidden = far < seen.to && behindRows(cell.up!)), (cell.up!.fresh = false);
      const sees = far < seen.to && !cell.hidden && view.intersectsBox(box);
      // (What throws a shadow from behind a row of houses throws it on the row.)
      solid.castShadow = joined.casts > 0 && far < shades && !cell.hidden;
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
  /** Where the camera is: the pieces of what breaks keep out of its face. */
  const from = new THREE.Vector3();
  return {
    name: 'dress',
    object,
    update(eye, dt, spare) {
      from.set(eye.x, eye.y, eye.z);
      if (!light) {
        const { dress, shade } = more();
        Object.assign(seen, dress);
        maker.rimAt(seen.from, seen.to);
        greens.rimAt(seen.from, seen.to);
        shades = shade.ahead + shade.reach + CORNERS;
      }
      const began = performance.now();
      const left = () => spare - (performance.now() - began);
      const moved = rows.look(eye.x, eye.y, eye.z);
      for (const cell of up) if (farTo(cell, eye) > reachTo(cell, eye) + KEEPS) letGo(cell);
      for (const laid of districts) if (laid.there && farFrom(laid.district.ground, eye.x, eye.z) > FORGET) forget(laid);
      // (Its cells are begun nearest first, so all that could be begun by now have to be known.)
      let soon = unlaid(eye);
      while (soon?.due && layOn(soon.laid, Math.max(LAID_LEAST, left()))) soon = unlaid(eye);
      let next = wanted(eye, spare);
      // (Whatever a frame has to spare, one step is done in it: a slow phone gets there too.)
      for (let steps = 0; making || next.cell; steps++) {
        if (!making) making = { cell: next.cell!, next: 0, solid: [], from: new Map(), pools: [], rooms: [] };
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
      // What is not wanted yet is laid with what is left of the time.
      if (soon && !soon.due) layOn(soon.laid, Math.min(LAID_MOST, Math.max(LAID_LEAST, left())));
      if (soon && soon.far < seen.to && !soon.laid.there) (next.waiting += 1), (next.nearest = Math.min(next.nearest, soon.far));
      last = next;
      show(eye, dt, moved);
      if (poolsStale && airUniforms.uLamp.value > 0) {
        poolsStale = false;
        const all = [...up].flatMap((cell) => cell.up!.pools);
        pools.set(all);
        lanternsHang(all);
      }
      // (While the sun is still on the street its light is laid over by the lamps' only a little.)
      pools.update(dt, airUniforms.uLamp.value * (0.32 + 0.68 * airUniforms.uNight.value), eye);
      return next.waiting > 0 || soon?.due === true;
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
        /** How many districts are laid, and what there is in them. */
        districts: districts.filter((laid) => laid.there).length,
        items: districts.reduce((sum, laid) => sum + laid.items.length, 0),
        triangles: Math.round(triangles),
        /** What the items said they would come to: it should be near the last. */
        weighs: Math.round(weighs),
        bytes,
        things,
        broken: breaking?.broken() ?? 0,
        torn: breaking?.torn() ?? 0,
      };
    },
    hides: (box) => rows.hides(box),
    meet(drive, dust) {
      const ground = (x: number, z: number) => land.ground(x, z, drive.y);
      pieces = makePieces(kit.walls, kit.straw, kit.plaster, light ? 12000 : 24000, ground);
      object.add(pieces.group);
      breaking = makeBreaking({
        things: new Things(),
        posts: obstacles.nearPosts,
        footprints: [],
        felt: true,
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
      obstacles.brokenBy(breaking);
    },
    after(dt) {
      breaking?.update(dt);
      pieces?.update(dt, from);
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
      for (const laid of districts) {
        laid.broken = [];
        for (const inSquare of laid.squares.values()) for (const cell of inSquare) cell.gone.clear();
      }
      // (A cell that is half built has been told already what was broken in it: it is begun again.)
      if (making) {
        maker.clear();
        making = null;
      }
      poolsStale = true;
    },
    tall(x, z, walls) {
      for (const cell of up)
        for (const { thing, block } of cell.up!.tall) {
          // (Not while the car is under it or just out from under it: the camera would be pulled right up to the car.)
          const far = Math.hypot(block.x - x, block.z - z);
          if (!thing.broken && far < block.halfW + 14 && far > block.halfD + CLEAR_OF) walls.push(block);
        }
    },
    onBroke,
  };
}

/** A scaffold among the things of a cell: boards held up by poles taller than the camera. The box it takes up, from the wall behind it to its outer poles. */
function scaffoldIn(thing: Thing, things: Thing[]): { thing: Thing; block: Block } | null {
  if (thing.low < 2 || !thing.parts.some((part) => part.kind === 'bench')) return null;
  const poles = things.filter((each) => each.of === thing && each.holds && each.parts[0].n[0] > 3);
  if (poles.length < 2) return null;
  const [a, b] = [poles[0], poles[poles.length - 1]];
  const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
  return { thing, block: { x: (x + thing.x) / 2, z: (z + thing.z) / 2, halfW: Math.hypot(b.x - a.x, b.z - a.z) / 2, halfD: Math.hypot(x - thing.x, z - thing.z) / 2, angle: Math.atan2(a.z - b.z, b.x - a.x), tall: true } };
}

/** (Not Math.hypot: it is slow, and leaves a scrap to be cleared away for every cell in every frame.) */
const long = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);

/** How far it is from the eye to the nearest side of a cell, metres. */
function farTo({ over }: Cell, eye: ValleyEye): number {
  const dx = Math.max(over[0] - SPILLS - eye.x, 0, eye.x - over[2] - SPILLS);
  const dz = Math.max(over[1] - SPILLS - eye.z, 0, eye.z - over[3] - SPILLS);
  return Math.sqrt(dx * dx + dz * dz);
}

/** Where a cell is as the eye looks: 1 straight ahead, -1 behind. */
function aheadOf({ x, z }: Cell, eye: ValleyEye): number {
  const dx = x + CELL / 2 - eye.x;
  const dz = z + CELL / 2 - eye.z;
  return (dx * eye.dx + dz * eye.dz) / (Math.sqrt(dx * dx + dz * dz) || 1);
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
