import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { addInk, toonMaterial } from '../../look/toon';

/**
 * The generated house: a shape an image-to-3D service made from the one drawing of the house, made small and painted
 * with that same drawing by tools/build_house.py (public/models/house/house.glb). It is a model like any other: its
 * roof sags, its walls have their timber standing proud, and it can be seen from any side.
 *
 * It stands on the origin, front toward +z, as the painted shell does.
 */
export interface GeneratedHouse {
  group: THREE.Group;
  height: number;
  /** The radius that holds it on the ground, for keeping the car out. */
  reach: number;
  triangles: number;
}

/** The model, or null if it has not been built. */
export async function loadGeneratedHouse(base: string): Promise<GeneratedHouse | null> {
  try {
    const url = `${base}models/house/house.glb`;
    const there = await fetch(url, { method: 'HEAD' });
    // (A missing file can come back as the page itself.)
    if (!there.ok || (there.headers.get('content-type') ?? '').includes('html')) return null;
    const gltf = await new GLTFLoader().loadAsync(url);
    const group = new THREE.Group();
    group.name = 'house_generated';
    group.add(gltf.scene);
    let triangles = 0;
    // (Gathered first: giving a mesh its ink line adds a mesh under it, and walking the model while doing that would
    // come to the line, give it a line of its own, and never end.)
    const meshes: THREE.Mesh[] = [];
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh);
    });
    for (const mesh of meshes) {
      const was = mesh.material as THREE.MeshStandardMaterial;
      if (was.map) was.map.anisotropy = 8;
      mesh.material = toonMaterial({ map: was.map, rimStrength: 0.06 });
      // It throws a shadow and takes none: its paint is a drawing, which has the shade under its eaves drawn in.
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      triangles += (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.getAttribute('position').count) / 3;
      addInk(mesh, 0.04);
    }
    const made = (gltf.parser.json as { extras?: { height?: number; reach?: number } }).extras ?? {};
    const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
    return { group, height: made.height ?? size.y, reach: made.reach ?? Math.hypot(size.x, size.z) / 2, triangles };
  } catch (error) {
    // (Said, not thrown: the lab is still worth seeing without this house. But a model that is there and will not
    // load is a fault to be told about, not a house that was never built.)
    console.warn('The generated house did not load:', error);
    return null;
  }
}
