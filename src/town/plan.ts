import * as THREE from 'three';
import type { Paddy } from '../look/water';
import type { RoadPoint } from '../look/ground';
import type { TreeSpot } from '../look/trees';
import { widthOf, type BayAsk } from './bays';
import type { BuildingSpec, Footprint, TownBuilder } from './builder';
import { Land, winding } from './land';
import { raiseLandmarks, type Landmark } from './landmarks';
import { DYES, dress, farmyard, gate, handcart, noticeBoard, stoneLantern, teaSeat, townGround, watchTower, well, type Stack } from './props';
import { layWalks, type Walks } from './walks';

/**
 * The town: a post town on a highway, laid out once from a number, so it is the same town on every visit.
 *
 * A main street runs north to south with a cross street through its middle and a square at the crossing. Shops and
 * an inn stand at the middle, row houses and merchants' houses along the streets, storehouses behind them, farmhouses
 * at the edges, and a gate at each end. Every building is made of the same drawn bays and the same thatch (bays.ts,
 * builder.ts): what differs is which bays, how many, how many storeys, and the roof's shape and age.
 *
 * North is -z. The main street is the line x = 0.
 *
 * It is laid out to be driven fast through (the owner, 25 December 2026: "the town space does not help much"). The
 * streets are three cars wide between their channels where a real post town's would be one, nothing is built on the
 * corners, and a loop of open road with no square corner in it runs right round the town and its two gates, meeting
 * every way out: docs/town.md, "Room to drive".
 */

export const STREET = 12;
/** The cross street, the lanes behind, and the loop round the town. */
const CROSS_WIDE = 11;
const LANE = 8;
const LOOP = 13;
/** Nothing is built this near a corner where two streets meet, past the streets' own edges: it is seen round, and cut. */
const CORNER = 4.5;
/** The built-up stretch of the main street, the cross street's place on it, and how far that street runs each way. */
const SOUTH = 96;
const NORTH = -124;
const CROSS = -12;
const CROSS_REACH = 80;
/** The loop, as places it passes through: out of each gate and across each end of the cross street, swinging in and out on the way so that no stretch of it is only straight. */
const LOOP_BY: RoadPoint[] = [
  { x: 0, z: 119 },
  { x: 42, z: 116 },
  { x: 78, z: 96 },
  { x: 92, z: 58 },
  { x: 86, z: 20 },
  { x: 91, z: -16 },
  { x: 98, z: -58 },
  { x: 88, z: -104 },
  { x: 72, z: -140 },
  { x: 36, z: -160 },
  { x: 0, z: -156 },
  { x: -36, z: -162 },
  { x: -72, z: -146 },
  { x: -90, z: -108 },
  { x: -86, z: -66 },
  { x: -93, z: -24 },
  { x: -88, z: 18 },
  { x: -94, z: 56 },
  { x: -80, z: 94 },
  { x: -44, z: 114 },
];

export interface TownPlan {
  footprints: Footprint[];
  /** Things too small to be a building's box: posts of gates, the well, barrels. */
  posts: Array<{ x: number; z: number; radius: number }>;
  roads: Array<{ points: RoadPoint[]; width: number }>;
  /** The streets as straight lines, where the place is a town laid out in them: which way each runs, where, from where to where, and how wide. */
  streets?: Array<{ along: 'z' | 'x'; at: number; from: number; to: number; width: number }>;
  yards: Array<{ x: number; z: number; halfX: number; halfZ: number }>;
  trees: TreeSpot[];
  /** The flooded fields, for planting rice in, if there are any. */
  paddies?: Paddy[];
  /** Where the car starts, and which way it faces. */
  start: { x: number; z: number; heading: number };
  /** The box the car is kept in. */
  limits: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** The middle of the land and the length of its side, for the ground's painted sheet. */
  middle: { x: number; z: number };
  size: number;
  /** The land's shape: flat under the town, hills round it, the roads cut into them. */
  land: Land;
  /** The walkways along the two old roads and on the square (walks.ts), if the place has any. */
  walks?: Walks;
  /** Places in the square that people go to (people.ts): where each is, and which way it is turned. */
  spots?: Record<string, { x: number; z: number; turn: number }>;
  /** What can be seen from far off and found again (landmarks.ts): the shrine, the castle. */
  landmarks?: Landmark[];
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
export function buildTown(builder: TownBuilder, seed = 1603, most = 170, cells = 256): TownPlan {
  const r = seeded(seed);
  const make = kinds(r);
  const kit = builder.kit;
  const posts: TownPlan['posts'] = [];
  const yards: TownPlan['yards'] = [];
  const spots: NonNullable<TownPlan['spots']> = {};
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
    if (far < 36) return r() < 0.8 ? 'shop' : r() < 0.6 ? 'merchant' : 'inn';
    if (far < 72) return r() < 0.55 ? 'shop' : r() < 0.5 ? 'merchant' : r() < 0.7 ? 'rowhouse' : 'farmhouse';
    return r() < 0.5 ? 'rowhouse' : r() < 0.7 ? 'farmhouse' : 'longhouse';
  };
  const crossKind = (x: number) => (Math.abs(x) < 42 ? (r() < 0.2 ? 'rowhouse' : r() < 0.8 ? 'shop' : 'merchant') : r() < 0.55 ? 'rowhouse' : 'farmhouse');
  const laneKind = (t: number) => (centre(t, 40) && r() < 0.3 ? 'merchant' : r() < 0.42 ? 'rowhouse' : r() < 0.5 ? 'farmhouse' : r() < 0.6 ? 'storehouse' : r() < 0.6 ? 'shed' : 'longhouse');
  const WEST = -50;
  const EAST = 58;
  const streets: Street[] = [
    { along: 'z', at: 0, from: SOUTH, to: NORTH, width: STREET, kind: mainKind },
    { along: 'x', at: CROSS, from: -CROSS_REACH, to: CROSS_REACH, width: CROSS_WIDE, kind: crossKind },
    { along: 'z', at: WEST, from: SOUTH - 18, to: NORTH + 18, width: LANE, kind: laneKind },
    { along: 'z', at: EAST, from: SOUTH - 18, to: NORTH + 18, width: LANE, kind: laneKind },
    { along: 'x', at: 46, from: WEST, to: EAST, width: LANE, kind: laneKind },
    { along: 'x', at: -78, from: WEST, to: EAST, width: LANE, kind: laneKind },
  ];
  // The square, north-east of the crossing.
  const square = { x0: STREET / 2 + 1.5, x1: EAST - 4, z0: CROSS - CROSS_WIDE / 2 - 1.5, z1: CROSS - 50 };
  /** Ground nothing may be built on: the streets themselves and the square. */
  const kept: Array<{ x: number; z: number; hx: number; hz: number }> = [{ x: (square.x0 + square.x1) / 2, z: (square.z0 + square.z1) / 2, hx: (square.x1 - square.x0) / 2, hz: (square.z0 - square.z1) / 2 }];
  for (const s of streets) {
    const mid = (s.from + s.to) / 2;
    const half = Math.abs(s.to - s.from) / 2 + 8;
    kept.push(s.along === 'z' ? { x: s.at, z: mid, hx: s.width / 2 + 0.4, hz: half } : { x: mid, z: s.at, hx: half, hz: s.width / 2 + 0.4 });
  }
  // The two old roads as they run on out of the town (south, as far as the road from the pass is straight).
  kept.push({ x: 0, z: NORTH - 100, hx: STREET / 2 + 0.4, hz: 100 }, { x: 0, z: SOUTH + 30, hx: STREET / 2 + 0.4, hz: 30 }, { x: 0, z: CROSS, hx: CROSS_REACH + 190, hz: CROSS_WIDE / 2 + 0.4 });
  // The corners, left open; and the loop, a box for each few metres of it.
  for (const s of streets) for (const o of streets) {
    if (s.along !== 'z' || o.along !== 'x') continue;
    if (o.at > Math.max(s.from, s.to) + 1 || o.at < Math.min(s.from, s.to) - 1 || s.at < Math.min(o.from, o.to) - 1 || s.at > Math.max(o.from, o.to) + 1) continue;
    kept.push({ x: s.at, z: o.at, hx: s.width / 2 + CORNER, hz: o.width / 2 + CORNER });
  }
  const loop = winding([...LOOP_BY, LOOP_BY[0]], 4, true);
  for (const p of loop) kept.push({ x: p.x, z: p.z, hx: LOOP / 2 + 1.5, hz: LOOP / 2 + 1.5 });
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
  // First the houses that jobs are for and that a post town would not be without, where garage/goods.ts and
  // garage/errands.ts say they are: an inn at the far end of the main street, one south of the crossing and one at it,
  // and the two merchants' houses. The rest of each street fills in round them.
  for (const [kind, side, z] of [['inn', -1, -100], ['inn', 1, 31], ['inn', 1, 9], ['merchant', -1, 30], ['merchant', 1, -112]] as const) {
    const spec = make[kind]();
    stand(spec, side * (STREET / 2 + 0.6 + widthOf(kit, spec.side) / 2 + (spec.awning ? 1.75 : 0.4)), z, side < 0 ? Math.PI / 2 : -Math.PI / 2);
  }
  for (const s of streets) {
    for (const side of [-1, 1]) {
      // (Fronts face the street. On a street that runs north, the west side's fronts face east, a quarter turn.)
      const angle = s.along === 'z' ? (side < 0 ? Math.PI / 2 : -Math.PI / 2) : side < 0 ? 0 : Math.PI;
      const step = Math.sign(s.to - s.from);
      let t = s.from;
      for (let guard = 0; guard < 200 && (s.to - t) * step > 4; guard++) {
        // (A few kinds are tried at each place before it is left empty: the wide streets take ground from the blocks,
        // and a front with holes in it is not a street.)
        let stood = 0;
        for (let go = 0; go < 4 && !stood; go++) {
          const spec = make[s.kind(t)]();
          const w = widthOf(kit, spec.front);
          const d = widthOf(kit, spec.side);
          // (A front with no lean-to stands a stride further back: nearer than 0.9, `fits` has it standing in the street, and turned nearly every such house away.)
          const back = s.width / 2 + between(0.3, 1.0) + d / 2 + (spec.awning ? 1.75 : 0.65);
          const mid = t + step * (w / 2);
          const x = s.along === 'z' ? s.at + side * back : mid;
          const z = s.along === 'z' ? mid : s.at + side * back;
          if ((s.to - (t + step * w)) * step > 0 && stand(spec, x, z, angle)) stood = w + between(0.6, 2.2);
        }
        t += step * (stood || 1.5);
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
    [...streets.map((s) => {
      // (The two old roads run on out of the town; the lanes stop at its edge.)
      const out = s.width >= CROSS_WIDE ? 170 : 4;
      const a = Math.min(s.from, s.to) - out;
      const b = Math.max(s.from, s.to) + out;
      return s.along === 'z' ? { x0: s.at, z0: a, x1: s.at, z1: b, width: s.width } : { x0: a, z0: s.at, x1: b, z1: s.at, width: s.width };
    }), ...loop.slice(1).map((p, i) => ({ x0: loop[i].x, z0: loop[i].z, x1: p.x, z1: p.z, width: LOOP }))],
    posts
  );
  // The well: a stone ring under a little roof on two posts.
  {
    const wx = (square.x0 + square.x1) / 2 - 4;
    const wz = (square.z0 + square.z1) / 2 + 6;
    well(builder, at(wx, wz, 0.3), posts);
    spots.well = { x: wx, z: wz, turn: 0.3 };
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
    builder.things.one(() => teaSeat(builder, at(bx, bz, 0.25), posts), { at: at(bx, bz, 0.25), radius: 1.1, claims: posts });
    spots.seat = { x: bx, z: bz, turn: 0.25 };
  }
  // The board the town's notices hang on, turned to the crossing; a cart left standing before the inn; and a stone
  // lantern at each side of the way to the inn's door.
  {
    noticeBoard(builder, at(square.x0 + 3.2, square.z0 - 19, -Math.PI / 4), posts);
    spots.board = { x: square.x0 + 3.2, z: square.z0 - 19, turn: -Math.PI / 4 };
    builder.things.one(() => handcart(builder, at(square.x1 - 9.5, square.z1 + 15.5, 2.3), 'crates', posts), { at: at(square.x1 - 9.5, square.z1 + 15.5, 2.3), radius: 1.2, claims: posts });
    const lz = square.z1 + widthOf(kit, inn.side) + 5.3;
    for (const s of [-1, 1]) stoneLantern(builder, at((square.x0 + square.x1) / 2 + 3 + s * 3.4, lz, 0), posts);
  }

  // ---- A gate at each end of the main street: two great posts, two beams, a roof.
  for (const gz of [SOUTH + 10, NORTH - 10]) gate(builder, at(0, gz, 0), posts, STREET / 2 + 0.7);

  // ---- Rice fields on the flat ground either side of the town: flooded squares between low banks of earth. The water
  // mirrors the sky (look/water.ts), and the rice that stands in it is planted by whoever shows the town.
  const paddies: Paddy[] = [];
  {
    const water = builder.water();
    const bank = builder.flat(0x9c8763, 0.04);
    const field = (x0: number, z0: number, w: number, d: number) => {
      const m = at(x0 + w / 2, z0 + d / 2);
      const sheet = new THREE.PlaneGeometry(w - 0.5, d - 0.5);
      sheet.rotateX(-Math.PI / 2);
      const uv = sheet.getAttribute('uv');
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (w - 0.5), (1 - uv.getY(k)) * (d - 0.5));
      sheet.translate(0, 0.07, 0);
      builder.add(sheet, water, m, 0, false, true);
      paddies.push({ x: x0 + 0.25, z: z0 + 0.25, w: w - 0.5, d: d - 0.5, y: 0.07 });
      for (const s of [-1, 1]) {
        builder.box(bank, m, w + 0.5, 0.2, 0.55, 0, 0, s * (d / 2));
        builder.box(bank, m, 0.55, 0.2, d + 0.5, s * (w / 2), 0, 0);
      }
    };
    // (Outside the loop, and in three pieces: the cross street runs out between the two western ones.)
    for (const [fx, fz, cols, rows] of [[-162, -66, 3, 3], [-162, -3, 3, 2], [109, 8, 3, 5]] as const) {
      const w = 17.5;
      const d = 15;
      for (let cx = 0; cx < cols; cx++) for (let cz = 0; cz < rows; cz++) field(fx + cx * w, fz + cz * d, w, d);
      built.push({ x: fx + (cols * w) / 2, z: fz + (rows * d) / 2, hx: (cols * w) / 2 + 2, hz: (rows * d) / 2 + 2 });
    }
  }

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
  // (The ground beside the road in from the pass, just outside the loop, is the shrine's: landmarks.ts finds it free.)
  const shrines = (x: number, z: number, room: number) => Math.abs(Math.abs(x) - (STREET / 2 + 16)) < 14 + room && Math.abs(z - (SOUTH + 40)) < 11 + room;
  for (let i = 0; i < 400 && farms.length < 12; i++) {
    const x = between(-150, 150);
    const z = between(NORTH - 44, SOUTH + 44);
    if (x > WEST - 30 && x < EAST + 30 && z > NORTH - 8 && z < SOUTH + 8) continue;
    if (farms.some((f) => Math.hypot(f.x - x, f.z - z) < 34) || taken(x, z, 14) || shrines(x, z, 11)) continue;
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

  // ---- The walkways: along each side of the two old roads a stone-edged channel and a strip of flat stones, and
  // paving before the houses on the square (walks.ts). Laid now that every house is standing, and before the things
  // at their doors, which stand on it.
  const walks = layWalks(builder, streets, CROSS_WIDE, square, builder.footprints);
  ground.rise = walks.rise;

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
  // The highway comes down to the south gate from a pass in the hills, in bends: the one stretch of road in this
  // lab that is a road to drive and not a street to look at.
  const pass = winding([
    { x: 0, z: SOUTH },
    { x: 0, z: SOUTH + 26 },
    { x: 0, z: SOUTH + 56 },
    { x: 9, z: SOUTH + 88 },
    { x: 36, z: SOUTH + 112 },
    { x: 60, z: SOUTH + 142 },
    { x: 46, z: SOUTH + 176 },
    { x: 8, z: SOUTH + 194 },
    { x: -34, z: SOUTH + 206 },
    { x: -58, z: SOUTH + 234 },
    { x: -44, z: SOUTH + 268 },
    { x: -8, z: SOUTH + 284 },
    { x: 28, z: SOUTH + 298 },
    { x: 42, z: SOUTH + 330 },
    { x: 24, z: SOUTH + 364 },
    { x: 0, z: SOUTH + 396 },
  ]);
  for (const s of streets) {
    // (The two old roads run on out of the town; the lanes stop at its edge.)
    const old = s.width >= CROSS_WIDE;
    const out = old ? 190 : 4;
    const a = Math.min(s.from, s.to) - out;
    const b = Math.max(s.from, s.to) + out;
    if (s.along === 'z' && s.at === 0) roads.push({ points: [{ x: 0, z: a }, ...pass], width: s.width });
    else roads.push({ points: s.along === 'z' ? [{ x: s.at, z: a }, { x: s.at, z: b }] : [{ x: a, z: s.at }, { x: b, z: s.at }], width: s.width });
    const mid = (s.from + s.to) / 2;
    const half = Math.abs(s.to - s.from) / 2 + 3;
    yards.push(s.along === 'z' ? { x: s.at, z: mid, halfX: s.width / 2 + 3.5, halfZ: half } : { x: mid, z: s.at, halfX: half, halfZ: s.width / 2 + 3.5 });
  }

  roads.push({ points: loop, width: LOOP });

  // ---- The land: flat under the town and its farms, hills beyond, the roads cut into them.
  const middle = { x: 0, z: 90 };
  const size = 900;
  const land = new Land({ x: middle.x, z: middle.z, size, cells, flat: { x0: -168, x1: 168, z0: NORTH - 60, z1: SOUTH + 54 }, roads: roads.filter((road) => road.width >= CROSS_WIDE), seed });

  // ---- Trees: woods on the hills, thickest along the road down from the pass, and a pine here and there among
  // the houses.
  const trees: TreeSpot[] = [];
  const onRoad = (x: number, z: number, room: number) => roads.some((road) => road.points.some((p, i) => i % 2 === 0 && Math.hypot(p.x - x, p.z - z) < road.width / 2 + room)) || (Math.abs(x) < STREET / 2 + room && z < SOUTH + 60 && z > NORTH - 200) || (Math.abs(z - CROSS) < CROSS_WIDE / 2 + room && Math.abs(x) < 300);
  const clear = (x: number, z: number, room: number) => !taken(x, z, room) && !onRoad(x, z, room);
  for (let i = 0; i < 2400 && trees.length < most; i++) {
    let x: number;
    let z: number;
    if (r() < 0.45) {
      // Beside the road down from the pass.
      const p = pass[Math.floor(between(12, pass.length - 1))];
      x = p.x + between(-46, 46);
      z = p.z + between(-30, 30);
    } else {
      x = between(-330, 330);
      z = between(NORTH - 190, SOUTH + 330);
    }
    if (Math.hypot(x - middle.x, z - middle.z) > size * 0.4) continue;
    const inTown = x > WEST - 24 && x < EAST + 24 && z > NORTH - 4 && z < SOUTH + 4;
    if (inTown && r() < 0.8) continue;
    if (!clear(x, z, inTown ? 4.5 : 3.5) || shrines(x, z, 0)) continue;
    const low = r() < 0.22;
    const y = land.height(x, z);
    trees.push(low ? { kind: r() < 0.5 ? 'bush_a' : r() < 0.6 ? 'bush_b' : 'tree_sapling', x, z, y, scale: between(1.2, 2.4), turn: r() * 6.28 } : { kind: r() < 0.6 ? 'tree_pine_b' : 'tree_pine_a', x, z, y, scale: between(0.9, 1.7), turn: r() * 6.28 });
  }
  // Cherries and maples: a row of cherries along the fields and beside the road that comes down from the pass, and
  // maples among them. (They have their own dice, so that everything else stands where it always did.)
  {
    let own = 90217;
    const toss = () => (own = (own * 16807) % 2147483647) / 2147483647;
    const broad = (kind: 'tree_cherry' | 'tree_maple', x: number, z: number, room = 2.6) => {
      if (!clear(x, z, room) || shrines(x, z, 0) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5.5)) return;
      trees.push({ kind, x, z, y: land.height(x, z), scale: 3.5 + toss() * 1.6, turn: toss() * 6.28 });
    };
    // Along the near side of the western fields, and the far side of the eastern ones.
    for (let z = -60; z < 28; z += 9.5) broad(toss() < 0.8 ? 'tree_cherry' : 'tree_maple', -107.4 + toss() * 1.2, z + toss() * 2, 0.4);
    for (let z = 10; z < 84; z += 10.5) broad(toss() < 0.8 ? 'tree_cherry' : 'tree_maple', 107.4 - toss() * 1.2, z + toss() * 2, 0.4);
    // Where the road comes in to the south gate, on both sides, and on up the hill.
    for (let i = 3; i < pass.length - 2; i += 3) {
      const way = Math.atan2(pass[i + 1].x - pass[i].x, pass[i + 1].z - pass[i].z);
      for (const s of [-1, 1]) {
        if (toss() < (i < 14 ? 0.1 : 0.4)) continue;
        const off = s * (STREET / 2 + 3.4 + toss() * 3);
        broad(toss() < 0.6 ? 'tree_cherry' : 'tree_maple', pass[i].x + Math.cos(way) * off, pass[i].z - Math.sin(way) * off);
      }
    }
    // Along the loop, close to its edge and a few strides apart, now on one side and now on the other: what goes by near
    // the car is what tells the eye how fast it is going.
    for (let i = 2; i < loop.length - 1; i += 3) {
      const way = Math.atan2(loop[i + 1].x - loop[i - 1].x, loop[i + 1].z - loop[i - 1].z);
      const off = (Math.floor(i / 12) % 2 ? 1 : -1) * (LOOP / 2 + 2.6 + toss() * 0.8);
      const [x, z] = [loop[i].x + Math.cos(way) * off, loop[i].z - Math.sin(way) * off];
      if (posts.some((p) => Math.hypot(p.x - x, p.z - z) < p.radius + 1.6) || builder.footprints.some((f) => Math.hypot(f.x - x, f.z - z) < 11) || onRoad(x, z, 1.6) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 5)) continue;
      trees.push({ kind: toss() < 0.65 ? 'tree_cherry' : 'tree_maple', x, z, y: land.height(x, z), scale: 3.5 + toss() * 1.6, turn: toss() * 6.28 });
    }
    // One each side of the way in at either gate of the main street, and four round the square.
    for (const z of [SOUTH + 5, NORTH - 5]) for (const s of [-1, 1]) broad('tree_cherry', s * (STREET / 2 + 6.4), z, 1.4);
    for (const [x, z] of [[square.x0 + 2.5, square.z0 - 4], [square.x1 - 2.5, square.z0 - 5], [square.x0 + 10, square.z1 + 4], [square.x1 - 3, square.z1 + 9]]) if (!posts.some((p) => Math.hypot(p.x - x, p.z - z) < 2.2)) trees.push({ kind: 'tree_cherry', x, z, y: land.height(x, z), scale: 3.4 + toss(), turn: toss() * 6.28 });
    // A few in the town, in the corners of the blocks and round the square.
    for (let i = 0, stood = trees.length; i < 400 && trees.length < stood + 22; i++) broad(toss() < 0.6 ? 'tree_cherry' : 'tree_maple', WEST - 16 + toss() * (EAST - WEST + 32), NORTH + 4 + toss() * (SOUTH - NORTH - 8));
  }
  for (const t of trees) if (t.kind.startsWith('tree_pine')) posts.push({ x: t.x, z: t.z, radius: 0.35 * t.scale });
    else if (t.kind === 'tree_cherry' || t.kind === 'tree_maple') posts.push({ x: t.x, z: t.z, radius: 0.09 * t.scale });

  // ---- The country: what stands on the hills and along the road down from the pass.
  const on = (x: number, z: number, angle = 0) => here.makeRotationY(angle).setPosition(x, land.height(x, z), z).clone();
  // Woods on the hills: plain dark conifers, hundreds of them for the cost of one thing to draw. (The pines with
  // drawn leaves are kept for beside the road and in the town, where they are seen close.)
  const needles = [builder.flat(0x3f6b3a, 0.1), builder.leaves(0x4d7a40, 0xc9882c, 0.1), builder.flat(0x355c36, 0.1)];
  const bark = builder.flat(0x4a3526, 0.05);
  let woods = 0;
  for (let i = 0; i < 9000 && woods < (most > 150 ? 760 : 420); i++) {
    const x = between(middle.x - size * 0.43, middle.x + size * 0.43);
    const z = between(middle.z - size * 0.43, middle.z + size * 0.43);
    const high = land.height(x, z);
    // (They keep to the high ground and the slopes, in clumps, and leave the valley floor and the roadsides open.)
    const clump = Math.sin(x * 0.031 + 1.7) * Math.cos(z * 0.027 - 0.6) + Math.sin(x * 0.011 - z * 0.017);
    if (high < 2.2 || clump < 0.15 || onRoad(x, z, 9)) continue;
    const tall = between(5.5, 10.5);
    const wide = tall * between(0.2, 0.27);
    const m = on(x, z, r() * 6.28);
    const green = needles[Math.floor(r() * needles.length)];
    builder.rod(bark, m, wide * 0.16, wide * 0.22, tall * 0.3, 0, 0, 0, 0, 5);
    for (let k = 0; k < 3; k++) {
      const cone = new THREE.ConeGeometry(wide * (1 - k * 0.24), tall * 0.4, 7);
      cone.translate(0, tall * (0.36 + k * 0.22), 0);
      builder.add(cone, green, m, k === 0 ? 0.05 : 0);
    }
    woods++;
  }
  // Rocks, on the slopes and at the roadside.
  const rock = [builder.flat(0x8f8b84, 0.08), builder.flat(0x7b7872, 0.08)];
  for (let i = 0; i < 900; i++) {
    const beside = r() < 0.5;
    const p = pass[Math.floor(between(14, pass.length - 1))];
    const x = beside ? p.x + between(-22, 22) : between(middle.x - size * 0.4, middle.x + size * 0.4);
    const z = beside ? p.z + between(-22, 22) : between(middle.z - size * 0.4, middle.z + size * 0.4);
    if (land.height(x, z) < 1.2 || onRoad(x, z, 2.2) || r() < 0.72) continue;
    const big = between(0.5, 1.9);
    const stone = new THREE.DodecahedronGeometry(big, 0);
    stone.scale(1, between(0.5, 0.8), between(0.7, 1.1));
    stone.translate(0, big * 0.22, 0);
    builder.add(stone, rock[i % 2], on(x, z, r() * 6.28), 0.04);
    if (big > 1) posts.push({ x, z, radius: big * 0.8 });
  }
  // Along the road down from the pass: a post-and-rail fence on the outside of every hard bend, and a marker stone
  // every so often.
  const stoneGrey = builder.flat(0x9a968e, 0.06);
  let lastPost: { i: number; x: number; y: number; z: number; side: number } | null = null;
  for (let i = 16; i + 3 < pass.length; i += 1) {
    const [a, b, c] = [pass[i - 3], pass[i], pass[i + 3]];
    const way = Math.atan2(c.x - a.x, c.z - a.z);
    // (How hard the road bends here, and which way: positive bends toward +x of the way it runs.)
    const bend = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z);
    const hard = Math.atan2(Math.sin(bend), Math.cos(bend));
    const outside = hard > 0 ? -1 : 1;
    const ox = Math.cos(way) * outside;
    const oz = -Math.sin(way) * outside;
    if (Math.abs(hard) > 0.2 && i % 2 === 0) {
      const px = b.x + ox * (STREET / 2 + 1.3);
      const pz = b.z + oz * (STREET / 2 + 1.3);
      const py = land.height(px, pz);
      builder.box(paleWood, on(px, pz, way), 0.16, 1.0, 0.16, 0, 0, 0, 0.025);
      posts.push({ x: px, z: pz, radius: 0.25 });
      // Two rails back to the post before, if the fence was already running.
      if (lastPost && lastPost.i === i - 2 && lastPost.side === outside) {
        const dx = px - lastPost.x;
        const dy = py - lastPost.y;
        const dz = pz - lastPost.z;
        const run = Math.hypot(dx, dz);
        for (const high of [0.42, 0.76]) {
          const rail = new THREE.BoxGeometry(0.09, 0.12, Math.hypot(run, dy));
          rail.rotateX(-Math.atan2(dy, run));
          rail.rotateY(Math.atan2(dx, dz));
          rail.translate((px + lastPost.x) / 2, (py + lastPost.y) / 2 + high, (pz + lastPost.z) / 2);
          builder.add(rail, paleWood, new THREE.Matrix4());
        }
      }
      lastPost = { i, x: px, y: py, z: pz, side: outside };
    }
    if (i % 22 === 0) {
      const mx = b.x - ox * (STREET / 2 + 0.9);
      const mz = b.z - oz * (STREET / 2 + 0.9);
      const m = on(mx, mz, way + 0.2);
      builder.box(stoneGrey, m, 0.34, 0.85, 0.3, 0, 0, 0, 0.03);
      builder.box(stoneGrey, m, 0.42, 0.14, 0.38, 0, 0.85, 0);
    }
  }

  // The car starts at the top of the pass, looking down the road at the town. A red gate stands over the road there.
  let top = pass.length - 2;
  for (let i = Math.floor(pass.length / 2); i < pass.length - 1; i++) if (land.height(pass[i].x, pass[i].z) > land.height(pass[top].x, pass[top].z)) top = i;
  top = Math.max(4, top - 3);
  const heading = Math.atan2(-(pass[top - 1].x - pass[top].x), -(pass[top - 1].z - pass[top].z));
  {
    const g = pass[top - 6];
    const m = on(g.x, g.z, Math.atan2(pass[top - 5].x - pass[top - 7].x, pass[top - 5].z - pass[top - 7].z));
    const red = builder.flat(0xc4402f, 0.08);
    const black = builder.flat(0x2a2422, 0.05);
    // (It stands clear of the road's edges, and is as much taller as it is wider.)
    const half = STREET / 2 + 0.8;
    for (const s of [-1, 1]) {
      builder.rod(red, m, 0.34, 0.4, 6.6, s * half, 0, 0, 0.035, 10);
      builder.rod(black, m, 0.47, 0.5, 0.6, s * half, 0, 0, 0.02, 10);
      const side = new THREE.Vector3(s * half, 0, 0).applyMatrix4(m);
      posts.push({ x: side.x, z: side.z, radius: 0.5 });
    }
    builder.box(red, m, half * 2 + 1.6, 0.44, 0.5, 0, 5.4, 0, 0.03);
    builder.box(red, m, half * 2 + 3.6, 0.5, 0.62, 0, 6.5, 0, 0.035);
    builder.box(black, m, half * 2 + 4.3, 0.24, 0.76, 0, 7.0, 0, 0.03);
    builder.box(red, m, 0.44, 0.68, 0.36, 0, 5.83, 0);
  }

  // ---- Landmarks: the shrine outside the south gate and the castle far off (landmarks.ts). Raised last and with none
  // of the town's dice, so that nothing made before them moves; their circles go on the end of `posts`.
  const landmarks = raiseLandmarks(builder, { land, clear, trees, posts, yards, south: SOUTH, north: NORTH, street: STREET, middle });

  return {
    footprints: builder.footprints,
    posts,
    roads,
    streets,
    yards,
    trees,
    paddies,
    start: { x: pass[top].x, z: pass[top].z, heading },
    limits: { minX: middle.x - size * 0.42, maxX: middle.x + size * 0.42, minZ: middle.z - size * 0.42, maxZ: middle.z + size * 0.42 },
    middle,
    size,
    land,
    walks,
    spots,
    landmarks,
  };
}
