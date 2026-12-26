import * as THREE from 'three';

/**
 * THE LIGHT THAT IS NOT THE SUN'S, in every paint that is lit (air.ts puts it there): the car's two head lamps, and what
 * is left to see by where neither the sun nor a lamp comes.
 *
 * The head lamps are no lamp of three's. One more of those is a new shader for every paint there is, made anew the first
 * time it comes on, and it is asked about by every dot by day as well. This is a sum of a few lines, and by day one
 * question that is answered with no. Because it is worked out where the light falls, and not laid on the road as a picture,
 * the pool lies over ruts and banks, climbs a wall and turns up trees and fences out of the dark. What it does not know is
 * what stands before what: a wall hides from the eye nearly all that lies behind it, and nobody has missed the rest.
 *
 * It is painted and not measured: a bright middle, a wide faint skirt round it so
 * that the verges are seen beside the car, and the top cut off as a car's lamps are, so that a wood is lit at its foot.
 */
export const lamplight = {
  /** Where the lamps are, between the two of them; and how strong they are. 0: out, and nothing is worked out. */
  uBeamAt: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** The way they look, one long. */
  uBeamWay: { value: new THREE.Vector3(0, 0, -1) },
  uBeamTint: { value: new THREE.Color(0xffe6b0) },
  /**
   * What the darkest places have besides, by the hour (hour.ts): a cool light from nowhere, given to a dark thing by something
   * near the root of its colour and not by the colour, so that what is painted dark in a dark place is still seen to have a form.
   */
  uDusky: { value: new THREE.Color(0, 0, 0) },
};
/** No lamp and no dusk: in a room. */
export function lampsOut(): void {
  lamplight.uBeamAt.value.w = 0;
}

export const LAMP_PARS = /* glsl */ `
uniform vec4 uBeamAt;
uniform vec3 uBeamWay;
uniform vec3 uBeamTint;
uniform vec3 uDusky;
#ifdef USE_FOG
/** How much of the head lamps' light there is at a place: \`to\` is the way there from the lamps. */
float beamAt(vec3 to, float ahead) {
  vec3 side = normalize(vec3(-uBeamWay.z, 0.0, uBeamWay.x));
  float across = abs(dot(to, side));
  float up = dot(to, cross(side, uBeamWay));
  float middle = 1.0 - smoothstep(0.58, 1.0, across / (1.3 + 0.30 * ahead));
  float skirt = 1.0 - smoothstep(0.2, 1.0, across / (1.9 + 0.95 * ahead));
  float gone = ahead / 34.0;
  float near = ahead / 27.0;
  float light = 0.44 * middle / (1.0 + gone * gone) + 0.40 * skirt / (1.0 + near * near);
  return light * smoothstep(-0.2, 4.0, ahead) * (1.0 - smoothstep(70.0, 125.0, ahead)) * (1.0 - smoothstep(0.45, 1.25, up / (0.7 + 0.15 * ahead)));
}
#endif
`;
/** Before the picture is developed. It wants \`diffuseColor\`, \`normal\` and \`outgoingLight\`, and the way from the eye (air.ts). */
export const LAMP_LIT = /* glsl */ `
#ifdef USE_FOG
{
  float duskHas = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  if (duskHas < 0.075) outgoingLight += uDusky * pow(diffuseColor.rgb, vec3(0.68)) * (1.0 - smoothstep(0.0, 0.075, duskHas));
  if (uBeamAt.w > 0.0) {
    vec3 beamTo = cameraPosition + vAirWay - uBeamAt.xyz;
    float beamOn = dot(beamTo, uBeamWay);
    if (beamOn > -0.2 && beamOn < 125.0) {
      float beamHas = beamAt(beamTo, beamOn);
      if (beamHas > 0.002) {
        // (The road is only grazed by lamps so low, and would have next to nothing: it is given its share.)
        vec3 beamN = transpose(mat3(viewMatrix)) * normalize(normal);
        float beamMeets = max(0.62 * smoothstep(0.25, 0.8, beamN.y), smoothstep(-0.12, 0.62, dot(beamN, -normalize(beamTo))));
        outgoingLight += uBeamAt.w * beamHas * beamMeets * uBeamTint * (diffuseColor.rgb + 0.012);
      }
    }
  }
}
#endif
#include <opaque_fragment>`;
/**
 * For what stands along a road to say which way it goes, stakes and fences: their pale straw throws the lamps' light back to
 * where it came from, and so to whoever sits behind them, from much further off than anything else is lit. Straw and not
 * amber, so that nobody takes them for lanterns.
 */
export const CATCHES = /* glsl */ `
#ifdef USE_FOG
if (uBeamAt.w > 0.0) {
  vec3 catchTo = cameraPosition + vAirWay - uBeamAt.xyz;
  float catchFar = length(catchTo);
  float catchIn = smoothstep(0.45, 0.8, dot(catchTo, uBeamWay) / max(catchFar, 0.1)) * (1.0 - smoothstep(170.0, 290.0, catchFar)) * smoothstep(6.0, 26.0, catchFar);
  outgoingLight += vec3(1.0, 0.86, 0.56) * uBeamAt.w * catchIn * smoothstep(0.16, 0.34, diffuseColor.g) * CATCH;
}
#endif
#include <opaque_fragment>`;

/**
 * Fires at the feet of the few great things the valley is found by, so that they can be steered by at night as well: where
 * each stands (its foot's height), and how far up it the light goes, metres. (landmarks.ts says where; 0 up is none.)
 */
export const FIRES = { uFires: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
/** A soft light from below on whatever looks sideways or down: the walls and the undersides of the roofs, storey by storey. */
export const FIRELIT = /* glsl */ `
#ifdef USE_FOG
if (uNight > 0.0) {
  vec3 fireAt = cameraPosition + vAirWay;
  for (int i = 0; i < 4; i++) {
    vec3 fireTo = fireAt - uFires[i].xyz;
    float fireUp = uFires[i].w;
    if (fireUp > 0.0 && dot(fireTo.xz, fireTo.xz) < fireUp * fireUp * 1.6 && fireTo.y > -14.0) {
      vec3 fireN = transpose(mat3(viewMatrix)) * normalize(normal);
      float fireHas = exp(-max(fireTo.y, 0.0) / (0.55 * fireUp)) * smoothstep(0.62, 0.05, fireN.y);
      outgoingLight += diffuseColor.rgb * vec3(1.0, 0.44, 0.12) * (2.1 * uNight * fireHas);
    }
  }
}
#endif
#include <opaque_fragment>`;
