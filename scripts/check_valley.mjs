// node scripts/check_valley.mjs   Checks the plan of the whole valley (src/map/valley.ts) and says how much road it has:
// every road meets another at both ends, none runs into the sea or over what can be driven today, and every sight and
// hiding place is on the map, on the right side of the shore, and near enough to a road to be driven to. Then it goes along
// every road on the land as it was last baked (public/land/valley.json), and says where a wheel would fall down a step.
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { build } from 'esbuild';

const bundled = async (file) => {
  const { outputFiles } = await build({ entryPoints: [file], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error' });
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
};
const v = await bundled('src/map/valley.ts');
/** The old town itself, with its fields: nothing new is laid over it but where its own roads end. */
const TODAY = { x0: -168, x1: 168, z0: -172, z1: 128 };
const AT_SEA = ['sea_gate', 'pine_islands', 'rope_rocks'];
/** Tight enough to brake for, and wide enough to take flat out: 140 km/h round 150 m is half of what the tyres hold (labDrive.ts). */
const TIGHT = 40;
const FAST = 150;

const wrong = [];
try {
  v.lineOf(v.WAYS[0]);
} catch (error) {
  console.log(error.message);
  process.exit(1);
}
const old = v.TODAY.map((way) => ({ way, line: v.lineOf(way) }));
const ways = [...v.WAYS.map((way) => ({ way, line: v.lineOf(way) })), ...old];
const farFrom = (line, x, z) => Math.min(...line.map((p) => Math.hypot(p.x - x, p.z - z)));
const total = { highway: 0, road: 0, street: 0, cut: 0 };
const how = { straight: 0, fast: 0, middling: 0, tight: 0 };
let city = 0;
for (const { way, line } of ways) {
  if (way.today) continue;
  const long = v.lengthOf(line);
  total[way.kind] += long;
  if (long < 40) wrong.push(`${way.name} is only ${long.toFixed(0)} m long`);
  if (way.city || way.name === 'The great ring' || way.name === 'Inner moat street') city += long;
  const { bends } = v.laidOut(way);
  for (const b of bends) how[b.radius >= FAST ? 'fast' : b.radius >= TIGHT ? 'middling' : 'tight'] += b.long;
  how.straight += long - bends.reduce((sum, b) => sum + b.long, 0);
  for (const b of bends) if (way.kind === 'highway' && b.radius < FAST) wrong.push(`${way.name} bends at ${b.radius.toFixed(0)} m, at ${b.x}, ${b.z}`);
  for (const p of line) {
    if (!way.bridge && p.x + way.width / 2 > v.coastAt(p.z)) wrong.push(`${way.name} is in the sea at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    if (p.x < v.VALLEY.x0 || p.x > v.VALLEY.x1 || p.z < v.VALLEY.z0 || p.z > v.VALLEY.z1) wrong.push(`${way.name} leaves the map at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    if (p.x > TODAY.x0 + 10 && p.x < TODAY.x1 - 10 && p.z > TODAY.z0 + 10 && p.z < TODAY.z1 - 10 && !way.ends?.flat().some((name) => name?.startsWith('The old'))) wrong.push(`${way.name} runs over today's town at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
  }
  if (way.round) continue;
  for (const end of [line[0], line.at(-1)]) {
    const near = Math.min(...ways.filter((o) => o.way !== way).map((o) => farFrom(o.line, end.x, end.z)));
    if (near > 12) wrong.push(`${way.name} ends ${near.toFixed(0)} m from any other road, at ${end.x.toFixed(0)}, ${end.z.toFixed(0)}`);
  }
}
for (const s of [...v.SIGHTS, ...v.HIDES]) {
  const sea = s.x > v.coastAt(s.z);
  if (sea !== AT_SEA.includes(s.name) && !(s.name === 'boat_houses')) wrong.push(`${s.title} is ${sea ? 'in the sea' : 'on land'}`);
  const near = Math.min(...ways.map(({ line }) => farFrom(line, s.x, s.z)));
  if (!s.built && near > (AT_SEA.includes(s.name) ? 420 : s.name === 'snow_mountain' ? 480 : s.name === 'white_castle' ? 200 : 130)) wrong.push(`${s.title} is ${near.toFixed(0)} m from any road`);
}
for (const s of v.VIEWS) {
  if (s.x > v.coastAt(s.z)) wrong.push(`${s.title} is in the sea`);
  const near = Math.min(...ways.map(({ line }) => farFrom(line, s.x, s.z)));
  // (Cape Lantern is across the open grass from its road, on the brow, from where the two rocks are seen.)
  if (near > (s.title === 'Cape Lantern' ? 110 : 45)) wrong.push(`the lookout ${s.title} is ${near.toFixed(0)} m from any road`);
}
if (new Set(v.SIGHTS.map((s) => s.name)).size !== 27) wrong.push('there are not 27 sights, nine to each of three sheets');
/** The highest step a road's middle may have, metres: more is felt in the car, and breaks what it carries. */
const STEP = 0.01;
const { readValleyLand } = await bundled('src/valley/valleyLand.ts');
const baked = readValleyLand(new Uint8Array(gunzipSync(Buffer.from(JSON.parse(fs.readFileSync('public/land/valley.json')).gz, 'base64'))));
let highest = 0;
for (const { name } of v.ALL_WAYS) if (!baked.roads.some((road) => road.name === name)) wrong.push(`${name} is not in the baked land: run scripts/bake_valley.mjs`);
for (const road of baked.roads) {
  let was = null;
  for (let i = 0; i + 1 < road.x.length; i++) {
    const [dx, dy, dz] = [road.x[i + 1] - road.x[i], road.y[i + 1] - road.y[i], road.z[i + 1] - road.z[i]];
    const looks = Math.max(1, Math.round(Math.hypot(dx, dz) / 0.05));
    for (let k = 0; k < looks; k++) {
      const [x, z] = [road.x[i] + (dx * k) / looks, road.z[i] + (dz * k) / looks];
      const y = baked.ground(x, z, Math.max(was ?? -99, road.y[i] + (dy * k) / looks) + 0.1);
      // (What the road climbs in five centimetres is no step: 15 in 100 is more than any does.)
      const step = was === null ? 0 : Math.abs(y - was) - 0.05 * 0.15;
      highest = Math.max(highest, step);
      if (step > STEP) wrong.push(`${road.name} has a step of ${(step * 100).toFixed(1)} cm at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      was = y;
    }
  }
}
let land = 0;
for (let x = v.VALLEY.x0 + 10; x < v.VALLEY.x1; x += 20) for (let z = v.VALLEY.z0 + 10; z < v.VALLEY.z1; z += 20) if (x < v.coastAt(z)) land += 400;
const km = (m) => (m / 1000).toFixed(1);
console.log(`land ${(land / 1e6).toFixed(1)} km2 of ${(v.VALLEY.size ** 2 / 1e6).toFixed(0)}; planned road ${km(total.highway + total.road + total.street + total.cut)} km: highway ${km(total.highway)}, road ${km(total.road)}, street ${km(total.street)}, short cuts ${km(total.cut)}`);
const all = Object.values(how).reduce((a, b) => a + b, 0);
const part = (m) => `${Math.round((m / all) * 100)}%`;
console.log(`city: ${km(city)} km of it, its ring ${km(v.lengthOf(ways[0].line))} km round; straight ${part(how.straight)}, bends of ${FAST} m and wider ${part(how.fast)}, of ${TIGHT} to ${FAST} m ${part(how.middling)}, tighter ${part(how.tight)}`);
console.log(`round the white mountain: ${km(v.lengthOf(ways.find((o) => o.way.name === 'The white mountain road').line))} km; road to each km2 of land: ${(((total.highway + total.road + total.street + total.cut) / land) * 1000).toFixed(1)} km`);
console.log(`the highest step in the middle of a road: ${(highest * 100).toFixed(1)} cm`);
console.log(wrong.length ? wrong.join('\n') : 'nothing wrong');
process.exitCode = wrong.length ? 1 : 0;
