// The car that opens (docs/garage.md), a step each time this is run, so that the page can be saved between:
//   npm run play -- "?garage&fresh&quality=low&blind" size=390x844 $(for i in 1 2 3 4 5 6; do echo run=scripts/runs/garage_open.js screen=open_$i; done)
// Each step also says what stands open, and stops with an error if that is not what should.
const until = (so, seconds = 60) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (so()) return true;
    g.step(1 / 60, false);
  }
  return false;
};
const settle = () => (until(() => false, 1.8), g.step(1 / 60), g.step(1 / 60));
const same = (want) => {
  const o = g.state().opens;
  const now = [o.left && 'left', o.right && 'right', o.bonnet && 'bonnet', o.boot && 'boot', o.topless && 'topless'].filter(Boolean).join(' ');
  if (now !== want) throw new Error(`open: "${now}", and it should be "${want}"`);
  return now;
};
const steps = [
  // Choosing the engine opens the bonnet; choosing the tyres shuts it again.
  async () => (g.money(500000), await g.act('open', 'parts'), await g.act('kind', 'engine'), settle(), same('bonnet')),
  async () => (await g.act('kind', 'tyres'), settle(), same('')),
  // What he opens himself stays open from one paper to the next.
  async () => (await g.act('open', 'car'), await g.act('swing', 'doors'), await g.act('swing', 'boot'), await g.act('tab', 'extras'), settle(), same('left right boot')),
  // The roof comes off, is paid for, and everything is shut before he drives.
  async () => (await g.act('tab', 'body'), await g.act('shelf', 'top'), await g.act('wear', 'top:off'), await g.act('keep'), settle(), same('left right boot topless')),
  async () => (await g.act('out'), until(() => g.home.driving), same('topless'), g.pilot(() => ({ steer: 0, throttle: 0.6, brake: 0, handbrake: 0, reset: false })), until(() => g.state().mode === 'road'), until(() => false, 2.2), g.pilot(null), g.step(1 / 60), same('topless')),
  // With a load to carry the roof is on again, and off when it is gone.
  async () => (await g.act('home'), until(() => g.state().mode === 'home' && !g.home.arriving, 20), until(() => false, 1), same('topless'), await g.act('job', 'steep'), settle(), same('')),
];
window.__at = (window.__at ?? -1) + 1;
const says = await steps[window.__at]?.();
return JSON.stringify({ step: window.__at + 1, open: says, mode: g.state().mode, wears: g.state().save.cars.coupe.wears.top, money: g.state().save.money });
