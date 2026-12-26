// node scripts/board_legs.mjs what_the_runs_said.txt ...   Writes src/valley/boardLegs.ts from the lines that scripts/runs/valley_board.js says with &measure: the new figures in the place of the old, and those of ways that are no longer there left out.
import fs from 'node:fs';
const FILE = 'src/valley/boardLegs.ts';
const loads = fs.readFileSync('src/valley/boardLoads.ts', 'utf8');
const had = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
const read = (name) => Object.fromEntries([...(had.split(`export const ${name}`)[1] ?? '').split('\n};')[0].matchAll(/^ {2}'?([\w:>]+)'?: (\[[^\]]*\]),$/gm)].map(([, key, numbers]) => [key, JSON.parse(numbers)]));
const [legs, trips] = [read('LEGS'), read('TRIPS')];
for (const file of process.argv.slice(2))
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const [what, key, numbers] = line.split(' ');
    if (what === 'LEG') legs[key] = JSON.parse(numbers).map((n) => Math.round(n * 100) / 100);
    if (what === 'TRIP') trips[key] = JSON.parse(numbers).map(Math.round);
    // (Driven again, and not finished: it is no way any more.)
    if (what === 'NOLEG') delete legs[key];
  }
const ways = [...loads.matchAll(/^ {2}(\w+): \{\n([\s\S]*?)^ {2}\},$/gm)].flatMap(([, load, about]) => [...(about.match(/ways: \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(([, way]) => `${load}:${way}`));
const places = [...new Set(ways.flatMap((key) => key.split(':')[1].split('>')))].sort();
fs.writeFileSync(
  FILE,
  `/**
 * WHAT THE WAYS OF THE DAY'S BOARD COME TO, by the bench's drivers in the car as it was found: written by
 * scripts/board_legs.mjs from what scripts/runs/valley_board.js says with &measure, and by nobody's hand.
 */
/** From the red gate to each place and from there home, in seconds, as the ordinary driver takes a road of that length. */
export const TRIPS: Record<string, [out: number, home: number]> = {
${places.filter((name) => trips[name]).map((name) => `  ${name}: [${trips[name].join(', ')}],`).join('\n')}
};
/**
 * Each way: which way its street leads out of the ring, in degrees as the car's heading has them; its metres by road; and
 * then, against the clock, the seconds of the careful, the ordinary and the quick driver; for what has to arrive whole or
 * level, the seconds of one who minds it, and how much of it he had left; sideways, the clean slides of the bench's
 * slider and his seconds; and of trouble, what a greedy one brought down, his seconds, and what one did who took only
 * what stood in his way.
 */
export const LEGS: Record<string, number[]> = {
${ways.filter((key) => legs[key]).map((key) => `  '${key}': [${legs[key].join(', ')}],`).join('\n')}
};
`,
);
console.log(`${ways.filter((key) => legs[key]).length} of ${ways.length} ways, ${places.filter((name) => trips[name]).length} of ${places.length} places. Without figures: ${ways.filter((key) => !legs[key]).join(' ') || 'none'}`);
