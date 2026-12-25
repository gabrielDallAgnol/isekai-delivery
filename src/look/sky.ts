import * as THREE from 'three';
import { AIR_PARS, airUniforms } from './air';
import { SUN_OFFSET } from './daylight';

/**
 * The sky: a dome that goes with the camera, painted by a shader as evolution paints its own (its
 * src/game/world/skyLight.ts and weather.ts), on a fair day with a few clouds. The night is this game's own: stars
 * put on as a brush puts them, and a low moon far larger than the real one, as a moon is in a painted film. The moon
 * is a stand-in made here until the owner draws one (docs/town.md, "The rich look", has the prompt).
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
  /** How much of the evening sun is still to be seen: it is gone before the moon's light comes (hour.ts). */
  uSunUp: { value: 1 },
  /** Whether the night's sky is dressed: its stars and its moon. Without them it is only dark. */
  uStars: { value: 1 },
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
uniform float uSunUp;
uniform float uStars;
${NOISE_PARS}
${AIR_PARS}
vec3 skyAt(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(airAt(d), uSkyHigh, pow(up, 0.6));
  // (An evening sky goes from gold to blue by way of rose; straight from one to the other it would turn green.)
  c = mix(c, vec3(0.80, 0.36, 0.33), uGolden * (1.0 - uNight) * 0.5 * exp(-(up - 0.3) * (up - 0.3) / 0.035));
  float toward = max(dot(d, uGleam), 0.0);
  c += vec3(1.0, 0.86, 0.62) * (0.22 * pow(toward, 6.0) + 0.35 * pow(toward, 60.0)) * (1.0 - uOvercast * 0.95) * (1.0 - uGolden);
  vec2 p = d.xz / (up + 0.18) * 1.5 + uSkyTime * vec2(0.012, 0.007);
  float n = 0.5 * skyNoise(p) + 0.27 * skyNoise(p * 2.1 + 7.0) + 0.15 * skyNoise(p * 4.3 + 3.0) + 0.08 * skyNoise(p * 8.7);
  float cover = smoothstep(0.66 - 0.5 * uOvercast, 0.86 - 0.3 * uOvercast, n + 0.12);
  float dressed = uNight * uStars;
  float moon = max(dot(d, uMoonWay), 0.0);
  if (dressed > 0.0) {
    // The night is lighter along the horizon, and lighter still under the moon.
    c += dressed * vec3(0.05, 0.09, 0.2) * (pow(1.0 - up, 6.0) * 0.6 + 0.9 * pow(moon, 10.0));
    // Stars: one to a square of the sky at most, each a hard dot as a brush leaves it. Most are small, a few are
    // large, they go in and out a little, and there are fewer low down, where the air is thick.
    vec2 sp = d.xz / (1.0 + up) * 44.0;
    vec2 cell = floor(sp);
    float has = skyHash(cell);
    float big = pow(skyHash(cell + 5.5), 7.0);
    float far = length(fract(sp) - 0.5 - (vec2(skyHash(cell + 17.3), skyHash(cell + 41.9)) - 0.5) * 0.6);
    float size = 0.034 + 0.085 * big;
    float star = step(0.5, has) * (1.0 - smoothstep(size * 0.55, size, far)) * (0.72 + 0.28 * sin(uSkyTime * (1.2 + 2.6 * has) + has * 40.0));
    c += dressed * star * (0.55 + 0.6 * big) * smoothstep(0.03, 0.3, d.y) * mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.9, 0.74), step(0.86, has));
  }
  // Lit from above and thick underneath: the thicker, the darker.
  vec3 cloud = uCloud * (1.0 - 0.3 * smoothstep(0.5, 0.85, n)) + vec3(0.12, 0.09, 0.04) * pow(toward, 4.0) * (1.0 - uOvercast) * (1.0 - uGolden);
  // An evening sun lights them from below: gold along the thin edges on its side, rose further off. At night it is
  // the moon that does it, in silver, and only near itself.
  float lit = uGolden * mix(0.25 + 0.75 * pow(0.5 + 0.5 * dot(d, uSunWay), 4.0), 0.06 + 0.94 * pow(moon, 5.0), uNight);
  cloud = mix(cloud, uCloudLit, lit * (1.0 - 0.75 * smoothstep(0.42, 0.72, n)));
  c = mix(c, cloud, cover * smoothstep(0.02, 0.25, d.y) * 0.9);
  // The evening sun itself, a plain round disc as it would be painted, with the brightness round it.
  float sun = max(dot(d, uSunWay), 0.0);
  c += uGolden * uSunUp * vec3(1.0, 0.56, 0.22) * (0.14 * pow(sun, 14.0) + 0.34 * pow(sun, 300.0));
  c = mix(c, vec3(1.0, 0.95, 0.78), uGolden * uSunUp * smoothstep(0.99915, 0.99930, sun));
  if (dressed > 0.0) {
    // The moon: a pale round disc with its grey seas, a hard edge, and a ring of light in the air round it. Thin
    // cloud goes across its face.
    c += dressed * vec3(0.30, 0.42, 0.72) * (0.10 * pow(moon, 30.0) + 0.5 * pow(moon, 220.0));
    vec3 across = normalize(cross(uMoonWay, vec3(0.0, 1.0, 0.0)));
    vec2 face = vec2(dot(d, across), dot(d, cross(across, uMoonWay))) / 0.0628;
    float seas = smoothstep(0.50, 0.56, 0.6 * skyNoise(face * 1.7 + 3.1) + 0.4 * skyNoise(face * 3.9 + 8.0)) * (1.0 - smoothstep(0.55, 0.95, length(face - vec2(0.15, 0.1))));
    vec3 disc = mix(vec3(0.97, 0.96, 0.88), vec3(0.74, 0.79, 0.88), seas);
    c = mix(c, disc, dressed * smoothstep(0.99803, 0.99815, moon) * (1.0 - 0.45 * cover));
  }
  return c;
}
`;

/** The colour the far air has, and so the fog: the sky's own colour at the horizon. */
export const AIR = skyUniforms.uSkyLow.value;

export interface Sky {
  dome: THREE.Mesh;
  /** Let the clouds drift, and keep the dome round the camera. */
  update(dt: number, camera: THREE.Camera): void;
}

/**
 * @param order when it is drawn. Left out, it is drawn first, and everything over it. Later than the ground, it is drawn
 * at the far end of what the camera sees, and only where nothing stands before it.
 */
export function addSky(scene: THREE.Scene, order = -10): Sky {
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 20),
    new THREE.ShaderMaterial({
      name: 'Sky',
      uniforms: { ...skyUniforms },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);' + (order > 0 ? ' gl_Position.z = gl_Position.w * 0.999999;' : '') + ' }',
      fragmentShader: `varying vec3 vDir;\n${SKY_PARS}\nvoid main() { gl_FragColor = linearToOutputTexel(vec4(skyAt(normalize(vDir)), 1.0)); }`,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
  );
  dome.name = 'Sky';
  dome.renderOrder = order;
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
