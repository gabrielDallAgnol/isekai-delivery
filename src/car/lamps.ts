import * as THREE from 'three';
import { carLights } from './car';

/**
 * The car's lamps, as light in the world: the head lamps' beam on the road ahead, the glow at each lamp, and the red
 * lines the tail lamps leave in the air when the tail swings.
 *
 * The beam is the one real lamp the night can afford (a spot light with no shadows of its own): it is what makes a
 * house front, a barrel or a person come up out of the dark as the car turns toward them, which no painted patch on
 * the road could do. It is only in the scene while it is lit, so by day nothing pays for it.
 *
 * The glows and the tail's lines are two small things to draw. A line is the path a tail lamp has just taken, a
 * quarter of a second of it: straight behind the lamp when the car runs straight, and so not seen, and drawn across
 * the picture when the car slides or turns hard. That is the smear a long exposure gives a tail lamp in a bend.
 *
 * None of this is in the car's own group: the garage shows the same car indoors, where its lamps are its own affair.
 * It goes in the scene the car drives in, and is put where the car is each frame.
 */
export interface CarLamps {
  group: THREE.Group;
  /**
   * Once a frame, after the car has been put where it is. `lit` is how far the lamps are on (0 by day .. 1), `night`
   * how dark it is, `brake` how hard the car is braking and `swing` how far its tail is out (both 0 to 1).
   */
  update(dt: number, car: THREE.Object3D, lit: number, night: number, brake: number, swing: number): void;
  /** The colour of the head lamps (the garage sells yellow ones). */
  colour: THREE.Color;
}

/** Where the lamps are in the car's own frame (its nose toward -z): the two pairs of tail lamps as one each side, and the head lamps. */
const TAIL = [new THREE.Vector3(-0.565, 0.766, 2.13), new THREE.Vector3(0.565, 0.766, 2.13)];
const HEAD = [new THREE.Vector3(-0.6, 0.6, -2.12), new THREE.Vector3(0.6, 0.6, -2.12)];
/** How many places a tail lamp's line remembers, and how often it takes a new one, seconds. */
const KEPT = 14;
const EVERY = 1 / 60;

export function makeCarLamps(): CarLamps {
  const group = new THREE.Group();
  group.name = 'Car_Lamps';
  const colour = new THREE.Color(0xffe6b0);

  // ---- The beam.
  const beam = new THREE.SpotLight(colour, 0, 64, 0.5, 0.55, 1.0);
  beam.visible = false;
  group.add(beam, beam.target);

  // ---- The glow at each lamp: a round soft shape that faces the eye, two red and two pale.
  const square = new THREE.PlaneGeometry(1, 1);
  const glowShape = new THREE.InstancedBufferGeometry();
  glowShape.index = square.index;
  glowShape.setAttribute('position', square.getAttribute('position'));
  /** Each glow's middle and how far across it is; then its colour and how strong it is. */
  const places = new THREE.InstancedBufferAttribute(new Float32Array(4 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const tints = new THREE.InstancedBufferAttribute(new Float32Array(4 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  glowShape.setAttribute('place', places);
  glowShape.setAttribute('tint', tints);
  glowShape.instanceCount = 4;
  const glows = new THREE.Mesh(
    glowShape,
    new THREE.ShaderMaterial({
      name: 'Lamp_Glow',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec4 place;
        attribute vec4 tint;
        varying vec2 vAt;
        varying vec4 vTint;
        void main() {
          vAt = position.xy * 2.0;
          vTint = tint;
          vec4 seen = viewMatrix * vec4(place.xyz, 1.0);
          // (A little toward the eye, so that the lamp's own glass does not cut it in half.)
          seen.xyz *= 1.0 - 0.12 / max(length(seen.xyz), 0.5);
          seen.xy += position.xy * place.w;
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying vec4 vTint;
        void main() {
          float far = length(vAt);
          // A small hard middle, and light falling away round it.
          float a = 0.55 * pow(max(1.0 - far, 0.0), 2.2) + 0.45 * (1.0 - smoothstep(0.16, 0.22, far));
          gl_FragColor = vec4(vTint.rgb * a * vTint.a, 1.0);
        }`,
    })
  );
  glows.name = 'Lamp_Glow';
  glows.frustumCulled = false;
  glows.renderOrder = 4;
  glows.visible = false;
  group.add(glows);

  // ---- The tail lamps' lines: two ribbons standing on edge, each the last places of one lamp.
  const ribbon = new THREE.BufferGeometry();
  const spots = new THREE.BufferAttribute(new Float32Array(2 * KEPT * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const along = new Float32Array(2 * KEPT * 2 * 2);
  const ribbonIndex: number[] = [];
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < KEPT; i++) {
      const at = (side * KEPT + i) * 2;
      along.set([i / (KEPT - 1), -1, i / (KEPT - 1), 1], at * 2);
      if (i < KEPT - 1) ribbonIndex.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    }
  }
  ribbon.setAttribute('position', spots);
  ribbon.setAttribute('along', new THREE.BufferAttribute(along, 2));
  ribbon.setIndex(ribbonIndex);
  const trailUniforms = { uTrail: { value: 0 } };
  const trails = new THREE.Mesh(
    ribbon,
    new THREE.ShaderMaterial({
      name: 'Tail_Lines',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: trailUniforms,
      vertexShader: 'attribute vec2 along; varying vec2 vAlong; void main() { vAlong = along; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTrail;
        varying vec2 vAlong;
        void main() {
          // Brightest at the lamp, thinning to a point: a stroke of the brush, with a hot middle.
          float thin = 1.0 - vAlong.x;
          float edge = 1.0 - smoothstep(thin * 0.55, thin, abs(vAlong.y));
          float hot = 1.0 - smoothstep(0.0, thin * 0.45, abs(vAlong.y));
          gl_FragColor = vec4((vec3(1.0, 0.06, 0.03) * edge + vec3(0.5, 0.3, 0.12) * hot * thin) * thin * uTrail, 1.0);
        }`,
    })
  );
  trails.name = 'Tail_Lines';
  trails.frustumCulled = false;
  trails.renderOrder = 4;
  trails.visible = false;
  group.add(trails);
  /** The last places of each tail lamp, newest first, and where the car was when the newest was taken. */
  const kept = new Float32Array(2 * KEPT * 3);
  let known = false;
  let owed = 0;

  const at = new THREE.Vector3();
  const nose = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  let braked = 0;

  return {
    group,
    colour,
    update(dt, car, lit, night, brake, swing) {
      // (The brake comes on at once and goes off a little slower, as a filament does.)
      braked += (brake - braked) * Math.min(1, dt * (brake > braked ? 30 : 9));
      carLights.uBrake.value = braked;
      const on = lit > 0.01;
      const any = on || braked > 0.02;
      beam.visible = on;
      glows.visible = any;
      if (!any && !trails.visible) {
        known = false;
        return;
      }
      car.updateMatrixWorld();

      // ---- The beam: from the nose, down the road. Half on at dusk, full at night.
      if (on) {
        nose.set(0, 0.62, -1.9).applyMatrix4(car.matrixWorld);
        ahead.set(0, -0.15, -24).applyMatrix4(car.matrixWorld);
        beam.position.copy(nose);
        beam.target.position.copy(ahead);
        beam.target.updateMatrixWorld();
        beam.color.copy(colour);
        beam.intensity = 210 * lit * (0.3 + 0.7 * night);
      }

      // ---- The glows.
      const dusk = lit * (0.35 + 0.65 * night);
      for (let i = 0; i < 2; i++) {
        at.copy(TAIL[i]).applyMatrix4(car.matrixWorld);
        places.setXYZW(i, at.x, at.y, at.z, 0.62 + 0.5 * braked);
        tints.setXYZW(i, 1, 0.07, 0.03, Math.max(0.5 * dusk, 0.25 * braked) + 0.7 * braked * (0.4 + 0.6 * night));
        at.copy(HEAD[i]).applyMatrix4(car.matrixWorld);
        places.setXYZW(2 + i, at.x, at.y, at.z, 0.95);
        tints.setXYZW(2 + i, colour.r, colour.g, colour.b, 0.9 * dusk);
      }
      places.needsUpdate = tints.needsUpdate = true;

      // ---- The lines: only at dusk and after, and only while the tail is swinging or the brake is on.
      const drawn = dusk * Math.min(1, swing * 1.6 + 0.5 * braked);
      trailUniforms.uTrail.value += (drawn - trailUniforms.uTrail.value) * Math.min(1, dt * 6);
      trails.visible = trailUniforms.uTrail.value > 0.01;
      owed += dt;
      at.copy(TAIL[0]).applyMatrix4(car.matrixWorld);
      // (Put somewhere new, the lines start again from there.)
      const fresh = !known || Math.hypot(kept[0] - at.x, kept[2] - at.z) > 6;
      if (fresh || owed >= EVERY) {
        owed = 0;
        for (let side = 0; side < 2; side++) {
          at.copy(TAIL[side]).applyMatrix4(car.matrixWorld);
          const from = side * KEPT * 3;
          if (!fresh) kept.copyWithin(from + 3, from, from + (KEPT - 1) * 3);
          for (let i = 0; i < (fresh ? KEPT : 1); i++) {
            kept[from + i * 3] = at.x;
            kept[from + i * 3 + 1] = at.y;
            kept[from + i * 3 + 2] = at.z;
          }
        }
        known = true;
      }
      if (trails.visible) {
        for (let side = 0; side < 2; side++) {
          at.copy(TAIL[side]).applyMatrix4(car.matrixWorld);
          for (let i = 0; i < KEPT; i++) {
            const k = (side * KEPT + i) * 3;
            // (The first place is the lamp itself, wherever it is this frame.)
            if (i) at.set(kept[k], kept[k + 1], kept[k + 2]);
            spots.setXYZ((side * KEPT + i) * 2, at.x, at.y - 0.085, at.z);
            spots.setXYZ((side * KEPT + i) * 2 + 1, at.x, at.y + 0.085, at.z);
          }
        }
        spots.needsUpdate = true;
      }
    },
  };
}
