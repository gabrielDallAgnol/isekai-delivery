// npm run play -- "?town&blind" run=scripts/runs/drift.js   The drive, measured: eight set manoeuvres driven through the lab's own keys (and once its thumb, for half lock), on open flat ground, and what the car did in each. Nothing is drawn, so it takes seconds. What each should come to is in docs/town.md, "The drive". (The pictures of a slide are scripts/runs/drift_shots.js.)
const drive = g.drive;
const town = { posts: drive.posts, blocks: drive.blocks, limits: drive.limits, ground: drive.ground, bumps: drive.bumps };
const deg = (radians) => (radians * 180) / Math.PI;
const round = (value, places = 1) => +value.toFixed(places);
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
let down = [];
/** Hold exactly these keys ('KeyW+KeyA', or '' for none). */
const keys = (held) => {
  const want = held ? held.split('+') : [];
  for (const code of down) if (!want.includes(code)) key(code, false);
  for (const code of want) if (!down.includes(code)) key(code, true);
  down = want;
};
/** Step for so many seconds, or until `until` says so; `each` is told the seconds gone by after every frame. Returns the seconds taken. */
const frames = (seconds, each, until) => {
  const count = Math.round(seconds * 60);
  for (let i = 0; i < count; i++) {
    g.step(1 / 60, false);
    each?.((i + 1) / 60);
    if (until?.()) return (i + 1) / 60;
  }
  return seconds;
};
/** Open flat ground with nothing on it, the car at rest in the middle facing -z. */
const open = () => {
  keys('');
  drive.posts = [];
  drive.blocks = [];
  drive.limits = null;
  drive.ground = null;
  // (Nor the town's walkways, which stand a hand's width above its streets.)
  drive.bumps = null;
  g.place(0, 0, 0);
  frames(0.2);
};
/** From rest up to a speed, in a straight line. */
const upTo = (speed) => {
  open();
  keys('KeyW');
  frames(30, null, () => drive.speed >= speed);
};
/** How fast the car is going over the ground, whichever way it points: from where it was a frame ago. */
let was = { x: 0, z: 0 };
const pace = () => {
  const v = Math.hypot(drive.x - was.x, drive.z - was.z) * 60;
  was = { x: drive.x, z: drive.z };
  return v;
};
const said = {};

// 1. Full throttle in a straight line.
{
  open();
  keys('KeyW');
  let to20 = null;
  let to25 = null;
  let wander = 0;
  let at8 = 0;
  frames(14, (t) => {
    if (to20 === null && drive.speed >= 20) to20 = t;
    if (to25 === null && drive.speed >= 25) to25 = t;
    if (Math.abs(t - 8) < 1e-6) at8 = drive.speed;
    wander = Math.max(wander, Math.abs(drive.x), Math.abs(deg(drive.heading)));
  });
  said['1 straight, full throttle'] = { 'seconds to 20 m/s': round(to20, 2), 'seconds to 25 m/s': round(to25, 2), 'speed after 8 s': round(at8), 'top speed': round(drive.speed, 2), 'most it left the line (m or degrees)': round(wander, 4) };
}

// 2. A steady bend at half lock and 12 m/s. Half lock is a thumb slid half way: keys are all or nothing.
{
  upTo(12);
  const canvas = g.renderer.domElement;
  const thumb = (type, x) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 11, pointerType: 'touch', clientX: x, clientY: innerHeight * 0.6, bubbles: true, cancelable: true }));
  thumb('pointerdown', 110);
  thumb('pointermove', 110 - 35);
  let most = 0;
  let lean = 0;
  let count = 0;
  const from = drive.heading;
  frames(8, (t) => {
    keys(drive.speed < 12 ? 'KeyW' : '');
    if (t <= 2) return;
    most = Math.max(most, Math.abs(deg(drive.slip)));
    lean += drive.lean.side;
    count++;
  });
  thumb('pointerup', 75);
  keys('');
  said['2 steady bend, half lock, 12 m/s'] = { 'most slip (degrees)': round(most, 2), 'cornering (g)': round(lean / count, 2), 'degrees turned in 8 s': round(deg(drive.heading - from), 0), 'speed at the end': round(drive.speed) };
}

// 3. At 18 m/s: full lock and lift off; then throttle and opposite lock; then everything let go.
{
  upTo(18);
  keys('KeyA');
  let onLift = 0;
  frames(0.8, () => (onLift = Math.max(onLift, Math.abs(deg(drive.slip)))));
  keys('KeyW+KeyD');
  let most = 0;
  let inBand = 0;
  let since = null;
  let least = 99;
  pace();
  let slowest = 99;
  frames(4, (t) => {
    const slip = Math.abs(deg(drive.slip));
    most = Math.max(most, slip);
    if (slip >= 20 && slip <= 45) inBand += 1 / 60;
    if (since === null && slip >= 20) since = t;
    if (since !== null) least = Math.min(least, slip);
    slowest = Math.min(slowest, pace());
  });
  const held = Math.abs(deg(drive.slip));
  keys('');
  let gathered = null;
  let otherWay = 0;
  const side = Math.sign(drive.slip);
  frames(4, (t) => {
    const slip = deg(drive.slip);
    if (Math.abs(slip) >= 5) gathered = null;
    else if (gathered === null) gathered = t;
    otherWay = Math.max(otherWay, -slip * side);
  });
  said['3 lift off at 18 m/s with full lock, then throttle and opposite lock, then let go'] = {
    'most slip on the lift (0.8 s)': round(onLift),
    'most slip with throttle and opposite lock': round(most),
    'seconds until it passed 20': round(since, 2),
    'seconds between 20 and 45 (of 4)': round(inBand, 2),
    'least slip once past 20': round(least),
    'slip when let go': round(held),
    'slowest in the slide (m/s)': round(slowest),
    'seconds to gather up (under 5 for good)': round(gathered, 2),
    'most it swung the other way': round(otherWay),
  };
}

// 4. A handbrake turn from 14 m/s: full lock and the handbrake held until it stops.
{
  upTo(14);
  keys('KeyA+Space');
  const from = drive.heading;
  let most = 0;
  let backwards = 0;
  pace();
  const took = frames(8, () => {
    const going = pace();
    if (going > 2) most = Math.max(most, Math.abs(deg(drive.slip)));
    if (going > 2) backwards = Math.min(backwards, drive.speed);
  }, () => Math.abs(drive.speed) < 0.05 && pace() < 0.05);
  keys('');
  said['4 handbrake turn from 14 m/s, held to a stop'] = { 'degrees turned': round(deg(drive.heading - from), 0), 'most slip while moving': round(most, 0), 'seconds to stop': round(took, 2), 'fastest it went tail first (m/s)': round(-backwards, 2) };
}

// 5. Full lock and full throttle from rest for six seconds.
{
  open();
  keys('KeyW+KeyA');
  let most = 0;
  let fewest = 99;
  let least = 0;
  const reach = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
  const turnedAt = [];
  frames(6, (t) => {
    const slip = deg(drive.slip);
    if (t > 2) {
      most = Math.max(most, -slip);
      fewest = Math.min(fewest, -slip);
      least = Math.min(least, drive.speed);
    }
    reach.minX = Math.min(reach.minX, drive.x);
    reach.maxX = Math.max(reach.maxX, drive.x);
    reach.minZ = Math.min(reach.minZ, drive.z);
    reach.maxZ = Math.max(reach.maxZ, drive.z);
    if (Math.abs(t - Math.round(t)) < 1e-6) turnedAt.push(round(deg(drive.heading), 0));
  });
  pace();
  frames(1 / 60);
  const going = pace();
  keys('');
  said['5 full lock and full throttle from rest, 6 s'] = { 'degrees turned after each second': turnedAt.join(' '), 'tail out after 2 s, least and most (degrees)': `${round(fewest)} ${round(most)}`, 'tail out at the end': round(-deg(drive.slip)), 'speed at the end (m/s)': round(going), 'the circle it drew, across (m)': round(Math.max(reach.maxX - reach.minX, reach.maxZ - reach.minZ)), 'least speed along its nose': round(least) };
}

// 6. Keys only and no counter-steer: at 20 m/s, full lock and throttle held for five seconds.
{
  upTo(20);
  keys('KeyW+KeyA');
  let most = 0;
  let least = 99;
  const from = drive.heading;
  frames(5, () => {
    most = Math.max(most, Math.abs(deg(drive.slip)));
    least = Math.min(least, drive.speed);
  });
  pace();
  frames(1 / 60);
  const going = pace();
  keys('');
  said['6 at 20 m/s, full lock and throttle held 5 s, no counter-steer'] = { 'most slip': round(most), 'slip at the end': round(Math.abs(deg(drive.slip))), 'least speed along its nose (m/s)': round(least), 'degrees turned': round(deg(drive.heading - from), 0), 'speed at the end': round(going) };
}

// 7. Into a wall at 15 m/s, the wall 30 degrees off the car's path.
{
  upTo(15);
  const wall = { x: 0, z: drive.z - 60, halfW: 45, halfD: 2, angle: (60 * Math.PI) / 180 };
  drive.blocks = [wall];
  pace();
  let before = pace();
  let hit = null;
  let gain = 0;
  let most = 0;
  let slid = 0;
  frames(12, (t) => {
    keys(hit === null && drive.speed < 15 ? 'KeyW' : '');
    const going = pace();
    if (hit === null && before - going > 0.4) hit = { 'after (s)': round(t, 2), 'speed before': round(before), 'speed after': round(going) };
    if (hit !== null) {
      gain = Math.max(gain, going - before);
      most = Math.max(most, going);
      slid += going / 60;
    }
    before = going;
  });
  const dx = drive.x - wall.x;
  const dz = drive.z - wall.z;
  const along = dx * Math.cos(wall.angle) - dz * Math.sin(wall.angle);
  const off = dx * Math.sin(wall.angle) + dz * Math.cos(wall.angle);
  drive.blocks = [];
  said['7 into a wall at 15 m/s and 30 degrees'] = { hit, 'fastest after the hit': round(most), 'most speed gained in a frame after it (m/s)': round(gain, 3), 'speed at the end': round(before, 2), 'ends, from the wall face (m)': round(Math.abs(off) - wall.halfD, 2), 'which side of the wall': off > 0 ? 'the side it came from' : 'THE FAR SIDE', 'went on after the hit (m)': round(slid), 'and is within the wall\'s length': Math.abs(along) < wall.halfW };
}

// 8. A ten degree slope, made up here: uphill is the way the car faces.
{
  open();
  const steep = Math.tan((10 * Math.PI) / 180);
  drive.ground = (x, z) => -z * steep;
  g.place(0, 0, 0);
  frames(1 / 60);
  const car = g.scene.getObjectByName('car');
  const stands = { 'pitch (degrees)': round(deg(drive.pitch)), 'roll': round(deg(drive.roll)), 'the picture: height, nose up (degrees)': `${round(car.position.y, 2)}, ${round(deg(car.rotation.x))}` };
  frames(3);
  const creep3 = drive.speed;
  frames(12);
  const creep15 = drive.speed;
  g.place(0, 0, 0);
  keys('KeyW');
  frames(5);
  keys('');
  const climbed = { 'speed after 5 s': round(drive.speed), 'height gained (m)': round(drive.y), 'the picture is at the same height': Math.abs(car.position.y - drive.y) < 1e-6 };
  // Across the same slope, and held there on the handbrake.
  drive.ground = (x, z) => -x * steep;
  g.place(0, 0, 0);
  frames(3);
  const across = { 'roll (degrees, left side high is negative)': round(deg(drive.roll)), 'slid downhill in 3 s (m)': round(Math.hypot(drive.x, drive.z), 2) };
  g.place(0, 0, 90);
  keys('Space');
  frames(3);
  keys('');
  const parked = round(Math.hypot(drive.x, drive.z), 3);
  // The picture on a slope that tips the car both ways at once: are its four wheels on the ground?
  drive.ground = (x, z) => 0.12 * x - 0.15 * z;
  g.place(3, -2, 40);
  frames(1 / 60);
  car.updateMatrixWorld(true);
  let off = 0;
  for (const [x, z] of [[-0.74, -1.275], [0.74, -1.275], [-0.74, 1.275], [0.74, 1.275]]) {
    const wheel = car.localToWorld(car.position.clone().set(x, 0, z));
    off = Math.max(off, Math.abs(wheel.y - drive.ground(wheel.x, wheel.z)));
  }
  drive.ground = null;
  g.place(0, 0, 0);
  frames(1 / 60);
  said['8 a 10 degree slope'] = { stands, 'creeps back, m/s after 3 s': round(-creep3, 2), 'and after 15 s': round(-creep15, 2), 'climbing under throttle': climbed, 'across it': across, 'on the handbrake, moved in 3 s (m)': parked, 'on a slope tipped both ways, the most a wheel of the picture is off the ground (m)': round(off, 4), 'on the flat again: height, pitch, roll': `${drive.y} ${drive.pitch} ${drive.roll}` };
}

// Slow and stopped, and the dust.
{
  open();
  frames(2);
  const still = Math.hypot(drive.x, drive.z) + Math.abs(drive.speed) + Math.abs(drive.heading);
  keys('KeyS+KeyA');
  frames(3);
  keys('');
  const backing = { 'speed (m/s)': round(drive.speed, 2), 'degrees turned (wheels left, tail goes left)': round(deg(drive.heading)) };
  upTo(20);
  keys('KeyS');
  const from = drive.z;
  const stop = frames(8, null, () => drive.speed <= 0.3);
  const stopped = `${round(stop, 2)} s, ${round(from - drive.z)} m`;
  keys('');
  const dust = g.scene.getObjectByName('dust');
  // (Dust is wanted from a hard start and from hard braking as well as from a slide, and from nothing else.)
  open();
  keys('KeyW');
  let start = 0;
  frames(1.5, () => (start = Math.max(start, dust.geometry.instanceCount)));
  frames(3);
  let cruising = 0;
  frames(4, () => {
    keys(drive.speed < 16 ? 'KeyW' : '');
    cruising = Math.max(cruising, dust.geometry.instanceCount);
  });
  keys('KeyA');
  frames(0.25);
  keys('KeyD');
  frames(0.25);
  keys('');
  frames(1.5, () => (cruising = Math.max(cruising, dust.geometry.instanceCount)));
  const quiet = { 'most puffs in the first 1.5 s of a full-throttle start': start, 'most puffs cruising at 16 m/s, a flick of the steering each way, and coasting': cruising, 'drawn at the end of that': dust.visible };
  upTo(14);
  keys('KeyW+KeyA');
  frames(2.5);
  const sliding = { drawn: dust.visible, puffs: dust.geometry.instanceCount, 'the drive says sliding': round(drive.sliding, 2) };
  keys('');
  frames(3);
  const after = { drawn: dust.visible, puffs: dust.geometry.instanceCount };
  said['slow and stopped, and the dust'] = { 'moved in 2 s at rest': still, 'backing up 3 s with full lock': backing, 'braking from 20 m/s': stopped, 'dust when not sliding': quiet, 'dust in a slide': sliding, 'dust 3 s after it': after };
}

// The town is put back as it was.
keys('');
Object.assign(drive, town);
g.place(0, 142, 0);
return said;
