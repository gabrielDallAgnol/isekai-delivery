import * as THREE from 'three';
import type { ValleyAsks, ValleyPart } from './part';

/** Bridges, and stand-ins for the sights. (A stub until it is written.) */
export function makeLandmarks({ land, light }: ValleyAsks): ValleyPart {
  const object = new THREE.Group();
  object.name = 'Landmarks';
  void land;
  void light;
  return { name: 'landmarks', object, update: () => false };
}
