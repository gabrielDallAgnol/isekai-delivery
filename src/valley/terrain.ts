import * as THREE from 'three';
import type { ValleyAsks, ValleyPart } from './part';

/** The ground. (A stub until it is written.) */
export function makeTerrain({ land, light }: ValleyAsks): ValleyPart {
  const object = new THREE.Group();
  object.name = 'Terrain';
  // (One coarse sheet, so that the other parts have something to stand on.)
  const n = 226;
  const geo = new THREE.PlaneGeometry(4500, 4500, n - 1, n - 1).rotateX(-Math.PI / 2).translate(-550, 0, -250);
  const at = geo.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setY(i, land.height(at.getX(i), at.getZ(i)));
  geo.computeVertexNormals();
  object.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x7f955a })));
  void land;
  void light;
  return { name: 'terrain', object, update: () => false };
}
