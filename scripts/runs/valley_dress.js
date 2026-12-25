// PLAY_PORT=5311 npm run play -- "?valley&quality=low&part=time" size=844x390 run=scripts/runs/valley_dress.js   What stands at the doors and in the streets, proved, in five parts that each end within a minute: part=time (the whole finished stretch both ways at 39 and at 50 m/s: what the dressing's own work costs a frame, whether any piece of it was ever late, what it weighs; run it alone, or its milliseconds mean nothing), part=draw39 and part=draw50 (the same streets, looked at every two and a half seconds of the way: what a frame draws, with it and without it), part=breaks (a slow phone; things broken, left behind and come back to, and mended), part=held (ten passes, and what is still held after them). Several can run side by side, each with a PLAY_PORT of its own. Without the switch it does them all, which takes minutes. "&leg=Paper" keeps to the streets with that in their name. The last line says what is not as it should be. (src/valley/dress.ts)
g.manual = true;
const { drive } = g;
const asked = new URLSearchParams(location.search);
const part = asked.get('part');
const doing = (name) => !part || part === name;
const dress = g.part('dress');
/** What a phone's frame may draw, and how much of that may be the dressing. */
const MOST = { calls: 350, triangles: 700_000, cost: { calls: 45, triangles: 160_000 } };
const wrong = [];
/** Say so at the end if this is not as it should be. */
const ought = (right, what) => right || wrong.push(what);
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
const legs = Object.keys(LEGS).filter((name) => name.includes(asked.get('leg') ?? ''));
const long = g.land.roads.find((road) => road.name === 'Long Street');
/** Where Long Street's middle is at this x. (It is the one that bends.) */
const longAt = (x) => {
  for (let i = 0; i + 1 < long.x.length; i++) if ((long.x[i] - x) * (long.x[i + 1] - x) <= 0) return long.z[i] + ((long.z[i + 1] - long.z[i]) * (x - long.x[i])) / (long.x[i + 1] - long.x[i] || 1);
  return long.z[0];
};
/** A street from one end: how long it is, which way it goes and where it is so far along. */
const way = (name, back) => {
  let [[ax, az], [bx, bz]] = LEGS[name];
  if (back) [ax, az, bx, bz] = [bx, bz, ax, az];
  const far = Math.hypot(bx - ax, bz - az);
  const [dx, dz] = [(bx - ax) / far, (bz - az) / far];
  const heading = Math.atan2(-dx, -dz);
  return { far, heading, at: (s) => [ax + dx * s, name === 'Long Street' ? longAt(ax + dx * s) : az + dz * s] };
};
/** Take the car along a street at a held pace, 60 frames to the second. `each` is told after every frame. (It is set down anew in each frame: the pedals and the bends are not what is measured here.) */
const along = (name, back, pace, each) => {
  const { far, heading, at } = way(name, back);
  g.place(...at(0), (heading * 180) / Math.PI);
  for (let s = 0, k = 0; s < far; s += pace / 60, k++) {
    [drive.x, drive.z] = at(s);
    drive.heading = heading;
    drive.speed = pace;
    each(k, name);
  }
};

const told = {};
// (Calls and triangles are counted before they reach the graphics chip. In software nearly all the time of a picture goes
// into painting it, and nobody looks at these: so nothing is painted.)
const gl = g.renderer.getContext();
for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) gl[draw] = () => {};

// ---- 1. In time, and at what cost.
if (doing('time')) {
  const took = [];
  const all = { late: 0, lateNear: 0, over: 0 };
  const weighs = { bytes: 0 };
  /** The longest single frame of each part of the valley, and where: what one step of its building can cost. */
  const longest = {};
  const each = (k, name) => {
    g.step(1 / 60, false);
    // (The very first frames are the run file's own: the car has just been put there.)
    if (k < 3) return;
    const place = `${name} ${Math.round(drive.x)}, ${Math.round(drive.z)}`;
    took.push(g.work.dress);
    let together = 0;
    for (const [which, ms] of Object.entries(g.work)) {
      together += ms;
      if (ms <= 4) continue;
      const known = (longest[which] ??= { times: 0, ms: 0 });
      known.times++;
      if (ms > known.ms) Object.assign(known, { ms: round(ms), at: place });
    }
    if (together > 7) all.over++;
    if (!g.building && k % 6) return;
    const c = dress.counts();
    if (c.waiting) all.late++;
    if (c.nearest >= 0 && c.nearest < 60) all.lateNear++;
    if (c.bytes > weighs.bytes) Object.assign(weighs, { bytes: c.bytes, cells: c.cells, at: place });
  };
  for (const pace of [39, 50]) for (const name of legs) for (const back of [false, true]) along(name, back, pace, each);
  const sorted = [...took].sort((a, b) => a - b);
  const below = (share) => round(sorted[Math.ceil((sorted.length * share) / 100) - 1], 2);
  told['1 in time, and at what cost'] = {
    frames: took.length,
    // (The last few in a thousand are mostly what else this computer was doing.)
    'its work in a frame, ms': { mean: round(took.reduce((a, b) => a + b, 0) / took.length, 3), ...Object.fromEntries([50, 90, 99, 100].map((share) => [`${share} in 100 below`, below(share)])) },
    'frames with a piece missing that could have been seen': all.late,
    'and one nearer than 60 m ahead': all.lateNear,
    'frames in which all parts together took over 7 ms': all.over,
    'steps over 4 ms, the longest of each part': longest,
    'it weighs most at': weighs,
  };
  ought(!all.lateNear, `a piece was missing nearer than 60 m ahead in ${all.lateNear} frames`);
  ought(below(99) < 4, `one frame in a hundred takes the dressing ${below(99)} ms`);
  ought(all.over < took.length / 200, `all parts together took over 7 ms in ${all.over} frames`);
  // (One now and then is the browser clearing up, and lies elsewhere in every run.)
  for (const [which, { times, ms, at }] of Object.entries(longest)) ought(times < took.length / 1000, `steps of ${which} took over 4 ms ${times} times, ${ms} ms at ${at}`);
}

// ---- What is drawn, with it and without it.
for (const pace of [39, 50]) {
  if (!doing(`draw${pace}`)) continue;
  const most = { calls: 0, triangles: 0, cost: { calls: 0, triangles: 0 } };
  let looks = 0;
  for (const name of legs)
    for (const back of [false, true]) {
      const { far, heading, at } = way(name, back);
      for (let s = 0; s < far; s += pace * 2.5, looks++) {
        g.place(...at(s), (heading * 180) / Math.PI);
        g.step(1 / 60, false);
        g.step(0);
        const { calls, triangles } = g.state();
        dress.object.visible = false;
        g.step(0);
        const without = g.state();
        dress.object.visible = true;
        const place = `${name} ${at(s).map(Math.round)}`;
        if (triangles > most.triangles) Object.assign(most, { triangles, where: place });
        if (triangles - without.triangles > most.cost.triangles) Object.assign(most.cost, { triangles: triangles - without.triangles, where: place });
        most.calls = Math.max(most.calls, calls);
        most.cost.calls = Math.max(most.cost.calls, calls - without.calls);
      }
    }
  told[`1 what a frame draws, every ${pace * 2.5} m`] = { looks, ...most };
  for (const what of ['calls', 'triangles']) {
    ought(most[what] <= MOST[what], `a frame draws ${most[what]} ${what}`);
    ought(most.cost[what] <= MOST.cost[what], `the dressing takes ${most.cost[what]} ${what}`);
  }
}

// ---- 1b. The same on a phone five times slower than this computer, which gets a fifth as much done in the time there is.
if (doing('breaks')) {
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
  ought(!near, `on a slow phone a piece was missing nearer than 60 m ahead ${near} times`);
}

// ---- 2. What breaks stays broken, and does not stop the car again.
if (doing('breaks')) {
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
    ought(gone && broke.length, `what stands at ${round(post.x)}, ${round(post.z)} did not break`);
    ought(!again, `what was broken at ${round(post.x)}, ${round(post.z)} stood there again after coming back`);
  }
  told['2 broken things'] = tried;
  g.dress.mend();
  away();
  told['2 after mending'] = { broken: dress.counts().broken };
  ought(!dress.counts().broken, `${dress.counts().broken} things are still broken after mending`);

  // Mended while the square is being built: what was half done then has to come up whole as well.
  const standing = () => (g.place(0, -582, 0), g.step(1 / 60, false), g.obstacles.nearPosts.filter((ring) => ring.soft).length);
  /** Drive over a piece of ground, up and down, whatever stands there: in lines 2.5 m apart. */
  const rake = ([x0, x1], [z0, z1]) => {
    g.place(x0, z0, 0);
    for (let x = x0; x <= x1; x += 2.5)
      for (let z = z0; z <= z1; z += 0.4) {
        Object.assign(drive, { x, z, speed: 24, heading: Math.PI });
        g.step(1 / 60, false);
      }
  };
  const whole = standing();
  const { update } = dress;
  const stood = [];
  let left = 0;
  for (const steps of [3, 11, 23, 40]) {
    rake([-30, 30], [-600, -565]);
    left = standing();
    away();
    // (No time for building: one step a frame.)
    dress.update = (eye, dt) => update(eye, dt, 0);
    Object.assign(drive, { x: 0, z: -582, speed: 0 });
    for (let k = 0; k < steps; k++) g.step(1 / 60, false);
    g.dress.mend();
    dress.update = update;
    stood.push(standing());
  }
  // Paper torn in a street that is left before it is mended can be torn again.
  const tear = () => {
    const before = dress.counts().torn;
    g.place(-4, -330, 90);
    for (let z = -340; z <= -300; z += 2) {
      Object.assign(drive, { x: -4, z, speed: 16, heading: Math.PI / 2 });
      for (let k = 0; k < 20; k++) g.step(1 / 60, false);
    }
    return dress.counts().torn - before;
  };
  const torn = tear();
  away();
  g.dress.mend();
  const tornAgain = tear();
  g.dress.mend();
  told['2 mended half way through building'] = { 'soft things on Bridge Square': whole, 'left by driving over them': left, 'after mending': stood, 'paper torn at the arches, and again after mending from afar': [torn, tornAgain] };
  ought(left < whole * 0.7, 'hardly anything broke on Bridge Square, so mending it proves nothing');
  ought(stood.every((many) => many === whole), `of ${whole} soft things on Bridge Square only ${Math.min(...stood)} stood after mending`);
  ought(torn > 0 && tornAgain === torn, `${torn} tears in paper were ${tornAgain} the second time`);
}

// ---- 3. Ten passes: nothing is kept that is not needed.
if (doing('held')) {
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
  const [first, last] = [passes(2), passes(10)];
  told['3 what is held: after two passes, and after ten more'] = [first, last];
  for (const what of Object.keys(first)) ought(last[what] <= first[what], `${what} grew from ${first[what]} to ${last[what]} in ten passes`);
}
told['not as it should be'] = wrong.length ? wrong : 'nothing';
return told;
