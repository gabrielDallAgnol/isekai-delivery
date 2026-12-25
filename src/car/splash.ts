import * as THREE from 'three';
import { AIR_PARS, airUniforms } from '../look/air';
import type { Paddy } from '../look/water';
import type { LabDrive } from './labDrive';

/**
 * What the wheels do to standing water, drawn as an animator draws it: white shapes with a blue shadow side, thrown up
 * and out from each wheel, that break into holes and fall; rings that spread where a wheel has been and where drops
 * come down; and the churned foam behind. Three meshes, three draw calls, and none of them drawn when the car is dry.
 */
export interface Splash {
  group: THREE.Group;
  /** Once a frame, after the drive has moved the car. `fieldAt` gives the water a place is in, or nothing. Returns how many of the four wheels are in it. */
  update(drive: LabDrive, dt: number, fieldAt: (x: number, z: number) => Paddy | null): number;
}

/** The wheels, from the car's middle: forward, and to the left. */
export const WHEELS = [
  [1.27, 0.74],
  [1.27, -0.74],
  [-1.27, 0.74],
  [-1.27, -0.74],
] as const;

const FALL = 9.8;
const DROP = 11; // x y z, speed (3), age, life, size, own, water's height
const RING = 11; // x y z, age, life, size, own, the field's box (4)

/** Flat quads, many at once: an instanced geometry with the attributes named, each of so many numbers. */
function many(most: number, names: Record<string, number>, shape = new THREE.PlaneGeometry(1, 1)) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = shape.index;
  geometry.setAttribute('position', shape.getAttribute('position'));
  geometry.instanceCount = 0;
  const attributes = Object.fromEntries(
    Object.entries(names).map(([name, count]) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(most * count), count).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return [name, a];
    })
  );
  return { geometry, attributes };
}

/** The colours of broken water, by day, against an evening sky, and by moonlight. */
const WATER_WHITE = /* glsl */ `
vec3 foamWhite() { return mix(mix(vec3(0.96, 0.99, 1.0), vec3(1.0, 0.93, 0.86), uGolden), vec3(0.50, 0.60, 0.86), uNight); }
vec3 foamShade() { return mix(mix(vec3(0.58, 0.74, 0.88), vec3(0.72, 0.58, 0.78), uGolden), vec3(0.22, 0.29, 0.52), uNight); }
`;

export function makeSplash(light: boolean): Splash {
  const group = new THREE.Group();
  group.name = 'Splash';
  let seed = 7177;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (geometry: THREE.BufferGeometry, name: string, order: number, vertexShader: string, fragmentShader: string, side: THREE.Side = THREE.FrontSide) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ name, transparent: true, depthWrite: false, side, uniforms: { ...airUniforms }, vertexShader, fragmentShader: `${AIR_PARS}\n${WATER_WHITE}\n${fragmentShader}` }));
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };

  // ---- What is thrown up.
  const dropMost = light ? 110 : 170;
  const drops = many(dropMost, { place: 4, goes: 3, life: 2 });
  const dropMesh = add(
    drops.geometry,
    'Splash_Drops',
    2.4,
    /* glsl */ `
      attribute vec4 place;
      attribute vec3 goes;
      attribute vec2 life;
      varying vec2 vAt;
      varying vec2 vLife;
      varying float vNear;
      void main() {
        vec4 at = viewMatrix * vec4(place.xyz, 1.0);
        // Drawn out the way it is flying, as seen.
        vec2 way = (viewMatrix * vec4(goes, 0.0)).xy;
        float fast = length(way);
        way = fast > 0.05 ? way / fast : vec2(0.0, 1.0);
        vec2 q = position.xy * place.w * vec2(0.84, 1.0 + 0.16 * min(fast, 7.0));
        at.xy += way * q.y + vec2(way.y, -way.x) * q.x;
        vAt = position.xy * 2.0;
        vLife = life;
        vNear = smoothstep(2.0, 4.6, -at.z);
        gl_Position = projectionMatrix * at;
      }`,
    /* glsl */ `
      varying vec2 vAt;
      varying vec2 vLife;
      varying float vNear;
      void main() {
        // A drop's shape: round ahead, drawn to a tail behind, with a torn edge.
        float own = vLife.y * 43.0;
        float a = atan(vAt.x, vAt.y);
        float edge = 0.78 + 0.10 * sin(a * 3.0 + own) + 0.09 * sin(a * 7.0 + own * 2.3);
        float tail = mix(1.0, 0.5, smoothstep(0.2, -1.0, vAt.y));
        float far = length(vec2(vAt.x / tail, vAt.y)) / edge;
        if (far > 1.0) discard;
        // It tears as it goes: holes that open until there is nothing left.
        vec2 h = vAt * 2.1 + own;
        float cloth = 0.5 + 0.25 * sin(h.x * 2.3 + sin(h.y * 1.9)) + 0.25 * sin(h.y * 2.9 + 1.7 * sin(h.x * 1.3));
        if (cloth < (vLife.x - 0.35) * 1.5) discard;
        float dark = step(0.52, length(vAt - vec2(-0.2, 0.28)) * 0.62 + 0.18 * cloth);
        gl_FragColor = vec4(mix(foamWhite(), foamShade(), dark), 0.94 * vNear);
      }`
  );

  // ---- Rings on the water. Each keeps to its own field, whose bank it does not cross.
  const lying = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const ringMost = light ? 56 : 90;
  const rings = many(ringMost, { place: 4, life: 2, field: 4 }, lying);
  const ringMesh = add(
    rings.geometry,
    'Splash_Rings',
    2.2,
    /* glsl */ `
      attribute vec4 place;
      attribute vec2 life;
      attribute vec4 field;
      varying vec2 vAt;
      varying vec2 vLife;
      varying vec2 vOn;
      varying vec4 vField;
      void main() {
        vec3 at = place.xyz + position * vec3(place.w, 1.0, place.w) * 2.0;
        vAt = position.xz * 2.0;
        vLife = life;
        vOn = at.xz;
        vField = field;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    /* glsl */ `
      varying vec2 vAt;
      varying vec2 vLife;
      varying vec2 vOn;
      varying vec4 vField;
      void main() {
        if (vOn.x < vField.x || vOn.y < vField.y || vOn.x > vField.z || vOn.y > vField.w) discard;
        float far = length(vAt);
        float a = atan(vAt.y, vAt.x) + vLife.y * 20.0;
        far += 0.022 * sin(a * 4.0) + 0.014 * sin(a * 9.0);
        // Two hard lines, thinner as they spread, broken here and there; and the dark of the hollow inside the first.
        float thin = mix(0.11, 0.022, vLife.x);
        float whole = smoothstep(-0.75, -0.55, sin(a * 2.0) + 0.5 * sin(a * 5.0) - vLife.x * 0.7 + 0.45);
        float line = step(abs(far - 0.9), thin * 0.8) * whole + 0.6 * step(abs(far - 0.56), thin * 0.5) * step(0.35, sin(a * 3.0 + 1.0));
        float hollow = step(far, 0.9) * step(0.72, far);
        float left = pow(1.0 - vLife.x, 1.3);
        gl_FragColor = vec4(mix(foamShade() * 0.55, foamWhite(), step(0.5, line)), max(min(line, 1.0) * 0.62, hollow * 0.16) * left);
        if (gl_FragColor.a < 0.01) discard;
      }`,
    THREE.DoubleSide
  );

  // ---- The churned track behind each wheel: short strips laid end to end, that widen and go.
  const foamMost = light ? 72 : 120;
  const foam = many(foamMost, { from: 4, to: 4, field: 4 }, lying);
  const foamMesh = add(
    foam.geometry,
    'Splash_Foam',
    2.1,
    /* glsl */ `
      attribute vec4 from;
      attribute vec4 to;
      attribute vec4 field;
      varying vec3 vAt;
      varying vec2 vOn;
      varying vec4 vField;
      void main() {
        // (w is how old each end is, 0 to 1.)
        float t = position.z + 0.5;
        vec3 at = mix(from.xyz, to.xyz, t);
        float age = mix(from.w, to.w, t);
        vec2 way = normalize(to.xz - from.xz + vec2(1e-4));
        at.xz += vec2(-way.y, way.x) * position.x * (0.26 + 1.0 * age);
        vAt = vec3(position.x * 2.0, age, 0.0);
        vOn = at.xz;
        vField = field;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    /* glsl */ `
      varying vec3 vAt;
      varying vec2 vOn;
      varying vec4 vField;
      float lump(vec2 p) { return 0.5 + 0.25 * sin(p.x * 5.1 + 1.6 * sin(p.y * 3.7)) + 0.25 * sin(p.y * 6.3 + 1.9 * sin(p.x * 4.3)); }
      void main() {
        if (vOn.x < vField.x || vOn.y < vField.y || vOn.x > vField.z || vOn.y > vField.w) discard;
        float cloth = 0.6 * lump(vOn * 1.3) + 0.4 * lump(vOn.yx * 3.1 + 4.0);
        // Thick just behind the wheel; then lace; then only its two edges; then nothing.
        float side = abs(vAt.x);
        float cover = 1.15 - vAt.y * 1.25 - 0.35 * side * (1.0 - vAt.y) + 0.35 * smoothstep(0.55, 0.9, side) * vAt.y;
        if (cloth > cover || side > 0.97) discard;
        gl_FragColor = vec4(mix(foamWhite(), foamShade(), step(cover - 0.16, cloth)), 0.58 * (1.0 - vAt.y * vAt.y));
      }`,
    THREE.DoubleSide
  );

  const drop = new Float32Array(dropMost * DROP);
  const ring = new Float32Array(ringMost * RING);
  const strip = new Float32Array(foamMost * 11); // from, to (x y z), the age of each in seconds, ... the field's box is in the attribute
  let dropCount = 0;
  let ringCount = 0;
  let foamNext = 0;
  let foamLeft = 0;
  const FOAM_LASTS = 1.7;
  const owed = [0, 0, 0, 0];
  const went = [0, 0, 0, 0];
  /** Where each wheel was when it last left a strip, and whether it was in water. */
  const last = WHEELS.map(() => ({ x: 0, z: 0, wet: false }));
  const before = { x: 0, z: 0, known: false };

  const newRing = (x: number, y: number, z: number, size: number, life: number, f: Paddy) => {
    // (With no room left, the oldest gives way: the first in the list.)
    if (ringCount === ringMost) ring.copyWithin(0, RING, RING * ringCount--);
    ring.set([x, y, z, 0, life, size, rand(), f.x, f.z, f.x + f.w, f.z + f.d], ringCount++ * RING);
  };
  const newDrop = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number) => {
    if (dropCount === dropMost) return;
    drop.set([x, y, z, vx, vy, vz, 0, life, size, rand(), y], dropCount++ * DROP);
  };

  const update: Splash['update'] = (drive, dt, fieldAt) => {
    let inWater = 0;
    let vx = before.known && dt > 0 ? (drive.x - before.x) / dt : 0;
    let vz = before.known && dt > 0 ? (drive.z - before.z) / dt : 0;
    if (Math.hypot(vx, vz) > 60) {
      vx = vz = 0;
      for (const l of last) l.wet = false;
    }
    before.x = drive.x;
    before.z = drive.z;
    before.known = true;
    const pace = Math.hypot(vx, vz);
    const sin = Math.sin(drive.heading);
    const cos = Math.cos(drive.heading);
    // (How far the car is going sideways: the wheel that leads pushes a wall of water before it.)
    const sideways = vx * -cos + vz * sin;
    WHEELS.forEach(([fore, left], i) => {
      const x = drive.x - sin * fore - cos * left;
      const z = drive.z - cos * fore + sin * left;
      const field = fieldAt(x, z);
      const was = last[i];
      if (!field) {
        was.wet = false;
        return;
      }
      inWater++;
      const y = field.y + 0.012;
      const front = fore > 0;
      const out = Math.sign(left);
      if (dt <= 0) return;
      // Going in, it lands with a splash of its own.
      const lands = !was.wet && pace > 2;
      owed[i] += Math.min(60, pace * 5 + drive.sliding * 18) * dt * (light ? 0.7 : 1) * (pace > 0.8 ? 1 : 0) + (lands ? 9 : 0);
      while (owed[i] >= 1) {
        owed[i] -= 1;
        const hard = Math.min(1, pace / 14);
        const push = 0.6 + 1.7 * hard + Math.max(0, sideways * out) * 0.32;
        // The front wheels throw it out to the side in a fan; the back ones throw it up behind.
        const wide = (front ? 1.15 : 0.45) * push * (0.55 + rand() * 0.9) * out;
        const high = (front ? 1.0 : 1.35) * (0.9 + 2.7 * hard) * (0.4 + rand() * 0.75);
        const with_ = front ? 0.42 : 0.12;
        newDrop(
          x - cos * out * 0.12 + sin * (front ? 0.0 : 0.3) + (rand() - 0.5) * 0.2,
          y + 0.03,
          z + sin * out * 0.12 + cos * (front ? 0.0 : 0.3) + (rand() - 0.5) * 0.2,
          vx * with_ - cos * wide + (rand() - 0.5) * 0.5,
          high,
          vz * with_ + sin * wide + (rand() - 0.5) * 0.5,
          0.4 + rand() * 0.35 + 0.2 * hard,
          (rand() < 0.5 ? 0.09 : 0.18 + 0.26 * hard) * (0.7 + rand() * 0.7)
        );
      }
      went[i] += pace * dt;
      if (went[i] > (front ? 2.1 : 1.5) || lands) {
        went[i] = 0;
        newRing(x, y, z, 0.7 + 0.9 * Math.min(1, pace / 9), 0.9 + 0.5 * rand(), field);
      }
      // The foam: from the back wheels, and from the front ones too when they run a line of their own.
      if (was.wet && (!front || Math.abs(sideways) > 1.6) && pace > 1.2) {
        if (Math.hypot(x - was.x, z - was.z) > 0.45) {
          const k = foamNext++ % foamMost;
          strip.set([was.x, y, was.z, x, y, z, 0.0, 0], k * 11);
          // (Its first end is a little older than its last.)
          strip[k * 11 + 6] = 0.45 / Math.max(pace, 1);
          strip[k * 11 + 8] = 1;
          foam.attributes.field.setXYZW(k, field.x, field.z, field.x + field.w, field.z + field.d);
          foam.attributes.field.needsUpdate = true;
          foamLeft = FOAM_LASTS + 0.5;
          was.x = x;
          was.z = z;
        }
      } else {
        was.x = x;
        was.z = z;
      }
      was.wet = true;
    });

    for (let i = 0; i < dropCount; i++) {
      const k = i * DROP;
      drop[k + 6] += dt;
      drop[k + 4] -= FALL * dt;
      for (let c = 0; c < 3; c++) drop[k + c] += drop[k + 3 + c] * dt;
      const down = drop[k + 1] < drop[k + 10] - 0.04;
      if (down || drop[k + 6] > drop[k + 7]) {
        const field = down && rand() < 0.3 ? fieldAt(drop[k], drop[k + 2]) : null;
        if (field) newRing(drop[k], drop[k + 10], drop[k + 2], 0.22 + rand() * 0.25, 0.5 + rand() * 0.3, field);
        dropCount--;
        drop.copyWithin(k, dropCount * DROP, (dropCount + 1) * DROP);
        i--;
        continue;
      }
      const through = drop[k + 6] / drop[k + 7];
      drops.attributes.place.setXYZW(i, drop[k], drop[k + 1], drop[k + 2], drop[k + 8] * (0.55 + 1.1 * Math.sqrt(through)));
      drops.attributes.goes.setXYZ(i, drop[k + 3], drop[k + 4], drop[k + 5]);
      drops.attributes.life.setXY(i, through, drop[k + 9]);
    }
    for (let i = 0; i < ringCount; i++) {
      const k = i * RING;
      ring[k + 3] += dt;
      if (ring[k + 3] > ring[k + 4]) {
        ringCount--;
        ring.copyWithin(k, k + RING, (ringCount + 1) * RING);
        i--;
        continue;
      }
      const through = ring[k + 3] / ring[k + 4];
      rings.attributes.place.setXYZW(i, ring[k], ring[k + 1], ring[k + 2], ring[k + 5] * (0.16 + 0.84 * (1 - (1 - through) ** 2)));
      rings.attributes.life.setXY(i, through, ring[k + 6]);
      rings.attributes.field.setXYZW(i, ring[k + 7], ring[k + 8], ring[k + 9], ring[k + 10]);
    }
    foamLeft = Math.max(0, foamLeft - dt);
    if (foamLeft > 0) {
      for (let i = 0; i < foamMost; i++) {
        const k = i * 11;
        if (!strip[k + 8]) continue;
        strip[k + 6] += dt;
        strip[k + 7] += dt;
        foam.attributes.from.setXYZW(i, strip[k], strip[k + 1] - 0.004, strip[k + 2], Math.min(1, strip[k + 6] / FOAM_LASTS));
        foam.attributes.to.setXYZW(i, strip[k + 3], strip[k + 4] - 0.004, strip[k + 5], Math.min(1, strip[k + 7] / FOAM_LASTS));
      }
      foam.attributes.from.needsUpdate = foam.attributes.to.needsUpdate = true;
    }
    foam.geometry.instanceCount = foamLeft > 0 ? Math.min(foamNext, foamMost) : 0;
    foamMesh.visible = foamLeft > 0;
    drops.geometry.instanceCount = dropCount;
    dropMesh.visible = dropCount > 0;
    if (dropCount) drops.attributes.place.needsUpdate = drops.attributes.goes.needsUpdate = drops.attributes.life.needsUpdate = true;
    rings.geometry.instanceCount = ringCount;
    ringMesh.visible = ringCount > 0;
    if (ringCount) rings.attributes.place.needsUpdate = rings.attributes.life.needsUpdate = rings.attributes.field.needsUpdate = true;
    return inWater;
  };
  return { group, update };
}
