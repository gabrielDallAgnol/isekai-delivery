// The rich look (src/look/rich.ts; docs/town.md, "The rich look"): its pictures and what it costs. Run it four times
// for the whole set, with the look on and off, on a desktop page and on a phone's upright page:
//   npm run play -- "?town&blind&tag=on" run=scripts/runs/look.js
//   npm run play -- "?town&blind&rich=0&tag=off" run=scripts/runs/look.js
//   npm run play -- "?town&blind&quality=low&tag=phone_on" size=390x844 run=scripts/runs/look.js
//   npm run play -- "?town&blind&quality=low&rich=0&tag=phone_off" size=390x844 run=scripts/runs/look.js
// Pictures in scratch/shots/look_<tag>_*.jpg. `&only=night,car` takes some of them; `&cost` counts each kind's draw
// calls and triangles by switching the kinds on one after another (add `&blind` when only the numbers are wanted).
const asks = new URLSearchParams(location.search);
const tag = `look_${asks.get('tag') ?? 'on'}`;
const only = asks.get('only')?.split(',');
const wants = (what) => !only || only.includes(what);
const cost = () => ({ calls: g.state().calls, triangles: g.state().triangles });
const out = {};
g.names(false);

if (wants('night')) {
  // 1. The night: from the car in the main street, and the shop fronts from the walkway.
  g.hour(2);
  g.place(0, 60, 0);
  go(0.4);
  await shot(`${tag}_1_night_street`);
  out.night = cost();
  g.view([-2.5, 1.8, 30, 9, 2.2, 14]);
  await shot(`${tag}_1_night_shops`);
  g.view(null);
}

if (wants('car')) {
  // 2. The car lit: going down the street, under the brake, and from in front where its lamps and its cone are seen.
  g.hour(2);
  g.place(0, 96, 0);
  go(0.3);
  hold('KeyW', 2.6);
  await shot(`${tag}_2_car_street`);
  hold('KeyS', 0.3);
  await shot(`${tag}_2_car_brake`);
  out.brake = { speed: +g.drive.speed.toFixed(1), fore: +g.drive.lean.fore.toFixed(2), ...cost() };
  go(1.5);
  g.place(0, 40, 0);
  go(0.3);
  g.view([-3.2, 1.3, 33.5, 0, 0.7, 40]);
  await shot(`${tag}_2_car_front`);
  g.view(null);
}

if (wants('speed')) {
  // 3. Speed, by day so that the ink is seen: flat out down the main street, and a slide held at its end.
  g.hour(0);
  g.place(0, 150, 0);
  go(0.3);
  hold('KeyW', 5.5);
  await shot(`${tag}_3_speed_street`);
  out.fast = { speed: +g.drive.speed.toFixed(1), rush: g.state().look.rush, ...cost() };
  hold('KeyW+KeyA+Space', 1.3);
  await shot(`${tag}_3_speed_slide`);
  out.slide = { speed: +g.drive.speed.toFixed(1), slip: +g.drive.slip.toFixed(2), thick: g.state().look.thick, lean: g.state().look.lean, ...cost() };
  go(1.5);
  // The same at night, where the lines are pale and the tail lamps draw their own.
  g.hour(2);
  g.place(0, 150, 0);
  go(0.3);
  hold('KeyW', 5.5);
  hold('KeyW+KeyD+Space', 1.1);
  await shot(`${tag}_3_speed_night`);
  go(1.5);
  // The shake: the car turned off the street at speed, into whatever stands at the house fronts. It lasts a quarter
  // of a second, so it is caught as a number: how many times it has shaken in this run, beside how much was broken.
  g.place(0, 96, 0);
  go(0.3);
  hold('KeyW', 2.6);
  hold('KeyW+KeyD', 2.5);
  go(0.6);
  out.shake = { shakes: g.state().look.shakes, after: g.state().look.shake, trouble: g.state().trouble.total, broken: g.state().broken };
}

if (asks.has('cost')) {
  // What each kind costs: the same picture (the car standing in the night street, lamps lit) with the kinds switched
  // on one after another. (Standing, so that nothing else comes into the picture or leaves it between one count and
  // the next. The speed lines and the tail lamps' lines are one draw call each while they are seen, and are not here.)
  g.hour(2);
  g.place(0, 60, 0);
  go(0.5);
  const kinds = g.look.kinds;
  const before = { ...kinds };
  out.cost = {};
  const sets = { none: [], night: ['night'], 'night+car': ['night', 'car'], 'night+car+speed': ['night', 'car', 'speed'], all: Object.keys(kinds) };
  for (const [name, on] of Object.entries(sets)) {
    for (const kind of Object.keys(kinds)) kinds[kind] = on.includes(kind);
    go(0);
    await shot(`${tag}_cost_${name}`);
    out.cost[name] = cost();
  }
  Object.assign(kinds, before);
}
out.look = g.state().look;
return out;
