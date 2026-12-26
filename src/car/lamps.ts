import * as THREE from 'three';
import { lamplight } from '../look/lamplight';
import { carLights } from './car';

/**
 * The car's lamps, as light in the world: the head lamps' beam on the road ahead, the glow at each lamp, and the red
 * lines the tail lamps leave in the air when the tail swings.
 *
 * The beam is the one real lamp the night can afford (a spot light with no shadows of its own): it is what makes a
 * house front, a barrel or a person come up out of the dark as the car turns toward them, which no painted patch on
 * the road could do. It is only in the scene while it is lit, so by day nothing pays for it. But a lamp that low
 * hardly lights the flat road it skims, so the road has a painted patch as well: the cone, laid on the ground ahead
 * as a film would paint it, with a hard-edged bright middle and a soft skirt, bent over the land it lies on.
 *
 * The glows and the tail's lines are two small things to draw. A line is the path a tail lamp has just taken, a
 * quarter of a second of it: straight behind the lamp when the car runs straight, and so not seen, and drawn across
 * the picture when the car slides or turns hard. That is the smear a long exposure gives a tail lamp in a bend.
 *
 * None of this is in the car's own group: the garage shows the same car indoors, where its lamps are its own affair.
 * It goes in the scene the car drives in, and is put where the car is each frame.
 *
 * In the valley there is neither the lamp nor the patch: there every paint knows the two lamps by itself (look/lamplight.ts),
 * and here they are only told where the car is.
 */
export interface CarLamps {
  group: THREE.Group;
  /**
   * Once a frame, after the car has been put where it is. `lit` is how far the lamps are on (0 by day .. 1), `night`
   * how dark it is, `brake` how hard the car is braking and `swing` how far its tail is out (both 0 to 1). `turn` is how far the lamps look aside, radians to the left.
   */
  update(dt: number, car: THREE.Object3D, lit: number, night: number, brake: number, swing: number, turn?: number): void;
  /** The colour of the head lamps (the garage sells yellow ones). */
  colour: THREE.Color;
  /** Everything out at once, the brake's light with it: the car has gone indoors. */
  off(): void;
}

/** Where the lamps are in the car's own frame (its nose toward -z): the two pairs of tail lamps as one each side, and the head lamps. */
const TAIL = [new THREE.Vector3(-0.565, 0.766, 2.13), new THREE.Vector3(0.565, 0.766, 2.13)];
const HEAD = [new THREE.Vector3(-0.6, 0.6, -2.12), new THREE.Vector3(0.6, 0.6, -2.12)];
/** How many places a tail lamp's line remembers, and how often it takes a new one, seconds. */
const KEPT = 14;
const WHITE = new THREE.Color(0xffffff);
const EVERY = 1 / 60;
const UP = new THREE.Vector3(0, 1, 0);
/** How bright the valley's own head lamps are: the day's sun, square on a thing, is 1.4. */
const BEAM = 2.1;

/** The painted cone on the road: where it begins ahead of the car's middle, how long it is, and how many places across and along it is bent to the land. */
const CONE = { from: 2.6, long: 23, near: 1.25, far: 5.2, across: 5, along: 8 };

/** How hard a car is braking, 0 to 1: it is losing speed faster than lifting off alone would lose it. */
export function braking(drive: { speed: number; lean: { fore: number } }): number {
  return Math.abs(drive.speed) > 0.8 ? Math.min(1, Math.max(0, (-drive.lean.fore - 0.42) / 0.25)) : 0;
}
/** How far a car's tail is out, 0 to 1: it is going somewhere other than where its nose points. */
export function swinging(drive: { speed: number; slip: number; going?: number }): number {
  return Math.min(1, Math.abs(drive.slip) / 0.3) * Math.min(1, (drive.going ?? Math.abs(drive.speed)) / 6);
}

/** `ground` is how high the land stands at a place, for the cone on the road to lie on. `beams`: whether there is the real lamp as well, or only what is painted. */
export function makeCarLamps(ground: (x: number, z: number) => number = () => 0, beams = true): CarLamps {
  const group = new THREE.Group();
  group.name = 'Car_Lamps';
  const colour = new THREE.Color(0xffe6b0);

  // ---- The beam.
  // (It reaches a few houses and no further: it throws no shadows, so what it reached behind a house would be lit too.)
  const beam = new THREE.SpotLight(colour, 0, 38, 0.5, 0.55, 1.0);
  beam.visible = false;
  if (beams) group.add(beam, beam.target);

  // ---- The cone on the road: a strip of ground ahead of the car, redrawn where the car is each frame it is lit.
  const coneShape = new THREE.PlaneGeometry(1, 1, CONE.across - 1, CONE.along - 1);
  const coneAt = coneShape.getAttribute('position') as THREE.BufferAttribute;
  coneAt.setUsage(THREE.DynamicDrawUsage);
  const coneUniforms = { uCone: { value: new THREE.Color() } };
  const cone = new THREE.Mesh(
    coneShape,
    new THREE.ShaderMaterial({
      name: 'Lamp_Cone',
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      // (Just over the ground it lies on, and over the walkways' stones.)
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      uniforms: coneUniforms,
      vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform vec3 uCone;
        varying vec2 vAt;
        void main() {
          // Two lamps: two lobes side by side that run into one a little way out.
          float across = abs(vAt.x * 2.0 - 1.0);
          float split = mix(0.34, 0.0, smoothstep(0.0, 0.3, vAt.y));
          float lobe = 1.0 - smoothstep(0.34, 1.0, abs(across - split));
          float along = smoothstep(0.0, 0.07, vAt.y) * pow(1.0 - vAt.y, 1.25);
          float soft = lobe * along;
          // The bright middle has an edge, as a painted light has; the skirt round it has none.
          float hard = smoothstep(0.30, 0.34, soft);
          gl_FragColor = vec4(uCone * (0.25 * soft + 0.13 * hard), 1.0);
        }`,
    })
  );
  cone.name = 'Lamp_Cone';
  cone.frustumCulled = false;
  cone.renderOrder = 3;
  cone.visible = false;
  group.add(cone);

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
          // (Some way toward the eye, so that the lamp's own glass and the wing over it do not cut it in pieces.)
          seen.xyz *= 1.0 - 0.6 / max(length(seen.xyz), 1.2);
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
    off() {
      braked = carLights.uBrake.value = trailUniforms.uTrail.value = 0;
      beam.visible = cone.visible = glows.visible = trails.visible = known = false;
      lamplight.uBeamAt.value.w = 0;
    },
    update(dt, car, lit, night, brake, swing, turn = 0) {
      // (The brake comes on at once and goes off a little slower, as a filament does.)
      braked += (brake - braked) * Math.min(1, dt * (brake > braked ? 30 : 9));
      carLights.uBrake.value = braked;
      const on = lit > 0.01;
      const any = on || braked > 0.02;
      beam.visible = cone.visible = on && beams;
      if (!beams) lamplight.uBeamAt.value.w = 0;
      glows.visible = any;
      if (!any && !trails.visible) {
        known = false;
        return;
      }
      car.updateMatrixWorld();

      // ---- The beam: from the nose, down the road. Half on at dusk, full at night.
      if (on) {
        nose.set(0, 0.62, (car.userData.beamFrom as number | undefined) ?? -1.9).applyMatrix4(car.matrixWorld);
        ahead.set(0, -0.15, -24).applyMatrix4(car.matrixWorld);
        if (!beams) {
          // (In the evening they are lit and light next to nothing yet, as it is at that hour.)
          lamplight.uBeamAt.value.set(nose.x, nose.y, nose.z, BEAM * lit * (0.16 + 0.84 * night * night));
          ahead.sub(nose).applyAxisAngle(UP, turn).normalize();
          lamplight.uBeamWay.value.copy(ahead);
          lamplight.uBeamTint.value.copy(colour).lerp(WHITE, 0.3);
        }
        beam.position.copy(nose);
        beam.target.position.copy(ahead);
        beam.target.updateMatrixWorld();
        beam.color.copy(colour);
        beam.intensity = 210 * lit * (0.3 + 0.7 * night);
        if (beams) {
          // The cone: each of its places is set on the land ahead, a hand above it.
          // (Paler than the lamp itself: the town's lanterns are amber, and the car's light on the road should not be taken for theirs.)
          coneUniforms.uCone.value.copy(colour).lerp(WHITE, 0.4).multiplyScalar(lit * (0.4 + 0.6 * night));
          for (let j = 0; j < CONE.along; j++) {
            const t = j / (CONE.along - 1);
            const half = CONE.near + (CONE.far - CONE.near) * t;
            for (let i = 0; i < CONE.across; i++) {
              at.set(((i / (CONE.across - 1)) * 2 - 1) * half, 0, -(CONE.from + CONE.long * t)).applyMatrix4(car.matrixWorld);
              // (PlaneGeometry counts its rows from the top: the far end first.)
              coneAt.setXYZ((CONE.along - 1 - j) * CONE.across + i, at.x, ground(at.x, at.z) + 0.05, at.z);
            }
          }
          coneAt.needsUpdate = true;
        }
      }

      // ---- The glows.
      const dusk = lit * (0.35 + 0.65 * night);
      for (let i = 0; i < 2; i++) {
        at.copy(TAIL[i]).applyMatrix4(car.matrixWorld);
        places.setXYZW(i, at.x, at.y, at.z, 0.62 + 0.5 * braked);
        tints.setXYZW(i, 1, 0.07, 0.03, Math.max(0.5 * dusk, 0.25 * braked) + 0.7 * braked * (0.4 + 0.6 * night));
        at.copy(HEAD[i]);
        const up = car.userData.lampAt as readonly [number, number, number] | undefined;
        if (up) at.set(Math.sign(at.x) * up[0], up[1], -up[2] - 0.05);
        at.applyMatrix4(car.matrixWorld);
        places.setXYZW(2 + i, at.x, at.y, at.z, 0.95);
        tints.setXYZW(2 + i, colour.r, colour.g, colour.b, 0.9 * dusk);
      }
      places.needsUpdate = tints.needsUpdate = true;

      // ---- The lines: only at dusk and after, and only while the tail is swinging or the brake is on.
      // (Without the beam the picture is a quieter one, and so are they: a stroke of light and not a rail.)
      const drawn = dusk * Math.min(1, swing * 1.6 + 0.5 * braked) * (beams ? 1 : 0.55);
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
