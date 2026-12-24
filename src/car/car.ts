import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { addInk, toonMaterial } from '../look/toon';
import { loadStandInCar, type StandInCar } from './standInCar';

/**
 * The car the labs drive. It is the car built from the owner's drawings (public/models/car/car.glb, made by
 * tools/build_car.py: docs/car.md) when that file is there, and the stand-in when it is not, or when the address
 * says `&car=standin`.
 *
 * The drawn car's body keeps its paint: the drawings are its colours, lines and glass. Its wheels are real, and turn.
 */
export type Car = StandInCar & { drawn: boolean };

const WHEEL_RADIUS_FALLBACK = 0.36;

export async function loadCar(base: string, standIn = false): Promise<Car> {
  if (!standIn) {
    try {
      const url = `${base}models/car/car.glb`;
      const there = await fetch(url, { method: 'HEAD' });
      // (A missing file can come back as the page itself.)
      if (there.ok && !(there.headers.get('content-type') ?? '').includes('html')) return await loadDrawnCar(url);
    } catch {
      // (Not there, or not a model: the stand-in.)
    }
  }
  return { ...(await loadStandInCar(base)), drawn: false };
}

async function loadDrawnCar(url: string): Promise<Car> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  const dark = toonMaterial({ color: 0x1b1a1d, rimStrength: 0.08 });
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh);
  });
  for (const mesh of meshes) {
    const was = mesh.material as THREE.MeshStandardMaterial;
    mesh.castShadow = true;
    if (was.name === 'Body') {
      if (was.map) was.map.anisotropy = 8;
      mesh.material = toonMaterial({ map: was.map, glint: 0.35, rimStrength: 0.2 });
      addInk(mesh, 0.024);
    } else if (was.name === 'Rim') mesh.material = toonMaterial({ map: was.map, rimStrength: 0.1 });
    else mesh.material = dark;
  }
  // The body leans on its springs; the wheels stay on the road.
  const body = new THREE.Group();
  body.name = 'body';
  const wheels: THREE.Object3D[] = [];
  for (const child of [...root.children]) {
    if (child.name.startsWith('Wheel_')) {
      child.rotation.order = 'YXZ';
      wheels.push(child);
    } else body.add(child);
  }
  root.add(body);
  root.rotation.y = Math.PI; // the model's nose is +z; the car's, when not turned, is -z
  const group = new THREE.Group();
  group.name = 'car';
  group.add(root);
  const made = (gltf.parser.json as { extras?: { length?: number; wheel_radius?: number } }).extras ?? {};
  const radius = made.wheel_radius ?? WHEEL_RADIUS_FALLBACK;
  let rolled = 0;
  return {
    group,
    drawn: true,
    length: made.length ?? 4.4,
    rollPerMetre: 1 / radius,
    setWheels(steer, rolledBy) {
      rolled = (rolled + rolledBy) % (Math.PI * 2);
      for (const wheel of wheels) wheel.rotation.set(rolled, wheel.name.startsWith('Wheel_F') ? steer : 0, 0);
    },
    setLean(side, fore) {
      body.rotation.z = THREE.MathUtils.clamp(side * 0.07, -0.07, 0.07);
      body.rotation.x = THREE.MathUtils.clamp(-fore * 0.035, -0.03, 0.03);
    },
  };
}
