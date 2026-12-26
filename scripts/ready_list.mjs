/**
 * The list of the pictures made ready beforehand (public/art/ready, by ready_art.mjs), or null if it is not the list of the
 * pictures and the code that lie here now: whoever changes a drawing or how it is cut up has to make them again.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
export const READY = path.join(root, 'public/art/ready');
/** The code that cuts, and what it is made to do. */
const CODE = ['src/garage/sheets.ts', 'src/garage/drawn.ts', 'src/labs/house/pictures.ts', 'scripts/ready_art.mjs', 'scripts/runs/ready_art.js'];
const HOUSE = ['public/art/house/walls.jpg', 'public/art/house/roof.jpg'];

/** One word for all that they are made from. */
export function madeFrom() {
  const hash = createHash('sha256');
  const garage = fs.readdirSync(path.join(root, 'public/art/garage')).sort().map((name) => `public/art/garage/${name}`);
  for (const file of [...CODE, ...HOUSE, ...garage]) {
    if (!fs.statSync(path.join(root, file)).isFile()) continue;
    const bytes = fs.readFileSync(path.join(root, file));
    // (A machine that ends its lines differently has the same code.)
    hash.update(file).update(file.startsWith('public') ? bytes : bytes.toString('utf8').replaceAll('\r\n', '\n'));
  }
  return hash.digest('hex').slice(0, 16);
}
export function readyList() {
  const file = path.join(READY, 'list.json');
  if (!fs.existsSync(file)) return null;
  const { from, ...list } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const files = [list.room, list.straw, list.wall_sheet, ...Object.values(list.sheets).map((sheet) => sheet.file)].filter(Boolean);
  return from === madeFrom() && files.every((name) => fs.existsSync(path.join(READY, name))) ? list : null;
}
