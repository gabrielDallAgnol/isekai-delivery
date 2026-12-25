import * as THREE from 'three';
import { airUniforms } from '../../look/air';
import { flow } from '../landmarksKit';
import type { ValleyEye } from '../part';
import type { ValleyLand } from '../valleyLand';
import { smokes } from './templesPlaces';

/**
 * The smoke over the burners of Incense Lane and before the pagoda: soft painted puffs that rise, lean with the wind and
 * thin out. All of it is one thing to draw, two triangles a puff, and where each puff is is worked out where it is drawn: the
 * page has nothing to do for it. It is not drawn at all from further off than one would see it.
 */
const PUFFS = 6;
const SEEN = 150;

export function makeSmoke(land: ValleyLand): { mesh: THREE.Mesh; look(eye: ValleyEye): void } {
  const places = smokes(land);
  const shape = new THREE.InstancedBufferGeometry();
  const square = new THREE.PlaneGeometry(1, 1);
  shape.index = square.index;
  shape.setAttribute('position', square.getAttribute('position'));
  const from = new Float32Array(places.length * PUFFS * 4);
  const own = new Float32Array(places.length * PUFFS * 2);
  const box = new THREE.Box3();
  places.forEach(([x, z, over, size], p) => {
    const y = land.height(x, z) + over;
    box.expandByPoint(new THREE.Vector3(x, y + 3, z));
    for (let i = 0; i < PUFFS; i++) {
      from.set([x, y, z, size], (p * PUFFS + i) * 4);
      own.set([(i + ((p * 0.37) % 1)) / PUFFS, (p * 0.618 + i * 0.27) % 1], (p * PUFFS + i) * 2);
    }
  });
  shape.setAttribute('from', new THREE.InstancedBufferAttribute(from, 4));
  shape.setAttribute('own', new THREE.InstancedBufferAttribute(own, 2));
  shape.instanceCount = places.length * PUFFS;
  shape.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  shape.boundingSphere.radius += 8;
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      name: 'Smoke',
      transparent: true,
      depthWrite: false,
      uniforms: { ...airUniforms, uFlow: flow },
      vertexShader: /* glsl */ `
        attribute vec4 from;
        attribute vec2 own;
        uniform float uFlow;
        varying vec2 vAt;
        varying float vSeed;
        varying float vThin;
        void main() {
          float t = fract(own.x + uFlow / 6.0);
          float size = from.w;
          // It goes up quickly, then slower and with the wind, and turns from side to side as it does.
          vec3 p = from.xyz;
          p.y += size * 3.4 * (1.0 - (1.0 - t) * (1.0 - t));
          p.x += size * (1.5 * t * t + 0.16 * sin(uFlow * 0.9 + own.y * 20.0 + t * 5.0));
          p.z += size * (0.6 * t * t + 0.16 * cos(uFlow * 0.7 + own.y * 30.0 + t * 4.0));
          vec4 at = viewMatrix * vec4(p, 1.0);
          float turn = own.y * 6.3 + t * 1.2;
          at.xy += mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * position.xy * size * mix(0.45, 2.3, t);
          vAt = position.xy * 2.0;
          vSeed = own.y;
          // (Thin where it would fill the picture, and gone before it is no longer drawn.)
          vThin = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.35, 1.0, t)) * smoothstep(1.5, 5.0, -at.z) * (1.0 - smoothstep(${(SEEN * 0.6).toFixed(1)}, ${SEEN.toFixed(1)}, -at.z));
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        varying float vSeed;
        varying float vThin;
        uniform float uGolden;
        uniform float uNight;
        void main() {
          // Three lobes and a clear edge: painted, and not blown from a machine.
          float a = atan(vAt.x, vAt.y);
          float edge = 0.76 + 0.11 * sin(a * 3.0 + vSeed * 9.0) + 0.06 * sin(a * 5.0 + vSeed * 17.0);
          float body = 1.0 - smoothstep(edge - 0.22, edge, length(vAt));
          float alpha = body * vThin * 0.55;
          if (alpha < 0.01) discard;
          vec3 c = mix(vec3(0.80, 0.82, 0.86), vec3(0.94, 0.94, 0.93), smoothstep(-0.5, 0.3, vAt.y - vAt.x * 0.4));
          c = mix(c, c * vec3(1.04, 0.80, 0.68), uGolden);
          c *= mix(vec3(1.0), vec3(0.34, 0.44, 0.74), uNight);
          gl_FragColor = vec4(c, alpha);
        }`,
    })
  );
  mesh.name = 'Smoke';
  mesh.renderOrder = 3;
  mesh.matrixAutoUpdate = false;
  return {
    mesh,
    look(eye) {
      mesh.visible = places.some(([x, z]) => Math.hypot(eye.x - x, eye.z - z) < SEEN + 9);
    },
  };
}
