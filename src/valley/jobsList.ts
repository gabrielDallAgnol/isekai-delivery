import type { Paid } from '../garage/delivery';
import type { Job } from '../garage/goods';
import type { Season } from '../look/season';
import { boardJob, type BoardName } from './board';
import type { Look } from './boardLoads';
import { clock } from './clock';

/**
 * The valley's deliveries. The first five are all over the river, from the post town into the city and back again. The
 * other six lie further out, and each is about the one thing that can be driven only there (docs/valley-brief.md); they
 * open one after another (`after`).
 *
 * THE LIST IS ONE LONG ROUND: each starts near where the one before it ends, from the post town over the river, along the
 * harbour, round the temples to the samurai, up to the springs and the lake, and home by the shrine mountain and the sea.
 * What is proposed next is the next of them that has never been done (jobs.ts, `nextOf`), so whoever goes on driving is
 * never far from it. One that is put in has to keep to that.
 *
 * There is nobody at either end yet: a load waits in a ring on the ground, is handed in at a door where a kite flies, and
 * whoever took it leaves a note on the door.
 *
 * WHAT THEY PAY is weighed by the whole trip, out of the garage to the load, to its door and home again, with the best
 * mark: some ¥9,000 for a minute of driving near by, and some ¥10,000 for one far out, since the way there is long
 * (measured by the bench's ordinary driver, 26 December 2026; docs/garage.md has the table).
 *
 * THE MARKS ARE MEASURED, NOT GUESSED, by scripts/runs/valley_jobs.js: the bench's own drivers take the page's own car
 * down each way. What they came to stands with each job below, in seconds, for the found car. When a street has got
 * something new standing in it, run that again and set MARKS by what it says.
 */
export type WrittenJob = 'bowls' | 'eel' | 'umbrellas' | 'market' | 'ice' | 'storm' | 'candle' | 'letter' | 'eggs' | 'carp' | 'rake';
/** One of the eleven, or one of the day's board, whose name says which day's and which (board.ts). */
export type ValleyJobName = WrittenJob | BoardName;

/** Where a job is done that is not done on the way to its door: it is shown first, until something has been done there: a slide, or (`how`) it has been gone past, or stopped at to leave half of the load. */
export interface First {
  called: string;
  /** In a word or two, for the line. */
  goal: string;
  x: number;
  z: number;
  how?: 'pass' | 'stop';
  /** What is said when half of the load has been left there. */
  half?: string;
}
/** A door: what it is called, in a few words, and about where its front is. The nearest house front to that is it (jobsPlace.ts). */
export interface Door {
  called: string;
  /** The same in fewer letters, for the one line on the road, where a narrow phone would cut it. */
  short?: string;
  x: number;
  z: number;
  /** A house that stands by itself will do as well, a tea house or a farm: the others are looked for along the streets only. */
  alone?: true;
}
/** Where trouble counts: from here to there, west to east and north to south. */
export interface Within {
  x: [number, number];
  z: [number, number];
}
export interface ValleyJob extends Paid {
  name: ValleyJobName;
  title: string;
  /** One line, said before it is taken. */
  says: string;
  /** What it is in one word, for its tag. */
  tag: string;
  from: Door;
  to: Door;
  first?: First;
  /** Where it goes, in one word or two, for the line that is read while driving. */
  goal: string;
  /** Which part of the valley it is in, for the list: one looks for where to go before one reads what it is. */
  part: string;
  /** How many deliveries have to be done before this one is to be had. */
  after: number;
  /** The careful job's kettle, or the bell that ends the trouble: seconds from the start. */
  bell?: number;
  /** Trouble: only what breaks in here counts, and what it is called to be out of it in time. */
  counts?: Within & { out: string };
  /** What the careful job's bell is, where it is not a kettle: it is there before that, or after. */
  rings?: string;
  /** What is said for it in place of what is said for its kind: how it is paid; that nothing is left of the load, and that too little is; that hardly anything was broken. */
  rule?: string;
  gone?: string;
  poor?: string;
  short?: string;
  /** What a careful load has so and so many percent of. */
  unit?: string;
  /** It is water: this hard a bend or a stop it will bear, m/s², and more than that spills it. */
  spills?: number;
  /** The sand is as good as a road for it. */
  sand?: true;
  /** The way along the street the car is put at the start, along x and z. */
  faces: { x: number; z: number };
  hour: Job['hour'];
  /** What each mark is called, the best first, and what it is called when none is reached. */
  words: [string, string, string, string];
  /** The note on the door: for the two better marks, and for less; and for one that came in time and in pieces, with how much of it (`{}`). */
  notes: [string, string];
  hurt?: string;
  /** It is one of the day's board: which day's, whether it is a rare one, its load in a word or two and what of it is seen on the roof, and the season it brings along. */
  board?: { day: number; rare: boolean; brief: string; look: Look; season?: Season };
}

/**
 * What has to be reached for each of the three marks, the best first:
 *   clock      seconds, from driving off, out of the ring it was loaded in (jobs.ts, OFF), to standing in the other one
 *   careful    how whole the load is, 0 to 1. The best one also asks for it before the kettle boils (`bell`)
 *   sideways   clean slides
 *   trouble    the worth of what was brought down before the bell (`bell`): a pot is 1, a barrel 2, a cart 5, a lean-to 12
 *
 * `careful` to `quick` are the bench's drivers: slow, ordinary, and fast but clean. Against the clock the best mark is by
 * `quick`, the second by `steady`, and the third by `careful` on the slower of the ways there are: whoever brings it in
 * one piece, never over 60, has one whichever way was taken. (Turning the car round before setting out costs nothing, so no
 * mark allows for it; but the eel's two better ones have two seconds more, since it is the first of these there is, and
 * whoever brings the bowls first has the way behind him there, in a narrow street.) Sideways, the best mark is what the bench's own slider comes to, who is no artist. Trouble is by one who drives at things: in the harbour a greedy one brings down 84 to 195 on
 * his way round, most often about 110, one who aims at things half the time about 60, and one who only takes what stands in
 * his way 34. (The carp's marks are for the hairpins. Its bell is late enough for the thousand gates as well: by them it
 * is 1,600 m, and the bench's `level`, who slows down for each bend, is at the door after 80 seconds with nine tenths of the
 * water; by the hairpins after 53.)
 */
export const MARKS: Record<WrittenJob, [number, number, number]> = {
  bowls: [0.94, 0.8, 0.5],
  eel: [27, 32, 58],
  umbrellas: [4, 2, 1],
  market: [130, 65, 25],
  ice: [53, 62, 125],
  letter: [4, 2, 1],
  candle: [42, 46, 123],
  storm: [120, 60, 30],
  rake: [7, 4, 2],
  carp: [0.9, 0.75, 0.5],
  eggs: [51, 58, 113],
};

/** What a mark asks for, in a few words. */
export function asksFor(job: ValleyJob, mark: 0 | 1 | 2): string {
  const n = job.marks![mark];
  if (job.kind === 'clock') return `under ${clock(n)}`;
  if (job.kind === 'sideways') return n === 1 ? 'one clean slide' : `${n} clean slides`;
  if (job.kind === 'trouble') return `${n} pots’ worth`;
  return `${Math.round(n * 100)}% ${job.unit ?? 'whole'}${mark === 0 ? `, by ${clock(job.bell!)}` : ''}`;
}

/** What each mark pays, as a share of the price, and what is paid when none is reached. */
export const SHARES = [1, 0.75, 0.5, 0.2] as const;

/**
 * WHAT A DELIVERY PAYS THE SECOND TIME. The prices are weighed by the whole trip, so they are paid in full for the whole
 * trip: the first time in any case, and after that whenever he has come to the load by himself (`jobs.ts`, `cameBy`).
 * Whoever is put back at it, by Again or by Jobs, has left out the longer half of the trip: he is paid this share of
 * what it was worth, and all of what he did better than ever before. Until then the eggs alone, over and over, paid five
 * times as much a minute as the whole round.
 */
export const AGAIN = 0.15;
export function paysAgain(worth: number, before: number): { sum: number; better: number; trip: number } {
  const better = Math.max(0, worth - before);
  const sum = Math.min(worth, better + Math.round((worth * AGAIN) / 100) * 100);
  return { sum, better, trip: sum - better };
}

/** Trouble that is still over there when the bell rings: what it is called, and the note, if enough was brought down and if it was not. */
export const TOO_LATE = { word: 'Too late', notes: ['The bell rang and you were still over there. Lovely work, though.', 'The bell rang, and nobody has noticed a thing.'] } as const;

export const VALLEY_JOBS: ValleyJob[] = [
  {
    name: 'bowls', kind: 'careful', tag: 'CAREFUL', title: 'Eleven tea bowls and one more', load: 'Twelve tea bowls',
    says: 'The castle owns eleven good bowls and one it will blame on you. Slow over the five arches.',
    from: { called: 'the potter’s', x: 7, z: -128 }, to: { called: 'the castle kitchen', x: -11, z: -758 }, goal: 'the kitchen', faces: { x: 0, z: -1 }, part: 'Over the river', after: 0, bell: 40,
    rule: 'Paid by how whole it is. Knocks hurt it, and so do the arches taken fast. For all three marks, be there before the kettle boils at 0:40.', gone: 'That was the last of the bowls.', poor: 'More pieces than bowls now.',
    pays: 14000, slide: 0, tender: 1.2, hour: 'day', marks: MARKS.bowls,
    words: ['Not a chip', 'Nothing that shows', 'It will mend', 'A box of pieces'],
    notes: ['Twelve! And I had already chosen whom to shout at.', 'I shall say it is the new style.'],
  },
  {
    name: 'eel', kind: 'clock', tag: 'HOT', title: 'Grilled eel, still annoyed', load: 'A box of grilled eel',
    says: 'Straight off the coals on Cloth Street, and wanted in the post town while the skin still crackles.',
    from: { called: 'the eel grill', x: 135, z: -706 }, to: { called: 'the bathhouse', x: -7, z: -118 }, goal: 'the bathhouse', faces: { x: -1, z: 0 }, part: 'Over the river', after: 0,
    pays: 15000, slide: 0, tender: 0.4, hour: 'dusk', marks: MARKS.eel,
    words: ['Burns the tongue', 'Steaming', 'Warm', 'Gone cold'],
    notes: ['Burnt my mouth. Same again tomorrow, please.', 'The cat has asked me to thank you.'], hurt: 'Hot, yes. But {} of it is on the road somewhere.',
  },
  {
    name: 'umbrellas', kind: 'sideways', tag: 'SIDEWAYS', title: 'Forty wet umbrellas', load: 'Forty umbrellas',
    says: 'Fresh oil dries in the wind, first one side and then the other. So kindly go sideways.',
    from: { called: 'the umbrella maker', x: -151, z: -221 }, to: { called: 'the cloth hall', x: -246, z: -718 }, goal: 'the cloth hall', faces: { x: 1, z: 0 }, part: 'Over the river', after: 0,
    pays: 4000, slide: 3000, most: 6, tender: 0.3, hour: 'day', marks: MARKS.umbrellas,
    words: ['Bone dry', 'Dry on both sides', 'Dry on one side', 'Dripping'],
    notes: ['Dry on both sides, and three of them are dizzy.', 'I have hung the wet ones over the stairs. Mind your hat.'],
  },
  {
    name: 'market', kind: 'trouble', tag: 'TROUBLE', title: 'Room for Gonbei’s pickles', load: '',
    says: 'The city market has no room for his stall. Make some, and be back over the river before the bell.',
    from: { called: 'Paper Street', x: -278, z: -585 }, to: { called: 'Gonbei’s step', x: -10, z: -327 }, goal: 'Gonbei’s step', faces: { x: 1, z: 0 }, part: 'City market', after: 0, bell: 60, counts: { x: [-3000, 3000], z: [-3000, -500], out: 'Over the river' },
    rule: 'A barrel is two pots, a cart five, a stall’s roof twelve. The bell over the river is at 1:00.', short: 'Hardly a dent yet. The market is back over the river.',
    pays: 18000, slide: 0, tender: 1, hour: 'day', marks: MARKS.market,
    words: ['Flat as a mat', 'Room for a dance', 'Room for a stall', 'Hardly a dent'],
    notes: ['I went to look. So much room! There is a jar for you on the step.', 'I have a small stall. It will be a very small stall.'],
  },
  {
    name: 'ice', kind: 'clock', tag: 'YOUR WAY', title: 'A mountain in a box', load: 'A block of mountain ice',
    says: 'Over the five arches, or round by the sea? The carters have argued it for years. The ice is leaving either way.',
    from: { called: 'the ice house', x: 434, z: -120 }, to: { called: 'the fish hall', x: 554, z: -616 }, goal: 'the fish hall', faces: { x: 0, z: -1 }, part: 'Over the river', after: 0,
    pays: 24000, slide: 0, tender: 0.35, hour: 'day', marks: MARKS.ice,
    words: ['Frost still on it', 'Cold and square', 'More or less a block', 'Water, mostly'],
    notes: ['Still square! The fish would thank you, if they were up to it.', 'I ordered ice. I shall write down “soup”.'], hurt: 'Cold, yes. But {} of it is chips.',
  },
  {
    name: 'storm', kind: 'trouble', tag: 'WEATHER', title: 'The storm that never came', load: '',
    says: 'His letter to the lord says that a storm took the whole stock. There has been no storm. Be the storm.',
    from: { called: 'the store on Quay Street', x: 939, z: -1146 }, to: { called: 'his house on Fan Island', x: 1184, z: -1060 }, goal: 'Fan Island', faces: { x: 0, z: -1 }, part: 'Harbour', after: 2, bell: 90, counts: { x: [430, 1010], z: [-1420, -560], out: 'On the island' },
    rule: 'Harbour only: a barrel is two pots, a cart five, a stall’s roof twelve. The bell is at 1:30.', short: 'Hardly a breeze yet. The harbour is back over the bridge.',
    pays: 37000, slide: 0, tender: 1, hour: 'day', marks: MARKS.storm,
    words: ['A famous storm', 'A proper gale', 'A stiff breeze', 'Some drizzle'],
    notes: ['Terrible weather. I had to change the date on the letter.', 'I have written “light wind”. He will not like it.'],
  },
  {
    name: 'candle', kind: 'clock', tag: 'STILL LIT', title: 'A candle’s length', load: 'A lit temple lantern',
    says: 'The old lord reads by temple light until it goes out. It was lit before anyone thought of asking you.',
    from: { called: 'the gate on Moss Lane', x: 421, z: -1508 }, to: { called: 'the old lord’s door', x: -540, z: -1542 }, goal: 'the old lord', faces: { x: -0.69, z: 0.72 }, part: 'Temple quarter', after: 3,
    pays: 32000, slide: 0, tender: 0.4, hour: 'dusk', marks: MARKS.candle,
    words: ['A whole chapter', 'Four pages', 'One long sentence', 'Dark'],
    notes: ['I have found out who did it. I shall read on, to see whether he is sorry.', 'It went out at the best part. It always does.'], hurt: 'Still lit. But {} of the paper is torn, and it is windy tonight.',
  },
  {
    name: 'letter', kind: 'sideways', tag: 'LOUDLY', title: 'A very important letter', load: 'An empty box',
    says: 'Nobody has written to him for two years. Kindly arrive loudly, past all the neighbours.',
    from: { called: 'the barracks on Spear Street', short: 'the barracks', x: -554, z: -825 }, to: { called: 'his gate on Saddle Street', x: -545, z: -1325 }, goal: 'Saddle Street', faces: { x: 1, z: 0 }, part: 'Samurai quarter', after: 4,
    pays: 4000, slide: 4500, most: 6, tender: 0.15, hour: 'day', marks: MARKS.letter,
    words: ['All of them looked', 'Shutters opened', 'One dog barked', 'Slipped under the gate'],
    notes: ['Everybody asked who it was from. I said I could not possibly say.', 'I heard you. I am told that the neighbours were out.'],
  },
  {
    name: 'eggs', kind: 'clock', tag: 'BOILING', title: 'Twelve eggs, still cooking', load: 'A basket of eggs, steaming',
    says: 'They went into the spring raw. The guest at the lake wants them soft, and did not say how far it was.',
    from: { called: 'the steaming field', x: -935, z: -1148 }, to: { called: 'the hut on Mirror Lake', x: -2100, z: -890, alone: true }, goal: 'the lake', faces: { x: -1, z: 0 }, part: 'Hot springs', after: 5,
    pays: 42000, slide: 0, tender: 0.4, hour: 'day', marks: MARKS.eggs,
    words: ['Soft as asked', 'Soft in the middle', 'Good for a journey', 'Twelve small stones'],
    notes: ['Perfect. How did you know when to stop?', 'I have put one under the short leg of the table.'], hurt: 'In time. But {} of them are scrambled.',
  },
  {
    name: 'carp', kind: 'careful', tag: 'LEVEL', title: 'A carp with opinions', load: 'A tub of water, with a carp',
    says: 'Forty years old, for the temple pond. It has been told that it is straight on all the way.',
    from: { called: 'the tea house on the shrine road', short: 'the shrine road tea house', x: -1313, z: 512, alone: true }, to: { called: 'the tea house below the temple', x: -1780, z: 852, alone: true }, goal: 'the tea house', faces: { x: -1, z: 0 }, part: 'Shrine mountain', after: 6, bell: 85, rings: 'the tea',
    rule: 'Paid by how much water is left. Hard corners and hard stops spill it, and so do knocks. For all three marks, be there before the tea is poured at 1:25.', gone: 'There is no water left. It is looking at you.', poor: 'It says that this was not straight on.', unit: 'of the water', spills: 9,
    pays: 39000, slide: 0, tender: 0.8, hour: 'day', marks: MARKS.carp,
    words: ['Not a ripple', 'It has remarks', 'It wants your name', 'Mostly tub'],
    notes: ['It has gone straight to the best corner of the pond. It says you may come again.', 'It is telling the others about you now.'],
  },
  {
    name: 'rake', kind: 'sideways', tag: 'ON THE SAND', title: 'The salt maker’s rake', load: 'A broken rake',
    says: 'His rake is broken and the sand wants turning. He has seen you corner, and thinks you will do.',
    from: { called: 'the salt maker', x: 982, z: 826 }, to: { called: 'the rake mender', x: 1076, z: 841 }, first: { called: 'Slide here', goal: 'the dunes', x: 1186, z: 1190 }, goal: 'the mender', faces: { x: 1, z: 0 }, part: 'The coast', after: 7, sand: true,
    rule: 'On the dunes, south of the village: hold each slide for a moment, and never twice in one place.',
    pays: 5000, slide: 5500, most: 8, tender: 0.2, hour: 'day', marks: MARKS.rake,
    words: ['Raked to the sea', 'Good straight furrows', 'A scratch', 'Just driven on'],
    notes: ['Best I have seen it. I shall not mend the rake.', 'It will do for half the salt.'],
  },
];
/** The ones that are to be had when so many deliveries have been done; one that has been done before, or is in hand, always is. */
export const openedBy = (done: number, too: (job: ValleyJobName) => boolean = () => false): ValleyJob[] => VALLEY_JOBS.filter((job) => job.after <= done || too(job.name));
/** What opens the next one, in a plain sentence; nothing when all are open. */
export function nextOpens(open: ValleyJob[], done: number): string {
  const next = VALLEY_JOBS.filter((job) => !open.includes(job)).sort((a, b) => a.after - b.after)[0];
  if (!next) return '';
  const left = Math.max(1, next.after - done);
  return `${left === 1 ? 'One more delivery' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][left] ?? left} more deliveries`}, whichever you like, and there is work further out: the ${next.part.replace(/^The /, '').toLowerCase()}.`;
}
export const valleyJob = (name: string): ValleyJob | undefined => VALLEY_JOBS.find((job) => job.name === name) ?? (name.startsWith('day:') ? boardJob(name) : undefined);
