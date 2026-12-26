// npm run play -- "?valley&quality=low" size=844x390 run=scripts/runs/courses.js   The roads to drive well (docs/courses.md), on the real page and in the real valley. The test bench's own drivers go down a road: a run begins between the lanterns and ends there, its time is the bench's, a ghost is left and drives along, "again" is a second's work, and everything that ends a run, or must not begin one, does. Says "All checks hold." or what is wrong.
// Run it again when a road, a fence or a bend of one of the eight has moved, or the car drives otherwise. &road=maple for one road by itself, &road=all for all eight, each by the quick driver and by the good slider: what they come to in the valley as it stands, with its fences and walls, beside the marks. (All eight take several goes of &from=0, 2, 4 and 6: each does two.)
const asks = new URLSearchParams(location.search);
const { driverFor, skillNamed } = await import('/src/bench/driver.ts');
const { plain } = await import('/src/bench/rig.ts');
const { routeFor, sliderFor } = await import('/src/bench/courses.ts');
const { unpacked } = await import('/src/valley/coursesTape.ts');
const { desk } = await import('/src/valley/jobsDesk.ts');
const { courses, drive } = g;
// (The car as it was found, as the marks are for it. On this page she has a bottle of nitro.)
drive.fit(drive.tune, null);
const DT = 1 / 60;
const wrong = [];
const said = [];
const check = (holds, words) => void (holds || wrong.push(words));
const REST = { steer: 0, throttle: 0, brake: 0, handbrake: 0, reset: false };
const GAS = { ...REST, throttle: 1 };
const named = (name) => courses.courses.find((c) => c.def.name === name);
const press = (code) => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
const step = (read = REST, draws = false) => g.frame(DT, draws, read);
const line = () => document.querySelector('#vr-line');
const onPage = (el) => getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';

/** Put before the lanterns, rolling as the bench has it. */
const setOff = (course, speed = 12) => {
  const { x, z, heading } = courses.startOf(course.def.name);
  g.place(x, z, (heading * 180) / Math.PI);
  drive.speed = speed;
  step(GAS);
};
const handsOf = (course, by) => {
  if (by === 'quick' || by === 'steady') {
    const looks = driverFor(plain(), routeFor(course), skillNamed(by));
    return () => looks(drive);
  }
  const his = sliderFor(course, by, 0.84);
  return () => his.look(drive);
};
/** One go: until its paper is up, or the run is over in some other way. `each` may look on. */
const goes = (course, by, each) => {
  setOff(course);
  const hands = handsOf(course, by);
  let run = null;
  let t = 0;
  for (; t < 330; t += DT) {
    step({ ...REST, ...hands() });
    if (courses.run) run = courses.run;
    if (run && each?.(run) === false) break;
    if (run && courses.run !== run) break;
    if (!run && t > 9) break;
  }
  return run;
};
const slides = (run) => Math.round(run.slide.total);
const marksOf = (def, run) => `${run.seconds.toFixed(1)} s of ${def.clock.join(' / ')}, ${slides(run)} points of ${def.slide.join(' / ')}, ${run.knocks} knocks`;
const which = asks.get('road');

if (which) {
  // ---- What the roads come to as they stand.
  const all = which === 'all' ? courses.courses.slice(Number(asks.get('from') ?? 0)).slice(0, 2) : which.split(',').map(named);
  for (const course of all)
    for (const by of (asks.get('by') ?? 'quick,good').split(',')) {
      const run = goes(course, by);
      said.push(`${course.def.name.padEnd(12)}${by.padEnd(7)}${!run ? 'never began' : `${run.state === 'home' ? 'home' : `LEFT it at ${Math.round(run.far)} m of ${Math.round(run.length)}`}: ${marksOf(course.def, run)}`}`);
    }
  return said.join('\n');
}

localStorage.removeItem('isekai-valley-roads');
localStorage.removeItem('isekai-valley-runs');
localStorage.removeItem('isekai-valley-ghost');
const before = g.state();
const maple = named('cloud');

// ---- The first run: it begins by itself between the lanterns, leaves a paper and a ghost, and says the bench's time.
check(!courses.kept.of('cloud'), 'something is kept of a road before it was driven');
let began = null;
const first = goes(maple, 'quick', (run) => void (began ??= { shown: onPage(line()), far: run.far, seconds: run.seconds }));
check(!!first && first.state === 'home', `the quick driver did not come home on the cloud road: ${first ? `${first.state} at ${Math.round(first.far)} m` : 'it never began'}`);
check(began?.shown, 'no line on the page when a run has begun');
check(began && began.far < 1.2 && began.seconds < 0.05, 'the clock did not begin at the lanterns');
if (first) {
  const { clocked } = await import('/src/bench/courses.ts');
  const bench = clocked(plain(), maple, 'quick').seconds;
  said.push(`The cloud road: ${marksOf(maple.def, first)}; on the bench ${bench.toFixed(1)} s`);
  check(Math.abs(first.seconds - bench) < bench * 0.03, `the time in the valley, ${first.seconds.toFixed(2)} s, is not the bench's, ${bench.toFixed(2)} s`);
  check(courses.paper && onPage(document.querySelector('#vr-paper')), 'no paper after the run');
  check(/Again/.test(document.querySelector('#vr-paper').textContent), 'the paper does not offer to go again');
  const kept = courses.kept.of('cloud');
  const tape = unpacked(kept?.runs.clock);
  check(!!tape, 'the first run has left no ghost');
  check(tape && Math.abs(tape.t.at(-1) - first.seconds) < 0.05, 'the ghost is not as long as the run');
  check(tape && Math.hypot(tape.x.at(-1) - drive.x, tape.z.at(-1) - drive.z) < 8, `the ghost ends ${tape && Math.hypot(tape.x.at(-1) - drive.x, tape.z.at(-1) - drive.z).toFixed(1)} m from where the run did`);
  said.push(`Its ghost: ${tape?.t.length} moments in ${(kept?.runs.clock.length / 1024).toFixed(1)} KB; the figures of all roads, which go into the save code, ${localStorage.getItem('isekai-valley-roads').length} letters`);
}

// ---- Again: at once, and with the ghost ahead of him.
{
  const from = performance.now();
  press('KeyT');
  await new Promise((r) => setTimeout(r, 60));
  while (Math.hypot(drive.x - courses.startOf('cloud').x, drive.z - courses.startOf('cloud').z) > 12 && performance.now() - from < 20000) await new Promise((r) => setTimeout(r, 30));
  const took = performance.now() - from;
  check(drive.speed >= 11, `"again" leaves the car at ${drive.speed.toFixed(1)} m/s`);
  check(!courses.paper, 'the paper is still there after "again"');
  let t = 0;
  while (!courses.run && t < 8) step(GAS), (t += DT);
  said.push(`Again: ${Math.round(took)} ms here, and ${t.toFixed(1)} s to the lanterns`);
  check(t < 4, 'after "again" the road does not begin within four seconds');
  const steady = handsOf(maple, 'steady');
  let seen = 0;
  let late = 0;
  for (let k = 0; k < 60 * 14 && courses.run; k++) {
    step({ ...REST, ...steady() });
    if (courses.ghost.there > 0.25) seen++;
    late = courses.ghost.behind(courses.run?.far ?? 0, courses.run?.seconds ?? 0);
  }
  step(REST, true);
  const now = g.state();
  check(seen > 60 * 5, `the ghost was to be seen for ${(seen / 60).toFixed(1)} of 14 seconds`);
  check(late > 0, `the steady driver is ${late?.toFixed(2)} s behind the quick one's ghost`);
  check(now.calls <= 190 && now.triangles <= 420000, `a frame with the ghost: ${now.calls} calls, ${now.triangles} triangles`);
  said.push(`With the ghost ahead: ${now.calls} calls, ${now.triangles} triangles; the steady driver ${late?.toFixed(1)} s behind it after 14 s`);
  await shot('roads_ghost');

  // ---- Put back on the road he goes on; put somewhere else he does not.
  const { run } = courses;
  g.frame(DT, false, { ...REST, reset: true });
  check(courses.run === run, 'being put back on the road ends the run');
  const { x, z } = drive;
  g.place(x + 300, z + 300, 0);
  step();
  check(!courses.run && !onPage(line()), 'whoever is put somewhere else is still on his run');
}

// ---- Turning off ends it, and so does standing; and driving the wrong way through never begins one.
{
  setOff(maple);
  for (let t = 0; t < 6 && !courses.run; t += DT) step(GAS);
  check(!!courses.run, 'no run to turn off from');
  let t = 0;
  for (; t < 20 && courses.run; t += DT) step({ ...GAS, steer: 1, throttle: 0.6 });
  check(t < 20, 'twenty seconds beside the road, and the run is still on');
  const gate = courses.gates.find((q) => Math.hypot(q.x - courses.startOf('cloud').x, q.z - courses.startOf('cloud').z) < 60);
  g.place(gate.x + gate.dx * 25, gate.z + gate.dz * 25, (Math.atan2(gate.dx, gate.dz) * 180) / Math.PI);
  drive.speed = 15;
  for (let k = 0; k < 180; k++) step(GAS), k > 5 && check(!courses.run || wrong.includes('the wrong way through the lanterns begins a run'), 'the wrong way through the lanterns begins a run');
}

// ---- Off one of the eight and straight on to another: that one begins, though the first is not over yet.
{
  const { placeAt } = await import('/src/valley/coursesLine.ts');
  const round = named('mountain');
  setOff(round);
  for (let t = 0; t < 8 && !courses.run; t += DT) step(GAS);
  check(courses.run?.course === round, 'the round the mountain does not begin');
  const quick = handsOf(round, 'quick');
  let turning = 0;
  round.x.forEach((x, i) => Math.hypot(x - maple.x[0], round.z[i] - maple.z[0]) < Math.hypot(round.x[turning] - maple.x[0], round.z[turning] - maple.z[0]) && (turning = i));
  for (let t = 0; t < 60 && courses.run && courses.run.on.i < turning - 30; t += DT) step({ ...REST, ...quick() });
  let at = 0;
  for (let t = 0; t < 14 && courses.run?.course !== maple; t += DT) {
    while (at < 90 && Math.hypot(placeAt(maple, at).x - drive.x, placeAt(maple, at).z - drive.z) < 11) at += 3;
    const p = placeAt(maple, at);
    const aside = Math.atan2(-(p.x - drive.x), -(p.z - drive.z)) - drive.heading;
    step({ ...REST, steer: Math.max(-1, Math.min(1, -3 * Math.atan2(Math.sin(aside), Math.cos(aside)))), throttle: drive.speed < 16 ? 0.7 : 0, brake: drive.speed > 19 ? 0.6 : 0 });
  }
  check(courses.run?.course === maple, 'whoever turns off the mountain round on to the cloud road goes through its lanterns, and nothing begins');
  g.place(0, 150, 0);
  step();
}

// ---- With something in hand nothing begins, and the lanterns are dark.
{
  const { inHand } = desk;
  desk.inHand = () => 'the load';
  setOff(maple);
  for (let k = 0; k < 240; k++) step(GAS);
  check(!courses.run, 'a run has begun with a load on the roof');
  desk.inHand = inHand;
}

// ---- Weaving on a straight is worth nothing; a slide in a bend that hits something is lost.
{
  const long = named('avenue');
  setOff(long);
  let [flat, most] = [0, 0];
  for (let t = 0; t < 6 && !courses.run; t += DT) step(GAS);
  for (let k = 0; k < 60 * 14; k++) {
    const beat = (k * DT) % 2.2;
    step({ ...REST, throttle: 0.8, steer: beat < 1.1 ? 0.7 : -0.7, handbrake: beat % 1.1 < 0.2 ? 1 : 0 });
    if (!courses.run) continue;
    most = Math.max(most, Math.abs(drive.slip));
    if (courses.run.on.s < 285) flat = Math.max(flat, courses.run.slide.worth + courses.run.slide.total);
  }
  check(most > 0.25, `the weaver never had the tail out (${most.toFixed(2)})`);
  check(flat === 0, `weaving on the avenue's straight is worth ${flat} points`);
}

// ---- What is kept outlives another's mess, and an old save.
{
  const kept = localStorage.getItem('isekai-valley-roads');
  check(!/runs/.test(kept) && localStorage.getItem('isekai-valley-runs')?.length > 1000, 'the runs do not lie apart from the figures');
  const { keepsCourses } = await import('/src/valley/coursesKept.ts');
  for (const mess of ['nonsense', '[]', '{"cloud":null,"maple":{"clock":"x","got":{"clock":99},"runs":{"clock":"AAAA"}}}', 'null']) {
    localStorage.setItem('isekai-valley-roads', mess);
    const it = keepsCourses();
    check(it.of('maple')?.clock === undefined && (it.of('maple')?.got.clock ?? 0) <= 3, `a mess in the store is read as ${JSON.stringify(it.of('maple'))}`);
    check(!unpacked('AAAA') && !unpacked(12) && !unpacked('x'.repeat(4000)), 'a mess is read as a run');
  }
  localStorage.setItem('isekai-valley-roads', kept);
  const it = keepsCourses();
  const [a, b] = [it.home('cloud', 1, 0, { clock: 0, slide: 3 }, () => ''), it.home('cloud', 1, 0, { clock: 0, slide: 3 }, () => '')];
  check(b.first.clock.length === 0 && b.first.slide.length === 0, 'a mark had twice is counted as new twice');
  localStorage.setItem('isekai-valley-roads', kept);
}
const after = g.state();
said.push(`Geometries ${before.geometries} and now ${after.geometries}`);
return `${said.join('\n')}\n${wrong.length ? `WRONG:\n  ${[...new Set(wrong)].join('\n  ')}` : 'All checks hold.'}`;
