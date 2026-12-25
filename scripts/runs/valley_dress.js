// PLAY_PORT=5311 npm run play -- "?valley&quality=low" size=844x390 run=scripts/runs/valley_dress.js   What stands at the doors and in the streets, proved: driven down the whole finished stretch (post town, arches, gate, Bridge Square, the avenue, Paper Street, Cloth Street, Long Street) both ways at 39 and at 50 m/s, it says what the dressing's own work costs a frame, whether any piece of it was ever late, what it weighs and what the heaviest frame draws; then things are broken, left behind and come back to; then ten passes, and what is still held after them. "&quick" in the switches leaves out the pictures' worth of drawing (no calls or triangles are then said). (src/valley/dress.ts)
g.manual = true;
const { drive } = g;
const quick = new URLSearchParams(location.search).has('quick');
const dress = g.part('dress');
const round = (value, places = 1) => +value.toFixed(places);
/** Somewhere so far off that nothing of the stretch is kept. */
const away = () => g.place(-1050, 900, 0);
/** The streets of the stretch: from where to where. */
const LEGS = {
  'post town to the castle': [[0, 110], [0, -735]],
  'Paper Street': [[-560, -580], [420, -580]],
  'Cloth Street': [[-620, -712], [410, -712]],
  'Long Street': [[-600, 0], [600, 0]],
};
const long = g.land.roads.find((road) => road.name === 'Long Street');
/** Where Long Street's middle is at this x. (It is the one that bends.) */
const longAt = (x) => {
  for (let i = 0; i + 1 < long.x.length; i++) if ((long.x[i] - x) * (long.x[i + 1] - x) <= 0) return long.z[i] + ((long.z[i + 1] - long.z[i]) * (x - long.x[i])) / (long.x[i + 1] - long.x[i] || 1);
  return long.z[0];
};
/** Take the car along a line at a held pace, 60 frames to the second. `each` is told after every frame. (It is set down anew in each frame: the pedals and the bends are not what is measured here.) */
const along = (name, back, pace, each) => {
  let [[ax, az], [bx, bz]] = LEGS[name];
  if (back) [ax, az, bx, bz] = [bx, bz, ax, az];
  const far = Math.hypot(bx - ax, bz - az);
  const [dx, dz] = [(bx - ax) / far, (bz - az) / far];
  const heading = Math.atan2(-dx, -dz);
  const at = (s) => [ax + dx * s, name === 'Long Street' ? longAt(ax + dx * s) : az + dz * s];
  g.place(...at(0), (heading * 180) / Math.PI);
  for (let s = 0, k = 0; s < far; s += pace / 60, k++) {
    [drive.x, drive.z] = at(s);
    drive.heading = heading;
    drive.speed = pace;
    each(k, name);
  }
};

const told = {};

// ---- 1. In time, and at what cost.
{
  const all = { took: [], late: 0, lateNear: 0 };
  const heaviest = { calls: 0, triangles: 0, cost: { calls: 0, triangles: 0 }, bytes: 0, cells: 0 };
  const each = (k, name) => {
    g.step(1 / 60, false);
    // (The very first frames are the run file's own: the car has just been put there.)
    if (k < 3) return;
    const took = g.work.dress;
    all.took.push(took);
    if (g.building || k % 6 === 0) {
      const c = dress.counts();
      if (c.waiting) all.late++;
      if (c.nearest >= 0 && c.nearest < 60) all.lateNear++;
      if (c.bytes > heaviest.bytes) Object.assign(heaviest, { bytes: c.bytes, cells: c.cells, at: `${name} ${Math.round(drive.x)}, ${Math.round(drive.z)}` });
    }
    if (quick || k % 150) return;
    // What is drawn, with it and without it.
    g.step(0);
    const { calls, triangles } = g.state();
    dress.object.visible = false;
    g.step(0);
    const without = g.state();
    dress.object.visible = true;
    if (triangles > heaviest.triangles) Object.assign(heaviest, { triangles, where: `${name} ${Math.round(drive.x)}, ${Math.round(drive.z)}` });
    heaviest.calls = Math.max(heaviest.calls, calls);
    heaviest.cost.calls = Math.max(heaviest.cost.calls, calls - without.calls);
    heaviest.cost.triangles = Math.max(heaviest.cost.triangles, triangles - without.triangles);
  };
  for (const pace of [39, 50]) for (const name of Object.keys(LEGS)) for (const back of [false, true]) along(name, back, pace, each);
  const sorted = all.took.sort((a, b) => a - b);
  told['1 in time, and at what cost'] = {
    frames: all.took.length,
    // (The last few in a thousand are mostly what else this computer was doing.)
    'its work in a frame, ms': { mean: round(all.took.reduce((a, b) => a + b, 0) / all.took.length, 3), ...Object.fromEntries([50, 90, 99, 100].map((share) => [`${share} in 100 below`, round(sorted[Math.ceil((sorted.length * share) / 100) - 1], 2)])) },
    'frames with a piece missing that could have been seen': all.late,
    'and one nearer than 60 m ahead': all.lateNear,
    'the heaviest place': heaviest,
  };
}

// ---- 1b. The same on a phone five times slower than this computer, which gets a fifth as much done in the time there is.
{
  const { update } = dress;
  dress.update = (eye, dt, spare) => update(eye, dt, spare / 5);
  let late = 0;
  let near = 0;
  let k = 0;
  const each = () => {
    g.step(1 / 60, false);
    if (k++ % 6) return;
    const c = dress.counts();
    if (c.waiting) late++;
    if (c.nearest >= 0 && c.nearest < 60) near++;
  };
  for (const pace of [39, 50]) for (const name of ['post town to the castle', 'Paper Street']) along(name, false, pace, each);
  dress.update = update;
  told['1b with a fifth of the time to build in'] = { 'looks taken': Math.ceil(k / 6), 'with a piece missing that could have been seen': late, 'and one nearer than 60 m ahead': near };
}

// ---- 2. What breaks stays broken, and does not stop the car again.
{
  const heard = [];
  g.dress.onBroke.push((what) => heard.push(what));
  /** Run at a place from 9 m off at a held pace, for a second and a half; and the slowest it went. */
  const runAt = (x, z, heading) => {
    g.place(x + Math.sin(heading) * 9, z + Math.cos(heading) * 9, (heading * 180) / Math.PI);
    let slowest = Infinity;
    for (let k = 0; k < 90; k++) {
      if (k < 8) drive.speed = 13;
      g.step(1 / 60, false);
      slowest = Math.min(slowest, drive.speed);
      if (Math.hypot(drive.x - x, drive.z - z) > 9.5 && k > 20) break;
    }
    return slowest;
  };
  const tried = [];
  for (const [x, z] of [[0, -30], [-150, -580], [100, -712], [0, -640], [0, -582]]) {
    g.place(x, z, 0);
    g.step(1 / 60, false);
    // The first thing near here with a circle of its own that stops the car, and room to run at it along its street.
    const at = g.land.roadAt(x, z);
    const heading = Math.atan2(-at.dx, -at.dz);
    const post = g.obstacles.nearPosts.filter((ring) => ring.soft).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!post) {
      tried.push({ at: [x, z], what: 'nothing here breaks' });
      continue;
    }
    const before = heard.length;
    runAt(post.x, post.z, heading);
    const broke = heard.slice(before).map((each) => each.what);
    const gone = !g.obstacles.nearPosts.includes(post);
    const count = dress.counts().broken;
    // Away, so far that its cell is let go, and back.
    away();
    const kept = dress.counts();
    g.place(x, z, 0);
    g.step(1 / 60, false);
    const again = g.obstacles.nearPosts.some((ring) => Math.hypot(ring.x - post.x, ring.z - post.z) < 0.01);
    const slowest = runAt(post.x, post.z, heading);
    tried.push({ at: [round(post.x), round(post.z)], broke, 'its circle gone at once': gone, 'cells held while away': kept.cells, 'its circle back after coming back': again, 'broken before, and after a second run at it': [count, dress.counts().broken], 'slowest on the second run, m/s': round(slowest) });
  }
  told['2 broken things'] = tried;
  g.dress.mend();
  told['2 after mending'] = { broken: dress.counts().broken };
}

// ---- 3. Ten passes: nothing is kept that is not needed.
{
  const held = () => {
    away();
    g.place(0, 100, 0);
    g.step(1 / 60);
    const { geometries, textures } = g.state();
    const { cells, bytes } = dress.counts();
    return { cells, bytes, geometries, textures, posts: g.obstacles.nearPosts.length };
  };
  const passes = (many) => {
    for (let k = 0; k < many; k++) along('post town to the castle', k % 2 === 1, 80, (i) => g.step(1 / 60, i % 60 === 0));
    return held();
  };
  // (The first two are for the rest of the valley, which draws some of its shapes for the first time in them.)
  told['3 what is held: after two passes, and after ten more'] = [passes(2), passes(10)];
}
return told;
