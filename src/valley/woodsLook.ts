import * as THREE from 'three';
import { CATCHES } from '../look/lamplight';
import { seasonNow, SNOW } from '../look/season';
import { toonMaterial } from '../look/toon';
import { RED_GARDENS } from './districts/shoreTrees';
import { BENT, GRASSES, LIGHTEST, ON_CARD, ON_SHEET, ROWS, pictures, SHEET, STAND, STANDS, TURNED_AWAY } from './woodsCards';
import { LEAVES_LEFT, SWAP_BOUGH, SWAP_CARD, SWAP_DEEP, SWAP_DOTS, SWAP_SHAPE, SWAP_SOLID, SWAP_VARYING } from './woodsSwap';
import { BAMBOO, BARE, BROAD, BUSH, FENCE, KINDS, MILE, POST, TUFT, MAPLE, CHERRY, WILLOW, THIN, TREES, TREE_SIZE, type KindName } from './woodsKinds';

/**
 * How the woods are painted: the materials of what stands near and of the cards further off, and the one table of
 * colours both read, so that a tree keeps its colour through every
 * change. Colours turn with the season in one place, here, and only when the season does.
 */

/** Two colours for each season; every tree is somewhere between the two, by where it stands. */
type Year = Record<'spring' | 'summer' | 'autumn' | 'winter', [number, number]>;
const year = (spring: [number, number], summer: [number, number], autumn: [number, number], winter: [number, number]): Year => ({ spring, summer, autumn, winter });
const LEAVES: Record<KindName, Year> = {
  cedar: year([0x4c6b50, 0x6a8456], [0x40624e, 0x5c7a50], [0x4a6448, 0x707a48], [0x48645a, 0x64786a]),
  pine: year([0x5e7a46, 0x82984e], [0x4e7042, 0x768a48], [0x566e3e, 0x80864a], [0x4e6a50, 0x70845e]),
  broad: year([0x86a250, 0xb2ba62], [0x5a7e3c, 0x909c4c], [0xb06030, 0xd89c42], [0x6b5a48, 0x7d6a56]),
  maple: year([0x94ae56, 0xbac070], [0x628640, 0x92a04e], [0xb0301e, 0xdc7a32], [0x6b5444, 0x7d6456]),
  cherry: year([0xeca0b8, 0xf8ccd6], [0x5c7c42, 0x8a9a4e], [0xa84c32, 0xd0883e], [0x6b5650, 0x7d6862]),
  willow: year([0x9eb45c, 0xbcc270], [0x7c984c, 0x9ea85a], [0xb89e48, 0xd2b65c], [0x857a58, 0x988c68]),
  bamboo: year([0x829c42, 0xaab058], [0x769640, 0xa0aa50], [0x8a9642, 0xb0a858], [0x7a8c58, 0x9ca470]),
  bush: year([0x70904a, 0x9cac5a], [0x4e743e, 0x80944a], [0x9c6030, 0xb8903c], [0x5e6a4c, 0x7e8060]),
  tuft: year([0x84a04a, 0xacb45e], [0x688a42, 0x98a050], [0xb09848, 0xd0b45e], [0xa0967a, 0xc0beb4]),
  plume: year([0x929e54, 0xaaae66], [0x8c9c50, 0xb4b064], [0xb89a50, 0xd0b46c], [0xa89a74, 0xc2b8a2]),
  tea: year([0x66923a, 0x86a848], [0x3f6e34, 0x5e8238], [0x466a30, 0x64803a], [0x55705a, 0x92a094]),
  rice: year([0x92b458, 0xb0c46a], [0x74983c, 0x98aa48], [0xcc9c40, 0xe0b456], [0xa89468, 0xc0b498]),
  swathe: year([0x96a658, 0xb8b46c], [0x909e54, 0xbcac64], [0xc09e54, 0xd8bc78], [0xb0a27c, 0xcac2ac]),
  stone: year([0, 0], [0, 0], [0, 0], [0, 0]),
  rock: year([0, 0], [0, 0], [0, 0], [0, 0]),
  post: year([0, 0], [0, 0], [0, 0], [0, 0]),
  fence: year([0, 0], [0, 0], [0, 0], [0, 0]),
  mile: year([0, 0], [0, 0], [0, 0], [0, 0]),
};
/**
 * What flowers, in each season: two colours, a plant has one of them, and how many of ten flower at all. Azaleas and rape in
 * spring, hydrangeas and lilies in summer, red spider lilies and berries in autumn, camellias in the snow.
 */
const FLOWERS: Record<number, Record<'spring' | 'summer' | 'autumn' | 'winter', [number, number, number]>> = {
  [BUSH]: { spring: [0xe86a94, 0xf6e4e8, 8], summer: [0x8c98d8, 0xc0aee0, 6], autumn: [0xd8482a, 0xe88a34, 5], winter: [0xc83244, 0xe07a8c, 5] },
  [TUFT]: { spring: [0xf2cc38, 0xf6eef0, 7], summer: [0xf4efe0, 0xee9a3c, 5], autumn: [0xd6342c, 0xe8d6e0, 5], winter: [0, 0, 0] },
};
/** The bark of each tree on its card, and of a bare one. The shapes near by carry the same. */
export const BARKS: Array<[number, number, number]> = [[0.142, 0.09, 0.064], [0.25, 0.115, 0.062], [0.105, 0.075, 0.055], [0.105, 0.075, 0.055], [0.12, 0.07, 0.06], [0.105, 0.075, 0.055], [0.1, 0.1, 0.05], [0.13, 0.1, 0.085]];
/** Those that stand bare in winter. */
export const LOSES_LEAVES = new Set<number>([BROAD, MAPLE, CHERRY, WILLOW]);

const vectors = (n: number) => Array.from({ length: n }, () => new THREE.Vector3());
/** What every one of these materials reads. */
export const woodsUniforms = {
  uWoodsTime: { value: 0 },
  /** The eye: by how far off it is a tree is a shape, a card, or both (woodsSwap.ts). */
  uWoodsEye: { value: new THREE.Vector3() },
  /** How far trees stand singly, as cards; beyond that they are stands. */
  uWoodsFar: { value: 300 },
  /** Up to where trees are shapes, for as far as each says of itself. */
  uWoodsNear: { value: 1 },
  uLeafA: { value: vectors(KINDS.length) },
  uLeafB: { value: vectors(KINDS.length) },
  /** How large a crown is, of itself: they shrink before they are bare. */
  uLeafSize: { value: new Float32Array(TREES.length + 1).fill(1) },
  uBare: { value: 0 },
  /** The outlines of the pictures on the sheet, filled in with it (woodsCards.ts). */
  uEdges: { value: Array.from({ length: 16 * ROWS }, () => new THREE.Vector3()) },
  /** The flowers of a bush and of a tuft: two colours each, and in the first's last place how many of them flower. */
  uBloom: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  uRedGardens: { value: RED_GARDENS.map(([x, z, r]) => new THREE.Vector3(x, z, r)) },
  uRedLeaf: { value: [new THREE.Vector3(...new THREE.Color(0x8c3320).toArray()), new THREE.Vector3(...new THREE.Color(0xb0532c).toArray())] },
};
const was = new THREE.Vector4(-1, 0, 0, 0);
/** Turn the colours with the season. True if anything changed. */
export function turnLeaves(): boolean {
  if (was.equals(seasonNow)) return false;
  was.copy(seasonNow);
  const [part, sum] = [new THREE.Color(), new THREE.Color()];
  KINDS.forEach((name, k) => {
    [woodsUniforms.uLeafA, woodsUniforms.uLeafB].forEach(({ value }, side) => {
      sum.setRGB(0, 0, 0);
      (['spring', 'summer', 'autumn', 'winter'] as const).forEach((season, i) => sum.add(part.set(LEAVES[name][season][side]).multiplyScalar(seasonNow.getComponent(i))));
      value[k].set(sum.r, sum.g, sum.b);
    });
  });
  [BUSH, TUFT].forEach((kind, k) => {
    for (const side of [0, 1]) {
      const bloom = woodsUniforms.uBloom.value[k * 2 + side].set(0, 0, 0, 0);
      (['spring', 'summer', 'autumn', 'winter'] as const).forEach((season, i) => {
        const [much, told] = [seasonNow.getComponent(i), FLOWERS[kind][season]];
        part.set(told[side]);
        (bloom.x += part.r * much), (bloom.y += part.g * much), (bloom.z += part.b * much), (bloom.w += (told[2] / 10) * much);
      });
    }
  });
  const falling = Math.min(1, seasonNow.w * 2);
  woodsUniforms.uBare.value = seasonNow.w > 0.5 ? 1 : 0;
  woodsUniforms.uLeafSize.value.forEach((_, k, all) => (all[k] = LOSES_LEAVES.has(k) ? 1 - 0.7 * falling : 1));
  return true;
}

type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
export function dress(mat: THREE.MeshToonMaterial, key: string, more: Record<string, THREE.IUniform>, change: (shader: Shader) => void): void {
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    Object.assign(shader.uniforms, woodsUniforms, more);
    change(shader);
  };
  mat.customProgramCacheKey = () => key;
}
export const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`the woods' shader has no ${from}`);
  return text.replace(from, to);
};

export const TELLING = /* glsl */ `
uniform float uWoodsTime;
uniform vec3 uRedLeaf[2];
uniform float uBare;
uniform vec3 uWoodsEye;
uniform vec3 uLeafA[${KINDS.length}];
uniform vec3 uLeafB[${KINDS.length}];
/** What a tree has of its two colours, from where it stands: some of it its own, some of it its neighbours' too. */
float woodsOwn(vec2 at) { return clamp(0.5 + 0.34 * sin(at.x * 0.021 + 2.0 * sin(at.y * 0.013)) + 0.6 * (fract(sin(dot(at, vec2(0.1299, 0.7823))) * 437.5) - 0.5), 0.0, 1.0); }
uniform vec3 uRedGardens[${RED_GARDENS.length}];
/** The colour of its leaves. In a few gardens the maples are of the kind that is red from its first leaf to its last. */
vec3 woodsLeaf(int kind, vec2 at) {
  vec3 leaf = mix(uLeafA[kind], uLeafB[kind], woodsOwn(at));
  if (kind == ${MAPLE}) for (int i = 0; i < ${RED_GARDENS.length}; i++) if (distance(at, uRedGardens[i].xy) < uRedGardens[i].z) leaf = mix(leaf, mix(uRedLeaf[0], uRedLeaf[1], woodsOwn(at)), 1.0 - uBare);
  return leaf;
}
vec2 woodsWind(vec2 at) {
  float t = uWoodsTime * 1.3 + at.x * 0.11 + at.y * 0.07;
  return vec2(sin(t) + 0.4 * sin(t * 2.7), cos(t * 0.8));
}
`;

/**
 * Whether the sun reaches a place, asked once for each corner of a shape and not for each dot: a bough or a blade is in the
 * shade as a whole, which is softer than an edge drawn across its leaves, and costs next to nothing. Toward the rim of the
 * ground that has shadows it fades, as the shadows themselves do.
 */
export const SHADE = /* glsl */ `
uniform vec3 uSunWay;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 && defined( SHADOWMAP_TYPE_PCF )
uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
float woodsShade(vec3 at) {
  vec4 on = directionalShadowMatrix[0] * vec4(at, 1.0);
  on.xyz /= on.w;
  vec2 rim = abs(on.xy - 0.5);
  float out1 = max(rim.x, rim.y);
  // (Further out the wide shadows say it, look/wideShade.ts, as far as they reach.)
  float wide = 1.0;
#if NUM_DIR_LIGHT_SHADOWS > 1
  if (out1 > 0.34) {
    vec4 off = directionalShadowMatrix[1] * vec4(at, 1.0);
    off.xyz /= off.w;
    vec2 edge = abs(off.xy - 0.5);
    float out2 = max(edge.x, edge.y);
    if (out2 < 0.49 && off.z < 1.0) wide = mix(texture(directionalShadowMap[1], off.xyz - vec3(0.0, 0.0, 0.0006)), 1.0, smoothstep(0.3, 0.45, out2));
  }
#endif
  if (out1 > 0.49 || on.z > 1.0) return wide;
  return mix(texture(directionalShadowMap[0], on.xyz - vec3(0.0, 0.0, 0.0006)), wide, smoothstep(0.34, 0.49, out1));
}
#else
float woodsShade(vec3 at) { return 1.0; }
#endif
`;
/** The place in the paint of a low sun (toon.ts) where it is told how much of that sun there is: ours stands in its own shade as well. */
export const LOW_SUN = 'float evLit = 1.0;';
/** The sun's own light where that says so; the sky's stays. */
export const SHADED = '#include <lights_fragment_begin>\nreflectedLight.directDiffuse *= vShade;';

/** How light a leaf is, made into a colour: what lies in the dark of a crown is cool, and what the light reaches warm. */
export const WASH = /* glsl */ `
vec3 woodsWash(float light) { return mix(vec3(0.70, 0.90, 1.16), vec3(1.10, 1.05, 0.80), smoothstep(0.30, 1.15, light)); }
vec3 woodsSnow(vec3 on, float up, float light) { return mix(on, ${SNOW} * (0.62 + 0.42 * min(light, 1.2)), uSeason.w * smoothstep(0.24, 0.40, up + 0.30 * (light - 0.75))); }
`;
/**
 * A crown that stands between the eye and the sun lets some of it through where it is thin. (In the evening toon.ts adds a
 * little to whatever has a \`through\`; that alone left the woods before a low sun black.)
 */
export const SHINES = /* glsl */ `
{
  vec3 shSun = (viewMatrix * vec4(uSunWay, 0.0)).xyz;
  float shBack = smoothstep(-0.25, 0.75, dot(normalize(-vViewPosition), shSun));
  float shThin = woodsThin * smoothstep(0.55, -0.35, dot(normal, shSun));
  // (In the evening it is gold, and only where one looks into the sun.)
  outgoingLight += diffuseColor.rgb * mix(vec3(1.25, 1.15, 0.45), vec3(2.0, 0.95, 0.2), uGolden) * (shThin * (0.25 * (1.0 - uGolden) + 1.2 * shBack) * (1.0 - uNight) * (1.0 - 0.8 * uSeason.w));
}
#include <opaque_fragment>`;
/** The plumes of the silver grass. */
const SILVER = new THREE.Vector3(0.6, 0.54, 0.41);

export interface NearLook {
  kind: number;
  marks: THREE.Texture;
  /** The sheet of cards, for the grasses. */
  sheet: THREE.Texture;
  /** How much it gives in the wind at a metre's height, growing with the square of it. */
  sway: number;
  /** How far off it is still there, metres; it is small again by then. 0: until something else puts it away. */
  reach: { value: number };
  /** Of a tree: what is solid of it, or its boughs. The two are drawn one after the other, so that nothing is painted behind what is solid. */
  part?: 'solid' | 'boughs';
}
/** For the shapes near by. */
export function nearMaterial({ kind, marks, sheet, sway, reach, part }: NearLook): THREE.MeshToonMaterial {
  const thin = THIN.has(kind);
  const tree = kind < TREES.length;
  const drawn = (GRASSES as readonly number[]).includes(kind);
  /** Whether it is made of pictures that turn to the eye. */
  const turns = tree || kind === BUSH;
  const boughs = part === 'boughs';
  const mat = toonMaterial({ map: drawn ? sheet : marks, alphaTest: drawn || boughs ? 0.5 : 0, side: thin && !turns ? THREE.DoubleSide : THREE.FrontSide, rimStrength: 0, through: turns ? 0.3 : thin ? 0.35 : 0, bare: thin || tree });
  mat.vertexColors = true;
  // (For the sun a bough lies as it was laid, and it is as thick from behind.)
  if (turns) mat.shadowSide = THREE.DoubleSide;
  const { high, wide } = tree ? TREE_SIZE[kind] : { high: 0, wide: 0 };
  /** What leaves and blades take of the shade of what stands between them and the sun. */
  const shaded = tree || drawn;
  const many = drawn ? pictures(kind) : 1;
  /** How strongly the straw on it throws the head lamps' light back, by night: whoever drives sees by the stakes where the road goes. */
  const catches = kind === POST ? 0.95 : kind === FENCE ? 0.3 : kind === MILE ? 0.5 : 0;
  const blooms = kind === BUSH ? 0 : kind === TUFT ? 2 : -1;
  const own = { uSilver: { value: SILVER }, uKind: { value: kind }, uSway: { value: sway }, uReach: reach, uCrown: { value: high * 0.55 }, uHigh: { value: high }, uCrownWide: { value: wide * 0.36 } };
  dress(mat, `woods-near:${thin}:${tree}:${drawn}:${turns}:${many}:${blooms}:${part}:${catches}`, own, (shader) => {
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <common>',
      `#include <common>
attribute float leaf;
${tree ? 'attribute float swapFar; attribute vec3 core;' : ''}
${boughs ? 'varying float vLeft;' : ''}
${turns ? 'attribute vec3 mid; attribute vec2 corner;' : ''}
uniform int uKind;
uniform float uSway, uReach, uCrown, uHigh, uCrownWide;
uniform float uLeafSize[${TREES.length + 1}];
uniform vec4 uBloom[4];
varying vec3 vTint;
varying float vLeaf, vShade;
varying vec4 vBloom;
${TELLING}`
    );
    if (shaded) shader.vertexShader = swap(shader.vertexShader, '#include <clipping_planes_pars_vertex>', `#include <clipping_planes_pars_vertex>\n${SHADE}`);
    if (many > 1)
      shader.vertexShader = swap(
        shader.vertexShader,
        '#include <uv_vertex>',
        `#include <uv_vertex>
vMapUv.x += floor(fract(woodsOwn(instanceMatrix[3].xz) * 57.3${turns ? ' + mid.x * 0.83' : ''}) * ${many}.0) * ${(kind === BUSH ? 0.25 : 0.125).toFixed(4)};`
      );
    if (turns)
      shader.vertexShader = swap(
        shader.vertexShader,
        '#include <normal_vertex>',
        `#include <normal_vertex>
        // Which way it is lit: as its part of the crown looks, bent outward to the edges of the picture as a round thing is.
        float away = 1.0;
        if (corner != vec2(0.0)) {
          vec3 eyed = -(modelViewMatrix * instanceMatrix * vec4(mid, 1.0)).xyz;
          ${tree && !boughs ? '' : `if (corner.y != 0.0) away = smoothstep(${(TURNED_AWAY - 0.1).toFixed(2)}, ${(TURNED_AWAY + 0.1).toFixed(2)}, dot(vNormal, normalize(eyed)) + (1.0 - leaf));`}
          vNormal = normalize(vNormal * mix(${BENT.wood[0]}, ${BENT.leaf[0].toFixed(1)}, leaf) + vec3(normalize(corner) * mix(${BENT.wood[1]}, ${BENT.leaf[1]}, leaf), mix(${BENT.wood[2]}, ${BENT.leaf[2]}, leaf)));
        }`
      );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <begin_vertex>',
      `vec3 transformed = ${turns ? 'mid' : 'position'};
      vec2 woodsAt = instanceMatrix[3].xz;
      vTint = mix(vec3(1.0), woodsLeaf(uKind, woodsAt), leaf);
      vLeaf = leaf;
      ${blooms < 0 ? 'vBloom = vec4(0.0);' : `// (In drifts, a patch of them here and none for a while.)
      float bloomOwn = fract(woodsOwn(woodsAt) * 31.7) + 1.0 - smoothstep(-0.2, 0.7, sin(woodsAt.x * 0.083 + 2.0 * sin(woodsAt.y * 0.061)));
      vBloom = vec4(mix(uBloom[${blooms}].rgb, uBloom[${blooms + 1}].rgb, step(0.5, fract(bloomOwn * 7.3))), step(bloomOwn, uBloom[${blooms}].a));`}
      ${shaded ? `// (Asked a little nearer to the sun than it stands, or it would lie in the shade of itself.)
      vShade = mix(1.0, woodsShade((modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz + uSunWay * ${tree ? 'mix(1.2, 2.3, leaf)' : '0.7'}), ${tree ? 'mix(1.0, 0.62, leaf)' : '1.0'});` : 'vShade = 1.0;'}
      ${tree ? 'transformed = mix(transformed, mix(vec3(0.0, uCrown, 0.0), transformed, uLeafSize[uKind]), leaf);' : ''}
      transformed.xz += woodsWind(woodsAt) * uSway * transformed.y * transformed.y;
      ${turns ? `vec2 bough = corner * away${tree ? ' * mix(1.0, uLeafSize[uKind], leaf)' : ''} * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz));
      // (Each bough stirs a little by itself.)
      float stir = ${tree ? '0.05' : '0.03'} * leaf * sin(uWoodsTime * 1.9 + dot(mid, vec3(2.1, 1.3, 1.7)) + woodsAt.x);
      bough += stir * vec2(bough.y, -bough.x);` : ''}
      ${tree ? SWAP_SHAPE : ''}
      ${boughs ? 'vLeft = 1.0;' : ''}
      ${part === 'solid' ? SWAP_SOLID : boughs ? SWAP_BOUGH : ''}
      if (uReach > 0.0) { float left = 1.0 - smoothstep(uReach * 0.72, uReach, distance(uWoodsEye.xz, woodsAt)); transformed *= left; ${turns ? 'bough *= left;' : ''} }`
    );
    if (turns)
      shader.vertexShader = swap(
        shader.vertexShader,
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          vec2 boughUp = normalize(viewMatrix[1].xy + vec2(0.0, 1e-3));
          mvPosition.xy += vec2(boughUp.y, -boughUp.x) * bough.x + boughUp * bough.y;
          gl_Position = projectionMatrix * mvPosition;
        }`
      );
    shader.fragmentShader = swap(shader.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vTint;\nvarying float vLeaf, vShade;\nvarying vec4 vBloom;\nuniform vec3 uSilver;');
    if (boughs) shader.fragmentShader = swap(shader.fragmentShader, '#include <common>', '#include <common>\nvarying float vLeft;');
    shader.fragmentShader = swap(shader.fragmentShader, '#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${WASH}`);
    shader.fragmentShader = swap(
      shader.fragmentShader,
      '#include <map_fragment>',
      `vec4 card = texture2D(map, vMapUv);
      ${boughs ? LEAVES_LEFT('vLeft', 'g') : ''}
      float woodsLight = card.r * ${LIGHTEST.toFixed(2)};
      ${drawn || boughs ? 'diffuseColor.a = card.a;' : ''}
      ${
        drawn
          ? `float isFlower = 1.0 - smoothstep(0.12, 0.24, abs(card.g - 0.5));
      diffuseColor.rgb = mix(uSilver, vTint * woodsWash(woodsLight), smoothstep(0.1, 0.5, card.g));
      diffuseColor.rgb = mix(diffuseColor.rgb, vBloom.rgb * 0.9, isFlower * vBloom.a) * woodsLight;`
          : `diffuseColor.rgb *= vTint * woodsLight * ${tree || kind >= 0 ? 'mix(vec3(1.0), woodsWash(woodsLight * vColor.r), vLeaf)' : '1.0'};`
      }
      float woodsThin = ${tree ? 'card.b * vLeaf' : kind === BUSH ? '0.4' : '0.0'};`
    );
    if (thin || tree)
      shader.fragmentShader = swap(
        shader.fragmentShader,
        '#include <normal_fragment_begin>',
        `vec3 normal = normalize(vNormal);
        ${tree ? '// (Every leaf has a tilt of its own, so that light and shade meet leaf by leaf.)\n        normal = normalize(normal + vLeaf * (card.g - 0.5) * vec3(0.7, 0.9, 0.0));' : ''}
        vec3 nonPerturbedNormal = normal;
        ${tree ? 'float woodsUp = dot(normal, viewMatrix[1].xyz) - 0.25 * (1.0 - vLeaf) + 0.7 * (1.0 - vLeaf) * (card.g - 0.5) * step(0.13, vMapUv.x);\n        diffuseColor.rgb = woodsSnow(diffuseColor.rgb, woodsUp, mix(1.0, woodsLight * vColor.r, vLeaf));' : ''}
        ${kind === BUSH ? 'diffuseColor.rgb = woodsSnow(diffuseColor.rgb, card.b * 2.0 - 1.0, woodsLight);' : ''}`
      );
    if (shaded) shader.fragmentShader = swap(shader.fragmentShader, '#include <lights_fragment_begin>', SHADED).replace(LOW_SUN, 'float evLit = vShade;');
    shader.fragmentShader = swap(shader.fragmentShader, '#include <opaque_fragment>', SHINES.replace('woodsThin *', 'vShade * woodsThin *'));
    if (catches) shader.fragmentShader = swap(shader.fragmentShader, '#include <opaque_fragment>', CATCHES.replace('CATCH;', `${catches.toFixed(2)};`));
  });
  return mat;
}

/**
 * For the cards: `one` a tree by itself, or a stand of them. Each turns about its foot to whoever looks, and leans back a
 * little for one who looks down. What a card is comes with it: `at` where it stands and how large, `how` which picture,
 * from how far off it is to be seen (a stand: whether single trees take its place near by), and how wide for its height.
 */
export function cardMaterial(sheet: THREE.Texture, one: boolean): THREE.MeshToonMaterial {
  const mat = toonMaterial({ map: sheet, alphaTest: 0.5, side: THREE.FrontSide, rimStrength: 0, through: 0.3, bare: true });
  // (Their shadow is thrown by the one card, from whichever side the sun is.)
  mat.shadowSide = THREE.DoubleSide;
  const sizes = [...TREE_SIZE.map((s) => new THREE.Vector2(s.wide, s.high)), ...STANDS.map(() => new THREE.Vector2(STAND.wide, STAND.high))];
  const kinds = [...TREE_SIZE.map((_, k) => (k === BARE ? BROAD : k)), ...STANDS.map((k) => (k === BARE ? BROAD : k))];
  const more = { uSizes: { value: sizes }, uKinds: { value: kinds }, uBarks: { value: BARKS.map((c) => new THREE.Vector3(...c)) } };
  dress(mat, `woods-card:${one}`, more, (shader) => {
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <common>',
      `#include <common>
      attribute vec4 at;
      attribute vec3 how;
      uniform vec2 uSizes[16];
      uniform float uKinds[16];
      uniform vec3 uBarks[8];
      uniform float uWoodsFar, uWoodsNear;
      varying vec3 vTint;
      varying vec3 vBark;
      varying float vOver, vFoot, vHigh;
      ${SWAP_VARYING}
      ${ON_SHEET}
      ${ON_CARD}
      ${TELLING}`
    );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <uv_vertex>',
      `float cardOwn = woodsOwn(at.xz);
      int cardKind = int(uKinds[int(how.x)]);
      float cell = how.x;
      if (uBare > 0.5 && cardKind >= ${BROAD} && cardKind <= ${WILLOW}) cell = cell < 7.5 ? ${BARE}.0 : 15.0;
      vTint = woodsLeaf(cardKind, at.xz);
      vBark = uBarks[cell < 7.5 ? int(cell) : cardKind];
      // (Half of them are seen the other way round.)
      vOver = fract(cardOwn * 77.0) > 0.5 ? -1.0 : 1.0;
      vec2 cardUv = onCard(cell, position, vOver);
      // (Of the old cedars the foot is another's: woodsSwap.ts.)
      if (cell < 0.5 && at.w > 1.9) cardUv.y = max(cardUv.y, 0.12);
      vec2 cardOn = vec2(vOver * (cardUv.x - 0.5), cardUv.y);
      // (How far up a crown begins. A bamboo's leaves hang all the way down, and a willow's; and a bare tree, 2, has no shade.)
      vFoot = cell == ${BARE}.0 || cell == 15.0 ? 2.0 : cardKind == ${WILLOW} || cardKind == ${BAMBOO} ? 1.0 : cardUv.y;
      vHigh = cardUv.y;
      vMapUv = onSheet(cell, cardUv);`
    );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <beginnormal_vertex>',
      `vec3 cardWay = cameraPosition - at.xyz;
      float cardOff = length(cardWay);
      cardWay /= max(cardOff, 0.01);
      vec3 cardRight = normalize(vec3(cardWay.z, 0.0, -cardWay.x) + vec3(1e-5));
      vec3 cardUp = normalize(vec3(0.0, 1.0, 0.0) - cardWay * cardWay.y * 0.8);
      // (Which way each part of it looks is in the picture itself.)
      vec3 objectNormal = vec3(cardWay.x, 0.0, cardWay.z);`
    );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <begin_vertex>',
      `float cardEye = distance(uWoodsEye.xz, at.xz);
      ${SWAP_CARD(one)}
      float cardSize = vThere * vFar > 0.0 ? 1.0 : 0.0;
      vec2 cardBox = uSizes[int(cell)] * at.w * cardSize;
      vec3 transformed = at.xyz + cardRight * cardOn.x * cardBox.x * how.z + cardUp * cardOn.y * cardBox.y;
      ${one ? 'transformed.xz += woodsWind(at.xz) * 0.0012 * cardBox.y * cardBox.y * cardOn.y;' : ''}`
    );
    if (one) shader.vertexShader = swap(shader.vertexShader, '#include <project_vertex>', `#include <project_vertex>\n${SWAP_DEEP}`);
    shader.fragmentShader = swap(shader.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vTint;\nvarying vec3 vBark;\nvarying float vOver, vFoot, vHigh;\n' + SWAP_VARYING);
    shader.fragmentShader = swap(shader.fragmentShader, '#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\n${WASH}`);
    shader.fragmentShader = swap(
      shader.fragmentShader,
      '#include <map_fragment>',
      `${SWAP_DOTS}vec4 card = texture2D(map, vMapUv);
      ${one ? LEAVES_LEFT('vThere', 'r') : ''}
      diffuseColor.a = card.a;
      float woodsLight = card.r * ${LIGHTEST.toFixed(2)};
      float woodsLeafy = smoothstep(0.18, 0.36, card.g);
      ${one ? '// (Below this line the trunk is still the shape\'s: woodsSwap.ts.)\n      if (woodsLeafy < 0.5 && vHigh < vTrunk) discard;' : ''}
      diffuseColor.rgb = mix(vBark, vTint * woodsWash(woodsLight), woodsLeafy) * woodsLight;
      diffuseColor.rgb = woodsSnow(diffuseColor.rgb, card.b * 2.0 - 1.0, woodsLight);
      float cardSun = vFoot > 1.5 ? 0.62 : mix(0.3, 1.0, woodsLeafy) * mix(0.25, 1.0, smoothstep(0.08, 0.3, vFoot));
      float woodsThin = 0.35 * woodsLeafy * cardSun;`
    );
    shader.fragmentShader = swap(
      shader.fragmentShader,
      '#include <normal_fragment_begin>',
      `// The way this part of the crown looks, out of the picture: to the right, up, and what is left toward the eye.
      vec2 cardLooks = vec2(clamp((card.g - 0.7) / 0.3, -1.0, 1.0) * woodsLeafy * vOver, card.b * 2.0 - 1.0);
      vec3 cardFront = normalize(vNormal);
      vec3 cardHigh = viewMatrix[1].xyz;
      vec3 normal = normalize(cross(cardHigh, cardFront) * cardLooks.x + cardHigh * cardLooks.y + cardFront * sqrt(max(0.02, 1.0 - dot(cardLooks, cardLooks))));
      vec3 nonPerturbedNormal = normal;`
    );
    // (A trunk stands in the shade of its own crown, and so does what grows about its foot.)
    shader.fragmentShader = swap(shader.fragmentShader, '#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nreflectedLight.directDiffuse *= cardSun;').replace(LOW_SUN, 'float evLit = cardSun;');
    shader.fragmentShader = swap(shader.fragmentShader, '#include <opaque_fragment>', SHINES);
  });
  return mat;
}
