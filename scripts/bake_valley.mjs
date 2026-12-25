// node scripts/bake_valley.mjs [--check] [--peek file.png]
// Works out the shape of the whole valley (src/valley/shape.ts, from the plan in src/map/valley.ts) and writes it to
// public/land/valley.json for the game to read (src/valley/valleyLand.ts). Run it after any change to the plan or the
// shape. It takes about ten seconds, and says what is wrong with the roads: too steep, not meeting, off the ground.
// --check writes nothing. --peek also writes a shaded picture of the land and its roads (needs Python with Pillow).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const said = process.argv.slice(2);
const { outputFiles } = await build({ entryPoints: ['src/valley/shape.ts'], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error' });
const s = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

const began = Date.now();
const { roads, joined } = s.layRoads();
const { count, heights } = s.shapeLand(roads);
const X0 = -2800;
const Z0 = -2500;
const at = (x, z) => {
  const gx = Math.min(count - 1.001, Math.max(0, (x - X0) / s.STEP));
  const gz = Math.min(count - 1.001, Math.max(0, (z - Z0) / s.STEP));
  const [i, j] = [Math.floor(gx), Math.floor(gz)];
  const [u, v] = [gx - i, gz - j];
  const [a, b, c, d] = [heights[j * count + i], heights[j * count + i + 1], heights[(j + 1) * count + i], heights[(j + 1) * count + i + 1]];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};

const wrong = [];
/** What a road may climb before it is called wrong: what the shape asks of it, and a little for where roads meet. */
const limit = (way) => (s.STEEPER[way.name] ?? s.STEEPEST[way.kind]) + 0.035;
let worst = { off: 0 };
for (const r of roads) {
  let run = 0;
  let steep = [0, 0];
  for (let i = 1; i < r.x.length; i++) {
    const long = Math.hypot(r.x[i] - r.x[i - 1], r.z[i] - r.z[i - 1]);
    if (long < 0.5) continue;
    const grade = Math.abs(r.y[i] - r.y[i - 1]) / long;
    run = grade > limit(r.way) ? run + long : 0;
    if (grade > steep[0]) steep = [grade, i];
    if (run > 12 && !(r.way.name === 'The great avenue' && r.on[i])) wrong.push(`${r.way.name} climbs ${(grade * 100).toFixed(0)}% at ${r.x[i].toFixed(0)}, ${r.z[i].toFixed(0)}`), (run = -1e9);
    // The ground the car drives on, against the road's own line: across its whole width.
    if (r.on[i] || r.on[i - 1] || r.on[i + 1]) continue;
    const [ux, uz] = [(r.x[i] - r.x[i - 1]) / long, (r.z[i] - r.z[i - 1]) / long];
    for (const side of [-0.42, 0, 0.42]) {
      const off = Math.abs(at(r.x[i] - uz * side * r.way.width, r.z[i] + ux * side * r.way.width) - r.y[i]);
      if (off > worst.off) worst = { off, name: r.way.name, x: r.x[i], z: r.z[i] };
      if (off > 1.1) wrong.push(`${r.way.name}: the ground is ${off.toFixed(1)} m off the road at ${r.x[i].toFixed(0)}, ${r.z[i].toFixed(0)}`);
    }
    if (r.y[i] < s.SEA + 0.8) wrong.push(`${r.way.name} is under water at ${r.x[i].toFixed(0)}, ${r.z[i].toFixed(0)}`);
  }
}
// Under a bridge: no earth through its planks, and no hole before the first of them.
let poked = 0;
for (const r of roads) {
  const n = r.x.length;
  const bridge = (k) => k >= 0 && k + 1 < n && (r.on[k] === s.ON_BRIDGE || r.on[k + 1] === s.ON_BRIDGE);
  let told = false;
  for (let k = 0; k + 1 < n && !told; k++) {
    if (!bridge(k)) continue;
    const [dx, dz] = [r.x[k + 1] - r.x[k], r.z[k + 1] - r.z[k]];
    const long = Math.hypot(dx, dz) || 1;
    for (let along = -1; along <= long + 1; along += 0.5)
      for (let side = -1; side <= 1; side += 0.2) {
        const t = along / long;
        const past = (t < 0 && !bridge(k - 1)) || (t > 1 && !bridge(k + 1));
        if ((t < 0 || t > 1) && !past) continue;
        const half = r.way.width / 2 + (past ? -0.4 : 0.6);
        const [x, z] = [r.x[k] + dx * t - (dz / long) * half * side, r.z[k] + dz * t + (dx / long) * half * side];
        // (One that ends on another bridge has that one's planks before it.)
        if (past && roads.some((o) => o !== r && o.x.some((ox, i) => o.on[i] === s.ON_BRIDGE && Math.hypot(ox - x, o.z[i] - z) < o.way.width / 2 + 4))) continue;
        const off = at(x, z) - (r.y[k] + (r.y[k + 1] - r.y[k]) * t);
        if (!past) poked = Math.max(poked, off);
        if (told || (past ? off > -0.5 : off < 0.15)) continue;
        told = wrong.push(past ? `${r.way.name}: the ground is ${(-off).toFixed(1)} m under the end of its bridge at ${x.toFixed(0)}, ${z.toFixed(0)}` : `${r.way.name}: the ground stands ${off.toFixed(1)} m over its bridge at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      }
  }
}
let apart = 0;
for (const [r, i, q, j] of joined) {
  const gap = Math.abs(roads[r].y[i] - roads[q].y[j]);
  apart = Math.max(apart, gap);
  if (gap > 0.6) wrong.push(`${roads[r].way.name} and ${roads[q].way.name} meet ${gap.toFixed(1)} m apart at ${roads[r].x[i].toFixed(0)}, ${roads[r].z[i].toFixed(0)}`);
}

// ---- The file: one packed block, so that it is small on hosts that pack nothing themselves.
const COVER = 451;
const NAMES = ['wood', 'sand', 'bare', 'dry', 'field'];
const cover = Buffer.alloc(COVER * COVER * NAMES.length);
for (let j = 0; j < COVER; j++)
  for (let i = 0; i < COVER; i++) {
    const [x, z] = [X0 + i * 10, Z0 + j * 10];
    const h = at(x, z);
    const c = s.coverAt(x, z, h, Math.hypot(at(x + 6, z) - at(x - 6, z), at(x, z + 6) - at(x, z - 6)) / 12);
    NAMES.forEach((name, k) => (cover[k * COVER * COVER + j * COVER + i] = Math.round(c[name] * 15) * 17));
  }
const BASE = -60;
const UNIT = 0.02;
const n = count * count;
const units = Uint16Array.from(heights, (h) => Math.round((h - BASE) / UNIT));
const packed = Buffer.alloc(n * 2);
for (let j = 0; j < count; j++)
  for (let i = 0; i < count; i++) {
    // (Each height as how far it is from what the three before it would lead one to expect: small numbers, which pack well.)
    const k = j * count + i;
    const guess = i && j ? units[k - 1] + units[k - count] - units[k - count - 1] : i ? units[k - 1] : j ? units[k - count] : 0;
    const d = (units[k] - guess) & 0xffff;
    const z = ((d << 1) ^ (d & 0x8000 ? 0x1ffff : 0)) & 0xffff;
    packed[k] = z & 255;
    packed[n + k] = z >> 8;
  }
const steps = (list, unit) => list.reduce((out, v, i) => (out.push(Math.round(v / unit) - (i ? Math.round(list[i - 1] / unit) : 0)), out), []);
const head = {
  x0: X0, z0: Z0, step: s.STEP, count, base: BASE, unit: UNIT, cover: { count: COVER, step: 10, names: NAMES }, sea: s.SEA, lake: s.LAKE, moat: s.MOAT_LEVEL,
  roads: roads.map((r) => ({ name: r.way.name, kind: r.way.kind, width: r.way.width, city: !!r.way.city, round: !!r.way.round, today: !!r.way.today, x: steps([...r.x], 0.05), z: steps([...r.z], 0.05), y: steps([...r.y], 0.01), on: [...r.on].join('') })),
  rivers: s.RIVER_LINES.map((r) => ({ width: r.width, x: steps(r.line.map((p) => p.x), 0.1), z: steps(r.line.map((p) => p.z), 0.1), level: steps(r.level, 0.01) })),
  lakeRing: { x: steps(s.LAKE_RING.map((p) => p.x), 0.1), z: steps(s.LAKE_RING.map((p) => p.z), 0.1) },
};
const words = Buffer.from(JSON.stringify(head));
const size = Buffer.alloc(4);
size.writeUInt32LE(words.length);
const file = JSON.stringify({ about: 'Made by scripts/bake_valley.mjs from src/map/valley.ts. Do not edit.', gz: gzipSync(Buffer.concat([size, words, packed, cover]), { level: 9 }).toString('base64') });
if (!said.includes('--check')) fs.writeFileSync('public/land/valley.json', file);

let [low, high] = [Infinity, -Infinity];
for (const h of heights) (low = Math.min(low, h)), (high = Math.max(high, h));
console.log(`${count} x ${count} heights from ${low.toFixed(0)} to ${high.toFixed(0)} m, ${roads.length} roads; ${(file.length / 1024).toFixed(0)} KB; ${((Date.now() - began) / 1000).toFixed(1)} s`);
console.log(`where roads meet they are at most ${(apart * 100).toFixed(0)} cm apart; the ground is at most ${(worst.off * 100).toFixed(0)} cm off a road (${worst.name}, ${worst.x?.toFixed(0)}, ${worst.z?.toFixed(0)}) and ${(poked * 100).toFixed(0)} cm over a bridge`);
console.log(wrong.length ? `${wrong.length} wrong\n${wrong.slice(0, 40).join('\n')}` : 'nothing wrong');
process.exitCode = wrong.length ? 1 : 0;

const peek = said[said.indexOf('--peek') + 1];
if (said.includes('--peek')) {
  const N = 1800;
  const rgb = Buffer.alloc(N * N * 3);
  const M = 4500 / N;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const [x, z] = [X0 + i * M, Z0 + j * M];
      const h = at(x, z);
      const light = Math.max(0.25, Math.min(1.35, 0.95 + (at(x + 5, z) - h) * 0.16 + (at(x, z + 5) - h) * -0.02 - 0.0));
      const ci = Math.min(COVER - 1, Math.round((x - X0) / 10)) + Math.min(COVER - 1, Math.round((z - Z0) / 10)) * COVER;
      const c = NAMES.map((_, k) => cover[k * COVER * COVER + ci] / 255);
      let col = [122, 146, 82];
      for (const [k, to] of [[4, [150, 175, 120]], [3, [205, 180, 96]], [0, [52, 84, 44]], [1, [226, 204, 150]], [2, h > 100 ? [240, 243, 248] : [120, 112, 104]]]) col = col.map((v, q) => v + (to[q] - v) * c[k]);
      const river = s.riverAt(x, z);
      const d = Math.hypot(x, z + 1080);
      if (h < s.SEA || (river && h < river.level) || (s.offLake(x, z) < 0 && h < s.LAKE) || (d > 100 && d < 312 && h < s.MOAT_LEVEL)) col = [70, 128, 160];
      for (let q = 0; q < 3; q++) rgb[(j * N + i) * 3 + q] = Math.min(255, col[q] * light);
    }
  for (const r of roads)
    for (let i = 1; i < r.x.length; i++)
      for (let t = 0; t < 1; t += 0.25) {
        const [x, z] = [r.x[i - 1] + (r.x[i] - r.x[i - 1]) * t, r.z[i - 1] + (r.z[i] - r.z[i - 1]) * t];
        const w = Math.max(1, Math.round(r.way.width / M / 2));
        for (let a = -w; a < w; a++)
          for (let b = -w; b < w; b++) {
            const [px, pz] = [Math.round((x - X0) / M) + a, Math.round((z - Z0) / M) + b];
            if (px >= 0 && pz >= 0 && px < N && pz < N) rgb.set(r.on[i] === 1 ? [200, 60, 40] : r.way.kind === 'cut' ? [240, 220, 60] : [250, 238, 205], (pz * N + px) * 3);
          }
      }
  spawnSync('python3', ['-I', '-c', `import sys;from PIL import Image;Image.frombytes('RGB',(${N},${N}),sys.stdin.buffer.read()).save(sys.argv[1])`, peek], { input: rgb, maxBuffer: 1 << 26 });
}
