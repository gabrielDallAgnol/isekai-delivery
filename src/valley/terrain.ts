import * as THREE from 'three';
import { helped } from './helper';
import { lotsSoon } from './housesPlan';
import { paced, type Work } from './paceWork';
import type { ValleyAsks, ValleyEye, ValleyPart } from './part';
import { makeTerrainMaps } from './terrainMaps';
import { FALLS, terrainSkin } from './terrainSkin';
import type { ValleyLand } from './valleyLand';

/**
 * The ground of the whole valley, from the wheels to the far mountains: one mesh, one draw.
 *
 * There is one small sheet of 16 by 16 squares. It is laid again and again over whatever is in sight, small tiles near
 * the eye and larger ones further off, and the graphics chip lifts its corners to the land's height, which it reads
 * from a picture of all the heights (terrainMaps.ts). So nothing is ever built or let go of as the car goes: a frame
 * costs the choosing of a hundred tiles or so, and the whole valley is there from the first frame.
 *
 * Near the eye the squares are the land's own, five metres, split as ValleyLand.height splits them: wheels stand on
 * what is drawn. Further off they are 10, 20 and 40 m. How one size turns into the next without a jump or a crack is
 * told in terrainSkin.ts, and how the distances have to be chosen for that at SLIDES.
 */

/** Squares along a tile's side; and how many times the squares may double. */
const SIDE = 16;
const COARSEST = 3;
/** Where the tree of tiles begins, before the land's first corner, in the land's squares: the tiles stick out as far on every side. */
const BEFORE = 62;
/** How many times a tile of the finest kind doubles to hold the whole valley: 16 squares x 64. */
const ROOT = 6;

/**
 * For each size of square but the largest: how far off its tiles begin to turn into the next size, and by where they
 * have, metres. Up to the first number the ground is exactly what the car stands on.
 *
 * A tile is cut in four when its nearest point is nearer than the second number, so the finer tiles reach past that by
 * at most the way across the larger one (226, 453, 905 m). The larger ones must not have begun to turn before that:
 * each first number has to be more than the second one before it and that way together.
 */
const SLIDES: Record<'light' | 'full', Array<[number, number]>> = {
  light: [[300, 370], [600, 780], [1240, 1700]],
  full: [[450, 560], [790, 1100], [1560, 2300]],
};

/** The sheet that every tile is, split from the +x corner to the +z corner of each square. */
function sheet(most: number): { geometry: THREE.InstancedBufferGeometry; tiles: THREE.InstancedBufferAttribute } {
  const geometry = new THREE.InstancedBufferGeometry();
  const n = SIDE + 1;
  const at = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) (at[(j * n + i) * 3] = i), (at[(j * n + i) * 3 + 2] = j);
  const index = new Uint16Array(SIDE * SIDE * 6);
  for (let j = 0, k = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++) {
      const a = j * n + i;
      for (const v of [a, a + n, a + 1, a + 1, a + n, a + n + 1]) index[k++] = v;
    }
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const tiles = new THREE.InstancedBufferAttribute(new Int16Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aNode', tiles);
  geometry.instanceCount = 0;
  return { geometry, tiles };
}

export interface Reach {
  low: Float32Array;
  high: Float32Array;
}
/** The lowest and highest ground in every tile of every size, for telling which are in sight. */
export function* reaches(land: ValleyLand): Work<Reach[]> {
  const { count, heights, step } = land;
  const out: Reach[] = [];
  for (let level = 0; level <= ROOT; level++) {
    const wide = 1 << (ROOT - level);
    const low = new Float32Array(wide * wide).fill(Infinity);
    const high = new Float32Array(wide * wide).fill(-Infinity);
    const row = (b: number) => {
      for (let a = 0; a < wide; a++) {
        const k = b * wide + a;
        if (level) {
          const { low: l, high: h } = out[level - 1];
          for (const c of [4 * b * wide + 2 * a, 4 * b * wide + 2 * a + 1, (4 * b + 2) * wide + 2 * a, (4 * b + 2) * wide + 2 * a + 1]) (low[k] = Math.min(low[k], l[c])), (high[k] = Math.max(high[k], h[c]));
          continue;
        }
        for (let j = b * SIDE - BEFORE; j <= (b + 1) * SIDE - BEFORE; j++)
          for (let i = a * SIDE - BEFORE; i <= (a + 1) * SIDE - BEFORE; i++) {
            const [x, z] = [Math.min(count - 1, Math.max(0, i)), Math.min(count - 1, Math.max(0, j))];
            const h = heights[z * count + x] - FALLS * step * (Math.abs(i - x) + Math.abs(j - z));
            if (h < low[k]) low[k] = h;
            if (h > high[k]) high[k] = h;
          }
      }
    };
    for (let b = 0; b < wide; b++) {
      row(b);
      if (level === 0) yield;
    }
    out.push({ low, high });
  }
  return out;
}

/** The top of the white mountain: the highest place that is not on the rim of the map. (The rim is higher in one corner.) */
export function* top(land: ValleyLand): Work<{ x: number; z: number }> {
  const { count: n, heights, step } = land;
  const rim = Math.round(300 / step);
  // (Its crater is a bowl: the middle of all that is nearly as high is the middle of the mountain.)
  let most = -Infinity;
  const highest = (j: number) => {
    for (let i = rim; i < n - rim; i++) most = Math.max(most, heights[j * n + i]);
  };
  let [sum, x, z] = [0, 0, 0];
  const count = (j: number) => {
    for (let i = rim; i < n - rim; i++) if (heights[j * n + i] > most - 45) sum++, (x += i), (z += j);
  };
  for (const over of [highest, count])
    for (let j = rim; j < n - rim; j++) {
      over(j);
      if (j % 64 === 0) yield;
    }
  return { x: land.x0 + (x / sum) * step, z: land.z0 + (z / sum) * step };
}

/** Chooses the tiles that are in sight, nearest first. */
class Tiles {
  /** How many there are. */
  many = 0;
  /** Whether they are others than the last time. */
  changed = false;
  private sight = new THREE.Frustum();
  private all = new THREE.Matrix4();
  private box = new THREE.Box3();
  constructor(
    private land: ValleyLand,
    private slides: Array<[number, number]>,
    private reach: Reach[],
    readonly list: Int16Array
  ) {}

  choose(eye: ValleyEye): void {
    const { camera } = eye;
    this.sight.setFromProjectionMatrix(this.all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const was = this.many;
    this.many = 0;
    this.changed = false;
    this.visit(ROOT, 0, 0, eye.x, eye.z);
    if (this.many !== was) this.changed = true;
  }

  private visit(level: number, a: number, b: number, x: number, z: number): void {
    const { land, box, reach, list } = this;
    const wide = SIDE << level;
    const i = a * wide - BEFORE;
    const j = b * wide - BEFORE;
    if (i >= land.count - 1 || j >= land.count - 1 || i + wide <= 0 || j + wide <= 0) return;
    const k = b * (1 << (ROOT - level)) + a;
    box.min.set(land.x0 + i * land.step, reach[level].low[k], land.z0 + j * land.step);
    box.max.set(box.min.x + wide * land.step, reach[level].high[k], box.min.z + wide * land.step);
    if (!this.sight.intersectsBox(box)) return;
    const { min, max } = box;
    // (Math.hypot is slow, and leaves a scrap behind each time: this is asked some hundred times in every frame.)
    const [dx, dz] = [Math.max(min.x - x, 0, x - max.x), Math.max(min.z - z, 0, z - max.z)];
    const off = Math.sqrt(dx * dx + dz * dz);
    if (level > 0 && (level > COARSEST || off < this.slides[level - 1][1])) {
      // The quarter the eye is on the side of first: what is near hides what is far, and is best drawn before it.
      const right = x > (min.x + max.x) / 2 ? 1 : 0;
      const down = z > (min.z + max.z) / 2 ? 1 : 0;
      this.visit(level - 1, a * 2 + right, b * 2 + down, x, z);
      this.visit(level - 1, a * 2 + 1 - right, b * 2 + down, x, z);
      this.visit(level - 1, a * 2 + right, b * 2 + 1 - down, x, z);
      this.visit(level - 1, a * 2 + 1 - right, b * 2 + 1 - down, x, z);
      return;
    }
    const at = this.many * 4;
    if (at >= list.length) return;
    if (list[at] !== i || list[at + 1] !== j || list[at + 2] !== level) (list[at] = i), (list[at + 1] = j), (list[at + 2] = level), (this.changed = true);
    this.many++;
  }
}

/** The ground. */
export async function makeTerrain({ land, light, pace }: ValleyAsks): Promise<ValleyPart> {
  const made = await helped('ground', pace);
  // (Without a helper the page lays out the houses here, a few at a time: their walls are in the ground's pictures.)
  if (!made) await lotsSoon(land, pace);
  const maps = await makeTerrainMaps(land, light, pace, made);
  const slides = SLIDES[light ? 'light' : 'full'];
  const { geometry, tiles } = sheet(640);
  const skin = terrainSkin(land, maps, slides, made?.top ?? (await paced(pace, top(land))));
  const chosen = new Tiles(land, slides, made?.reaches ?? (await paced(pace, reaches(land))), tiles.array as Int16Array);

  const mesh = new THREE.Mesh(geometry, skin.material);
  mesh.name = 'Terrain';
  mesh.receiveShadow = true;
  // (Its tiles are left out one by one, above. The sphere is for whoever asks how large it is.)
  mesh.frustumCulled = false;
  const half = ((land.count - 1) * land.step) / 2;
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(land.x0 + half, 200, land.z0 + half), half * 1.5);
  geometry.boundingBox = new THREE.Box3(new THREE.Vector3(land.x0, -60, land.z0), new THREE.Vector3(land.x1, 600, land.z1));
  // Drawn after everything else that hides what is behind it: a point of ground costs more than a point of wall, and
  // under a house or a car it is then never worked out.
  mesh.renderOrder = 1;

  return {
    name: 'terrain',
    object: mesh,
    update(eye) {
      chosen.choose(eye);
      skin.eye.set(eye.x, eye.z);
      if (chosen.changed) {
        geometry.instanceCount = chosen.many;
        tiles.needsUpdate = true;
      }
      return false;
    },
    counts: () => ({ tiles: chosen.many, triangles: chosen.many * SIDE * SIDE * 2, draws: 1, megabytes: +(maps.bytes / 1048576).toFixed(1), ...Object.fromEntries(Object.entries(maps.took).map(([name, ms]) => [`${name}Ms`, ms])) }),
  };
}
