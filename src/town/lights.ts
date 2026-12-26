import * as THREE from 'three';
import { airUniforms } from '../look/air';
import { NOISE_PARS } from '../look/sky';
import type { Footprint } from './builder';
import type { Thing } from './things';

/**
 * The town's own light, on the ground: under every paper lantern and before every paper screen with a lamp behind it,
 * a soft warm pool; and when the ground is wet, a long smear of the same light lying on it toward the eye.
 *
 * None of it is a lamp. A hundred lights cannot be afforded on a phone, so the lanterns and screens are bright by
 * their own materials (toon.ts, `uLamp`), the glow round them is the grade's (grade.ts), and what they throw on the
 * ground is painted there: flat patches that add their colour to what is under them, all the pools joined into one
 * mesh and all the smears into another. Two things to draw, whatever the size of the town.
 *
 * A pool has a hard-edged brighter middle inside a soft fall-off, as light is laid on in a cel: it should read as
 * painted, not as a spotlight's blur. A smear is worked out where it is drawn: it lies from under its light toward
 * whoever looks, where the light's image would be in a wet floor, drawn out along the line of sight and broken into
 * strokes.
 *
 * A lantern that is knocked down (breaking.ts) takes its light with it.
 */

/** A lit lamp as the builder remembers it (builder.ts, `lamps`; props.ts, `lit`). */
export interface Lamp {
  x: number;
  y: number;
  z: number;
  /** How tall its lit paper is, metres. */
  size: number;
  /** The thing it is part of, if it can break. */
  thing: Thing | null;
}

export interface TownLights {
  /** The pools, and the smears on wet ground: both go in the scene at its origin. */
  pools: THREE.Mesh;
  smears: THREE.Mesh;
  /** How many lights there are. */
  count: number;
  /**
   * Once a frame. `strength` is how far the pools show (nothing by day, a little at dusk, all of it at night) and
   * `wet` how far the smears do.
   */
  update(dt: number, strength: number, wet: number): void;
}

interface Spot {
  /** Under the light, on the ground. */
  x: number;
  z: number;
  /** The way its light goes out (one unit long), or nothing if it goes all ways. */
  out: { x: number; z: number } | null;
  /** A round pool this far across, or a fan before a screen: half its width, and how far out it reaches. */
  round: boolean;
  half: number;
  reach: number;
  /** How bright, and from how high to how high the light itself is. */
  bright: number;
  low: number;
  high: number;
  thing: Thing | null;
}

const LANTERN = new THREE.Color(1.0, 0.5, 0.17);
const SCREEN = new THREE.Color(1.0, 0.6, 0.24);

/**
 * What the paper of a lit lantern is multiplied by in the valley (valley/dressKit.ts). Red stops at its most whatever is
 * asked of it, and every bit more of green only turns the paper from orange to lemon: so there is little green in it.
 */
export const LIT_PAPER = 'vec3(1.4, 0.19, 0.03)';

/** How a pool is painted, across (-1 to 1) and out: round under a lantern (drawn out by `vLong` under a rope of them), a fan before a screen. */
const POOL_LIGHT = /* glsl */ `
  uniform vec3 uLantern, uScreen;
  #ifdef ROPES
    varying float vLong;
  #else
    const float vLong = 0.0;
  #endif
  varying vec2 vAt;
  varying vec2 vLight;
  void main() {
    float a;
    if (vLight.y < 0.5) {
      // Under a lantern: round, a brighter middle with an edge to it, and the rest falling away.
      float far = length(vec2(max(abs(vAt.x) - vLong, 0.0), vAt.y));
      #ifdef ROPES
        // (Under a rope of them, which hangs across a street and is seen along it, that edge would be a bar from house to house.)
        a = mix(0.7 * pow(max(1.0 - far, 0.0), 1.5) + 0.3 * (1.0 - smoothstep(0.28, 0.46, far)), 0.62 * pow(max(1.0 - far, 0.0), 1.8), smoothstep(0.2, 1.0, vLong));
      #else
        a = 0.7 * pow(max(1.0 - far, 0.0), 1.5) + 0.3 * (1.0 - smoothstep(0.3, 0.38, far));
      #endif
    } else {
      // Before a screen: a fan that widens as it goes out, brightest at the wall's foot.
      float side = abs(vAt.x);
      float fan = 1.0 - smoothstep(0.52, 0.98, side);
      a = fan * (0.72 * pow(max(1.0 - vAt.y, 0.0), 1.4) + 0.28 * (1.0 - smoothstep(0.36, 0.44, max(vAt.y, side * 0.62))));
      // (Less right at the wall's foot, where the sill is in the way.)
      a *= 0.45 + 0.55 * smoothstep(0.0, 0.16, vAt.y);
    }
    gl_FragColor = vec4(mix(uLantern, uScreen, vLight.y) * a * vLight.x, 1.0);
  }`;

export function makeTownLights(asks: { lamps: Lamp[]; footprints: Footprint[]; ground: (x: number, z: number) => number; land: (x: number, z: number) => number }): TownLights {
  const { ground, land } = asks;
  const spots: Spot[] = [];

  // ---- Lanterns. One that hangs at a house front throws its light out into the street, not back through the wall.
  for (const lamp of asks.lamps) {
    let out: Spot['out'] = null;
    for (const f of asks.footprints) {
      const [dx, dz] = [lamp.x - f.x, lamp.z - f.z];
      if (Math.abs(dx) + Math.abs(dz) > f.halfW + f.halfD + 3) continue;
      const [cos, sin] = [Math.cos(f.angle), Math.sin(f.angle)];
      if (Math.abs(dx * cos - dz * sin) < f.halfW + 0.7 && Math.abs(dx * sin + dz * cos) < f.halfD + 1.1) {
        out = { x: sin, z: cos };
        break;
      }
    }
    // (A big lantern at a gate lights more ground than a small one by a door.)
    const big = Math.min(1.6, Math.max(0.7, lamp.size / 0.44));
    const [x, z] = out ? [lamp.x + out.x * 0.7, lamp.z + out.z * 0.7] : [lamp.x, lamp.z];
    const up = Math.max(0.3, lamp.y - ground(lamp.x, lamp.z));
    spots.push({ x, z, out, round: true, half: 3.3 * big, reach: 0, bright: 0.8 * big, low: up - lamp.size * 0.4, high: up + lamp.size * 0.4, thing: lamp.thing });
  }

  // ---- Paper screens along the house fronts. The same sum as the wall's own shader does (toon.ts) says how bright each room is.
  for (const f of asks.footprints) {
    if (!f.front) continue;
    const out = { x: Math.sin(f.angle), z: Math.cos(f.angle) };
    const across = { x: Math.cos(f.angle), z: -Math.sin(f.angle) };
    const cx = f.x - out.x * f.front.forward + out.x * (f.front.d / 2);
    const cz = f.z - out.z * f.front.forward + out.z * (f.front.d / 2);
    for (const bay of f.front.bays) {
      if (bay.kind !== 'shoji') continue;
      const [x, z] = [cx + across.x * bay.x, cz + across.z * bay.x];
      const room = 0.55 + 0.45 * Math.sin(x * 0.23 + 1) * Math.cos(z * 0.19);
      spots.push({ x, z, out, round: false, half: bay.width / 2 + 1.0, reach: 6.2, bright: 0.5 + 0.5 * room, low: 0.35, high: 1.9, thing: null });
    }
  }

  // ---- The pools: each a small sheet of squares laid on whatever ground is there, the walkway's step included.
  const position: number[] = [];
  const uv: number[] = [];
  const light: number[] = [];
  const index: number[] = [];
  /** Which corners are whose, to put a light out. */
  const spans: Array<{ from: number; count: number }> = [];
  const lift = (x: number, z: number) => Math.max(ground(x, z), ground(x + 0.4, z), ground(x - 0.4, z), ground(x, z + 0.4), ground(x, z - 0.4)) + 0.035;
  spots.forEach((spot, k) => {
    const from = position.length / 3;
    const [nu, nv] = spot.round ? [5, 5] : [4, 5];
    const out = spot.out ?? { x: 0, z: 1 };
    const across = { x: out.z, z: -out.x };
    const phase = (Math.sin(k * 12.9898) * 43758.5453) % 1;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = (i / nu) * 2 - 1;
        const v = spot.round ? (j / nv) * 2 - 1 : j / nv;
        // (A screen's light begins a little inside the wall, so that it is whole where the wall stands on it.)
        const far = spot.round ? v * spot.half : -0.15 + v * spot.reach;
        const x = spot.x + across.x * u * spot.half * (spot.round ? 1 : 1 + 0.35 * v) + out.x * far;
        const z = spot.z + across.z * u * spot.half * (spot.round ? 1 : 1 + 0.35 * v) + out.z * far;
        position.push(x, lift(x, z), z);
        uv.push(u, v);
        light.push(spot.bright, Math.abs(phase), spot.round ? 0 : 1);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = from + j * (nu + 1) + i;
        index.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
      }
    }
    spans.push({ from, count: (nu + 1) * (nv + 1) });
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setAttribute('light', new THREE.Float32BufferAttribute(light, 3));
  const lit = new THREE.BufferAttribute(new Float32Array(position.length / 3).fill(1), 1).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('lit', lit);
  shape.setIndex(index);
  const uniforms = { uPools: { value: 0 }, uLightTime: { value: 0 }, uLantern: { value: LANTERN }, uScreen: { value: SCREEN } };
  const pools = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      name: 'Light_Pools',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec3 light;
        attribute float lit;
        uniform float uPools, uLightTime;
        varying vec2 vAt;
        varying vec2 vLight;
        void main() {
          vAt = uv;
          vec4 seen = viewMatrix * vec4(position, 1.0);
          // A flame is never quite still; and far off the light is lost in the air.
          float flame = 0.93 + 0.07 * sin(uLightTime * (5.0 + 4.0 * light.y) + light.y * 50.0) * sin(uLightTime * 2.3 + light.y * 21.0);
          vLight = vec2(light.x * lit * uPools * mix(flame, 1.0, light.z) * (1.0 - smoothstep(170.0, 400.0, -seen.z)), light.z);
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: POOL_LIGHT,
    })
  );
  pools.name = 'Light_Pools';
  pools.frustumCulled = false;
  pools.renderOrder = 1;
  pools.visible = false;

  // ---- The smears on wet ground: one long shape to a light, put where it belongs by the shader.
  const flat = (x: number, z: number) => [0, 6, 12].every((r) => [0, 1, 2, 3].every((q) => Math.abs(land(x + Math.cos(q * 1.57) * r, z + Math.sin(q * 1.57) * r)) < 0.06));
  const wetSpots = spots.filter((spot) => flat(spot.x, spot.z));
  const base = new Float32Array(wetSpots.length * 4 * 3);
  const corner = new Float32Array(wetSpots.length * 4 * 2);
  const beam = new Float32Array(wetSpots.length * 4 * 4);
  const way = new Float32Array(wetSpots.length * 4 * 3);
  const shown = new THREE.BufferAttribute(new Float32Array(wetSpots.length * 4).fill(1), 1).setUsage(THREE.DynamicDrawUsage);
  const smearIndex: number[] = [];
  wetSpots.forEach((spot, k) => {
    // (From under the light itself, which hangs a little nearer the wall than the middle of its pool.)
    const [x, z] = spot.out && spot.round ? [spot.x - spot.out.x * 0.7, spot.z - spot.out.z * 0.7] : [spot.x, spot.z];
    for (let c = 0; c < 4; c++) {
      base.set([x, ground(x, z), z], (k * 4 + c) * 3);
      corner.set([c % 2 ? 1 : -1, c < 2 ? 0 : 1], (k * 4 + c) * 2);
      beam.set([spot.low, spot.high, spot.round ? 0.42 : spot.half - 0.55, spot.bright * (spot.round ? 1 : 0.8)], (k * 4 + c) * 4);
      way.set([spot.out?.x ?? 0, spot.out?.z ?? 0, spot.round ? 0 : 1], (k * 4 + c) * 3);
    }
    smearIndex.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4 + 1, k * 4 + 2, k * 4 + 3);
  });
  const smearShape = new THREE.BufferGeometry();
  smearShape.setAttribute('position', new THREE.BufferAttribute(base, 3));
  smearShape.setAttribute('corner', new THREE.BufferAttribute(corner, 2));
  smearShape.setAttribute('beam', new THREE.BufferAttribute(beam, 4));
  smearShape.setAttribute('way', new THREE.BufferAttribute(way, 3));
  smearShape.setAttribute('lit', shown);
  smearShape.setIndex(smearIndex);
  const smearUniforms = { uSmears: { value: 0 }, uLantern: { value: LANTERN }, uScreen: { value: SCREEN } };
  const smears = new THREE.Mesh(
    smearShape,
    new THREE.ShaderMaterial({
      name: 'Light_Smears',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: smearUniforms,
      vertexShader: /* glsl */ `
        attribute vec2 corner;
        attribute vec4 beam;
        attribute vec3 way;
        attribute float lit;
        uniform float uSmears;
        varying vec2 vAt;
        varying vec3 vOn;
        varying vec2 vLight;
        void main() {
          vec2 toEye = cameraPosition.xz - position.xz;
          float far = max(length(toEye), 0.001);
          vec2 toward = toEye / far;
          float high = max(cameraPosition.y - position.y, 0.6);
          // A light's image in a wet floor lies between the light and the eye: the lower the light, the nearer to
          // under it. Rough ground draws the image out along the line of sight, more toward the eye than away.
          float from = far * beam.x / (beam.x + high);
          float to = far * beam.y / (beam.y + high);
          float span = min(to - from, 6.0);
          from = max(from - 0.3 * span - 0.25, 0.0);
          to = min(from + 2.0 * span + 1.2, far - 2.2);
          float along = mix(from, to, corner.y);
          vec2 p = position.xz + toward * along + vec2(-toward.y, toward.x) * corner.x * beam.z * (1.0 + 0.05 * along);
          // (A hand above the walkway's stones, so that it lies on them as well as on the road.)
          vOn = vec3(p.x, position.y + 0.14, p.y);
          vAt = corner;
          // Not from behind the house it hangs on, not from right over it, and not from far off.
          float faces = length(way.xy) > 0.5 ? smoothstep(-0.06, 0.22, dot(toward, way.xy)) : 1.0;
          vLight = vec2(beam.w * lit * uSmears * faces * smoothstep(4.0, 10.0, far) * (1.0 - smoothstep(50.0, 120.0, far)) * step(from + 0.5, to), way.z);
          gl_Position = projectionMatrix * viewMatrix * vec4(vOn, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uLantern, uScreen;
        varying vec2 vAt;
        varying vec3 vOn;
        varying vec2 vLight;
        ${NOISE_PARS}
        void main() {
          // Its edge wanders as the wet does, and it is laid on in short strokes across the way it runs.
          float wander = (skyNoise(vOn.xz * 1.6) - 0.5) * 0.5;
          float side = 1.0 - smoothstep(0.3, 0.95, abs(vAt.x + wander));
          float along = smoothstep(0.0, 0.14, vAt.y) * (1.0 - smoothstep(0.38, 1.0, vAt.y));
          float wet = smoothstep(0.36, 0.6, 0.6 * skyNoise(vOn.xz * 0.7 + 3.0) + 0.4 * skyNoise(vOn.xz * 2.7));
          float strokes = 0.45 + 0.55 * step(0.42, fract(vAt.y * 11.0 + 2.0 * skyNoise(vOn.xz * 1.1)));
          float a = 0.6 * side * along * mix(0.14, 1.0, wet) * strokes;
          gl_FragColor = vec4(mix(uLantern, uScreen, vLight.y) * a * vLight.x, 1.0);
        }`,
    })
  );
  smears.name = 'Light_Smears';
  smears.frustumCulled = false;
  smears.renderOrder = 1;
  smears.visible = false;

  // ---- A light whose lantern has been knocked down goes out, and comes back if the lantern is mended.
  const breakable = spots.map((spot, k) => ({ spot, k, wet: wetSpots.indexOf(spot), was: false })).filter((each) => each.spot.thing);
  let looked = 0;
  const lookAtLanterns = () => {
    let changed = false;
    for (const each of breakable) {
      const broken = each.spot.thing!.broken;
      if (broken === each.was) continue;
      each.was = broken;
      changed = true;
      const { from, count } = spans[each.k];
      for (let i = 0; i < count; i++) lit.setX(from + i, broken ? 0 : 1);
      if (each.wet >= 0) for (let c = 0; c < 4; c++) shown.setX(each.wet * 4 + c, broken ? 0 : 1);
    }
    if (changed) lit.needsUpdate = shown.needsUpdate = true;
  };

  return {
    pools,
    smears,
    count: spots.length,
    update(dt, strength, wet) {
      uniforms.uPools.value = strength;
      uniforms.uLightTime.value += dt;
      smearUniforms.uSmears.value = strength * wet;
      pools.visible = spots.length > 0 && strength > 0.002;
      smears.visible = wetSpots.length > 0 && strength * wet > 0.002;
      if (!pools.visible) return;
      // (A few times a second is soon enough to notice a lantern gone.)
      if ((looked += dt) > 0.2) {
        looked = 0;
        lookAtLanterns();
      }
    },
  };
}

/** A pool of light by itself, for a place whose lamps come and go (valley/dress.ts). */
export interface Pool {
  /** Under the light, on the ground. */
  x: number;
  z: number;
  /** The way its light goes out, one unit long, or nothing if it goes all ways. */
  out: { x: number; z: number } | null;
  /** Half its width; and how far out a fan before a screen reaches (0: a pool under a lantern or a rope of them). */
  half: number;
  reach: number;
  /** Half its depth, for a pool under a rope: it is round at both ends and as long as `half` says. Left out, a pool is round. */
  deep?: number;
  bright: number;
  /** The ground's height at its four corners: near and far on the one side, near and far on the other. */
  heights: [number, number, number, number];
  thing: Thing | null;
}

/** The pool a lantern throws. One that hangs at a wall throws it out into the street: `out` is the way that wall looks. */
export function poolOf(lamp: Lamp, out: Pool['out'], ground: (x: number, z: number) => number): Pool {
  const big = Math.min(1.6, Math.max(0.7, lamp.size / 0.44));
  return laidOn({ x: lamp.x + (out?.x ?? 0) * 0.7, z: lamp.z + (out?.z ?? 0) * 0.7, out, half: 3.3 * big, reach: 0, bright: 0.8 * big, thing: lamp.thing }, ground);
}

/** How near to each other lanterns hang whose light is one pool, as a share of how far the light of one reaches. */
const ONE_ROPE = 1.1;
/** How far one may hang out of line with the others, metres. */
const IN_LINE = 1;

/**
 * The pools of lanterns that were hung together. Those in a line and close to each other have ONE pool between them, as
 * long as their rope and no brighter than one lantern's: laid one on the other their rounds added up to a flat yellow
 * band, and filled the room there is for pools. `out` says of a lantern which way the wall it hangs at looks.
 */
export function poolsOf(lamps: readonly Lamp[], out: (lamp: Lamp) => Pool['out'], ground: (x: number, z: number) => number): Pool[] {
  const all: Pool[] = [];
  for (let from = 0, to = 0; from < lamps.length; from = to) {
    const first = lamps[from];
    const one = poolOf(first, out(first), ground);
    // The line is the one through the first two; whoever comes next hangs on it, or a new one begins.
    let [ux, uz, long] = [0, 0, 0];
    for (to = from + 1; to < lamps.length; to++) {
      const next = lamps[to];
      const last = lamps[to - 1];
      const gap = Math.hypot(next.x - last.x, next.z - last.z);
      if (next.thing !== first.thing || gap > one.half * ONE_ROPE) break;
      const [dx, dz] = [next.x - first.x, next.z - first.z];
      const far = Math.hypot(dx, dz);
      if (!long && far > 0.3) [ux, uz] = [dx / far, dz / far];
      if (Math.abs(dx * uz - dz * ux) > IN_LINE || dx * ux + dz * uz < long) break;
      long = dx * ux + dz * uz;
    }
    if (long < 0.3) all.push(one);
    else all.push(laidOn({ ...one, x: one.x + (ux * long) / 2, z: one.z + (uz * long) / 2, out: { x: -uz, z: ux }, half: one.half + long / 2, deep: one.half * 1.7 }, ground));
  }
  return all;
}

/** Lay a pool on the ground: its corners take the ground's height, and all of it is lifted by as much as the ground stands up between them. */
export function laidOn(pool: Omit<Pool, 'heights'>, ground: (x: number, z: number) => number): Pool {
  const out = pool.out ?? { x: 0, z: 1 };
  const deep = pool.deep ?? pool.half;
  const [from, to] = pool.reach ? [-0.15, pool.reach] : [-deep, deep];
  const at = (side: number, far: number) => ground(pool.x + out.z * side * pool.half + out.x * far, pool.z - out.x * side * pool.half + out.z * far);
  const corners = [at(-1, from), at(-1, to), at(1, from), at(1, to)];
  let lift = 0;
  for (const [u, v] of [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.25], [0.5, 0.75]]) {
    const flat = (corners[0] * (1 - v) + corners[1] * v) * (1 - u) + (corners[2] * (1 - v) + corners[3] * v) * u;
    lift = Math.max(lift, at(u * 2 - 1, from + (to - from) * v) - flat);
  }
  return { ...pool, heights: corners.map((y) => y + lift + 0.04) as Pool['heights'] };
}

export interface LoosePools {
  mesh: THREE.Mesh;
  /** These are the pools there are now. */
  set(pools: Pool[]): void;
  /** Once a frame: how strong they are, where the eye is, and the way it looks along the ground, one long. */
  update(dt: number, strength: number, eye: { x: number; z: number; dx: number; dz: number }): void;
  /** How many are laid down, and how far off the last of them is lit. */
  counts(): { laid: number; seen: number };
}

/** The pools to lay down are chosen again when the eye has gone this far, metres, or turned this much (the cosine of 6 degrees). */
const CHOSEN_FOR = 2;
const CHOSEN_TURN = 0.9945;
/** When there is room for pools further off again, their light comes this fast, metres a second. */
const REACHES_OUT = 25;

/**
 * Room for so many pools at once, all of them one thing to draw: one small sheet of squares, laid down once for each.
 * `seen` is how far off they are lit, at most. What is wholly behind the eye is left out, and of the rest the nearest are
 * taken. If there are more than there is room for, the light of all of them ends where the first that was left out begins:
 * so whatever is taken in as the car comes nearer is still dark when it is, and nothing is seen to be switched on.
 */
export function makeLoosePools(most: number, seen: number): LoosePools {
  const sheet = new THREE.PlaneGeometry(1, 1, 3, 4);
  const shape = new THREE.InstancedBufferGeometry();
  shape.index = sheet.index;
  shape.setAttribute('position', sheet.getAttribute('position'));
  const parts = (['stands', 'corners', 'light'] as const).map((name) => {
    const each = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
    shape.setAttribute(name, each);
    return each;
  });
  shape.instanceCount = 0;
  const uniforms = { uPools: { value: 0 }, uLightTime: { value: 0 }, uSeen: { value: seen }, uLantern: { value: LANTERN }, uScreen: { value: SCREEN } };
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      name: 'Light_Pools_loose',
      transparent: true,
      depthWrite: false,
      // (Not simply added: the brighter the ground already is, the less is laid on it, so it never goes past white and
      // what is drawn on sunlit ground is still there under the light.)
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneMinusDstColorFactor,
      blendDst: THREE.OneFactor,
      defines: { ROPES: '' },
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 stands;
        attribute vec4 corners;
        attribute vec4 light;
        uniform float uPools, uLightTime, uSeen;
        varying vec2 vAt;
        varying vec2 vLight;
        varying float vLong;
        void main() {
          float u = position.x * 2.0;
          float v = position.y + 0.5;
          float under = step(light.w, 0.01);
          vec2 way = light.xy;
          float side = u * stands.z * mix(1.0 + 0.35 * v, 1.0, under);
          float far = mix(-0.15 + v * light.w, (v * 2.0 - 1.0) * -light.w, under);
          vec3 at = vec3(stands.x + way.y * side + way.x * far, mix(mix(corners.x, corners.y, v), mix(corners.z, corners.w, v), position.x + 0.5), stands.y - way.x * side + way.y * far);
          // (Under a lantern it is measured in half depths, so that a long pool is as round at its ends as a short one.)
          float times = mix(1.0, stands.z / max(-light.w, 0.1), under);
          vLong = times - 1.0;
          vAt = vec2(u * times, mix(v, v * 2.0 - 1.0, under));
          vec4 seen = viewMatrix * vec4(at, 1.0);
          float flame = 0.93 + 0.07 * sin(uLightTime * (5.0 + 4.0 * light.z) + light.z * 50.0) * sin(uLightTime * 2.3 + light.z * 21.0);
          float bright = stands.w * uPools * mix(1.0, flame, under) * (1.0 - smoothstep(uSeen * 0.68, uSeen, length(seen.xyz)));
          vLight = vec2(bright, 1.0 - under);
          // (One too far off to be seen is folded away.)
          gl_Position = bright < 0.004 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * seen;
        }`,
      fragmentShader: POOL_LIGHT,
    })
  );
  mesh.name = 'Light_Pools_loose';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  const [stands, corners, light] = parts;
  let all: Pool[] = [];
  let stale = false;
  const chosen = { x: NaN, z: NaN, dx: 0, dz: 0 };
  /** How far off the light may reach with what is laid down now. */
  let room = seen;
  const nearest: Array<{ pool: Pool; far: number }> = [];
  const choose = ({ x, z, dx, dz }: { x: number; z: number; dx: number; dz: number }) => {
    let found = 0;
    for (const pool of all) {
      if (pool.thing?.broken) continue;
      const wide = Math.max(Math.hypot(pool.half, pool.deep ?? (pool.reach ? 0 : pool.half)), pool.reach);
      const [px, pz] = [pool.x - x, pool.z - z];
      if (px * dx + pz * dz < -wide - CHOSEN_FOR) continue;
      const far = Math.hypot(px, pz) - wide;
      if (far > seen + CHOSEN_FOR) continue;
      if (found === nearest.length) nearest.push({ pool, far });
      else Object.assign(nearest[found], { pool, far });
      found++;
    }
    nearest.length = found;
    if (found > most) nearest.sort((a, b) => a.far - b.far);
    room = found > most ? Math.min(seen, nearest[most].far - CHOSEN_FOR) : seen;
    const count = Math.min(most, found);
    for (let k = 0; k < count; k++) {
      const { pool } = nearest[k];
      stands.setXYZW(k, pool.x, pool.z, pool.half, pool.bright);
      corners.setXYZW(k, ...pool.heights);
      light.setXYZW(k, pool.out?.x ?? 0, pool.out?.z ?? 1, Math.abs((Math.sin(pool.x * 12.9898 + pool.z * 7.233) * 43758.5453) % 1), pool.reach || -(pool.deep ?? pool.half));
    }
    shape.instanceCount = count;
    for (const each of parts) {
      each.clearUpdateRanges();
      each.addUpdateRange(0, count * 4);
      each.needsUpdate = true;
    }
    // (After a jump there is nothing to come slowly.)
    if (!(Math.hypot(x - chosen.x, z - chosen.z) < 30)) uniforms.uSeen.value = room;
    Object.assign(chosen, { x, z, dx, dz });
  };
  return {
    mesh,
    set(pools) {
      all = pools;
      stale = true;
    },
    update(dt, strength, eye) {
      uniforms.uPools.value = strength;
      uniforms.uLightTime.value += dt;
      if (strength > 0.002 && (stale || !(Math.hypot(eye.x - chosen.x, eye.z - chosen.z) < CHOSEN_FOR) || eye.dx * chosen.dx + eye.dz * chosen.dz < CHOSEN_TURN)) {
        stale = false;
        choose(eye);
      }
      uniforms.uSeen.value = Math.min(room, uniforms.uSeen.value + REACHES_OUT * dt);
      mesh.visible = shape.instanceCount > 0 && strength > 0.002;
    },
    counts: () => ({ laid: shape.instanceCount, seen: uniforms.uSeen.value }),
  };
}

/** How far the town's lamps are lit, as the air has it: for whoever lays their light somewhere. */
export const lampsLit = (): number => airUniforms.uLamp.value;
