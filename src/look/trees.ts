import * as THREE from 'three';
import { loadModel } from './model';
import { addInk, toonMaterial } from './toon';

/**
 * Trees and bushes: evolution's own models (made from the owner's drawings by its tools/blender/build_trees.py),
 * dressed as evolution dresses them (its src/game/assets.ts and world/forest.ts): wood in the cel look with an ink
 * line, leaves as drawn cards that turn to face the camera about their own middles, all of it swaying a little.
 * The pines stand in for red pine and cedar until Japanese trees are drawn.
 */
export const TREE_KINDS = ['tree_pine_a', 'tree_pine_b', 'tree_sapling', 'bush_a', 'bush_b'] as const;
export type TreeKind = (typeof TREE_KINDS)[number];

export interface TreeSpot {
  kind: TreeKind;
  x: number;
  z: number;
  scale: number;
  /** Turned about its own trunk, radians. */
  turn: number;
  /** How high the ground is there, if it is not flat. */
  y?: number;
}

const uniforms = { uForestTime: { value: 0 } };

/** Sway in the wind, growing with height; `clumps` are leaf cards that turn to face the camera about their own middles. */
function addSway(mat: THREE.Material, sway: number, clumps: boolean): void {
  const inner = mat.onBeforeCompile;
  const innerKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    shader.uniforms.uForestTime = uniforms.uForestTime;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform float uForestTime;${clumps ? '\nattribute vec3 _center;\nattribute vec2 _corner;' : ''}`).replace(
      '#include <project_vertex>',
      `{
        float forestPhase = uForestTime * 1.3 + modelMatrix[3].x * 0.35 + modelMatrix[3].z * 0.27;
        ${clumps ? 'transformed = _center;' : ''}
        float forestBend = ${sway.toFixed(5)} * transformed.y * transformed.y;
        transformed.x += forestBend * (sin(forestPhase) + 0.4 * sin(forestPhase * 2.7));
        transformed.z += forestBend * cos(forestPhase * 0.8);
      }
      #include <project_vertex>
      ${
        clumps
          ? `{
        float clumpScale = length(modelViewMatrix[0].xyz);
        vec2 clumpUp = modelViewMatrix[1].xy / clumpScale + vec2(0.0, 0.2);
        clumpUp = normalize(clumpUp + vec2(0.0, 1e-4));
        // Each one stirs a little by itself.
        float stir = 0.045 * sin(uForestTime * 1.7 + dot(_center, vec3(2.1, 1.3, 1.7)));
        clumpUp = normalize(clumpUp + stir * vec2(clumpUp.y, -clumpUp.x));
        mvPosition.xy += (vec2(clumpUp.y, -clumpUp.x) * _corner.x + clumpUp * _corner.y) * clumpScale;
        gl_Position = projectionMatrix * mvPosition;
      }`
          : ''
      }`
    );
  };
  mat.customProgramCacheKey = () => `forest:${sway}:${clumps}:${innerKey}`;
}

/** How much each kind sways: trees a little, low growth more (evolution's numbers). */
const SWAY: Record<TreeKind, number> = { tree_pine_a: 0.0011, tree_pine_b: 0.0011, tree_sapling: 0.02, bush_a: 0.01, bush_b: 0.01 };

export type TreeModels = Record<TreeKind, THREE.Object3D>;

export async function loadTrees(base: string): Promise<TreeModels> {
  const entries = await Promise.all(
    TREE_KINDS.map(async (kind) => {
      const root = (await loadModel(`${base}models/land/${kind}.glb`)).scene;
      root.name = kind;
      const meshes: THREE.Mesh[] = [];
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh);
      });
      for (const m of meshes) {
        m.castShadow = true;
        m.receiveShadow = true;
        const orig = m.material as THREE.MeshStandardMaterial;
        if (Array.isArray(orig)) continue;
        const leaves = orig.alphaTest > 0; // painted with their own ink edge and shade
        const toon = toonMaterial({ color: orig.color ? orig.color.clone() : 0xffffff, map: orig.map, transparent: orig.transparent, alphaTest: orig.alphaTest, side: orig.side, rimStrength: leaves ? 0 : undefined, through: leaves ? 0.35 : 0 });
        toon.vertexColors = orig.vertexColors;
        m.material = toon;
        if (leaves) {
          m.receiveShadow = false;
          addSway(toon, SWAY[kind], m.geometry.hasAttribute('_center'));
          // (A card that has turned to the camera is no longer where its corners say, and would be dropped as out of sight.)
          m.frustumCulled = false;
        } else addInk(m, 0.014);
      }
      return [kind, root] as const;
    })
  );
  return Object.fromEntries(entries) as unknown as TreeModels;
}

/** Stand the trees where the list says. Each is a copy that shares its model's shapes and paint. */
export function plantTrees(models: TreeModels, spots: TreeSpot[]): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Trees';
  for (const spot of spots) {
    const tree = models[spot.kind].clone();
    tree.position.set(spot.x, spot.y ?? 0, spot.z);
    tree.rotation.y = spot.turn;
    tree.scale.setScalar(spot.scale);
    group.add(tree);
  }
  return group;
}

export function swayTrees(dt: number): void {
  uniforms.uForestTime.value += dt;
}
