import type { MakeItems } from './dressing';
import { StreetGround } from './dressStreetGround';
import { layBanks, layCastleSquare, layMarket, layPostTown, layRiverRoad, layRowStreets } from './dressStreetPlaces';

/**
 * What stands between the houses, from the post town over the five arches to the castle's moat: dressing.ts says how it
 * is built, dressStreetPlaces.ts where each thing stands and why there, dressStreetThings.ts and dressStreetSquares.ts
 * how it is made.
 */
export const streetItems: MakeItems = (asks) => {
  const ground = new StreetGround(asks);
  layPostTown(ground);
  layBanks(ground);
  layRiverRoad(ground);
  layMarket(ground);
  layCastleSquare(ground);
  layRowStreets(ground);
  return ground.items;
};
