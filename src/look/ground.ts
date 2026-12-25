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
/** The same, for whoever has only a moment at a time for it. */
export function* paintTiles(side = PX): Work<GroundTiles> {
  let seed = 5521;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  type Each = (count: number, reach: number, one: (g: CanvasRenderingContext2D) => void) => Work<void>;
  const tile = function* (draw: (g: CanvasRenderingContext2D, each: Each) => Work<void>): Work<THREE.Texture> {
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

  // Turf: soft clumps, and short strokes of the brush all ways, light over dark.
  const turf = yield* tile(function* (g, each) {
    g.fillStyle = 'rgb(112,122,84)';
    g.fillRect(0, 0, PX, PX);
    yield* each(260, 130, (c) => blob(c, 40 + rand() * 70, 0.8, pick(['rgba(84,98,60,.4)', 'rgba(138,146,94,.35)', 'rgba(122,116,78,.35)'])));
    for (const [count, tones] of [[2600, ['rgba(70,84,48,.75)', 'rgba(84,94,56,.7)']], [3200, ['rgba(120,134,80,.8)', 'rgba(134,140,84,.75)']], [1500, ['rgba(164,172,108,.85)', 'rgba(176,170,108,.7)']]] as const) {
      yield* each(count, 40, (c) => {
        const [l, b, w] = [12 + rand() * 22, (rand() - 0.5) * 14, 1.4 + rand() * 1.8];
        c.fillStyle = pick(tones as unknown as string[]);
        c.beginPath();
        c.moveTo(0, -w);
        c.quadraticCurveTo(l * 0.5, b - w, l, b * 1.6);
        c.quadraticCurveTo(l * 0.5, b + w, 0, w);
        c.fill();
      });
    }
  });
  // Earth: packed and swept, as a street or a yard is. Soft flat dabs, long strokes of the brush lying one way, and a
  // few small stones, each with its line of ink below. (It was a stony crust, which read as rubble under a town.)
  const earth = yield* tile(function* (g, each) {
    g.fillStyle = 'rgb(128,114,92)';
    g.fillRect(0, 0, PX, PX);
    yield* each(360, 120, (c) => blob(c, 24 + rand() * 70, 0.6, pick(['rgba(112,98,78,.3)', 'rgba(146,132,106,.32)', 'rgba(124,110,90,.34)'])));
    yield* each(520, 90, (c) => {
      const l = 30 + rand() * 70;
      c.strokeStyle = pick(['rgba(104,90,70,.22)', 'rgba(156,142,114,.26)', 'rgba(140,126,100,.2)']);
      c.lineWidth = 1.5 + rand() * 3;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-l, 0);
      c.quadraticCurveTo(0, (rand() - 0.5) * 8, l, (rand() - 0.5) * 6);
      c.stroke();
    });
    yield* each(260, 30, (c) => blob(c, 2 + rand() * 5, 0.6, pick(['rgba(96,82,62,.4)', 'rgba(162,148,120,.45)'])));
    yield* each(46, 30, (c) => {
      const r = 3 + rand() ** 2 * 9;
      blob(c, r * 1.16, 0.76, 'rgba(70,58,46,.6)');
      blob(c, r, 0.72, pick(['rgb(146,140,126)', 'rgb(128,122,108)', 'rgb(158,150,132)']));
      c.translate(-r * 0.15, -r * 0.16);
      blob(c, r * 0.55, 0.6, 'rgba(190,182,164,.6)');
    });
  });
  // Leaf mould: leaves over leaves, going brown into the ground, and needles.
  const mould = yield* tile(function* (g, each) {
    g.fillStyle = 'rgb(88,76,56)';
    g.fillRect(0, 0, PX, PX);
    yield* each(300, 100, (c) => blob(c, 20 + rand() * 60, 0.7, pick(['rgba(66,58,42,.5)', 'rgba(106,92,62,.4)', 'rgba(80,84,52,.4)'])));
    for (const [count, tones, alpha] of [[700, ['96,74,48', '84,68,46', '110,86,54'], 0.75], [420, ['134,96,54', '150,116,62', '116,82,50', '124,112,66'], 0.95]] as const) {
      yield* each(count, 46, (c) => {
        const [l, w] = [15 + rand() * 18, 5 + rand() * 6];
        leafShape(c, l + 1.6, w + 1.6);
        c.fillStyle = `rgba(42,32,22,${alpha * 0.8})`;
        c.fill();
        leafShape(c, l, w);
        c.fillStyle = `rgba(${pick(tones as unknown as string[])},${alpha})`;
        c.fill();
        c.strokeStyle = 'rgba(60,44,28,.6)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(-l * 1.2, 0);
        c.lineTo(l * 0.8, 0);
        c.stroke();
      });
    }
    yield* each(900, 24, (c) => {
      c.strokeStyle = pick(['rgba(52,42,30,.7)', 'rgba(160,128,80,.6)']);
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(10 + rand() * 12, rand() * 4);
      c.stroke();
    });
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
          vec3 near = mix(laid(uTurf, at.xz, patchy), texture2D(uEarth, at.xz / ${TILE.toFixed(2)}).rgb, earthy);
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
