import type { Door } from './jobsList';
import type { Lot } from './housesPlan';
import type { ValleyLand } from './valleyLand';

/** How near the middle of the ring the middle of the car must be, and how wide the ring is drawn: it has to fit the narrowest street. */
export const HAND_OVER = 3.1;
export const RING = 2.5;
/** The ring's middle is this far in from the street's edge, clear of what stands at the doors; on a narrow street it is the street's own middle. */
const IN_FROM_THE_EDGE = 4.4;

/** A door as it stands in the valley. */
export interface DoorPlace {
  called: string;
  /** Where the car stops. */
  x: number;
  z: number;
  /** The foot of the door in the wall, the way out of it to the street (one long), and the height of the house's roof over it. */
  door: { x: number; y: number; z: number };
  out: { x: number; z: number };
  roof: number;
}

/** The house whose front is nearest to a place, and the spot in the street before it. */
export function doorAt(land: ValleyLand, lots: Lot[], { called, x, z }: Door): DoorPlace {
  let best = lots[0];
  let least = Infinity;
  for (const lot of lots) {
    if (lot.kind === 'wall' || lot.kind === 'free') continue;
    const far = Math.hypot((lot.x[0] + lot.x[1]) / 2 - x, (lot.z[0] + lot.z[1]) / 2 - z);
    if (far < least) (least = far), (best = lot);
  }
  const middle = (at: number[], a: number, b: number) => (at[a] + at[b]) / 2;
  const [dx, dz] = [middle(best.x, 0, 1), middle(best.z, 0, 1)];
  const [bx, bz] = [dx - middle(best.x, 3, 2), dz - middle(best.z, 3, 2)];
  const deep = Math.hypot(bx, bz) || 1;
  const out = { x: bx / deep, z: bz / deep };
  // (The street is the one a car's length before the door, and its middle so far from the wall.)
  const at = land.roadAt(dx + out.x * 4, dz + out.z * 4);
  const middleOf = at ? at.far + 4 : 6;
  const edge = middleOf - (at ? at.road.width / 2 : 4);
  const stop = Math.min(middleOf, Math.max(edge, 0) + IN_FROM_THE_EDGE);
  return {
    called,
    x: dx + out.x * stop,
    z: dz + out.z * stop,
    door: { x: dx, y: Math.max(best.level, land.height(dx + out.x, dz + out.z)), z: dz },
    out,
    roof: best.eave + (best.kind === 'gable' ? best.wide : best.deep) * 0.5 * best.pitch,
  };
}
