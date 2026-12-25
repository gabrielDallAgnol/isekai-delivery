import type { DoorAsk, Job, JobKind } from './goods';

/**
 * Errands: the work that is found in the street and not on the computer. A townsperson stands at their own door
 * with something to send; stopping the car beside them brings up a card; taking it ropes the load to the roof, and
 * it is paid for on the spot at the other door.
 *
 * EVERY WORD OF EVERY ERRAND IS IN THIS FILE, so that they can be rewritten in one place: who sends, what they say,
 * what the load is, who it is for, what is said when it arrives. The voice is the concept's (docs/concept.md,
 * "Tone"): plain and warm, funny at the edges. People marvel at the car for one line and then ask whether it can
 * carry miso. Every parcel has a face at each end.
 *
 * `who` is a kind of townsperson there is a sheet for (public/art/people); `door` is whose door, as a job says it
 * (goods.ts, DoorAsk). `sign` is what is seen over the sender's head from down the street.
 */
export type Sign = 'bundle' | 'letter' | 'basket' | 'jar';

export interface Errand {
  name: string;
  /** Who sends it: what they are called, what kind of person they are, and their door. */
  from: { called: string; who: string; door: DoorAsk; at: string };
  /** The one line they say at the car's window. */
  says: string;
  load: string;
  sign: Sign;
  /** Who it is for, and where that is, in words for the card. */
  to: { called: string; who: string; door: DoorAsk; at: string };
  /** The one line said when it is handed over. */
  thanks: string;
  /** What it pays, done as well as it can be. A careful errand is paid by how whole it comes; the others as goods.ts says. */
  pays: number;
  kind?: JobKind;
  /** How easily it is hurt: 1 is ordinary. */
  tender?: number;
  /** Sideways: what each clean slide pays, and how many count. */
  slide?: number;
  most?: number;
  /** Hot food: the seconds to beat for each mark. Left out, they are worked out from how far it is. */
  marks?: [number, number, number];
}

export const ERRANDS: Errand[] = [
  {
    name: 'plums',
    from: { called: 'Old Tane', who: 'elder', door: { building: 'row house', nth: 0 }, at: 'the row house inside the south gate' },
    says: 'Pickled plums for my daughter. She forgets to eat when the bench is full.',
    load: 'A jar of pickled plums',
    sign: 'jar',
    to: { called: 'Oyuki', who: 'townswoman', door: { spot: 'seat' }, at: 'the tea house bench, on the square' },
    thanks: 'She still salts them too much. Tell her they were perfect.',
    pays: 1600,
    tender: 1.2,
  },
  {
    name: 'pipe',
    from: { called: 'Kenta', who: 'child', door: { building: 'farmhouse', nth: 2 }, at: 'a farmhouse west along the cross street' },
    says: 'Grandpa left his pipe at home. He will say he did not.',
    load: 'A pipe and a tobacco pouch',
    sign: 'bundle',
    to: { called: 'Grandpa Mosuke', who: 'elder', door: { spot: 'well' }, at: 'the well, on the square' },
    thanks: 'I did not forget it. I left it, to see if the boy would notice.',
    pays: 700,
  },
  {
    name: 'cups',
    from: { called: 'Master Jubei', who: 'merchant', door: { building: 'shop', nth: 1 }, at: 'a shop on the main street, south of the crossing' },
    says: 'Six sake cups, the thin kind. Whatever your cart is, it has springs, has it not?',
    load: 'Six thin sake cups',
    sign: 'bundle',
    to: { called: 'the innkeeper', who: 'merchant', door: { building: 'inn', nth: 0 }, at: 'the inn at the far end of the main street' },
    thanks: 'One, two... six. I had counted on four. You may come again.',
    pays: 4200,
    tender: 1.6,
  },
  {
    name: 'broom',
    from: { called: 'Oharu', who: 'townswoman', door: { building: 'row house', nth: 7 }, at: 'the row house west along the cross street' },
    says: 'A broom I borrowed in spring. It is autumn in my conscience.',
    load: 'A borrowed broom',
    sign: 'bundle',
    to: { called: 'Okiku', who: 'sweeper', door: { building: 'shop', nth: 7 }, at: 'a shop on the main street, east side' },
    thanks: 'So that is where it went. I have swept with a branch since the cherries.',
    pays: 900,
  },
  {
    name: 'rice',
    from: { called: 'Goro', who: 'porter', door: { building: 'inn', nth: 1 }, at: 'the inn south of the crossing' },
    says: 'My back says no to the last mile. One sack of rice, for the Hayashi farm.',
    load: 'A sack of rice',
    sign: 'bundle',
    to: { called: 'Farmer Hayashi', who: 'farmer', door: { building: 'row house', nth: 5 }, at: 'the last house west along the cross street' },
    thanks: 'Goro sent a cart with no ox? Then Goro owes me the story as well as the rice.',
    pays: 2800,
    tender: 0.5,
  },
  {
    name: 'letter',
    from: { called: 'a traveller', who: 'traveller', door: { building: 'inn', square: true }, at: 'the inn on the square' },
    says: 'A letter. I swore to put it in his hand myself, but my feet have resigned.',
    load: 'A sealed letter',
    sign: 'letter',
    to: { called: 'Master Kihei', who: 'merchant', door: { building: "merchant's house", nth: 1 }, at: "the merchant's house at the far end of the main street" },
    thanks: 'From my brother. Eleven years, and he sends it by thunder.',
    pays: 1500,
  },
  {
    name: 'kite',
    from: { called: 'Okiku', who: 'sweeper', door: { building: 'shop', nth: 7 }, at: 'a shop on the main street, east side' },
    says: 'I mended a kite for the boy at the east end. Do not let it fly on the way.',
    load: 'A mended kite',
    sign: 'bundle',
    to: { called: 'Shota', who: 'child', door: { building: 'farmhouse', nth: 4 }, at: 'the farmhouse far east along the cross street' },
    thanks: 'It flew before and it will fly again! Can your cart fly?',
    pays: 1100,
    tender: 1.3,
  },
  {
    name: 'eggs',
    from: { called: 'Sakichi', who: 'farmer', door: { building: 'farmhouse', nth: 0 }, at: 'the first house inside the south gate' },
    says: 'Twenty eggs for the inn. Nineteen would start an argument.',
    load: 'Twenty eggs in straw',
    sign: 'basket',
    to: { called: 'the cook', who: 'townswoman', door: { building: 'inn', nth: 2 }, at: 'the inn by the crossing, east side' },
    thanks: 'Twenty. Then I shall have to find something else to argue about.',
    pays: 3600,
    tender: 1.8,
  },
  {
    name: 'dumplings',
    from: { called: 'Oshin', who: 'townswoman', door: { building: 'shop', nth: 10 }, at: 'the shop by the crossing, east side' },
    says: 'Dumplings for my husband in the far field house, straight off the steam. He will not eat them cold, the fool.',
    load: 'A box of hot dumplings',
    sign: 'basket',
    to: { called: 'Yohei', who: 'farmer', door: { building: 'row house', nth: 6 }, at: 'the far house west along the cross street' },
    thanks: 'Hot! She has never once managed that on her own two feet. Do not tell her I said so.',
    pays: 5000,
    kind: 'clock',
    tender: 0.6,
  },
  {
    name: 'ledger',
    from: { called: 'Master Tobei', who: 'merchant', door: { building: "merchant's house", nth: 0 }, at: "the merchant's house on the main street" },
    says: 'A ledger. It is only numbers, but they are all mine.',
    load: 'A ledger, wrapped twice',
    sign: 'letter',
    to: { called: 'the clerk', who: 'merchant', door: { building: 'shop', nth: 8 }, at: 'the last shop at the far end of the main street' },
    thanks: 'Wrapped twice, and he still thinks I read it on the way. I do.',
    pays: 2000,
  },
  {
    name: 'notice',
    from: { called: 'Old Denbei', who: 'elder', door: { building: 'farmhouse', nth: 3 }, at: 'a farmhouse east along the cross street' },
    says: 'A notice for the board. My ox is lost again. Brown, and answers to nothing.',
    load: 'A notice, still wet',
    sign: 'letter',
    to: { called: 'the board keeper', who: 'traveller', door: { spot: 'board' }, at: 'the notice board, on the square' },
    thanks: 'Third ox this year. It is the same ox. I shall pin it over the last one.',
    pays: 800,
  },
  {
    name: 'drawing',
    from: { called: 'Ohana', who: 'child', door: { building: 'shop', nth: 11 }, at: 'a shop east along the cross street' },
    says: 'I drew your cart for Granny Tane. I made it go sideways. She says it only counts if you do it too.',
    load: 'A drawing, rolled up',
    sign: 'letter',
    to: { called: 'Granny Tane', who: 'elder', door: { building: 'row house', nth: 0 }, at: 'the row house inside the south gate' },
    thanks: 'So it does go sideways. I owe that child a rice cake.',
    pays: 500,
    kind: 'sideways',
    slide: 800,
    most: 3,
    tender: 0.4,
  },
];

/** The marks hot food is given when its errand names none: by how far it is along the streets, metres. (Set by the test bench, docs/bench.md, for the car as it was found.) */
export const marksFor = (far: number): [number, number, number] => [Math.round(far / 25 + 3.2), Math.round(far / 20 + 3.6), Math.round(far / 15 + 4.4)];

/** An errand as a job, for the delivery to count: the same paper the computer's jobs are written on. */
export function errandJob(errand: Errand, marks?: [number, number, number]): Job {
  const kind = errand.kind ?? 'careful';
  return {
    name: `errand:${errand.name}`,
    kind,
    title: errand.load,
    load: errand.load,
    to: `${errand.to.called}, at ${errand.to.at}`,
    door: errand.to.door,
    who: errand.to.who,
    tag: kind.toUpperCase(),
    asks: errand.says,
    pays: errand.pays,
    slide: errand.slide ?? 0,
    most: errand.most,
    tender: errand.tender ?? 1,
    hour: 'day',
    water: false,
    keepsake: null,
    marks: kind === 'clock' ? (errand.marks ?? marks) : undefined,
    thanks: errand.thanks,
  };
}
