import { doneIn, readBests, type Bests } from '../valley/jobsBest';
import { asksFor, nextOpens, openedBy, SHARES, VALLEY_JOBS, valleyJob, type ValleyJob, type ValleyJobName } from '../valley/jobsList';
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
  return [`${job.load || 'No load'}, from ${job.from.called} to ${job.to.called}`, ...paysOf(job), ...(job.kind === 'careful' || job.kind === 'trouble' ? [] : [job.rule ?? RULES[job.kind]!])];
}
const RULES: Partial<Record<ValleyJob['kind'], string>> = {
  sideways: 'Hold each slide for a moment and touch nothing. Knocks cost you',
  clock: 'The clock starts when you drive off. Knocks cost you, and so does being late',
};
function paysOf(job: ValleyJob): string[] {
  if (job.kind === 'careful') return [`Up to ${yen(job.pays)}. ${job.rule}`];
  if (job.kind === 'sideways') return [`${yen(job.slide)} a clean slide, up to ${job.most}, and ${yen(job.pays)} for arriving`];
  return job.rule && job.kind === 'trouble' ? [job.rule] : [];
}
/** The three marks of a job, with what is paid from each on, unless it is paid slide by slide: they stand side by side, which leaves a phone's screen room for the rest. */
const ratesOf = (job: ValleyJob): Array<[string, string]> | undefined =>
  job.kind === 'careful' ? ([0, 1, 2] as const).map((k) => [asksFor(job, k), `from ${yen(Math.round((job.pays * job.marks![k]) / 100) * 100)}`]) : job.kind === 'clock' || job.kind === 'trouble' ? job.marks!.map((mark, k) => [job.kind === 'clock' ? `Under ${clock(mark)}` : `${mark} pots`, yen(Math.round((job.pays * SHARES[k]) / 100) * 100)]) : undefined;

export const WORK: Job[] = OLD_TOWN
  ? JOBS
  : VALLEY_JOBS.map((job) => ({
      name: job.name, kind: job.kind, title: job.title, load: job.load, to: `${job.to.called}, from ${job.from.called}`, door: {}, who: '', tag: job.tag, asks: job.says,
      pays: job.pays, slide: job.slide, most: job.most, tender: job.tender, hour: job.hour, water: false, keepsake: KEEPSAKES[job.name] ?? null, marks: job.marks, lines: linesOf(job), rates: ratesOf(job),
    }));
/**
 * What is on the board now: the jobs that are to be had, the near ones first, as the valley itself has them
 * (valley/jobsList.ts, `after`); and what opens the next one, in a sentence. The town of before has all its work at once.
 */
export function board(taken: string | null): { jobs: Job[]; more: string; bests: Bests } {
  if (OLD_TOWN) return { jobs: WORK, more: '', bests: {} };
  const bests = readBests();
  const done = doneIn(bests);
  const open = openedBy(done, (name) => !!bests[name] || name === taken);
  return { jobs: WORK.filter((job) => open.some(({ name }) => name === job.name)), more: nextOpens(open, done), bests };
}
/** One that was not there from the start. */
export const isFurther = (job: Job): boolean => !OLD_TOWN && !!valleyJob(job.name)?.after;
export const partOf = (job: Job): string => (OLD_TOWN ? '' : (valleyJob(job.name)?.part ?? ''));
/** Every job there ever was: what a save may speak of. */
export const EVER: string[] = [...JOBS, ...VALLEY_JOBS].map((job) => job.name);
