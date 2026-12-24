// npm run play -- "?pass" run=scripts/runs/pass.js   The real pass from a command: the start under the red gate, the road from above, and three places along it. Pictures in scratch/shots/pass_*.jpg.
const out = { start: g.state().car, y: +g.drive.y.toFixed(1) };
g.names(false);
go(0.5);
await shot('pass_1_start');
const c0 = g.state().car;
g.view([c0.x - 60, g.drive.y + 120, c0.z + 220, c0.x + 250, g.drive.y - 30, c0.z]);
await shot('pass_2_above');
g.view(null);
// (A run file cannot steer along a winding road, so the car is put down at places along it.)
const road = g.road;
for (const [i, name] of [[60, 'pass_3_bend'], [150, 'pass_4_mid'], [260, 'pass_5_low']]) {
  const p = road[i], q = road[i + 2];
  g.place(p.x, p.z, Math.atan2(-(q.x - p.x), -(q.z - p.z)) * 57.2958);
  go(0.4);
  await shot(name);
}
out.calls = g.state().calls; out.tri = g.state().triangles; out.y = +g.drive.y.toFixed(1);
return out;
