import * as THREE from 'three';
import { breathe } from '../look/air';
import { SNOW } from '../look/season';
import { SKY_PARS, skyUniforms } from '../look/sky';
import type { ValleyLand } from './valleyLand';
import type { LakeMirror } from './waterMirror';

/**
 * How the valley's water looks: one shader for all of it, in the drawn manner of the flooded fields (look/water.ts).
 * Flat tones by how deep it is, each with an edge; the sky in it, more the flatter one looks along it; light bands
 * lying on it; and a thin white line where it meets the land. No picture is painted for it and nothing is drawn twice
 * but the mountain in the lake (waterMirror.ts).
 *
 * What a phone pays for each pixel: one look at the land's height, and two or three more only within a few metres of a
 * shore; four to six soft noises; no clouds in the mirror but on the lake.
 */
export type WaterKind = 'sea' | 'river' | 'lake';

const VERTEX = /* glsl */ `
attribute vec3 run;
varying vec3 vAt;
varying vec3 vRun;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vRun = run;
  #ifdef RIVER
    // Far off the ground is drawn with squares wider than a brook, and would close over it in places: there the water
    // stands a little higher than it does, so that it stays one unbroken ribbon.
    at.y += 2.4 * smoothstep(280.0, 1000.0, distance(at.xyz, cameraPosition));
  #endif
  vec4 mvPosition = viewMatrix * at;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */ `
varying vec3 vAt;
varying vec3 vRun;
uniform sampler2D uLand;
/** The land's corner, one over its step, and how many heights a side. */
uniform vec4 uLandAt;
#ifdef LAKE
  uniform sampler2D uMirror;
  uniform vec4 uMirrorAt;
  uniform float uMirrorOn;
  uniform vec2 uMirrorStir;
  uniform vec2 uPicture;
#endif
#include <common>
#include <fog_pars_fragment>
vec3 developed(vec3 c) {
  #ifdef TONE_MAPPING
    return toneMapping(c);
  #else
    return c;
  #endif
}
/** A colour by day, in the evening and at night. */
vec3 lit(vec3 day, vec3 late, vec3 dark) { return developed(mix(mix(day, late, uGolden), dark, uNight)); }
float landAt(vec2 at) { return texture2D(uLand, ((at - uLandAt.xy) * uLandAt.z + 0.5) / uLandAt.w).r; }
/** Noise whose marks are about as large in the picture near by as far off: drawn twice as large at every doubling of the distance. */
float marks(vec2 p, float far) {
  float l = max(log2(far / 26.0), -1.0);
  float i = floor(l);
  return mix(skyNoise(p * exp2(-i) + i * 7.3), skyNoise(p * exp2(-i - 1.0) + i * 7.3 + 7.3), l - i);
}
/** 0 below a line and 1 above it, with an edge as fine as the picture can show, near by and far off. */
float over(float line, float v) {
  float soft = 0.75 * fwidth(v) + 0.0015;
  return smoothstep(line - soft, line + soft, v);
}
/** The sky low down without its clouds: enough for water that is never still. */
vec3 plainSky(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(airAt(d), uSkyHigh, pow(up, 0.6));
  c = mix(c, vec3(0.80, 0.36, 0.33), uGolden * (1.0 - uNight) * 0.5 * exp(-(up - 0.3) * (up - 0.3) / 0.035));
  return mix(c, uCloud, 0.35 * uOvercast);
}

void main() {
  vec3 way = vAt - cameraPosition;
  float far = length(way);
  way /= far;
  float t = uSkyTime;

  // How deep it is, and how far it is to the shore: the depth over how steeply the land goes down there.
  float deep = vAt.y - landAt(vAt.xz);
  #ifdef SEA
    // (Off the map it is simply deep.)
    vec2 off = abs(vAt.xz - uLandAt.xy - 0.5 * (uLandAt.w - 1.0) / uLandAt.z) - 0.5 * (uLandAt.w - 1.0) / uLandAt.z;
    deep = mix(deep, 14.0, smoothstep(-260.0, -10.0, max(off.x, off.y)));
  #endif
  float shore = 40.0;
  if (deep < 3.0 && far < 700.0) {
    vec2 down = vec2(landAt(vAt.xz + vec2(3.0, 0.0)), landAt(vAt.xz + vec2(0.0, 3.0))) - (vAt.y - deep);
    shore = deep / max(length(down) / 3.0, 0.03);
  }

  // The marks on it: long low ones lying across the wind, or drawn out along a river and going down with it.
  #ifdef SEA
    float n = marks(vAt.xz * vec2(0.42, 0.085) + t * vec2(-0.16, 0.02), far);
    float n2 = marks(vAt.xz * vec2(1.05, 0.26) + t * vec2(0.14, 0.05) + 31.0, far);
  #elif defined(LAKE)
    float n = marks(vAt.xz * vec2(0.07, 0.5) + t * vec2(0.02, 0.09), far * 0.5);
    float n2 = marks(vAt.xz * vec2(0.11, 0.33) + t * vec2(-0.03, 0.06) + 31.0, far * 0.5);
  #else
    vec2 on = vec2(vRun.x - t * vRun.z, vRun.y);
    float n = marks(on * vec2(0.11, 0.85) + vec2(0.0, 0.05 * t), far);
    float n2 = marks(on * vec2(0.26, 1.7) + vec2(-0.06 * t, 31.0), far);
  #endif

  // What it is of itself: flat tones, the paler the shallower, with an edge between them that wanders.
  float under = deep + 0.7 * (n2 - 0.5);
  #ifdef SEA
    vec3 body = mix(vec3(0.035, 0.155, 0.185), vec3(0.018, 0.085, 0.135), over(3.2, under));
    body = mix(vec3(0.075, 0.27, 0.25), body, over(1.3, under));
    body = mix(vec3(0.24, 0.40, 0.31), body, over(0.52, under));
  #elif defined(LAKE)
    vec3 body = mix(vec3(0.055, 0.175, 0.185), vec3(0.018, 0.072, 0.105), over(2.1, under));
    body = mix(vec3(0.12, 0.26, 0.22), body, over(1.0, under));
    body = mix(vec3(0.26, 0.34, 0.24), body, over(0.42, under));
  #else
    vec3 body = mix(vec3(0.045, 0.160, 0.168), vec3(0.018, 0.085, 0.115), over(1.7, under));
    body = mix(vec3(0.085, 0.215, 0.190), body, over(0.8, under));
    body = mix(vec3(0.19, 0.27, 0.195), body, over(0.34, under));
  #endif
  vec3 c = developed(body * mix(mix(vec3(1.0), vec3(1.15, 0.72, 0.80), uGolden), vec3(0.16, 0.24, 0.50), uNight));

  // The sky in it.
  float calm = 1.0 / (1.0 + far * 0.02);
  #ifdef LAKE
    vec3 up = normalize(vec3((n2 - 0.5) * 0.02, 1.0, (n - 0.5) * 0.05 * calm));
  #else
    vec3 up = normalize(vec3((n2 - 0.5) * 0.10, 1.0, (n - 0.5) * 0.10));
  #endif
  vec3 back = reflect(way, up);
  back.y = max(back.y, 0.004);
  back = normalize(back);
  float level = max(-way.y, 0.0);
  /** How much of the sky stands open to it, and is not hidden by a hill. */
  float open = 1.0;
  #ifdef LAKE
    // (A little darker than it is: so the white mountain is the brightest thing in the lake.)
    vec3 sky = skyAt(back) * 0.86;
    float mirror = 0.34 + 0.62 * pow(1.0 - level, 5.0);
    if (uMirrorOn > 0.0) {
      // The mountain, pulled a little to and fro by the ripples: more the nearer the water is, as far as an eye sees that.
      vec2 at = gl_FragCoord.xy / uPicture * uMirrorAt.xy + uMirrorAt.zw;
      at += vec2(n - 0.5, 0.55 * (n2 - 0.5)) * 0.021 * uMirrorStir;
      vec4 hill = texture2D(uMirror, at);
      vec3 seen = hill.rgb / max(hill.a, 0.01);
      float there = smoothstep(0.35, 0.65, hill.a) * uMirrorOn;
      sky = mix(sky, mix(developed(seen * seen * 1.5), airAt(back), 0.06 + 0.12 * uGolden), there);
      open = 1.0 - 0.9 * there;
    }
  #else
    vec3 sky = plainSky(back);
    // (Of the clouds only that there are some: soft patches of light, pulled along by the ripples.)
    vec2 drifts = back.xz / (back.y + 0.18) * 1.5 + t * vec2(0.012, 0.007);
    sky = mix(sky, uCloud * mix(1.0, 0.45, uNight), 0.42 * smoothstep(0.48, 0.64 - 0.1 * uOvercast, skyNoise(drifts)) * smoothstep(0.02, 0.12, back.y));
    #ifdef SEA
      float mirror = 0.16 + 0.60 * pow(1.0 - level, 5.0);
    #else
      float mirror = 0.22 + 0.62 * pow(1.0 - level, 4.0);
      if (far < 260.0) {
        // The bank across the water, dark in it: what is looked at that way is land if it stands higher than the look does by then.
        float climb = back.y / length(back.xz);
        vec2 along = normalize(back.xz);
        float wall = max(landAt(vAt.xz + along * 6.0) - vAt.y - 6.0 * climb, landAt(vAt.xz + along * 15.0) - vAt.y - 15.0 * climb);
        sky = mix(sky, lit(vec3(0.060, 0.085, 0.045), vec3(0.075, 0.050, 0.050), vec3(0.008, 0.013, 0.032)), 0.8 * smoothstep(-0.05, 0.12, wall + 0.5 * (n - 0.5)));
      }
    #endif
  #endif
  // (Looked along at last it is all sky, and so it has no end.)
  mirror = mix(mirror, 1.0, smoothstep(0.035, 0.0, level) * 0.75);
  c = mix(c, sky, mirror);

  // Light lying on it in bands, and a few darker ones.
  float shows = (1.0 - smoothstep(900.0, 2600.0, far)) * (1.0 - 0.5 * smoothstep(0.15, 0.6, level));
  #ifdef LAKE
    c = mix(c, airAt(back), 0.26 * over(0.71, n) * shows);
  #else
    float lies = 0.56 * n + 0.44 * n2;
    // (Each is a thin wash with a drawn line round it, as water is drawn; from far off only the wash is left.)
    float tone = over(0.612, lies);
    float drawn = tone * (1.0 - over(0.612 + clamp(1.1 * fwidth(lies), 0.012, 0.05), lies)) * (1.0 - smoothstep(60.0, 220.0, far));
    c = mix(c, lit(vec3(0.42, 0.58, 0.62), vec3(0.95, 0.52, 0.36), vec3(0.05, 0.09, 0.21)), (0.24 * tone + 0.42 * drawn) * shows);
    c = mix(c, c * 0.80, (1.0 - over(0.37, lies)) * shows);
  #endif

  // By day the sun glitters on it, on the side it stands: small hard strokes, many under it and fewer to either side.
  float bright = (1.0 - uGolden) * (1.0 - uNight) * (1.0 - 0.6 * uOvercast) * smoothstep(0.55, 0.985, dot(normalize(back.xz), normalize(uSunWay.xz + vec2(1e-5)))) * smoothstep(0.30, 0.04, level);
  if (bright > 0.01) c = mix(c, vec3(1.0, 0.985, 0.92), 0.9 * over(0.80 - 0.17 * bright, 0.62 * n2 + 0.38 * n) * open);

  // The low sun's road over the water, broken into strokes; at night the moon's.
  if (uGolden + uNight > 0.0) {
    float sun = max(dot(normalize(back.xz), normalize(uSunWay.xz)), 0.0);
    float moon = max(dot(normalize(back.xz), normalize(uMoonWay.xz)), 0.0);
    float wide = 0.62 * smoothstep(0.93, 0.998, sun) * uGolden * uSunUp;
    float pale = 0.55 * smoothstep(0.95, 0.999, moon) * uNight;
    float stroke = 0.6 * n2 + 0.4 * n;
    c = mix(c, vec3(1.0, 0.80, 0.50), over(0.74, stroke + wide * 0.42) * step(0.01, wide) * 0.85 * open);
    c = mix(c, vec3(0.62, 0.74, 0.98), over(0.74, stroke + pale * 0.42) * step(0.01, pale) * 0.8 * open);
  }

  vec3 white = lit(vec3(0.86, 0.90, 0.88), vec3(1.10, 0.74, 0.56), vec3(0.13, 0.20, 0.40));
  // (No line thinner than the picture can hold: it widens with distance, and then goes.)
  float pen = max(0.05, far * 0.0016);
  #ifdef RIVER
    // Down a quick river go thin white threads.
    float quick = smoothstep(0.5, 1.4, vRun.z);
    float thread = skyNoise(on * vec2(0.09, 1.9) + 3.0) * 0.72 + 0.28 * skyNoise(on * vec2(0.3, 0.5) + 9.0);
    c = mix(c, white, 0.5 * quick * over(0.752, thread) * (1.0 - smoothstep(40.0, 130.0, far)));
  #endif
  if (shore < 14.0) {
    float seen = 1.0 - smoothstep(260.0, 700.0, far);
    float wander = skyNoise(vAt.xz * 0.16 + 5.0);
    #ifdef SEA
      // The sea's line goes in and out as one breathes, and another follows further out, broken.
      float swing = 0.5 + 0.5 * sin(t * 0.62 + wander * 5.0);
      float first = 0.35 + 2.0 * swing + 0.9 * (n2 - 0.5);
      float line = 1.0 - smoothstep(0.13 + pen, 0.18 + pen * 2.0, abs(shore - first));
      // (Between it and the sand the water is thin.)
      c = mix(c, developed(mix(vec3(0.36, 0.47, 0.38), vec3(0.50, 0.36, 0.33), uGolden) * mix(1.0, 0.2, uNight)), 0.5 * (1.0 - smoothstep(first - 0.1, first, shore)));
      float next = 5.0 + 1.6 * sin(t * 0.41 + wander * 6.0) + 1.6 * (n - 0.5);
      line = max(line, 0.75 * (1.0 - smoothstep(0.10 + pen, 0.16 + pen * 2.0, abs(shore - next))) * smoothstep(0.42, 0.50, skyNoise(vAt.xz * 0.23 + 0.05 * t)));
      line = max(line, 1.0 - smoothstep(0.16, 0.3 + pen, shore));
    #else
      float first = 0.24 + 0.12 * sin(t * 0.8 + wander * 9.0) + 0.3 * (n2 - 0.5);
      float line = 1.0 - smoothstep(0.03 + pen, 0.06 + pen * 1.6, abs(shore - first));
      line *= smoothstep(0.30, 0.40, skyNoise(vAt.xz * 0.45 + 0.04 * t));
      // A second one further out follows it, thinner and in pieces, and under the bank it is dark.
      float next = 1.15 + 0.5 * wander + 0.22 * sin(t * 0.55 + wander * 7.0) + 0.5 * (n2 - 0.5);
      line = max(line, 0.6 * (1.0 - smoothstep(0.02 + 0.8 * pen, 0.05 + 1.5 * pen, abs(shore - next))) * smoothstep(0.50, 0.58, wander + 0.35 * (n - 0.5)));
      c *= 1.0 - 0.34 * (1.0 - smoothstep(0.1, 0.55 + pen, shore));
    #endif
    c = mix(c, white, line * seen * 0.9);
    #ifdef RIVER
      // In spring the petals gather where the water stands, along the walls of the moats and the canal.
      if (uSeason.x > 0.0) {
        float raft = skyNoise(vAt.xz * 0.23 + t * 0.012) * 0.6 + skyNoise(vAt.xz * 1.6) * 0.4;
        c = mix(c, lit(vec3(0.80, 0.46, 0.52), vec3(1.0, 0.50, 0.42), vec3(0.14, 0.14, 0.32)), uSeason.x * 0.85 * (1.0 - quick) * smoothstep(0.58, 0.61, raft + 0.10 - 0.035 * shore));
      }
    #endif
    #ifndef SEA
      // In winter ice stands out from the shore, with snow on it.
      if (uSeason.w > 0.0) {
        float out1 = 1.2 + 5.5 * skyNoise(vAt.xz * 0.12 + 40.0) + 1.2 * skyNoise(vAt.xz * 0.9);
        float ice = 1.0 - smoothstep(out1 * uSeason.w - 0.08 - pen, out1 * uSeason.w, shore);
        vec3 snow = developed(${SNOW} * mix(mix(vec3(1.02, 1.07, 1.16), vec3(1.12, 0.92, 0.95), uGolden), vec3(0.2, 0.28, 0.52), uNight));
        c = mix(c, developed(vec3(0.25, 0.32, 0.46) * mix(1.0, 0.25, uNight)), 0.6 * uSeason.w * (1.0 - smoothstep(out1, out1 + 0.35 + pen, shore)));
        c = mix(c, snow, ice);
      }
    #endif
  }

  gl_FragColor = linearToOutputTexel(vec4(c, 1.0));
  #include <fog_fragment>
}`;

const picture = new THREE.Vector2();

export function waterMaterial(kind: WaterKind, land: ValleyLand, heights: THREE.Texture, mirror?: LakeMirror): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    name: `Water_${kind}`,
    fog: true,
    defines: { [kind.toUpperCase()]: '' },
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uLand: { value: heights },
      uLandAt: { value: new THREE.Vector4(land.x0, land.z0, 1 / land.step, land.count) },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  if (mirror) Object.assign(mat.uniforms, mirror.uniforms, { uPicture: { value: picture } });
  mat.onBeforeCompile = (shader) => {
    // (The sky's part brings the air's with it: the fog's is taken out so that nothing is said twice.)
    breathe(shader);
    Object.assign(shader.uniforms, skyUniforms);
    const [before, after] = [shader.fragmentShader.indexOf('uniform vec3 uSunWay;'), shader.fragmentShader.indexOf('uniform vec3 uSunEdge;')];
    shader.fragmentShader = shader.fragmentShader.slice(0, before) + SKY_PARS + shader.fragmentShader.slice(after);
  };
  mat.customProgramCacheKey = () => `valley-water-${kind}`;
  return mat;
}
/** How large the picture is, in its own pixels: told before the lake is drawn. */
export function tellPicture(renderer: THREE.WebGLRenderer): void {
  renderer.getDrawingBufferSize(picture);
}
