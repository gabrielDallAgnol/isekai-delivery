import * as THREE from 'three';
import type { ValleyLand } from './valleyLand';

/**
 * How two things on the landmarks are painted that one sees longest while driving: the planks of a bridge under the wheels, and
 * stone that stands in water. Text for the one shader of all landmarks (landmarksKit.ts), which works all of it out from where
 * a dot lies on its face and in the world: no corner more, and no picture.
 */

/** A bridge's deck, as a kind of surface: whoever does not know it takes it for sawn wood, which it is. */
export const DECK = 250 / 255;

/** The middle of the keep, how high the moats stand round it, and how high the sea. */
const waters = { value: new THREE.Vector4(0, 0, -1e3, -1e3) };
/** How high the great river stands under the avenue's bridge. */
const river = { value: -1e3 };
export const paintUniforms = { uWaters: waters, uRiver: river };

/** Told once, when the valley's land is known. */
export function watersOf(land: ValleyLand): void {
  waters.value.set(0, -1080, land.moat, land.sea);
  let near = Infinity;
  for (const { x, z, level } of land.rivers)
    for (let k = 0; k < x.length; k++) {
      const far = Math.hypot(x[k], z[k] + 420);
      if (far < near) (near = far), (river.value = level[k]);
    }
}

export const PAINT_PARS = 'uniform vec4 uWaters;\nuniform float uRiver;\n';

/**
 * The planks. Each is a face as long as the bridge is wide: it is drawn as two boards with a joint between them, each board with
 * one of three tones. All of them are worn pale where the wheels go and are dark and damp toward the railings, so that the way
 * over a bridge is seen as one sees a road.
 */
export const DECKED = /* glsl */ `
if (vColor.a > 0.978 && vColor.a < 0.9824) {
  float deckDot = drawnStep.x * drawnSize.x;
  float deckFar = 1.0 - smoothstep(90.0, 145.0, drawnFar);
  float deckOff = abs(vFace.y - 0.5) * 2.0;
  float deckAt = vFace.x * 2.0;
  float deckBoard = floor(min(deckAt, 1.999));
  vec3 deckWorld = cameraPosition + vAirWay;
  // (No two planks have the same light in their corners: that is what each one's dice are thrown with.)
  float deckOwn = fract(sin(floor(vColor.r * 255.0 + 0.5) * 3.7 + floor(vColor.g * 255.0 + 0.5) * 1.9 + deckBoard * 7.7) * 437.5);
  vec3 deckTone = deckOwn < 0.4 ? vec3(1.05, 1.02, 0.97) : deckOwn < 0.75 ? vec3(0.95, 0.93, 0.92) : vec3(0.80, 0.78, 0.80);
  diffuseColor.rgb *= mix(vec3(0.97, 0.95, 0.94), deckTone, deckFar * (1.0 - smoothstep(0.12, 0.40, deckDot)));
  // Worn: along a line that wanders a little, as wheels do.
  float deckWorn = 1.0 - smoothstep(0.30, 0.92, deckOff + 0.30 * (skyNoise(deckWorld.xz * 0.23) - 0.5));
  diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.66, 0.63, 0.66), vec3(1.16, 1.14, 1.08), deckWorn), 0.35 + 0.65 * deckFar);
  // The grain runs along the board, stronger where nobody drives; and the joint between the two.
  float deckGrain = skyNoise(vec2(vFace.y * drawnSize.y * 0.8 + deckOwn * 31.0, deckAt * 5.0 + deckOwn * 9.0));
  float deckSee = 1.0 - smoothstep(0.02, 0.07, deckDot);
  diffuseColor.rgb *= 1.0 - deckSee * (0.20 - 0.10 * deckWorn) * smoothstep(0.50, 0.64, deckGrain);
  float deckJoint = min(fract(deckAt), 1.0 - fract(deckAt)) * 0.5 * drawnSize.x;
  diffuseColor.rgb *= 1.0 - 0.55 * (1.0 - smoothstep(0.03, 0.10, deckDot)) * (1.0 - smoothstep(0.010, 0.018 + deckDot, deckJoint));
} else `;

/** Stone, near by: washes that run over many blocks, warm and pale here, cool and mossy there. */
export const STONED = /* glsl */ `
if (vColor.a > 0.97 && vColor.a < 0.9775) {
  vec3 stoneAt = cameraPosition + vAirWay;
  float stoneSee = 1.0 - smoothstep(90.0, 145.0, drawnFar);
  float stoneLies = skyNoise(vec2((stoneAt.x + stoneAt.z) * 0.21, stoneAt.y * 0.30 + 0.17 * (stoneAt.x - stoneAt.z)));
  float stoneOld = skyNoise(vec2((stoneAt.x - stoneAt.z) * 0.33 + 7.0, stoneAt.y * 0.55 + (stoneAt.x + stoneAt.z) * 0.29));
  // (By how large it is, which is the same all over a stone: its colour runs from foot to head, and would be another in each dot.)
  float stoneOwn = fract(sin(dot(floor(drawnSize * 10.0 + 0.5), vec2(12.9, 78.2))) * 437.5);
  // (Each wash with a brush's edge: two tones of it, and moss in the damper places.)
  diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.80, 0.81, 0.85), vec3(1.10, 1.06, 0.99), smoothstep(0.43, 0.49, stoneLies + 0.10 * (stoneOwn - 0.5))), stoneSee);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.80, 0.86, 0.66), 0.6 * stoneSee * smoothstep(0.61, 0.64, stoneOld));
  if (max(drawnSize.x, drawnSize.y) < 4.6) {
    // One block by itself: hewn, so that the light lies along its upper and left edge and shade along the others, with a few chips.
    vec2 stoneIn = vFace.xy * drawnSize;
    vec2 stoneTo = (1.0 - vFace.xy) * drawnSize;
    float stoneNear = 1.0 - smoothstep(0.03, 0.10, max(drawnStep.x * drawnSize.x, drawnStep.y * drawnSize.y));
    float stoneWander = 0.10 * skyNoise(vec2(stoneIn.x * 1.7 + stoneOwn * 50.0, stoneIn.y * 1.7));
    diffuseColor.rgb *= 1.0 + stoneNear * (0.15 * (1.0 - smoothstep(0.10, 0.13, min(stoneTo.y, stoneIn.x) - stoneWander)) - 0.22 * (1.0 - smoothstep(0.08, 0.11, min(stoneIn.y, stoneTo.x) - stoneWander)));
    float stoneChip = skyNoise(stoneIn * vec2(3.1, 4.7) + stoneOwn * 90.0);
    diffuseColor.rgb *= 1.0 - stoneNear * 0.20 * smoothstep(0.80, 0.84, stoneChip);
  }
}
`;

/**
 * Whatever is built and stands in the moats, the sea or under the avenue's bridge has a dark wet foot, with green in it, a paler
 * line of old water above that, and a little more damp above the line. (Seen from any distance: it is what sets a wall into the
 * water.)
 */
export const WETTED = /* glsl */ `
#ifdef USE_FOG
{
  vec3 wetAt = cameraPosition + vAirWay;
  float wetKeep = length(wetAt.xz - uWaters.xy);
  float wetLevel = wetKeep < 330.0 ? uWaters.z : wetAt.x > 700.0 ? uWaters.w : abs(wetAt.x) < 60.0 && abs(wetAt.z + 420.0) < 50.0 ? uRiver : -1e3;
  float wetUp = wetAt.y - wetLevel;
  if (wetUp < 2.4 && vColor.a > 0.86) {
    wetUp += 0.5 * (skyNoise(vec2((wetAt.x + wetAt.z) * 0.8, (wetAt.x - wetAt.z) * 0.8)) - 0.5);
    float wetFoot = 1.0 - smoothstep(0.92, 1.02, wetUp);
    diffuseColor.rgb *= mix(vec3(0.80, 0.82, 0.84), vec3(1.0), smoothstep(1.1, 2.3, wetUp));
    diffuseColor.rgb *= 1.0 + 0.30 * smoothstep(0.98, 1.05, wetUp) * (1.0 - smoothstep(1.12, 1.24, wetUp));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.40, 0.47, 0.40), wetFoot);
  }
}
#endif
`;
