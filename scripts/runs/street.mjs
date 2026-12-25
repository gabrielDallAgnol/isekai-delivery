// node --experimental-strip-types scripts/runs/street.mjs   Street handling, measured on open flat ground with no page
// and no picture, so it takes a second: how fast it goes, stops and turns, what a pull of the handbrake does, what
// nitro adds, and what a wall does. What each came to is in docs/town.md, "Street handling". (It drives
// src/car/labDrive.ts itself: the one file, and nothing round it.)
const { LabDrive } = await import(process.env.DRIVE ?? '../../src/car/labDrive.ts');
const deg = (r) => (r * 180) / Math.PI;
const say = (v, n = 1) => +v.toFixed(n);
const REST = { steer: 0, throttle: 0, brake: 0, handbrake: 0, reset: false, keys: true };
const run = (d, asked, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    d.step({ ...REST, ...asked }, 1 / 60);
    if (each?.((i + 1) / 60) === false) return (i + 1) / 60;
  }
  return seconds;
};
const at = (speed, tune) => {
  const d = new LabDrive();
  Object.assign(d.tune, tune);
  d.place(0, 0, 0);
  if (speed) run(d, { throttle: 1 }, 40, () => d.speed < speed);
  d.nitro = 0;
  return d;
};
const said = {};
const kmh = (v) => Math.round(v * 3.6);

for (const [name, tune] of [['as it comes', {}], ['every part bolted on', { push: 1.42 * 1.65 * 1.06 * 1.14, top: 1.12, front: 1.3, rear: 1.26, brakes: 1.5 }]]) {
  const d = at(0, tune);
  let hundred = null;
  run(d, { throttle: 1 }, 25, (t) => void (hundred ??= d.speed > 27.78 ? t : null));
  const most = d.speed;
  const from = d.z;
  const stops = run(d, { brake: 1 }, 10, () => d.speed > 0.3);
  const n = at(0, tune);
  let far = 0;
  n.nitro = 1;
  run(n, { throttle: 1 }, 20);
  n.nitro = 1;
  run(n, { throttle: 1, nitro: true }, 3.5, () => void (far = Math.max(far, n.speed)));
  said[`straight, ${name}`] = { 'seconds to 100 km/h': hundred && say(hundred), 'most km/h': kmh(most), 'with nitro': kmh(far), 'stops in': `${say(stops)} s, ${say(Math.abs(d.z - from), 0)} m` };
}

/** Held over with the throttle down: how round the path is, and how far the tail goes. */
for (const speed of [10, 15, 20, 25, 30, 36]) {
  const d = at(speed);
  let out = 0;
  run(d, { throttle: 0.9, steer: 1 }, 0.8);
  const way = () => d.heading + d.slip;
  const [w0, s0] = [way(), Math.hypot(d.speed)];
  let turned = 0;
  let far = 0;
  let was = w0;
  let [x, z] = [d.x, d.z];
  run(d, { throttle: 0.9, steer: 1 }, 1, () => {
    turned += way() - was;
    was = way();
    far += Math.hypot(d.x - x, d.z - z);
    [x, z] = [d.x, d.z];
    out = Math.max(out, Math.abs(deg(d.slip)));
  });
  said[`full lock at ${speed} m/s`] = { radius: say(far / Math.abs(turned)), 'going, after': say(s0), 'tail out at most': say(out) };
}

/** A pull of the handbrake and no more, then the steering held. */
for (const speed of [12, 18, 25, 32]) for (const pull of [0.06, 0.3]) {
  const d = at(speed);
  run(d, { throttle: 1, steer: 1, handbrake: 1 }, pull);
  const angles = [];
  let least = Infinity;
  const h0 = d.heading + d.slip;
  run(d, { throttle: 1, steer: 1 }, 2.5, (t) => {
    if (t > 0.6) angles.push(Math.abs(deg(d.slip)));
    least = Math.min(least, Math.hypot(d.speed, Math.tan(d.slip) * d.speed));
  });
  const turned = Math.abs(deg(d.heading + d.slip - h0));
  const kept = d.drifting;
  const straight = run(d, { throttle: 1 }, 3, () => Math.abs(deg(d.slip)) > 4);
  said[`handbrake ${pull} s at ${speed} m/s`] = { 'still sliding 2.5 s on': kept, angle: `${say(Math.min(...angles), 0)} to ${say(Math.max(...angles), 0)}`, 'least speed': say(least), 'way turned': say(turned, 0), 'straight again after': say(straight), nitro: say(d.nitro, 2) };
}

{ // One slide into another: the wheel thrown over and the handbrake pulled again.
  const d = at(22);
  run(d, { throttle: 1, steer: 1, handbrake: 1 }, 0.3);
  run(d, { throttle: 1, steer: 1 }, 1);
  const a = deg(d.slip);
  run(d, { throttle: 1, steer: -1 }, 0.5);
  run(d, { throttle: 1, steer: -1, handbrake: 1 }, 0.3);
  run(d, { throttle: 1, steer: -1 }, 0.8);
  said['one slide into another'] = { from: say(a, 0), to: say(deg(d.slip), 0), going: say(d.speed) };
}
for (const angle of [15, 30, 60]) { // Into a long wall.
  const d = at(28);
  d.blocks = [{ x: d.x - Math.sign(1) * 0, z: d.z - 40, halfW: 200, halfD: 1, angle: 0 }];
  d.heading = 0;
  d.blocks[0].angle = Math.PI / 2 - (angle * Math.PI) / 180;
  let hit = null;
  run(d, { throttle: 1 }, 3, (t) => void (hit ??= Math.abs(d.speed) < 27.5 && t > 0.3 ? t : null));
  said[`a wall, ${angle} degrees off, at 28 m/s`] = { 'speed 1 to 2 s after': say(d.speed) };
}
{ // The steering waggled at speed on keys: does it settle?
  const d = at(34);
  for (let i = 0; i < 6; i++) run(d, { throttle: 1, steer: i % 2 ? 1 : -1 }, 0.25);
  const settles = run(d, { throttle: 1 }, 3, () => Math.abs(deg(d.slip)) > 1);
  said['waggled at 34 m/s'] = { 'straight after': say(settles, 2), speed: say(d.speed) };
}
console.log(JSON.stringify(said, null, 1).replace(/\{\n\s+/g, '{ ').replace(/,\n\s{2,}/g, ', ').replace(/\n\s+\}/g, ' }'));
