import * as THREE from 'three';
import { toonMaterial } from '../look/toon';

/**
 * A trial of a less cartoonish car, asked for with `&carlook=touge` in any page's address (docs/car.md, "Less of a
 * cartoon"). Without the switch nothing here runs. What it borrows from the mountain-road racing anime of the 1990s is
 * how a car is lit, never a car of theirs:
 *
 *   the line    a hair, and a dark tone of the paint, in place of a thick black one
 *   the paint   deeper, and the drawing's own shine and shade taken off it, so that all the light on it is the world's
 *   the shine   a hard-edged picture of what the paint faces: pale sky above, dark land below, the horizon along the flank
 *   the glass   nearly black, with a slanting streak of sky
 *   the surface the lumps of the generated shape evened out of its light (its outline is left as it is)
 *
 * It cannot mend what is in the drawing or the shape: torn lines at the bumpers and mirrors, and soft edges.
 */
export const tougeAsked = (): boolean => typeof location !== 'undefined' && new URLSearchParams(location.search).get('carlook') === 'touge';

export const TOUGE_LINE = { thick: 0.009, colour: 0x16090b };

/** Even out the light on a lumpy surface: each corner's normal is drawn toward its neighbours', but not across an edge. */
export function evenNormals(geometry: THREE.BufferGeometry, times = 45, edge = 0.72): void {
  const { index } = geometry;
  const at = geometry.getAttribute('position');
  const had = geometry.getAttribute('normal');
  if (!index || !had) return;
  // Corners that stand at one place are one corner, whatever piece of the picture each of them wears.
  const places = new Map<string, number>();
  const which = new Uint32Array(at.count);
  for (let i = 0; i < at.count; i++) {
    const key = `${Math.round(at.getX(i) * 1e4)},${Math.round(at.getY(i) * 1e4)},${Math.round(at.getZ(i) * 1e4)}`;
    if (!places.has(key)) places.set(key, places.size);
    which[i] = places.get(key)!;
  }
  let now = new Float32Array(places.size * 3);
  const beside: Array<Set<number>> = Array.from({ length: places.size }, () => new Set());
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    a.fromBufferAttribute(at, corners[0]);
    b.fromBufferAttribute(at, corners[1]).sub(a);
    c.fromBufferAttribute(at, corners[2]).sub(a);
    b.cross(c); // as long as the face is large, so large faces count for more
    const p = corners.map((n) => which[n]);
    for (let k = 0; k < 3; k++) {
      now[p[k] * 3] += b.x;
      now[p[k] * 3 + 1] += b.y;
      now[p[k] * 3 + 2] += b.z;
      beside[p[k]].add(p[(k + 1) % 3]).add(p[(k + 2) % 3]);
    }
  }
  const unit = (list: Float32Array): void => {
    for (let i = 0; i < list.length; i += 3) {
      const long = Math.hypot(list[i], list[i + 1], list[i + 2]) || 1;
      list[i] /= long;
      list[i + 1] /= long;
      list[i + 2] /= long;
    }
  };
  unit(now);
  for (let t = 0; t < times; t++) {
    const next = now.slice();
    beside.forEach((others, i) => {
      for (const j of others) {
        const same = now[i * 3] * now[j * 3] + now[i * 3 + 1] * now[j * 3 + 1] + now[i * 3 + 2] * now[j * 3 + 2];
        if (same < edge) continue;
        for (let k = 0; k < 3; k++) next[i * 3 + k] += now[j * 3 + k];
      }
    });
    unit(next);
    now = next;
  }
  const normals = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) normals.set(now.subarray(which[i] * 3, which[i] * 3 + 3), i * 3);
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
}

/** The body's material. Give it its tail lamps and its spray after this, as the usual one is given them. */
export function tougeBody(map: THREE.Texture | null): THREE.MeshToonMaterial {
  const mat = toonMaterial({ bare: true, map, glint: 0.35, rimStrength: 0 });
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    // (How glossy the chosen finish is still says how much the paint shines; the usual drawn shine is not used.)
    shader.uniforms.uShine = shader.uniforms.uGlint;
    shader.uniforms.uGlint = { value: 0 };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTouge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTouge = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTouge;\nuniform float uShine;')
      .replace(
        '#include <map_fragment>',
        /* glsl */ `#include <map_fragment>
        vec3 tgOwn = texture2D(map, vMapUv).rgb;
        float tgRed = smoothstep(0.30, 0.52, (tgOwn.r - max(tgOwn.g, tgOwn.b)) / max(tgOwn.r, 0.02)) * smoothstep(0.02, 0.10, tgOwn.r);
        // (Not the wheels' arches, nor the lamps at the tail.)
        float tgArch = 1.0 - smoothstep(0.45, 0.47, length(vec2(abs(vTouge.z) - 1.277, vTouge.y - 0.366)));
        float tgLamp = min(distance(vec2(abs(vTouge.x), vTouge.y), vec2(0.458, 0.766)), distance(vec2(abs(vTouge.x), vTouge.y), vec2(0.673, 0.766)));
        float tgKeep = vTouge.z < -1.6 ? 1.0 - smoothstep(0.080, 0.088, tgLamp) : 0.0;
        if (abs(vTouge.x) > 0.55) tgKeep = max(tgKeep, 1.0 - smoothstep(0.92, 1.0, length((vTouge.zy - vec2(-2.055, 0.815)) / 0.105)));
        tgRed *= 1.0 - tgKeep;
        float tgGlass = (1.0 - smoothstep(0.03, 0.07, max(tgOwn.r, max(tgOwn.g, tgOwn.b)))) * step(0.86, vTouge.y) * step(-1.62, vTouge.z);
        float tgShade = dot(tgOwn, vec3(0.5, 0.35, 0.15)) / 0.32;
        vec3 tgPaint = diffuseColor.rgb / max(tgShade, 0.2) * smoothstep(0.12, 0.62, tgShade);
        // (Deeper only as far as it is a strong colour: a white car stays white.)
        float tgStrong = 1.0 - min(tgPaint.r, min(tgPaint.g, tgPaint.b)) / max(max(tgPaint.r, max(tgPaint.g, tgPaint.b)), 0.02);
        tgPaint *= mix(1.0, mix(0.6, 0.9, uNight), smoothstep(0.1, 0.8, tgStrong));
        diffuseColor.rgb = mix(diffuseColor.rgb, max(tgPaint, 0.0), tgRed);
        diffuseColor.rgb *= 1.0 - 0.65 * tgGlass;`
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `{
          vec3 tgN = normalize(normal);
          vec3 tgV = normalize(vViewPosition);
          mat3 tgWorld = transpose(mat3(viewMatrix));
          vec3 tgSees = tgWorld * reflect(-tgV, tgN);
          vec3 tgAt = cameraPosition - tgWorld * vViewPosition;
          float tgEdge = pow(1.0 - max(dot(tgN, tgV), 0.0), 3.0);
          // What stands round the car, as three flat tones: the land, a bright band over it, and the sky higher up.
          float tgWay = atan(tgSees.x, tgSees.z);
          float tgLand = 0.07 + 0.035 * sin(tgWay * 5.0 + tgAt.x * 0.11) + 0.02 * sin(tgWay * 13.0 + tgAt.z * 0.17);
          float tgOver = smoothstep(tgLand - 0.008, tgLand + 0.008, tgSees.y);
          float tgHigh = smoothstep(0.50, 0.53, tgSees.y);
          vec3 tgLow = mix(mix(vec3(0.80, 0.88, 0.95), vec3(1.0, 0.66, 0.34), uGolden), vec3(0.20, 0.30, 0.55), uNight);
          vec3 tgTop = mix(mix(vec3(0.26, 0.42, 0.66), vec3(0.34, 0.30, 0.48), uGolden), vec3(0.03, 0.05, 0.13), uNight);
          vec3 tgSky = mix(tgLow, tgTop, tgHigh);
          float tgGloss = min(uShine * 3.0, 1.0) * tgRed * (1.0 - tgArch);
          outgoingLight *= 1.0 - 0.34 * (1.0 - tgOver) * tgGloss;
          outgoingLight = mix(outgoingLight, tgSky, tgOver * (0.05 + 0.55 * tgEdge) * tgGloss);
          // By night an edge of moonlight, or the car is lost against the dark from behind.
          outgoingLight += vec3(0.30, 0.42, 0.75) * uNight * 0.2 * smoothstep(0.66, 0.72, 1.0 - max(dot(tgN, tgV), 0.0)) * tgOver * tgGloss;
          // And the lit windows go along it as bars, as the car goes by them.
          float tgBar = smoothstep(0.88, 0.91, sin(dot(tgAt.xz, vec2(0.83, 0.56)) * 2.6) * 0.5 + 0.5) * tgOver * (1.0 - smoothstep(0.20, 0.23, tgSees.y));
          outgoingLight += vec3(1.0, 0.50, 0.16) * tgBar * uLamp * uNight * 0.16 * tgGloss;
          // Glass: the same sky, with one broad streak and one thin one aslant.
          float tgSlant = vTouge.z * 0.8 + vTouge.y + abs(vTouge.x) * 0.35;
          float tgStreak = max(step(abs(tgSlant - 0.86), 0.085), step(abs(tgSlant - 0.70), 0.022));
          outgoingLight = mix(outgoingLight, tgSky, tgGlass * tgOver * (0.05 + 0.10 * tgStreak + 0.5 * tgEdge));
        }
        #include <opaque_fragment>`
      );
  };
  const key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => `touge:${key}`;
  return mat;
}
