// Records the game's real roads for the test bench (docs/bench.md), so that the bench can drive them without building
// the world: each road's line and height, what stands near enough to be hit, and where every job and errand begins
// and ends. `npm run bench -- roads` runs this in the town and again on the pass, and saves src/bench/roads.json.
const { plan, drive, pass } = g.world;
const n = (v) => +v.toFixed(2);
/** A road as points no more than six metres apart: x, z and the land's height there. */
const line = (points) => {
  const out = [];
  points.forEach((a, i) => {
    const b = points[i + 1];
    const steps = b ? Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 6)) : 1;
    for (let k = 0; k < steps; k++) {
      const x = b ? a.x + ((b.x - a.x) * k) / steps : a.x;
      const z = b ? a.z + ((b.z - a.z) * k) / steps : a.z;
      out.push([n(x), n(z), n(plan.land.height(x, z))]);
    }
  });
  return out;
};
/** Only what stands near a road can be hit from one. */
const near = (x, z, reach) => plan.roads.some((r) => r.points.some((a, i) => {
  const b = r.points[i + 1];
  if (!b) return false;
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / Math.max(1e-6, dx * dx + dz * dz)));
  return Math.hypot(a.x + dx * t - x, a.z + dz * t - z) < r.width / 2 + reach;
}));
/** And what stands on the square, which is driven over. */
const square = pass ? null : plan.walks.square;
const onSquare = (x, z) => !!square && x > square.x0 - 2 && x < square.x1 + 2 && z > square.z0 - 2 && z < square.z1 + 2;
const out = {
  start: [n(plan.start.x), n(plan.start.z)],
  roads: plan.roads.map((r) => ({ width: r.width, points: line(r.points) })),
  posts: plan.posts.filter((p) => onSquare(p.x, p.z) || near(p.x, p.z, p.radius + 6)).map((p) => [n(p.x), n(p.z), n(p.radius)]),
  blocks: drive.blocks.filter((b) => onSquare(b.x, b.z) || near(b.x, b.z, Math.max(b.halfW, b.halfD) + 3)).map((b) => [n(b.x), n(b.z), n(b.halfW), n(b.halfD), +b.angle.toFixed(3)]),
};
if (!pass) {
  const { findDoor } = await import('/src/garage/doors.ts');
  const { JOBS } = await import('/src/garage/goods.ts');
  const { ERRANDS } = await import('/src/garage/errands.ts');
  const place = (ask) => {
    const p = findDoor(plan, ask);
    if (!p) throw new Error(`no such door: ${JSON.stringify(ask)}`);
    return [n(p.x), n(p.z)];
  };
  const { x0, x1, z0, z1 } = square;
  Object.assign(out, {
    square: { x0, x1, z0, z1 },
    // (What was asked for, word for word, so that the bench can tell when a door has been changed.)
    asks: Object.fromEntries([...JOBS.map((j) => [j.name, JSON.stringify(j.door)]), ...ERRANDS.map((e) => [`errand:${e.name}`, JSON.stringify([e.from.door, e.to.door])])]),
    jobs: Object.fromEntries(JOBS.map((j) => [j.name, place(j.door)])),
    errands: Object.fromEntries(ERRANDS.map((e) => [e.name, { from: place(e.from.door), to: place(e.to.door) }])),
  });
}
return JSON.stringify(out);
