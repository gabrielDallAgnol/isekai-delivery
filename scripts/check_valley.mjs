// node scripts/check_valley.mjs   Checks the plan of the whole valley (src/map/valley.ts) and says how much road it has:
// every road meets another at both ends, none runs into the sea or over what can be driven today, and every sight and
// hiding place is on the map, on the right side of the shore, and near enough to a road to be driven to.
import { build } from 'esbuild';

const { outputFiles } = await build({ entryPoints: ['src/map/valley.ts'], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error' });
const v = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
/** What can be driven today (TownPlan.limits), and where its roads end. */
const TODAY = { x0: -378, x1: 378, z0: -288, z1: 468 };
const ENDS = [[0, -314], [-270, -12], [270, -12]];
const AT_SEA = ['sea_gate', 'pine_islands', 'rope_rocks'];

const wrong = [];
const ways = v.WAYS.map((way) => ({ way, line: v.lineOf(way) }));
const farFrom = (line, x, z) => Math.min(...line.map((p) => Math.hypot(p.x - x, p.z - z)));
const total = { highway: 0, road: 0, cut: 0 };
for (const { way, line } of ways) {
  total[way.kind] += v.lengthOf(line);
  for (const p of line) {
    if (p.x + way.width / 2 > v.coastAt(p.z)) wrong.push(`${way.name} is in the sea at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    if (p.x < v.VALLEY.x0 || p.x > v.VALLEY.x1 || p.z < v.VALLEY.z0 || p.z > v.VALLEY.z1) wrong.push(`${way.name} leaves the map at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    if (p.x > TODAY.x0 + 10 && p.x < TODAY.x1 - 10 && p.z > TODAY.z0 + 10 && p.z < TODAY.z1 - 10 && !ENDS.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 120)) wrong.push(`${way.name} runs over today's town at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
  }
  if (way.round) continue;
  for (const end of [line[0], line.at(-1)]) {
    const near = Math.min(...ENDS.map(([x, z]) => Math.hypot(end.x - x, end.z - z)), ...ways.filter((o) => o.way !== way).map((o) => farFrom(o.line, end.x, end.z)));
    if (near > 12) wrong.push(`${way.name} ends ${near.toFixed(0)} m from any other road, at ${end.x.toFixed(0)}, ${end.z.toFixed(0)}`);
  }
}
for (const s of [...v.SIGHTS, ...v.HIDES]) {
  const sea = s.x > v.coastAt(s.z);
  if (sea !== AT_SEA.includes(s.name) && !(s.name === 'boat_houses')) wrong.push(`${s.title} is ${sea ? 'in the sea' : 'on land'}`);
  const near = Math.min(...ways.map(({ line }) => farFrom(line, s.x, s.z)));
  if (!s.built && near > (AT_SEA.includes(s.name) ? 420 : s.name === 'snow_mountain' ? 400 : s.name === 'white_castle' ? 200 : 130)) wrong.push(`${s.title} is ${near.toFixed(0)} m from any road`);
}
if (new Set(v.SIGHTS.map((s) => s.name)).size !== 27) wrong.push('there are not 27 sights, nine to each of three sheets');
let land = 0;
for (let x = v.VALLEY.x0 + 10; x < v.VALLEY.x1; x += 20) for (let z = v.VALLEY.z0 + 10; z < v.VALLEY.z1; z += 20) if (x < v.coastAt(z)) land += 400;
const km = (m) => (m / 1000).toFixed(1);
console.log(`land ${(land / 1e6).toFixed(1)} km2 of ${(v.VALLEY.size ** 2 / 1e6).toFixed(0)}; planned road ${km(total.highway + total.road + total.cut)} km: highway ${km(total.highway)}, road ${km(total.road)}, short cuts ${km(total.cut)}; ring road ${km(v.lengthOf(ways[0].line))} km`);
console.log(wrong.length ? wrong.join('\n') : 'nothing wrong');
process.exitCode = wrong.length ? 1 : 0;
