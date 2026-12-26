// The game's whole loop, from the garage into the valley and home again: a job from the computer, out of the door, its load
// fetched where it waits, handed in, home under the red gate, paid. Then the same way out a second time. On a phone held
// upright, or on its side with size=844x390:
//   npm run play -- "?fresh&quality=low" size=390x844 run=scripts/runs/loop.js
// `&job=eel` in the switches (or any other name in src/valley/jobsList.ts) takes that one. The car is set down near each place and not
// driven there: this checks the loop. The driving between the places is scripts/runs/valley_jobs.js.
// It gives back `wrong`: what was not as it should be. Nothing there means that all is well.
const NAME = new URLSearchParams(location.search).get('job') ?? 'eel';
const wrong = [];
const is = (so, what) => so || wrong.push(what);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const run = (seconds, draws = true) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, false);
  if (draws) g.step(0, true);
};
const asks = (throttle, brake = 0) => g.pilot(() => ({ steer: 0, throttle, brake, handbrake: 0, reset: false }));
/** The valley is made while the page keeps its own time; and as fast as it goes, here. */
const ready = async () => {
  g.manual = false;
  const from = performance.now();
  if (!g.valley) g.way.pace.hurry();
  while (!g.way.ready && performance.now() - from < 45000) await wait(30);
  g.manual = true;
  is(g.way.ready, 'the valley was not made in 45 s');
};
const out = async () => {
  await g.act('out');
  let steps = 0;
  while (g.state().mode !== 'road' && steps++ < 600) g.step(1 / 60, false);
  is(g.state().mode === 'road', 'the car did not get out');
  return +(steps / 60).toFixed(2);
};
const figures = {};
const { save } = g.state();
const money = save.money;
await ready();
await g.act('job', NAME);
is(g.state().save.job === NAME, 'the job was not taken');
figures.driveToRoad = await out();
await shot('loop_1_out');
const v = g.valley;
const place = () => v.jobs.state().places[NAME];
// (With its nose along the way: the clock starts when the car has driven off, and it cannot through a house.)
const { wayTo } = await import('/src/valley/wayTo.ts');
const way = wayTo(v.land, place().from, place().to);
const along = Math.atan2(way.x[1] - way.x[4], way.z[1] - way.z[4]);
is(v.jobs.state().waits === NAME, 'its load does not wait for him');
// To the load, and stopped in its ring: it is roped on by itself.
v.go(place().from.x, place().from.z, along);
run(1);
is(v.jobs.state().phase === 'ready', `the load was not put on: ${v.jobs.state().phase}`);
await shot('loop_2_loaded');
asks(1);
run(2.2, false);
is(v.jobs.state().phase === 'on', 'the clock did not start');
// Home with it on the roof: it is dropped, and the job is still taken.
asks(0);
v.drive.speed = 0;
await g.act('home');
run(4, false);
is(g.state().mode === 'home', 'the button did not bring him home');
is(g.state().save.job === NAME, 'the job was lost on the way home');
is(!g.state().save.owed && g.state().save.money === money, 'he was paid for nothing');
await ready();
figures.secondTime = await out();
v.go(place().from.x, place().from.z, along);
run(1, false);
is(v.jobs.state().phase === 'ready', 'the load was not put on the second time');
asks(1);
run(2.2, false);
// To where it goes, and stopped there.
asks(0, 1);
// (What is broken counts in the city only.)
if (NAME === 'market' || NAME === 'storm') v.jobs.broke({ x: 700, z: -1000, worth: 999, kind: 'pot' });
v.go(place().to.x, place().to.z, 0);
run(2.5);
await shot('loop_3_paper');
const { owed, done } = g.state().save;
is(owed?.pay > 0, 'nothing is owed for it');
is(!g.state().save.job, 'the job is still taken after it was handed in');
figures.owed = owed?.pay;
figures.done = { ...done };
// On to the next load with the paper's own button: the camera follows the car again, and does not stay on the door.
const onward = document.querySelector('#vj-cards [data-do=next]');
is(onward, 'the paper names no next load');
if (onward) {
  onward.click();
  asks(1);
  run(3);
  const { camera } = v.chase;
  const at = camera.position.clone().set(v.drive.x, v.drive.y + 0.7, v.drive.z).project(camera);
  figures.afterNext = [+at.x.toFixed(2), +at.y.toFixed(2)];
  is(at.z < 1 && Math.abs(at.x) < 0.8 && Math.abs(at.y) < 0.9, `3 s after Next the car is not in the picture: ${figures.afterNext}`);
  await shot('loop_3b_next');
}
// Home by the gate: through it he drives on, and standing under it he is home.
asks(0);
v.jobs.show(false);
v.go(v.gate.x + 40, v.gate.z - 14, v.gate.heading + Math.PI);
run(0.5, false);
v.go(v.gate.x, v.gate.z, v.gate.heading + Math.PI);
v.drive.speed = 9;
run(0.3, false);
is(g.state().mode === 'road', 'driving through the gate sent him home');
v.drive.speed = 0;
v.go(v.gate.x + 40, v.gate.z - 14, v.gate.heading + Math.PI);
run(0.5, false);
v.go(v.gate.x, v.gate.z, v.gate.heading + Math.PI);
run(5);
is(g.state().mode === 'home', 'standing under the gate did not bring him home');
is(g.state().save.money === money + figures.owed, `the tin holds ${g.state().save.money}`);
await shot('loop_4_paid');
return { job: NAME, wrong, ...figures, money: g.state().save.money };
