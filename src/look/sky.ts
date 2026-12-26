import * as THREE from 'three';
import { AIR_PARS, airUniforms } from './air';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/**
 * The sky: a dome that goes with the camera, painted by a shader as evolution paints its own (its
 * src/game/world/skyLight.ts and weather.ts), on a fair day with a few clouds. The night is this game's own: stars
 * put on as a brush puts them, and a low moon far larger than the real one, as a moon is in a painted film. The moon
 * is a stand-in made here until the owner draws one (docs/town.md, "The rich look", has the prompt).
 */
export const skyUniforms = {
  ...airUniforms,
  uSkyHigh: { value: new THREE.Color(0x5f7fb0) },
  uCloud: { value: new THREE.Color(0xfffbf2) },
  /** A cloud's side that has no sun. */
  uCloudShade: { value: new THREE.Color(0xa9b6d8) },
  /** The clouds, painted once (`paintClouds`). */
  uClouds: { value: null as THREE.Texture | null },
  /** The colour an evening sun gives the clouds' undersides. */
  uCloudLit: { value: new THREE.Color(0xffd0a0) },
  /** 0 a few clouds .. 1 covered. */
  uOvercast: { value: 0.25 },
  uSkyTime: { value: 0 },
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
uniform vec3 uCloudShade;
uniform vec3 uCloudLit;
uniform sampler2D uClouds;
uniform float uOvercast;
uniform float uSkyTime;
uniform float uSunUp;
uniform float uStars;
${NOISE_PARS}
${AIR_PARS}
vec3 skyAt(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(airAt(d), uSkyHigh, pow(up, 0.6));
  // (An evening sky goes from gold to blue by way of rose; straight from one to the other it would turn green.)
  c = mix(c, vec3(0.80, 0.36, 0.33), uGolden * (1.0 - uNight) * 0.5 * exp(-(up - 0.3) * (up - 0.3) / 0.035));
  // By day it is brighter and warmer about the sun, which itself is seldom in the picture.
  float toward = max(dot(d, uSunWay), 0.0);
  c += vec3(1.0, 0.92, 0.78) * (0.14 * pow(toward, 5.0) + 0.3 * pow(toward, 60.0)) * (1.0 - uOvercast * 0.95) * (1.0 - uGolden);
  // The painted clouds: how far a place is inside one, how much it looks up and how much to the right, and the thin
  // ones high above. They go round once in an hour; and their edges are frayed by a second, closer look at the same picture.
  vec2 at = vec2(atan(d.x, -d.z) * 0.3183099 + uSkyTime * 0.00055, d.y * 1.3333);
  vec4 heap = texture2D(uClouds, vec2(at.x, clamp(at.y, 0.004, 0.996)));
  float fray = texture2D(uClouds, vec2(at.x * 5.0 + 0.3, fract(at.y * 3.1) * 0.98 + 0.01)).a - 0.5;
  float above = 1.0 - smoothstep(0.86, 1.0, at.y);
  float inside = heap.r + 0.012 * fray + 0.24 * uOvercast - 0.02;
  // (Crisp along the lit top, and running out into the air at the foot.)
  float soft = mix(0.075, 0.016, smoothstep(0.34, 0.62, heap.g));
  float cover = smoothstep(0.505 - soft, 0.505 + soft, inside) * above;
  float high = 0.75 * smoothstep(0.52, 0.86, heap.a) * smoothstep(0.24, 0.5, at.y) * above * (1.0 - cover);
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
  // Three tones, as a painter lays them: what has the sun, a half tone, and the foot that has none, with one soft edge between each two.
  // (1 where the sun stands far to the right of it, -1 far to the left.)
  float sunward = clamp(2.5 * dot(normalize(uSunWay.xz + vec2(1e-5)), normalize(vec2(-d.z, d.x) + vec2(1e-5))), -1.0, 1.0);
  float turned = (heap.g - 0.5) * 1.9 + (heap.b - 0.5) * 0.9 * sunward * (1.0 - 0.6 * pow(toward, 3.0)) + 0.07 * fray;
  float bright = 0.35 * smoothstep(-0.55, -0.35, turned) + 0.65 * smoothstep(-0.12, 0.04, turned);
  vec3 cloud = mix(uCloudShade, uCloud, bright);
  // An evening sun gilds that same side, the more the nearer they stand to it, and is rose further off. At night it is
  // the moon that does it, in silver, and only near itself.
  float lit = uGolden * mix(0.25 + 0.75 * pow(0.5 + 0.5 * dot(d, uSunWay), 4.0), 0.06 + 0.94 * pow(moon, 5.0), uNight);
  cloud = mix(cloud, uCloudLit, lit * (0.12 + 0.88 * bright) * mix(0.62, 1.0, uNight));
  c = mix(c, mix(uCloud, uCloudLit, lit), high * 0.6);
  // (Low down they stand behind a good deal of air.)
  c = mix(c, mix(airAt(d), cloud, 0.35 + 0.65 * smoothstep(0.0, 0.24, d.y)), cover * smoothstep(-0.005, 0.03, d.y) * 0.96);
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

/** The painted clouds' picture: half the way round the sky, and up to 48 degrees. */
const CLOUDS = { wide: 1536, high: 384 };
const HEAPS = /* glsl */ `
varying vec2 vUv;
${NOISE_PARS}
/** Noise that meets itself again after \`every\` squares, so that the picture goes on round the sky without a seam. */
float ringNoise(vec2 p, float every) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  float a = mod(i.x, every);
  float b = mod(i.x + 1.0, every);
  return mix(mix(skyHash(vec2(a, i.y)), skyHash(vec2(b, i.y)), f.x), mix(skyHash(vec2(a, i.y + 1.0)), skyHash(vec2(b, i.y + 1.0)), f.x), f.y);
}
void main() {
  // Degrees: 180 round, 48 up.
  vec2 p = vUv * vec2(180.0, 48.0);
  vec2 bent = p + (vec2(ringNoise(p / 4.5, 40.0), ringNoise(p / 4.5 + vec2(0.0, 40.0), 40.0)) - 0.5) * 2.6 + (vec2(ringNoise(p / 1.5, 120.0), ringNoise(p / 1.5 + vec2(0.0, 90.0), 120.0)) - 0.5) * 0.7;
  float inside = 0.0;
  // (How a place is turned: each round top's own way, the nearest counting by far the most, so that one runs into the next.)
  vec3 facing = vec3(0.0);
  for (int k = 0; k < 15; k++) {
    float one = float(k);
    // Three great masses with much sky between them, three groups of long flat ones a little higher, and a long low bank far off. Fewer and
    // larger than there were: nine heaps of one size, each of nine round tops of one size, were popcorn.
    bool far = k >= 6;
    bool flat_ = k >= 3 && !far;
    float a = skyHash(vec2(one, 1.7));
    float b = skyHash(vec2(one, 8.3));
    float x = far ? (one - 6.0 + 0.8 * a) * 20.0 : flat_ ? (one - 3.0 + 0.55 + 0.35 * a) * 60.0 : (one + 0.45 * a) * 60.0;
    float foot = far ? 0.8 + 1.0 * b : flat_ ? 12.5 + 5.5 * b : 4.6 + 2.6 * b;
    float size = far ? 2.0 + 1.5 * a : flat_ ? 1.8 + 0.8 * b : 5.0 + 2.2 * skyHash(vec2(one, 4.1));
    float dx = mod(bent.x - x + 90.0, 180.0) - 90.0;
    if (abs(dx) > size * (flat_ ? 11.0 : 4.6) || abs(bent.y - foot) > size * 4.0) continue;
    if (flat_) {
      // Three long slivers one over another, each thickest somewhere and running out to a point: their backs are a little uneven,
      // and they are not made of round tops, which this thin are a worm.
      for (int j = 0; j < 3; j++) {
        float c = skyHash(vec2(one * 5.3, float(j) + 0.5));
        float reach = size * (j == 0 ? 7.5 : 3.0 + 3.0 * c);
        float along = (dx - size * (j == 0 ? 0.0 : (c - 0.5) * 8.0)) / reach;
        float thick = size * (j == 0 ? 0.40 : 0.26) * max(0.0, 1.0 - along * along) * (0.55 + 0.9 * ringNoise(vec2(p.x / 3.6 + float(j) * 9.0, one), 50.0));
        float over = p.y - foot - float(j) * size * 0.42 - 0.02 * dx;
        float here = 0.5 + 0.30 * min(thick - over, 0.35 * thick + over);
        if (abs(along) > 1.0) here = 0.0;
        inside = max(inside, here);
        if (here > 0.0) facing += vec3(0.0, 0.9 * clamp(over / max(thick, 0.05), 0.0, 1.0) - 0.25, 1.0) * exp2(26.0 * here - 13.0);
      }
      continue;
    }
    // One round top is the highest, somewhere left or right of the middle, and the others fall away from it to both sides.
    float peak = (skyHash(vec2(one, 6.9)) - 0.5) * 1.1;
    for (int j = 0; j < 7; j++) {
      float t = (float(j) - 3.0) / 3.0;
      float c = skyHash(vec2(one * 3.1, float(j) + 0.5));
      float falls = max(0.0, 1.0 - (t - peak) * (t - peak) * 0.72);
      float round_ = size * (0.42 + 0.34 * c + 0.42 * falls * falls);
      vec2 middle = vec2(t * size * (far ? 3.1 : 2.5) + (c - 0.5) * size * 0.5, foot + round_ * 0.2 + size * falls * falls * (far ? 0.35 : 1.15) * (0.55 + 0.45 * skyHash(vec2(float(j) + 3.3, one))));
      vec2 to = vec2(dx, bent.y) - middle;
      if (far) to.y *= 1.3;
      float here = 1.0 - 0.5 * length(to) / round_;
      // (Cut off level at its foot.)
      here = min(here, 0.5 + 0.13 * (p.y + 0.22 * (bent.y - p.y) - foot + 0.2 * size));
      inside = max(inside, here);
      // (Half of how it is turned is the round top's own, and half is how high in the whole mass it lies: lit above, and one calm shade along the foot.)
      if (here > 0.0) facing += vec3(to.x / round_, 0.45 * to.y / round_ + 0.95 * clamp((bent.y - foot) / (size * (far ? 1.1 : 1.9)), 0.0, 1.0) - 0.5, 1.0) * exp2(26.0 * here - 13.0);
    }
  }
  facing.xy /= max(facing.z, 1e-9);
  // Long thin ones, combed out by a wind high up.
  float thin = 0.62 * ringNoise(vec2(p.x / 18.0, p.y / 1.5 + p.x * 0.0333 + 1.4 * ringNoise(p / 15.0, 12.0)), 10.0) + 0.38 * ringNoise(vec2(p.x / 6.0, p.y / 0.55 + p.x * 0.0333), 30.0);
  gl_FragColor = vec4(inside, clamp(0.5 + 0.5 * facing.y, 0.0, 1.0), clamp(0.5 + 0.5 * facing.x, 0.0, 1.0), thin);
}`;
let clouds: THREE.WebGLRenderTarget | null = null;
/**
 * The clouds, painted by the graphics chip into a small picture, once: heaps with round tops and a level foot, each place
 * told how it is turned to the light. Four layers of noise worked out for every dot of the sky, as it was before, cost more
 * and gave only smears. (Whoever draws asks for it before each picture; it costs nothing from the second time on.)
 */
export function paintClouds(renderer: THREE.WebGLRenderer): void {
  if (clouds) return;
  clouds = new THREE.WebGLRenderTarget(CLOUDS.wide, CLOUDS.high, { depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  clouds.texture.name = 'Clouds';
  const paint = new THREE.ShaderMaterial({
    name: 'Clouds',
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: HEAPS,
  });
  const quad = new FullScreenQuad(paint);
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(clouds);
  quad.render(renderer);
  renderer.setRenderTarget(before);
  quad.dispose();
  paint.dispose();
  skyUniforms.uClouds.value = clouds.texture;
  // (A phone may take the chip away from a page and give it back empty: then they are painted again.)
  renderer.domElement.addEventListener('webglcontextrestored', () => (clouds?.dispose(), (clouds = null)), { once: true });
}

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
