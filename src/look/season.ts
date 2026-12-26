import * as THREE from 'three';
import { airUniforms } from './air';

/**
 * The seasons. Like the hour (hour.ts), a season is a few numbers every material reads and none asks about by name:
 * how much of each there is, always one in all, so that one can turn into the next while you watch. Summer is the
 * town as it was before there were any, and changes nothing.
 *
 * What each does is where the thing itself is: the light in hour.ts, the ground in ground.ts, snow on whatever faces
 * up in toon.ts, leaves in trees.ts, the fields in water.ts, what falls through the air in falling.ts.
 */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

export const isSeason = (name: string | null): name is Season => SEASONS.includes(name as Season);

/** How much there is of each season now: spring, summer, autumn, winter. */
export const seasonNow = airUniforms.uSeason.value;

/** Go toward a season, so far in this step (1: all the way). True while anything has changed. */
export function turnTo(season: Season, step: number): boolean {
  const k = SEASONS.indexOf(season);
  if (seasonNow.getComponent(k) >= 1) return false;
  let others = 0;
  for (let i = 0; i < 4; i++) {
    if (i === k) continue;
    const left = Math.max(0, seasonNow.getComponent(i) - step);
    seasonNow.setComponent(i, left);
    others += left;
  }
  // (Coming from between two others it is a little slower, and never more than one in all.)
  seasonNow.setComponent(k, Math.max(0, 1 - others));
  return true;
}

/** The colour of lying snow, before any light. (Not white: the light on it has to have somewhere to go.) */
export const SNOW = 'vec3(0.60, 0.625, 0.67)';

/**
 * `groundIn(...)`: the ground's own colour in a season. It is given the season, since it is written above the place
 * where the shader is told of it. `earthy` is 1 on roads and yards; `near` is how close the eye is, for small things.
 * What it gives back in `w` is how much of it is snow.
 */
export const SEASON_GROUND = /* glsl */ `
/** Small things lying about, one to a square of a grid at most: how much of one is here. */
float strewn(vec2 p, float size, float many) {
  vec2 cell = floor(p / size);
  float has = skyHash(cell);
  vec2 off = (vec2(skyHash(cell + 31.7), skyHash(cell + 77.1)) - 0.5) * 0.5;
  vec2 q = fract(p / size) - 0.5 - off;
  float a = has * 40.0;
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  return step(1.0 - many, has) * (1.0 - smoothstep(0.16, 0.2, length(q * vec2(1.0, 1.9))));
}
vec4 groundIn(vec3 c, float earthy, vec3 at, float near, vec4 season) {
  float snow = 0.0;
  float grassy = 1.0 - earthy;
  if (season.x > 0.0) {
    c = mix(c, c * vec3(1.10, 1.10, 0.82), season.x * grassy);
    float drift = smoothstep(0.45, 0.75, skyNoise(at.xz * 0.23 + 3.0));
    // (Each petal and each leaf is looked for only where it can be seen: from far off there is the colour of many.)
    float petal = near > 0.0 ? max(strewn(at.xz, 0.21, 0.10 + 0.55 * drift), strewn(at.xz + 9.3, 0.17, 0.42 * drift)) : 0.0;
    c = mix(c, vec3(0.78, 0.40, 0.46), season.x * mix(0.10 * drift, petal * 0.9, near));
  }
  if (season.z > 0.0) {
    float dry = skyNoise(at.xz * 0.045 + 5.0);
    vec3 straw = dot(c, vec3(0.3, 0.6, 0.1)) * mix(vec3(1.62, 1.22, 0.46), vec3(1.70, 1.00, 0.40), dry);
    c = mix(c, mix(c, straw, 0.8), season.z * grassy);
    float drift = smoothstep(0.42, 0.72, skyNoise(at.xz * 0.19 + 8.0));
    float leaf = near > 0.0 ? strewn(at.xz, 0.34, 0.07 + 0.5 * drift) : 0.0;
    float other = near > 0.0 ? strewn(at.zx + 4.1, 0.29, 0.05 + 0.36 * drift) : 0.0;
    vec3 red = mix(vec3(0.48, 0.07, 0.02), vec3(0.62, 0.27, 0.03), skyHash(floor(at.xz / 0.34) + 5.0));
    c = mix(c, red, season.z * mix(0.12 * drift, leaf, near));
    c = mix(c, vec3(0.60, 0.33, 0.05), season.z * other * near);
  }
  if (season.w > 0.0) {
    // It lies nearly everywhere on grass, and thinner where feet and wheels go. Its edge is a brush's, not a blur.
    float thick = 0.56 * skyNoise(at.xz * 0.31 + 2.0) + 0.27 * skyNoise(at.xz * 1.7) + 0.17 * mix(0.5, skyNoise(at.xz * vec2(7.0, 5.0)), near);
    float least = mix(1.02, mix(0.12, 0.42, earthy), season.w);
    snow = smoothstep(least - 0.012, least + 0.012, thick);
    // Where it is thin the ground shows through it, and in the hollows it is a little blue.
    float deep = smoothstep(least, least + 0.12, thick);
    float hollow = smoothstep(0.42, 0.5, 0.7 * skyNoise(at.xz * 0.42 + 11.0) + 0.3 * skyNoise(at.xz * 1.9));
    c = mix(c, mix(mix(c, ${SNOW}, 0.62), ${SNOW} * mix(vec3(0.86, 0.90, 0.97), vec3(1.0), hollow), deep), snow);
  }
  return vec4(c, snow);
}
`;

/** A colour made of each season's own, by how much there is of each. */
export function seasonColour(into: THREE.Color, each: Record<Season, THREE.ColorRepresentation>): THREE.Color {
  const part = new THREE.Color();
  into.setRGB(0, 0, 0);
  SEASONS.forEach((name, i) => into.add(part.set(each[name]).multiplyScalar(seasonNow.getComponent(i))));
  return into;
}
/** A number made of each season's own. */
export const seasonNumber = (spring: number, summer: number, autumn: number, winter: number): number => spring * seasonNow.x + summer * seasonNow.y + autumn * seasonNow.z + winter * seasonNow.w;
