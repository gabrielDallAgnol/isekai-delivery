import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { toonMaterial } from '../look/toon';
import type { Footprint, TownBuilder } from './builder';

/**
 * Where people walk. An old post town had no pavements, but it had what does their job: along each side of the street
 * a stone-edged channel of water, between the channel and the house fronts a strip of flat stones under the eaves,
 * and across the channel at each door a slab or a few planks. This lays that along the two old roads and before the
 * houses on the square, so that from the car it is plain that the road is here and people walk there.
 *
 * It is made of pieces like everything else in the town, and the builder joins them by material. The kerbs are the
 * stone the well is made of and the planks are the owner's boards, so they cost nothing more to draw; the paving is
 * one small tile of flat stones that repeats, and the water one flat colour.
 *
 * The walkway stands a hand's width above the road. `rise` says how high the ground is at a place, for the car to
 * ride up onto it and for the things at a door to stand on it; `kind` says whether a place is road, walkway or
 * neither. The channel is narrower than a wheel, so the car crosses it as if it were not there.
 */

/** How high a walkway stands above the road. */
export const WALK_HIGH = 0.12;
/** A channel from its road side to its house side: a kerb, the water, a kerb. */
const KERB = 0.14;
const WATER = 0.26;
const CHANNEL = KERB * 2 + WATER;
/** How far past the street's own edge the paving reaches where no house stands. */
const BEYOND = 0.9;
/** How many metres one tile of paving covers. */
const TILE = 2.4;

/** A street as this needs to know it: the plan's own streets are these and more. */
export interface WalkStreet {
  along: 'z' | 'x';
  at: number;
  from: number;
  to: number;
  width: number;
}

/** A stretch of walkway with nothing across it. `parts` say how far from the middle of the street the paving reaches along it. */
export interface WalkRun {
  from: number;
  to: number;
  parts: Array<{ from: number; to: number; reach: number }>;
}

/** One side of one street. */
export interface WalkSide {
  along: 'z' | 'x';
  /** Where the middle of the street is, and which side of it this is. */
  at: number;
  side: -1 | 1;
  /** How far from the middle the road ends and the channel begins, where the paving begins, and where it ends when no house stands there. */
  road: number;
  inner: number;
  base: number;
  /** The whole length walked, from one end of the street to the other, and the stretches of it that are paved. */
  from: number;
  to: number;
  runs: WalkRun[];
}

/** A house whose front is on a walkway. */
export interface Front {
  print: Footprint;
  /** Which side it stands on (an index into `sides`), or -1 for a house on the square. */
  side: number;
  /** Where along its street the middle of its front is, and half the front's width. */
  t: number;
  half: number;
  /** How far its front wall is from the middle of its street. */
  wall: number;
  /** The middle of its front wall on the ground, the way out of it (one unit long), and its door if it has one. */
  x: number;
  z: number;
  out: { x: number; z: number };
  door: { x: number; z: number } | null;
}

export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export type GroundKind = 'road' | 'walk' | 'none';

export interface Walks {
  high: number;
  sides: WalkSide[];
  fronts: Front[];
  /** The square, and the raised paving before the houses that stand on it. */
  square: Box;
  terraces: Box[];
  /** How high the ground stands above the land at a place: the walkway's height on a walkway, nothing anywhere else. */
  rise(x: number, z: number): number;
  /** Is this place road, walkway or neither? The square's open ground counts as road: carts cross it. */
  kind(x: number, z: number): GroundKind;
}

/** Flat stones, as a tile that repeats: four courses of square flags, every other course moved half a stone along. */
function pavingTile(): HTMLCanvasElement {
  const px = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#6d675d';
  g.fillRect(0, 0, px, px);
  const tones = ['#b3ac9c', '#a9a292', '#bab3a3', '#a29b8b', '#aea797'];
  const each = px / 4;
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col < 4; col++) {
      const x = col * each + (row % 2 ? each / 2 : 0);
      // (Which tone a stone has is fixed by where it lies, and the stone cut by the tile's edge is one stone.)
      g.fillStyle = tones[(row * 3 + ((col + 4) % 4) * 2 + (row % 2)) % tones.length];
      g.beginPath();
      g.roundRect(x + 1.6, row * each + 1.6, each - 3.2, each - 3.2, 3);
      g.fill();
    }
  }
  return canvas;
}

/** A box on the ground of the world from `low` up to `high`, wearing a picture laid flat over the world, so two that meet show no seam. */
function slab(box: Box, low: number, high: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(box.x1 - box.x0, high - low, box.z1 - box.z0).toNonIndexed();
  geo.translate((box.x0 + box.x1) / 2, (low + high) / 2, (box.z0 + box.z1) / 2);
  const at = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) + at.getY(i)) / TILE, (at.getZ(i) + at.getY(i)) / TILE);
  return geo;
}

/**
 * Lay the walkways and hand their pieces to the builder. `streets` are all the town's streets; those at least `wide`
 * across get a walkway along each side, broken where another street crosses. Call it once every house is standing:
 * the paving runs up to each house's own wall.
 */
export function layWalks(builder: TownBuilder, streets: WalkStreet[], wide: number, squareAsked: Box, footprints: Footprint[]): Walks {
  const square: Box = { x0: Math.min(squareAsked.x0, squareAsked.x1), x1: Math.max(squareAsked.x0, squareAsked.x1), z0: Math.min(squareAsked.z0, squareAsked.z1), z1: Math.max(squareAsked.z0, squareAsked.z1) };
  const walked = (s: WalkStreet) => s.width >= wide;
  /** How far from its middle a walked street's road ends. The wider street gives up a little more of itself. */
  const roadOf = (s: WalkStreet) => s.width / 2 - (s.width >= 7 ? 1.2 : 1.0);
  const sides: WalkSide[] = [];
  const fronts: Front[] = [];
  const terraces: Box[] = [];

  const still = new THREE.Matrix4();
  const stone = builder.flat(0x8b8680, 0.05, 0.1);
  const tile = pictureTexture(pavingTile(), true);
  const paving = toonMaterial({ map: tile, rimStrength: 0, emissive: 0xffffff, emissiveIntensity: 0.12 });
  paving.emissiveMap = tile;
  // (The water in a tub is this cloth too: one colour for all the still water a hand could reach.)
  const water = builder.cloth(0x2f4577);
  const pave = (box: Box, low = 0, high = WALK_HIGH, ink = 0) => builder.add(slab(box, low, high), paving, still, ink, false, true);
  const stoneBox = (box: Box, low: number, high: number, ink = 0.03) => builder.box(stone, still, box.x1 - box.x0, high - low, box.z1 - box.z0, (box.x0 + box.x1) / 2, low, (box.z0 + box.z1) / 2, ink);

  /** A house's front, if it has one: its true middle (a lean-to moves the footprint forward of it) and the way it looks. */
  const frontOf = (f: Footprint) => {
    if (!f.front) return null;
    const out = { x: Math.sin(f.angle), z: Math.cos(f.angle) };
    const cx = f.x - out.x * f.front.forward;
    const cz = f.z - out.z * f.front.forward;
    const bay = f.front.bays.find((b) => b.kind === 'door');
    const wall = { x: cx + out.x * (f.front.d / 2), z: cz + out.z * (f.front.d / 2) };
    // (Along a front, +x of the house is (cos, -sin) of the world.)
    const door = bay ? { x: wall.x + Math.cos(f.angle) * bay.x, z: wall.z - Math.sin(f.angle) * bay.x } : null;
    return { out, cx, cz, wall, door };
  };

  for (const s of streets.filter(walked)) {
    const half = s.width / 2;
    const road = roadOf(s);
    const inner = road + CHANNEL;
    const base = half + BEYOND;
    const lo = Math.min(s.from, s.to) - 4;
    const hi = Math.max(s.from, s.to) + 4;
    /** A place on this street, from how far along it and how far out to one side. */
    const boxOf = (side: number, t0: number, t1: number, d0: number, d1: number): Box => {
      const a = s.at + side * d0;
      const b = s.at + side * d1;
      return s.along === 'z' ? { x0: Math.min(a, b), x1: Math.max(a, b), z0: t0, z1: t1 } : { x0: t0, x1: t1, z0: Math.min(a, b), z1: Math.max(a, b) };
    };
    // Where another street crosses, the walkway stops. Of two walked streets, the one that runs north gives the
    // corner to the other: its paving stops at the other's, and the other's runs on to the edge of its road.
    const gaps: Array<[number, number]> = [];
    const meets: WalkStreet[] = [];
    for (const o of streets) {
      if (o === s || o.along === s.along) continue;
      if (s.at < Math.min(o.from, o.to) - 1 || s.at > Math.max(o.from, o.to) + 1 || o.at < lo || o.at > hi) continue;
      const reach = walked(o) ? (s.along === 'z' ? o.width / 2 + BEYOND : roadOf(o)) : o.width / 2 + 0.3;
      gaps.push([o.at - reach, o.at + reach]);
      if (walked(o) && s.along === 'z') meets.push(o);
    }
    gaps.sort((a, b) => a[0] - b[0]);

    for (const side of [-1, 1] as const) {
      // The houses that front this side, and how far back each one's wall is.
      const here: Array<{ from: number; to: number; reach: number }> = [];
      const index = sides.length;
      for (const f of footprints) {
        const front = frontOf(f);
        if (!front) continue;
        const [p, t, facing] = s.along === 'z' ? [front.cx, front.cz, front.out.x] : [front.cz, front.cx, front.out.z];
        const wall = (p - s.at) * side - f.front!.d / 2;
        if (facing * -side < 0.7 || wall < half - 0.2 || wall > half + 3.4 || t < lo || t > hi) continue;
        const halfWide = f.front!.w / 2;
        fronts.push({ print: f, side: index, t, half: halfWide, wall, x: front.wall.x, z: front.wall.z, out: front.out, door: front.door });
        // (A metre under the house, and a stride past each end of it: what stands at its corner stands on stone too.)
        here.push({ from: t - halfWide - 0.9, to: t + halfWide + 0.9, reach: wall + 1.0 });
      }
      const runs: WalkRun[] = [];
      let from = lo;
      for (const [a, b] of [...gaps, [hi, hi] as [number, number]]) {
        if (a - from > 1.5) {
          const to = a;
          // How far the paving reaches along this run: as far as the furthest wall that stands there.
          const cuts = [...new Set([from, to, ...here.flatMap((h) => [h.from, h.to]).filter((t) => t > from && t < to)])].sort((p, q) => p - q);
          const parts: WalkRun['parts'] = [];
          for (let i = 0; i + 1 < cuts.length; i++) {
            if (cuts[i + 1] - cuts[i] < 0.02) continue;
            const mid = (cuts[i] + cuts[i + 1]) / 2;
            const reach = here.reduce((most, h) => (mid > h.from && mid < h.to ? Math.max(most, h.reach) : most), base);
            const last = parts[parts.length - 1];
            if (last && Math.abs(last.reach - reach) < 1e-6) last.to = cuts[i + 1];
            else parts.push({ from: cuts[i], to: cuts[i + 1], reach });
          }
          runs.push({ from, to, parts });
        }
        from = Math.max(from, b);
      }
      sides.push({ along: s.along, at: s.at, side, road, inner, base, from: lo, to: hi, runs });

      for (const run of runs) {
        // The channel: a kerb, the water, a kerb, and a stone across each end of it.
        stoneBox(boxOf(side, run.from, run.to, road, road + KERB), -0.02, WALK_HIGH);
        stoneBox(boxOf(side, run.from, run.to, inner - KERB, inner), -0.02, WALK_HIGH);
        for (const end of [run.from, run.to - KERB]) stoneBox(boxOf(side, end, end + KERB, road + KERB, inner - KERB), -0.02, WALK_HIGH, 0);
        const wet = boxOf(side, run.from + KERB, run.to - KERB, road + KERB, inner - KERB);
        const sheet = new THREE.PlaneGeometry(wet.x1 - wet.x0, wet.z1 - wet.z0);
        sheet.rotateX(-Math.PI / 2);
        sheet.translate((wet.x0 + wet.x1) / 2, 0.05, (wet.z0 + wet.z1) / 2);
        builder.add(sheet, water, still, 0, true, false);
        for (const part of run.parts) pave(boxOf(side, part.from, part.to, inner, part.reach));
      }
    }

    // Across the channel at each door: a slab of stone before a house that trades or stores, planks before a home.
    for (const front of fronts) {
      const of = sides[front.side];
      if (!front.door || of.at !== s.at || of.along !== s.along) continue;
      const t = s.along === 'z' ? front.door.z : front.door.x;
      if (!of.runs.some((run) => t > run.from + 1 && t < run.to - 1)) continue;
      const over = boxOf(of.side, t - 0.55, t + 0.55, road - 0.05, inner + 0.05);
      if (['shop', 'inn', "merchant's house", 'storehouse', 'tea house'].includes(front.print.name)) stoneBox(over, WALK_HIGH - 0.03, WALK_HIGH + 0.035, 0.02);
      else {
        // (The owner's boards, lying across the water side by side.)
        const boards = new THREE.BoxGeometry(1.0, 0.045, CHANNEL + 0.16);
        const uv = boards.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.55);
        boards.translate(0, WALK_HIGH + 0.012, 0);
        builder.add(boards, builder.planks(), new THREE.Matrix4().makeRotationY(s.along === 'z' ? Math.PI / 2 : 0).setPosition((over.x0 + over.x1) / 2, 0, (over.z0 + over.z1) / 2), 0.02);
      }
    }

    // Where two walked streets cross, people cross too: a band of flat stones laid level with the road along each
    // walkway's own line, and a slab over the channel it meets on the far side of the corner.
    for (const o of meets) {
      const oRoad = roadOf(o);
      const oInner = oRoad + CHANNEL;
      const oBase = o.width / 2 + BEYOND;
      for (const way of [-1, 1]) {
        // (Across this street, along each side of the other; and across the other, along each side of this one.)
        pave({ x0: s.at - road, x1: s.at + road, z0: Math.min(o.at + way * oInner, o.at + way * oBase), z1: Math.max(o.at + way * oInner, o.at + way * oBase) }, 0, 0.03);
        pave({ x0: Math.min(s.at + way * inner, s.at + way * base), x1: Math.max(s.at + way * inner, s.at + way * base), z0: o.at - oRoad, z1: o.at + oRoad }, 0, 0.03);
        for (const far of [-1, 1]) {
          const z0 = o.at + far * (oRoad - 0.05);
          const z1 = o.at + far * (oInner + 0.05);
          stoneBox({ x0: Math.min(s.at + way * (inner + 0.1), s.at + way * (base - 0.1)), x1: Math.max(s.at + way * (inner + 0.1), s.at + way * (base - 0.1)), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }, WALK_HIGH - 0.03, WALK_HIGH + 0.035, 0.02);
        }
      }
    }
  }

  // The houses on the square stand behind a low terrace of the same flat stones, edged in ink.
  for (const f of footprints) {
    const front = frontOf(f);
    if (!front || !f.front || fronts.some((known) => known.print === f)) continue;
    if (front.cx < square.x0 || front.cx > square.x1 || front.cz < square.z0 || front.cz > square.z1) continue;
    if (Math.abs(Math.sin(f.angle) * Math.cos(f.angle)) > 0.01) continue;
    const across = { x: Math.cos(f.angle), z: -Math.sin(f.angle) };
    const reach = f.front.w / 2 + 1.2;
    const corners = [
      [front.wall.x - across.x * reach - front.out.x * 1.0, front.wall.z - across.z * reach - front.out.z * 1.0],
      [front.wall.x + across.x * reach + front.out.x * 2.3, front.wall.z + across.z * reach + front.out.z * 2.3],
    ];
    const box: Box = { x0: Math.min(corners[0][0], corners[1][0]), x1: Math.max(corners[0][0], corners[1][0]), z0: Math.min(corners[0][1], corners[1][1]), z1: Math.max(corners[0][1], corners[1][1]) };
    terraces.push(box);
    pave(box, 0, WALK_HIGH, 0.03);
    fronts.push({ print: f, side: -1, t: 0, half: f.front.w / 2, wall: 0, x: front.wall.x, z: front.wall.z, out: front.out, door: front.door });
  }

  const rise = (x: number, z: number): number => {
    for (const side of sides) {
      const d = ((side.along === 'z' ? x : z) - side.at) * side.side;
      if (d < side.road || d > side.base + 3.6) continue;
      const t = side.along === 'z' ? z : x;
      for (const run of side.runs) {
        if (t < run.from || t > run.to) continue;
        for (const part of run.parts) if (t >= part.from && t <= part.to) return d <= part.reach ? WALK_HIGH : 0;
      }
    }
    for (const box of terraces) if (x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1) return WALK_HIGH;
    return 0;
  };
  const kind = (x: number, z: number): GroundKind => {
    if (rise(x, z) > 0) return 'walk';
    for (const s of streets) {
      // (The two old roads run on out of the town; the lanes stop at its edge.)
      const out = walked(s) ? 190 : 4;
      const [p, t] = s.along === 'z' ? [x, z] : [z, x];
      if (Math.abs(p - s.at) < s.width / 2 && t > Math.min(s.from, s.to) - out && t < Math.max(s.from, s.to) + out) return 'road';
    }
    return x > square.x0 && x < square.x1 && z > square.z0 && z < square.z1 ? 'road' : 'none';
  };
  return { high: WALK_HIGH, sides, fronts, square, terraces, rise, kind };
}
