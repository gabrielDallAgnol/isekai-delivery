import * as THREE from 'three';
import { breathe } from './air';

/**
 * The horizon: mountains far off, as a painter puts them behind a landscape, and the far air that makes them far.
 * Brought over from evolution (its src/game/world/horizon.ts) and set round this world's middle. Three ridges one
 * behind the other, each a flat shape against the sky, paler and bluer the further off, with snow along the last.
 * They stand ahead of whoever looks toward -z and die away to the sides. Scenery only.
 *
 * They need the scene's fog to be the straight kind (THREE.Fog) and the camera to see 5 km.
 */

/** Height the mountains' feet are measured from: well under the ground, so their feet are never seen. */
const BELOW = -120;

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number, z: number): number => {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j];
  const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)];
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};

const HAZE = /* glsl */ `
#ifdef USE_FOG
  // Air between here and there: thinner than the fog the near world uses, and grown with it.
  float haze = 1.0 - exp(-vFogDepth * uHaze / fogFar);
  // (Near ridges are woods and turn with the year; snow comes down over all of them.)
  float ridgeNear = clamp(uHaze * 2.5, 0.0, 1.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.56, 0.62, 0.47), uSeason.x * ridgeNear * 0.4);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.68, 0.37, 0.18), uSeason.z * ridgeNear * 0.68);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.80, 0.85, 0.92), uSeason.w * (0.86 - 0.34 * ridgeNear));
  // (In the evening the light is behind them: they lose their own colour and stand one behind the other.)
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.42, 0.38, 0.56), uGolden * 0.75);
  // (At night they are flat shapes against the sky, the nearest the darkest.)
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.055, 0.08, 0.17), uNight * 0.94);
  haze = mix(haze, 0.12 + 0.88 * haze, uGolden);
  // (Thicker toward their feet, where the valley's mist is.)
  haze = max(haze, uGolden * exp(-max(cameraPosition.y + vAirWay.y, 0.0) / 80.0));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(airAt(vAirWay), 1.0)).rgb, clamp(haze, 0.0, 1.0) * (1.0 - 0.5 * uNight));
#endif
`;

/** Give a material the far air in place of the fog. */
export function hazed<M extends THREE.Material>(material: M, thickness = 1): M {
  (material as unknown as { fog: boolean }).fog = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHaze = { value: 0.62 * thickness };
    breathe(shader, HAZE);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float uHaze;\nvoid main() {');
  };
  material.customProgramCacheKey = () => `hazed${thickness}`;
  return material;
}

/** How high each of the three ridges stands, all the way round, seen from the middle: a climb (up over along) for each, nearest in red. */
const RIDGE_WIDE = 1024;
const ridgeHeights = new Float32Array(RIDGE_WIDE * 4).fill(-1);
let ridges: THREE.DataTexture | null = null;

/** That as a picture one pixel high, for water to mirror. North (-z) is its middle, and +x is to the right. */
export function ridgeLine(): THREE.DataTexture {
  if (!ridges) {
    ridges = new THREE.DataTexture(ridgeHeights, RIDGE_WIDE, 1, THREE.RGBAFormat, THREE.FloatType);
    ridges.wrapS = THREE.RepeatWrapping;
  }
  ridges.needsUpdate = true;
  return ridges;
}

export function mountains(centre = { x: 0, z: 0 }): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Mountains';
  const layers = [
    { r: 1900, top: 260, rough: 0.9, color: 0x4d5a4c, ridge: 0x5f6b58, reach: 1.75, seed: 3 },
    { r: 2900, top: 520, rough: 1.1, color: 0x6a7582, ridge: 0x7d8894, reach: 1.85, seed: 11 },
    { r: 4300, top: 1150, rough: 1.3, color: 0x8a95a6, ridge: 0xf0f3f6, reach: 1.95, seed: 23 },
  ];
  const c = new THREE.Color();
  layers.forEach((layer, k) => {
    const n = 420;
    const position: number[] = [];
    const colors: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = -layer.reach + (2 * layer.reach * i) / n;
      // Peaks and saddles: sharp crests from folded noise, broad shoulders under them.
      const p = a * 7 + layer.seed;
      const crest = 1 - Math.abs(noise(p * 0.55, layer.seed) * 2 - 1);
      const shoulder = noise(p * 0.18 + 5, layer.seed * 2);
      const crag = noise(p * 2.2, layer.seed + 9) * 0.12 * layer.rough;
      // Dying away to the sides, where the valley opens.
      const k2 = Math.max(0, Math.min(1, (layer.reach - Math.abs(a)) / 0.9));
      const side = k2 * k2 * (3 - 2 * k2);
      let h = layer.top * ((k === 0 ? 0.55 : 0.35) + 0.65 * crest ** 1.4 * 0.7 + 0.45 * shoulder + crag) * side;
      if (k === 2) h -= layer.top * 0.55 * Math.exp(-(((a - 0.55) / 0.07) ** 2));
      const x = centre.x + Math.sin(a) * layer.r;
      const z = centre.z - Math.cos(a) * layer.r;
      // The foot well under the horizon, a row just under the ridge, and the ridge: the colour changes only near the
      // top, as snow lies on the last ridge and light catches the nearer ones.
      const snowy = k === 2 ? Math.min(1, Math.max(0, (h - layer.top * 0.8) / (layer.top * 0.3))) : 0;
      const cap = k === 2 ? (40 + 220 * snowy) * (0.6 + 0.8 * noise(p * 3.1, 2)) : 30 + h * 0.15;
      const topY = BELOW - 90 + (130 + h) * side;
      for (let u = Math.max(0, Math.floor(((a - layer.reach / n) / (Math.PI * 2) + 0.5) * RIDGE_WIDE)); u <= ((a + layer.reach / n) / (Math.PI * 2) + 0.5) * RIDGE_WIDE && u < RIDGE_WIDE; u++) ridgeHeights[u * 4 + k] = topY / layer.r;
      position.push(x, BELOW - 200, z, x, topY - cap, z, x, topY, z);
      c.set(layer.color).multiplyScalar(0.9);
      colors.push(c.r, c.g, c.b);
      c.set(layer.color);
      colors.push(c.r, c.g, c.b);
      c.set(layer.color).lerp(new THREE.Color(layer.ridge), k === 2 ? snowy : 0.45);
      colors.push(c.r, c.g, c.b);
      if (i < n) {
        const [a0, b0] = [i * 3, i * 3 + 3];
        index.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1, a0 + 1, b0 + 1, a0 + 2, a0 + 2, b0 + 1, b0 + 2);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(index);
    // Flat colour, as painted: the air between does the rest.
    const mesh = new THREE.Mesh(geometry, hazed(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), [0.42, 0.2, 0.11][k]));
    mesh.renderOrder = -2 - k;
    mesh.frustumCulled = false;
    group.add(mesh);
  });
  if (ridges) ridges.needsUpdate = true;
  return group;
}
