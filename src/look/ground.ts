import * as THREE from 'three';
import { breathe } from './air';
import { SEASON_GROUND } from './season';
import { paintedPixels } from './pixels';
import { NOISE_PARS } from './sky';
import { atOnce, drawn, type Work } from '../valley/paceWork';

/**
 * The ground, painted as evolution paints its own (docs/ground.md there): a sheet that says what the ground is
 * (green for turf, brown for earth, dark under trees), and three tiles that say what that looks like close up. The
 * tiles and the way they are laid are evolution's (its src/game/world/groundCover.ts and water.ts); the sheet is this
 * world's own, and has a road on it.
 */

/** How many metres one tile covers. */
export const TILE = 2.6;
/** And the one of bare earth: twice as many, for its washes are large, and what is drawn on it must not be met again at every step. */
export const EARTH_TILE = 5.2;
const PX = 1024;

/**
 * Three tiles that repeat, painted by hand as the drawings are: 0.5 grey on the whole, since they are laid over the ground's own colour.
 * @param side how many points across: the same strokes, painted smaller, for a phone that shows no more of them
 */
export const groundTiles = (side = PX): GroundTiles => atOnce(paintTiles(side));
export interface GroundTiles {
  turf: THREE.Texture;
  earth: THREE.Texture;
  mould: THREE.Texture;
}
const asTile = <T extends THREE.Texture>(map: T): T => {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};
/** A tile that has been painted elsewhere, from its pixels. */
export const tileOf = (pixels: Uint8ClampedArray, side: number): THREE.Texture => asTile(paintedPixels(pixels, side, side));
/** The same, for whoever has only a moment at a time for it. `wide`: the points across of the earth's, which covers more ground. */
export function* paintTiles(small = PX, wide = small): Work<GroundTiles> {
  let seed = 5521;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  type Each = (count: number, reach: number, one: (g: CanvasRenderingContext2D) => void) => Work<void>;
  const tile = function* (side: number, draw: (g: CanvasRenderingContext2D, each: Each) => Work<void>): Work<THREE.Texture> {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    const g = canvas.getContext('2d')!;
    if (side !== PX) g.scale(side / PX, side / PX);
    /** Draw so many, each somewhere on the tile and again across its edges. */
    const each: Each = function* (count, reach, one) {
      // (What reaches further takes longer to fill.)
      const few = reach > 60 ? 16 : 40;
      for (let i = 0; i < count; i++) {
        const [x, y, turn, kept] = [rand() * PX, rand() * PX, rand() * 6.2832, seed];
        for (const ox of [0, x < reach ? PX : x > PX - reach ? -PX : 0]) {
          for (const oy of [0, y < reach ? PX : y > PX - reach ? -PX : 0]) {
            if ((ox === 0 && x < -reach) || (oy === 0 && y < -reach)) continue;
            seed = kept; // (the same one each time)
            g.save();
            g.translate(x + ox, y + oy);
            g.rotate(turn);
            one(g);
            g.restore();
          }
        }
        if ((i + 1) % few && i + 1 < count) continue;
        drawn(canvas);
        yield;
      }
    };
    yield* draw(g, each);
    // Brought to the middle, so that the tile changes nothing from far off.
    // (By tables of the 256 values a channel can have: the same numbers as working each pixel out, at a fraction of
    // the time. Worked out per pixel it was 0.7 s of the game's start: docs/loading.md.)
    // (And so many rows at a time, since all of it at once would be felt.)
    const image = g.getImageData(0, 0, side, side);
    const { data } = image;
    const lump = 64 * 4 * side;
    yield;
    const linear = new Float64Array(256).map((_, v) => (v / 255) ** 2.2);
    const mean = [0, 0, 0];
    const weigh = (from: number) => {
      for (let i = from; i < from + lump; i += 4) for (let c = 0; c < 3; c++) mean[c] += linear[data[i + c]];
    };
    for (let from = 0; from < data.length; from += lump) {
      weigh(from);
      yield;
    }
    const lift = mean.map((m) => (0.5 ** 2.2 * 1) / (m / (side * side)));
    const out = [0, 1, 2].map((c) => {
      const k = 0.4 * lift[c] + 0.2 * (lift[0] + lift[1] + lift[2]);
      return new Uint8ClampedArray(256).map((_, v) => Math.min(255, (linear[v] * k) ** (1 / 2.2) * 255));
    });
    const bring = (from: number) => {
      for (let i = from; i < from + lump; i += 4) for (let c = 0; c < 3; c++) data[i + c] = out[c][data[i + c]];
    };
    for (let from = 0; from < data.length; from += lump) {
      bring(from);
      yield;
    }
    g.putImageData(image, 0, 0);
    return asTile(new THREE.CanvasTexture(canvas));
  };
  const pick = (list: string[]) => list[Math.floor(rand() * list.length)];
  const blob = (g: CanvasRenderingContext2D, r: number, squash: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    for (let k = 0; k <= 9; k++) {
      const a = (k / 9) * 6.2832;
      const rr = r * (0.82 + 0.3 * rand());
      g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr * squash);
    }
    g.fill();
  };
  const leafShape = (g: CanvasRenderingContext2D, l: number, w: number) => {
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(-l * 0.1, -w * 1.6, l, 0);
    g.quadraticCurveTo(-l * 0.1, w * 1.6, -l, 0);
  };

  /** The outline of something laid on with a full brush: round corners, no two alike. */
  const outline = (g: CanvasRenderingContext2D, r: number, squash: number, corners = 9) => {
    const at = Array.from({ length: corners }, (_, k) => {
      const [a, rr] = [((k + 0.5 * (rand() - 0.5)) / corners) * 6.2832, r * (0.66 + 0.5 * rand())];
      return [Math.cos(a) * rr, Math.sin(a) * rr * squash];
    });
    g.beginPath();
    for (let k = 0; k <= corners; k++) {
      const [[ax, ay], [bx, by]] = [at[k % corners], at[(k + 1) % corners]];
      if (k) g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
      else g.moveTo((ax + bx) / 2, (ay + by) / 2);
    }
  };
  /**
   * A wash, as it dries on paper: thin, even within, soft on its way out, and with a slightly darker rim where the wet
   * paint stood last. `rim` is the colour of that, or nothing for a wash that was wiped.
   */
  const wash = (g: CanvasRenderingContext2D, r: number, squash: number, rgb: string, alpha: number, rim?: string) => {
    outline(g, r, squash, 7 + Math.floor(rand() * 5));
    g.fillStyle = `rgba(${rgb},${alpha})`;
    g.fill();
    // (The same shape a little smaller and once more: an edge in steps, as a brush leaves it, and not a blur.)
    for (const by of [0.93, 0.86]) (g.scale(by, by), g.fill());
    if (!rim) return;
    g.scale(1.25, 1.25);
    g.strokeStyle = `rgba(${rim},${alpha * 0.9})`;
    g.lineWidth = 2.6;
    g.lineJoin = 'round';
    g.stroke();
  };
  /** A line of ink that begins thin, swells and ends thin, along points. */
  const inked = (g: CanvasRenderingContext2D, line: Array<[number, number]>, thick: number, colour: string) => {
    g.strokeStyle = colour;
    g.lineCap = g.lineJoin = 'round';
    for (let k = 0; k + 1 < line.length; k++) {
      g.lineWidth = thick * (0.35 + 0.65 * Math.sin((3.1416 * (k + 0.5)) / (line.length - 1)));
      g.beginPath();
      g.moveTo(...line[k]);
      g.lineTo(...line[k + 1]);
      g.stroke();
    }
  };

  // Turf: broad calm washes, and grass drawn as an ink drawing has it: in tufts with room between them, each a fan of
  // blades out of its own shade. (It was short strokes everywhere at one strength, and read as noise from the car.)
  const turf = yield* tile(small, function* (g, each) {
    g.fillStyle = 'rgb(116,126,86)';
    g.fillRect(0, 0, PX, PX);
    yield* each(46, 260, (c) => wash(c, 110 + rand() * 150, 0.75, pick(['92,106,66', '138,146,98', '104,118,76', '130,132,88']), 0.13));
    yield* each(620, 30, (c) => {
      const l = 9 + rand() * 13;
      c.strokeStyle = pick(['rgba(84,98,58,.5)', 'rgba(146,156,104,.5)']);
      c.lineWidth = 2 + rand() * 1.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(l * 0.5, (rand() - 0.5) * 6, l, (rand() - 0.5) * 12);
      c.stroke();
    });
    // (All of it leans the way the wind goes, some more and some less: grass that stood out to every side was thistles.)
    yield* each(230, 90, (c) => {
      const [many, long, dark] = [7 + Math.floor(rand() * 7), 24 + rand() * 34, rand()];
      wash(c, long * 0.5, 0.6, '84,98,62', 0.16);
      for (let k = 0; k < many; k++) {
        const [a, l, w] = [-0.9 + 1.8 * ((k + rand()) / many), long * (0.6 + 0.6 * rand()), 1.7 + rand() * 1.5];
        const [x, y] = [Math.cos(a), Math.sin(a)];
        const [bx, by, bend] = [(rand() - 0.5) * 16 - y * 5, (k / many - 0.5) * 22, a * 0.5 + (rand() - 0.5) * 0.4];
        const [tx, ty] = [bx + x * l - y * bend * l * 0.6, by + y * l + x * bend * l * 0.6];
        const [mx, my] = [bx + x * l * 0.55, by + y * l * 0.55];
        c.fillStyle = dark < 0.35 ? pick(['rgba(76,92,54,.75)', 'rgba(92,106,64,.8)']) : pick(['rgba(88,102,60,.75)', 'rgba(142,152,96,.85)', 'rgba(164,172,112,.85)']);
        c.beginPath();
        c.moveTo(bx - y * w, by + x * w);
        c.quadraticCurveTo(mx - y * w, my + x * w, tx, ty);
        c.quadraticCurveTo(mx + y * w, my - x * w, bx + y * w, by - x * w);
        c.fill();
      }
    });
  });
  // Earth: the garage's own floor, out of doors. Large washes, the trace of a broom, and drawn things with much room
  // between them: a crack with its chips, a handful of pebbles, a tick of the pen. It covers EARTH_TILE metres.
  const earth = yield* tile(wide, function* (g, each) {
    g.fillStyle = 'rgb(130,117,96)';
    g.fillRect(0, 0, PX, PX);
    yield* each(34, 420, (c) => wash(c, 130 + rand() * 210, 0.62, pick(['114,101,84', '146,133,109', '121,109,92', '140,126,102']), 0.055, rand() < 0.45 ? '90,76,64' : undefined));
    // (Drawn out all one way, as whoever sweeps goes.)
    yield* each(90, 130, (c) => {
      c.setTransform(new DOMMatrix([wide / PX, 0, 0, wide / PX, c.getTransform().e, c.getTransform().f]));
      const l = 40 + rand() * 80;
      for (let k = 0; k < 4; k++) {
        c.strokeStyle = pick(['rgba(106,92,74,.13)', 'rgba(158,146,120,.16)']);
        c.lineWidth = 1.5 + rand() * 3.5;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-l * (0.6 + 0.4 * rand()), k * 6);
        c.quadraticCurveTo(0, k * 6 + (rand() - 0.5) * 10, l * (0.6 + 0.4 * rand()), k * 6 + (rand() - 0.5) * 8);
        c.stroke();
      }
    });
    // Smudges, several to a place.
    yield* each(17, 150, (c) => {
      const many = 3 + Math.floor(rand() * 4);
      for (let k = 0; k < many; k++) {
        c.save();
        c.translate((rand() - 0.5) * 150, (rand() - 0.5) * 50);
        wash(c, 12 + rand() * 36, 0.3, pick(['104,91,75', '108,96,80']), 0.1);
        c.restore();
      }
    });
    yield* each(150, 20, (c) => blob(c, 1.4 + rand() * 2.6, 0.7, pick(['rgba(92,78,62,.45)', 'rgba(170,158,132,.5)'])));
    // Cracks: a line that wanders, forks once, and has lost a chip here and there. The light catches its other side.
    yield* each(5, 470, (c) => {
      const line: Array<[number, number]> = [];
      let [x, y, a] = [-190 - rand() * 60, 0, 0];
      const many = 11 + Math.floor(rand() * 7);
      for (let k = 0; k < many; k++) {
        line.push([x, y]);
        a = a * 0.4 + (rand() - 0.5) * 1.5;
        const l = 14 + rand() * 30;
        (x += Math.cos(a) * l), (y += Math.sin(a) * l);
      }
      inked(c, line.map(([x, y]) => [x + 1.6, y + 3.2]), 3.4, 'rgba(178,164,136,.5)');
      inked(c, line, 3.6, 'rgba(62,48,40,.72)');
      const fork = line[Math.floor(many * (0.35 + 0.3 * rand()))];
      inked(c, [fork, [fork[0] + 16, fork[1] + 20], [fork[0] + 44, fork[1] + 32], [fork[0] + 58, fork[1] + 56]], 2.4, 'rgba(62,48,40,.6)');
      for (const [px, py] of line) {
        if (rand() > 0.3) continue;
        c.save();
        c.translate(px, py);
        blob(c, 4 + rand() * 7, 0.6, 'rgba(100,84,68,.5)');
        c.restore();
      }
    });
    // A tick or two of the pen.
    yield* each(34, 60, (c) => {
      for (let k = 0; k < 1 + Math.floor(rand() * 3); k++) {
        const l = 7 + rand() * 17;
        inked(c, [[k * 9, k * 7], [k * 9 + l * 0.5, k * 7 - 2 + rand() * 4], [k * 9 + l, k * 7 + (rand() - 0.5) * 8]], 2.3, 'rgba(70,56,46,.55)');
      }
    });
    // Pebbles, a handful together, each with its line, its shade below and the light on it.
    yield* each(15, 110, (c) => {
      const many = 2 + Math.floor(rand() * 6);
      for (let k = 0; k < many; k++) {
        const r = 4 + rand() ** 2 * 11;
        c.save();
        c.translate((rand() - 0.5) * 120, (rand() - 0.5) * 80);
        c.rotate(rand() * 3);
        outline(c, r * 1.35, 0.72, 7);
        c.fillStyle = 'rgba(80,66,56,.35)';
        c.translate(1.5, 3);
        c.fill();
        c.translate(-1.5, -3);
        outline(c, r * 1.2, 0.74, 7);
        c.fillStyle = pick(['rgb(148,140,124)', 'rgb(134,124,108)', 'rgb(160,150,130)']);
        c.fill();
        c.strokeStyle = 'rgba(66,52,44,.8)';
        c.lineWidth = 1.7;
        c.stroke();
        c.translate(-r * 0.2, -r * 0.2);
        blob(c, r * 0.42, 0.55, 'rgba(192,184,164,.7)');
        c.restore();
      }
    });
  });
  // The floor of a wood: soft brown washes, needles lying in drifts, and leaves here and there, each with its line.
  const mould = yield* tile(small, function* (g, each) {
    g.fillStyle = 'rgb(92,80,60)';
    g.fillRect(0, 0, PX, PX);
    yield* each(44, 260, (c) => wash(c, 90 + rand() * 150, 0.7, pick(['80,70,53', '104,90,66', '86,82,57', '97,81,58']), 0.12));
    yield* each(150, 80, (c) => {
      // (Needles that fell together lie together.)
      for (let k = 0; k < 7; k++) {
        const [x, y, a, l] = [(rand() - 0.5) * 70, (rand() - 0.5) * 46, (rand() - 0.5) * 0.9, 14 + rand() * 18];
        c.strokeStyle = pick(['rgba(58,46,34,.6)', 'rgba(150,112,68,.6)', 'rgba(126,92,58,.65)']);
        c.lineWidth = 1.5 + rand() * 0.8;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        c.stroke();
      }
    });
    for (const [count, tones, alpha] of [[130, ['84,68,48', '98,78,52'], 0.7], [120, ['132,98,58', '146,116,66', '120,88,56', '118,110,68'], 0.92]] as const) {
      yield* each(count, 46, (c) => {
        const [l, w] = [13 + rand() * 17, 5 + rand() * 5];
        leafShape(c, l + 1.6, w + 1.6);
        c.fillStyle = `rgba(48,36,26,${alpha * 0.75})`;
        c.fill();
        leafShape(c, l, w);
        c.fillStyle = `rgba(${pick(tones as unknown as string[])},${alpha})`;
        c.fill();
        c.strokeStyle = 'rgba(64,48,32,.55)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(-l * 1.2, 0);
        c.lineTo(l * 0.8, 0);
        c.stroke();
      });
    }
  });
  return { turf, earth, mould };
}

/** A point the road passes through, on the ground. */
export interface RoadPoint {
  x: number;
  z: number;
}

export interface GroundPlan {
  /** The middle of the painted sheet, and the length of its side, in metres. */
  x: number;
  z: number;
  size: number;
  /** The sheet's side in pixels. */
  pixels: number;
  /** Roads: each a line of points and a width. */
  roads: Array<{ points: RoadPoint[]; width: number }>;
  /** Bare trodden earth: yards, and the ground a house stands on. */
  yards: Array<{ x: number; z: number; halfX: number; halfZ: number }>;
  /** Where trees stand, and how big: the ground is darker under them. */
  trees: Array<{ x: number; z: number; scale: number }>;
  /**
   * The land's own shape, if it is not flat: corners where they stand in the world, with the sheet laid over them
   * edge to edge (src/town/land.ts makes one). Left out, the ground is a flat sheet.
   */
  shape?: THREE.BufferGeometry;
}

/** The colours of the ground from far off: fresh grass and pale swept earth, taken from the owner's painted yard. */
const GRASS = 'rgb(102,124,64)';
const GRASSES = ['118,138,72', '88,112,56', '112,120,68', '94,106,58', '128,142,78', '82,104,54'];
const EARTHS = ['172,152,114', '160,140,104'];
const RUT = '194,174,134';

/** The ground: a plain base as far as the eye goes, and the painted sheet over the part that is driven on. */
export function buildGround(plan: GroundPlan, seedStart = 7411): THREE.Group {
  let seed = seedStart;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const group = new THREE.Group();
  group.name = 'Ground';
  const base = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), plainGround(new THREE.MeshLambertMaterial({ color: 0x66793f })));
  base.rotation.x = -Math.PI / 2;
  base.receiveShadow = true;
  base.name = 'Ground_Base';
  // Drawn first and leaving no depth behind: a sheet this large is too coarse in depth to lie 8 mm under another
  // without showing through it near the camera. Nothing is ever under the ground, so nothing is lost.
  (base.material as THREE.Material).depthWrite = false;
  base.renderOrder = -1;
  group.add(base);

  const { size, pixels: px } = plan;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const g = canvas.getContext('2d')!;
  const k = px / size;
  const X = (x: number) => (x - plan.x + size / 2) * k;
  const Z = (z: number) => (z - plan.z + size / 2) * k;
  const dab = (x: number, z: number, r: number, rgb: string, alpha: number) => {
    const grad = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * k);
    grad.addColorStop(0, `rgba(${rgb},${alpha})`);
    grad.addColorStop(0.55, `rgba(${rgb},${alpha * 0.6})`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(X(x) - r * k, Z(z) - r * k, 2 * r * k, 2 * r * k);
  };
  g.fillStyle = GRASS;
  g.fillRect(0, 0, px, px);
  // (On a sheet with few pixels to a metre the dabs are made bigger and fewer: the same cover for less work.)
  const coarse = Math.min(3, Math.max(1, 6 / k));
  const dabs = Math.round((2600 * (size / 144) ** 2) / coarse ** 2);
  for (let i = 0; i < dabs; i++) dab(plan.x + (rand() - 0.5) * size, plan.z + (rand() - 0.5) * size, (0.6 + rand() * 2.6) * coarse, GRASSES[Math.floor(rand() * GRASSES.length)], 0.3 + rand() * 0.3);
  // Broad patches, so that a hillside is meadow, deeper grass and dry grass and not one green.
  for (let i = 0; i < Math.round((size / 30) ** 2); i++) {
    const tone = rand();
    dab(plan.x + (rand() - 0.5) * size, plan.z + (rand() - 0.5) * size, 7 + rand() * 20, tone < 0.4 ? '74,104,54' : tone < 0.75 ? '148,158,84' : '134,132,80', 0.16 + rand() * 0.18);
  }
  // Yards: trodden earth, worn most in the middle.
  for (const yard of plan.yards) {
    const count = Math.round(yard.halfX * yard.halfZ * 6);
    for (let i = 0; i < count; i++) dab(yard.x + (rand() - 0.5) * 2 * yard.halfX, yard.z + (rand() - 0.5) * 2 * yard.halfZ, 0.7 + rand() * 1.5, EARTHS[i % 2], 0.4);
  }
  // Roads: packed earth from edge to edge, two paler ruts where the wheels of carts go, a frayed edge.
  for (const road of plan.roads) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const [a, b] = [road.points[i], road.points[i + 1]];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
      for (let s = 0; s < len; s += 0.45) {
        const [cx, cz] = [a.x + ux * s, a.z + uz * s];
        for (let n = 0; n < 5; n++) {
          const off = (rand() - 0.5) * road.width * 0.96;
          dab(cx - uz * off, cz + ux * off, 0.7 + rand() * 0.9, EARTHS[n % 2], 0.42);
        }
        for (const rut of [-0.72, 0.72]) dab(cx - uz * (rut + (rand() - 0.5) * 0.3), cz + ux * (rut + (rand() - 0.5) * 0.3), 0.35 + rand() * 0.4, RUT, 0.3);
      }
    }
  }
  for (const t of plan.trees) {
    dab(t.x, t.z, 2.9 * t.scale, '34,38,28', 0.42);
    dab(t.x, t.z, 1.0 * t.scale, '40,34,26', 0.5);
  }
  // Many faint dabs on top of each other leave the canvas's own dither behind as a weave: shrink and stretch the
  // sheet once to smooth it away.
  const small = document.createElement('canvas');
  small.width = small.height = px / 4;
  const sg = small.getContext('2d')!;
  sg.imageSmoothingQuality = 'high';
  sg.drawImage(canvas, 0, 0, px / 4, px / 4);
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, px, px);
  // Flecks that read as earth and leaf mould close up.
  const flecks = ['62,70,40', '84,74,52', '150,156,96', '150,132,96'];
  for (let i = 0; i < 70000 * (px / 2048) ** 2; i++) {
    g.fillStyle = `rgba(${flecks[Math.floor(rand() * flecks.length)]},${0.08 + rand() * 0.16})`;
    g.beginPath();
    g.ellipse(rand() * px, rand() * px, 0.7 + rand() * 2.4, 0.6 + rand() * 1.1, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  // Fade out into the plain ground.
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createRadialGradient(px / 2, px / 2, px * 0.4, px / 2, px / 2, px * 0.5);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, px, px);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // A flat sheet lies a hair over the plain ground and leaves no depth behind. Land with hills has to hide what is
  // behind a hill, itself included, so it keeps its depth; the plain ground under it was drawn first and kept none.
  const flat = !plan.shape;
  const mat = new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: !flat, ...(flat ? { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}) });
  paintedClose(mat);
  const sheet = new THREE.Mesh(plan.shape ?? new THREE.PlaneGeometry(size, size), mat);
  if (flat) {
    sheet.rotation.x = -Math.PI / 2;
    sheet.position.set(plan.x, 0.008, plan.z);
  } else sheet.renderOrder = -0.5;
  sheet.receiveShadow = true;
  sheet.name = 'Ground_Sheet';
  group.add(sheet);
  return group;
}

/** Snow has the light in it already: an evening sun does not have to be helped as it is on dark earth. */
const GRAZED = '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= 1.0 + 1.35 * uGolden * (1.0 - 0.45 * lyingSnow) * (1.0 - 0.7 * uNight);';

/** The plain ground beyond the sheet, in its season. */
function plainGround(mat: THREE.MeshLambertMaterial): THREE.MeshLambertMaterial {
  mat.onBeforeCompile = (shader) => {
    breathe(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE_PARS}\n${SEASON_GROUND}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec4 inSeason = groundIn(diffuseColor.rgb, 0.0, cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition, 0.0, uSeason);\ndiffuseColor.rgb = inSeason.rgb;');
  };
  mat.customProgramCacheKey = () => 'ground-plain';
  return mat;
}

let tiles: ReturnType<typeof groundTiles> | null = null;

/** Make the sheet's material show how the ground is painted close up: turf where it is green, earth where it is brown, leaf mould where trees keep it dark. */
function paintedClose(mat: THREE.MeshLambertMaterial): void {
  tiles ??= groundTiles();
  const { turf, earth, mould } = tiles;
  mat.onBeforeCompile = (shader) => {
    breathe(shader);
    Object.assign(shader.uniforms, { uTurf: { value: turf }, uEarth: { value: earth }, uMould: { value: mould } });
    shader.fragmentShader = shader.fragmentShader
      // (A low sun only grazes the ground, and would leave it darker than it is ever painted: an evening's sunlit ground is gold.)
      .replace('#include <lights_fragment_end>', GRAZED)
      .replace(
        '#include <common>',
        `#include <common>
        ${NOISE_PARS}
        ${SEASON_GROUND}
        uniform sampler2D uTurf, uEarth, uMould;
        /** A painted tile, laid twice at an angle and mixed in patches, so that its repeating is not seen. */
        vec3 laid(sampler2D tile, vec2 p, float patchy) {
          vec2 q = p / ${TILE.toFixed(2)};
          return mix(texture2D(tile, q).rgb, texture2D(tile, mat2(0.799, 0.602, -0.602, 0.799) * q * 0.83 + 0.37).rgb, patchy);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float lyingSnow = 0.0;
        {
          mat3 toWorld = transpose(mat3(viewMatrix));
          vec3 at = cameraPosition - toWorld * vViewPosition;
          vec3 sheet = diffuseColor.rgb;
          float sum = max(sheet.r + sheet.g + sheet.b, 0.001);
          float frayed = skyNoise(at.xz * 1.9) - 0.5 + 0.6 * (skyNoise(at.xz * 6.1 + 4.0) - 0.5);
          float earthy = smoothstep(-0.045, 0.045, (sheet.r - sheet.g) / sum + 0.1 * frayed);
          float shaded = smoothstep(0.17, 0.09, sum / 3.0 * (1.0 + 0.5 * frayed) + 0.055);
          float patchy = smoothstep(0.42, 0.58, skyNoise(at.xz * 0.7 + 9.0));
          vec3 near = mix(laid(uTurf, at.xz, patchy), texture2D(uEarth, at.xz / ${EARTH_TILE.toFixed(2)}).rgb, earthy);
          near = mix(near, texture2D(uMould, at.zx / ${(TILE * 0.9).toFixed(2)}).rgb, shaded);
          diffuseColor.rgb *= mix(vec3(1.0), near * 4.6, 0.85);
          vec4 inSeason = groundIn(diffuseColor.rgb, earthy, at, 1.0 - smoothstep(14.0, 38.0, length(vViewPosition)), uSeason);
          diffuseColor.rgb = inSeason.rgb;
          lyingSnow = inSeason.w;
        }`
      );
  };
  mat.customProgramCacheKey = () => 'ground-painted-close';
}
