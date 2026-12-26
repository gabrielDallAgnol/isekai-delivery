import * as THREE from 'three';
import { toonMaterial } from '../look/toon';
import type { TownBuilder } from '../town/builder';
import { lend } from './dressStreetShapes';
import type { Thing } from '../town/things';
import type { ValleyEye } from './part';
import { BOUGH, BOUGHS, chance, FILLS, LIGHTEST, type BoughName } from './woodsBoughs';
import { BENT, TURNED_AWAY } from './woodsCards';
import { BAMBOO, BROAD, MAPLE, PINE, TREES, WILLOW } from './woodsKinds';
import { LEAVES_LEFT } from './woodsSwap';
import { dress, LOW_SUN, SHADE, SHADED, SHINES, swap, TELLING, WASH } from './woodsLook';

/**
 * WHAT IS GREEN AND IS NO TREE OF THE WOODS: the pine in its tub, the arm of a pine over a garden wall, the great pine of a
 * square, the leaves over an arbour, the bent pine in the sand. All of it is made of the same painted boughs as the woods
 * (woodsBoughs.ts), and has their colours, their light and their seasons, so that nothing in the valley is a flat green plate.
 *
 * Whoever makes such a thing makes the solid part of it as always, trunk and pot and, in each cloud of needles, a dark heart
 * that throws the shadow. The boughs round that he gives here, as a CLUMP: a handful that belong together. All clumps of the
 * whole valley are drawn at once, by one call, nearest first, those in front of the eye only. A clump that belongs to a thing
 * which breaks is gone in the same frame as that thing.
 */

/** Numbers of one bough: its middle and whose colour it has; how wide and high, how it is turned, how light; which way it looks, and its picture. */
const EACH = 12;
/** Those a clump is made of: the boughs are pictures of the woods, each with one of these names. */
const PICTURES = Object.keys(FILLS) as BoughName[];
/** Added to the colour's number of what stands at the doors and in the streets: that comes dot by dot at the rim (dress.ts). */
const AT_RIM = 32;
/** Seen the other way round. */
const OVER = 32;

export interface Clump {
  x: number;
  y: number;
  z: number;
  /** How far it reaches. */
  r: number;
  boughs: number[];
  /** What it belongs to, if that can break. */
  thing: Thing | null;
  /** Whether it is to be seen just now: whoever planted it knows. */
  shown: () => boolean;
}

/** Of which kind the leaves are, and which pictures they are put together from. */
export interface Leafy {
  kind: number;
  names: BoughName[];
  /** How much wider than high a bough is. */
  long: number;
}
export const NEEDLES: Leafy = { kind: PINE, names: ['pine'], long: 1.48 };
/** Twigs of cedar clipped round. */
export const CLIPPED: Leafy = { kind: PINE, names: ['broadA', 'broadB'], long: 1 };
export const LEAVES: Leafy = { kind: BROAD, names: ['broadA', 'broadB'], long: 1.1 };
export const RED_LEAVES: Leafy = { kind: MAPLE, names: ['maple'], long: 1.3 };
export const CANE: Leafy = { kind: BAMBOO, names: ['bamboo'], long: 1.05 };
export const STRANDS: Leafy = { kind: WILLOW, names: ['cherry', 'broadB'], long: 1.05 };

const at3 = new THREE.Vector3();
const way3 = new THREE.Vector3();

/** Gathers the boughs of one clump, in the world's own metres; `at` is where the thing stands. */
export class Sprig {
  readonly boughs: number[] = [];
  private box = new THREE.Box3();
  constructor(
    private at: THREE.Matrix4,
    /** How large the thing stands there, of what it is written as. */
    private size = 1
  ) {}
  /** One bough: its middle, how wide and high, which way its part of the crown looks, how light it is, and how it is turned. */
  bough({ kind }: Leafy, name: BoughName, x: number, y: number, z: number, wide: number, high: number, way: [number, number, number], light: number, turned = 0, over = false): void {
    at3.set(x, y, z).applyMatrix4(this.at);
    way3.set(...way).transformDirection(this.at);
    this.box.expandByPoint(at3);
    this.boughs.push(at3.x, at3.y, at3.z, kind, wide * this.size, high * this.size, turned, light, way3.x, way3.y, way3.z, PICTURES.indexOf(name) + (over ? OVER : 0));
  }
  /**
   * One cloud of a crown: a ring of boughs round its edge, low and dark, and a few on its top, which are light. `crown` is the
   * middle of the whole tree, so that a tree of several clouds has one light side.
   */
  pad(leafy: Leafy, x: number, y: number, z: number, wide: number, high: number, crown: readonly [number, number], seed: number, light = 1, round = 5): void {
    const top = round > 4 ? 3 : 2;
    for (let i = 0; i < round + top; i++) {
      const own = (n: number) => chance(Math.round(x * 13 + z * 29) + i, Math.round(seed * 7 + y * 11), n);
      const above = i >= round;
      const a = ((i + 0.45 * own(1)) / (above ? top : round)) * Math.PI * 2 + seed;
      const r = wide * (above ? 0.28 : 0.68);
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const size = wide * (1.06 + 0.26 * own(3));
      const [px, py, pz] = [x + c * r, y + high * (above ? 0.66 + 0.16 * own(2) : 0.24 * own(2)), z + s * r];
      const out = above ? 0.35 : 0.8;
      // (One in three stands up a little higher than the rest, so that no cloud is an even dome.)
      const tall = Math.max(size * 0.62, high * 1.55) * (own(6) > 0.66 ? 1.14 : 0.98);
      this.bough(leafy, leafy.names[i % leafy.names.length], px, py, pz, size * leafy.long, tall, [c * out + (px - crown[0]) * 0.12, 0.85, s * out + (pz - crown[1]) * 0.12], light * (above ? 1.14 : 0.86) * (0.92 + 0.16 * own(4)), (own(5) - 0.5) * 0.2, own(7) > 0.5);
    }
  }
  clump(thing: Thing | null = null): Clump {
    const { center, radius } = this.box.getBoundingSphere(new THREE.Sphere());
    return { x: center.x, y: center.y, z: center.z, r: radius + 1.5, boughs: this.boughs, thing, shown: () => true };
  }
}

/** One cloud of leaves by itself. */
export function cloud(leafy: Leafy, at: THREE.Matrix4, size: number, x: number, y: number, z: number, wide: number, high: number, seed: number): Clump {
  const sprig = new Sprig(at, size);
  sprig.pad(leafy, x, y, z, wide, high, [x * 0.6, z * 0.6], seed);
  return sprig.clump();
}

/** The dark inside a cloud of leaves: a low dome, of eight sides and few triangles. */
const heart = () => {
  const geo = new THREE.SphereGeometry(1, 8, 4);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.4);
  return geo;
};
/** A thing at the doors or in a street that has leaves: its clouds are given one after the other, and `done` hands it over. */
export class Crown {
  private sprig: Sprig;
  constructor(
    private b: TownBuilder,
    private at: THREE.Matrix4,
    private leafy: Leafy,
    /** The middle of the whole crown, by which one side of it is light. */
    private middle: readonly [number, number] = [0, 0]
  ) {
    this.sprig = new Sprig(at);
  }
  cloud(x: number, y: number, z: number, wide: number, high: number, seed: number, light = 1, round = 5): this {
    this.b.add(lend('heart of leaves', heart).scale(wide * 0.52, high * 0.62, wide * 0.52).translate(x, y, z), this.b.flat(this.leafy === NEEDLES ? 0x2f4427 : 0x3b4c26, 0, 0), this.at);
    this.sprig.pad(this.leafy, x, y, z, wide, high, this.middle, seed, light, round);
    return this;
  }
  /** Boughs of its own, one by one. */
  get boughs(): Sprig {
    return this.sprig;
  }
  done(): void {
    const { greens } = this.b as unknown as { greens?: Clump[] };
    greens?.push(this.sprig.clump(this.b.things.open));
  }
}

/** So many at most are drawn at once, and those further off than this are left out, metres. */
const MOST = 2600;
const SEES = 460;
/** They are chosen anew when the eye has gone so far, metres, or turned so much. */
const STEP = 2.5;
const TURN = 0.996;

const planted = new Set<Clump>();
let changed = true;
/** What stands at the doors comes dot by dot, where dress.ts says. */
const rim = { value: new THREE.Vector2(1e5, 1e6) };

export const greens = {
  /** Let these be seen from now on, as long as `shown` says so. `coming`: dot by dot at the rim of what stands in the streets. */
  plant(clumps: Clump[], shown: () => boolean, coming = false): void {
    for (const clump of clumps) {
      clump.shown = shown;
      if (coming) for (let i = 3; i < clump.boughs.length; i += EACH) clump.boughs[i] = (clump.boughs[i] % AT_RIM) + AT_RIM;
      planted.add(clump);
    }
    changed ||= clumps.length > 0;
  },
  clear(clumps: Clump[]): void {
    for (const clump of clumps) planted.delete(clump);
    changed ||= clumps.length > 0;
  },
  rimAt(from: number, to: number): void {
    rim.value.set(from, to);
  },
  /** What draws them, and `update` for once a frame. `marks` is the picture of the boughs. */
  make(marks: THREE.Texture): { mesh: THREE.Mesh; update(eye: ValleyEye): void; many(): number } {
    const geo = new THREE.InstancedBufferGeometry();
    // (Its four corners are only numbered: where each lies is in the outline of the picture it wears.)
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0], 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const all = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * EACH), EACH).setUsage(THREE.DynamicDrawUsage);
    ['greenAt', 'greenHow', 'greenWay'].forEach((name, k) => geo.setAttribute(name, new THREE.InterleavedBufferAttribute(all, 4, k * 4)));
    // (Never none at all: it is drawn once behind the garage, and what draws nothing is not made ready by that.)
    geo.instanceCount = 1;
    let many = 0;
    const mesh = new THREE.Mesh(geo, greenMaterial(marks));
    mesh.name = 'Greens';
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    // (With the woods' own boughs, after everything solid.)
    mesh.renderOrder = 0.6;
    const was = { x: NaN, y: 0, z: 0, dx: 0, dz: 0 };
    /** Whether each was there when they were last chosen, and what it belonged to stood. */
    const seen = new Map<Clump, boolean>();
    const order: Array<[number, Clump]> = [];
    const isThere = (clump: Clump) => !clump.thing?.broken && clump.shown();
    const update = (eye: ValleyEye): void => {
      let anew = changed || !(Math.hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z) < STEP) || eye.dx * was.dx + eye.dz * was.dz < TURN;
      if (!anew) for (const [clump, there] of seen) if (isThere(clump) !== there) { anew = true; break; }
      if (!anew) return;
      changed = false;
      Object.assign(was, { x: eye.x, y: eye.y, z: eye.z, dx: eye.dx, dz: eye.dz });
      seen.clear();
      order.length = 0;
      const { camera } = eye;
      const half = Math.min(Math.PI, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.max(camera.aspect, 1)) + 0.2);
      for (const clump of planted) {
        const [dx, dz] = [clump.x - eye.x, clump.z - eye.z];
        const d = Math.hypot(dx, dz);
        if (d > SEES) continue;
        const there = isThere(clump);
        seen.set(clump, there);
        if (!there) continue;
        const reach = clump.r + STEP;
        if (d > reach && Math.abs(Math.atan2(dx * eye.dz - dz * eye.dx, dx * eye.dx + dz * eye.dz)) - Math.asin(reach / d) > half) continue;
        order.push([d, clump]);
      }
      order.sort((a, b) => a[0] - b[0]);
      const list = all.array as Float32Array;
      let n = 0;
      for (const [, { boughs }] of order) {
        if (n + boughs.length > list.length) break;
        list.set(boughs, n);
        n += boughs.length;
      }
      many = n / EACH;
      geo.instanceCount = Math.max(1, many);
      mesh.visible = n > 0;
      all.clearUpdateRanges();
      all.addUpdateRange(0, n);
      all.needsUpdate = true;
    };
    changed = true;
    return { mesh, update, many: () => many };
  },
};

function greenMaterial(marks: THREE.Texture): THREE.Material {
  const mat = toonMaterial({ map: marks, alphaTest: 0.5, side: THREE.DoubleSide, rimStrength: 0, through: 0.3, bare: true });
  const places = PICTURES.map((name) => {
    const { x, y, wide, high } = BOUGH[name];
    return new THREE.Vector4(x / BOUGHS, y / BOUGHS, wide / BOUGHS, high / BOUGHS);
  });
  const fills = PICTURES.flatMap((name) => {
    const { wide, high } = BOUGH[name];
    const f = FILLS[name]!;
    return [0, 4].map((k) => new THREE.Vector4(f[k] / wide, f[k + 1] / high, f[k + 2] / wide, f[k + 3] / high));
  });
  dress(mat, 'greens', { uPlaces: { value: places }, uFills: { value: fills }, uRim: rim }, (shader) => {
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <common>',
      `#include <common>
      attribute vec4 greenAt, greenHow, greenWay;
      uniform vec4 uPlaces[${PICTURES.length}];
      uniform vec4 uFills[${PICTURES.length * 2}];
      uniform vec2 uRim;
      uniform float uLeafSize[${TREES.length + 1}];
      varying vec3 vTint;
      varying float vLight, vShade, vLeft;
      ${TELLING}`
    );
    shader.vertexShader = swap(shader.vertexShader, '#include <clipping_planes_pars_vertex>', `#include <clipping_planes_pars_vertex>\n${SHADE}`);
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <uv_vertex>',
      `#include <uv_vertex>
      float greenOver = step(${OVER}.0, greenWay.w);
      int greenName = int(greenWay.w - ${OVER}.0 * greenOver + 0.5);
      int greenCorner = int(position.x + 0.5);
      vec4 greenTwo = uFills[greenName * 2 + greenCorner / 2];
      vec2 greenOn = greenCorner == 0 || greenCorner == 2 ? greenTwo.xy : greenTwo.zw;
      vMapUv = uPlaces[greenName].xy + greenOn * uPlaces[greenName].zw;
      float greenRim = step(${AT_RIM}.0, greenAt.w);
      int greenKind = int(greenAt.w - ${AT_RIM}.0 * greenRim + 0.5);
      // (As in the woods: a crown draws in before its leaves are gone, and what is left of it hangs there brown.)
      vec2 corner = (greenOn - 0.5) * greenHow.xy * mix(1.0, uLeafSize[greenKind], 0.6);
      corner.x *= 1.0 - 2.0 * greenOver;
      corner = vec2(corner.x * cos(greenHow.z) - corner.y * sin(greenHow.z), corner.x * sin(greenHow.z) + corner.y * cos(greenHow.z));
      vLight = greenHow.w * mix(0.7, 1.18, greenOn.y);`
    );
    shader.vertexShader = swap(shader.vertexShader, '#include <beginnormal_vertex>', 'vec3 objectNormal = greenWay.xyz;');
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <normal_vertex>',
      `#include <normal_vertex>
      vNormal = normalize(normalMatrix * greenWay.xyz);
      float away = smoothstep(${(TURNED_AWAY - 0.1).toFixed(2)}, ${(TURNED_AWAY + 0.1).toFixed(2)}, dot(vNormal, normalize(-(viewMatrix * vec4(greenAt.xyz, 1.0)).xyz)));
      vNormal = normalize(vNormal * ${BENT.leaf[0].toFixed(1)} + vec3(normalize(corner + vec2(1e-4)) * ${BENT.leaf[1]}, ${BENT.leaf[2]}));`
    );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <begin_vertex>',
      `vec3 transformed = greenAt.xyz;
      vTint = woodsLeaf(greenKind, greenAt.xz);
      vShade = mix(1.0, woodsShade(greenAt.xyz + greenWay.xyz * 0.4 * greenHow.y + uSunWay * 0.9), 0.55);
      vec2 bough = corner * away;
      float stir = 0.05 * sin(uWoodsTime * 1.9 + dot(greenAt.xyz, vec3(2.1, 1.3, 1.7)));
      bough += stir * vec2(bough.y, -bough.x);`
    );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <project_vertex>',
      `#include <project_vertex>
      {
        vLeft = mix(1.0, 1.0 - smoothstep(uRim.x, uRim.y, length(mvPosition.xyz)), greenRim);
        if (vLeft <= 0.0) bough = vec2(0.0);
        vec2 boughUp = normalize(viewMatrix[1].xy + vec2(0.0, 1e-3));
        mvPosition.xy += vec2(boughUp.y, -boughUp.x) * bough.x + boughUp * bough.y;
        gl_Position = projectionMatrix * mvPosition;
      }`
    );
    shader.fragmentShader = swap(shader.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vTint;\nvarying float vLight, vShade, vLeft;');
    shader.fragmentShader = swap(shader.fragmentShader, '#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${WASH}`);
    shader.fragmentShader = swap(
      shader.fragmentShader,
      '#include <map_fragment>',
      `vec4 card = texture2D(map, vMapUv);
      ${LEAVES_LEFT('vLeft', 'g')}
      diffuseColor.a = card.a;
      float woodsLight = card.r * ${LIGHTEST.toFixed(2)} * vLight;
      diffuseColor.rgb = vTint * woodsLight * woodsWash(woodsLight);
      float woodsThin = card.b;`
    );
    shader.fragmentShader = swap(
      shader.fragmentShader,
      '#include <normal_fragment_begin>',
      `vec3 normal = normalize(normalize(vNormal) + (card.g - 0.5) * vec3(0.7, 0.9, 0.0));
      vec3 nonPerturbedNormal = normal;
      diffuseColor.rgb = woodsSnow(diffuseColor.rgb, dot(normal, viewMatrix[1].xyz), woodsLight);`
    );
    shader.fragmentShader = swap(shader.fragmentShader, '#include <lights_fragment_begin>', SHADED).replace(LOW_SUN, 'float evLit = vShade;');
    shader.fragmentShader = swap(shader.fragmentShader, '#include <opaque_fragment>', SHINES.replace('woodsThin *', 'vShade * woodsThin *'));
  });
  return mat;
}

