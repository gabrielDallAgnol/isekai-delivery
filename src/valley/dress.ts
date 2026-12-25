import * as THREE from 'three';
import { TownBuilder } from '../town/builder';
import type { Circle } from '../town/props';
import type { DressItem, DressPart } from './dressing';
import { houseItems } from './dressHouses';
import { streetItems } from './dressStreet';
import { lotsOf } from './housesPlan';
import type { ValleyAsks } from './part';
import { valleyKit } from './wallKit';

/** (A stand-in, to see the items by: it builds what is within 90 m whenever the car is put somewhere, and nothing while it drives. See dressing.ts for what comes here.) */
const REACH = 90;

export async function makeDress({ land, base, light, obstacles }: ValleyAsks): Promise<DressPart> {
  const kit = await valleyKit(base);
  const lots = lotsOf(land);
  const items: DressItem[] = [houseItems, streetItems].flatMap((make) => make({ land, lots, light }));
  const object = new THREE.Group();
  object.name = 'Dress';
  const at = { x: Infinity, z: 0 };
  let triangles = 0;
  let built = 0;
  return {
    name: 'dress',
    object,
    update(eye, _dt, spare) {
      if (spare !== Infinity || Math.hypot(eye.x - at.x, eye.z - at.z) < 10) return false;
      Object.assign(at, { x: eye.x, z: eye.z });
      object.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      object.clear();
      const b = new TownBuilder(kit.walls, kit.straw, light);
      const solid: Circle[] = [];
      built = 0;
      for (const item of items) if (Math.hypot(item.x - eye.x, item.z - eye.z) < REACH) item.build(b, solid), built++;
      object.add(b.finish());
      for (const ring of solid) obstacles.post(ring);
      triangles = 0;
      object.traverse((o) => {
        const g = (o as THREE.Mesh).geometry;
        if (g) triangles += (g.index?.count ?? g.getAttribute('position').count) / 3;
      });
      return false;
    },
    counts: () => ({ items: items.length, built, triangles }),
    meet() {},
    after() {},
    onBroke: [],
  };
}
