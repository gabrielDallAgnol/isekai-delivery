import type { Tune } from './labDrive';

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
  /**
   * How it drives before any part is on it, against the coupe: each number multiplies one of the drive's own
   * (labDrive.ts, Tune), and what is left out is 1. The coupe has none, being what the drive's numbers were set for.
   * The test bench measures it (docs/bench.md).
   */
  tune?: Partial<Tune>;
  /** The wing that is part of the body's own shape, in the body's metres (nose +z): what is above `y` and behind `z`. */
  wing: { y: number; z: number } | null;
  /** The boot lid to put where that wing was, if the body is open under it: its front edge, its back edge, and half its width. */
  lid: { front: number; back: number; high: number; half: number } | null;
  /** The pop-up lamps' lids on the bonnet: the middle of the left one, and its size. */
  popups: { x: number; z: number; wide: number; long: number } | null;
  /** Where the shell is cut so that it opens (panels.ts), or null for a car that stays shut. */
  cuts: CutSpec | null;
}
/**
 * The lines a body is cut along, in its own metres (nose +z, left +x). Each outline has no hollows in it, and what is
 * cut is what lies behind it. Those seen from the side are given as (z, y) and serve for both sides; those seen from
 * above as (x, z). The doors and windows follow the lines that are drawn on the car.
 */
export interface CutSpec {
  door: Array<[number, number]>;
  window: Array<[number, number]>;
  /** The mirror goes with its door: its outline from the side, and how far out it begins. */
  mirror: { side: Array<[number, number]>; from: number };
  bonnet: Array<[number, number]>;
  boot: { plan: Array<[number, number]>; above: number };
  /** What comes off with the roof, from the side: everything behind the windscreen and above the belt. */
  roof: Array<[number, number]>;
  /** With the roof off: where the folded cover begins and ends, how high the body is at each, and the top of the windscreen. */
  cover: [number, number];
  belt: [number, number];
  header: { z: number; half: number };
  hinge: { door: number };
  /** Where the axles are, front and rear. */
  wheels: [number, number];
}
export const CARS: CarSpec[] = [
  { name: 'coupe', title: 'The coupe', says: 'Found under a sheet. Never finished.', price: 0, wing: { y: 0.93, z: -1.62 }, lid: { front: -1.57, back: -2.165, high: 0.962, half: 0.745 }, popups: { x: 0.53, z: 1.64, wide: 0.28, long: 0.18 },
    cuts: {
      door: [[0.65, 0.88], [0.673, 0.74], [0.673, 0.6], [0.655, 0.45], [0.625, 0.355], [0.575, 0.315], [-0.47, 0.315], [-0.53, 0.36], [-0.59, 0.47], [-0.645, 0.64], [-0.66, 0.8], [-0.655, 0.93], [0.4, 0.93]],
      window: [[0.4, 0.93], [0.31, 1.06], [0.16, 1.2], [0.04, 1.27], [-0.14, 1.312], [-0.4, 1.315], [-0.66, 1.29], [-0.655, 0.93]],
      mirror: { side: [[0.64, 0.86], [0.64, 1.13], [0.22, 1.13], [0.22, 0.86]], from: 0.835 },
      bonnet: [[-0.65, 0.86], [0.65, 0.86], [0.655, 1.45], [0.6, 1.8], [0.5, 1.97], [-0.5, 1.97], [-0.6, 1.8], [-0.655, 1.45]],
      boot: { plan: [[-0.7, -1.6], [0.7, -1.6], [0.68, -2.3], [-0.68, -2.3]], above: 0.9 },
      roof: [[0.4, 0.93], [0.07, 1.36], [0.05, 1.5], [-1.0, 1.55], [-1.7, 1.2], [-1.6, 1.0], [-0.66, 0.93]],
      cover: [-0.74, -1.66],
      belt: [0.945, 1.02],
      header: { z: 0.06, half: 0.6 },
      hinge: { door: 0.64 },
      wheels: [1.277, -1.277],
    },
  },
];
export const carNamed = (name: string | null | undefined): CarSpec => CARS.find((c) => c.name === name) ?? CARS[0];
