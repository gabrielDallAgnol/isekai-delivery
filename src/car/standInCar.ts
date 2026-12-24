import * as THREE from 'three';
import { loadModel } from '../look/model';
import { addInk, toonMaterial } from '../look/toon';

/**
 * The stand-in car: a public-domain low-poly coupe (docs/credits.md), repainted flat in the cel look so it can stand
 * beside drawn things until the game's own car exists. It is here for scale and for the look test, and is NOT the
 * car of the game: that one is an original design (docs/concept.md).
 *
 * The model's nose points to +z and its left is +x. Its parts are told apart by the name of the part they hang under
 * and the name of their paint, which is how its maker's catalogue describes them.
 */
export interface StandInCar {
  /** Place and turn this. Its nose points to -z when it is not turned. */
  group: THREE.Group;
  /** The front wheels' angle (radians, positive to the left) and how far every wheel has rolled on (radians). */
  setWheels(steer: number, rolledBy: number): void;
  /** Lean the body: sideways and forward, in g. */
  setLean(side: number, fore: number): void;
  length: number;
  /** How far a wheel turns for a metre of road, radians. */
  rollPerMetre: number;
}

/** The red of the car's own model sheet (art/reference/car/sheet.jpg), so the stand-in at least wears its colour. */
const PAINT = 0xc94539;
const WHEEL_RADIUS = 0.3;

export async function loadStandInCar(base: string): Promise<StandInCar> {
  const root = (await loadModel(`${base}models/car/standin_coupe.glb`)).scene;
  const paint = toonMaterial({ bare: true, color: PAINT, glint: 0.55, rimStrength: 0.25 });
  const glass = toonMaterial({ bare: true, color: 0x1b2530, glint: 0.4, rimStrength: 0.3, rimColor: 0xbcd4e6 });
  const dark = toonMaterial({ bare: true, color: 0x17171b, rimStrength: 0.05 });
  const metal = toonMaterial({ bare: true, color: 0xb4bac4, rimStrength: 0.3 });
  const tyre = toonMaterial({ bare: true, color: 0x1b1a1d, rimStrength: 0.08 });
  // The lamps float a hair off a curved skin: drawn a little nearer, or the skin shows through them in patches.
  const lamp = (color: number) => new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -40, polygonOffsetUnits: -40 });
  const head = lamp(0xfff0c2);
  const tail = lamp(0xb3261c);

  const under = (obj: THREE.Object3D): string => {
    let top = obj;
    while (top.parent && top.parent !== root) top = top.parent;
    return top.name;
  };
  const wheelShapes = new Set<THREE.BufferGeometry>();
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh);
  });
  for (const mesh of meshes) {
    const part = under(mesh);
    const was = (mesh.material as THREE.Material).name;
    mesh.castShadow = true;
    if (part === 'Shadow' || part === 'Interior') mesh.visible = false;
    else if (part === 'Headlights') mesh.material = head;
    else if (part === 'Taillights') mesh.material = tail;
    else if (part.startsWith('Wheel_')) {
      // One shape holds tyre and rim, told apart only by where each lies on the wheel's picture: the rim is its left half.
      if (!wheelShapes.has(mesh.geometry)) {
        wheelShapes.add(mesh.geometry);
        splitWheel(mesh.geometry);
      }
      mesh.material = [tyre, metal];
    } else if (was === 'Body' || was === 'Paint') {
      mesh.material = paint;
      addInk(mesh, 0.022);
    } else if (was === 'Glass') mesh.material = glass;
    else if (was === 'Chrome') mesh.material = metal;
    // The rally car's mud flaps and its two lamps on the bumper are left off.
    else if (part === 'Body' && (was === 'Secondary' || was === 'Lamp' || was === 'Black')) mesh.visible = false;
    else mesh.material = dark;
    if (!mesh.visible) mesh.castShadow = false;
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
  root.rotation.y = Math.PI;
  const group = new THREE.Group();
  group.name = 'car';
  group.add(root);
  // (Only what is shown: the model has a hidden plane for a painted shadow that is longer than the car.)
  const box = new THREE.Box3();
  group.updateMatrixWorld(true);
  body.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.visible) box.expandByObject(obj);
  });
  const size = box.getSize(new THREE.Vector3());
  let rolled = 0;
  return {
    group,
    length: size.z,
    rollPerMetre: 1 / WHEEL_RADIUS,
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

/** Give a wheel's shape two parts to paint: the tyre (0) and the rim (1). */
function splitWheel(geo: THREE.BufferGeometry): void {
  const uv = geo.getAttribute('uv');
  const count = geo.index ? geo.index.count : geo.getAttribute('position').count;
  const at = (i: number) => (geo.index ? geo.index.getX(i) : i);
  const tyre: number[] = [];
  const rim: number[] = [];
  for (let i = 0; i < count; i += 3) {
    const tri = [at(i), at(i + 1), at(i + 2)];
    const u = uv ? (uv.getX(tri[0]) + uv.getX(tri[1]) + uv.getX(tri[2])) / 3 : 1;
    (u < 0.5 ? rim : tyre).push(...tri);
  }
  geo.setIndex([...tyre, ...rim]);
  geo.clearGroups();
  geo.addGroup(0, tyre.length, 0);
  geo.addGroup(tyre.length, rim.length, 1);
}
