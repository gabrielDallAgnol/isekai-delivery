import * as THREE from 'three';
import { breathe } from './air';
import { SNOW } from './season';
import { NOISE_PARS } from './sky';

/**
 * The cel look: light in four hard bands, a soft rim, a drawn shine for the car's paint, and the dark ink line round a
 * shape. Brought over from evolution (src/engine3d/toonMaterial.ts) so both games are lit the same way; what is left
 * out is what only evolution has (the water's light, wetness, skinned bodies).
 */

let sharedRamp: THREE.DataTexture | null = null;

/**
 * The shine on paint, for whatever has a `glint`: the car, and what is bolted to it. 0 is none, and the paint is as
 * it always was. More than that and the paint takes a band of the sky's light where it looks at the low sky, lights
 * that pass along it as the car passes what stands in the world, and a hard rim of light at its edges. All of it in
 * flat tones with hard edges: a cel's shine, never a mirror. (Set by the rich look, look/rich.ts.)
 */
export const glossUniforms = { uGloss: { value: 0 } };

/**
 * How much of the sun's light a face gets by how it is turned to it: facing away from it, half away, half to it, and to
 * it. The colour of the shade is the sky's and the ground's, so what the two in shade get here only takes it off that.
 * `full` is from where on a face has all of it (0.5 is edgeways on, 1 square to the sun). The numbers of each hour are in hour.ts.
 */
export interface Bands {
  light: [away: number, turned: number, half: number, full: number];
  full: number;
}
/** How many dots the ramp has, and over how much of it one tone runs into the next: a wash of paint has a soft edge, but it has one. */
const RAMP = 128;
const SOFT = 0.022;

/** The tones where there is no hour: in a room, and in whatever shows a thing by itself. */
export const EVEN: Bands = { light: [0.42, 0.65, 0.87, 1], full: 0.75 };

/** Light in bands, from shade to full. */
export function toonRamp(): THREE.DataTexture {
  if (sharedRamp) return sharedRamp;
  const tex = new THREE.DataTexture(new Uint8Array(RAMP * 4).fill(255), RAMP, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  sharedRamp = tex;
  setBands(EVEN);
  return tex;
}

/** Lay the ramp anew. Every cel material shares it. */
export function setBands({ light, full }: Bands): void {
  const tex = toonRamp();
  const data = tex.image.data as Uint8Array;
  const edges = [0.25, 0.5 + SOFT, full];
  for (let i = 0; i < RAMP; i++) {
    const at = (i + 0.5) / RAMP;
    let has = light[0];
    edges.forEach((edge, k) => (has += (light[k + 1] - light[k]) * THREE.MathUtils.smoothstep(at, edge - SOFT, edge + SOFT)));
    data.fill(Math.round(255 * has), i * 4, i * 4 + 3);
  }
  tex.needsUpdate = true;
}

export interface ToonOptions {
  color?: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  transparent?: boolean;
  alphaTest?: number;
  side?: THREE.Side;
  rimColor?: THREE.ColorRepresentation;
  rimStrength?: number;
  /** A drawn shine near the top left, as seen: 0 (none) to 1 (white). The car's paint has it; nothing else does. */
  glint?: number;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  /**
   * For a flat picture standing in the world (a cut-out): light it as if every part of it faced this way, in world
   * space, so the picture keeps the light it was drawn with and does not go dark when the card turns from the sun.
   */
  facing?: THREE.Vector3;
  /** How much of an evening sun comes through it from behind: cloth, leaves, rice. 0 none. */
  through?: number;
  /** For a wall whose mesh asks for no shadows itself: they fall on it here, where only the side that has the sun is looked at. */
  shadowed?: boolean;
  /** Which parts of the picture are paper with a lamp behind it in the evening: white is lit, laid as `map` is. */
  lampMap?: THREE.Texture;
  /** No snow lies on it: the car, whose driver has brushed it off. */
  bare?: boolean;
  /** The colour it turns in autumn, if it does. */
  autumn?: THREE.ColorRepresentation;
  /** The whole thing is a lamp: a paper lantern. */
  lamp?: boolean;
}

/** What a low sun does to a cel surface: its shadows on walls, the light along an edge, and what comes through a leaf from behind. Laid before the picture is developed. */
const LOW_SUN = /* glsl */ `
if (uSunRim > 0.0) {
  vec3 evN = normalize(normal);
  vec3 evSun = normalize((viewMatrix * vec4(uSunWay, 0.0)).xyz);
  float evFace = dot(evN, evSun);
  float evEdge = smoothstep(0.42, 0.6, 1.0 - max(dot(evN, normalize(vViewPosition)), 0.0)) * smoothstep(0.02, 0.2, evFace) * uEdge;
  float evThrough = smoothstep(0.0, 0.35, -evFace) * uThrough;
  float evWall = uShadowed * step(0.0, evFace);
  float evLit = 1.0;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if (evEdge + evThrough + evWall > 0.0) {
      DirectionalLightShadow evS = directionalLightShadows[0];
      evLit = getShadow(directionalShadowMap[0], evS.shadowMapSize, evS.shadowIntensity, evS.shadowBias, evS.shadowRadius, vDirectionalShadowCoord[0]);
    }
  #endif
  outgoingLight -= reflectedLight.directDiffuse * evWall * (1.0 - evLit) * mix(1.0, 0.85, uGolden);
  outgoingLight += uSunRim * evLit * uSunEdge * (evEdge * (0.16 * uGolden + 0.9 * diffuseColor.rgb) + evThrough * diffuseColor.rgb * 1.5);
}
#ifdef LAMP_MAP
  if (uLamp > 0.0) {
    // A lamp stands on the floor behind the paper: brightest low down, and not as bright in every room.
    float evRoom = 0.55 + 0.45 * sin((cameraPosition.x + vAirWay.x) * 0.23 + 1.0) * cos((cameraPosition.z + vAirWay.z) * 0.19);
    float evGlow = texture2D(uLampMap, vMapUv).r * (0.55 + 0.6 * (1.0 - smoothstep(0.1, 0.85, vMapUv.y)));
    outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.5, 0.42, 0.05) * (0.62 + 0.6 * evRoom), clamp(uLamp * evGlow, 0.0, 1.0));
  }
#endif
#ifdef LAMP
  outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(2.4, 0.74, 0.1), uLamp);
#endif
`;

/** Snow, on whatever faces up: first on what is flattest, and with a brushed edge. And what turns in autumn. */
const WEATHERED = /* glsl */ `
#include <color_fragment>
float snFlat = 0.0;
if (uTurns > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, uAutumnColour, uSeason.z * uTurns);
#ifdef USE_FOG
  if (uSeason.w * uSnows > 0.0) {
    vec3 snAt = cameraPosition + vAirWay;
    float snUp = (transpose(mat3(viewMatrix)) * normalize(vNormal)).y;
    float snFrom = mix(1.3, 0.44, uSeason.w);
    // (Together the two noises lift it by no more than 0.25: a wall is known to have none before either is worked out.)
    float snLies = snUp + 0.25 <= snFrom - 0.02 ? -1.0 : snUp + 0.34 * (skyNoise(snAt.xz * 1.1 + snAt.y * 0.7) - 0.5) + 0.16 * (skyNoise(snAt.xz * 4.3 + snAt.y * 3.1) - 0.5);
    float snOver = uSnows * smoothstep(snFrom - 0.02, snFrom + 0.02, snLies);
    vec3 snHere = ${SNOW};
    if (snUp > 0.955 && snOver > 0.0) {
      // A floor: on it snow lies as on the ground about it (season.ts), a little blue in the hollows, thin here and there, and
      // gone where most feet go. All of one white, a bridge or a court was a slab of cream laid on the snow.
      float snFloor = smoothstep(0.955, 0.98, snUp);
      float snThick = 0.56 * skyNoise(snAt.xz * 0.31 + 2.0) + 0.27 * skyNoise(snAt.xz * 1.7) + 0.17 * skyNoise(snAt.xz * vec2(7.0, 5.0));
      float snDeep = smoothstep(0.36, 0.48, snThick);
      float snHollow = smoothstep(0.42, 0.5, 0.7 * skyNoise(snAt.xz * 0.42 + 11.0) + 0.3 * skyNoise(snAt.xz * 1.9));
      snHere = mix(snHere, mix(mix(diffuseColor.rgb, snHere, 0.62), snHere * mix(vec3(0.86, 0.90, 0.97), vec3(1.0), snHollow), snDeep), snFloor);
      snOver *= 1.0 - snFloor * (1.0 - smoothstep(0.348, 0.372, snThick));
      snFlat = snFloor * snOver;
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, snHere, snOver);
  }
#endif
`;

export function toonMaterial(o: ToonOptions = {}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: o.color ?? 0xffffff,
    map: o.map ?? null,
    transparent: o.transparent ?? false,
    alphaTest: o.alphaTest ?? 0,
    side: o.side ?? THREE.FrontSide,
    gradientMap: toonRamp(),
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 0,
  });
  const uniforms = {
    uRimColor: { value: new THREE.Color(o.rimColor ?? 0xffe9c8) },
    uRimStrength: { value: o.rimStrength ?? 0.2 },
    uGlint: { value: o.glint ?? 0 },
    uFacing: { value: o.facing ?? new THREE.Vector3(0, 1, 0) },
    uEdge: { value: o.rimStrength === 0 ? 0 : 1 },
    uThrough: { value: o.through ?? 0 },
    uShadowed: { value: o.shadowed ? 1 : 0 },
    uSnows: { value: o.bare ? 0 : 1 },
    uTurns: { value: o.autumn === undefined ? 0 : 1 },
    uAutumnColour: { value: new THREE.Color(o.autumn ?? 0) },
    ...(o.lampMap ? { uLampMap: { value: o.lampMap } } : {}),
    ...glossUniforms,
  };
  mat.userData.uniforms = uniforms;
  const flat = Boolean(o.facing);
  if (o.lampMap) mat.defines = { ...mat.defines, LAMP_MAP: '' };
  if (o.lamp) mat.defines = { ...mat.defines, LAMP: '' };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    breathe(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <opaque_fragment>', flat ? '#include <opaque_fragment>' : `${LOW_SUN}\n#include <opaque_fragment>`)
      .replace('#include <color_fragment>', flat ? '#include <color_fragment>' : WEATHERED)
      // (What a wall or a stone gives off of its own colour, to be read in the shade by day, would make it shine at night.)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - 0.7 * uNight;')
      .replace('#include <common>', '#include <common>\nuniform float uSnows;\nuniform float uTurns;\nuniform vec3 uAutumnColour;' + NOISE_PARS + '\nuniform vec3 uRimColor;\nuniform float uRimStrength;\nuniform float uGlint;\nuniform float uGloss;\nuniform vec3 uFacing;\nuniform float uEdge;\nuniform float uThrough;\nuniform float uShadowed;\n#ifdef LAMP_MAP\n  uniform sampler2D uLampMap;\n#endif')
      .replace(
        '#include <normal_fragment_maps>',
        flat ? '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(uFacing, 0.0)).xyz);' : '#include <normal_fragment_maps>'
      )
      .replace(
        '#include <dithering_fragment>',
        flat
          ? '#include <dithering_fragment>'
          : `vec3 rimN = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 rimV = normalize(vViewPosition);
        // (Not on a floor under snow, which is seen along its length: the warm rim made cream of all of it.)
        float rimAmt = (1.0 - max(dot(rimN, rimV), 0.0)) * (1.0 - snFlat);
        gl_FragColor.rgb += uRimColor * smoothstep(0.68, 0.84, rimAmt) * uRimStrength;
        if (uGlint > 0.0) {
          // One long spot and a small one under it, with hard edges: ink and paint, not a reflection.
          vec2 spot = rimN.xy - vec2(-0.46, 0.60);
          spot = vec2(dot(spot, vec2(0.79, 0.61)), dot(spot, vec2(-0.61, 0.79)));
          float shine = 1.0 - smoothstep(0.9, 1.1, length(spot / vec2(0.19, 0.085)));
          shine = max(shine, 1.0 - smoothstep(0.85, 1.15, length((rimN.xy - vec2(-0.69, 0.33)) / 0.055)));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), shine * uGlint * step(0.0, rimN.z));
          if (uGloss > 0.0) {
            // What the paint looks at: where that is the low sky, it takes the sky's light, as a band with an edge.
            mat3 glossWorld = transpose(mat3(viewMatrix));
            vec3 glossAt = cameraPosition - glossWorld * vViewPosition;
            vec3 glossSees = glossWorld * reflect(-rimV, rimN);
            vec3 glossSky = mix(mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.80, 0.52), uGolden), vec3(0.50, 0.68, 1.0), uNight);
            // (Not on a panel the eye looks at squarely, the tail seen from behind: there every dent in it would show.)
            float glossBand = smoothstep(0.05, 0.09, glossSees.y) * (1.0 - smoothstep(0.34, 0.40, glossSees.y)) * smoothstep(0.3, 0.55, 1.0 - max(dot(rimN, rimV), 0.0));
            // Lights that stand in the world go along the paint as the car goes by them: lantern light at night.
            // (Only along what faces up, the roof, the bonnet and the tops of the wings: on an upright panel they are a muddle.)
            float glossPass = smoothstep(0.62, 0.70, sin(dot(glossAt.xz, vec2(0.83, 0.56)) * 1.15) * 0.5 + 0.5) * smoothstep(-0.12, -0.04, glossSees.y) * (1.0 - smoothstep(0.55, 0.65, glossSees.y)) * smoothstep(0.25, 0.6, (glossWorld * rimN).y);
            vec3 glossLamp = mix(glossSky, vec3(1.0, 0.62, 0.26), uLamp * uNight);
            // (By plain day it is halved: under a high sun the edge of light took the whole roof to near white, seen from behind.)
            float glossMost = uGloss * min(uGlint * 3.0, 1.0) * mix(0.5, 1.0, max(uNight, uGolden));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, glossSky, 0.30 * glossBand * glossMost);
            gl_FragColor.rgb += glossLamp * 0.20 * glossPass * glossMost * (1.0 - 0.6 * glossBand);
            // And an edge of light all round, harder than the soft rim everything has.
            gl_FragColor.rgb += glossSky * 0.30 * smoothstep(0.74, 0.79, rimAmt) * glossMost;
          }
        }
        #include <dithering_fragment>`
      );
  };
  mat.customProgramCacheKey = () => `toon-${flat ? 'flat' : 'round'}`;
  return mat;
}

/**
 * The ink line: the shape drawn again inside out, a little larger and dark. The line thins with distance down to a
 * floor, so a far thing keeps a hairline and a near one is not a slab of black.
 */
export function inkMaterial(thickness = 0.024, color: THREE.ColorRepresentation = 0x151113, alphaCut?: THREE.Texture): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, ...(alphaCut ? { map: alphaCut, alphaTest: 0.5 } : {}) });
  mat.onBeforeCompile = (shader) => {
    breathe(shader);
    shader.uniforms.uInk = { value: thickness };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uInk;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float inkDist = length((modelViewMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz);
        #else
          float inkDist = length((modelViewMatrix * vec4(transformed, 1.0)).xyz);
        #endif
        transformed += normalize(normal) * (uInk * clamp(inkDist / 3.8, 0.22, 1.0));`
      );
    if (alphaCut) {
      // The picture only cuts the line's shape; the line stays one flat colour.
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n  diffuseColor.a *= texture2D( map, vMapUv ).a;\n#endif');
    }
  };
  mat.customProgramCacheKey = () => `ink-${alphaCut ? 'cut' : 'solid'}`;
  mat.userData.thick = thickness;
  return mat;
}

/**
 * The same shape with its normals averaged wherever corners meet. Without this the ink shape splits open along every
 * hard edge, and a box's line comes apart at its corners.
 */
export function weldedNormals(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = src.getAttribute('position');
  const nrm = src.getAttribute('normal');
  if (!pos || !nrm) return src;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', pos);
  const uv = src.getAttribute('uv');
  if (uv) geo.setAttribute('uv', uv);
  if (src.index) geo.setIndex(src.index);
  const sums = new Map<string, [number, number, number]>();
  const keys = new Array<string>(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    keys[i] = k;
    const acc = sums.get(k) ?? sums.set(k, [0, 0, 0]).get(k)!;
    acc[0] += nrm.getX(i);
    acc[1] += nrm.getY(i);
    acc[2] += nrm.getZ(i);
  }
  const smooth = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const acc = sums.get(keys[i])!;
    const len = Math.hypot(acc[0], acc[1], acc[2]) || 1;
    smooth.set([acc[0] / len, acc[1] / len, acc[2] / len], i * 3);
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(smooth, 3));
  return geo;
}

/** Give a mesh its ink line. Returns the line, so it can be hidden. */
export function addInk(mesh: THREE.Mesh, thickness = 0.022, color: THREE.ColorRepresentation = 0x141013): THREE.Mesh {
  const line = new THREE.Mesh(weldedNormals(mesh.geometry), inkMaterial(thickness, color));
  line.name = `${mesh.name}_ink`;
  line.castShadow = false;
  line.receiveShadow = false;
  line.renderOrder = -1;
  line.userData.ink = true;
  mesh.add(line);
  return line;
}
