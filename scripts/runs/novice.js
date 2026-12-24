// npm run play -- "?pass&blind" run=scripts/runs/novice.js   A clumsy driver, to measure how hard the car is to handle: keys only (so the steering is all or nothing), a slow reaction, no counter-steer, no handbrake. It follows the road down at two paces and reports how far it strayed, how much it slid and how often it hit something. Add &handling=drift to the switches to measure the drift tuning.
const drive = g.drive;
const road = g.road;
const deg = (r) => (r * 180) / Math.PI;
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
let down = [];
const keys = (want) => {
  for (const code of down) if (!want.includes(code)) key(code, false);
  for (const code of want) if (!down.includes(code)) key(code, true);
  down = want;
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** The nearest point of the road at or after `from`, and how far the car is from the road's line there. */
const nearest = (from) => {
  let best = from;
  let far = Infinity;
  for (let i = from; i < Math.min(road.length, from + 40); i++) {
    const d = Math.hypot(road[i].x - drive.x, road[i].z - drive.z);
    if (d < far) {
      far = d;
      best = i;
    }
  }
  return [best, far];
};
const run = (pace) => {
  keys([]);
  const p = road[3];
  const q = road[5];
  g.place(p.x, p.z, deg(Math.atan2(-(q.x - p.x), -(q.z - p.z))));
  let at = 3;
  let seconds = 0;
  let strayedMost = 0;
  let offRoad = 0;
  let slidMost = 0;
  let sliding = 0;
  let backwards = 0;
  let stuck = 0;
  let hits = 0;
  let before = 0;
  let fastest = 0;
  let held = [];
  for (let frame = 0; frame < 60 * 240 && at < road.length - 8; frame++) {
    // He looks, and decides, seven times a second.
    if (frame % 9 === 0) {
      const ahead = road[Math.min(road.length - 1, at + 3 + Math.round(Math.abs(drive.speed) * 0.18))];
      const want = Math.atan2(-(ahead.x - drive.x), -(ahead.z - drive.z));
      const off = wrap(want - drive.heading);
      held = [];
      if (off > 0.09) held.push('KeyA');
      else if (off < -0.09) held.push('KeyD');
      // (He slows for a bend he can see is sharp, and no more than that.)
      const wanted = Math.abs(off) > 0.5 ? pace * 0.6 : pace;
      if (drive.speed < wanted) held.push('KeyW');
      else if (drive.speed > wanted + 4) held.push('KeyS');
    }
    keys(held);
    g.step(1 / 60, false);
    seconds += 1 / 60;
    const [i, far] = nearest(at);
    at = i;
    strayedMost = Math.max(strayedMost, far);
    if (far > 3.5) offRoad += 1 / 60;
    const slip = Math.abs(deg(drive.slip));
    slidMost = Math.max(slidMost, slip);
    if (slip > 15) sliding += 1 / 60;
    if (drive.speed < -0.5) backwards += 1 / 60;
    if (Math.abs(drive.speed) < 0.5 && frame > 120) stuck += 1 / 60;
    if (before - drive.speed > 3) hits++;
    before = drive.speed;
    fastest = Math.max(fastest, drive.speed);
  }
  keys([]);
  return { pace, reachedTheFoot: at >= road.length - 8, seconds: +seconds.toFixed(1), fastest: +fastest.toFixed(1), strayedMost: +strayedMost.toFixed(1), secondsOffTheRoad: +offRoad.toFixed(1), slidMost: +slidMost.toFixed(0), secondsSliding: +sliding.toFixed(1), secondsBackwards: +backwards.toFixed(1), secondsStuck: +stuck.toFixed(1), hits };
};
return { handling: drive.easy === undefined ? 'drift (the only one)' : drive.easy ? 'easy' : 'drift', gentle: run(11), brisk: run(16), fast: run(21), throttleNeverLifted: run(99) };
