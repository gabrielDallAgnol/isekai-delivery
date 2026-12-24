import * as THREE from 'three';
import { AIR_PARS, airUniforms } from './air';
import { SUN_OFFSET } from './daylight';

/**
 * The sky: a dome that goes with the camera, painted by a shader as evolution paints its own (its
 * src/game/world/skyLight.ts and weather.ts), on a fair day with a few clouds. What is left out is the night.
 */
export const skyUniforms = {
  ...airUniforms,
  uSkyHigh: { value: new THREE.Color(0x5f7fb0) },
  uCloud: { value: new THREE.Color(0xe9e6e0) },
  /** The colour an evening sun gives the clouds' undersides. */
  uCloudLit: { value: new THREE.Color(0xffd0a0) },
  /** 0 a few clouds .. 1 covered. */
  uOvercast: { value: 0.25 },
  uSkyTime: { value: 0 },
  /** Where the light comes from, lower than the sun that casts the shadows. */
  uGleam: { value: new THREE.Vector3(SUN_OFFSET.x, 8.5, SUN_OFFSET.z).normalize() },
};

/** `skyNoise(p)`, which the ground uses too, and `skyAt(direction)`: the sky's colour as it is shown. */
export const NOISE_PARS = /* glsl */ `
float skyHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float skyNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x), mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + 1.0), f.x), f.y);
}
`;
export const SKY_PARS = /* glsl */ `
uniform vec3 uSkyHigh;
uniform vec3 uCloud;
uniform vec3 uCloudLit;
uniform float uOvercast;
uniform float uSkyTime;
uniform vec3 uGleam;
${NOISE_PARS}
${AIR_PARS}
vec3 skyAt(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(airAt(d), uSkyHigh, pow(up, 0.6));
  // (An evening sky goes from gold to blue by way of rose; straight from one to the other it would turn green.)
  c = mix(c, vec3(0.80, 0.36, 0.33), uGolden * 0.5 * exp(-(up - 0.3) * (up - 0.3) / 0.035));
  float toward = max(dot(d, uGleam), 0.0);
  c += vec3(1.0, 0.86, 0.62) * (0.22 * pow(toward, 6.0) + 0.35 * pow(toward, 60.0)) * (1.0 - uOvercast * 0.95) * (1.0 - uGolden);
  vec2 p = d.xz / (up + 0.18) * 1.5 + uSkyTime * vec2(0.012, 0.007);
  float n = 0.5 * skyNoise(p) + 0.27 * skyNoise(p * 2.1 + 7.0) + 0.15 * skyNoise(p * 4.3 + 3.0) + 0.08 * skyNoise(p * 8.7);
  float cover = smoothstep(0.66 - 0.5 * uOvercast, 0.86 - 0.3 * uOvercast, n + 0.12);
  // Lit from above and thick underneath: the thicker, the darker.
  vec3 cloud = uCloud * (1.0 - 0.3 * smoothstep(0.5, 0.85, n)) + vec3(0.12, 0.09, 0.04) * pow(toward, 4.0) * (1.0 - uOvercast) * (1.0 - uGolden);
  // An evening sun lights them from below: gold along the thin edges on its side, rose further off.
  float lit = uGolden * (0.25 + 0.75 * pow(0.5 + 0.5 * dot(d, uSunWay), 4.0));
  cloud = mix(cloud, uCloudLit, lit * (1.0 - 0.75 * smoothstep(0.42, 0.72, n)));
  c = mix(c, cloud, cover * smoothstep(0.02, 0.25, d.y) * 0.9);
  // The evening sun itself, a plain round disc as it would be painted, with the brightness round it.
  float sun = max(dot(d, uSunWay), 0.0);
  c += uGolden * vec3(1.0, 0.56, 0.22) * (0.14 * pow(sun, 14.0) + 0.34 * pow(sun, 300.0));
  return mix(c, vec3(1.0, 0.95, 0.78), uGolden * smoothstep(0.99915, 0.99930, sun));
}
`;

/** The colour the far air has, and so the fog: the sky's own colour at the horizon. */
export const AIR = skyUniforms.uSkyLow.value;

export interface Sky {
  dome: THREE.Mesh;
  /** Let the clouds drift, and keep the dome round the camera. */
  update(dt: number, camera: THREE.Camera): void;
}

export function addSky(scene: THREE.Scene): Sky {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 20),
    new THREE.ShaderMaterial({
      name: 'Sky',
      uniforms: { ...skyUniforms },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vDir;\n${SKY_PARS}\nvoid main() { gl_FragColor = linearToOutputTexel(vec4(skyAt(normalize(vDir)), 1.0)); }`,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
  );
  dome.name = 'Sky';
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);
  return {
    dome,
    update(dt, camera) {
      skyUniforms.uSkyTime.value += dt;
      dome.position.setFromMatrixPosition(camera.matrixWorld);
    },
  };
}
