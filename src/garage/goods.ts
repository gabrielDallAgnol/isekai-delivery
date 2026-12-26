import { STOCK, type Nitrous, type Tune } from '../car/labDrive';
import type { GameName } from './games';
import type { SpotKind, SpotName } from './place';

/**
 * What the garage deals in: the jobs, the upgrades and the decorations, each a row in a table. What the car can wear is
 * in src/car/wardrobe.ts, and how it is set up in tuning.ts. Money is in yen.
 *
 * The owner's rule for upgrades (24 December 2026): a part you pay for makes the car better, plainly, and each kind
 * comes in three stages. How the car feels is a separate matter, and free: that is the ECU's.
 */

// ---- Jobs ------------------------------------------------------------------------------------------------------------
/**
 * A job is an event with one clear way of being done well, said before it is taken and scored when it ends
 * (docs/garage.md, "The deliveries are the events"):
 *
 *   careful    a load that breaks: paid by how whole it arrives
 *   sideways   a load that wants the wind: paid by clean slides on the way
 *   clock      hot food: paid by how hot it arrives, which is the one place in the game where time is looked at
 *   trouble    something of somebody's to be brought down: paid when it is down, less for whatever else is broken
 */
export type JobKind = 'careful' | 'sideways' | 'clock' | 'trouble';
export type JobName = 'steep' | 'night' | 'ford' | 'cloth' | 'hot' | 'rival';
/**
 * Whose door: a kind of building as the town names them (`plan.footprints`), and which of that kind, counted along
 * the walkways as the town was laid out; `square` for the one that stands on the square; or one of the square's own
 * places (`plan.spots`). src/garage/doors.ts finds it.
 */
export interface DoorAsk {
  building?: string;
  nth?: number;
  square?: boolean;
  spot?: 'well' | 'seat' | 'board';
}
export interface Job {
  /** One of the computer's (a JobName), or an errand's own name with 'errand:' before it. */
  name: string;
  kind: JobKind;
  title: string;
  /** What is on the roof, in a word or two, and who waits for it. */
  load: string;
  to: string;
  /** The door it goes to, and the kind of townsperson who stands there waiting (a sheet in public/art/people). */
  door: DoorAsk;
  who: string;
  /** What the road asks: the one word on its tag, and a sentence. */
  tag: string;
  asks: string;
  /** Paid in full for the job done as well as it can be; each clean slide on the way adds `slide`, up to `most` of them. */
  pays: number;
  slide: number;
  most?: number;
  /** How easily the load is hurt: 1 is ordinary. */
  tender: number;
  hour: 'day' | 'dusk' | 'night';
  /** The stream is over the road. */
  water: boolean;
  /** What the receiver gives the first time a load comes mostly whole. */
  keepsake: DecorName | null;
  /** Against the clock: the seconds to beat for each of the three marks (HEAT), the best first. */
  marks?: [number, number, number];
  /** What is said when it is handed over, by whoever takes it. */
  thanks?: string;
  /** What it pays and for what, line by line, if that is not worked out from the rest. */
  lines?: string[];
  /** What each of the three marks asks for and pays, the best first, if they are paid one by one. */
  rates?: Array<[asks: string, pays: string]>;
}
export const MOST_SLIDES = 4;
/** The load must be at least this whole for the keepsake to be given. */
export const KEEPSAKE_WHOLE = 0.6;
/**
 * How hot food arrives: the three marks to beat and what is left when none is, with the share of the price each is
 * paid. They are the receiver's own words for it, not prizes.
 */
export const HEAT: Array<{ name: string; share: number }> = [
  { name: 'Burns the tongue', share: 1 },
  { name: 'Steaming', share: 0.75 },
  { name: 'Warm', share: 0.5 },
  { name: 'Gone cold', share: 0.2 },
];
/** Trouble: what each thing broken beyond what was asked for takes off the price, for each point of its worth (town/trouble.ts), and the least that is paid. */
export const TROUBLE_DOCKS = 500;
export const TROUBLE_LEAST = 0.2;
export const JOBS: Job[] = [
  { name: 'steep', kind: 'careful', title: 'Roof tiles for Sakichi', load: 'Forty clay tiles', to: 'Sakichi, first door inside the town gate', door: { building: 'farmhouse', nth: 0 }, who: 'farmer', tag: 'CAREFUL', asks: 'The wind took half his roof. Downhill from the red gate to the first door of the town, and the load wants to arrive before you do.', pays: 14000, slide: 1000, tender: 1, hour: 'day', water: false, keepsake: 'sandals', thanks: 'Forty. I counted them twice, to be sure of you.' },
  { name: 'night', kind: 'careful', title: 'Lamp oil before the lamps go out', load: 'Six jars of oil', to: 'the watchman, at the inn on the square', door: { building: 'inn', square: true }, who: 'merchant', tag: 'NIGHT', asks: 'No light on the pass but yours, and it shows you one bend at a time. Through the town to the square.', pays: 16000, slide: 1200, tender: 1.15, hour: 'night', water: false, keepsake: 'lantern', thanks: 'Then the lamps stay lit, and I can see who is coming.' },
  { name: 'ford', kind: 'careful', title: 'Tofu for the tea house', load: 'A tub of tofu, in water', to: 'the girl at the tea house bench, on the square', door: { spot: 'seat' }, who: 'townswoman', tag: 'FORD', asks: 'Rain has put the stream over the road above the gate. Hit it fast and the tub goes over.', pays: 18000, slide: 1000, tender: 1.35, hour: 'dusk', water: true, keepsake: 'bowl', thanks: 'It is still shaking. So am I. Sit down, there is tea.' },
  { name: 'cloth', kind: 'sideways', title: 'Wet indigo for the cloth shop', load: 'A bolt of new-dyed cloth', to: 'the cloth seller, west along the cross street', door: { building: 'shop', nth: 9 }, who: 'merchant', tag: 'SIDEWAYS', asks: 'It left the vat this morning and must be dry by the shop. It dries in the wind, and the wind is best sideways.', pays: 3000, slide: 2500, most: 6, tender: 0.5, hour: 'day', water: false, keepsake: null, thanks: 'Dry as a bone, and it smells of your smoke. I shall charge more for it.' },
  { name: 'hot', kind: 'clock', title: 'Hot buns for the inn', load: 'Two baskets of steamed buns', to: 'the cook at the inn, far end of the main street', door: { building: 'inn', nth: 0 }, who: 'townswoman', tag: 'HOT', asks: 'Out of the steamer as the door goes up. The guests are at table and the cook is watching the gate.', pays: 20000, slide: 0, tender: 0.6, hour: 'day', water: false, keepsake: null, marks: [16, 19, 23], thanks: 'Give them here. No, do not tell me how. I do not want to know how.' },
  { name: 'rival', kind: 'trouble', title: "The other brewer's stall", load: '', to: 'the stall of the brewer on the west side, just south of the crossing', door: { building: 'shop', nth: 2 }, who: 'merchant', tag: 'TROUBLE', asks: 'The brewer on the east side will pay to see the west side stall come down: its roof, its posts and its barrels. Nothing else. The watch will not like it.', pays: 15000, slide: 0, tender: 1, hour: 'day', water: false, keepsake: null },
];

// ---- Upgrades --------------------------------------------------------------------------------------------------------
export type KindName = 'tyres' | 'engine' | 'turbo' | 'brakes' | 'springs' | 'diff' | 'steering' | 'shell' | 'nitro';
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
  /** The burst under the NITRO pedal: without it a car has none. */
  nitro?: Nitrous;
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
/** In the order they stand on the rack, four on the lower shelf and four on the upper, and are drawn on the sheet of parts. The ninth has a sheet and a place of its own. */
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
      { title: 'Small turbo', says: 'A nudge, and hardly a wait for it.', price: 14000, tune: { top: 1.015 }, boost: { idle: 1, full: 1.3, lag: 0.4 } },
      { title: 'Middling turbo', says: 'A proper shove out of the bend.', price: 28000, tune: { top: 1.03 }, boost: { idle: 1, full: 1.55, lag: 0.45 } },
      { title: 'Big turbo', says: 'The big shove. Set when it comes in with the ECU.', price: 52000, tune: { top: 1.045 }, boost: { idle: 1, full: 1.85, lag: 0.55 } },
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
      { title: 'Tightened differential', says: 'Both rear wheels start to push together.', price: 8000, tune: { hold: 1.2, push: 1.04, rear: 1.01 } },
      { title: 'Plate differential', says: 'The tail can go further out before it spins.', price: 19000, tune: { hold: 1.3, push: 1.07, front: 1.01, rear: 1.01 } },
      // (It gives back what the best tyres and springs take: with everything on the car she went sideways later and less far than as she
      // was found. The nose bites a little more, the tail is let go a hair, and the handbrake throws it out at once. The nose had more of it,
      // and the tail less, while the steering box still worked against the hands in a slide (labDrive.ts): then every tap was too much.)
      { title: 'Two-way differential', says: 'The tail comes out at once, and further, and stays.', price: 36000, tune: { hold: 1.5, push: 1.12, front: 1.03, rear: 0.99, handbrake: 1.15 } },
    ],
  },
  {
    name: 'steering', title: 'Steering', stock: 'The old steering box', where: 'nose', bolts: 3,
    stages: [
      { title: 'Firm bushes', says: 'The nose follows your hands sooner.', price: 5000, tune: { quick: 1.3, turnIn: 1.045 } },
      { title: 'Quick rack', says: 'Less hand for more turn.', price: 12000, tune: { quick: 1.45, turnIn: 1.07 } },
      { title: 'Rally rack', says: 'She turns when you think it.', price: 24000, tune: { quick: 1.75, turnIn: 1.12 } },
    ],
  },
  {
    name: 'shell', title: 'Weight', stock: 'Everything she left the factory with', where: 'tail', bolts: 5,
    stages: [
      { title: 'Back seat out', says: 'A little quicker at everything.', price: 3000, tune: { push: 1.06, brakes: 1.045, quick: 1.075 } },
      { title: 'Stripped inside', says: 'Lighter to start, stop and turn.', price: 14000, tune: { push: 1.08, brakes: 1.06, quick: 1.1, front: 1.02 } },
      { title: 'Light panels', says: 'As light as she will ever be.', price: 38000, tune: { push: 1.14, brakes: 1.1, quick: 1.16, front: 1.03, rear: 1.02 } },
    ],
  },
  {
    // (Everything else is always at work; this is a burst, filled by driving well. The middle one is what every car had before it was sold.)
    name: 'nitro', title: 'Nitro', stock: 'No nitro', where: 'tail', bolts: 4,
    stages: [
      { title: 'Small bottle', says: 'A short burst when you ask for it. Drifting fills it.', price: 15000, tune: {}, nitro: { lasts: 2.2, shove: 5, reach: 1.18 } },
      { title: 'Big bottle', says: 'Three seconds of being pushed by a giant.', price: 32000, tune: {}, nitro: { lasts: 3, shove: 7, reach: 1.28 } },
      { title: 'Twin bottles', says: 'Four seconds. The valley goes narrow.', price: 58000, tune: {}, nitro: { lasts: 4, shove: 9, reach: 1.38 } },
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
  nitro: Nitrous | null;
}
/** `own` is how the car itself drives (cars.ts, `tune`): the parts multiply that. */
export function fittedFrom(stages: Stages, own: Partial<Tune> = {}): Fitted {
  const out: Fitted = { tune: { ...STOCK, ...own }, cargo: 1, roll: 1, boost: null, nitro: null };
  for (const kind of KINDS) {
    const stage = kind.stages[(stages[kind.name] ?? 0) - 1];
    if (!stage) continue;
    for (const [key, by] of Object.entries(stage.tune) as Array<[keyof Tune, number]>) out.tune[key] *= by;
    out.cargo *= stage.cargo ?? 1;
    out.roll *= stage.roll ?? 1;
    out.boost = stage.boost ?? out.boost;
    out.nitro = stage.nitro ?? out.nitro;
  }
  return out;
}

// ---- Decoration ------------------------------------------------------------------------------------------------------
/**
 * The sheets the decorations are drawn on, each cut up in the order its things stand below. The first has a stand-in
 * made in code. What is on the others comes into the shop when its sheet has been drawn, and not before.
 */
export type DecorSheet = 'decor' | 'small' | 'large' | 'walls' | 'doors' | 'tables' | 'rare';
export const DECOR_SHEETS: DecorSheet[] = ['decor', 'small', 'large', 'walls', 'doors', 'tables', 'rare'];
export type DecorName = string;
export interface Decor {
  name: DecorName;
  title: string;
  sheet: DecorSheet;
  kind: SpotKind;
  /** How tall it is, metres. */
  tall: number;
  /** How wide it may be, metres, if that is not the usual 0.95; and how deep it is, if not half as deep as it is wide. */
  wide?: number;
  deep?: number;
  /** What it costs; a keepsake has none, and is given by the job named. */
  price?: number;
  from?: JobName;
  /** It is the prize of a game on the computer; or it is sold on the computer's market and nowhere else. */
  wins?: GameName;
  rare?: true;
  /** The places it may go. */
  goes: SpotName[];
  /**
   * One of its sides is drawn too: its left, as it is seen from the middle of the room on the right half of the wall with
   * the door (elsewhere it is turned over); or its right, as on the left half of it, or against the side wall on the right.
   */
  side?: 'left' | 'right';
  /** It shines by itself, and is not dimmed with the lamps. */
  lit?: true;
}
const RACK: SpotName[] = ['shelf_a', 'shelf_c', 'shelf_b'];
const WALLS: SpotName[] = ['high_left', 'high_right'];
/** Where each kind goes, unless a thing says so itself. */
const GOES: Record<SpotKind, SpotName[]> = { poster: ['poster', 'poster_b', ...WALLS], shelf: RACK, floor: ['by_mats', 'window'], hook: ['hook_a', 'hook_b'], beam: ['beam_far'], door: ['door'], table: ['table'] };
const SIGN: SpotName[] = ['sign_desk', 'over_rack', ...WALLS];
const many = (sheet: DecorSheet, kind: SpotKind, list: Array<[name: string, title: string, price: number, tall: number, more?: Partial<Decor>]>): Decor[] =>
  list.map(([name, title, price, tall, more]) => ({ name, title, sheet, kind, tall, price, goes: GOES[kind], ...more }));
export const DECOR: Decor[] = [
  { name: 'sandals', title: 'Straw sandals', sheet: 'decor', kind: 'hook', goes: GOES.hook, tall: 0.44, from: 'steep' },
  { name: 'lantern', title: 'Paper lantern', sheet: 'decor', kind: 'hook', goes: GOES.hook, tall: 0.5, from: 'night' },
  { name: 'bell', title: 'Wind-bell', sheet: 'decor', kind: 'hook', goes: GOES.hook, tall: 0.4, price: 900 },
  { name: 'bowl', title: 'Mended tea bowl', sheet: 'decor', kind: 'shelf', goes: ['tea', ...RACK], tall: 0.13, from: 'ford' },
  { name: 'radio', title: 'Old radio', sheet: 'decor', kind: 'shelf', goes: [...RACK, 'bench'], tall: 0.29, price: 1800, side: 'left' },
  { name: 'fox', title: 'Clay fox', sheet: 'decor', kind: 'shelf', goes: [...RACK, 'cushion'], tall: 0.34, price: 1200 },
  { name: 'poster', title: 'Poster: the pass at dawn', sheet: 'decor', kind: 'poster', goes: GOES.poster, tall: 0.78, price: 700 },
  { name: 'pine', title: 'Pine in a pot', sheet: 'decor', kind: 'floor', goes: ['mats', 'by_mats'], tall: 0.72, price: 2400 },
  { name: 'fan', title: 'Old fan', sheet: 'decor', kind: 'shelf', goes: [...RACK, 'bench', 'mats'], tall: 0.44, price: 2000 },
  ...many('small', 'shelf', [
    ['goldfish', 'Two goldfish', 1600, 0.3],
    ['telly', 'Little television', 3200, 0.46, { deep: 0.3, goes: [...RACK, 'mats'] }],
    ['robot', 'Tin robot', 0, 0.36, { goes: [...RACK, 'bench'], wins: 'roof' }],
    ['wisher', 'Wishing doll', 900, 0.3, { goes: [...RACK, 'cushion'] }],
    ['lucky_cat', 'Lucky cat', 1800, 0.36, { goes: [...RACK, 'cushion'] }],
    ['cat', 'A cat that moved in', 6000, 0.24, { wide: 0.42, deep: 0.26, goes: ['cushion', 'bench'] }],
    ['cup', 'Hill-climb cup', 0, 0.4, { goes: [...RACK, 'bench'], wins: 'hairpins' }],
    ['clock', 'Alarm clock', 800, 0.22, { goes: [...RACK, 'bench'] }],
    ['farmhouse', 'Model farmhouse', 3600, 0.34, { wide: 0.5, side: 'right' }],
  ]),
  ...many('large', 'floor', [
    ['vending', 'Drinks machine', 28000, 1.78, { goes: ['niche'] }],
    ['arcade', 'Arcade cabinet', 32000, 1.66, { goes: ['niche'] }],
    ['fridge', 'Old fridge', 9000, 1.3, { goes: ['niche', 'window'] }],
    ['capsules', 'Capsule-toy machine', 12000, 1.34, { goes: ['niche'] }],
    ['stove', 'Oil stove and kettle', 6000, 0.78, { deep: 0.4, goes: ['by_mats', 'window'] }],
    ['guitar', 'Guitar and amplifier', 14000, 1, { deep: 0.35, side: 'right', goes: ['window', 'mats'] }],
    ['tanuki', 'Clay tanuki', 8000, 0.95, { deep: 0.5, goes: ['by_mats', 'window'] }],
    ['armour', 'Suit of armour', 42000, 1.3, { wide: 1.1, deep: 0.5, side: 'right', goes: ['mats', 'window'] }],
    ['sofa', 'Old green sofa', 11000, 0.84, { wide: 1.5, goes: ['window'] }],
  ]),
  ...many('walls', 'poster', [
    ['hare_poster', 'Poster: hare and moon', 900, 0.78],
    ['rain_poster', 'Poster: red car in the rain', 1200, 0.78],
    ['sea_poster', 'Poster: the fishing cove', 900, 0.78],
    ['wave_neon', 'Painted wave sign', 12000, 0.72, { wide: 1.5, goes: SIGN }],
    ['hare_neon', 'Neon hare', 14000, 0.72, { wide: 1.5, lit: true, goes: SIGN }],
    ['pass_neon', 'Neon mountain road', 16000, 0.72, { wide: 1.5, lit: true, goes: SIGN }],
  ]),
  ...many('walls', 'beam', [
    ['lanterns', 'String of lanterns', 8000, 0.75, { wide: 3.9, lit: true }],
    ['carp', 'Carp streamers', 6000, 0.75, { wide: 3.9 }],
    ['cranes', 'Paper cranes', 5000, 0.75, { wide: 3.9 }],
  ]),
  ...many('doors', 'door', [
    ['door_wave', 'The great wave', 18000, 2.55],
    ['door_carp', 'Red carp', 20000, 2.55],
    ['door_cranes', 'Cranes on gold', 26000, 2.55],
    ['door_night', 'Night road', 18000, 2.55],
    ['door_tiger', 'Tiger in bamboo', 30000, 2.55],
    ['door_bands', 'Two cream bands', 7000, 2.55],
  ]),
  ...many('tables', 'table', [
    ['table_checks', 'Black and cream checks', 9000, 1],
    ['table_waves', 'Blue waves', 12000, 1],
    ['table_sun', 'Red sun', 10000, 1],
    ['table_wood', 'Temple boards', 14000, 1],
    ['table_mat', 'Straw mat', 8000, 1],
    ['table_dragon', 'Gold dragon', 34000, 1],
  ]),
  // (On the computer's market, once their sheet is drawn.)
  ...many('rare', 'shelf', [
    ['little_gate', 'Little red gate', 7000, 0.36, { goes: RACK }],
    ['mask', "Red goblin's mask", 9000, 0.42, { kind: 'poster', goes: ['poster', 'poster_b'] }],
    ['gramophone', 'Gramophone', 16000, 0.5, { goes: [...RACK, 'mats'] }],
    ['toy_car', 'Tin toy coupe', 5000, 0.2, { wide: 0.5, goes: [...RACK, 'bench'] }],
    ['scooter', 'Old scooter', 48000, 1.1, { kind: 'floor', wide: 1.6, deep: 0.5, goes: ['window'] }],
    ['temple_bell', 'Temple bell', 38000, 1.1, { kind: 'floor', goes: ['by_mats', 'window'] }],
    ['war_kite', 'Great painted kite', 12000, 0.95, { kind: 'poster', wide: 1.4, goes: SIGN }],
    ['wall_clock', 'Clock that stopped', 10000, 0.72, { kind: 'poster', goes: ['poster', 'poster_b'] }],
    ['umbrella', 'Oiled paper umbrella', 4000, 0.72, { kind: 'hook', goes: GOES.hook }],
  ].map(([name, title, price, tall, more]) => [name, title, price, tall, { rare: true, ...(more as Partial<Decor>) }] as [string, string, number, number, Partial<Decor>])),
];
/** May this thing go there? Each has the few places where it would really be put. */
export const fits = (decor: Decor, spot: SpotName): boolean => decor.goes.includes(spot);
export const decorNamed = (name: string | null | undefined): Decor | undefined => DECOR.find((d) => d.name === name);
export type Hung = Partial<Record<SpotName, DecorName>>;

export const yen = (n: number): string => `¥${Math.round(n).toLocaleString('en-GB')}`;
