// The way out of the garage and home again, by the page's own clock: is the garage smooth while the valley is made behind
// it, how long is it from Drive to the road, and does a job taken on the computer go the whole way round? On a phone's
// settings, the first time in a browser that has kept nothing:
//   npm run play -- "?fresh&quality=low" size=844x390 run=scripts/runs/way.js
// `&soon` in the switches presses Drive at once, before the valley can be there. Pictures: scratch/shots/way_*.jpg.
// (Here pictures are drawn without a graphics chip, so whatever draws takes many times as long as on a phone. The longest
// piece of work of each maker is the figure to look at: it is the page's own work, and as long as that here.)
const soon = new URLSearchParams(location.search).has('soon');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const until = async (so, ms) => {
  const from = performance.now();
  while (!so() && performance.now() - from < ms) await wait(16);
  return Math.round(performance.now() - from);
};
/** How long each picture took to come, while something goes on. */
const frames = async (during) => {
  const took = [];
  let last = performance.now();
  let on = true;
  const look = (now) => (took.push(now - last), (last = now), on && requestAnimationFrame(look));
  requestAnimationFrame(look);
  const value = await during();
  on = false;
  took.sort((a, b) => a - b);
  return { value, pictures: took.length, middle: Math.round(took[took.length >> 1]), slowTenth: Math.round(took[Math.floor(took.length * 0.9)]), longest: Math.round(took.at(-1)) };
};
const out = {};
// (The page keeps its own time: that is what is being looked at.)
g.manual = false;
out.garageThereMs = Math.round(performance.now());
if (!soon) {
  const made = await frames(() => until(() => g.way.ready, 90000));
  out.making = { seconds: made.value / 1000, pictures: made.pictures, middle: made.middle, slowTenth: made.slowTenth, longest: made.longest };
  out.quiet = await frames(() => wait(1500));
}
out.pieces = { ...g.way.pace.longest };
await g.act('job', 'bowls');
await shot('way_garage');
const from = performance.now();
await g.act('out');
out.doorUp = await until(() => g.home.opens, 60000);
await wait(200);
await shot('way_door');
await until(() => g.state().mode === 'road', 20000);
out.driveToRoadMs = Math.round(performance.now() - from);
const v = g.valley;
await wait(700);
await shot('way_out');
out.state = v.jobs.state().phase;
out.waits = v.jobs.state().waits;
out.speed = +v.drive.speed.toFixed(1);
out.pieces = { ...g.way.pace.longest };
return out;
