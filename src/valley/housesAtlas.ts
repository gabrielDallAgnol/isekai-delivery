import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { baysOf, type Bay, type BayKind, type WallKit } from '../town/bays';
import { paintedPixels } from '../look/pixels';
import { helped } from './helper';
import { aged, type Age } from './housesAge';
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
/** Bare plaster, for a store's gable: the wall between two windows, over its dark foot and under the shade of its eave. */
export const BLANK: Place = (() => {
  const all = placed('store', 2.2, 3.8);
  const up = (t: number) => all.low + (all.high - all.low) * t;
  return { ...all, low: up(0.36), high: up(0.78) };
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
  yield* aged(g, scale, AGES);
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

/** What is laid over the clean drawing at the end (housesAge.ts): for each row the shade of its eaves, the soil at its foot, how unevenly it is painted. */
const AGES: Age[] = (() => {
  const posts: Age['posts'] = [2 * PX, 0.1 * PX, 0.42];
  const row = (name: RowName, how: Omit<Age, 'x' | 'y' | 'w' | 'h'>, from = 0, to = 12): Age => ({ x: from * 2 * PX, y: ROWS[name].y, w: (to - from) * 2 * PX, h: ROWS[name].h, ...how });
  return [
    row('shop', { wash: 0.6, eave: [0.62, 0.72], soil: [0.2, 0.6], posts }),
    row('plain', { wash: 0.7, eave: [0.62, 0.72], soil: [0.24, 0.7], posts }),
    row('store', { wash: 0.75, eave: [0.3, 0.55], soil: [0.3, 0.75] }),
    row('nagaya', { wash: 0.7, eave: [0.5, 0.66], soil: [0.24, 0.7] }),
    row('lattice', { wash: 0.75, eave: [0.7, 0.72], soil: [0.12, 0.25], posts }),
    row('paper', { wash: 0.45, eave: [0.66, 0.7], posts }),
    row('boards', { wash: 0.9, eave: [0.5, 0.6], soil: [0.3, 0.7], posts }, 0, 9),
    row('boards', { wash: 0.7 }, 9, 12),
    row('plasterWall', { wash: 0.75, eave: [0.42, 0.6], soil: [0.34, 0.75] }),
    row('templeWall', { wash: 0.75, eave: [0.42, 0.6], soil: [0.34, 0.7] }),
    row('tile', { wash: 0.75, moss: 0.62 }),
    row('shingle', { wash: 0.8, moss: 0.75 }),
    row('thatch', { wash: 0.8, moss: 0.8 }),
  ];
})();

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

/**
 * How the drawing is made to have form without a light in it: whatever stands out has a lighter upper edge and a darker
 * lower one and lays a soft dark on what is under it; whatever is an opening is dark at its top and along its sides. The
 * ink is thick only round what stands out by itself (a post, a beam, a door's frame). Between two boards or two tiles it is
 * a thin brown line, or everything would be as loud as everything else.
 */
function* draw(g: G, kit: WallKit, straw: HTMLCanvasElement): Steps<Lit[]> {
  const lit: Lit[] = [];
  const rand = dice(1603);
  const between = (a: number, b: number) => a + (b - a) * rand();
  const one = <T>(from: T[]): T => from[Math.floor(rand() * from.length)];
  const post = 0.2 * PX;
  const BAY = 2 * PX;
  /** The line between two parts of one thing. */
  const THIN = 'rgba(44,30,24,.62)';
  const box = (x: number, y: number, w: number, h: number, fill: string, line = 1, ink = INK) => {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
    if (line > 0) {
      g.strokeStyle = ink;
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
  /** A soft change from one tone to another down a piece, or across it. */
  const fade = (x: number, y: number, w: number, h: number, from: string, to: string, across = false, middle?: [number, string]) => {
    const tone = across ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
    tone.addColorStop(0, from);
    if (middle) tone.addColorStop(...middle);
    tone.addColorStop(1, to);
    g.fillStyle = tone;
    g.fillRect(x, y, w, h);
  };
  /** The dark that something standing out lays on what is under it. */
  const under = (x: number, y: number, w: number, deep: number, dark = 0.5) => fade(x, y, w, deep, `rgba(30,22,42,${dark})`, 'rgba(30,22,42,0)', false, [0.35, `rgba(30,22,42,${dark * 0.5})`]);
  /** An opening: dark at its top and down its sides, because it lies behind the wall. */
  const deepen = (x: number, y: number, w: number, h: number, dark = 0.6, sides = 5) => {
    under(x, y, w, h * 0.55, dark);
    fade(x, y, sides, h, `rgba(26,18,32,${dark * 0.7})`, 'rgba(26,18,32,0)', true);
    fade(x + w - sides, y, sides, h, 'rgba(26,18,32,0)', `rgba(26,18,32,${dark * 0.7})`, true);
  };
  /** Rain that has run down from the end of a sill. */
  const runs = (x: number, y: number, w: number, long: number, ink = '92,60,38') => {
    for (let k = 0; k < Math.max(2, w / 9); k++) {
      const [at, wide, far] = [x + rand() * w, between(1.6, 5), long * between(0.35, 1)];
      fade(at, y, wide, far, `rgba(${ink},0)`, `rgba(${ink},0)`, false, [0.22, `rgba(${ink},${between(0.14, 0.34).toFixed(2)})`]);
    }
  };
  /** Sawn wood: its grain, a light upper edge and a dark lower one; upright, its left edge is the light one. */
  const timber = (x: number, y: number, w: number, h: number, fill: string, ink = 1.1) => {
    box(x, y, w, h, fill, 0);
    const upright = h > w;
    const [long, wide] = upright ? [h, w] : [w, h];
    for (let k = 0; k < Math.min(90, (long * wide) / 90); k++) {
      const [a, b, far] = [rand() * long, rand() * wide, between(8, 34)];
      const to = Math.min(long, a + far);
      const tone = rand() < 0.6 ? 'rgba(34,20,14,.3)' : 'rgba(214,170,124,.24)';
      if (upright) line(x + b, y + a, x + b, y + to, 0.8, tone);
      else line(x + a, y + b, x + to, y + b, 0.8, tone);
    }
    if (upright) {
      fade(x, y, w, h, 'rgba(255,214,160,.26)', 'rgba(26,14,16,.4)', true, [0.4, 'rgba(120,80,50,0)']);
    } else fade(x, y, w, h, 'rgba(255,220,170,.36)', 'rgba(26,14,16,.46)', false, [0.38, 'rgba(120,80,50,0)']);
    if (ink) {
      g.strokeStyle = INK;
      g.lineWidth = ink;
      g.strokeRect(x, y, w, h);
    }
  };
  /** Boards side by side, each with a tone of its own; `courses` lie one over the other, each with its foot over the next one's head. */
  function* boarding(x: number, y: number, w: number, h: number, each: number, tones: string[], how: 'upright' | 'courses'): Steps<void> {
    if (how === 'upright') {
      let n = 0;
      for (let at = x; at < x + w - 0.5; ) {
        const wide = Math.min(x + w - at, each * between(0.75, 1.25));
        box(at, y, wide, h, one(tones), 0);
        fade(at, y, wide, h, 'rgba(255,224,180,.12)', 'rgba(20,12,14,.26)', true);
        for (let k = 0; k < 3; k++) line(at + rand() * wide, y + rand() * h * 0.5, at + rand() * wide, y + h * between(0.5, 1), 0.6, 'rgba(24,16,14,.28)');
        line(at, y, at, y + h, 0.9, 'rgba(20,14,14,.75)');
        at += wide;
        if (n++ % 24 === 23) yield;
      }
      return;
    }
    for (let k = 0; k < Math.round(h / each); k++) {
      const top = y + k * each;
      for (let at = x - rand() * 90; at < x + w; ) {
        const long = between(70, 190);
        const [from, to] = [Math.max(x, at), Math.min(x + w, at + long)];
        if (to > from) {
          box(from, top, to - from, each, one(tones), 0);
          for (let q = 0; q < (to - from) / 14; q++) {
            const [a, b] = [from + rand() * (to - from), top + rand() * each];
            line(a, b, Math.min(to, a + between(8, 36)), b + between(-0.6, 0.6), 0.7, rand() < 0.65 ? 'rgba(34,24,22,.36)' : 'rgba(226,206,180,.26)');
          }
          line(to, top + 1, to, top + each, 0.9, 'rgba(24,18,18,.7)');
        }
        at += long;
      }
      // (The shade of the board above, and the light on this one's lower edge.)
      fade(x, top, w, each, 'rgba(24,16,28,.62)', 'rgba(255,232,200,.24)', false, [0.42, 'rgba(24,16,28,0)']);
      line(x, top, x + w, top, 1, 'rgba(22,16,16,.85)');
      yield;
    }
  }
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
  /** Where the plaster is thin and the clay under it shows warm: no edge to it, or it would be a thing that hangs on the wall. */
  const bare = (x: number, y: number, r: number) => {
    for (const [size, tone] of [[2.1, 'rgba(178,122,72,.2)'], [1.4, 'rgba(168,112,66,.26)'], [0.8, 'rgba(150,98,58,.34)']] as Array<[number, string]>) {
      g.beginPath();
      for (let k = 0; k < 9; k++) {
        const [a, far] = [(k / 9) * Math.PI * 2, r * size * between(0.7, 1.1)];
        g.lineTo(x + Math.cos(a) * far * 1.5, y + Math.sin(a) * far * 0.7);
      }
      g.closePath();
      g.fillStyle = tone;
      g.fill();
    }
  };
  /** Fitted stones along the foot of a wall, no two alike. */
  const stones = (x: number, y: number, w: number, h: number) => {
    box(x, y, w, h, '#4b4744', 0);
    for (let at = x; at < x + w; ) {
      const wide = Math.min(x + w - at, between(9, 24));
      box(at + 0.6, y + 0.8, wide - 1.2, h - 1, one(['#9a958a', '#85817a', '#a9a18f', '#78767a', '#918a78']), 0);
      fade(at + 0.6, y + 0.8, wide - 1.2, h - 1, 'rgba(255,248,230,.3)', 'rgba(24,18,30,.42)');
      at += wide;
    }
    line(x, y, x + w, y, 1.2);
  };
  /** Upright boards from the owner's drawing of them, tinted: lit from one side, dark on the other. */
  const posts = (y: number, h: number, from = 0, to = 12, tint?: string) => {
    for (let i = from; i <= to; i++) {
      const x = i * BAY - post / 2;
      g.drawImage(kit.post, x, y, post, h);
      if (tint) {
        g.fillStyle = tint;
        g.fillRect(x, y, post, h);
      }
      fade(x, y, post, h, 'rgba(255,220,170,.26)', 'rgba(24,14,18,.42)', true, [0.45, 'rgba(120,80,50,0)']);
    }
  };
  /** One of the owner's bays, or the left part of a wide one, or only its upper part. */
  const bay = (kind: BayKind, which: number, at: number, y: number, h: number, share = 1, top = 0, foot = 1) => {
    const of = baysOf(kit, kind);
    const b: Bay = of[Math.min(of.length - 1, which)];
    const [sy, sh] = [b.canvas.height * top, b.canvas.height * (foot - top)];
    g.drawImage(b.canvas, 0, sy, b.canvas.width * share, sh, at * BAY + post / 2 - 0.5, y, BAY - post + 1, h);
  };
  /**
   * A window of slats with paper behind it. The room is dark above and the paper paler toward the floor; some shelves or a
   * folded screen are seen through it as shapes. `n` slats, `rails` across them.
   */
  const lattice = (x: number, y: number, w: number, h: number, n: number, rails: number[], wide = 2.4) => {
    fade(x, y, w, h, '#7d5f3c', '#dcbb80', false, [0.45, '#c09a60']);
    for (let k = 0; k < 2; k++) {
      const [a, b] = [between(0.05, 0.55) * w, between(0.2, 0.4) * w];
      box(x + a, y + h * between(0.42, 0.66), b, h, 'rgba(96,66,40,.34)', 0);
    }
    under(x, y, w, h * 0.3, 0.5);
    for (let k = 0; k <= n; k++) {
      const at = x + (k * (w - wide)) / n;
      box(at, y, wide, h, k % 5 ? '#5f4230' : '#4a3326', 0);
      g.fillStyle = 'rgba(232,186,130,.34)';
      g.fillRect(at, y + h * 0.12, 0.8, h * 0.88);
      g.fillStyle = 'rgba(26,14,14,.4)';
      g.fillRect(at + wide, y, 1, h);
    }
    for (const t of rails) {
      box(x, y + h * t, w, 2.6, '#543a2a', 0);
      g.fillStyle = 'rgba(232,186,130,.3)';
      g.fillRect(x, y + h * t, w, 0.8);
      under(x, y + h * t + 2.6, w, 3, 0.4);
    }
    deepen(x, y, w, h, 0.5);
    g.strokeStyle = INK;
    g.lineWidth = 1.2;
    g.strokeRect(x, y, w, h);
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
      const [x0, w] = [i * BAY + post / 2, BAY - post];
      if (kind === 'shoji') lit.push({ x: x0, y: y + h * 0.28, w, h: h * 0.5, strong: 1 });
      if (kind === 'lattice' && i % 4 === 3) {
        // (Warm paper behind the slats of some.)
        lit.push({ x: x0, y: y + h * 0.56, w, h: h * 0.1, strong: 0.5 });
      }
      // Under the beam over the doors all of it lies back; a door is a dark board and a screen pale paper.
      const from = y + h * 0.215;
      if (kind === 'door') {
        fade(x0, from, w, h * 0.785, 'rgba(40,22,20,.52)', 'rgba(60,34,26,.12)');
        deepen(x0, from, w, h * 0.78, 0.6, 7);
      } else if (kind === 'shoji') {
        deepen(x0, from, w, h * 0.55, 0.42, 6);
        fade(x0, y + h * 0.78, w, h * 0.22, 'rgba(40,22,20,.3)', 'rgba(40,22,20,.05)');
      } else {
        under(x0, from, w, h * 0.16, 0.5);
        if (kind === 'plaster') {
          runs(x0 + 4, y + h * 0.26, w - 8, h * 0.3);
          if (i === 5) bare(x0 + w * 0.72, y + h * 0.5, 7);
        }
        // (The boards under the sill.)
        fade(x0, y + h * 0.66, w, h * 0.34, 'rgba(40,22,20,.42)', 'rgba(60,34,26,.1)');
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
    const window = (i: number) => {
      const [x0, y0, w, hh] = [i * BAY + post / 2, y + h * 0.2, BAY - post, h * 0.62];
      lattice(x0, y0, w, hh, 15, [0.33, 0.68]);
      lit.push({ x: x0, y: y0, w, h: hh, strong: 0.8 });
      atOnce(boarding(x0, y0 + hh, w, h * 0.18, 13, ['#6b4c39', '#5b4031', '#775642'], 'upright'));
      under(x0, y0 + hh, w, h * 0.1, 0.55);
      line(x0, y0 + hh, x0 + w, y0 + hh, 1.4);
    };
    const open = (i: number, dye: string) => {
      const [x0, y0, w, hh] = [i * BAY + post / 2, y + h * 0.17, BAY - post, h * 0.66];
      fade(x0, y0, w, hh, '#150e12', '#96693e', false, [0.5, '#3d271d']);
      // (The back of the room: a chest with its drawers, a screen.)
      box(x0 + w * between(0.08, 0.5), y0 + hh * 0.4, w * 0.36, hh * 0.3, 'rgba(120,80,48,.36)', 0.8, 'rgba(20,12,10,.6)');
      // What is for sale, on two shelves: jars, rolls of cloth, boxes. No two shops alike. Each is lit from the street.
      for (const shelf of [0.68, 0.98]) {
        const sy = y0 + hh * shelf;
        for (let x = x0 + 3; x < x0 + w - 8; ) {
          const wide = between(5, 11);
          const tall = between(6, 14);
          const fill = one(['#c8945a', '#e6d2a6', '#86503a', '#66899a', '#d4ae60', '#ab5f4a']);
          if (rand() < 0.4) {
            const round = g.createLinearGradient(x, 0, x + wide, 0);
            round.addColorStop(0, fill);
            round.addColorStop(0.45, fill);
            round.addColorStop(1, '#3a2420');
            g.fillStyle = round;
            g.beginPath();
            g.ellipse(x + wide / 2, sy - tall / 2, wide / 2, tall / 2, 0, 0, 7);
            g.fill();
            g.strokeStyle = 'rgba(32,22,20,.8)';
            g.lineWidth = 0.8;
            g.stroke();
          } else {
            box(x, sy - tall, wide, tall, fill, 0.8, 'rgba(32,22,20,.8)');
            fade(x, sy - tall, wide, tall, 'rgba(255,240,210,.25)', 'rgba(30,16,20,.4)');
          }
          x += wide + between(1, 4);
        }
        timber(x0, sy - 0.5, w, 3.2, '#6b4a34', 0.7);
        under(x0, sy + 2.7, w, 8, 0.6);
      }
      lit.push({ x: x0, y: y0 + hh * 0.3, w, h: hh * 0.7, strong: 0.85 });
      deepen(x0, y0, w, hh, 0.7, 9);
      // The curtain: four cloths side by side, each with its folds and a pale band along its foot, and the dark behind it.
      const long = hh * 0.4;
      under(x0, y0 + long, w, 12, 0.7);
      for (let k = 0; k < 4; k++) {
        const [cx, cw] = [x0 + (w * k) / 4, w / 4 - 0.8];
        const drop = long + (k % 2) * 1.4;
        box(cx + 0.4, y0, cw, drop, dye, 0);
        g.fillStyle = 'rgba(244,234,208,.86)';
        g.fillRect(cx + 0.4, y0 + long * 0.74, cw, 2.8);
        fade(cx + 0.4, y0, cw, drop, 'rgba(255,250,235,.2)', 'rgba(14,10,40,.4)', true, [between(0.3, 0.55), 'rgba(14,10,40,0)']);
        const fold = cx + cw * between(0.35, 0.6);
        fade(fold, y0, 4, drop, 'rgba(14,10,40,.32)', 'rgba(14,10,40,0)', true);
        fade(cx, y0, cw, drop, 'rgba(14,10,40,.42)', 'rgba(14,10,40,0)', false, [0.5, 'rgba(14,10,40,.05)']);
        g.strokeStyle = 'rgba(24,18,28,.8)';
        g.lineWidth = 0.9;
        g.strokeRect(cx + 0.4, y0, cw, drop);
      }
      // The step up into the shop.
      timber(x0, y0 + hh, w, h * 0.09, '#8a6a4e', 1);
      box(x0, y0 + hh + h * 0.09, w, h * 0.08, '#3a2b25', 0);
      under(x0, y0 + hh + h * 0.09, w, h * 0.08, 0.6);
    };
    for (let i = 0; i < 12; i++) {
      bay('plaster', 0, i, y, h * 0.2, 1, 0, 0.27);
      const kind = SHOPS[i];
      const [x0, w] = [i * BAY + post / 2, BAY - post];
      if (kind === 'l') window(i);
      else if (kind === 'o') open(i, dyes[(i * 3 + 1) % 5]);
      else {
        bay(kind === 's' ? 'shoji' : 'door', 0, i, y, h, kind === 's' ? 0.67 : 1);
        if (kind === 's') lit.push({ x: x0, y: y + h * 0.28, w, h: h * 0.5, strong: 1 });
        else fade(x0, y + h * 0.2, w, h * 0.8, 'rgba(40,22,20,.5)', 'rgba(60,34,26,.12)');
        deepen(x0, y + h * 0.2, w, h * 0.7, kind === 's' ? 0.42 : 0.6, 7);
      }
      timber(i * BAY, y + h * 0.16, BAY, h * 0.045, '#6a4b37');
      yield;
    }
    posts(y, h, 0, 12, 'rgba(40,24,18,.22)');
    box(0, y, WIDE, h * 0.05, '#54402f', 1);
  }
  yield;

  // ---- White storehouses.
  {
    const { y, h } = ROWS.store;
    yield* washing(0, y, WIDE, h, '#efe9db', ['rgba(214,202,180,.2)', 'rgba(255,252,244,.24)', 'rgba(196,190,186,.14)'], 420);
    const foot = h * 0.27;
    const head = y + h - foot;
    // Dark tiles set on their corners, each its own dark, and the net of thick white plaster over their joints.
    box(0, head, WIDE, foot, '#4b4e55', 0);
    const net = BAY / 5;
    g.save();
    g.beginPath();
    g.rect(0, head, WIDE, foot);
    g.clip();
    for (let x = -net * 3; x < WIDE + net; x += net / 2) for (let k = 0; k < 6; k++) if (rand() < 0.5) {
      const [mx, my] = [x, head + (k * net) / 2];
      g.fillStyle = one(['rgba(24,24,36,.5)', 'rgba(132,140,152,.4)', 'rgba(96,84,76,.4)']);
      g.beginPath();
      g.moveTo(mx, my - net / 2);
      g.lineTo(mx + net / 2, my);
      g.lineTo(mx, my + net / 2);
      g.lineTo(mx - net / 2, my);
      g.fill();
    }
    yield;
    for (const [off, wide, ink] of [[1.5, 3, 'rgba(22,18,30,.55)'], [0, 2.7, '#d8d2c4'], [-0.7, 0.9, '#f7f2e6']] as Array<[number, number, string]>)
      for (let x = -net * 3; x < WIDE + net * 3; x += net) {
        line(x, head + off, x + foot, y + h + off, wide, ink);
        line(x + foot, head + off, x, y + h + off, wide, ink);
      }
    g.restore();
    yield;
    box(0, head - 3.5, WIDE, 4, '#f6f0e2', 0);
    under(0, head + 0.5, WIDE, 7, 0.55);
    line(0, head + 0.5, WIDE, head + 0.5, 1.1);
    line(0, head - 3.5, WIDE, head - 3.5, 0.7, THIN);
    for (let i = 0; i < 12; i++) {
      const mid = (i + 0.5) * BAY;
      if (i % 4 === 2) {
        // The door: a thick frame in steps, two iron leaves.
        const [w, hh] = [BAY * 0.62, h * 0.62];
        runs(mid - w / 2 - 8, y + h - hh - 5, w + 16, h * 0.2);
        box(mid - w / 2 - 6, y + h - hh - 6, w + 12, hh + 6, '#f6f1e6', 1.3);
        box(mid - w / 2 - 2.5, y + h - hh - 2.5, w + 5, hh + 2.5, '#c3b9a8', 0.8, THIN);
        under(mid - w / 2 - 2.5, y + h - hh - 2.5, w + 5, 6, 0.5);
        for (const s of [0, 1]) {
          const x0 = mid - w / 2 + (s * w) / 2;
          box(x0, y + h - hh, w / 2, hh, s ? '#393539' : '#444045', 0);
          fade(x0, y + h - hh, w / 2, hh, 'rgba(180,170,170,.2)', 'rgba(10,8,16,.4)', true);
        }
        g.strokeStyle = INK;
        g.lineWidth = 1.4;
        g.strokeRect(mid - w / 2, y + h - hh, w, hh);
        line(mid, y + h - hh, mid, y + h, 1.4);
        for (const t of [0.2, 0.5, 0.8]) {
          line(mid - w / 2, y + h - hh * t, mid + w / 2, y + h - hh * t, 2.2, '#17151a');
          line(mid - w / 2, y + h - hh * t - 1, mid + w / 2, y + h - hh * t - 1, 0.7, 'rgba(190,180,176,.5)');
        }
        deepen(mid - w / 2, y + h - hh, w, hh, 0.65, 5);
        for (const s of [-1, 1]) {
          g.fillStyle = '#d0a45e';
          g.beginPath();
          g.arc(mid + s * 5, y + h - hh * 0.42, 2.1, 0, 7);
          g.fill();
        }
      } else if (i % 2 === 0) {
        // A small window with its two thick shutters open.
        const [w, hh, wy] = [BAY * 0.24, h * 0.15, y + h * 0.27];
        runs(mid - w * 1.3, wy + hh, w * 2.6, h * 0.24);
        for (const s of [-1, 1]) {
          const sx = mid + (s < 0 ? -w * 1.35 : w * 0.5);
          under(sx - 1, wy + hh + 2, w * 0.85 + 3, 6, 0.4);
          box(sx, wy - 2, w * 0.85, hh + 4, s < 0 ? '#fbf6ea' : '#d9d0c2', 1.2);
        }
        box(mid - w / 2, wy, w, hh, '#1d1617', 1.2);
        for (const t of [0.3, 0.55, 0.8]) line(mid - w / 2 + w * t, wy, mid - w / 2 + w * t, wy + hh, 1.4, '#8f7b63');
        under(mid - w / 2, wy, w, hh * 0.7, 0.6);
        box(mid - w * 0.95, wy - 7, w * 1.9, 4, '#4b4e55', 1);
        line(mid - w * 0.95, wy - 6.4, mid + w * 0.95, wy - 6.4, 0.9, 'rgba(210,216,226,.6)');
        under(mid - w * 0.95, wy - 3, w * 1.9, 6, 0.5);
      } else if (i % 4 === 1) {
        line(i * BAY, y + h * 0.1, i * BAY, head - 3, 0.6, 'rgba(120,112,104,.5)');
        runs(i * BAY + 4, y + h * 0.05, BAY - 8, h * 0.34);
      } else bare(mid + between(-8, 8), head - between(12, 22), 6);
      if (i % 4 === 3) yield;
    }
  }
  yield;

  // ---- The samurai's long house and gate, and the temple's gate.
  {
    const { y, h } = ROWS.nagaya;
    yield* washing(0, y, BAY * 6, h * 0.5, '#ebe3d0', ['rgba(200,188,165,.4)', 'rgba(250,246,236,.5)'], 70);
    yield* boarding(0, y + h * 0.48, BAY * 6, h * 0.42, BAY / 7, ['#3f3530', '#332b29', '#4b3f38', '#3a302c', '#564840'], 'upright');
    timber(0, y + h * 0.455, BAY * 6, h * 0.04, '#64503f');
    under(0, y + h * 0.495, BAY * 6, h * 0.1, 0.55);
    stones(0, y + h * 0.9, BAY * 6, h * 0.1);
    yield;
    for (const i of [0, 2, 4, 5]) {
      // A window of thick bars that stands out from the wall.
      const [x0, w] = [i * BAY + BAY * 0.2, BAY * 0.6];
      under(x0 - 1, y + h * 0.47, w + 4, h * 0.09, 0.6);
      timber(x0, y + h * 0.2, w, h * 0.27, '#54402f', 1.3);
      fade(x0 + 3, y + h * 0.23, w - 6, h * 0.21, '#8a6a42', '#d6b478');
      lit.push({ x: x0 + 3, y: y + h * 0.23, w: w - 6, h: h * 0.21, strong: 0.7 });
      for (let k = 0; k < 6; k++) {
        const x = x0 + 5 + (k * (w - 12)) / 5;
        box(x, y + h * 0.23, 2.8, h * 0.21, '#4a372c', 0);
        line(x + 0.4, y + h * 0.24, x + 0.4, y + h * 0.44, 0.7, 'rgba(226,186,136,.4)');
      }
      deepen(x0 + 3, y + h * 0.23, w - 6, h * 0.21, 0.55, 3);
    }
    posts(y, h * 0.5, 0, 6, 'rgba(30,20,18,.35)');
    yield;

    function* gate(x0: number, w: number, woods: string[], dark: string, metal: string, open: number): Steps<void> {
      const beam = h * 0.12;
      const door = w * open;
      const [dx, dy] = [x0 + (w - door) / 2, y + h * 0.24];
      yield* boarding(dx, dy, door, h * 0.76, 9, woods, 'upright');
      const n = Math.round(door / 9);
      line(dx + door / 2, dy, dx + door / 2, y + h, 2);
      for (const t of [0.12, 0.45, 0.8]) {
        const by = dy + h * 0.76 * t;
        timber(dx, by, door, 5.4, dark, 0.8);
        under(dx, by + 5.4, door, 5, 0.5);
        for (let k = 0; k < n; k++) {
          g.fillStyle = metal;
          g.beginPath();
          g.arc(dx + (door * (k + 0.5)) / n, by + 2.6, 1.6, 0, 7);
          g.fill();
        }
      }
      deepen(dx, dy, door, h * 0.76, 0.75, 9);
      for (const px of [x0, dx - 7, dx + door - 3, x0 + w - 9]) timber(px, y, 10, h, dark, 1.3);
      timber(x0, y + h * 0.1, w, beam, dark, 1.4);
      under(x0, y + h * 0.22, w, h * 0.12, 0.6);
    }
    wash(BAY * 6, y, BAY * 2, h, '#5b4a3e', ['rgba(40,30,26,.4)', 'rgba(120,98,80,.3)'], 16);
    yield* gate(BAY * 6, BAY * 2, ['#6e5543', '#7b604b', '#604a3b', '#745a47'], '#463429', '#1e1a1a', 0.78);
    yield;
    wash(BAY * 8, y, BAY * 4, h, '#ebe0c8', ['rgba(200,184,150,.4)', 'rgba(250,244,230,.5)'], 30);
    for (const i of [8, 11]) {
      const x0 = i * BAY + BAY * 0.28;
      runs(x0, y + h * 0.7, BAY * 0.5, h * 0.12);
      box(x0, y + h * 0.3, BAY * 0.5, h * 0.4, '#5f7d57', 1.2);
      for (let k = 1; k < 9; k++) {
        const x = x0 + (BAY * 0.5 * k) / 9;
        line(x, y + h * 0.3, x, y + h * 0.7, 1.6, '#2b3a2b');
        line(x + 1.4, y + h * 0.3, x + 1.4, y + h * 0.7, 0.7, 'rgba(178,206,160,.5)');
      }
      deepen(x0, y + h * 0.3, BAY * 0.5, h * 0.4, 0.6, 4);
    }
    yield* gate(BAY * 9, BAY * 2, ['#8c4b3b', '#9a5442', '#7b4034'], '#7a3328', '#d8a95f', 0.76);
    for (const x of [BAY * 8, BAY * 12 - 9]) timber(x, y, 9, h, '#8b3a2e', 1.3);
    for (const t of [0.02, 0.8]) {
      timber(BAY * 8, y + h * t, BAY * 4, h * 0.05, '#8b3a2e', 1.2);
      under(BAY * 8, y + h * (t + 0.05), BAY * 4, 7, 0.4);
    }
    for (let k = 0; k < 16; k++) box(BAY * 8 + (k + 0.25) * (BAY / 4), y + h * 0.07, BAY / 8, h * 0.05, k % 2 ? '#a04636' : '#e2cb92', 0.8);
  }
  yield;

  // ---- Upper floors.
  {
    const { y, h } = ROWS.lattice;
    yield* washing(0, y, WIDE, h, '#e4d3ac', ['rgba(196,172,130,.4)', 'rgba(248,240,216,.5)'], 150);
    for (let i = 0; i < 12; i++) {
      const x0 = i * BAY;
      if (slats(i)) {
        runs(x0 + BAY * 0.12, y + h * 0.77, BAY * 0.76, h * 0.12);
        lattice(x0 + BAY * 0.12, y + h * 0.2, BAY * 0.76, h * 0.56, 12, [0.46]);
        lit.push({ x: x0 + BAY * 0.12, y: y + h * 0.2, w: BAY * 0.76, h: h * 0.56, strong: 0.85 });
        timber(x0 + BAY * 0.1, y + h * 0.75, BAY * 0.8, 3.4, '#6b4b36', 1);
      } else {
        // Slots in thick plaster, round at the ends: one lip of each in the light, and it is dark inside.
        for (let k = 0; k < 6; k++) {
          const x = x0 + BAY * 0.17 + k * BAY * 0.12;
          g.fillStyle = 'rgba(255,250,232,.75)';
          g.beginPath();
          g.roundRect(x + 1.6, y + h * 0.28, 4.6, h * 0.4, 2.3);
          g.fill();
          g.fillStyle = '#241a1c';
          g.strokeStyle = INK;
          g.lineWidth = 0.9;
          g.beginPath();
          g.roundRect(x, y + h * 0.27, 4.6, h * 0.4, 2.3);
          g.fill();
          g.stroke();
          fade(x + 0.6, y + h * 0.42, 3.4, h * 0.24, 'rgba(150,104,66,0)', 'rgba(150,104,66,.55)');
        }
        runs(x0 + BAY * 0.16, y + h * 0.68, BAY * 0.7, h * 0.2);
        if (i % 6 === 2) bare(x0 + BAY * 0.84, y + h * 0.78, 6);
      }
      if (i % 3 === 2) yield;
    }
    posts(y, h, 0, 12);
    timber(0, y + h * 0.88, WIDE, h * 0.12, '#694d38');
    box(0, y, WIDE, h * 0.08, '#54402f', 1);
  }
  yield;
  {
    const { y, h } = ROWS.paper;
    for (let i = 0; i < 12; i++) {
      const [x0, w] = [i * BAY + post / 2, BAY - post];
      if (blind(i)) {
        bay('plaster', 0, i, y, h, 1, 0, 0.72);
        under(x0, y + h * 0.28, w, h * 0.2, 0.45);
        runs(x0, y + h * 0.34, w, h * 0.3);
      } else {
        bay('shoji', 0, i, y, h * 0.86, 0.67, 0.02, 0.76);
        lit.push({ x: x0, y: y + h * 0.24, w, h: h * 0.62, strong: 1 });
        deepen(x0, y + h * 0.24, w, h * 0.62, 0.45, 6);
      }
      yield;
    }
    posts(y, h);
    // The rail of the gallery in front of them, and what lies in its shade.
    const rail = y + h * 0.72;
    fade(0, rail, WIDE, h * 0.24, 'rgba(34,22,36,.5)', 'rgba(34,22,36,.24)');
    for (let x = BAY / 12; x < WIDE; x += BAY / 6) {
      box(x - 1.4, rail, 2.8, h * 0.24, '#6b4833', 0);
      line(x - 0.9, rail, x - 0.9, rail + h * 0.24, 0.8, 'rgba(236,190,140,.5)');
      line(x + 1.6, rail, x + 1.6, rail + h * 0.24, 0.7, 'rgba(24,14,16,.7)');
    }
    timber(0, rail - 2.4, WIDE, 5, '#86593f', 1.2);
    timber(0, y + h * 0.94, WIDE, h * 0.06, '#5f4030', 1);
    box(0, y, WIDE, h * 0.07, '#54402f', 1);
  }
  yield;

  // ---- Weathered boards.
  {
    const { y, h } = ROWS.boards;
    yield* boarding(0, y, BAY * 9, h, h / 8, ['#978876', '#8a7a69', '#a3937f', '#7f7164', '#93806a', '#8b8480', '#a08a6e'], 'courses');
    for (let i = 0; i < 9; i++) {
      if (i % 4 === 1) {
        bay('door', 0, i, y + h * 0.16, h * 0.84, 1, 0.26, 1);
        fade(i * BAY, y + h * 0.16, BAY, h * 0.84, 'rgba(40,22,20,.46)', 'rgba(60,34,26,.1)');
        deepen(i * BAY + post / 2, y + h * 0.16, BAY - post, h * 0.84, 0.6, 8);
        timber(i * BAY, y + h * 0.125, BAY, 5, '#74604f');
      } else if (i % 4 === 3) {
        const x0 = i * BAY + BAY * 0.25;
        under(x0 - 2, y + h * 0.56, BAY * 0.5 + 4, 8, 0.5);
        lattice(x0, y + h * 0.3, BAY * 0.5, h * 0.26, 6, []);
        lit.push({ x: x0, y: y + h * 0.3, w: BAY * 0.5, h: h * 0.26, strong: 0.8 });
        timber(x0 - 2, y + h * 0.27, BAY * 0.5 + 4, 3.6, '#75604e', 1);
      }
    }
    posts(y, h, 0, 9, 'rgba(140,132,122,.36)');
    yield;

    // Half a gable: plaster between beams, under the slope that is the diagonal of this piece.
    const [x0, w] = [BAY * 9, BAY * 3];
    yield* washing(x0, y, w, h, '#ecdcb8', ['rgba(200,178,136,.4)', 'rgba(250,242,218,.5)', 'rgba(170,140,104,.2)'], 60);
    // (The slots that let the smoke out, close up under the ridge.)
    box(x0 + w * 0.8, y + h * 0.34, w * 0.2, h * 0.2, '#241a1a', 1.2);
    for (let k = 0; k < 5; k++) box(x0 + w * (0.815 + k * 0.038), y + h * 0.34, 4, h * 0.2, '#8a6a4c', 0.6);
    under(x0 + w * 0.8, y + h * 0.34, w * 0.2, h * 0.14, 0.6);
    const beam = (bx: number, by: number, bw: number, bh: number) => {
      if (bw > bh) (under(bx, by + bh, bw, 9, 0.42), runs(bx, by + bh, bw, h * 0.16));
      timber(bx, by, bw, bh, '#66493a', 1.1);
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
    for (const [wide, ink] of [[56, 'rgba(30,22,46,.16)'], [38, 'rgba(30,22,46,.2)'], [22, 'rgba(30,22,46,.28)'], [10, 'rgba(30,22,46,.34)'], [3, INK]] as Array<[number, string]>) line(x0, y + h, x0 + w, y, wide, ink);
  }
  yield;

  // ---- Long walls.
  {
    const { y, h } = ROWS.plasterWall;
    yield* washing(0, y, WIDE, h * 0.62, '#f1ebdc', ['rgba(214,204,182,.2)', 'rgba(255,253,246,.24)', 'rgba(190,186,180,.14)'], 260);
    for (let k = 0; k < 9; k++) runs(rand() * WIDE, y + h * 0.06, between(30, 80), h * 0.44, k % 3 ? '110,96,84' : '92,60,38');
    for (let k = 0; k < 3; k++) bare((k + between(0.2, 0.8)) * (WIDE / 3), y + h * between(0.4, 0.48), 5);
    yield* boarding(0, y + h * 0.56, WIDE, h * 0.3, BAY / 6, ['#4b4039', '#3d3430', '#594c43', '#443a36', '#65564a'], 'upright');
    timber(0, y + h * 0.535, WIDE, 3.8, '#6d5a4b', 0.9);
    under(0, y + h * 0.535 + 3.8, WIDE, 6, 0.55);
    stones(0, y + h * 0.86, WIDE, h * 0.14);
  }
  yield;
  {
    const { y, h } = ROWS.templeWall;
    yield* washing(0, y, WIDE, h, '#d2a45a', ['rgba(170,118,56,.38)', 'rgba(236,200,128,.42)'], 170);
    for (const t of [0.2, 0.34, 0.48, 0.62, 0.76]) {
      g.fillStyle = 'rgba(250,240,214,.94)';
      g.fillRect(0, y + h * t, WIDE, 2.8);
      g.fillStyle = 'rgba(90,50,30,.38)';
      g.fillRect(0, y + h * t + 2.8, WIDE, 1.2);
    }
    for (let k = 0; k < 9; k++) runs(rand() * WIDE, y + h * 0.05, between(30, 90), h * 0.6, '96,58,30');
    stones(0, y + h * 0.87, WIDE, h * 0.13);
    for (let i = 0; i <= 12; i += 2) {
      const x = i * BAY - post / 2;
      g.drawImage(kit.post, x, y, post, h * 0.88);
      fade(x, y, post, h * 0.88, 'rgba(255,220,170,.22)', 'rgba(24,14,18,.4)', true, [0.45, 'rgba(120,80,50,0)']);
    }
  }
  yield;

  // ---- Roofs, each from its lower edge up to its ridge. Rows of tiles have a light lower lip and lie in the shade of the
  // row above; no two are quite of a colour, and here and there a few have been laid new.
  {
    const { y, h } = ROWS.tile;
    const cap = 8;
    box(0, y, WIDE, h, '#c2c2c2', 0);
    const courses = 10;
    const deep = (h - cap) / courses;
    const pan = 16;
    const TONES = ['#c9c9c7', '#bcbdc0', '#d2d1cc', '#b3b5ba', '#c4c0b6', '#acaeb4', '#dad8d0'];
    /** Patches laid new, or old: where, how large, and how much paler or darker. */
    const patches = Array.from({ length: 13 }, () => [rand() * WIDE, y + cap + rand() * (h - cap), between(16, 60), between(10, 24), rand() < 0.45 ? 'rgba(246,248,255,.3)' : 'rgba(46,44,58,.26)'] as const);
    for (let k = 0; k < courses; k++) {
      const cy = y + cap + k * deep;
      for (let x = -pan; x < WIDE; x += pan) {
        // (Three alike and then another: tiles were burnt by the basket.)
        box(x + 3, cy, pan - 6, deep, TONES[Math.floor(rand() * rand() * TONES.length)], 0);
        for (const [px, py, pw, ph, tone] of patches) if (Math.abs(x + 8 - px) < pw * between(0.8, 1.1) && Math.abs(cy + 4 - py) < ph) box(x + 3, cy, pan - 6, deep, tone, 0);
      }
      fade(0, cy, WIDE, deep, 'rgba(30,28,44,.66)', 'rgba(255,255,255,.3)', false, [0.55, 'rgba(30,28,44,.05)']);
      line(0, cy, WIDE, cy, 0.9, 'rgba(30,28,40,.8)');
      yield;
    }
    // The round tiles that cover the joints, running up the slope: light on one side and dark on the other, each with its lip.
    for (let x = 0, n = 0; x <= WIDE; x += pan, n++) {
      for (let k = 0; k < courses; k++) box(x - 3.2, y + cap + k * deep, 6.4, deep, TONES[Math.floor(rand() * rand() * TONES.length)], 0);
      fade(x - 3.2, y + cap, 6.4, h - cap, 'rgba(255,255,255,.34)', 'rgba(26,24,40,.62)', true, [0.42, 'rgba(120,120,130,0)']);
      fade(x + 3.2, y + cap, 3.6, h - cap, 'rgba(26,24,40,.5)', 'rgba(26,24,40,0)', true);
      for (let k = 1; k < courses; k++) line(x - 3.2, y + cap + k * deep, x + 3.2, y + cap + k * deep, 0.8, 'rgba(30,28,40,.55)');
      if (n % 10 === 9) yield;
    }
    // (Lighter toward the ridge, where the sky reaches it and the rain washes it, and dark at the eave.)
    fade(0, y + cap, WIDE, h - cap, 'rgba(255,255,255,.14)', 'rgba(34,30,50,.34)', false, [0.4, 'rgba(120,120,130,0)']);
    // The ridge, three courses high, and the shade under it.
    fade(0, y, WIDE, cap - 1, '#dcdad4', '#8b8a8e');
    under(0, y + cap - 1, WIDE, 8, 0.6);
    line(0, y + 2.4, WIDE, y + 2.4, 0.9, 'rgba(30,30,40,.5)');
    line(0, y + 4.7, WIDE, y + 4.7, 0.9, 'rgba(30,30,40,.6)');
    line(0, y + cap - 0.6, WIDE, y + cap - 0.6, 1.6);
    line(0, y + h - 0.8, WIDE, y + h - 0.8, 1.8);
  }
  yield;
  {
    const { y, h } = ROWS.shingle;
    box(0, y, WIDE, h, '#8f8478', 0);
    const courses = 8;
    const deep = h / courses;
    const TONES = ['#cfc3b2', '#bfb2a2', '#dbcfbd', '#b0a598', '#c8b49a', '#a89f98', '#e4d6bf', '#998d82'];
    for (let k = 0; k < courses; k++) {
      const cy = y + k * deep;
      for (let x = -between(0, 10); x < WIDE; ) {
        const wide = between(6, 15);
        box(x, cy, wide, deep, one(TONES), 0);
        // (Many have lifted a little at the foot, or slipped down over the next.)
        if (rand() < 0.16) (box(x, cy + deep - 1.6, wide, 3.2, one(TONES), 0), line(x, cy + deep + 1.6, x + wide, cy + deep + 1.6, 0.9, 'rgba(30,20,24,.8)'));
        line(x, cy, x, cy + deep, 0.8, 'rgba(44,32,30,.6)');
        x += wide;
      }
      fade(0, cy, WIDE, deep, 'rgba(32,22,34,.7)', 'rgba(255,244,222,.26)', false, [0.5, 'rgba(32,22,34,.04)']);
      line(0, cy, WIDE, cy, 1, 'rgba(34,24,26,.85)');
      yield;
    }
    fade(0, y, WIDE, h, 'rgba(255,250,235,.12)', 'rgba(36,26,44,.36)', false, [0.4, 'rgba(130,120,110,0)']);
    // Poles laid along it, and river stones on the poles, each with the dark it lays on the roof.
    for (const t of [0.24, 0.56, 0.88]) {
      const py = y + h * t;
      under(0, py + 2.4, WIDE, 4, 0.6);
      timber(0, py, WIDE, 2.8, '#9a8069', 0.7);
      for (let x = between(4, 30); x < WIDE - 8; x += between(24, 56)) {
        const [rx, ry] = [between(3.6, 6), between(2.6, 3.8)];
        g.fillStyle = 'rgba(30,20,34,.5)';
        g.beginPath();
        g.ellipse(x + 0.8, py + 2.6, rx * 1.1, ry, 0, 0, 7);
        g.fill();
        g.fillStyle = one(['#b4b3ae', '#9c9ba0', '#c8c1b2']);
        g.strokeStyle = INK;
        g.lineWidth = 0.9;
        g.beginPath();
        g.ellipse(x, py + 0.6, rx, ry, 0, 0, 7);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255,252,240,.55)';
        g.beginPath();
        g.ellipse(x - rx * 0.2, py - 0.5, rx * 0.5, ry * 0.36, 0, 0, 7);
        g.fill();
      }
      yield;
    }
    timber(0, y, WIDE, 5, '#a8998a', 1);
    under(0, y + 5, WIDE, 7, 0.5);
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
    // (Layers of straw: each a soft step, darker under its own edge, and the whole darker toward the thick eave.)
    for (const t of [0.34, 0.56, 0.78]) {
      for (let x = 0; x < WIDE; x += 32) fade(x, y + h * t + between(-2, 2), 32, 7, 'rgba(56,38,34,.4)', 'rgba(56,38,34,0)');
    }
    fade(0, y, WIDE, h, 'rgba(255,246,214,.2)', 'rgba(44,30,40,.44)', false, [0.4, 'rgba(120,100,70,0)']);
    // The ridge: a thick roll, tied down with bamboo.
    timber(0, y, WIDE, h * 0.13, '#a08d6b', 1.2);
    under(0, y + h * 0.13, WIDE, 9, 0.55);
    for (let x = 6; x < WIDE; x += 21) timber(x, y - 0.5, 4.4, h * 0.17, '#6d5a42', 0.8);
    line(0, y + h - 0.8, WIDE, y + h - 0.8, 1.6);
  }
  yield;

  // ---- Edges and cloth.
  {
    const { y, h } = ROWS.trim;
    const m = PX;
    timber(0, y, 4 * m, h, '#76593f', 0);
    line(0, y + 1, 4 * m, y + 1, 2);
    line(0, y + h - 1, 4 * m, y + h - 1, 2.8);
    yield;
    // Rafters, dark boards between them, darkest at the wall.
    wash(4 * m, y, 4 * m, h, '#5f4636', ['rgba(40,28,24,.4)', 'rgba(110,84,64,.35)'], 16);
    for (let k = 0; k < 16; k++) {
      const x = (4 + (k + 0.32) / 4) * m;
      fade(x + 4.4, y, 4, h, 'rgba(18,12,18,.7)', 'rgba(18,12,18,0)', true);
      box(x, y, 4.6, h, '#b28c69', 0.8);
      fade(x, y, 4.6, h, 'rgba(255,226,180,.3)', 'rgba(30,16,16,.4)', true);
    }
    fade(4 * m, y, 4 * m, h, 'rgba(26,18,32,0)', 'rgba(26,18,32,.8)', false, [0.4, 'rgba(26,18,32,.3)']);
    // The round ends of the tiles: a lit brow, a rim and a boss.
    fade(8 * m, y, 8 * m, h, '#8d929b', '#5b5f6a');
    for (let x = 8 * m + 8; x < 16 * m; x += 16) {
      const round = g.createLinearGradient(0, y, 0, y + h);
      round.addColorStop(0.1, '#e4e6ea');
      round.addColorStop(0.9, '#8b8f9a');
      g.fillStyle = round;
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, y + h * 0.45, 5.8, h * 0.37, 0, 0, 7);
      g.fill();
      g.stroke();
      g.strokeStyle = 'rgba(40,38,50,.6)';
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(x, y + h * 0.45, 3.2, h * 0.2, 0, 0, 7);
      g.stroke();
    }
    line(8 * m, y + h - 1.5, 16 * m, y + h - 1.5, 3);
    yield;
    wash(16 * m, y, 4 * m, h, '#a8926c', ['rgba(110,90,60,.5)', 'rgba(210,190,146,.4)'], 24);
    for (let x = 16 * m; x < 20 * m; x += between(1.5, 4)) line(x, y + between(0, 8), x + between(-2, 2), y + h, 0.8, 'rgba(60,46,32,.6)');
    fade(16 * m, y, 4 * m, h, 'rgba(255,240,200,.24)', 'rgba(36,22,30,.6)', false, [0.4, 'rgba(100,80,60,0)']);
    line(16 * m, y + h - 1.5, 20 * m, y + h - 1.5, 3);
    // Cloth: six strips, each with a fold or two, darker where it hangs from and paler at its foot.
    box(20 * m, y, 4 * m, h, '#f7f2e6', 0);
    for (let k = 0; k < 6; k++) {
      const [x, w] = [20 * m + (k * 4 * m) / 6, (4 * m) / 6];
      fade(x, y, w, h, 'rgba(255,255,255,.2)', 'rgba(40,34,80,.42)', true, [0.5, 'rgba(40,34,80,.02)']);
      fade(x + w * between(0.25, 0.45), y, 6, h, 'rgba(40,34,80,.3)', 'rgba(40,34,80,0)', true);
    }
    fade(20 * m, y, 4 * m, h, 'rgba(40,34,80,.4)', 'rgba(40,34,80,0)', false, [0.45, 'rgba(40,34,80,.06)']);
    for (let k = 0; k <= 6; k++) line(20 * m + (k * 4 * m) / 6, y + (k % 6 ? h * 0.12 : 0), 20 * m + (k * 4 * m) / 6, y + h, 1.6);
    line(20 * m, y + 1.5, 24 * m, y + 1.5, 3);
    line(20 * m, y + h - 1, 24 * m, y + h - 1, 2);
  }
  return lit;
}
