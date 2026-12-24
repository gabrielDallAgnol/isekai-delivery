import * as THREE from 'three';
import { loadModel } from './model';
import { SNOW } from './season';
import { addInk, toonMaterial } from './toon';

/**
 * Trees and bushes: evolution's own models (made from the owner's drawings by its tools/blender/build_trees.py),
 * dressed as evolution dresses them (its src/game/assets.ts and world/forest.ts): wood in the cel look with an ink
 * line, leaves as drawn cards that turn to face the camera about their own middles, all of it swaying a little.
 * The pines stand in for red pine and cedar until Japanese trees are drawn, and the sapling, grown large, for the
 * cherry and the maple: its leaves are drawn as round clumps, which is how blossom is drawn too.
 */
export const TREE_KINDS = ['tree_pine_a', 'tree_pine_b', 'tree_sapling', 'bush_a', 'bush_b', 'tree_cherry', 'tree_maple'] as const;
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

/**
 * What a kind's leaves do in the year: their colour in spring and in autumn (two, and each tree is somewhere between
 * them), how much larger the clumps are in blossom, and how small they are in winter, when they are only the snow on
 * the twigs. A kind that is not here keeps its leaves.
 */
interface Turning {
  spring?: number;
  autumn: [number, number];
  blossom?: number;
  winter: number;
}
const TURNING: Partial<Record<TreeKind, Turning>> = {
  tree_cherry: { spring: 0xffa9c4, autumn: [0xe8962c, 0xc4402a], blossom: 1.22, winter: 0.62 },
  tree_maple: { spring: 0xa8c456, autumn: [0xd82c18, 0xf2b022], winter: 0.55 },
  tree_sapling: { autumn: [0xf0a828, 0xe0701e], winter: 0.6 },
  bush_a: { autumn: [0xc8641e, 0xd8982c], winter: 0.85 },
  bush_b: { autumn: [0xa83a22, 0xc87a2a], winter: 0.85 },
};
/** Which drawing each kind is made from, if not its own. */
const DRAWN_AS: Partial<Record<TreeKind, TreeKind>> = { tree_cherry: 'tree_sapling', tree_maple: 'tree_sapling' };

const uniforms = { uForestTime: { value: 0 } };

/** Sway in the wind, growing with height; `clumps` are leaf cards that turn to face the camera about their own middles. */
function addSway(mat: THREE.Material, sway: number, clumps: boolean, turning?: Turning): void {
  const c = (hex?: number) => new THREE.Color(hex ?? 0);
  const inner = mat.onBeforeCompile;
  const innerKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    shader.uniforms.uForestTime = uniforms.uForestTime;
    Object.assign(shader.uniforms, {
      uLeafSpring: { value: c(turning?.spring) },
      uLeafAutumnA: { value: c(turning?.autumn[0]) },
      uLeafAutumnB: { value: c(turning?.autumn[1]) },
      /** How far each season's colour is put on. */
      uLeafTurns: { value: new THREE.Vector2(turning?.spring === undefined ? 0 : 1, turning ? 1 : 0) },
      /** How large the clumps are in spring and in winter. */
      uLeafSize: { value: new THREE.Vector2(turning?.blossom ?? 1, turning?.winter ?? 1) },
    });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uLeafSpring, uLeafAutumnA, uLeafAutumnB;\nuniform vec2 uLeafTurns;\nvarying vec3 vLeaf;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          // Its new colour goes on by how light the drawing is there, so the drawn shade and the ink stay.
          float drawn = min(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 3.4, 1.25);
          diffuseColor.rgb = mix(diffuseColor.rgb, uLeafSpring * drawn, uSeason.x * uLeafTurns.x);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uLeafAutumnA, uLeafAutumnB, vLeaf.x) * drawn, uSeason.z * uLeafTurns.y);
          // Snow lies along the top of each clump; on bare twigs it is all there is to see.
          float laden = smoothstep(0.0, 0.12, vLeaf.y + 0.3 * vLeaf.z + 0.9 * uLeafTurns.y + 0.5 * (uSeason.w - 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW} * (0.10 + 0.55 * smoothstep(0.02, 0.16, drawn) + 0.35 * smoothstep(0.3, 0.8, drawn)), uSeason.w * laden);
        }`
      );
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nuniform vec4 uSeason;\nuniform vec2 uLeafSize;\nvarying vec3 vLeaf;\nuniform float uForestTime;${clumps ? '\nattribute vec3 _center;\nattribute vec2 _corner;' : ''}`).replace(
      '#include <project_vertex>',
      `{
        // (Where this tree stands, whether it is a thing of its own or one of many drawn at once.)
        #ifdef USE_INSTANCING
          mat4 treeAt = modelMatrix * instanceMatrix;
        #else
          mat4 treeAt = modelMatrix;
        #endif
        float forestPhase = uForestTime * 1.3 + treeAt[3].x * 0.35 + treeAt[3].z * 0.27;
        // Each tree's own number; how far up its clump this is; how much it faces up.
        vLeaf = vec3(fract(sin(treeAt[3].x * 12.99 + treeAt[3].z * 78.23) * 437.5), ${clumps ? '_corner.y / max(length(_corner), 1e-3)' : '-0.15'}, objectNormal.y);
        ${clumps ? 'transformed = _center;' : ''}
        float forestBend = ${sway.toFixed(5)} * transformed.y * transformed.y;
        transformed.x += forestBend * (sin(forestPhase) + 0.4 * sin(forestPhase * 2.7));
        transformed.z += forestBend * cos(forestPhase * 0.8);
      }
      #include <project_vertex>
      ${
        clumps
          ? `{
        #ifdef USE_INSTANCING
          mat4 clumpAt = modelViewMatrix * instanceMatrix;
        #else
          mat4 clumpAt = modelViewMatrix;
        #endif
        float clumpScale = length(clumpAt[0].xyz);
        vec2 clumpUp = clumpAt[1].xy / clumpScale + vec2(0.0, 0.2);
        clumpUp = normalize(clumpUp + vec2(0.0, 1e-4));
        // Each one stirs a little by itself.
        float stir = 0.045 * sin(uForestTime * 1.7 + dot(_center, vec3(2.1, 1.3, 1.7)));
        clumpUp = normalize(clumpUp + stir * vec2(clumpUp.y, -clumpUp.x));
        mvPosition.xy += (vec2(clumpUp.y, -clumpUp.x) * _corner.x + clumpUp * _corner.y) * clumpScale * (1.0 + uSeason.x * (uLeafSize.x - 1.0) + uSeason.w * (uLeafSize.y - 1.0));
        gl_Position = projectionMatrix * mvPosition;
      }`
          : ''
      }`
    );
  };
  // (Every kind's numbers are its own, and its program is shared: only the shapes of the shader are in the key.)
  mat.customProgramCacheKey = () => `forest:${sway}:${clumps}:${innerKey}`;
}

/** How much each kind sways: trees a little, low growth more (evolution's numbers). */
const SWAY: Record<TreeKind, number> = { tree_pine_a: 0.0011, tree_pine_b: 0.0011, tree_sapling: 0.02, bush_a: 0.01, bush_b: 0.01, tree_cherry: 0.012, tree_maple: 0.012 };

export type TreeModels = Record<TreeKind, THREE.Object3D>;

export async function loadTrees(base: string): Promise<TreeModels> {
  const entries = await Promise.all(
    TREE_KINDS.map(async (kind) => {
      const root = (await loadModel(`${base}models/land/${DRAWN_AS[kind] ?? kind}.glb`)).scene;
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
        const toon = toonMaterial({ color: orig.color ? orig.color.clone() : 0xffffff, map: orig.map, transparent: orig.transparent, alphaTest: orig.alphaTest, side: orig.side, rimStrength: leaves ? 0 : undefined, through: leaves ? 0.35 : 0, bare: leaves });
        toon.vertexColors = orig.vertexColors;
        m.material = toon;
        if (leaves) {
          m.receiveShadow = false;
          addSway(toon, SWAY[kind], m.geometry.hasAttribute('_center'), TURNING[kind]);
          // (A card that has turned to the camera is no longer where its corners say: what is asked whether it is in
          // sight is the whole ball it can turn in.)
          const corner = m.geometry.getAttribute('_corner');
          let reach = 0.3;
          if (corner) for (let i = 0; i < corner.count; i++) reach = Math.max(reach, Math.hypot(corner.getX(i), corner.getY(i)) * 1.3);
          m.geometry.computeBoundingSphere();
          m.geometry.boundingSphere!.radius += reach;
        } else addInk(m, 0.014);
      }
      return [kind, root] as const;
    })
  );
  return Object.fromEntries(entries) as unknown as TreeModels;
}

/** The kinds that are light enough to draw all at once, in sight or not: a few hundred triangles each, where every tree by itself is five things to draw. */
const AT_ONCE: TreeKind[] = ['tree_cherry', 'tree_maple'];

/** Stand the trees where the list says. Each is a copy that shares its model's shapes and paint, but for those drawn at once. */
export function plantTrees(models: TreeModels, spots: TreeSpot[]): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Trees';
  const stand = new THREE.Matrix4();
  for (const kind of AT_ONCE) {
    const those = spots.filter((spot) => spot.kind === kind);
    if (!those.length) continue;
    const places = those.map((spot) => new THREE.Matrix4().compose(new THREE.Vector3(spot.x, spot.y ?? 0, spot.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spot.turn), new THREE.Vector3().setScalar(spot.scale)));
    models[kind].updateMatrixWorld(true);
    models[kind].traverse((part) => {
      if (!(part as THREE.Mesh).isMesh) return;
      const one = part as THREE.Mesh;
      const all = new THREE.InstancedMesh(one.geometry, one.material, those.length);
      places.forEach((at, i) => all.setMatrixAt(i, stand.multiplyMatrices(at, one.matrixWorld)));
      all.name = `${kind}_${one.name}`;
      all.castShadow = one.castShadow;
      all.receiveShadow = one.receiveShadow;
      all.renderOrder = one.renderOrder;
      all.frustumCulled = false;
      group.add(all);
    });
  }
  for (const spot of spots) {
    if (AT_ONCE.includes(spot.kind)) continue;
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
