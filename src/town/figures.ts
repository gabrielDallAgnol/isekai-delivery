import * as THREE from 'three';
import { airUniforms } from '../look/air';
import { toonMaterial } from '../look/toon';
import type { Sheet } from './peopleSheet';

/**
 * Drawn figures standing in the world: every person in the town, and whoever else is drawn the same way (the watch).
 *
 * A figure is a card that stands on its feet and turns about the upright to face the eye, wearing one drawing from
 * the sheet (peopleSheet.ts): the one for its pose, from the front if it is coming toward the eye and from behind
 * if it is going away, and the other way round (as in a mirror) if it is going to the eye's right, since the
 * drawings all look to the left. A kind whose sheet has a third row is also seen from the side when it goes across
 * the eye's view, which is what makes a horse or a cart a long thing going past and not a post.
 *
 * All the figures are one mesh and one thing to draw, and one more for their shadows. Nothing is made while it runs:
 * each frame the numbers of the figures that are shown are written into the same few arrays.
 *
 * A card is lit as if it faced the sun, so the drawing keeps its own light, and it is in the sun or in the shade
 * all together, by where its middle is: a card half in shadow, or in its own, would be seen to be a card.
 */

/** One figure. Whoever owns it moves it by setting these, each frame or whenever it likes. */
export interface Figure {
  /** Which kind it is: its place in the sheet's list. */
  who: number;
  /** Where its feet are: on the ground at (x, z), the ground being `y` high there, and `lift` above that in a leap. */
  x: number;
  z: number;
  y: number;
  lift: number;
  /** Which way it faces, counted as the car's heading is: 0 toward -z, growing to the left. */
  heading: number;
  /** One of its kind's poses, by name: a townsperson's are 'stand', 'walk', 'work', 'leap' and 'fist'. */
  pose: string;
  /** How fast its steps go, steps a second: only its kind's gait (a walk, a gallop) uses it. */
  pace: number;
  /** Its size against its kind's own: a child of a kind drawn grown is 0.7. */
  size: number;
  /** Rocked about its feet, radians: a shaken fist rocks. */
  rock: number;
  /** A figure that is not shown costs nothing. */
  shown: boolean;
}

interface Kept extends Figure {
  /** How far through its stride it is, and which drawing it last wore: from behind, and turned about. */
  stride: number;
  back: boolean;
  flipped: boolean;
  aside: boolean;
}

/** What is written for each figure: where (3) and how large; its drawing's place in the picture (4); its card's width, height and the ground's height in it, metres (3); how far it is rocked. */
const VERTEX = /* glsl */ `
attribute vec4 figAt;
attribute vec4 figCell;
attribute vec3 figCard;
attribute float figRock;
uniform vec3 uFigSun;
`;
const STANDS = /* glsl */ `
vec3 transformed;
{
  // (The eye's own right, laid flat: in the sun's view of the world this turns the card to the sun, so its shadow is its whole outline.)
  vec3 figRight = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]) + vec3(1e-5, 0.0, 0.0));
  vec2 figOn = vec2(position.x * figCard.x, position.y * figCard.y - figCard.z) * figAt.w;
  float figCos = cos(figRock);
  float figSin = sin(figRock);
  figOn = vec2(figOn.x * figCos - figOn.y * figSin, figOn.x * figSin + figOn.y * figCos);
  transformed = figAt.xyz + figRight * figOn.x + vec3(0.0, figOn.y, 0.0);
}
`;

export class Figures {
  readonly mesh: THREE.Mesh;
  private all: Kept[] = [];
  private at: THREE.InstancedBufferAttribute;
  private cell: THREE.InstancedBufferAttribute;
  private rock: THREE.InstancedBufferAttribute;
  private card: THREE.InstancedBufferAttribute;
  /** For each kind, each pose's column on its sheet by name. */
  private columns: Array<Map<string, number>>;
  private shape: THREE.InstancedBufferGeometry;
  private facing = new THREE.Vector3(0, 1, 0);
  private right = new THREE.Vector3();

  constructor(
    readonly sheet: Sheet,
    private most = 128
  ) {
    const card = new THREE.PlaneGeometry(1, 1);
    card.translate(0, 0.5, 0);
    const shape = new THREE.InstancedBufferGeometry();
    shape.index = card.index;
    for (const name of ['position', 'normal', 'uv']) shape.setAttribute(name, card.getAttribute(name));
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.rock = new THREE.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(THREE.DynamicDrawUsage);
    this.card = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.columns = sheet.shapes.map((kind) => new Map(kind.poses.map((name, i) => [name, i])));
    shape.setAttribute('figCard', this.card);
    shape.setAttribute('figAt', this.at);
    shape.setAttribute('figCell', this.cell);
    shape.setAttribute('figRock', this.rock);
    shape.instanceCount = 0;
    this.shape = shape;

    // (Taken down a little, as the town's dyed cloth is: in full sun a drawing's own colours are louder than the walls behind it.)
    const paint = toonMaterial({ map: sheet.texture, color: 0xe6e1d8, alphaTest: 0.5, side: THREE.DoubleSide, facing: this.facing });
    const toon = paint.onBeforeCompile;
    const stands = (shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => {
      shader.uniforms.uFigSun = airUniforms.uSunWay;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX}`)
        .replace('#include <begin_vertex>', STANDS)
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = figCell.xy + uv * figCell.zw;\n#endif');
    };
    paint.onBeforeCompile = (shader, renderer) => {
      toon.call(paint, shader, renderer);
      stands(shader);
      // Sun or shade is asked once for the whole figure, at its middle and a step toward the sun, clear of its own shadow.
      shader.vertexShader = shader.vertexShader.replace(
        '#include <shadowmap_vertex>',
        `#include <shadowmap_vertex>
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
          vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * vec4(figAt.xyz + vec3(0.0, 0.4 * figCard.y * figAt.w, 0.0) + uFigSun * 0.7, 1.0);
        #endif`
      );
    };
    paint.customProgramCacheKey = () => 'figures';
    const depth = new THREE.MeshDepthMaterial({ map: sheet.texture, alphaTest: 0.5 });
    depth.onBeforeCompile = (shader) => stands(shader);
    depth.customProgramCacheKey = () => 'figures-shadow';

    this.mesh = new THREE.Mesh(shape, paint);
    this.mesh.name = 'figures';
    this.mesh.customDepthMaterial = depth;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    // (The figures are wherever they walk, which the mesh's own bounds know nothing of.)
    this.mesh.frustumCulled = false;
  }

  /** Which kind has this name, for whoever adds a figure by its kind's name. */
  kind(name: string): number {
    const found = this.sheet.members.findIndex((member) => member.name === name);
    if (found < 0) throw new Error(`no kind of figure called "${name}"`);
    return found;
  }

  /** A new figure of a kind, standing at the origin and not yet shown. */
  add(who: number | string): Figure {
    if (this.all.length >= this.most) throw new Error(`no room for more than ${this.most} figures`);
    const figure: Kept = { who: typeof who === 'string' ? this.kind(who) : who, x: 0, z: 0, y: 0, lift: 0, heading: 0, pose: 'stand', pace: 2, size: 1, rock: 0, shown: false, stride: 0, back: false, flipped: false, aside: false };
    this.all.push(figure);
    return figure;
  }

  remove(figure: Figure): void {
    const at = this.all.indexOf(figure as Kept);
    if (at >= 0) this.all.splice(at, 1);
  }

  /** How many are shown now. */
  get shown(): number {
    return this.shape.instanceCount;
  }

  /** Once a frame, after everything has moved: choose each figure's drawing for where the eye is, and write it down. */
  update(dt: number, eye: THREE.Camera): void {
    // The light the drawings keep: as if each faced the sun, a little less lifted than the sun is.
    this.facing.copy(airUniforms.uSunWay.value);
    this.facing.y *= 0.6;
    this.facing.normalize();
    const e = eye.matrixWorld.elements;
    this.right.set(e[0], 0, e[2]).normalize();
    const at = this.at.array as Float32Array;
    const cell = this.cell.array as Float32Array;
    const rock = this.rock.array as Float32Array;
    const card = this.card.array as Float32Array;
    let n = 0;
    for (const f of this.all) {
      const kind = this.sheet.shapes[f.who];
      const walking = f.pose === kind.gaitName;
      if (walking) f.stride += f.pace * dt;
      if (!f.shown) continue;
      // Which way it faces against the way to the eye and the eye's right. Near the edge between two drawings it
      // keeps the one it had.
      const fx = -Math.sin(f.heading);
      const fz = -Math.cos(f.heading);
      const toEyeX = e[12] - f.x;
      const toEyeZ = e[14] - f.z;
      const toward = (fx * toEyeX + fz * toEyeZ) / (Math.hypot(toEyeX, toEyeZ) || 1);
      if (Math.abs(toward) > 0.12) f.back = toward < 0;
      const aside = fx * this.right.x + fz * this.right.z;
      let view = f.back ? 1 : 0;
      if (kind.views === 3) {
        // From the side while it goes across the view: more than about fifty degrees off coming or going.
        if (Math.abs(toward) < (f.aside ? 0.7 : 0.58)) f.aside = true;
        else f.aside = false;
        if (f.aside) {
          view = 2;
          // (The side drawings look to the right.)
          if (Math.abs(aside) > 0.12) f.flipped = aside < 0;
        } else if (Math.abs(aside) > 0.12) f.flipped = aside > 0;
      } else if (Math.abs(aside) > 0.12) f.flipped = aside > 0;
      const column = walking ? kind.gait[Math.floor(f.stride) & 1] : (this.columns[f.who].get(f.pose) ?? 0);
      const where = this.sheet.cells[f.who];
      const k = (view * kind.poses.length + column) * 4;
      at[n * 4] = f.x;
      at[n * 4 + 1] = f.y + f.lift;
      at[n * 4 + 2] = f.z;
      at[n * 4 + 3] = f.size;
      // (Turned about: the drawing is read from its right edge to its left.)
      cell[n * 4] = f.flipped ? where[k] + where[k + 2] : where[k];
      cell[n * 4 + 1] = where[k + 1];
      cell[n * 4 + 2] = f.flipped ? -where[k + 2] : where[k + 2];
      cell[n * 4 + 3] = where[k + 3];
      card[n * 3] = kind.wide;
      card[n * 3 + 1] = kind.tall;
      card[n * 3 + 2] = kind.ground;
      rock[n] = f.rock;
      n++;
    }
    this.shape.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) this.at.needsUpdate = this.cell.needsUpdate = this.rock.needsUpdate = this.card.needsUpdate = true;
  }
}
