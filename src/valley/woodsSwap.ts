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
 * the shape's were. Now each change is a crossing over many metres, dot by dot (never seen through, which costs a phone most):
 *
 *   - Coming near, the shape is there first, hidden: the card stands before it (`SWAP_PULL` brings it forward by the
 *     crown's own half width, for the depth alone) and is as whole as ever. Then the card goes, one dot after another, and what
 *     comes out from behind it is the shape. The shape itself is never cut into dots: a phone's chip draws solid shapes quickly
 *     only as long as nothing in them may be left out.
 *   - While it is hidden the shape is a little smaller, so that no tip of it stands out beside the card when it is put there.
 *   - Single trees and the stands behind them pass into one another in the same way, and nothing grows or sinks any more.
 */

/** The crossing begins at this share of the way to where the shape ends, and is over so many metres before that (the shapes are chosen anew only every five). */
const FROM = 0.62;
const DONE = 6.5;
/** How far the shape draws back while the card hides it. */
const SMALLER = 0.3;

/** For the card's vertex shader: how much of it is there, 0 to 1, and how far it is brought forward. */
export const SWAP_VARYING = 'varying float vThere;';
export const SWAP_CARD = (one: boolean) =>
  one
    ? /* glsl */ `
      float swapAt = how.y * uWoodsNear;
      float swapEye = distance(uWoodsEye, at.xyz);
      vThere = smoothstep(swapAt * ${FROM.toFixed(3)}, swapAt - ${DONE.toFixed(1)}, swapEye) * (1.0 - smoothstep(uWoodsFar - 75.0, uWoodsFar - 5.0, cardEye));`
    : /* glsl */ `
      vThere = how.y > 0.5 ? smoothstep(uWoodsFar - 120.0, uWoodsFar - 50.0, cardEye) : 1.0;`;
/** After three has worked out where a corner of the card is on the page: its depth is that of a place nearer to the eye. */
export const SWAP_PULL = /* glsl */ `
      float swapPull = uSizes[int(cell)].x * at.w * 0.42 * (1.0 - smoothstep(swapAt, swapAt + 14.0, swapEye));
      if (swapPull > 0.0) {
        vec4 swapNear = projectionMatrix * vec4(mvPosition.xyz * (1.0 - min(0.6, swapPull / max(1.0, length(mvPosition.xyz)))), 1.0);
        gl_Position.z = swapNear.z / swapNear.w * gl_Position.w;
      }`;
/** For the card's fragment shader: which dots are there. */
export const SWAP_DOTS = /* glsl */ `
      if (vThere < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vThere) discard;`;
/** For a shape: how large it is, by how far off. (\`swapFar\` is where it ends, one number for each tree.) */
export const SWAP_SHAPE = /* glsl */ `
      transformed *= 1.0 - ${SMALLER.toFixed(2)} * smoothstep(0.55, 1.0, (distance(uWoodsEye, instanceMatrix[3].xyz) - swapFar * ${FROM.toFixed(3)}) / (swapFar * ${(1 - FROM).toFixed(3)} - ${DONE.toFixed(1)}));`;

const sizes = [...TREE_SIZE.map((s) => new THREE.Vector2(s.wide, s.high)), ...STANDS.map(() => new THREE.Vector2(STAND.wide, STAND.high))];
const loses = [...TREE_SIZE.map((_, k) => k), ...STANDS].map((k) => (k !== BARE && k >= BROAD && k <= WILLOW ? 1 : 0));
/**
 * What the cards wear while the sun's shadows are drawn: each is turned to the sun, and throws the shadow of its picture.
 * Into the wide picture (look/wideShade.ts) every tree throws one so; into the fine one only those that are no shapes now.
 */
export function cardShade(sheet: THREE.Texture, one: boolean): THREE.ShaderMaterial {
  const { uWoodsSwap, uWoodsNear, uBare } = woodsUniforms;
  return new THREE.ShaderMaterial({
    name: `the shade of ${one ? 'trees' : 'stands'} on cards`,
    uniforms: { sheet: { value: sheet }, uWoodsSwap, uWoodsNear, uBare, uSunWay: airUniforms.uSunWay, uSizes: { value: sizes }, uLoses: { value: loses } },
    vertexShader: /* glsl */ `
      attribute vec4 at;
      attribute vec3 how;
      uniform vec2 uSizes[16];
      uniform float uLoses[16];
      uniform float uWoodsNear, uBare;
      uniform vec3 uWoodsSwap, uSunWay;
      varying vec2 vAt;
      void main() {
        float cell = how.x;
        if (uBare > 0.5 && uLoses[int(cell)] > 0.5) cell = cell < 7.5 ? ${BARE}.0 : 15.0;
        vec2 uv = vec2(0.5 + position.x, position.y);
        vAt = cell < 7.5 ? vec2((cell + uv.x) / 8.0, 0.6 + 0.4 * uv.y) : vec2((mod(cell - 8.0, 4.0) + uv.x) / 4.0, 0.2 * (uv.y + (cell < 11.5 ? 2.0 : 1.0)));
        // (The wide picture is known by how little of it a metre is.)
        bool wide = projectionMatrix[0][0] < 0.0075;
        bool is = ${one ? 'wide || distance(uWoodsSwap, at.xyz) >= how.y * uWoodsNear' : 'how.y < 0.5'};
        vec2 box = uSizes[int(cell)] * at.w * (is ? 1.0 : 0.0);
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
