import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { inkMaterial, toonMaterial } from '../look/toon';
import { boards, type WallKit } from './bays';
import { DYES } from './props';

/**
 * The pieces a broken thing throws: boards, staves, hoops, straw, shards, paper. They fly, fall, bounce once or
 * twice, flop flat, lie for a while and are tidied away.
 *
 * However many there are, they are two things to draw: one mesh, and its ink line. Both are one pool of corners that
 * is filled as pieces are thrown and used again from the start when it runs out, the oldest pieces going first. A
 * piece is a shape from a short list (a board, a hoop, a disc, a split log...) written into the pool turned, sized
 * and placed, so a board and a hoop can lie in the same mesh. Only a piece that is still moving is written again;
 * one that lies still costs nothing but its triangles. Nothing is made while it runs, and with no piece about
 * nothing is drawn and the update does nothing.
 *
 * A few places at the start of the pool are kept for what is stuck where it is put and stays for the visit: the tears
 * in paper screens. When all of them are taken the oldest is used again.
 *
 * They wear what the thing wore. One small picture holds everything a piece can be painted with: the owner's boards,
 * his thatch in the tones the town uses it in, and a square of each flat colour the small things are made from
 * (props.ts), with a shop's curtain's crest and a signboard's mark among them. So all of it is one material.
 */

// ---- The shapes. Each lies as it would on the ground: its thin way is up. Sizes are 1 across unless said.
export const BOX = 0;
/** A hoop: a band 1 across and 1 high, open. */
export const RING = 1;
/** A lid, a pail, a flat round of paper: `trim` is its side. */
export const DISC = 2;
/** A split log, lying along x: `trim` is its two cut ends. */
export const LOG = 3;
/** A flake of a broken pot. */
export const SHARD = 4;
/** A sheaf of straw come loose, lying along x: stalks fanned out from where they were tied. */
export const SHEAF = 5;
/** A spoked wheel lying flat, 1 across: `trim` is its hub. Sized the same all three ways. */
export const WHEEL = 6;
/** A rounded lump with eight faces: a wisp of straw made long and thin, a clump of pine needles, a drop of water. */
export const LUMP = 7;
/** A cone lying along x, its point toward +x: the hat of a straw stack. */
export const CONE = 8;
/** A paper lantern, flattened: paper with its ribs and its cap showing as rings. `trim` is the ribs. */
export const FLAT_LANTERN = 9;
/** A tear in a paper screen, for `stick`: a ragged dark hole, and the torn paper standing out round it (`trim`). */
export const TEAR = 10;
/** A round trunk, lying along x: `trim` is its two sawn ends. */
export const TRUNK = 11;

// ---- What a piece can be painted with.
export const BOARDS = 0;
/** The thatch as rice straw, as the dark boards of a lean-to, and as a roof in its three ages. */
export const STRAW = 1;
export const THATCH_DARK = 2;
export const ROOF = 3;
export const TIMBER = 6;
export const WOOD = 7;
export const PALE = 8;
export const DARK = 9;
export const PAPER = 10;
export const ROPE = 11;
export const PLASTER = 12;
/** Cloth of each dye (props.ts, DYES), in their order; then the same with a curtain's crest, a disc and then a ring; then a signboard's mark. */
export const CLOTH = 13;
export const CREST = 17;
export const SIGN = 25;
const SKINS = 29;

/** Which cloth a dye is. (One that is none of the four: a faded blue is indigo's, and undyed cloth is as pale as paper. It came down blue before.) */
export function clothOf(dye: number): number {
  const at = DYES.indexOf(dye);
  return at >= 0 ? CLOTH + at : (dye & 255) > dye >> 16 ? CLOTH : PAPER;
}

interface Mould {
  /** For each corner: where it is, which way its face looks, the same for the ink line, and where it is on its paint (two numbers and which of the piece's two paints). */
  pos: Float32Array;
  nor: Float32Array;
  weld: Float32Array;
  uv: Float32Array;
  zone: Uint8Array;
  count: number;
  /** How far below its middle it reaches, and how far out sideways, at size 1. */
  low: number;
  reach: [number, number];
}

/** How paint is laid on a shape: as seen from above, as seen from the front, round it (up the paint's first way, round its second), or all one spot. */
type Paint = 'plan' | 'side' | 'wrap' | 'none';

/** Make a shape for the pool from ordinary shapes: each with which paint it takes, and how the paint is laid on it. */
function mould(parts: Array<[THREE.BufferGeometry, number, Paint]>, lit: 'faces' | 'round' | 'above' = 'faces'): Mould {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const zone: number[] = [];
  for (const [given, which, paint] of parts) {
    const geo = given.index ? given.toNonIndexed() : given;
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    const p = geo.getAttribute('position');
    const n = geo.getAttribute('normal');
    const own = geo.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      pos.push(x, y, z);
      if (lit === 'round') {
        const far = Math.hypot(x, y, z) || 1;
        nor.push(x / far, y / far, z / far);
      } else if (lit === 'above') {
        // (Thin stalks have no face worth lighting: whichever side of it lies up takes the light the ground takes, a little turned by each face.)
        const up = n.getY(i) < 0 ? -1 : 1;
        const far = Math.hypot(n.getX(i) * 0.5, up + n.getY(i) * 0.5, n.getZ(i) * 0.5) || 1;
        nor.push((n.getX(i) * 0.5) / far, (up + n.getY(i) * 0.5) / far, (n.getZ(i) * 0.5) / far);
      } else nor.push(n.getX(i), n.getY(i), n.getZ(i));
      const clamp = (v: number) => Math.min(1, Math.max(0, v));
      if (paint === 'plan') uv.push(clamp(x + 0.5), clamp(z + 0.5));
      else if (paint === 'side') uv.push(clamp(x + 0.5), clamp(y + 0.5));
      else if (paint === 'wrap' && own) uv.push(own.getY(i), own.getX(i));
      else uv.push(0.5, 0.5);
      zone.push(which);
    }
  }
  const count = pos.length / 3;
  // The ink line swells a shape along its corners' own directions, so where faces meet at a corner they must agree
  // on one, or the line splits open along every edge (look/toon.ts, weldedNormals).
  const sums = new Map<string, [number, number, number]>();
  const keys: string[] = [];
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(pos[i * 3] * 1e3)},${Math.round(pos[i * 3 + 1] * 1e3)},${Math.round(pos[i * 3 + 2] * 1e3)}`;
    keys.push(key);
    const sum = sums.get(key) ?? sums.set(key, [0, 0, 0]).get(key)!;
    for (let c = 0; c < 3; c++) sum[c] += nor[i * 3 + c];
  }
  const weld = new Float32Array(count * 3);
  let low = 0;
  let reachX = 0;
  let reachZ = 0;
  for (let i = 0; i < count; i++) {
    let sum: number[] = sums.get(keys[i])!;
    // (Two faces back to back agree on nothing: each keeps its own.)
    if (Math.hypot(sum[0], sum[1], sum[2]) < 1e-3) sum = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
    const long = Math.hypot(sum[0], sum[1], sum[2]) || 1;
    weld.set([sum[0] / long, sum[1] / long, sum[2] / long], i * 3);
    low = Math.max(low, -pos[i * 3 + 1]);
    reachX = Math.max(reachX, Math.abs(pos[i * 3]));
    reachZ = Math.max(reachZ, Math.abs(pos[i * 3 + 2]));
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), weld, uv: new Float32Array(uv), zone: new Uint8Array(zone), count, low, reach: [reachX, reachZ] };
}

/** The same shape seen from inside: its faces turned over. */
function insideOut(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = geo.index ? geo.toNonIndexed() : geo;
  const p = out.getAttribute('position');
  const n = out.getAttribute('normal');
  for (let i = 0; i < p.count; i += 3) {
    const [x, y, z] = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
    p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
    p.setXYZ(i + 2, x, y, z);
  }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return out;
}

function makeMoulds(): Mould[] {
  // A box takes its paint on its two wide faces and along its long edges, and its other paint on its two ends.
  const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const ends = new THREE.BufferGeometry();
  const rest = new THREE.BufferGeometry();
  {
    const p = box.getAttribute('position');
    const n = box.getAttribute('normal');
    const pick = (end: boolean) => {
      const pos: number[] = [];
      const nor: number[] = [];
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(n.getX(i)) > 0.5 !== end) continue;
        pos.push(p.getX(i), p.getY(i), p.getZ(i));
        nor.push(n.getX(i), n.getY(i), n.getZ(i));
      }
      const geo = end ? ends : rest;
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    };
    pick(true);
    pick(false);
  }
  const band = (radius: number, high: number, sides: number) => new THREE.CylinderGeometry(radius, radius, high, sides, 1, true);
  const round = (radius: number, high: number, sides: number, y = 0) => new THREE.CylinderGeometry(radius, radius, high, sides).translate(0, y, 0);
  const top = (radius: number, sides: number, y: number) => new THREE.CircleGeometry(radius, sides).rotateX(-Math.PI / 2).translate(0, y, 0);

  // A split log: three faces along x, one of them down, and its two cut ends.
  const corners = [[0.3, 0], [-0.2, 0.5], [-0.2, -0.5]];
  const logSides: number[] = [];
  const logEnds: number[] = [];
  for (let i = 0; i < 3; i++) {
    // (Round the way that makes them look outward: the other way round only the back of the ink line is seen, and every log is black.)
    const [a, b] = [corners[(i + 1) % 3], corners[i]];
    logSides.push(-0.5, a[0], a[1], 0.5, a[0], a[1], 0.5, b[0], b[1], -0.5, a[0], a[1], 0.5, b[0], b[1], -0.5, b[0], b[1]);
  }
  logEnds.push(0.5, corners[0][0], corners[0][1], 0.5, corners[1][0], corners[1][1], 0.5, corners[2][0], corners[2][1]);
  logEnds.push(-0.5, corners[0][0], corners[0][1], -0.5, corners[2][0], corners[2][1], -0.5, corners[1][0], corners[1][1]);
  const loose = (flat: number[]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
    geo.computeVertexNormals();
    return geo;
  };
  // A flake: three uneven corners, as thick as it is sized.
  const flake = [[-0.5, -0.32], [0.5, -0.12], [-0.08, 0.5]];
  const shard: number[] = [];
  shard.push(flake[0][0], 0.5, flake[0][1], flake[2][0], 0.5, flake[2][1], flake[1][0], 0.5, flake[1][1]);
  shard.push(flake[0][0], -0.5, flake[0][1], flake[1][0], -0.5, flake[1][1], flake[2][0], -0.5, flake[2][1]);
  for (let i = 0; i < 3; i++) {
    const [a, b] = [flake[i], flake[(i + 1) % 3]];
    shard.push(a[0], 0.5, a[1], b[0], 0.5, b[1], b[0], -0.5, b[1], a[0], 0.5, a[1], b[0], -0.5, b[1], a[0], -0.5, a[1]);
  }
  // A sheaf come loose: stalks fanned out from where they were tied, five one way and three the other, some lifting
  // off the ground. Each stalk is a spike with three sides, thickest a little way out from the tie.
  const stalks: number[] = [];
  const tie = [-0.22, 0, 0];
  for (const [x, y, z] of [[0.5, 0.1, -0.5], [0.5, -0.3, -0.24], [0.5, 0.32, 0.02], [0.5, -0.12, 0.27], [0.5, 0.2, 0.5], [-0.5, 0.16, -0.24], [-0.5, -0.3, 0.03], [-0.5, 0.06, 0.28]]) {
    const ring: number[][] = [];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + z * 5;
      ring.push([tie[0] + (x - tie[0]) * 0.4, tie[1] + (y - tie[1]) * 0.4 + Math.sin(a) * 0.2, tie[2] + (z - tie[2]) * 0.4 + Math.cos(a) * 0.075]);
    }
    const heart = [tie[0] + (x - tie[0]) * 0.4, tie[1] + (y - tie[1]) * 0.4, tie[2] + (z - tie[2]) * 0.4];
    for (let k = 0; k < 3; k++) {
      for (const end of [tie, [x, y, z]]) {
        // (Whichever way the spike points, its faces look outward: away from its heart.)
        const [a, b, c] = [end, ring[k], ring[(k + 1) % 3]];
        const normal = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
        const out = normal[0] * ((a[0] + b[0] + c[0]) / 3 - heart[0]) + normal[1] * ((a[1] + b[1] + c[1]) / 3 - heart[1]) + normal[2] * ((a[2] + b[2] + c[2]) / 3 - heart[2]);
        stalks.push(...a, ...(out > 0 ? b : c), ...(out > 0 ? c : b));
      }
    }
  }
  // A wheel: a rim seen from outside and from inside, a cheek each side, three spokes right across, a hub.
  const wide = 0.16;
  const wheel: Array<[THREE.BufferGeometry, number, Paint]> = [
    [band(0.5, wide, 10), 0, 'none'],
    [insideOut(band(0.415, wide, 10)), 0, 'none'],
    [new THREE.RingGeometry(0.415, 0.5, 10, 1).rotateX(-Math.PI / 2).translate(0, wide / 2, 0), 0, 'none'],
    [new THREE.RingGeometry(0.415, 0.5, 10, 1).rotateX(Math.PI / 2).translate(0, -wide / 2, 0), 0, 'none'],
    [round(0.09, wide * 1.1, 6), 1, 'none'],
  ];
  for (let k = 0; k < 3; k++) wheel.push([new THREE.BoxGeometry(0.9, wide * 0.6, 0.06).rotateY((k * Math.PI) / 3 + 0.3), 0, 'none']);
  // A flattened lantern: its paper, with the ribs and the cap standing a little proud of it as rings.
  const lantern: Array<[THREE.BufferGeometry, number, Paint]> = [];
  for (const [radius, high, which] of [[0.5, 0.3, 1], [0.46, 0.44, 0], [0.33, 0.58, 1], [0.29, 0.72, 0], [0.13, 1, 1]]) {
    lantern.push([band(radius, high, 8).translate(0, high / 2 - 0.5, 0), which, 'none']);
    lantern.push([top(radius, 8, high - 0.5), which, 'none']);
  }
  // A tear: a ragged hole lying flat and looking up, and the paper that was torn standing up round it, seen from both sides.
  const rim = [[0.5, 0.02], [0.2, 0.13], [0.33, 0.5], [0.02, 0.24], [-0.36, 0.44], [-0.24, 0.1], [-0.5, -0.08], [-0.2, -0.17], [-0.3, -0.5], [0.03, -0.26], [0.34, -0.42], [0.25, -0.12]];
  const hole: number[] = [];
  const flaps: number[] = [];
  rim.forEach(([x, z], k) => {
    const [nx, nz] = rim[(k + 1) % rim.length];
    // (Round the way that makes it look up.)
    if (x * nz - z * nx < 0) hole.push(0, 0, 0, x, 0, z, nx, 0, nz);
    else hole.push(0, 0, 0, nx, 0, nz, x, 0, z);
    if (k % 3 !== 0) return;
    const tip = [(x + nx) * 0.66, 0.3, (z + nz) * 0.66];
    flaps.push(x, 0.02, z, nx, 0.02, nz, ...tip, x, 0.02, z, ...tip, nx, 0.02, nz);
  });
  return [
    mould([[rest, 0, 'plan'], [ends, 1, 'none']]),
    mould([[band(0.5, 1, 10), 0, 'none'], [insideOut(band(0.46, 1, 10)), 0, 'none']]),
    mould([[band(0.5, 1, 9), 1, 'wrap'], [top(0.5, 9, 0.5), 0, 'plan'], [top(0.5, 9, 0.5).rotateX(Math.PI), 0, 'plan']]),
    mould([[loose(logSides), 0, 'none'], [loose(logEnds), 1, 'none']]),
    mould([[loose(shard), 0, 'none']]),
    mould([[loose(stalks), 0, 'side']], 'above'),
    mould(wheel),
    mould([[new THREE.OctahedronGeometry(0.5), 0, 'none']], 'round'),
    mould([[new THREE.ConeGeometry(0.5, 1, 7).rotateZ(-Math.PI / 2), 0, 'side']]),
    mould(lantern),
    mould([[loose(hole), 0, 'none'], [loose(flaps), 1, 'none']]),
    mould([[band(0.5, 1, 7).rotateZ(-Math.PI / 2), 0, 'none'], [top(0.5, 7, 0.5).rotateZ(-Math.PI / 2), 1, 'none'], [top(0.5, 7, 0.5).rotateZ(Math.PI / 2), 1, 'none']]),
  ];
}

/** Where each paint is in the picture, as shares of it; and for a drawn surface how many metres of it the square shows each way, and whether its grain runs along a piece. */
interface Skin {
  u: number;
  v: number;
  w: number;
  h: number;
  across: number;
  along: number;
  grain: boolean;
}

const SIDE = 1024;

/** The one picture every piece is painted from. */
function paintSkins(kit: WallKit, thatch: HTMLCanvasElement | null, plaster: number): { picture: HTMLCanvasElement; skins: Skin[] } {
  const picture = document.createElement('canvas');
  picture.width = picture.height = SIDE;
  const g = picture.getContext('2d')!;
  g.fillStyle = '#8a7a66';
  g.fillRect(0, 0, SIDE, SIDE);
  const skins: Skin[] = [];
  /** A square of the picture for one paint, drawn a little past its own edges so that nothing else bleeds in when it is seen small. */
  const square = (which: number, x: number, y: number, w: number, h: number, across: number, along: number, grain: boolean, draw: (x: number, y: number, w: number, h: number) => void) => {
    draw(x - 6, y - 6, w + 12, h + 12);
    draw(x, y, w, h);
    skins[which] = { u: (x + 2) / SIDE, v: 1 - (y + h - 2) / SIDE, w: (w - 4) / SIDE, h: (h - 4) / SIDE, across, along, grain };
  };
  const hex = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`;
  const flat = (colour: string) => (x: number, y: number, w: number, h: number) => {
    g.fillStyle = colour;
    g.fillRect(x, y, w, h);
  };
  // The owner's boards: eight planks side by side, their grain running up the square.
  const plank = boards(kit);
  square(BOARDS, 8, 8, 744, 240, plank.width / kit.scale, plank.height / kit.scale, true, (x, y, w, h) => g.drawImage(plank, x, y, w, h));
  // His thatch, in each tone: the tint is laid over it as the roofs' materials lay theirs.
  const toned = (tint: number) => (x: number, y: number, w: number, h: number) => {
    if (thatch) g.drawImage(thatch, x, y, w, h);
    else flat('#b9ad9c')(x, y, w, h);
    g.globalCompositeOperation = 'multiply';
    flat(hex(tint))(x, y, w, h);
    g.globalCompositeOperation = 'source-over';
  };
  const tones: Array<[number, number]> = [[STRAW, 0xf0e2b4], [THATCH_DARK, 0x8f8a86], [ROOF, 0xffffff], [ROOF + 1, 0xd9d2c6], [ROOF + 2, 0xcfd8b4]];
  tones.forEach(([which, tint], i) => square(which, i === 0 ? 776 : 8 + (i - 1) * 254, i === 0 ? 8 : 268, 240, 240, 3.2, 3.2, false, toned(tint)));
  // The flat colours of the small things (props.ts).
  const cloth = (dye: number) => `#${new THREE.Color(dye).lerp(new THREE.Color(0xb7a48c), 0.28).getHexString()}`;
  const rope = `#${new THREE.Color(0xb9ad9c).multiply(new THREE.Color(0x9a8a78)).getHexString()}`;
  const flats: Array<[number, string]> = [[TIMBER, hex(0x3d2c22)], [WOOD, hex(0x92795e)], [PALE, hex(0xe4d6b6)], [DARK, hex(0x2a2321)], [PAPER, hex(0xf3dfae)], [ROPE, rope], [PLASTER, hex(plaster)]];
  DYES.forEach((dye, i) => flats.push([CLOTH + i, cloth(dye)]));
  flats.forEach(([which, colour], i) => square(which, 12 + i * 68, 528, 52, 52, 0, 0, false, flat(colour)));
  // A curtain's strip with its crest, and a signboard with its mark: plain shapes, as they are in the town.
  const marked = (ground: string, mark: string, ring: boolean) => (x: number, y: number, w: number, h: number) => {
    flat(ground)(x, y, w, h);
    g.fillStyle = mark;
    g.beginPath();
    g.arc(x + w / 2, y + h * 0.5, Math.min(w, h) * 0.27, 0, Math.PI * 2);
    if (ring) g.arc(x + w / 2, y + h * 0.5, Math.min(w, h) * 0.16, 0, Math.PI * 2, true);
    g.fill();
  };
  DYES.forEach((dye, i) => {
    square(CREST + i, 12 + i * 124, 600, 108, 108, 0, 0, false, marked(cloth(dye), hex(0xe4d6b6), false));
    square(CREST + 4 + i, 12 + (i + 4) * 124, 600, 108, 108, 0, 0, false, marked(cloth(dye), hex(0xe4d6b6), true));
    square(SIGN + i, 12 + i * 124, 728, 108, 108, 0, 0, false, marked(hex(0xe4d6b6), cloth(dye), i % 2 === 1));
  });
  for (let i = 0; i < SKINS; i++) if (!skins[i]) throw new Error(`a piece's paint is missing: ${i}`);
  return { picture, skins };
}

/** What is kept for each piece. */
const FIRST = 0;
const COUNT = 1;
const SHAPE = 2;
/** 0 nothing, 1 flying, 2 coming to rest, 3 lying, 4 being tidied away. */
const STATE = 3;
const AT = 4;
const GOING = 7;
const TURNED = 10;
const SPIN = 14;
const SIZE = 17;
/** How long it has lain, and how long it will. */
const AGE = 20;
const LIES = 21;
const BOUNCES = 22;
/** How much the air holds it up, 0 to 1: paper, cloth, straw. */
const LIGHT = 23;
/** The height of the ground under it, and a hair of its own on top, so two boards lying on each other do not flicker. */
const FLOOR = 24;
const KEPT = 25;
/** A piece at least this long that comes this near to the camera is taken away, metres. */
const LONG = 1.6;
const CLOSE = 3;

const FLYING = 1;
const SETTLING = 2;
const LYING = 3;
const TIDIED = 4;

/** How hard pieces fall (a little harder than the world, so a burst is over quickly), and how long tidying one away takes. */
const FALLS = 13;
const TIDY = 0.4;

export interface Pieces {
  /** Goes in the scene, at the scene's own origin. */
  group: THREE.Group;
  /** How many pieces there are, flying or lying; and how many of them are still moving. */
  live(): number;
  moving(): number;
  /**
   * Throw one piece: a shape, its paint and its trim's paint, where its middle is, its size (along x, up, along z,
   * as it lies), how it is turned, how it is going, how fast it tumbles (radians a second), how many seconds it lies
   * before it is tidied away, and how much the air holds it up (0 a board, 1 a scrap of paper).
   */
  toss(shape: number, paint: number, trim: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, turned: THREE.Quaternion, vx: number, vy: number, vz: number, tumble: number, lies: number, light?: number): void;
  /** Stick a tear where it is put, turned and sized, to stay until `clear`. */
  stick(paint: number, trim: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, turned: THREE.Quaternion): void;
  /** Once a frame. */
  /** `eye`: where the camera is. A long piece that comes close before it is taken away. */
  update(dt: number, eye?: { x: number; y: number; z: number }): void;
  /** Take every piece away at once. */
  clear(): void;
}

/**
 * `corners` is the size of the pool: a board is 36 of them, a hoop 96, a cart's wheel 400. `ground` is the height of
 * the land, which is asked when a piece is thrown and when it lands, and not between.
 */
export function makePieces(kit: WallKit, thatch: HTMLCanvasElement | null, plaster: number, corners: number, ground: (x: number, z: number) => number): Pieces {
  const moulds = makeMoulds();
  const { picture, skins } = paintSkins(kit, thatch, plaster);
  const map = pictureTexture(picture);
  map.anisotropy = 4;
  // (Lifted a little by its own colour, as the things were while they stood: a piece in the shade of an eave still reads.)
  const paint = toonMaterial({ map, rimStrength: 0.05, emissive: 0xffffff, emissiveIntensity: 0.16 });
  paint.emissiveMap = map;

  const place = new THREE.BufferAttribute(new Float32Array(corners * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const faces = new THREE.BufferAttribute(new Float32Array(corners * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const welded = new THREE.BufferAttribute(new Float32Array(corners * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const painted = new THREE.BufferAttribute(new Float32Array(corners * 2), 2).setUsage(THREE.DynamicDrawUsage);
  const solid = new THREE.BufferGeometry();
  solid.setAttribute('position', place);
  solid.setAttribute('normal', faces);
  solid.setAttribute('uv', painted);
  const line = new THREE.BufferGeometry();
  line.setAttribute('position', place);
  line.setAttribute('normal', welded);
  solid.setDrawRange(0, 0);
  line.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(solid, paint);
  mesh.name = 'pieces';
  mesh.receiveShadow = true;
  const ink = new THREE.Mesh(line, inkMaterial(0.02));
  ink.name = 'pieces_ink';
  ink.renderOrder = -1;
  const group = new THREE.Group();
  group.name = 'Pieces';
  group.add(mesh, ink);
  // (The pieces are wherever things were broken, which the meshes' own bounds know nothing of.)
  mesh.frustumCulled = ink.frustumCulled = false;
  group.visible = false;

  const most = Math.max(8, Math.floor(corners / 24));
  /** (One more than there are pieces: the last is where a tear is set out before it is written.) */
  const kept = new Float32Array((most + 1) * KEPT);
  /** The start of the pool is kept for tears: so many of them, and how many have been stuck. */
  const TEARS = 12;
  const held = TEARS * moulds[TEAR].count;
  let stuck = 0;
  /** The records not in use, as a stack. */
  const spare = new Int32Array(most);
  for (let i = 0; i < most; i++) spare[i] = most - 1 - i;
  let spares = most;
  let alive = 0;
  let stirring = 0;
  /** Where in the pool the next piece is written, and how far into the pool anything has been written. */
  let head = held;
  let high = held;
  /** The stretch of the pool that was written this frame, and the stretch whose paint was. One object each, used over and over. */
  const dirty = { start: 0, count: 0 };
  const dirtyFaces = { start: 0, count: 0 };
  const dirtyWeld = { start: 0, count: 0 };
  const dirtyPaint = { start: 0, count: 0 };
  let from = Infinity;
  let to = 0;
  let paintFrom = Infinity;
  let paintTo = 0;
  /** Where on its paint each of a piece's two paints starts and how much of it shows: five numbers each, written at each throw. */
  const windows = new Float32Array(10);
  // (Its own run of chance, so a break throws the same pieces each time it is played for a picture.)
  let seed = 40127;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /** Tell the drawing which stretch of an attribute changed, with the one object kept for it. */
  const hand = (attribute: THREE.BufferAttribute, range: { start: number; count: number }, start: number, count: number) => {
    if (attribute.updateRanges.length) {
      // (The last stretch has not been taken yet, because nothing was drawn since: both are owed.)
      const end = Math.max(range.start + range.count, start + count);
      range.start = Math.min(range.start, start);
      range.count = end - range.start;
    } else {
      range.start = start;
      range.count = count;
      attribute.updateRanges.push(range);
    }
    attribute.needsUpdate = true;
  };

  const touched = (first: number, count: number) => {
    from = Math.min(from, first);
    to = Math.max(to, first + count);
  };

  /** Write a piece into the pool as it is now. `shrunk` is for one being tidied away. */
  const write = (k: number, shrunk = 1) => {
    const shape = moulds[kept[k + SHAPE]];
    const first = kept[k + FIRST];
    const qx = kept[k + TURNED];
    const qy = kept[k + TURNED + 1];
    const qz = kept[k + TURNED + 2];
    const qw = kept[k + TURNED + 3];
    // The turn as nine numbers.
    const m00 = 1 - 2 * (qy * qy + qz * qz);
    const m01 = 2 * (qx * qy - qz * qw);
    const m02 = 2 * (qx * qz + qy * qw);
    const m10 = 2 * (qx * qy + qz * qw);
    const m11 = 1 - 2 * (qx * qx + qz * qz);
    const m12 = 2 * (qy * qz - qx * qw);
    const m20 = 2 * (qx * qz - qy * qw);
    const m21 = 2 * (qy * qz + qx * qw);
    const m22 = 1 - 2 * (qx * qx + qy * qy);
    const sx = kept[k + SIZE] * shrunk;
    const sy = kept[k + SIZE + 1] * shrunk;
    const sz = kept[k + SIZE + 2] * shrunk;
    // (A face on a shape made longer one way looks less that way: the directions are sized by the other two.)
    const ix = sy * sz;
    const iy = sx * sz;
    const iz = sx * sy;
    const px = kept[k + AT];
    const py = kept[k + AT + 1];
    const pz = kept[k + AT + 2];
    const P = place.array as Float32Array;
    const N = faces.array as Float32Array;
    const W = welded.array as Float32Array;
    for (let i = 0, o = first * 3; i < shape.count * 3; i += 3, o += 3) {
      const x = shape.pos[i] * sx;
      const y = shape.pos[i + 1] * sy;
      const z = shape.pos[i + 2] * sz;
      P[o] = px + m00 * x + m01 * y + m02 * z;
      P[o + 1] = py + m10 * x + m11 * y + m12 * z;
      P[o + 2] = pz + m20 * x + m21 * y + m22 * z;
      let nx = shape.nor[i] * ix;
      let ny = shape.nor[i + 1] * iy;
      let nz = shape.nor[i + 2] * iz;
      let long = Math.hypot(nx, ny, nz) || 1;
      nx /= long;
      ny /= long;
      nz /= long;
      N[o] = m00 * nx + m01 * ny + m02 * nz;
      N[o + 1] = m10 * nx + m11 * ny + m12 * nz;
      N[o + 2] = m20 * nx + m21 * ny + m22 * nz;
      nx = shape.weld[i] * ix;
      ny = shape.weld[i + 1] * iy;
      nz = shape.weld[i + 2] * iz;
      long = Math.hypot(nx, ny, nz) || 1;
      nx /= long;
      ny /= long;
      nz /= long;
      W[o] = m00 * nx + m01 * ny + m02 * nz;
      W[o + 1] = m10 * nx + m11 * ny + m12 * nz;
      W[o + 2] = m20 * nx + m21 * ny + m22 * nz;
    }
    touched(first, shape.count);
  };

  /** Take a piece out of the pool: its corners are folded onto one point, which draws nothing. */
  const drop = (r: number) => {
    const k = r * KEPT;
    if (!kept[k + STATE]) return;
    const first = kept[k + FIRST];
    const count = kept[k + COUNT];
    (place.array as Float32Array).fill(0, first * 3, (first + count) * 3);
    touched(first, count);
    if (kept[k + STATE] !== LYING) stirring--;
    kept[k + STATE] = 0;
    spare[spares++] = r;
    alive--;
  };

  /** How far below its middle a piece reaches as it is turned now: lying flat, its own half thickness; on end, half its length. */
  const reaches = (k: number): number => {
    const shape = moulds[kept[k + SHAPE]];
    const qx = kept[k + TURNED];
    const qz = kept[k + TURNED + 2];
    // (How far its thin way is from upright: 1 lying flat, 0 on edge.)
    const flat = Math.abs(1 - 2 * (qx * qx + qz * qz));
    const lying = shape.low * kept[k + SIZE + 1];
    const out = Math.max(shape.reach[0] * kept[k + SIZE], shape.reach[1] * kept[k + SIZE + 2]);
    return lying + (1 - flat) * Math.max(0, out - lying);
  };

  /** Turn a piece by an angle about an axis in the world. */
  const turn = (k: number, ax: number, ay: number, az: number, angle: number) => {
    const half = angle / 2;
    const s = Math.sin(half);
    const bx = ax * s;
    const by = ay * s;
    const bz = az * s;
    const bw = Math.cos(half);
    const qx = kept[k + TURNED];
    const qy = kept[k + TURNED + 1];
    const qz = kept[k + TURNED + 2];
    const qw = kept[k + TURNED + 3];
    let x = bw * qx + bx * qw + by * qz - bz * qy;
    let y = bw * qy - bx * qz + by * qw + bz * qx;
    let z = bw * qz + bx * qy - by * qx + bz * qw;
    let w = bw * qw - bx * qx - by * qy - bz * qz;
    const long = Math.hypot(x, y, z, w) || 1;
    x /= long;
    y /= long;
    z /= long;
    w /= long;
    kept[k + TURNED] = x;
    kept[k + TURNED + 1] = y;
    kept[k + TURNED + 2] = z;
    kept[k + TURNED + 3] = w;
  };

  const toss: Pieces['toss'] = (shape, paintIs, trim, x, y, z, sx, sy, sz, turned, vx, vy, vz, tumble, lies, light = 0) => {
    const made = moulds[shape];
    if (made.count > corners) return;
    // Room in the pool: from the start again when the end is reached, and whatever lay there goes.
    if (head + made.count > corners) head = held;
    const first = head;
    head += made.count;
    for (let r = 0; r < most; r++) {
      const k = r * KEPT;
      if (kept[k + STATE] && kept[k + FIRST] < first + made.count && kept[k + FIRST] + kept[k + COUNT] > first) drop(r);
    }
    if (!spares) return;
    const r = spare[--spares];
    const k = r * KEPT;
    alive++;
    stirring++;
    high = Math.max(high, first + made.count);
    kept[k + FIRST] = first;
    kept[k + COUNT] = made.count;
    kept[k + SHAPE] = shape;
    kept[k + STATE] = FLYING;
    kept[k + AT] = x;
    kept[k + AT + 1] = y;
    kept[k + AT + 2] = z;
    kept[k + GOING] = vx;
    kept[k + GOING + 1] = vy;
    kept[k + GOING + 2] = vz;
    kept[k + TURNED] = turned.x;
    kept[k + TURNED + 1] = turned.y;
    kept[k + TURNED + 2] = turned.z;
    kept[k + TURNED + 3] = turned.w;
    // It tumbles about some line that lies nearly flat, whichever way it was thrown.
    const about = chance() * Math.PI * 2;
    kept[k + SPIN] = Math.cos(about) * tumble;
    kept[k + SPIN + 1] = (chance() - 0.5) * tumble * 0.6;
    kept[k + SPIN + 2] = Math.sin(about) * tumble;
    kept[k + SIZE] = sx;
    kept[k + SIZE + 1] = sy;
    kept[k + SIZE + 2] = sz;
    kept[k + AGE] = 0;
    kept[k + LIES] = lies * (0.85 + chance() * 0.3);
    kept[k + BOUNCES] = 0;
    kept[k + LIGHT] = light;
    kept[k + FLOOR] = ground(x, z) + (r % 9) * 0.002;
    dress(first, made, paintIs, trim, sx, sz);
    write(k);
  };

  /** A piece's paint: for a drawn surface a window of the drawing as big as the piece, anywhere on it; for a flat colour its square. */
  const dress = (first: number, made: Mould, paintIs: number, trim: number, sx: number, sz: number) => {
    const U = painted.array as Float32Array;
    for (let which = 0; which < 2; which++) {
      const skin = skins[which ? trim : paintIs] ?? skins[WOOD];
      // (A board's grain runs along it, whatever its length: the drawing is laid the other way round on the piece.)
      const wide = skin.across ? Math.min(1, (skin.grain ? sz : sx) / skin.across) : 1;
      const tall = skin.along && !skin.grain ? Math.min(1, sz / skin.along) : 1;
      const w = which * 5;
      windows[w] = skin.u + chance() * (1 - wide) * skin.w;
      windows[w + 1] = skin.v + chance() * (1 - tall) * skin.h;
      windows[w + 2] = wide * skin.w;
      windows[w + 3] = tall * skin.h;
      windows[w + 4] = skin.grain ? 1 : 0;
    }
    for (let i = 0; i < made.count; i++) {
      const w = made.zone[i] * 5;
      const a = made.uv[i * 2];
      const b = made.uv[i * 2 + 1];
      U[(first + i) * 2] = windows[w] + (windows[w + 4] ? b : a) * windows[w + 2];
      U[(first + i) * 2 + 1] = windows[w + 1] + (windows[w + 4] ? a : b) * windows[w + 3];
    }
    paintFrom = Math.min(paintFrom, first);
    paintTo = Math.max(paintTo, first + made.count);
  };

  const stick: Pieces['stick'] = (paintIs, trim, x, y, z, sx, sy, sz, turned) => {
    const made = moulds[TEAR];
    const first = (stuck++ % TEARS) * made.count;
    const k = most * KEPT;
    kept[k + FIRST] = first;
    kept[k + SHAPE] = TEAR;
    kept[k + AT] = x;
    kept[k + AT + 1] = y;
    kept[k + AT + 2] = z;
    kept[k + TURNED] = turned.x;
    kept[k + TURNED + 1] = turned.y;
    kept[k + TURNED + 2] = turned.z;
    kept[k + TURNED + 3] = turned.w;
    kept[k + SIZE] = sx;
    kept[k + SIZE + 1] = sy;
    kept[k + SIZE + 2] = sz;
    dress(first, made, paintIs, trim, sx, sz);
    write(k);
  };

  /** Whether a pole or a beam as long as this hangs in the camera's face: then it is a dark bar across the whole picture, and nobody sees what it was. */
  const inTheWay = (k: number, eye: { x: number; y: number; z: number }): boolean => {
    const [sx, sz] = [kept[k + SIZE], kept[k + SIZE + 2]];
    const half = Math.max(sx, sz) / 2;
    if (half < LONG / 2) return false;
    const [dx, dy, dz] = [eye.x - kept[k + AT], eye.y - kept[k + AT + 1], eye.z - kept[k + AT + 2]];
    if (dx * dx + dy * dy + dz * dz > (half + CLOSE) ** 2) return false;
    // (The way it is long, in the world, and how near its line comes to the eye.)
    const [qx, qy, qz, qw] = [kept[k + TURNED], kept[k + TURNED + 1], kept[k + TURNED + 2], kept[k + TURNED + 3]];
    const [ux, uy, uz] = sx > sz ? [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qz * qw), 2 * (qx * qz - qy * qw)] : [2 * (qx * qz + qy * qw), 2 * (qy * qz - qx * qw), 1 - 2 * (qx * qx + qy * qy)];
    const along = Math.max(-half, Math.min(half, dx * ux + dy * uy + dz * uz));
    return (dx - ux * along) ** 2 + (dy - uy * along) ** 2 + (dz - uz * along) ** 2 < CLOSE * CLOSE;
  };

  const update = (dt: number, eye?: { x: number; y: number; z: number }) => {
    if (!alive && from === Infinity) return;
    // (Whatever is drawn starts at the tears if there are any, and at the first piece if there are none.)
    const start = stuck ? 0 : held;
    if (dt > 0 && alive) {
      const step = Math.min(dt, 0.05);
      for (let r = 0; r < most; r++) {
        const k = r * KEPT;
        const state = kept[k + STATE];
        if (!state) continue;
        if (eye && state !== LYING && inTheWay(k, eye)) {
          drop(r);
          continue;
        }
        if (state === LYING) {
          if ((kept[k + AGE] += step) > kept[k + LIES]) {
            kept[k + STATE] = TIDIED;
            kept[k + AGE] = 0;
            stirring++;
          }
          continue;
        }
        if (state === TIDIED) {
          // Tidied away: it draws in on itself and is gone.
          const left = 1 - (kept[k + AGE] += step) / TIDY;
          if (left <= 0) drop(r);
          else write(k, left * left * (3 - 2 * left));
          continue;
        }
        const light = kept[k + LIGHT];
        const floor = kept[k + FLOOR];
        if (state === FLYING) {
          // The air holds up what is light, and slows it.
          kept[k + GOING + 1] -= FALLS * (1 - 0.62 * light) * step;
          if (light) {
            const held = Math.exp(-step * 2.4 * light);
            kept[k + GOING] *= held;
            kept[k + GOING + 2] *= held;
            if (kept[k + GOING + 1] < 0) kept[k + GOING + 1] *= Math.exp(-step * 3 * light);
          }
          kept[k + AT] += kept[k + GOING] * step;
          kept[k + AT + 1] += kept[k + GOING + 1] * step;
          kept[k + AT + 2] += kept[k + GOING + 2] * step;
          const tumble = Math.hypot(kept[k + SPIN], kept[k + SPIN + 1], kept[k + SPIN + 2]);
          if (tumble > 1e-3) turn(k, kept[k + SPIN] / tumble, kept[k + SPIN + 1] / tumble, kept[k + SPIN + 2] / tumble, tumble * step);
          const foot = floor + reaches(k);
          if (kept[k + AT + 1] < foot) {
            kept[k + AT + 1] = foot;
            const down = -kept[k + GOING + 1];
            if (down > 0) {
              kept[k + FLOOR] = ground(kept[k + AT], kept[k + AT + 2]) + (r % 9) * 0.002;
              if (down < 2.2 || kept[k + BOUNCES] >= 2 || light > 0.5) kept[k + STATE] = SETTLING;
              else {
                // A bounce: most of the fall is lost, and some of the going and the tumbling with it.
                kept[k + GOING + 1] = down * 0.3;
                kept[k + GOING] *= 0.6;
                kept[k + GOING + 2] *= 0.6;
                kept[k + SPIN] *= 0.55;
                kept[k + SPIN + 1] *= 0.55;
                kept[k + SPIN + 2] *= 0.55;
                kept[k + BOUNCES]++;
              }
            }
          }
        } else {
          // Coming to rest: it slides to a stop and flops over onto whichever of its wide faces is nearer the ground.
          const slows = Math.exp(-step * 7);
          kept[k + GOING] *= slows;
          kept[k + GOING + 2] *= slows;
          kept[k + AT] += kept[k + GOING] * step;
          kept[k + AT + 2] += kept[k + GOING + 2] * step;
          const qx = kept[k + TURNED];
          const qy = kept[k + TURNED + 1];
          const qz = kept[k + TURNED + 2];
          const qw = kept[k + TURNED + 3];
          // Its thin way, in the world.
          const ux = 2 * (qx * qy - qz * qw);
          const uy = 1 - 2 * (qx * qx + qz * qz);
          const uz = 2 * (qy * qz + qx * qw);
          const side = uy < 0 ? -1 : 1;
          // (The line to turn about lies flat: across the way its thin side leans.)
          const lean = Math.hypot(ux, uz);
          const off = Math.atan2(lean, Math.abs(uy));
          let still = off < 0.015;
          if (!still) {
            const by = Math.min(off, step * (5 + 9 * off));
            if (lean > 1e-5) turn(k, (-side * uz) / lean, 0, (side * ux) / lean, by);
            else turn(k, 1, 0, 0, by);
          }
          kept[k + AT + 1] = Math.max(floor + reaches(k), kept[k + AT + 1] - step * 6);
          still = still && Math.hypot(kept[k + GOING], kept[k + GOING + 2]) < 0.15 && kept[k + AT + 1] <= floor + reaches(k) + 1e-4;
          if (still) {
            kept[k + STATE] = LYING;
            kept[k + AGE] = 0;
            stirring--;
          }
        }
        write(k);
      }
    }
    // Hand over what was written, and no more than that.
    if (to > from) {
      hand(place, dirty, from * 3, (to - from) * 3);
      hand(faces, dirtyFaces, from * 3, (to - from) * 3);
      hand(welded, dirtyWeld, from * 3, (to - from) * 3);
    }
    if (paintTo > paintFrom) hand(painted, dirtyPaint, paintFrom * 2, (paintTo - paintFrom) * 2);
    from = paintFrom = Infinity;
    to = paintTo = 0;
    if (!alive) head = high = held;
    solid.setDrawRange(start, high - start);
    line.setDrawRange(start, high - start);
    group.visible = alive > 0 || stuck > 0;
  };

  const clear = () => {
    for (let r = 0; r < most; r++) drop(r);
    if (stuck) {
      (place.array as Float32Array).fill(0, 0, held * 3);
      touched(0, held);
      stuck = 0;
    }
    update(0);
  };

  return { group, live: () => alive, moving: () => stirring, toss, stick, update, clear };
}
