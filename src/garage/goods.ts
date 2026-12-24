import { STOCK, type Tune } from '../car/labDrive';
import type { SpotName, Spot } from './place';

/**
 * What the garage deals in: the jobs, the upgrades and the decorations, each a row in a table. What the car can wear is
 * in src/car/wardrobe.ts, and how it is set up in tuning.ts. Money is in yen.
 *
 * The owner's rule for upgrades (24 December 2026): a part you pay for makes the car better, plainly, and each kind
 * comes in three stages. How the car feels is a separate matter, and free: that is the ECU's.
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

// ---- Upgrades --------------------------------------------------------------------------------------------------------
export type KindName = 'tyres' | 'engine' | 'turbo' | 'brakes' | 'springs' | 'diff' | 'steering' | 'shell';
export interface Boost {
  /** The engine's push before it wakes and once it has, and the seconds it takes to wake. */
  idle: number;
  full: number;
  lag: number;
}
export interface Stage {
  title: string;
  says: string;
  price: number;
  /** What it does to the drive's own numbers (src/car/labDrive.ts, Tune), all told: not on top of the stage before. */
  tune: Partial<Tune>;
  /** How much of a knock reaches the load, and how far the body leans: 1 is as it was. */
  cargo?: number;
  roll?: number;
  boost?: Boost;
}
export interface Kind {
  name: KindName;
  title: string;
  /** What is on the car before any of them. */
  stock: string;
  where: 'wheel' | 'tail' | 'nose';
  bolts: number;
  stages: [Stage, Stage, Stage];
}
/** In the order they stand on the rack, four on the lower shelf and four on the upper, and are drawn on the sheet of parts. */
export const KINDS: Kind[] = [
  {
    name: 'tyres', title: 'Tyres', stock: 'The old road tyres', where: 'wheel', bolts: 5,
    stages: [
      { title: 'Fresh road tyres', says: 'More grip at all four corners.', price: 6000, tune: { front: 1.06, rear: 1.05, handbrake: 1.06 } },
      { title: 'Soft-shouldered tyres', says: 'They bite harder, and tell you when they let go.', price: 15000, tune: { front: 1.12, rear: 1.1, handbrake: 1.14 } },
      { title: 'Pass-day tyres', says: 'The best there are: grip in a bend and out of it.', price: 32000, tune: { front: 1.19, rear: 1.16, handbrake: 1.24 } },
    ],
  },
  {
    name: 'engine', title: 'Engine', stock: 'The engine she came with', where: 'nose', bolts: 6,
    stages: [
      { title: 'Open intake and pipe', says: 'She breathes, and pulls harder.', price: 9000, tune: { push: 1.12, top: 1.03 } },
      { title: 'Hot cams', says: 'Pulls hard, and keeps pulling further up.', price: 21000, tune: { push: 1.26, top: 1.07 } },
      { title: 'Built engine', says: 'Taken apart and put back properly. Strongest there is.', price: 46000, tune: { push: 1.42, top: 1.12 } },
    ],
  },
  {
    name: 'turbo', title: 'Turbo', stock: 'No turbo', where: 'nose', bolts: 4,
    stages: [
      { title: 'Small turbo', says: 'A nudge, and hardly a wait for it.', price: 14000, tune: {}, boost: { idle: 1, full: 1.2, lag: 0.45 } },
      { title: 'Middling turbo', says: 'A proper shove out of the bend.', price: 28000, tune: {}, boost: { idle: 1, full: 1.4, lag: 0.55 } },
      { title: 'Big turbo', says: 'The big shove. Set when it comes in with the ECU.', price: 52000, tune: {}, boost: { idle: 1, full: 1.65, lag: 0.65 } },
    ],
  },
  {
    // (A tyre can only stop so much, so better brakes also bring the pads' steadiness: a little of what grip gives.)
    name: 'brakes', title: 'Brakes', stock: 'The old brakes', where: 'wheel', bolts: 4,
    stages: [
      { title: 'Good pads', says: 'Stops shorter.', price: 5000, tune: { brakes: 1.12, front: 1.02, rear: 1.02 } },
      { title: 'Bigger discs', says: 'Stops much shorter, again and again.', price: 13000, tune: { brakes: 1.24, front: 1.04, rear: 1.04 } },
      { title: 'Four-pot calipers', says: 'Brake later than you dare.', price: 27000, tune: { brakes: 1.38, front: 1.06, rear: 1.06 } },
    ],
  },
  {
    name: 'springs', title: 'Suspension', stock: 'The old springs', where: 'wheel', bolts: 3,
    stages: [
      { title: 'New dampers', says: 'Leans less, and the load feels fewer knocks.', price: 7000, tune: { settles: 1.25 }, cargo: 0.88, roll: 0.85 },
      { title: 'Matched springs', says: 'Flat in a bend and kind over a bump.', price: 17000, tune: { settles: 1.5 }, cargo: 0.75, roll: 0.7 },
      { title: 'Threaded coilovers', says: 'Quick on its feet, and the load hardly notices the road.', price: 34000, tune: { settles: 1.8 }, cargo: 0.62, roll: 0.55 },
    ],
  },
  {
    name: 'diff', title: 'Differential', stock: 'The open differential', where: 'tail', bolts: 4,
    stages: [
      { title: 'Tightened differential', says: 'Both rear wheels start to push together.', price: 8000, tune: { hold: 1.05, push: 1.02 } },
      { title: 'Plate differential', says: 'A slide goes deeper and holds steadier.', price: 19000, tune: { hold: 1.1, push: 1.04 } },
      { title: 'Two-way differential', says: 'Hold the slide as long as there is road.', price: 36000, tune: { hold: 1.15, push: 1.06 } },
    ],
  },
  {
    name: 'steering', title: 'Steering', stock: 'The old steering box', where: 'nose', bolts: 3,
    stages: [
      { title: 'Firm bushes', says: 'The nose follows your hands sooner.', price: 5000, tune: { quick: 1.2, turnIn: 1.03 } },
      { title: 'Quick rack', says: 'Less hand for more turn.', price: 12000, tune: { quick: 1.45, turnIn: 1.07 } },
      { title: 'Rally rack', says: 'She turns when you think it.', price: 24000, tune: { quick: 1.75, turnIn: 1.12 } },
    ],
  },
  {
    name: 'shell', title: 'Weight', stock: 'Everything she left the factory with', where: 'tail', bolts: 5,
    stages: [
      { title: 'Back seat out', says: 'A little quicker at everything.', price: 3000, tune: { push: 1.04, brakes: 1.03, quick: 1.05 } },
      { title: 'Stripped inside', says: 'Lighter to start, stop and turn.', price: 14000, tune: { push: 1.08, brakes: 1.06, quick: 1.1, front: 1.02 } },
      { title: 'Light panels', says: 'As light as she will ever be.', price: 38000, tune: { push: 1.14, brakes: 1.1, quick: 1.16, front: 1.03, rear: 1.02 } },
    ],
  },
];
export const kindNamed = (name: string | null | undefined): Kind | undefined => KINDS.find((k) => k.name === name);
/** Which stage of each kind is on the car: 0, or nothing said, is what it came with. */
export type Stages = Partial<Record<KindName, number>>;

/** Everything the fitted parts come to. */
export interface Fitted {
  tune: Tune;
  cargo: number;
  roll: number;
  boost: Boost | null;
}
export function fittedFrom(stages: Stages): Fitted {
  const out: Fitted = { tune: { ...STOCK }, cargo: 1, roll: 1, boost: null };
  for (const kind of KINDS) {
    const stage = kind.stages[(stages[kind.name] ?? 0) - 1];
    if (!stage) continue;
    for (const [key, by] of Object.entries(stage.tune) as Array<[keyof Tune, number]>) out.tune[key] *= by;
    out.cargo *= stage.cargo ?? 1;
    out.roll *= stage.roll ?? 1;
    out.boost = stage.boost ?? out.boost;
  }
  return out;
}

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
