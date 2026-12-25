// PLAY_PORT=5275 npm run play -- "?town&hour=day&quality=low" size=390x844 run=scripts/runs/cost.js   What the town costs to draw from the car, in two places: the main street and the middle of the town. Leave out `&quality=low` and `size` for a desk.
const out = {};
g.names(false);
for (const [name, x, z] of [['street', 0, 60], ['centre', 0, 8]]) {
  g.place(x, z, 0);
  go(0.3);
  await shot(`cost_${name}`);
  const s = g.state();
  out[name] = { calls: s.calls, triangles: s.triangles };
}
return out;
