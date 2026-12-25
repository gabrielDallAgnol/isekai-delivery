import * as THREE from 'three';
import type { LabDrive } from './labDrive';

/**
 * What nitro looks like from behind: two blue flames out of the tail, white at the pipe, that lengthen and shorten a
 * few dozen times a second. Two small shapes and one draw call, and nothing drawn while none is burning.
 */
export function makeFlames(): { mesh: THREE.Mesh; update(dt: number, drive: LabDrive, car: THREE.Object3D): void } {
  // Each lies along +z (behind the car), its mouth at the pipe: it swells a little, then draws in to a point. `along`
  // is 0 at the pipe and 1 at the point.
  const at: number[] = [];
  const along: number[] = [];
  const SIDES = 10;
  const RINGS = [[0, 0.075], [0.16, 0.125], [0.5, 0.085], [1, 0]];
  for (const side of [-1, 1]) {
    const corner = (ring: number, k: number) => {
      const [far, wide] = RINGS[ring];
      const turn = (k / SIDES) * Math.PI * 2;
      at.push(side * 0.46 + Math.cos(turn) * wide, 0.3 + Math.sin(turn) * wide, 2.14);
      along.push(far);
    };
    for (let ring = 0; ring + 1 < RINGS.length; ring++) {
      for (let k = 0; k < SIDES; k++) for (const [r, c] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) corner(ring + r, k + c);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  const uniforms = { uLong: { value: 0 }, uLit: { value: 0 } };
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      name: 'Nitro_Flames',
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: 'attribute float along; uniform float uLong; varying float vAlong; void main() { vAlong = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, along * uLong), 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uLit;
        varying float vAlong;
        void main() {
          vec3 c = mix(vec3(0.75, 0.9, 1.0), vec3(0.05, 0.3, 1.0), smoothstep(0.0, 0.3, vAlong));
          gl_FragColor = vec4(c * pow(1.0 - vAlong, 1.4) * uLit, 1.0);
        }`,
    })
  );
  mesh.name = 'Nitro_Flames';
  mesh.frustumCulled = false;
  mesh.visible = false;
  let clock = 0;
  return {
    mesh,
    update(dt, drive, car) {
      const { uLit, uLong } = uniforms;
      uLit.value += ((drive.burning ? 1 : 0) - uLit.value) * Math.min(1, dt * (drive.burning ? 30 : 12));
      mesh.visible = uLit.value > 0.02;
      if (!mesh.visible) return;
      clock = (clock + dt) % 100;
      uLong.value = uLit.value * (0.8 + 0.2 * Math.sin(clock * 71) + 0.12 * Math.sin(clock * 173));
      mesh.position.copy(car.position);
      mesh.quaternion.copy(car.quaternion);
    },
  };
}
