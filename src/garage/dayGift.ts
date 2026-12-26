import { boardOn, dayNow, dayOf, FIVE, isBoard } from '../valley/board';
import { readBests } from '../valley/jobsBest';
import { DECOR, decorNamed, yen, type DecorName } from './goods';
import type { Save } from './save';

/**
 * WHAT THERE IS FOR DOING ALL FIVE OF A DAY (valley/board.ts): one thing for the garage that is not his yet, another one
 * each day and named on the board beforehand; and once he has all of those, a sum of money. It is an extra and nothing
 * else: no day is counted, none has to follow another, and whoever leaves some of them has been paid for the ones he did.
 */
const MONEY = 15000;
/** (What costs more than this in the shop is something to save up for, and stays that.) */
const UP_TO = 20000;
/** So many days are remembered as given: a clock that is set back does not bring the same gift twice. */
const DAYS = 90;

/** What there is for this day: one of the garage's things, or money; nothing if it has been given already. */
export function dayGift(save: Save, known: ReadonlySet<DecorName>, day: number): { name: DecorName | null; sum: number; title: string } | null {
  if (save.days.includes(day)) return null;
  const able = DECOR.filter((d) => d.price && d.price <= UP_TO && !d.rare && known.has(d.name) && !save.decor.includes(d.name) && !save.owed?.gifts.includes(d.name));
  if (!able.length) return { name: null, sum: MONEY, title: yen(MONEY) };
  const { name } = able[((day * 48271) % 2147483647) % able.length];
  return { name, sum: 0, title: decorNamed(name)!.title };
}
/** Whether this delivery was the last of its day's five; then the day is written down as given, and what there was for it is said. */
export function giftFor(save: Save, known: ReadonlySet<DecorName>, name: string): { name: DecorName | null; sum: number } | null {
  if (!isBoard(name)) return null;
  const day = dayOf(name);
  const { five, done } = boardOn(readBests(), Infinity, day);
  const gift = done === FIVE && five.some((each) => each === name) ? dayGift(save, known, day) : null;
  if (gift) save.days = [...save.days, day].slice(-DAYS);
  return gift;
}
/** For the board's head: what is still to be had today, in its own name. */
export const giftToday = (save: Save, known: ReadonlySet<DecorName>, day = dayNow()): string => dayGift(save, known, day)?.title ?? '';
