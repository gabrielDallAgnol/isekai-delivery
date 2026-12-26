// npm run play -- "?valley&quality=low&blind" size=844x390 run=scripts/runs/found.js screen=found   What there is to find (src/valley/found.ts), and the map's way to a place (src/valley/wayTo.ts):
// whoever is put somewhere finds nothing, whoever comes there finds it once; it is kept, rubbish in what is kept is not; every district has something; and there is a way by road from the gate to each place, that goes from point to point without a gap.
// The car is moved along here and not driven: whether a place can be reached on its own wheels is looked at with `&reach` in the switches, which feels its way from each of them to a road, over ground not too steep and past whatever is solid.
const { DISTRICTS } = await import('/src/map/valley.ts');
const { wayTo } = await import('/src/valley/wayTo.ts');
const { makeFound } = await import('/src/valley/found.ts');
const { drive, land, obstacles } = g;
const lines = [];
let wrong = 0;
const check = (so, what) => so || (wrong++, lines.push(`WRONG: ${what}`));
const KEY = 'isekai-valley-found';
localStorage.removeItem(KEY);
const told = [];
const found = makeFound(land, drive, (find, coins) => told.push([find.title, coins]));
const be = (x, z) => ((drive.x = x), (drive.z = z), (drive.y = land.height(x, z)), found.update(0.25));
let coins = 0;
for (const find of found.all) {
  const before = told.length;
  check(found.whisper(find.district), `nothing is said of what is left where ${find.title} is`);
  if (find.kind === 'cut') {
    const road = land.roads.find((r) => r.name === find.title);
    be(road.x[0] + 200, road.z[0]);
    be(road.x[0] + 400, road.z[0]);
    for (let i = 0; i < road.x.length; i++) be(road.x[i], road.z[i]);
  } else {
    be(find.x + 500, find.z);
    be(find.x, find.z);
    check(told.length === before, `${find.title} was found by being put there`);
    for (const far of [20, 45, 70, 45, 20, 0]) be(find.x + far * 0.6, find.z + far * 0.8);
  }
  const mine = told.slice(before).filter(([title]) => title === find.title);
  check(mine.length === 1 && found.has(find.title), `${find.title} was found ${mine.length} times`);
  coins += mine[0]?.[1] ?? 0;
  be(find.x, find.z);
}
check(told.length === found.all.length, `${told.length} were told of, of ${found.all.length}`);
lines.push(`${found.all.length} places, ${coins} yen in all`);
for (const { name, title } of DISTRICTS) {
  const [have, all] = found.of(name);
  check(have === all && all > 0, `${title}: ${have} of ${all}`);
  check(!found.whisper(name), `${title}: all is found, and there is still something to be said`);
  lines.push(`${title}: ${found.all.filter((f) => f.district === name).map((f) => f.title).join(', ')}`);
}
check(makeFound(land, drive, () => {}).all.every((f) => makeFound(land, drive, () => {}).has(f.title)), 'what was found is kept');
for (const rubbish of ['', '{', '7', 'null', '{"a":1}', '["nowhere",3,null]']) {
  localStorage.setItem(KEY, rubbish);
  check(!makeFound(land, drive, () => {}).all.some((f) => found.of && makeFound(land, drive, () => {}).has(f.title)), `rubbish is not taken for a find: ${rubbish}`);
}
localStorage.removeItem(KEY);

// ---- The ways.
let took = [];
for (const find of found.all) {
  const from = performance.now();
  const way = wayTo(land, { x: 0, z: 150 }, find);
  took.push(performance.now() - from);
  check(way && way.metres > 50, `there is no way to ${find.title}`);
  if (!way) continue;
  const gap = way.x.reduce((most, x, i) => (i ? Math.max(most, Math.hypot(x - way.x[i - 1], way.z[i] - way.z[i - 1])) : 0), 0);
  check(gap < 14, `the way to ${find.title} has a gap of ${gap.toFixed(0)} m`);
  lines.push(`${find.title}: ${Math.round(way.metres)} m by road from the gate`);
}
lines.push(`the first way took ${took[0].toFixed(0)} ms, the longest after it ${Math.max(...took.slice(1)).toFixed(1)}`);

if (new URLSearchParams(location.search).has('reach')) {
  const STEP = 1.5;
  for (const find of found.all) {
    if (find.kind === 'cut') continue;
    const seen = new Set(['0,0']);
    const queue = [[0, 0]];
    let road = null;
    let n = 0;
    for (; n < queue.length && n < 24000 && !road; n++) {
      const [i, j] = queue[n];
      const [x, z] = [find.x + i * STEP, find.z + j * STEP];
      const at = land.roadAt(x, z, 20);
      if (at && at.far < at.road.width / 2 - 1 && Math.abs(at.y - land.height(x, z)) < 0.6) road = `${at.road.name} at ${Math.round(x)}, ${Math.round(z)}`;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${i + a},${j + b}`;
        const [X, Z] = [x + a * STEP, z + b * STEP];
        if (seen.has(key) || Math.abs(land.height(X, Z) - land.height(x, z)) / STEP > 0.62) continue;
        obstacles.gather(X, Z);
        const shut = obstacles.nearBlocks.some((o) => {
          const [dx, dz, c, s] = [X - o.x, Z - o.z, Math.cos(o.angle), Math.sin(o.angle)];
          return Math.min(Math.max(Math.abs(dx * c - dz * s) - o.halfW, Math.abs(dx * s + dz * c) - o.halfD), Math.max(Math.abs(dx * c + dz * s) - o.halfW, Math.abs(-dx * s + dz * c) - o.halfD)) < 0.9;
        });
        if (shut || obstacles.nearPosts.some((o) => !o.soft && Math.hypot(o.x - X, o.z - Z) < 1.2)) continue;
        seen.add(key);
        queue.push([i + a, j + b]);
      }
    }
    check(road, `${find.title} cannot be reached from any road${n < queue.length ? ' near by' : ': it is shut in'}`);
    if (road) lines.push(`${find.title}: from ${road}`);
  }
}
// (And as the player has it: two that were found, a load on its way, and a place marked with a finger on the map.)
localStorage.setItem(KEY, JSON.stringify(['Mirror Lake', 'Under the canal bridge', 'Through the bamboo']));
lines.push(wrong ? `${wrong} CHECKS FAILED` : 'All checks hold.');
return lines.join('\n');
