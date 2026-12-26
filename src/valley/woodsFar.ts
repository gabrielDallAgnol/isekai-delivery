import * as THREE from 'three';
import { ROWS, STAND } from './woodsCards';
import { Hidden } from './housesHidden';
import type { ValleyEye } from './part';
import type { ValleyLand } from './valleyLand';
import { BAMBOO, BROAD, CEDAR, chance, CHERRY, MAPLE, PINE } from './woodsKinds';
import { throwsShade } from './woodsSwap';
import { BELT, type WoodsPlan } from './woodsPlan';
import type { Steps } from './woodsSteps';

/**
 * The woods from afar: stands of trees, one picture each, about one for every 25 m of wood. They are there for the
 * whole valley from the start and are never built again. Where single trees stand along a road (woodsPlan.ts), a stand
 * goes dot by dot as the eye comes near, and the single trees take its place (woodsSwap.ts).
 *
 * (A roof of leaves laid over the land under them was tried, and taken out again: the ground under a wood is painted
 * dark by whoever draws the ground, and the stands alone look more like a wood than anything smooth does.)
 */
const STEP = 25;
/** A large square of it, one thing to draw: so many steps a side. */
const MANY = 30;
/** And of a part of that square, for asking whether a hill hides it. */
const PART = 5;
/** Which picture a stand of each kind is, after the eight of single trees. */
const PICTURE: Record<number, number> = { [CEDAR]: 8, [PINE]: 10, [BROAD]: 11, [MAPLE]: 12, [CHERRY]: 13, [BAMBOO]: 14 };
/** How high a wood of each kind stands, metres. */
const HIGH: Record<number, number> = { [CEDAR]: 18.5, [PINE]: 11.5, [BROAD]: 11, [MAPLE]: 8, [CHERRY]: 7.4, [BAMBOO]: 12.5 };

/**
 * One card: rows of two corners, of which each says only which side it is on and which row it is. Where that lies is in its
 * picture's outline (woodsCards.ts). A tree has all four rows of it. A stand, which fills its picture from side to side, has
 * the lowest and the highest, and a box for an outline.
 */
export const [TREE_ROWS, STAND_ROWS] = [Array.from({ length: ROWS }, (_, k) => k), [0, ROWS - 1]];
export function cardShape(rows: readonly number[]): THREE.BufferGeometry {
  const card = new THREE.BufferGeometry();
  card.setAttribute('position', new THREE.Float32BufferAttribute(rows.flatMap((k) => [-1, k, 0, 1, k, 0]), 3));
  card.setAttribute('normal', new THREE.Float32BufferAttribute(rows.flatMap(() => [0, 0, 1, 0, 0, 1]), 3));
  card.setAttribute('uv', new THREE.Float32BufferAttribute(rows.flatMap((k) => [0, k / (ROWS - 1), 1, k / (ROWS - 1)]), 2));
  card.setIndex(rows.slice(1).map((_, i) => i + 1).flatMap((k) => [k * 2 - 2, k * 2 - 1, k * 2, k * 2, k * 2 - 1, k * 2 + 1]));
  return card;
}
/** So many cards drawn at once, all of the one shape. */
export function manyCards(card: THREE.BufferGeometry, at: Float32Array, how: Float32Array): THREE.InstancedBufferGeometry {
  const geo = new THREE.InstancedBufferGeometry();
  for (const name of ['position', 'normal', 'uv']) geo.setAttribute(name, card.getAttribute(name));
  geo.setIndex(card.index);
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
  geo.setAttribute('how', new THREE.InstancedBufferAttribute(how, 3));
  geo.instanceCount = at.length / 4;
  return geo;
}

/** The stands of one large square: where each is and how large, which picture it wears, and the highest of each part of the square. */
export interface StandsSent {
  at: Float32Array;
  how: Float32Array;
  tops: number[];
  /** The ball round all of them: its middle, and how far it reaches. */
  round: [number, number, number, number];
}
export function* standsOf(plan: WoodsPlan): Steps<StandsSent[]> {
  const { land } = plan;
  const side = Math.round((land.x1 - land.x0) / STEP);
  const all: StandsSent[] = [];
  for (let bz = 0; bz < side; bz += MANY)
    for (let bx = 0; bx < side; bx += MANY) {
      const [at, how]: number[][] = [[], []];
      const box = new THREE.Box3();
      const corner = new THREE.Vector3();
      /** The highest stand of every fifth of it: a wood lies over hills, and one flat lid over all of it would never be hidden. */
      const tallest = new Map<number, number[]>();
      const line = (j: number) => {
        for (let i = bx; i < Math.min(side, bx + MANY); i++) {
          const [mx, mz] = [land.x0 + (i + 0.5) * STEP, land.z0 + (j + 0.5) * STEP];
          // One stand in each square, somewhere in it, and two where it is steep, since a slope shows more of its
          // ground; at the edge of a wood not in every square, and smaller.
          const steep = land.slope(mx, mz, 12);
          for (let n = 0; n < (steep > 0.42 ? 2 : 1); n++) {
            const own = (k: number) => chance(i, j, k + n * 10);
            const x = mx + (own(63) - 0.5) * STEP * 0.8;
            const z = mz + (own(64) - 0.5) * STEP * 0.8;
            const y = land.height(x, z);
            const wood = plan.wood(x, z, y);
            if (own(62) > (wood - 0.18) / 0.3) continue;
            const kind = plan.kindOf(x, z, y, own(65));
            if (!(kind in PICTURE)) continue;
            const room = plan.fromRoad(x, z) - 2.5;
            const size = (HIGH[kind] / STAND.high) * plan.sizeOf(kind, x, z, y, 0.3 + 0.5 * own(66)) * (0.75 + 0.25 * Math.min(1, wood / 0.6));
            // (Never over a road: whichever way it turns, it keeps to its own side.)
            const wide = Math.min(1, (2 * room) / (STAND.wide * size));
            if (wide < 0.3 || plan.wet(x, z, y) || !plan.open(x, z, y, STAND.high * size, 8)) continue;
            at.push(x, y - 0.7, z, size);
            how.push(PICTURE[kind] + (kind === CEDAR && own(67) > 0.5 ? 1 : 0), room < BELT - 6 ? 1 : 0, wide * 0.94);
            const r = STAND.wide * size * 0.5;
            const part = Math.floor((j - bz) / PART) * MANY + Math.floor((i - bx) / PART);
            const top = y + STAND.high * size;
            if (top > (tallest.get(part)?.[1] ?? -Infinity)) tallest.set(part, [x, top, z]);
            box.expandByPoint(corner.set(x - r, y - 1, z - r)).expandByPoint(corner.set(x + r, y + STAND.high * size, z + r));
          }
        }
      };
      for (let j = bz; j < Math.min(side, bz + MANY); j++) {
        line(j);
        yield;
      }
      if (!at.length) continue;
      const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
      all.push({ at: new Float32Array(at), how: new Float32Array(how), tops: [...tallest.values()].flat(), round: [center.x, center.y, center.z, radius] });
    }
  return all;
}

export function* makeFar(land: ValleyLand, all: StandsSent[], look: THREE.Material, shade: THREE.Material): Steps<{ group: THREE.Group; stands: number; bytes: number; update(eye: ValleyEye): void }> {
  const card = cardShape(STAND_ROWS);
  const group = new THREE.Group();
  group.name = 'Far woods';
  // (A square behind a hill is not drawn.)
  const hidden = new Hidden(land);
  const counts = { group, stands: 0, bytes: 0, update: (eye: ValleyEye) => hidden.update(eye) };
  for (const { at, how, tops, round: [x, y, z, r] } of all) {
    const geo = manyCards(card, at, how);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
    const mesh = new THREE.Mesh(geo, look);
    mesh.renderOrder = 2;
    mesh.matrixAutoUpdate = false;
    throwsShade(mesh, shade);
    group.add(mesh);
    hidden.watch(tops, (is) => (mesh.visible = !is));
    counts.stands += at.length / 4;
    counts.bytes += at.length * 4 + how.length * 4;
    yield;
  }
  return counts;
}
