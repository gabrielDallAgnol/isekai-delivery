import * as THREE from 'three';
import type { Car } from '../car/car';
import type { LabDrive } from '../car/labDrive';
import { onCourse, type Course, type On } from './coursesLine';
import { atMoment, type Tape } from './coursesTape';
import type { ValleyLand } from './valleyLand';

/**
 * One's own best run, driving along: the car, pale and to be seen through. It is not another driver. It touches nothing, throws no
 * shadow and stirs no dust, and it gives way: near one's own car, and between that and the eye, it is hardly there.
 *
 * It is drawn from what the car on the road has already (car/roadCar.ts): behind the lines of the ink lie the faces that her shadow
 * is thrown with, a whole closed car in five thousand triangles, and the same for a wheel. Nothing is made anew or handed to the chip a second time.
 * She is drawn once, and writes how far off she is as she goes: of two skins one behind the other mostly the nearer is seen. (Drawn
 * twice, first the depth and then the colour, she looked the same from behind and cost five thousand triangles more.)
 */
const VERTEX = /* glsl */ `
varying vec3 vOut;
varying vec3 vTo;
varying float vHigh;
void main() {
  #ifdef USE_INSTANCING
    mat4 all = modelMatrix * instanceMatrix;
  #else
    mat4 all = modelMatrix;
  #endif
  vec4 there = all * vec4(position, 1.0);
  vOut = mat3(all) * normal;
  vTo = cameraPosition - there.xyz;
  vHigh = position.y;
  gl_Position = projectionMatrix * viewMatrix * there;
}`;
const FRAGMENT = /* glsl */ `
uniform float uThere;
varying vec3 vOut;
varying vec3 vTo;
varying float vHigh;
void main() {
  vec3 out1 = normalize(vOut + vec3(1e-5));
  float rim = 1.0 - abs(dot(out1, normalize(vTo)));
  // (Blue as evening air and with a bright edge: by day the roads are pale sand, and a white mist on them was a stain and
  // no car. Dark at its foot, for it throws no shadow that would set it on the ground.)
  float lit = 0.5 + 0.5 * out1.y;
  vec3 paint = mix(vec3(0.03, 0.13, 0.42), vec3(0.16, 0.46, 0.86), lit * lit) * mix(0.55, 1.0, smoothstep(0.1, 0.8, vHigh));
  paint = mix(paint, vec3(0.80, 0.95, 1.0), rim * rim);
  float thick = (0.46 + 0.10 * lit + 0.38 * rim * rim) * uThere;
  gl_FragColor = vec4(paint, thick);
  #include <colorspace_fragment>
}`;

/** Near one's own car it fades between these, metres; and near the eye. */
const CAR = [2.6, 8.5] as const;
const EYE = [4, 11] as const;
/** In the way between the eye and the car, so far beside it. */
const BESIDE = 2.6;
/** How long it goes on being seen when its run is over, seconds. */
const GOES = 1.1;
/** Further off its wheels are a dot or two, and are left out. */
const WHEELS = 24;
/** Half the way from wheel to wheel, for how the ground tips it. */
const HALF_LONG = 1.25;
const HALF_WIDE = 0.7;

export interface Ghost {
  object: THREE.Object3D;
  /** Drive this run on this road; null for none. */
  take(tape: Tape | null, course: Course | null): void;
  /** Once a frame: so many seconds into its run, or not to be seen. */
  update(dt: number, t: number, seen: boolean, eye: THREE.Vector3): void;
  /** How much later than the ghost he is here, so far along, seconds: less than 0 is ahead of it. Null when there is none, or it was never here. */
  behind(far: number, t: number): number | null;
  readonly there: number;
  readonly at: { x: number; z: number };
}

const ease = (v: number, from: number, to: number) => {
  const k = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

export function makeGhost(land: ValleyLand, car: Car, drive: LabDrive): Ghost {
  const object = new THREE.Group();
  object.name = 'Ghost';
  object.visible = false;
  const there = { value: 0 };
  const paint = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uThere: there }, transparent: true });
  const empty = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const body = new THREE.Mesh(empty, paint);
  const wheels = new THREE.InstancedMesh(empty, paint, 4);
  for (const mesh of [body, wheels]) {
    mesh.name = 'ghost';
    mesh.frustumCulled = false;
    // (After the ground and what stands on it, or it would hide what is seen through it.)
    mesh.renderOrder = mesh === body ? 4 : 4.1;
    object.add(mesh);
  }
  let from: Array<THREE.BufferGeometry | undefined> = [];
  /** The closed car behind another's lines: the same corners, and of the list of faces only the last. */
  const behindOf = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
    const own = new THREE.BufferGeometry();
    own.setAttribute('position', geo.attributes.position);
    own.setAttribute('normal', geo.attributes.normal);
    own.setIndex(geo.index);
    const { count } = geo.drawRange;
    own.setDrawRange(count, geo.index!.count - count);
    return own;
  };
  /** She may have been laid together again since: another wing, other wheels. */
  const dressed = (): boolean => {
    let ink: THREE.Mesh | undefined;
    let turns: THREE.InstancedMesh | undefined;
    car.group.traverse((o) => {
      if (o.name === 'road_ink') ink = o as THREE.Mesh;
      if (o.name === 'road_wheels_ink') turns = o as THREE.InstancedMesh;
    });
    const has = (mesh?: THREE.Mesh) => !!mesh?.geometry.index && mesh.geometry.drawRange.count < mesh.geometry.index.count;
    if (!has(ink)) return false;
    if (from[0] !== ink!.geometry) body.geometry = behindOf(ink!.geometry);
    if (has(turns)) {
      if (from[1] !== turns!.geometry) wheels.geometry = behindOf(turns!.geometry);
      // (They stand as hers do now, and need not turn: it is mist.)
      wheels.instanceMatrix.copy(turns!.instanceMatrix as THREE.InstancedBufferAttribute);
      wheels.instanceMatrix.needsUpdate = true;
    }
    from = [ink!.geometry, turns?.geometry];
    return true;
  };

  let tape: Tape | null = null;
  /** How far along the road each of its moments was. */
  let fars: Float32Array | null = null;
  const now = { i: 0, x: 0, z: 0, heading: 0, slip: 0 };
  /** When its run ends, and how it is moving then, metres a second. */
  const end = { t: 0, vx: 0, vz: 0 };
  let y = 1e5;
  let last = 0;
  let checked = Infinity;
  return {
    object,
    at: now,
    get there() {
      return object.visible ? there.value : 0;
    },
    take(run, course) {
      tape = run;
      fars = null;
      now.i = 0;
      y = 1e5;
      if (!run || !course) return;
      const last = run.t.length - 1;
      const long = run.t[last] - run.t[Math.max(0, last - 2)] || 1;
      Object.assign(end, { t: run.t[last], vx: (run.x[last] - run.x[Math.max(0, last - 2)]) / long, vz: (run.z[last] - run.z[Math.max(0, last - 2)]) / long });
      const on: On = onCourse(course, run.x[0], run.z[0], Math.round(course.from / 2), 12, 12);
      fars = run.x.map((x, i) => (onCourse(course, x, run.z[i], on.i, 26, 13, on), on.s - course.from));
      for (let i = 1; i < fars.length; i++) fars[i] = Math.max(fars[i], fars[i - 1]);
    },
    behind(far, t) {
      if (!tape || !fars || far > fars[fars.length - 1]) return null;
      let [a, b] = [0, fars.length - 1];
      while (b - a > 1) {
        const mid = (a + b) >> 1;
        if (fars[mid] <= far) a = mid;
        else b = mid;
      }
      return t - (tape.t[a] + (tape.t[b] - tape.t[a]) * Math.min(1, Math.max(0, (far - fars[a]) / (fars[b] - fars[a] || 1))));
    },
    update(dt, t, seen, eye) {
      checked += dt;
      if (!tape || !seen) {
        there.value = Math.max(0, there.value - dt * 3);
        if (there.value <= 0.004) return void (object.visible = false);
      }
      if (tape && !object.visible) {
        if (!seen) return;
        if (!dressed()) return;
        object.visible = true;
        there.value = 0;
        y = 1e5;
      } else if (checked > 1) (checked = 0), dressed();
      if (!tape) return;
      if (Math.abs(t - last) > 1) now.i = 0;
      last = t;
      atMoment(tape, t, now);
      // (Its run is over: it rolls on out between the lanterns while it fades, as he does.)
      const past = Math.min(GOES, t - end.t);
      if (past > 0) (now.x += end.vx * past), (now.z += end.vz * past);
      const g = (x: number, z: number) => land.ground(x, z, y + 1.5);
      y = land.ground(now.x, now.z, y + (y < 1e4 ? 0.6 : 0));
      const [sin, cos] = [Math.sin(now.heading), Math.cos(now.heading)];
      const pitch = Math.atan2(g(now.x - sin * HALF_LONG, now.z - cos * HALF_LONG) - g(now.x + sin * HALF_LONG, now.z + cos * HALF_LONG), HALF_LONG * 2);
      const roll = Math.atan2(g(now.x + cos * HALF_WIDE, now.z - sin * HALF_WIDE) - g(now.x - cos * HALF_WIDE, now.z + sin * HALF_WIDE), HALF_WIDE * 2);
      object.position.set(now.x, y, now.z);
      object.rotation.set(Math.abs(pitch) < 0.5 ? pitch : 0, now.heading, Math.abs(roll) < 0.4 ? roll : 0, 'YXZ');
      // Out of the way of what he has to see: his own car, and the way to it from the eye.
      const own = Math.hypot(now.x - drive.x, now.z - drive.z);
      const near = Math.hypot(now.x - eye.x, now.z - eye.z);
      wheels.visible = near < WHEELS;
      const [ax, az] = [drive.x - eye.x, drive.z - eye.z];
      const long = Math.hypot(ax, az) || 1;
      const along = ((now.x - eye.x) * ax + (now.z - eye.z) * az) / long;
      const aside = Math.abs((now.x - eye.x) * az - (now.z - eye.z) * ax) / long;
      const between = along > 0 && along < long ? 1 - ease(aside, BESIDE * 0.6, BESIDE * 1.6) : 0;
      const over = Math.max(0, past) / GOES;
      const to = seen ? (0.1 + 0.9 * ease(own, ...CAR)) * ease(near, ...EYE) * (1 - 0.92 * between) * Math.max(0, 1 - over) : 0;
      there.value += (to - there.value) * Math.min(1, dt * 9);
    },
  };
}
