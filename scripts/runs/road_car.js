// The car as it is driven (src/car/roadCar.ts) beside the garage's whole car: dressed in the garage, driven out of the
// door, compared dot by dot from several places, and home again, where it must be the car it was.
//   npm run play -- "?fresh&quality=low" size=844x390 run=scripts/runs/road_car.js
// `&sets=own,smith` in the switches dresses it in those only (own, broad, trail, smith, sport, open), one trip each; four
// of them take two minutes. Pictures in scratch/shots/road_car_*.jpg: the whole car, the car of the road, and four times
// what differs between them. It says how many dots differ by more than 8, 24 and 64 of 255, and what each car costs.
const { BARE, LEVEL } = await import('/src/car/wardrobe.ts');
const { loadArt } = await import('/src/garage/art.ts');
const art = await loadArt();
const SETS = {
  own: [{}, {}],
  broad: [{ front: 'broad', sides: 'broad', rear: 'broad', arches: 'box', paint: 'ink', wheel: 'five', metal: 'gold', wing: 'blade', exhaust: 'twin', split: 'stripes', paint2: 'rice', lamps: 'up' }, { front: -4, rear: -3, poke: 2, lean: 1 }],
  trail: [{ front: 'trail', sides: 'trail', rear: 'trail', arches: 'bolted', paint: 'wasabi', wheel: 'steel', tyre: 'white', roof: 'rack', bonnet: 'scoop', exhaust: 'side', finish: 'flake', wing: 'none' }, { front: 9, rear: 10, poke: 3 }],
  smith: [{ front: 'smith', sides: 'smith', rear: 'smith', arches: 'smith', paint: 'indigo', wheel: 'cart', metal: 'bronze', roof: 'lanterns', bonnet: 'louvre', wing: 'gate', exhaust: 'bamboo', neon: 'gate', finish: 'pearl', lamps: 'sleepy', tyre: 'gold', size: 'small' }, { front: -7, rear: -7, poke: 8, lean: 9 }],
  sport: [{ front: 'sport', sides: 'sport', rear: 'sport', arches: 'gt', bonnet: 'race', wing: 'race', exhaust: 'race', paint: 'rice', split: 'slash', paint2: 'hot', wheel: 'mesh', metal: 'black', size: 'large', neon: 'ice', roof: 'sign' }, { front: -6, rear: 1, poke: 2, lean: 2 }],
  open: [{ top: 'off', front: 'pass', sides: 'pass', rear: 'pass', arches: 'flare', wheel: 'star', wing: 'duck', paint: 'hot' }, {}],
};
const names = (new URLSearchParams(location.search).get('sets') ?? 'own,smith,open').split(',');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const { renderer } = g;
const { info } = renderer;
const cv = renderer.domElement;
const [copy, sheet] = [document.createElement('canvas'), document.createElement('canvas')];
const at = copy.getContext('2d', { willReadFrequently: true });
const grab = () => {
  g.step(0);
  copy.width = cv.width;
  copy.height = cv.height;
  at.drawImage(cv, 0, 0);
  return at.getImageData(0, 0, cv.width, cv.height);
};
const differ = (a, b) => {
  const [over, far] = [[0, 0, 0], at.createImageData(a.width, a.height)];
  for (let i = 0; i < a.data.length; i += 4) {
    const e = Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k])));
    [8, 24, 64].forEach((n, k) => (over[k] += e > n));
    far.data.set([e * 4, e * 4, e * 4, 255], i);
  }
  return [over, far];
};
const figures = {};
const compare = (road, name) => {
  const costs = () => [info.render.calls, info.render.triangles];
  road.off();
  grab();
  const whole = grab();
  const a = costs();
  road.on();
  // (The dark under her belongs to the road and not to her: it is not compared.)
  const shade = g.valley.scene.getObjectByName('road_shade');
  if (shade) shade.visible = false;
  grab();
  const driven = grab();
  if (shade) shade.visible = true;
  const b = costs();
  const [over, far] = differ(whole, driven);
  figures[name] = { dots: over.join(' / '), frameWhole: a.join(' '), frameRoad: b.join(' ') };
  const [w, h] = [Math.min(420, cv.width), Math.min(260, cv.height)];
  [sheet.width, sheet.height] = [w * 2, h * 2];
  [whole, driven, far].forEach((picture, i) => {
    at.putImageData(picture, 0, 0);
    sheet.getContext('2d').drawImage(copy, (cv.width - w) / 2, cv.height * 0.98 - h, w, h, (i % 2) * w, (i >> 1) * h, w, h);
  });
  shots.push([`road_car_${name}`, sheet.toDataURL('image/jpeg', 0.92)]);
};
const run = (seconds) => {
  for (let i = 0; i < seconds * 60; i++) g.step(1 / 60, false);
};
g.manual = false;
g.way.pace.hurry();
while (!g.way.ready) await wait(30);
g.manual = true;
for (const name of names) {
  const [wears, stance] = SETS[name];
  // (Around his own save: this is the car's look alone.)
  const dress = () => g.looks.wear({ ...BARE, ...wears }, { ...LEVEL, ...stance }, wears.wheel ? art.wheels.get(wears.wheel) : null);
  dress();
  run(2);
  const before = grab();
  await g.act('out');
  dress();
  for (let i = 0; g.state().mode !== 'road' && i < 600; i++) g.step(1 / 60, false);
  const { valley } = g;
  const { road } = valley.car;
  figures[name] = { out: g.state().mode === 'road' && road.out };
  g.pilot(() => ({ steer: 0, throttle: 0, brake: 0, handbrake: 0, reset: false }));
  valley.go(0, 150, 0);
  run(0.6);
  compare(road, `${name}_straight`);
  g.pilot(() => ({ steer: 1, throttle: 1, brake: 0, handbrake: 1, reset: false }));
  valley.drive.speed = 16;
  run(0.6);
  compare(road, `${name}_slide`);
  g.pilot(() => ({ steer: 0, throttle: 0, brake: 1, handbrake: 0, reset: false }));
  run(0.15);
  compare(road, `${name}_brake`);
  g.pilot(null);
  valley.drive.speed = 0;
  await g.act('home');
  run(4);
  dress();
  figures[name].home = g.state().mode === 'home' && !road.out;
  run(6);
  // (Its wheels have rolled meanwhile: that is what may differ.)
  figures[name].homeDots = differ(before, grab())[0].join(' / ');
}
return figures;
