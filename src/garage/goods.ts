import { STOCK, type Tune } from '../car/labDrive';
import type { SpotName, Spot } from './place';

/**
 * What the garage deals in: the jobs, the parts, the looks and the decorations, each a row in a table. Everything a
 * number can balance is in this one file. Money is in yen.
 *
 * Two rules from the owner are kept here. A performance part is a trade and never only better: each says what it gives
 * and what it takes. And looks touch nothing the drive reads, so there can be as many as anyone cares to draw.
 */

// ---- Jobs ------------------------------------------------------------------------------------------------------------
export type JobName = 'steep' | 'night' | 'ford';
export interface Job {
  name: JobName;
  title: string;
  /** What is on the roof, in a word or two, and who waits for it. */
  load: string;
  to: string;
  /** What the road asks: the one word on its tag, and a sentence. */
  tag: string;
  asks: string;
  /** Paid in full for a whole load; each clean slide on the way adds `slide`, up to MOST_SLIDES of them. */
  pays: number;
  slide: number;
  /** How easily the load is hurt: 1 is ordinary. */
  tender: number;
  hour: 'day' | 'dusk' | 'night';
  /** The stream is over the road. */
  water: boolean;
  /** What the receiver gives the first time a load comes mostly whole. */
  keepsake: DecorName;
}
export const MOST_SLIDES = 4;
/** The load must be at least this whole for the keepsake to be given. */
export const KEEPSAKE_WHOLE = 0.6;
export const JOBS: Job[] = [
  { name: 'steep', title: 'Roof tiles for the gatehouse', load: 'Forty clay tiles', to: 'the carpenter at the town gate', tag: 'STEEP', asks: 'Downhill from the red gate to the last bend. The load wants to arrive before you do.', pays: 14000, slide: 1000, tender: 1, hour: 'day', water: false, keepsake: 'sandals' },
  { name: 'night', title: 'Lamp oil before the lamps go out', load: 'Six jars of oil', to: 'the watchman at the town gate', tag: 'NIGHT', asks: 'No light on the pass but yours, and it shows you one bend at a time.', pays: 16000, slide: 1200, tender: 1.15, hour: 'night', water: false, keepsake: 'lantern' },
  { name: 'ford', title: 'Tofu for the tea house', load: 'A tub of tofu, in water', to: 'the girl from the tea house, at the town gate', tag: 'FORD', asks: 'Rain has put the stream over the road above the gate. Hit it fast and the tub goes over.', pays: 18000, slide: 1000, tender: 1.35, hour: 'dusk', water: true, keepsake: 'bowl' },
];

// ---- Performance parts -----------------------------------------------------------------------------------------------
export type SlotName = 'tyres' | 'diff' | 'springs' | 'turbo';
export type PartName = 'grip' | 'slide' | 'locked' | 'soft' | 'stiff' | 'turbo';
export interface Part {
  name: PartName;
  slot: SlotName;
  title: string;
  gives: string;
  takes: string;
  price: number;
  /** What it changes in the drive's own numbers (src/car/labDrive.ts, Tune). */
  tune: Partial<Tune>;
  /** How much of a knock reaches the load, and how far the body leans: 1 is as it was. */
  cargo?: number;
  roll?: number;
  /** A turbo: the engine's push before it wakes and once it has, and the seconds it takes to wake. */
  boost?: { idle: number; full: number; lag: number };
}
export const SLOTS: Record<SlotName, { says: string; stock: string; where: 'wheel' | 'tail' | 'nose'; bolts: number }> = {
  tyres: { says: 'Tyres', stock: 'The old road tyres', where: 'wheel', bolts: 5 },
  diff: { says: 'Differential', stock: 'The open differential', where: 'tail', bolts: 4 },
  springs: { says: 'Springs', stock: 'The old springs', where: 'wheel', bolts: 3 },
  turbo: { says: 'Turbo', stock: 'No turbo', where: 'nose', bolts: 4 },
};
/** In the order they stand on the rack: three on the lower shelf, three on the upper. */
export const PARTS: Part[] = [
  { name: 'grip', slot: 'tyres', title: 'Soft tyres', gives: 'Hold the road and get you out of a bend.', takes: 'Hard to set sliding, and the slide is short.', price: 8000, tune: { front: 1.06, rear: 1.2 } },
  { name: 'slide', slot: 'tyres', title: 'Hard tyres', gives: 'Let go early. The tail comes round when you ask.', takes: 'Less grip everywhere: longer to stop, wider in a bend.', price: 8000, tune: { front: 0.94, rear: 0.8 } },
  { name: 'locked', slot: 'diff', title: 'Locked differential', gives: 'Both rear wheels push together: a slide stays deep and steady.', takes: 'Turns in late. The nose runs wide until the tail is out.', price: 14000, tune: { hold: 1.3, turnIn: 0.75, rear: 0.95 } },
  { name: 'soft', slot: 'springs', title: 'Long soft springs', gives: 'Knocks hardly reach the load.', takes: 'The body rolls, and the weight is slow to come across.', price: 9000, tune: { settles: 0.45 }, cargo: 0.5, roll: 1.9 },
  { name: 'stiff', slot: 'springs', title: 'Short stiff springs', gives: 'Flat and quick: the car answers at once.', takes: 'Every knock goes straight into the load.', price: 9000, tune: { settles: 2 }, cargo: 1.5, roll: 0.5 },
  { name: 'turbo', slot: 'turbo', title: 'Turbo', gives: 'A shove in the back once it wakes.', takes: 'Nothing for the first second, and less than nothing before that.', price: 22000, tune: {}, boost: { idle: 0.78, full: 1.7, lag: 1.1 } },
];
export const partNamed = (name: string | null | undefined): Part | undefined => PARTS.find((p) => p.name === name);

/** Everything the fitted parts come to. */
export interface Fitted {
  tune: Tune;
  cargo: number;
  roll: number;
  boost: Part['boost'] | null;
}
export function fittedFrom(fitted: Partial<Record<SlotName, PartName>>): Fitted {
  const out: Fitted = { tune: { ...STOCK }, cargo: 1, roll: 1, boost: null };
  for (const name of Object.values(fitted)) {
    const part = partNamed(name);
    if (!part) continue;
    for (const [key, by] of Object.entries(part.tune) as Array<[keyof Tune, number]>) out.tune[key] *= by;
    out.cargo *= part.cargo ?? 1;
    out.roll *= part.roll ?? 1;
    out.boost = part.boost ?? out.boost;
  }
  return out;
}

// ---- Looks -----------------------------------------------------------------------------------------------------------
export interface Colour {
  name: string;
  title: string;
  hex: number;
}
/** The first is the colour the car is drawn in: with it the drawing is left exactly as it is. */
export const PAINTS: Colour[] = [
  { name: 'persimmon', title: 'Persimmon red', hex: 0xc94539 },
  { name: 'rice', title: 'Rice white', hex: 0xe9e4d6 },
  { name: 'ink', title: 'Wet ink', hex: 0x2b2c33 },
  { name: 'moon', title: 'Moon silver', hex: 0x9fa9b0 },
  { name: 'indigo', title: 'Indigo', hex: 0x2f4f93 },
  { name: 'river', title: 'River blue', hex: 0x4f9bbf },
  { name: 'pine', title: 'Pine green', hex: 0x2f6a4c },
  { name: 'tea', title: 'New tea', hex: 0x9db646 },
  { name: 'mustard', title: 'Mustard flower', hex: 0xe3b02f },
  { name: 'ember', title: 'Ember orange', hex: 0xe0752c },
  { name: 'plum', title: 'Plum', hex: 0x6a3a72 },
  { name: 'blossom', title: 'Blossom', hex: 0xe59ab0 },
];
export const PAINT_PRICE = 1500;

/** What a wheel's metal is painted: laid over the drawn silver, so one drawing is six wheels. */
export const METALS: Colour[] = [
  { name: 'silver', title: 'Silver', hex: 0xffffff },
  { name: 'white', title: 'White', hex: 0xffffff },
  { name: 'gold', title: 'Gold', hex: 0xe8b548 },
  { name: 'bronze', title: 'Bronze', hex: 0xa9764c },
  { name: 'gun', title: 'Gunmetal', hex: 0x6a707b },
  { name: 'red', title: 'Red', hex: 0xd9503c },
];
/** In the order they are drawn on the sheet of wheels, after the one the car came with. */
export type WheelName = 'own' | 'five' | 'mesh' | 'six' | 'steel' | 'dish' | 'split';
export const WHEELS: Array<{ name: WheelName; title: string; price: number }> = [
  { name: 'own', title: 'As it came', price: 0 },
  { name: 'five', title: 'Five blades', price: 4000 },
  { name: 'mesh', title: 'Woven', price: 4500 },
  { name: 'six', title: 'Six-spoke', price: 4000 },
  { name: 'steel', title: 'Plain steel', price: 1200 },
  { name: 'dish', title: 'Covered disc', price: 4500 },
  { name: 'split', title: 'Split eight', price: 5000 },
];
/** How far the body sits below (or above) where it was drawn, metres. Free: it is a spanner and ten minutes. */
export const HEIGHTS = [
  { name: 'high', title: 'Raised', by: 0.05 },
  { name: 'stock', title: 'As it came', by: 0 },
  { name: 'low', title: 'Low', by: -0.035 },
  { name: 'floor', title: 'On the floor', by: -0.065 },
] as const;
export type HeightName = (typeof HEIGHTS)[number]['name'];

// ---- Decoration ------------------------------------------------------------------------------------------------------
export type DecorName = 'sandals' | 'lantern' | 'bell' | 'bowl' | 'radio' | 'fox' | 'poster' | 'pine' | 'fan';
export interface Decor {
  name: DecorName;
  title: string;
  kind: Spot['kind'];
  /** How tall it is, metres. */
  tall: number;
  /** What it costs; a keepsake has none, and is given by the job named. */
  price?: number;
  from?: JobName;
}
/** In the order they are drawn on the sheet, three rows of three. */
export const DECOR: Decor[] = [
  { name: 'sandals', title: 'Straw sandals', kind: 'hook', tall: 0.42, from: 'steep' },
  { name: 'lantern', title: "The watchman's lantern", kind: 'hook', tall: 0.55, from: 'night' },
  { name: 'bell', title: 'Wind-bell', kind: 'hook', tall: 0.5, price: 900 },
  { name: 'bowl', title: 'Mended tea bowl', kind: 'shelf', tall: 0.17, from: 'ford' },
  { name: 'radio', title: 'Old radio', kind: 'shelf', tall: 0.27, price: 1800 },
  { name: 'fox', title: 'Clay fox', kind: 'shelf', tall: 0.34, price: 1200 },
  { name: 'poster', title: 'Poster: the pass at dawn', kind: 'poster', tall: 0.9, price: 700 },
  { name: 'pine', title: 'Pine in a pot', kind: 'floor', tall: 0.95, price: 2400 },
  { name: 'fan', title: 'Standing fan', kind: 'floor', tall: 1.15, price: 2000 },
];
export const decorNamed = (name: string | null | undefined): Decor | undefined => DECOR.find((d) => d.name === name);
export type Hung = Partial<Record<SpotName, DecorName>>;

export const yen = (n: number): string => `¥${Math.round(n).toLocaleString('en-GB')}`;
