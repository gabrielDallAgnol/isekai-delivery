import type { TownPlan } from '../town/plan';
import type { Front } from '../town/walks';
import type { DoorAsk } from './goods';

/**
 * Whose door a load goes to, found in the town as it was laid out. A job says a kind of building and which of that
 * kind (or one of the square's own places); this finds the house, the place before its door where somebody stands
 * waiting, and the place in the street before that where the car stops to hand the load over.
 *
 * The town is the same town on every visit (src/town/plan.ts), so the third shop along is always the same shop.
 */
export interface Place {
  /** Where the car stops: the middle of the street before the door, and how near its middle the car's must come. */
  x: number;
  z: number;
  radius: number;
  /** Where whoever waits stands: a step out of the door, on the walkway. And the way from the door to the street, one unit long. */
  door: { x: number; z: number };
  out: { x: number; z: number };
  /** The house itself, if it is a house: for knowing how high its roof is. */
  front: Front | null;
  /** How high the house stands, metres. */
  roof: number;
}

/** How near the middle of the ring the middle of the car must be, and how wide the ring is drawn: no wider than the narrowest street's road. */
export const HAND_OVER = 3.1;
export const RING = 2.5;

export function findDoor(plan: TownPlan, ask: DoorAsk): Place | null {
  const walks = plan.walks;
  if (!walks) return null;
  if (ask.spot) {
    const spot = plan.spots?.[ask.spot];
    if (!spot) return null;
    // One of the square's own places: the car stops on the open ground of the square, on the side of it the middle
    // of the square is, and whoever waits stands between.
    const square = walks.square;
    const to = { x: (square.x0 + square.x1) / 2 - spot.x, z: (square.z0 + square.z1) / 2 - spot.z };
    const far = Math.hypot(to.x, to.z) || 1;
    const out = { x: to.x / far, z: to.z / far };
    return { x: spot.x + out.x * 6.5, z: spot.z + out.z * 6.5, radius: HAND_OVER, door: { x: spot.x + out.x * 2.4, z: spot.z + out.z * 2.4 }, out, front: null, roof: 3 };
  }
  const of = walks.fronts.filter((front) => front.print.name === ask.building && (ask.square ? front.side < 0 : true));
  const front = of[Math.min(of.length - 1, ask.nth ?? 0)];
  if (!front) return null;
  const at = front.door ?? { x: front.x, z: front.z };
  const door = { x: at.x + front.out.x * 0.95, z: at.z + front.out.z * 0.95 };
  const roof = front.print.height;
  if (front.side < 0) {
    // A house on the square: the car stops before its terrace, on the square's open ground.
    return { x: at.x + front.out.x * 7.5, z: at.z + front.out.z * 7.5, radius: HAND_OVER, door, out: front.out, front, roof };
  }
  // A house on a street: the car stops in the middle of the street, level with the door.
  const side = walks.sides[front.side];
  const stop = side.along === 'z' ? { x: side.at, z: at.z } : { x: at.x, z: side.at };
  return { ...stop, radius: HAND_OVER, door, out: front.out, front, roof };
}
