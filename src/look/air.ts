import * as THREE from 'three';
import { LAMP_LIT, LAMP_PARS, lamplight } from './lamplight';

/**
 * The air, and what the hour of the day does to everything drawn: one set of numbers that every material reads, so
 * the sky, the fog, the light along an edge and the lamps all change together (hour.ts sets them).
 *
 * `uGolden` is how far the day has gone toward evening. Until an hour is set (a lab that has none) there is no air here
 * but the far one, no light along the edges, and walls take no shadows.
 */
export const airUniforms = {
  /** The way to the sun, in the world. */
  uSunWay: { value: new THREE.Vector3(0, 1, 0) },
  /** 0 by day .. 1 in the evening. */
  uGolden: { value: 0 },
  /** How much there is of each season: spring, summer, autumn, winter; one in all (season.ts). */
  uSeason: { value: new THREE.Vector4(0, 1, 0, 0) },
  /** The sky's colour at the horizon, and so the colour of the far air. */
  uSkyLow: { value: new THREE.Color(0x8a93a6) },
  /** The same on the side the evening sun stands. */
  uAirSun: { value: new THREE.Color(0xffbe7c) },
  /** How much of that there is: a little by day, all of it in the evening. */
  uAirWarm: { value: 0 },
  /**
   * The air by distance: from how many metres on it is seen, how fast it thickens (one over metres), how much of a thing's
   * own colour it can take at the most, and one over the height (metres) at which only a third of it is left.
   */
  uAir: { value: new THREE.Vector4(50, 0, 0, 0) },
  /** The light along an edge that is turned to the sun, and how much of it there is: 1 in the evening. */
  uSunEdge: { value: new THREE.Color(0xffb060) },
  uSunRim: { value: 0 },
  /** Mist lying on the low ground: 0 none. */
  uMist: { value: 0 },
  /** How far the lamps are lit: paper lanterns, and the paper screens with a lamp behind them. */
  uLamp: { value: 0 },
  /** How far the evening has gone on into the night: 0 none. At 0 every formula gives back what it gave before there was a night. */
  uNight: { value: 0 },
  /** The way to the moon as it is seen in the sky. (What it lights by is `uSunWay`, which stands higher: hour.ts.) */
  uMoonWay: { value: new THREE.Vector3(0.12, 0.19, -0.97).normalize() },
  /** How wet the ground is: 0 dry .. 1 just rained on. Roads and paving take a sheen, and lamps lie along them. */
  uWet: { value: 0 },
};

/** `airAt(way)`: the colour of the far air that way. Paler and warmer toward the sun. */
export const AIR_PARS = /* glsl */ `
uniform vec3 uSunWay;
uniform float uGolden;
uniform vec4 uSeason;
uniform vec3 uSkyLow;
uniform vec3 uAirSun;
uniform float uAirWarm;
uniform float uNight;
uniform vec3 uMoonWay;
vec3 airAt(vec3 way) {
  float toward = 0.5 + 0.5 * dot(normalize(way.xz + vec2(1e-5)), normalize(uSunWay.xz + vec2(1e-5)));
  return mix(uSkyLow, uAirSun, uAirWarm * pow(toward, 3.0));
}
`;

/** Give a material's shader the numbers above and this air in place of three's one-colour fog. */
export function breathe(shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }, fog = AIR_FRAGMENT): void {
  Object.assign(shader.uniforms, airUniforms, lamplight);
  shader.vertexShader = shader.vertexShader
    .replace('#include <fog_pars_vertex>', '#include <fog_pars_vertex>\n#ifdef USE_FOG\n  varying vec3 vAirWay;\n#endif')
    .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\n  vAirWay = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <fog_pars_fragment>', `#include <fog_pars_fragment>\n${AIR_PARS}\nuniform vec3 uSunEdge;\nuniform float uSunRim;\nuniform vec4 uAir;\nuniform float uMist;\nuniform float uLamp;\nuniform float uWet;\n#ifdef USE_FOG\n  varying vec3 vAirWay;\n#endif`)
    .replace('#include <fog_fragment>', fog);
  // (Only what is lit at all knows which way it looks: ink and the far mountains are left as they are.)
  if (shader.fragmentShader.includes('#include <lights_fragment_begin>')) shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${LAMP_PARS}\nvoid main() {`).replace('#include <opaque_fragment>', LAMP_LIT);
}

const AIR_FRAGMENT = /* glsl */ `
#ifdef USE_FOG
  float airThick = smoothstep(fogNear, fogFar, vFogDepth);
  float airFar = length(vAirWay);
  if (airFar > uAir.x) {
    // The air between here and there. It begins soon and grows ever more slowly, so that what lies behind another thing
    // is always a little paler and bluer than that; and it is thinner higher up, so that a castle and the hills stand clear of it.
    float airOver = max(cameraPosition.y + 0.6 * vAirWay.y, 0.0);
    airThick = max(airThick, uAir.z * (1.0 - exp((uAir.x - airFar) * uAir.y)) * exp(-airOver * uAir.w));
  }
  if (uMist > 0.0) {
    // Evening mist: it lies on the low ground, so roofs, trees and hills stand up out of it.
    float airHigh = max(cameraPosition.y + vAirWay.y, 0.0);
    airThick = max(airThick, uMist * exp(-airHigh / 7.0) * smoothstep(35.0, 300.0, airFar));
  }
  gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(airAt(vAirWay), 1.0)).rgb, airThick);
#endif
`;

/** For a material that has no change of its own. */
export function inAir<M extends THREE.Material>(material: M): M {
  material.onBeforeCompile = (shader) => breathe(shader);
  material.customProgramCacheKey = () => 'in-air';
  return material;
}
