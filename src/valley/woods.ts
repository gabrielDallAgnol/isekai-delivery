import * as THREE from 'three';
import { isBehind, type ValleyAsks, type ValleyEye, type ValleyPart } from './part';
import { greens } from './greens';
import { helped } from './helper';
import { more } from './more';
import { drawCards, GRASSES, placeGrass, sheetPicture, strokesPicture } from './woodsCards';
import { cardShape, makeFar, manyCards, standsOf, TREE_ROWS } from './woodsFar';
import { airUniforms } from '../look/air';
import type { Load } from '../town/breaking';
import type { Thing } from '../town/things';
import { BAMBOO, bareTree, buildKinds, BUSH, FENCE, FENCE_LONG, KINDS, MILE, PLUME, POST, RICE, ROCK, STONE, SWATHE, TEA, TREES, TUFT } from './woodsKinds';
import { BARKS, cardMaterial, LOSES_LEAVES, nearMaterial, turnLeaves, woodsUniforms } from './woodsLook';
import { PATCHES, SQUARE, STRIDE, WoodsPlan, type Stood } from './woodsPlan';
import { cardShade, throwsShade } from './woodsSwap';
import { atPace, type Steps } from './woodsSteps';

/**
 * What grows, and what stands beside the roads.
 *
 * Three things are drawn, one beyond the other:
 *   1. shapes: every tree near the eye, the grass, bushes, stones, stakes, fences, rice and tea. One mesh for each kind,
 *      drawn many times over; which ones are in it is chosen again every few metres, from in front of the eye only.
 *   2. cards: the same trees further off, one mesh for each square of ground. A tree is a shape up to a distance that is
 *      its own, and on the last part of the way there its card comes forward through it (woodsSwap.ts).
 *   3. stands of trees as one card, for the whole valley (woodsFar.ts).
 *
 * WHAT STANDS WHERE is worked out for a square of ground when the eye comes near (woodsPlan.ts), a little in each frame,
 * nearest first, and let go of when it is far.
 */

interface Settings {
  /** Up to where a tree is a shape, metres. */
  shape: number;
  /** Up to where trees stand singly, as cards. */
  cards: number;
  /** How thick the small growth is. */
  thick: number;
  /** Everything small is seen this much further than on a phone. */
  reach: number;
  /** How far the sun's fine shadows reach round the eye. */
  shade: number;
}
const PHONE: Settings = { shape: 78, cards: 300, thick: 1, reach: 1, shade: 62 };
/** A computer's, but for what changes with how fast it draws (more.ts). */
const DESK = { thick: 1.7, most: 2.4, trees: 4 };
/** How much further than half the width of the ground with shadows something can stand and still throw one on it. */
const THROWS = 20;

/** Which of them throw one is asked again when the eye has gone 5 m or the sun has turned by 3 degrees: until then a shadow may stray this far, metres. */
const STRAYS = 9;
const SAME_SUN = 0.9986;
/** And the ground it falls on may lie this much lower than where the tree stands, metres. */
const FALLS_AWAY = 15;

/** How far off each small thing is still there on a phone, metres, and how many of it at most are drawn at once. */
const REACH: Record<number, [number, number]> = {
  [BUSH]: [170, 700],
  [TUFT]: [110, 3200],
  [PLUME]: [105, 2100],
  [STONE]: [90, 400],
  [ROCK]: [300, 700],
  [POST]: [250, 260],
  [FENCE]: [290, 420],
  [MILE]: [200, 24],
  [TEA]: [165, 1300],
  [RICE]: [130, 2000],
  [SWATHE]: [250, 1100],
};
/** Trees at most drawn as shapes, of each kind. */
const TREES_MOST = 420;
/** How much each gives in the wind, at a metre up. */
const SWAY: Record<number, number> = { [BUSH]: 0.03, [TUFT]: 0.09, [PLUME]: 0.05, [RICE]: 0.08, [SWATHE]: 0.05 };

interface Square {
  key: number;
  x: number;
  z: number;
  /** The land's height in its middle. */
  y: number;
  stood: Stood;
  cards: THREE.Mesh | null;
  /** Its fences and stakes, for the car to go through. */
  frail: Load | null;
}
/** One kind of shape near by. */
interface Near {
  kind: number;
  /** Of a tree this is what is solid of it, and its boughs are drawn after everything solid there is: whatever stands before them, they are never painted behind it. */
  mesh: THREE.InstancedMesh;
  boughs: THREE.InstancedMesh | null;
  reach: number;
  /** The same for its paint, which lets the small ones shrink away there. */
  look: { value: number };
  /** Those at the front of the list that can throw a shadow into the picture. */
  shaded: number;
  /** Its shape with leaves, and what stands there in winter: what is solid, and the boughs. */
  leafy: THREE.BufferGeometry[];
  bare: THREE.BufferGeometry[];
  /** How far off each tree ends as a shape (woodsSwap.ts). */
  ends: THREE.InstancedBufferAttribute | null;
}

/** What goes from one place to another, and is only ever drawn out in length. */
const LONG = new Set<number>([FENCE, TEA, RICE, SWATHE]);

export async function makeWoods({ land, light, obstacles, pace }: ValleyAsks): Promise<ValleyPart> {
  const set: Settings = { ...PHONE };
  /** What a computer shows more of, as things stand now. */
  const furtherNow = (): void => {
    const { trees, shade } = more();
    Object.assign(set, trees, { thick: DESK.thick, shade: shade.ahead + shade.reach + THROWS });
  };
  if (!light) furtherNow();
  const object = new THREE.Group();
  object.name = 'Woods';
  /** (Whoever has built something has said so by the time the first square is laid. The car asks for what is near it before every step of its own, so nothing is lost by asking for another place here.) */
  const taken = (x: number, z: number, room: number): boolean => {
    obstacles.gather(x, z);
    return obstacles.nearBlocks.some((b) => {
      const [dx, dz, c, s] = [x - b.x, z - b.z, Math.cos(b.angle), Math.sin(b.angle)];
      return Math.abs(dx * c - dz * s) < b.halfW + room && Math.abs(dx * s + dz * c) < b.halfD + room;
    });
  };
  const plan = await atPace(pace, WoodsPlan.made(land, set.thick, taken, await helped('woods', pace)));
  turnLeaves();
  woodsUniforms.uWoodsFar.value = set.cards;

  // ---- The shapes, their pictures and their paint.
  const shapes = await atPace(pace, buildKinds());
  const bare = bareTree();
  const { marks, sheet: drawn, outlines } = (await helped('cards', pace)) ?? (await atPace(pace, drawCards(shapes, BARKS)));
  const picture = strokesPicture(marks);
  const sheet = sheetPicture(drawn);
  woodsUniforms.uEdges.value.forEach((row, k) => row.fromArray(outlines, k * 3));
  const card = cardShape(TREE_ROWS);
  const cardLook = cardMaterial(sheet, true);
  const stands = (await helped('stands', pace)) ?? (await atPace(pace, standsOf(plan)));
  const cardShades = cardShade(sheet, true);
  const far = await atPace(pace, makeFar(land, stands, cardMaterial(sheet, false), cardShade(sheet, false)));
  for (const kind of GRASSES) placeGrass(shapes[kind], kind);
  object.add(far.group);
  // (And the boughs of whatever is green and is no tree of the woods: they are of the same picture.)
  const others = greens.make(picture);
  object.add(others.mesh);

  /** Up to where a kind is drawn as a shape at all. */
  const reachOf = (kind: number) => (kind < TREES.length ? set.shape * 1.13 : REACH[kind][0] * set.reach);
  const nearOf = (name: string, kind: number): Near => {
    const tree = kind < TREES.length;
    const most = Math.round((tree ? TREES_MOST : REACH[kind][1]) * (light ? 1 : tree ? DESK.trees : DESK.most));
    const reach = reachOf(kind);
    const look = { value: tree ? 0 : reach };
    const ends = tree ? new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage) : null;
    // (The same corners, and with them one number for each tree.)
    const partsOf = (shape: THREE.BufferGeometry): THREE.BufferGeometry[] => {
      if (!ends) return [shape];
      const { solid } = shape.userData as { solid: number };
      return [[0, solid], [solid, shape.index!.count - solid]].map(([from, many]) => {
        const own = new THREE.BufferGeometry();
        for (const part of Object.keys(shape.attributes)) own.setAttribute(part, shape.attributes[part]);
        own.setIndex(shape.index);
        own.setDrawRange(from, many);
        return own.setAttribute('swapFar', ends);
      });
    };
    const [leafy, without] = [partsOf(shapes[kind]), partsOf(bare)];
    const paint = { kind, marks: picture, sheet, sway: tree ? 0.0012 : (SWAY[kind] ?? 0), reach: look };
    const mesh = new THREE.InstancedMesh(leafy[0], nearMaterial(tree ? { ...paint, part: 'solid' } : paint), most);
    let boughs: THREE.InstancedMesh | null = null;
    if (tree) {
      boughs = new THREE.InstancedMesh(leafy[1], nearMaterial({ ...paint, part: 'boughs' }), 0);
      boughs.instanceMatrix = mesh.instanceMatrix;
      boughs.name = `${name} boughs`;
      boughs.visible = false;
      boughs.renderOrder = 0.6;
      object.add(boughs);
    } else if ((GRASSES as readonly number[]).includes(kind)) mesh.renderOrder = 0.5;
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.visible = false;
    mesh.boundingSphere = new THREE.Sphere();
    if (boughs) boughs.boundingSphere = mesh.boundingSphere;
    mesh.receiveShadow = kind === ROCK || kind === TEA;
    const one: Near = { kind, mesh, boughs, reach, look, shaded: 0, leafy, bare: without, ends };
    // (Only what is near enough to the car to throw a shadow is drawn for the shadows: they are the first in the list. A tree's is thrown by its card: woodsSwap.ts.)
    mesh.castShadow = kind === BUSH || kind === ROCK || kind === FENCE || kind === POST;
    if (mesh.castShadow) {
      let all = 0;
      mesh.onBeforeShadow = () => void ((all = mesh.count), (mesh.count = one.shaded));
      mesh.onAfterShadow = () => void (mesh.count = all);
    }
    object.add(mesh);
    return one;
  };
  const near: Near[] = [];
  for (const [kind, name] of KINDS.entries()) {
    near.push(nearOf(name, kind));
    if (pace.due) await pace.rest();
  }

  // ---- Squares of ground, coming and going.
  const squares = new Map<number, Square>();
  const across = Math.ceil((land.x1 - land.x0) / SQUARE);
  /** Up to where squares are kept. */
  const keep = () => set.cards + SQUARE * 0.75;
  let going: { key: number; sx: number; sz: number; work: Generator<void, Stood> } | null = null;
  let made = 0;

  /**
   * The fences and stakes the car has gone through: how high each was, by its place. Each is one of many in a mesh that is
   * chosen anew every few metres, so to take one out of sight its height is made nothing, and it is not chosen any more.
   */
  const gone = new Map<string, number>();
  let gaps = false;
  const placeOf = (kind: number, list: Float32Array, i: number) => `${kind} ${list[i].toFixed(2)} ${list[i + 2].toFixed(2)}`;
  const frailIn = (stood: Stood, x: number, z: number): Load | null => {
    const things: Thing[] = [];
    const from = new Map<Thing, [kind: number, list: Float32Array, i: number]>();
    for (const kind of [FENCE, POST]) {
      const list = stood.things[kind];
      if (!list) continue;
      const long = kind === FENCE ? FENCE_LONG : 0;
      for (let i = 0; i < list.length; i += STRIDE) {
        const [px, py, pz] = [list[i], list[i + 1], list[i + 2]];
        const [ax, ay, az] = long ? [list[i + 3], list[i + 4], list[i + 5]] : [1, 0, 0];
        const side = new THREE.Vector3(-az, 0, ax).normalize();
        const fore = new THREE.Vector3(ax, ay, az).normalize();
        const at = new THREE.Matrix4().makeBasis(fore, new THREE.Vector3().crossVectors(side, fore), side).setPosition(px, py, pz);
        const rings = (long ? [0.1, 0.37, 0.63, 0.9] : [0]).map((t) => ({ x: px + ax * long * t, z: pz + az * long * t, radius: 0.25 }));
        const thing: Thing = { parts: [{ kind: 'rail', at, n: [long, (long ? 0.94 : 1) * list[i + 6]] }], rings, x: px + (ax * long) / 2, z: pz + (az * long) / 2, slight: true, low: 0, of: null, holds: false, box: null, spans: [], broken: gone.has(placeOf(kind, list, i)) };
        if (thing.broken) list[i + 6] = 0;
        things.push(thing);
        from.set(thing, [kind, list, i]);
      }
    }
    if (!things.length) return null;
    const broke = (thing: Thing) => {
      const [kind, list, i] = from.get(thing)!;
      gone.set(placeOf(kind, list, i), list[i + 6]);
      list[i + 6] = 0;
      gaps = true;
    };
    return { things, x, z, reach: SQUARE * 0.75, broke };
  };

  const lay = (key: number, sx: number, sz: number, stood: Stood): void => {
    const [x, z] = [land.x0 + (sx + 0.5) * SQUARE, land.z0 + (sz + 0.5) * SQUARE];
    let many = 0;
    for (let k = 0; k < TREES.length; k++) many += (stood.things[k]?.length ?? 0) / STRIDE;
    let cards: THREE.Mesh | null = null;
    if (many) {
      // Nearest to a road first: from the road, what is drawn first hides what comes after.
      const order: Array<[number, number, number]> = [];
      let [low, high] = [Infinity, -Infinity];
      for (let k = 0; k < TREES.length; k++) {
        const list = stood.things[k];
        if (!list) continue;
        for (let i = 0; i < list.length; i += STRIDE) {
          order.push([plan.fromRoad(list[i], list[i + 2]), k, i]);
          low = Math.min(low, list[i + 1]);
          high = Math.max(high, list[i + 1]);
        }
      }
      order.sort((a, b) => a[0] - b[0]);
      const [at, how] = [new Float32Array(many * 4), new Float32Array(many * 3)];
      order.forEach(([, k, i], n) => {
        const list = stood.things[k]!;
        const [wide, tall] = [Math.hypot(list[i + 3], list[i + 5]), list[i + 6]];
        at.set([list[i], list[i + 1], list[i + 2], tall], n * 4);
        how.set([k, shapeOf(k, list[i + 4], PHONE.shape), wide / tall], n * 3);
      });
      const geo = manyCards(card, at, how);
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, (low + high) / 2 + 10, z), Math.hypot(SQUARE / 2, SQUARE / 2, (high - low) / 2 + 12) + 8);
      cards = new THREE.Mesh(geo, cardLook);
      cards.renderOrder = 1;
      cards.matrixAutoUpdate = false;
      throwsShade(cards, cardShades);
      object.add(cards);
    }
    for (const post of stood.posts) obstacles.post(post);
    const frail = frailIn(stood, x, z);
    if (frail) obstacles.light(frail);
    squares.set(key, { key, x, z, y: land.height(x, z), stood, cards, frail });
    made++;
  };
  const drop = (square: Square): void => {
    if (square.cards) {
      object.remove(square.cards);
      // (The card's own shape belongs to all of them: only what is this square's goes.)
      const geo = square.cards.geometry as THREE.InstancedBufferGeometry;
      for (const name of ['position', 'normal', 'uv']) geo.deleteAttribute(name);
      geo.setIndex(null);
      geo.dispose();
    }
    obstacles.clearPosts(square.stood.posts);
    if (square.frail) obstacles.clearLight(square.frail);
    squares.delete(square.key);
  };
  /** Up to where this very tree is a shape. (Bamboo, which is many and stands close, not so far.) */
  const shapeOf = (kind: number, share: number, all = set.shape) => all * share * (kind === BAMBOO ? 0.6 : 1);

  /** The nearest square that is wanted and not there: what is in front of the eye counts as nearer. */
  const wanting = (eye: ValleyEye): { key: number; sx: number; sz: number } | null => {
    const r = Math.ceil(keep() / SQUARE);
    const [cx, cz] = [Math.floor((eye.x - land.x0) / SQUARE), Math.floor((eye.z - land.z0) / SQUARE)];
    let best: { key: number; sx: number; sz: number } | null = null;
    let least = Infinity;
    for (let sz = Math.max(0, cz - r); sz <= Math.min(across - 1, cz + r); sz++)
      for (let sx = Math.max(0, cx - r); sx <= Math.min(across - 1, cx + r); sx++) {
        const key = sx * 64 + sz;
        if (squares.has(key)) continue;
        const [dx, dz] = [land.x0 + (sx + 0.5) * SQUARE - eye.x, land.z0 + (sz + 0.5) * SQUARE - eye.z];
        const d = Math.hypot(dx, dz);
        if (d > keep() || isBehind(eye, dx, dz, d - SQUARE * 0.71)) continue;
        const cost = d * (1.45 - (0.45 * (dx * eye.dx + dz * eye.dz)) / (d || 1));
        if (cost < least) (least = cost), (best = { key, sx, sz });
      }
    return best;
  };
  let lookedAt = NaN;
  let missing = true;
  /** Bring the squares up to date. True while one is still to come. */
  const come = (eye: ValleyEye, until: number): boolean => {
    const here = Math.floor(eye.x / 25) * 8192 + Math.floor(eye.z / 25);
    if (here !== lookedAt) {
      lookedAt = here;
      missing = true;
      for (const square of squares.values()) if (Math.hypot(square.x - eye.x, square.z - eye.z) > keep() + 45) drop(square);
      if (going && Math.hypot(land.x0 + (going.sx + 0.5) * SQUARE - eye.x, land.z0 + (going.sz + 0.5) * SQUARE - eye.z) > keep() + 45) going = null;
    }
    while (missing) {
      if (!going) {
        const next = wanting(eye);
        if (!next) {
          // (What was left out behind is looked for again as soon as all is asked for.)
          if (eye.frontOnly) lookedAt = NaN;
          return (missing = false);
        }
        going = { ...next, work: plan.fill(next.sx, next.sz) };
      }
      for (;;) {
        const step = going.work.next();
        if (step.done) {
          lay(going.key, going.sx, going.sz, step.value);
          going = null;
          break;
        }
        if (performance.now() > until) return true;
      }
      if (performance.now() > until) return true;
    }
    return false;
  };

  // ---- Choosing the shapes. Patches of ground are gone through from the nearest out, those in front of the eye only.
  const chosenAt = new THREE.Vector3(1e6, 0, 0);
  const chosen = { dx: 0, dz: 0, half: 0, made: -1, shape: set.shape };
  woodsUniforms.uWoodsNear.value = set.shape / PHONE.shape;
  /** The patches in sight, nearest first: how far each is, and which. */
  const patches = new Float64Array(4096);
  const patchOf: Square[] = [];
  let patchMany = 0;
  const side = SQUARE / PATCHES;
  const round = side * 0.75;
  let widest = Math.max(...near.map((n) => n.reach));

  const gather = (eye: ValleyEye, half: number): void => {
    patchOf.length = 0;
    patchMany = 0;
    for (const square of squares.values()) {
      if (Math.hypot(square.x - eye.x, square.z - eye.z) > widest + SQUARE) continue;
      const n = patchOf.push(square) - 1;
      for (let c = 0; c < PATCHES * PATCHES; c++) {
        const dx = square.x + ((c % PATCHES) + 0.5) * side - SQUARE / 2 - eye.x;
        const dz = square.z + (Math.floor(c / PATCHES) + 0.5) * side - SQUARE / 2 - eye.z;
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d > widest + round || patchMany >= patches.length) continue;
        // (What stands close behind the eye still throws its shadow forward.)
        if (d > set.shade + round) {
          const off = Math.abs(Math.atan2(dx * eye.dz - dz * eye.dx, dx * eye.dx + dz * eye.dz));
          if (off - Math.asin(Math.min(1, round / d)) > half) continue;
        }
        patches[patchMany++] = Math.round(d * 8) * 65536 + n * 16 + c;
      }
    }
    patches.subarray(0, patchMany).sort();
  };
  /** For those that throw a shadow: how far each kind reaches from where it stands, and how high, when it is as large as its shape. */
  const throwers = near.map(({ kind }) => {
    // (In winter some of them stand there bare: a shape of its own.)
    const { min, max } = new THREE.Box3();
    for (const shape of LOSES_LEAVES.has(kind) ? [shapes[kind], bare] : [shapes[kind]]) {
      if (!shape.boundingBox) shape.computeBoundingBox();
      min.min(shape.boundingBox!.min);
      max.max(shape.boundingBox!.max);
    }
    return { round: Math.max(Math.hypot(min.x, min.z), Math.hypot(max.x, max.z), Math.hypot(min.x, max.z), Math.hypot(max.x, min.z)), high: max.y };
  });
  /**
   * The sun as it stood when they were last chosen, and what is seen of the ground: the way to it, the two ways across its
   * picture, how far a shadow falls for each metre of height, and the two sides of the view. Of the trees round the car
   * half throw their shadow beside the ground that has any, or behind the eye, and need not be drawn for it.
   */
  const sun = { on: false, way: new THREE.Vector3(), across: new THREE.Vector3(), up: new THREE.Vector3(), x: 0, y: 0, z: 0, reach: 0, fallX: 0, fallZ: 0, sides: [0, 0, 0, 0], wide: false };
  const lookAtSun = (eye: ValleyEye, half: number): void => {
    sun.way.copy(airUniforms.uSunWay.value);
    // (What waits behind the garage's door is looked at from elsewhere, and in the evening too: there all of them throw one.)
    sun.on = !!eye.shades && !eye.frontOnly && sun.way.y > 0.05;
    if (!sun.on) return;
    Object.assign(sun, eye.shades);
    sun.across.set(0, 1, 0).cross(sun.way).normalize();
    sun.up.copy(sun.way).cross(sun.across);
    (sun.fallX = -sun.way.x / sun.way.y), (sun.fallZ = -sun.way.z / sun.way.y);
    // (Turned inward, each a unit long. A view wider than a half circle has no two sides that hold it.)
    sun.wide = half > 1.5;
    const [c, s] = [Math.cos(half), Math.sin(half)];
    sun.sides = [eye.dx * s - eye.dz * c, eye.dz * s + eye.dx * c, eye.dx * s + eye.dz * c, eye.dz * s - eye.dx * c];
  };
  /** Whether what stands here can throw its shadow on ground that is seen, now or before they are chosen again. */
  const throwsIt = (x: number, y: number, z: number, round: number, high: number): boolean => {
    const { across: a, up: u, reach, sides } = sun;
    const [dx, dy, dz] = [x - sun.x, y - sun.y, z - sun.z];
    const r = round + reach + STRAYS;
    // (Its foot may stand in the ground, and its top gives in the wind.)
    if (Math.abs(dx * a.x + dz * a.z) > r) return false;
    const foot = dx * u.x + (dy - 1) * u.y + dz * u.z;
    if (foot > r || foot + (high + 1) * u.y < -r) return false;
    if (sun.wide) return true;
    // From its foot to where its top's shadow lies, on ground that may fall away before it.
    const [ex, ez] = [x - chosenAt.x, z - chosenAt.z];
    const fall = high + FALLS_AWAY;
    const [fx, fz] = [ex + sun.fallX * fall, ez + sun.fallZ * fall];
    const out = -(round + STRAYS);
    return !((ex * sides[0] + ez * sides[1] < out && fx * sides[0] + fz * sides[1] < out) || (ex * sides[2] + ez * sides[3] < out && fx * sides[2] + fz * sides[3] < out));
  };
  const choose = (one: Near, eye: THREE.Vector3): void => {
    const { mesh, kind } = one;
    const tree = kind < TREES.length;
    const long = LONG.has(kind);
    const out = mesh.instanceMatrix.array as Float32Array;
    const most = mesh.instanceMatrix.count;
    let n = 0;
    one.shaded = -1;
    let [low, high] = [Infinity, -Infinity];
    // Those that throw a shadow first, for the shadows are drawn from the front of the list; then all the others.
    let near_ = 0;
    while (near_ < patchMany && Math.floor(patches[near_] / 65536) / 8 <= set.shade + round) near_++;
    const sorts = one.mesh.castShadow && sun.on;
    const { round: wide, high: up } = throwers[kind];
    for (let q = sorts ? -near_ : 0; q < patchMany && n < most; q++) {
      const throwing = q < 0;
      if (q === (sorts ? 0 : near_)) one.shaded = n;
      const word = patches[throwing ? q + near_ : q];
      const d = Math.floor(word / 65536) / 8;
      if (d > one.reach + round) {
        if (!throwing) break;
        q = -1;
        continue;
      }
      const { stood } = patchOf[(word % 65536) >> 4];
      const [list, from] = [stood.things[kind], stood.from[kind]];
      if (!list || !from) continue;
      const c = word % 16;
      const whole = !tree && d + round < one.reach * 0.98;
      let least = one.reach;
      for (let i = from[c] * STRIDE; i < from[c + 1] * STRIDE && n < most; i += STRIDE) {
        const x = list[i];
        const y = list[i + 1];
        const z = list[i + 2];
        const tall = list[i + 6];
        if (!tall) continue;
        if (tree) least = shapeOf(kind, list[i + 4]);
        if (!whole) {
          const dx = x - eye.x;
          const dy = y - eye.y;
          const dz = z - eye.z;
          const off = dx * dx + dz * dz + (tree ? dy * dy : 0);
          if (off >= least * least) continue;
        }
        const ax = list[i + 3];
        const az = list[i + 5];
        if (sorts && q < near_ && throwsIt(x, y, z, wide * Math.sqrt(ax * ax + az * az), up * tall) !== throwing) continue;
        const ay = tree ? 0 : list[i + 4];
        // Its depth is square to its length: as much as its width, but for the long things, which are always as deep.
        const deep = long ? 1 / (Math.sqrt(ax * ax + az * az) || 1) : 1;
        const o = n * 16;
        if (one.ends) one.ends.array[n] = least;
        (out[o] = ax), (out[o + 1] = ay), (out[o + 2] = az), (out[o + 3] = 0);
        (out[o + 4] = 0), (out[o + 5] = tall), (out[o + 6] = 0), (out[o + 7] = 0);
        (out[o + 8] = -az * deep), (out[o + 9] = 0), (out[o + 10] = ax * deep), (out[o + 11] = 0);
        (out[o + 12] = x), (out[o + 13] = y), (out[o + 14] = z), (out[o + 15] = 1);
        if (y < low) low = y;
        if (y > high) high = y;
        n++;
      }
    }
    if (one.shaded < 0) one.shaded = n;
    mesh.count = n;
    mesh.visible = n > 0;
    if (one.boughs) (one.boughs.count = n), (one.boughs.visible = n > 0);
    if (!n) return;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, n * 16);
    mesh.instanceMatrix.needsUpdate = true;
    if (one.ends) {
      one.ends.clearUpdateRanges();
      one.ends.addUpdateRange(0, n);
      one.ends.needsUpdate = true;
    }
    mesh.boundingSphere!.center.set(eye.x, (low + high) / 2, eye.z);
    mesh.boundingSphere!.radius = one.reach + (high - low) / 2 + 24;
  };
  /** Small things are chosen a few kinds in a frame; the trees all at once, since their cards have to know. */
  let turnOf = near.length;
  const smallAt = new THREE.Vector3();
  const choosing = (eye: ValleyEye, all: boolean): void => {
    const { camera } = eye;
    const half = Math.min(Math.PI, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.max(camera.aspect, 1)) + 0.36);
    const turned = chosen.dx * eye.dx + chosen.dz * eye.dz;
    const moved = Math.hypot(eye.x - chosenAt.x, eye.y - chosenAt.y, eye.z - chosenAt.z);
    if (turnOf >= near.length && (moved > 5 || turned < 0.985 || half > chosen.half + 0.12 || sun.way.dot(airUniforms.uSunWay.value) < SAME_SUN || chosen.made !== made || chosen.shape !== set.shape)) {
      if (chosen.shape !== set.shape) {
        // (The shapes, their paint and the cards have to agree on how far, so it is changed for all of them here.)
        for (const one of near) {
          one.reach = reachOf(one.kind);
          if (one.kind >= TREES.length) one.look.value = one.reach;
        }
        widest = Math.max(...near.map((n) => n.reach));
        woodsUniforms.uWoodsNear.value = set.shape / PHONE.shape;
      }
      Object.assign(chosen, { dx: eye.dx, dz: eye.dz, half, made, shape: set.shape });
      chosenAt.set(eye.x, eye.y, eye.z);
      smallAt.copy(chosenAt);
      gather(eye, half);
      lookAtSun(eye, half);
      for (let k = 0; k < TREES.length; k++) choose(near[k], chosenAt);
      turnOf = TREES.length;
    }
    for (let go = 0; turnOf < near.length && (all || go < 4); go++) choose(near[turnOf++], smallAt);
    // (Something was gone through: it is out of the picture in the same frame as its pieces come into it.)
    if (gaps) {
      gaps = false;
      for (const kind of [FENCE, POST]) choose(near[kind], smallAt);
    }
  };

  const undress = (): void => {
    const without = woodsUniforms.uBare.value > 0.5;
    for (const one of near) {
      if (!LOSES_LEAVES.has(one.kind)) continue;
      const [solid, boughs] = without ? one.bare : one.leafy;
      one.mesh.geometry = solid;
      if (one.boughs) one.boughs.geometry = boughs;
    }
  };
  undress();

  return {
    name: 'woods',
    object,
    update(eye, dt, spare) {
      woodsUniforms.uWoodsTime.value = (woodsUniforms.uWoodsTime.value + dt) % 3600;
      woodsUniforms.uWoodsEye.value.set(eye.x, eye.y, eye.z);
      if (turnLeaves()) undress();
      if (!light) {
        const kept = set.cards;
        furtherNow();
        woodsUniforms.uWoodsFar.value = set.cards;
        if (set.cards > kept) missing = true;
      }
      far.update(eye);
      others.update(eye);
      const all = spare === Infinity;
      const coming = come(eye, all ? (eye.fewSteps ? 0 : Infinity) : performance.now() + spare * 0.6);
      choosing(eye, all);
      return (coming && !eye.fewSteps) || turnOf < near.length;
    },
    mend() {
      for (const { stood } of squares.values())
        for (const kind of [FENCE, POST]) {
          const list = stood.things[kind];
          for (let i = 0; list && i < list.length; i += STRIDE) list[i + 6] = gone.get(placeOf(kind, list, i)) ?? list[i + 6];
        }
      gone.clear();
      gaps = true;
    },
    counts() {
      let [trees, bytes] = [0, far.bytes];
      for (const square of squares.values()) {
        for (let k = 0; k < TREES.length; k++) trees += (square.stood.things[k]?.length ?? 0) / STRIDE;
        for (const list of square.stood.things) bytes += list?.byteLength ?? 0;
        if (square.cards) bytes += (square.cards.geometry as THREE.InstancedBufferGeometry).instanceCount * 28;
      }
      for (const one of near) bytes += one.mesh.instanceMatrix.array.byteLength;
      return { squares: squares.size, made, trees, kB: Math.round(bytes / 1024), stands: far.stands, greens: others.many(), ...Object.fromEntries(near.map((one) => [one.mesh.name, one.mesh.count])) };
    },
  };
}
