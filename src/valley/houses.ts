import * as THREE from 'three';
import { toonMaterial } from '../look/toon';
import { makeAtlas } from './housesAtlas';
import { Hidden } from './housesHidden';
import { lotsSoon, type Lot } from './housesPlan';
import { addLot, Pieces } from './housesShape';
import type { Obstacles, ValleyAsks, ValleyEye, ValleyPart } from './part';
import { inPieces, type Steps } from '../steps';

/**
 * Every house of the valley: the great city, the post town, the cove, the springs and the farms.
 *
 * Where each stands is worked out in housesPlan.ts, its shape in housesShape.ts and the one picture they all wear in
 * housesAtlas.ts, which says what is drawn where in it for whoever paints it properly. This file joins them into a few
 * large meshes, all of them made at the start and kept: the whole map is some seven thousand lots in a handful of
 * megabytes, so nothing is loaded or let go of on the way, and a street is always there however fast it is come upon.
 *
 * The map is cut into BLOCKS of 500 m, each one mesh and one thing to draw, and each block into four SQUARES of 250 m.
 * In a block's list of triangles come first the ones every house is known by from far off, and then, square by square, the
 * small ones. Far away only the first part is drawn. Near a square its own part is drawn too. The corners are shared,
 * so the change adds an edge here and a cloth there and moves nothing.
 *
 * A block behind a hill is not drawn at all (housesHidden.ts). And for the shadows, which reach a few steps round the
 * car, a block's houses lie in its list by CELLS of 60 m, in an order in which neighbours are mostly near each other: one
 * run of the list then holds all that can throw a shadow into the picture, and little else. In the same way the picture
 * itself is given only the run between the first and the last cell of a block that can be seen in it: driving down a
 * street, half of the houses three would draw stand beside the picture or behind the eye.
 */
const BLOCK = 500;
const SQUARE = BLOCK / 2;
/** Cells along a block's side: a power of two. */
const CELLS = 8;
const CELL = BLOCK / CELLS;
/** A cell's place in the order: the four of each four, and the four fours of each sixteen, stay together. The two highest bits say which square it is in. */
const placeOf = (cx: number, cz: number) => {
  let place = 0;
  for (let bit = 0; 1 << bit < CELLS; bit++) place |= (((cx >> bit) & 1) << (2 * bit)) | (((cz >> bit) & 1) << (2 * bit + 1));
  return place;
};
/** A square's small pieces are drawn when the eye is this near to it, and until it is this far, metres. */
const NEAR = { light: [230, 260], full: [380, 420] };
/** The eye has to have gone this far before anything is looked at again. */
const STIR = 12;

interface Block {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>;
  /** How many corners of triangles are drawn from any distance; those of each square come after them. */
  far: number;
  squares: Array<{ x: number; z: number; from: number; count: number; near: boolean }>;
  /** What is drawn from any distance, cell by cell, in the order it lies in the list. */
  cells: Cell[];
}
interface Cell {
  from: number;
  count: number;
  /** And its small pieces, further on in the list. */
  nearFrom: number;
  nearCount: number;
  /** Its middle, and half its size. */
  middle: THREE.Vector3;
  half: THREE.Vector3;
}

export async function makeHouses({ land, base, light, obstacles, pace }: ValleyAsks): Promise<ValleyPart> {
  const object = new THREE.Group();
  object.name = 'Houses';
  const atlas = await makeAtlas(base, light, pace);
  const paint = paintOf(atlas.map, atlas.lamps);
  const many = [paint];

  const from = performance.now();
  const lots = await lotsSoon(land, pace);
  const laidIn = performance.now() - from;
  await inPieces(standInTheWay(lots, obstacles), pace);

  // ---- The meshes.
  const blocks: Block[] = [];
  let bytes = 0;
  const hidden = new Hidden(land);
  const inBlocks = new Map<string, { x0: number; z0: number; cells: Lot[][] }>();
  for (const lot of lots) {
    const [x, z] = [(lot.x[0] + lot.x[2]) / 2, (lot.z[0] + lot.z[2]) / 2];
    const [x0, z0] = [Math.floor(x / BLOCK) * BLOCK, Math.floor(z / BLOCK) * BLOCK];
    const key = `${x0},${z0}`;
    const block = inBlocks.get(key) ?? inBlocks.set(key, { x0, z0, cells: Array.from({ length: CELLS * CELLS }, () => []) }).get(key)!;
    block.cells[placeOf(Math.floor((x - x0) / CELL), Math.floor((z - z0) / CELL))].push(lot);
    if (pace.due) await pace.rest();
  }
  const pieces = new Pieces();
  const NET = CELL * 2;
  const box = new THREE.Box3();
  const corner = new THREE.Vector3();
  for (const { x0, z0, cells: lotsOf } of inBlocks.values()) {
    pieces.clear();
    const squares: Block['squares'] = [];
    const cells: Cell[] = [];
    /** The highest roof round each corner of a net of 125 m laid over the block. */
    const tops = new Map<number, number[]>();
    const IN = lotsOf.length / 4;
    for (let k = 0; k < 4; k++) {
      const first = pieces.near.length;
      for (const those of lotsOf.slice(k * IN, (k + 1) * IN)) {
        const [from, nearFrom, corners] = [pieces.far.length, pieces.near.length, pieces.corners];
        for (const lot of those) {
          if (!pieces.full) addLot(pieces, lot);
          if (pace.due) await pace.rest();
        }
        if (pieces.corners === corners) continue;
        box.makeEmpty();
        for (let i = corners; i < pieces.corners; i++) box.expandByPoint(corner.fromArray(pieces.position, i * 3));
        cells.push({ from, count: pieces.far.length - from, nearFrom, nearCount: pieces.near.length - nearFrom, middle: box.getCenter(new THREE.Vector3()), half: box.getSize(new THREE.Vector3()).multiplyScalar(0.5) });
        const { x, z } = cells[cells.length - 1].middle;
        for (const cx of [Math.floor((x - x0) / NET), Math.ceil((x - x0) / NET)])
          for (const cz of [Math.floor((z - z0) / NET), Math.ceil((z - z0) / NET)]) tops.set(cx * 8 + cz, [x0 + cx * NET, Math.max(box.max.y, tops.get(cx * 8 + cz)?.[1] ?? -Infinity), z0 + cz * NET]);
      }
      const count = pieces.near.length - first;
      if (count) squares.push({ x: x0 + ((k & 1) + 0.5) * SQUARE, z: z0 + ((k >> 1) + 0.5) * SQUARE, from: first, count, near: false });
    }
    const far = pieces.far.length;
    for (const square of squares) square.from += far;
    for (const cell of cells) cell.nearFrom += far;
    const geometry = await inPieces(geometryOf(pieces), pace);
    bytes += geometry.userData.bytes;
    const mesh: Block['mesh'] = new THREE.Mesh(geometry, paint);
    mesh.name = 'Houses_block';
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;
    geometry.setDrawRange(0, far);
    object.add(mesh);
    const block = { mesh, far, squares, cells };
    blocks.push(block);
    shadeNear(block);
    drawSeen(block);
    hidden.watch([...tops.values()].flat(), (is) => (mesh.visible = !is));
    if (pace.due) await pace.rest();
  }

  // ---- Which squares are near.
  const [come, go] = light ? NEAR.light : NEAR.full;
  let [lastX, lastY, lastZ] = [NaN, NaN, NaN];
  const update = (eye: ValleyEye): boolean => {
    hidden.update(eye);
    if (Math.abs(eye.x - lastX) + Math.abs(eye.z - lastZ) + Math.abs(eye.y - lastY) < STIR) return false;
    (lastX = eye.x), (lastY = eye.y), (lastZ = eye.z);
    for (const block of blocks) {
      let changed = false;
      for (const square of block.squares) {
        const dx = Math.max(0, Math.abs(eye.x - square.x) - SQUARE / 2);
        const dz = Math.max(0, Math.abs(eye.z - square.z) - SQUARE / 2);
        const near = Math.hypot(dx, dz, Math.max(0, eye.y - 20)) < (square.near ? go : come);
        if (near !== square.near) (square.near = near), (changed = true);
      }
      if (changed) show(block);
    }
    return false;
  };
  /** Say which parts of a block's list are drawn: as few runs of it as there are. */
  const show = ({ mesh, far, squares }: Block): void => {
    const { geometry } = mesh;
    geometry.clearGroups();
    // (Only what is near can throw a shadow into the piece of ground that has any.)
    mesh.castShadow = squares.some((square) => square.near);
    const runs: Array<[number, number]> = [[0, far]];
    for (const square of squares) {
      if (!square.near) continue;
      const last = runs[runs.length - 1];
      if (last[0] + last[1] === square.from) last[1] += square.count;
      else runs.push([square.from, square.count]);
    }
    if (runs.length === 1) {
      mesh.material = paint;
      geometry.setDrawRange(0, runs[0][1]);
      return;
    }
    mesh.material = many;
    geometry.setDrawRange(0, Infinity);
    for (const [start, count] of runs) geometry.addGroup(start, count, 0);
  };

  return {
    name: 'houses',
    object,
    update,
    counts: () => ({
      lots: lots.length,
      blocks: blocks.length,
      nearSquares: blocks.reduce((sum, block) => sum + block.squares.filter((square) => square.near).length, 0),
      farTriangles: Math.round(blocks.reduce((sum, block) => sum + block.far, 0) / 3),
      allTriangles: Math.round(blocks.reduce((sum, block) => sum + block.mesh.geometry.index!.count, 0) / 3),
      shapesMB: +(bytes / 1e6).toFixed(2),
      picturesMB: +(atlas.bytes / 1e6).toFixed(2),
      laidInMs: Math.round(laidIn),
    }),
  };
}

/**
 * For the shadows only the run of a block's list is drawn that holds every cell the sun's picture reaches: walls and
 * roofs, for the shadow of a cloth or of an eave's edge is lost in theirs.
 */
function shadeNear({ mesh, cells }: Block): void {
  const was = { start: 0, count: 0 };
  mesh.onBeforeShadow = (_renderer, _object, _camera, sun, geometry, _material, group) => {
    Object.assign(was, geometry.drawRange);
    const { right, top, matrixWorldInverse } = sun as THREE.OrthographicCamera;
    const e = matrixWorldInverse.elements;
    let [from, to] = [0, -1];
    // (The far part of the list lies in the first group, if there are groups.)
    if (!group || group === (geometry.groups[0] as unknown))
      for (const { middle: m, half: h, from: first, count } of cells) {
        if (Math.abs(e[0] * m.x + e[4] * m.y + e[8] * m.z + e[12]) > right + Math.abs(e[0]) * h.x + Math.abs(e[4]) * h.y + Math.abs(e[8]) * h.z) continue;
        if (Math.abs(e[1] * m.x + e[5] * m.y + e[9] * m.z + e[13]) > top + Math.abs(e[1]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[9]) * h.z) continue;
        if (to < 0) from = first;
        to = first + count;
      }
    // (With less than nothing in it, a run is not even asked for.)
    geometry.setDrawRange(from, to - from);
  };
  mesh.onAfterShadow = (_renderer, _object, _camera, _sun, geometry) => geometry.setDrawRange(was.start, was.count);
}

/** What can be seen in the picture that is being drawn: worked out once for each. */
const seen = { picture: -1, camera: null as THREE.Camera | null, frustum: new THREE.Frustum(), by: new THREE.Matrix4(), box: new THREE.Box3() };
/** For the picture, the run of each part of a block's list that holds every cell which can be seen in it. */
function drawSeen({ mesh, cells }: Block): void {
  const was = { start: 0, count: 0 };
  mesh.onBeforeRender = (renderer, _scene, camera, geometry, _material, group) => {
    Object.assign(was, geometry.drawRange);
    // (All of it is wanted when it is handed to the graphics chip: ready.ts.)
    if (!mesh.frustumCulled) return;
    const { frustum, by, box } = seen;
    if (seen.picture !== renderer.info.render.frame || seen.camera !== camera) {
      (seen.picture = renderer.info.render.frame), (seen.camera = camera);
      frustum.setFromProjectionMatrix(by.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    }
    const part = (group as unknown as { start: number; count: number } | null) ?? was;
    const [first, end] = [part.start, part.start + part.count];
    let [from, to] = [Infinity, -1];
    for (const { from: far, count, nearFrom, nearCount, middle, half } of cells) {
      const a = far >= first && far < end ? far : nearCount && nearFrom >= first && nearFrom < end ? nearFrom : -1;
      if (a < 0) continue;
      box.min.copy(middle).sub(half);
      box.max.copy(middle).add(half);
      if (!frustum.intersectsBox(box)) continue;
      const b = nearCount && nearFrom >= first && nearFrom < end ? nearFrom + nearCount : far + count;
      if (a < from) from = a;
      if (b > to) to = b;
    }
    // (With less than nothing in it, a run is not even asked for.)
    geometry.setDrawRange(to < 0 ? 0 : from, to < 0 ? -1 : to - from);
  };
  mesh.onAfterRender = (_renderer, _scene, _camera, geometry) => geometry.setDrawRange(was.start, was.count);
}

function* geometryOf(pieces: Pieces): Steps<THREE.BufferGeometry> {
  const n = pieces.corners;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pieces.position.slice(0, n * 3), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(pieces.normal.slice(0, n * 4), 4, true));
  geometry.setAttribute('uv', new THREE.BufferAttribute(pieces.uv.slice(0, n * 2), 2, true));
  geometry.setAttribute('color', new THREE.BufferAttribute(pieces.color.slice(0, n * 4), 4, true));
  yield;
  const index = new Uint16Array(pieces.far.length + pieces.near.length);
  index.set(pieces.far);
  index.set(pieces.near, pieces.far.length);
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  yield;
  geometry.computeBoundingBox();
  yield;
  geometry.computeBoundingSphere();
  geometry.userData.bytes = n * 24 + index.byteLength;
  return geometry;
}

/** The one material. */
function paintOf(map: THREE.Texture, lampMap: THREE.Texture): THREE.Material {
  const paint = toonMaterial({ map, lampMap, rimStrength: 0, shadowed: true, emissive: 0xffffff, emissiveIntensity: 0.17 });
  paint.vertexColors = true;
  // Seen from both sides: that is what is under the eaves that stand out past a gable, without a triangle more for it.
  paint.side = THREE.DoubleSide;
  paint.shadowSide = THREE.DoubleSide;
  const first = paint.onBeforeCompile;
  paint.onBeforeCompile = (shader, renderer) => {
    first.call(paint, shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      // (What is seen from behind is the underside of a roof, and lies in its shade.)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.42, 0.36, 0.34);')
      // Lifted a little by its own drawing, so that the side of a street turned from the sun still shows it.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;')
      // (The common glow is brighter toward the foot of ITS picture. Here many walls share one, and that is drawn in it.)
      .replace('texture2D(uLampMap, vMapUv).r * (0.55 + 0.6 * (1.0 - smoothstep(0.1, 0.85, vMapUv.y)))', 'texture2D(uLampMap, vMapUv).r');
  };
  paint.customProgramCacheKey = () => 'valley-houses';
  return paint;
}

/**
 * What the car runs along: one long box for each stretch of a row whose fronts are in a line, so that there is no
 * corner between two houses for it to catch on. Where a row ends at a side street its corner is a round post: a car that
 * has slid across the mouth of the street glances off it, and is not stopped dead by the next row. (Behind a garden wall
 * the post stands out into the garden, where nobody comes.)
 *
 * A box is as deep as the shallowest house in it, so a garden wall, or a house much shallower than the last, begins a new one.
 */
function* standInTheWay(lots: Lot[], obstacles: Obstacles): Steps<void> {
  /** Past this much out of line, or this long, a new box is begun, metres. */
  const OUT = 0.12;
  const LONG = 90;
  const ROUND = 1.4;
  const SHALLOWER = 2;
  const box = (first: Lot, last: Lot, deep: number) => {
    const [ax, az, bx, bz] = [first.x[0], first.z[0], last.x[1], last.z[1]];
    const long = Math.hypot(bx - ax, bz - az);
    const [ux, uz] = [(bx - ax) / long, (bz - az) / long];
    const angle = Math.atan2(-uz, ux);
    /** From one place along the front to another, and from one behind it to another. */
    const put = (from: number, to: number, near: number, far: number) => {
      const [along, back] = [(from + to) / 2, (near + far) / 2];
      obstacles.block({ x: ax + ux * along + uz * back, z: az + uz * along - ux * back, halfW: (to - from) / 2, halfD: (far - near) / 2, angle, tall: true });
    };
    const [l, r] = [first.left ? 0 : ROUND, last.right ? 0 : ROUND];
    if (first.kind === 'free' || l + r === 0 || long < 3 * ROUND) return put(0, long, 0, deep);
    put(l, long - r, 0, deep);
    if (deep > 2 * ROUND) put(0, long, ROUND, deep);
    for (const along of [l, long - r]) if (along > 0 && along < long) obstacles.post({ x: ax + ux * along + uz * ROUND, z: az + uz * along - ux * ROUND, radius: ROUND });
  };
  for (const lot of lots) {
    if (lot.kind === 'free') box(lot, lot, lot.deep);
    if (lot.kind === 'free' || lot.left) continue;
    yield;
    let first = lot;
    let last = lot;
    let deep = lot.deep;
    for (let next = lot.right; next; next = next.right) {
      const long = Math.hypot(next.x[1] - first.x[0], next.z[1] - first.z[0]);
      const [ux, uz] = [(next.x[1] - first.x[0]) / long, (next.z[1] - first.z[0]) / long];
      let straight = long < LONG && (next.kind === 'wall') === (last.kind === 'wall') && Math.abs(next.deep - deep) < SHALLOWER;
      for (let between: Lot | null = first; straight && between && between !== next; between = between.right) straight = Math.abs((between.x[1] - first.x[0]) * uz - (between.z[1] - first.z[0]) * ux) < OUT;
      if (!straight) {
        box(first, last, deep);
        first = next;
        deep = next.deep;
      }
      deep = Math.min(deep, next.deep);
      last = next;
    }
    box(first, last, deep);
  }
}
