import * as THREE from 'three';
import type { TreeSpot } from '../look/trees';
import type { TownBuilder } from './builder';
import { Land } from './land';
import type { TownPlan } from './plan';

/**
 * A real mountain pass as a place to drive: the real line of a real road and the real shape of the hills round it,
 * read from a file that tools/real_pass.py makes from open data (public/land/<name>.json), and dressed with this
 * game's own trees, rocks, fences and gates.
 *
 * The file's land is about 30 m to a sample and smoothed, so it has the hills and none of the road's own bench: the
 * road is cut level into the hillside here, as every road is (land.ts).
 */

interface Grid {
  half: number;
  step: number;
  count: number;
  heights: string;
}

export interface PassFile {
  name: string;
  about: string;
  credit: string[];
  base: number;
  near: Grid;
  far: Grid;
  road: Array<[number, number]>;
}

export async function loadPass(base: string, name: string): Promise<PassFile> {
  const res = await fetch(`${base}land/${name}.json`);
  if (!res.ok) throw new Error(`the land of the pass (land/${name}.json) did not arrive`);
  return (await res.json()) as PassFile;
}

/** A grid of heights from the file: whole decimetres, two bytes each, as text. */
function heightsOf(grid: Grid): Float32Array {
  const bytes = atob(grid.heights);
  const out = new Float32Array(grid.count * grid.count);
  for (let i = 0; i < out.length; i++) out[i] = (bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8)) / 10;
  return out;
}

const ROAD = 7;

/** The pass, built: the same answer the town's plan gives, so the same page can show either. */
export function buildPass(builder: TownBuilder, file: PassFile, most: number, cells: number): TownPlan & { beyond: THREE.Object3D; words: string } {
  let seed = 9173;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a: number, b: number) => a + (b - a) * r();
  const near = heightsOf(file.near);
  const far = heightsOf(file.far);
  const sample = (grid: Grid, heights: Float32Array, x: number, z: number) => {
    const gx = Math.min(grid.count - 1.001, Math.max(0, (x + grid.half) / grid.step));
    const gz = Math.min(grid.count - 1.001, Math.max(0, (z + grid.half) / grid.step));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const u = gx - ix;
    const v = gz - iz;
    const at = (i: number, j: number) => heights[j * grid.count + i];
    return at(ix, iz) * (1 - u) * (1 - v) + at(ix + 1, iz) * u * (1 - v) + at(ix, iz + 1) * (1 - u) * v + at(ix + 1, iz + 1) * u * v;
  };
  // (Heights are kept as they are above the file's own floor, less what brings the road's foot near nought, so the
  // numbers the car and the camera work with stay small.)
  const road = file.road.map(([x, z]) => ({ x, z }));
  const foot = Math.min(...road.map((p) => sample(file.near, near, p.x, p.z))) - 40;
  const size = file.near.half * 2;
  const land = new Land({ x: 0, z: 0, size, cells, flat: { x0: 0, x1: 0, z0: 0, z1: 0 }, wild: (x, z) => sample(file.near, near, x, z) - foot, roads: [{ points: road, width: ROAD }] });

  // The mountains beyond, plain and coarse: the same land carried on for kilometres, left out where the fine land is.
  const count = file.far.count;
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j < count; j++) for (let i = 0; i < count; i++) pos.push(-file.far.half + i * file.far.step, far[j * count + i] - foot - 2.5, -file.far.half + j * file.far.step);
  for (let j = 0; j + 1 < count; j++) {
    for (let i = 0; i + 1 < count; i++) {
      const corners = [j * count + i, j * count + i + 1, (j + 1) * count + i, (j + 1) * count + i + 1];
      // (A square wholly inside the fine land's solid middle is not drawn: it would poke through it.)
      if (corners.every((c) => Math.hypot(pos[c * 3], pos[c * 3 + 2]) < file.near.half * 0.7)) continue;
      index.push(corners[0], corners[2], corners[1], corners[1], corners[2], corners[3]);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const beyond = new THREE.Mesh(shape, new THREE.MeshLambertMaterial({ color: 0x5f8f47 }));
  beyond.name = 'Mountains_Beyond';

  const posts: TownPlan['posts'] = [];
  const here = new THREE.Matrix4();
  const on = (x: number, z: number, angle = 0) => here.makeRotationY(angle).setPosition(x, land.height(x, z), z).clone();
  const offRoad = (x: number, z: number, room: number) => !road.some((p, i) => i % 2 === 0 && Math.hypot(p.x - x, p.z - z) < ROAD / 2 + room);

  // Woods: these mountains are forest from foot to top, so the trees stand thick, and only the road is clear.
  const needles = [builder.flat(0x3f6b3a, 0.1), builder.flat(0x4d7a40, 0.1), builder.flat(0x355c36, 0.1)];
  const bark = builder.flat(0x4a3526, 0.05);
  const reach = size * 0.46;
  let woods = 0;
  for (let i = 0; i < 90000 && woods < (most > 120 ? 6000 : 2600); i++) {
    // (Thickest near the road, where they are seen.)
    const by = road[Math.floor(r() * road.length)];
    const close = r() < 0.55;
    const x = close ? by.x + between(-80, 80) : between(-reach, reach);
    const z = close ? by.z + between(-80, 80) : between(-reach, reach);
    if (Math.abs(x) > reach || Math.abs(z) > reach || !offRoad(x, z, 7.5)) continue;
    const tall = between(7, 14);
    const girth = tall * between(0.19, 0.25);
    const m = on(x, z, r() * 6.28);
    const green = needles[Math.floor(r() * needles.length)];
    // Beside the road a tree is made whole, with its outline and its shadow. Further off it is two plain cones:
    // there are thousands, and from the road they are a wood, not trees.
    const beside = road.some((p, k) => k % 3 === 0 && Math.hypot(p.x - x, p.z - z) < 42);
    if (beside) {
      builder.rod(bark, m, girth * 0.16, girth * 0.22, tall * 0.3, 0, -0.4, 0, 0, 5);
      for (let k = 0; k < 3; k++) {
        const cone = new THREE.ConeGeometry(girth * (1 - k * 0.24), tall * 0.4, 7);
        cone.translate(0, tall * (0.36 + k * 0.22), 0);
        builder.add(cone, green, m, k === 0 ? 0.05 : 0);
      }
      posts.push({ x, z, radius: girth * 0.3 });
    } else {
      for (let k = 0; k < 2; k++) {
        const cone = new THREE.ConeGeometry(girth * (1 - k * 0.3), tall * 0.55, 5, 1, true);
        cone.translate(0, tall * (0.3 + k * 0.34), 0);
        builder.add(cone, green, m, 0, false, false);
      }
    }
    woods++;
  }
  // Rocks at the roadside.
  const rock = [builder.flat(0x8f8b84, 0.08), builder.flat(0x7b7872, 0.08)];
  for (let i = 0; i < 260; i++) {
    const by = road[Math.floor(r() * road.length)];
    const x = by.x + between(-20, 20);
    const z = by.z + between(-20, 20);
    if (!offRoad(x, z, 2.4)) continue;
    const big = between(0.5, 1.8);
    const stone = new THREE.DodecahedronGeometry(big, 0);
    stone.scale(1, between(0.5, 0.8), between(0.7, 1.1));
    stone.translate(0, big * 0.22, 0);
    builder.add(stone, rock[i % 2], on(x, z, r() * 6.28), 0.04);
    if (big > 1) posts.push({ x, z, radius: big * 0.8 });
  }
  // A post-and-rail fence on the outside of every hard bend, and a marker stone every so often.
  const paleWood = builder.flat(0x6d5340, 0.07);
  const stoneGrey = builder.flat(0x9a968e, 0.06);
  let last: { i: number; x: number; y: number; z: number; side: number } | null = null;
  for (let i = 4; i + 3 < road.length; i++) {
    const [a, b, c] = [road[i - 3], road[i], road[i + 3]];
    const way = Math.atan2(c.x - a.x, c.z - a.z);
    const bend = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z);
    const hard = Math.atan2(Math.sin(bend), Math.cos(bend));
    const outside = hard > 0 ? -1 : 1;
    const ox = Math.cos(way) * outside;
    const oz = -Math.sin(way) * outside;
    if (Math.abs(hard) > 0.17 && i % 2 === 0) {
      const px = b.x + ox * (ROAD / 2 + 1.3);
      const pz = b.z + oz * (ROAD / 2 + 1.3);
      const py = land.height(px, pz);
      builder.box(paleWood, on(px, pz, way), 0.16, 1.0, 0.16, 0, 0, 0, 0.025);
      posts.push({ x: px, z: pz, radius: 0.25 });
      if (last && last.i === i - 2 && last.side === outside) {
        const dx = px - last.x;
        const dy = py - last.y;
        const dz = pz - last.z;
        const run = Math.hypot(dx, dz);
        for (const high of [0.42, 0.76]) {
          const rail = new THREE.BoxGeometry(0.09, 0.12, Math.hypot(run, dy));
          rail.rotateX(-Math.atan2(dy, run));
          rail.rotateY(Math.atan2(dx, dz));
          rail.translate((px + last.x) / 2, (py + last.y) / 2 + high, (pz + last.z) / 2);
          builder.add(rail, paleWood, new THREE.Matrix4());
        }
      }
      last = { i, x: px, y: py, z: pz, side: outside };
    }
    if (i % 30 === 0) {
      const m = on(b.x - ox * (ROAD / 2 + 0.9), b.z - oz * (ROAD / 2 + 0.9), way + 0.2);
      builder.box(stoneGrey, m, 0.34, 0.85, 0.3, 0, 0, 0, 0.03);
      builder.box(stoneGrey, m, 0.42, 0.14, 0.38, 0, 0.85, 0);
    }
  }
  // A red gate over the road near the top, and a plain timber one near the foot.
  const gate = (at: number, colour: number, cap: number) => {
    const p = road[at];
    const m = on(p.x, p.z, Math.atan2(road[at + 1].x - road[at - 1].x, road[at + 1].z - road[at - 1].z));
    const main = builder.flat(colour, 0.08);
    const dark = builder.flat(cap, 0.05);
    for (const s of [-1, 1]) {
      builder.rod(main, m, 0.26, 0.3, 5.2, s * 4.6, 0, 0, 0.035, 10);
      builder.rod(dark, m, 0.36, 0.38, 0.5, s * 4.6, 0, 0, 0.02, 10);
      const side = new THREE.Vector3(s * 4.6, 0, 0).applyMatrix4(m);
      posts.push({ x: side.x, z: side.z, radius: 0.5 });
    }
    builder.box(main, m, 10.6, 0.36, 0.42, 0, 4.2, 0, 0.03);
    builder.box(main, m, 12.4, 0.4, 0.5, 0, 5.1, 0, 0.035);
    builder.box(dark, m, 13.0, 0.2, 0.62, 0, 5.5, 0, 0.03);
  };
  gate(8, 0xc4402f, 0x2a2422);
  gate(road.length - 9, 0x5a4334, 0x2a2422);

  // The pines with drawn leaves, close beside the road where they are seen.
  const trees: TreeSpot[] = [];
  for (let i = 0; i < 3000 && trees.length < most; i++) {
    const by = road[Math.floor(r() * road.length)];
    const x = by.x + between(-26, 26);
    const z = by.z + between(-26, 26);
    if (!offRoad(x, z, 4)) continue;
    const low = r() < 0.3;
    trees.push(low ? { kind: r() < 0.5 ? 'bush_a' : 'bush_b', x, z, y: land.height(x, z), scale: between(1.2, 2.2), turn: r() * 6.28 } : { kind: r() < 0.6 ? 'tree_pine_b' : 'tree_pine_a', x, z, y: land.height(x, z), scale: between(1, 1.8), turn: r() * 6.28 });
  }
  for (const t of trees) if (t.kind.startsWith('tree_pine')) posts.push({ x: t.x, z: t.z, radius: 0.35 * t.scale });

  const top = road[3];
  return {
    footprints: [],
    posts,
    roads: [{ points: road, width: ROAD }],
    yards: [],
    trees,
    start: { x: top.x, z: top.z, heading: Math.atan2(-(road[4].x - top.x), -(road[4].z - top.z)) },
    limits: { minX: -reach, maxX: reach, minZ: -reach, maxZ: reach },
    middle: { x: 0, z: 0 },
    size,
    land,
    beyond,
    words: `${file.about}\n${file.credit.join(' ')}`,
  };
}
