// npm run play -- "?town" run=scripts/runs/drift_shots.js   The car in a slide, to look at: on the road outside the south gate and in the square, from the chase camera and from beside it. Driven through the lab's own keys. Pictures in scratch/shots/drift_*.jpg; what is returned says what the car was doing in each.
g.names(false);
const drive = g.drive;
const deg = (radians) => (radians * 180) / Math.PI;
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
let down = [];
const keys = (held) => {
  const want = held ? held.split('+') : [];
  for (const code of down) if (!want.includes(code)) key(code, false);
  for (const code of want) if (!down.includes(code)) key(code, true);
  down = want;
};
/** Step without drawing: only the pictures are drawn. */
const frames = (seconds, until) => {
  for (let i = 0; i < Math.round(seconds * 60) && !until?.(); i++) g.step(1 / 60, false);
};
const seen = [];
const take = async (name) => {
  await shot(name);
  seen.push(`${name}: ${Math.abs(drive.speed).toFixed(1)} m/s along its nose, slip ${deg(drive.slip).toFixed(0)}, front wheels ${deg(drive.steer).toFixed(0)}, sliding ${drive.sliding.toFixed(2)}, ${g.scene.getObjectByName('dust').geometry.instanceCount} puffs`);
};
/** Look at the car from so far to the right of the way it is going and so far ahead of it, from so high. */
const beside = (right, ahead, high) => {
  const sin = Math.sin(drive.heading + drive.slip);
  const cos = Math.cos(drive.heading + drive.slip);
  g.view([drive.x + cos * right - sin * ahead, high, drive.z - sin * right - cos * ahead, drive.x, 0.6, drive.z]);
};

// The road outside the south gate: up to speed, turn in and lift, then hold it with the throttle.
g.place(0, 232, 0);
keys('KeyW');
frames(20, () => drive.speed >= 16);
keys('KeyA');
frames(0.7);
keys('KeyW+KeyA');
frames(1.3);
await take('drift_1_chase');
beside(-8, 1, 1.5);
await take('drift_2_beside');
beside(5, 10, 2.4);
await take('drift_3_ahead');
g.view(null);
// Held against the slide for a second: the shallow one.
keys('KeyW+KeyD');
frames(1.2);
await take('drift_4_opposite_lock');
keys('');
frames(1.5);

// The square, on the handbrake: up the main street, in at its corner with the tail out.
g.place(0, 40, 0);
keys('KeyW');
frames(20, () => drive.z < -4);
keys('KeyD+Space');
frames(0.45);
keys('KeyW+KeyD');
frames(0.9);
await take('drift_5_square_chase');
beside(8, 2, 1.6);
await take('drift_6_square_beside');
g.view(null);
keys('');
return seen;
