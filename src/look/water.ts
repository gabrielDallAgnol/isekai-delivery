import * as THREE from 'three';
import { airUniforms, breathe } from './air';
import { ridgeLine } from './horizon';
import { SNOW } from './season';
import { SKY_PARS, skyUniforms } from './sky';
import { toonMaterial } from './toon';

/**
 * Still water: a flooded rice field, which mirrors the sky and the mountains, and the young rice that stands in it.
 *
 * Nothing is drawn twice. The water asks the sky's own formula what is in the direction it mirrors, and looks up how
 * high the mountains stand that way in one small picture made when they are (horizon.ts). What stands close by is not
 * mirrored, only a dark band along the far bank where trees and houses would be; all but the car, which the water
 * knows as three plain boxes. What the car does to the water is in splash.ts.
 *
 * The fields go round with the year: flooded and planted in spring, the rice standing in water in summer, drained
 * and ripe in autumn, frozen under snow in winter.
 */

/** How far apart the rice is planted, metres. The water draws each plant's reflection, so both have to know. */
export const RICE_APART = 1;

/** Where the car is, for the water to mirror: its place, and how near it has to be to count; the way it faces (sine, cosine); how hard it is stirring the water. */
export const carInWater = { uCarAt: { value: new THREE.Vector4(0, 0, 0, 0) }, uCarWay: { value: new THREE.Vector2(0, 1) }, uCarStirs: { value: 0 } };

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
      uniform vec4 uCarAt;
      uniform vec2 uCarWay;
      uniform float uCarStirs;
      /** How far along a ray a box is entered, or -1. */
      float boxed(vec3 from, vec3 way, vec3 mid, vec3 half3) {
        vec3 inv = 1.0 / (way + vec3(1e-5));
        vec3 a = (mid - half3 - from) * inv;
        vec3 b = (mid + half3 - from) * inv;
        vec3 lo = min(a, b);
        vec3 hi = max(a, b);
        float enter = max(max(lo.x, lo.y), lo.z);
        float leave = min(min(hi.x, hi.y), hi.z);
        return leave > max(enter, 0.0) ? max(enter, 0.0) : -1.0;
      }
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
        stir *= 1.0 - uSeason.w;
        vec2 fromCar = vAt.xz - uCarAt.xz;
        float nearCar = length(fromCar) + 1e-3;
        // Round the car it is all in motion.
        if (uCarStirs > 0.0 && nearCar < 12.0) stir += fromCar / nearCar * sin(nearCar * 6.5 - uSkyTime * 11.0 + 2.0 * skyNoise(vAt.xz * 1.5)) * 0.085 * uCarStirs * exp(-nearCar * 0.32);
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
        vec3 dusky = mix(vec3(0.105, 0.075, 0.12), vec3(0.008, 0.014, 0.05), uNight);
        c = mix(c, mix(developed(mix(vec3(0.25, 0.30, 0.38), dusky, uGolden * 0.8)), air, 0.40), 1.0 - smoothstep(ridges.b - soft, ridges.b + soft, climb));
        c = mix(c, mix(developed(mix(vec3(0.145, 0.178, 0.223), dusky, uGolden * 0.8)), air, 0.34), 1.0 - smoothstep(ridges.g - soft, ridges.g + soft, climb));
        c = mix(c, mix(developed(mix(vec3(0.074, 0.102, 0.072), dusky, uGolden * 0.8)), air, 0.26), 1.0 - smoothstep(ridges.r - soft, ridges.r + soft, climb));
        // Trees and houses along the far bank.
        float bank = 0.018 + 0.03 * skyNoise(vec2(atan(back.x, -back.z) * 30.0, 2.0));
        c = mix(c, developed(mix(vec3(0.05, 0.085, 0.05), vec3(0.055, 0.04, 0.05), uGolden)), 0.55 * (1.0 - smoothstep(bank - 0.012, bank + 0.012, climb)));

        // The car: a body, its windows and what is under it, in flat colours.
        if (uCarAt.w > 0.0 && nearCar < 16.0) {
          mat3 turned = mat3(-uCarWay.y, 0.0, -uCarWay.x, 0.0, 1.0, 0.0, uCarWay.x, 0.0, -uCarWay.y);
          vec3 from = vec3(fromCar.x, vAt.y - uCarAt.y, fromCar.y) * turned;
          vec3 to = back * turned;
          float low = boxed(from, to, vec3(0.0, 0.18, 0.0), vec3(0.8, 0.18, 1.75));
          float body = boxed(from, to, vec3(0.0, 0.56, -0.02), vec3(0.85, 0.26, 2.15));
          float glass = boxed(from, to, vec3(0.0, 0.98, -0.32), vec3(0.62, 0.2, 0.95));
          float top = boxed(from, to, vec3(0.0, 1.2, -0.3), vec3(0.55, 0.03, 0.62));
          vec3 paint = mix(vec3(0.24, 0.02, 0.018), vec3(0.21, 0.018, 0.018), uGolden);
          vec3 clear = c;
          if (glass > 0.0) c = developed(vec3(0.02, 0.022, 0.03));
          if (top > 0.0) c = developed(paint);
          if (low > 0.0) c = developed(vec3(0.012, 0.01, 0.012));
          if (body > 0.0) {
            c = developed(paint);
            vec3 hit = from + to * body;
            // (Its tail lamps, once they are lit.)
            if (hit.z < -2.1) c = mix(c, vec3(1.0, 0.55, 0.3), uLamp * step(0.38, abs(hit.x)) * step(abs(abs(hit.x) - 0.565), 0.17) * step(abs(hit.y - 0.7), 0.07));
            // (Lighter low on its side, as the paint is.)
            c *= 0.82 + 0.36 * step(hit.y, 0.55);
          }
          c = mix(clear, c, 0.86);
        }

        // Looked down into, it shows its own mud; looked along, it is all mirror.
        float mirror = 0.5 + 0.5 * pow(1.0 - max(dot(-way, up), 0.0), 1.3);
        c = mix(developed(mix(vec3(0.115, 0.125, 0.085), vec3(0.10, 0.065, 0.06), uGolden)), c, mirror);

        // Each plant stands on its own reflection, drawn toward the eye.
        vec2 cell = (fract(vField / ${RICE_APART.toFixed(2)}) - 0.5) * ${RICE_APART.toFixed(2)};
        vec2 toward = -normalize(way.xz + vec2(1e-5));
        float along = dot(cell, toward);
        float across = abs(dot(cell, vec2(-toward.y, toward.x)));
        float mark = smoothstep(0.075, 0.03, across + along * 0.1) * smoothstep(-0.03, 0.0, along) * smoothstep(0.38, 0.26, along) * (1.0 - uSeason.z) * (1.0 - uSeason.w);
        vec3 green = developed(mix(vec3(0.075, 0.15, 0.03), vec3(0.07, 0.07, 0.03), uGolden));
        c = mix(c, green, mark * 0.6 * (1.0 - smoothstep(14.0, 45.0, far)));
        // Far off, and from above, the plants run together into a green over the water.
        c = mix(c, green * 1.5, (0.10 * uSeason.x + 0.26 * uSeason.y) * smoothstep(16.0, 60.0, far));

        if (uSeason.z > 0.0) {
          // Autumn: the water is let out and the rice is ripe. What is seen between the plants is straw, in rows.
          float row = 0.5 + 0.5 * cos(vField.x * 6.2831853 / ${RICE_APART.toFixed(2)});
          float tuft = skyNoise(vField * vec2(5.0, 2.2)) * 0.6 + skyNoise(vField * 9.0) * 0.4;
          vec3 ripe = mix(vec3(0.13, 0.075, 0.025), mix(vec3(0.46, 0.27, 0.055), vec3(0.56, 0.36, 0.09), skyNoise(vAt.xz * 0.12)), smoothstep(0.32, 0.62, tuft + 0.18 - 0.28 * row * (1.0 - smoothstep(15.0, 60.0, far))));
          ripe *= mix(vec3(1.0), vec3(1.12, 0.78, 0.60), uGolden);
          c = mix(c, developed(ripe * mix(vec3(1.0), vec3(0.16, 0.22, 0.42), uNight)), uSeason.z);
        }
        if (uSeason.w > 0.0) {
          // Winter: ice, with the snow blown off it in places.
          vec3 white = ${SNOW} * mix(mix(vec3(1.32), vec3(1.30, 1.0, 0.98), uGolden), vec3(0.2, 0.28, 0.52), uNight);
          c = mix(c, developed(${SNOW} * 1.1), 0.22 * uSeason.w);
          float thick = 0.66 * skyNoise(vAt.xz * vec2(0.17, 0.26)) + 0.34 * skyNoise(vAt.xz * vec2(0.8, 1.3));
          float least = mix(1.05, 0.46, uSeason.w);
          // (A thin blue shadow along the snow's edge, so that it lies on the ice and is not painted on it.)
          c = mix(c, developed(vec3(0.25, 0.32, 0.46)), 0.6 * smoothstep(least - 0.05, least - 0.02, thick) * uSeason.w);
          c = mix(c, developed(white * (0.94 + 0.1 * skyNoise(vAt.xz * 0.6 + 11.0))), smoothstep(least - 0.015, least + 0.015, thick));
        }

        gl_FragColor = linearToOutputTexel(vec4(c, 1.0));
        #include <fog_fragment>
      }`,
  });
  mat.onBeforeCompile = (shader) => {
    // (The sky's part brings the air's with it: the fog's is taken out so that nothing is said twice.)
    breathe(shader);
    Object.assign(shader.uniforms, skyUniforms, carInWater);
    const [before, after] = [shader.fragmentShader.indexOf('uniform vec3 uSunWay;'), shader.fragmentShader.indexOf('uniform vec3 uSunEdge;')];
    shader.fragmentShader = shader.fragmentShader.slice(0, before) + SKY_PARS + shader.fragmentShader.slice(after);
  };
  mat.customProgramCacheKey = () => 'mirror-water';
  return mat;
}

/** How deep the mud is under the water, and how high a bank stands. */
const BED = -0.1;
const BANK = 0.2;

/** The fields as something to drive on: whether a place is under water, and how the ground rises and dips there. */
export class Fields {
  private box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  constructor(readonly paddies: Paddy[]) {
    for (const f of paddies) {
      this.box.x0 = Math.min(this.box.x0, f.x - 2);
      this.box.x1 = Math.max(this.box.x1, f.x + f.w + 2);
      this.box.z0 = Math.min(this.box.z0, f.z - 2);
      this.box.z1 = Math.max(this.box.z1, f.z + f.d + 2);
    }
  }
  /** The field a place is in, or nothing. */
  at(x: number, z: number): Paddy | null {
    const { x0, x1, z0, z1 } = this.box;
    if (x < x0 || x > x1 || z < z0 || z > z1) return null;
    for (const f of this.paddies) if (x > f.x && x < f.x + f.w && z > f.z && z < f.z + f.d) return f;
    return null;
  }
  /** How much of the year the fields stand in water: all of spring and summer. */
  static wet(): number {
    return airUniforms.uSeason.value.x + airUniforms.uSeason.value.y;
  }
  /** The banks, and the bed between them: mud under the water, or the ground it leaves, or ice. */
  bump = (x: number, z: number): number => {
    const { x0, x1, z0, z1 } = this.box;
    if (x < x0 || x > x1 || z < z0 || z > z1) return 0;
    let outside = Infinity;
    for (const f of this.paddies) {
      const dx = Math.max(f.x - x, x - f.x - f.w);
      const dz = Math.max(f.z - z, z - f.z - f.d);
      const out = dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
      if (out < 0) {
        const season = airUniforms.uSeason.value;
        const floor = f.y - 0.07 + BED * (season.x + season.y) + 0.05 * season.z + 0.08 * season.w;
        return floor + (BANK - floor) * (1 - THREE.MathUtils.smoothstep(-out, 0, 1.1));
      }
      outside = Math.min(outside, out);
    }
    return BANK * (1 - THREE.MathUtils.smoothstep(outside, 0.5, 1.7));
  };
}

/** A flooded field: its low corner, its size, and how high its water stands. */
export interface Paddy {
  x: number;
  z: number;
  w: number;
  d: number;
  y: number;
}

/** The rice in the fields, and what flattens it. */
export interface Rice {
  mesh: THREE.InstancedMesh;
  /** Press down whatever stands within `reach` of a place, away along (goesX, goesZ). It stays down. */
  tread(x: number, z: number, reach: number, goesX: number, goesZ: number): void;
}

/** Rice standing in the fields: a few blades to a plant, all of it one thing to draw. `blades` fewer for a phone. */
export function youngRice(paddies: Paddy[], blades = 5): Rice {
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
  /** Where each field's plants begin in the list, and how many there are along and across it. */
  const rows: Array<{ from: number; nx: number; nz: number }> = [];
  const along = (length: number) => Math.max(0, Math.ceil((length - 0.2 - RICE_APART / 2) / RICE_APART));
  for (const f of paddies) {
    rows.push({ from: spots.length, nx: along(f.w), nz: along(f.d) });
    // (The water's own squares are counted from the field's corner, and each plant is in the middle of one.)
    for (let x = RICE_APART / 2; x < f.w - 0.2; x += RICE_APART) for (let z = RICE_APART / 2; z < f.d - 0.2; z += RICE_APART) spots.push([f.x + x, f.y, f.z + z]);
  }
  const mat = toonMaterial({ color: 0x86b23c, side: THREE.DoubleSide, rimStrength: 0, through: 0.7, bare: true });
  const inner = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    inner.call(mat, shader, renderer);
    shader.uniforms.uSkyTime = skyUniforms.uSkyTime;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSkyTime;\nuniform vec4 uSeason;\nattribute vec3 trodden;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 riceAt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      float riceFar = distance(riceAt, cameraPosition);
      // Wider with distance, so a blade is not thinner than a pixel, and then gone: the water is tinted there.
      transformed.xz *= 1.0 + 0.03 * riceFar;
      transformed *= 1.0 - smoothstep(30.0, 60.0, riceFar);
      // Just planted in spring, ripe and heavy in autumn, stubble in winter.
      float riceUp = dot(uSeason, vec4(0.62, 1.0, 2.7, 0.5));
      float riceLow = transformed.y;
      transformed.xz *= dot(uSeason, vec4(0.9, 1.0, 2.9, 0.5));
      transformed.y *= riceUp;
      transformed.x += riceLow * (0.28 + 0.5 * uSeason.z) * (1.0 - uSeason.w) * sin(uSkyTime * 1.4 + riceAt.x * 0.35 + riceAt.z * 0.22);
      // Driven over, it lies the way the wheel went.
      vec3 riceDown = (vec4(trodden.x, 0.0, trodden.y, 0.0) * instanceMatrix).xyz;
      transformed.xz += normalize(riceDown.xz + vec2(1e-5)) * transformed.y * 0.9 * trodden.z;
      transformed.y *= 1.0 - 0.9 * trodden.z;`
    );
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = uSeason.x * vec3(0.36, 0.58, 0.10) + uSeason.y * diffuseColor.rgb + uSeason.z * vec3(0.72, 0.42, 0.07) + uSeason.w * vec3(0.30, 0.20, 0.10);');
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
  // (It grows taller than it is planted, and the car goes where it likes: the fields are never far out of sight.)
  mesh.frustumCulled = false;
  const pressed = new THREE.InstancedBufferAttribute(new Float32Array(spots.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
  plant.setAttribute('trodden', pressed);
  const tread: Rice['tread'] = (x, z, reach, goesX, goesZ) => {
    paddies.forEach((f, k) => {
      if (x < f.x - reach || x > f.x + f.w + reach || z < f.z - reach || z > f.z + f.d + reach) return;
      const { from, nx, nz } = rows[k];
      const near = (v: number, n: number) => [Math.max(0, Math.ceil((v - reach) / RICE_APART - 0.5)), Math.min(n - 1, Math.floor((v + reach) / RICE_APART - 0.5))];
      const [ax, bx] = near(x - f.x, nx);
      const [az, bz] = near(z - f.z, nz);
      for (let i = ax; i <= bx; i++) {
        for (let j = az; j <= bz; j++) {
          const n = from + i * nz + j;
          if (pressed.getZ(n) > 0 || Math.hypot(f.x + (i + 0.5) * RICE_APART - x, f.z + (j + 0.5) * RICE_APART - z) > reach) continue;
          pressed.setXYZ(n, goesX, goesZ, 1);
          pressed.addUpdateRange(n * 3, 3);
          pressed.needsUpdate = true;
        }
      }
    });
  };
  pressed.onUpload(() => pressed.clearUpdateRanges());
  return { mesh, tread };
}
