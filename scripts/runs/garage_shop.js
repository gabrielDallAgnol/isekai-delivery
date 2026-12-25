// Every page in the garage, one each time this is run, so that the page can be saved between:
//   npm run play -- "?garage&fresh&purse&quality=low&blind" size=390x844 $(for i in 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25; do echo run=scripts/runs/garage_shop.js screen=shop_$i; done)
// It picks things for the car and for the room, pays for them all on one receipt, and stops with an error if a sum, a basket or what is his afterwards is not what it should be.
const settle = (seconds = 1.8) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, false);
  // (The shop's photographs are taken one a drawn frame.)
  for (let i = 0; i < 40 && g.wanted(); i++) g.step(1 / 60);
};
const must = (so, says) => {
  if (!so) throw new Error(`${says}: ${JSON.stringify(g.state().basket)}`);
};
const steps = [
  [async () => g.money(400000)],
  [async () => g.act('open', 'car'), () => must(g.state().pins === 8, 'eight pins on the car')],
  [async () => g.act('group', 'paint')],
  [async () => (await g.act('wear', 'paint:indigo'), await g.act('shelf', 'split'), g.act('wear', 'split:slash'))],
  [async () => (await g.act('back'), await g.act('group', 'wheels'), g.act('wear', 'wheel:petal'))],
  [async () => (await g.act('wear', 'metal:gold'), g.act('shelf', 'size'))],
  [async () => (await g.act('back'), await g.act('group', 'body'), g.act('kit', 'broad'))],
  [async () => (await g.act('back'), await g.act('group', 'tail'), g.act('wear', 'wing:swan'))],
  [async () => (await g.act('back'), await g.act('group', 'roof'), await g.act('shelf', 'roof'), g.act('wear', 'roof:lantern'))],
  [async () => (await g.act('back'), await g.act('group', 'glow'), g.act('wear', 'neon:violet'))],
  [async () => (await g.act('back'), await g.act('group', 'stance'), g.act('stand', '2'))],
  [async () => g.act('open', 'stance')],
  [async () => (await g.act('back'), g.act('side', 'parts')), () => must(g.state().pins === 9, 'nine pins for the parts')],
  [async () => (await g.act('kind', 'diff'), g.act('stage', '2'))],
  [async () => (await g.act('back'), await g.act('kind', 'turbo'), g.act('stage', '3'))],
  [async () => (await g.act('back'), await g.act('kind', 'nitro'), g.act('stage', '1'))],
  [async () => g.act('side', 'feel')],
  [async () => g.act('open', 'ecu')],
  [async () => (await g.act('back'), await g.act('back'), g.act('open', 'room')), () => must(g.state().pins === 14, 'fourteen pins in the room')],
  [async () => (await g.act('place', 'rack'), await g.act('decor', 'radio'), await g.act('spot', 'shelf_b'), g.act('decor', 'fan'))],
  [async () => (await g.act('back'), await g.act('place', 'left_floor'), g.act('decor', 'pine'))],
  [async () => (await g.act('back'), await g.act('place', 'door'), g.act('decor', 'door_carp'))],
  [async () => (await g.act('back'), g.act('pay'))],
  [
    async () => {
      const { lines, sum } = g.state().basket;
      const had = g.state().save.money;
      // One thing is left out, and the rest is paid for: once, and to the yen.
      const out = lines.find((l) => l.id.startsWith('decor/'));
      await g.act('unpick', out.id);
      must(g.state().basket.sum === sum - out.price, 'left out, it should cost less by its price');
      await g.act('buy');
      must(g.state().save.money === had - sum + out.price, 'the tin should be less by the sum');
      must(g.state().basket.lines.length === 0, 'nothing should be left to pay');
      must(g.state().panel === 'fit', 'the parts should be ready to be bolted on');
    },
  ],
  [
    async () => {
      await g.act('skip');
      const { fitted } = g.state().save.cars.coupe;
      must(fitted.diff === 2 && fitted.turbo === 3 && fitted.nitro === 1, 'all three parts should be on');
      await g.act('back');
    },
  ],
];
window.__at = (window.__at ?? -1) + 1;
const [step, check] = steps[window.__at] ?? [];
await step?.();
settle();
check?.();
// (The pins come up in a quarter of a second by the clock on the wall.)
await new Promise((done) => setTimeout(done, 350));
const s = g.state();
return JSON.stringify({ step: window.__at + 1, panel: s.panel, at: s.at, shelf: s.shelf, basket: s.basket.lines.length, sum: s.basket.sum, money: s.save.money });
