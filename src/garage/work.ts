import { SHARES, VALLEY_JOBS, type ValleyJob, type ValleyJobName } from '../valley/jobsList';
import { clock } from '../valley/clock';
import { JOBS, yen, type DecorName, type Job } from './goods';

/**
 * The work there is on the garage's computer. It is the valley's (valley/jobsList.ts), since the door opens onto the
 * valley. The town of before, with its people, their errands and the watch, waits until the people are built properly: it
 * is still there with `&world=town` on the page's address, and then the work is the town's own (goods.ts).
 */
export const OLD_TOWN = typeof location !== 'undefined' && new URLSearchParams(location.search).get('world') === 'town';

/** What somebody in the valley gives, the first time one of the two better marks is reached. */
const KEEPSAKES: Partial<Record<ValleyJobName, DecorName>> = { bowls: 'bowl', eel: 'lantern', umbrellas: 'sandals' };

/** What a load is called among others, in the note at home. */
const SHORT: Record<ValleyJobName, string> = { bowls: 'tea bowls', eel: 'grilled eel', umbrellas: 'umbrellas', market: 'making room at the market', ice: 'mountain ice', letter: 'a loud letter', candle: 'a lit lantern', storm: 'a storm', rake: 'raked sand', carp: 'the carp', eggs: 'soft eggs' };
export const inShort = (name: ValleyJobName): string => SHORT[name];

/** What it is, from where to where; what it pays; and what can go wrong with it. */
function linesOf(job: ValleyJob): string[] {
  return [`${job.load || 'No load'}, from ${job.from.called} to ${job.to.called}`, ...paysOf(job), ...(job.kind === 'careful' || job.kind === 'trouble' ? [] : [RULES[job.kind]!])];
}
const RULES: Partial<Record<ValleyJob['kind'], string>> = {
  sideways: 'Knocks cost you',
  clock: 'The clock starts with your wheels. Too late pays a fifth, and knocks cost you',
};
function paysOf(job: ValleyJob): string[] {
  if (job.kind === 'careful') return [`Up to ${yen(job.pays)}. ${job.rule}`];
  if (job.kind === 'sideways') return [`${yen(job.slide)} a clean slide, up to ${job.most}`, `${yen(job.pays)} for arriving`];
  const marks = job.marks!.map((mark, k) => `${job.words[k]}: ${job.kind === 'clock' ? `under ${clock(mark)}` : `${mark} pots’ worth`}, ${yen(job.pays * SHARES[k])}`);
  return job.rule && job.kind === 'trouble' ? [...marks, job.rule] : marks;
}

export const WORK: Job[] = OLD_TOWN
  ? JOBS
  : VALLEY_JOBS.map((job) => ({
      name: job.name, kind: job.kind, title: job.title, load: job.load, to: `${job.to.called}, from ${job.from.called}`, door: {}, who: '', tag: job.tag, asks: job.says,
      pays: job.pays, slide: job.slide, most: job.most, tender: job.tender, hour: job.hour, water: false, keepsake: KEEPSAKES[job.name] ?? null, marks: job.marks, lines: linesOf(job),
    }));
/** Every job there ever was: what a save may speak of. */
export const EVER: string[] = [...JOBS, ...VALLEY_JOBS].map((job) => job.name);
