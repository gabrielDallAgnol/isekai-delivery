import * as THREE from 'three';
import { airUniforms, inAir } from '../look/air';
import { seasonNow } from '../look/season';
import { carLights } from './car';
import type { LabDrive } from './labDrive';

/**
 * What the car's wheels throw up. Earth-coloured puffs from the two rear ones while the tyres are past their grip (the
 * drive's `sliding`), which grow, rise a little and fade; a thin trail of the same when she only runs fast on a dry
 * road; in a slide small stones, that fly and fall; and under trees torn leaves. Drawn as the rest of the picture is
 * drawn: a puff is a lumpy shape inside a soft brown line, in three washes with an edge between them, and not a cloud of
 * specks. It is lit as a ball would be: the sun's side is warm and pale, the far side cool, and near the tail lamps it is red.
 *
 * All of them are one mesh and one draw call: a square drawn once for each, turned to face the eye where it is
 * drawn. Nothing is made while it runs, and with none in the air it is not drawn and its update does nothing.
 */
export interface Dust {
  /** Goes in the scene the car is in, at the scene's own origin. */
  mesh: THREE.Mesh;
  /**
   * Once a frame, after the drive has moved the car. `kicks` is what the ground itself gives up at speed, sliding or not:
   * 0 for a dirt road, 1 for snow, less than 0 for water, which gives none. `on` is what else lies there, if it is known.
   */
  update(drive: LabDrive, dt: number, kicks?: number, on?: LiesThere): void;
  /** One puff from something other than the wheels: where a thing was broken. `big` is how far across it ends, metres. */
  puff(x: number, y: number, z: number, big?: number): void;
  /** A slide that is held makes thick smoke: 0 the dust as it always was .. 1 more puffs, bigger, that hang longer. (Set by the rich look.) */
  thick: number;
  /** The colour of the next puffs, as they are in the light. (A road's dust is a good deal paler than the road.) */
  colour: THREE.Color;
}
/** What lies where the car is: how dry and loose it is, how many leaves there are, how much shade the trees make; each 0 to 1. */
export interface LiesThere {
  loose: number;
  leaves: number;
  shade: number;
}

/** Where the rear wheels are from the car's middle: back, and to each side. */
const BACK = 1.28;
const ASIDE = 0.74;
/** Puffs a second from each wheel in a full slide, and how far the tyres must be past their grip for any. */
const RATE = 26;
const FROM = 0.12;
/** What is kept for each: where it is (3), how it is moving (3), its age, how long it lasts, how big it ends, a number of its own, what it is, its colour (3), and how high the ground was. */
const KEPT = 15;
const PUFF = 0;
const LEAF = 1;
const STONE = 2;
/** Leaves by the season: spring's petals and young green, summer, autumn, winter's few brown ones. */
const LEAVES = [[0xf0b9c4, 0x9dbb5a], [0x6f8f3c, 0x93a84a], [0xc4401c, 0xdf9a2a], [0x7d5a38, 0x9a7a52]].map((two) => two.map((c) => new THREE.Color(c)));

export function makeDust(most = 96): Dust {
  const square = new THREE.PlaneGeometry(1, 1);
  const shape = new THREE.InstancedBufferGeometry();
  shape.index = square.index;
  shape.setAttribute('position', square.getAttribute('position'));
  /** Each puff's middle and how far across it is; then how far through its life it is, its own number, what it is, and how high it is over the ground; and its colour. */
  const places = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const lives = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const tints = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('tint', tints);
  shape.setAttribute('puff', places);
  shape.setAttribute('life', lives);
  shape.instanceCount = 0;

  /** The middle between her tail lamps, and how brightly they burn. */
  const tail = { value: new THREE.Vector4() };
  const paint = inAir(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTail: tail },
    vertexShader: /* glsl */ `
      attribute vec4 puff;
      attribute vec4 life;
      attribute vec3 tint;
      varying vec2 vAt;
      varying vec4 vLife;
      varying vec3 vTint;
      varying vec4 vWhere;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vAt = position.xy * 2.0;
        vLife = life;
        vTint = tint;
        vec2 at = position.xy;
        // A leaf turns over as it flies, and a stone tumbles.
        float turn = life.z > 0.5 ? life.y * 40.0 + life.x * (life.z > 1.5 ? 22.0 : 13.0) : 0.0;
        if (life.z > 0.5 && life.z < 1.5) at.y *= 0.25 + 0.75 * abs(cos(turn * 0.8 + 1.0));
        at = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at * puff.w;
        // The square stands where its puff is and faces the eye.
        vec4 mvPosition = modelViewMatrix * vec4(puff.xyz, 1.0);
        // (A puff the eye is about to pass through thins out, so the trail does not wall off the view from behind the car.)
        vWhere.w = smoothstep(0.9, 3.4, -mvPosition.z);
        mvPosition.xy += at;
        vWhere.xyz = puff.xyz + (vec4(at, 0.0, 0.0) * viewMatrix).xyz;
        // How high over the ground this bit of it is: there a puff has no edge, it lies on the road.
        vLife.w = life.w + vWhere.y - puff.y;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec4 uTail;
      varying vec2 vAt;
      varying vec4 vLife;
      varying vec3 vTint;
      varying vec4 vWhere;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        vec3 warm = mix(mix(vec3(1.10, 1.03, 0.94), vec3(0.98, 0.68, 0.47), uGolden), vec3(0.36, 0.44, 0.70), uNight);
        vec3 cool = mix(mix(vec3(0.60, 0.59, 0.78), vec3(0.58, 0.40, 0.52), uGolden), vec3(0.19, 0.23, 0.44), uNight);
        vec3 c;
        float a;
        if (vLife.z < 0.5) {
          // A round shape with a few lobes, different for each puff, so that it is a drawn puff and not a disc.
          float turn = atan(vAt.y, vAt.x) + vLife.y * 6.2832;
          float lobes = abs(sin(turn * 2.5 + vLife.y * 9.0)) * 0.62 + 0.38 * abs(sin(turn * 4.0 + vLife.y * 31.0));
          float rim = 0.76 + 0.20 * lobes;
          float far = length(vAt);
          a = 1.0 - smoothstep(rim - 0.05, rim, far);
          // As a ball of it would be lit, its lobes each a little ball of their own.
          vec2 out_ = vAt / rim;
          vec3 way = normalize(vec3(out_ * (0.75 + 0.35 * lobes), sqrt(max(1.0 - dot(out_, out_), 0.02))));
          float lit = dot(way, (viewMatrix * vec4(uSunWay, 0.0)).xyz) + 0.16;
          float sunny = smoothstep(0.0, 0.05, lit);
          c = vTint * mix(cool, warm, sunny);
          c *= 1.0 + 0.16 * smoothstep(0.52, 0.56, lit) - 0.20 * (1.0 - smoothstep(-0.45, -0.38, lit));
          // The line round it, a soft one: its own colour, deeper.
          c *= 1.0 - 0.34 * smoothstep(rim - 0.13, rim - 0.08, far) * (1.0 - vLife.x);
          // It comes quickly and goes slowly, wearing through from its edge as it goes.
          a *= min(1.0, vLife.x * 14.0) * (1.0 - smoothstep(0.35, 1.0, vLife.x)) * 0.94 * vWhere.w * (1.0 - 1.9 * vLife.z);
          a *= 1.0 - smoothstep(0.45, 0.85, vLife.x) * smoothstep(0.25, 1.0, far / rim) * 0.7;
          a *= smoothstep(-0.02, 0.22, vLife.w);
        } else {
          bool leaf = vLife.z < 1.5;
          vec2 q = abs(vAt);
          float shape_ = leaf ? length(vec2(q.x, q.y * 2.1 + 0.5 * q.x * q.x)) : max(q.x * 0.9 + q.y * 0.45, q.y * 1.1);
          a = 1.0 - smoothstep(0.86, 0.94, shape_);
          c = vTint * mix(cool, warm, step(0.0, vAt.y + (leaf ? 0.0 : 0.3 * vAt.x)));
          c *= leaf ? 1.0 - 0.4 * smoothstep(0.66, 0.72, shape_) : 1.0 - 0.5 * smoothstep(0.70, 0.76, shape_);
          a *= smoothstep(1.0, 0.85, vLife.x) * smoothstep(0.3, 0.8, vWhere.w);
        }
        if (a < 0.004) discard;
        // The tail lamps shine into it: hot close by, and gone within a few steps.
        float red = distance(vWhere.xyz, uTail.xyz);
        c += (vTint * 0.6 + 0.2) * vec3(1.5, 0.10, 0.045) * uTail.w * (exp(-red * 0.95) + 0.25 * smoothstep(1.9, 1.7, red));
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));

  const mesh = new THREE.Mesh(shape, paint);
  mesh.name = 'dust';
  // (The puffs are wherever the car has been, which the mesh's own bounds know nothing of.)
  mesh.frustumCulled = false;
  mesh.visible = false;
  // (Over the ground and the road's own marks, whatever order the see-through things are drawn in.)
  mesh.renderOrder = 2;

  const kept = new Float32Array(most * KEPT);
  let live = 0;
  /** Puffs owed by each wheel: a part of one is carried to the next frame. */
  let owed = 0;
  let leaves = 0;
  let left = true;
  const before = { x: 0, z: 0, known: false };
  // (Its own run of chance, so a slide makes the same dust each time it is played for a picture.)
  let seed = 9151;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /** A place for one more. (With every place taken, the one nearest its end is the one that goes: it is nearly gone already.) */
  const room = (): number => {
    if (live < most) return live++ * KEPT;
    let at = 0;
    for (let i = 1; i < most; i++) if (kept[i * KEPT + 6] / kept[i * KEPT + 7] > kept[at * KEPT + 6] / kept[at * KEPT + 7]) at = i;
    return at * KEPT;
  };
  const mixed = new THREE.Color();
  const gloom = new THREE.Color();
  const GLOOM = new THREE.Color().setRGB(0.52, 0.50, 0.68);
  const SNOWY = new THREE.Color(0xe6ebf5);
  /** One wheel's one puff, leaf or stone. `side` is the wheel, `hard` how hard it was thrown, 0 to 1. */
  const thrown = (drive: LabDrive, what: number, side: number, hard: number, vx: number, vz: number, kicks: number, on: LiesThere | undefined) => {
    const k = room();
    const sin = Math.sin(drive.heading);
    const cos = Math.cos(drive.heading);
    // Behind the wheel a little, and scattered. (Forward is (-sin, -cos) and left is (-cos, sin).)
    const back = BACK + 0.2 + chance() * 0.3;
    kept[k] = drive.x + sin * back - cos * side + (chance() - 0.5) * 0.3;
    kept[k + 1] = drive.y + (what === PUFF ? 0.12 + chance() * 0.14 : 0.06);
    kept[k + 2] = drive.z + cos * back + sin * side + (chance() - 0.5) * 0.3;
    // It is thrown along with the car a little way, and up, and then hangs.
    const along = what === PUFF ? 0.30 * hard + 0.12 : what === LEAF ? 0.45 + 0.2 * chance() : 0.35 + 0.45 * chance();
    const wild = what === PUFF ? 0.7 : 3.2;
    kept[k + 3] = vx * along + (chance() - 0.5) * wild;
    kept[k + 4] = what === PUFF ? (0.5 + chance() * 1.1) * (0.6 + 0.6 * hard) : (what === LEAF ? 1.4 : 1.8) + chance() * 2.4;
    kept[k + 5] = vz * along + (chance() - 0.5) * wild;
    kept[k + 6] = 0;
    kept[k + 7] = what === PUFF ? (0.55 + 0.5 * hard + chance() * 0.5) * (1 + 0.5 * dust.thick) : what === LEAF ? 1.1 + chance() * 0.9 : 0.75;
    kept[k + 8] = what === PUFF ? (0.7 + 0.95 * hard + chance() * chance() * (0.5 + 1.5 * hard)) * (1 + 0.75 * dust.thick) : what === LEAF ? 0.12 + chance() * 0.12 : 0.05 + chance() * chance() * 0.10;
    kept[k + 9] = chance();
    // (A puff that was hardly thrown is a thin one: that is told by the part of a whole number over PUFF.)
    kept[k + 10] = what === PUFF ? 0.2 * (1 - hard) * (kicks > 0 ? 0.5 : 1) : what;
    mixed.copy(dust.colour);
    if (what === LEAF) mixed.copy(LEAVES[seasonNow.toArray().indexOf(Math.max(...seasonNow.toArray()))][chance() < 0.5 ? 0 : 1]);
    else if (kicks > 0) mixed.lerp(SNOWY, Math.min(1, kicks));
    if (what === STONE) mixed.multiplyScalar(0.55 + 0.3 * chance());
    // (In the shade of trees and, in the evening, of the houses it is as cool as the road is there.)
    mixed.lerp(gloom.copy(mixed).multiply(GLOOM), on?.shade ?? 0);
    mixed.toArray(kept, k + 11);
    kept[k + 14] = drive.y;
  };

  const update = (drive: LabDrive, dt: number, kicks = 0, on?: LiesThere) => {
    // What the ground gives: in a slide much, and at speed a little of it where it is dry and loose.
    const quick = Math.min(1, Math.max(0, (Math.abs(drive.speed) - 7) / 16));
    const loose = kicks < 0 ? 0 : Math.max(drive.sliding, kicks * 0.42 * Math.min(1, Math.max(0, (Math.abs(drive.speed) - 3) / 9)), (0.12 + 0.22 * (on?.loose ?? 0)) * quick * Math.min(1, 3 * (on?.loose ?? 0)));
    const wanted = loose > FROM;
    const leafy = kicks < 0 ? 0 : (on?.leaves ?? 0) * Math.max(quick, drive.sliding);
    if (!live && !wanted && leafy < 0.05) {
      before.known = false;
      owed = 0;
      return;
    }
    if (dt <= 0) return;
    // How the car is moving over the ground, from where it was a frame ago (nothing, if it has just been put here).
    let vx = before.known ? (drive.x - before.x) / dt : 0;
    let vz = before.known ? (drive.z - before.z) / dt : 0;
    if (Math.hypot(vx, vz) > 60) vx = vz = 0;
    before.x = drive.x;
    before.z = drive.z;
    before.known = true;

    if (wanted) {
      const hard = Math.min(1, (loose - FROM) / (0.7 - FROM));
      owed += RATE * 2 * (1 + 0.9 * dust.thick) * Math.max(hard, 0.72 * quick) * dt;
      while (owed >= 1) {
        owed -= 1;
        const side = left ? ASIDE : -ASIDE;
        left = !left;
        thrown(drive, PUFF, side, hard, vx, vz, kicks, on);
        if (on && hard > 0.35 && chance() < 0.6 * hard) thrown(drive, STONE, side, hard, vx, vz, kicks, on);
      }
    }
    if (leafy > 0.05) {
      leaves += 34 * leafy * dt;
      for (; leaves >= 1; leaves -= 1) thrown(drive, LEAF, (chance() - 0.5) * 2 * ASIDE, 1, vx, vz, 0, on);
    }
    const lamps = Math.max(carLights.uBrake.value, 0.2 * airUniforms.uLamp.value * (1 + airUniforms.uNight.value));
    tail.value.set(drive.x + Math.sin(drive.heading) * 2.2, drive.y + 0.75, drive.z + Math.cos(drive.heading) * 2.2, lamps * (0.55 + 0.45 * Math.max(airUniforms.uGolden.value, airUniforms.uNight.value)));

    const slows = Math.exp(-dt * 2.6);
    for (let i = 0; i < live; i++) {
      const k = i * KEPT;
      kept[k + 6] += dt;
      if (kept[k + 6] >= kept[k + 7]) {
        // Gone: the last one takes its place, and is looked at next.
        live--;
        kept.copyWithin(k, live * KEPT, live * KEPT + KEPT);
        i--;
        continue;
      }
      const what = kept[k + 10];
      kept[k] += kept[k + 3] * dt;
      kept[k + 1] += kept[k + 4] * dt;
      kept[k + 2] += kept[k + 5] * dt;
      if (what === STONE) kept[k + 4] -= 9.8 * dt;
      else {
        kept[k + 3] *= slows;
        kept[k + 4] = kept[k + 4] * slows - (what === LEAF ? 2.2 * dt : 0);
        kept[k + 5] *= slows;
      }
      // A stone that comes down hops once more, lower; a leaf stays where it falls.
      if (what > 0.5 && kept[k + 1] < kept[k + 14] + 0.03) {
        kept[k + 1] = kept[k + 14] + 0.03;
        kept[k + 4] = what === STONE ? Math.abs(kept[k + 4]) * 0.3 : 0;
        kept[k + 3] *= 0.5;
        kept[k + 5] *= 0.5;
      }
      const through = kept[k + 6] / kept[k + 7];
      // It grows fast at first and then slowly.
      const across = what < 0.5 ? kept[k + 8] * (0.25 + 0.75 * (1 - (1 - through) * (1 - through))) : kept[k + 8];
      places.setXYZW(i, kept[k], kept[k + 1], kept[k + 2], across);
      lives.setXYZW(i, through, kept[k + 9], what, kept[k + 1] - kept[k + 14]);
      tints.setXYZ(i, kept[k + 11], kept[k + 12], kept[k + 13]);
    }
    shape.instanceCount = live;
    mesh.visible = live > 0;
    if (live) places.needsUpdate = lives.needsUpdate = tints.needsUpdate = true;
  };

  const puff = (x: number, y: number, z: number, big = 1.6) => {
    // It spreads a little each way and rises, and is seen from the next frame's update on.
    kept.set([x, y, z, (chance() - 0.5) * 1.6, 0.7 + chance() * 1.2, (chance() - 0.5) * 1.6, 0, 0.8 + chance() * 0.5, big, chance(), PUFF, ...dust.colour.toArray(), y - 0.3], room());
  };

  const dust: Dust = { mesh, update, puff, thick: 0, colour: new THREE.Color(0xe0cda6) };
  return dust;
}
