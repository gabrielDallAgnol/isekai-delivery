import * as THREE from 'three';

/**
 * THE SHADOWS FURTHER OUT.
 *
 * The sun's own shadows are drawn anew in every frame, finely, and only for some thirty metres round the car. Where they
 * ended, everything lay in full sun, and at speed one saw every shadow begin: a line that ran ahead of the car over the
 * road. So there is a second, wider and coarser picture of the shadows. It holds what is large and stands still (houses,
 * gates and bridges, trees as their cards), reaches further than one looks for a shadow, and is drawn again only when the
 * eye has gone some way: its dots lie on a grid that never moves, so that a new one shows the same as the last. Near the
 * car the fine shadows are seen, at the rim of their ground the one passes into the other, and far off the wide ones grow
 * faint before they end. Whatever takes a shadow takes both, by day and in the evening, for any way of the sun.
 *
 * How it hangs on three: it is the shadow of a second light that gives no light. Every material that knows the first one's
 * shadow then has the second's at hand as well, and `getShadow` (below) reads both. The second light itself is left out of
 * the sum of the lights.
 */

/** Whoever throws a shadow into the wide picture says so: `mesh.layers.enable(WIDE)`. (And throws one at all: `castShadow`.) */
export const WIDE = 5;

/** Half the width of the ground in the picture, metres; its side in dots. */
const REACH = 165;
const SIDE = 2048;
/**
 * The eye may go this far before it is drawn again, metres. And the sun may turn this far, as a cosine: a degree and a half
 * while it is on its way (in the four seconds in which the evening comes it would be drawn in every second frame), next to nothing once it stands.
 */
const STRAYS = 22;
const TURNS = 0.99966;
const STANDS = 0.9999999;
/** From how far off the shadows grow faint and where they end: shares of its reach. (Both hold wherever the eye has strayed to.) */
const FADES = [0.6, 0.86];
/** The rim of the fine shadows' ground, over which they pass into the wide ones: shares of its half width. */
const RIM = [0.68, 0.97];
/** The sun's eye stands so far back, metres: hills are in front of it, too. */
const BACK = 450;

const PARS = THREE.ShaderChunk.shadowmap_pars_fragment;
const FROM = 'float getShadow( sampler2DShadow shadowMap,';
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin;
const NEXT = '\t#elif defined( SHADOWMAP_TYPE_VSM )';
if (!PARS.includes(FROM) || !PARS.includes(NEXT)) throw new Error('three has changed how it reads its shadows');

// The function that was there reads the fine picture as before, under another name; the one that everybody asks reads both.
// (The two numbers a shadow has that the second one does not need say where the eye is in its picture: they are the only
// ones that reach every material without a word to any of them.)
THREE.ShaderChunk.shadowmap_pars_fragment = PARS.replace(FROM, 'float getFineShadow( sampler2DShadow shadowMap,').replace(
  NEXT,
  /* glsl */ `
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			#if NUM_DIR_LIGHT_SHADOWS > 1
				vec2 fineAt = abs( shadowCoord.xy / shadowCoord.w * 2.0 - 1.0 );
				float wideIs = smoothstep( ${RIM[0].toFixed(3)}, ${RIM[1].toFixed(3)}, max( fineAt.x, fineAt.y ) );
				float fine = 1.0;
				if ( wideIs < 1.0 ) fine = getFineShadow( shadowMap, shadowMapSize, shadowIntensity, shadowBias, shadowRadius, shadowCoord );
				if ( wideIs == 0.0 ) return fine;
				vec3 wideAt = vDirectionalShadowCoord[ 1 ].xyz;
				float wideFar = length( wideAt.xy - vec2( directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowRadius ) ) * 2.0;
				float wide = 1.0;
				if ( wideFar < ${FADES[1].toFixed(3)} && wideAt.z < 1.0 ) {
					// (Two looks and not one, turned from dot to dot of the picture: its own dots are a hand wide, and would be seen as steps.)
					float widePhi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
					vec2 wideOff = vec2( cos( widePhi ), sin( widePhi ) ) * ${(0.8 / SIDE).toFixed(8)};
					wideAt.z += directionalLightShadows[ 1 ].shadowBias;
					wide = 0.5 * ( texture( directionalShadowMap[ 1 ], vec3( wideAt.xy + wideOff, wideAt.z ) ) + texture( directionalShadowMap[ 1 ], vec3( wideAt.xy - wideOff, wideAt.z ) ) );
					wide = mix( wide, 1.0, smoothstep( ${FADES[0].toFixed(3)}, ${FADES[1].toFixed(3)}, wideFar ) );
				}
				return mix( fine, wide, wideIs );
			#else
				return getFineShadow( shadowMap, shadowMapSize, shadowIntensity, shadowBias, shadowRadius, shadowCoord );
			#endif
		}

${NEXT}`
);
// The second light is not summed up: it has none to give, and its shadow is in the first one's.
const LOOP = /(for \( int i = 0; i < NUM_DIR_LIGHTS; i \+\+ \) \{)([\s\S]*?)(\n\t\}\s*#pragma unroll_loop_end)/;
if (!LOOP.test(LIGHTS)) throw new Error('three has changed how it sums up its lights');
THREE.ShaderChunk.lights_fragment_begin = LIGHTS.replace(LOOP, '$1\n\t\t#if UNROLLED_LOOP_INDEX == 0 || NUM_DIR_LIGHT_SHADOWS < 2$2\n\t\t#endif$3');

export interface WideShade {
  /** Once a frame, after the sun's own has been moved: the shadows round this point, for this sun, drawn again if they have to be. */
  follow(x: number, y: number, z: number, sun: THREE.DirectionalLight): void;
  /** Something large has changed: draw it again. */
  anew(): void;
}

export function addWideShade(scene: THREE.Scene): WideShade {
  const light = new THREE.DirectionalLight(0x000000, 0);
  light.name = 'Wide shade';
  light.castShadow = true;
  const { shadow } = light;
  shadow.autoUpdate = false;
  shadow.mapSize.set(SIDE, SIDE);
  // (Two bytes for how far off a dot is: a hand's breadth is told from the next by far, and it is a third of the room.)
  const depth = new THREE.DepthTexture(SIDE, SIDE, THREE.UnsignedShortType);
  depth.name = 'wide.shadowMap';
  depth.format = THREE.DepthFormat;
  depth.compareFunction = THREE.LessEqualCompare;
  depth.minFilter = depth.magFilter = THREE.LinearFilter;
  shadow.map = new THREE.WebGLRenderTarget(SIDE, SIDE, { format: THREE.RedFormat, depthTexture: depth });
  const eye = shadow.camera;
  eye.layers.set(WIDE);
  eye.near = 1;
  eye.far = BACK * 2;
  eye.left = eye.bottom = -REACH;
  eye.right = eye.top = REACH;
  eye.updateProjectionMatrix();
  // (Its dots are a hand wide: what lies aslant to the sun is asked a little above itself, or it would lie in its own shade in stripes.)
  shadow.bias = -0.0006;
  shadow.normalBias = 0.35;
  scene.add(light, light.target);

  const step = (REACH * 2) / SIDE;
  const way = new THREE.Vector3();
  const drawnWay = new THREE.Vector3();
  const lastWay = new THREE.Vector3();
  const drawnAt = new THREE.Vector3(1e6, 0, 0);
  const across = new THREE.Vector3();
  const up = new THREE.Vector3();
  const at = new THREE.Vector3();
  let stale = true;
  return {
    anew: () => void (stale = true),
    follow(x, y, z, sun) {
      way.subVectors(sun.position, sun.target.position).normalize();
      at.set(x, y, z);
      const turned = way.dot(drawnWay) < (way.dot(lastWay) < STANDS ? TURNS : STANDS);
      lastWay.copy(way);
      if (stale || turned || at.distanceToSquared(drawnAt) > STRAYS * STRAYS) {
        stale = false;
        drawnWay.copy(way);
        // The picture's own two axes, as the sun's fine one has them: it moves by whole dots along them.
        across.set(0, 1, 0).cross(way).normalize();
        up.copy(way).cross(across).normalize();
        const [a, b] = [across, up].map((axis) => Math.round(at.dot(axis) / step) * step);
        const c = at.dot(way);
        light.target.position.set(0, 0, 0).addScaledVector(across, a).addScaledVector(up, b).addScaledVector(way, c);
        light.position.copy(light.target.position).addScaledVector(way, BACK);
        light.target.updateMatrixWorld();
        drawnAt.copy(at);
        shadow.needsUpdate = true;
      }
      // Where the eye is in it now.
      at.sub(light.target.position);
      shadow.intensity = 0.5 + at.dot(across) / (REACH * 2);
      shadow.radius = 0.5 + at.dot(up) / (REACH * 2);
    },
  };
}
