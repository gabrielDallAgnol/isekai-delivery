#!/usr/bin/env node
/**
 * Build the page so it runs from any folder on any plain file host, a Claude artifact included.
 *
 *   npm run build:portable             # into dist-portable/
 *   npm run build:portable -- out/dir  # somewhere else
 *   npm run build:portable -- out/dir garage  # and it opens the garage when no lab is named
 *
 * Two things differ from `npm run build`: every address in the page is relative (so it need not sit at the top of a
 * site), and each model is written as text inside a JSON file (`<name>.glb.json`), because some hosts will not serve a
 * .glb file to a page. src/look/model.ts reads either.
 */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

const out = path.resolve(process.argv[2] ?? 'dist-portable');
process.env.VITE_MODELS_AS_JSON = '1';
if (process.argv[3]) process.env.VITE_LAB = process.argv[3];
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
console.log(`${path.relative('.', out) || out}: ${files} files, ${(bytes / 1048576).toFixed(1)} MB, ${models} models written as text`);
