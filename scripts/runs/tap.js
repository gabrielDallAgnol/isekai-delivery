// npm run play -- "?flat&open&blind" size=390x844 run=scripts/runs/tap.js   Does the car do what a player's hands really do: keys, a thumb that flicks the stick from the accelerator to the handbrake and back, a thumb that lifts and comes down on the handbrake? On empty ground with nothing loaded (src/labs/flatLab.ts), at three speeds; nothing is drawn. `&stage=3` for every part. (The same without a page is `npm run bench -- handling`.) `angle` is the tail a second and a half after the tap, in degrees; `ends` is seconds from the steering let go until it is straight. Then the two bigger moves: the steering thrown over in a slide with no second tap (`across`: the tail out the other side after a second), and the handbrake held for 0.9 s (`round`: degrees the nose has turned a second and a half later, and the speed left). Last, what each side of the stick asks for (`stick`).
const drive = g.drive;
const deg = (r) => (r * 180) / Math.PI;
const wait = (seconds, until) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    g.step(1 / 60, false);
    if (until?.()) return +((i + 1) / 60).toFixed(2);
  }
  return seconds;
};
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
const canvas = g.renderer.domElement;
const touch = (el, type, pointerId, at) => el.dispatchEvent(new PointerEvent(type, { pointerId, pointerType: 'touch', bubbles: true, cancelable: true, ...at }));
// (A made-up finger cannot be captured.)
Element.prototype.setPointerCapture = () => {};
const steer = (on) => {
  if (!on) return touch(canvas, 'pointerup', 11, { clientX: 20, clientY: 500 });
  touch(canvas, 'pointerdown', 11, { clientX: 120, clientY: 500 });
  touch(canvas, 'pointermove', 11, { clientX: 20, clientY: 500 });
};
// (The stick is drawn once a finger has touched the page.)
touch(canvas, 'pointerdown', 9, { clientX: 100, clientY: 500 });
touch(canvas, 'pointerup', 9, { clientX: 100, clientY: 500 });
const stick = document.getElementById('pedals');
const seat = stick.getBoundingClientRect();
const out = (x, y) => ({ clientX: seat.left + seat.width / 2 + x, clientY: seat.top + seat.height / 2 + y });
const [gas, hand] = [out(0, 0), out(-50, 0)];
const press = (at) => touch(stick, 'pointerdown', 12, at);
const slide = (at) => touch(stick, 'pointermove', 12, at);
const lift = () => touch(stick, 'pointerup', 12, gas);
const ways = {
  keys: { go: () => key('KeyW', true), rest: () => key('KeyW', false), steer: (on) => key('KeyA', on), tap: () => (key('Space', true), wait(0.07), key('Space', false)) },
  'thumb flicks': { go: () => press(gas), rest: lift, steer, tap: () => (slide(hand), wait(0.12), slide(gas)) },
  'thumb lands': { go: () => press(gas), rest: lift, steer, tap: () => (lift(), wait(0.12), press(hand), wait(0.1), lift(), wait(0.15), press(gas)) },
};
const flat = (way, speed) => {
  drive.posts = [];
  drive.blocks = [];
  drive.limits = drive.ground = drive.bumps = null;
  g.place(0, 0, 0);
  way.go();
  wait(30, () => drive.speed >= speed);
};
const holds = {
  keys: { on: () => key('Space', true), off: () => key('Space', false), left: (on) => key('KeyA', on), right: (on) => key('KeyD', on) },
  'thumb flicks': { on: () => slide(hand), off: () => slide(gas), left: steer, right: (on) => (on ? (touch(canvas, 'pointerdown', 11, { clientX: 120, clientY: 500 }), touch(canvas, 'pointermove', 11, { clientX: 230, clientY: 500 })) : touch(canvas, 'pointerup', 11, { clientX: 230, clientY: 500 })) },
};
const said = {};
for (const [name, way] of Object.entries(ways)) for (const speed of [12, 18, 25]) {
  drive.posts = [];
  drive.blocks = [];
  drive.limits = drive.ground = drive.bumps = null;
  g.place(0, 0, 0);
  way.go();
  wait(30, () => drive.speed >= speed);
  way.steer(true);
  wait(0.1);
  way.tap();
  wait(1.5);
  const angle = Math.round(Math.abs(deg(drive.slip)));
  way.steer(false);
  const ends = wait(3, () => Math.abs(deg(drive.slip)) < 4);
  way.rest();
  said[`${name}, ${speed} m/s`] = { slides: angle > 15, angle, ends: angle > 15 ? ends : null };
}
for (const [name, hold] of Object.entries(holds)) for (const speed of [12, 18, 25]) {
  const way = ways[name];
  flat(way, speed);
  hold.left(true);
  way.tap();
  wait(1.2);
  const one = Math.round(deg(drive.slip));
  hold.left(false);
  hold.right(true);
  wait(1);
  const other = Math.round(deg(drive.slip));
  hold.right(false);
  wait(1);
  way.rest();
  flat(way, speed);
  const [nose, had] = [drive.heading, drive.going];
  hold.left(true);
  hold.on();
  wait(0.9);
  hold.off();
  wait(1.5);
  said[`${name}, ${speed} m/s, big moves`] = { across: `${one} to ${other}`, round: Math.round(deg(drive.heading - nose)), left: `${Math.round((100 * drive.going) / had)}%` };
  hold.left(false);
  wait(1);
  way.rest();
}
// (Under way, and stood again each time: what the stick asked for is read from what the car did.)
const pushes = { middle: gas, right: out(60, 0), up: out(0, -55), down: out(0, 55), 'far down': out(20, 200), handbrake: hand };
said.stick = {};
for (const [name, at] of Object.entries(pushes)) {
  flat(ways.keys, 15);
  ways.keys.rest();
  const had = drive.speed;
  press(at);
  let burnt = false;
  wait(0.5, () => ((burnt ||= drive.burning), false));
  said.stick[name] = `${drive.speed > had ? 'faster' : 'slower'} by ${Math.abs(drive.speed - had).toFixed(1)} m/s${burnt ? ', on nitro' : ''}`;
  lift();
}
return said;
