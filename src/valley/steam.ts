import * as THREE from 'three';
import { breathe } from '../look/air';
import { NOISE_PARS, skyUniforms } from '../look/sky';
import type { ValleyAsks, ValleyEye, ValleyPart } from './part';

/**
 * Steam: what the hot springs are known by. It climbs from the gutters and the bath roofs of Steam Street, from the steaming
 * field, and, a wisp of it, from the lava caves.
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
const ROOF = (x: number, z: number, up: number): Cloud => [x, z, up, 5.5, 10, 420, 0.62];
const GUTTER = (x: number, z: number): Cloud => [x, z, 0.1, 2.3, 4.2, 120, 0.5];
const CLOUDS: Cloud[] = [
  ROOF(-812, -1201, 7.4), GUTTER(-838, -1186.3), ROOF(-868, -1179, 9.6), GUTTER(-896, -1193.8),
  GUTTER(-970, -1146.3), ROOF(-1000, -1161, 7.6), GUTTER(-1026, -1153.7), ROOF(-1056, -1139, 9.8), GUTTER(-1084, -1146.4),
  // Where the flumes cross the street, a little from the troughs themselves.
  [-860, -1190, 5.7, 3, 4, 150, 0.42], [-960, -1150, 5.7, 3, 4, 150, 0.42], [-1040, -1150, 5.7, 3, 4, 150, 0.42],
  // The steaming field: the spring, the troughs, and where all of it falls into the pool.
  [-948, -1129, 2.6, 8, 15, 460, 0.8], [-938, -1127, 1.4, 7, 11, 300, 0.6], [-929, -1129, 0.6, 8, 12, 420, 0.75],
  // The caves in the lava, the mouth toward the road: a wisp, and all there is to find them by.
  [-2579.5, -1778, 4.2, 3.6, 9, 330, 0.55],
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
        vAt = vec3(position.x * 2.0, position.y, foot.x * 0.37 + foot.z * 0.19);
        vec4 mvPosition = viewMatrix * vec4(at, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      varying float vSeen;
      uniform float uSkyTime;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        float up = vAt.y;
        // It widens as it climbs, and the wind has more and more of it.
        float sway = (0.32 * sin(uSkyTime * 0.5 + vAt.z + up * 3.0) + 0.16) * up;
        float half_ = 0.2 + 0.6 * sqrt(up);
        float x = (vAt.x * 1.08 - sway) / half_;
        // Puffs with an edge to them, as everything here is drawn: large ones, and their own small lobes.
        vec2 p = vec2(vAt.x * 1.5 + vAt.z * 7.0, up * 3.0 - uSkyTime * 0.42);
        float puff = 0.62 * skyNoise(p) + 0.38 * skyNoise(p * 2.3 + vec2(3.1, -uSkyTime * 0.3));
        float body = puff + 0.42 - 0.95 * x * x - 0.62 * up * up;
        float a = 0.6 * smoothstep(0.34, 0.46, body) + 0.4 * smoothstep(0.56, 0.64, body);
        a *= smoothstep(0.0, 0.1, up) * (1.0 - smoothstep(0.72, 1.0, up)) * vSeen;
        if (a < 0.012) discard;
        // Lit from the upper left; rose in the evening; at night the colour of the lamps below it.
        float lit = smoothstep(0.5, 0.62, body - 0.16 * x);
        vec3 tone = mix(vec3(0.77, 0.83, 0.88), vec3(0.97, 0.98, 0.97), lit);
        tone *= mix(vec3(1.0), vec3(1.0, 0.80, 0.68), uGolden * (1.0 - uNight));
        tone *= mix(vec3(1.0), vec3(0.34, 0.42, 0.66), uNight);
        tone += vec3(0.42, 0.20, 0.07) * uLamp * (1.0 - 0.75 * up) * (0.4 + 0.6 * uNight);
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
