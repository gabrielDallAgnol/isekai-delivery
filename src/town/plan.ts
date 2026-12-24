import * as THREE from 'three';
import type { RoadPoint } from '../look/ground';
import type { TreeSpot } from '../look/trees';
import { widthOf, type BayAsk } from './bays';
import type { BuildingSpec, Footprint, TownBuilder } from './builder';
import { DYES, dress, farmyard, gate, handcart, noticeBoard, stoneLantern, teaSeat, townGround, watchTower, well, type Stack } from './props';

/**
 * The town: a post town on a highway, laid out once from a number, so it is the same town on every visit.
 *
 * A main street runs north to south with a cross street through its middle and a square at the crossing. Shops and
 * an inn stand at the middle, row houses and merchants' houses along the streets, storehouses behind them, farmhouses
 * at the edges, and a gate at each end. Every building is made of the same drawn bays and the same thatch (bays.ts,
 * builder.ts): what differs is which bays, how many, how many storeys, and the roof's shape and age.
 *
 * North is -z. The main street is the line x = 0.
 */

export const STREET = 7;
/** The built-up stretch of the main street, the cross street's place on it, and how far that street runs each way. */
const SOUTH = 96;
const NORTH = -124;
const CROSS = -12;
const CROSS_REACH = 82;

export interface TownPlan {
  footprints: Footprint[];
  /** Things too small to be a building's box: posts of gates, the well, barrels. */
  posts: Array<{ x: number; z: number; radius: number }>;
  roads: Array<{ points: RoadPoint[]; width: number }>;
  yards: Array<{ x: number; z: number; halfX: number; halfZ: number }>;
  trees: TreeSpot[];
  /** Where the car starts, and which way it faces. */
  start: { x: number; z: number; heading: number };
  /** The box the car is kept in. */
  limits: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** The middle of it all and how far it reaches, for the ground's painted sheet and a view from above. */
  middle: { x: number; z: number };
  reach: number;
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

const CLOTHS = DYES;

/** The kinds of building, each a way of using the same bays. `r` picks between its variations. */
function kinds(r: () => number): Record<string, () => BuildingSpec> {
  const pickOf = <T>(list: T[]): T => list[Math.floor(r() * list.length)];
  const age = () => (r() < 0.5 ? 0 : r() < 0.7 ? 1 : 2);
  const turned = (bays: BayAsk[]) => (r() < 0.5 ? bays : [...bays].reverse());
  return {
    farmhouse: () => ({ name: 'farmhouse', front: turned(['plaster', 'door', 'shoji', 'plaster:3']), side: ['plaster:1', 'lattice', 'plaster:2'], roof: 'hipgable', pitch: 42, roofTone: age() }),
    longhouse: () => ({ name: 'long farmhouse', front: turned(['plaster:1', 'shoji', 'door', 'shoji', 'plaster']), side: ['plaster:1', 'lattice', 'plaster'], roof: 'hipgable', pitch: 43, roofTone: age() }),
    rowhouse: () => {
      const homes = 2 + Math.floor(r() * 3);
      const front: BayAsk[] = [];
      for (let i = 0; i < homes; i++) front.push('door', r() < 0.6 ? 'shoji' : 'plaster');
      return { name: 'row house', front, side: ['plaster:1', 'plaster'], roof: 'gable', pitch: 34, overhang: 0.7, roofTone: r() < 0.5 ? 1 : 3 };
    },
    shop: () => ({
      name: 'shop',
      front: turned(pickOf<BayAsk[]>([['shoji', 'door'], ['door', 'shoji', 'plaster:3'], ['plaster:1', 'door', 'shoji']])),
      side: pickOf<BayAsk[]>([['plaster', 'lattice', 'plaster:1'], ['plaster:1', 'lattice', 'plaster:2', 'plaster']]),
      roof: r() < 0.6 ? 'gable' : 'hip',
      pitch: 37,
      overhang: 0.75,
      roofTone: pickOf([0, 1, 3]),
      awning: { cloth: pickOf(CLOTHS) },
      lantern: r() < 0.5,
    }),
    inn: () => ({
      name: 'inn',
      front: turned(['shoji', 'door', 'shoji', 'lattice']),
      side: ['plaster', 'lattice', 'plaster:1', 'plaster'],
      upper: { front: ['shoji', 'lattice', 'shoji'], side: ['shoji', 'plaster:1'] },
      roof: 'hipgable',
      pitch: 38,
      roofTone: pickOf([0, 1]),
      awning: { cloth: pickOf(CLOTHS) },
      lantern: true,
    }),
    merchant: () => ({
      name: "merchant's house",
      front: turned(['plaster', 'door', 'shoji', 'plaster:1']),
      side: ['plaster', 'lattice', 'plaster'],
      upper: { front: ['lattice', 'plaster', 'lattice'], side: ['plaster:1', 'lattice'] },
      roof: r() < 0.5 ? 'gable' : 'hipgable',
      pitch: 36,
      overhang: 0.8,
      roofTone: pickOf([1, 3]),
    }),
    storehouse: () => ({ name: 'storehouse', front: turned(['plaster:1', 'door']), side: ['plaster', 'plaster:1'], roof: 'gable', pitch: 40, overhang: 0.55, roofTone: 3, whiten: 0.85, tall: 1.4 }),
    shed: () => ({ name: 'shed', front: ['door'], side: ['plaster'], roof: r() < 0.5 ? 'pyramid' : 'hip', pitch: 44, overhang: 0.6, roofTone: age() }),
    teahouse: () => ({ name: 'tea house', front: ['shoji', 'plaster:3'], side: ['shoji'], roof: 'hip', pitch: 40, overhang: 0.8, roofTone: 0, awning: { cloth: 0x9a2c28 } }),
  };
}

/** Lay the town out and build it. */
export function buildTown(builder: TownBuilder, seed = 1603, most = 170): TownPlan {
  const r = seeded(seed);
  const make = kinds(r);
  const kit = builder.kit;
  const posts: TownPlan['posts'] = [];
  const yards: TownPlan['yards'] = [];
  const between = (a: number, b: number) => a + (b - a) * r();
  const here = new THREE.Matrix4();
  const at = (x: number, z: number, angle = 0) => here.makeRotationY(angle).setPosition(x, 0, z).clone();
  const timber = builder.flat(0x3d2c22, 0.08);
  const paleWood = builder.flat(0x6d5340, 0.07);
  const stone = builder.flat(0x8b8680, 0.05);

  // ---- The streets. The main street and the cross street are the old highway and the road that meets it; two
  // lanes run behind the main street and two more join them, so the town is blocks and not one line of houses.
  interface Street {
    along: 'z' | 'x';
    at: number;
    from: number;
    to: number;
    width: number;
    kind: (t: number) => string;
  }
  const centre = (t: number, other: number) => Math.hypot(t - CROSS, other) < 40;
  const mainKind = (z: number) => {
    const far = Math.abs(z - CROSS);
    if (far < 36) return r() < 0.62 ? 'shop' : r() < 0.6 ? 'merchant' : 'inn';
    if (far < 72) return r() < 0.35 ? 'shop' : r() < 0.5 ? 'merchant' : r() < 0.7 ? 'rowhouse' : 'farmhouse';
    return r() < 0.5 ? 'rowhouse' : r() < 0.7 ? 'farmhouse' : 'longhouse';
  };
  const crossKind = (x: number) => (Math.abs(x) < 42 ? (r() < 0.4 ? 'rowhouse' : r() < 0.6 ? 'shop' : 'merchant') : r() < 0.55 ? 'rowhouse' : 'farmhouse');
  const laneKind = (t: number) => (centre(t, 40) && r() < 0.3 ? 'merchant' : r() < 0.42 ? 'rowhouse' : r() < 0.5 ? 'farmhouse' : r() < 0.6 ? 'storehouse' : r() < 0.6 ? 'shed' : 'longhouse');
  const WEST = -40;
  const EAST = 47;
  const streets: Street[] = [
    { along: 'z', at: 0, from: SOUTH, to: NORTH, width: STREET, kind: mainKind },
    { along: 'x', at: CROSS, from: -CROSS_REACH, to: CROSS_REACH, width: STREET - 1, kind: crossKind },
    { along: 'z', at: WEST, from: SOUTH - 18, to: NORTH + 18, width: 5, kind: laneKind },
    { along: 'z', at: EAST, from: SOUTH - 18, to: NORTH + 18, width: 5, kind: laneKind },
    { along: 'x', at: 46, from: WEST, to: EAST, width: 5, kind: laneKind },
    { along: 'x', at: -78, from: WEST, to: EAST, width: 5, kind: laneKind },
  ];
  // The square, north-east of the crossing.
  const square = { x0: STREET / 2 + 1.5, x1: EAST - 4, z0: CROSS - STREET / 2 - 1.5, z1: CROSS - 46 };
  /** Ground nothing may be built on: the streets themselves and the square. */
  const kept: Array<{ x: number; z: number; hx: number; hz: number }> = [{ x: (square.x0 + square.x1) / 2, z: (square.z0 + square.z1) / 2, hx: (square.x1 - square.x0) / 2, hz: (square.z0 - square.z1) / 2 }];
  for (const s of streets) {
    const mid = (s.from + s.to) / 2;
    const half = Math.abs(s.to - s.from) / 2 + 8;
    kept.push(s.along === 'z' ? { x: s.at, z: mid, hx: s.width / 2 + 0.4, hz: half } : { x: mid, z: s.at, hx: half, hz: s.width / 2 + 0.4 });
  }
  const built: Array<{ x: number; z: number; hx: number; hz: number }> = [];
  const fits = (x: number, z: number, hx: number, hz: number, room = 0.35) => ![...kept, ...built].some((k) => Math.abs(k.x - x) < k.hx + hx + room && Math.abs(k.z - z) < k.hz + hz + room);
  const stand = (spec: BuildingSpec, x: number, z: number, angle: number): boolean => {
    const w = widthOf(kit, spec.front) / 2 + 0.15;
    const d = widthOf(kit, spec.side) / 2 + 0.15 + (spec.awning ? 0.9 : 0);
    const quarter = Math.abs(Math.sin(angle)) > 0.7;
    const hx = quarter ? d : w;
    const hz = quarter ? w : d;
    if (!fits(x, z, hx, hz)) return false;
    builder.building(spec, x, z, angle);
    built.push({ x, z, hx, hz });
    return true;
  };
  for (const s of streets) {
    for (const side of [-1, 1]) {
      // (Fronts face the street. On a street that runs north, the west side's fronts face east, a quarter turn.)
      const angle = s.along === 'z' ? (side < 0 ? Math.PI / 2 : -Math.PI / 2) : side < 0 ? 0 : Math.PI;
      const step = Math.sign(s.to - s.from);
      let t = s.from;
      for (let guard = 0; guard < 140 && (s.to - t) * step > 4; guard++) {
        const spec = make[s.kind(t)]();
        const w = widthOf(kit, spec.front);
        const d = widthOf(kit, spec.side);
        const back = s.width / 2 + between(0.3, 1.0) + d / 2 + (spec.awning ? 1.75 : 0);
        const mid = t + step * (w / 2);
        const x = s.along === 'z' ? s.at + side * back : mid;
        const z = s.along === 'z' ? mid : s.at + side * back;
        if ((s.to - (t + step * w)) * step > 0 && stand(spec, x, z, angle)) t += step * (w + between(0.6, 2.2));
        else t += step * 2.5;
      }
    }
  }

  // ---- The square: the inn at its head, a tea house, the well and the watch tower.
  yards.push({ x: (square.x0 + square.x1) / 2, z: (square.z0 + square.z1) / 2, halfX: (square.x1 - square.x0) / 2 + 2, halfZ: (square.z0 - square.z1) / 2 + 2 });
  kept.shift();
  const inn = make.inn();
  stand(inn, (square.x0 + square.x1) / 2 + 3, square.z1 + widthOf(kit, inn.side) / 2 + 2.6, 0);
  const tea = make.teahouse();
  stand(tea, square.x1 - widthOf(kit, tea.side) / 2 - 2.6, (square.z0 + square.z1) / 2 + 6, -Math.PI / 2);
  kept.unshift({ x: (square.x0 + square.x1) / 2, z: (square.z0 + square.z1) / 2, hx: (square.x1 - square.x0) / 2, hz: (square.z0 - square.z1) / 2 });

  // What ground is free for the small things (props.ts): off the streets, out of the buildings, clear of each other.
  const ground = townGround(
    builder.footprints,
    streets.map((s) => {
      // (The two old roads run on out of the town; the lanes stop at its edge.)
      const out = s.width >= STREET - 1 ? 170 : 4;
      const a = Math.min(s.from, s.to) - out;
      const b = Math.max(s.from, s.to) + out;
      return s.along === 'z' ? { x0: s.at, z0: a, x1: s.at, z1: b, width: s.width } : { x0: a, z0: s.at, x1: b, z1: s.at, width: s.width };
    }),
    posts
  );
  // The well: a stone ring under a little roof on two posts.
  {
    const wx = (square.x0 + square.x1) / 2 - 4;
    const wz = (square.z0 + square.z1) / 2 + 6;
    well(builder, at(wx, wz, 0.3), posts);
  }
  // The watch tower: four tall legs, a floor with a rail, a ladder, a little roof and a bell.
  {
    const tx = square.x0 + 5;
    const tz = square.z1 + 6;
    watchTower(builder, at(tx, tz, 0.1), posts);
  }
  // The tea house's bench under a red parasol.
  {
    const bx = square.x1 - 11;
    const bz = (square.z0 + square.z1) / 2 + 4;
    teaSeat(builder, at(bx, bz, 0.25), posts);
  }
  // The board the town's notices hang on, turned to the crossing; a cart left standing before the inn; and a stone
  // lantern at each side of the way to the inn's door.
  {
    noticeBoard(builder, at(square.x0 + 3.2, square.z0 - 19, -Math.PI / 4), posts);
    handcart(builder, at(square.x1 - 9.5, square.z1 + 15.5, 2.3), 'crates', posts);
    const lz = square.z1 + widthOf(kit, inn.side) + 5.3;
    for (const s of [-1, 1]) stoneLantern(builder, at((square.x0 + square.x1) / 2 + 3 + s * 3.4, lz, 0), posts);
  }

  // ---- A gate at each end of the main street: two great posts, two beams, a roof.
  for (const gz of [SOUTH + 10, NORTH - 10]) gate(builder, at(0, gz, 0), posts);

  // ---- Inside the blocks: storehouses and sheds, wherever there is room behind the houses.
  const taken = (x: number, z: number, radius: number) => !fits(x, z, radius, radius, 0);
  const lining = builder.footprints.length;
  for (let i = 0; i < 400 && builder.footprints.length < lining + 34; i++) {
    const x = between(WEST - 16, EAST + 16);
    const z = between(NORTH + 6, SOUTH - 6);
    const spec = make[r() < 0.55 ? 'storehouse' : 'shed']();
    stand(spec, x, z, Math.floor(r() * 4) * (Math.PI / 2));
  }

  // ---- Farmhouses outside the town, each in its yard behind a board fence, with stacks of straw.
  const farms: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 400 && farms.length < 12; i++) {
    const x = between(-118, 118);
    const z = between(NORTH - 44, SOUTH + 44);
    if (x > WEST - 30 && x < EAST + 30 && z > NORTH - 8 && z < SOUTH + 8) continue;
    if (farms.some((f) => Math.hypot(f.x - x, f.z - z) < 34) || taken(x, z, 14)) continue;
    farms.push({ x, z });
    const spec = make[r() < 0.6 ? 'farmhouse' : 'longhouse']();
    // (It looks toward the town.)
    const angle = Math.atan2(-x, CROSS - z) + between(-0.5, 0.5);
    builder.building(spec, x, z, angle);
    built.push({ x, z, hx: 9, hz: 9 });
    yards.push({ x, z, halfX: 11, halfZ: 10 });
    const m = at(x, z, angle);
    const w = widthOf(kit, spec.front);
    // A fence across the front of the yard, with a gap to come in by, stacks of straw, and what a farm leaves out of
    // doors (props.ts). Where the stacks stand and how big they are is thrown here, as it always was.
    const stacks: Stack[] = [];
    for (let k = 0; k < 2 + Math.floor(r() * 3); k++) {
      const radius = between(0.9, 1.3);
      const high = between(1.5, 2.1);
      stacks.push({ radius, high, x: -w / 2 - between(2, 5), z: between(-3, 5) });
    }
    farmyard(builder, m, w, stacks, ground);
  }

  // ---- Things in the street: what stands at each door, under each eave and before each shop (props.ts). The dice
  // of the houses that trade are thrown here, one for one as they always were, so that everything laid out after
  // them stays where it was.
  for (const f of [...builder.footprints]) {
    const m = at(f.x, f.z, f.angle);
    if (!['shop', 'inn', "merchant's house", 'tea house'].includes(f.name)) {
      dress(builder, m, f, ground);
      continue;
    }
    const goods = r();
    const side = r() < 0.5 ? -1 : 1;
    let count = 0;
    if (goods < 0.3) while (count < 2 + Math.floor(r() * 2)) count++;
    const turns = goods >= 0.55 && goods < 0.75 ? [between(-0.2, 0.2), between(-0.2, 0.2)] : [];
    const banner = r() < 0.45 ? CLOTHS[Math.floor(r() * CLOTHS.length)] : undefined;
    dress(builder, m, f, ground, { goods, side, count, turns, banner });
  }

  // ---- The ground under it: trodden earth along the streets and under every building.
  for (const f of builder.footprints) {
    const cos = Math.abs(Math.cos(f.angle));
    const sin = Math.abs(Math.sin(f.angle));
    yards.push({ x: f.x, z: f.z, halfX: f.halfW * cos + f.halfD * sin + 2.2, halfZ: f.halfW * sin + f.halfD * cos + 2.2 });
  }
  const roads: TownPlan['roads'] = [];
  for (const s of streets) {
    // (The two old roads run on out of the town; the lanes stop at its edge.)
    const out = s.width >= STREET - 1 ? 170 : 4;
    const a = Math.min(s.from, s.to) - out;
    const b = Math.max(s.from, s.to) + out;
    roads.push({ points: s.along === 'z' ? [{ x: s.at, z: a }, { x: s.at, z: b }] : [{ x: a, z: s.at }, { x: b, z: s.at }], width: s.width });
    const mid = (s.from + s.to) / 2;
    const half = Math.abs(s.to - s.from) / 2 + 3;
    yards.push(s.along === 'z' ? { x: s.at, z: mid, halfX: s.width / 2 + 3.5, halfZ: half } : { x: mid, z: s.at, halfX: half, halfZ: s.width / 2 + 3.5 });
  }

  // ---- Trees: woods round about, and a pine here and there among the houses.
  const trees: TreeSpot[] = [];
  const clear = (x: number, z: number, room: number) => !taken(x, z, room);
  for (let i = 0; i < 900 && trees.length < most; i++) {
    const x = between(-200, 200);
    const z = between(NORTH - 150, SOUTH + 150);
    const inTown = x > WEST - 24 && x < EAST + 24 && z > NORTH - 4 && z < SOUTH + 4;
    if (inTown && r() < 0.8) continue;
    if (!clear(x, z, inTown ? 4.5 : 3)) continue;
    const low = r() < 0.25;
    trees.push(low ? { kind: r() < 0.5 ? 'bush_a' : r() < 0.6 ? 'bush_b' : 'tree_sapling', x, z, scale: between(1.2, 2.4), turn: r() * 6.28 } : { kind: r() < 0.6 ? 'tree_pine_b' : 'tree_pine_a', x, z, scale: between(0.9, 1.7), turn: r() * 6.28 });
  }
  for (const t of trees) if (t.kind.startsWith('tree_pine')) posts.push({ x: t.x, z: t.z, radius: 0.35 * t.scale });

  return {
    footprints: builder.footprints,
    posts,
    roads,
    yards,
    trees,
    start: { x: 0, z: SOUTH + 46, heading: 0 },
    limits: { minX: -190, maxX: 190, minZ: NORTH - 140, maxZ: SOUTH + 140 },
    middle: { x: 0, z: (SOUTH + NORTH) / 2 },
    reach: 150,
  };
}
