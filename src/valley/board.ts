import type { Bests } from './jobsBest';
import type { ValleyJob } from './jobsList';
import { clock } from './clock';
import { LEGS, TRIPS } from './boardLegs';
import { loadNamed, LOADS, type BoardLoad, type Sort } from './boardLoads';
import { placeNamed, type District, type Place } from './boardPlaces';

/**
 * THE DAY'S BOARD (docs/garage.md): five deliveries a day besides the eleven written ones, the same five for everybody
 * and others tomorrow. Each is a load with its words (boardLoads.ts), one of the ways it goes, and the two or three doors
 * on that way (boardPlaces.ts).
 *
 * NOTHING ABOUT A DAY IS KEPT BUT WHAT WAS DONE. The five are dealt from the date by dice that always fall the same way,
 * and a delivery's name says all there is to know of it: `day:20813:plates:potter>steaminn`. So one that was taken before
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
  // (Slides, and the seconds they took.)
  if (kind === 'slides') return { marks: [a, Math.max(2, Math.ceil(a / 2)), 1], seconds: b };
  // (What a greedy one brings down, and the seconds he had.)
  return { marks: [nearest(a, 5), nearest(a * 0.5, 5), nearest(a * 0.22, 5)], seconds: b };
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
  if (!about || !leg || !/^\d+$/.test(day) || more !== undefined || !about.ways.includes(way) || stops.some((stop) => !stop)) return undefined;
  const [from, to] = [stops[0]!, stops.at(-1)!];
  const { sort, by, past, words, notes, hurt, unit, gone, poor, look, rare, season, counts, half } = about;
  const { marks, seconds, bell } = asked(sort, by, leg);
  const kind = KIND[sort === 'doors' ? by! : sort];
  const worth = nearest((((TRIPS[way.split('>')[0]]?.[0] ?? 30) + (counts ? about.bell! * 0.85 : seconds) + (TRIPS[way.split('>').at(-1)!]?.[1] ?? 30) + AT_A_DOOR * stops.length) / 60) * A_MINUTE * (rare ? RARE : 1), 1000);
  const most = kind === 'sideways' ? marks[0] + 2 : undefined;
  const arriving = worth >= 30000 ? 5000 : 4000;
  const slide = most ? nearest((worth - arriving) / most, 500) : 0;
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
/** Everything that can be dealt. */
interface Card {
  key: string;
  load: string;
  group: Sort;
  from: District;
  stops: string[];
  rare: boolean;
  dusk: boolean;
  /** Where it begins and ends, for the order of the five. */
  at: [Place, Place];
}
let pack: Card[] | null = null;
const cards = (): Card[] =>
  (pack ??= (Object.entries(LOADS) as Array<[string, BoardLoad]>).flatMap(([load, { sort, rare, dusk, ways }]) =>
    ways.filter((way) => LEGS[`${load}:${way}`]).map((way): Card => {
      const stops = way.split('>');
      return { key: `${load}:${way}`, load, group: sort, from: placeNamed(stops[0])!.district, stops, rare: !!rare, dusk: !!dusk, at: [placeNamed(stops[0])!, placeNamed(stops.at(-1)!)!] };
    }),
  ));

/** Dice that fall the same way for everybody. */
function dice(...seed: number[]): () => number {
  let a = seed.reduce((sum, n) => Math.imul(sum ^ n, 0x9e3779b1) ^ (sum >>> 13), 0x51f15e);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const FIVE = 5;
/** The days are dealt one after another from the first on, since each has to know what the days before it had; and after so many the same days come round again. */
const ROUND = 720;
const FIRST = 20800;
/** A load is not seen again for so many days, the same place not the next day, and a rare one so long after another. At most so many of a day are done in the evening. */
const RESTS = 8;
const RARE_RESTS = 5;
const DUSKS = 2;
const GROUPS: Sort[] = ['wreck', 'doors', 'level', 'slides', 'whole', 'clock'];
const hands: Card[][] = [];
/** One of the six sorts has the day off: each of them once in six days, in an order that changes. */
function offOn(i: number): Sort {
  const roll = dice(7, Math.floor(i / GROUPS.length));
  const order = [...GROUPS];
  for (let k = order.length - 1; k; k--) {
    const j = Math.floor(roll() * (k + 1));
    [order[k], order[j]] = [order[j], order[k]];
  }
  return order[i % GROUPS.length];
}
function handOf(i: number): Card[] {
  // (What is near in time: the days before it, and at the end of the round the first ones, which come after it.)
  const near = (n: number) => (n >= 0 ? hands[n] : undefined) ?? [];
  const lately = new Map<string, number>();
  for (let k = RESTS * 4; k > 0; k--) for (const { load } of near(i - k)) lately.set(load, k);
  for (let k = 1; k < RESTS; k++) if (i + k >= ROUND) for (const { load } of near(i + k - ROUND)) lately.set(load, k);
  const lastWay = new Map<string, string>();
  for (let k = RESTS * 4; k > 0; k--) for (const { load, key } of near(i - k)) lastWay.set(load, key);
  const besides = new Set([...near(i - 1), ...(i === ROUND - 1 ? near(0) : [])].flatMap(({ stops }) => stops));
  const seen = new Map<string, number>();
  for (let k = 7; k > 0; k--) for (const { from } of near(i - k)) seen.set(from, k);
  let rareAgo = RARE_RESTS + 3;
  for (let k = RARE_RESTS + 2; k > 0; k--) if (near(i - k).some(({ rare }) => rare)) rareAgo = k;
  for (let k = 1; k <= RARE_RESTS; k++) if (i + k >= ROUND && near(i + k - ROUND).some(({ rare }) => rare)) rareAgo = k;
  const off = offOn(i);
  for (let tries = 0; ; tries++) {
    const roll = dice(i, tries, 3);
    const hand: Card[] = [];
    for (const group of GROUPS) {
      if (group === off) continue;
      // (If it should not come out after many tries, what is least missed is let go of first.)
      const able = cards().filter((c) =>
        c.group === group && !hand.some((h) => h.from === c.from || h.stops.some((stop) => c.stops.includes(stop)))
        && ((lately.get(c.load) ?? 99) >= RESTS || tries > 400) && (lastWay.get(c.load) !== c.key || tries > 150)
        && (!c.stops.some((stop) => besides.has(stop)) || tries > 250)
        && (!c.rare || (rareAgo > RARE_RESTS && !hand.some((h) => h.rare))) && (!c.dusk || hand.filter((h) => h.dusk).length < DUSKS));
      if (!able.length) break;
      // (What has not been seen for longest is likeliest, load and district; and a rare one is due once its time is over.)
      const weighs = able.map((c) => Math.min(30, lately.get(c.load) ?? 30) ** 1.5 * (seen.get(c.from) ?? 8) * (c.rare ? 2.2 : 1));
      let at = roll() * weighs.reduce((a, b) => a + b, 0);
      hand.push(able[Math.max(0, weighs.findIndex((w) => (at -= w) < 0))]);
    }
    if (hand.length === FIVE) return inARound(hand);
    if (tries > 900) return inARound([...hand, ...cards().filter((c) => !hand.includes(c))].slice(0, FIVE));
  }
}
/** Each begins as near as may be to where the one before it ends, and the first near the red gate. */
function inARound(hand: Card[]): Card[] {
  const left = [...hand];
  const out: Card[] = [];
  let [x, z] = [0, 300];
  while (left.length) {
    const far = ({ at: [{ door }] }: Card) => Math.hypot(door.x - x, door.z - z);
    const next = left.reduce((a, b) => (far(b) < far(a) ? b : a));
    left.splice(left.indexOf(next), 1);
    out.push(next);
    ({ x, z } = next.at[1].door);
  }
  return out;
}
const cardsOn = (day: number): Card[] => {
  const i = (((day - FIRST) % ROUND) + ROUND) % ROUND;
  while (cards().length >= FIVE * 4 && hands.length <= i) hands.push(handOf(hands.length));
  return hands[i] ?? [];
};
/** The five of this day, in the order in which they open. */
export const fiveOf = (day: number): BoardName[] => cardsOn(day).map(({ key }): BoardName => `day:${day}:${key}`);

/**
 * FROM UNDER THE STONE: when a day's five are done, one more lies under the flat stone at the gate, and when that is done
 * another, for as long as somebody asks. They are dealt like the five, from the date and from how many have been taken:
 * none of a load that is on the board today or was yesterday, and the one after another from another district.
 */
export function stoneOf(day: number, n: number): BoardName {
  const not = new Set([...cardsOn(day), ...cardsOn(day - 1)].map(({ load }) => load));
  let last: Card | null = null;
  for (let k = 0; ; k++) {
    const roll = dice(day, k, 11);
    let able = cards().filter((c) => !not.has(c.load) && !c.rare && c.from !== last?.from && c.group !== last?.group);
    // (Whoever has taken them all begins again with those of the first ones that are furthest from the last.)
    if (!able.length) not.clear(), (able = cards().filter((c) => c.from !== last?.from && c.load !== last?.load));
    last = able[Math.floor(roll() * able.length)];
    not.add(last.load);
    if (k === n) return `day:${day}:${last.key}`;
  }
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
