import { addLot, Pieces } from './housesShape';
import type { Lot } from './housesPlan';
import type { Steps } from '../steps';

/**
 * The houses as numbers: which of them go into which BLOCK, SQUARE and CELL (houses.ts says what those are for), and each
 * block's corners and triangles, as the graphics chip takes them. Nothing here is a mesh, so that a helper beside the page can do
 * it (helper.ts).
 */
export const BLOCK = 500;
export const SQUARE = BLOCK / 2;
/** Cells along a block's side: a power of two. */
const CELLS = 8;
const CELL = BLOCK / CELLS;
/** A cell's place in the order: the four of each four, and the four fours of each sixteen, stay together. The two highest bits say which square it is in. */
const placeOf = (cx: number, cz: number) => {
  let place = 0;
  for (let bit = 0; 1 << bit < CELLS; bit++) place |= (((cx >> bit) & 1) << (2 * bit)) | (((cz >> bit) & 1) << (2 * bit + 1));
  return place;
};
/** The corners of the net that is laid over a block to know how high its roofs are, metres apart. */
const NET = CELL * 2;

export interface HouseBlock {
  /** Its corners, and its triangles: first those seen from any distance, then those of each square. */
  position: Float32Array;
  normal: Int8Array;
  uv: Uint16Array;
  color: Uint8Array;
  index: Uint16Array;
  /** How many corners of triangles are drawn from any distance; those of each square come after them. */
  far: number;
  squares: Array<{ x: number; z: number; from: number; count: number }>;
  /** What is drawn from any distance, cell by cell, in the order it lies in the list, and each one's small pieces further on in it: a cell's middle, and half its size. */
  cells: Array<{ from: number; count: number; nearFrom: number; nearCount: number; middle: [number, number, number]; half: [number, number, number] }>;
  /** The highest roof round each corner of a net laid over the block: x, y, z, x, y, z, ... */
  tops: number[];
  /** The room it takes up: its lowest and its highest corner, and the ball round it. */
  low: [number, number, number];
  high: [number, number, number];
  round: number;
}

/** The room some corners take up: read as they are kept, in half as many digits. */
function roomOf(position: Float32Array, from: number, to: number): { low: [number, number, number]; high: [number, number, number] } {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (let i = from * 3; i < to * 3; i += 3)
    for (let k = 0; k < 3; k++) {
      const v = position[i + k];
      if (v < low[k]) low[k] = v;
      if (v > high[k]) high[k] = v;
    }
  return { low, high };
}

/** Every block, one after the other as they are done: whoever wants them takes each from `out`. */
export function* houseBlocks(lots: Lot[], out: (block: HouseBlock) => void): Steps<void> {
  const inBlocks = new Map<string, { x0: number; z0: number; cells: Lot[][] }>();
  let k = 0;
  for (const lot of lots) {
    const [x, z] = [(lot.x[0] + lot.x[2]) / 2, (lot.z[0] + lot.z[2]) / 2];
    const [x0, z0] = [Math.floor(x / BLOCK) * BLOCK, Math.floor(z / BLOCK) * BLOCK];
    const key = `${x0},${z0}`;
    const block = inBlocks.get(key) ?? inBlocks.set(key, { x0, z0, cells: Array.from({ length: CELLS * CELLS }, () => []) }).get(key)!;
    block.cells[placeOf(Math.floor((x - x0) / CELL), Math.floor((z - z0) / CELL))].push(lot);
    if (k++ % 16 === 15) yield;
  }
  const pieces = new Pieces();
  for (const { x0, z0, cells: lotsOf } of inBlocks.values()) {
    pieces.clear();
    const squares: HouseBlock['squares'] = [];
    const cells: HouseBlock['cells'] = [];
    const tops = new Map<number, number[]>();
    const IN = lotsOf.length / 4;
    for (let k = 0; k < 4; k++) {
      const first = pieces.near.length;
      for (const those of lotsOf.slice(k * IN, (k + 1) * IN)) {
        const [from, nearFrom, corners] = [pieces.far.length, pieces.near.length, pieces.corners];
        for (const lot of those) {
          if (!pieces.full) addLot(pieces, lot);
          yield;
        }
        if (pieces.corners === corners) continue;
        const { low, high } = roomOf(pieces.position, corners, pieces.corners);
        const middle: [number, number, number] = [0, 1, 2].map((q) => (low[q] + high[q]) * 0.5) as [number, number, number];
        cells.push({ from, count: pieces.far.length - from, nearFrom, nearCount: pieces.near.length - nearFrom, middle, half: [0, 1, 2].map((q) => (high[q] - low[q]) * 0.5) as [number, number, number] });
        const [x, , z] = middle;
        for (const cx of [Math.floor((x - x0) / NET), Math.ceil((x - x0) / NET)])
          for (const cz of [Math.floor((z - z0) / NET), Math.ceil((z - z0) / NET)]) tops.set(cx * 8 + cz, [x0 + cx * NET, Math.max(high[1], tops.get(cx * 8 + cz)?.[1] ?? -Infinity), z0 + cz * NET]);
      }
      const count = pieces.near.length - first;
      if (count) squares.push({ x: x0 + ((k & 1) + 0.5) * SQUARE, z: z0 + ((k >> 1) + 0.5) * SQUARE, from: first, count });
    }
    const far = pieces.far.length;
    for (const square of squares) square.from += far;
    for (const cell of cells) cell.nearFrom += far;
    const n = pieces.corners;
    const position = pieces.position.slice(0, n * 3);
    const lists = { position, normal: pieces.normal.slice(0, n * 4), uv: pieces.uv.slice(0, n * 2), color: pieces.color.slice(0, n * 4) };
    yield;
    const index = new Uint16Array(far + pieces.near.length);
    index.set(pieces.far);
    index.set(pieces.near, far);
    yield;
    const { low, high } = roomOf(position, 0, n);
    yield;
    const middle = [0, 1, 2].map((q) => (low[q] + high[q]) * 0.5);
    let round = 0;
    for (let i = 0; i < n * 3; i += 3) round = Math.max(round, (position[i] - middle[0]) ** 2 + (position[i + 1] - middle[1]) ** 2 + (position[i + 2] - middle[2]) ** 2);
    out({ ...lists, index, far, squares, cells, tops: [...tops.values()].flat(), low, high, round: Math.sqrt(round) });
    yield;
  }
}
