import { ALL_WAYS, coastLine, HILLS, ISLAND, KEEP, LAKES, lineOf, RIVERS, smooth as curve, VALLEY, VIEWS, type Spot, type Way } from '../map/valley';

/**
 * The shape of the whole valley, worked out from its plan (map/valley.ts): how high the land is everywhere, and how high
 * every road is along its whole length. It takes seconds and is the same every time, so it is done once by
 * scripts/bake_valley.mjs and kept in public/land/valley.json; the game only reads that (valleyLand.ts).
 *
 * The order: the wild land first; then the roads, each following the land as closely as its own steepest climb
 * lets it, and all of them agreeing wherever two meet; then the land once more, cut and filled to carry the roads.
 *
 * Heights are metres, and the old town stands at 0. No three.js here: it runs in Node.
 */

/** The sea's level. */
export const SEA = -8;
/** The lake at the white mountain's foot. */
export const LAKE = 46;
/** Metres between two heights of the grid. */
export const STEP = 5;
/** The white mountain. */
export const PEAK = { x: -1945, z: -1600, high: 470 } as const;

/** What a road is standing on, at each of its points. */
export const ON_LAND = 0;
export const ON_BRIDGE = 1;
/** Through shallow water, on the river's own bed. */
export const IN_WATER = 2;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const ease = (a: number, b: number, t: number) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const hash = (ix: number, iz: number) => {
  let h = (Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ 5171) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** 0 to 1, changing over one metre of (x, z): divide for something broader. */
export const noise = (x: number, z: number) => {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz) + (hash(ix + 1, iz) - hash(ix, iz)) * sx;
  const b = hash(ix, iz + 1) + (hash(ix + 1, iz + 1) - hash(ix, iz + 1)) * sx;
  return a + (b - a) * sz;
};

/** The nearest place on a line, found through boxes so that a long line is not walked for every question. */
class Near {
  private boxes = new Map<number, number[]>();
  constructor(
    readonly line: Spot[],
    private reach: number,
    private box = 60
  ) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]];
      for (let bx = Math.floor((Math.min(a.x, b.x) - reach) / box); bx <= Math.floor((Math.max(a.x, b.x) + reach) / box); bx++)
        for (let bz = Math.floor((Math.min(a.z, b.z) - reach) / box); bz <= Math.floor((Math.max(a.z, b.z) + reach) / box); bz++) {
          const key = bx * 4096 + bz;
          (this.boxes.get(key) ?? this.boxes.set(key, []).get(key)!).push(i);
        }
    }
  }
  /** How far off it is, which piece of the line and how far along that; null if it is further than the reach. */
  at(x: number, z: number): { far: number; i: number; t: number } | null {
    const those = this.boxes.get(Math.floor(x / this.box) * 4096 + Math.floor(z / this.box));
    if (!those) return null;
    let far = Infinity;
    let [at, along] = [0, 0];
    for (const i of those) {
      const [a, b] = [this.line[i], this.line[i + 1]];
      const [bx, bz] = [b.x - a.x, b.z - a.z];
      const t = clamp(((x - a.x) * bx + (z - a.z) * bz) / (bx * bx + bz * bz || 1));
      const d = Math.hypot(x - a.x - bx * t, z - a.z - bz * t);
      if (d < far) [far, at, along] = [d, i, t];
    }
    return far <= this.reach ? { far, i: at, t: along } : null;
  }
}

/** Whether a place is inside a ring of points: asked a million times, so the ring's sides are kept by the rows they cross. */
class Ring {
  private rows = new Map<number, number[]>();
  constructor(
    private ring: Spot[],
    private row = 25
  ) {
    ring.forEach((a, i) => {
      const b = ring[(i || ring.length) - 1];
      for (let k = Math.floor(Math.min(a.z, b.z) / row); k <= Math.floor(Math.max(a.z, b.z) / row); k++) (this.rows.get(k) ?? this.rows.set(k, []).get(k)!).push(i);
    });
  }
  has(x: number, z: number): boolean {
    let inside = false;
    for (const i of this.rows.get(Math.floor(z / this.row)) ?? []) {
      const a = this.ring[i];
      const b = this.ring[(i || this.ring.length) - 1];
      if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
    }
    return inside;
  }
}

// ---- Water.

const shore = coastLine();
const seaRing = new Ring([{ x: shore[0].x, z: shore[0].z - 500 }, ...shore, { x: shore[shore.length - 1].x, z: shore[shore.length - 1].z + 500 }, { x: VALLEY.x1 + 500, z: VALLEY.z1 + 500 }, { x: VALLEY.x1 + 500, z: VALLEY.z0 - 500 }]);
const nearShore = new Near(shore, 420, 120);
const island = ISLAND.map(([x, z]) => ({ x, z }));
const islandRing = new Ring(island);
const nearIsland = new Near([...island, island[0]], 170);
/** How far a place is from the shore: more than 0 out at sea, less than 0 on land. Beyond 420 m it is only that. */
export function offShore(x: number, z: number): number {
  const at = nearShore.at(x, z);
  const far = at?.far ?? 420;
  const out = seaRing.has(x, z) ? far : -far;
  if (out < -90 || x < 980) return out;
  const isle = nearIsland.at(x, z)?.far;
  return isle === undefined ? out : Math.min(out, islandRing.has(x, z) ? -isle : isle);
}

export interface RiverLine {
  width: number;
  line: Spot[];
  /** The water's level at each point, falling all the way to the sea. */
  level: number[];
}
/** Levels along each river, by the share of the way down it: the great one falls from the foot of the long fall; the canal is the great one's own level. */
const LEVELS: Array<Array<[number, number]>> = [
  [[0, 9], [0.2, 5], [0.42, -2.5], [0.6, -5], [1, SEA]],
  [[0, 34], [0.2, 20], [0.35, 7], [0.5, 0], [0.68, -4], [1, SEA]],
  [[0, -6.4], [0.5, -6.6], [1, SEA]],
];
export const RIVER_LINES: RiverLine[] = RIVERS.map((river, i) => {
  const line = curve(river.through, false, 12);
  const upTo: number[] = [0];
  for (let k = 1; k < line.length; k++) upTo.push(upTo[k - 1] + Math.hypot(line[k].x - line[k - 1].x, line[k].z - line[k - 1].z));
  const steps = LEVELS[i];
  const level = upTo.map((d) => {
    const t = d / upTo[upTo.length - 1];
    let k = 1;
    while (k < steps.length - 1 && steps[k][0] < t) k++;
    const [a, b] = [steps[k - 1], steps[k]];
    return mix(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0])));
  });
  return { width: river.width, line, level };
});
const nearRivers = RIVER_LINES.map((river) => new Near(river.line, river.width / 2 + 60));
/** The river at a place: how far it is to the water's edge (less than 0 in it) and the water's level; the nearest one within 60 m. */
export function riverAt(x: number, z: number): { edge: number; level: number; width: number } | null {
  let best: { edge: number; level: number; width: number } | null = null;
  nearRivers.forEach((near, i) => {
    const at = near.at(x, z);
    if (!at) return;
    const { level, width } = RIVER_LINES[i];
    const edge = at.far - width / 2;
    if (!best || edge < best.edge) best = { edge, level: mix(level[at.i], level[at.i + 1], at.t), width };
  });
  return best;
}

export const LAKE_RING: Spot[] = curve([...LAKES[0].ring], true, 12);
const lakeRing = new Ring(LAKE_RING);
const nearLake = new Near([...LAKE_RING, LAKE_RING[0]], 290);
/** How far it is to the lake's edge: less than 0 in the water, 290 where the lake is not near. */
export function offLake(x: number, z: number): number {
  if (x < -2620 || x > -1270 || z < -1440 || z > -620) return 290;
  const at = nearLake.at(x, z);
  const inside = lakeRing.has(x, z);
  return at ? (inside ? -at.far : at.far) : inside ? -290 : 290;
}

/** The castle's two moats: rings of water between these distances from the keep. */
export const MOATS = [
  { from: 104, to: 134 },
  { from: 268, to: 308 },
] as const;
export const MOAT_LEVEL = -3.2;

// ---- The land before there is a road on it.

const ring = lineOf(ALL_WAYS.find((w) => w.name === 'The great ring')!);
const cityRing = new Ring(ring);
const nearRing = new Near(ring, 160);
/** 1 in the city, falling to 0 a little outside its walls. */
export function inCity(x: number, z: number): number {
  if (x < -900 || x > 1130 || z < -1900 || z > -300) return 0;
  if (cityRing.has(x, z)) return 1;
  const at = nearRing.at(x, z);
  const quay = x > 860 && x < 1000 && z > -1260 && z < -560 ? 1 : 0;
  return Math.max(quay, at ? 1 - ease(20, 150, at.far) : 0);
}
/** 1 in the post town and its new quarters, falling to 0 outside. */
export function inTown(x: number, z: number): number {
  const out = Math.hypot(Math.max(-455 - x, 0, x - 455), Math.max(-345 - z, 0, z - 150));
  return 1 - ease(5, 120, out);
}
const box = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, soft: number) => 1 - ease(0, soft, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
/** 1 where the land lies in steps for rice. */
export const terraced = (x: number, z: number) => Math.max(box(x, z, -2230, -1720, -480, 60, 90), box(x, z, -1640, -1290, -210, 70, 50));
/** 1 on the dunes. */
export const duned = (x: number, z: number) => box(x, z, 800, 1120, 1370, 1700, 170) * ease(8, -60, offShore(x, z));

/** How high the open country lies, without its hills: down from the mountains in the west to the shore. */
function lie(x: number, z: number): number {
  const west = 14 * ease(-700, -1300, x) + 26 * ease(-1250, -2300, x);
  // The high ground in the north: the moor, and the shelf the white mountain and its lake stand on, which ends in the cliff of the long fall.
  const moor = 34 * ease(-1690, -2050, z);
  const shelf = ease(-745, -800, z + 26 * (noise(x / 90, 4) - 0.5)) * ease(-1010, -1200, x);
  const high = mix(west + moor, 50 + 10 * ease(-1800, -2400, z), shelf);
  const south = 10 * ease(1050, 1700, z) * ease(700, 200, x);
  return high + south - 2.5 * ease(500, 1000, x);
}

/** The white mountain: steeper the higher, as a mountain made of ash is, with a dip in its top and old gullies down its sides. */
export function mountain(x: number, z: number): number {
  const [dx, dz] = [x - PEAK.x, z - PEAK.z];
  const d = Math.hypot(dx, dz);
  if (d > 900) return 0;
  const a = Math.atan2(dz, dx);
  const gully = (Math.sin(a * 9 + 2 * noise(d / 140, a * 2 + 9)) * 0.5 + Math.sin(a * 23 + 1.7) * 0.25) * 16 * ease(60, 190, d) * ease(620, 330, d);
  const cone = PEAK.high * (Math.exp(-d / 235) - Math.exp(-900 / 235));
  const crater = d < 62 ? 34 * (1 - ease(20, 62, d)) : 0;
  const flat = PEAK.high * (Math.exp(-52 / 235) - Math.exp(-900 / 235));
  return Math.min(cone, flat + 6 * noise(a * 3 + 20, 1)) - crater + gully;
}

/** The land as it lies before any road is cut. */
export function wild(x: number, z: number): number {
  const city = inCity(x, z);
  const town = inTown(x, z);
  const kept = Math.max(city, town);
  let h = lie(x, z);
  // Hills, broken by ridges, and none of them in a town.
  let hills = 0;
  for (const hill of HILLS) {
    const d = Math.hypot(x - hill.x, z - hill.z) / (hill.wide * 1.12);
    if (d >= 1) continue;
    const rough = 0.68 + 0.52 * noise(x / 135 + hill.x, z / 135) + 0.14 * noise(x / 52, z / 52 + hill.z);
    const one = hill.high * Math.max(0, 0.5 + 0.5 * Math.cos(Math.PI * d)) ** 1.25 * rough;
    hills = Math.max(hills, one) + 0.25 * Math.min(hills, one);
  }
  h += hills * (1 - kept);
  h += mountain(x, z);
  // Nothing outside a town is quite flat.
  h += (5.5 * (noise(x / 120 + 3, z / 120) - 0.5) + 2.2 * (noise(x / 41, z / 41 + 7) - 0.5)) * (1 - kept);
  // The edge of the map stands up all round but at the sea, so that the valley is a valley.
  const rim = Math.min(x - VALLEY.x0, z - VALLEY.z0, VALLEY.z1 - z);
  h += 95 * ease(190, 0, rim) * (0.6 + 0.7 * noise(x / 110, z / 110 + 30)) * ease(-40, -300, offShore(x, z));
  // Rice in steps: every step level, with a bank at its edge.
  const steps = terraced(x, z);
  if (steps > 0) {
    const every = 2.6;
    const s = (h + 3 * noise(x / 60, z / 60)) / every;
    h = mix(h, (Math.floor(s) + ease(0.72, 1, s - Math.floor(s))) * every, steps);
  }
  // Towns are level; the castle stands on a mound.
  h = mix(h, 0, town * (1 - city));
  if (city > 0) {
    const d = Math.hypot(x - KEEP.x, z - KEEP.z);
    // (The cherry hill is a hill inside the walls.)
    const cherry = 34 * ease(118, 22, Math.hypot((x - 628) * 0.95, z + 1465));
    h = mix(h, 1.5 + 2.5 * ease(-700, -1500, z) + 13 * ease(98, 52, d) + 3 * ease(262, 200, d) + cherry, city);
  }
  // Sand blown into ridges.
  const dunes = duned(x, z);
  if (dunes > 0) {
    const across = x * 0.82 + z * 0.57 + 34 * noise(x / 130, z / 130);
    const t = across / 96 - Math.floor(across / 96);
    h += dunes * 11 * (t < 0.7 ? ease(0, 0.7, t) : ease(1, 0.7, t)) * (0.4 + noise(x / 170, z / 170 + 5));
  }
  // ---- Water: moats, rivers, the lake, the sea.
  if (city > 0) {
    const d = Math.hypot(x - KEEP.x, z - KEEP.z);
    for (const moat of MOATS) h = mix(h, MOAT_LEVEL - 2.4, ease(moat.from - 5, moat.from + 3, d) * ease(moat.to + 5, moat.to - 3, d));
  }
  const lake = offLake(x, z);
  if (lake < 280) {
    // (The mountain comes down to it in one long slope, and not in a wall.)
    h = mix(LAKE + 0.9, h, ease(0, mix(60, 270, ease(-1000, -1110, z)), lake));
    h = mix(LAKE - 5, h, ease(-26, 1, lake));
  }
  const sea = offShore(x, z);
  if (sea > -140) {
    // The north shore and the headland are cliffs; the bay, the dunes and the south are sand.
    const sand = Math.max(ease(1040, 1180, z), box(x, z, 700, 1080, 330, 780, 60));
    const quay = city;
    const cliff = ease(-15, 0, sea);
    const beach = ease(-120, 0, sea);
    const down = quay > 0.5 ? ease(-3, 2, sea) : mix(cliff, beach, sand);
    const foot = quay > 0.5 ? SEA - 3 : SEA + mix(-1.5, 0.35, sand);
    // A cliff has to stand up out of something.
    if (sand < 1) h = mix(h, Math.max(h, 9 + 9 * noise(x / 55, z / 55)), (1 - sand) * (1 - kept) * ease(-120, -20, sea) * (z < -1650 || (x > 1150 && z > 600) ? 1 : 0.35));
    h = mix(h, foot, down);
    if (sea > 0) h = Math.min(h, SEA + 0.35 - mix(1.6 + sea * 0.12, sea * 0.045, sand)) - (sea > 200 ? 4 : 0);
  }
  const river = riverAt(x, z);
  if (river) {
    const bank = river.level + 1.1 + 0.4 * noise(x / 9, z / 9);
    // Steep walled banks in the towns, and a broad gentle fall to the water in the country.
    const reach = mix(Math.min(58, 26 + Math.max(0, h - bank) * 0.9), 9, kept);
    // (Out at its mouth it only digs.)
    const ashore = ease(4, -14, sea);
    let bed = mix(bank, h, ease(0, reach, river.edge));
    // (No ground beside it lies lower than its water.)
    if (river.edge > 0) bed = Math.max(bed, bank - 0.3 - 0.012 * river.edge);
    h = mix(Math.min(h, bed), bed, ashore);
    h = Math.min(h, mix(river.level - 2.2, h, ease(-Math.min(7, river.width * 0.32), 0.5, river.edge)));
  }
  return Math.max(h, -26);
}

// ---- The roads.

/** The steepest each may climb, metres up for each along. */
export const STEEPEST: Record<Way['kind'], number> = { highway: 0.05, road: 0.085, street: 0.08, cut: 0.13 };
/** Mountain roads that may be steeper than their kind. */
export const STEEPER: Record<string, number> = { 'The cloud road': 0.115, 'The shrine touge': 0.115, 'The cliff shrine road': 0.14, 'The maple hairpins': 0.11, 'The cherry climb': 0.12, 'The falls road': 0.125, 'The gate road': 0.14, 'The pilgrims\' way': 0.1 };
/**
 * A road that wades (Way.wades) runs on gravel this far above the water, and near each bank through a shallow this far under it. The
 * gravel is dry, so that it is a way for a fast car; the shallows let the river by, and are only as deep as makes spray.
 */
const GRAVEL = 0.14;
const SHALLOW = 0.09;
/** How deep the shallow is by how far out from the water's edge (less than 0 in the river) a place is: 0 the gravel's height, 1 the shallow's. */
const inShallow = (edge: number) => ease(-3, -7, edge) * ease(-19, -14, edge);
/** What a bridge's deck keeps clear above the water. */
const CLEAR: Record<Way['kind'], number> = { highway: 5.2, road: 3.6, street: 3, cut: 2.4 };
/** A deck goes this far past its road's edge (ValleyLand.RAIL), and the land under it is kept this far under it, and so far at its very end. */
const RAIL = 0.6;
const UNDER = 0.3;
const UNDER_END = 0.04;
/** How many of a road's points more, six metres apart, a bridge may take on at each end for crossing aslant. */
const ASLANT = 5;
const HUMPS = { x: 0, z0: -466, z1: -377, count: 5, high: 0.95 };

export interface RoadLine {
  way: Way;
  x: Float64Array;
  z: Float64Array;
  y: Float64Array;
  on: Uint8Array;
}

interface Net {
  roads: RoadLine[];
  /** Pairs of points of two roads that lie at one place, and so at one height. */
  joined: Array<[number, number, number, number]>;
}

/** Give every road its height. */
export function layRoads(): Net {
  const roads: RoadLine[] = ALL_WAYS.map((way) => {
    const line = lineOf(way);
    return { way, x: Float64Array.from(line, (p) => p.x), z: Float64Array.from(line, (p) => p.z), y: new Float64Array(line.length), on: new Uint8Array(line.length) };
  });
  const want = roads.map((road) => {
    const least = new Float64Array(road.x.length).fill(-Infinity);
    const goal = Float64Array.from(road.x, (x, i) => wild(x, road.z[i]));
    const pull = new Float64Array(road.x.length).fill(1);
    for (let i = 0; i < road.x.length; i++) {
      const [x, z] = [road.x[i], road.z[i]];
      const river = riverAt(x, z);
      const sea = offShore(x, z);
      const d = Math.hypot(x - KEEP.x, z - KEEP.z);
      const moat = MOATS.some((m) => d > m.from - 4 && d < m.to + 4) && road.way.name !== 'Inner moat street' && road.way.name !== 'Outer moat street';
      if (road.way.wades) {
        if (!river || river.edge >= 1) continue;
        road.on[i] = IN_WATER;
        goal[i] = river.level + mix(GRAVEL, -SHALLOW, inShallow(river.edge));
      } else if (river && river.edge < 3) {
        road.on[i] = ON_BRIDGE;
        least[i] = river.level + (river.width > 30 ? CLEAR[road.way.kind] : 2.2);
        pull[i] = 0;
      } else if (moat) {
        road.on[i] = ON_BRIDGE;
        least[i] = MOAT_LEVEL + 2.6;
        pull[i] = 0;
      } else if (sea > -4) {
        road.on[i] = ON_BRIDGE;
        least[i] = SEA + (road.way.kind === 'highway' ? 5 : 4.2);
        pull[i] = 0;
      } else if (sea > -90) least[i] = SEA + 2.2;
    }
    // A road that crosses the water aslant has one side of it over the water while its middle is still on the bank: its
    // bridge begins where the first side does and ends where the last one does.
    const half = road.way.width / 2 + RAIL;
    const over = (i: number): boolean => {
      const [a, b] = [Math.max(0, i - 1), Math.min(road.x.length - 1, i + 1)];
      const long = Math.hypot(road.x[b] - road.x[a], road.z[b] - road.z[a]) || 1;
      const [ax, az] = [(-(road.z[b] - road.z[a]) / long) * half, ((road.x[b] - road.x[a]) / long) * half];
      return [1, -1].some((side) => {
        const [x, z] = [road.x[i] + ax * side, road.z[i] + az * side];
        const d = Math.hypot(x - KEEP.x, z - KEEP.z);
        return (riverAt(x, z)?.edge ?? 9) < 5 || MOATS.some((m) => d > m.from - 3 && d < m.to + 3);
      });
    };
    const decks = [...road.on];
    for (const way of [1, -1])
      for (let i = way > 0 ? 0 : decks.length - 1; i >= 0 && i < decks.length; i += way) {
        if (decks[i] !== ON_BRIDGE || !Number.isFinite(least[i])) continue;
        for (let k = i + way, many = 0; k >= 0 && k < decks.length && many < ASLANT && road.on[k] === ON_LAND && over(k); k += way, many++) {
          road.on[k] = ON_BRIDGE;
          least[k] = least[k - way];
          pull[k] = 0;
        }
      }
    return { least, goal, pull };
  });

  // Points of two roads at one place. (Not where one goes under the other's bridge.)
  const joined: Net['joined'] = [];
  const grid = new Map<number, Array<[number, number]>>();
  const key = (x: number, z: number) => Math.floor(x / 16) * 8192 + Math.floor(z / 16);
  roads.forEach((road, r) => {
    for (let i = 0; i < road.x.length; i++) {
      for (let bx = -1; bx <= 1; bx++)
        for (let bz = -1; bz <= 1; bz++) {
          for (const [q, j] of grid.get(key(road.x[i] + bx * 16, road.z[i] + bz * 16)) ?? []) {
            if (q === r) continue;
            const other = roads[q];
            const under = (road.on[i] === IN_WATER) !== (other.on[j] === IN_WATER) && (road.on[i] === ON_BRIDGE || other.on[j] === ON_BRIDGE);
            if (!under && Math.hypot(other.x[j] - road.x[i], other.z[j] - road.z[i]) < (road.way.width + other.way.width) * 0.42) joined.push([r, i, q, j]);
          }
        }
    }
    for (let i = 0; i < road.x.length; i++) {
      const k = key(road.x[i], road.z[i]);
      (grid.get(k) ?? grid.set(k, []).get(k)!).push([r, i]);
    }
  });

  const steepest = roads.map((road) => STEEPER[road.way.name] ?? STEEPEST[road.way.kind]);
  const long = roads.map((road) => Float64Array.from(road.x, (x, i) => (i ? Math.hypot(x - road.x[i - 1], road.z[i] - road.z[i - 1]) : 0)));
  // No road is asked to climb faster than it may, nor to meet another at a height that one cannot reach: where the
  // land does climb faster, the road cuts into it.
  want.forEach(({ goal, least }) => goal.forEach((g, i) => (goal[i] = Math.max(g, least[i]))));
  for (let pass = 0; pass < 6; pass++) {
    roads.forEach((road, r) => {
      const { goal } = want[r];
      const n = goal.length;
      if (road.way.round) goal[0] = goal[n - 1] = Math.min(goal[0], goal[n - 1]);
      for (let i = 1; i < n; i++) goal[i] = Math.min(goal[i], goal[i - 1] + steepest[r] * 0.85 * long[r][i]);
      for (let i = n - 1; i > 0; i--) goal[i - 1] = Math.min(goal[i - 1], goal[i] + steepest[r] * 0.85 * long[r][i]);
    });
    // (But the way down to a ford asks nothing of the streets it leaves: it begins at their height.)
    for (const [r, i, q, j] of joined) if (!roads[r].way.wades && !roads[q].way.wades) want[r].goal[i] = want[q].goal[j] = Math.min(want[r].goal[i], want[q].goal[j]);
  }
  roads.forEach((road, r) => road.y.set(want[r].goal.map((g, i) => Math.max(g, want[r].least[i]))));
  const ROUNDS = 900;
  /** After those, rounds in which nothing is asked but that no road is too steep and that all of them meet. */
  const SETTLING = 700;
  for (let round = 0; round < ROUNDS + SETTLING; round++) {
    const settling = round >= ROUNDS;
    // Early on the land has a strong say; later the road's own evenness does, and the limits always.
    const held = settling ? 0 : 0.05 * (1 - round / ROUNDS) + 0.004;
    roads.forEach((road, r) => {
      const { y } = road;
      const n = y.length;
      const { goal, least, pull } = want[r];
      const next = Float64Array.from(y);
      const loop = road.way.round;
      for (let i = 0; i < n; i++) {
        const a = i > 0 ? y[i - 1] : loop ? y[n - 2] : y[1];
        const b = i < n - 1 ? y[i + 1] : loop ? y[1] : y[n - 2];
        next[i] = mix(y[i], (a + b) / 2, settling ? 0.02 : 0.82) + (goal[i] - y[i]) * held * pull[i];
        if (next[i] < least[i]) next[i] = least[i];
      }
      if (loop) next[0] = next[n - 1] = (next[0] + next[n - 1]) / 2;
      // No steeper than it may be: whatever is too steep is shared out between its two ends.
      const most = steepest[r] * 0.94;
      for (let i = 1; i < n; i++) {
        const over = Math.abs(next[i] - next[i - 1]) - most * long[r][i];
        if (over > 0) {
          const s = (Math.sign(next[i] - next[i - 1]) * over) / 2;
          next[i] -= s;
          next[i - 1] += s;
        }
      }
      for (let i = n - 1; i > 0; i--) {
        const over = Math.abs(next[i] - next[i - 1]) - most * long[r][i];
        if (over > 0) {
          const s = (Math.sign(next[i] - next[i - 1]) * over) / 2;
          next[i] -= s;
          next[i - 1] += s;
        }
      }
      // (A ford's bed is where the water has it: the way down to it is the bank's business.)
      if (road.way.wades) for (let i = 0; i < n; i++) if (road.on[i] === IN_WATER) next[i] = goal[i];
      y.set(next);
    });
    for (const [r, i, q, j] of joined) {
      if (roads[r].way.wades) roads[r].y[i] = roads[q].y[j];
      else if (roads[q].way.wades) roads[q].y[j] = roads[r].y[i];
      else roads[r].y[i] = roads[q].y[j] = (roads[r].y[i] + roads[q].y[j]) / 2;
    }
  }
  // The five arches: humps on the deck, once everything else is settled.
  for (const road of roads) {
    if (road.way.name !== 'The great avenue') continue;
    for (let i = 0; i < road.x.length; i++) {
      const t = (road.z[i] - HUMPS.z0) / (HUMPS.z1 - HUMPS.z0);
      if (t <= 0 || t >= 1) continue;
      road.y[i] += HUMPS.high * Math.abs(Math.sin(t * Math.PI * HUMPS.count));
      // (All of the first and the last of them is deck: earth would not take the shape.)
      road.on[i] = ON_BRIDGE;
    }
  }
  return { roads, joined };
}

// ---- The land with its roads.

/** How far past a road's edge the ground is as level as the road, and how far until it is the land's own. */
const LEVEL = 4;
const BLEND = 21;

/** Whether a road comes to a bridge within so many metres of one of its points, going on this way along it. */
function bridgeWithin(road: RoadLine, from: number, way: 1 | -1, reach: number): boolean {
  for (let i = from, long = 0; i >= 0 && i < road.x.length && long < reach; i += way) {
    if (road.on[i] === ON_BRIDGE) return true;
    const j = i + way;
    if (j < 0 || j >= road.x.length) return false;
    long += Math.hypot(road.x[j] - road.x[i], road.z[j] - road.z[i]);
  }
  return false;
}

/**
 * From a lookout, and from the road beside it, what it is there to show must be seen: any land that stands in the way
 * is cut down to just under the line of sight, with its sides sloping up from there.
 */
function openViews(roads: RoadLine[], heights: Float32Array, count: number, step: number): void {
  for (const view of VIEWS) {
    if (view.title === 'Mirror Lake') continue;
    if (view.title === 'Cape Lantern') {
      // (That one stands across the grass from its road and looks down at the sea: the brow before it falls away.)
      const [dx, dz] = [view.to.x - view.x, view.to.z - view.z];
      const far = Math.hypot(dx, dz);
      const y = wild(view.x, view.z) + 0.2;
      for (let j = 0; j < count; j++)
        for (let i = 0; i < count; i++) {
          const [x, z] = [VALLEY.x0 + i * step - view.x, VALLEY.z0 + j * step - view.z];
          const along = (x * dx + z * dz) / far;
          if (along < 0 || along > far) continue;
          const aside = Math.max(0, Math.abs(x * dz - z * dx) / far - 12 - along * 0.4);
          const at = j * count + i;
          heights[at] = Math.min(heights[at], Math.max(SEA - 2, y - 0.45 * Math.max(0, along - 9) + aside * 0.55));
        }
      continue;
    }
    let least = Infinity;
    let [x0, y0, z0] = [view.x, 0, view.z];
    for (const road of roads)
      for (let i = 0; i < road.x.length; i++) {
        const d = Math.hypot(road.x[i] - view.x, road.z[i] - view.z);
        if (d < least) [least, x0, y0, z0] = [d, road.x[i], road.y[i], road.z[i]];
      }
    const far = Math.hypot(view.to.x - x0, view.to.z - z0);
    const [dx, dz] = [(view.to.x - x0) / far, (view.to.z - z0) / far];
    for (let j = 0; j < count; j++)
      for (let i = 0; i < count; i++) {
        const [x, z] = [VALLEY.x0 + i * step - x0, VALLEY.z0 + j * step - z0];
        const along = x * dx + z * dz;
        if (along < 4 || along > far * 0.85) continue;
        const aside = Math.max(0, Math.abs(x * dz - z * dx) - 14 - along * 0.3);
        if (aside > 160) continue;
        const at = j * count + i;
        heights[at] = Math.min(heights[at], mix(y0 - 0.4, 6, along / far) + aside * 0.55);
      }
  }
}

/** The great quay: from where to where it is laid level, and how high its edge stands, all along it. */
const QUAY = { z0: -1226, z1: -700, edge: -1 };
/**
 * The ground between Quay Street and the sea falls evenly to the quay's edge, which is as high at one end as at the other. As it
 * lay it rose by two metres toward the sea, and from the street one saw neither the water nor the ships.
 */
function layQuay(roads: RoadLine[], heights: Float32Array, count: number, step: number): void {
  const street = roads.find((road) => road.way.name === 'Quay Street')!;
  const bridge = roads.find((road) => road.way.name === 'The long bridge')!;
  const [cx, cz] = [bridge.x[bridge.x.length - 1], bridge.z[bridge.z.length - 1]];
  // (Its long straight side, which runs beside the water: x and height by z.)
  const side = Array.from(street.x, (x, i) => ({ x, y: street.y[i], z: street.z[i] })).filter((p) => p.x > 940);
  for (let j = 0; j < count; j++) {
    const z = VALLEY.z0 + j * step;
    if (z < QUAY.z0 || z > QUAY.z1) continue;
    const at = side.reduce((best, p) => (Math.abs(p.z - z) < Math.abs(best.z - z) ? p : best));
    const from = at.x + street.way.width / 2 + 1.5;
    // (Where the long bridge comes in, its own ramp is the ground.)
    const share = ease(QUAY.z0, QUAY.z0 + 26, z) * ease(QUAY.z1, QUAY.z1 - 26, z) * ease(bridge.way.width / 2 + 2, bridge.way.width / 2 + 14, Math.abs(z - cz));
    for (let i = Math.ceil((Math.max(cx, from) - VALLEY.x0) / step); VALLEY.x0 + i * step < from + 60; i++) {
      const x = VALLEY.x0 + i * step;
      const sea = offShore(x, z);
      if (sea > 0) break;
      const fall = clamp((x - from) / Math.max(1, x - from - sea - 4));
      heights[j * count + i] = Math.min(heights[j * count + i], mix(heights[j * count + i], mix(at.y, QUAY.edge, fall), share));
    }
  }
}

export function shapeLand(roads: RoadLine[], step = STEP): { count: number; heights: Float32Array } {
  const count = Math.round(VALLEY.size / step) + 1;
  const heights = new Float32Array(count * count);
  for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) heights[j * count + i] = wild(VALLEY.x0 + i * step, VALLEY.z0 + j * step);
  openViews(roads, heights, count, step);
  // Each road's say in the heights near it: the nearer, the more, and the nearest road by far the most.
  const say = new Float32Array(count * count);
  const sum = new Float32Array(count * count);
  const most = new Float32Array(count * count);
  for (const road of roads) {
    const half = road.way.width / 2;
    // How far to each side the land is brought to the road: further where the road lies deep in a hill or stands high
    // over a hollow, so that its banks are slopes and not walls. (In a town everything is level anyhow.)
    const reaches = Float64Array.from(road.x, (x, i) => {
      const z = road.z[i];
      if (road.on[i] !== ON_LAND || Math.max(inCity(x, z), inTown(x, z)) > 0 || (riverAt(x, z)?.edge ?? 99) < 30) return half + BLEND;
      const j = Math.min(road.x.length - 2, i);
      const long = Math.hypot(road.x[j + 1] - road.x[j], road.z[j + 1] - road.z[j]) || 1;
      const [ax, az] = [(-(road.z[j + 1] - road.z[j]) / long) * 26, ((road.x[j + 1] - road.x[j]) / long) * 26];
      const off = Math.max(Math.abs(wild(x + ax, z + az) - road.y[i]), Math.abs(wild(x - ax, z - az) - road.y[i]));
      return half + Math.min(76, Math.max(BLEND, off * 1.7));
    });
    const best = new Map<number, [number, number, number]>();
    for (let k = 0; k + 1 < road.x.length; k++) {
      // (A bridge leaves the land under it alone.)
      if (road.on[k] === ON_BRIDGE && road.on[k + 1] === ON_BRIDGE) continue;
      const reach = Math.max(reaches[k], reaches[k + 1]);
      const [ax, az, bx, bz] = [road.x[k], road.z[k], road.x[k + 1] - road.x[k], road.z[k + 1] - road.z[k]];
      // (Nor does the road's end at a bridge spread round under the bridge: the bank is cut square there.)
      const [before, after] = [bridgeWithin(road, k, -1, reach), bridgeWithin(road, k + 1, 1, reach)];
      const i0 = Math.max(0, Math.ceil((Math.min(ax, ax + bx) - reach - VALLEY.x0) / step));
      const i1 = Math.min(count - 1, Math.floor((Math.max(ax, ax + bx) + reach - VALLEY.x0) / step));
      const j0 = Math.max(0, Math.ceil((Math.min(az, az + bz) - reach - VALLEY.z0) / step));
      const j1 = Math.min(count - 1, Math.floor((Math.max(az, az + bz) + reach - VALLEY.z0) / step));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const [x, z] = [VALLEY.x0 + i * step, VALLEY.z0 + j * step];
          const past = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1);
          if ((past < 0 && before) || (past > 1 && after)) continue;
          const t = clamp(past);
          const d = Math.hypot(x - ax - bx * t, z - az - bz * t);
          if (d >= reach) continue;
          // (The earth a road stands on ends at the water: only a ford fills a river's bed.)
          if (road.on[k] !== IN_WATER && road.on[k + 1] !== IN_WATER && (riverAt(x, z)?.edge ?? 9) < 0.5) continue;
          const was = best.get(j * count + i);
          if (!was || d < was[0]) best.set(j * count + i, [d, mix(road.y[k], road.y[k + 1], t), mix(reaches[k], reaches[k + 1], t)]);
        }
    }
    for (const [at, [d, y, reach]] of best) {
      const w = 1 - ease(half + LEVEL, reach, d);
      const s = w ** 6 + 1e-9;
      say[at] += s;
      sum[at] += s * y;
      most[at] = Math.max(most[at], w);
    }
  }
  for (let at = 0; at < heights.length; at++) if (say[at] > 0) heights[at] = mix(heights[at], sum[at] / say[at], most[at]);
  layQuay(roads, heights, count, step);
  // And under every bridge it is pressed down, or a corner of the bank would stand up through the planks.
  for (const road of roads) {
    const n = road.x.length;
    const bridge = (k: number) => k >= 0 && k + 1 < n && (road.on[k] === ON_BRIDGE || road.on[k + 1] === ON_BRIDGE);
    const half = road.way.width / 2 + RAIL;
    for (let k = 0; k + 1 < n; k++) {
      if (!bridge(k)) continue;
      const [ax, az, bx, bz] = [road.x[k], road.z[k], road.x[k + 1] - road.x[k], road.z[k + 1] - road.z[k]];
      const long = Math.hypot(bx, bz) || 1;
      const reach = half + step;
      for (let j = Math.max(0, Math.ceil((Math.min(az, az + bz) - reach - VALLEY.z0) / step)); j <= Math.min(count - 1, (Math.max(az, az + bz) + reach - VALLEY.z0) / step); j++)
        for (let i = Math.max(0, Math.ceil((Math.min(ax, ax + bx) - reach - VALLEY.x0) / step)); i <= Math.min(count - 1, (Math.max(ax, ax + bx) + reach - VALLEY.x0) / step); i++) {
          const [x, z] = [VALLEY.x0 + i * step - ax, VALLEY.z0 + j * step - az];
          const along = (x * bx + z * bz) / long;
          const aside = Math.abs(x * bz - z * bx) / long;
          const end = Math.min(bridge(k - 1) ? 99 : along, bridge(k + 1) ? 99 : long - along);
          // (Past the middle of the deck's own points too, where it bends: but square off at its ends.)
          if (along < (bridge(k - 1) ? -step : -0.01) || along > long + (bridge(k + 1) ? step : 0.01) || aside > reach) continue;
          const at = j * count + i;
          const y = mix(road.y[k], road.y[k + 1], clamp(along / long));
          // (At its end the bank comes up to it from below, if it is dry there: a corner of the grid that hung down to the
          // water would leave a notch before the first plank.)
          const dry = (riverAt(x + ax, z + az)?.edge ?? 9) > 1 && !MOATS.some((m) => Math.abs(Math.hypot(x + ax - KEEP.x, z + az - KEEP.z) - (m.from + m.to) / 2) < (m.to - m.from) / 2 + 1) && offShore(x + ax, z + az) < -4;
          if (end < step && aside < half + step / 2 && dry) heights[at] = y - UNDER_END;
          else heights[at] = Math.min(heights[at], y - (aside > half || end < step || along < 0 || along > long ? UNDER_END : UNDER));
        }
    }
  }
  return { count, heights };
}

// ---- What grows and lies on it: five shares, 0 to 1, for the ground's colour and for what is planted.

/** Woods, sand, bare rock or snow, dry silver grass, and worked fields. */
export interface Cover {
  wood: number;
  sand: number;
  bare: number;
  dry: number;
  field: number;
}
export function coverAt(px: number, pz: number, height: number, slope: number): Cover {
  // (Asked a little way off, by a way that wanders: so no field and no wood has a ruled edge.)
  const calm = inTown(px, pz) + inCity(px, pz) > 0 ? 0 : 1;
  const x = px + calm * (76 * (noise(px / 85 + 40, pz / 85) - 0.5) + 26 * (noise(px / 24, pz / 24 + 60) - 0.5));
  const z = pz + calm * (76 * (noise(px / 85, pz / 85 + 90) - 0.5) + 26 * (noise(px / 24 + 70, pz / 24) - 0.5));
  const kept = Math.max(inCity(x, z), inTown(x, z));
  const sea = offShore(x, z);
  const beach = Math.max(ease(1040, 1180, z) * ease(-190, -90, sea), box(x, z, 690, 1080, 320, 790, 30) * ease(-60, -32, sea));
  const sand = clamp(Math.max(beach, duned(x, z)));
  const snowline = 118 + 34 * (noise(x / 45, z / 45) - 0.5);
  const moor = box(x, z, -1050, 250, -2330, -2010, 150);
  const lava = box(x, z, -2700, -2480, -1980, -1500, 90);
  const bare = clamp(Math.max(ease(snowline, snowline + 50, height) * (Math.hypot(x - PEAK.x, z - PEAK.z) < 760 ? 1 : 0.35), ease(0.75, 1.15, slope), 0.75 * lava, 0.45 * moor * ease(0.45, 0.7, noise(x / 60, z / 60))));
  const dry = clamp(box(x, z, -400, 430, 260, 1180, 90) * (0.55 + 0.6 * noise(x / 90, z / 90 + 3)) + 0.5 * moor) * (1 - sand);
  const field = clamp(Math.max(terraced(x, z), box(x, z, 480, 720, 300, 860, 60), box(x, z, 480, 860, -310, -60, 40), box(x, z, -1640, -1110, -440, -60, 40))) * (1 - kept);
  const clump = noise(x / 150 + 8, z / 150) * 0.65 + noise(x / 47, z / 47 + 2) * 0.35;
  let wood = ease(0.4, 0.56, clump + 0.26 * ease(20, 90, height) + 0.2 * ease(-900, -1500, x) + 0.15 * ease(-1700, -1900, z));
  const cedars = Math.max(box(x, z, -1180, -900, 440, 1050, 60), box(x, z, -2700, -1850, 300, 820, 150), box(x, z, -640, 240, 1290, 1700, 90), box(x, z, -700, -480, -320, -40, 30));
  wood = Math.max(wood, 0.95 * cedars);
  wood *= (1 - kept) * (1 - sand) * (1 - bare) * (1 - 0.94 * field) * (1 - 0.93 * dry) * ease(-6, -30, sea) * (1 - 0.9 * moor);
  return { wood: clamp(wood), sand, bare, dry, field };
}
