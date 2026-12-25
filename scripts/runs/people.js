// npm run play -- "?town&hour=day" run=scripts/runs/people.js   The walkways and the people of the town from a command: the main street from the car and from the side, a door's slab over the channel, the square, two people talking, the crossing; the car coming at someone at 4 m/s and at 16 m/s (before, the dodge, after); the street emptying after trouble and filling again. Pictures in scratch/shots/people_*.jpg. What is returned is the numbers in docs/town.md, "Walkways and people": what a frame costs, how near anyone ever was to the car in a minute of bad driving, and how far the car rises onto a walkway. ("&quality=low" gives a phone's numbers; "&blind" draws only the pictures, which is many times faster; "&tag=phone" names the pictures phone_*.jpg, so that two runs can be kept side by side.)
g.names(false);
const { people, walks, drive } = g;
// (The town's watch stays at home: this measures the people, and a minute of bad driving would call it out.)
const watch = g.world?.part('watch');
if (watch?.test) watch.test.rest = true;
const tag = new URLSearchParams(location.search).get('tag') ?? 'people';
if (!people || !walks) return 'This place has no walkways and no people.';
const out = {};
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
let down = [];
const keys = (held) => {
  const want = held ? held.split('+') : [];
  for (const code of down) if (!want.includes(code)) key(code, false);
  for (const code of want) if (!down.includes(code)) key(code, true);
  down = want;
};
/** Step without drawing, until something is so or so many seconds have gone by. */
const frames = (seconds, until) => {
  for (let i = 0; i < Math.round(seconds * 60) && !until?.(); i++) g.step(1 / 60, false);
};
const all = () => people.list().map((p, i) => ({ ...p, i }));
const tally = () => all().reduce((m, p) => ((m[`${p.doing} (${p.errand})`] = (m[`${p.doing} (${p.errand})`] || 0) + 1), m), {});

// ---- What a frame costs, from the car in the middle of the main street.
g.place(0, 8, 0);
frames(0.4);
g.step(1 / 60);
const cost = g.state();
out.frame = { calls: cost.calls, triangles: cost.triangles, meshes: cost.meshes, people: cost.people };
out.doing = tally();

// ---- The streets, the walkways and who is on them.
// (How far from the middle of the main street its road ends. Everything below that stands beside the walkway goes by it.)
const edge = walks.sides.find((s) => s.along === 'z').road;
g.place(0, 34, 0);
frames(0.3);
await shot(`${tag}_1_street`);
g.view([1.5 - edge, 1.7, 27, -2.3 - edge, 1.0, 12]);
await shot(`${tag}_2_street_side`);
// A home's door on the main street: its planks over the channel, the stone to step up by.
const trades = ['shop', 'inn', "merchant's house", 'storehouse', 'tea house'];
const home = walks.fronts.find((f) => f.side === 0 && f.door && f.door.z > 10 && f.door.z < 90 && !trades.includes(f.print.name)) ?? walks.fronts.find((f) => f.side === 0 && f.door);
if (home) {
  g.place(0, home.door.z + 11, 0);
  frames(0.2);
  g.view([1.8 - edge, 1.25, home.door.z + 2.9, -1 - edge, 0.25, home.door.z - 0.2]);
  await shot(`${tag}_3_walkway`);
  out.door = { house: home.print.name, at: [+home.door.x.toFixed(1), +home.door.z.toFixed(1)] };
}
g.place(14, -23, 0);
frames(0.2);
// (From the tea house's corner of the square, across the well to the main street.)
g.view([34, 3.0, -19, 16, 1.0, -36]);
await shot(`${tag}_4_square`);
// Two people talking, wherever two are: time goes by until two have met.
const talking = () => {
  const those = all().filter((p) => p.doing === 'dwell' && p.errand === 'talk');
  for (const a of those) for (const b of those) if (a.i < b.i && Math.hypot(a.x - b.x, a.z - b.z) < 1.4) return [a, b];
  return null;
};
frames(240, () => talking());
const pair = talking();
if (pair) {
  const [a, b] = pair;
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  g.place(Math.sign(mid.x) * -0.2, mid.z + 9, 0);
  frames(0.2);
  // (From the road, square on to the two of them.)
  const road = Math.abs(mid.x) < edge + 2.7 ? { x: Math.sign(mid.x) * (edge - 2), z: mid.z + 0.5 } : { x: mid.x + 2.4, z: mid.z + 3.4 };
  g.view([road.x, 1.45, road.z, mid.x, 0.9, mid.z]);
  await shot(`${tag}_5_talking`);
  out.talking = pair.map((p) => `${p.kind} at ${p.x} ${p.z}`);
} else out.talking = 'nobody met in four minutes';
g.place(0, 6, 0);
frames(0.2);
g.view([0, 26, 16, 0, 0, -13]);
await shot(`${tag}_6_crossing`);
g.view(null);

// ---- The car coming at someone on a walkway: slowly, then fast. Before, the dodge, after; and once from the car.
// (Someone on the east side of the main street, which by day is the side in the sun.)
const walker = () => all().find((p) => p.doing === 'walk' && Math.abs(p.x - edge - 0.9) < 0.3 && p.z > 14 && p.z < 40 && p.kind !== 'child' && !all().some((q) => q.i !== p.i && Math.hypot(q.x - p.x, q.z - p.z) < 1.2));
const comeAt = async (speed, name, fromCar) => {
  frames(240, () => walker());
  const who = walker();
  if (!who) return 'nobody was walking there';
  const me = () => people.list()[who.i];
  const side = Math.sign(who.x);
  const lead = speed * (speed < 7 ? 2.0 : 0.9 + 0.012 * speed) + 2.25;
  g.place(side * (edge + 0.1), who.z + lead + speed * 0.9, 0);
  const on = (seconds, until) => {
    for (let i = 0; i < Math.round(seconds * 60) && !until?.(); i++) {
      drive.speed = speed;
      g.step(1 / 60, false);
    }
  };
  const said = [`a ${who.kind}, the car ${(drive.z - who.z).toFixed(1)} m off at ${speed} m/s`];
  // (From the road, a few strides past the person, looking back at the car as it comes.)
  const ahead = () => g.view(fromCar ? null : [side * (edge - 3.5), 1.75, me().z - 4.6, side * (edge + 0.7), 0.85, me().z + 4]);
  on(0.6);
  // (The car was put down already at speed, which no driver can do: whoever it was put down beside is not counted.)
  Object.assign(people.stats, { nearest: Infinity, nearestAfter: Infinity });
  ahead();
  if (!fromCar) await shot(`${name}_1_before`);
  on(6, () => me().doing === 'dodge');
  said.push(`moved when the car's nose was ${(drive.z - 2.25 - me().z).toFixed(1)} m off`);
  on(speed < 7 ? 0.3 : 0.12);
  await shot(fromCar ? `${name}_1_leap` : `${name}_2_dodge`);
  if (fromCar) {
    on(3, () => drive.z - 2.25 - me().z < 5);
    await shot(`${name}_2_fist`);
    return said;
  }
  on(8, () => drive.z < me().z - (speed < 7 ? 4 : 7));
  said.push(`${me().doing} as the car went by; the nearest anyone was to the car on the way, ${people.stats.nearest.toFixed(2)} m (${people.stats.nearestWas})`);
  g.view([side * (edge - 3.5), 1.75, me().z + 5.2, side * (edge + 0.5), 0.85, me().z - 5]);
  await shot(`${name}_3_after`);
  on(1);
  frames(6, () => me().doing === 'walk' || me().doing === 'dwell');
  said.push(`then ${me().doing} (${me().errand}) again`);
  g.view(null);
  return said;
};
out.slow = await comeAt(4, `${tag}_7_slow`);
out.fast = await comeAt(16, `${tag}_8_fast`);
out.fromCar = await comeAt(16, `${tag}_9_fast_from_car`, true);
frames(4);

// ---- Trouble: the street empties, and fills again when it has been quiet.
g.place(0, 16, 0);
frames(25);
g.view([0.3, 2.7, 11, 3, 0.9, -16]);
await shot(`${tag}_10_before_trouble`);
out.trouble = [`out before: ${people.out} of ${people.count}`];
for (let i = 0; i < 3; i++) people.trouble(0, -4, 1);
frames(1.6);
await shot(`${tag}_11_hurrying_in`);
out.trouble.push(`1.6 s after three bad things by the crossing: ${people.out} out, unrest ${people.unrest.toFixed(2)}`);
frames(10);
await shot(`${tag}_12_emptied`);
out.trouble.push(`11.6 s after: ${people.out} out`);
let quiet = 11.6;
frames(120, () => ((quiet += 1 / 60), people.out >= people.count * 0.5));
out.trouble.push(`half of them were out again ${quiet.toFixed(0)} s after`);
frames(20);
await shot(`${tag}_13_out_again`);
g.view(null);

// ---- A minute of bad driving: up and down the main street at 18 m/s, swerving onto each walkway in turn.
Object.assign(people.stats, { nearest: Infinity, nearestAfter: Infinity, steps: 0, leaps: 0, snatched: 0, ducked: 0 });
g.place(0, 95, 0);
let north = true;
let onWalk = 0;
let widest = 0;
let putBack = 0;
for (let i = 0; i < 3600; i++) {
  // The driver weaves: it steers for a place ten metres on that swings from one walkway to the other every five
  // seconds, never more than a little across the street. If it leaves the street all the same, it is put back.
  const want = (edge + 1.1) * Math.sin((i / 60) * ((2 * Math.PI) / 5));
  const across = Math.max(-0.3, Math.min(0.3, Math.atan2(want - drive.x, 10)));
  let turn = (north ? -across : Math.PI + across) - drive.heading;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  keys(`KeyW${turn > 0.025 ? '+KeyA' : turn < -0.025 ? '+KeyD' : ''}`);
  drive.speed = 18;
  g.step(1 / 60, false);
  if (walks.kind(drive.x, drive.z) === 'walk') onWalk++;
  widest = Math.max(widest, Math.abs(drive.x));
  const lost = Math.abs(drive.x) > edge + 5.2 || Math.abs(turn) > 1.2;
  if (lost) putBack++;
  if (lost) g.place(0, drive.z, north ? 0 : 180);
  if ((north && drive.z < -120) || (!north && drive.z > 95)) {
    north = !north;
    g.place(0, north ? 95 : -120, north ? 0 : 180);
  }
}
keys('');
out.minute = { ...people.stats, nearest: +people.stats.nearest.toFixed(2), nearestAfter: +people.stats.nearestAfter.toFixed(2), secondsWithTheCarsMiddleOnAWalkway: +(onWalk / 60).toFixed(1), furthestFromTheMiddleOfTheStreet: +widest.toFixed(2), timesPutBackInTheStreet: putBack };
// And slowly along one walkway, which is where a step aside is seen.
Object.assign(people.stats, { nearest: Infinity, nearestAfter: Infinity, steps: 0, leaps: 0, snatched: 0, ducked: 0 });
g.place(-edge - 0.1, 95, 0);
for (let i = 0; i < 1800; i++) {
  drive.speed = 4;
  g.step(1 / 60, false);
}
out.crawl = { ...people.stats, nearest: +people.stats.nearest.toFixed(2), nearestAfter: +people.stats.nearestAfter.toFixed(2) };

// ---- The car rides up onto a walkway: its height in the road, and with all four wheels on the paving by the square.
g.place(0, -36, 0);
frames(0.5);
const road = drive.y;
g.place(edge + 1.25, -36, 0);
frames(0.5);
out.rise = { road: +road.toFixed(3), walkway: +drive.y.toFixed(3), walkwayIs: walks.high, carAt: [+drive.x.toFixed(2), +drive.z.toFixed(2)] };
return out;
