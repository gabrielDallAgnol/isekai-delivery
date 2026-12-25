import * as THREE from 'three';
import { AIR_PARS, airUniforms } from './air';
import { seasonNow, seasonNumber } from './season';
import type { Paddy } from './water';

/**
 * What the season lets fall: petals in spring, leaves in autumn, snow in winter. Drawn as flat painted shapes that
 * turn over as they come down, in a block of air that goes with the camera: what leaves it on one side comes in on
 * the other, so a few hundred are enough wherever you are, and they stand still in the world as you drive through
 * them. One thing to draw, worked out where it is drawn; in summer it is not drawn at all.
 */
export interface Falling {
  mesh: THREE.Mesh;
  update(dt: number, camera: THREE.Camera): void;
}

const BLOCK = new THREE.Vector3(27, 10, 27);

export function makeFalling(most: number): Falling {
  const shape = new THREE.InstancedBufferGeometry();
  const square = new THREE.PlaneGeometry(1, 1);
  shape.index = square.index;
  shape.setAttribute('position', square.getAttribute('position'));
  let seed = 3301;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const own = new Float32Array(most * 4);
  for (let i = 0; i < own.length; i++) own[i] = rand();
  shape.setAttribute('own', new THREE.InstancedBufferAttribute(own, 4));
  shape.instanceCount = most;
  const uniforms = {
    ...airUniforms,
    uBlock: { value: BLOCK },
    uEye: { value: new THREE.Vector3() },
    /** How far everything has come down and been blown along, metres. */
    uGone: { value: new THREE.Vector3() },
    uFallTime: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      name: 'Falling',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 own;
        uniform vec3 uBlock, uEye, uGone;
        uniform float uFallTime;
        uniform vec4 uSeason;
        varying vec2 vAt;
        varying vec3 vOwn;
        varying float vSeen;
        void main() {
          float snow = uSeason.w / max(uSeason.x + uSeason.z + uSeason.w, 1e-3);
          vec3 p = own.xyz * uBlock + uGone * vec3(1.0, 0.7 + 0.6 * own.w, 1.0);
          // Each swings from side to side as it comes.
          float swing = uFallTime * (0.7 + own.w) + own.x * 40.0;
          p.xz += vec2(sin(swing), cos(swing * 0.8 + own.y * 9.0)) * mix(0.55, 0.25, snow);
          p = mod(p - uEye + uBlock * 0.5, uBlock) - uBlock * 0.5;
          // How many there are is how much of the season there is; petals and leaves are fewer than flakes.
          float many = uSeason.x * 0.95 + uSeason.z * 0.42 + uSeason.w;
          float size = step(fract(own.w * 7.31 + own.x), many) * (uSeason.x * 0.125 + uSeason.z * 0.19 + uSeason.w * (0.035 + 0.05 * own.w * own.w));
          // It turns over on two axes; a flake only faces the eye.
          float a = uFallTime * (1.1 + 1.9 * own.w) + own.y * 30.0;
          float b = uFallTime * (0.8 + 1.3 * own.x) + own.z * 30.0;
          vec2 q = position.xy * size;
          vec3 turned = vec3(q.x * cos(a), q.x * sin(a) * sin(b) + q.y * cos(b), q.x * sin(a) * cos(b) - q.y * sin(b));
          vec4 at = viewMatrix * vec4(uEye + p + turned * (1.0 - snow), 1.0);
          at.xy += q * snow;
          vAt = position.xy * 2.0;
          vOwn = own.xyw;
          // (Thin where it would brush the eye, and at the far side of the block.)
          vSeen = smoothstep(0.7, 2.2, -at.z) * (1.0 - smoothstep(0.42, 0.5, length(p.xz / uBlock.xz)));
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying vec3 vOwn;
        varying float vSeen;
        ${AIR_PARS}
        void main() {
          float far = length(vAt);
          vec3 c;
          float cut;
          if (uSeason.w > max(uSeason.x, uSeason.z)) {
            c = vec3(0.97, 0.98, 1.0);
            cut = far - 0.82;
          } else if (uSeason.x > uSeason.z) {
            // A petal: an oval with a nick in its end.
            c = mix(vec3(1.0, 0.80, 0.87), vec3(1.0, 0.66, 0.78), step(0.1, vAt.x * 0.4 - vAt.y * 0.3 + vOwn.x * 0.3));
            cut = max(length(vAt * vec2(1.55, 1.0)) - 0.92, 0.2 - length((vAt - vec2(0.0, 0.98)) * vec2(1.3, 0.8)));
          } else {
            // A leaf: pointed lobes, a darker half, a rib.
            float a = atan(vAt.x, vAt.y);
            c = mix(vec3(0.86, 0.24, 0.10), vec3(0.95, 0.62, 0.16), vOwn.y);
            c *= vAt.x > 0.0 ? 1.0 : 0.76;
            c *= abs(vAt.x) < 0.05 ? 0.7 : 1.0;
            cut = far - (0.42 + 0.5 * pow(abs(cos(a * 2.5)), 1.6) * (0.65 + 0.35 * cos(a)));
          }
          if (cut > 0.0) discard;
          c = mix(c, c * vec3(1.06, 0.86, 0.72), uGolden);
          // (It has no light of its own: at night it is as blue as everything else.)
          c *= mix(vec3(1.0), vec3(0.34, 0.44, 0.74), uNight);
          gl_FragColor = vec4(c, vSeen * 0.95);
          if (gl_FragColor.a < 0.02) discard;
        }`,
    })
  );
  mesh.name = 'Falling';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  const gone = uniforms.uGone.value;
  return {
    mesh,
    update(dt, camera) {
      mesh.visible = seasonNow.y < 0.995;
      if (!mesh.visible) return;
      uniforms.uEye.value.setFromMatrixPosition(camera.matrixWorld);
      uniforms.uFallTime.value += dt;
      gone.y -= dt * seasonNumber(0.75, 0.8, 1.05, 1.0);
      gone.x += dt * seasonNumber(0.9, 0.4, 0.7, 0.45);
      gone.z += dt * seasonNumber(0.35, 0.1, 0.5, 0.2);
    },
  };
}

/** Fireflies over the fields on a summer evening: each keeps to its own few metres of water, and glows and goes out. */
export function fireflies(paddies: Paddy[], most: number): Falling {
  const shape = new THREE.InstancedBufferGeometry();
  const square = new THREE.PlaneGeometry(1, 1);
  shape.index = square.index;
  shape.setAttribute('position', square.getAttribute('position'));
  let seed = 6151;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const home = new Float32Array(most * 4);
  for (let i = 0; i < most; i++) {
    const f = paddies[Math.floor(rand() * paddies.length)];
    home.set([f.x + rand() * f.w, f.y + 0.35 + rand() ** 1.6 * 1.7, f.z + rand() * f.d, rand()], i * 4);
  }
  shape.setAttribute('home', new THREE.InstancedBufferAttribute(home, 4));
  shape.instanceCount = most;
  const uniforms = { uFlyTime: { value: 0 }, uOut: { value: 0 } };
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      name: 'Fireflies',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 home;
        uniform float uFlyTime, uOut;
        varying vec2 vAt;
        varying float vLit;
        void main() {
          float t = uFlyTime * (0.25 + 0.2 * home.w) + home.w * 60.0;
          vec3 p = home.xyz + vec3(sin(t) + 0.4 * sin(t * 2.7), 0.35 * sin(t * 1.6), cos(t * 0.9) + 0.4 * sin(t * 2.1)) * vec3(1.6, 0.6, 1.6);
          vec4 at = viewMatrix * vec4(p, 1.0);
          vLit = uOut * smoothstep(-0.25, 0.75, sin(uFlyTime * (0.9 + 0.6 * home.w) + home.w * 90.0));
          // (Never smaller than can be seen.)
          at.xy += position.xy * (0.13 + 0.009 * max(-at.z, 0.0)) * step(0.01, vLit);
          vAt = position.xy * 2.0;
          vLit *= 1.0 - smoothstep(70.0, 120.0, -at.z);
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying float vLit;
        void main() {
          float far = length(vAt);
          float glow = 0.5 * pow(max(1.0 - far, 0.0), 2.0) + smoothstep(0.24, 0.18, far);
          gl_FragColor = vec4(mix(vec3(0.62, 0.95, 0.22), vec3(1.0, 1.0, 0.62), smoothstep(0.3, 0.0, far)) * glow, vLit);
        }`,
    })
  );
  mesh.name = 'Fireflies';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return {
    mesh,
    update(dt) {
      uniforms.uOut.value = THREE.MathUtils.smoothstep(airUniforms.uGolden.value, 0.6, 1) * seasonNow.y;
      mesh.visible = most > 0 && uniforms.uOut.value > 0;
      uniforms.uFlyTime.value += dt;
    },
  };
}
