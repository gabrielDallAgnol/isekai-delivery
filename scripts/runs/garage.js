// The garage's whole loop, a step each time this is run, so that the page can be saved between:
//   npm run play -- "?garage&world=town&fresh&quality=low&blind" size=390x844 $(for i in 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16; do echo run=scripts/runs/garage.js screen=garage_$i; done)
// `&blind` leaves out every picture but the ones that are saved. Pictures in scratch/shots/garage_*.jpg. The car is driven by a simple driver written here, who keeps to the middle of the road and lifts for the bends: it checks the loop and says nothing about how the driving feels.
const until = (so, seconds = 60) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (so()) return true;
    g.step(1 / 60, false);
  }
  return false;
};
/** Keep to the road at about this pace, going down it (1) or up (-1), and stop at the end of it. */
const driver = (pace, way = 1) => () => {
  const r = g.road;
  const d = r.drive;
  if (g.state().mode !== 'road') return { steer: 0, throttle: 0.6, brake: 0, handbrake: 0, reset: false };
  const to = r.at(Math.max(0, r.along + way * (6 + d.speed * 0.6)));
  if (way < 0 && r.along < 8) Object.assign(to, { x: r.gate.x + Math.sin(r.gate.heading) * 6, z: r.gate.z + Math.cos(r.gate.heading) * 6 });
  let off = Math.atan2(-(to.x - d.x), -(to.z - d.z)) - d.heading;
  off = Math.atan2(Math.sin(off), Math.cos(off));
  const left = r.length - r.along;
  const most = way > 0 ? Math.min(pace * (1 - Math.min(0.5, Math.abs(off))), Math.sqrt(Math.max(0, left - 1) * 5)) : pace * (1 - Math.min(0.5, Math.abs(off)));
  return { steer: Math.max(-1, Math.min(1, -off * 2.4)), throttle: d.speed < most ? 0.7 : 0, brake: d.speed > most + 1 ? 0.6 : way > 0 && left < 2 ? 1 : 0, handbrake: 0, reset: false };
};
const bolt = () => {
  let held = 0;
  while (g.state().panel === 'fit' && held++ < 12) {
    g.hold(true);
    until(() => false, 1.2);
    g.hold(false);
    g.step(1 / 60, false);
  }
};
const settle = () => until(() => false, 1.6);
const steps = [
  () => settle(),
  async () => (await g.act('open', 'jobs'), settle(), await new Promise((ok) => setTimeout(ok, 500))),
  async () => (await g.act('job', 'steep'), await g.act('out'), until(() => g.home.driving), until(() => false, 0.5)),
  () => (g.pilot(driver(11)), until(() => g.state().mode === 'road'), until(() => false, 1.2)),
  () => until(() => g.road.along > 170),
  () => (until(() => g.state().panel === 'note'), until(() => false, 0.6)),
  async () => (await g.act('drive'), g.pilot(null), (g.road.drive.heading += Math.PI), g.pilot(driver(12, -1)), until(() => g.road.along < 26, 90)),
  () => (until(() => g.state().mode === 'home', 20), g.pilot(null), until(() => g.state().panel === 'note', 6), settle()),
  async () => (await g.act('hang'), settle(), await g.act('decor', 'sandals'), settle()),
  async () => (g.money(60000), await g.act('side', 'parts'), settle(), await g.act('kind', 'diff'), await g.act('stage', '2'), settle()),
  async () => (await g.act('pay'), await g.act('buy'), settle(), g.hold(true), until(() => false, 0.9), g.hold(false), g.step(1 / 60, false), g.hold(true), until(() => false, 0.4)),
  () => (g.hold(false), bolt(), until(() => false, 0.8)),
  async () => (await g.act('group', 'paint'), await g.act('wear', 'paint:indigo'), await g.act('pay'), await g.act('buy'), settle()),
  async () => (await g.act('group', 'wheels'), await g.act('wear', 'wheel:mesh'), await g.act('wear', 'metal:gold'), settle()),
  async () => (await g.act('pay'), await g.act('buy'), await g.act('group', 'stance'), await g.act('stand', '1'), settle()),
  async () => (await g.act('back'), await g.act('back'), settle()),
];
window.__at = (window.__at ?? -1) + 1;
const done = await steps[window.__at]?.();
const s = g.state();
return JSON.stringify({ step: window.__at + 1, done, mode: s.mode, panel: s.panel, money: s.save.money, owed: s.save.owed?.pay, whole: s.whole, slides: s.slides, along: s.along, fitted: s.save.cars.coupe.fitted, hung: s.save.hung });
