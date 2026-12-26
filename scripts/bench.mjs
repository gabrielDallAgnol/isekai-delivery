#!/usr/bin/env node
/**
 * The test bench from a command: what the cars, the parts and the jobs come to, measured by driving the game's own
 * car with no page and no world. What it means is in docs/bench.md; the page with pictures is `npm run dev`, `/?bench`.
 *
 *   npm run bench                  everything below, one after another
 *   npm run bench -- cars          each car as found and with every part at each stage
 *   npm run bench -- parts         each part on its own, and what the best car loses without it
 *   npm run bench -- jobs          how long each job takes each driver in each car, and marks to set by it
 *   npm run bench -- handling      whether the car does what the hands asked: slides started, kept and ended, and corners, for every part and ECU preset
 *   npm run bench -- courses       the valley's roads that are driven for their driving: each driver's time, what each slider's points come to, and the marks
 *   npm run bench -- streets       the two sideways deliveries, slid through the valley's own streets forty-five times by thumb and keys: as found and with every part at each stage (`streets all`: each part alone and each ECU preset as well, four minutes)
 *   npm run bench -- streets record   record those streets again, after something in them has moved (needs a browser)
 *   npm run bench -- roads         record the game's roads again, after moving a road, a building or a door (needs a browser)
 *   npm run bench -- page out.html the page as one file that opens anywhere
 *   ... drift                      in the drift handling and not the street one
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const words = process.argv.slice(2);
const easy = !words.includes('drift');
const [what = 'all', where] = words.filter((w) => w !== 'drift');
const SAVED = 'src/bench/roads.json';
/** The valley's streets for the sideways deliveries, packed: only the bench reads them, and no page of the game carries them. */
const STREETS = 'src/bench/streets.json';

/** A mark of the files that lay the roads out: another mark, and the roads may be others. */
function layout() {
  const hash = crypto.createHash('sha1');
  for (const file of [...['bays', 'breaking', 'builder', 'land', 'landmarks', 'pass', 'plan', 'props', 'things', 'walks'].map((f) => `src/town/${f}.ts`), 'src/garage/doors.ts', 'public/art/house/walls.jpg', 'public/land/usui.json']) hash.update(fs.readFileSync(file));
  return hash.digest('hex').slice(0, 12);
}

/** What a run file on the real page says: its line of JSON. */
const recorded = (switches, port, file) => new Promise((resolve, reject) => {
  const run = spawn(process.execPath, ['scripts/play.mjs', switches, `run=scripts/runs/${file}.js`], { env: { ...process.env, PLAY_PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
  let said = '';
  run.stdout.on('data', (d) => (said += d));
  run.on('error', reject);
  run.on('exit', (code) => {
    const line = said.split('\n').find((l) => l.startsWith('{'));
    if (code || !line) reject(new Error(`the roads were not recorded (${switches})`));
    else resolve(JSON.parse(line));
  });
});

async function roads() {
  const [town, pass] = await Promise.all([recorded('?town&blind&people=0&animals=0', 5196, 'bench_roads'), recorded('?pass&blind&animals=0', 5197, 'bench_roads')]);
  fs.writeFileSync(SAVED, `${JSON.stringify({ from: layout(), town, pass })}\n`);
  console.log(`${SAVED}: ${town.roads.length} roads of the town, ${Object.keys(town.jobs).length} jobs, ${Object.keys(town.errands).length} errands, and the pass`);
}

async function streets() {
  const kept = await recorded('?valley&quality=low&blind&record', process.env.PLAY_PORT ?? 5198, 'valley_jobs');
  fs.writeFileSync(STREETS, `${JSON.stringify({ gz: zlib.gzipSync(JSON.stringify(kept), { level: 9 }).toString('base64') })}\n`);
  console.log(`${STREETS}: ${Object.keys(kept).join(' and ')}, ${Math.round(fs.statSync(STREETS).size / 1024)} KB`);
}

async function page(out) {
  const { build } = await import('esbuild');
  const made = await build({ stdin: { contents: "import { startBenchLab } from './src/labs/benchLab'; startBenchLab();", resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8' });
  const code = made.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Isekai Delivery test bench</title>
<meta name="claude:search" content="Test bench for the cars of a driving game: race two setups of the car round the game's roads seen from above, compare their speed, measure what every tuning part does, change a part's numbers and see the effect, and set mission times from how fast the car can go. A dyno, telemetry and balancing tool.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;800&display=swap">
</head>
<body>
<script>${code}</script>
</body>
</html>
`;
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, html);
  console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
}

/** Rows of words, in columns: the first to the left and the rest to the right. */
function table(head, rows) {
  const all = [head, ...rows].map((r) => r.map(String));
  const wide = head.map((_, i) => Math.max(...all.map((r) => r[i].length)));
  const line = (r) => r.map((c, i) => (i ? c.padStart(wide[i]) : c.padEnd(wide[i]))).join('  ');
  console.log([line(all[0]), wide.map((w) => '-'.repeat(w)).join('  '), ...all.slice(1).map(line)].join('\n'));
}
const plus = (v, n = 1) => `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(n)}`;
const title = (text) => console.log(`\n${text}\n`);

async function report() {
  const { createServer } = await import('vite');
  const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  try {
    const load = (file) => server.ssrLoadModule(`/src/bench/${file}.ts`);
    const { RECORDED, UNRECORDED } = await load('roads');
    const { MEASURES } = await load('pad');
    const { SKILLS } = await load('driver');
    const R = await load('reports');
    const { HEAT } = await server.ssrLoadModule('/src/garage/goods.ts');
    if (RECORDED !== layout()) console.log('NOTE: the files that lay out the town have changed since its roads were recorded. If a road, a building or a door moved: npm run bench -- roads');
    if (UNRECORDED.length) console.log(`NOTE: new or moved since the roads were recorded, and not measured rightly: ${UNRECORDED.join(', ')}. Run: npm run bench -- roads`);
    console.log(`${easy ? 'Street' : 'Drift'} handling. The rating: the coupe as found, in street handling, is 100; higher is quicker. Under ${R.SHAKE} is noise.`);

    if (what === 'all' || what === 'cars') {
      const rows = R.all(R.carsReport(easy));
      title('CARS: as found, and with every part at each stage');
      table(['', ...rows.map((r) => `${r.car} ${r.stage || 'found'}`)], [
        ['Rating', ...rows.map((r) => r.rated.rating.toFixed(1))],
        ['Parts cost', ...rows.map((r) => r.price.toLocaleString('en-GB'))],
        ...MEASURES.map((m) => [`${m.title}, ${m.unit}`, ...rows.map((r) => r.pad[m.name].toFixed(m.digits))]),
        ...Object.keys(rows[0].rated.roads).map((road) => [`${road}, s`, ...rows.map((r) => r.rated.roads[road].toFixed(1))]),
      ]);
    }
    if (what === 'all' || what === 'parts') {
      const it = R.all(R.partsReport('coupe', easy));
      title(`PARTS: each on its own on the car as found (${it.found.rated.rating.toFixed(1)}), and against the car with everything (${it.best.rating.toFixed(1)})`);
      table(['Part', 'price', 'what it is for', 'better by', 'rating', 'best car without it'], it.rows.map((r) => [`${r.kind.title} ${r.stage}: ${r.part.title}`, r.part.price.toLocaleString('en-GB'), MEASURES.find((m) => m.name === R.MEANT_FOR[r.kind.name]).title, `${plus(r.better)}%`, plus(r.adds), r.stage === 3 ? plus(-it.without[r.kind.name]) : '']));
      const odd = it.rows.filter((r) => r.odd.length);
      console.log(odd.length ? `\nLook at these:\n${odd.map((r) => `  ${r.kind.title} ${r.stage}: ${r.odd.join('; ')}`).join('\n')}` : '\nNothing odd.');
    }
    if (what === 'all' || what === 'handling') {
      const { FEELS } = await load('handling');
      const rows = R.all(R.handlingReport('coupe', easy));
      title('HANDLING: whether it does what the hands asked, on keys (a dot: within a hair of the car as found)');
      const found = rows[0].feel;
      const cell = (r, f) => (r !== rows[0] && Math.abs(r.feel[f.name] - found[f.name]) < Math.abs(found[f.name]) * 0.02 ? '.' : r.feel[f.name].toFixed(f.digits));
      table(['', ...FEELS.map((f) => f.name)], rows.map((r) => [r.title, ...FEELS.map((f) => cell(r, f))]));
      console.log(`\n${FEELS.map((f) => `  ${f.name.padEnd(8)} ${f.title}, ${f.unit}`).join('\n')}`);
    }
    if (what === 'streets') {
      const { streetsReport } = await load('streets');
      const kept = JSON.parse(zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(STREETS, 'utf8')).gz, 'base64')));
      title('THE SIDEWAYS DELIVERIES: slides that count, of so many goes the mean; how whole the load comes, and in how many seconds');
      let first = true;
      const cell = (m) => `${m.slides.toFixed(2)} ${Math.round(m.whole * 100)}% ${m.seconds.toFixed(1)}`;
      for (const row of streetsReport(kept, where === 'all' ? 'all' : 'stages')) {
        if (first) console.log(''.padEnd(26) + row.of.map((o) => `${o.name}, ${o.hands}`.padEnd(20)).join('') + 'slides, all four');
        first = false;
        console.log(row.title.padEnd(26) + row.of.map((o) => cell(o.mean).padEnd(20)).join('') + row.of.reduce((sum, o) => sum + o.mean.slides, 0).toFixed(1));
      }
    }
    if (what === 'all' || what === 'courses') {
      const { clocked, slide, slideBest, SLIDERS } = await load('courses');
      const { allAt, plain } = await load('rig');
      const { coursesOf } = await server.ssrLoadModule('/src/valley/coursesLine.ts');
      const { markOf } = await server.ssrLoadModule('/src/valley/coursesRun.ts');
      const { readValleyLand } = await server.ssrLoadModule('/src/valley/valleyLand.ts');
      const land = readValleyLand(new Uint8Array(zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync('public/land/valley.json', 'utf8')).gz, 'base64'))));
      const mark = (marks, figure, less) => ['gold', 'silver', 'bronze', 'none'][markOf(marks, figure, less)];
      const builds = [['as found', plain()], ['every part at stage 1', { ...plain(), stages: allAt(1) }], ['every part at stage 3', { ...plain(), stages: allAt(3) }]].map(([name, build]) => [name, { ...build, easy }]);
      for (const [name, build] of builds) {
        title(`ROADS TO DRIVE WELL, ${name}: the clock, seconds, and the mark each driver earns (! touched the road's edge)`);
        table(['', 'metres', 'marks', ...SKILLS.map((k) => k.name)], coursesOf(land).map((c) => [c.def.name, Math.round(c.to - c.from), c.def.clock.join(' / '), ...SKILLS.map((k) => {
          const { seconds, clean } = clocked(build, c, k.name);
          return `${seconds.toFixed(1)}${clean ? '' : '!'} ${mark(c.def.clock, seconds, true)}`;
        })]));
        title(`ROADS TO DRIVE WELL, ${name}: the slide, points; and somebody who swings her from side to side all the way`);
        table(['', 'bends', 'marks', ...Object.keys(SLIDERS), 'weaves'], coursesOf(land).map((c) => [c.def.name, c.many, c.def.slide.join(' / '), ...Object.keys(SLIDERS).map((k) => {
          const { points } = slideBest(build, c, k);
          return `${Math.round(points)} ${mark(c.def.slide, points, false)}`;
        }), Math.round(slide(build, c, 'good', 1, undefined, true).points)]));
      }
    }
    if (what === 'all' || what === 'jobs') {
      const rows = R.all(R.jobsReport('coupe', easy));
      title('JOBS: seconds, for each driver in the car as found, and in the best one');
      const s = (v) => (Number.isFinite(v) ? v.toFixed(1) : 'never');
      table(['', 'metres', ...SKILLS.map((k) => k.name), ...SKILLS.map((k) => `${k.name}, best car`)], rows.map((r) => [r.route.name, Math.round(r.route.length), ...[0, 3].flatMap((stage) => SKILLS.map((k) => s(r.times[stage][k.name])))]));
      title('AGAINST THE CLOCK: the marks as they are, who earns what, and marks reckoned from the best possible time');
      for (const r of rows.filter((row) => row.job.marks)) {
        console.log(`${r.route.name}: marks now ${r.job.marks.join(' / ')} s. For a fair test in the car as found ${R.marksFrom(r, 0).join(' / ')}; with every part at stage 1 ${R.marksFrom(r, 1).join(' / ')}, 2 ${R.marksFrom(r, 2).join(' / ')}, 3 ${R.marksFrom(r, 3).join(' / ')}`);
        table(['', ...SKILLS.map((k) => k.title)], [0, 1, 2, 3].map((stage) => [stage ? `every part at stage ${stage}` : 'as found', ...SKILLS.map((k) => `${s(r.times[stage][k.name])} ${HEAT[R.earns(r.job.marks, r.times[stage][k.name])].name}`)]));
        console.log('');
      }
    }
  } finally {
    await server.close();
  }
}

if (what === 'roads') await roads();
else if (what === 'streets' && where === 'record') await streets();
else if (what === 'page') await page(where ?? 'scratch/bench.html');
else if (['all', 'cars', 'parts', 'handling', 'jobs', 'courses', 'streets'].includes(what)) await report();
else {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, ''));
  process.exit(1);
}
