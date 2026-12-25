import type { Opens } from '../car/panels';
import type { KindName } from './goods';
import type { Shelf } from './shop';

/**
 * Where to look on the car, and what to open to see it, for every upgrade and everything it can wear: choosing a turbo
 * turns the nose to the eye, lifts the bonnet and moves in on the engine. The eye itself never moves (the room is a
 * painting): the page's window on the picture is drawn in to that part, and the turntable brings it round.
 *
 * Places are in the car's own metres as the shop's photographs use them: nose toward -z, its left -x.
 */
export interface Focus {
  at: [number, number, number];
  /** How many metres across are wanted in view. */
  wide: number;
  /** How the turntable stands: half a turn has its nose to the eye, 0 its tail. */
  turn: number;
  opens?: Opens[];
  /** One side is up on the jack; and the front wheel is off, or turned. */
  jack?: boolean;
  wheelOff?: boolean;
  steer?: number;
}
const NOSE = Math.PI - 0.62;
const NOSE_ON = Math.PI - 0.34;
const TAIL = 0.62;
const SIDE = Math.PI / 2 + 0.42;

export const PART_FOCUS: Record<KindName, Focus> = {
  tyres: { at: [-0.8, 0.42, -1.28], wide: 1.5, turn: SIDE },
  engine: { at: [0, 0.84, -1.35], wide: 1.9, turn: NOSE_ON, opens: ['bonnet'] },
  turbo: { at: [0.2, 0.84, -1.35], wide: 1.9, turn: Math.PI - 0.16, opens: ['bonnet'] },
  brakes: { at: [-0.8, 0.42, -1.2], wide: 1.5, turn: SIDE, jack: true, wheelOff: true },
  springs: { at: [-0.8, 0.46, -1.2], wide: 1.5, turn: SIDE, jack: true, wheelOff: true },
  diff: { at: [-0.3, 0.45, 1.5], wide: 2.3, turn: TAIL, jack: true },
  steering: { at: [-0.5, 0.45, -1.4], wide: 2, turn: NOSE + 0.1, steer: 0.5 },
  shell: { at: [-0.3, 0.72, 0.05], wide: 2.5, turn: SIDE - 0.35, opens: ['left', 'right'] },
  nitro: { at: [0, 0.95, 1.75], wide: 2.2, turn: 0.3, opens: ['boot'] },
};

const WHOLE = 4.5;
const SHELF_FOCUS: Record<Shelf, Focus> = {
  kit: { at: [0, 0.6, 0], wide: WHOLE, turn: NOSE },
  top: { at: [0, 0.8, 0.2], wide: 4.2, turn: SIDE - 0.5 },
  front: { at: [0, 0.45, -1.7], wide: 2.5, turn: NOSE },
  sides: { at: [-0.8, 0.4, 0], wide: 3.6, turn: SIDE },
  rear: { at: [0, 0.5, 1.7], wide: 2.5, turn: TAIL },
  arches: { at: [-0.8, 0.5, -0.9], wide: 2.6, turn: SIDE + 0.3 },
  bonnet: { at: [0, 0.85, -1.4], wide: 2.3, turn: NOSE_ON },
  paint: { at: [0, 0.6, 0], wide: WHOLE, turn: NOSE },
  finish: { at: [0, 0.75, -0.9], wide: 2.8, turn: NOSE },
  split: { at: [0, 0.6, 0], wide: WHOLE, turn: SIDE + 0.45 },
  paint2: { at: [0, 0.6, 0], wide: WHOLE, turn: SIDE + 0.45 },
  wheel: { at: [-0.8, 0.42, -1.28], wide: 1.7, turn: SIDE },
  metal: { at: [-0.8, 0.42, -1.28], wide: 1.7, turn: SIDE },
  size: { at: [-0.8, 0.42, -1.28], wide: 1.7, turn: SIDE },
  tyre: { at: [-0.8, 0.42, -1.28], wide: 1.4, turn: SIDE },
  wing: { at: [0, 0.95, 1.7], wide: 2.5, turn: TAIL },
  roof: { at: [0, 1.2, -0.1], wide: 2.8, turn: NOSE },
  exhaust: { at: [0, 0.36, 2], wide: 1.9, turn: 0.35 },
  lamps: { at: [0, 0.72, -1.7], wide: 2.1, turn: NOSE_ON },
  neon: { at: [0, 0.45, 0], wide: WHOLE, turn: SIDE },
  pulse: { at: [0, 0.45, 0], wide: WHOLE, turn: SIDE },
  stand: { at: [0, 0.6, 0], wide: WHOLE, turn: SIDE },
};
export const shelfFocus = (shelf: Shelf): Focus => SHELF_FOCUS[shelf];
/** The whole car, with room round it for the pins' names: how it looks, what is in it (the bonnet up), and how it feels. */
export const wholeCar = (side: 'looks' | 'parts' | 'feel', narrow: boolean): Focus => ({ at: [0, 0.6, 0], wide: narrow ? 4.9 : 6.6, turn: side === 'feel' ? TAIL : SIDE + 0.42, ...(side === 'parts' ? { opens: ['bonnet'] as Opens[] } : {}) });
