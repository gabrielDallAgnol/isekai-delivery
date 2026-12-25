import { KETTLE, SHARES, VALLEY_JOBS, type ValleyJob, type ValleyJobName } from '../valley/jobsList';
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

function linesOf(job: ValleyJob): string[] {
  if (job.kind === 'careful') return [`${yen(job.pays)} if nothing breaks; the best mark is before the kettle boils, at ${clock(KETTLE)}`];
  if (job.kind === 'sideways') return [`${yen(job.slide)} a clean slide, up to ${job.most}`, `${yen(job.pays)} for arriving`];
  return job.marks!.map((mark, k) => `${job.words[k]}: ${job.kind === 'clock' ? `under ${clock(mark)}` : `${mark} pots’ worth`}, ${yen(job.pays * SHARES[k])}`);
}

export const WORK: Job[] = OLD_TOWN
  ? JOBS
  : VALLEY_JOBS.map((job) => ({
      name: job.name, kind: job.kind, title: job.title, load: job.load, to: `${job.to.called}, from ${job.from.called}`, door: {}, who: '', tag: job.tag, asks: job.says,
      pays: job.pays, slide: job.slide, most: job.most, tender: job.tender, hour: job.hour, water: false, keepsake: KEEPSAKES[job.name] ?? null, marks: job.marks, lines: linesOf(job),
    }));
/** Every job there ever was: what a save may speak of. */
export const EVER: string[] = [...JOBS, ...VALLEY_JOBS].map((job) => job.name);
