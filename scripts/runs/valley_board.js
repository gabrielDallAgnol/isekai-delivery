// npm run play -- "?valley&quality=low&blind" run=scripts/runs/valley_board.js   The day's board (src/valley/board.ts, docs/garage.md): that what is written fits together, that two years of days are dealt as they should be (365 of them told of), that the page takes, shows, hands in and keeps the day's deliveries, over midnight and with a clock set back. It says "All checks hold." or what is wrong.
// On a slow machine it takes two goes: &part=words (what is written, the pay, the days) and &part=page (the rest).
// &sample=6 drives so many of the coming days' deliveries for real besides, each by a driver who minds what it asks for, and says which marks he had; &day=20900 begins at another day.
// After a new load or a new way in src/valley/boardLoads.ts, or when a road, a door or the car has changed: &measure&from=0&to=12 drives the ways of those numbers by the bench's drivers (some seconds each; there are about 170) and says a line for each; `&new` only those that have no figures yet. Gather what several runs said in one file, and `node scripts/deal_board.mjs that_file` writes src/valley/boardLegs.ts from it and deals the days anew: nobody writes either by hand. After a new place, &trips says how far each is from the red gate, in lines for the same file.
const asks = new URLSearchParams(location.search);
const { driverFor, skillNamed } = await import('/src/bench/driver.ts');
const { plain } = await import('/src/bench/rig.ts');
const { valleyJob, VALLEY_JOBS } = await import('/src/valley/jobsList.ts');
const board = await import('/src/valley/board.ts');
const { LOADS } = await import('/src/valley/boardLoads.ts');
const { PLACES, placeNamed } = await import('/src/valley/boardPlaces.ts');
const { LEGS, TRIPS } = await import('/src/valley/boardLegs.ts');
const { DT, REST, driversOn, wrap } = await import('/scripts/runs/lib/valley_drivers.js');
const { wayBy } = await import('/scripts/runs/lib/valley_ways.js');
const { drive, jobs, obstacles } = g;
const build = plain();
const { sliderFor, wreckerFor, roamerFor, minderFor } = driversOn(g, build);
const lines = [];
const ALL = Object.entries(LOADS).flatMap(([load, about]) => about.ways.map((way) => ({ load, about, way, key: `${load}:${way}` })));

// ---- Hands on the page's own car, in the page's own frame.
let hands = null;
const step = drive.step.bind(drive);
drive.step = (asked, dt) => step(hands ?? asked, dt);
const frames = (n) => {
  for (let i = 0; i < n; i++) g.step(DT, false);
};
const until = (so, seconds) => {
  for (let t = 0; t < seconds; t += DT) {
    if (so()) return true;
    g.step(DT, false);
  }
  return so();
};
const placesOf = (name) => (jobs.begin(name), jobs.state().places[name]);

/** Round everything that can break in a part of the valley, for as long as there is before the bell: always on to where the most still stands for the least way. */
function roundOf(job, from, to) {
  const { x, z } = job.counts;
  const piles = new Map();
  // (What stands in the streets is only there near the car.)
  for (let gx = x[0]; gx < x[1] + 40; gx += 64)
    for (let gz = z[0]; gz < z[1] + 40; gz += 64) {
      const at = g.land.roadAt(gx, gz, 40);
      if (!at) continue;
      g.place(at.road.x[at.i], at.road.z[at.i], 0);
      for (let k = 0; k < 3; k++) g.step(DT, false);
      for (const post of obstacles.nearPosts) {
        if (!post.soft || post.x < x[0] || post.x > x[1] || post.z < z[0] || post.z > z[1]) continue;
        const at = g.land.roadAt(post.x, post.z);
        if (!at) continue;
        const { road, i } = at;
        const key = `${road.name}:${Math.round(i / Math.max(1, Math.round(36 / Math.hypot(road.x[1] - road.x[0], road.z[1] - road.z[0]))))}`;
        const pile = piles.get(key) ?? piles.set(key, { x: road.x[i], z: road.z[i], those: new Set() }).get(key);
        pile.those.add(post);
      }
    }
  const stops = [from];
  let here = from;
  let nose = null;
  let left = job.bell * 11 - Math.hypot(to.x - from.x, to.z - from.z);
  while (piles.size) {
    let best = null;
    for (const [key, pile] of piles) {
      const far = Math.hypot(pile.x - here.x, pile.z - here.z) * 1.15;
      const home = Math.hypot(pile.x - to.x, pile.z - to.z) - Math.hypot(here.x - to.x, here.z - to.z);
      if (far + home > left) continue;
      // (Nobody likes to turn round in a lane.)
      const back = nose && (pile.x - here.x) * nose.x + (pile.z - here.z) * nose.z < 0 ? 60 : 0;
      const worth = pile.those.size / (far + 25 + back);
      if (!best || worth > best.worth) best = { key, pile, far, home, worth };
    }
    if (!best) break;
    left -= best.far + best.home;
    piles.delete(best.key);
    nose = { x: best.pile.x - here.x, z: best.pile.z - here.z };
    here = { x: best.pile.x, z: best.pile.z, past: true };
    stops.push(here);
  }
  return [...stops, to];
}

let seen = { name: '', ways: [] };
/** A whole delivery, by the page: taken, driven, handed in. */
function deliver(name, by) {
  g.part('dress')?.mend?.();
  const { from, to, first } = placesOf(name);
  const job = valleyJob(name);
  const pass = first && job.first.how === 'pass';
  const legs = job.kind === 'trouble' ? [seen.name === name ? [] : roundOf(job, from, to)] : pass ? [[from, { x: first.x, z: first.z, past: true }, to]] : first ? [[from, first], [first, to]] : [[from, to]];
  // (Looked at once for all who drive it: the streets are the same for each of them, and looking takes longer than driving.)
  if (seen.name !== name) seen = { name, ways: legs.map((stops) => wayBy(g, stops, { loose: job.kind === 'trouble' })) };
  const { ways } = seen;
  if (ways.includes(null)) return { name, by, done: false, why: 'no road leads there' };
  jobs.begin(name);
  drive.nitro = 0.6;
  frames(20);
  if (jobs.state().phase !== 'ready' || jobs.state().seconds) throw new Error(`${name}: it did not begin: ${jobs.state().phase}`);
  // (Everybody turns round first if he has to: the clock waits for that.)
  const { line } = ways[0];
  const ahead = line[Math.min(line.length - 1, 6)];
  const leads = Math.atan2(-(ahead.x - from.x), -(ahead.z - from.z));
  drive.heading = leads;
  const pilotFor = (route) => {
    route.name = name;
    route.swings = by === 'swings';
    if (asks.get('pace')) route.pace = Number(asks.get('pace'));
    return by === 'slides' || by === 'swings' ? sliderFor(route) : by === 'wrecker' ? wreckerFor(route, 0.34) : by === 'greedy' ? roamerFor(route, 0.34) : by === 'greedier' ? roamerFor(route, 0.55) : by === 'passer' ? roamerFor(route, 0.09) : by === 'minds' ? minderFor(route) : driverFor(build, route, skillNamed(by));
  };
  let leg = 0;
  let pilot = pilotFor(ways[0]);
  // (After the first door he may have the way behind him: he turns round between the houses, forward and back, as anybody has to.)
  let turning = null;
  const turned = () => {
    const { line: next } = ways[leg];
    const on = next[Math.min(next.length - 1, 5)];
    const left = wrap(Math.atan2(-(on.x - next[0].x), -(on.z - next[0].z)) - drive.heading);
    if (Math.abs(left) < 0.6) return null;
    turning.t += DT;
    // (Two metres forward, two metres back, at a walk: nobody touches a wall with a screen on the roof.)
    turning.gone += Math.abs(drive.speed) * DT;
    if (turning.gone > 1.9 || (turning.t > 1 && Math.abs(drive.speed) < 0.2)) turning = { back: !turning.back, t: 0, gone: 0 };
    const hand = -Math.sign(left);
    if (turning.back) return drive.speed > 0.3 ? { ...REST, brake: 1, steer: hand } : { ...REST, brake: drive.speed < -1.8 ? 0 : 0.5, steer: -hand };
    return drive.speed < -0.3 ? { ...REST, throttle: 0.8, steer: -hand } : { ...REST, throttle: drive.speed > 1.8 ? 0 : 0.4, steer: hand };
  };
  let [said, whole, still, backs, top, at] = [null, 1, 0, -2, 0, null];
  const knocks = [];
  for (let t = 0; t < 460; t += DT) {
    const turns = turning && turned();
    if (turning && !turns) (turning = null), (pilot = pilotFor(ways[leg]));
    hands = turns ?? pilot(drive);
    const goal = leg < legs.length - 1 ? first : to;
    const there = Math.hypot(drive.x - goal.x, drive.z - goal.z) < 3.4;
    still = Math.abs(drive.speed) < 0.7 && t > 2 && !there && !turning ? still + DT : 0;
    if (still > 0.8 && backs < -1.5) backs = 1.3;
    if ((backs -= DT) > 0) hands = { ...REST, brake: 1, steer: -hands.steer };
    g.step(DT, false);
    top = Math.max(top, drive.speed);
    said = jobs.state();
    if (said.phase === 'done' || said.phase === 'idle') break;
    // (The first door has had its half: on to the second.)
    if (leg < legs.length - 1 && !said.first) (leg += 1), (turning = { back: false, t: 0, gone: 0 });
    if (said.whole < whole - 0.004) knocks.push(`${Math.round(drive.x)},${Math.round(drive.z)}`);
    whole = said.whole;
    at = [Math.round(drive.x), Math.round(drive.z)];
  }
  hands = null;
  const metres = Math.round(ways.reduce((sum, way) => sum + way.metres, 0));
  const tight = ways.reduce((sum, way) => sum + way.tight, 0);
  const done = said.phase === 'done';
  if (done && !until(() => jobs.open, 4)) throw new Error(`${name}: no paper came`);
  const best = jobs.state().bests[name];
  jobs.show(false);
  jobs.giveUp();
  frames(2);
  return { name, by, done, at, metres, tight, turn: Math.round((leads * 180) / Math.PI), seconds: said.seconds, whole: said.whole, slides: said.slides, down: said.down, knocks, top: Math.round(top * 3.6), best, why: done ? '' : `at ${at}, ${said.phase}` };
}

/** Who drives what kind. */
const DRIVERS = { clock: ['careful', 'steady', 'quick'], whole: ['minds'], level: ['minds'], slides: ['slides', 'swings'], wreck: ['greedy', 'greedier', 'wrecker'] };
if (asks.has('measure')) {
  board.draft.on = true;
  const those = ALL.filter(({ key, load }) => (!asks.has('new') || !LEGS[key]) && (!asks.get('load') || asks.get('load').split(',').includes(load)));
  const [from, to] = [Number(asks.get('from') ?? 0), Number(asks.get('to') ?? those.length)];
  const began = performance.now();
  lines.push(`ways ${from} to ${Math.min(to, those.length)} of ${those.length}`);
  for (const [i, { key, about }] of those.slice(from, to).entries()) {
    if (performance.now() - began > Number(asks.get('ms') ?? 85000)) {
      lines.push(`STOPPED: go on from ${from + i}`);
      break;
    }
    const kind = about.sort === 'doors' ? about.by : about.sort;
    const runs = DRIVERS[kind].map((by) => deliver(`day:1:${key}`, by));
    const said = runs.map((r) => (r.done ? `${r.by} ${r.seconds} s ${Math.round(r.whole * 100)}%${r.slides ? ` ${r.slides} slides` : ''}${r.down ? ` ${r.down} down` : ''}${r.knocks.length ? ` (${r.knocks.slice(0, 5).join(' ')})` : ''}` : `${r.by} NOT FINISHED ${r.why}`)).join('; ');
    // (Of slides and of trouble the best of them counts, and that one of them gets there: they are only a machine's hands.)
    const best = (of) => runs.filter((r) => r.done).sort((p, q) => q[of] - p[of])[0];
    const [a, b, c] = kind === 'slides' ? [best('slides')] : kind === 'wreck' ? [best('down')] : runs;
    const numbers = (kind === 'slides' || kind === 'wreck' ? !!a : runs.every((r) => r.done)) && [a.turn, a.metres, ...(kind === 'clock' ? [a.seconds, b.seconds, c.seconds] : kind === 'slides' ? [a.slides, a.seconds] : kind === 'wreck' ? [a.down, a.seconds] : [a.seconds, a.whole])];
    lines.push(`${key} ${runs[0].metres} m, tight ${runs[0].tight}: ${said}${numbers ? `\nLEG ${key} ${JSON.stringify(numbers)}` : `\nNOLEG ${key}`}`);
  }
  return lines.join('\n');
}

let wrong = 0;
const check = (so, what) => {
  if (!so) wrong++, lines.push(`WRONG: ${what}`);
  return so;
};

// ---- What is written, and whether every way of it can be driven.
/** Seconds the ordinary driver takes for a road so long, by what he took on the ways that were measured: so much for each metre, and so much for setting off and stopping. */
const steady = ALL.filter(({ about, key }) => (about.sort === 'clock' || (about.by === 'clock' && about.sort === 'doors')) && LEGS[key]).map(({ key }) => [LEGS[key][1], LEGS[key][3]]);
const mean = (of) => steady.reduce((sum, each) => sum + of(each), 0) / Math.max(1, steady.length);
const [m, t] = [mean(([a]) => a), mean(([, b]) => b)];
const perMetre = mean(([a, b]) => (a - m) * (b - t)) / Math.max(1e-9, mean(([a]) => (a - m) ** 2));
const secondsFor = (metres) => Math.max(5, t + (metres - m) * perMetre);
const { wayTo } = await import('/src/valley/wayTo.ts');
const { doorAt } = await import('/src/valley/jobsPlace.ts');
const lots = (await import('/src/valley/housesPlan.ts')).lotsOf(g.land);
const { places: known } = jobs.state();
const gate = { x: drive.x, z: drive.z };
const placeOf = {};
for (const name of new Set(ALL.flatMap(({ way }) => way.split('>')))) {
  if (!placeNamed(name)) return `WRONG: no place is called ${name}`;
  placeOf[name] = doorAt(g.land, lots, placeNamed(name).door);
}
const byRoad = (a, b) => wayTo(g.land, a, b)?.metres ?? NaN;
if (asks.has('trips')) {
  lines.push(`the ordinary driver: ${(1000 * perMetre).toFixed(1)} s for each kilometre, ${secondsFor(0).toFixed(1)} s besides, by ${steady.length} ways`);
  for (const name of Object.keys(placeOf).sort()) lines.push(`TRIP ${name} ${JSON.stringify([secondsFor(byRoad(gate, placeOf[name])), secondsFor(byRoad(placeOf[name], gate))].map(Math.round))}`);
  return lines.join('\n');
}
const said = new Map();
for (const { title, says } of [...Object.values(LOADS), ...VALLEY_JOBS]) for (const each of [title, says]) check(!said.has(each), `twice the same: ${each}`), said.set(each, 1);
for (const name of Object.keys(PLACES)) check(ALL.some(({ way }) => way.split('>').includes(name)), `nothing goes to or from ${name}`);
let measured = 0;
for (const { load, about, way, key } of ALL) {
  const stops = way.split('>');
  check(stops.every((stop) => placeNamed(stop)), `${key}: there is no such place`);
  check((about.sort === 'doors') === (stops.length === 3), `${key}: so many doors do not go with what it is`);
  if (about.counts) {
    const { x, z } = about.counts;
    const { door } = placeNamed(stops.at(-1));
    check(door.x < x[0] || door.x > x[1] || door.z < z[0] || door.z > z[1], `${key}: its door is in the middle of the trouble`);
  }
  const leg = LEGS[key];
  if (!leg) continue;
  measured++;
  if (about.sort === 'wreck') continue;
  const line = [placeOf[stops[0]], ...(stops.length > 2 ? [placeOf[stops[1]]] : about.past ? [about.past] : []), placeOf[stops.at(-1)]];
  const metres = line.slice(1).reduce((sum, to, k) => sum + byRoad(line[k], to), 0);
  // (A road or a door that has moved since: then it wants driving again.)
  check(Math.abs(metres - leg[1]) < 40 + metres * 0.06, `${key}: it is ${Math.round(metres)} m by road, and was ${leg[1]} m when it was driven`);
}
lines.push(`${Object.keys(LOADS).length} loads, ${Object.keys(PLACES).length} places, ${measured} of ${ALL.length} ways driven`);

// ---- What they ask for and what they pay, beside the eleven written ones by the same count.
const minutes = (job, from, to, seconds) => (secondsFor(byRoad(gate, from)) + seconds + secondsFor(byRoad(to, gate)) + 8) / 60;
const full = (job) => (job.kind === 'sideways' ? job.pays + job.slide * job.marks[0] : job.pays);
const written = VALLEY_JOBS.map((job) => {
  const { from, to } = known[job.name];
  return { name: job.name, rate: full(job) / minutes(job, from, to, job.kind === 'trouble' ? job.bell * 0.85 : job.kind === 'clock' ? job.marks[1] / 1.06 : job.bell ? job.bell / 1.12 : secondsFor(byRoad(from, to)) * 1.15) };
});
const [low, high] = [Math.min(...written.map((w) => w.rate)), Math.max(...written.map((w) => w.rate))];
const rates = [];
for (const { key, about } of ALL.filter((each) => LEGS[each.key])) {
  const job = valleyJob(`day:${board.dayNow()}:${key}`);
  if (!check(job, `${key} is no delivery`)) continue;
  const stops = key.split(':')[1].split('>');
  const kind = about.sort === 'doors' ? about.by : about.sort;
  const leg = LEGS[key];
  const seconds = kind === 'clock' ? leg[3] : kind === 'slides' ? Math.min(leg[3], leg[1] / 15 + 6) : kind === 'wreck' ? about.bell * 0.85 : leg[2];
  const rate = full(job) / minutes(job, placeOf[stops[0]], placeOf[stops.at(-1)], seconds) / (about.rare ? 1.35 : 1);
  rates.push(rate);
  check(rate > low * 0.97 && rate < high * 1.03, `${key} pays ¥${Math.round(rate)} a minute, and the written ones ¥${Math.round(low)} to ¥${Math.round(high)}`);
  const [a, b, c] = job.marks;
  check(job.kind === 'clock' ? a < b && b < c : a > b && b > c, `${key}: its marks are in no order: ${job.marks}`);
  if (kind === 'whole') check(leg[3] >= 0.94, `${key}: whoever minds it has ${leg[3]} of it left`);
  if (kind === 'level') check(leg[3] >= 0.9, `${key}: whoever minds it has ${leg[3]} of it left`);
  if (kind === 'slides') check(a >= 3, `${key}: there are only ${a} slides in it`);
  if (kind === 'wreck') check(a >= 25 && c >= 5, `${key}: there is only ${a} to be brought down`);
  if (job.kind !== 'trouble') check(leg[1] > 450 && (job.bell ?? job.marks[2]) < (about.rare ? 420 : 300), `${key}: ${leg[1]} m, ${job.bell ?? job.marks[2]} s`);
}
lines.push(`by the minute, out of the gate and home again: the eleven ¥${Math.round(low)} to ¥${Math.round(high)}, the day's ¥${Math.round(Math.min(...rates))} to ¥${Math.round(Math.max(...rates))} (a rare one a third more)`);

// ---- The days: 365 of them from this one on, and beside each the six that follow.
const today = Number(asks.get('day')) || board.dayNow();
const tell = (name) => {
  const [, , load, way] = name.split(':');
  const stops = way.split('>');
  return { name, load, way, stops, about: LOADS[load], from: placeNamed(stops[0]).district, words: valleyJob(name).says };
};
const days = Array.from({ length: 372 }, (_, i) => board.fiveOf(today + i).map(tell));
const [seenLoads, seenWays, seenFrom] = [new Set(), new Set(), new Map()];
let [rare, evenings, fewest] = [0, 0, 99];
days.slice(0, 365).forEach((five, i) => {
  const day = today + i;
  const all = (of) => new Set(five.map(of)).size === 5;
  check(five.length === 5, `day ${day} has ${five.length}`);
  check(all((d) => d.from), `day ${day}: two begin in the same district`);
  check(all((d) => d.about.sort), `day ${day}: two are of the same sort`);
  check(all((d) => d.load) && new Set(five.flatMap((d) => d.stops)).size === five.flatMap((d) => d.stops).length, `day ${day}: the same place twice`);
  check(five.filter((d) => d.about.rare).length < 2 && five.filter((d) => d.about.dusk).length < 3, `day ${day}: too many rare ones or evenings`);
  const week = days.slice(i + 1, i + 7).flat();
  for (const d of five) {
    check(!week.some((w) => w.load === d.load || w.words === d.words), `day ${day}: ${d.load} comes again within a week`);
    check(!days[i + 1].some((n) => n.way === d.way || n.stops.some((stop) => d.stops.includes(stop))), `day ${day}: ${d.way} has a place of the day after`);
    seenLoads.add(d.load), seenWays.add(`${d.load}:${d.way}`), seenFrom.set(d.from, (seenFrom.get(d.from) ?? 0) + 1);
    if (d.about.rare) rare++;
    if (d.about.dusk) evenings++;
  }
  fewest = Math.min(fewest, new Set(days.slice(i, i + 7).flat().flatMap((d) => d.stops.map((stop) => placeNamed(stop).district))).size);
});
check(fewest === 7, `there is a week that goes to only ${fewest} of the seven districts`);
check(JSON.stringify(board.fiveOf(today)) === JSON.stringify(board.fiveOf(today)), 'the same day has the same five');
lines.push(`365 days: ${seenLoads.size} loads and ${seenWays.size} ways of them, ${rare} rare ones, ${evenings} in the evening; out of ${[...seenFrom].map(([name, n]) => `${name} ${n}`).join(', ')}`);

const part = asks.get('part');
const ends = () => (lines.push(wrong ? `${wrong} CHECKS FAILED` : 'All checks hold.'), lines.join('\n'));
if (part === 'words') return ends();

// ---- On the page. The clock on the wall is his own for as long as this runs, and so is what is kept.
const KEY = 'isekai-valley-jobs';
const keptBefore = localStorage.getItem(KEY);
const RealDate = Date;
let ahead = (today - board.dayNow()) * 864e5;
globalThis.Date = class extends RealDate {
  constructor(...args) {
    super(...(args.length ? args : [RealDate.now() + ahead]));
  }
  static now() {
    return RealDate.now() + ahead;
  }
};
const { readBests, doneIn } = await import('/src/valley/jobsBest.ts');
const { bests } = { bests: () => jobs.state().bests };
/** What was kept is put in from outside, as another page of the game would. */
const keep = (kept) => {
  localStorage.setItem(KEY, JSON.stringify(kept));
  dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: JSON.stringify(kept), storageArea: localStorage }));
  frames(2);
};
const some = (n) => Object.fromEntries(VALLEY_JOBS.slice(0, n).map(({ name }) => [name, { mark: 1, paid: 9000, times: 1 }]));
const paper = () => document.querySelector('#vj-cards').textContent.replace(/\s+/g, ' ');
/** Taken, set out, put down in the ring (at the first door before it, if there is one), and its paper read. */
const bring = (name) => {
  // (Where the last one was handed in another may lie, and then the list is open already.)
  jobs.show(false);
  jobs.begin(name);
  frames(3);
  const { from, to, first } = jobs.state().places[name];
  const job = valleyJob(name);
  hands = REST;
  drive.heading = Math.atan2(-job.faces.x, -job.faces.z);
  for (let v = 0; v < 9 && jobs.state().phase === 'ready'; v += 0.1) (hands = { ...REST, throttle: 0.7 }), g.step(DT, false);
  hands = REST;
  if (job.kind === 'trouble') jobs.broke({ what: 'a run file', worth: 400, kind: 'pot', x: (job.counts.x[0] + job.counts.x[1]) / 2, z: (job.counts.z[0] + job.counts.z[1]) / 2 });
  if (job.kind === 'sideways') jobs.state();
  if (first && job.first.how) g.place(first.x, first.z, 0), frames(30);
  g.place(to.x, to.z, 0);
  until(() => jobs.open, 5);
  const text = paper();
  jobs.show(false);
  frames(2);
  return { text, best: jobs.state().bests[name] };
};
const now = () => jobs.state().board;

// They open one after another.
for (const [n, opens] of [[0, 0], [3, 0], [4, 1], [5, 2], [6, 2], [7, 3], [9, 4], [11, 5]]) {
  keep(some(n));
  check(now().open.length === opens && now().five.length === 5, `after ${n} deliveries ${now().open.length} of today's are open, not ${opens}`);
  jobs.show(true);
  const heads = [...document.querySelectorAll('#vj-cards .rows [data-look^="day:"]')].length;
  check(heads === opens, `after ${n} the list on the road has ${heads} of today's`);
  check((opens === 5) !== /(One|\d) more of today’s|Every day there are five/.test(paper()), `after ${n} the list says what opens the next: ${paper().slice(0, 400)}`);
  jobs.show(false);
  frames(2);
}
// All five, one after the other, each once; then what is under the stone.
keep(some(11));
const five = now().five;
const slid = five.find((name) => valleyJob(name).kind === 'sideways');
for (const [k, name] of five.entries()) {
  const job = valleyJob(name);
  if (name === slid) {
    // (Brought with no slide it is paid for and not done: the salt maker's rule.)
    const { text } = bring(name);
    check(now().done === k && /counts from the first mark on/.test(text), `sideways with no slide does not count: ${now().done}, ${text.slice(0, 300)}`);
    const with_ = readBests();
    keep({ ...with_, [name]: { mark: 1, paid: 9000, times: 1, figure: 3 } });
    continue;
  }
  const { text, best } = bring(name);
  check(best?.times === 1 && best.paid > 0, `${name} was brought and is not done: ${JSON.stringify(best)} ${text.slice(0, 200)}`);
  check(now().done === k + 1, `${name}: ${now().done} of the day's are done, not ${k + 1}`);
  check(k === 4 ? /the whole board/.test(text) : text.includes(`${k + 1} of 5 done`), `its paper says how many of the day's that is: ${text.slice(0, 500)}`);
}
check(now().stones.length === 1, `when the five are done one lies under the stone: ${now().stones}`);
const [stone] = now().stones;
check(!five.some((name) => name.split(':')[2] === stone.split(':')[2]), 'and it is another load');
jobs.show(true);
check([...document.querySelectorAll('#vj-cards [data-look]')].some((row) => row.dataset.look === stone) && /under the stone/i.test(paper()), `the list has it: ${paper().slice(0, 300)}`);
jobs.show(false);
frames(2);
bring(stone);
if (valleyJob(stone).kind !== 'sideways') check(now().stones.length === 2 && now().stones[0] === stone, `after it lies another: ${now().stones}`);
// Done again it pays a little, and is still one.
const again = five.find((name) => valleyJob(name).kind === 'clock') ?? five.find((name) => name !== slid);
const { paid } = bests()[again];
check(/paid before/.test(bring(again).text) && bests()[again].paid >= paid && now().done === 5, 'done again, it is paid as one done before');
// Midnight on the road: what is on the roof is still yesterday's, and the list has the new day's five.
keep(some(11));
const late = five.find((name) => name !== slid);
jobs.show(false);
jobs.begin(late);
frames(5);
ahead += 864e5;
frames(40);
let state = jobs.state();
check(state.job === late && state.phase !== 'idle', 'past midnight the load is still on the roof');
check(state.board.day === today + 1 && !state.board.five.includes(late) && state.opened.includes(late), 'the list has the new day, and what is in hand');
const { text: after } = bring(late);
check(bests()[late]?.times === 1 && now().done === 0 && /The five of \d+ \w+/.test(after), `it counts for its own day: ${after.slice(0, 400)}`);
// The clock set back: the day before is as it was left; far back, and to nonsense, there are five all the same.
ahead -= 864e5;
frames(2);
check(now().day === today && now().done === 1, `set back, the day is as it was left: ${now().day}, ${now().done}`);
for (const years of [-60, -3, 3, 300]) {
  const was = ahead;
  ahead += years * 365.25 * 864e5;
  check(now().five.length === 5 && now().five.every((name) => valleyJob(name)), `${years} years off there are five`);
  ahead = was;
}
// A season comes with the load, and goes with it.
const { seasonNow } = await import('/src/look/season.ts');
const summer = seasonNow.toArray().join();
for (const { key, about } of ALL.filter((each) => each.about.season && LEGS[each.key])) {
  jobs.begin(`day:${today}:${key}`);
  frames(400);
  check(seasonNow.toArray()[['spring', 'summer', 'autumn', 'winter'].indexOf(about.season)] > 0.99, `${key} brings the ${about.season}: ${seasonNow.toArray()}`);
  jobs.giveUp();
  // (Out of its ring, or he is offered it again, and everything waits behind the paper.)
  g.place(0, 100, 0);
  frames(400);
  check(seasonNow.toArray().join() === summer, `and it goes again: ${seasonNow.toArray()}`);
}
// The place in the middle: nothing is handed in before it, and by both ways of it the line leads on.
const { places: _, ...rest } = jobs.state();
for (const how of ['stop', 'pass']) {
  const { key } = ALL.find((each) => LEGS[each.key] && (how === 'stop' ? each.about.sort === 'doors' : each.about.past));
  const name = `day:${today}:${key}`;
  jobs.begin(name);
  frames(3);
  const { from, to, first } = jobs.state().places[name];
  drive.heading = Math.atan2(-valleyJob(name).faces.x, -valleyJob(name).faces.z);
  for (let k = 0; k < 300 && jobs.state().phase === 'ready'; k++) (hands = { ...REST, throttle: 0.7 }), g.step(DT, false);
  hands = REST;
  const line = () => document.querySelector('#vj-line .to').textContent;
  const before = line();
  g.place(to.x, to.z, 0);
  frames(120);
  check(jobs.state().phase === 'on', `${key}: its door takes nothing before the other place has been seen`);
  g.place(first.x, first.z, 0);
  frames(30);
  check(!jobs.state().first && line() !== before, `${key}: after ${before} the line leads to ${line()}`);
  g.place(to.x, to.z, 0);
  check(until(() => jobs.state().phase === 'done', 3), `${key}: then it is handed in`);
  until(() => jobs.open, 5);
  jobs.show(false);
  frames(2);
}
// What is kept: rubbish does no harm, and old days are thinned out without a delivery being forgotten.
for (const rubbish of ['{"day:":{"mark":0,"paid":1}}', '{"day:1":{"mark":0,"paid":1}}', '{"day:20800:none:a>b":{"mark":0,"paid":1}}', '{"day:x:plates:potter>steaminn":{"mark":0,"paid":1}}', '{"day:1:plates:potter>steaminn:x":{"mark":0,"paid":1}}', '{"day:1:constructor:potter>steaminn":{"mark":0,"paid":1}}']) {
  localStorage.setItem(KEY, rubbish);
  check(Object.keys(readBests()).length === 0, `rubbish is not taken for a result: ${rubbish}`);
}
const long = { ...some(11) };
for (let day = today - 40; day < today; day++) for (const name of board.fiveOf(day)) long[name] = { mark: 1, paid: 9000, times: 1 };
keep(long);
const count = doneIn(readBests());
bring(late);
const thin = JSON.parse(localStorage.getItem(KEY));
check(Object.keys(thin).length < 80 && doneIn(readBests()) === count + 1 && readBests()[late] && VALLEY_JOBS.every(({ name }) => thin[name]), `two hundred of them are thinned to ${Object.keys(thin).length}, and count as ${doneIn(readBests())}, not ${count + 1}`);
jobs.giveUp();

// ---- Some of them for real.
const N = Number(asks.get('sample') ?? 0);
if (N) {
  // (The first of each coming day, then the second, and so on: as many sorts and districts as so many can be.)
  const those = Array.from({ length: N }, (_, k) => days[Number(asks.get('skip') ?? 0) + k][k % 5]);
  for (const { name, about } of those) {
    const kind = about.sort === 'doors' ? about.by : about.sort;
    const job = valleyJob(name);
    let best = 3;
    for (const [by, least] of kind === 'clock' ? [['quick', 0], ['steady', 1], ['careful', 2]] : kind === 'slides' || kind === 'wreck' ? DRIVERS[kind].map((by) => [by, 3]) : [[DRIVERS[kind][0], 0]]) {
      const run = deliver(name, by);
      const mark = !run.done ? 3 : job.kind === 'clock' ? [0, 1, 2].find((k) => run.seconds <= job.marks[k]) ?? 3 : job.kind === 'careful' ? (run.whole >= job.marks[0] && run.seconds <= job.bell ? 0 : [1, 2].find((k) => run.whole >= job.marks[k]) ?? 3) : [0, 1, 2].find((k) => (job.kind === 'sideways' ? run.slides : run.down) >= job.marks[k]) ?? 3;
      lines.push(`${name}, ${by}: ${run.done ? '' : `NOT FINISHED ${run.why}, `}${run.seconds} s, ${Math.round(run.whole * 100)}%, ${run.slides} slides, ${run.down} down; ${3 - mark} of 3 marks (${job.marks.join(' / ')}${job.bell ? `, bell ${job.bell}` : ''})`);
      check(mark <= least, `${name}: ${by} should have ${3 - least} of its marks`);
      if (mark < best) best = mark;
    }
    // (Sideways and with trouble the ways of doing it differ, and one of them has to come to all three.)
    check(best === 0, `${name}: nobody has all three of its marks`);
  }
}
globalThis.Date = RealDate;
if (keptBefore) localStorage.setItem(KEY, keptBefore);
else localStorage.removeItem(KEY);
return ends();
