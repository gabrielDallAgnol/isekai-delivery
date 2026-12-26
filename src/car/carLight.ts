import * as THREE from 'three';
import { breathe } from '../look/air';
import { toonMaterial, type ToonOptions } from '../look/toon';

/**
 * How the light of the place falls on the car, and on nothing else: she is always in the middle of the picture, and lit
 * like any wall she was a cut-out laid on it. What a painter would put on her is put on her here, in washes with a clean
 * edge: warm where the sun is and cool where it is not, the low sky as a pale band along her shoulders, the ground's
 * colour from below, and the shade of whatever she drives under.
 *
 * All of it is worked out from which way a place looks and where on the car it is, so there is no picture to load, and
 * the garage's car and the road's have the very same.
 *
 * THE SUN'S SHADOWS fall on her from everything but herself. Her own would be a muddle of steps on a surface as small as
 * this (a shadow's dot is seven centimetres), so each place asks for the shadow where the line from it to the sun leaves
 * the box she fits in: there nothing of her can stand before it, and every tree and eave still does.
 */
export const carWorld = {
  /** From the world into the car's own frame, its nose to +z; and whether anybody has said it. */
  uCarIn: { value: new THREE.Matrix4() },
  uCarThere: { value: 0 },
  /** What lies under her, for what it throws back: a dirt road unless said. */
  uCarGround: { value: new THREE.Color(0xb39a72) },
  /** The nearest lantern: where it is in the world, and how much of its light reaches her. */
  uCarLantern: { value: new THREE.Vector4(0, 3, 0, 0) },
};
/** The box she fits in with everything that can be bolted to her: its half, and its middle's height. */
const BOX = 'vec3(1.02, 0.95, 2.5)';
const MIDDLE = 'vec3(0.0, 0.86, 0.0)';

/** Say where she is. (Once a frame, from whoever has put her there.) */
export function carStands(root: THREE.Object3D): void {
  root.updateWorldMatrix(true, false);
  carWorld.uCarIn.value.copy(root.matrixWorld).invert();
  carWorld.uCarThere.value = 1;
}

const AROUND = /* glsl */ `
uniform mat4 uCarIn;
uniform float uCarThere;
uniform vec3 uCarGround;
uniform vec4 uCarLantern;
varying vec3 vCarAt;
varying vec3 vCarWorld;
`;
/** What the washes are mixed from, for one place on her. */
const WASH = /* glsl */ `
/** The low sky as she shows it, the high sky, and the ground, each as light at this hour. */
vec3 carLow() { return mix(mix(vec3(0.86, 0.93, 1.0), vec3(1.0, 0.68, 0.40), uGolden), vec3(0.20, 0.30, 0.55), uNight); }
vec3 carHigh() { return mix(mix(vec3(0.30, 0.47, 0.74), vec3(0.42, 0.34, 0.56), uGolden), vec3(0.03, 0.05, 0.13), uNight); }
vec3 carLand() {
  vec3 land = mix(uCarGround, vec3(0.74, 0.80, 0.92), uSeason.w);
  return land * mix(mix(vec3(1.0), vec3(1.0, 0.66, 0.46), uGolden), vec3(0.10, 0.14, 0.26), uNight);
}
/** Warm in the sun, cool out of it: the two washes a shape is made of. */
vec3 carTone(float lit) {
  vec3 cool = mix(mix(vec3(0.74, 0.70, 0.98), vec3(1.02, 0.80, 0.98), uGolden), vec3(1.0), uNight);
  vec3 warm = mix(mix(vec3(1.12, 1.03, 0.92), vec3(1.10, 1.0, 0.90), uGolden), vec3(1.0), uNight);
  return mix(cool, warm, lit);
}
/** The wheel's own place under its arch, and the ground at its foot: there no light comes. */
float carHollow() {
  float axle = length(vec2(abs(vCarAt.z) - 1.277, vCarAt.y - 0.366));
  float arch = (1.0 - smoothstep(0.37, 0.40, axle)) * smoothstep(0.42, 0.55, abs(vCarAt.x));
  return uCarThere * arch * (0.72 * smoothstep(0.44, 0.70, vCarAt.y) + 0.45 * smoothstep(0.12, 0.0, vCarAt.y));
}
/** What a lantern close by lays on whatever looks its way. */
vec3 carLantern(vec3 facing) {
  if (uCarLantern.w <= 0.0) return vec3(0.0);
  vec3 to = uCarLantern.xyz - vCarWorld;
  float far = length(to);
  float falls = 1.0 - smoothstep(1.5, 8.5, far);
  float looks = smoothstep(0.02, 0.18, dot(facing, to / far)) * 0.55 + smoothstep(0.62, 0.70, dot(facing, to / far)) * 0.45;
  return vec3(1.0, 0.52, 0.20) * uCarLantern.w * falls * looks;
}
`;

/** Teach a cel material where on the car a place is, and to ask for the sun where nothing of the car stands before it. */
export function inCarLight(shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }): void {
  Object.assign(shader.uniforms, carWorld);
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>${AROUND}`).replace(
    '#include <shadowmap_vertex>',
    `#include <shadowmap_vertex>
    {
      vec4 carAt = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        carAt = instanceMatrix * carAt;
      #endif
      carAt = modelMatrix * carAt;
      vCarWorld = carAt.xyz;
      vCarAt = (uCarIn * carAt).xyz;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        // (The way to the sun is the way in which the shadow's picture gets nearer.)
        vec3 carSunward = -normalize(vec3(directionalShadowMatrix[0][0].z, directionalShadowMatrix[0][1].z, directionalShadowMatrix[0][2].z));
        vec3 carOut = mat3(uCarIn) * carSunward;
        carOut = mix(carOut, vec3(1e-4), vec3(lessThan(abs(carOut), vec3(1e-4))));
        vec3 carEnds = (sign(carOut) * ${BOX} + ${MIDDLE} - vCarAt) / carOut;
        float carLeaves = uCarThere * max(min(carEnds.x, min(carEnds.y, carEnds.z)), 0.0);
        vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * vec4(carAt.xyz + carSunward * carLeaves, 1.0);
      #endif
    }`
  );
  const lights = THREE.ShaderChunk.lights_fragment_begin.replace(
    /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*);/,
    (_all, asks: string) => `carThis = ${asks};\n\t\tdirectLight.color *= carThis;\n\t\t#if UNROLLED_LOOP_INDEX == 0\n\t\tcarSun = carThis;\n\t\t#endif`
  );
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', `float carSun = 1.0;\n\tfloat carThis = 1.0;\n${lights}`);
  // (After the air's own numbers, which the washes read.)
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${AROUND}${WASH}\nvoid main() {`);
}

/** The first light's way, as the eye has it. (In the garage that is its lamp.) */
export const TO_SUN = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
  vec3 carSunV = directionalLights[0].direction;
#else
  vec3 carSunV = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
#endif
`;

/**
 * Whatever on her is one flat colour: rubber, iron, a wheel's spokes. `metal` 0 to 1 is how much it shows what stands
 * round it, as bands of dark ground and pale sky: by that metal is told from paint and from rubber.
 */
export function carFlat({ metal = 0, ...o }: ToonOptions & { metal?: number }): THREE.MeshToonMaterial {
  const paint = toonMaterial({ bare: true, ...o });
  paint.userData.uniforms.uMetal = { value: metal };
  const inner = paint.onBeforeCompile;
  paint.onBeforeCompile = (shader, renderer) => {
    inner.call(paint, shader, renderer);
    shader.uniforms.uMetal = paint.userData.uniforms.uMetal;
    inCarLight(shader);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float uMetal;\nvoid main() {').replace('#include <opaque_fragment>', `${FLAT_WASH}\n#include <opaque_fragment>`);
  };
  paint.customProgramCacheKey = () => 'car-flat';
  return paint;
}
const FLAT_WASH = /* glsl */ `{
  ${TO_SUN}
  vec3 cN = normalize(normal);
  mat3 cW = transpose(mat3(viewMatrix));
  vec3 cNw = cW * cN;
  vec3 cSees = cW * reflect(-normalize(vViewPosition), cN);
  float cLit = carSun * smoothstep(-0.02, 0.25, dot(cN, carSunV));
  outgoingLight *= carTone(cLit) * mix(0.72, 1.08, smoothstep(-0.4, 0.8, cNw.y));
  if (uMetal > 0.0) {
    // Three bands: the ground, a dark line where the land ends, and the sky.
    float cOver = smoothstep(-0.02, 0.03, cSees.y);
    vec3 cBand = mix(carLand() * 0.42, carLow() * mix(0.72, 1.0, carSun), cOver);
    cBand *= 1.0 - 0.7 * smoothstep(-0.30, -0.04, cSees.y) * (1.0 - cOver);
    outgoingLight = mix(outgoingLight, cBand * (diffuseColor.rgb * 0.75 + 0.18), 0.55 * uMetal);
  } else outgoingLight += carLow() * 0.035 * smoothstep(0.1, 0.7, cNw.y) * mix(0.5, 1.0, carSun);
  outgoingLight += (diffuseColor.rgb + 0.02) * carLantern(cNw);
  outgoingLight *= 1.0 - carHollow();
}`;

/**
 * Her outline: thick where she stands heavy on the road and in the shade, thin along her upper edges, and in the sun a
 * soft brown and not a black. `thick` comes from the material in the garage and from each corner on the road.
 */
export const INK_PARS = /* glsl */ `
uniform mat4 uCarIn;
uniform float uCarThere;
varying float vInkSoft;
float carInk(vec3 facing, vec3 at) {
  float high = (uCarIn * vec4(at, 1.0)).y;
  float sunny = smoothstep(0.0, 0.7, dot(facing, uSunWay)) * smoothstep(0.35, 0.95, high);
  vInkSoft = sunny * (1.0 - uNight);
  return mix(1.0, mix(1.34, 0.86, smoothstep(0.15, 0.95, high)) * (1.0 - 0.28 * sunny), uCarThere);
}
`;
export const INK_SOFT = /* glsl */ `#include <opaque_fragment>
gl_FragColor.rgb += vec3(0.075, 0.022, 0.014) * vInkSoft;`;
export function carInk(thick: number, colour: THREE.ColorRepresentation): THREE.MeshBasicMaterial {
  const paint = new THREE.MeshBasicMaterial({ color: colour, side: THREE.BackSide });
  inked(paint, 'normalize(normal) * uInk', { uInk: { value: thick } });
  paint.customProgramCacheKey = () => 'car-ink';
  paint.userData.thick = thick;
  return paint;
}
/** `out` is how far a corner goes out for the line, and which way, in the shape's own frame. */
export function inked(paint: THREE.MeshBasicMaterial, out: string, uniforms: Record<string, THREE.IUniform> = {}): void {
  paint.onBeforeCompile = (shader) => {
    breathe(shader);
    Object.assign(shader.uniforms, uniforms, { uCarIn: carWorld.uCarIn, uCarThere: carWorld.uCarThere });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uSunWay;\nuniform float uNight;\n${uniforms.uInk ? 'uniform float uInk;\n' : ''}${INK_PARS}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            mat4 inkTo = modelMatrix * instanceMatrix;
          #else
            mat4 inkTo = modelMatrix;
          #endif
          vec4 inkAt = inkTo * vec4(transformed, 1.0);
          float inkDist = length((viewMatrix * inkAt).xyz);
          vec3 inkOut = ${out};
          transformed += inkOut * (clamp(inkDist / 3.8, 0.22, 1.0) * carInk(normalize(mat3(inkTo) * inkOut + vec3(1e-6)), inkAt.xyz));
        }`
      );
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vInkSoft;').replace('#include <opaque_fragment>', INK_SOFT);
  };
}
