import * as THREE from 'three';
import { KEEP } from '../map/valley';
import { paced, type Work } from './paceWork';
import type { ValleyAsks, ValleyEye, ValleyPart } from './part';
import { makeFoam } from './waterFoam';
import { makeLakeMirror, type LakeMirror } from './waterMirror';
import { tellPicture, waterMaterial } from './waterLook';
import { MOATS } from './waterPlaces';
import { IN_WATER, type ValleyLand } from './valleyLand';

/**
 * All the valley's water: the sea out to where it joins the sky, the rivers, the castle's two moats, and the lake that
 * shows the white mountain upside down (waterMirror.ts). (The rice steps wear their water as part of the ground: terrainSkin.ts.)
 *
 * It is made once and stays: three flat things to draw, under three thousand triangles in all, and nothing to build
 * while the car drives. None of it is cut to the shore. The water lies level, the land comes up through it, and the shader asks
 * one picture of the land's height how deep it is anywhere: that gives the pale shallows, the foam along every shore
 * and the dark of the banks in the water, at whatever level the water lies.
 */

/** The sea is looked for only east of this. */
const SEA_FROM = 700;
/** How far the sea goes on past the edges of the map: further than the air lets anyone see, also in the corners of a wide picture. */
const SEA_BEYOND = 8200;

// ---- Where water is, and how high: for the shapes below, and for the car.

/** One river as it is drawn: its middle line from where it comes out of the ground (or out of another river) to the sea. */
interface Stream {
  half: number;
  x: number[];
  z: number[];
  level: number[];
  /** Metres a second that what floats on it goes by. */
  speed: number;
}

class Waters {
  readonly streams: Stream[];
  /** Pieces of river by the square of ground they are near: [river, piece, river, piece, ...]. */
  private near = new Map<number, number[]>();
  private box: { x0: number; x1: number; z0: number; z1: number };
  private static readonly BOX = 48;

  constructor(private land: ValleyLand) {
    const { x, z } = land.lakeRing;
    this.box = { x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z) };
    this.streams = land.rivers.map((r) => ({ half: r.width / 2, x: [...r.x], z: [...r.z], level: [...r.level], speed: 0 }));
    for (const stream of this.streams) this.joined(stream);
    this.streams.forEach((s, r) => {
      const long = s.x.reduce((sum, x, i) => (i ? sum + Math.hypot(x - s.x[i - 1], s.z[i] - s.z[i - 1]) : 0), 0);
      s.speed = Math.min(2.2, 0.25 + (120 * (s.level[0] - s.level[s.level.length - 1])) / long);
      // (What is at its first point began a little further back: the round pool it rises in.)
      const [dx, dz] = [s.x[0] - s.x[1], s.z[0] - s.z[1]];
      const back = (s.half + 4) / Math.hypot(dx, dz);
      s.x.unshift(s.x[0] + dx * back);
      s.z.unshift(s.z[0] + dz * back);
      s.level.unshift(s.level[0]);
      const B = Waters.BOX;
      const reach = s.half + 4;
      for (let i = 0; i + 1 < s.x.length; i++)
        for (let gx = Math.floor((Math.min(s.x[i], s.x[i + 1]) - reach) / B); gx <= Math.floor((Math.max(s.x[i], s.x[i + 1]) + reach) / B); gx++)
          for (let gz = Math.floor((Math.min(s.z[i], s.z[i + 1]) - reach) / B); gz <= Math.floor((Math.max(s.z[i], s.z[i + 1]) + reach) / B); gz++) {
            const key = gx * 8192 + gz;
            const those = this.near.get(key);
            if (those) those.push(r, i);
            else this.near.set(key, [r, i]);
          }
    });
  }

  /** A river that begins in a wider one (the canal) begins at that one's edge, and at its level: two sheets of water never lie over one another. */
  private joined(stream: Stream): void {
    for (const other of this.streams) {
      if (other === stream || other.half <= stream.half) continue;
      const off = (i: number) => {
        let best = { far: Infinity, level: 0 };
        other.x.forEach((x, k) => {
          const far = Math.hypot(x - stream.x[i], other.z[k] - stream.z[i]);
          if (far < best.far) best = { far, level: other.level[k] };
        });
        return best;
      };
      const from = off(0);
      if (from.far > other.half) continue;
      let i = 0;
      while (i < stream.x.length - 2 && off(i).far < other.half + 1) i++;
      for (const list of [stream.x, stream.z, stream.level]) list.splice(0, i);
      for (let k = 0; k < stream.level.length; k++) stream.level[k] = Math.min(stream.level[k], from.level - 0.03);
    }
  }

  /** The level of the water at a place that lies lower than it, or null where there is none. `h` is the land's height there. */
  level(x: number, z: number, h: number): number | null {
    const { land } = this;
    const B = Waters.BOX;
    const those = this.near.get(Math.floor(x / B) * 8192 + Math.floor(z / B));
    if (those)
      for (let k = 0; k < those.length; k += 2) {
        const s = this.streams[those[k]];
        const i = those[k + 1];
        const bx = s.x[i + 1] - s.x[i];
        const bz = s.z[i + 1] - s.z[i];
        const t = Math.min(1, Math.max(0, ((x - s.x[i]) * bx + (z - s.z[i]) * bz) / (bx * bx + bz * bz)));
        if (Math.hypot(x - s.x[i] - bx * t, z - s.z[i] - bz * t) > s.half + 1.5) continue;
        const level = s.level[i] + (s.level[i + 1] - s.level[i]) * t;
        if (h < level) return level;
      }
    if (x > SEA_FROM && h < land.sea) return land.sea;
    if (h < land.moat) {
      const d = Math.hypot(x - KEEP.x, z - KEEP.z);
      if (d < 312 && MOATS.some((moat) => d > moat.from - 4 && d < moat.to + 4)) return land.moat;
    }
    const { x0, x1, z0, z1 } = this.box;
    if (h < land.lake && x > x0 && x < x1 && z > z0 && z < z1 && this.inLake(x, z)) return land.lake;
    return null;
  }
  private inLake(x: number, z: number): boolean {
    const { x: rx, z: rz } = this.land.lakeRing;
    let inside = false;
    for (let i = 0, j = rx.length - 1; i < rx.length; j = i++) if (rz[i] > z !== rz[j] > z && x < ((rx[j] - rx[i]) * (z - rz[i])) / (rz[j] - rz[i]) + rx[i]) inside = !inside;
    return inside;
  }
}

/** For whoever builds something that stands in the water. */
export { foamRound } from './waterFoam';

const known = new WeakMap<ValleyLand, Waters>();
const watersOf = (land: ValleyLand): Waters => known.get(land) ?? known.set(land, new Waters(land)).get(land)!;

/**
 * How deep a car at height `y` stands in water, metres; 0 where it is dry, on a bridge, or in the air above it. Quick
 * enough to ask several times a frame, and makes nothing.
 */
export function wetAt(land: ValleyLand, x: number, z: number, y: number): number {
  const h = land.height(x, z);
  const level = watersOf(land).level(x, z, h);
  return level === null ? 0 : Math.max(0, level - y);
}

/** What the water does with a car in it, this frame. */
export interface Wading {
  /** How hard it holds the car back, for `drive.drag`. */
  drag: number;
  /** The car is lost: the picture goes dark. */
  dark: boolean;
  /** It has been dark for long enough: put the car back on the road. */
  out: boolean;
}
/** Where the car begins to swim, and where the water closes over it, metres over its wheels. */
const SWIMS = 0.7;
const GONE = 1.3;
/** The seconds it swims before the picture goes dark (over its roof a fifth of that), and how long the dark takes. */
const SWIM_LASTS = 0.4;
const DARK_LASTS = 0.35;
/** The drag, at most, where a road runs through the shallows. */
const FORD_DRAG = 0.12;
/**
 * Asked once a frame. Shallows slow the car, and deep water stops it within a few metres, so that no river can be
 * driven through on its bed, however fast. Whatever has gone dark is always put back, also if it has come out on the
 * other bank by then. Where a road was laid through the water it is only spray: a ford is there to be driven fast.
 */
export function makeWading(land: ValleyLand): (x: number, z: number, y: number, dt: number) => Wading {
  const now: Wading = { drag: 0, dark: false, out: false };
  let under = 0;
  return (x, z, y, dt) => {
    const wet = wetAt(land, x, z, y);
    now.drag = Math.min(1.2, 2.5 * wet) + 3.8 * Math.min(1, Math.max(0, (wet - SWIMS) / 0.4));
    if (wet > 0 && wet < SWIMS) {
      const ford = land.roadAt(x, z, 8, (road, i) => road.on[i] === IN_WATER || road.on[i + 1] === IN_WATER);
      if (ford && ford.far < ford.road.width / 2 + 1) now.drag = Math.min(FORD_DRAG, now.drag);
    }
    if (now.out) under = 0;
    if (under > SWIM_LASTS) under += dt;
    else under = wet > SWIMS ? under + dt * (wet > GONE ? 5 : 1) : 0;
    now.dark = under > SWIM_LASTS;
    now.out = under > SWIM_LASTS + DARK_LASTS;
    return now;
  };
}

// ---- The shapes: level sheets, a little wider than the water, so that the land closes them.

/** Triangles in the making. `run` is, for a river, how far along it and how far across it a point is, metres, and how fast it flows. */
class Sheet {
  private at: number[] = [];
  private run: number[] = [];
  private index: number[] = [];
  point(x: number, y: number, z: number, along = 0, across = 0, speed = 0): number {
    this.at.push(x, y, z);
    this.run.push(along, across, speed);
    return this.at.length / 3 - 1;
  }
  /** a and b one side of it, c and d the other, a facing c: seen from above whichever way they are given. */
  quad(a: number, b: number, c: number, d: number): void {
    this.face(a, b, c);
    this.face(b, d, c);
  }
  face(a: number, b: number, c: number): void {
    const p = this.at;
    const up = (p[b * 3 + 2] - p[a * 3 + 2]) * (p[c * 3] - p[a * 3]) - (p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]);
    if (up >= 0) this.index.push(a, b, c);
    else this.index.push(a, c, b);
  }
  done(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    geometry.setAttribute('run', new THREE.Float32BufferAttribute(this.run, 3));
    geometry.setIndex(this.index);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** How far from a river's middle line the land has closed over its water, going out to one side. */
function bankAt(land: ValleyLand, x: number, z: number, outX: number, outZ: number, level: number, half: number): number {
  for (let d = Math.max(0, half - 7); d < half + 5; d += 0.5) if (land.height(x + outX * d, z + outZ * d) > level + 0.05) return d + (land.height(x + outX * (d + 2), z + outZ * (d + 2)) > level ? 2 : 1);
  return half + 3;
}

/** Whether the land lies over all of a river's bed at one of its points, half way back from it and half way on. */
function buried(land: ValleyLand, s: Stream, i: number): boolean {
  const [a, b] = [Math.max(0, i - 1), Math.min(s.x.length - 1, i + 1)];
  const long = Math.hypot(s.x[b] - s.x[a], s.z[b] - s.z[a]);
  const [dx, dz] = [(s.x[b] - s.x[a]) / long, (s.z[b] - s.z[a]) / long];
  for (const t of [-6, -3, 0, 3, 6]) for (let d = -s.half - 2; d <= s.half + 2; d += 1) if (land.height(s.x[i] + dx * t - dz * d, s.z[i] + dz * t + dx * d) < s.level[i] + 0.02) return false;
  return true;
}

function* riversAndMoats(land: ValleyLand): Work<THREE.BufferGeometry> {
  const sheet = new Sheet();
  for (const s of watersOf(land).streams) {
    const n = s.x.length;
    let along = 0;
    let before: [number, number] | null = null;
    for (let i = 0; i < n; i++) {
      const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
      const long = Math.hypot(s.x[b] - s.x[a], s.z[b] - s.z[a]);
      const [dx, dz] = [(s.x[b] - s.x[a]) / long, (s.z[b] - s.z[a]) / long];
      if (i) along += Math.hypot(s.x[i] - s.x[i - 1], s.z[i] - s.z[i - 1]);
      const ends = [-1, 1].map((side) => {
        // (The widest that the land needs anywhere from half way back to half way on, so that no corner of water is left out between two points.)
        let wide = 0;
        for (const t of [-0.5, -0.25, 0, 0.25, 0.5]) {
          const k = t < 0 ? a : b;
          const [x, z] = [s.x[i] + (s.x[k] - s.x[i]) * Math.abs(t), s.z[i] + (s.z[k] - s.z[i]) * Math.abs(t)];
          wide = Math.max(wide, bankAt(land, x, z, -dz * side, dx * side, s.level[i], s.half));
        }
        return sheet.point(s.x[i] - dz * side * wide, s.level[i], s.z[i] + dx * side * wide, along, side * wide, s.speed);
      }) as [number, number];
      // (Where a road is carried over it on a bank of earth there is none of it to be seen, and none is drawn.)
      if (before && !(buried(land, s, i - 1) && buried(land, s, i))) sheet.quad(before[0], ends[0], before[1], ends[1]);
      before = ends;
      if (i % 8 === 7) yield;
    }
  }
  for (const moat of MOATS) {
    const n = Math.round(moat.to / 4);
    const [r0, r1] = [moat.from - 3, moat.to + 1];
    let before: [number, number] | null = null;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const ends: [number, number] = [r0, r1].map((r) => sheet.point(KEEP.x + Math.cos(a) * r, land.moat, KEEP.z + Math.sin(a) * r, a * moat.to, r)) as [number, number];
      if (before) sheet.quad(before[0], ends[0], before[1], ends[1]);
      before = ends;
    }
  }
  return sheet.done();
}

/** The sea: squares of 100 m wherever the map has any of it, and large ones from there on out. */
function* sea(land: ValleyLand): Work<THREE.BufferGeometry> {
  const sheet = new Sheet();
  const over = [900, 2800, SEA_BEYOND];
  const xs: number[] = [];
  const zs: number[] = [];
  for (let x = SEA_FROM; x <= land.x1; x += 100) xs.push(x);
  for (let z = land.z0; z <= land.z1; z += 100) zs.push(z);
  xs.push(...over.map((d) => land.x1 + d));
  zs.unshift(...over.map((d) => land.z0 - d).reverse());
  zs.push(...over.map((d) => land.z1 + d));
  const points = new Map<number, number>();
  const point = (i: number, j: number) => points.get(i * 1000 + j) ?? points.set(i * 1000 + j, sheet.point(xs[i], land.sea, zs[j])).get(i * 1000 + j)!;
  const waters = watersOf(land);
  const wet = (i: number, j: number) => {
    if (xs[i] >= land.x1 || zs[j] < land.z0 || zs[j] >= land.z1) return true;
    // (Where a river still stands higher than the sea, it is the river's.)
    for (let x = xs[i]; x <= xs[i + 1]; x += land.step)
      for (let z = zs[j]; z <= zs[j + 1]; z += land.step) {
        const h = land.height(x, z);
        if (h < land.sea && (waters.level(x, z, h) ?? 0) < land.sea + 0.1) return true;
      }
    return false;
  };
  for (let i = 0; i + 1 < xs.length; i++)
    for (let j = 0; j + 1 < zs.length; j++) {
      if (wet(i, j)) sheet.quad(point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1));
      if (j % 8 === 7) yield;
    }
  return sheet.done();
}

function lake(land: ValleyLand): THREE.BufferGeometry {
  const sheet = new Sheet();
  const ring = Array.from(land.lakeRing.x, (x, i) => new THREE.Vector2(x, land.lakeRing.z[i]));
  for (const p of ring) sheet.point(p.x, land.lake, p.y);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ring, [])) sheet.face(a, b, c);
  return sheet.done();
}

// ---- The part.

/** The land's heights as a picture for the shader: half as many bits as the numbers it is made from, which is three centimetres on the lake's shore and less than one everywhere else. */
function* landPicture(land: ValleyLand): Work<THREE.DataTexture> {
  const bits = new Uint16Array(land.heights.length);
  const some = (from: number, to: number) => {
    for (let i = from; i < to; i++) bits[i] = THREE.DataUtils.toHalfFloat(land.heights[i]);
  };
  for (let from = 0; from < bits.length; from += 32 * land.count) {
    some(from, Math.min(bits.length, from + 32 * land.count));
    yield;
  }
  const picture = new THREE.DataTexture(bits, land.count, land.count, THREE.RedFormat, THREE.HalfFloatType);
  picture.minFilter = picture.magFilter = THREE.LinearFilter;
  picture.needsUpdate = true;
  return picture;
}

export async function makeWater({ land, light, pace }: ValleyAsks): Promise<ValleyPart> {
  const object = new THREE.Group();
  object.name = 'Water';
  const picture = await paced(pace, landPicture(land));
  const mirror: LakeMirror = await makeLakeMirror(land, light, pace);
  // (Where all of it lies is found out when it is first asked for, and then remembered.)
  watersOf(land);
  if (pace.due) await pace.rest();
  const add = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    // After all that is solid, and after the ground, which is drawn at 1: what they hide of it is then never painted.
    mesh.renderOrder = 2;
    mesh.matrixAutoUpdate = false;
    object.add(mesh);
    return mesh;
  };
  const inland = add('Rivers_And_Moats', await paced(pace, riversAndMoats(land)), waterMaterial('river', land, picture));
  const seaMesh = add('Sea', await paced(pace, sea(land)), waterMaterial('sea', land, picture));
  if (pace.due) await pace.rest();
  const still = add('Mirror_Lake', lake(land), waterMaterial('lake', land, picture, mirror));
  // Each is drawn once at the start wherever the eye is, so that its shader is ready before it first comes in sight.
  for (const mesh of [seaMesh, still]) {
    mesh.frustumCulled = false;
    mesh.onBeforeRender = () => {
      mesh.frustumCulled = true;
      mesh.onBeforeRender = () => {};
    };
  }
  // (Never left out, so that the first picture of all already tells the mirror who draws it.)
  inland.frustumCulled = false;
  inland.onBeforeRender = (renderer) => {
    mirror.renderer = renderer;
    tellPicture(renderer);
  };
  const waters = watersOf(land);
  const foam = makeFoam((x, z) => waters.level(x, z, land.height(x, z)));
  const sizes = object.children.map((mesh) => ((mesh as THREE.Mesh).geometry.index?.count ?? 0) / 3);
  object.add(foam.mesh);
  return {
    name: 'water',
    object,
    update(eye: ValleyEye, dt: number) {
      foam.update();
      mirror.update(eye, dt, still);
      return false;
    },
    counts: () => ({ triangles: sizes.reduce((a, b) => a + b, 0), mirrorTriangles: mirror.triangles, mirrorDrawn: mirror.drawn, foamRings: foam.mesh.count }),
  };
}
