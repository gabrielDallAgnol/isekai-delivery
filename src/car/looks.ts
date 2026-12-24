import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { addInk, toonMaterial } from '../look/toon';
import type { Car } from './car';

/**
 * What the car wears: its paint, its wheels and how high it sits. None of it is read by the drive.
 *
 * Paint. The car's colours are the owner's drawing, wrapped round the body, and the drawing is one red in a few tones.
 * So a new colour is not laid over it: wherever the drawing is that red, the red is taken out, how light or dark the
 * painter made it there is kept, and the new colour is put in. Ink lines, glass, lamps and shadows stay the painter's.
 * The four tail lamps are the same red as the body, so they are left alone by where they are.
 *
 * Wheels. The tyre is a solid; the rim is a drawing seen square on (one cell of the sheet of wheels). The gaps between
 * its spokes are found by their darkness and cut out, and behind them lies a brake disc in a dark hollow: so the
 * wheel has real depth when the car is turned, from one flat drawing.
 */
export interface Looks {
  /** `null` leaves the drawing's own red. */
  paint(hex: number | null): void;
  /** A rim's drawing, or null for the wheels the car came with; and what its metal is painted. */
  wheels(rim: HTMLCanvasElement | null, metal: THREE.Color): void;
  /** How far the body sits above where it was drawn, metres. */
  height(by: number): void;
  /** Where a wheel's middle is, in the world. */
  hub(front: boolean, left: boolean, into: THREE.Vector3): THREE.Vector3;
  body: THREE.Object3D;
}

const RED = new THREE.Color(0xc94539);
/** How light the red is, reckoned as the shader reckons it. */
const LIGHT = RED.r * 0.5 + RED.g * 0.35 + RED.b * 0.15;
/** The tail lamps on the body, in its own metres: two round ones each side seen from behind, and the lamp's edge seen from the side. */
const KEEP_LAMPS = /* glsl */ `
  float lampFar = min(distance(vec2(abs(vBodyAt.x), vBodyAt.y), vec2(0.458, 0.766)), distance(vec2(abs(vBodyAt.x), vBodyAt.y), vec2(0.673, 0.766)));
  float lampKeep = vBodyAt.z < -1.6 ? 1.0 - smoothstep(0.080, 0.088, lampFar) : 0.0;
  if (abs(vBodyAt.x) > 0.55) lampKeep = max(lampKeep, 1.0 - smoothstep(0.92, 1.0, length((vBodyAt.zy - vec2(-2.055, 0.815)) / vec2(0.105, 0.105))));
`;

export function dress(car: Car): Looks {
  const body = car.group.getObjectByName('body') ?? car.group;
  const root = body.parent ?? car.group;
  const wheels = root.children.filter((c) => c.name.startsWith('Wheel_'));
  const uniforms = { uPaint: { value: new THREE.Color(1, 1, 1) }, uPainted: { value: 0 } };
  const plain: THREE.MeshToonMaterial[] = [];
  body.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const material = mesh.material as THREE.MeshToonMaterial;
    if (!mesh.isMesh || mesh.userData.ink || !material?.isMeshToonMaterial) return;
    // (The free stand-in car is one flat red.)
    if (!material.map) {
      if (material.color.getHex() === 0xc94539) plain.push(material);
      return;
    }
    const inner = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      inner.call(material, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPaint;\nuniform float uPainted;').replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if (uPainted > 0.0) {
          vec3 was = diffuseColor.rgb;
          // How much of this is the car's red: it is far redder than it is green, which ink, glass and lamps' glass are not.
          float red = smoothstep(0.30, 0.52, (was.r - max(was.g, was.b)) / max(was.r, 0.02)) * smoothstep(0.02, 0.10, was.r);
          float shade = (was.r * 0.5 + was.g * 0.35 + was.b * 0.15) / ${LIGHT.toFixed(4)};
          ${KEEP_LAMPS}
          // (A very dark paint would lose the painter's lighter tones altogether: they are given back as a sheen.)
          vec3 now = uPaint * min(shade, 1.0) + (uPaint * 0.55 + 0.10) * max(shade - 1.0, 0.0);
          diffuseColor.rgb = mix(was, now, red * (1.0 - lampKeep));
        }`
      );
    };
    material.customProgramCacheKey = () => `paint:${key}`;
    material.needsUpdate = true;
  });

  // ---- Wheels made here: built once, worn only when a rim is chosen.
  const RADIUS = 0.366;
  const HALF = 0.108;
  const RIM = 0.268;
  const rubber = toonMaterial({ color: 0x232126, rimStrength: 0.1 });
  const hollow = toonMaterial({ color: 0x1a191d, rimStrength: 0, side: THREE.DoubleSide });
  const iron = toonMaterial({ color: 0x777c82, rimStrength: 0.1 });
  const caliper = toonMaterial({ color: 0xc9a13a, rimStrength: 0.1 });
  const barrel = toonMaterial({ color: 0xbfc4c9, rimStrength: 0.2, side: THREE.DoubleSide });
  const face = toonMaterial({ alphaTest: 0.5, rimStrength: 0 });
  const profile = [[RIM, -HALF * 0.86], [RIM + 0.03, -HALF], [RADIUS - 0.035, -HALF], [RADIUS - 0.008, -HALF * 0.82], [RADIUS, -HALF * 0.5], [RADIUS, HALF * 0.5], [RADIUS - 0.008, HALF * 0.82], [RADIUS - 0.035, HALF], [RIM + 0.03, HALF], [RIM, HALF * 0.86]].map(([r, y]) => new THREE.Vector2(r, y));
  const tyreShape = new THREE.LatheGeometry(profile, 40).rotateZ(-Math.PI / 2);
  const barrelShape = new THREE.CylinderGeometry(RIM + 0.004, RIM - 0.03, HALF * 1.5, 40, 1, true).rotateZ(-Math.PI / 2);
  const faceShape = new THREE.CircleGeometry(RIM + 0.004, 40).rotateY(Math.PI / 2);
  const made = wheels.map((wheel) => {
    const group = new THREE.Group();
    group.name = 'made';
    // (The model's left is +x: a left wheel's outer face looks along +x, a right one's is turned half round.)
    if (wheel.name.endsWith('R')) group.rotation.y = Math.PI;
    const add = (shape: THREE.BufferGeometry, material: THREE.Material, x = 0): THREE.Mesh => {
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.x = x;
      mesh.castShadow = true;
      group.add(mesh);
      return mesh;
    };
    addInk(add(tyreShape, rubber), 0.012);
    add(barrelShape, barrel, 0.012);
    add(new THREE.CircleGeometry(RIM, 32).rotateY(Math.PI / 2), hollow, -0.02);
    add(new THREE.CylinderGeometry(0.17, 0.17, 0.016, 32).rotateZ(Math.PI / 2), iron, 0.0);
    add(faceShape, face, HALF * 0.72);
    group.visible = false;
    wheel.add(group);
    return group;
  });
  // The brake's caliper does not turn with the wheel, but it does steer with it; it hangs beside the wheel in the car.
  const calipers = wheels.map((wheel) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.075), caliper);
    const out = wheel.name.endsWith('R') ? -1 : 1;
    mesh.position.copy(wheel.position).add(new THREE.Vector3(out * 0.022, 0.03, wheel.name.includes('_F') ? -0.135 : 0.135));
    mesh.visible = false;
    root.add(mesh);
    return mesh;
  });
  const own = wheels.map((wheel) => wheel.children.filter((c) => c.name !== 'made'));

  return {
    body,
    paint(hex) {
      uniforms.uPainted.value = hex === null ? 0 : 1;
      if (hex !== null) uniforms.uPaint.value.set(hex);
      for (const material of plain) material.color.set(hex ?? 0xc94539);
    },
    wheels(rim, metal) {
      if (rim) {
        face.map?.dispose();
        face.map = pictureTexture(cutGaps(rim));
        face.color.copy(metal);
        barrel.color.set(0xbfc4c9).multiply(metal);
        face.needsUpdate = true;
      }
      wheels.forEach((wheel, i) => {
        // (A wheel that is itself the drawn mesh keeps its place and is only not drawn; its children still are.)
        if ((wheel as THREE.Mesh).isMesh) wheel.layers.set(rim ? 31 : 0);
        for (const part of own[i]) part.visible = !rim;
        made[i].visible = calipers[i].visible = !!rim;
      });
    },
    height(by) {
      body.position.y = by;
    },
    hub(front, left, into) {
      const wheel = wheels.find((w) => w.name === `Wheel_${front ? 'F' : 'R'}${left ? 'L' : 'R'}`) ?? wheels[0];
      return wheel.getWorldPosition(into);
    },
  };
}

/**
 * A rim's drawing with the gaps between its spokes made clear. A gap is dark and wider than any ink line: so the dark
 * is shrunk until lines are gone, and what is left is grown back to its edge (one ink line short of it).
 */
export function cutGaps(rim: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  const n = (out.width = out.height = rim.width);
  const g = out.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(rim, 0, 0);
  const image = g.getImageData(0, 0, n, n);
  const { data } = image;
  let dark: Uint8Array = new Uint8Array(n * n);
  for (let p = 0; p < n * n; p++) dark[p] = data[p * 4 + 3] > 128 && data[p * 4] * 0.3 + data[p * 4 + 1] * 0.6 + data[p * 4 + 2] * 0.1 < 52 ? 1 : 0;
  const pass = (from: Uint8Array, keepIf: 'all' | 'any'): Uint8Array => {
    const to = new Uint8Array(n * n);
    for (let y = 1; y < n - 1; y++) {
      for (let x = 1; x < n - 1; x++) {
        const p = y * n + x;
        const sum = from[p] + from[p - 1] + from[p + 1] + from[p - n] + from[p + n];
        to[p] = keepIf === 'all' ? (sum === 5 ? 1 : 0) : sum ? 1 : 0;
      }
    }
    return to;
  };
  const line = Math.max(2, Math.round(n / 128));
  for (let i = 0; i < line; i++) dark = pass(dark, 'all');
  for (let i = 0; i < line - 1; i++) dark = pass(dark, 'any');
  for (let p = 0; p < n * n; p++) if (dark[p]) data[p * 4 + 3] = 0;
  g.putImageData(image, 0, 0);
  return out;
}
