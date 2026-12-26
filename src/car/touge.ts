import * as THREE from 'three';
import { breathe } from '../look/air';
import { toonMaterial } from '../look/toon';
import { inCarLight, TO_SUN } from './carLight';
import { LINEWORK_GLSL, lineworkSheet } from './linework';

/**
 * A trial of a car drawn as the 1990s racing anime drew theirs: plain paint, clean lines, and light with hard edges.
 * Asked for with `&carlook=touge` in any page's address (docs/car.md, "Less of a cartoon"); without it nothing here runs.
 * What is borrowed is how a car is drawn and lit, never a car of theirs.
 *
 *   the lines   drawn as shapes (linework.ts), not a picture stretched over the body
 *   the paint   one plain colour under them, and the very same for whatever is bolted on
 *   the shine   what the paint faces, in flat tones: pale sky above, dark land below, the horizon along the flank
 *   the glass   dark, with a slanting streak of sky
 *   the surface the lumps of the generated shape evened out of its light (its outline is left as it is)
 */
/**
 * Which car is drawn: the one made of panels (car/maker), unless `&carlook=` says otherwise. `plain` is the generated
 * car as it was before, `touge` the trial below. An address that names a car read from a file (`&car=generated`) means
 * that one, plain. (A build can be given another by itself, for a host that keeps no switches: scripts/portable.mjs.)
 */
const carLook = (): string => {
  if (typeof location === 'undefined') return 'plain';
  const asks = new URLSearchParams(location.search);
  const car = asks.get('car');
  return asks.get('carlook') ?? (car && car !== 'made' ? 'plain' : import.meta.env.VITE_CARLOOK || 'made');
};
export const tougeAsked = (): boolean => carLook() === 'touge';
export const madeAsked = (): boolean => carLook() === 'made';

export const TOUGE_LINE = { thick: 0.012, colour: 0x16090b };

/**
 * Even out the light on a lumpy surface: the shape is smoothed until its lumps are gone, and which way THAT faces is
 * what the light falls on. The body itself does not move.
 */
export function evenNormals(geometry: THREE.BufferGeometry, times = 40, evened = 60): void {
  const { index } = geometry;
  const at = geometry.getAttribute('position');
  if (!index) return;
  // Corners that stand at one place are one corner, whatever piece of a picture each of them wears.
  const places = new Map<string, number>();
  const which = new Uint32Array(at.count);
  const start: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const key = `${Math.round(at.getX(i) * 1e4)},${Math.round(at.getY(i) * 1e4)},${Math.round(at.getZ(i) * 1e4)}`;
    if (!places.has(key)) places.set(key, places.size), start.push(at.getX(i), at.getY(i), at.getZ(i));
    which[i] = places.get(key)!;
  }
  let now = new Float32Array(start);
  const beside: Array<Set<number>> = Array.from({ length: places.size }, () => new Set());
  for (let i = 0; i < index.count; i += 3) {
    const p = [0, 1, 2].map((k) => which[index.getX(i + k)]);
    for (let k = 0; k < 3; k++) beside[p[k]].add(p[(k + 1) % 3]).add(p[(k + 2) % 3]);
  }
  // (Whose neighbours are whose, laid end to end: it is gone through a few hundred times.)
  const from = new Uint32Array(beside.length + 1);
  beside.forEach((others, i) => (from[i + 1] = from[i] + others.size));
  const near = Uint32Array.from(beside.flatMap((others) => [...others]));
  let next = new Float32Array(now.length);
  for (let t = 0; t < times; t++) {
    for (let i = 0; i < beside.length; i++) {
      const many = from[i + 1] - from[i];
      let [x, y, z] = [0, 0, 0];
      for (let n = from[i]; n < from[i + 1]; n++) {
        const j = near[n] * 3;
        x += now[j];
        y += now[j + 1];
        z += now[j + 2];
      }
      next[i * 3] = many ? (now[i * 3] + x / many) / 2 : now[i * 3];
      next[i * 3 + 1] = many ? (now[i * 3 + 1] + y / many) / 2 : now[i * 3 + 1];
      next[i * 3 + 2] = many ? (now[i * 3 + 2] + z / many) / 2 : now[i * 3 + 2];
    }
    [now, next] = [next, now];
  }
  const smooth = new THREE.BufferGeometry();
  smooth.setAttribute('position', new THREE.BufferAttribute(now, 3));
  smooth.setIndex(Array.from({ length: index.count }, (_, i) => which[index.getX(i)]));
  smooth.computeVertexNormals();
  // Then the facings themselves are evened, each with those beside it, but never round a sharp edge.
  let faces = smooth.getAttribute('normal').array as Float32Array;
  for (let t = 0; t < evened; t++) {
    const to = new Float32Array(faces.length);
    for (let i = 0; i < beside.length; i++) {
      const at0 = i * 3;
      let [x, y, z] = [faces[at0], faces[at0 + 1], faces[at0 + 2]];
      for (let n = from[i]; n < from[i + 1]; n++) {
        const j = near[n] * 3;
        if (faces[at0] * faces[j] + faces[at0 + 1] * faces[j + 1] + faces[at0 + 2] * faces[j + 2] < 0.8) continue;
        x += faces[j];
        y += faces[j + 1];
        z += faces[j + 2];
      }
      const long = Math.hypot(x, y, z) || 1;
      to[at0] = x / long;
      to[at0 + 1] = y / long;
      to[at0 + 2] = z / long;
    }
    faces = to;
  }
  const normals = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) normals.set(faces.subarray(which[i] * 3, which[i] * 3 + 3), i * 3);
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
}

/** The paint a shade deeper, as far as it is a strong colour: a white car stays white. */
const DEEPER = /* glsl */ `
  float tgStrong = 1.0 - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)) / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.02);
  diffuseColor.rgb *= mix(1.0, mix(0.72, 0.95, uNight), smoothstep(0.1, 0.8, tgStrong));
`;
/** What stands round the car, in it: three flat tones with hard edges. `tgPaint` and `tgGlass` say how much of a place is which. */
const SHINE = /* glsl */ `{
  vec3 tgN = normalize(normal);
  vec3 tgV = normalize(vViewPosition);
  mat3 tgWorld = transpose(mat3(viewMatrix));
  vec3 tgSees = tgWorld * reflect(-tgV, tgN);
  float tgEdge = pow(1.0 - max(dot(tgN, tgV), 0.0), 3.0);
  float tgOver = smoothstep(0.075, 0.09, tgSees.y);
  float tgHigh = smoothstep(0.50, 0.515, tgSees.y);
  vec3 tgLow = mix(mix(vec3(0.80, 0.88, 0.95), vec3(1.0, 0.66, 0.34), uGolden), vec3(0.20, 0.30, 0.55), uNight);
  vec3 tgTop = mix(mix(vec3(0.26, 0.42, 0.66), vec3(0.34, 0.30, 0.48), uGolden), vec3(0.03, 0.05, 0.13), uNight);
  vec3 tgSky = mix(tgLow, tgTop, tgHigh);
  vec3 tgOnPaint = tgSky;
  float tgGloss = min(uShine * 3.0, 1.0) * tgPaint;
  outgoingLight *= 1.0 - 0.26 * (1.0 - tgOver) * tgGloss;
  outgoingLight = mix(outgoingLight, tgOnPaint, tgOver * (0.04 + 0.5 * tgEdge) * tgGloss);
  // By night an edge of moonlight, or the car is lost against the dark from behind.
  outgoingLight += vec3(0.30, 0.42, 0.75) * uNight * 0.2 * smoothstep(0.66, 0.70, 1.0 - max(dot(tgN, tgV), 0.0)) * tgOver * tgGloss;
  // Glass: the same sky, with one broad streak and one thin one aslant.
  float tgSlant = vBodyAt.z * 0.8 + vBodyAt.y + abs(vBodyAt.x) * 0.35;
  float tgStreak = max(step(abs(tgSlant - 0.86), 0.085), step(abs(tgSlant - 0.70), 0.022));
  outgoingLight = mix(outgoingLight, tgSky, tgGlass * tgOver * (0.05 + 0.10 * tgStreak + 0.4 * tgEdge));
}
#include <opaque_fragment>`;

/**
 * The paint, the glass and the metal of the car the game drives, as a painter lays them (carLight.ts has what they are
 * mixed from). What moves as she turns is found from the way each place looks out: the end of the land lies along her
 * shoulders as one crisp pale line, over it the low sky as a wash of her own paint made lighter, under it the ground.
 */
const DRAWN = /* glsl */ `{
  ${TO_SUN}
  vec3 cN = normalize(normal);
  vec3 cV = normalize(vViewPosition);
  mat3 cW = transpose(mat3(viewMatrix));
  vec3 cNw = cW * cN;
  vec3 cSees = cW * reflect(-cV, cN);
  float cRim = 1.0 - max(dot(cN, cV), 0.0);
  float cLit = carSun * smoothstep(-0.02, 0.24, dot(cN, carSunV));
  float cOpen = mix(0.6, 1.0, carSun);
  float cPlain = 1.0 - tgGlass;
  vec3 cPale = carLow() * cOpen;

  float cGraze = cRim * cRim;
  float cAt = cSees.y + 0.010 * sin(vBodyAt.x * 7.0 + vBodyAt.z * 4.0);
  float cSoft = max(fwidth(cAt), 0.012);
  float cOver = smoothstep(0.0, cSoft * 1.4, cAt);
  // (Along the car on her sides, across her on the two screens; and it goes by as she turns under the sky.)
  float cSlant = (abs(vBodyAt.x) > 0.62 && abs(cN.y) < 0.9 ? vBodyAt.z : vBodyAt.x) + vBodyAt.y * 1.1 + 0.9 * normalize(vec2(uCarIn[0].x, uCarIn[2].x) + 1e-4).y;
  float cEdge = fwidth(cSlant) * 0.8;
  // (Whatever is all glass has no need of what the paint is made of.)
  if (tgGlass < 1.0) {
  // (Her own colour is never lost in the shade: she is the strongest thing in the picture.)
  outgoingLight += diffuseColor.rgb * tgPaint * (1.0 - carSun) * mix(0.08, 0.20, uGolden) * (1.0 - uNight);
  // ---- The form: two washes, warm and cool, lighter above and deeper below.
  outgoingLight *= mix(vec3(1.0), carTone(cLit) * mix(0.70, 1.10, smoothstep(-0.25, 0.9, cNw.y)), cPlain);
  // Low down the light is lost under her, and what comes is the road's: dust and warm shade.
  float cLow = smoothstep(0.66, 0.12, vBodyAt.y);
  outgoingLight = mix(outgoingLight, outgoingLight * 0.50 + diffuseColor.rgb * carLand() * 0.16 + carLand() * 0.012, cLow * cPlain * 0.9);
  // Dark gathers round the wheels' arches, and in the fold where the glass ends and the boot begins.
  float cArch = length(vec2(abs(vBodyAt.z) - 1.277, vBodyAt.y - 0.362)) - 0.402;
  outgoingLight *= 1.0 - 0.42 * exp(-max(cArch, 0.0) * 17.0) * step(0.55, abs(vBodyAt.x)) * step(vBodyAt.y, 0.86);
  outgoingLight *= 1.0 - 0.34 * tgPaint * exp(-abs(vBodyAt.z + 1.80) * 11.0) * smoothstep(0.55, 0.9, cNw.y);

  // ---- The shine of paint.
  float cGloss = min(uShine * 3.0, 1.0) * tgPaint;
  float cSky = cOver * (1.0 - smoothstep(0.30, 0.46, cAt));
  float cLine = cOver * (1.0 - smoothstep(0.06, 0.06 + cSoft * 2.0, cAt));
  // (The lighter tone of her own paint leans to the sun's yellow: a red that is only whitened is pink.)
  vec3 cLighter = mix(outgoingLight * vec3(1.62, 1.75, 1.45) + vec3(0.030, 0.024, 0.018), cPale, 0.13);
  outgoingLight = mix(outgoingLight, cLighter, cSky * (0.16 + 0.62 * cGraze) * cGloss);
  outgoingLight = mix(outgoingLight, carHigh() * cOpen, smoothstep(0.46, 0.50, cAt) * (0.03 + 0.30 * cGraze) * cGloss);
  outgoingLight = mix(outgoingLight, cPale, cLine * (0.16 + 0.42 * cRim) * cGloss);
  // (Just under that line the land is darkest, and nearer it is the road again.)
  outgoingLight *= 1.0 - 0.30 * (1.0 - cOver) * smoothstep(-0.42, -0.02, cAt) * cGloss;
  outgoingLight += carLand() * 0.05 * smoothstep(-0.15, -0.6, cAt) * cGloss;
  // The sun itself: a hot spot with an edge, in a soft one.
  float cHot = dot(cSees, cW * carSunV);
  outgoingLight += mix(vec3(1.0, 0.90, 0.72), vec3(1.0, 0.62, 0.30), uGolden) * (1.0 - uNight) * carSun * cGloss * (0.10 * smoothstep(0.80, 0.93, cHot) + 0.55 * smoothstep(0.972, 0.980, cHot));
  outgoingLight += vec3(0.30, 0.42, 0.75) * uNight * 0.2 * smoothstep(0.66, 0.70, cRim) * cOver * cGloss;

  // ---- Metal: ground, a dark line, sky.
  if (tgMetal > 0.0) {
    vec3 cBand = mix(carLand() * 0.40, cPale, smoothstep(-0.02, 0.03, cAt));
    cBand *= 1.0 - 0.7 * smoothstep(-0.30, -0.04, cAt) * (1.0 - smoothstep(-0.02, 0.03, cAt));
    outgoingLight = mix(outgoingLight, cBand * (diffuseColor.rgb * 0.8 + 0.15), 0.6 * tgMetal);
  }
  }

  // ---- Glass: dark, with the room behind it, the sky down from its upper edge, and a slanting light that slides as she turns.
  if (tgGlass > 0.0) {
    vec3 cGlass = vec3(0.010, 0.016, 0.028);
    vec3 cDay = cPale * vec3(0.10, 0.145, 0.17);
    vec3 cIn = mat3(uCarIn) * cW * -cV;
    if (vBodyAt.z < -0.9 && cIn.z > 0.05 && uCarThere > 0.0) {
      // The windscreen's light seen through her, and the two seats before it.
      vec3 cSeat = vBodyAt + cIn * ((-0.30 - vBodyAt.z) / cIn.z);
      vec3 cFront = vBodyAt + cIn * ((0.42 - vBodyAt.z) / cIn.z);
      float cX = abs(cSeat.x) - 0.35;
      float cSeats = max(smoothstep(0.235, 0.215, abs(cX)) * smoothstep(0.985, 0.965, cSeat.y + cX * cX * 1.6), smoothstep(1.0, 0.92, length(vec2(cX / 0.135, (cSeat.y - 1.055) / 0.095))));
      float cThrough = smoothstep(0.88, 0.93, cFront.y) * smoothstep(1.24, 1.19, cFront.y + abs(cFront.x) * 0.06) * smoothstep(0.70, 0.66, abs(cFront.x));
      cGlass = mix(cGlass, cDay, cThrough * (1.0 - cSeats));
    }
    cGlass += carHigh() * cOpen * 0.42 * smoothstep(1.02, 1.33, vBodyAt.y);
    float cStreak = fract(cSlant * 0.55 + 0.05);
    cStreak = smoothstep(0.30, 0.30 + cEdge, cStreak) * (1.0 - smoothstep(0.32, 0.50, cStreak)) + 0.8 * smoothstep(0.56, 0.56 + cEdge, cStreak) * (1.0 - smoothstep(0.585, 0.585 + cEdge, cStreak));
    cGlass = mix(cGlass, cPale * 0.7, cStreak * 0.36);
    cGlass = mix(cGlass, cPale, 0.40 * cGraze * cRim * cOver);
    outgoingLight = mix(outgoingLight, cGlass, tgGlass);
  }
  outgoingLight += (diffuseColor.rgb * cPlain + 0.03) * carLantern(cNw);
  outgoingLight *= 1.0 - carHollow() * cPlain;
}
#include <opaque_fragment>`;

/** The black line where a kit's panel meets the car: `aSeam` is 1 on its edge and nothing 5 cm in (and nothing at all on what has no such edge). */
const SEAM = /* glsl */ `
  float tgSeam = smoothstep(-0.7, 0.7, (vSeam - 0.81) / max(fwidth(vSeam), 0.0001));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0103, 0.0037, 0.0048), tgSeam);`;
function seamed(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSeam;\nvarying float vSeam;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSeam = aSeam;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeam;');
}
/** One flat colour, with those lines and the car's lines on it: for panels of a kit that are not painted. */
export function tougeBare(color: number): THREE.MeshToonMaterial {
  const mat = toonMaterial({ bare: true, color, rimStrength: 0.1, side: THREE.DoubleSide });
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    seamed(shader);
    shader.uniforms.uLines = { value: lineworkSheet() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFaces;\nattribute vec3 aRest;\nvarying vec3 vFacing;\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacing = aFaces;\nvRest = aRest;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFacing;\nvarying vec3 vRest;${LINEWORK_GLSL}`).replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      vec4 tgDrawn = linework(vRest, normalize(vFacing));
      diffuseColor.rgb = mix(diffuseColor.rgb, pow(tgDrawn.rgb / max(tgDrawn.a, 0.001), vec3(2.2)), tgDrawn.a);
      ${SEAM}`
    );
  };
  mat.customProgramCacheKey = () => 'touge-bare';
  return mat;
}
/** Say, for each point of a shape, where it was and which way it faced before any kit moved it: by that its lines are looked up. */
export function atRest(geometry: THREE.BufferGeometry): void {
  const [at, n] = [geometry.getAttribute('position'), geometry.getAttribute('normal')];
  const copy = (from: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => new THREE.BufferAttribute(Float32Array.from({ length: from.count * 3 }, (_, i) => from.getComponent(Math.floor(i / 3), i % 3)), 3);
  if (!geometry.getAttribute('aRest')) geometry.setAttribute('aRest', copy(at));
  if (!geometry.getAttribute('aFaces')) geometry.setAttribute('aFaces', copy(n));
}

/** For a car made of panels: each place says by itself how much of it is paint, what colour the rest is, and whether it is glass. */
const TINTED = /* glsl */ `
        tgPaint = vTint.a;
        tgGlass = step(0.5, vGlass) * step(vGlass, 1.5);
        tgMetal = step(1.5, vGlass);
        diffuseColor.rgb = mix(vTint.rgb, diffuseColor.rgb, vTint.a);`;
/** Give a material the trial's paint. `body`: it is the car's own shell, and wears the line work; `tinted`: it is a car made of panels. */
function touge(mat: THREE.MeshToonMaterial, body: boolean, tinted = false): THREE.MeshToonMaterial {
  const inner = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    // (How glossy the chosen finish is still says how much the paint shines; the usual drawn shine is not used.)
    shader.uniforms.uShine = shader.uniforms.uGlint;
    shader.uniforms.uGlint = { value: 0 };
    seamed(shader);
    if (body) {
      shader.uniforms.uLines = { value: lineworkSheet() };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFaces;\nvarying vec3 vBodyFaces;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBodyFaces = aFaces;');
    }
    if (tinted) {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTint;\nattribute float aGlass;\nvarying vec4 vTint;\nvarying float vGlass;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint = aTint;\nvGlass = aGlass;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTint;\nvarying float vGlass;');
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uShine;${body ? `\nvarying vec3 vBodyFaces;${LINEWORK_GLSL}` : ''}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        ${DEEPER}
        float tgPaint = 1.0;
        float tgGlass = 0.0;
        float tgMetal = 0.0;
        ${
          body
            ? /* glsl */ `
        vec3 tgFaces = normalize(vBodyFaces);
        vec4 tgDrawn = linework(vBodyAt, tgFaces);
        // The mirrors' own glass, which looks back.
        float tgMirror = step(0.8, abs(vBodyAt.x)) * step(0.9, vBodyAt.y) * step(vBodyAt.z, 0.7) * step(0.15, vBodyAt.z) * smoothstep(0.55, 0.6, -tgFaces.z);
        tgDrawn = mix(tgDrawn, vec4(0.20, 0.25, 0.32, 1.0), tgMirror);
        // The dark of the arches, with its edge a true circle, and what is underneath.
        float tgAxle = length(vec2(abs(vBodyAt.z) - 1.277, vBodyAt.y - 0.366));
        float tgArch = (1.0 - smoothstep(0.412, 0.416, tgAxle)) * step(0.5, abs(vBodyAt.x));
        tgArch = max(tgArch, smoothstep(0.84, 0.88, -tgFaces.y) * max(step(vBodyAt.y, 0.3), step(tgAxle, 0.462)));
        tgDrawn = mix(tgDrawn, vec4(0.055, 0.05, 0.055, 1.0), tgArch);
        vec3 tgColour = tgDrawn.rgb / max(tgDrawn.a, 0.001);
        tgGlass = tgDrawn.a * smoothstep(1.3, 1.45, tgColour.b / max(tgColour.r, 0.01));
        tgPaint = 1.0 - tgDrawn.a;
        diffuseColor.rgb = mix(diffuseColor.rgb, pow(tgColour, vec3(2.2)), tgDrawn.a);`
            : tinted ? TINTED : ''
        }
        ${SEAM}
        tgPaint *= 1.0 - tgSeam;
        tgGlass *= 1.0 - tgSeam;
        tgMetal *= 1.0 - tgSeam;`
      )
      .replace('#include <opaque_fragment>', body ? SHINE : DRAWN);
    if (!body) inCarLight(shader);
  };
  mat.customProgramCacheKey = () => `touge-${body ? 'body' : tinted ? 'made' : 'part'}:${key}`;
  return mat;
}

/** The body's material: the car's red all over, which the garage's spray finds and changes as it does the drawing's. Give it its tail lamps after this, which also tell it where on the body a place is. */
export function tougeBody(): THREE.MeshToonMaterial {
  return touge(plainRed(), true);
}
/** The same for a car made of panels, which carry their own colours. */
export function tougeMade(): THREE.MeshToonMaterial {
  const mat = plainRed();
  mat.defines = { ...mat.defines, MADE: '' };
  return touge(mat, false, true);
}
function plainRed(): THREE.MeshToonMaterial {
  const red = new THREE.DataTexture(new Uint8Array([0xc9, 0x45, 0x39, 255]), 1, 1);
  red.colorSpace = THREE.SRGBColorSpace;
  red.needsUpdate = true;
  const mat = toonMaterial({ bare: true, map: red, glint: 0.35, rimStrength: 0 });
  mat.defines = { ...mat.defines, TOUGE: '' };
  return mat;
}
/** The ink of a joint: a ribbon lying on the car (car/maker/sheet.ts), as wide as it says, but never thinner on the screen than a pen's stroke. */
export function lineMaterial(color: number): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = (shader) => {
    breathe(shader);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOut;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      {
        float wide = length(aOut);
        float far = -(modelViewMatrix * vec4(transformed, 1.0)).z;
        // (Far off it is let go thin again, or a small car would be all lines.)
        float least = min(0.0011 * far / projectionMatrix[1][1], 0.011) * mix(0.75, 1.2, smoothstep(0.0024, 0.005, wide));
        transformed += aOut / wide * max(wide, least);
      }`
    );
  };
  mat.customProgramCacheKey = () => 'joint-ink';
  return mat;
}
/** The wheels the car came with: their drawing is cut a hair too wide, and the white round it shows as slivers at the tyre's edge. */
export function trimRim(mat: THREE.MeshToonMaterial): void {
  const inner = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), step(0.455, length(vMapUv - 0.5)));');
  };
  mat.customProgramCacheKey = () => `trim:${key}`;
}
/** The same paint for what is bolted on. */
export const tougePart = (): THREE.MeshToonMaterial => touge(toonMaterial({ bare: true, color: 0xffffff, glint: 0.35, rimStrength: 0, side: THREE.DoubleSide }), false);
