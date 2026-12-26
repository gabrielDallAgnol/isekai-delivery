import * as THREE from 'three';
import { airUniforms } from '../look/air';
import { WIDE } from '../look/wideShade';
import { STAND, STANDS } from './woodsCards';
import { BARE, BROAD, TREE_SIZE, WILLOW } from './woodsKinds';
import { woodsUniforms } from './woodsLook';

/**
 * HOW A TREE CHANGES FROM ONE SHAPE INTO THE NEXT, so that nobody sees it.
 *
 * A tree near by is a shape, further off a card with its picture, and further still one of a stand of trees on one card.
 * They used to change from one frame to the next, and at speed one saw it: the tips of a card's tree are never quite where
 * the shape's were. Now each change is a crossing over many metres: of the picture's dots more and more belong to the one
 * and fewer and fewer to the other, each dot to exactly one of them, and nothing moves, grows or sinks. (Never seen
 * through, which costs a phone most.)
 *
 * A shape of which dots may be left out is drawn slowly by a phone's chip, whether any are left out or not. So the trees that are
 * crossing just now are a list of their own (woods.ts), and all nearer ones are solid as they were.
 */

/** The crossing begins at this share of the way to where the shape ends, and is over so many metres before that. */
const FROM = 0.6;
const DONE = 6.5;
/** From where on, of a tree that is a shape up to `ends`, it is drawn as one that is crossing: the lists are made anew only every five metres. */
export const crossesFrom = (ends: number): number => ends * FROM - 6;

const THERE = (ends: string, at: string) => `smoothstep(${ends} * ${FROM.toFixed(3)}, ${ends} - ${DONE.toFixed(1)}, distance(uWoodsEye, ${at}))`;
/** How much of the card is there, 0 to 1. */
export const SWAP_VARYING = 'varying float vThere;';
export const SWAP_CARD = (one: boolean) =>
  one
    ? `vThere = ${THERE('(how.y * uWoodsNear)', 'at.xyz')} * (1.0 - smoothstep(uWoodsFar - 75.0, uWoodsFar - 5.0, cardEye));`
    : 'vThere = how.y > 0.5 ? smoothstep(uWoodsFar - 120.0, uWoodsFar - 50.0, cardEye) : 1.0;';
/** For a shape that is crossing: `swapFar` is where it ends, one number for each tree. */
export const SWAP_SHAPE = `vThere = ${THERE('swapFar', 'instanceMatrix[3].xyz')};`;
/** Which dots are the card's: these, and all the others the shape's. */
const dot = (at: string) => `fract(52.9829189 * fract(dot(${at}, vec2(0.06711056, 0.00583715))))`;
export const SWAP_DOTS = `if (${dot('gl_FragCoord.xy')} >= vThere) discard;\n`;
export const SWAP_LEFT = `if (${dot('gl_FragCoord.xy')} < vThere) discard;\n`;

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
    uniforms: { sheet: { value: sheet }, uBare: woodsUniforms.uBare, uSunWay: airUniforms.uSunWay, uSizes: { value: sizes }, uLoses: { value: loses } },
    vertexShader: /* glsl */ `
      attribute vec4 at;
      attribute vec3 how;
      uniform vec2 uSizes[16];
      uniform float uLoses[16];
      uniform float uBare;
      uniform vec3 uSunWay;
      varying vec2 vAt;
      void main() {
        float cell = how.x;
        if (uBare > 0.5 && uLoses[int(cell)] > 0.5) cell = cell < 7.5 ? ${BARE}.0 : 15.0;
        // (Where a card's picture is in the sheet, as cardMaterial has it: woodsLook.ts.)
        vec2 uv = vec2(0.5 + position.x, position.y);
        vAt = cell < 7.5 ? vec2((cell + uv.x) / 8.0, 0.6 + 0.4 * uv.y) : vec2((mod(cell - 8.0, 4.0) + uv.x) / 4.0, 0.2 * (uv.y + (cell < 11.5 ? 2.0 : 1.0)));
        vec2 box = uSizes[int(cell)] * at.w${one ? '' : ' * (how.y < 0.5 ? 1.0 : 0.0)'};
        vec2 flat2 = normalize(uSunWay.xz + vec2(1e-5));
        vec3 to = at.xyz + vec3(flat2.y, 0.0, -flat2.x) * position.x * box.x * how.z + vec3(0.0, position.y * box.y, 0.0);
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
