/**
 * The cars there are. Today there is one; the garage is written so that another is a line here and a model file, and
 * nothing else has to know. What a car's body measures is read off its model (measure.ts), so bumpers, skirts, arches,
 * wings and the glow under it are made to fit whatever stands on the turntable. Only what cannot be measured is said
 * here: which bit of the body is a wing that can come off, and where its lamps are.
 */
export type CarName = 'coupe';
export interface CarSpec {
  name: CarName;
  title: string;
  /** Said under its name in the garage. */
  says: string;
  price: number;
  /** The wing that is part of the body's own shape, in the body's metres (nose +z): what is above `y` and behind `z`. */
  wing: { y: number; z: number } | null;
  /** The boot lid to put where that wing was, if the body is open under it: its front edge, its back edge, and half its width. */
  lid: { front: number; back: number; high: number; half: number } | null;
  /** The pop-up lamps' lids on the bonnet: the middle of the left one, and its size. */
  popups: { x: number; z: number; wide: number; long: number } | null;
}
export const CARS: CarSpec[] = [
  { name: 'coupe', title: 'The coupe', says: 'Found under a sheet. Never finished.', price: 0, wing: { y: 0.93, z: -1.62 }, lid: { front: -1.57, back: -2.165, high: 0.962, half: 0.745 }, popups: { x: 0.53, z: 1.64, wide: 0.28, long: 0.18 } },
];
export const carNamed = (name: string | null | undefined): CarSpec => CARS.find((c) => c.name === name) ?? CARS[0];
