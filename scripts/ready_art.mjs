#!/usr/bin/env node
/**
 * Make the owner's pictures ready for a player's phone (src/look/readyArt.ts says what and why), into public/art/ready:
 *
 *   node scripts/ready_art.mjs
 *
 * To be run, and its files committed, whenever a picture of the garage, the wall sheet, the thatch or the code that cuts them
 * up has changed: `npm run build` says so. It needs Chrome, which cuts them with the page's own code, and Python with Pillow,
 * which packs them.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { madeFrom, READY } from './ready_list.mjs';

const root = path.resolve(import.meta.dirname, '..');
const LARGE = { cwd: root, maxBuffer: 1 << 29 };
// (Into a file: a pipe would still be full when that program ends.)
const told = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'isekai-ready-')), 'made.json');
const into = fs.openSync(told, 'w');
const cut = spawnSync('node', ['scripts/play.mjs', '?flat&quality=low', 'run=scripts/runs/ready_art.js'], { cwd: root, stdio: ['ignore', into, 'pipe'] });
fs.closeSync(into);
const text = fs.readFileSync(told, 'utf8');
fs.rmSync(path.dirname(told), { recursive: true });
if (cut.status !== 0) throw new Error(`the sheets could not be cut up: ${cut.stderr}`);
const made = JSON.parse(text);

/**
 * Packed with a loss that nobody sees (41 decibels and more; on the drawn edges the paper round them is as clear as before),
 * or with none at all, where that is no larger: what was drawn in code has few colours.
 */
const FINE = 90;
const pack = (bytes) => {
  const packed = spawnSync('python3', ['-I', '-c', `
import io, sys
from PIL import Image
image = Image.open(io.BytesIO(sys.stdin.buffer.read()))
image = image.convert('RGBA' if 'A' in image.getbands() and image.getchannel('A').getextrema()[0] < 255 else 'RGB')
ways = []
for how in ({'quality': ${FINE}, 'alpha_quality': 100}, {'lossless': True}):
    out = io.BytesIO()
    image.save(out, 'WEBP', method=6, **how)
    ways.append(out.getvalue())
sys.stdout.buffer.write(ways[1] if len(ways[1]) < 1.1 * len(ways[0]) else ways[0])
`], { ...LARGE, input: bytes });
  if (packed.status !== 0) throw new Error(`a picture could not be packed (is there Python with Pillow?): ${packed.stderr}`);
  return packed.stdout;
};

const { sheets, ...house } = made;
fs.rmSync(READY, { recursive: true, force: true });
fs.mkdirSync(READY, { recursive: true });
let bytes = 0;
/** (What is in a file is part of its name, so a browser that has one has the right one.) */
const write = (name, picture) => {
  const packed = pack(picture);
  const file = `${name}.${createHash('sha256').update(packed).digest('hex').slice(0, 8)}.webp`;
  fs.writeFileSync(path.join(READY, file), packed);
  bytes += packed.length;
  console.log(`${file}  ${Math.round(packed.length / 1024)} KB`);
  return file;
};
const list = {
  about: 'Made by scripts/ready_art.mjs. Do not edit.',
  from: madeFrom(),
  room: write('room', fs.readFileSync(path.join(root, 'public/art/garage/room.jpg'))),
  wall_sheet: write('wall_sheet', Buffer.from(house.wall_sheet, 'base64')),
  straw: write('straw', Buffer.from(house.straw, 'base64')),
  sheets: Object.fromEntries(Object.entries(sheets).map(([name, { png, ...sheet }]) => [name, { file: png ? write(name, Buffer.from(png, 'base64')) : '', ...sheet }])),
};
fs.writeFileSync(path.join(READY, 'list.json'), `${JSON.stringify(list)}\n`);
console.log(`${(bytes / 1048576).toFixed(1)} MB in all`);
