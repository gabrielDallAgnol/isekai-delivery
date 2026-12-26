import * as THREE from 'three';
import { seasonNow, SNOW } from '../look/season';
import { toonMaterial } from '../look/toon';
import { RED_GARDENS } from './districts/shoreTrees';
import { GRASSES, LIGHTEST, STAND, STANDS } from './woodsCards';
import { SWAP_CARD, SWAP_DOTS, SWAP_LEFT, SWAP_SHAPE, SWAP_VARYING } from './woodsSwap';
import { BARE, BROAD, KINDS, MAPLE, CHERRY, WILLOW, THIN, TREES, TREE_SIZE, type KindName } from './woodsKinds';

/**
 * How the woods are painted: the materials of what stands near and of the cards further off, and the one table of
 * colours both read, so that a tree keeps its colour through every
 * change. Colours turn with the season in one place, here, and only when the season does.
 */

/** Two colours for each season; every tree is somewhere between the two, by where it stands. */
type Year = Record<'spring' | 'summer' | 'autumn' | 'winter', [number, number]>;
const year = (spring: [number, number], summer: [number, number], autumn: [number, number], winter: [number, number]): Year => ({ spring, summer, autumn, winter });
const LEAVES: Record<KindName, Year> = {
  cedar: year([0x4f6038, 0x697645], [0x45562f, 0x5c6a3a], [0x4a5630, 0x68693a], [0x4a5644, 0x5f6b58]),
  pine: year([0x5c7038, 0x748248], [0x4f6430, 0x66763c], [0x52632f, 0x6f743c], [0x505f42, 0x687354]),
  broad: year([0x84994a, 0xa2b05e], [0x5b7031, 0x7b8a42], [0x98602c, 0xb48d3c], [0x6b5a48, 0x7d6a56]),
  maple: year([0x92a84e, 0xaeba68], [0x5f7a38, 0x7c9046], [0xa02a1c, 0xc67430], [0x6b5444, 0x7d6456]),
  cherry: year([0xe89cb4, 0xf8c4d0], [0x586e36, 0x768744], [0x9a4830, 0xb47c38], [0x6b5650, 0x7d6862]),
  willow: year([0x9aac56, 0xaebb6c], [0x7a9046, 0x90a052], [0xa89448, 0xbca854], [0x857a58, 0x988c68]),
  bamboo: year([0x76883e, 0x8f9f4c], [0x687f38, 0x829446], [0x768040, 0x92954c], [0x6d7c50, 0x879468]),
  bush: year([0x748a44, 0x909f54], [0x54692f, 0x71813e], [0x8a5630, 0x9c7c3a], [0x625a46, 0x7d765e]),
  tuft: year([0x869a48, 0xa0ac5a], [0x6d8038, 0x8a9444], [0xa88f44, 0xbca558], [0xa0967a, 0xc0beb4]),
  plume: year([0x929e54, 0xaaae66], [0x8c9250, 0xaaa460], [0xb4964e, 0xc8ae6a], [0xa89a74, 0xc2b8a2]),
  tea: year([0x66883a, 0x7d9a46], [0x42602c, 0x54702f], [0x465f2d, 0x5a6f36], [0x55705a, 0x92a094]),
  rice: year([0x92ac58, 0xa6bc68], [0x768e3a, 0x8c9c44], [0xc29840, 0xd0aa54], [0xa89468, 0xc0b498]),
  swathe: year([0x969e58, 0xaeae6a], [0x959658, 0xb0a666], [0xb89c56, 0xccb478], [0xb0a27c, 0xcac2ac]),
  stone: year([0, 0], [0, 0], [0, 0], [0, 0]),
  rock: year([0, 0], [0, 0], [0, 0], [0, 0]),
  post: year([0, 0], [0, 0], [0, 0], [0, 0]),
  fence: year([0, 0], [0, 0], [0, 0], [0, 0]),
  mile: year([0, 0], [0, 0], [0, 0], [0, 0]),
};
/** The bark of each tree on its card, and of a bare one. The shapes near by carry the same. */
export const BARKS: Array<[number, number, number]> = [[0.115, 0.07, 0.048], [0.2, 0.1, 0.06], [0.105, 0.075, 0.055], [0.105, 0.075, 0.055], [0.12, 0.07, 0.06], [0.105, 0.075, 0.055], [0.1, 0.1, 0.05], [0.12, 0.09, 0.075]];
/** Those that stand bare in winter. */
export const LOSES_LEAVES = new Set<number>([BROAD, MAPLE, CHERRY, WILLOW]);

const vectors = (n: number) => Array.from({ length: n }, () => new THREE.Vector3());
/** What every one of these materials reads. */
export const woodsUniforms = {
  uWoodsTime: { value: 0 },
  /** The eye, and where it was when the near trees were last chosen: up to there a tree is a shape, and beyond it a card. */
  uWoodsEye: { value: new THREE.Vector3() },
  uWoodsSwap: { value: new THREE.Vector3(1e6, 0, 0) },
  /** How far trees stand singly, as cards; beyond that they are stands. */
  uWoodsFar: { value: 300 },
  /** Up to where trees are shapes, for as far as each says of itself. */
  uWoodsNear: { value: 1 },
  uLeafA: { value: vectors(KINDS.length) },
  uLeafB: { value: vectors(KINDS.length) },
  /** How large a crown is, of itself: they shrink before they are bare. */
  uLeafSize: { value: new Float32Array(TREES.length + 1).fill(1) },
  uBare: { value: 0 },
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
  const falling = Math.min(1, seasonNow.w * 2);
  woodsUniforms.uBare.value = seasonNow.w > 0.5 ? 1 : 0;
  woodsUniforms.uLeafSize.value.forEach((_, k, all) => (all[k] = LOSES_LEAVES.has(k) ? 1 - 0.7 * falling : 1));
  return true;
}

type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };
function dress(mat: THREE.MeshToonMaterial, key: string, more: Record<string, THREE.IUniform>, change: (shader: Shader) => void): void {
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    Object.assign(shader.uniforms, woodsUniforms, more);
    change(shader);
  };
  mat.customProgramCacheKey = () => key;
}
const swap = (text: string, from: string, to: string) => {
  if (!text.includes(from)) throw new Error(`the woods' shader has no ${from}`);
  return text.replace(from, to);
};

const TELLING = /* glsl */ `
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

/** What a card is painted with, near or far: the sheet's numbers made into colours (woodsCards.ts). */
const PAINTED = /* glsl */ `
      vec4 card = texture2D(map, vMapUv);
      diffuseColor.a = card.a;
      diffuseColor.rgb = mix(vBark, vTint, card.g) * card.r * ${LIGHTEST.toFixed(2)};
      diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW}, uSeason.w * smoothstep(0.42, 0.5, card.b + 0.12 * (card.r - 0.5)));`;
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
  /** A tree that is just changing into its card: some of its dots are left out (woodsSwap.ts). */
  crossing?: boolean;
}
/** For the solid shapes near by. */
export function nearMaterial({ kind, marks, sheet, sway, reach, crossing = false }: NearLook): THREE.MeshToonMaterial {
  const thin = THIN.has(kind);
  const tree = kind < TREES.length;
  const drawn = (GRASSES as readonly number[]).includes(kind);
  const mat = toonMaterial({ map: drawn ? sheet : marks, alphaTest: drawn ? 0.5 : 0, side: thin ? THREE.DoubleSide : THREE.FrontSide, rimStrength: 0, through: tree ? 0.12 : thin ? 0.35 : 0, bare: thin });
  mat.vertexColors = true;
  const high = tree ? TREE_SIZE[kind].high * 0.55 : 0;
  dress(mat, `woods-near:${thin}:${tree}:${drawn}:${crossing}`, { uSilver: { value: SILVER }, uKind: { value: kind }, uSway: { value: sway }, uReach: reach, uCrown: { value: high } }, (shader) => {
    shader.vertexShader = swap(shader.vertexShader, '#include <common>', `#include <common>\nattribute float leaf;\n${crossing ? `attribute float swapFar;\n${SWAP_VARYING}` : ''}\nuniform int uKind;\nuniform float uSway, uReach, uCrown;\nuniform float uLeafSize[${TREES.length + 1}];\nvarying vec3 vTint;\n${TELLING}`);
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <begin_vertex>',
      `vec3 transformed = position;
      vec2 woodsAt = instanceMatrix[3].xz;
      vTint = mix(vec3(1.0), woodsLeaf(uKind, woodsAt), leaf);
      ${tree ? 'transformed = mix(transformed, mix(vec3(0.0, uCrown, 0.0), transformed, uLeafSize[uKind]), leaf);' : ''}
      transformed.xz += woodsWind(woodsAt) * uSway * position.y * position.y;
      ${crossing ? SWAP_SHAPE : ''}
      if (uReach > 0.0) transformed *= 1.0 - smoothstep(uReach * 0.72, uReach, distance(uWoodsEye.xz, woodsAt));`
    );
    shader.fragmentShader = swap(shader.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vTint;\nuniform vec3 uSilver;');
    shader.fragmentShader = swap(shader.fragmentShader, '#include <map_fragment>', drawn ? PAINTED.replace('vBark', 'uSilver') : 'diffuseColor.rgb *= vTint * (texture2D(map, vMapUv).r * 1.992);');
    if (crossing) shader.fragmentShader = swap(swap(shader.fragmentShader, '#include <common>', `#include <common>\n${SWAP_VARYING}`), '#include <clipping_planes_fragment>', `${SWAP_LEFT}#include <clipping_planes_fragment>`);
    if (thin) shader.fragmentShader = swap(shader.fragmentShader, '#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  });
  return mat;
}

/**
 * For the cards: `one` a tree by itself, or a stand of them. Each turns about its foot to whoever looks, and leans back a
 * little for one who looks down. What a card is comes with it: `at` where it stands and how large, `how` which picture,
 * from how far off it is to be seen (a stand: whether single trees take its place near by), and how wide for its height.
 */
export function cardMaterial(sheet: THREE.Texture, one: boolean): THREE.MeshToonMaterial {
  const mat = toonMaterial({ map: sheet, alphaTest: 0.5, side: THREE.FrontSide, rimStrength: 0, through: 0.12, bare: true });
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
      uniform vec3 uWoodsSwap;
      varying vec3 vTint;
      varying vec3 vBark;
      ${SWAP_VARYING}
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
      vec2 cardUv = vec2(fract(cardOwn * 77.0) > 0.5 ? 0.5 - position.x : 0.5 + position.x, position.y);
      // (The sheet, from its foot: a fifth of it grass, two rows of stands, and two fifths of trees.)
      vMapUv = cell < 7.5 ? vec2((cell + cardUv.x) / 8.0, 0.6 + 0.4 * cardUv.y) : vec2((mod(cell - 8.0, 4.0) + cardUv.x) / 4.0, 0.2 * (cardUv.y + (cell < 11.5 ? 2.0 : 1.0)));`
    );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <beginnormal_vertex>',
      `vec3 cardWay = cameraPosition - at.xyz;
      float cardOff = length(cardWay);
      cardWay /= max(cardOff, 0.01);
      vec3 cardRight = normalize(vec3(cardWay.z, 0.0, -cardWay.x) + vec3(1e-5));
      vec3 cardUp = normalize(vec3(0.0, 1.0, 0.0) - cardWay * cardWay.y * 0.8);
      // Lit as the round thing it stands for: one side of it is turned to the sun.
      vec3 objectNormal = normalize(cardRight * position.x * ${one ? '1.9' : '0.7'} + vec3(cardWay.x, 0.0, cardWay.z) * 0.7 + vec3(0.0, 0.25 + 0.5 * position.y, 0.0));`
    );
    shader.vertexShader = swap(
      shader.vertexShader,
      '#include <begin_vertex>',
      `float cardEye = distance(uWoodsEye.xz, at.xz);
      ${SWAP_CARD(one)}
      float cardSize = vThere > 0.0 ? 1.0 : 0.0;
      vec2 cardBox = uSizes[int(cell)] * at.w * cardSize;
      vec3 transformed = at.xyz + cardRight * position.x * cardBox.x * how.z + cardUp * position.y * cardBox.y;
      ${one ? 'transformed.xz += woodsWind(at.xz) * 0.0012 * cardBox.y * cardBox.y * position.y;' : ''}`
    );
    shader.fragmentShader = swap(shader.fragmentShader, '#include <common>', `#include <common>\n${SWAP_VARYING}\nvarying vec3 vTint;\nvarying vec3 vBark;`);
    shader.fragmentShader = swap(
      shader.fragmentShader,
      '#include <map_fragment>',
      SWAP_DOTS + PAINTED
    );
  });
  return mat;
}
