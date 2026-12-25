import { madeAsked } from '../car/touge';
import { KITS, LOOK_NAMES, optionNamed, type LookName, type Wears } from '../car/wardrobe';
import { decorNamed, KINDS, type DecorName, type Hung, type KindName } from './goods';
import { SPOT_NAMES, SPOTS } from './place';
import type { Pose } from './studio';
import { key, owns, type Save } from './save';

/**
 * How the shop is laid out, and what is in the basket. Everything is shown first from afar, as pins on the thing itself
 * (the car, or the room); a pin opens one row of choices, some with two or more rows to turn between. Whatever is
 * chosen is tried on at once, and it all goes into one basket, for the car and the room alike, paid for in one place.
 */
export type Shelf = LookName | 'kit' | 'stand';
export type GroupName = 'paint' | 'wheels' | 'body' | 'bonnet' | 'roof' | 'tail' | 'glow' | 'stance';
type At = [number, number, number];
/** The pins on the car for how it looks: where each is, in the car's own metres (nose -z, its left -x), and whether its name stands over the car or under it. */
export const GROUPS: Array<{ name: GroupName; title: string; shelves: Shelf[]; at: At; lead: 'up' | 'down' }> = [
  { name: 'bonnet', title: 'Bonnet', shelves: ['bonnet', 'lamps'], at: [0, 0.86, -1.45], lead: 'up' },
  { name: 'paint', title: 'Paint', shelves: ['paint', 'finish', 'split', 'paint2'], at: [-0.86, 0.7, -0.35], lead: 'up' },
  { name: 'roof', title: 'Roof', shelves: ['top', 'roof'], at: [0, 1.24, 0.15], lead: 'up' },
  { name: 'tail', title: 'Tail', shelves: ['wing', 'exhaust'], at: [0, 0.98, 1.95], lead: 'up' },
  { name: 'body', title: 'Body', shelves: ['kit', 'front', 'sides', 'rear', 'arches'], at: [-0.2, 0.36, -2.15], lead: 'down' },
  { name: 'wheels', title: 'Wheels', shelves: ['wheel', 'metal', 'size', 'tyre'], at: [-0.88, 0.32, -1.28], lead: 'down' },
  { name: 'glow', title: 'Glow', shelves: ['neon', 'pulse'], at: [-0.85, 0.06, 0], lead: 'down' },
  { name: 'stance', title: 'Stance', shelves: ['stand'], at: [-0.88, 0.5, 1.28], lead: 'down' },
];
/** And for what it is made of. */
export const PART_PINS: Record<KindName, { at: At; lead: 'up' | 'down' }> = {
  engine: { at: [-0.1, 0.86, -1.6], lead: 'up' },
  turbo: { at: [0.35, 0.86, -1.15], lead: 'up' },
  steering: { at: [-0.35, 0.95, -0.2], lead: 'up' },
  shell: { at: [-0.86, 0.62, 0.35], lead: 'up' },
  springs: { at: [-0.8, 0.66, -1.28], lead: 'down' },
  brakes: { at: [-0.88, 0.32, -1.28], lead: 'down' },
  tyres: { at: [-0.88, 0.16, 1.28], lead: 'down' },
  diff: { at: [0, 0.3, 1.7], lead: 'down' },
  nitro: { at: [0, 0.98, 1.85], lead: 'up' },
};

export const SHELVES: Record<Shelf, { title: string; as: 'photo' | 'dab' | 'rim' | 'word' }> = {
  kit: { title: 'Whole kit', as: 'photo' },
  front: { title: 'Front', as: 'photo' },
  sides: { title: 'Skirts', as: 'photo' },
  rear: { title: 'Rear', as: 'photo' },
  arches: { title: 'Arches', as: 'photo' },
  bonnet: { title: 'Bonnet', as: 'photo' },
  paint: { title: 'Colour', as: 'dab' },
  finish: { title: 'Finish', as: 'photo' },
  split: { title: 'Pattern', as: 'photo' },
  paint2: { title: 'Second colour', as: 'dab' },
  wheel: { title: 'Rim', as: 'rim' },
  metal: { title: 'Metal', as: 'dab' },
  size: { title: 'Size', as: 'photo' },
  tyre: { title: 'Tyre wall', as: 'photo' },
  wing: { title: 'Wing', as: 'photo' },
  top: { title: 'Top', as: 'photo' },
  roof: { title: 'On the roof', as: 'photo' },
  exhaust: { title: 'Exhaust', as: 'photo' },
  lamps: { title: 'Lamps', as: 'photo' },
  neon: { title: 'Colour', as: 'dab' },
  pulse: { title: 'How it shines', as: 'word' },
  stand: { title: 'Stance', as: 'photo' },
};

/** What each family's whole kit is made of: its own three pieces, and the arches that go with them. The super sport brings more. */
export const kitOf = (name: string): Partial<Wears> => ({ front: name, sides: name, rear: name, arches: { own: 'own', street: 'own', pass: 'flare', broad: 'box', trail: 'bolted', smith: 'smith', sport: 'gt' }[name] ?? 'own', ...(name === 'sport' ? { bonnet: 'race', wing: 'race', exhaust: 'race' } : {}) });
/** Put a whole kit on. What came with the one before it, and is not in this one, goes with it. */
export function wearKit(wears: Wears, name: string): void {
  const was = kitWorn(wears);
  const kit = kitOf(name);
  if (was) for (const look of Object.keys(kitOf(was)) as LookName[]) if (!(look in kit)) wears[look] = 'own';
  Object.assign(wears, kit);
}
export const KIT_CHOICES = [{ name: 'own', title: 'As it came' }, ...KITS.map((k) => ({ name: k.name as string, title: k.title as string }))];
export const kitWorn = (wears: Wears): string | null => KIT_CHOICES.find((k) => Object.entries(kitOf(k.name)).every(([look, option]) => wears[look as LookName] === option))?.name ?? null;

/** Is this one seen at all? A second colour with no pattern, or the metal of the wheels it came with, is not. */
export const counts = (wears: Wears, look: LookName): boolean => (look === 'paint2' ? wears.split !== 'none' : look === 'metal' || look === 'size' || look === 'tyre' ? wears.wheel !== 'own' : look === 'pulse' ? wears.neon !== 'none' : true);
/** (The car made of panels has its kits cut for it from nothing, one at a time: car/maker/kits.ts. What it has not got yet is not in its shop.) */
const CUT: Partial<Record<Shelf, string[]>> = { kit: ['own', 'street', 'broad', 'sport'], front: ['own', 'street', 'broad', 'sport'], sides: ['own', 'street', 'broad', 'sport'], rear: ['own', 'street', 'broad', 'sport'], arches: ['own', 'box', 'gt'] };
/** And these are made for no other car. */
const ITS_OWN = ['sport', 'gt', 'race'];
export const sold = (shelf: Shelf, option: string): boolean => (madeAsked() ? (CUT[shelf]?.includes(option) ?? true) : !ITS_OWN.includes(option));
/** What a car wore that this one cannot (a kit not yet made for it) is left off. It stays his: what he owns is not touched. */
export function fitting(wears: Wears): void {
  for (const look of LOOK_NAMES) if (!sold(look, wears[look])) wears[look] = 'own';
}
/** The rows of a group that have something to show on this car now. */
export const shelvesOf = (group: GroupName, wears: Wears): Shelf[] => GROUPS.find((g) => g.name === group)!.shelves.filter((s) => s === 'kit' || s === 'stand' || counts(wears, s));

// ---- The basket ------------------------------------------------------------------------------------------------------
/** What is being tried and is not yet paid for, besides what the car wears: a stage of each kind of part, and things in their places. */
export interface Picks { parts: Partial<Record<KindName, number>>; hung: Hung }
export interface Line {
  /** 'look/wheel', 'part/turbo' or 'decor/bench'. */
  id: string;
  title: string;
  /** What or where it is, in a word or two. */
  says: string;
  price: number;
  /** What it is a picture of. */
  shows: { kind: 'look'; look: LookName; option: string } | { kind: 'part'; part: KindName } | { kind: 'decor'; decor: DecorName };
}
export interface Basket { lines: Line[]; sum: number }

/** What the car wears and is not paid for. The same paint twice is bought once. */
export function wornLines(save: Save, wears: Wears): Array<Line & { key: string; look: LookName }> {
  const lines: Array<Line & { key: string; look: LookName }> = [];
  for (const look of LOOK_NAMES) {
    const option = optionNamed(look, wears[look])!;
    const id = key(look, option.name);
    if (!counts(wears, look) || owns(save, look, option.name) || lines.some((l) => l.key === id)) continue;
    lines.push({ id: `look/${look}`, key: id, look, title: option.title, says: SAYS[look] ?? SHELVES[look].title, price: option.price, shows: { kind: 'look', look, option: option.name } });
  }
  return lines;
}
const SAYS: Partial<Record<LookName, string>> = { paint: 'Paint', neon: 'Glow', wheel: 'Wheels', size: 'Rim size', split: 'Paint pattern', front: 'Front bumper', rear: 'Rear bumper', finish: 'Paint finish', roof: 'On the roof' };

export function basket(save: Save, wears: Wears, picks: Picks): Basket {
  const lines: Line[] = [];
  const mine = save.cars[save.car]!;
  for (const kind of KINDS) {
    const stage = picks.parts[kind.name];
    if (stage && stage > (mine.bought[kind.name] ?? 0)) lines.push({ id: `part/${kind.name}`, title: kind.stages[stage - 1].title, says: kind.title, price: kind.stages[stage - 1].price, shows: { kind: 'part', part: kind.name } });
  }
  lines.push(...wornLines(save, wears));
  for (const spot of SPOT_NAMES) {
    const decor = decorNamed(picks.hung[spot]);
    if (decor && !save.decor.includes(decor.name)) lines.push({ id: `decor/${spot}`, title: decor.title, says: SPOTS[spot].says, price: decor.price ?? 0, shows: { kind: 'decor', decor: decor.name } });
  }
  return { lines, sum: lines.reduce((sum, l) => sum + l.price, 0) };
}

/** Where the photographer stands for each. (Studio, Pose: 0 is dead ahead of the nose; metres are the car's own, nose -z.) */
export const POSES: Partial<Record<Shelf, Pose>> = {
  kit: { at: [0, 0.6, 0], wide: 4.5, round: 38, up: 14 },
  stand: { at: [0, 0.62, 0], wide: 4.7, round: 84, up: 4 },
  top: { at: [0, 0.7, 0.1], wide: 4.3, round: 140, up: 24 },
  front: { at: [0, 0.48, -1.5], wide: 2.7, round: 32, up: 10 },
  sides: { at: [0, 0.42, 0], wide: 3.4, round: 62, up: 8 },
  rear: { at: [0, 0.52, 1.5], wide: 2.7, round: 212, up: 10 },
  arches: { at: [0, 0.55, -0.5], wide: 3.3, round: 48, up: 12 },
  bonnet: { at: [0, 0.78, -1.1], wide: 2.5, round: 24, up: 34 },
  finish: { at: [0, 0.75, -0.9], wide: 2.6, round: 42, up: 20 },
  split: { at: [0, 0.62, 0], wide: 4.5, round: 50, up: 24 },
  size: { at: [-0.75, 0.4, -1.28], wide: 1.35, round: 72, up: 4 },
  tyre: { at: [-0.75, 0.4, -1.28], wide: 1.35, round: 72, up: 4 },
  wing: { at: [0, 0.95, 1.5], wide: 2.6, round: 214, up: 16 },
  roof: { at: [0, 1.18, -0.1], wide: 2.7, round: 36, up: 20 },
  exhaust: { at: [0, 0.42, 1.8], wide: 2.2, round: 198, up: 6 },
  lamps: { at: [0, 0.72, -1.6], wide: 2.3, round: 26, up: 14 },
};
