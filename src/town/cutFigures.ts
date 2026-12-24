import { findPaper } from '../labs/house/pictures';

/**
 * Cut a drawn sheet of figures into its figures, by their own shapes and not by straight lines of white.
 *
 * A character sheet is rows of figures on white paper. A person holding a broom, a pole or an arm out reaches over
 * the white into the column of the figure beside him, so a sheet cannot be cut into equal columns, nor by looking
 * for columns of clear paper: seven of the first ten sheets drawn would have lost a broom's head or a pole's fork
 * that way. But no figure touches another. So each figure is taken as one joined shape of drawing: the largest
 * shapes are the figures, anything small and loose (a sandal's strap, a drop of sweat) goes with the figure it is
 * nearest, and a figure's picture has only its own shape in it, even where a neighbour's pole crosses its box.
 */
/** How near the paper's colour a closed-in patch has to be, each of red, green and blue, to be paper showing through. */
const HOLE = 9;
/** And how big, as a share of the sheet: the white of an eye or a tooth is smaller than this, and is the figure's. */
const HOLE_SIZE = 0.00005;

/**
 * Paper that the drawing closes in: the white between a pole and the arm that holds it, between a horse's legs,
 * inside the ropes of a porter's load. `findPaper` reaches only what joins the picture's edge, so these would stay
 * white on the card. They are told from pale cloth by being the paper's own colour almost exactly (the prompts ask
 * for cream cloth, never white), and from the whites of eyes by their size.
 */
function clearHoles(data: Uint8ClampedArray, paper: Uint8Array, colour: [number, number, number], w: number, h: number): void {
  const pale = (p: number) => Math.abs(data[p * 4] - colour[0]) <= HOLE && Math.abs(data[p * 4 + 1] - colour[1]) <= HOLE && Math.abs(data[p * 4 + 2] - colour[2]) <= HOLE;
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  const least = Math.max(12, w * h * HOLE_SIZE);
  for (let start = 0; start < w * h; start++) {
    if (paper[start] || seen[start] || !pale(start)) continue;
    let top = 0;
    let count = 0;
    stack[top++] = start;
    seen[start] = 1;
    // (The patch's pixels are kept in the low end of the stack as they are found, to be marked if it is big enough.)
    const found: number[] = [];
    while (top > 0) {
      const p = stack[--top];
      found.push(p);
      count++;
      const x = p % w;
      const around = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < w * (h - 1) ? p + w : -1];
      for (const q of around) {
        if (q < 0 || paper[q] || seen[q] || !pale(q)) continue;
        seen[q] = 1;
        stack[top++] = q;
      }
    }
    if (count >= least) for (const p of found) paper[p] = 1;
  }
}

export function cutFigures(source: CanvasImageSource, width: number, height: number, rows: number, columns: number): HTMLCanvasElement[] | null {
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
  const { paper, colour } = findPaper(image.data, w, h);
  clearHoles(image.data, paper, colour, w, h);

  // Every joined shape of drawing, by flooding from each drawn pixel not yet in one (corners count as joined).
  const shapeOf = new Int32Array(w * h);
  const boxes: Array<{ id: number; area: number; x0: number; y0: number; x1: number; y1: number }> = [];
  const stack = new Int32Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (paper[start] || shapeOf[start]) continue;
    const id = boxes.length + 1;
    const box = { id, area: 0, x0: w, y0: h, x1: 0, y1: 0 };
    let top = 0;
    stack[top++] = start;
    shapeOf[start] = id;
    while (top > 0) {
      const p = stack[--top];
      const x = p % w;
      const y = (p - x) / w;
      box.area++;
      if (x < box.x0) box.x0 = x;
      if (x > box.x1) box.x1 = x;
      if (y < box.y0) box.y0 = y;
      if (y > box.y1) box.y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const q = yy * w + xx;
          if (paper[q] || shapeOf[q]) continue;
          shapeOf[q] = id;
          stack[top++] = q;
        }
      }
    }
    boxes.push(box);
  }
  const wanted = rows * columns;
  if (boxes.length < wanted) return null;
  // The figures are the largest shapes. If the smallest of them is not much bigger than the largest of the rest, the
  // sheet is not what was asked for (two figures touch, or one is in pieces): say so, and let the caller fall back.
  const bySize = [...boxes].sort((a, b) => b.area - a.area);
  const figures = bySize.slice(0, wanted);
  const rest = bySize.slice(wanted);
  if (rest.length && rest[0].area > figures[wanted - 1].area * 0.5) return null;
  // Each loose bit goes with the figure whose box it is nearest, if it is near at all.
  const owner = new Int32Array(boxes.length + 1);
  for (const f of figures) owner[f.id] = f.id;
  for (const bit of rest) {
    let best = 0;
    let least = Math.max(w, h) * 0.04;
    for (const f of figures) {
      const dx = Math.max(f.x0 - bit.x1, bit.x0 - f.x1, 0);
      const dy = Math.max(f.y0 - bit.y1, bit.y0 - f.y1, 0);
      const far = Math.hypot(dx, dy);
      if (far < least) {
        least = far;
        best = f.id;
      }
    }
    owner[bit.id] = best;
    const f = figures.find((each) => each.id === best);
    if (f) {
      f.x0 = Math.min(f.x0, bit.x0);
      f.y0 = Math.min(f.y0, bit.y0);
      f.x1 = Math.max(f.x1, bit.x1);
      f.y1 = Math.max(f.y1, bit.y1);
    }
  }
  // Into rows by how far down the page each stands, and along each row from the left.
  const down = [...figures].sort((a, b) => a.y0 + a.y1 - (b.y0 + b.y1));
  const ordered: typeof figures = [];
  for (let r = 0; r < rows; r++) ordered.push(...down.slice(r * columns, (r + 1) * columns).sort((a, b) => a.x0 + a.x1 - (b.x0 + b.x1)));
  return ordered.map((f) => {
    const cw = f.x1 - f.x0 + 1;
    const ch = f.y1 - f.y0 + 1;
    const cell = document.createElement('canvas');
    cell.width = cw;
    cell.height = ch;
    const c = cell.getContext('2d')!;
    const out = c.createImageData(cw, ch);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const p = (f.y0 + y) * w + f.x0 + x;
        // (Only its own shape and its own loose bits: a neighbour's pole across its box is left out.)
        if (owner[shapeOf[p]] !== f.id) continue;
        const o = (y * cw + x) * 4;
        out.data[o] = image.data[p * 4];
        out.data[o + 1] = image.data[p * 4 + 1];
        out.data[o + 2] = image.data[p * 4 + 2];
        out.data[o + 3] = 255;
      }
    }
    c.putImageData(out, 0, 0);
    return cell;
  });
}
