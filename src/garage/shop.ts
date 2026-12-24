import { KITS, LOOK_NAMES, optionNamed, type LookName, type Wears } from '../car/wardrobe';
import type { Pose } from './studio';
import { key, owns, type Save } from './save';

/**
 * How the car's looks are laid out in the shop: which tab each is under, how it is shown (a dab of colour, the rim's own
 * drawing, a photograph of it on this car, or a word), which way the car turns to show it, and what is being tried on
 * and not yet paid for.
 */
export type Shelf = LookName | 'kit';
export type TabName = 'body' | 'paint' | 'wheels' | 'extras' | 'glow' | 'stance';
export const TABS: Array<{ name: TabName; title: string; shelves: Shelf[] }> = [
  { name: 'body', title: 'Body', shelves: ['kit', 'front', 'sides', 'rear', 'arches', 'bonnet'] },
  { name: 'paint', title: 'Paint', shelves: ['paint', 'finish', 'split', 'paint2'] },
  { name: 'wheels', title: 'Wheels', shelves: ['wheel', 'metal', 'size', 'tyre'] },
  { name: 'extras', title: 'Extras', shelves: ['wing', 'roof', 'exhaust', 'lamps'] },
  { name: 'glow', title: 'Glow', shelves: ['neon', 'pulse'] },
  { name: 'stance', title: 'Stance', shelves: [] },
];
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
  roof: { title: 'Roof', as: 'photo' },
  exhaust: { title: 'Exhaust', as: 'photo' },
  lamps: { title: 'Lamps', as: 'photo' },
  neon: { title: 'Colour', as: 'dab' },
  pulse: { title: 'How it shines', as: 'word' },
};

/** What each family's whole kit is made of: its own three pieces, and the arches that go with them. */
export const kitOf = (name: string): Partial<Wears> => ({ front: name, sides: name, rear: name, arches: { own: 'own', street: 'own', pass: 'flare', broad: 'box', trail: 'bolted', smith: 'smith' }[name] ?? 'own' });
export const KIT_CHOICES = [{ name: 'own', title: 'As it came' }, ...KITS.map((k) => ({ name: k.name as string, title: k.title as string }))];
export const kitWorn = (wears: Wears): string | null => KIT_CHOICES.find((k) => Object.entries(kitOf(k.name)).every(([look, option]) => wears[look as LookName] === option))?.name ?? null;

/** Is this one seen at all? A second colour with no pattern, or the metal of the wheels it came with, is not. */
export const counts = (wears: Wears, look: LookName): boolean => (look === 'paint2' ? wears.split !== 'none' : look === 'metal' || look === 'size' || look === 'tyre' ? wears.wheel !== 'own' : look === 'pulse' ? wears.neon !== 'none' : true);

/** What is on the car and not paid for. The same paint twice is bought once. */
export function basket(save: Save, wears: Wears): { things: Array<{ look: LookName; key: string; title: string; price: number }>; sum: number } {
  const things: Array<{ look: LookName; key: string; title: string; price: number }> = [];
  for (const look of LOOK_NAMES) {
    const option = optionNamed(look, wears[look])!;
    const id = key(look, option.name);
    if (counts(wears, look) && !owns(save, look, option.name) && !things.some((t) => t.key === id)) things.push({ look, key: id, title: option.title, price: option.price });
  }
  return { things, sum: things.reduce((sum, t) => sum + t.price, 0) };
}

/** Where the photographer stands for each. (Studio, Pose: 0 is dead ahead of the nose; metres are the car's own, nose -z.) */
export const POSES: Partial<Record<Shelf, Pose>> = {
  kit: { at: [0, 0.6, 0], wide: 4.5, round: 38, up: 14 },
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

/** Which way the car turns on the turntable to show it (0: its tail to the eye; half a turn: its nose). */
const NOSE = Math.PI - 0.62;
const TAIL = 0.62;
const SIDE = Math.PI / 2 + 0.42;
export const turnedFor = (tab: TabName, shelf: Shelf): number =>
  tab === 'wheels' || tab === 'glow' || tab === 'stance' || shelf === 'sides' ? SIDE : shelf === 'arches' ? SIDE + 0.3 : shelf === 'rear' || shelf === 'wing' || shelf === 'exhaust' ? TAIL : NOSE;
