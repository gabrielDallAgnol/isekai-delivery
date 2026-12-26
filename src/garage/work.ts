import { boardOn, isBoard, isDone, moreToday, type Board } from '../valley/board';
import { boardAbout } from '../valley/boardWords';
import { doneIn, readBests, type Bests } from '../valley/jobsBest';
import { asksFor, nextOpens, openedBy, SHARES, VALLEY_JOBS, valleyJob, type ValleyJob, type WrittenJob } from '../valley/jobsList';
import { clock } from '../valley/clock';
import { JOBS, yen, type DecorName, type Job } from './goods';

/**
 * The work there is on the garage's computer. It is the valley's (valley/jobsList.ts), since the door opens onto the
 * valley. The town of before, with its people, their errands and the watch, waits until the people are built properly: it
 * is still there with `&world=town` on the page's address, and then the work is the town's own (goods.ts).
 */
export const OLD_TOWN = typeof location !== 'undefined' && new URLSearchParams(location.search).get('world') === 'town';

/** What somebody in the valley gives, the first time one of the two better marks is reached. */
const KEEPSAKES: Partial<Record<WrittenJob, DecorName>> = { bowls: 'bowl', eel: 'lantern', umbrellas: 'sandals' };

/** What a load is called among others, in the note at home. */
const SHORT: Record<WrittenJob, string> = { bowls: 'tea bowls', eel: 'grilled eel', umbrellas: 'umbrellas', market: 'making room at the market', ice: 'mountain ice', letter: 'a loud letter', candle: 'a lit lantern', storm: 'a storm', rake: 'raked sand', carp: 'the carp', eggs: 'soft eggs' };
export const inShort = (name: string): string => SHORT[name as WrittenJob] ?? valleyJob(name)?.board?.brief ?? 'a delivery';

/** What it is, from where to where; what it pays; and what can go wrong with it. */
function linesOf(job: ValleyJob): string[] {
  return [`${job.load || 'No load'}, from ${job.from.called}${boardAbout(job)} to ${job.to.called}`, ...paysOf(job), ...(job.kind === 'careful' || job.kind === 'trouble' ? [] : [job.rule ?? RULES[job.kind]!])];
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

/** One of the valley's, as the garage has its jobs. */
const asWork = (job: ValleyJob): Job => ({
  name: job.name, kind: job.kind, title: job.title, load: job.load, to: `${job.to.called}, from ${job.from.called}`, door: {}, who: '', tag: job.tag, asks: job.says,
  pays: job.pays, slide: job.slide, most: job.most, tender: job.tender, hour: job.hour, water: false, keepsake: KEEPSAKES[job.name as WrittenJob] ?? null, marks: job.marks, lines: linesOf(job), rates: ratesOf(job),
});
export const WORK: Job[] = OLD_TOWN ? JOBS : VALLEY_JOBS.map(asWork);
/** The work of this name, one of the day's board among them, whatever day it is of (valley/board.ts). */
export function workNamed(name: unknown): Job | undefined {
  if (typeof name !== 'string') return undefined;
  const job = !OLD_TOWN && isBoard(name) ? valleyJob(name) : undefined;
  return job ? asWork(job) : WORK.find((j) => j.name === name);
}
/**
 * What is on the board now: the jobs that are to be had, the near ones first, as the valley itself has them
 * (valley/jobsList.ts, `after`); and what opens the next one, in a sentence. The town of before has all its work at once.
 */
export function board(taken: string | null): { jobs: Job[]; more: string; bests: Bests; today: Board | null; days: Job[]; waits: string } {
  if (OLD_TOWN) return { jobs: WORK, more: '', bests: {}, today: null, days: [], waits: '' };
  const bests = readBests();
  const done = doneIn(bests);
  const open = openedBy(done, (name) => !!bests[name] || name === taken);
  // (The day's, and what is under the stone; and one that has been taken, though its day is over.)
  const today = boardOn(bests, done);
  const names: string[] = [...today.open, ...today.stones];
  if (taken && isBoard(taken) && !names.includes(taken)) names.push(taken);
  const days = names.flatMap((name) => workNamed(name) ?? []);
  return { today, days, waits: moreToday(today, done), jobs: WORK.filter((job) => open.some(({ name }) => name === job.name)), more: nextOpens(open, done), bests };
}
/** How many there are that he has never done: for the sign at the desk. When there is none, all of them, as it always was. */
export function waiting(): number {
  const { jobs, days, bests } = board(null);
  return OLD_TOWN ? jobs.length : jobs.filter(({ name }) => !bests[name as WrittenJob]).length + days.filter(({ name }) => !isDone(bests, name)).length || jobs.length;
}
/** One that was not there from the start. */
export const isFurther = (job: Job): boolean => !OLD_TOWN && (isBoard(job.name) || !!valleyJob(job.name)?.after);
export const isRare = (job: Job): boolean => !!valleyJob(job.name)?.board?.rare;
export const partOf = (job: Job): string => (OLD_TOWN ? '' : (valleyJob(job.name)?.part ?? ''));
/** Every job there ever was: what a save may speak of. */
export const EVER: string[] = [...JOBS, ...VALLEY_JOBS].map((job) => job.name);
