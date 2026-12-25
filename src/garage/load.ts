import * as THREE from 'three';
import type { Looks } from '../car/looks';
import { addInk, toonMaterial } from '../look/toon';

/** The load: a crate roped to the car's roof, from when a job is taken until it is handed over. */
export class Load {
  private group = new THREE.Group();
  private rests: number;

  constructor(private looks: Looks) {
    const { body } = looks;
    const wood = toonMaterial({ color: 0xb58a55, rimStrength: 0.1 });
    const rope = toonMaterial({ color: 0xe2d3a8, rimStrength: 0 });
    const box = (w: number, h: number, d: number, x: number, y: number, m: THREE.Material, ink = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, 0);
      mesh.castShadow = true;
      if (ink) addInk(mesh, ink);
      this.group.add(mesh);
    };
    box(0.86, 0.4, 1.0, 0, 0, wood, 0.016);
    box(0.92, 0.05, 1.06, 0, 0.2, wood, 0.012);
    for (const x of [-0.27, 0.27]) box(0.05, 0.46, 1.08, x, 0.005, rope);
    box(0.94, 0.46, 0.05, 0, 0.005, rope);
    // It stands on the roof, wherever this car's roof is: found by looking straight down on it.
    body.updateWorldMatrix(true, true);
    const from = body.localToWorld(new THREE.Vector3(0, 4, Load.BACK));
    const hit = new THREE.Raycaster(from, new THREE.Vector3(0, -1, 0)).intersectObject(body, true)[0];
    this.rests = (hit ? body.worldToLocal(hit.point.clone()).y : 1.2) + 0.2;
    this.group.position.set(0, this.rests, Load.BACK);
    this.group.visible = false;
    body.add(this.group);
  }
  /** How far back on the roof it sits, clear of whatever is on the roof's front edge. */
  private static BACK = -0.33;
  /** Lift it on to whatever the roof wears: a rack holds it a little higher. */
  on(roof: string): void {
    this.group.position.y = this.rests + (roof === 'rack' ? 0.075 : 0);
  }
  get shown(): boolean {
    return this.group.visible;
  }
  show(on: boolean): void {
    this.group.visible = on;
    this.looks.carry(on);
    this.slip(0);
  }
  /** How far it has worked loose on its ropes, 0 to 1. */
  slip(by: number): void {
    this.group.rotation.set(0, by * 0.5, by * 0.22);
  }
}
