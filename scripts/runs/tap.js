// npm run play -- "?town&blind" size=390x844 run=scripts/runs/tap.js   Does a tap start a slide in the game itself, with what a player really does: keys, a thumb that rolls from the accelerator up to the handbrake and back, a thumb that hops across, a second finger. On open flat ground, at three speeds; nothing is drawn. (The same without a page is `npm run bench -- handling`.) `angle` is the tail a second and a half after the tap, in degrees; `ends` is seconds from the steering let go until it is straight.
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
const pedal = (name) => [...document.querySelectorAll('div')].find((el) => el.firstChild?.textContent === name && !el.querySelector('div div'));
const middle = (el) => {
  const r = el.getBoundingClientRect();
  return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
};
const touch = (el, type, pointerId, at) => el.dispatchEvent(new PointerEvent(type, { pointerId, pointerType: 'touch', bubbles: true, cancelable: true, ...at }));
// (A made-up finger cannot be captured.)
Element.prototype.setPointerCapture = () => {};
const steer = (on) => {
  if (!on) return touch(canvas, 'pointerup', 11, { clientX: 20, clientY: 500 });
  touch(canvas, 'pointerdown', 11, { clientX: 120, clientY: 500 });
  touch(canvas, 'pointermove', 11, { clientX: 20, clientY: 500 });
};
// (The pedals are drawn once a finger has touched the page.)
touch(canvas, 'pointerdown', 9, { clientX: 100, clientY: 500 });
touch(canvas, 'pointerup', 9, { clientX: 100, clientY: 500 });
const [gas, drift] = [pedal('GAS'), pedal('DRIFT')];
const ways = {
  keys: { go: () => key('KeyW', true), rest: () => key('KeyW', false), steer: (on) => key('KeyA', on), tap: () => (key('Space', true), wait(0.07), key('Space', false)) },
  'thumb rolls': { go: () => touch(gas, 'pointerdown', 12, middle(gas)), rest: () => touch(gas, 'pointerup', 12, middle(gas)), steer, tap: () => (touch(gas, 'pointermove', 12, middle(drift)), wait(0.12), touch(gas, 'pointermove', 12, middle(gas))) },
  'thumb hops': { go: () => touch(gas, 'pointerdown', 12, middle(gas)), rest: () => touch(gas, 'pointerup', 12, middle(gas)), steer, tap: () => (touch(gas, 'pointerup', 12, middle(gas)), wait(0.12), touch(drift, 'pointerdown', 13, middle(drift)), wait(0.1), touch(drift, 'pointerup', 13, middle(drift)), wait(0.15), touch(gas, 'pointerdown', 12, middle(gas))) },
  'second finger': { go: () => touch(gas, 'pointerdown', 12, middle(gas)), rest: () => touch(gas, 'pointerup', 12, middle(gas)), steer, tap: () => (touch(drift, 'pointerdown', 13, middle(drift)), wait(0.08), touch(drift, 'pointerup', 13, middle(drift))) },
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
return said;
