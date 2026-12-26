// npm run play -- "?valley&quality=low&blind" run=scripts/runs/valley_board.js   The day's board (src/valley/board.ts, docs/garage.md): that what is written fits together, that two years of days are dealt as they should be (365 of them told of), that the page takes, shows, hands in and keeps the day's deliveries, over midnight and with a clock set back. It says "All checks hold." or what is wrong.
// &sample=6 drives so many of the coming days' deliveries for real besides, each by a driver who minds what it asks for, and says which marks he had; &day=20900 begins at another day.
// After a new load or a new way in src/valley/boardLoads.ts, or when a road, a door or the car has changed: &measure&from=0&to=12 drives the ways of those numbers by the bench's drivers (some seconds each; there are about 170) and says a line for each; `&new` only those that have no figures yet. Gather what several runs said in one file, and `node scripts/board_legs.mjs that_file` writes src/valley/boardLegs.ts from it, which nobody writes by hand.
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
const { sliderFor, wreckerFor, gentleFor, levelFor, minderFor } = driversOn(g, build);
const lines = [];
const GATE = { x: 0, z: 330 };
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
  let left = job.bell * 11.5 - Math.hypot(to.x - from.x, to.z - from.z);
  while (piles.size) {
    let best = null;
    for (const [key, pile] of piles) {
      const far = Math.hypot(pile.x - here.x, pile.z - here.z) * 1.15;
      const home = Math.hypot(pile.x - to.x, pile.z - to.z) - Math.hypot(here.x - to.x, here.z - to.z);
      if (far + home > left) continue;
      const worth = pile.those.size / (far + 25);
      if (!best || worth > best.worth) best = { key, pile, far, home, worth };
    }
    if (!best) break;
    left -= best.far + best.home;
    piles.delete(best.key);
    here = { x: best.pile.x, z: best.pile.z, past: true };
    stops.push(here);
  }
  return [...stops, to];
}

/** A whole delivery, by the page: taken, driven, handed in. */
function deliver(name, by) {
  g.part('dress')?.mend?.();
  const { from, to, first } = placesOf(name);
  const job = valleyJob(name);
  const pass = first && job.first.how === 'pass';
  const legs = job.kind === 'trouble' ? [roundOf(job, from, to)] : pass ? [[from, { x: first.x, z: first.z, past: true }, to]] : first ? [[from, first], [first, to]] : [[from, to]];
  const ways = legs.map((stops) => wayBy(g, stops, { loose: job.kind === 'trouble' }));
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
    return by === 'slides' ? sliderFor(route) : by === 'wrecker' ? wreckerFor(route, 0.34) : by === 'passer' ? wreckerFor(route, 0.09) : by === 'gentle' ? gentleFor(route, 45) : by === 'minds' ? minderFor(route) : by === 'level' ? levelFor(route) : driverFor(build, route, skillNamed(by));
  };
  let leg = 0;
  let pilot = pilotFor(ways[0]);
  let [said, whole, still, backs, top, at] = [null, 1, 0, -2, 0, null];
  const knocks = [];
  for (let t = 0; t < 300; t += DT) {
    hands = pilot(drive);
    const goal = leg < legs.length - 1 ? first : to;
    const there = Math.hypot(drive.x - goal.x, drive.z - goal.z) < 3.4;
    still = Math.abs(drive.speed) < 0.7 && t > 2 && !there ? still + DT : 0;
    if (still > 0.8 && backs < -1.5) backs = 1.3;
    if ((backs -= DT) > 0) hands = { ...REST, brake: 1, steer: -hands.steer };
    g.step(DT, false);
    top = Math.max(top, drive.speed);
    said = jobs.state();
    if (said.phase === 'done' || said.phase === 'idle') break;
    // (The first door has had its half: on to the second.)
    if (leg < legs.length - 1 && !said.first) (leg += 1), (pilot = pilotFor(ways[leg]));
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
const DRIVERS = { clock: ['careful', 'steady', 'quick'], whole: ['minds'], level: ['level'], slides: ['slides'], wreck: ['wrecker', 'passer'] };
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
    const [a, b, c] = runs;
    const numbers = runs.every((r) => r.done) && [a.turn, a.metres, ...(kind === 'clock' ? [a.seconds, b.seconds, c.seconds] : kind === 'slides' ? [a.slides, a.seconds] : kind === 'wreck' ? [a.down, a.seconds, b.down] : [a.seconds, a.whole])];
    lines.push(`${key} ${a.metres} m, tight ${a.tight}: ${said}${numbers ? `\nLEG ${key} ${JSON.stringify(numbers)}` : ''}`);
  }
  return lines.join('\n');
}
return 'nothing yet';
