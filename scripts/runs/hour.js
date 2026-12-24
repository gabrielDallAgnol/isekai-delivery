// npm run play -- "?town&blind" run=scripts/runs/hour.js   The same places by day and in the evening ("&at=day", "&at=dusk" or "&at=between" for only one, "&only=street,rice" for some). Pictures in scratch/shots/day_*.jpg and dusk_*.jpg.
const asks = new URLSearchParams(location.search);
const only = asks.get('only')?.split(',');
const places = {
  // [x, z, degrees]: behind the car; six numbers: from a place, at a place.
  pass: null,
  street: [0, 60, 0],
  centre: [0, 8, 0],
  cross: [-30, -12, 90],
  bend: [46, 272, 200],
  rice: [-150, 3, 34, -100, 1, -20],
  ricesun: [-86, 1.5, 29, -108, 0.9, -19],
  valley: [-170, 60, 60, -40, 0, -20],
  tail: [1.2, 1.5, 64.6, 0, 0.8, 60],
  farm: [-128, 1.7, 30, -112, 1.2, -10],
  shops: [-2.5, 1.8, 30, 9, 2.2, 14],
};
g.names(false);
go(0.3);
for (const at of (asks.get('at') ?? 'day,dusk').split(',')) {
  g.hour(at === 'dusk' ? 1 : at === 'between' ? 0.5 : 0);
  for (const [name, to] of Object.entries(places)) {
    if (only && !only.includes(name)) continue;
    g.view(to?.length === 6 ? to : null);
    if (to?.length === 3) g.place(...to);
    if (name === 'tail') g.place(0, 60, 0);
    go(0.3);
    await shot(`${at}_${name}`);
  }
}
g.view(null);
return g.state().calls;
