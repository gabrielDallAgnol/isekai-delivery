import * as THREE from 'three';
import { airUniforms } from '../look/air';
import { WIDE } from '../look/wideShade';
import { ON_CARD, ON_SHEET, STAND, STANDS } from './woodsCards';
import { BARE, BROAD, TREE_SIZE, WILLOW } from './woodsKinds';
import { woodsUniforms } from './woodsLook';

/**
 * HOW A TREE CHANGES FROM ONE SHAPE INTO THE NEXT, so that nobody sees it.
 *
 * A tree near by is a shape, further off a card with its picture, and further still one of a stand of trees on one card.
 * They used to change from one frame to the next, and at speed one saw it: the tips of a card's tree are never quite where
 * the shape's were. Then they changed dot by dot; and in a still picture one saw the dots, most of all on a trunk.
 *
 * Now a shape is taken over by its card from behind. The card is laid down behind the tree (only how deep it is, not where
 * it stands): nothing of it is seen but between the leaves and at the tips. On the way it comes forward through the crown, and
 * the boughs go by dots, the far ones a little before the near ones: what is behind the dots of each is the same tree painted. A trunk is taken over from its crown down to its foot:
 * it grows thin before the card's, which stands in the same place. Every tree has metres enough for that, and at no time does much of it change.
 *
 * (Between a card and its stand, two hundred metres and more from the eye, it still goes by dots: there they are not seen.)
 */

/** The crossing begins at this share of the way to where the shape ends, and is over so many metres before that. */
const FROM = 0.5;
const DONE = 6.5;
const smooth = (ends: string, at: string) => `clamp((distance(uWoodsEye, ${at}) - ${ends} * ${FROM.toFixed(3)}) / (${ends} * ${(1 - FROM).toFixed(3)} - ${DONE.toFixed(1)}), 0.0, 1.0)`;

/** For a shape: how far on it is, 0 to 1. `swapFar` is where it ends, one number for each tree. */
export const SWAP_SHAPE = `float gives = ${smooth('swapFar', 'instanceMatrix[3].xyz')};`;
/** From where on a trunk is its card's, of the height of the tree: it comes down from above its top to below its foot, fast through the crown and slowly where the trunk is bare. */
const LINE = (gives: string) => `(1.25 - 0.85 * smoothstep(0.1, 0.35, ${gives}) - 0.6 * clamp((${gives} - 0.35) / 0.6, 0.0, 1.0))`;
/** What is solid of it: a trunk narrows slowly to nothing before its card's, which is there as soon as it begins to, and the heart of a crown and its branches draw into their middle once its card stands before them. */
export const SWAP_SOLID = `if (corner.x != 0.0) bough.x *= 1.0 - smoothstep(${LINE('gives')} - 0.2, ${LINE('gives')} + 0.2, mid.y / uHigh);
      else transformed = mix(transformed, core, smoothstep(0.35, 1.0, gives));`;
/** A bough: when it goes is by how far it stands toward the eye, and a little its own. */
export const SWAP_BOUGH = `// (What grows about the foot of a tree does not on one of the old ones, which stand on a trunk of their own: landmarksMountain.ts.)
      if (mid.y < 1.0 && length(instanceMatrix[1].xyz) > 1.9) bough = vec2(0.0);
      if (gives > 0.0) {
        vec2 toEye = normalize(uWoodsEye.xz - woodsAt + vec2(1e-4));
        float fore = dot((mat3(instanceMatrix) * mid).xz, toEye) / (length(instanceMatrix[0].xyz) * uCrownWide);
        float goes = 0.08 + 0.17 * clamp(0.5 + 0.5 * fore + 0.3 * (core.x - 0.5), 0.0, 1.0);
        vLeft = 1.0 - clamp((gives - goes) / 0.75, 0.0, 1.0);
        if (vLeft <= 0.0) bough = vec2(0.0);
      }`;

/** How much of a card is there where it meets its shape and where it meets its stand, 0 to 1; and from where on up its trunk is its own yet. */
export const SWAP_VARYING = 'varying float vThere, vFar, vTrunk;';
export const SWAP_CARD = (one: boolean) =>
  one
    ? `float takes = ${smooth('(how.y * uWoodsNear)', 'at.xyz')};
      vThere = smoothstep(0.0, 0.35, takes);
      vFar = 1.0 - smoothstep(uWoodsFar - 75.0, uWoodsFar - 5.0, cardEye);
      // (One of the old cedars has a trunk of its own, thicker than the one painted here: landmarksMountain.ts.)
      vTrunk = how.x < 0.5 && at.w > 1.9 ? 2.0 : ${LINE('takes')} - 0.18;`
    : 'vThere = 1.0; vFar = how.y > 0.5 ? smoothstep(uWoodsFar - 120.0, uWoodsFar - 50.0, cardEye) : 1.0; vTrunk = -1.0;';
/**
 * How deep it lies: from behind the crown to a little before the trunk, metres, and back to where it stands further off. Where
 * it is on the screen does not change, only what it covers. (It never passes a bough that is not gone yet: that one would be
 * covered from one frame to the next.)
 */
export const SWAP_DEEP = `{
        float pull = mix(-4.0, 1.5, clamp((takes - 0.3) / 0.7, 0.0, 1.0)) * at.w * (1.0 - smoothstep(how.y * uWoodsNear, how.y * uWoodsNear + 30.0, cardEye));
        vec4 drawn = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + pull, 1.0);
        gl_Position.z = drawn.z / drawn.w * gl_Position.w;
      }`;
/** Dots of the screen, each with a number of its own from 0 to 1. */
const DOT = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))';
/**
 * What there is of a picture of leaves that is coming or going: by dots, but one leaf sooner than another. (All leaf by leaf,
 * something changed at once at every step of the road; and all dots alike were a net one saw in a still picture.)
 * Every leaf has a tilt of its own on a bough, and on a card a light of its own, and that is as good as a number. To be
 * asked when the picture has been read (`card`).
 */
export const LEAVES_LEFT = (left: string, own: 'r' | 'g') => `if (${left} < 1.0 && 0.5 * fract(card.${own} * 9.7 + vMapUv.y * 3.0) + 0.5 * ${DOT} >= ${left}) discard;\n`;
/** Where a card meets its stand, far off: these dots are the one's, and all the others the other's. */
export const SWAP_DOTS = `if (vFar < 1.0 && ${DOT} >= vFar) discard;\n`;

const sizes = [...TREE_SIZE.map((s) => new THREE.Vector2(s.wide, s.high)), ...STANDS.map(() => new THREE.Vector2(STAND.wide, STAND.high))];
const loses = [...TREE_SIZE.map((_, k) => k), ...STANDS].map((k) => (k !== BARE && k >= BROAD && k <= WILLOW ? 1 : 0));
/**
 * THE SHADOW OF A TREE IS ALWAYS ITS CARD'S, turned to the sun: near by and far off, in the fine picture of the shadows and in the
 * wide one (look/wideShade.ts). When a tree near by threw its shape's shadow and a further one its card's, or none, a shadow as long
 * as a street changed at once under a low sun: up to a fifth of the whole picture from one frame to the next. The
 * card is drawn from the shape, so its outline is the tree's own; and it is two triangles instead of hundreds.
 * (Of the stands only those deep in a wood throw one: where the others are there are no single trees yet, and where those are the others are gone.)
 */
export function cardShade(sheet: THREE.Texture, one: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: `the shade of ${one ? 'trees' : 'stands'} on cards`,
    uniforms: { sheet: { value: sheet }, uBare: woodsUniforms.uBare, uSunWay: airUniforms.uSunWay, uSizes: { value: sizes }, uEdges: woodsUniforms.uEdges, uLoses: { value: loses } },
    vertexShader: /* glsl */ `
      attribute vec4 at;
      attribute vec3 how;
      uniform vec2 uSizes[16];
      uniform float uLoses[16];
      uniform float uBare;
      uniform vec3 uSunWay;
      varying vec2 vAt;
      ${ON_SHEET}
      ${ON_CARD}
      void main() {
        float cell = how.x;
        if (uBare > 0.5 && uLoses[int(cell)] > 0.5) cell = cell < 7.5 ? ${BARE}.0 : 15.0;
        // (Where a card's picture is in the sheet, as cardMaterial has it: woodsLook.ts.)
        vec2 uv = onCard(cell, position, 1.0);
        vAt = onSheet(cell, uv);
        vec2 box = uSizes[int(cell)] * at.w${one ? '' : ' * (how.y < 0.5 ? 1.0 : 0.0)'};
        vec2 flat2 = normalize(uSunWay.xz + vec2(1e-5));
        vec3 to = at.xyz + vec3(flat2.y, 0.0, -flat2.x) * (uv.x - 0.5) * box.x * how.z + vec3(0.0, uv.y * box.y, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(to, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D sheet;
      varying vec2 vAt;
      void main() {
        if (texture2D(sheet, vAt).a < 0.5) discard;
        gl_FragColor = vec4(1.0);
      }`,
  });
}
/** Let a mesh of cards throw its trees' shadows. */
export function throwsShade(mesh: THREE.Mesh, shade: THREE.Material): void {
  mesh.castShadow = true;
  mesh.customDepthMaterial = shade;
  mesh.layers.enable(WIDE);
}
