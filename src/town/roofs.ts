import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { toonMaterial } from '../look/toon';
import { boards, type WallKit } from './bays';
import type { RoofKind, TownBuilder } from './builder';

/**
 * The roofs of a post town. One thatch on a hundred buildings was the town's plainest fault: from the pass the roofs
 * are all that is seen of it. A town on a mountain highway had three, and each is a different shape against the sky:
 *
 *   - THATCH on the farmhouses, the sheds and the oldest houses: thick, steep, the owner's own drawing (builder.ts).
 *   - BOARDS WEIGHTED WITH STONES on the row houses and the shops: rows of grey shingle boards, low and thin, held
 *     down by poles laid along them and lines of river stones on the poles. The boards are the owner's own, from the
 *     foot of his walls (bays.ts), laid in courses and weathered grey.
 *   - DARK TILE on the storehouses, the inns and the merchants' houses, with a heavy ridge, an end tile standing at
 *     each end of it, and a ridge running down each hip or beside each gable.
 *
 * THE TILES ARE A STAND-IN. The owner has been asked for a square of roof tiles (docs/town.md, "B. Roof tiles") and
 * has not drawn it yet. Until he does, `tileStandIn` paints one here, in code. When his picture is in
 * public/art/house as `tiles.jpg` (or .png, .webp), `loadRoofArt` finds it and every tiled roof wears it instead;
 * `shingles.jpg` does the same for the board roofs.
 *
 * Nothing here throws the town's dice. What varies from roof to roof (a little pitch, a little eave, where each stone
 * lies) comes from where the building stands.
 */

export type RoofCover = 'thatch' | 'boards' | 'tile';

/** How many metres of roof one picture covers, across and up the slope: the thatch's own (builder.ts). */
const SPAN = 3.2;
const TIMBER = 0x3d2c22;
/** The fired clay of a ridge, darker than the tiles under it. */
const RIDGE_TILE = 0x3d444f;

// ---- The owner's drawings, where he has made them.

const drawn: { tiles: HTMLCanvasElement | null; shingles: HTMLCanvasElement | null; light: boolean } = { tiles: null, shingles: null, light: false };
const KINDS = ['jpg', 'png', 'webp', 'jpeg'];

/**
 * Look in public/art/house for a drawn square of roof tiles (`tiles`) and of roof boards (`shingles`), as the thatch
 * is looked for (labs/house/pictures.ts): the development server says which files there are, and anywhere else each
 * kind of picture is a place to try. Neither is there yet, and then the roofs wear what is made here.
 */
export async function loadRoofArt(base: string, light = false): Promise<void> {
  drawn.light = light;
  const folder = `${base}art/house/`;
  let listed: string[] | null = null;
  if (import.meta.env.DEV) {
    try {
      const res = await fetch('/__art/house');
      if (res.ok) listed = (await res.json()) as string[];
    } catch {
      // (No such address: try each name instead.)
    }
  }
  await Promise.all(
    (['tiles', 'shingles'] as const).map(async (name) => {
      const places = listed ? listed.filter((file) => file.split('.')[0] === name).map((file) => `${folder}${file}?t=${Date.now()}`) : KINDS.map((kind) => `${folder}${name}.${kind}`);
      for (const url of places) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const blob = await res.blob();
          if (!(res.headers.get('content-type') ?? blob.type).startsWith('image/')) continue;
          const bitmap = await createImageBitmap(blob);
          const side = Math.min(light ? 1024 : 2048, Math.max(bitmap.width, bitmap.height));
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = side;
          canvas.getContext('2d')!.drawImage(bitmap, 0, 0, side, side);
          bitmap.close();
          drawn[name] = canvas;
          return;
        } catch {
          // (Not there, or not a picture: the next place.)
        }
      }
    })
  );
}

/** Whether each roof picture is the owner's or made here, for whoever wants to say so. */
export const roofArt = () => ({ tiles: drawn.tiles ? 'drawn' : 'stand-in', shingles: drawn.shingles ? 'drawn' : "the owner's boards, laid in courses" });

// ---- The pictures made here.

function dice(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * THE STAND-IN for the owner's roof tiles: a square that repeats, painted as his thatch is painted. Ten rows of dark
 * blue-grey pan tiles, each row's lower edge a little lighter over a line of ink, and between every two columns of
 * pans a round cover tile running up the slope, light on one side and dark on the other. Soft dabs of colour under
 * all of it, and a few spots of lichen. Everything drawn near an edge is drawn again across it.
 */
function tileStandIn(px: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const g = canvas.getContext('2d')!;
  const S = 512;
  g.scale(px / S, px / S);
  const rand = dice(7411);
  const pick = (list: string[]) => list[Math.floor(rand() * list.length)];
  /** Draw something at a spot, and again wherever it reaches over the tile's edge. */
  const each = (x: number, y: number, reach: number, draw: () => void) => {
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        if (x + ox < -reach || x + ox > S + reach || y + oy < -reach || y + oy > S + reach) continue;
        g.save();
        g.translate(x + ox, y + oy);
        draw();
        g.restore();
      }
    }
  };
  const blob = (r: number, squash: number, fill: string) => {
    const from = dice(1 + Math.floor(rand() * 9999));
    g.fillStyle = fill;
    g.beginPath();
    for (let k = 0; k <= 9; k++) {
      const a = (k / 9) * 6.2832;
      const rr = r * (0.8 + 0.34 * (k === 9 ? 0.5 : from()));
      g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr * squash);
    }
    g.fill();
  };
  g.fillStyle = 'rgb(88,97,110)';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const [x, y, r, fill] = [rand() * S, rand() * S, 26 + rand() * 60, pick(['rgba(70,80,96,.34)', 'rgba(110,118,128,.3)', 'rgba(82,88,104,.3)', 'rgba(98,108,116,.28)'])];
    each(x, y, r * 1.2, () => blob(r, 0.7, fill));
  }
  const rows = 10;
  const cell = S / rows;
  const wide = cell * 0.36;
  for (let row = 0; row < rows; row++) {
    const y0 = row * cell;
    const y1 = y0 + cell;
    // The pan tiles: lighter toward the lower edge of each row, where the rain has washed them.
    const wash = g.createLinearGradient(0, y0 + cell * 0.35, 0, y1);
    wash.addColorStop(0, 'rgba(150,160,170,0)');
    wash.addColorStop(1, 'rgba(150,160,170,.42)');
    g.fillStyle = wash;
    g.fillRect(0, y0, S, cell);
    // The shade the row above throws, and each pan's own curve: a dip of shadow in the middle of every pan.
    const shade = g.createLinearGradient(0, y0, 0, y0 + cell * 0.34);
    shade.addColorStop(0, 'rgba(24,26,38,.5)');
    shade.addColorStop(1, 'rgba(24,26,38,0)');
    g.fillStyle = shade;
    g.fillRect(0, y0, S, cell * 0.34);
    for (let col = 0; col < rows; col++) {
      const x = (col + 0.5) * cell;
      // The lower edge of a pan is a shallow curve, drawn in ink by hand: never quite the same twice.
      const sag = 2.2 + rand() * 1.6;
      g.strokeStyle = 'rgb(30,32,40)';
      g.lineWidth = 2.1 + rand() * 0.9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - cell / 2, y1 - 2.5 + (rand() - 0.5));
      g.quadraticCurveTo(x, y1 - 2.5 + sag, x + cell / 2, y1 - 2.5 + (rand() - 0.5));
      g.stroke();
      if (rand() < 0.3) {
        // A stroke or two of the brush on the pan.
        g.strokeStyle = pick(['rgba(160,168,176,.3)', 'rgba(56,62,76,.32)']);
        g.lineWidth = 1.4;
        g.beginPath();
        const sx = x - cell * 0.2 + rand() * cell * 0.4;
        g.moveTo(sx, y0 + cell * (0.35 + rand() * 0.2));
        g.lineTo(sx + (rand() - 0.5) * 3, y0 + cell * (0.7 + rand() * 0.2));
        g.stroke();
      }
    }
  }
  // The round cover tiles between the columns, row by row, each a little over the one below it.
  for (let row = rows - 1; row >= -1; row--) {
    for (let col = 0; col <= rows; col++) {
      const x = col * cell;
      const y0 = row * cell + 1.5;
      const y1 = y0 + cell + 2.5;
      const w = wide * (0.94 + rand() * 0.1);
      g.fillStyle = 'rgb(84,93,106)';
      g.beginPath();
      g.roundRect(x - w / 2, y0, w, y1 - y0, [2, 2, w * 0.42, w * 0.42]);
      g.fill();
      g.fillStyle = 'rgba(162,172,182,.6)';
      g.beginPath();
      g.roundRect(x - w * 0.34, y0 + 2, w * 0.26, y1 - y0 - 7, 3);
      g.fill();
      g.fillStyle = 'rgba(36,40,52,.55)';
      g.beginPath();
      g.roundRect(x + w * 0.14, y0 + 1, w * 0.32, y1 - y0 - 4, [1, 1, w * 0.3, 2]);
      g.fill();
      g.strokeStyle = 'rgb(28,30,38)';
      g.lineWidth = 1.7 + rand() * 0.7;
      g.beginPath();
      g.roundRect(x - w / 2, y0, w, y1 - y0, [2, 2, w * 0.42, w * 0.42]);
      g.stroke();
    }
  }
  for (let i = 0; i < 16; i++) {
    const [x, y, r] = [rand() * S, rand() * S, 5 + rand() * 9];
    const fill = pick(['rgba(150,160,124,.34)', 'rgba(170,176,150,.3)', 'rgba(128,140,110,.3)']);
    each(x, y, r * 1.3, () => blob(r, 0.8, fill));
  }
  return canvas;
}

/**
 * Roof boards, from the owner's own: the boards at the foot of his walls, laid in six courses up the slope, each
 * course moved along a little from the one below, and gone grey as wood does in the weather. The only thing the code
 * draws on them is what it draws on a wall under its eaves: the shade each course throws on the next, and its edge.
 */
function shingleTile(kit: WallKit, px: number): HTMLCanvasElement {
  const strip = boards(kit);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  const rand = dice(2203);
  const courses = 6;
  const high = px / courses;
  // (Twice across the tile, so the tile's own edges meet as the strip's do along a fence.)
  const across = px / 2;
  for (let i = 0; i < courses; i++) {
    const shift = Math.floor(rand() * across);
    for (let x = -shift; x < px; x += across) g.drawImage(strip, 0, 0, strip.width, strip.height, x, i * high, across + 1, high + 1);
  }
  const image = g.getImageData(0, 0, px, px);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    // Weathered: most of the brown goes, and what is left is a silver grey with the drawing's own light and dark.
    const luma = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    const grey = Math.min(255, luma * 1.22 + 10);
    d[i] += (grey * 0.98 - d[i]) * 0.74;
    d[i + 1] += (grey * 0.99 - d[i + 1]) * 0.74;
    d[i + 2] += (grey * 1.04 - d[i + 2]) * 0.74;
  }
  g.putImageData(image, 0, 0);
  for (let i = 0; i < courses; i++) {
    const y = i * high;
    const shade = g.createLinearGradient(0, y, 0, y + high * 0.36);
    shade.addColorStop(0, 'rgba(30,26,34,.62)');
    shade.addColorStop(0.4, 'rgba(30,26,34,.26)');
    shade.addColorStop(1, 'rgba(30,26,34,0)');
    g.fillStyle = shade;
    g.fillRect(0, y, px, high * 0.36);
    // The ends of the boards above: a line of ink that steps a little from board to board, as boards cut by hand do.
    g.strokeStyle = 'rgb(34,29,30)';
    g.lineWidth = Math.max(1.5, px / 190);
    g.lineJoin = 'round';
    g.beginPath();
    let step = (rand() - 0.5) * 2;
    const first = step;
    g.moveTo(0, y + 1 + first);
    for (let x = 0; x < px; ) {
      const run = px / 28 + rand() * (px / 22);
      x = Math.min(px, x + run);
      g.lineTo(x, y + 1 + step);
      step = x >= px - px / 20 ? first : (rand() - 0.5) * (px / 130);
      g.lineTo(x, y + 1 + step);
    }
    g.stroke();
  }
  // A little moss under the ends of a course here and there, where the wet stays longest.
  for (let i = 0; i < 9; i++) {
    const x = rand() * px;
    const y = (Math.floor(rand() * courses) + 0.12 + rand() * 0.2) * high;
    const r = px * (0.012 + rand() * 0.02);
    g.fillStyle = 'rgba(118,130,84,.3)';
    for (const ox of [-px, 0, px]) {
      g.beginPath();
      g.ellipse(x + ox, y, r * 2.2, r, 0, 0, 6.2832);
      g.fill();
    }
  }
  return canvas;
}

// ---- Which roof a building has.

/** What a kind of building is roofed with. A shop under a hipped roof is one of the town's oldest houses, and keeps its thatch. */
export function coverFor(name: string, roof: RoofKind): RoofCover {
  if (name === 'row house') return 'boards';
  if (name === 'shop') return roof === 'gable' ? 'boards' : 'thatch';
  if (name === 'inn' || name === 'storehouse' || name === "merchant's house") return 'tile';
  return 'thatch';
}

/** A number from 0 to 1 that is always the same for the same spot of ground. */
function spotChance(x: number, z: number, salt: number): number {
  let s = (Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(z * 100), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  s = Math.imul(s ^ (s >>> 15), s | 1);
  s ^= s + Math.imul(s ^ (s >>> 7), s | 61);
  return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
}

/**
 * The slope and the eave a building's roof really has. Boards weighted with stones lie low, or the stones would not
 * stay; tile is a little less steep than thatch. And no two builders set a roof quite alike: each is a few degrees
 * and a hand's width from the next, by where it stands.
 */
export function roofSet(cover: RoofCover, pitch: number, overhang: number, x: number, z: number): { pitch: number; overhang: number } {
  const lean = (spotChance(x, z, 11) - 0.5) * 2;
  const reach = (spotChance(x, z, 23) - 0.5) * 2;
  if (cover === 'boards') return { pitch: 23 + lean * 2.5, overhang: overhang + 0.12 + reach * 0.08 };
  if (cover === 'tile') return { pitch: pitch - 5 + lean * 2, overhang: overhang + reach * 0.06 };
  return { pitch: pitch + lean * 2.5, overhang: overhang + reach * 0.07 };
}

// ---- What a roof of boards or of tile is made of.

/** A roof's lines once its slopes are made: all in the roof's own place, its ridge along x. */
export interface RoofLines {
  kind: RoofKind;
  /** Half the eave rectangle: along the ridge, and across it. */
  long: number;
  short: number;
  /** The height of the roof's upper face at the eave, and how far it climbs to the ridge. */
  eave: number;
  rise: number;
  /** Half the ridge's length. */
  ridge: number;
  /** How much of the way up the ends slope in: 0 a gable, 1 a hip. */
  hipped: number;
  /** Whether it has a ridge at all (a skirt of roof round an upper storey has none). */
  cap: boolean;
}

export interface RoofWear {
  top: THREE.Material;
  edge: THREE.Material;
  /** How thick the roof is at its edge. */
  thick: number;
  /** Everything that lies on the slopes and along the ridge. Returns the height of the highest thing there. */
  crown(place: THREE.Matrix4, roof: RoofLines): number;
}

const kept = new WeakMap<TownBuilder, Map<string, THREE.Material>>();

function material(b: TownBuilder, key: string, make: () => THREE.Material): THREE.Material {
  const mine = kept.get(b) ?? kept.set(b, new Map()).get(b)!;
  let m = mine.get(key);
  if (!m) mine.set(key, (m = make()));
  return m;
}

/** A straight square piece from one point to another, its flat sides up and down as near as may be. */
function beam(from: number[], to: number[], wide: number, high: number): THREE.BufferGeometry {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const along = new THREE.Vector3(to[0], to[1], to[2]).sub(a);
  const long = along.length();
  const geo = new THREE.BoxGeometry(wide, high, long);
  const z = along.clone().divideScalar(long);
  const x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), z).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  geo.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.x + along.x / 2, a.y + along.y / 2, a.z + along.z / 2));
  return geo;
}

/**
 * A river stone lying on a roof: a low round lump of five sides, lit as a round thing and not as five flat faces.
 * Thirteen triangles, because there are a great many of them.
 */
function riverStone(wide: number, high: number, deep: number, turn: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const ring = (r: number, y: number) => Array.from({ length: 5 }, (_, k) => [Math.cos(turn + (k / 5) * 6.2832) * r * wide, y, Math.sin(turn + (k / 5) * 6.2832) * r * deep]);
  const foot = ring(0.5, 0);
  const brow = ring(0.33, high);
  for (let k = 0; k < 5; k++) {
    const n = (k + 1) % 5;
    pos.push(...foot[k], ...brow[k], ...brow[n], ...foot[k], ...brow[n], ...foot[n]);
  }
  for (let k = 1; k + 1 < 5; k++) pos.push(...brow[0], ...brow[k + 1], ...brow[k]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const normal = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const v = new THREE.Vector3(pos[i] / wide, pos[i + 1] / high + 0.35, pos[i + 2] / deep).normalize();
    normal.set([v.x, v.y, v.z], i);
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return geo;
}

/** What a roof of boards or of tile wears, and what lies on it. */
export function roofWear(b: TownBuilder, cover: 'boards' | 'tile'): RoofWear {
  const px = drawn.light ? 256 : 512;
  if (cover === 'boards') {
    const top = material(b, 'shingles', () => toonMaterial({ map: pictureTexture(drawn.shingles ?? shingleTile(b.kit, px), true), color: drawn.shingles ? 0xffffff : 0xdcd4ca, rimStrength: 0.1 }));
    const timber = b.flat(TIMBER, 0.08);
    // (Two greys the town already has: the kerbs' and the marker stones' on the road from the pass.)
    const stones = [b.flat(0x8b8680, 0.05, 0.1), b.flat(0x9a968e, 0.06)];
    return {
      top,
      edge: timber,
      thick: 0.13,
      crown(place, roof) {
        const e = place.elements;
        const rand = dice(1 + Math.floor(spotChance(e[12], e[14], 5) * 2147483000));
        const slope = Math.hypot(roof.short, roof.rise);
        // A pole along the roof every stride and a half or so up the slope, and on each pole a line of stones.
        const poles = Math.max(2, Math.round(slope / 1.45));
        for (const s of [1, -1]) {
          for (let k = 0; k < poles; k++) {
            const t = (k + 0.62) / (poles + 0.3);
            const y = roof.eave + t * roof.rise;
            const z = s * roof.short * (1 - t);
            const half = (t <= roof.hipped ? roof.long - t * roof.short : roof.ridge) - 0.14;
            if (half < 0.5) continue;
            b.add(beam([-half, y + 0.035, z], [half, y + 0.035, z], 0.075, 0.07), timber, place, 0, false, true);
            for (let x = -half + 0.25 + rand() * 0.5; x < half - 0.15; x += 0.85 + rand() * 0.75) {
              const big = 0.26 + rand() * 0.14;
              const stone = riverStone(big, big * (0.42 + rand() * 0.16), big * (0.7 + rand() * 0.25), rand() * 6.28);
              // (It lies on the boards just above its pole, which is what keeps it there.)
              const up = 0.11;
              stone.translate(x, y + (up * roof.rise) / slope - 0.01, z - (s * up * roof.short) / slope);
              b.add(stone, stones[rand() < 0.6 ? 0 : 1], place, 0, false, true);
            }
          }
        }
        if (!roof.cap) return roof.eave + roof.rise;
        // Along the ridge two boards lean together under a pole, and stones lie on them too.
        const peak = roof.eave + roof.rise;
        const half = roof.ridge + (roof.hipped ? 0.1 : 0.06);
        for (const s of [1, -1]) {
          const board = new THREE.BoxGeometry(half * 2, 0.045, 0.34);
          board.rotateX(s * 0.42);
          board.translate(0, peak + 0.035, s * 0.15);
          b.add(board, timber, place, 0.03);
        }
        b.add(beam([-half - 0.08, peak + 0.13, 0], [half + 0.08, peak + 0.13, 0], 0.1, 0.1), timber, place, 0, false, true);
        return peak + 0.2;
      },
    };
  }
  const top = material(b, 'tiles', () => toonMaterial({ map: pictureTexture(drawn.tiles ?? tileStandIn(px), true), color: drawn.tiles ? 0xffffff : 0xcfc6c0, rimStrength: 0.1 }));
  const clay = b.flat(RIDGE_TILE, 0.1);
  return {
    top,
    edge: clay,
    thick: 0.17,
    crown(place, roof) {
      const peak = roof.eave + roof.rise;
      const ym = roof.eave + roof.hipped * roof.rise;
      const bm = roof.short * (1 - roof.hipped);
      // A ridge runs down each hip; or, on a gabled roof, down the slope a little way in from each gable.
      const down = (from: number[], to: number[], wide = 0.2, high = 0.17) => b.add(beam([from[0], from[1] + high * 0.3, from[2]], [to[0], to[1] + high * 0.3, to[2]], wide, high), clay, place, 0.03);
      for (const sx of [1, -1]) {
        for (const sz of [1, -1]) {
          if (roof.hipped > 0) {
            down([sx * roof.ridge, ym, sz * bm], [sx * (roof.long + 0.03), roof.eave, sz * (roof.short + 0.03)]);
            // (Where the hip stops and a gable stands above it, the gable's own edge is tiled too.)
            if (roof.hipped < 1 && roof.cap) down([sx * roof.ridge, peak, 0], [sx * roof.ridge, ym, sz * bm], 0.16, 0.14);
          } else if (roof.long > 1.6) {
            const x = sx * (roof.long - 0.34);
            down([x, peak, 0], [x, roof.eave, sz * (roof.short + 0.02)], 0.18, 0.15);
          }
        }
      }
      if (!roof.cap) return peak;
      // The ridge itself: a wall of tiles on edge under a round cap, and an end tile standing up at each end of it.
      const half = roof.ridge + (roof.hipped ? 0.12 : 0.05);
      const tall = Math.min(0.36, 0.2 + roof.short * 0.035);
      b.add(new THREE.BoxGeometry(half * 2, tall, 0.26).translate(0, peak - 0.05 + tall / 2, 0), clay, place, 0.03);
      const cap = new THREE.CylinderGeometry(0.16, 0.16, half * 2 + 0.12, 6, 1, false, 0, Math.PI);
      cap.rotateZ(Math.PI / 2);
      cap.rotateX(-Math.PI / 2);
      cap.translate(0, peak - 0.05 + tall, 0);
      b.add(cap, clay, place, 0.03);
      for (const s of [1, -1]) {
        const end = new THREE.BoxGeometry(0.13, tall + 0.3, 0.42);
        end.translate(s * (half + 0.03), peak - 0.12 + (tall + 0.3) / 2, 0);
        b.add(end, clay, place, 0.03);
      }
      return peak + tall + 0.16;
    },
  };
}
