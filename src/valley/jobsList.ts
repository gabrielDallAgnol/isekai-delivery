import type { Paid } from '../garage/delivery';
import type { Job } from '../garage/goods';

/**
 * The valley's deliveries: five, all over the river, from the post town into the city and back again. Each one starts
 * about where the one before it ends. There is nobody at either end yet: a load waits in a ring on the ground, is
 * handed in at a door where a kite flies, and whoever took it leaves a note on the door.
 *
 * THE MARKS ARE MEASURED, NOT GUESSED, by scripts/runs/valley_jobs.js: the bench's own drivers take the page's own car
 * down each way. What they came to stands with each job below, in seconds, for the found car. When a street has got
 * something new standing in it, run that again and set MARKS by what it says.
 */
export type ValleyJobName = 'bowls' | 'eel' | 'umbrellas' | 'market' | 'ice';

/** A door: what it is called, in a few words, and about where its front is. The nearest house front to that is it (jobsPlace.ts). */
export interface Door {
  called: string;
  x: number;
  z: number;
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
  /** Where it goes, in one word or two, for the line that is read while driving. */
  goal: string;
  /** The way along the street the car is put at the start, along x and z. */
  faces: { x: number; z: number };
  hour: Job['hour'];
  /** What each mark is called, the best first, and what it is called when none is reached. */
  words: [string, string, string, string];
  /** The note on the door: for the two better marks, and for less. */
  notes: [string, string];
}

/**
 * What has to be reached for each of the three marks, the best first:
 *   clock      seconds, from the first turn of the wheels to standing in the ring
 *   careful    how whole the load is, 0 to 1. The best one also asks for it before the kettle boils (KETTLE)
 *   sideways   clean slides
 *   trouble    the worth of what was brought down before the bell (BELL): a pot is 1, a barrel 2, a cart 5, a lean-to 12
 *
 * `careful` to `quick` are the bench's drivers: slow, ordinary, and fast but clean. Against the clock the best mark is by
 * `quick`, the second by `steady`, and the third by `careful` on the slower of the ways there are: whoever brings it in
 * one piece, never over 60, has one whichever way was taken.
 */
export const MARKS: Record<ValleyJobName, [number, number, number]> = {
  bowls: [0.94, 0.8, 0.5],
  eel: [26, 31, 57],
  umbrellas: [4, 2, 1],
  market: [130, 65, 25],
  ice: [54, 64, 121],
};
/** The careful job's kettle, and the bell that ends the trouble, seconds from the start. */
export const KETTLE = 34;
export const BELL = 60;

/** What each mark pays, as a share of the price, and what is paid when none is reached. */
export const SHARES = [1, 0.75, 0.5, 0.2] as const;

/** Trouble that is still over there when the bell rings: what it is called, and the note, if room was made and if none was. */
export const TOO_LATE = { word: 'Too late', notes: ['The bell rang and you were still over there. Lovely work, though.', 'The bell rang, and there is still no room for me.'] } as const;

export const VALLEY_JOBS: ValleyJob[] = [
  {
    name: 'bowls', kind: 'careful', tag: 'CAREFUL', title: 'Eleven tea bowls and one more', load: 'Twelve tea bowls',
    says: 'The castle owns eleven good bowls and one it will blame on you. Slow over the five arches.',
    from: { called: 'the potter’s', x: 7, z: -128 }, to: { called: 'the castle kitchen', x: -11, z: -758 }, goal: 'the kitchen', faces: { x: 0, z: -1 },
    pays: 14000, slide: 0, tender: 1.2, hour: 'day', marks: MARKS.bowls,
    words: ['Not a chip', 'Nothing that shows', 'It will mend', 'A box of pieces'],
    notes: ['Twelve! And I had already chosen whom to shout at.', 'I shall say it is the new style.'],
  },
  {
    name: 'eel', kind: 'clock', tag: 'HOT', title: 'Grilled eel, still annoyed', load: 'A box of grilled eel',
    says: 'Straight off the coals on Cloth Street, and wanted in the post town while the skin still crackles.',
    from: { called: 'the eel grill', x: 135, z: -706 }, to: { called: 'the bathhouse', x: -7, z: -118 }, goal: 'the bathhouse', faces: { x: -1, z: 0 },
    pays: 18000, slide: 0, tender: 0.6, hour: 'dusk', marks: MARKS.eel,
    words: ['Burns the tongue', 'Steaming', 'Warm', 'Gone cold'],
    notes: ['Burnt my mouth. Same again tomorrow, please.', 'The cat has asked me to thank you.'],
  },
  {
    name: 'umbrellas', kind: 'sideways', tag: 'SIDEWAYS', title: 'Forty wet umbrellas', load: 'Forty umbrellas',
    says: 'Fresh oil dries in the wind, first one side and then the other. So kindly go sideways.',
    from: { called: 'the umbrella maker', x: -151, z: -221 }, to: { called: 'the cloth hall', x: -246, z: -718 }, goal: 'the cloth hall', faces: { x: 1, z: 0 },
    pays: 3000, slide: 2500, most: 6, tender: 0.4, hour: 'day', marks: MARKS.umbrellas,
    words: ['Bone dry', 'Dry on both sides', 'Dry on one side', 'Dripping'],
    notes: ['Dry on both sides, and three of them are dizzy.', 'I have hung the wet ones over the stairs. Mind your hat.'],
  },
  {
    name: 'market', kind: 'trouble', tag: 'TROUBLE', title: 'Room for Gonbei’s pickles', load: '',
    says: 'The city market has no room for his stall. Make some, and be back over the river before the bell.',
    from: { called: 'Paper Street', x: -278, z: -585 }, to: { called: 'Gonbei’s step', x: -10, z: -327 }, goal: 'Gonbei’s step', faces: { x: 1, z: 0 },
    pays: 20000, slide: 0, tender: 1, hour: 'day', marks: MARKS.market,
    words: ['Flat as a mat', 'Room for a dance', 'Room for a stall', 'Hardly a dent'],
    notes: ['I went to look. So much room! There is a jar for you on the step.', 'I have a small stall. It will be a very small stall.'],
  },
  {
    name: 'ice', kind: 'clock', tag: 'YOUR WAY', title: 'A mountain in a box', load: 'A block of mountain ice',
    says: 'Over the five arches, or round by the sea? The carters have argued it for years. The ice is leaving either way.',
    from: { called: 'the ice house', x: 434, z: -120 }, to: { called: 'the fish hall', x: 554, z: -616 }, goal: 'the fish hall', faces: { x: 0, z: -1 },
    pays: 26000, slide: 0, tender: 0.5, hour: 'day', marks: MARKS.ice,
    words: ['Frost still on it', 'Cold and square', 'More or less a block', 'Water, mostly'],
    notes: ['Still square! The fish would thank you, if they were up to it.', 'I ordered ice. I shall write down “soup”.'],
  },
];
export const valleyJob = (name: string): ValleyJob | undefined => VALLEY_JOBS.find((job) => job.name === name);
