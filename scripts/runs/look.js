// The rich look (src/look/rich.ts; docs/town.md, "The rich look"): its pictures and what it costs. Run it four times
// for the whole set, with the look on and off, on a desktop page and on a phone's upright page:
//   npm run play -- "?town&tag=on" run=scripts/runs/look.js
//   npm run play -- "?town&rich=0&tag=off" run=scripts/runs/look.js
//   npm run play -- "?town&quality=low&tag=phone_on" size=390x844 run=scripts/runs/look.js
//   npm run play -- "?town&quality=low&rich=0&tag=phone_off" size=390x844 run=scripts/runs/look.js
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
  out.brake = { speed: +g.drive.speed.toFixed(1), fore: +g.drive.lean.fore.toFixed(2), ...cost() };
  await shot(`${tag}_2_car_brake`);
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
  out.fast = { speed: +g.drive.speed.toFixed(1), rush: g.state().look.rush, ...cost() };
  await shot(`${tag}_3_speed_street`);
  hold('KeyW+KeyA+Space', 1.3);
  out.slide = { speed: +g.drive.speed.toFixed(1), slip: +g.drive.slip.toFixed(2), thick: g.state().look.thick, lean: g.state().look.lean, ...cost() };
  await shot(`${tag}_3_speed_slide`);
  go(1.5);
  // The same at night, where the lines are pale and the tail lamps draw their own.
  g.hour(2);
  g.place(0, 150, 0);
  go(0.3);
  hold('KeyW', 5.5);
  hold('KeyW+KeyD+Space', 1.1);
  await shot(`${tag}_3_speed_night`);
  go(1.5);
  // The shake: the car driven into a house front. It lasts a quarter of a second, so it is caught as a number.
  g.place(0, 60, 90);
  go(0.3);
  let shake = 0;
  for (let i = 0; i < 50; i++) {
    hold('KeyW', 0.05);
    shake = Math.max(shake, g.state().look.shake);
  }
  go(0.6);
  out.shake = { most: shake, after: g.state().look.shake, speed: +g.drive.speed.toFixed(1) };
}

if (asks.has('cost')) {
  // What each kind costs: the same picture (the car going down the night street, lamps lit) with the kinds switched
  // on one after another.
  g.hour(2);
  g.place(0, 96, 0);
  go(0.3);
  hold('KeyW', 2.6);
  const kinds = g.look.kinds;
  const before = { ...kinds };
  out.cost = {};
  const sets = { none: [], night: ['night'], 'night+car': ['night', 'car'], 'night+car+speed': ['night', 'car', 'speed'], all: Object.keys(kinds) };
  for (const [name, on] of Object.entries(sets)) {
    for (const kind of Object.keys(kinds)) kinds[kind] = on.includes(kind);
    go(0.05);
    await shot(`${tag}_cost_${name}`);
    out.cost[name] = cost();
  }
  Object.assign(kinds, before);
}
out.look = g.state().look;
return out;
