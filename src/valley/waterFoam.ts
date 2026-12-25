import * as THREE from 'three';
import { breathe } from '../look/air';
import { NOISE_PARS, skyUniforms } from '../look/sky';

/**
 * The thin white line round whatever stands in the water: a pier, a gate's foot, a rock. The land's picture knows
 * nothing of those, so whoever builds one says so here (`foamRound`) and says when it is gone; the water draws a ring
 * round each. All of them are one thing to draw, two triangles each, and none is seen from further than 220 m.
 */
interface Ring {
  x: number;
  z: number;
  r: number;
}
const rings = new Set<Ring>();
let changes = 0;

/** Something round stands here, `r` across from its middle to its side. Call what is given back when it is let go of. */
export function foamRound(x: number, z: number, r: number): () => void {
  const ring = { x, z, r };
  rings.add(ring);
  changes++;
  return () => {
    if (rings.delete(ring)) changes++;
  };
}

/** How much wider than the thing itself its patch of water is, metres. */
const WIDER = 1.1;

export interface Foam {
  mesh: THREE.InstancedMesh;
  /** Bring it up to date with what stands. Costs nothing while that is the same. */
  update(): void;
}

/** @param levelAt the water's level at a place, or null where it is dry */
export function makeFoam(levelAt: (x: number, z: number) => number | null): Foam {
  const patch = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    name: 'Water_foam',
    fog: true,
    transparent: true,
    depthWrite: false,
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    vertexShader: /* glsl */ `
      varying vec2 vOff;
      varying float vRound;
      varying vec2 vPlace;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        // (What stands there is as wide as the matrix says, less the water round it.)
        float wide = length(instanceMatrix[0].xyz);
        vRound = wide - ${WIDER.toFixed(2)};
        vOff = position.xz * wide;
        vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vPlace = at.xz;
        if (distance(at.xyz, cameraPosition) > 230.0) at.y = -1e5;
        vec4 mvPosition = viewMatrix * at;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vOff;
      varying float vRound;
      varying vec2 vPlace;
      uniform float uSkyTime;
      #include <common>
      #include <fog_pars_fragment>
      vec3 developed(vec3 c) {
        #ifdef TONE_MAPPING
          return toneMapping(c);
        #else
          return c;
        #endif
      }
      void main() {
        float far = length(vAirWay);
        float pen = max(0.05, far * 0.0019);
        float n = skyNoise(vPlace * 1.7 + uSkyTime * 0.3);
        float off = length(vOff) - vRound;
        float line = 1.0 - smoothstep(pen, 0.04 + pen * 1.8, abs(off - 0.16 - 0.22 * n - 0.06 * sin(uSkyTime * 1.3 + vPlace.x)));
        line = max(line, 0.6 * (1.0 - smoothstep(pen, 0.04 + pen * 1.8, abs(off - 0.62 - 0.35 * n))) * smoothstep(0.5, 0.56, skyNoise(vPlace * 0.9 - uSkyTime * 0.2)));
        line *= 0.9 * (1.0 - smoothstep(110.0, 220.0, far));
        if (line < 0.01) discard;
        gl_FragColor = linearToOutputTexel(vec4(developed(mix(mix(vec3(0.86, 0.90, 0.88), vec3(1.10, 0.74, 0.56), uGolden), vec3(0.13, 0.20, 0.40), uNight)), line));
        #include <fog_fragment>
      }`,
  });
  material.onBeforeCompile = (shader) => {
    breathe(shader);
    shader.uniforms.uSkyTime = skyUniforms.uSkyTime;
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${NOISE_PARS}\nvoid main() {`);
  };
  material.customProgramCacheKey = () => 'valley-water-foam';
  let room = 64;
  const mesh = new THREE.InstancedMesh(patch, material, room);
  mesh.name = 'Water_Foam';
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.count = 0;
  let known = -1;
  const m = new THREE.Matrix4();
  return {
    mesh,
    update() {
      if (known === changes) return;
      known = changes;
      if (rings.size > room) {
        room = rings.size * 2;
        mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(room * 16), 16);
      }
      let k = 0;
      for (const { x, z, r } of rings) {
        const level = levelAt(x, z);
        if (level === null) continue;
        const wide = r + WIDER;
        mesh.setMatrixAt(k++, m.makeScale(wide, 1, wide).setPosition(x, level + 0.02, z));
      }
      mesh.count = k;
      mesh.visible = k > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
