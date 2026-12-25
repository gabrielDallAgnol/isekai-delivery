import * as THREE from 'three';
import type { ValleyAsks, ValleyPart } from './part';

/** The sea, the rivers, the lake and the moats. (A stub until it is written.) */
export function makeWater({ land, light }: ValleyAsks): ValleyPart {
  const object = new THREE.Group();
  object.name = 'Water';
  void land;
  void light;
  return { name: 'water', object, update: () => false };
}
