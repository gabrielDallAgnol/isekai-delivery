// The job board on the garage's computer, a step each time this is run, so that the page itself can be saved between. On a
// phone held either way:
//   npm run play -- "?quality=low&blind" size=390x844 $(for i in 1 2 3 4; do echo run=scripts/runs/board.js screen=board_$i; done)
// The first time out; an old save, from before the further deliveries and with no count of its own; everything open and most
// of it done; and one of the last being read. It stops with an error if a delivery is missing, or is there that should not be.
const wait = (seconds) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, false);
  g.step(1 / 60);
};
const KEY = 'isekai-valley-jobs';
// (Without the day's own, which stand above them: valley_board.js and day_board.js look at those.)
const rows = () => [...document.querySelectorAll('#g-pc .job')].map((row) => row.dataset.with).filter((name) => !name.startsWith('day:'));
const days = () => document.querySelectorAll('#g-pc .job[data-with^="day:"]').length;
const must = (so, says) => {
  if (!so) throw new Error(says);
};
const open = async () => (await g.act('open', 'computer'), await g.act('app', ''), await g.act('app', 'work'), wait(0.4));
const steps = [
  async () => (localStorage.removeItem(KEY), await open(), wait(1), must(rows().length === 5, `five at first: ${rows()}`), must(/Two more deliveries/.test(document.querySelector('#g-pc .more').textContent), 'it says what opens the next')),
  async () => {
    localStorage.setItem(KEY, JSON.stringify({ bowls: { mark: 1, paid: 12000 }, eel: { mark: 0, paid: 18000, figure: 25.4 }, ice: { mark: 3, paid: 3000 } }));
    await open();
    must(rows().length === 7 && rows().at(-1) === 'candle' && !days(), `an old save with three done has two more: ${rows()}`);
  },
  async () => {
    const all = ['bowls', 'eel', 'umbrellas', 'market', 'ice', 'letter', 'candle'];
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(all.map((name, k) => [name, { mark: k % 4, paid: 9000, times: 2 }]))));
    await open();
    must(rows().length === 11 && days() === 5 && !document.querySelector('#g-pc .more'), `all of them, and the day's five: ${rows()}, ${days()}`);
  },
  async () => (await g.act('peek', 'eggs'), wait(0.4), must(document.querySelector('#g-pc .job.on')?.dataset.with === 'eggs', 'the last can be read')),
];
globalThis.boardStep = (globalThis.boardStep ?? -1) + 1;
await steps[globalThis.boardStep]();
return { step: globalThis.boardStep + 1, rows: rows().length };
