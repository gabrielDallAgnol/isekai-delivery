#!/usr/bin/env node
/**
 * Build the page so it runs from any folder on any plain file host, a Claude artifact included.
 *
 *   npm run build:portable             # into dist-portable/
 *   npm run build:portable -- out/dir  # somewhere else
 *   npm run build:portable -- out/dir garage  # and it opens the garage when no lab is named
 *   npm run build:portable -- out/dir garage touge  # and the car wears the trial look (docs/car.md)
 *   npm run build:portable -- out/dir garage made   # or is the new one, made of panels
 *
 * Two things differ from `npm run build`: every address in the page is relative (so it need not sit at the top of a
 * site), and each model is written as text inside a JSON file (`<name>.glb.json`), because some hosts will not serve a
 * .glb file to a page. src/look/model.ts reads either.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { build } from 'vite';

const out = path.resolve(process.argv[2] ?? 'dist-portable');
process.env.VITE_MODELS_AS_JSON = '1';
if (process.argv[3]) process.env.VITE_LAB = process.argv[3];
if (process.argv[4]) process.env.VITE_CARLOOK = process.argv[4];
await build({ base: './', build: { outDir: out, emptyOutDir: true }, logLevel: 'warn' });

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
