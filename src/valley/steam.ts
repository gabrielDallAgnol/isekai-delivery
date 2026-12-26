import * as THREE from 'three';
import { breathe } from '../look/air';
import { NOISE_PARS, skyUniforms } from '../look/sky';
import type { ValleyAsks, ValleyEye, ValleyPart } from './part';

/**
 * Steam: what the hot springs are known by. It climbs from the gutters and the bath roofs of Steam Street, from the steaming
 * field, from under the trough over the white mountain road, and, a wisp of it, from the lava caves.
 *
 * Each cloud is one upright card that turns to the eye, and the drifting is painted on it by its shader. So all the steam
 * there is, is one thing to draw of two triangles a cloud, and nothing is worked out for it from frame to frame. What costs a
 * phone something is how much of the picture it covers: so a cloud goes out as the eye comes up to it, the low ones are
 * seen only from near, and there are never more than about twelve in sight.
 *
 * It never hides anything that has to be steered round. It is thin, it stands beside the way and not on it, and none of it is
 * within fifteen metres of a corner.
 */

/** [x, z, how high over the ground it begins, how wide it is at its top, how high it climbs, from how far off it is seen, how thick it is]. */
type Cloud = readonly [x: number, z: number, from: number, wide: number, high: number, sees: number, thick: number];

/** Steam Street, a cloud every thirty metres: from a roof (its hole for the steam is in the ridge) and from the gutter in turn, now on one side and now on the other. */
const ROOF = (x: number, z: number, up: number): Cloud => [x, z, up, 6.5, 10, 420, 0.72];
const GUTTER = (x: number, z: number): Cloud => [x, z, 0.05, 2.6, 4, 120, 0.55];
const CLOUDS: Cloud[] = [
  ROOF(-812, -1201, 7.4), GUTTER(-838, -1186.3), ROOF(-868, -1179, 9.6), GUTTER(-896, -1193.8),
  GUTTER(-970, -1146.3), ROOF(-1000, -1161, 7.6), GUTTER(-1026, -1153.7), ROOF(-1056, -1139, 9.8), GUTTER(-1084, -1146.4),
  // Where the flumes cross the street, a little from the troughs themselves.
  [-860, -1190, 5.7, 3.4, 4, 150, 0.5], [-960, -1150, 5.7, 3.4, 4, 150, 0.5], [-1040, -1150, 5.7, 3.4, 4, 150, 0.5],
  // The steaming field: the spring, the troughs, and where all of it falls into the pool.
  [-948, -1129, 2.4, 11, 17, 460, 0.85], [-938, -1127, 1.4, 9, 11, 300, 0.7], [-928.5, -1129, 0.4, 11, 13, 420, 0.85],
  // The two basins under the leaks of the trough over the white mountain road (waterBridge in landmarksReached.ts), behind its trestles and clear of the road.
  [-1310.9, -968, 0.6, 5, 9, 260, 0.7], [-1289.1, -956, 0.6, 5, 9, 260, 0.7],
  // The caves in the lava, the mouth toward the road: a wisp, and all there is to find them by.
  [-2579.5, -1778, 4.2, 4.6, 9, 330, 0.65],
];

export async function makeSteam({ land, pace }: ValleyAsks): Promise<ValleyPart> {
  const object = new THREE.Group();
  object.name = 'Steam';
  const card = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const shape = new THREE.InstancedBufferGeometry();
  shape.index = card.index;
  shape.setAttribute('position', card.getAttribute('position'));
  shape.setAttribute('foot', new THREE.InstancedBufferAttribute(new Float32Array(CLOUDS.flatMap(([x, z, from]) => [x, land.height(x, z) + from, z])), 3));
  shape.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(CLOUDS.flatMap(([, , , wide, high, sees, thick]) => [wide, high, sees, thick])), 4));
  shape.instanceCount = CLOUDS.length;
  if (pace.due) await pace.rest();
  const paint = new THREE.ShaderMaterial({
    name: 'Steam',
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    vertexShader: /* glsl */ `
      attribute vec3 foot;
      attribute vec4 size;
      varying vec3 vAt;
      varying float vSeen;
      varying float vTall;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec2 way = foot.xz - cameraPosition.xz;
        float far = length(way);
        // (It goes out before the eye is in it, and where it is no longer worth drawing. What is not seen is no larger than a point.)
        vSeen = size.w * smoothstep(size.x * 0.9, size.x * 0.9 + 7.0, far) * (1.0 - smoothstep(size.z * 0.75, size.z, far));
        vec2 across = far > 0.01 ? vec2(-way.y, way.x) / far : vec2(1.0, 0.0);
        vec3 at = foot;
        if (vSeen > 0.004) at += vec3(across.x, 0.0, across.y) * position.x * size.x + vec3(0.0, position.y * size.y, 0.0);
        // (Its puffs are as high as they are wide, however tall the cloud is.)
        vTall = 2.5 * size.y / size.x;
        vAt = vec3(position.x * 2.0, position.y, foot.x * 0.37 + foot.z * 0.19);
        vec4 mvPosition = viewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      varying float vSeen;
      varying float vTall;
      uniform float uSkyTime;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        float up = vAt.y;
        // It widens as it climbs, and the wind has more and more of it: first it only leans, then it is torn about.
        vec2 q = vec2(vAt.z * 7.0, up * vTall - uSkyTime * 0.34);
        float torn = skyNoise(q * vec2(1.0, 0.8)) - 0.5;
        float sway = (0.22 * sin(uSkyTime * 0.4 + vAt.z) + 0.16) * up + torn * (0.2 + 0.75 * up);
        float x = (vAt.x - sway) / (0.26 + 0.46 * sqrt(up));
        // Puffs with an edge to them, as everything here is drawn: large ones, and their own small lobes.
        vec2 p = vec2(vAt.x * 1.25, 0.0) + q;
        float puff = 0.6 * skyNoise(p * 1.35) + 0.4 * skyNoise(p * 3.1 + vec2(3.1, -uSkyTime * 0.22));
        float body = puff + 0.36 - 0.62 * x * x - 0.42 * up * up;
        float a = 0.55 * smoothstep(0.3, 0.5, body) + 0.45 * smoothstep(0.54, 0.66, body);
        a *= smoothstep(0.0, 0.12, up) * (1.0 - smoothstep(0.55, 1.0, up)) * (1.0 - smoothstep(0.7, 1.0, abs(vAt.x))) * vSeen;
        if (a < 0.012) discard;
        // Lit from the upper left; rose in the evening; at night the colour of the lamps below it.
        float lit = smoothstep(0.5, 0.62, body - 0.16 * x);
        vec3 tone = mix(vec3(0.77, 0.83, 0.88), vec3(0.97, 0.98, 0.97), lit);
        tone *= mix(vec3(1.0), vec3(0.90, 0.68, 0.60), uGolden * (1.0 - uNight));
        tone *= mix(vec3(1.0), vec3(0.34, 0.42, 0.66), uNight);
        // (Before snow it is seen by its shade.)
        tone *= mix(vec3(1.0), vec3(0.74, 0.80, 0.88), uSeason.w * (1.0 - 0.6 * lit));
        tone += vec3(0.26, 0.12, 0.04) * uLamp * (1.0 - 0.75 * up) * (0.4 + 0.6 * uNight);
        gl_FragColor = vec4(tone, a);
        #include <fog_fragment>
      }`,
  });
  paint.onBeforeCompile = (shader) => {
    breathe(shader);
    shader.uniforms.uSkyTime = skyUniforms.uSkyTime;
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${NOISE_PARS}\nvoid main() {`);
  };
  paint.customProgramCacheKey = () => 'valley-steam';
  const mesh = new THREE.Mesh(shape, paint);
  mesh.name = 'Steam';
  mesh.frustumCulled = mesh.matrixAutoUpdate = false;
  // (Over the water and its foam.)
  mesh.renderOrder = 4;
  object.add(mesh);
  const near = (eye: ValleyEye) => CLOUDS.some(([x, z, , , , sees]) => Math.hypot(x - eye.x, z - eye.z) < sees && (x - eye.x) * eye.dx + (z - eye.z) * eye.dz > -20);
  return {
    name: 'steam',
    object,
    update(eye) {
      mesh.visible = near(eye);
      return false;
    },
    counts: () => ({ clouds: CLOUDS.length }),
  };
}
