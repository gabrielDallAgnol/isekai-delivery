import * as THREE from 'three';
import { findPaper } from '../labs/house/pictures';
import { cutFigures } from './cutFigures';
import { standIn } from './peopleStandIns';

/**
 * The people's pictures. A person in this game is a drawn figure on a card that turns to face the eye, so each kind
 * of person is one small sheet of drawings: six poses seen from the front, and the same six from behind.
 *
 * The owner draws the sheets (docs/people.md has a prompt for each) and puts them in public/art/people as
 * <name>.png. A kind with no sheet there is drawn in code instead (peopleStandIns.ts): a stand-in, to be replaced.
 * Whichever they are, every kind's twelve figures are laid out in one picture, so that all the people in the town
 * are one thing to draw.
 */

/** The poses, in the order they stand on a sheet, left to right. A walk is two of them, shown turn about. */
export const POSES = ['stand', 'walk', 'step', 'work', 'leap', 'fist'] as const;
/** What a figure can be asked to do: 'walk' shows the two walking drawings turn about. */
export type Pose = 'stand' | 'walk' | 'work' | 'leap' | 'fist';
export const POSE_AT: Record<Pose, number> = { stand: 0, walk: 1, work: 3, leap: 4, fist: 5 };

/** What a kind of person's own work is: its fourth drawing. The town gives each only what its sheet can show. */
export type Work = 'talk' | 'bow' | 'sweep' | 'sit' | 'rest' | 'wave';

/** A kind of person. */
export interface Member {
  /** Its name, which is also its sheet's: public/art/people/<name>.png. */
  name: string;
  /** How tall it stands in the world, metres, hat and all. */
  tall: number;
  work: Work;
}

/** The townspeople. Whoever adds others (the watch) gives `loadSheet` a list with theirs after these. */
export const CAST: Member[] = [
  { name: 'farmer', tall: 1.74, work: 'talk' },
  { name: 'townswoman', tall: 1.56, work: 'talk' },
  { name: 'porter', tall: 1.62, work: 'rest' },
  { name: 'merchant', tall: 1.64, work: 'bow' },
  { name: 'sweeper', tall: 1.5, work: 'sweep' },
  { name: 'child', tall: 1.12, work: 'wave' },
  { name: 'traveller', tall: 1.76, work: 'sit' },
  { name: 'elder', tall: 1.5, work: 'sit' },
];

/** One cell of a sheet, in metres: wide enough for arms flung out, tall enough for a raised fist. The ground is a little above its foot. */
export const CELL = { wide: 1.4, tall: 2.1, ground: 0.06 };
const COLUMNS = POSES.length;

export interface Sheet {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  members: Member[];
  /** For each kind, where each of its twelve drawings is in the picture: [left, bottom, width, height] as shares of it, the six from the front and then the six from behind. */
  cells: Float32Array[];
  /** Which kinds were drawn by the owner; the rest are stand-ins. */
  drawn: boolean[];
}

const KINDS = ['png', 'jpg', 'webp', 'jpeg'];

/** The owner's sheet for a kind, if it is in the folder. */
async function fetchSheet(base: string, name: string, listed: string[] | null): Promise<ImageBitmap | null> {
  const places = listed ? listed.filter((file) => file.split('.')[0] === name).map((file) => `${base}art/people/${file}${import.meta.env.DEV ? `?t=${Date.now()}` : ''}`) : KINDS.map((kind) => `${base}art/people/${name}.${kind}`);
  for (const url of places) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const blob = await res.blob();
      // (Judged by what comes back: a missing file can come back as the page itself.)
      if (!(res.headers.get('content-type') ?? blob.type).startsWith('image/')) continue;
      return await createImageBitmap(blob);
    } catch {
      // (Not there, or not a picture: the next place.)
    }
  }
  return null;
}

/** The runs of a line of counts that have something in them, a gap of less than `join` being part of a run. */
function runsOf(counts: Float32Array, least: number, join: number): Array<[number, number]> {
  const runs: Array<[number, number]> = [];
  for (let i = 0; i < counts.length; i++) {
    if (counts[i] <= least) continue;
    const last = runs[runs.length - 1];
    if (last && i - last[1] <= join) last[1] = i;
    else runs.push([i, i]);
  }
  return runs;
}

/**
 * Cut a drawn sheet into its twelve figures, each with its paper cleared and trimmed to what is drawn: the six of
 * the upper row, then the six of the lower. The rows and the figures are found by the white between them; if six
 * are not found in a row, the row is cut into six equal parts, which is what the prompt asks the drawing to be.
 */
export function cutSheet(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement[] {
  const scale = Math.min(1, 2048 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  const whole = document.createElement('canvas');
  whole.width = w;
  whole.height = h;
  const g = whole.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, w, h);
  g.drawImage(source, 0, 0, w, h);
  const image = g.getImageData(0, 0, w, h);
  const { paper } = findPaper(image.data, w, h);
  for (let p = 0; p < w * h; p++) if (paper[p]) image.data[p * 4 + 3] = 0;
  g.putImageData(image, 0, 0);

  const drawnIn = (x0: number, x1: number, y0: number, y1: number, across: boolean) => {
    const counts = new Float32Array(across ? x1 - x0 : y1 - y0);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!paper[y * w + x]) counts[across ? x - x0 : y - y0]++;
    return counts;
  };
  // The two rows: the two tallest runs of rows with something drawn in them, or the two halves.
  let rows = runsOf(drawnIn(0, w, 0, h, false), w * 0.004, h * 0.02).sort((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, 2).sort((a, b) => a[0] - b[0]);
  if (rows.length < 2 || rows[0][1] - rows[0][0] < h * 0.15 || rows[1][1] - rows[1][0] < h * 0.15) rows = [[0, Math.floor(h / 2) - 1], [Math.floor(h / 2), h - 1]];
  const out: HTMLCanvasElement[] = [];
  for (const [y0, y1] of rows) {
    let columns = runsOf(drawnIn(0, w, y0, y1 + 1, true), 0, w * 0.012).filter(([a, b]) => b - a > w * 0.02);
    if (columns.length !== COLUMNS) columns = Array.from({ length: COLUMNS }, (_, i) => [Math.round((i * w) / COLUMNS), Math.round(((i + 1) * w) / COLUMNS) - 1] as [number, number]);
    for (const [x0, x1] of columns) {
      // Trimmed to what is drawn in it.
      const up = runsOf(drawnIn(x0, x1 + 1, y0, y1 + 1, false), 0, h);
      const along = runsOf(drawnIn(x0, x1 + 1, y0, y1 + 1, true), 0, w);
      const box = up.length && along.length ? { x: x0 + along[0][0], y: y0 + up[0][0], w: along[0][1] - along[0][0] + 1, h: up[0][1] - up[0][0] + 1 } : { x: x0, y: y0, w: 1, h: 1 };
      const cell = document.createElement('canvas');
      cell.width = box.w;
      cell.height = box.h;
      cell.getContext('2d')!.drawImage(whole, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
      out.push(cell);
    }
  }
  return out;
}

/**
 * Load every kind's sheet that is in the folder, draw a stand-in for each that is not, and lay them all out in one
 * picture. `standIns` leaves the folder alone, for seeing the stand-ins while drawn sheets are there.
 */
export async function loadSheet(base: string, members: Member[] = CAST, light = false, standIns = false): Promise<Sheet> {
  // What is in the folder: the dev server says, and a build made for a plain host carries a list beside the
  // pictures (scripts/portable.mjs). With neither, each name is tried under each kind of picture.
  let listed: string[] | null = null;
  try {
    const res = await fetch(import.meta.env.DEV ? '/__art/people' : `${base}art/people/list.json`);
    if (res.ok && (res.headers.get('content-type') ?? '').includes('json')) listed = (await res.json()) as string[];
  } catch {
    // (No such address: each name is tried instead.)
  }
  const found = await Promise.all(members.map((member) => (standIns ? null : fetchSheet(base, member.name, listed))));
  // Pixels to a metre. Two kinds stand side by side in the picture, four pairs one above the other.
  const scale = light ? 84 : 118;
  const cellWide = Math.round(CELL.wide * scale);
  const cellTall = Math.round(CELL.tall * scale);
  const perRow = 2;
  const canvas = document.createElement('canvas');
  canvas.width = cellWide * COLUMNS * perRow;
  canvas.height = cellTall * 2 * Math.ceil(members.length / perRow);
  const g = canvas.getContext('2d')!;
  const cells: Float32Array[] = [];
  const drawn: boolean[] = [];
  members.forEach((member, m) => {
    const left = (m % perRow) * cellWide * COLUMNS;
    const top = Math.floor(m / perRow) * cellTall * 2;
    const where = new Float32Array(COLUMNS * 2 * 4);
    // A drawn sheet is cut by its figures' own shapes, because a broom or a pole reaches over the white into the
    // next figure's column; only a sheet that will not come apart into twelve that way is cut by its columns.
    const figures = found[m] ? (cutFigures(found[m]!, found[m]!.width, found[m]!.height, 2, COLUMNS) ?? cutSheet(found[m]!, found[m]!.width, found[m]!.height)) : null;
    found[m]?.close();
    // A drawn sheet is brought to the size its standing figure should be, and smaller if any figure would not fit its cell.
    let fit = 1;
    if (figures) {
      fit = (member.tall * scale) / Math.max(1, figures[0].height);
      for (const figure of figures) fit = Math.min(fit, (cellWide - 4) / figure.width, (cellTall - CELL.ground * scale - 4) / figure.height);
    }
    for (let i = 0; i < COLUMNS * 2; i++) {
      const x = left + (i % COLUMNS) * cellWide;
      const y = top + Math.floor(i / COLUMNS) * cellTall;
      where.set([x / canvas.width, 1 - (y + cellTall) / canvas.height, cellWide / canvas.width, cellTall / canvas.height], i * 4);
      g.save();
      g.beginPath();
      g.rect(x, y, cellWide, cellTall);
      g.clip();
      const ground = y + cellTall - CELL.ground * scale;
      if (figures) {
        const figure = figures[i];
        g.imageSmoothingQuality = 'high';
        g.drawImage(figure, x + cellWide / 2 - (figure.width * fit) / 2, ground - figure.height * fit, figure.width * fit, figure.height * fit);
      } else {
        // (Metres, up the page, from the middle of the cell's ground.)
        g.translate(x + cellWide / 2, ground);
        g.scale(scale, -scale);
        standIn(g, member.name, i % COLUMNS, i >= COLUMNS);
      }
      g.restore();
    }
    cells.push(where);
    drawn.push(Boolean(figures));
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return { texture, canvas, members, cells, drawn };
}
