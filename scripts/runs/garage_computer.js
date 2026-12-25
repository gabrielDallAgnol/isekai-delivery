// The computer in the garage, a step each time this is run, so that the page can be saved between:
//   npm run play -- "?garage&world=town&fresh&quality=low&blind" size=390x844 $(for i in 01 02 03 04 05 06 07 08 09 10 11 12; do echo run=scripts/runs/garage_computer.js screen=pc_$i; done)
// Both games are played by a simple player that presses when the game says a good one would, and is late now and then: it shows that they can be played and won, and says nothing about whether they are fun.
const wait = (seconds) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, false);
  g.step(1 / 60);
};
const must = (so, says) => {
  if (!so) throw new Error(says);
};
const save = () => g.state().save;
/** Play until this many, or until it is over. */
const play = (to, hold) => {
  for (let i = 0; i < 60 * 240; i++) {
    const { playing } = g.computer;
    if (!playing || playing.over || playing.score >= to) break;
    if (hold) g.computer.press(playing.wants());
    else if (playing.wants()) (g.computer.press(true), g.computer.press(false));
    g.step(1 / 60, false);
  }
  g.step(1 / 60);
  return g.computer.playing?.score ?? null;
};
/** Then lose. */
const lose = () => {
  for (let i = 0; i < 60 * 60 && g.computer.playing; i++) {
    g.computer.press(i % 40 < 2);
    g.step(1 / 60, false);
  }
  g.step(1 / 60);
  must(!g.computer.playing, 'the game should be over');
};
const steps = [
  async () => (await g.act('open', 'computer'), wait(1.2)),
  async () => (await g.act('app', 'work'), wait(0.3)),
  async () => (await g.act('peek', 'night'), wait(0.3)),
  async () => (g.money(100000), await g.act('app', 'market'), wait(0.3), must(save().finds.names.length === 3, 'three finds')),
  async () => {
    const [name] = save().finds.names;
    const had = save().money;
    await g.act('find', name);
    must(save().decor.includes(name) && save().money < had, 'the find should be his, and paid for');
    const paid = save().money;
    await g.act('find', name);
    must(save().money === paid, 'and paid for only once');
    wait(0.3);
  },
  async () => (await g.act('app', 'hairpins'), wait(0.3)),
  async () => (await g.act('play'), play(9, true)),
  async () => {
    const made = play(27, true);
    must(made >= 25, `the simple player should reach 25 bends, and came to ${made}`);
    lose();
    must(save().decor.includes('cup') && save().games.hairpins >= 25, 'the cup should be won');
    return made;
  },
  async () => (await g.act('app', 'roof'), await g.act('play'), play(6, false)),
  async () => {
    const made = play(13, false);
    must(made >= 12, `the simple player should stack 12, and came to ${made}`);
    lose();
    must(save().decor.includes('robot') && save().games.roof >= 12, 'the robot should be won');
    return made;
  },
  async () => (await g.act('putup', 'robot'), wait(1.8), must(Object.values(save().hung).includes('robot'), 'the robot should stand in the room')),
  async () => (await g.act('back'), await g.act('back'), await g.act('open', 'computer'), await g.act('app', 'walls'), await g.act('wall', 'night'), wait(1), must(save().wall === 'night', 'the wallpaper should be kept')),
];
window.__at = (window.__at ?? -1) + 1;
const done = await steps[window.__at]?.();
await new Promise((ok) => setTimeout(ok, 450));
const s = g.state();
return JSON.stringify({ step: window.__at + 1, done, panel: s.panel, app: s.app, money: s.save.money, games: s.save.games, trips: s.save.trips });
