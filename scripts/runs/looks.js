// PLAY_PORT=5275 npm run play -- "?town&hour=day" run=scripts/runs/looks.js   A few pictures to judge the town's looks by: the valley from a hill, the main street from the car, a storehouse from close by, the shrine from the street and from its steps, and the castle from the pass. `only=kura,shrine` in the switches takes those alone. Pictures in scratch/shots/looks_*.jpg.
const out = {};
const asked = new URLSearchParams(location.search);
const only = asked.get('only')?.split(',') ?? null;
const want = (name) => !only || only.includes(name);
const { plan } = g.world;
g.names(false);
go(0.3);
if (want('valley')) {
  g.view([-170, 60, 60, -40, 0, -20]);
  await shot('looks_valley');
}
if (want('street')) {
  g.view(null);
  g.place(0, 60, 0);
  go(0.3);
  await shot('looks_street');
}
if (want('kura')) {
  // The storehouse nearest the middle of the town, seen from a little way off its front corner.
  const stores = plan.footprints.filter((f) => f.name === 'storehouse').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const f = stores[Number(asked.get('which')) || 0];
  if (f) {
    const [fx, fz] = [Math.sin(f.angle), Math.cos(f.angle)];
    g.view([f.x + fx * 9 + fz * 7, 8.5, f.z + fz * 9 - fx * 7, f.x, 2.2, f.z]);
    await shot('looks_kura');
    out.kura = [f.x, f.z, f.angle];
  }
}
const mark = (name) => plan.landmarks?.find((l) => l.name === name);
if (want('shrine') && mark('shrine')) {
  const s = mark('shrine');
  out.shrine = s;
  g.view([s.x + s.out[0] * 30 + s.out[1] * 8, s.y + 5, s.z + s.out[1] * 30 - s.out[0] * 8, s.x, s.y + 4, s.z]);
  await shot('looks_shrine');
  g.view(null);
  g.place(0, 40, 0);
  go(0.3);
  await shot('looks_shrine_street');
  g.place(8, 180, 190);
  go(0.3);
  await shot('looks_shrine_far');
}
if (want('castle') && mark('castle')) {
  const c = mark('castle');
  out.castle = c;
  g.view(null);
  g.place(plan.start.x, plan.start.z, (plan.start.heading * 180) / Math.PI);
  go(0.3);
  await shot('looks_castle_pass');
  g.view([0, 14, 40, c.x, c.y, c.z]);
  await shot('looks_castle_town');
}
if (want('signs')) {
  g.view([-2.5, 1.8, 30, 9, 2.2, 14]);
  await shot('looks_signs');
  g.view(null);
  g.place(0, 30, 0);
  go(0.3);
  await shot('looks_signs_street');
}
out.calls = g.state().calls;
out.triangles = g.state().triangles;
return out;
