#!/usr/bin/env node
/**
 * Build the page so it runs from any folder on any plain file host, a Claude artifact included.
 *
 *   npm run build:portable             # into dist-portable/
 *   npm run build:portable -- out/dir  # somewhere else
 *   npm run build:portable -- out/dir garage  # and it opens the garage when no lab is named
 *   npm run build:portable -- out/dir garage plain  # and the car is the older, generated one (docs/car.md)
 *
 * Two things differ from `npm run build`: every address in the page is relative (so it need not sit at the top of a
 * site), and each model is written as text inside a JSON file (`<name>.glb.json`), because some hosts will not serve a
 * .glb file to a page. src/look/model.ts reads either.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { build } from 'vite';

const out = path.resolve(process.argv[2] ?? 'dist-portable');
process.env.VITE_MODELS_AS_JSON = '1';
if (process.argv[3]) process.env.VITE_LAB = process.argv[3];
if (process.argv[4]) process.env.VITE_CARLOOK = process.argv[4];
/**
 * THE SWITCH for playing without the net (docs/keep.md): `on`, or `off`, which takes it away again from every browser that has
 * it, the next time it opens the game. For good: set it here, and put the page up. For one build: OFFLINE=off before the command.
 */
const OFFLINE = process.env.OFFLINE ?? 'on';
process.env.VITE_OFFLINE = OFFLINE;
const made = await build({ base: './', build: { outDir: out, emptyOutDir: true }, logLevel: 'warn' });

let models = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.glb')) {
      fs.writeFileSync(`${file}.json`, JSON.stringify({ glb: fs.readFileSync(file).toString('base64') }));
      fs.rmSync(file);
      models++;
    }
  }
};
walk(out);

// The people's sheets are big as they are drawn (about a megabyte each as PNG). For a phone they are written again
// as WebP, a seventh of the size, if this machine has Python with Pillow; and a list of what is in the folder goes
// beside them, so that the page asks for each sheet once and for nothing that is not there.
const people = path.join(out, 'art', 'people');
let shrunk = 0;
if (fs.existsSync(people)) {
  const shrink = spawnSync('python3', ['-I', '-c', `
import sys, os
from PIL import Image
d = sys.argv[1]
n = 0
for name in sorted(os.listdir(d)):
    if name.lower().endswith('.png'):
        Image.open(os.path.join(d, name)).convert('RGB').save(os.path.join(d, name[:-4] + '.webp'), 'WEBP', quality=90, method=6)
        os.remove(os.path.join(d, name))
        n += 1
print(n)
`, people], { encoding: 'utf8' });
  if (shrink.status === 0) shrunk = Number(shrink.stdout.trim()) || 0;
  fs.writeFileSync(path.join(people, 'list.json'), JSON.stringify(fs.readdirSync(people).filter((name) => /\.(png|jpe?g|webp)$/i.test(name))));
}

// ---- What the game needs to be played without the net: a list of its files, each with the sum over what is in it, named in the
// page. Only the game's own: the labs, the town of before and everybody in it are asked from the net, as ever.
const LEFT_OUT = [/\/src\/labs\/(?!garageLab)/, /\/src\/garage\/(road|faces)\.ts$/, /GLTFLoader/, /\/src\/town\/people/];
const chunks = new Map(made.output.filter((each) => each.type === 'chunk').map((each) => [each.fileName, each]));
const needed = new Set(made.output.filter((each) => each.type === 'asset' && /^assets\/.*\.js$/.test(each.fileName)).map((each) => each.fileName));
const take = (name) => {
  const chunk = chunks.get(name);
  if (!chunk || needed.has(name) || LEFT_OUT.some((one) => one.test(chunk.facadeModuleId ?? ''))) return;
  needed.add(name);
  [...chunk.imports, ...chunk.dynamicImports].forEach(take);
};
for (const [name, chunk] of chunks) if (chunk.isEntry) take(name);
for (const folder of ['art/ready', 'land']) for (const name of fs.readdirSync(path.join(out, folder))) if (/\.[0-9a-f]{8}\.\w+$/.test(name)) needed.add(`${folder}/${name}`);
const list = JSON.stringify(Object.fromEntries([...needed].sort().map((name) => [name, `sha256-${createHash('sha256').update(fs.readFileSync(path.join(out, name))).digest('base64')}`])));
const listed = `files.${createHash('sha256').update(list).digest('hex').slice(0, 12)}.json`;
fs.writeFileSync(path.join(out, listed), list);
const page = path.join(out, 'index.html');
const html = fs.readFileSync(page, 'utf8').replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta name="files" content="${listed}" />`);
// (By these three the workers that are out there know the game from a hotel's page, isGame and listIn in worker/on.js: without them they would go on opening the old one.)
if (!html.includes(`content="${listed}"`) || !html.includes('<title>Isekai Delivery</title>') || !/<\/html>\s*$/.test(html)) throw new Error('The page has no list of its files, another title or no end: see scripts/worker/on.js.');
fs.writeFileSync(page, html);
fs.copyFileSync(new URL(`worker/${OFFLINE === 'on' ? 'on' : 'off'}.js`, import.meta.url), path.join(out, 'sw.js'));
const offline = [...needed].reduce((sum, name) => sum + fs.statSync(path.join(out, name)).size, 0);
console.log(`To play without the net: ${needed.size} files, ${(offline / 1048576).toFixed(1)} MB, switched ${OFFLINE}`);

let files = 0;
let bytes = 0;
const count = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) count(file);
    else {
      files++;
      bytes += fs.statSync(file).size;
    }
  }
};
count(out);
console.log(`${path.relative('.', out) || out}: ${files} files, ${(bytes / 1048576).toFixed(1)} MB, ${models} models written as text${shrunk ? `, ${shrunk} sheets of people written as WebP` : ''}`);
