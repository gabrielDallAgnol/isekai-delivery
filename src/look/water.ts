import * as THREE from 'three';
import { breathe } from './air';
import { ridgeLine } from './horizon';
import { SKY_PARS, skyUniforms } from './sky';
import { toonMaterial } from './toon';

/**
 * Still water: a flooded rice field, which mirrors the sky and the mountains, and the young rice that stands in it.
 *
 * Nothing is drawn twice. The water asks the sky's own formula what is in the direction it mirrors, and looks up how
 * high the mountains stand that way in one small picture made when they are (horizon.ts). What stands close by is not
 * mirrored, only a dark band along the far bank where trees and houses would be.
 */

/** How far apart the rice is planted, metres. The water draws each plant's reflection, so both have to know. */
export const RICE_APART = 1;

export function mirrorWater(): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    name: 'Water',
    fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uRidges: { value: ridgeLine() } },
    vertexShader: /* glsl */ `
      varying vec3 vAt;
      varying vec2 vField;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec4 at = modelMatrix * vec4(position, 1.0);
        vAt = at.xyz;
        vField = uv;
        vec4 mvPosition = viewMatrix * at;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      varying vec2 vField;
      uniform sampler2D uRidges;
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
        vec3 way = vAt - cameraPosition;
        float far = length(way);
        way /= far;
        // A breath of wind: long low ripples, lost with distance before they could sparkle.
        float calm = 1.0 / (1.0 + far * 0.035);
        vec2 p = vAt.xz * vec2(0.9, 2.3) + uSkyTime * vec2(0.22, 0.31);
        vec2 stir = vec2(skyNoise(p) - 0.5, skyNoise(p.yx * 1.3 + 17.0) - 0.5) * 0.05 * calm;
        vec3 up = normalize(vec3(stir.x, 1.0, stir.y));
        vec3 back = reflect(way, up);
        back.y = max(back.y, 0.004);
        back = normalize(back);

        vec3 c = skyAt(back);
        // The mountains, nearest last so that it covers the others.
        float climb = back.y / length(back.xz);
        vec3 ridges = texture2D(uRidges, vec2(atan(back.x, -back.z) / 6.2831853 + 0.5, 0.5)).rgb;
        vec3 air = airAt(back);
        float soft = 0.006;
        vec3 dusky = vec3(0.105, 0.075, 0.12);
        c = mix(c, mix(developed(mix(vec3(0.25, 0.30, 0.38), dusky, uGolden * 0.8)), air, 0.40), 1.0 - smoothstep(ridges.b - soft, ridges.b + soft, climb));
        c = mix(c, mix(developed(mix(vec3(0.145, 0.178, 0.223), dusky, uGolden * 0.8)), air, 0.34), 1.0 - smoothstep(ridges.g - soft, ridges.g + soft, climb));
        c = mix(c, mix(developed(mix(vec3(0.074, 0.102, 0.072), dusky, uGolden * 0.8)), air, 0.26), 1.0 - smoothstep(ridges.r - soft, ridges.r + soft, climb));
        // Trees and houses along the far bank.
        float bank = 0.018 + 0.03 * skyNoise(vec2(atan(back.x, -back.z) * 30.0, 2.0));
        c = mix(c, developed(mix(vec3(0.05, 0.085, 0.05), vec3(0.055, 0.04, 0.05), uGolden)), 0.55 * (1.0 - smoothstep(bank - 0.012, bank + 0.012, climb)));

        // Looked down into, it shows its own mud; looked along, it is all mirror.
        float mirror = 0.5 + 0.5 * pow(1.0 - max(dot(-way, up), 0.0), 1.3);
        c = mix(developed(mix(vec3(0.115, 0.125, 0.085), vec3(0.10, 0.065, 0.06), uGolden)), c, mirror);

        // Each plant stands on its own reflection, drawn toward the eye.
        vec2 cell = (fract(vField / ${RICE_APART.toFixed(2)}) - 0.5) * ${RICE_APART.toFixed(2)};
        vec2 toward = -normalize(way.xz + vec2(1e-5));
        float along = dot(cell, toward);
        float across = abs(dot(cell, vec2(-toward.y, toward.x)));
        float mark = smoothstep(0.075, 0.03, across + along * 0.1) * smoothstep(-0.03, 0.0, along) * smoothstep(0.38, 0.26, along);
        vec3 green = developed(mix(vec3(0.075, 0.15, 0.03), vec3(0.07, 0.07, 0.03), uGolden));
        c = mix(c, green, mark * 0.6 * (1.0 - smoothstep(14.0, 45.0, far)));
        // Far off, and from above, the plants run together into a green over the water.
        c = mix(c, green * 1.5, 0.26 * smoothstep(16.0, 60.0, far));

        gl_FragColor = linearToOutputTexel(vec4(c, 1.0));
        #include <fog_fragment>
      }`,
  });
  mat.onBeforeCompile = (shader) => {
    // (The sky's part brings the air's with it: the fog's is taken out so that nothing is said twice.)
    breathe(shader);
    Object.assign(shader.uniforms, skyUniforms);
    const [before, after] = [shader.fragmentShader.indexOf('uniform vec3 uSunWay;'), shader.fragmentShader.indexOf('uniform vec3 uSunEdge;')];
    shader.fragmentShader = shader.fragmentShader.slice(0, before) + SKY_PARS + shader.fragmentShader.slice(after);
  };
  mat.customProgramCacheKey = () => 'mirror-water';
  return mat;
}

/** A flooded field: its low corner, its size, and how high its water stands. */
export interface Paddy {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
}

/** Young rice standing in the fields: a few blades to a plant, all of it one thing to draw. `blades` fewer for a phone. */
export function youngRice(paddies: Paddy[], blades = 5): THREE.InstancedMesh {
  let seed = 4177;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pos: number[] = [];
  const nor: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + 0.4;
    const [sx, sz] = [Math.cos(a), Math.sin(a)];
    const high = 0.24 + 0.05 * ((i * 7) % 3);
    const w = 0.016;
    pos.push(sx * 0.02 - sz * w, 0, sz * 0.02 + sx * w, sx * 0.02 + sz * w, 0, sz * 0.02 - sx * w, sx * 0.11, high, sz * 0.11);
    for (let k = 0; k < 3; k++) nor.push(sx * 0.5, 0.86, sz * 0.5);
  }
  const plant = new THREE.BufferGeometry();
  plant.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  plant.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));

  const spots: Array<[number, number, number]> = [];
  for (const f of paddies) {
    // (The water's own squares are counted from the field's corner, and each plant is in the middle of one.)
    for (let x = RICE_APART / 2; x < f.w - 0.2; x += RICE_APART) for (let z = RICE_APART / 2; z < f.d - 0.2; z += RICE_APART) spots.push([f.x + x, f.y, f.z + z]);
  }
  const mat = toonMaterial({ color: 0x86b23c, side: THREE.DoubleSide, rimStrength: 0, through: 0.7 });
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    shader.uniforms.uSkyTime = skyUniforms.uSkyTime;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSkyTime;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 riceAt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float riceFar = distance(riceAt, cameraPosition);
      // Wider with distance, so a blade is not thinner than a pixel, and then gone: the water is tinted there.
      transformed.xz *= 1.0 + 0.03 * riceFar;
      transformed *= 1.0 - smoothstep(30.0, 60.0, riceFar);
      transformed.x += transformed.y * 0.28 * sin(uSkyTime * 1.4 + riceAt.x * 0.35 + riceAt.z * 0.22);`
    );
  };
  mat.customProgramCacheKey = () => 'young-rice';
  const mesh = new THREE.InstancedMesh(plant, mat, spots.length);
  const m = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const upright = new THREE.Vector3(0, 1, 0);
  const place = new THREE.Vector3();
  const size = new THREE.Vector3();
  spots.forEach(([x, y, z], i) => {
    mesh.setMatrixAt(i, m.compose(place.set(x, y, z), turn.setFromAxisAngle(upright, rand() * 6.28), size.setScalar(0.8 + rand() * 0.45)));
  });
  mesh.name = 'Young_Rice';
  mesh.computeBoundingSphere();
  return mesh;
}
