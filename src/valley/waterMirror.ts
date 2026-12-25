import * as THREE from 'three';
import { airUniforms } from '../look/air';
import { SNOW } from '../look/season';
import { NOISE_PARS } from '../look/sky';
import type { Pace } from './pace';
import { paced, type Work } from './paceWork';
import type { ValleyEye } from './part';
import type { ValleyLand } from './valleyLand';
import { PEAK } from './waterPlaces';

/**
 * What the lake shows upside down: the white mountain and the hills beside it, drawn as a picture of their own just
 * before the frame, from a plain copy of that land with its colours painted in five flat tones.
 *
 * Why so, and not otherwise. Tracing each of the lake's points through a height picture costs a phone some thirty looks
 * at that picture for every pixel of water, and its steps show along the mountain's edge. Drawing the whole scene a
 * second time costs every tree again. This costs one thing to draw and five thousand triangles into a small picture,
 * only while the lake is in sight and near, and not again until something has moved; the lake then looks at it once
 * for each pixel, and can pull it about with its ripples, which a mountain drawn straight into the lake could not have.
 *
 * It is turned over in the shader: every point as far under the lake as it stands over it, and seen by the same eye,
 * so it lies in the picture exactly where the lake has to show it. Only the part of the picture that the lake fills is
 * drawn, so that all its pixels are spent there.
 *
 * ONE THING IS NOT AS A REAL LAKE HAS IT. From a road that lies back from the shore or high over it a real mirror
 * would show the mountain's foot and never its top, since the top's image would lie on dry land. A painter gives the
 * lake the whole mountain all the same, lower than it stands; so does this. Close to the shore nothing is changed.
 */
/** The land that can be seen in the lake: from a little out in the water on the north side, back over the mountain and out to the hills on both sides. */
const LAND = { x0: -2790, x1: -1190, z0: -2110, z1: -1000 };
/** No mirror beyond this far from the lake's middle, and all of it nearer than the second, metres. */
const [FAR, NEAR] = [1500, 1150];

export interface LakeMirror {
  /** Whoever draws the page: told by the first thing drawn. */
  renderer: THREE.WebGLRenderer | null;
  readonly triangles: number;
  /** 1 if the last update drew it again. */
  drawn: number;
  uniforms: Record<'uMirror' | 'uMirrorAt' | 'uMirrorOn' | 'uMirrorStir', THREE.IUniform>;
  update(eye: ValleyEye, dt: number, lake: THREE.Mesh): void;
}

/** The mountain and its hills on a plain net, each point with its slope and what covers it. */
function* plainLand(land: ValleyLand, every: number): Work<THREE.BufferGeometry> {
  const nx = Math.round((LAND.x1 - LAND.x0) / every);
  const nz = Math.round((LAND.z1 - LAND.z0) / every);
  const at = new Float32Array((nx + 1) * (nz + 1) * 3);
  const normal = new Float32Array(at.length);
  const kind = new Float32Array(at.length);
  const up = new THREE.Vector3();
  let k = 0;
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++, k += 3) {
      const x = LAND.x0 + ((LAND.x1 - LAND.x0) * i) / nx;
      const z = LAND.z0 + ((LAND.z1 - LAND.z0) * j) / nz;
      const wood = land.cover('wood', x, z);
      const h = land.height(x, z);
      // (Trees stand on it: the woods along the shore are what the mirror's edge is made of.)
      at.set([x, h > land.lake + 0.5 ? h + 7 * wood : h, z], k);
      const r = every * 0.6;
      up.set(land.height(x - r, z) - land.height(x + r, z), 2 * r, land.height(x, z - r) - land.height(x, z + r)).normalize();
      up.toArray(normal, k);
      kind.set([wood, land.cover('bare', x, z), land.cover('dry', x, z)], k);
    }
    if (j % 4 === 3) yield;
  }
  const index: number[] = [];
  const high = (i: number) => at[i * 3 + 1];
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const [b, c, d] = [a + 1, a + nx + 1, a + nx + 2];
      // (None of it that lies all under the water.)
      if (Math.max(high(a), high(b), high(c), high(d)) < land.lake + 0.4) continue;
      index.push(a, c, b, b, c, d);
    }
  yield;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('kind', new THREE.BufferAttribute(kind, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Flat tones, light and shade with a hard edge between them. Kept as the square root of the undeveloped colour, which eight bits are enough for. */
function plainMaterial(land: ValleyLand, uSquash: THREE.IUniform<number>): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'Lake_Mirror',
    // (Turned over, its outside is what three takes for its inside.)
    side: THREE.BackSide,
    uniforms: { uSquash, uLevel: { value: land.lake }, uSunWay: airUniforms.uSunWay, uSeason: airUniforms.uSeason, uGolden: airUniforms.uGolden, uNight: airUniforms.uNight },
    vertexShader: /* glsl */ `
      attribute vec3 kind;
      uniform float uSquash;
      uniform float uLevel;
      varying vec3 vNormalUp;
      varying vec3 vKind;
      varying vec3 vPlace;
      void main() {
        vNormalUp = normal;
        vKind = kind;
        vPlace = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position.x, uLevel - uSquash * (position.y - uLevel), position.z, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalUp;
      varying vec3 vKind;
      varying vec3 vPlace;
      uniform float uLevel;
      uniform vec3 uSunWay;
      uniform vec4 uSeason;
      uniform float uGolden;
      uniform float uNight;
      ${NOISE_PARS}
      void main() {
        float high = vPlace.y - uLevel;
        if (high < 0.35) discard;
        vec3 n = normalize(vNormalUp);
        // The ground, the woods and the rock in the colours the ground itself has from far off (terrainSkin.ts), and the snow.
        float bed = skyNoise(vec2((vPlace.x - vPlace.z) * 0.012, vPlace.y * 0.075));
        vec3 grass = uSeason.x * vec3(0.16, 0.21, 0.055) + uSeason.y * vec3(0.125, 0.18, 0.05) + uSeason.z * vec3(0.28, 0.20, 0.07) + uSeason.w * vec3(0.60, 0.63, 0.68);
        vec3 wood = uSeason.x * vec3(0.08, 0.12, 0.04) + uSeason.y * vec3(0.045, 0.08, 0.028) + uSeason.z * vec3(0.24, 0.12, 0.035) + uSeason.w * vec3(0.32, 0.36, 0.40);
        vec3 c = mix(grass, wood, smoothstep(0.35, 0.45, vKind.x));
        vec3 stone = mix(vec3(0.10, 0.10, 0.128), vec3(0.215, 0.193, 0.20), smoothstep(0.44, 0.48, bed));
        c = mix(c, mix(stone, ${SNOW}, 0.8 * uSeason.w), smoothstep(0.42, 0.48, max(vKind.y, 1.4 * (1.0 - n.y) + 0.12 * bed)));
        // (The snow's edge is drawn in teeth, lower in some gullies than in others.)
        float round1 = atan(vPlace.z - (${PEAK.z.toFixed(1)}), vPlace.x - (${PEAK.x.toFixed(1)}));
        float teeth = 95.0 * (skyNoise(vec2(round1 * 9.0 + 40.0, 3.0)) - 0.5) + 30.0 * (skyNoise(vec2(round1 * 31.0 + 40.0, vPlace.y * 0.02)) - 0.5);
        c = mix(c, ${SNOW} * 1.05, smoothstep(-3.0, 3.0, vPlace.y - 232.0 - teeth) * step(length(vPlace.xz - vec2(${PEAK.x.toFixed(1)}, ${PEAK.z.toFixed(1)})), 700.0));
        // Light and shade.
        float light = dot(n, uSunWay);
        vec3 day = mix(vec3(0.50, 0.58, 0.78), vec3(1.28, 1.20, 1.04), smoothstep(0.36, 0.42, light));
        vec3 late = mix(vec3(0.62, 0.55, 0.92), vec3(1.55, 0.95, 0.60), smoothstep(0.12, 0.2, light));
        vec3 dark = mix(vec3(0.17, 0.23, 0.50), vec3(0.24, 0.32, 0.60), smoothstep(0.3, 0.4, light));
        c *= mix(mix(day, late, uGolden), dark, uNight);
        gl_FragColor = vec4(sqrt(min(c / 1.5, 1.0)), 1.0);
      }`,
  });
}

export async function makeLakeMirror(land: ValleyLand, light: boolean, pace: Pace): Promise<LakeMirror> {
  const ring = Array.from(land.lakeRing.x, (x, i) => new THREE.Vector3(x, land.lake, land.lakeRing.z[i]));
  const middle = new THREE.Box3().setFromPoints(ring).getCenter(new THREE.Vector3());
  const high = land.height(PEAK.x, PEAK.z + 55) - land.lake;

  const uSquash = { value: 1 };
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const [wide, tall] = light ? [512, 256] : [1024, 512];
  const uniforms: LakeMirror['uniforms'] = {
    uMirror: { value: null },
    /** Where the drawn part lies in the whole picture: how much larger it is, and from where. */
    uMirrorAt: { value: new THREE.Vector4(1, 1, 0, 0) },
    uMirrorOn: { value: 0 },
    /** How far a ripple moves it: one radian, in that part's own measure. */
    uMirrorStir: { value: new THREE.Vector2(1, 1) },
  };
  const geometry = await paced(pace, plainLand(land, light ? 29 : 20));
  const mesh = new THREE.Mesh(geometry, plainMaterial(land, uSquash));
  mesh.frustumCulled = false;
  scene.add(mesh);
  /** Made as soon as it is known who draws, and drawn once then: so that nothing has to be made ready when the lake first comes in sight. */
  let target: THREE.WebGLRenderTarget | null = null;

  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = camera.matrixWorldAutoUpdate = false;
  const seen = new THREE.Frustum();
  const through = new THREE.Matrix4();
  const cut = new THREE.Matrix4();
  const spot = new THREE.Vector4();
  const clear = new THREE.Color();
  /** What it was last drawn for. */
  const last = new Float64Array(16 + 6).fill(NaN);
  const now = new Float64Array(last.length);

  /** The part of the picture that the lake fills, -1 to 1 both ways. */
  const part = { x0: -1, x1: 1, y0: -1, y1: 1 };
  const measure = () => {
    part.x0 = part.y0 = 1;
    part.x1 = part.y1 = -1;
    for (const p of ring) {
      spot.set(p.x, p.y, p.z, 1).applyMatrix4(through);
      if (spot.w < 0.5) {
        // (Some of it is beside or behind the eye: it may fill the picture's whole foot.)
        part.x0 = part.y0 = -1;
        part.x1 = 1;
        continue;
      }
      part.x0 = Math.min(part.x0, spot.x / spot.w);
      part.x1 = Math.max(part.x1, spot.x / spot.w);
      part.y0 = Math.min(part.y0, spot.y / spot.w);
      part.y1 = Math.max(part.y1, spot.y / spot.w);
    }
    // (A little more all round, for the ripples to reach into; and in steps, so that it does not crawl.)
    const step = 1 / 16;
    part.x0 = Math.max(-1, Math.floor((part.x0 - 0.02) / step) * step);
    part.x1 = Math.min(1, Math.ceil((part.x1 + 0.02) / step) * step);
    part.y0 = Math.max(-1, Math.floor((part.y0 - 0.02) / step) * step);
    part.y1 = Math.min(1, Math.ceil((part.y1 + 0.02) / step) * step);
  };

  const inLake = (x: number, z: number): boolean => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = [ring[i], ring[j]];
      if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
    }
    return inside;
  };
  /** How far off the first water is that can be seen from here, looking at the mountain: over the bank and whatever else lies in the way. Null if none can. */
  const firstWater = (x: number, y: number, z: number): number | null => {
    const far = Math.hypot(PEAK.x - x, PEAK.z - z);
    const [dx, dz] = [(PEAK.x - x) / far, (PEAK.z - z) / far];
    let hides = -Infinity;
    for (let d = 1.5; d < far; d += d < 60 ? 3 : 6) {
      const [px, pz] = [x + dx * d, z + dz * d];
      const h = land.height(px, pz);
      const wet = h < land.lake && inLake(px, pz);
      const climb = ((wet ? land.lake : h) - y) / d;
      if (wet && climb > hides) return d;
      hides = Math.max(hides, climb);
    }
    return null;
  };
  /** How much lower than it stands the mountain has to be for its top to lie on the water, seen from here: 1 not at all. */
  const squash = (x: number, y: number, z: number): number | null => {
    const near = firstWater(x, y, z);
    if (near === null) return null;
    const peak = Math.hypot(x - PEAK.x, z - PEAK.z);
    return THREE.MathUtils.clamp(((y - land.lake) * (peak / (near * 1.07 + 1.5) - 1)) / high, 0.16, 1);
  };
  /** Where the eye was the last time, to tell a drive from a jump. */
  const was = { x: Infinity, z: Infinity };

  const mirror: LakeMirror = {
    renderer: null,
    triangles: geometry.index!.count / 3,
    drawn: 0,
    uniforms,
    update(eye, dt, lake) {
      mirror.drawn = 0;
      const { renderer } = mirror;
      if (!renderer) return;
      const from = eye.camera;
      through.multiplyMatrices(from.projectionMatrix, from.matrixWorldInverse);
      const far = Math.hypot(eye.x - middle.x, eye.z - middle.z);
      const on = far >= FAR ? 0 : far <= NEAR ? 1 : (FAR - far) / (FAR - NEAR);
      uniforms.uMirrorOn.value = on;
      if (target && (!on || eye.y < land.lake || !seen.setFromProjectionMatrix(through).intersectsObject(lake))) return;
      if (!target) {
        target = new THREE.WebGLRenderTarget(wide, tall, { samples: light ? 2 : 4 });
        uniforms.uMirror.value = target.texture;
      }
      // How low the mountain lies in it changes with where one stands: slowly, so that a rise in the bank is not seen to move it.
      const wanted = squash(eye.x, eye.y, eye.z);
      const jumped = Math.hypot(eye.x - was.x, eye.z - was.z) > 25;
      (was.x = eye.x), (was.z = eye.z);
      if (wanted !== null) uSquash.value += (wanted - uSquash.value) * (jumped ? 1 : 1 - Math.exp(-dt * 1.6));
      if (Math.abs((wanted ?? 0) - uSquash.value) < 5e-4) uSquash.value = wanted!;

      // Nothing has moved, and the light is as it was: the last one is still right.
      through.toArray(now as unknown as number[]);
      const { uGolden, uNight, uSeason } = airUniforms;
      (now[16] = uGolden.value), (now[17] = uNight.value), (now[18] = uSeason.value.x), (now[19] = uSeason.value.z), (now[20] = uSeason.value.w), (now[21] = uSquash.value);
      let same = true;
      for (let i = 0; i < now.length; i++) if (now[i] !== last[i]) (same = false), (last[i] = now[i]);
      if (same) return;

      measure();
      // (Nothing of it in the picture, as at the first drawing of all: then it does not matter which part.)
      const [w, h] = [Math.max(0.1, part.x1 - part.x0), Math.max(0.1, part.y1 - part.y0)];
      // (The same eye, and of its picture only that part.)
      cut.makeScale(2 / w, 2 / h, 1).setPosition(-(part.x0 + part.x1) / w, -(part.y0 + part.y1) / h, 0);
      camera.matrixWorld.copy(from.matrixWorld);
      camera.matrixWorldInverse.copy(from.matrixWorldInverse);
      camera.projectionMatrix.multiplyMatrices(cut, from.projectionMatrix);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      (uniforms.uMirrorAt.value as THREE.Vector4).set(2 / w, 2 / h, -(part.x0 + 1) / w, -(part.y0 + 1) / h);
      (uniforms.uMirrorStir.value as THREE.Vector2).set(from.projectionMatrix.elements[0] / w, from.projectionMatrix.elements[5] / h);

      const [before, alpha] = [renderer.getRenderTarget(), renderer.getClearAlpha()];
      renderer.getClearColor(clear);
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(before);
      renderer.setClearColor(clear, alpha);
      mirror.drawn = 1;
    },
  };
  return mirror;
}
