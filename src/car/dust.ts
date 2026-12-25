import * as THREE from 'three';
import { inAir } from '../look/air';
import type { LabDrive } from './labDrive';

/**
 * The dust a sliding car kicks up: pale, earth-coloured puffs from the two rear wheels while the tyres are past their
 * grip (the drive's `sliding`), which grow, rise a little and fade. Drawn as the rest of the picture is drawn: each
 * puff is a flat round shape with a lumpy edge, in two tones with a hard line between them, and not a cloud of specks.
 *
 * All the puffs are one mesh and one draw call: a square drawn once for each, turned to face the eye where it is
 * drawn. Nothing is made while it runs, and with no puff in the air it is not drawn and its update does nothing.
 */
export interface Dust {
  /** Goes in the scene the car is in, at the scene's own origin. */
  mesh: THREE.Mesh;
  /** Once a frame, after the drive has moved the car. */
  /** `kicks` is what the ground itself gives up at speed, sliding or not: 0 for a dirt road, 1 for snow, less than 0 for water, which gives none. */
  update(drive: LabDrive, dt: number, kicks?: number): void;
  /** One puff from something other than the wheels: where a thing was broken. `big` is how far across it ends, metres. */
  puff(x: number, y: number, z: number, big?: number): void;
  /** A slide that is held makes thick smoke: 0 the dust as it always was .. 1 more puffs, bigger, that hang longer. (Set by the rich look.) */
  thick: number;
}

/** Where the rear wheels are from the car's middle: back, and to each side. */
const BACK = 1.28;
const ASIDE = 0.74;
/** Puffs a second from each wheel in a full slide, and how far the tyres must be past their grip for any. */
const RATE = 20;
const FROM = 0.12;
/** What is kept for each puff: where it is (3), how it is moving (3), its age, how long it lasts, how big it ends, and a number of its own. */
const KEPT = 10;

export function makeDust(most = 96): Dust {
  const square = new THREE.PlaneGeometry(1, 1);
  const shape = new THREE.InstancedBufferGeometry();
  shape.index = square.index;
  shape.setAttribute('position', square.getAttribute('position'));
  /** Each puff's middle and how far across it is; then how far through its life it is, and its own number. */
  const places = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const lives = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('puff', places);
  shape.setAttribute('life', lives);
  shape.instanceCount = 0;

  const paint = inAir(new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        // The road's own dry earth, a good deal paler, and the same a little darker for the side away from the sun.
        pale: { value: new THREE.Color(0xe9d9b8) },
        shade: { value: new THREE.Color(0xc4ab85) },
      },
    ]),
    vertexShader: /* glsl */ `
      attribute vec4 puff;
      attribute vec2 life;
      varying vec2 vAt;
      varying vec2 vLife;
      varying float vNear;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vAt = position.xy * 2.0;
        vLife = life;
        // The square stands where its puff is and faces the eye.
        vec4 mvPosition = modelViewMatrix * vec4(puff.xyz, 1.0);
        // (A puff the eye is about to pass through thins out, so the trail does not wall off the view from behind the car.)
        vNear = smoothstep(1.2, 4.5, -mvPosition.z);
        mvPosition.xy += position.xy * puff.w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 pale;
      uniform vec3 shade;
      varying vec2 vAt;
      varying vec2 vLife;
      varying float vNear;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        // A round shape with a few soft lobes, different for each puff, so that it is a drawn puff and not a disc.
        float turn = atan(vAt.y, vAt.x) + vLife.y * 6.2832;
        float rim = 0.84 + 0.09 * sin(turn * 5.0) + 0.06 * sin(turn * 3.0 + vLife.y * 40.0);
        float far = length(vAt);
        float inside = 1.0 - smoothstep(rim - 0.07, rim, far);
        // Lit from the upper left, as everything here is: the shade is a crescent along the lower right.
        float dark = smoothstep(0.80, 0.84, length(vAt - vec2(-0.27, 0.31)) / rim);
        // It comes quickly and goes slowly.
        float seen = min(1.0, vLife.x * 9.0) * pow(1.0 - vLife.x, 1.2) * 0.86 * vNear;
        gl_FragColor = vec4(mix(mix(pale, shade, dark), mix(vec3(0.80, 0.84, 0.92), vec3(0.50, 0.58, 0.74), dark), uSeason.w) * mix(vec3(1.0), mix(vec3(1.0, 0.74, 0.55), vec3(1.0, 0.88, 0.84), uSeason.w), uGolden * (1.0 - uNight)) * mix(vec3(1.0), vec3(0.36, 0.44, 0.70), uNight), inside * seen);
        if (gl_FragColor.a < 0.004) discard;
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
  let left = true;
  const before = { x: 0, z: 0, known: false };
  // (Its own run of chance, so a slide makes the same dust each time it is played for a picture.)
  let seed = 9151;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const update = (drive: LabDrive, dt: number, kicks = 0) => {
    const loose = kicks < 0 ? 0 : Math.max(drive.sliding, kicks * 0.42 * Math.min(1, Math.max(0, (Math.abs(drive.speed) - 3) / 9)));
    const wanted = loose > FROM;
    if (!live && !wanted) {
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
      owed += RATE * 2 * (1 + 0.9 * dust.thick) * Math.min(1, (loose - FROM) / (0.7 - FROM)) * dt;
      const sin = Math.sin(drive.heading);
      const cos = Math.cos(drive.heading);
      while (owed >= 1) {
        owed -= 1;
        let at = live;
        if (live < most) live++;
        else {
          // (With every place taken, the puff nearest its end is the one that goes: it is nearly gone already.)
          at = 0;
          for (let i = 1; i < most; i++) if (kept[i * KEPT + 6] / kept[i * KEPT + 7] > kept[at * KEPT + 6] / kept[at * KEPT + 7]) at = i;
        }
        const side = left ? ASIDE : -ASIDE;
        left = !left;
        const k = at * KEPT;
        // Behind the wheel a little, and scattered. (Forward is (-sin, -cos) and left is (-cos, sin).)
        const back = BACK + 0.2 + chance() * 0.3;
        kept[k] = drive.x + sin * back - cos * side + (chance() - 0.5) * 0.3;
        kept[k + 1] = drive.y + 0.16 + chance() * 0.14;
        kept[k + 2] = drive.z + cos * back + sin * side + (chance() - 0.5) * 0.3;
        // It is thrown along with the car a little way, and up, and then hangs.
        kept[k + 3] = vx * 0.16 + (chance() - 0.5) * 0.7;
        kept[k + 4] = 0.8 + chance() * 1.1;
        kept[k + 5] = vz * 0.16 + (chance() - 0.5) * 0.7;
        kept[k + 6] = 0;
        kept[k + 7] = (0.75 + chance() * 0.45) * (1 + 0.5 * dust.thick);
        kept[k + 8] = (1.3 + chance() * chance() * 1.6) * (1 + 0.75 * dust.thick);
        kept[k + 9] = chance();
      }
    }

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
      kept[k] += kept[k + 3] * dt;
      kept[k + 1] += kept[k + 4] * dt;
      kept[k + 2] += kept[k + 5] * dt;
      kept[k + 3] *= slows;
      kept[k + 4] *= slows;
      kept[k + 5] *= slows;
      const through = kept[k + 6] / kept[k + 7];
      // It grows fast at first and then slowly.
      const across = kept[k + 8] * (0.25 + 0.75 * (1 - (1 - through) * (1 - through)));
      places.setXYZW(i, kept[k], kept[k + 1], kept[k + 2], across);
      lives.setXY(i, through, kept[k + 9]);
    }
    shape.instanceCount = live;
    mesh.visible = live > 0;
    if (live) places.needsUpdate = lives.needsUpdate = true;
  };

  const puff = (x: number, y: number, z: number, big = 1.6) => {
    let at = live;
    if (live < most) live++;
    else {
      at = 0;
      for (let i = 1; i < most; i++) if (kept[i * KEPT + 6] / kept[i * KEPT + 7] > kept[at * KEPT + 6] / kept[at * KEPT + 7]) at = i;
    }
    // It spreads a little each way and rises, and is seen from the next frame's update on.
    kept.set([x, y, z, (chance() - 0.5) * 1.6, 0.7 + chance() * 1.2, (chance() - 0.5) * 1.6, 0, 0.8 + chance() * 0.5, big, chance()], at * KEPT);
  };

  const dust: Dust = { mesh, update, puff, thick: 0 };
  return dust;
}
