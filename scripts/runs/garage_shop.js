// Every paper in the garage, one each time this is run, so that the page can be saved between:
//   npm run play -- "?garage&fresh&purse&quality=low&blind" size=390x844 $(for i in 01 02 03 04 05 06 07 08 09 10 11 12 13 14; do echo run=scripts/runs/garage_shop.js screen=shop_$i; done)
const settle = (seconds = 1.8) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, false);
  // (The shop's photographs are taken one a drawn frame.)
  for (let i = 0; i < 40 && g.wanted(); i++) g.step(1 / 60);
};
const steps = [
  async () => g.money(400000),
  async () => g.act('open', 'parts'),
  async () => g.act('kind', 'diff'),
  async () => g.act('open', 'ecu'),
  async () => (await g.act('open', 'car'), g.act('kit', 'pass')),
  async () => (await g.act('undo'), await g.act('kit', 'broad'), await g.act('tab', 'paint'), g.act('wear', 'paint:indigo')),
  async () => (await g.act('shelf', 'split'), g.act('wear', 'split:slash')),
  async () => (await g.act('tab', 'wheels'), g.act('wear', 'wheel:petal')),
  async () => (await g.act('wear', 'metal:gold'), g.act('shelf', 'size')),
  async () => (await g.act('tab', 'extras'), g.act('wear', 'wing:swan')),
  async () => (await g.act('shelf', 'roof'), g.act('wear', 'roof:lantern')),
  async () => (await g.act('tab', 'glow'), g.act('wear', 'neon:violet')),
  async () => (await g.act('keep'), await g.act('tab', 'stance'), g.act('stand', '2')),
  async () => g.act('close'),
];
window.__at = (window.__at ?? -1) + 1;
await steps[window.__at]?.();
settle();
const s = g.state();
return JSON.stringify({ step: window.__at + 1, panel: s.panel, money: s.save.money, wears: s.save.cars.coupe.wears, owned: s.save.owned.concat(s.save.cars.coupe.owned) });
