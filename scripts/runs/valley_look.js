// How the valley looks, from the car's camera, always at the same places: to set before and after side by side when the
// light, the air, a paint or a picture has been changed (docs/look.md). Pictures in scratch/shots/look_*.jpg, ten seconds:
//   npm run play -- "?valley&quality=low" size=1266x585 run=scripts/runs/valley_look.js
// More switches: &hour=evening (or night), &season=winter; &name=before for the pictures' names; &which=3,7 for some.
// &drive=5 adds, for that place, eight pictures a quarter of a second apart at 120 km/h: what changes on the way.
g.manual = true;
const asked = new URLSearchParams(location.search);
/** A road, so many metres along it, and 1 to look back the way it came. */
const PLACES = [
  ['avenue', 'The great avenue', 40, 0], ['long_street', 'Long Street', 420, 0], ['main_street', 'The old main street', 300, 0], ['fan_island', 'Fan Island street', 485, 0],
  ['snow_gate', 'The white mountain road', 1060, 0], ['cutting', 'The white mountain road', 4560, 0], ['hairpin', 'The maple hairpins', 230, 0], ['ring_woods', 'The valley ring', 2080, 0],
  ['quay', 'Quay Street', 200, 0], ['sand', 'Over the sand', 500, 0], ['first_bend', 'The old main street', 40, 0], ['cliff', 'The cliff road', 500, 0],
];
const which = asked.get('which')?.split(',').map(Number);
const name = asked.get('name') ?? 'look';
const drives = Number(asked.get('drive') ?? 0);
const told = [];
for (const [k, [what, title, metres, back]] of PLACES.entries()) {
  if (which ? !which.includes(k + 1) : drives && drives !== k + 1) continue;
  const road = g.land.roads.find((r) => r.name === title);
  if (!road) {
    told.push(`${title}: there is no such road`);
    continue;
  }
  let [far, i] = [0, 1];
  for (; i < road.x.length - 1 && far < metres; i++) far += Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]);
  const [dx, dz] = [road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]].map((d) => (back ? -d : d));
  g.place(road.x[i], road.z[i], (Math.atan2(-dx, -dz) * 180) / Math.PI);
  for (let n = 0; n < 3; n++) g.step(1 / 60, n === 2);
  const file = `${name}_${String(k + 1).padStart(2, '0')}_${what}`;
  await shot(file);
  told.push(`${k + 1} ${title}, ${Math.round(road.x[i])}, ${Math.round(road.z[i])}`);
  if (drives !== k + 1) continue;
  // (Moved along the road and not driven, so that both times it is at the same places to the centimetre.)
  for (let n = 1; n <= 8; n++) {
    const until = metres + n * 8.3;
    for (; i < road.x.length - 1 && far < until; i++) far += Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]);
    const over = far - until;
    const [ex, ez] = [road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]];
    const long = Math.hypot(ex, ez) || 1;
    g.place(road.x[i] - (ex / long) * over, road.z[i] - (ez / long) * over, (Math.atan2(-ex, -ez) * 180) / Math.PI);
    for (let m = 0; m < 2; m++) g.step(1 / 60, m === 1);
    await shot(`${file}_${n}`);
  }
}
return told;
