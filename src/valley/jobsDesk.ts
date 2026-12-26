/**
 * What the deliveries (jobs.ts) and the map (valleyMap.ts) have to know of each other, and nothing more. Each of them
 * can cover the page, so only one is open at a time: whichever is opened shuts the other. And each may have the valley
 * stand still behind it.
 *
 * It is one object for the page, since there is one page: neither has to be given the other.
 */
export const desk = {
  /** The garage has the page: no key means anything here. */
  away: false,
  /** The large map is open. */
  map: false,
  /** The list of jobs is open: nothing moves behind it, so that the car keeps its speed and the clock its time. */
  waits: false,
  /** Shut whatever card is open. */
  shutCards(): void {},
  /** What would have to be left behind if the map took the car somewhere: 'the load', 'the job' if that has none, or nothing. */
  inHand: (): string => '',
  /** The map is about to take the car there: what is in hand stays where it is. */
  carriedOff(_to: { x: number; z: number }): void {},
};
