import type { Bests } from './jobsBest';
import type { ValleyJob } from './jobsList';
import { clock } from './clock';
import { LEGS, TRIPS } from './boardLegs';
import { DAYS, FIRST, WAYS } from './boardDays';
import { loadNamed, type BoardLoad, type Sort } from './boardLoads';
import { placeNamed, type District } from './boardPlaces';

/**
 * THE DAY'S BOARD (docs/garage.md): five deliveries a day besides the eleven written ones, the same five for everybody
 * and others tomorrow. Each is a load with its words (boardLoads.ts), one of the ways it goes, and the two or three doors
 * on that way (boardPlaces.ts).
 *
 * NOTHING ABOUT A DAY IS KEPT BUT WHAT WAS DONE. The five are the date's (boardDays.ts), and a
 * delivery's name says all there is to know of it: `day:20813:plates:potter>steaminn`. So one that was taken before
 * midnight is still the same one after it and counts for its own day, a clock that is set back only shows an earlier
 * day's five as they were left, and there is nothing that could be out of date.
 *
 * WHAT IS ASKED AND WHAT IT PAYS IS MEASURED, on the real roads by the bench's drivers in the car as it was found
 * (boardLegs.ts, which scripts/runs/valley_board.js writes). A way that has not been measured is not dealt.
 */
export type BoardName = `day:${string}`;
export const isBoard = (name: string): name is BoardName => name.startsWith('day:');

const DAY = 864e5;
/** The day by the clock on his wall, as a number that grows by one at his own midnight. */
export function dayNow(at = new Date()): number {
  const day = Math.floor(Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) / DAY);
  // (A clock that says nothing sensible has some day all the same.)
  return Number.isFinite(day) ? day : 0;
}
export const dayOf = (name: string): number => Number(name.split(':')[1]);
/** "26 December". */
export const dateOf = (day: number): string => new Date(day * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

// ---- One of them, from its name.
/** What a minute of the whole trip pays, out of the gate to the load, to its door and home, driven by the bench's ordinary driver: in the middle of what the written ones pay by the same count. And how much more a rare one is worth. */
const A_MINUTE = 9300;
const RARE = 1.35;
/** Seconds of a trip that are not driving: stopping in a ring, and setting off again. */
const AT_A_DOOR = 4;
/** How much later than the drivers each mark still is had, against the clock: as jobsList.ts has it. And the bell of a careful one, by whoever minds the load. */
const LATER = [1.06, 1.06, 1.1];
const BELL = 1.12;
const nearest = (n: number, to: number) => Math.max(to, Math.round(n / to) * to);
/** For the run that measures: a way with no figures yet is given some, so that it can be driven at all. */
export const draft = { on: false };

/** What is measured of a way, by its sort. The first is the way the street leads out of its ring, in degrees, the second its length in metres. */
function asked(sort: Sort, by: 'whole' | 'clock' | undefined, leg: number[]): { marks: [number, number, number]; seconds: number; bell?: number } {
  const [, , a, b, c] = leg;
  const kind = sort === 'doors' ? by! : sort;
  // (The three drivers, slow, ordinary and quick.)
  if (kind === 'clock') return { marks: [Math.ceil(c * LATER[0]), Math.ceil(b * LATER[1]), Math.ceil(a * LATER[2])], seconds: b };
  // (Whoever minds the load: his time. What was left of it is there to be looked at, and is asked for by the run.)
  if (kind === 'whole') return { marks: [0.94, 0.8, 0.5], seconds: a, bell: Math.ceil(a * BELL) };
  if (kind === 'level') return { marks: [0.9, 0.75, 0.5], seconds: a, bell: Math.ceil(a * BELL) };
  // (Slides: never more than five for the best mark, nor closer together than one in 230 m, for whoever likes to go round a corner in between. And the seconds, without what he needed to come off a wall.)
  const best = Math.min(5, a, Math.max(3, Math.floor(leg[1] / 230)));
  if (kind === 'slides') return { marks: [best, Math.ceil(best / 2), 1], seconds: Math.min(b, leg[1] / 15 + 6) };
  // (What the greediest of three brings down who all look for it, and the seconds he had. It is luck, too, what a cart takes with it: so the best mark is two thirds of that, and never more than a hundred.)
  const down = Math.min(100, a * 0.66);
  return { marks: [nearest(down, 5), nearest(down * 0.5, 5), nearest(down * 0.2, 5)], seconds: b };
}

const KIND = { whole: 'careful', level: 'careful', clock: 'clock', slides: 'sideways', wreck: 'trouble' } as const;
const made = new Map<string, ValleyJob | undefined>();
/** The delivery of this name; nothing if there is no such load or way any more, or none that was measured. */
export function boardJob(name: string): ValleyJob | undefined {
  if (!made.has(name) || draft.on) {
    // (There is one for each day and way that was ever asked for: it is not to grow for as long as the page is open.)
    if (made.size > 400) made.clear();
    made.set(name, makeJob(name as BoardName));
  }
  return made.get(name);
}
function makeJob(name: BoardName): ValleyJob | undefined {
  const [, day, load, way, more] = name.split(':');
  const about = loadNamed(load ?? '');
  const leg = LEGS[`${load}:${way}`] ?? (draft.on ? [0, 1000, 60, 60, 60] : undefined);
  const stops = (way ?? '').split('>').map(placeNamed);
  if (!about || !leg || !/^-?\d+$/.test(day) || more !== undefined || !about.ways.includes(way) || stops.some((stop) => !stop)) return undefined;
  const [from, to] = [stops[0]!, stops.at(-1)!];
  const { sort, by, past, words, notes, hurt, unit, gone, poor, look, rare, season, counts, half } = about;
  const { marks, seconds, bell } = asked(sort, by, leg);
  const kind = KIND[sort === 'doors' ? by! : sort];
  const worth = nearest((((TRIPS[way.split('>')[0]]?.[0] ?? 30) + (counts ? about.bell! * 0.85 : seconds) + (TRIPS[way.split('>').at(-1)!]?.[1] ?? 30) + AT_A_DOOR * stops.length) / 60) * A_MINUTE * (rare ? RARE : 1), 1000);
  // (Sideways, what it is worth is had with the slides of the best mark; one more is paid for besides.)
  const most = kind === 'sideways' ? marks[0] + 1 : undefined;
  const arriving = worth >= 30000 ? 5000 : 4000;
  const slide = most ? nearest((worth - arriving) / marks[0], 500) : 0;
  const middle = stops.length > 2 ? stops[1]! : null;
  const turn = (leg[0] * Math.PI) / 180;
  return {
    name, kind, tag: about.tag, title: about.title, load: about.load, says: `${about.says} ${to.waits}`,
    from: from.door, to: to.door, goal: to.goal, part: from.part, after: 0, faces: { x: -Math.sin(turn), z: -Math.cos(turn) },
    ...(middle && { first: { ...middle.door, goal: middle.goal, how: 'stop' as const, half } }),
    ...(past && { first: { ...past, how: 'pass' as const } }),
    ...(bell && { bell }), ...(counts && { bell: about.bell, counts }), ...(kind === 'careful' && { rings: `${clock(bell!)}` }),
    ...(kind !== 'clock' && kind !== 'sideways' && { rule: ruleOf(about, bell) }),
    ...(kind === 'careful' && { gone: gone ?? 'That was the last of it.', poor: poor ?? 'More pieces than anything else now.' }),
    ...(kind === 'trouble' && { short: `Hardly a dent yet. It has to be in ${counts!.there}.` }),
    ...(unit && { unit }), ...(sort === 'level' && { spills: 9 }), ...(most && { most }),
    pays: kind === 'sideways' ? arriving : worth, slide, tender: about.tender ?? (kind === 'clock' ? 0.4 : kind === 'sideways' ? 0.25 : sort === 'level' ? 0.8 : 1),
    hour: about.dusk ? 'dusk' : 'day', marks, words, notes, hurt,
    board: { day: Number(day), rare: !!rare, brief: about.brief, look: look ?? 'crate', season },
  };
}
function ruleOf({ sort, counts, bell: rings }: BoardLoad, bell?: number): string {
  if (sort === 'wreck') return `Only in ${counts!.there}: a barrel is two pots, a cart five, a stall’s roof twelve. The bell is at ${clock(rings!)}.`;
  const how = sort === 'level' ? 'Paid by how much is left. Hard corners and hard stops spill it, and so do knocks.' : 'Paid by how whole it is. Knocks hurt it, and so do arches taken fast.';
  return `${how} For all three marks, be there by ${clock(bell!)}.`;
}

// ---- The five of a day.
export const FIVE = 5;
/**
 * The five of this day, in the order in which they open: read off a list that is dealt once, for two years, and then
 * begins again (boardDays.ts). scripts/deal_board.mjs deals it, and says there what is asked of it: it has time to look for
 * days that no phone should have to spend on opening a list.
 */
export function fiveOf(day: number): BoardName[] {
  const days = DAYS.length / FIVE / 2;
  const at = (((day - FIRST) % days) + days) % days;
  return Array.from({ length: FIVE }, (_, k) => WAYS[parseInt(DAYS.slice((at * FIVE + k) * 2, (at * FIVE + k + 1) * 2), 36)])
    .map((key): BoardName => `day:${day}:${key}`)
    .filter((name) => !!boardJob(name));
}

/** Everything that can be dealt. */
interface Card {
  key: string;
  load: string;
  sort: Sort;
  from: District;
  rare: boolean;
}
let pack: Card[] | null = null;
const cards = (): Card[] =>
  (pack ??= Object.keys(LEGS).flatMap((key): Card[] => {
    const [load, way] = key.split(':');
    const about = loadNamed(load);
    const from = placeNamed(way.split('>')[0]);
    return about && from ? [{ key, load, sort: about.sort, from: from.district, rare: !!about.rare }] : [];
  }));
/** A die that falls the same way for everybody: from 0 to 1. */
function dice(...seed: number[]): number {
  let a = seed.reduce((sum, n) => Math.imul(sum ^ n, 0x9e3779b1) ^ (sum >>> 13), 0x51f15e);
  a = Math.imul(a ^ (a >>> 15), 1 | a);
  a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
let under: { day: number; those: Card[]; not: Set<string> } = { day: NaN, those: [], not: new Set() };
/**
 * FROM UNDER THE STONE: when a day's five are done, one more lies under the flat stone at the gate, and when that is done
 * another, for as long as somebody asks. They are dealt like the five, from the date and from how many have been taken:
 * none of a load that is on the board today or was yesterday, and the one after another from another district.
 */
export function stoneOf(day: number, n: number): BoardName {
  if (under.day !== day) under = { day, those: [], not: new Set([...fiveOf(day), ...fiveOf(day - 1)].map((name) => name.split(':')[2])) };
  const { those, not } = under;
  while (those.length <= n) {
    const last = those.at(-1);
    const roll = dice(day, those.length);
    const able = cards().filter((c) => !not.has(c.load) && !c.rare && c.from !== last?.from && c.sort !== last?.sort);
    // (Whoever has had them all begins with them again, but not the same way twice.)
    if (!able.length) {
      not.clear();
      able.push(...cards().filter((c) => c.from !== last?.from && !those.includes(c)));
      if (!able.length) return `day:${day}:${those[n % those.length].key}`;
    }
    const next = able[Math.floor(roll * able.length)];
    not.add(next.load);
    those.push(next);
  }
  return `day:${day}:${those[n].key}`;
}

// ---- What of it is to be had.
/** How many deliveries have to have been done, of whatever kind, before each of the five is on the board. */
export const OPENS = [4, 5, 7, 9, 11];
export interface Board {
  day: number;
  /** All five, in their order; and those of them that are to be had by now. */
  five: BoardName[];
  open: BoardName[];
  /** How many of the five have been done; and the ones from under the stone, of which the last is still to be done. */
  done: number;
  stones: BoardName[];
}
export const isDone = (bests: Bests, name: string): boolean => (bests[name as BoardName]?.times ?? 0) > 0;
/** The day's board for whoever has done so many deliveries and these. */
export function boardOn(bests: Bests, made: number, day = dayNow()): Board {
  const five = fiveOf(day);
  const done = five.filter((name) => isDone(bests, name)).length;
  const open = five.filter((name, i) => made >= OPENS[i] || !!bests[name]);
  const stones: BoardName[] = [];
  if (five.length && done === five.length) {
    // (More of one day than anybody will drive. Whatever a file says that was not written here ends somewhere, too.)
    do stones.push(stoneOf(day, stones.length));
    while (isDone(bests, stones.at(-1)!) && stones.length < 200);
  }
  return { day, five, open, done, stones };
}
/** What opens the next one of today's, in a sentence; nothing when all of them are there. */
export function moreToday({ five, open }: Board, made: number): string {
  if (open.length >= five.length || !five.length) return '';
  const left = Math.max(1, OPENS[open.length] - made);
  const waits = five.length - open.length;
  const deliveries = `${left === 1 ? 'one more delivery' : `${left} more deliveries`}`;
  if (!open.length) return `Every day there are five deliveries more. The first of them comes after ${deliveries}.`;
  return `${waits === 1 ? 'One more of today’s comes' : `${waits} more of today’s come${waits > 1 ? '' : 's'}, the next`} after ${deliveries}.`;
}
