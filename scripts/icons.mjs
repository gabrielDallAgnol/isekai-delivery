#!/usr/bin/env node
/**
 * The game's picture for a phone's home screen: its own car in the valley's evening, photographed by scripts/runs/icon.js
 * and cut to the sizes that are asked for, into public/icons:
 *
 *   node scripts/icons.mjs                 # photograph her and cut
 *   node scripts/icons.mjs my-drawing.png  # cut a drawing instead: square, 1024 or more, with nothing that matters in the outer tenth
 *
 * It is a stand-in until the owner draws one. There are no letters on it. Python with Pillow does the cutting.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
let from = process.argv[2] && path.resolve(process.argv[2]);
if (!from) {
  const shot = spawnSync('node', ['scripts/play.mjs', '?valley&quality=high&hour=evening', 'size=1200x1200', 'run=scripts/runs/icon.js'], { cwd: root, encoding: 'utf8' });
  if (shot.status !== 0) throw new Error(`she could not be photographed: ${shot.stderr}`);
  from = path.join(root, 'scratch/shots/icon.jpg');
}
const into = path.join(root, 'public/icons');
fs.mkdirSync(into, { recursive: true });
/**
 * Android cuts the icon to any shape it likes and promises only the middle circle, four fifths across: so `maskable` keeps
 * the picture whole, with room round the car. For everybody else she is larger. An iPhone rounds the corners itself, and
 * paints black whatever is seen through; the rest get their corners rounded here.
 */
const cut = spawnSync('python3', ['-I', '-c', `
import sys, os
from PIL import Image, ImageDraw
whole = Image.open(sys.argv[1]).convert('RGB')
side = min(whole.size)
whole = whole.crop(((whole.width - side) // 2, (whole.height - side) // 2, (whole.width + side) // 2, (whole.height + side) // 2))
near = 0.84
x0, y0 = side * (1 - near) * 0.78, side * (1 - near) * 0.42
closer = whole.crop((round(x0), round(y0), round(x0 + side * near), round(y0 + side * near)))
def write(name, image, size, corners=0):
    small = image.resize((size, size), Image.LANCZOS)
    # (A picture of 256 colours is a third as large, and at these sizes nobody can tell.)
    small = small.quantize(256, dither=Image.Dither.FLOYDSTEINBERG) if size > 64 and not corners else small
    if corners:
        big = Image.new('L', (size * 4, size * 4), 0)
        ImageDraw.Draw(big).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius=size * 4 * corners, fill=255)
        small = small.quantize(255, dither=Image.Dither.FLOYDSTEINBERG).convert('RGBA')
        small.putalpha(big.resize((size, size), Image.LANCZOS))
    file = os.path.join(sys.argv[2], name + '.png')
    small.save(file, optimize=True)
    print(f'{name}.png  {size} x {size}  {os.path.getsize(file) // 1024} KB')
write('maskable-512', whole, 512)
write('maskable-192', whole, 192)
write('icon-512', closer, 512, 0.2)
write('icon-192', closer, 192, 0.2)
write('icon-48', closer, 48, 0.2)
write('apple-180', closer, 180)
`, from, into], { encoding: 'utf8' });
if (cut.status !== 0) throw new Error(cut.stderr);
console.log(cut.stdout.trim());
