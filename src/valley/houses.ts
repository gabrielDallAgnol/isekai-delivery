import * as THREE from 'three';
import type { ValleyAsks, ValleyPart } from './part';

/** The houses of the city, the towns and the cove. (A stub until it is written.) */
export function makeHouses({ land, light }: ValleyAsks): ValleyPart {
  const object = new THREE.Group();
  object.name = 'Houses';
  void land;
  void light;
  return { name: 'houses', object, update: () => false };
}
