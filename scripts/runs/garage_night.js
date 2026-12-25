// The night job with everything that shines, and the ECU opened by the roadside:
//   npm run play -- "?garage&world=town&fresh&purse&quality=low&blind" size=390x844 $(for i in 1 2 3; do echo run=scripts/runs/garage_night.js screen=night_$i; done)
const until = (so, seconds = 60) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (so()) return true;
    g.step(1 / 60, false);
  }
  return false;
};
const go = (steer, throttle, handbrake = 0) => () => ({ steer, throttle, brake: 0, handbrake, reset: false });
const steps = [
  async () => {
    g.money(400000);
    await g.act('kit', 'broad');
    for (const w of ['paint:ink', 'split:low', 'paint2:mustard', 'wing:blade', 'roof:rack', 'lamps:yellow', 'neon:ice', 'wheel:fan', 'metal:gold']) await g.act('wear', w);
    (await g.act('pay'), await g.act('buy'));
    await g.act('stand', '1');
    await g.act('job', 'night');
    await g.act('out');
    until(() => g.home.driving);
    g.pilot(go(0, 0.7));
    until(() => g.state().mode === 'road');
    until(() => g.road.along > 26, 8);
    until(() => false, 0.6);
  },
  async () => (await g.act('open', 'ecu'), (window.__was = [g.road.along, g.road.drive.tune.rear]), await g.act('preset', 'sideways'), until(() => false, 1)),
  async () => {
    const waited = g.road.along === window.__was[0];
    await g.act('back');
    window.__tune = { waited, rear: [window.__was[1], g.road.drive.tune.rear] };
    g.pilot(go(0.9, 1, 1));
    until(() => Math.abs(g.road.drive.slip) > 0.3, 3);
    until(() => false, 0.15);
  },
];
window.__at = (window.__at ?? -1) + 1;
await steps[window.__at]?.();
const s = g.state();
return JSON.stringify({ step: window.__at + 1, mode: s.mode, panel: s.panel, money: s.save.money, along: s.along, speed: s.speed, ecu: window.__tune });
