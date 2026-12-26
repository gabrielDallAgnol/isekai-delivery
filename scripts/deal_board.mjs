// node scripts/deal_board.mjs what_the_runs_said.txt ...   Writes the two files of the day's board that nobody writes by hand: src/valley/boardLegs.ts, the figures of its ways, from the lines that scripts/runs/valley_board.js says with &measure (new ones in the place of the old, those of ways that are no longer there left out); and src/valley/boardDays.ts, which five there are on which day, two years of them. Without a file it only deals; with --figures among them it writes only the first of the two.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

/** The board's own words and places, read from where they are written. */
const { LOADS, placeNamed } = await (async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'board-'));
  const file = path.join(dir, 'board.mjs');
  await build({ stdin: { contents: "export { LOADS } from './src/valley/boardLoads'; export { placeNamed } from './src/valley/boardPlaces';", resolveDir: '.' }, bundle: true, format: 'esm', outfile: file, logLevel: 'error' });
  const code = await import(pathToFileURL(file));
  fs.rmSync(dir, { recursive: true });
  return code;
})();

// ---- The figures.
const FILE = 'src/valley/boardLegs.ts';
const had = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
const read = (name) => Object.fromEntries([...(had.split(`export const ${name}`)[1] ?? '').split('\n};')[0].matchAll(/^ {2}'?([\w:>]+)'?: (\[[^\]]*\]),$/gm)].map(([, key, numbers]) => [key, JSON.parse(numbers)]));
const [legs, trips] = [read('LEGS'), read('TRIPS')];
for (const file of process.argv.slice(2).filter((name) => name !== '--figures'))
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const [what, key, numbers] = line.split(' ');
    if (what === 'LEG') legs[key] = JSON.parse(numbers).map((n) => Math.round(n * 100) / 100);
    if (what === 'TRIP') trips[key] = JSON.parse(numbers).map(Math.round);
    // (Driven again, and not finished, or not as it should be: it is no way any more.)
    if (what === 'NOLEG') delete legs[key];
  }
const ways = Object.entries(LOADS).flatMap(([load, about]) => about.ways.map((way) => `${load}:${way}`));
const places = [...new Set(ways.flatMap((key) => key.split(':')[1].split('>')))].sort();
const able = ways.filter((key) => legs[key]);
fs.writeFileSync(
  FILE,
  `/**
 * WHAT THE WAYS OF THE DAY'S BOARD COME TO, by the bench's drivers in the car as it was found: written by
 * scripts/deal_board.mjs from what scripts/runs/valley_board.js says with &measure, and by nobody's hand.
 */
/** From the red gate to each place and from there home, in seconds, as the ordinary driver takes a road of that length. */
export const TRIPS: Record<string, [out: number, home: number]> = {
${places.filter((name) => trips[name]).map((name) => `  ${name}: [${trips[name].join(', ')}],`).join('\n')}
};
/**
 * Each way: which way its street leads out of the ring, in degrees as the car's heading has them; its metres by road; and
 * then, against the clock, the seconds of the careful, the ordinary and the quick driver; for what has to arrive whole or
 * level, the seconds of one who minds it, and how much of it he had left; sideways, the clean slides of the better of two
 * sliders and his seconds; and of trouble, what the greediest of three brought down, and his seconds.
 */
export const LEGS: Record<string, number[]> = {
${able.map((key) => `  '${key}': [${legs[key].join(', ')}],`).join('\n')}
};
`,
);
console.log(`${able.length} of ${ways.length} ways, ${places.filter((name) => trips[name]).length} of ${places.length} places. Without figures: ${ways.filter((key) => !legs[key]).join(' ') || 'none'}`);
if (process.argv.includes('--figures')) process.exit();

// ---- The days.
/**
 * WHAT IS ASKED OF THE DAYS. Of one: five different sorts of the six, from five of the seven districts, no place twice, at
 * most two of them in the evening and at most one rare one. Of their order: no load again within RESTS days, no place of
 * the day before, no way that load went the last time (one that has only one way rests ONLY_RESTS days instead), a rare one no sooner than RARE_RESTS days after another. And over
 * all of them, every load and every way about as often as the others of its sort. The last days are neighbours of the
 * first ones, since the same two years come round again: there a load rests only SEAM days, or the ring would not close.
 */
const [DAYS, FIRST, RESTS, ONLY_RESTS, RARE_RESTS, DUSKS, SEAM] = [730, 20800, 7, 14, 5, 2, 4];
const SORTS = ['wreck', 'doors', 'level', 'slides', 'whole', 'clock'];
/** Each day one of the six sorts has the day off, and in twelve days it is these: those oftener of which there are fewer loads. */
const OFF = ['doors', 'doors', 'doors', 'doors', 'level', 'level', 'whole', 'whole', 'wreck', 'wreck', 'clock', 'slides'];
let seed = 20261226;
const roll = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const cards = able.map((key, index) => {
  const [load, way] = key.split(':');
  const stops = way.split('>');
  const { sort, rare, dusk } = LOADS[load];
  const [from, to] = [placeNamed(stops[0]), placeNamed(stops.at(-1))];
  return { index, key, load, sort, rare: !!rare, dusk: !!dusk, others: able.filter((each) => each.startsWith(`${load}:`)).length > 1, stops, from: from.district, at: [from.door, to.door] };
});
const dealt = [];
const [usedLoad, usedWay, usedFrom] = [{}, {}, {}];
const count = (hand, by) => {
  for (const c of hand) for (const [used, name] of [[usedLoad, c.load], [usedWay, c.key], [usedFrom, c.from]]) used[name] = (used[name] ?? 0) + by;
};
let off = [];
let [undone, stuck, furthest] = [0, 0, 0];
for (let i = 0; i < DAYS; i++) {
  const day = (n) => dealt[(n + DAYS) % DAYS] ?? [];
  // (Which days are near this one, before it and, at the end, after it.)
  const near = new Map();
  for (let k = 1; k <= 30; k++) for (const d of [day(i - k), k < SEAM ? day(i + k) : []]) for (const c of d) if (!near.has(c.load)) near.set(c.load, { k, key: c.key });
  const besides = new Set([...day(i - 1), ...day(i + 1)].flatMap((c) => c.stops));
  let rareNear = false;
  for (let k = 1; k <= RARE_RESTS; k++) if ([...day(i - k), ...day(i + k)].some((c) => c.rare)) rareNear = true;
  if (!off.length) off = [...OFF].sort(() => roll() - 0.5);
  const free = off.pop();
  let best = null;
  for (let go = 0, found = 0; go < 1500 && found < 60; go++) {
    const hand = [];
    let cost = 0;
    for (const sort of SORTS.filter((s) => s !== free).sort(() => roll() - 0.5)) {
      const may = cards.filter((c) => c.sort === sort && !(near.get(c.load)?.k < RESTS) && !(near.get(c.load)?.key === c.key && (c.others || near.get(c.load).k < ONLY_RESTS)) && !c.stops.some((s) => besides.has(s)) && !hand.some((h) => h.from === c.from || h.stops.some((s) => c.stops.includes(s))) && !(c.rare && (rareNear || hand.some((h) => h.rare))) && !(c.dusk && hand.filter((h) => h.dusk).length >= DUSKS));
      if (!may.length) break;
      // (The least used of a few that the dice point at.)
      const costs = (c) => (usedLoad[c.load] ?? 0) * 1 + (usedWay[c.key] ?? 0) * 0.7 + (usedFrom[c.from] ?? 0) * 0.04;
      const some = Array.from({ length: 5 }, () => may[Math.floor(roll() * may.length)]).sort((a, b) => costs(a) - costs(b));
      hand.push(some[0]);
      cost += costs(some[0]);
    }
    if (hand.length < 5) continue;
    found++;
    if (!best || cost < best.cost) best = { hand, cost };
  }
  if (best && i > furthest) (furthest = i), (stuck = 0);
  if (!best) {
    // (No five go together after those: the last few days are dealt again, and fall otherwise.)
    // (The longer it does not get past one place, the more of them.)
    stuck++;
    if (++undone > 9000) throw new Error(`day ${i}: no five go together. There are too few ways of one sort`);
    const back = Math.min(i, 1 + (undone % 5) + Math.min(12, Math.floor(stuck / 12)));
    for (const hand of dealt.splice(i - back, back)) count(hand, -1);
    i -= back + 1;
    continue;
  }
  count(best.hand, 1);
  // Each begins as near as may be to where the one before it ends, and the first near the red gate.
  const round = [];
  let here = { x: 0, z: 300 };
  while (best.hand.length) {
    const far = (c) => Math.hypot(c.at[0].x - here.x, c.at[0].z - here.z);
    const next = best.hand.reduce((a, b) => (far(b) < far(a) ? b : a));
    best.hand.splice(best.hand.indexOf(next), 1);
    round.push(next);
    here = next.at[1];
  }
  dealt.push(round);
}
const text = dealt.flat().map((c) => c.index.toString(36).padStart(2, '0')).join('');
fs.writeFileSync(
  'src/valley/boardDays.ts',
  `/**
 * WHICH FIVE THERE ARE ON WHICH DAY, for ${DAYS} days, after which they come round again: dealt by scripts/deal_board.mjs,
 * which says what is asked of them, and by nobody's hand. DAYS has two letters for each delivery, its place in WAYS
 * counted in the ten digits and the alphabet; the first ten letters are the day FIRST (board.ts, dayNow).
 */
export const FIRST = ${FIRST};
export const WAYS: string[] = [
${able.map((key) => `  '${key}',`).join('\n')}
];
export const DAYS =
${text.match(/.{1,150}/g).map((line) => `  '${line}'`).join(' +\n')};
`,
);
const least = (used) => Object.entries(used).sort((a, b) => a[1] - b[1]);
const ends = (used) => `${least(used).slice(0, 3).map((e) => e.join(' ')).join(', ')} ... ${least(used).slice(-3).map((e) => e.join(' ')).join(', ')}`;
console.log(`${DAYS} days dealt. Loads: ${ends(usedLoad)}. Ways: ${ends(usedWay)}. From: ${least(usedFrom).map((e) => e.join(' ')).join(', ')}. Rare: ${dealt.flat().filter((c) => c.rare).length}. (${undone} times it had to go back.)`);
