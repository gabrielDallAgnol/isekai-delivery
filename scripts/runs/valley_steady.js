// What is seen to CHANGE while one drives fast: shadows that begin, trees that become others, things that appear. Under a minute:
//   PLAY_PORT=5823 npm run play -- "?valley&quality=low" size=480x222 run=scripts/runs/valley_steady.js
// &every=5 goes in steps five times as long: more road in the same time, and only what changes at once is seen by it.
// &which=2,4 for some of the places; &long=200 for more of the road, metres; &from=300 to begin elsewhere on it; &hour=evening; &shots keeps, for each
// place, the frame in which most changed: as it was, as it became, and where (scratch/shots/steady_ring.jpg).
//
// How: the car is moved along the road by hand, each time as far as two frames take it at 200 km/h. At each place the
// picture is taken twice by the SAME camera: once with everything as it was chosen, and as the sun's shadows were laid, for the place before, and
// once with all of it as it is for this one. So nothing differs but what the game itself has changed between two frames, and
// what it changes is counted: a few dots together are other ones when their colour is plainly another. It does not see what
// comes in by dots in a shader that reads the camera's own place (the things at the doors): that is there in both.
g.manual = true;
const asked = new URLSearchParams(location.search);
const PLACES = [
  ['avenue', 'The great avenue', 60], ['ring', 'The valley ring', 1900], ['mountain', 'The white mountain road', 4300], ['long_street', 'Long Street', 150], ['open', 'The maple hairpins', 120],
];
const which = (asked.get('which') ?? '1,2,3,4,5').split(',').map(Number);
const LONG = Number(asked.get('long') ?? 60);
const STEP = (200 / 3.6 / 60) * 2 * Number(asked.get('every') ?? 1);
/** Seconds for all of it. */
const MOST = Number(asked.get('most') ?? 35);
/** More than this much of the picture in one step is a change that is seen, in hundredths. */
const SEEN = 0.3;
const { renderer, scene, chase, daylight, eye, parts, drive, car } = g;
const gl = renderer.getContext();
const [W, H] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
const picture = (into, shades) => {
  renderer.shadowMap.autoUpdate = shades;
  renderer.setRenderTarget(null);
  renderer.render(scene, chase.camera);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, into);
};
/** Dots are looked at nine together: on a phone held at arm's length that is half a millimetre, and what is less is not seen by anybody. */
const FEW = 3;
const differs = (a, b) => {
  let n = 0;
  for (let y = 0; y + FEW <= H; y += FEW)
    for (let x = 0; x + FEW <= W; x += FEW) {
      let [red, green, blue] = [0, 0, 0];
      for (let j = 0; j < FEW; j++)
        for (let i = 0, o = ((y + j) * W + x) * 4; i < FEW; i++, o += 4) (red += a[o] - b[o]), (green += a[o + 1] - b[o + 1]), (blue += a[o + 2] - b[o + 2]);
      if (Math.abs(red) + Math.abs(green) + Math.abs(blue) > 30 * FEW * FEW) n++;
    }
  return (100 * n * FEW * FEW) / (W * H);
};
const [was, shaded, is] = [0, 1, 2].map(() => new Uint8Array(W * H * 4));
const keep = (name, a, b) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H * 3 });
  const pen = canvas.getContext('2d');
  [a, b, null].forEach((from, k) => {
    const data = pen.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const [i, o] = [(y * W + x) * 4, ((H - 1 - y) * W + x) * 4];
        for (let c = 0; c < 3; c++) data.data[o + c] = from ? from[i + c] : Math.min(255, 4 * Math.abs(a[i + c] - b[i + c]));
        data.data[o + 3] = 255;
      }
    pen.putImageData(data, 0, k * H);
  });
  shots.push([`steady_${name}${asked.get('name') ?? ''}`, canvas.toDataURL('image/jpeg', 0.9)]);
};
const way = new eye.camera.position.constructor();
const told = {};
for (const k of which) {
  const [name, title, first] = PLACES[k - 1];
  const from = Number(asked.get('from') ?? first);
  const road = g.land.roads.find((r) => r.name === title);
  const at = (metres) => {
    let far = 0;
    for (let i = 1; i < road.x.length; i++) {
      const [dx, dz] = [road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]];
      const long = Math.hypot(dx, dz);
      if (far + long >= metres) return [road.x[i - 1] + (dx * (metres - far)) / long, road.z[i - 1] + (dz * (metres - far)) / long, Math.atan2(-dx, -dz)];
      far += long;
    }
  };
  const start = at(from);
  car.group.visible = false;
  g.place(start[0], start[1], (start[2] * 180) / Math.PI);
  g.step(1 / 60, true);
  const began = performance.now();
  const sums = { shadows: [], things: [], both: [] };
  let worst = 0;
  const kept = [];
  let steps = 0;
  for (let m = STEP; m < LONG; m += STEP) {
    const [x, z, h] = at(from + m);
    drive.place(x, z, h);
    chase.snap(x, z, h);
    chase.update(0);
    chase.camera.updateMatrixWorld();
    const { camera } = chase;
    camera.getWorldDirection(way);
    const long = Math.hypot(way.x, way.z) || 1;
    Object.assign(eye, { x: camera.position.x, y: camera.position.y, z: camera.position.z, dx: way.x / long, dz: way.z / long, speed: STEP * 30 });
    // (The ground is laid for each frame anew, just as wide as the picture: it goes with the camera.)
    for (const part of parts) if (part.name === 'terrain') part.update(eye, 0, Infinity);
    // Only the camera has gone on; everything else is as it was for the last frame.
    picture(was, false);
    g.shadesAt();
    picture(shaded, true);
    for (const part of parts) part.update(eye, 0, Infinity);
    picture(is, true);
    const both = differs(was, is);
    sums.shadows.push(differs(was, shaded));
    sums.things.push(differs(shaded, is));
    sums.both.push(both);
    if (asked.has('shots') && both > worst) (worst = both), (kept[0] = was.slice()), (kept[1] = is.slice());
    steps++;
    if (performance.now() - began > (MOST * 1000) / which.length) break;
  }
  if (kept.length) keep(name, ...kept);
  const km = (steps * STEP) / 1000;
  told[name] = {
    metres: Math.round(km * 1000),
    ...Object.fromEntries(Object.entries(sums).map(([what, all]) => [what, `largest ${Math.max(...all).toFixed(2)}%, over ${SEEN}%: ${Math.round(all.filter((n) => n > SEEN).length / km)} in a km, in all ${(all.reduce((a, b) => a + b, 0) / km / 100).toFixed(1)} pictures in a km`])),
    '%': sums.both.map((n) => n.toFixed(1)).join(' '),
  };
}
renderer.shadowMap.autoUpdate = true;
car.group.visible = true;
return told;
