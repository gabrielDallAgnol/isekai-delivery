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

/** A kind of person, or of anything else that is drawn the same way: a watchman, a rider on his horse, a dog. */
export interface Member {
  /** Its name, which is also its sheet's: public/art/people/<name>.png. */
  name: string;
  /** How tall its first drawing stands in the world (standing, from the front), metres, with its hat and whatever it holds. */
  tall: number;
  work: Work;
  /** Its poses in the order they stand on its sheet, left to right, where they are not the townspeople's six. */
  poses?: readonly string[];
  /** The two drawings of its walk (or run, or gallop), shown turn about while its pose is the first of the two. */
  gait?: readonly [string, string];
  /**
   * How many views its sheet has of each pose, a row each. Two: from the front, then from behind. Three adds a row
   * from the side, looking to the RIGHT, for what is long and is seen passing: a horse, a cart, a dog.
   */
  views?: 2 | 3;
  /** One drawing's room in metres, where the townspeople's 1.4 by 2.1 will not hold it. */
  cell?: { wide: number; tall: number };
  /** The folder its sheet is kept in under public/art, if not `people`. */
  folder?: string;
  /** Its stand-in, drawn in code until the owner draws its sheet: in metres, up the page, from the middle of its ground. */
  standIn?: (g: CanvasRenderingContext2D, pose: number, view: number) => void;
}

/** What a kind's sheet holds, worked out once from the above. */
export interface Shape {
  poses: readonly string[];
  /** The pose that is a gait, and the two columns it is shown by. */
  gaitName: string;
  gait: readonly [number, number];
  views: 2 | 3;
  /** One drawing's room, metres, and how far above its foot the ground is. */
  wide: number;
  tall: number;
  ground: number;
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

export function shapeOf(member: Member): Shape {
  const poses = member.poses ?? POSES;
  const gait = member.gait ?? (['walk', 'step'] as const);
  const at = (name: string) => Math.max(0, poses.indexOf(name));
  return { poses, gaitName: gait[0], gait: [at(gait[0]), at(gait[1])], views: member.views ?? 2, wide: member.cell?.wide ?? CELL.wide, tall: member.cell?.tall ?? CELL.tall, ground: CELL.ground };
}

export interface Sheet {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  members: Member[];
  /** For each kind, where each of its drawings is in the picture: [left, bottom, width, height] as shares of it, a view at a time (from the front, from behind, from the side), each view's poses in their order. */
  cells: Float32Array[];
  /** For each kind, what its sheet holds and how much room a drawing has. */
  shapes: Shape[];
  /** Which kinds were drawn by the owner; the rest are stand-ins. */
  drawn: boolean[];
}

const KINDS = ['png', 'jpg', 'webp', 'jpeg'];

/** The owner's sheet for a kind, if it is in the folder. */
async function fetchSheet(base: string, folder: string, name: string, listed: string[] | null): Promise<ImageBitmap | null> {
  const places = listed ? listed.filter((file) => file.split('.')[0] === name).map((file) => `${base}art/${folder}/${file}${import.meta.env.DEV ? `?t=${Date.now()}` : ''}`) : KINDS.map((kind) => `${base}art/${folder}/${name}.${kind}`);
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

/** What is in a folder of sheets: the dev server says, and a build made for a plain host carries a list beside the
 * pictures (scripts/portable.mjs). With neither, each name is tried under each kind of picture. */
async function listOf(base: string, folder: string): Promise<string[] | null> {
  try {
    const res = await fetch(import.meta.env.DEV ? `/__art/${folder}` : `${base}art/${folder}/list.json`);
    if (res.ok && (res.headers.get('content-type') ?? '').includes('json')) return (await res.json()) as string[];
  } catch {
    // (No such address.)
  }
  return null;
}

/**
 * Load every kind's sheet that is in its folder, draw a stand-in for each that is not, and lay them all out in one
 * picture. `standIns` leaves the folders alone, for seeing the stand-ins while drawn sheets are there.
 */
export async function loadSheet(base: string, members: Member[] = CAST, light = false, standIns = false): Promise<Sheet> {
  const folders = [...new Set(members.map((member) => member.folder ?? 'people'))];
  const lists = new Map<string, string[] | null>();
  if (!standIns) await Promise.all(folders.map(async (folder) => lists.set(folder, await listOf(base, folder))));
  const found = await Promise.all(members.map((member) => (standIns ? null : fetchSheet(base, member.folder ?? 'people', member.name, lists.get(member.folder ?? 'people') ?? null))));
  // Pixels to a metre. Each kind is a block of its drawings, a row for each view; the blocks are laid along shelves
  // as wide as two kinds of townspeople side by side, or as the widest block.
  const scale = light ? 84 : 118;
  const shapes = members.map(shapeOf);
  const blocks = shapes.map((shape) => ({ cellWide: Math.round(shape.wide * scale), cellTall: Math.round(shape.tall * scale), wide: 0, tall: 0, left: 0, top: 0 }));
  blocks.forEach((block, m) => {
    block.wide = block.cellWide * shapes[m].poses.length;
    block.tall = block.cellTall * shapes[m].views;
  });
  const across = Math.max(Math.round(CELL.wide * scale) * COLUMNS * 2, ...blocks.map((block) => block.wide));
  let shelfTop = 0;
  let shelfTall = 0;
  let along = 0;
  for (const block of blocks) {
    if (along + block.wide > across) {
      shelfTop += shelfTall;
      shelfTall = 0;
      along = 0;
    }
    block.left = along;
    block.top = shelfTop;
    along += block.wide;
    shelfTall = Math.max(shelfTall, block.tall);
  }
  const canvas = document.createElement('canvas');
  canvas.width = across;
  canvas.height = shelfTop + shelfTall;
  const g = canvas.getContext('2d')!;
  const cells: Float32Array[] = [];
  const drawn: boolean[] = [];
  members.forEach((member, m) => {
    const shape = shapes[m];
    const { cellWide, cellTall, left, top } = blocks[m];
    const columns = shape.poses.length;
    const where = new Float32Array(columns * shape.views * 4);
    // A drawn sheet is cut by its figures' own shapes, because a broom or a pole reaches over the white into the
    // next figure's column; only a townsperson's sheet that will not come apart that way is cut by its columns.
    let figures = found[m] ? cutFigures(found[m]!, found[m]!.width, found[m]!.height, shape.views, columns) : null;
    if (found[m] && !figures && shape.views === 2 && columns === COLUMNS) figures = cutSheet(found[m]!, found[m]!.width, found[m]!.height);
    found[m]?.close();
    // A drawn sheet is brought to the size its standing figure should be, and smaller if any figure would not fit its cell.
    let fit = 1;
    if (figures) {
      fit = (member.tall * scale) / Math.max(1, figures[0].height);
      for (const figure of figures) fit = Math.min(fit, (cellWide - 4) / figure.width, (cellTall - shape.ground * scale - 4) / figure.height);
    }
    for (let i = 0; i < columns * shape.views; i++) {
      const x = left + (i % columns) * cellWide;
      const y = top + Math.floor(i / columns) * cellTall;
      where.set([x / canvas.width, 1 - (y + cellTall) / canvas.height, cellWide / canvas.width, cellTall / canvas.height], i * 4);
      g.save();
      g.beginPath();
      g.rect(x, y, cellWide, cellTall);
      g.clip();
      const ground = y + cellTall - shape.ground * scale;
      if (figures) {
        const figure = figures[i];
        g.imageSmoothingQuality = 'high';
        g.drawImage(figure, x + cellWide / 2 - (figure.width * fit) / 2, ground - figure.height * fit, figure.width * fit, figure.height * fit);
      } else {
        // (Metres, up the page, from the middle of the cell's ground.)
        g.translate(x + cellWide / 2, ground);
        g.scale(scale, -scale);
        if (member.standIn) member.standIn(g, i % columns, Math.floor(i / columns));
        else standIn(g, member.name, Math.min(i % columns, COLUMNS - 1), Math.floor(i / columns) === 1);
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
  return { texture, canvas, members, cells, shapes, drawn };
}
