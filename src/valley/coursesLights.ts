import * as THREE from 'three';
import { C, Kit, kitMaterial, shade } from './landmarksKit';
import type { Obstacles } from './part';
import type { ValleyLand } from './valleyLand';
import { placeAt, type Course } from './coursesLine';

/**
 * Where a road that is driven for its driving begins and ends: two tall poles, one on each side, and on the arm of each a long
 * paper lantern that hangs toward the road. No others in the valley hang so. They say by their light what is the matter:
 *
 *   lit softly      a road begins here
 *   bright          this is where he is going now, or the first lanterns are near
 *   for a moment    brighter than all others: he has gone through between them
 *   dark            not now: there is a load on the roof
 *
 * Two lines of red earth are drawn across the road between the poles, and are lit with them.
 *
 * All poles are one shape drawn many times and all their light is another, so the whole of it is two things to draw and one shadow, and
 * nothing when none is near. The poles stop the car as a tree does. They stand outside the shoulder, where the fence is.
 */
export interface Gate {
  x: number;
  y: number;
  z: number;
  /** The way of the road there, and how far the poles stand from its middle, to the left of that way and to its right. */
  dx: number;
  dz: number;
  left: number;
  right: number;
}
/** What a gate shows, 0 to 1 and a moment above it. */
export type Lit = (gate: Gate) => number;

/** From the road's edge, or that of its shoulder, to a pole. */
const ASIDE = 1.25;
/** In a street, where the houses' fronts are the road's edge. */
const BY_THE_WALL = 0.35;
/** The arm reaches this far back toward the road; the lantern hangs there with its foot so high. */
const ARM = 0.95;
const FOOT = 2.75;
const LONG = 1.5;
const WIDE = 0.4;
/** Half as wide as the two lines on the ground with what is free between them: from a car's eye, thirty metres off, one line was a hair. */
const LINES = 1;
/** Seen from this far off, metres. */
const SEEN = 420;
/** Two gates nearer to each other than this are one. */
const SAME = 6;

/** Where a road begins, as whoever drives it that way comes to it; and its two gates. */
export interface Ends {
  from: Gate;
  to: Gate;
  begins: Gate;
}
/** Whose gates they are. A road up and the same road down have them between them, and only their directions are each its own. */
export function gatesOf(courses: Course[]): { gates: Gate[]; ends: Map<Course, Ends> } {
  const gates: Gate[] = [];
  const at = (c: Course, s: number): Gate => {
    const p = placeAt(c, s);
    const aside = c.def.street ? BY_THE_WALL : ASIDE;
    const gate = { x: p.x, y: p.y, z: p.z, dx: p.dx, dz: p.dz, left: p.half + c.left[p.i] + aside, right: p.half + c.right[p.i] + aside };
    return gate;
  };
  const stands = (gate: Gate): Gate => {
    const had = gates.find((g) => Math.hypot(g.x - gate.x, g.z - gate.z) < SAME);
    if (!had) gates.push(gate);
    return had ?? gate;
  };
  const ends = new Map<Course, Ends>();
  for (const c of courses) {
    const begins = at(c, c.from);
    ends.set(c, { begins, from: stands(begins), to: stands(at(c, c.to)) });
  }
  return { gates, ends };
}

/** One pole with its arm and roof; the road is to +x of it. */
function poleShape(ground: (x: number, z: number) => number): THREE.BufferGeometry {
  const k = new Kit(null, ground);
  k.stand(0, 0, 0);
  k.taper(C.stone, 0.62, 0.62, 0.46, 0.46, 1.1, 0, -0.75, 0);
  k.box(C.timberDark, 0.2, 4.75, 0.2, 0, 0.3, 0);
  k.beam(C.timberDark, [-0.3, 4.62, 0], [ARM + 0.32, 4.72, 0], 0.13, 0.16);
  k.beam(C.timber, [0.06, 3.95, 0], [0.56, 4.6, 0], 0.09, 0.09, false);
  // (A little roof over the arm, so that the paper stays dry.)
  for (const s of [1, -1]) k.quad([-0.42, 4.86, s * 0.42], [ARM + 0.62, 4.94, s * 0.42], [ARM + 0.62, 5.2, 0], [-0.42, 5.12, 0], C.barkLaid);
  for (const s of [1, -1]) k.quad([ARM + 0.62, 4.94, s * 0.42], [-0.42, 4.86, s * 0.42], [-0.42, 5.12, 0], [ARM + 0.62, 5.2, 0], C.timberDark, 0.7);
  k.box(C.timberDark, ARM + 1.2, 0.09, 0.12, 0.44, 5.12, 0);
  k.beam(C.rope, [ARM, FOOT + LONG, 0], [ARM, 4.68, 0], 0.035, 0.035, false);
  // The lantern: plain paper between two dark hoops.
  k.rod(C.black, WIDE * 0.44, WIDE * 0.6, 0.12, ARM, FOOT - 0.02, 0, 10, false);
  k.rod(C.black, WIDE * 0.6, WIDE * 0.42, 0.13, ARM, FOOT + LONG - 0.11, 0, 10, true);
  const wide = (t: number) => WIDE * (0.56 + 0.44 * Math.sin(Math.PI * (0.05 + 0.9 * t)) ** 0.6);
  for (let i = 0; i < 6; i++) k.rod(C.paper, wide(i / 6), wide((i + 1) / 6), (LONG * 0.86) / 6, ARM, FOOT + LONG * (0.06 + (0.86 * i) / 6), 0, 10, false);
  return k.finish()!;
}

/** Its light: the paper with the flame behind it, the shine round it, and half the two lines. `aKind` says which. */
function lightShape(): THREE.BufferGeometry {
  const [at, kind, index]: [number[], number[], number[]] = [[], [], []];
  const wide = (t: number) => WIDE * (0.56 + 0.44 * Math.sin(Math.PI * (0.05 + 0.9 * t)) ** 0.6) + 0.012;
  const [rows, round] = [6, 10];
  for (let r = 0; r <= rows; r++)
    for (let a = 0; a <= round; a++) {
      const turn = (a / round) * Math.PI * 2;
      at.push(ARM + Math.cos(turn) * wide(r / rows), FOOT + LONG * (0.06 + (0.86 * r) / rows), Math.sin(turn) * wide(r / rows));
      kind.push(0, a / round, r / rows);
    }
  for (let r = 0; r < rows; r++)
    for (let a = 0; a < round; a++) {
      const p = r * (round + 1) + a;
      index.push(p, p + round + 1, p + 1, p + 1, p + round + 1, p + round + 2);
    }
  for (const what of [1, 2]) {
    const first = at.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      // (The shine is turned to the eye, and the line drawn out to the middle of the road, both on the chip.)
      if (what === 1) at.push(ARM, FOOT + LONG / 2, 0);
      else at.push((u + 1) / 2, 0, v * LINES);
      kind.push(what, u, v);
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 3));
  shape.setIndex(index);
  return shape;
}

const LIGHT_VERTEX = /* glsl */ `
attribute vec3 aKind;
attribute vec4 aGate;
varying vec3 vKind;
varying float vLit;
varying float vFar;
void main() {
  vKind = aKind;
  vLit = aGate.x;
  vec3 own = position;
  // (Half the way across, from beside the pole to the middle of the road, as high as the road is there and as steep.)
  if (aKind.x > 1.5) own = vec3(mix(aGate.y, 1.35, 1.0 - position.x), aGate.z + 0.08 + aGate.w * position.z, position.z);
  vec4 there = modelViewMatrix * instanceMatrix * vec4(own, 1.0);
  if (aKind.x > 0.5 && aKind.x < 1.5) there.xy += aKind.yz * (0.9 + 0.7 * min(vLit, 1.6)) * (1.0 + 0.012 * length(there.xyz));
  vFar = length(there.xyz);
  // (They lie on the ground and must not flicker in it.)
  if (aKind.x > 1.5) there.xyz *= 0.994;
  gl_Position = projectionMatrix * there;
}`;
const LIGHT_FRAGMENT = /* glsl */ `
varying vec3 vKind;
varying float vLit;
varying float vFar;
uniform float uNight;
void main() {
  float lit = min(vLit, 1.0);
  float over = max(vLit - 1.0, 0.0);
  float away = 1.0 - smoothstep(300.0, 420.0, vFar);
  vec3 paint;
  float hides;
  if (vKind.x < 0.5) {
    // The flame stands low in it: the paper is palest there. Between two of its ribs it bulges.
    float low = 1.0 - smoothstep(0.0, 0.75, abs(vKind.z - 0.4));
    float rib = smoothstep(0.0, 0.16, abs(fract(vKind.z * 6.0 + 0.5) - 0.5));
    paint = mix(vec3(0.95, 0.42, 0.10), vec3(1.0, 0.83, 0.42), low) * mix(0.72, 1.0, rib);
    paint = mix(paint, vec3(1.0, 0.95, 0.78), 0.55 * over * low);
    hides = lit * 0.94;
  } else if (vKind.x < 1.5) {
    float r = length(vKind.yz);
    if (r > 1.0) discard;
    float shine = pow(1.0 - r, 2.2) * (0.24 + 0.3 * uNight) * (lit * lit + 0.9 * over);
    paint = vec3(1.0, 0.62, 0.24) * shine;
    gl_FragColor = vec4(paint * away, 0.0);
    #include <colorspace_fragment>
    return;
  } else {
    float edge = (1.0 - smoothstep(0.9, 1.0, abs(vKind.z))) * smoothstep(0.24, 0.34, abs(vKind.z));
    // (Red earth, as the beams of old houses are rubbed with: white chalk could not be told from pale sand, nor from snow.)
    paint = mix(vec3(0.42, 0.07, 0.03), mix(vec3(0.66, 0.10, 0.03), vec3(1.0, 0.45, 0.12), uNight), lit);
    hides = edge * (0.12 + 0.62 * lit) * (1.0 - smoothstep(60.0, 190.0, vFar));
  }
  gl_FragColor = vec4(paint, 1.0);
  #include <colorspace_fragment>
  hides *= away;
  gl_FragColor = vec4(gl_FragColor.rgb * hides, hides);
}`;

export interface CourseLights {
  object: THREE.Object3D;
  readonly gates: Gate[];
  /** Once a frame. `night`: 0 by day, 1 in the evening. */
  update(dt: number, x: number, z: number, night: number, lit: Lit): void;
}

export function makeLights(land: ValleyLand, gates: Gate[], obstacles: Obstacles): CourseLights {
  const object = new THREE.Group();
  object.name = 'Course lanterns';
  const most = gates.length * 2;
  const material = kitMaterial();
  const poles = new THREE.InstancedMesh(poleShape((x, z) => land.height(x, z)), material, most);
  poles.name = 'course_poles';
  poles.castShadow = poles.receiveShadow = true;
  poles.customDepthMaterial = shade;
  const shape = lightShape();
  const shown = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aGate', shown);
  const night = { value: 0 };
  const paint = new THREE.ShaderMaterial({ vertexShader: LIGHT_VERTEX, fragmentShader: LIGHT_FRAGMENT, uniforms: { uNight: night }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const light = new THREE.InstancedMesh(shape, paint, most);
  light.name = 'course_light';
  light.renderOrder = 3;
  for (const mesh of [poles, light]) (mesh.frustumCulled = false), (mesh.count = 0), (mesh.visible = false), object.add(mesh);

  // Each pole with its place, from which side of the road it looks, and how much lower or higher the road is than its foot.
  const set = gates.map((gate) =>
    [1, -1].map((side) => {
      const far = side > 0 ? gate.right : gate.left;
      const [x, z] = [gate.x - gate.dz * side * far, gate.z + gate.dx * side * far];
      const y = land.height(x, z);
      obstacles.post({ x, z, radius: 0.24 });
      // (Its +x is toward the road.)
      const to = new THREE.Matrix4().makeRotationY(Math.atan2(gate.dx * side, gate.dz * side));
      const { 8: ax, 10: az } = to.elements;
      const steep = (land.ground(gate.x + ax, gate.z + az, gate.y + 1.5) - land.ground(gate.x - ax, gate.z - az, gate.y + 1.5)) / 2;
      return { to: to.setPosition(x, y, z), far, low: gate.y - y, steep };
    })
  );
  const glow = gates.map(() => 0);
  let since = Infinity;
  let near: number[] = [];
  const was = { x: Infinity, z: 0 };
  return {
    object,
    gates,
    update(dt, x, z, evening, lit) {
      night.value = evening;
      since += dt;
      if (since > 0.4 || Math.hypot(x - was.x, z - was.z) > 60) {
        since = 0;
        Object.assign(was, { x, z });
        const now = gates.map((_, i) => i).filter((i) => Math.hypot(gates[i].x - x, gates[i].z - z) < SEEN);
        // (Their shadow is asked for only where it falls on the ground one drives on.)
        poles.castShadow = now.some((i) => Math.hypot(gates[i].x - x, gates[i].z - z) < 80);
        if (now.join() !== near.join() || poles.count !== now.length * 2) {
          near = now;
          near.forEach((i, k) => set[i].forEach(({ to }, side) => (poles.setMatrixAt(k * 2 + side, to), light.setMatrixAt(k * 2 + side, to))));
          poles.count = light.count = near.length * 2;
          poles.visible = light.visible = near.length > 0;
          poles.instanceMatrix.needsUpdate = light.instanceMatrix.needsUpdate = true;
        }
      }
      if (!near.length) return;
      near.forEach((i, k) => {
        const to = lit(gates[i]);
        glow[i] += (to - glow[i]) * Math.min(1, dt * (to > glow[i] ? 7 : 2.4));
        set[i].forEach(({ far, low, steep }, side) => shown.setXYZW(k * 2 + side, glow[i], far, low, steep));
      });
      shown.needsUpdate = true;
    },
  };
}
