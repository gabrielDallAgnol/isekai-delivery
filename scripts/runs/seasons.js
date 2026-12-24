// npm run play -- "?town&blind" run=scripts/runs/seasons.js   The same places in each season ("&in=winter,autumn" for some of them, "&at=day" or "&at=dusk", "&only=street,rice" for some places). Pictures in scratch/shots/<season>_<hour>_<place>.jpg.
const asks = new URLSearchParams(location.search);
const only = asks.get('only')?.split(',');
const places = {
  // [x, z, degrees]: behind the car; six numbers: from a place, at a place.
  street: [0, 60, 0],
  centre: [0, 8, 0],
  pass: [46, 272, 200],
  gate: [4, 128, 4],
  rice: [-150, 3, 34, -100, 1, -20],
  row: [-84, 1.7, 32, -73, 2.6, 0],
  farm: [-128, 1.7, 30, -112, 1.2, -10],
  valley: [-170, 60, 60, -40, 0, -20],
};
g.names(false);
for (const season of (asks.get('in') ?? 'spring,summer,autumn,winter').split(',')) {
  g.season(season);
  for (const at of (asks.get('at') ?? 'day,dusk').split(',')) {
    g.hour(at === 'dusk' ? 1 : 0);
    for (const [name, to] of Object.entries(places)) {
      if (only && !only.includes(name)) continue;
      g.view(to.length === 6 ? to : null);
      if (to.length === 3) g.place(...to);
      go(0.4);
      await shot(`${season}_${at}_${name}`);
    }
  }
}
g.view(null);
return g.state().calls;
