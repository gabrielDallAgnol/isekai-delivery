/**
 * What a car can wear. None of it is read by the drive, so there can be as much as anyone cares to make: a new paint,
 * neon or metal is one line here; a new shape is a line here and a few in kit.ts, which makes every shape fit whatever
 * car it is put on.
 */
export interface Option {
  name: string;
  title: string;
  price: number;
  hex?: number;
}
const paint = (name: string, title: string, hex: number, price = 1500): Option => ({ name, title, hex, price });

/** The first is the colour the car is drawn in: with it the drawing is left exactly as it is. */
export const PAINTS: Option[] = [
  paint('persimmon', 'Persimmon red', 0xc94539, 0),
  paint('rice', 'Rice white', 0xe9e4d6),
  paint('ink', 'Wet ink', 0x2b2c33),
  paint('moon', 'Moon silver', 0x9fa9b0),
  paint('ash', 'Warm ash', 0x7b7a76),
  paint('indigo', 'Indigo', 0x2f4f93),
  paint('river', 'River blue', 0x4f9bbf),
  paint('dawn', 'Dawn blue', 0x9cc3d6),
  paint('deep', 'Deep water', 0x1f5f6e),
  paint('pine', 'Pine green', 0x2f6a4c),
  paint('moss', 'Old moss', 0x74804a),
  paint('tea', 'New tea', 0x9db646),
  paint('mint', 'Copper roof', 0x7fc0a4),
  paint('mustard', 'Mustard flower', 0xe3b02f),
  paint('straw', 'Straw', 0xd9c48a),
  paint('ember', 'Ember orange', 0xe0752c),
  paint('vermilion', 'Gate vermilion', 0xe2502a),
  paint('wine', 'Old wine', 0x7c2433),
  paint('plum', 'Plum', 0x6a3a72),
  paint('wisteria', 'Wisteria', 0x9a86c8),
  paint('blossom', 'Blossom', 0xe59ab0),
  paint('hot', 'Shaved ice', 0xe0457c),
  paint('clay', 'Red clay', 0xa9623f),
  paint('milk', 'Milk tea', 0xcbb193),
];
const none = (title: string): Option => ({ name: 'none', title, price: 0 });
const own = (title = 'As it came'): Option => ({ name: 'own', title, price: 0 });
const item = (name: string, title: string, price: number, hex?: number): Option => ({ name, title, price, hex });

/** The families a body is dressed from. Their bumpers, skirts and arches can be mixed. */
export const KITS = [
  { name: 'street', title: 'Street', says: 'Small lips all round, in the paint. She looks like herself, lower.' },
  { name: 'pass', title: 'Pass', says: 'Deep bumpers, a splitter, fins behind: for going down a mountain.' },
  { name: 'broad', title: 'Broad', says: 'Square shoulders and a wide mouth, bolted straight on.' },
  { name: 'trail', title: 'Trail', says: 'Tubes, a skid plate and spare lamps. Best raised.' },
  { name: 'smith', title: "Smith's", says: 'Iron plates and brass rivets, beaten by the smith in the town.' },
  { name: 'sport', title: 'Super sport', says: 'A racing car with a number plate: wider again, open all over, with a bonnet, a wing and pipes of its own.' },
] as const;
const family = (part: string, prices: number[]): Option[] => KITS.map((k, i) => item(k.name, `${k.title} ${part}`, prices[i]));

export const LOOKS = {
  paint: { title: 'Paint', shared: true, options: PAINTS },
  finish: {
    title: 'Finish', shared: true,
    options: [item('gloss', 'Gloss', 0), item('satin', 'Satin', 1000), item('matt', 'Matt', 1500), item('flake', 'Metal flake', 3000), item('pearl', 'Pearl', 3500)],
  },
  split: {
    title: 'Second colour', shared: true,
    options: [none('One colour'), item('low', 'Dipped low', 2000), item('roof', 'Roof', 1500), item('bonnet', 'Bonnet', 1500), item('stripes', 'Two stripes', 2500), item('band', 'One off-side stripe', 2000), item('slash', 'Slash', 3000), item('tail', 'Dipped tail', 2500), item('wave', 'Wave', 3500), item('disc', 'Door disc', 1500)],
  },
  paint2: { title: 'In', shared: true, options: PAINTS },
  wheel: {
    title: 'Wheels', shared: true,
    options: [
      own(), item('five', 'Five blades', 4000), item('mesh', 'Woven', 4500), item('six', 'Six-spoke', 4000), item('steel', 'Plain steel', 1200), item('dish', 'Covered disc', 4500), item('split', 'Split eight', 5000),
      item('lattice', 'Lattice window', 7000), item('moon', 'Full moon', 3500), item('fan', 'Whirlwind', 6000), item('petal', 'Chrysanthemum', 7000), item('cart', 'Cart-wheel', 5500), item('ten', 'Ten needles', 5000), item('star', 'Star iron', 6000), item('gate', 'Four gates', 5000), item('wave', 'Fish scales', 7500),
    ],
  },
  metal: { title: 'Metal', shared: true, options: [item('silver', 'Silver', 0, 0xffffff), item('white', 'White', 0, 0xffffff), item('gold', 'Gold', 0, 0xe8b548), item('bronze', 'Bronze', 0, 0xa9764c), item('gun', 'Gunmetal', 0, 0x6a707b), item('black', 'Black', 0, 0x46464e), item('red', 'Red', 0, 0xd9503c), item('teal', 'Teal', 0, 0x4fa8a0), item('pink', 'Pink', 0, 0xec8fae)] },
  size: { title: 'Rim', shared: true, options: [item('small', 'Small, fat tyre', 0), item('middle', 'Middling', 0), item('large', 'Large, thin tyre', 2500)] },
  tyre: { title: 'Tyre wall', shared: true, options: [item('plain', 'Black', 0), item('white', 'White wall', 1200), item('line', 'Red line', 800), item('gold', 'Gold line', 800)] },
  front: { title: 'Front bumper', shared: false, options: [own(), ...family('nose', [5000, 12000, 11000, 9000, 14000, 18000])] },
  sides: { title: 'Skirts', shared: false, options: [own(), ...family('skirts', [4000, 8000, 8000, 6000, 10000, 13000])] },
  rear: { title: 'Rear bumper', shared: false, options: [own(), ...family('tail', [5000, 11000, 10000, 8000, 13000, 17000])] },
  arches: { title: 'Wheel arches', shared: false, options: [own(), item('flare', 'Soft flares', 7000), item('bolted', 'Bolted-on, black', 8000), item('box', 'Box shoulders', 12000), item('smith', 'Iron hoops', 11000), item('gt', 'Racing arches', 20000)] },
  bonnet: { title: 'Bonnet', shared: false, options: [own(), item('scoop', 'Scoop', 6000), item('vents', 'Vents', 5000), item('black', 'Black bonnet', 4000), item('louvre', 'Iron louvres', 8000), item('race', 'Racing bonnet', 10000)] },
  wing: {
    title: 'Wing', shared: false,
    options: [own(), none('None at all'), item('duck', 'Ducktail', 4000), item('blade', 'Tall blade', 9000), item('double', 'Two decks', 12000), item('swan', 'Swan necks', 14000), item('plank', "Carpenter's plank", 6000), item('gate', 'The red gate', 16000), item('race', 'Racing wing', 15000)],
  },
  top: { title: 'Top', shared: false, options: [own('Roof on'), item('off', 'Open top', 18000)] },
  roof: { title: 'Roof', shared: false, options: [none('Bare'), item('vane', 'Rear lip', 3000), item('rack', "Carpenter's rack", 5000), item('scoop', 'Air scoop', 4000), item('lamps', 'Four lamps', 7000), item('sign', 'Delivery light', 5000), item('lantern', 'Paper lanterns', 6500)] },
  exhaust: { title: 'Exhaust', shared: false, options: [own(), item('single', 'One big pipe', 3000), item('twin', 'Two and two', 5000), item('centre', 'In the middle', 5500), item('bamboo', 'Bamboo, in copper', 6500), item('side', 'Out at the side', 6000), item('race', 'Racing pair', 7000)] },
  lamps: { title: 'Lamps', shared: false, options: [own('Shut'), item('up', 'Up', 0), item('sleepy', 'Half asleep', 1000), item('yellow', 'Up, yellow', 1500)] },
  neon: {
    title: 'Under-glow', shared: true,
    options: [none('Off'), item('ice', 'Ice blue', 6000, 0x3fc4ff), item('violet', 'Violet', 6000, 0x8a4dff), item('pink', 'Pink', 6000, 0xff3f9e), item('red', 'Lantern red', 6000, 0xff3a22), item('amber', 'Amber', 6000, 0xffa21f), item('green', 'Firefly', 6000, 0x5dff4a), item('jade', 'Jade', 6000, 0x22ffb0), item('white', 'Moon white', 6000, 0xe6efff), item('gate', 'Gate and sky', 9000, 0xff4a2a)],
  },
  pulse: { title: 'How it shines', shared: true, options: [item('steady', 'Steady', 0), item('breathe', 'Breathing', 1500), item('chase', 'Running round', 2500), item('flicker', 'Candle', 1500)] },
} as const satisfies Record<string, { title: string; shared: boolean; options: readonly Option[] }>;
export type LookName = keyof typeof LOOKS;
export const LOOK_NAMES = Object.keys(LOOKS) as LookName[];
export type Wears = Record<LookName, string>;
export const optionsOf = (look: LookName): readonly Option[] => LOOKS[look].options;
export const optionNamed = (look: LookName, name: string | null | undefined): Option | undefined => optionsOf(look).find((o) => o.name === name);
/** The car as it was found. */
export const BARE: Readonly<Wears> = { ...(Object.fromEntries(LOOK_NAMES.map((n) => [n, optionsOf(n)[0].name])) as Wears), paint2: 'rice', size: 'middle', roof: 'none' };
/** Anything that costs nothing is everyone's. */
export const isFree = (look: LookName, name: string): boolean => name === BARE[look] || !optionNamed(look, name)?.price;

/** How the car stands: free, and done with a spanner. Whole numbers. */
export const STANCE = {
  front: { title: 'Front height', from: -7, to: 12, low: 'On the floor', high: 'Up high', unit: 'cm' },
  rear: { title: 'Rear height', from: -7, to: 12, low: 'On the floor', high: 'Up high', unit: 'cm' },
  poke: { title: 'Wheels out', from: 0, to: 8, low: 'Tucked in', high: 'Wide', unit: 'cm' },
  lean: { title: 'Wheels leaning in', from: 0, to: 9, low: 'Upright', high: 'Silly', unit: '°' },
} as const;
export type StanceName = keyof typeof STANCE;
export const STANCE_NAMES = Object.keys(STANCE) as StanceName[];
export type Stance = Record<StanceName, number>;
export const LEVEL: Readonly<Stance> = { front: 0, rear: 0, poke: 0, lean: 0 };
/** Four ways of standing that are often wanted. */
export const STANDS: Array<{ title: string; stance: Stance }> = [
  { title: 'As it came', stance: { ...LEVEL } },
  { title: 'Low', stance: { front: -4, rear: -3, poke: 2, lean: 1 } },
  { title: 'On the floor', stance: { front: -7, rear: -7, poke: 4, lean: 5 } },
  { title: 'Nose down', stance: { front: -6, rear: 1, poke: 2, lean: 2 } },
  { title: 'Mountain', stance: { front: 9, rear: 10, poke: 3, lean: 0 } },
];
