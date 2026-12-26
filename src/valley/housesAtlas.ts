import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { baysOf, type Bay, type BayKind, type WallKit } from '../town/bays';
import { paintedPixels } from '../look/pixels';
import { helped } from './helper';
import type { Cover, Face } from './housesPlan';
import type { Pace } from './pace';
import { atOnce, inPieces, type Steps } from '../steps';
import { valleyKit } from './wallKit';

/**
 * THE ONE PICTURE that every house of the valley wears, put together when the game starts. A whole piece of the city
 * is then one shape with one material: one thing to draw.
 *
 * It is a STAND-IN for painted sheets the owner may give later. The doors, the paper screens, the plaster and the posts
 * in it are his own wall sheet (public/art/house/walls.jpg, taken apart by town/bays.ts), the straw is his thatch
 * (roof.jpg), and the rest is drawn here to go with them.
 *
 * WHAT GOES WHERE. It is 1024 wide and 1280 high (twice that on a desktop) and made of rows, from the top down, each as
 * wide as the picture. The picture's width is 24 metres of street: twelve BAYS of two metres, with the middle of a post on
 * every line between two bays, so that any three, four or five bays side by side are a house front with a post at each end.
 *
 *   shop         3.0 m   open shop fronts, a curtain over each, fine lattices
 *   plain        3.0 m   the owner's own wall: plaster, plank doors, paper screens, slats
 *   store        3.6 m   white plaster, a dark foot with a white net on it, iron doors (bay 2 and every 4th from there)
 *   nagaya       3.0 m   bays 0 to 5: a long house of the samurai, black boards below and white above;
 *                        bays 6 and 7: a samurai's gate; bays 8 to 11: a temple's gate, red
 *   lattice      2.2 m   an upper floor: thick plaster with slots, and fine lattices
 *   paper        2.2 m   an upper floor of an inn: paper screens behind a rail
 *   boards       2.8 m   bays 0 to 8: weathered boards: the cove, back walls, fences, and the gable ends of whoever works in wood;
 *                        bays 9 to 11: half a gable of beams and plaster, from the eave (its left) to the ridge (its
 *                        right), drawn under the slope from the lower left corner to the upper right one: a gable is
 *                        this and the same looked at in a mirror
 *   plasterWall  2.0 m   the long wall of a samurai street
 *   templeWall   2.2 m   the long wall of a temple, ochre with pale lines
 *   tile, shingle, thatch   roofs, from the lower edge (the row's foot) to the ridge (its top), whatever the slope's length
 *   trim         metres 0 to 4 a dark beam, 4 to 8 rafters as seen from under an eave (the wall at the foot), 8 to 16 the round ends of tiles, 16 to 20 the cut edge of straw, 20 to 24 cloth
 *
 * Roofs, straw and cloth are drawn pale and nearly without colour: each house gives them its own (houses.ts).
 * A second, smaller picture, laid the same way, says where there is a lamp behind the paper in the evening.
 */
export const ACROSS = 24;
const WIDE = 1024;
const HIGH = 1280;
const PX = WIDE / ACROSS;
type RowName = 'shop' | 'plain' | 'store' | 'nagaya' | 'lattice' | 'paper' | 'boards' | 'plasterWall' | 'templeWall' | Cover | 'trim';
const HEIGHTS: Array<[RowName, number]> = [['shop', 128], ['plain', 128], ['store', 144], ['nagaya', 128], ['lattice', 96], ['paper', 96], ['boards', 112], ['plasterWall', 72], ['templeWall', 72], ['tile', 88], ['shingle', 72], ['thatch', 72], ['trim', 40]];
/** Clear pixels between two rows, filled with the rows' own edges, so that seen from far off no row is tinged by the next. */
const GAP = 2;
/** Each row's top and height in the picture. */
const ROWS = {} as Record<RowName, { y: number; h: number }>;
let down = GAP / 2;
for (const [name, h] of HEIGHTS) {
  ROWS[name] = { y: down, h };
  down += h + GAP;
}

/** Where a drawing is, 0 to 1 across the picture and up it: `low` its foot, `high` its top. */
export interface Place {
  u0: number;
  u1: number;
  low: number;
  high: number;
}
const placed = (row: RowName, from: number, to: number): Place => ({ u0: from / ACROSS, u1: to / ACROSS, low: 1 - (ROWS[row].y + ROWS[row].h - 0.5) / HIGH, high: 1 - (ROWS[row].y + 0.5) / HIGH });

/** The row each face is in, its first bay there and how many it has. */
const FACES: Record<Face, [RowName, number, number]> = {
  shop: ['shop', 0, 12], plain: ['plain', 0, 12], store: ['store', 0, 12], nagaya: ['nagaya', 0, 6], gate: ['nagaya', 6, 2], templeGate: ['nagaya', 8, 4],
  lattice: ['lattice', 0, 12], paper: ['paper', 0, 12], boards: ['boards', 0, 9], plasterWall: ['plasterWall', 0, 12], templeWall: ['templeWall', 0, 12],
};
/** So many metres of a face, begun at the bay this throw (0 to 1) falls on. */
export function facePlace(face: Face, wide: number, throwOf: number): Place {
  const [row, first, count] = FACES[face];
  const bays = Math.max(1, Math.min(count, Math.round(wide / 2)));
  const from = first + Math.min(count - bays, Math.floor(throwOf * (count - bays + 1)));
  return placed(row, from * 2, (from + bays) * 2);
}
/** The bays of the shop fronts and of the owner's wall, one letter each: `o` an open shop, `l` slats, `s` paper screens, `d` doors, `w` plaster. */
const SHOPS = 'ollosdollosd';
const PLAIN = 'dswldwsldswl';
/** On an upper floor every third bay is slats and the rest slots; at an inn all are screens but every fifth. */
const slats = (i: number) => i % 3 === 1;
const blind = (i: number) => i % 5 === 3;
/** What is drawn on each two metres of a wall that wears `facePlace` of the same three things, from its left: for real timber and real goods to be stood by. */
export function baysOn(face: Face, wide: number, throwOf: number): string {
  const { u0, u1 } = facePlace(face, wide, throwOf);
  let bays = '';
  for (let i = Math.round((u0 * ACROSS) / 2); i < Math.round((u1 * ACROSS) / 2); i++) bays += face === 'shop' ? SHOPS[i] : face === 'plain' ? PLAIN[i] : face === 'lattice' ? (slats(i) ? 'l' : 'w') : face === 'paper' ? (blind(i) ? 'w' : 's') : 'w';
  return bays;
}
export function roofPlace(cover: Cover, wide: number, throwOf: number): Place {
  const long = Math.min(ACROSS, wide);
  const from = Math.floor(((ACROSS - long) * throwOf) / 0.375) * 0.375;
  return placed(cover, from, from + long);
}
export const TRIM = { beam: placed('trim', 0.1, 3.9), rafters: placed('trim', 4, 8), tile: placed('trim', 8, 16), thatch: placed('trim', 16.1, 19.9), cloth: placed('trim', 20.05, 23.95) } as const;
/** The ends of roofs: half a gable of plaster, a whole one of boards with a window in it, and boards with nothing in them. */
export const GABLE = { plaster: placed('boards', 18.02, 23.98), boards: placed('boards', 4, 10), bare: placed('boards', 0.2, 1.8) } as const;
/** The ridge of each kind of roof, as it is drawn along the top of its row. */
export const RIDGE: Record<Cover, Place> = Object.fromEntries((['tile', 'shingle', 'thatch'] as const).map((cover) => {
  const all = placed(cover, 0, ACROSS);
  return [cover, { ...all, low: all.high - (all.high - all.low) * { tile: 0.085, shingle: 0.07, thatch: 0.13 }[cover] }];
})) as Record<Cover, Place>;
/** Bare plaster, for a store's gable. */
export const BLANK: Place = (() => {
  const all = placed('store', 0.3, 1.7);
  return { ...all, low: all.high - 0.022, high: all.high - 0.012 };
})();

type G = CanvasRenderingContext2D;
const INK = 'rgb(32,26,25)';
/** Where a lamp stands behind the paper in the evening: a piece of the picture, and how strongly it is lit. */
interface Lit {
  x: number;
  y: number;
  w: number;
  h: number;
  strong: number;
}

function dice(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export interface Atlas {
  map: THREE.Texture;
  lamps: THREE.Texture;
  /** What both take on the graphics chip, bytes. */
  bytes: number;
}

/** Both pictures as a helper beside the page sends them (helper.ts): their pixels, and of the lamps only how bright each is. */
export interface AtlasSent {
  map: Uint8ClampedArray;
  lamps: Uint8Array;
}
export async function makeAtlas(base: string, light: boolean, pace: Pace): Promise<Atlas> {
  const scale = light ? 1 : 2;
  const sent = await helped('atlas', pace);
  if (sent) return asAtlas(paintedPixels(sent.map, WIDE * scale, HIGH * scale), paintedPixels(sent.lamps, WIDE / 2, HIGH / 2), light);
  const { walls, straw } = await valleyKit(base, light, pace);
  const { canvas, lamps } = await inPieces(atlasDrawn(walls, straw, light), pace);
  const glow = new THREE.CanvasTexture(lamps);
  glow.format = THREE.RedFormat;
  return asAtlas(pictureTexture(canvas), glow, light);
}
function asAtlas(map: THREE.Texture, lamps: THREE.Texture, light: boolean): Atlas {
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = light ? 4 : 8;
  map.wrapS = lamps.wrapS = THREE.RepeatWrapping;
  return { map, lamps, bytes: Math.round((map.width * map.height * 4 + lamps.width * lamps.height) * 1.334) };
}

export function* atlasDrawn(kit: WallKit, straw: HTMLCanvasElement, light: boolean): Steps<{ canvas: HTMLCanvasElement; lamps: HTMLCanvasElement }> {
  yield;
  const scale = light ? 1 : 2;
  const canvas = document.createElement('canvas');
  canvas.width = WIDE * scale;
  canvas.height = HIGH * scale;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.scale(scale, scale);
  g.imageSmoothingQuality = 'high';
  yield* painted(g, filled(g, '#4a3d34', WIDE, HIGH));
  const lit = yield* painted(g, draw(g, kit, straw));
  const lamps = yield* lampsOf(canvas, lit, scale);
  yield* painted(g, shade(g));
  yield* painted(g, edges(g, canvas, scale));
  return { canvas, lamps };
}

/**
 * What is drawn on a canvas is only noted down at first, and done when somebody looks at it: then all of it at once. So
 * after each piece of a drawing one dot is looked at, which costs nothing itself.
 */
function* painted<T>(g: G, drawing: Steps<T>): Steps<T> {
  for (;;) {
    const { done, value } = drawing.next();
    g.getImageData(0, 0, 1, 1);
    if (done) return value;
    yield;
  }
}

/** A whole canvas in one colour. (The computer finds the room for a canvas when it is first drawn on, which for one this large takes longer than the drawing.) */
function* filled(g: G, colour: string, wide: number, high: number): Steps<void> {
  yield;
  const band = high / 8;
  for (let y = 0; y < high; y += band) {
    g.fillStyle = colour;
    g.fillRect(0, y, wide, band);
    yield;
  }
}

/** The eaves' shade along the top of every wall. */
function* shade(g: G): Steps<void> {
  for (const [name, deep] of [['shop', 0.4], ['plain', 0.4], ['store', 0.2], ['nagaya', 0.32], ['lattice', 0.42], ['paper', 0.42], ['boards', 0.3], ['plasterWall', 0.26], ['templeWall', 0.26]] as Array<[RowName, number]>) {
    const { y, h } = ROWS[name];
    const dark = g.createLinearGradient(0, y, 0, y + h * deep);
    dark.addColorStop(0, 'rgba(34,28,50,0.62)');
    dark.addColorStop(0.45, 'rgba(34,28,50,0.3)');
    dark.addColorStop(1, 'rgba(34,28,50,0)');
    g.fillStyle = dark;
    // (A gable's shade is drawn in it.)
    g.fillRect(0, y, name === 'boards' ? 18 * PX : WIDE, h * deep);
    yield;
  }
}

/** The rows' own edges, once more past each edge. (By way of a strip of a few lines: a canvas drawn onto itself is copied whole each time.) */
function* edges(g: G, canvas: HTMLCanvasElement, scale: number): Steps<void> {
  const LINES = 5;
  const strip = document.createElement('canvas');
  strip.width = canvas.width;
  strip.height = LINES;
  const s = strip.getContext('2d', { willReadFrequently: true })!;
  const again = (from: number, to: number) => {
    const top = Math.floor(from) - 2;
    s.putImageData(g.getImageData(0, top, canvas.width, LINES), 0, 0);
    g.drawImage(strip, 0, from - top, canvas.width, 1, 0, to, WIDE, GAP / 2);
  };
  for (const { y, h } of Object.values(ROWS)) {
    again((y + 0.5) * scale, y - GAP / 2);
    again((y + h - 0.5) * scale - 1, y + h);
    yield;
  }
}

/** White where a lamp shines through: the pale parts of what is lit, brightest low down, since a lamp stands on the floor. */
function* lampsOf(canvas: HTMLCanvasElement, lit: Lit[], scale: number): Steps<HTMLCanvasElement> {
  const from = canvas.getContext('2d', { willReadFrequently: true })!;
  const full = document.createElement('canvas');
  full.width = canvas.width;
  full.height = canvas.height;
  const g = full.getContext('2d', { willReadFrequently: true })!;
  yield* painted(g, filled(g, '#000', full.width, full.height));
  for (const { x, y, w, h, strong } of lit) {
    const [px, py, pw, ph] = [x, y, w, h].map((v) => Math.round(v * scale));
    const image = from.getImageData(px, py, pw, ph);
    const d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      const up = 1 - Math.floor(i / 4 / pw) / ph;
      const luma = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      d[i] = d[i + 1] = d[i + 2] = 255 * Math.min(1, Math.max(0, (luma - 120) / 80)) * strong * (1 - 0.45 * up);
    }
    g.putImageData(image, px, py);
    yield;
  }
  // (A band at a time, each by way of a canvas of its own: of a large canvas a whole set of smaller ones is made before the first dot of it is drawn at half its size.)
  const BAND = full.height / 8;
  const band = document.createElement('canvas');
  band.width = full.width;
  band.height = BAND;
  const b = band.getContext('2d', { willReadFrequently: true })!;
  const small = document.createElement('canvas');
  small.width = WIDE / 2;
  small.height = HIGH / 2;
  const s = small.getContext('2d', { willReadFrequently: true })!;
  s.imageSmoothingQuality = 'high';
  for (let y = 0; y < full.height; y += BAND) {
    b.putImageData(g.getImageData(0, y, full.width, BAND), 0, 0);
    s.drawImage(band, 0, y / 2 / scale, small.width, BAND / 2 / scale);
    s.getImageData(0, 0, 1, 1);
    yield;
  }
  return small;
}

// ---- The drawing.

function* draw(g: G, kit: WallKit, straw: HTMLCanvasElement): Steps<Lit[]> {
  const lit: Lit[] = [];
  const rand = dice(1603);
  const between = (a: number, b: number) => a + (b - a) * rand();
  const post = 0.2 * PX;
  const BAY = 2 * PX;
  const box = (x: number, y: number, w: number, h: number, fill: string, line = 1) => {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    if (line > 0) {
      g.strokeStyle = INK;
      g.lineWidth = line;
      g.strokeRect(x, y, w, h);
    }
  };
  const line = (x0: number, y0: number, x1: number, y1: number, wide = 0.9, ink = INK) => {
    g.strokeStyle = ink;
    g.lineWidth = wide;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  /** A wash of colour with soft dabs in it, as the owner's own plaster and wood have. */
  function* washing(x: number, y: number, w: number, h: number, fill: string, dabs: string[], many: number): Steps<void> {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < many; i++) {
      if (i % 60 === 59) yield;
      g.fillStyle = dabs[Math.floor(rand() * dabs.length)];
      g.beginPath();
      g.ellipse(x + rand() * w, y + rand() * h, between(5, 20), between(3, 9), between(-0.4, 0.4), 0, 7);
      g.fill();
    }
    g.restore();
  }
  const wash = (...how: Parameters<typeof washing>) => atOnce(washing(...how));
  /** Upright boards from the owner's drawing of them, tinted. */
  const posts = (y: number, h: number, from = 0, to = 12, tint?: string) => {
    for (let i = from; i <= to; i++) {
      g.drawImage(kit.post, i * BAY - post / 2, y, post, h);
      if (tint) {
        g.fillStyle = tint;
        g.fillRect(i * BAY - post / 2, y, post, h);
      }
    }
  };
  /** One of the owner's bays, or the left part of a wide one, or only its upper part. */
  const bay = (kind: BayKind, which: number, at: number, y: number, h: number, share = 1, top = 0, foot = 1) => {
    const of = baysOf(kit, kind);
    const b: Bay = of[Math.min(of.length - 1, which)];
    const [sy, sh] = [b.canvas.height * top, b.canvas.height * (foot - top)];
    g.drawImage(b.canvas, 0, sy, b.canvas.width * share, sh, at * BAY + post / 2 - 0.5, y, BAY - post + 1, h);
  };

  // ---- The owner's wall.
  {
    const { y, h } = ROWS.plain;
    const kinds: Record<string, BayKind> = { d: 'door', s: 'shoji', w: 'plaster', l: 'lattice' };
    // (The three plastered bays are three different ones.)
    const which: Record<number, number> = { 2: 1, 10: 2 };
    for (const [i, letter] of [...PLAIN].entries()) {
      const kind = kinds[letter];
      bay(kind, which[i] ?? 0, i, y, h, kind === 'shoji' ? 0.67 : 1);
      if (kind === 'shoji') lit.push({ x: i * BAY + post / 2, y: y + h * 0.28, w: BAY - post, h: h * 0.5, strong: 1 });
      if (kind === 'lattice' && i % 4 === 3) {
        // (Warm paper behind the slats of some.)
        lit.push({ x: i * BAY + post / 2, y: y + h * 0.56, w: BAY - post, h: h * 0.1, strong: 0.5 });
      }
      yield;
    }
    posts(y, h);
  }
  yield;

  // ---- Shop fronts.
  {
    const { y, h } = ROWS.shop;
    const dyes = ['#33507f', '#8f3a33', '#5f7443', '#b9793c', '#39405f'];
    const lattice = (i: number) => {
      const [x0, y0, w, hh] = [i * BAY + post / 2, y + h * 0.2, BAY - post, h * 0.62];
      box(x0, y0, w, hh, '#c9ab74', 1);
      lit.push({ x: x0, y: y0, w, h: hh, strong: 0.8 });
      const n = 15;
      for (let k = 0; k <= n; k++) box(x0 + (k * (w - 2.4)) / n, y0, 2.4, hh, k % 5 ? '#5d4231' : '#463125', 0);
      for (const t of [0.33, 0.68]) box(x0, y0 + hh * t, w, 2.4, '#4c3528', 0);
      wash(x0, y0 + hh, w, h * 0.18, '#6a5140', ['rgba(50,36,28,.3)', 'rgba(150,120,95,.25)'], 6);
      line(x0, y0 + hh, x0 + w, y0 + hh, 1.4);
    };
    const open = (i: number, dye: string) => {
      const [x0, y0, w, hh] = [i * BAY + post / 2, y + h * 0.17, BAY - post, h * 0.66];
      const inside = g.createLinearGradient(0, y0, 0, y0 + hh);
      inside.addColorStop(0, '#2a1d18');
      inside.addColorStop(1, '#8a6440');
      g.fillStyle = inside;
      g.fillRect(x0, y0, w, hh);
      // What is for sale, on two shelves: jars, rolls of cloth, boxes. No two shops alike.
      for (const shelf of [0.68, 0.98]) {
        const sy = y0 + hh * shelf;
        for (let x = x0 + 3; x < x0 + w - 8; ) {
          const wide = between(5, 11);
          const tall = between(6, 14);
          const fill = ['#b98a55', '#d8c49a', '#7b4a35', '#5d7a86', '#c4a05a', '#9a5a48'][Math.floor(rand() * 6)];
          if (rand() < 0.4) {
            g.fillStyle = fill;
            g.beginPath();
            g.ellipse(x + wide / 2, sy - tall / 2, wide / 2, tall / 2, 0, 0, 7);
            g.fill();
            g.strokeStyle = INK;
            g.lineWidth = 0.8;
            g.stroke();
          } else box(x, sy - tall, wide, tall, fill, 0.8);
          x += wide + between(1, 4);
        }
        box(x0, sy - 0.5, w, 2.5, '#5a4030', 0.7);
      }
      lit.push({ x: x0, y: y0 + hh * 0.3, w, h: hh * 0.7, strong: 0.85 });
      // The curtain: four cloths side by side, a pale band along their foot.
      const long = hh * 0.4;
      for (let k = 0; k < 4; k++) {
        const [cx, cw] = [x0 + (w * k) / 4, w / 4 - 0.8];
        box(cx + 0.4, y0, cw, long + (k % 2), dye, 0.8);
        g.fillStyle = 'rgba(240,230,205,.8)';
        g.fillRect(cx + 0.8, y0 + long * 0.74, cw - 0.8, 2.6);
        g.fillStyle = 'rgba(20,20,40,.2)';
        g.fillRect(cx + cw * 0.7, y0, cw * 0.3, long);
      }
      // The step up into the shop.
      box(x0, y0 + hh, w, h * 0.09, '#7a5d46', 1);
      wash(x0, y0 + hh + h * 0.09, w, h * 0.08, '#4f3d32', ['rgba(30,22,18,.3)'], 3);
    };
    for (let i = 0; i < 12; i++) {
      bay('plaster', 0, i, y, h * 0.2, 1, 0, 0.27);
      const kind = SHOPS[i];
      if (kind === 'l') lattice(i);
      else if (kind === 'o') open(i, dyes[(i * 3 + 1) % 5]);
      else {
        bay(kind === 's' ? 'shoji' : 'door', 0, i, y, h, kind === 's' ? 0.67 : 1);
        if (kind === 's') lit.push({ x: i * BAY + post / 2, y: y + h * 0.28, w: BAY - post, h: h * 0.5, strong: 1 });
      }
      box(i * BAY, y + h * 0.16, BAY, h * 0.045, '#59402f', 1);
      yield;
    }
    posts(y, h, 0, 12, 'rgba(40,24,18,.25)');
    box(0, y, WIDE, h * 0.05, '#54402f', 1);
  }
  yield;

  // ---- White storehouses.
  {
    const { y, h } = ROWS.store;
    yield* washing(0, y, WIDE, h, '#ece6d9', ['rgba(218,208,190,.16)', 'rgba(255,252,244,.2)', 'rgba(200,194,186,.1)'], 420);
    const foot = h * 0.27;
    box(0, y + h - foot, WIDE, foot, '#4b4e55', 1.2);
    // The net of white plaster over the joints of the dark tiles.
    g.save();
    g.beginPath();
    g.rect(0, y + h - foot + 1, WIDE, foot - 1);
    g.clip();
    const net = BAY / 5;
    for (let x = -net * 3; x < WIDE + net * 3; x += net) {
      line(x, y + h - foot, x + foot, y + h, 2.6, '#d9d4ca');
      line(x + foot, y + h - foot, x, y + h, 2.6, '#d9d4ca');
    }
    g.restore();
    yield;
    box(0, y + h - foot - 3, WIDE, 3.5, '#f3eee3', 0.8);
    for (let i = 0; i < 12; i++) {
      const mid = (i + 0.5) * BAY;
      if (i % 4 === 2) {
        // The door: a thick frame in steps, two iron leaves.
        const [w, hh] = [BAY * 0.62, h * 0.62];
        box(mid - w / 2 - 6, y + h - hh - 6, w + 12, hh + 6, '#f4efe4', 1.1);
        box(mid - w / 2 - 2.5, y + h - hh - 2.5, w + 5, hh + 2.5, '#d5cdbd', 0.9);
        box(mid - w / 2, y + h - hh, w, hh, '#3d3a3c', 1.2);
        line(mid, y + h - hh, mid, y + h, 1.4);
        for (const t of [0.2, 0.5, 0.8]) line(mid - w / 2, y + h - hh * t, mid + w / 2, y + h - hh * t, 1.6, '#1e1c1f');
        for (const s of [-1, 1]) {
          g.fillStyle = '#b08d57';
          g.beginPath();
          g.arc(mid + s * 5, y + h - hh * 0.42, 2, 0, 7);
          g.fill();
        }
      } else if (i % 2 === 0) {
        // A small window with its two thick shutters open.
        const [w, hh, wy] = [BAY * 0.24, h * 0.15, y + h * 0.27];
        for (const s of [-1, 1]) box(mid + (s < 0 ? -w * 1.35 : w * 0.5), wy - 2, w * 0.85, hh + 4, '#f7f2e8', 1.1);
        box(mid - w / 2, wy, w, hh, '#38302c', 1.2);
        for (const t of [0.3, 0.55, 0.8]) line(mid - w / 2 + w * t, wy, mid - w / 2 + w * t, wy + hh, 1.4, '#8f7b63');
        box(mid - w * 0.8, wy - 6, w * 1.6, 3.4, '#4b4e55', 0.8);
      } else if (i % 4 === 1) line(i * BAY, y + h * 0.1, i * BAY, y + h - foot - 3, 0.6, 'rgba(120,112,104,.5)');
      if (i % 4 === 3) yield;
    }
  }
  yield;

  // ---- The samurai's long house and gate, and the temple's gate.
  {
    const { y, h } = ROWS.nagaya;
    yield* washing(0, y, BAY * 6, h * 0.5, '#e6decd', ['rgba(200,188,165,.4)', 'rgba(250,246,236,.5)'], 70);
    wash(0, y + h * 0.48, BAY * 6, h * 0.42, '#3b332f', ['rgba(80,68,60,.5)', 'rgba(24,20,20,.4)'], 50);
    yield;
    for (let x = 0; x <= BAY * 6; x += BAY / 7) line(x, y + h * 0.48, x, y + h * 0.9, 1);
    box(0, y + h * 0.46, BAY * 6, h * 0.035, '#54463b', 1);
    wash(0, y + h * 0.9, BAY * 6, h * 0.1, '#8b877f', ['rgba(110,106,100,.5)', 'rgba(170,166,156,.4)'], 20);
    for (let x = 0; x < BAY * 6; x += between(9, 17)) line(x, y + h * 0.9, x + 1, y + h, 0.9);
    for (const i of [0, 2, 4, 5]) {
      // A window of thick bars that stands out from the wall.
      const [x0, w] = [i * BAY + BAY * 0.2, BAY * 0.6];
      box(x0, y + h * 0.2, w, h * 0.27, '#4a3a30', 1.2);
      box(x0 + 3, y + h * 0.23, w - 6, h * 0.21, '#bfa06d', 0.8);
      lit.push({ x: x0 + 3, y: y + h * 0.23, w: w - 6, h: h * 0.21, strong: 0.7 });
      for (let k = 0; k < 6; k++) box(x0 + 5 + (k * (w - 12)) / 5, y + h * 0.23, 2.6, h * 0.21, '#3f3028', 0);
    }
    posts(y, h * 0.5, 0, 6, 'rgba(30,20,18,.35)');
    yield;

    const gate = (x0: number, w: number, wood: string, dark: string, metal: string, open: number) => {
      const beam = h * 0.12;
      const door = w * open;
      const [dx, dy] = [x0 + (w - door) / 2, y + h * 0.24];
      box(dx, dy, door, h * 0.76, wood, 1.4);
      const n = Math.round(door / 9);
      for (let k = 1; k < n; k++) line(dx + (door * k) / n, dy, dx + (door * k) / n, y + h, k * 2 === n ? 1.8 : 0.8);
      for (const t of [0.12, 0.45, 0.8]) {
        box(dx, dy + h * 0.76 * t, door, 5, dark, 0.8);
        for (let k = 0; k < n; k++) {
          g.fillStyle = metal;
          g.beginPath();
          g.arc(dx + (door * (k + 0.5)) / n, dy + h * 0.76 * t + 2.5, 1.5, 0, 7);
          g.fill();
        }
      }
      for (const px of [x0, dx - 7, dx + door - 3, x0 + w - 9]) box(px, y, 10, h, dark, 1.2);
      box(x0, y + h * 0.1, w, beam, dark, 1.3);
    };
    wash(BAY * 6, y, BAY * 2, h, '#5b4a3e', ['rgba(40,30,26,.4)', 'rgba(120,98,80,.3)'], 16);
    gate(BAY * 6, BAY * 2, '#6b5342', '#3f3029', '#23201f', 0.78);
    yield;
    wash(BAY * 8, y, BAY * 4, h, '#e4d9c2', ['rgba(200,184,150,.4)', 'rgba(250,244,230,.5)'], 30);
    for (const i of [8, 11]) {
      const x0 = i * BAY + BAY * 0.28;
      box(x0, y + h * 0.3, BAY * 0.5, h * 0.4, '#56704f', 1.1);
      for (let k = 1; k < 9; k++) line(x0 + (BAY * 0.5 * k) / 9, y + h * 0.3, x0 + (BAY * 0.5 * k) / 9, y + h * 0.7, 1.3, '#31422f');
    }
    gate(BAY * 9, BAY * 2, '#83483a', '#6e2f27', '#c79c55', 0.76);
    for (const x of [BAY * 8, BAY * 12 - 9]) box(x, y, 9, h, '#7d342a', 1.2);
    for (const t of [0.02, 0.8]) box(BAY * 8, y + h * t, BAY * 4, h * 0.05, '#7d342a', 1.1);
    for (let k = 0; k < 16; k++) box(BAY * 8 + (k + 0.25) * (BAY / 4), y + h * 0.07, BAY / 8, h * 0.05, k % 2 ? '#8b3d31' : '#d8c08a', 0.8);
  }
  yield;

  // ---- Upper floors.
  {
    const { y, h } = ROWS.lattice;
    yield* washing(0, y, WIDE, h, '#d9c8a4', ['rgba(196,176,136,.45)', 'rgba(240,230,205,.45)'], 150);
    for (let i = 0; i < 12; i++) {
      const x0 = i * BAY;
      if (slats(i)) {
        box(x0 + BAY * 0.12, y + h * 0.2, BAY * 0.76, h * 0.56, '#b99864', 1.1);
        lit.push({ x: x0 + BAY * 0.12, y: y + h * 0.2, w: BAY * 0.76, h: h * 0.56, strong: 0.85 });
        for (let k = 0; k < 13; k++) box(x0 + BAY * 0.13 + k * BAY * 0.0605, y + h * 0.2, 2.4, h * 0.56, '#5a4031', 0);
        box(x0 + BAY * 0.12, y + h * 0.46, BAY * 0.76, 2.4, '#4a3428', 0);
      } else {
        // Slots in thick plaster, round at the ends.
        for (let k = 0; k < 6; k++) {
          g.fillStyle = '#382d28';
          g.strokeStyle = INK;
          g.lineWidth = 0.9;
          g.beginPath();
          g.roundRect(x0 + BAY * 0.17 + k * BAY * 0.12, y + h * 0.27, 4.4, h * 0.4, 2);
          g.fill();
          g.stroke();
        }
      }
      if (i % 3 === 2) yield;
    }
    posts(y, h, 0, 12);
    box(0, y + h * 0.88, WIDE, h * 0.12, '#5d4635', 1);
    box(0, y, WIDE, h * 0.08, '#54402f', 1);
  }
  yield;
  {
    const { y, h } = ROWS.paper;
    for (let i = 0; i < 12; i++) {
      if (blind(i)) bay('plaster', 0, i, y, h, 1, 0, 0.72);
      else {
        bay('shoji', 0, i, y, h * 0.86, 0.67, 0.02, 0.76);
        lit.push({ x: i * BAY + post / 2, y: y + h * 0.24, w: BAY - post, h: h * 0.62, strong: 1 });
      }
      yield;
    }
    posts(y, h);
    // The rail of the gallery in front of them.
    const rail = y + h * 0.72;
    for (let x = BAY / 12; x < WIDE; x += BAY / 6) box(x - 1.3, rail, 2.6, h * 0.24, '#5b3d2d', 0.5);
    box(0, rail - 2, WIDE, 4.5, '#744d37', 1);
    box(0, y + h * 0.94, WIDE, h * 0.06, '#54392b', 1);
    box(0, y, WIDE, h * 0.07, '#54402f', 1);
  }
  yield;

  // ---- Weathered boards.
  {
    const { y, h } = ROWS.boards;
    yield* washing(0, y, WIDE, h, '#8d8071', ['rgba(110,98,86,.4)', 'rgba(170,160,144,.35)', 'rgba(94,88,84,.35)', 'rgba(140,116,92,.3)'], 240);
    const courses = 8;
    for (let k = 1; k < courses; k++) {
      const cy = y + (h * k) / courses;
      g.fillStyle = 'rgba(30,24,24,.28)';
      g.fillRect(0, cy, WIDE, 3);
      line(0, cy, WIDE, cy + 0.4, 1.1);
    }
    yield;
    for (let k = 0; k < 150; k++) {
      const [x, c] = [rand() * WIDE, Math.floor(rand() * courses)];
      line(x, y + (h * (c + between(0.2, 0.7))) / courses, x + between(8, 30), y + (h * (c + between(0.2, 0.7))) / courses, 0.6, 'rgba(50,42,38,.5)');
    }
    yield;
    for (let i = 0; i < 12; i++) {
      if (i % 4 === 1) {
        bay('door', 0, i, y + h * 0.16, h * 0.84, 1, 0.26, 1);
        box(i * BAY, y + h * 0.13, BAY, 4, '#5f5145', 1);
      } else if (i % 4 === 3) {
        const x0 = i * BAY + BAY * 0.25;
        box(x0, y + h * 0.3, BAY * 0.5, h * 0.26, '#b39565', 1.2);
        lit.push({ x: x0, y: y + h * 0.3, w: BAY * 0.5, h: h * 0.26, strong: 0.8 });
        for (let k = 0; k < 7; k++) box(x0 + 1 + (k * (BAY * 0.5 - 4)) / 6, y + h * 0.3, 2.4, h * 0.26, '#5e4c3e', 0);
      }
      if (i % 4 === 3) yield;
    }
    posts(y, h, 0, 12, 'rgba(140,132,122,.4)');
    yield;

    // Half a gable: plaster between beams, under the slope that is the diagonal of this piece.
    const [x0, w] = [BAY * 9, BAY * 3];
    yield* washing(x0, y, w, h, '#e3d3b0', ['rgba(200,180,140,.4)', 'rgba(244,234,210,.45)', 'rgba(170,146,112,.18)'], 60);
    // (The slots that let the smoke out, close up under the ridge.)
    box(x0 + w * 0.8, y + h * 0.34, w * 0.2, h * 0.2, '#3a2d26', 1.2);
    for (let k = 0; k < 5; k++) box(x0 + w * (0.815 + k * 0.038), y + h * 0.34, 4, h * 0.2, '#8a6a4c', 0.6);
    const wood = ['rgba(50,36,28,.35)', 'rgba(140,112,88,.3)'];
    const beam = (bx: number, by: number, bw: number, bh: number) => {
      wash(bx, by, bw, bh, '#5c4433', wood, 6);
      g.strokeStyle = INK;
      g.lineWidth = 1.1;
      g.strokeRect(bx, by, bw, bh);
    };
    for (const t of [0.2, 0.4, 0.6, 0.8]) beam(x0 + w * t - 3.5, y, 7, h);
    beam(x0, y + h * 0.56, w, 8);
    beam(x0, y + h * 0.26, w, 6);
    beam(x0 + w - 6, y, 6, h);
    beam(x0, y + h - 10, w, 10);
    yield;
    // The shade of the roof's edge, and past the edge nothing that could show.
    g.beginPath();
    g.moveTo(x0, y + h);
    g.lineTo(x0 + w, y);
    g.lineTo(x0, y);
    g.fillStyle = '#4a382c';
    g.fill();
    for (const [wide, ink] of [[26, 'rgba(34,28,50,.22)'], [13, 'rgba(34,28,50,.3)'], [3, INK]] as Array<[number, string]>) line(x0, y + h, x0 + w, y, wide, ink);
  }
  yield;

  // ---- Long walls.
  {
    const { y, h } = ROWS.plasterWall;
    yield* washing(0, y, WIDE, h * 0.62, '#eee8da', ['rgba(218,208,188,.16)', 'rgba(255,253,246,.2)', 'rgba(196,192,182,.1)'], 260);
    yield* washing(0, y + h * 0.56, WIDE, h * 0.3, '#463c36', ['rgba(80,70,62,.5)', 'rgba(28,24,24,.4)'], 90);
    yield;
    for (let x = 0; x <= WIDE; x += BAY / 6) line(x, y + h * 0.56, x, y + h * 0.86, 0.9);
    box(0, y + h * 0.54, WIDE, 3, '#5a4b40', 0.9);
    wash(0, y + h * 0.86, WIDE, h * 0.14, '#918d84', ['rgba(116,112,104,.5)', 'rgba(176,172,160,.4)'], 40);
    for (let x = 0; x < WIDE; x += between(10, 19)) line(x, y + h * 0.86, x + 1, y + h, 1);
    line(0, y + h * 0.86, WIDE, y + h * 0.86, 1.2);
  }
  yield;
  {
    const { y, h } = ROWS.templeWall;
    yield* washing(0, y, WIDE, h, '#c99e58', ['rgba(170,122,60,.35)', 'rgba(226,190,120,.4)'], 170);
    yield;
    for (const t of [0.2, 0.34, 0.48, 0.62, 0.76]) {
      g.fillStyle = 'rgba(244,234,208,.92)';
      g.fillRect(0, y + h * t, WIDE, 3);
    }
    wash(0, y + h * 0.87, WIDE, h * 0.13, '#8f8a80', ['rgba(116,112,104,.5)', 'rgba(176,172,160,.4)'], 40);
    for (let x = 0; x < WIDE; x += between(12, 24)) line(x, y + h * 0.87, x + 1, y + h, 1);
    line(0, y + h * 0.87, WIDE, y + h * 0.87, 1.2);
    for (let i = 0; i <= 12; i += 2) {
      g.drawImage(kit.post, i * BAY - post / 2, y, post, h * 0.88);
    }
  }
  yield;

  // ---- Roofs, each from its lower edge up to its ridge.
  {
    const { y, h } = ROWS.tile;
    const cap = 8;
    yield* washing(0, y, WIDE, h, '#cbcac6', ['rgba(172,172,172,.5)', 'rgba(230,228,222,.5)', 'rgba(188,184,170,.4)'], 260);
    const courses = 11;
    const deep = (h - cap) / courses;
    for (let k = 0; k < courses; k++) {
      const cy = y + cap + k * deep;
      const row = g.createLinearGradient(0, cy, 0, cy + deep);
      row.addColorStop(0, 'rgba(42,40,46,.5)');
      row.addColorStop(0.45, 'rgba(42,40,46,.06)');
      row.addColorStop(1, 'rgba(250,250,250,.2)');
      g.fillStyle = row;
      g.fillRect(0, cy, WIDE, deep);
      line(0, cy, WIDE, cy, 0.9, 'rgba(38,38,48,.75)');
      if (k % 4 === 3) yield;
    }
    // The round tiles that cover the joints, running up the slope: light on one side and dark on the other.
    for (let x = 0; x <= WIDE; x += 16) {
      g.fillStyle = '#c9c8c4';
      g.fillRect(x - 3, y + cap, 6, h - cap);
      g.fillStyle = 'rgba(255,255,255,.4)';
      g.fillRect(x - 2.4, y + cap, 1.8, h - cap);
      g.fillStyle = 'rgba(42,40,46,.45)';
      g.fillRect(x + 1.4, y + cap, 2.2, h - cap);
      for (let k = 1; k < courses; k++) line(x - 3, y + cap + k * deep, x + 3, y + cap + k * deep, 0.7, 'rgba(38,38,48,.5)');
      if (x % 160 === 0) yield;
    }
    // The ridge, three courses high, and the shade under it.
    box(0, y, WIDE, cap - 1, '#a09f9c', 0);
    line(0, y + cap - 0.6, WIDE, y + cap - 0.6, 1.6);
    line(0, y + 3, WIDE, y + 3, 1, 'rgba(30,30,40,.6)');
    line(0, y + h - 0.8, WIDE, y + h - 0.8, 1.8);
  }
  yield;
  {
    const { y, h } = ROWS.shingle;
    yield* washing(0, y, WIDE, h, '#c5bbae', ['rgba(160,150,138,.5)', 'rgba(226,218,206,.5)', 'rgba(176,150,120,.35)', 'rgba(150,152,150,.4)'], 260);
    const courses = 9;
    const deep = h / courses;
    for (let k = 0; k < courses; k++) {
      const cy = y + k * deep;
      g.fillStyle = 'rgba(40,32,34,.3)';
      g.fillRect(0, cy, WIDE, 2.4);
      line(0, cy, WIDE, cy, 1, 'rgba(38,30,30,.8)');
      for (let x = between(0, 10); x < WIDE; x += between(6, 15)) line(x, cy, x, cy + deep, 0.8, 'rgba(50,42,40,.55)');
      if (k % 2) yield;
    }
    // Poles laid along it, and river stones on the poles.
    for (const t of [0.24, 0.56, 0.88]) {
      const py = y + h * t;
      box(0, py, WIDE, 2.4, '#8a7461', 0.7);
      for (let x = between(4, 30); x < WIDE - 8; x += between(20, 46)) {
        g.fillStyle = ['#a9a9a6', '#98979a', '#b9b4a8'][Math.floor(rand() * 3)];
        g.strokeStyle = INK;
        g.lineWidth = 0.9;
        g.beginPath();
        g.ellipse(x, py + 0.6, between(3.4, 5.4), between(2.4, 3.4), 0, 0, 7);
        g.fill();
        g.stroke();
      }
      yield;
    }
    box(0, y, WIDE, 5, '#93887c', 1);
    line(0, y + h - 0.8, WIDE, y + h - 0.8, 1.6);
  }
  yield;
  {
    const { y, h } = ROWS.thatch;
    // (The browser makes itself a set of smaller ones of a picture this large when it is first drawn small, and keeps
    // them: so a corner is drawn first, for that to be a piece of work by itself, and then all of it over that.)
    const thatch = () => g.drawImage(straw, 0, straw.height * 0.17, straw.width, straw.height * 0.5, 0, y, WIDE, h);
    g.save();
    g.beginPath();
    g.rect(0, y, 1, 1);
    g.clip();
    thatch();
    g.restore();
    yield;
    thatch();
    yield;
    g.fillStyle = 'rgba(255,240,205,.28)';
    g.fillRect(0, y, WIDE, h);
    // The ridge: a thick roll, tied down with bamboo.
    box(0, y, WIDE, h * 0.13, '#8d7c5e', 1.2);
    for (let x = 6; x < WIDE; x += 21) box(x, y - 0.5, 4, h * 0.16, '#5d4c38', 0.8);
    line(0, y + h - 0.8, WIDE, y + h - 0.8, 1.6);
  }
  yield;

  // ---- Edges and cloth.
  {
    const { y, h } = ROWS.trim;
    const m = PX;
    wash(0, y, 4 * m, h, '#6d5442', ['rgba(50,36,28,.4)', 'rgba(130,104,82,.35)'], 16);
    for (const t of [0.3, 0.62]) line(0, y + h * t, 4 * m, y + h * t, 0.8, 'rgba(40,28,24,.6)');
    line(0, y + 1, 4 * m, y + 1, 2);
    line(0, y + h - 1, 4 * m, y + h - 1, 2.4);
    yield;
    // Rafters, dark boards between them, darkest at the wall.
    wash(4 * m, y, 4 * m, h, '#6a4f3d', ['rgba(40,28,24,.4)', 'rgba(110,84,64,.35)'], 16);
    for (let k = 0; k < 16; k++) {
      const x = (4 + (k + 0.32) / 4) * m;
      g.fillStyle = 'rgba(24,16,18,.5)';
      g.fillRect(x + 4, y, 3, h);
      box(x, y, 4.4, h, '#a98463', 0.8);
    }
    const under = g.createLinearGradient(0, y, 0, y + h);
    under.addColorStop(0, 'rgba(30,20,26,0)');
    under.addColorStop(1, 'rgba(30,20,26,.6)');
    g.fillStyle = under;
    g.fillRect(4 * m, y, 4 * m, h);
    g.fillStyle = '#7f848d';
    g.fillRect(8 * m, y, 8 * m, h);
    for (let x = 8 * m + 8; x < 16 * m; x += 16) {
      g.fillStyle = '#c4c8ce';
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, y + h * 0.45, 5.6, h * 0.36, 0, 0, 7);
      g.fill();
      g.stroke();
    }
    line(8 * m, y + h - 1.5, 16 * m, y + h - 1.5, 3);
    yield;
    wash(16 * m, y, 4 * m, h, '#a08c68', ['rgba(110,90,60,.5)', 'rgba(200,180,140,.4)'], 24);
    for (let x = 16 * m; x < 20 * m; x += between(1.5, 4)) line(x, y + between(0, 8), x + between(-2, 2), y + h, 0.8, 'rgba(60,46,32,.6)');
    line(16 * m, y + h - 1.5, 20 * m, y + h - 1.5, 3);
    g.fillStyle = '#f4efe4';
    g.fillRect(20 * m, y, 4 * m, h);
    g.fillStyle = 'rgba(60,60,90,.18)';
    for (let k = 0; k < 6; k++) g.fillRect(20 * m + (k + 0.62) * ((4 * m) / 6), y, (4 * m) / 16, h);
    for (let k = 0; k <= 6; k++) line(20 * m + (k * 4 * m) / 6, y + (k % 6 ? h * 0.12 : 0), 20 * m + (k * 4 * m) / 6, y + h, 2);
    line(20 * m, y + 1.5, 24 * m, y + 1.5, 3);
    line(20 * m, y + h - 1, 24 * m, y + h - 1, 2);
  }
  return lit;
}
