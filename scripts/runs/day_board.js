// The day's board (docs/garage.md) from the garage and home again, a step each time this is run, so that the page itself can
// be saved between. On a phone held either way:
//   npm run play -- "?fresh&quality=low&blind" size=844x390 $(for i in 1 2 3 4 5 6; do echo run=scripts/runs/day_board.js screen=board_$i; done)
// The list on the computer with four of the day's five done; the fifth read and taken; out, its load fetched and handed in,
// the paper that says the board is whole; home, the money and what there was for all five; the list again, with what lies
// under the stone. `&day=20900` in the switches is another day. It stops with an error at whatever is not as it should be, and the last step says "All checks hold."
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const run = (seconds) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, false);
  g.step(1 / 60);
};
const must = (so, says) => {
  if (!so) throw new Error(says);
};
const KEY = 'isekai-valley-jobs';
const text = (of) => document.querySelector(of)?.textContent.replace(/\s+/g, ' ') ?? '';
const board = await import('/src/valley/board.ts');
const { VALLEY_JOBS, valleyJob } = await import('/src/valley/jobsList.ts');
const ready = async () => {
  g.manual = false;
  if (!g.valley) g.way.pace.hurry();
  for (let k = 0; !g.way.ready && k < 1800; k++) await wait(30);
  g.manual = true;
  must(g.way.ready, 'the valley was not made');
};
const own = (globalThis.dayBoard ??= { step: 0 });
const steps = [
  async () => {
    const asked = Number(new URLSearchParams(location.search).get('day'));
    if (asked) {
      const Real = Date;
      const ahead = (asked - board.dayNow()) * 864e5;
      globalThis.Date = class extends Real {
        constructor(...args) {
          super(...(args.length ? args : [Real.now() + ahead]));
        }
        static now() {
          return Real.now() + ahead;
        }
      };
    }
    const five = board.fiveOf(board.dayNow());
    must(five.length === 5, `there are ${five.length} today`);
    // (The last of them is one that can be brought by being put down in its rings.)
    own.last = five.findLast((name) => valleyJob(name).kind !== 'sideways');
    const kept = Object.fromEntries([...VALLEY_JOBS.map(({ name }) => name), ...five.filter((name) => name !== own.last)].map((name, k) => [name, { mark: k % 3, paid: 9000, times: 1 }]));
    localStorage.setItem(KEY, JSON.stringify(kept));
    dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: JSON.stringify(kept) }));
    await ready();
    await g.act('open', 'computer');
    await g.act('app', 'work');
    run(1.2);
    must(document.querySelectorAll('#g-pc .job[data-with^="day:"]').length === 5, 'the computer has the five');
    must(document.querySelector('#g-pc .job.on')?.dataset.with === own.last, 'and shows the one that is left to do');
    own.gift = document.querySelector('#g-pc h4 span').textContent.replace('All five: ', '');
    must(own.gift.length > 3, `and says what there is for all five: ${own.gift}`);
  },
  async () => {
    await g.act('job', own.last);
    run(0.5);
    must(g.state().save.job === own.last, 'it is taken');
    must(JSON.parse(localStorage.getItem('isekai-garage-2')).job === own.last, 'and kept as taken');
  },
  async () => {
    await g.act('out');
    for (let k = 0; g.state().mode !== 'road' && k < 900; k++) g.step(1 / 60, false);
    must(g.state().mode === 'road', 'the car did not get out');
    const { jobs, drive } = g.valley;
    const job = valleyJob(own.last);
    const { from, to, first } = jobs.state().places[own.last];
    must(jobs.state().waits === own.last, 'its load waits for him, and is on the maps');
    const nose = Math.atan2(-job.faces.x, -job.faces.z);
    g.valley.go(from.x, from.z, nose);
    run(1);
    must(jobs.state().phase === 'ready', `the load was not put on: ${jobs.state().phase}`);
    g.pilot(() => ({ steer: 0, throttle: 0.8, brake: 0, handbrake: 0, reset: false }));
    for (let k = 0; jobs.state().phase === 'ready' && k < 400; k++) g.step(1 / 60, false);
    must(jobs.state().phase === 'on', 'the clock did not start');
    g.pilot(() => ({ steer: 0, throttle: 0, brake: 1, handbrake: 0, reset: false }));
    drive.speed = 0;
    if (job.kind === 'trouble') jobs.broke({ worth: 999, kind: 'pot', x: (job.counts.x[0] + job.counts.x[1]) / 2, z: (job.counts.z[0] + job.counts.z[1]) / 2 });
    if (first) g.valley.go(first.x, first.z, 0), run(0.6);
    g.valley.go(to.x, to.z, 0);
    run(4);
    must(jobs.open && /That is the whole board/.test(text('#vj-cards')), `its paper says that this was the last of the five: ${text('#vj-cards')}`);
    must(text('#vj-cards').includes(own.gift), `and what there is for it at home, ${own.gift}: ${text('#vj-cards')}`);
    must(g.state().save.days.length === 1, 'the day is written down');
  },
  async () => {
    g.valley.jobs.show(false);
    await g.act('home');
    run(5);
    must(g.state().mode === 'home', 'he is not home');
    must(g.state().save.decor.length === 1 || own.gift.startsWith('¥'), `the gift is his: ${g.state().save.decor}`);
  },
  async () => {
    await g.act('close');
    await g.act('open', 'computer');
    await g.act('app', 'work');
    run(1);
    must(document.querySelectorAll('#g-pc .job[data-with^="day:"]').length === 6 && /under the stone/.test(text('#g-pc h4 span')), 'one more lies under the stone');
  },
  async () => {
    const [stone] = board.boardOn(JSON.parse(localStorage.getItem(KEY)), 99).stones;
    await g.act('peek', stone);
    run(0.4);
    must(document.querySelector('#g-pc .job.on')?.dataset.with === stone, 'and it can be read');
  },
];
await steps[own.step]();
// (What slides in and out does so by the page's own clock, and is to have stopped for the picture.)
await wait(700);
g.step(1 / 60);
own.step++;
return own.step === steps.length ? 'All checks hold.' : { step: own.step, last: own.last, gift: own.gift };
