// Does the test bench tell the truth? The bench's own driver takes the game's own car, in the whole built world, from
// the garage's gate to a job's door, and the clock the player sees is set beside what the bench said without a world.
//   npm run play -- "?garage&fresh&quality=low&blind&job=hot" run=scripts/runs/bench_check.js
// `&job=` is any of the computer's jobs but the brewer's stall; `&stage=3` puts every part on at that stage first; `&skill=` is one of the bench's drivers.
const asks = new URLSearchParams(location.search);
const { driverFor, once, skillNamed } = await import('/src/bench/driver.ts');
const { routeNamed } = await import('/src/bench/roads.ts');
const { allAt, plain, Rig } = await import('/src/bench/rig.ts');
const name = asks.get('job') ?? 'hot';
const skill = skillNamed(asks.get('skill') ?? 'quick');
const build = { ...plain(), stages: allAt(Number(asks.get('stage') ?? 0)) };
const route = routeNamed(name);
const until = (so, seconds) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (so()) return true;
    g.step(1 / 60, false);
  }
  return false;
};
await g.act('open', 'jobs');
await g.act('job', name);
await g.act('out');
until(() => g.home.driving, 30);
g.pilot(() => ({ steer: 0, throttle: 1, brake: 0, handbrake: 0, reset: false }));
if (!until(() => g.state().mode === 'road', 60)) throw new Error('the car never came out of the gate');
const { drive } = g.road;
const came = { speed: +drive.speed.toFixed(1), aside: +Math.hypot(drive.x - route.line[0].x, drive.z - route.line[0].z).toFixed(1) };
// (The parts are put on here, by the numbers: what the shop does is checked elsewhere.)
g.road.retune(new Rig(build).fitted);
const at = driverFor(build, route, skill);
let knocks = 0;
let was = null;
g.pilot(() => {
  const now = g.road.delivery.whole;
  if (was !== null && now < was - 1e-9) knocks++;
  was = now;
  return at(drive);
});
const done = until(() => g.road.handed, 120);
const bench = once(build, route, skill, 1, false);
return JSON.stringify({ job: name, driver: skill.name, parts: asks.get('stage') ?? 0, 'out of the gate': came, done, game: +g.road.delivery.seconds.toFixed(2), bench: +bench.seconds.toFixed(2), 'game: load whole': +g.road.delivery.whole.toFixed(3), 'bench: load whole': +bench.whole.toFixed(3), knocks });
