import * as THREE from 'three';
import { paintTiles, tileOf } from '../look/ground';
import { helped } from './helper';
import { lotsOf } from './housesPlan';
import type { Pace } from './pace';
import { atOnce, paced, type Work } from './paceWork';
import { shoulderAt, slidesOf } from './slides';
import type { Reach } from './terrain';
import { ON_BRIDGE, type ValleyLand } from './valleyLand';
import { BAMBOO, BUSH, TREE_SIZE, TRUNK } from './woodsKinds';
import { SQUARE, STRIDE, WoodsPlan } from './woodsPlan';

/**
 * What the valley's ground is painted from: pictures of the whole valley, made once from the land and its roads. The
 * shader (terrainSkin.ts) looks everything up in them, so no road and no field needs a mesh or a painted sheet of its own.
 *
 *   heights   how high each corner of the land is, whole numbers of centimetres
 *   normals   which way the land faces there: read for every pixel, so a coarse far tile is shaded as finely as a near one
 *   roads     how far it is to the nearest road's edge, and how far across that road; how far it is to the nearest wall;
 *             and how dark it is under trees and bushes
 *   cover     wood, sand, bare rock, dry grass
 *   works     fields, built ground, highway, crossings
 *   waters    how high the water stands that is nearest
 *   noise     four kinds of unevenness, so that the shader has to work none out
 */

/** How far from a road's edge its picture tells: this deep inside, and this far outside, metres. */
export const ROAD_IN = 10;
export const ROAD_OUT = 15.5;
/** Steps to a metre in it. */
export const ROAD_FINE = 10;
/** The same for walls: this far within them it begins, and so many steps to a metre. */
export const WALL_IN = 3;
export const WALL_FINE = 20;
/** Heights are kept as whole numbers of these, from this far down. (Twice as fine as the land's own file, so nothing is lost.) */
export const HIGH_UNIT = 0.01;
export const HIGH_BASE = -60;
/** Water levels: from the first, over so many metres. */
export const WATER_FROM = -8;
export const WATER_SPAN = 62.4;

export interface TerrainMaps {
  heights: THREE.DataTexture;
  normals: THREE.DataTexture;
  roads: THREE.DataTexture;
  cover: THREE.DataTexture;
  works: THREE.DataTexture;
  waters: THREE.DataTexture;
  noise: THREE.DataTexture;
  turf: THREE.Texture;
  earth: THREE.Texture;
  mould: THREE.Texture;
  /** What they take on the graphics chip, bytes. */
  bytes: number;
  /** How long each took to make, milliseconds. (With the waiting, if it was made a little at a time.) */
  took: Record<string, number>;
}

type Numbers = Uint8Array | Uint16Array;
/** The numbers of a picture that are let go once the graphics chip has them, and worked out again if it ever loses them (a phone may take them back while the page is hidden). */
class Kept {
  private held: Numbers | null;
  /** How many there are, for whoever only wants to know that. */
  readonly bytes: number;
  constructor(
    readonly width: number,
    readonly height: number,
    made: Numbers,
    private make: () => Work<Numbers>
  ) {
    this.held = made;
    this.bytes = made.byteLength;
  }
  get data(): Numbers {
    return (this.held ??= atOnce(this.make()));
  }
  letGo(): void {
    this.held = null;
  }
}

async function picture(pace: Pace, side: number, format: THREE.PixelFormat, made: Numbers | undefined, make: () => Work<Numbers>, sharp = 1): Promise<THREE.DataTexture> {
  const kept = new Kept(side, side, made ?? (await paced(pace, make())), make);
  const map = new THREE.DataTexture(null, side, side, format);
  map.image = kept as unknown as typeof map.image;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = sharp;
  map.unpackAlignment = 1;
  map.onUpdate = () => kept.letGo();
  map.needsUpdate = true;
  return map;
}

const ease = (a: number, b: number, t: number) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// ---- The shape of the land.

function* heightUnits(land: ValleyLand): Work<Uint16Array> {
  const { heights, count } = land;
  const out = new Uint16Array(heights.length);
  const some = (from: number, to: number) => {
    for (let i = from; i < to; i++) out[i] = Math.round((heights[i] - HIGH_BASE) / HIGH_UNIT);
  };
  for (let from = 0; from < out.length; from += 64 * count) {
    some(from, Math.min(out.length, from + 64 * count));
    yield;
  }
  return out;
}

/** x and z of the way each corner faces; up is what is left of one. */
function* facings(land: ValleyLand): Work<Uint8Array> {
  const { count: n, heights: h, step } = land;
  const out = new Uint8Array(n * n * 2);
  const row = (j: number) => {
    const up = j ? n : 0;
    const down = j < n - 1 ? n : 0;
    for (let i = 0, k = j * n; i < n; i++, k++) {
      const left = i ? 1 : 0;
      const right = i < n - 1 ? 1 : 0;
      const dx = (h[k - left] - h[k + right]) / ((left + right) * step);
      const dz = (h[k - up] - h[k + down]) / (((up ? 1 : 0) + (down ? 1 : 0)) * step);
      const long = 127 / Math.sqrt(dx * dx + dz * dz + 1);
      out[k * 2] = Math.round(128 + dx * long);
      out[k * 2 + 1] = Math.round(128 + dz * long);
    }
  };
  for (let j = 0; j < n; j++) {
    row(j);
    if (j % 32 === 31) yield;
  }
  return out;
}

// ---- The roads.

/** A straight piece of a road that lies on the land. */
interface Piece {
  road: number;
  half: number;
  ax: number;
  az: number;
  /** The way it runs, one long, and its length. */
  ux: number;
  uz: number;
  long: number;
  /** It is the first, or the last, of its road (or of the road as far as a bridge). */
  begins: boolean;
  ends: boolean;
}

/** Every road as straight pieces, as long as they can be without leaving its line by more than a hand's breadth. Pieces that are bridges are left out. */
function pieces(land: ValleyLand): Piece[] {
  const out: Piece[] = [];
  land.roads.forEach((road, r) => {
    const { x, z, on } = road;
    const last = x.length - 1;
    const bridge = (i: number) => on[i] === ON_BRIDGE && on[i + 1] === ON_BRIDGE;
    for (let i = 0; i < last; ) {
      if (bridge(i)) {
        i++;
        continue;
      }
      let to = i + 1;
      grow: while (to < last && !bridge(to) && to - i < 16) {
        const [bx, bz] = [x[to + 1] - x[i], z[to + 1] - z[i]];
        const long = Math.hypot(bx, bz) || 1;
        for (let k = i + 1; k <= to; k++) if (Math.abs((x[k] - x[i]) * bz - (z[k] - z[i]) * bx) > 0.06 * long) break grow;
        to++;
      }
      const [bx, bz] = [x[to] - x[i], z[to] - z[i]];
      const long = Math.hypot(bx, bz);
      if (long > 0.01) out.push({ road: r, half: road.width / 2, ax: x[i], az: z[i], ux: bx / long, uz: bz / long, long, begins: !road.round && (i === 0 || bridge(i - 1)), ends: !road.round && (to === last || bridge(to)) });
      i = to;
    }
  });
  return out;
}

/** Go over every point of a grid that is within `reach` of a piece: the point's number, how far it is from the piece, and how far to the right of its line. */
function near(p: Piece, reach: number, x0: number, z0: number, step: number, count: number, each: (at: number, far: number, side: number) => void): void {
  const { ax, az, ux, uz, long } = p;
  const [bx, bz] = [ax + ux * long, az + uz * long];
  const j0 = Math.max(0, Math.ceil((Math.min(az, bz) - reach - z0) / step));
  const j1 = Math.min(count - 1, Math.floor((Math.max(az, bz) + reach - z0) / step));
  for (let j = j0; j <= j1; j++) {
    const z = z0 + j * step - az;
    // Only as much of the row as lies in the strip along the piece.
    let x1 = Math.min(0, ux * long) - reach;
    let x2 = Math.max(0, ux * long) + reach;
    if (Math.abs(uz) > 0.02) {
      const [m, w] = [(z * ux) / uz, reach / Math.abs(uz)];
      x1 = Math.max(x1, m - w);
      x2 = Math.min(x2, m + w);
    }
    const i0 = Math.max(0, Math.ceil((x1 + ax - x0) / step));
    const i1 = Math.min(count - 1, Math.floor((x2 + ax - x0) / step));
    for (let i = i0; i <= i1; i++) {
      const x = x0 + i * step - ax;
      const along = x * ux + z * uz;
      const side = z * ux - x * uz;
      const past = along < 0 ? -along : along > long ? along - long : 0;
      const far = past ? Math.sqrt(side * side + past * past) : Math.abs(side);
      if (far <= reach) each(j * count + i, far, past && !(along < 0 ? p.begins : p.ends) ? (side < 0 ? -far : far) : side);
    }
  }
}

/**
 * One picture of all the roads. In red how far it is to the nearest road's edge, less than nothing on the road; in
 * green how far across that road, left less and right more. Both change evenly over the ground, so that between its
 * points, two metres apart, an edge and a wheel rut are still straight lines. Where two roads meet, whichever's edge is
 * nearer (or whoever is deeper inside) has the say, which makes one outline of the two.
 */
function* roadMap(land: ValleyLand, all: Piece[], side: number, crossed?: Uint8Array, wood?: WoodsPlan): Work<Uint8Array> {
  const out = new Uint8Array(side * side * 4);
  // (Nowhere near a road: 255, and 128 for the middle of it. Nowhere near a wall: 255. And no shade.)
  const both = new Uint32Array(out.buffer).fill(255 + 128 * 256 + 255 * 65536, 0, 1);
  for (let full = 1; full < both.length; full *= 2) {
    both.copyWithin(full, 0, full);
    yield;
  }
  const step = ((land.count - 1) * land.step) / side;
  const owner = crossed ? new Uint8Array(side * side) : null;
  const [inside, coarse] = [(ROAD_IN - 0.6) * ROAD_FINE, land.coverGrid('wood')];
  for (const p of all) {
    const id = (p.road % 255) + 1;
    const lift = ROAD_IN - p.half;
    near(p, p.half + ROAD_OUT, land.x0 + step / 2, land.z0 + step / 2, step, side, (at, far, across) => {
      const d = Math.max(0, Math.round((far + lift) * ROAD_FINE));
      const was = out[at * 4];
      if (owner && d < inside && was < inside && owner[at] !== id) {
        const i = Math.round((((at % side) + 0.5) * step) / coarse.step);
        const j = Math.round(((Math.floor(at / side) + 0.5) * step) / coarse.step);
        crossed![j * coarse.count + i] = 255;
      }
      if (d >= was) return;
      out[at * 4] = d;
      out[at * 4 + 1] = Math.max(1, Math.min(255, 128 + Math.round(across * ROAD_FINE)));
      if (owner) owner[at] = id;
    });
    yield;
  }
  // The shoulders of the bends that are slid through (slides.ts): there the road is painted wider on that side, and
  // the lines of its wheels stay where they were. A piece of the road is 6 m long, and is cut up for this, so that a
  // shoulder begins and ends as a curve.
  for (const slide of slidesOf(land)) {
    const road = land.roads[slide.road];
    const lift = ROAD_IN - road.width / 2;
    for (let i = 0, along = 0; i + 1 < road.x.length; i++) {
      const [bx, bz] = [road.x[i + 1] - road.x[i], road.z[i + 1] - road.z[i]];
      const all = Math.hypot(bx, bz);
      const [ux, uz, many] = [bx / all, bz / all, Math.ceil(all / 1.5)];
      if (along + all > slide.from - 32 && along < slide.to + 32)
        for (let k = 0; k < many; k++) {
          const at = (k * all) / many;
          const wider = shoulderAt(land, slide.road, along + at + all / many / 2, slide.out);
          if (wider < 0.05) continue;
          const p: Piece = { road: slide.road, half: road.width / 2, ax: road.x[i] + ux * at, az: road.z[i] + uz * at, ux, uz, long: all / many, begins: false, ends: false };
          near(p, p.half + wider + 6, land.x0 + step / 2, land.z0 + step / 2, step, side, (to, far, across) => {
            if (across * slide.out <= 0) return;
            const d = Math.max(0, Math.round((far + lift - wider * Math.min(1, far / p.half)) * ROAD_FINE));
            if (d >= out[to * 4]) return;
            out[to * 4] = d;
            out[to * 4 + 1] = Math.max(1, Math.min(255, 128 + Math.round(across * ROAD_FINE)));
          });
        }
      along += all;
    }
    yield;
  }
  yield* wallsInto(out, land, side, step);
  yield* shadeInto(out, land, side, step, wood);
  return out;
}

/**
 * How far it is to the nearest wall of a house, less than nothing within it. As with the roads this changes evenly over
 * the ground, so that two metres from point to point are enough for a straight line at the foot of a wall: there the ground
 * is a little darker, as it is wherever two things meet, and nothing has to be worked out for that in a frame.
 */
function* wallsInto(out: Uint8Array, land: ValleyLand, side: number, step: number): Work<void> {
  // (Further off than this nothing asks how far it is.)
  const reach = 4.6;
  const [x0, z0] = [land.x0 + step / 2, land.z0 + step / 2];
  // (Lists that are kept: a new one for every point would take longer than the sum does.)
  const [fx, fz, ux, uz, long] = Array.from({ length: 5 }, () => new Float64Array(4));
  const one = (x: number[], z: number[]) => {
    const [i0, i1] = [Math.max(0, Math.ceil((Math.min(...x) - reach - x0) / step)), Math.min(side - 1, Math.floor((Math.max(...x) + reach - x0) / step))];
    const [j0, j1] = [Math.max(0, Math.ceil((Math.min(...z) - reach - z0) / step)), Math.min(side - 1, Math.floor((Math.max(...z) + reach - z0) / step))];
    // (Which way round its corners go is not said.)
    let round = 0;
    for (let k = 0, l = 3; k < 4; l = k++) round += x[l] * z[k] - x[k] * z[l];
    const way = Math.sign(round) || 1;
    // Each side of it: where it begins, which way it goes, and how long it is.
    for (let k = 0, l = 3; k < 4; l = k++) {
      long[k] = Math.hypot(x[k] - x[l], z[k] - z[l]) || 1;
      fx[k] = x[l];
      fz[k] = z[l];
      ux[k] = (x[k] - x[l]) / long[k];
      uz[k] = (z[k] - z[l]) / long[k];
    }
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = x0 + i * step;
        const pz = z0 + j * step;
        let near = Infinity;
        let within = -Infinity;
        for (let k = 0; k < 4; k++) {
          const qx = px - fx[k];
          const qz = pz - fz[k];
          const t = Math.min(1, Math.max(0, qx * ux[k] + qz * uz[k]) / long[k]);
          const dx = qx - ux[k] * long[k] * t;
          const dz = qz - uz[k] * long[k] * t;
          near = Math.min(near, dx * dx + dz * dz);
          within = Math.max(within, way * (uz[k] * qx - ux[k] * qz));
        }
        const v = Math.max(0, Math.round(((within < 0 ? within : Math.sqrt(near)) + WALL_IN) * WALL_FINE));
        const at = (j * side + i) * 4 + 2;
        if (v < out[at]) out[at] = v;
      }
  };
  for (const [k, { x, z }] of lotsOf(land).entries()) {
    one(x, z);
    if (k % 24 === 23) yield;
  }
}

/** How dark it is under trees and bushes: a soft patch round the foot of each that can be seen from a road. */
function* shadeInto(out: Uint8Array, land: ValleyLand, side: number, step: number, wood?: WoodsPlan): Work<void> {
  const plan = wood ?? (yield* WoodsPlan.made(land, 0));
  const patch = (x: number, z: number, r: number, much: number) => {
    const [cx, cz] = [(x - land.x0) / step - 0.5, (z - land.z0) / step - 0.5];
    const w = r / step;
    for (let j = Math.max(0, Math.ceil(cz - w)); j <= Math.min(side - 1, cz + w); j++)
      for (let i = Math.max(0, Math.ceil(cx - w)); i <= Math.min(side - 1, cx + w); i++) {
        const t = 1 - ((i - cx) ** 2 + (j - cz) ** 2) / (w * w);
        const at = (j * side + i) * 4 + 3;
        // (Two that stand close are darker between them, and never black.)
        if (t > 0) out[at] = 255 * (1 - (1 - out[at] / 255) * (1 - much * t));
      }
  };
  const many = Math.ceil((land.x1 - land.x0) / SQUARE);
  for (let i = 0; i < many; i++)
    for (let j = 0; j < many; j++) {
      const { things } = yield* plan.fill(i, j);
      for (const [kind, list] of things.entries()) {
        const bush = kind === BUSH;
        if (!list || (!bush && kind >= TRUNK.length)) continue;
        for (let k = 0; k < list.length; k += STRIDE) {
          const size = list[k + 6];
          // (No smaller than the picture's own points can hold.)
          if (bush) patch(list[k], list[k + 2], Math.max(2.5, 1.7 * size), 0.6);
          else patch(list[k], list[k + 2], Math.max(3.1, (kind === BAMBOO ? 0.3 : 0.42) * TREE_SIZE[kind].wide * size), 0.85);
        }
      }
      yield;
    }
}

// ---- What covers it.

function* covers(land: ValleyLand): Work<Uint8Array> {
  const each = (['wood', 'sand', 'bare', 'dry'] as const).map((name) => land.coverGrid(name).share);
  const out = new Uint8Array(each[0].length * 4);
  // The dry grass is a square on the plan, with a frayed edge. From a lookout it is still a square, so its outline is
  // bent here, by up to eighty metres.
  const { count, step } = land.coverGrid('dry');
  const bend = (a: number, b: number) => 46 * Math.sin(a / 71 + 1.3 * Math.sin(b / 97)) + 34 * Math.sin(b / 43 + a / 160);
  const row = (j: number) => {
    for (let i = 0, at = j * count; i < count; i++, at++) {
      for (let c = 0; c < 3; c++) out[at * 4 + c] = each[c][at];
      const [x, z] = [i * step, j * step];
      out[at * 4 + 3] = each[3][Math.min(count - 1, Math.max(0, Math.round((z + bend(x, z)) / step))) * count + Math.min(count - 1, Math.max(0, Math.round((x + bend(z + 900, x)) / step)))];
    }
  };
  for (let j = 0; j < count; j++) {
    row(j);
    if (j % 8 === 7) yield;
  }
  return out;
}

/** How strongly a highway is written that is no street: less than one with houses along it, which is paved like a street. */
const COUNTRY = 190;
/** Fields; ground that is built on (near a street with houses); highways, those of a city stronger; and where roads cross and everything is trodden alike. */
function* works(land: ValleyLand, all: Piece[], crossed: Uint8Array): Work<Uint8Array> {
  const { count, step, share: field } = land.coverGrid('field');
  const [wood, dry, sand] = [land.coverGrid('wood').share, land.coverGrid('dry').share, land.coverGrid('sand').share];
  const out = new Uint8Array(count * count * 4);
  for (const p of all) {
    const road = land.roads[p.road];
    if (road.city)
      near(p, 85, land.x0, land.z0, step, count, (at, far) => {
        const much = 255 * (1 - ease(52, 85, far));
        if (much > out[at * 4 + 1]) out[at * 4 + 1] = much;
      });
    if (road.kind === 'highway')
      near(p, p.half + 14, land.x0, land.z0, step, count, (at, far) => {
        const much = (road.city ? 255 : COUNTRY) * (1 - ease(p.half + 2, p.half + 14, far));
        if (much > out[at * 4 + 2]) out[at * 4 + 2] = much;
      });
    yield;
  }
  const row = (j: number) => {
    for (let i = 0, at = j * count; i < count; i++, at++) {
      out[at * 4] = field[at];
      out[at * 4 + 1] *= 1 - Math.min(255, wood[at] + dry[at] + field[at] + sand[at] * 0.5) / 255;
      // (A crossing is told of a little way off, so that the ruts are gone before they would break.)
      let most = crossed[at];
      if (!most) for (const by of [-1, 1, -count, count]) if (crossed[at + by]) most = 150;
      out[at * 4 + 3] = most;
    }
  };
  for (let j = 0; j < count; j++) {
    row(j);
    if (j % 32 === 31) yield;
  }
  return out;
}

/** How high the nearest water stands, for the wet strip along it and the bed under it. The sea's level where there is none. */
function* waterLevels(land: ValleyLand): Work<Uint8Array> {
  const { count, step } = land.coverGrid('wood');
  const out = new Uint8Array(count * count);
  const units = (level: number) => Math.round(((level - WATER_FROM) / WATER_SPAN) * 255);
  const round = (x: number, z: number, reach: number, level: number) => {
    const v = units(level);
    for (let j = Math.max(0, Math.ceil((z - reach - land.z0) / step)); j <= Math.min(count - 1, (z + reach - land.z0) / step); j++)
      for (let i = Math.max(0, Math.ceil((x - reach - land.x0) / step)); i <= Math.min(count - 1, (x + reach - land.x0) / step); i++) if (Math.hypot(land.x0 + i * step - x, land.z0 + j * step - z) <= reach) out[j * count + i] = v;
  };
  // The moats lie either side of the street between them, and that is a ring round the keep.
  const between = land.roads.filter((road) => road.round && road.name.includes('moat'));
  if (between.length) {
    const outer = between.reduce((a, b) => (a.x.length > b.x.length ? a : b));
    const mean = (list: Float32Array) => list.reduce((sum, v) => sum + v, 0) / list.length;
    const [x, z] = [mean(outer.x), mean(outer.z)];
    round(x, z, Math.hypot(outer.x[0] - x, outer.z[0] - z) + 6, land.moat);
  }
  yield;
  for (const river of land.rivers)
    for (let k = 0; k < river.x.length; k++) {
      round(river.x[k], river.z[k], river.width / 2 + 34, river.level[k]);
      if (k % 16 === 15) yield;
    }
  // The lake: inside its ring, and from there up its shores as far as they are wet. Not over a bank and down behind it: the
  // road beside the lake lies lower than its water, and that is no lake bed.
  const { x, z } = land.lakeRing;
  const v = units(land.lake);
  const within = (px: number, pz: number) => {
    let inside = false;
    for (let i = 0, j = x.length - 1; i < x.length; j = i++) if (z[i] > pz !== z[j] > pz && px < ((x[j] - x[i]) * (pz - z[i])) / (z[j] - z[i]) + x[i]) inside = !inside;
    return inside;
  };
  let shore: number[] = [];
  for (let j = Math.ceil((Math.min(...z) - land.z0) / step); j <= (Math.max(...z) - land.z0) / step; j++) {
    for (let i = Math.ceil((Math.min(...x) - land.x0) / step); i <= (Math.max(...x) - land.x0) / step; i++)
      if (within(land.x0 + i * step, land.z0 + j * step)) (out[j * count + i] = v), shore.push(j * count + i);
    if (j % 4 === 3) yield;
  }
  for (let steps = 0; steps < 4; steps++) {
    const next: number[] = [];
    for (const at of shore)
      for (const by of [1, -1, count, -count, count + 1, count - 1, 1 - count, -1 - count]) {
        const to = at + by;
        const high = land.height(land.x0 + (to % count) * step, land.z0 + Math.floor(to / count) * step);
        if (out[to] === v || high < land.lake) continue;
        out[to] = v;
        if (high < land.lake + 3) next.push(to);
      }
    shore = next;
    yield;
  }
  return out;
}

// ---- Unevenness.

const NOISE = 256;
/**
 * A square of it that repeats. Red and green: broad, in three sizes. Blue: fine, in two. Alpha: loose spots of every
 * size, each a cone, for stones and tufts (cut through it at some height and there they lie).
 */
function* unevenness(): Work<Uint8Array> {
  let seed = 90127;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out = new Uint8Array(NOISE * NOISE * 4);
  const sum = new Float32Array(NOISE * NOISE);
  const layer = function* (cells: number, much: number): Work<void> {
    const grid = Float32Array.from({ length: cells * cells }, rand);
    const size = NOISE / cells;
    const soft = Float32Array.from({ length: size }, (_, k) => (k / size) ** 2 * (3 - (2 * k) / size));
    const line = (y: number) => {
      const v = soft[y % size];
      const row = Math.floor(y / size) * cells;
      const next = (row + cells) % grid.length;
      for (let x = 0; x < NOISE; x++) {
        const u = soft[x % size];
        const i = Math.floor(x / size);
        const i2 = (i + 1) % cells;
        const above = grid[row + i] + (grid[row + i2] - grid[row + i]) * u;
        sum[y * NOISE + x] += much * (above + (grid[next + i] + (grid[next + i2] - grid[next + i]) * u - above) * v);
      }
    };
    for (let y = 0; y < NOISE; y++) {
      line(y);
      if (y % 32 === 31) yield;
    }
  };
  for (const [c, sizes] of [[8, 0.58, 16, 0.27, 32, 0.15], [8, 0.58, 16, 0.27, 32, 0.15], [32, 0.6, 64, 0.4]].entries()) {
    sum.fill(0);
    for (let k = 0; k < sizes.length; k += 2) yield* layer(sizes[k], sizes[k + 1]);
    // (Spread over the whole of 0 to 1: added up, it keeps to the middle.)
    for (let i = 0; i < sum.length; i++) out[i * 4 + c] = 255 * Math.min(1, Math.max(0, (sum[i] - 0.5) * 1.5 + 0.5));
    yield;
  }
  const spots = 16;
  const size = NOISE / spots;
  // (Each is written on the points round it, across the picture's edges too.)
  for (let n = 0; n < spots * spots; n++) {
    const [x0, y0, r, flat, turn] = [((n % spots) + rand()) * size, (Math.floor(n / spots) + rand()) * size, (0.25 + 0.75 * rand() ** 2) * size, 0.55 + 0.45 * rand(), rand() * 3.14];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let y = Math.ceil(y0 - r); y <= y0 + r; y++)
      for (let x = Math.ceil(x0 - r); x <= x0 + r; x++) {
        const [dx, dy] = [x - x0, y - y0];
        const much = (r - Math.hypot(dx * c + dy * s, (dy * c - dx * s) / flat)) / size;
        const at = (((y + NOISE) % NOISE) * NOISE + ((x + NOISE) % NOISE)) * 4 + 3;
        if (much > 0) out[at] = Math.max(out[at], 255 * Math.min(1, much));
      }
    if (n % 16 === 15) yield;
  }
  return out;
}

/** Everything of it that is only numbers, for a helper beside the page (helper.ts). */
export interface GroundNumbers extends Record<'heights' | 'normals' | 'roads' | 'cover' | 'works' | 'waters' | 'noise', Numbers> {
  heights: Uint16Array;
  /** For choosing its tiles (terrain.ts). */
  reaches: Reach[];
  top: { x: number; z: number };
}
/** `wood`: the plan of the woods with nothing small on it, if whoever asks has what one is made of. */
export function* groundPictures(land: ValleyLand, wood?: WoodsPlan): Work<Omit<GroundNumbers, 'reaches' | 'top'>> {
  const all = pieces(land);
  const cells = land.coverGrid('wood').count;
  const crossed = new Uint8Array(cells * cells);
  const heights = yield* heightUnits(land);
  const normals = yield* facings(land);
  const roads = yield* roadMap(land, all, ROADS_SIDE, crossed, wood);
  return { heights, normals, roads, cover: yield* covers(land), works: yield* works(land, all, crossed), waters: yield* waterLevels(land), noise: yield* unevenness() };
}

/** Points along a side of the picture of the roads. */
const ROADS_SIDE = 2048;
/** The game's own painted tiles, smaller for a phone: a tile of 2.6 m needs no thousand points there. */
export const tileSide = (light: boolean): number => (light ? 512 : 1024);
/** Bare earth is half of what is seen while driving, and its tile covers twice as many metres: painted with as many points to a metre as the others. */
export const earthSide = (light: boolean): number => 2 * tileSide(light);
async function tiles(light: boolean, pace: Pace): Promise<Pick<TerrainMaps, 'turf' | 'earth' | 'mould'>> {
  const side = tileSide(light);
  const sent = await helped('tiles', pace);
  const all = sent ? { turf: tileOf(sent.turf, side), earth: tileOf(sent.earth, earthSide(light)), mould: tileOf(sent.mould, side) } : await paced(pace, paintTiles(side, earthSide(light)));
  if (light) for (const map of Object.values(all)) map.anisotropy = 2;
  return all;
}

/** `made`: all that is only numbers, if a helper has made it. */
export async function makeTerrainMaps(land: ValleyLand, light: boolean, pace: Pace, made: GroundNumbers | null = null): Promise<TerrainMaps> {
  const took: Record<string, number> = {};
  const timed = async <T>(name: string, make: () => Promise<T>): Promise<T> => {
    const from = performance.now();
    const made = await make();
    took[name] = Math.round(performance.now() - from);
    return made;
  };
  const { count } = land;
  const cells = land.coverGrid('wood').count;
  const side = ROADS_SIDE;
  // How many places each is read at where the ground is seen aslant. The ground is most of the picture and reads a dozen
  // pictures for every point of it, so on a phone only what has lines in it that would blur (the roads, the painted tiles) gets a second.
  const sharp = light ? 2 : 8;
  const even = light ? 1 : 2;

  const heights = await timed('heights', () => picture(pace, count, THREE.RedIntegerFormat, made?.heights, () => heightUnits(land)));
  heights.type = THREE.UnsignedShortType;
  heights.internalFormat = 'R16UI';
  heights.minFilter = heights.magFilter = THREE.NearestFilter;
  heights.generateMipmaps = false;
  const normals = await timed('normals', () => picture(pace, count, THREE.RGFormat, made?.normals, () => facings(land), even));

  const all = pieces(land);
  const crossed = new Uint8Array(cells * cells);
  let first: Uint8Array | null = crossed;
  const roads = await timed('roads', () =>
    picture(pace, side, THREE.RGBAFormat, made?.roads, () => {
      const into = first ?? undefined;
      first = null;
      return roadMap(land, all, side, into);
    }, sharp)
  );
  const cover = await picture(pace, cells, THREE.RGBAFormat, made?.cover, () => covers(land));
  const works_ = await timed('works', () => picture(pace, cells, THREE.RGBAFormat, made?.works, () => works(land, all, crossed)));
  const waters = await timed('waters', () => picture(pace, cells, THREE.RedFormat, made?.waters, () => waterLevels(land)));
  const noise = await timed('noise', () => picture(pace, NOISE, THREE.RGBAFormat, made?.noise, unevenness, even));
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  const tile = tileSide(light);
  const painted = await timed('painted', () => tiles(light, pace));

  const third = 4 / 3;
  const bytes = count * count * 2 + (count * count * 2 + side * side * 4 + cells * cells * 9 + NOISE * NOISE * 4 + 2 * tile * tile * 4 + earthSide(light) ** 2 * 4) * third;
  return { heights, normals, roads, cover, works: works_, waters, noise, ...painted, bytes: Math.round(bytes), took };
}
