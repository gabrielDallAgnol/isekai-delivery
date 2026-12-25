import * as THREE from 'three';
import type { ValleyAsks, ValleyPart } from './part';

/** What grows. (A stub until it is written.) */
export function makeWoods({ land, light }: ValleyAsks): ValleyPart {
  const object = new THREE.Group();
  object.name = 'Woods';
  void land;
  void light;
  return { name: 'woods', object, update: () => false };
}
