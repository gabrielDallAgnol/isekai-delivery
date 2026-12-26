import { dateOf, FIVE, type Board } from './board';
import type { ValleyJob } from './jobsList';

/**
 * What the two lists of deliveries, the one on the road (jobsCards.ts) and the one on the garage's computer
 * (garage/computer.ts), say of the day's board, so that both say the same.
 */
/** The day, and what there is for doing all five; or, when they are done, where the one more comes from. */
export function boardHead({ day, done, five, gift }: Board & { gift: string }, tag: string): string {
  const says = done === FIVE && five.length ? 'All five done. One more lies under the stone.' : gift ? `All five: ${gift}` : '';
  return `<${tag}>${dateOf(day)}<span>${says}</span></${tag}>`;
}
/** Where a delivery goes besides its door: ' by way of the thousand gates', ', first to the incense maker, then'. */
export const boardAbout = ({ first }: ValleyJob): string => (first?.how === 'pass' ? `, ${first.called.charAt(0).toLowerCase()}${first.called.slice(1)},` : first?.how === 'stop' ? `, first to <b>${first.called}</b> and then` : '');
