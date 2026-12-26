import * as THREE from 'three';
import { seasonNow } from '../look/season';
import type { LabDrive } from './labDrive';
import { braking } from './lamps';
import { WHEELS } from './splash';

/**
 * The lines the tyres press into snow, and the ones a slide or a hard stop tears into a dirt road: short strips laid end
 * to end on the ground, which darken whatever is under them, so that they are right in sun and in shade without being
 * lit. The oldest are taken up again as new ones are laid.
 */
export interface Tracks {
  mesh: THREE.Mesh;
  /** `loose`: how much of a mark the ground takes when there is no snow, 0 to 1. */
  update(drive: LabDrive, loose?: number): void;
}

const EVERY = 0.6;

export function makeTracks(most: number, height: (x: number, z: number) => number): Tracks {
  const lying = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = lying.index;
  geometry.setAttribute('position', lying.getAttribute('position'));
  geometry.instanceCount = 0;
  const ends = ['from', 'to'].map((name) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, a);
    a.onUpload(() => a.clearUpdateRanges());
    return a;
  });
  const uniforms = { uLaid: { value: 0 }, uMost: { value: most }, uSnowy: { value: 0 } };
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      name: 'Tracks',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      // What is there already, times this.
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.ZeroFactor,
      toneMapped: false,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 from;
        attribute vec4 to;
        uniform float uLaid, uMost;
        varying vec3 vAt;
        varying float vTorn;
        void main() {
          float t = position.z + 0.5;
          vec3 at = mix(from.xyz, to.xyz, t);
          vec2 way = normalize(to.xz - from.xz + vec2(1e-4));
          // (Wider where the car was sliding: from.w is how far across the tyre was going, and in whole tenths over that how deep it tore.)
          float across = fract(from.w);
          vTorn = floor(from.w) / 10.0;
          at.xz += vec2(-way.y, way.x) * position.x * 1.25 * mix(0.2, 0.36, across) + way * (t - 0.5) * 0.05;
          vec4 seen = viewMatrix * vec4(at, 1.0);
          // The oldest fade before they are taken up, and all of them with distance.
          float old = (uLaid - to.w) / uMost;
          vAt = vec3(position.x * 2.5, dot(at.xz, way), (1.0 - smoothstep(0.75, 1.0, old)) * (1.0 - smoothstep(45.0, 110.0, -seen.z)));
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uSnowy;
        varying vec3 vAt;
        varying float vTorn;
        void main() {
          float side = abs(vAt.x);
          if (side > 1.12) discard;
          // The tread, pressed in; and a lit lip of snow pushed up along each side.
          float tread = step(0.5, fract(vAt.y * 6.0 + side * 0.9));
          vec3 pressed = mix(vec3(0.66, 0.72, 0.84), vec3(0.76, 0.81, 0.90), tread);
          vec3 c = side < 0.9 ? pressed : vec3(1.07, 1.06, 1.04);
          // In earth: a damp dark groove, dragged into streaks along the way it went, with a crumbled edge that takes the light.
          float streak = fract(sin(floor(vAt.x * 7.0) * 12.99) * 437.5);
          float crumbs = 0.10 * sin(vAt.y * 9.0) + 0.07 * sin(vAt.y * 23.0 + vAt.x * 3.0);
          vec3 torn = mix(vec3(0.56, 0.47, 0.43), vec3(0.76, 0.69, 0.64), step(0.55, streak));
          torn = side < 0.84 + crumbs ? torn : side < 1.02 + crumbs ? vec3(1.10, 1.08, 1.04) : vec3(1.0);
          c = mix(mix(vec3(1.0), torn, vTorn), c, uSnowy);
          gl_FragColor = vec4(mix(vec3(1.0), c, vAt.z), 1.0);
        }`,
    })
  );
  mesh.name = 'Tracks';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 1;
  const last = [2, 3].map(() => ({ x: 0, y: 0, z: 0, known: false }));
  let laid = 0;
  let lay = 0;
  return {
    mesh,
    update(drive, loose = 0) {
      const snowy = THREE.MathUtils.smoothstep(seasonNow.w, 0.55, 1);
      uniforms.uSnowy.value = snowy;
      if (snowy <= 0 && lay > 0) {
        // (Melted: what it lay on is clean.)
        laid = geometry.instanceCount = 0;
        mesh.visible = false;
        for (const l of last) l.known = false;
      }
      lay = snowy;
      // Tyres that only roll leave nothing on a road: it is the sliding that tears it, and a stop as hard as it goes.
      const torn = Math.round(10 * Math.min(1, loose * Math.max((drive.sliding - 0.1) * 1.8, Math.abs(drive.speed) > 3 ? 0.55 * braking(drive) : 0)));
      if (torn <= 0 && snowy <= 0 && !laid) return;
      const sin = Math.sin(drive.heading);
      const cos = Math.cos(drive.heading);
      last.forEach((was, i) => {
        const [fore, left] = WHEELS[i + 2];
        const x = drive.x - sin * fore - cos * left;
        const z = drive.z - cos * fore + sin * left;
        const gone = Math.hypot(x - was.x, z - was.z);
        if (was.known && gone < EVERY) return;
        const y = height(x, z) + 0.02;
        // (Not from where it was put down a moment ago in another place.)
        if (was.known && gone < 4 && (torn > 0 || snowy > 0)) {
          const k = laid % most;
          ends[0].setXYZW(k, was.x, was.y, was.z, Math.max(0, torn) + Math.min(0.95, Math.abs(Math.sin(drive.slip)) * 2));
          ends[1].setXYZW(k, x, y, z, laid);
          for (const a of ends) {
            a.addUpdateRange(k * 4, 4);
            a.needsUpdate = true;
          }
          laid++;
        }
        Object.assign(was, { x, y, z, known: true });
      });
      uniforms.uLaid.value = laid;
      geometry.instanceCount = Math.min(laid, most);
      mesh.visible = laid > 0;
    },
  };
}
