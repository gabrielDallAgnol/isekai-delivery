import * as THREE from 'three';
import { BOARDS, BOX, clothOf, CONE, CREST, DARK, DISC, FLAT_LANTERN, LOG, LUMP, PALE, PAPER, PLASTER, RING, ROOF, ROPE, SHARD, SHEAF, SIGN, STRAW, THATCH_DARK, TIMBER, TRUNK, WHEEL, WOOD, type Pieces } from './pieces';
import { DYES, INDIGO, MADDER, MOSS } from './props';
import type { Part } from './things';

/**
 * What each kind of thing leaves when it breaks: which pieces, how big, painted with what, starting where they were
 * in the thing as it stood, and thrown how. A barrel goes to staves, hoops and a lid; a crate to boards and battens;
 * a bale to straw; a pot to shards; a handcart to its wheels, its bed and its shafts; a fence to its planks, with
 * its rail and its post left lying where it stood; a lean-to to the slabs of its roof.
 *
 * The sizes are the ones the things are made with in props.ts and builder.ts. If a thing is made differently there,
 * its pieces here are the ones to change. Nothing here knows why a thing broke: it is told only how fast whatever
 * broke it was going, and nothing at all if the thing only fell down.
 */

/** How fast whatever broke the thing was going over the ground, metres a second. Nothing, for a thing that only fell. */
export interface Blow {
  vx: number;
  vz: number;
}

// ---- One throw at a time: these are set, and then each piece is flung by them.
let pool: Pieces;
let chance: () => number = Math.random;
let blowX = 0;
let blowZ = 0;
/** How high the ground is where the thing stood. */
let foot = 0;
let at = new THREE.Matrix4();
const partTurn = new THREE.Quaternion();
const partPlace = new THREE.Vector3();
const partSize = new THREE.Vector3();
const spot = new THREE.Vector3();
const middle = new THREE.Vector3();
const basis = new THREE.Matrix4();
const turned = new THREE.Quaternion();
const ax = new THREE.Vector3();
const ay = new THREE.Vector3();
const az = new THREE.Vector3();
/** How pieces are thrown now: outward, up, how much of the blow they carry, how fast they tumble, how long they lie, how much the air holds them. */
let outward = 2.5;
let upward = 3;
let carried = 0.75;
let tumbling = 8;
let lying = 22;
let lightness = 0;

function mood(out: number, up: number, carry: number, tumble: number, lies = 22, light = 0): void {
  outward = out;
  upward = up;
  carried = carry;
  tumbling = tumble;
  lying = lies;
  lightness = light;
}

/**
 * Fling one piece. (x, y, z) is its middle in the part's own place, (sx, sy, sz) its size as it would lie, (lx, ly,
 * lz) the way its length points in that place and (tx, ty, tz) the way its thin side does.
 */
function fling(shape: number, paint: number, trim: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, lx = 1, ly = 0, lz = 0, tx = 0, ty = 1, tz = 0): void {
  ax.set(lx, ly, lz).normalize();
  ay.set(tx, ty, tz).normalize();
  az.crossVectors(ax, ay).normalize();
  ay.crossVectors(az, ax);
  turned.setFromRotationMatrix(basis.makeBasis(ax, ay, az)).premultiply(partTurn);
  spot.set(x, y, z).applyMatrix4(at);
  // Out from the middle of the thing, along with whatever hit it, and up.
  let ox = spot.x - middle.x;
  let oz = spot.z - middle.z;
  const far = Math.hypot(ox, oz);
  if (far > 0.02) {
    ox /= far;
    oz /= far;
  } else {
    const any = chance() * Math.PI * 2;
    ox = Math.sin(any);
    oz = Math.cos(any);
  }
  const out = outward * (0.4 + chance() * 0.9);
  const carry = carried * (0.35 + chance() * 0.6);
  const hard = Math.hypot(blowX, blowZ);
  // (A harder blow throws higher, and scatters a little to each side of its own way.)
  const aside = (chance() - 0.5) * 0.5 * carry;
  const vx = ox * out + blowX * carry - blowZ * aside;
  const vz = oz * out + blowZ * carry + blowX * aside;
  const vy = upward * (0.55 + chance() * 0.8) * (0.75 + Math.min(1, hard / 16) * 0.6);
  pool.toss(shape, paint, trim, spot.x, Math.max(spot.y, foot + 0.02), spot.z, sx, sy, sz, turned, vx, vy, vz, tumbling * (0.5 + chance()), lying, lightness);
}

/** A piece lying as it will lie, turned about the upright. */
function lay(shape: number, paint: number, trim: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, turn = 0): void {
  fling(shape, paint, trim, x, y, z, sx, sy, sz, Math.cos(turn), 0, -Math.sin(turn), 0, 1, 0);
}

/** Staves standing in a ring, as a barrel's or a tub's stand. */
function staves(radius: number, high: number, count: number, paint: number, y = 0): void {
  const wide = ((Math.PI * 2 * radius) / count) * 0.96;
  for (let k = 0; k < count; k++) {
    const a = ((k + chance() * 0.3) / count) * Math.PI * 2;
    fling(BOX, paint, paint, Math.sin(a) * radius, y + high / 2, Math.cos(a) * radius, high, 0.03, wide, 0, 1, 0, Math.sin(a), 0, Math.cos(a));
  }
}

/** Water thrown up out of something that held it. */
function drops(count: number, radius: number, y: number): void {
  const blue = clothOf(INDIGO);
  for (let k = 0; k < count; k++) {
    const a = chance() * Math.PI * 2;
    const big = 0.07 + chance() * 0.07;
    lay(LUMP, blue, blue, Math.sin(a) * radius * chance(), y, Math.cos(a) * radius * chance(), big, big * 0.8, big);
  }
}

/** Loose straw. */
function wisps(count: number, radius: number, y: number, high: number): void {
  for (let k = 0; k < count; k++) {
    const a = chance() * Math.PI * 2;
    lay(LUMP, STRAW, STRAW, Math.sin(a) * radius * chance(), y + chance() * high, Math.cos(a) * radius * chance(), 0.4 + chance() * 0.3, 0.05, 0.07 + chance() * 0.04, chance() * Math.PI);
  }
}

/** Throw the pieces of one part of a broken thing. `dice` is a run of chance from 0 to 1, and `ground` how high the ground is there. */
export function wreck(pieces: Pieces, part: Part, blow: Blow | null, dice: () => number, ground = 0): void {
  pool = pieces;
  foot = ground;
  chance = dice;
  blowX = blow?.vx ?? 0;
  blowZ = blow?.vz ?? 0;
  at = part.at;
  at.decompose(partPlace, partTurn, partSize);
  middle.copy(partPlace);
  const n = part.n;
  // What was hit is burst outward and carried along; what only fell comes down where it stood.
  const hit = blow !== null;
  const burst = (out: number, up: number, carry: number, tumble: number, lies = 22, light = 0) => (hit ? mood(out, up, carry, tumble, lies, light) : mood(out * 0.45, up * 0.3, 0, tumble * 0.5, lies, light));

  switch (part.kind) {
    case 'barrel': {
      burst(2.8, 3.4, 0.75, 9);
      staves(0.33, 0.8, 8, BOARDS);
      for (const y of [0.09, 0.38, 0.65]) lay(RING, DARK, DARK, 0, y, 0, 0.7, 0.045, 0.7);
      if (n[0]) {
        // (The lid goes straight up.)
        burst(0.8, 6, 0.5, 5);
        lay(DISC, PALE, PALE, 0, 0.83, 0, 0.73, 0.045, 0.73);
      } else drops(5, 0.25, 0.7);
      break;
    }
    case 'pails': {
      burst(1.5, 4.5, 0.6, 5);
      lay(BOX, PALE, PALE, 0, 0.82, 0, 0.84, 0.04, 0.84);
      burst(2.2, 5.5, 0.7, 7);
      for (const [x, y] of [[-0.16, 0.94], [0.16, 0.94], [0, 1.14]]) lay(DISC, DARK, BOARDS, x, y, 0, 0.26, 0.2, 0.26);
      break;
    }
    case 'tub': {
      burst(2.6, 2.6, 0.7, 8);
      staves(0.44, 0.36, 8, BOARDS);
      for (const y of [0.05, 0.25]) lay(RING, DARK, DARK, 0, y, 0, 0.92, 0.045, 0.92);
      drops(6, 0.4, 0.3);
      break;
    }
    case 'bucket': {
      burst(1.5, 5, 0.9, 9);
      lay(DISC, DARK, BOARDS, 0, 0.125, 0, 0.31, 0.25, 0.31);
      lay(BOX, WOOD, WOOD, 0, 0.39, 0, 0.34, 0.04, 0.04);
      break;
    }
    case 'cask': {
      burst(2.6, 3.2, 0.75, 8);
      staves(0.33, 0.62, 6, STRAW);
      for (const y of [0.11, 0.47]) lay(RING, ROPE, ROPE, 0, y, 0, 0.72, 0.045, 0.72);
      burst(0.8, 5.5, 0.5, 5);
      lay(DISC, PALE, PALE, 0, 0.63, 0, 0.6, 0.03, 0.6);
      break;
    }
    case 'bale': {
      // It lies with its ends toward +z and -z: two halves of it, the caps off its ends, and loose straw.
      burst(2.2, 3.2, 0.7, 6, 22, 0.25);
      for (const s of [-1, 1]) {
        fling(SHEAF, STRAW, STRAW, 0, 0.28, s * 0.2, 0.8, 0.3, 0.6, 0, 0, s, 0, 1, 0);
        fling(SHEAF, STRAW, STRAW, s * 0.1, 0.36, s * 0.1, 0.7, 0.25, 0.5, s, 0, 0.4, 0, 1, 0);
        fling(DISC, STRAW, STRAW, 0, 0.28, s * 0.45, 0.56, 0.05, 0.56, 1, 0, 0, 0, 0, s);
      }
      burst(2.6, 4, 0.6, 8, 18, 0.55);
      wisps(6, 0.3, 0.1, 0.4);
      break;
    }
    case 'crate': {
      const [w, h, d] = n;
      burst(2.6, 3.4, 0.75, 8);
      for (const s of [-1, 1]) {
        for (const j of [0, 1]) fling(BOX, BOARDS, BOARDS, 0, h * (0.25 + 0.5 * j), (s * d) / 2, w, 0.03, h / 2, 1, 0, 0, 0, 0, s);
        fling(BOX, BOARDS, BOARDS, (s * w) / 2, h / 2, 0, d, 0.03, h, 0, 0, 1, s, 0, 0);
        fling(BOX, WOOD, WOOD, 0, s < 0 ? 0.1 : h - 0.13, s * (d / 2 + 0.02), w + 0.045, 0.03, 0.075, 1, 0, 0, 0, 0, s);
      }
      lay(BOX, WOOD, WOOD, 0, h + 0.02, 0, w + 0.045, 0.035, d + 0.045);
      break;
    }
    case 'cart': {
      // Its wheels go off to either side, and the bed comes down between its shafts.
      burst(4.2, 2.4, 0.8, 3, 34);
      for (const s of [-1, 1]) fling(WHEEL, WOOD, DARK, s * 0.66, 0.5, 0, 1, 1, 1, 0, 0, 1, s, 0, 0);
      burst(1.4, 2.2, 0.55, 3, 34);
      lay(BOX, DARK, DARK, 0, 0.5, 0, 1.32, 0.07, 0.07);
      lay(BOX, BOARDS, BOARDS, 0, 0.62, -0.02, 1.0, 0.05, 1.75);
      for (const s of [-1, 1]) fling(BOX, WOOD, WOOD, s * 0.43, 0.5, 0.58, 3.05, 0.075, 0.075, 0, -0.26, 0.97, 0, 0.97, 0.26);
      lay(BOX, WOOD, WOOD, 0, 0.1, 2.5, 1.0, 0.065, 0.065);
      for (const z of [-0.86, 0.82]) fling(BOX, WOOD, WOOD, 0, 0.7, z, 1.0, 0.05, 0.16, 1, 0, 0, 0, 0, 1);
      break;
    }
    case 'lantern': {
      // Its place is where it hangs from. It comes down flat: paper, with its ribs and its cap showing.
      const [size, arm] = n;
      mood(hit ? 1.2 : 0.3, hit ? 2 : 0, hit ? 0.5 : 0, 3, 26, 0.35);
      lay(FLAT_LANTERN, PAPER, DARK, 0, -0.1 - 0.22 * size, 0, 0.46 * size, 0.06, 0.46 * size, chance() * 3);
      if (arm > 0) fling(BOX, TIMBER, TIMBER, 0, 0, -arm / 2, arm + 0.12, 0.06, 0.06, 0, 0, 1, 0, 1, 0);
      break;
    }
    case 'curtain': {
      // Its place is the middle of its rod. Each strip comes down by itself, crest and all.
      const [wide, drop, dye, ring] = n;
      const strips = Math.max(2, Math.round(wide / 0.85));
      const each = wide / strips;
      // (Only the four dyes of the shops have a crest on them. Undyed cloth and paper came down as blue shop curtains before.)
      const crest = DYES.includes(dye) ? CREST + (ring ? 4 : 0) + DYES.indexOf(dye) : clothOf(dye);
      // (Thrown well out, for cloth: so that it comes down on whatever else is coming down, and is seen.)
      mood(4.4, 2.4, hit ? 0.3 : 0, 3, 26, 0.8);
      middle.set(0, 0, -2).applyMatrix4(at);
      for (let i = 0; i < strips; i++) fling(BOX, crest, crest, -wide / 2 + (i + 0.5) * each, -0.015 - drop / 2, 0, each - 0.035, 0.012, drop, 1, 0, 0, 0, 0, 1);
      burst(1, 1.5, 0.4, 4, 26);
      lay(BOX, WOOD, WOOD, 0, 0, 0, wide + 0.18, 0.035, 0.035);
      break;
    }
    case 'banner': {
      // Its place is the foot of its pole, which falls its length; the cloth comes down after it.
      const [dye, band, side] = n;
      burst(0.6, 0.5, 0.25, 1.5, 30);
      fling(BOX, WOOD, WOOD, 0, 2.45, 0, 4.9, 0.07, 0.07, 0, 1, 0, 0, 0, 1);
      lay(BOX, WOOD, WOOD, side * 0.36, 4.66, 0, 0.8, 0.04, 0.04);
      burst(1, 0.5, 0.3, 2, 30, 0.85);
      fling(BOX, clothOf(dye), clothOf(dye), side * 0.38, 3.36, 0, 0.6, 0.012, 2.45, 1, 0, 0, 0, 0, 1);
      fling(BOX, clothOf(band), clothOf(band), side * 0.38, 4.08, 0.03, 0.6, 0.014, 0.3, 1, 0, 0, 0, 0, 1);
      break;
    }
    case 'sign': {
      const mark = SIGN + Math.max(0, DYES.indexOf(n[0]));
      burst(1.6, 2, 0.4, 3, 30);
      fling(BOX, mark, PALE, 0, 0.41, 0, 1.3, 0.06, 0.56, 1, 0, 0, 0, 0, 1);
      lay(BOX, TIMBER, TIMBER, 0, 0.04, 0, 1.0, 0.2, 0.3);
      lay(BOX, TIMBER, TIMBER, 0, 0.71, 0, 1.46, 0.05, 0.22);
      break;
    }
    case 'firewood': {
      // The stack tumbles: every log by itself, some with the pale ends of this week's splitting.
      const [wide, high, log = 0] = n;
      if (log) {
        // (Trunks are too heavy to fly: they are pushed apart and roll, and a few break.)
        burst(2, 2, 0.5, 3, 26);
        for (let k = 0; k < 5; k++) {
          const long = log * (k < 2 ? 0.95 : 0.3 + chance() * 0.25);
          fling(TRUNK, WOOD, PALE, (chance() - 0.5) * (log - long), 0.15 + chance() * high, (chance() - 0.5) * 0.8, long, 0.38, 0.38);
        }
        break;
      }
      const logs = Math.min(16, Math.max(6, Math.round(wide * high * 14)));
      burst(2.2, 2.8, 0.6, 7);
      for (let k = 0; k < logs; k++) {
        const dark = chance() < 0.3;
        fling(LOG, dark ? TIMBER : WOOD, chance() < 0.45 ? PALE : WOOD, (chance() - 0.5) * wide, 0.1 + chance() * high, 0.21, 0.36, 0.17, 0.19, 0, 0, 1, 0, 1, 0);
      }
      for (const s of [-1, 1]) fling(BOX, TIMBER, TIMBER, s * (wide / 2 + 0.035), (high + 0.2) / 2, 0.35, high + 0.2, 0.07, 0.07, 0, 1, 0, 0, 0, 1);
      break;
    }
    case 'ladder': {
      // It leans on the wall behind its place: its two rails, and some of its rungs.
      const long = n[0];
      const up = Math.sqrt(long * long - 0.64);
      burst(1.6, 2.4, 0.6, 4, 26);
      for (const s of [-1, 1]) fling(BOX, WOOD, WOOD, s * 0.22, up / 2, 0.43, long, 0.055, 0.055, 0, up, -0.8, 1, 0, 0);
      for (let t = 0.5; t < long - 0.2; t += 0.62) lay(BOX, WOOD, WOOD, 0, (t / long) * up, 0.03 + 0.8 * (1 - t / long), 0.48, 0.045, 0.045);
      break;
    }
    case 'broom': {
      burst(1.5, 4, 0.9, 9);
      fling(BOX, WOOD, WOOD, 0, 0.87, 0.15, 1.17, 0.03, 0.03, 0, 0.98, -0.18, 1, 0, 0);
      fling(SHEAF, STRAW, STRAW, 0, 0.21, 0.3, 0.5, 0.16, 0.34, 0, -1, 0, 0, 0, 1);
      break;
    }
    case 'pine': {
      // The pot shatters, and the little tree is thrown out of it.
      const blue = clothOf(INDIGO);
      const green = clothOf(MOSS);
      burst(2.8, 3.2, 0.7, 11);
      for (let k = 0; k < 6; k++) {
        const a = ((k + chance() * 0.4) / 6) * Math.PI * 2;
        fling(SHARD, blue, blue, Math.sin(a) * 0.17, 0.13, Math.cos(a) * 0.17, 0.2 + chance() * 0.06, 0.03, 0.2, Math.cos(a), 0, -Math.sin(a), Math.sin(a), 0, Math.cos(a));
      }
      burst(1.6, 3.6, 0.8, 6);
      fling(BOX, TIMBER, TIMBER, 0.02, 0.5, 0, 0.6, 0.05, 0.05, 0, 1, 0, 0, 0, 1);
      for (const [x, y, z, r] of [[0.12, 0.58, 0.04, 0.2], [-0.14, 0.76, -0.02, 0.19], [0, 0.95, 0.02, 0.16]]) lay(LUMP, green, green, x, y, z, r * 2.3, r * 1.5, r * 2.3);
      break;
    }
    case 'trough': {
      burst(2.2, 2.6, 0.7, 5, 26);
      for (const s of [-1, 1]) {
        fling(BOX, BOARDS, BOARDS, 0, 0.26, s * 0.24, 1.5, 0.03, 0.36, 1, 0, 0, 0, 0, s);
        fling(BOX, BOARDS, BOARDS, s * 0.74, 0.26, 0, 0.5, 0.03, 0.36, 0, 0, 1, s, 0, 0);
        lay(BOX, WOOD, WOOD, s * 0.55, 0.05, 0, 0.1, 0.1, 0.56);
      }
      lay(BOX, BOARDS, BOARDS, 0, 0.1, 0, 1.5, 0.03, 0.5);
      drops(7, 0.6, 0.45);
      break;
    }
    case 'bench': {
      burst(2, 2.8, 0.7, 5, 26);
      lay(BOX, BOARDS, BOARDS, 0, 0.41, 0, 1.8, 0.06, 0.62);
      for (const s of [-1, 1]) fling(BOX, WOOD, WOOD, s * 0.72, 0.19, 0, 0.5, 0.06, 0.38, 0, 0, 1, s, 0, 0);
      lay(BOX, WOOD, WOOD, 0, 0.165, 0, 1.5, 0.05, 0.05);
      if (n[0]) {
        burst(1.4, 3.4, 0.5, 3, 26, 0.7);
        lay(BOX, clothOf(MADDER), PALE, 0, 0.47, 0, 1.84, 0.02, 0.62);
      }
      break;
    }
    case 'tray': {
      const blue = clothOf(INDIGO);
      burst(2.2, 4, 0.8, 10);
      lay(BOX, DARK, DARK, 0, 0.012, 0, 0.42, 0.025, 0.3);
      for (let k = 0; k < 3; k++) lay(SHARD, blue, blue, -0.09, 0.08, 0, 0.1, 0.02, 0.09, chance() * 6);
      for (const z of [-0.07, 0.07]) lay(DISC, PALE, PALE, 0.1, 0.05, z, 0.07, 0.045, 0.07);
      break;
    }
    case 'parasol': {
      // The pole goes over, and the canopy comes down after it like a hat, its ribs out of it.
      const red = clothOf(MADDER);
      burst(1, 1, 0.4, 1.5, 30);
      fling(BOX, WOOD, WOOD, 0, 1.25, 0, 2.5, 0.064, 0.064, 0, 1, 0, 0, 0, 1);
      lay(BOX, WOOD, WOOD, 0, 0.08, 0, 0.34, 0.16, 0.34);
      burst(1.2, 1.5, 0.45, 1.2, 30, 0.9);
      lay(DISC, red, red, 0, 2.28, 0, 2.9, 0.05, 2.9);
      burst(2.2, 2.5, 0.5, 5, 30, 0.3);
      for (let k = 0; k < 6; k++) {
        const a = ((k + 0.5) / 6) * Math.PI * 2;
        fling(BOX, PALE, PALE, Math.sin(a) * 0.75, 2.3, Math.cos(a) * 0.75, 1.45, 0.028, 0.028, Math.sin(a), -0.3, Math.cos(a), -Math.cos(a), 0, Math.sin(a));
      }
      break;
    }
    case 'fence': {
      // A stretch of it, along x: its planks are driven out, and its rail and its post are left lying where it stood.
      const [long, high, posts] = n;
      const planks = Math.max(2, Math.round(long / 0.42));
      const each = long / planks;
      burst(1.8, 3, 0.8, 8, 26);
      for (let k = 0; k < planks; k++) fling(BOX, BOARDS, BOARDS, -long / 2 + (k + 0.5) * each, high / 2, 0, high, 0.05, each, 0, 1, 0, 0, 0, 1);
      mood(0.3, 1.2, hit ? 0.16 : 0, 1.2, 40);
      lay(BOX, WOOD, WOOD, 0, high + 0.03, 0, long, 0.05, 0.15);
      for (let k = 0; k < posts; k++) fling(BOX, TIMBER, TIMBER, (k ? 1 : -1) * (long / 2), (high + 0.14) / 2, 0.02, high + 0.14, 0.12, 0.12, 0, 1, 0, 0, 0, 1);
      break;
    }
    case 'rail': {
      // Its place is the foot of its stake. The poles of split bamboo snap and go on with the car; the stake is torn out.
      const [long, high] = n;
      burst(1.6, 3, 0.7, 6, 40, 0.15);
      if (long) {
        const snaps = long * (0.35 + chance() * 0.3);
        fling(BOX, PAPER, PAPER, snaps / 2, high * 0.83, 0, snaps, 0.05, 0.09);
        fling(BOX, PAPER, PAPER, (long + snaps) / 2, high * 0.83, 0, long - snaps, 0.05, 0.09);
        fling(BOX, PAPER, PAPER, long / 2, high * 0.45, 0, long * 0.96, 0.05, 0.09);
      }
      fling(BOX, WOOD, WOOD, 0, high / 2, 0, high, 0.11, 0.11, 0, 1, 0, 0, 0, 1);
      lay(LUMP, STRAW, STRAW, 0, high, 0, 0.24, 0.16, 0.24);
      break;
    }
    case 'snow': {
      // Wet and heavy: it goes up in lumps no larger than a fist or a head, and in a cloud.
      const [radius, high] = n;
      burst(2, 3.4, 0.6, 9, 34, 0.25);
      for (let k = 0; k < 16; k++) {
        const a = chance() * Math.PI * 2;
        const big = 0.09 + 0.17 * chance() ** 2 * high;
        fling(LUMP, PLASTER, PLASTER, Math.sin(a) * radius * 0.6 * chance(), high * (0.2 + 0.6 * chance()), Math.cos(a) * radius * 0.5 * chance(), big * 1.3, big, big);
      }
      break;
    }
    case 'stack': {
      // The sheaves that leaned round the pole, the hat that was tied over them, and a great deal of loose straw.
      const [radius, high] = n;
      burst(3, 3.2, 0.6, 5, 26, 0.3);
      for (let k = 0; k < 7; k++) {
        const a = ((k + chance() * 0.4) / 7) * Math.PI * 2;
        fling(SHEAF, STRAW, STRAW, Math.sin(a) * radius * 0.5, high * 0.36, Math.cos(a) * radius * 0.5, high * 0.75, 0.34, radius * 0.8, Math.sin(a) * 0.35, -0.94, Math.cos(a) * 0.35, Math.cos(a), 0, -Math.sin(a));
      }
      burst(1.2, 5, 0.5, 3, 26, 0.3);
      fling(CONE, STRAW, STRAW, 0, high * 0.88, 0, high * 0.3, radius * 0.9, radius * 0.9, 0, 1, 0, 0, 0, 1);
      burst(3.4, 4.6, 0.6, 8, 20, 0.6);
      wisps(10, radius, 0.2, high * 0.7);
      burst(0.8, 1, 0.4, 2, 26);
      fling(BOX, WOOD, WOOD, 0, high * 0.5 + 0.2, 0, high * 0.9, 0.07, 0.07, 0, 1, 0, 0, 0, 1);
      break;
    }
    case 'post': {
      burst(1, 3, 0.85, 7, 30);
      fling(BOX, TIMBER, TIMBER, 0, n[0] / 2, 0, n[0], 0.14, 0.14, 0, 1, 0, 0, 0, 1);
      break;
    }
    case 'leanto': {
      // The building's own place: the roof comes down in slabs in front of the wall it leaned on, and the rail with it.
      const [w, d, high, fall, out] = n;
      const slabs = Math.max(1, Math.round((w + 0.4) / 1.9));
      const each = (w + 0.4) / slabs;
      const slope = Math.hypot(fall, out);
      // (They fall away from the wall, whatever brought them down: the middle they are thrown out from is the wall's.)
      middle.set(0, 0, d / 2 - 2).applyMatrix4(at);
      mood(0.7, 0, hit ? 0.1 : 0, 1.4, 60);
      for (let k = 0; k < slabs; k++) fling(BOX, THATCH_DARK, THATCH_DARK, -(w + 0.4) / 2 + (k + 0.5) * each, high - fall / 2, d / 2 + out / 2, each - 0.04, 0.09, slope, 1, 0, 0, 0, out, fall);
      mood(1.1, 0, hit ? 0.1 : 0, 1, 60);
      lay(BOX, TIMBER, TIMBER, 0, high - fall - 0.04, d / 2 + out - 0.15, w + 0.4, 0.12, 0.12);
      break;
    }
    case 'shed': {
      // Knocked flat: its plank doors, its plastered sides with the boards at their foot, its posts and beams, and the
      // thatch that sat on them, in four slabs and the cap of its ridge.
      const [w, d, h, eaves, ridge, tone] = n;
      const thatch = tone >= 3 ? THATCH_DARK : ROOF + tone;
      burst(2.4, 2.6, 0.5, 3.5, 60);
      for (const s of [-1, 1]) {
        for (const x of [-w / 4, w / 4]) fling(BOX, BOARDS, BOARDS, x, h / 2, (s * d) / 2, h, 0.05, w / 2, 0, 1, 0, 0, 0, s);
        fling(BOX, PLASTER, PLASTER, (s * w) / 2, h * 0.62, 0, d, 0.05, h * 0.56, 0, 0, 1, s, 0, 0);
        fling(BOX, BOARDS, BOARDS, (s * w) / 2, h * 0.15, 0, d, 0.05, h * 0.28, 0, 0, 1, s, 0, 0);
        lay(BOX, TIMBER, TIMBER, 0, h - 0.11, (s * d) / 2, w + 0.2, 0.2, 0.2);
        for (const sx of [-1, 1]) fling(BOX, TIMBER, TIMBER, (sx * w) / 2, h / 2, (s * d) / 2, h, 0.2, 0.2, 0, 1, 0, 0, 0, 1);
      }
      burst(1.6, 1.2, 0.35, 1.6, 60);
      const a = w / 2 + eaves;
      const b = d / 2 + eaves;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lay(BOX, thatch, thatch, (sx * a) / 2, (h + ridge) / 2, (sz * b) / 2, a, 0.3, b);
      fling(SHEAF, thatch, thatch, 0, ridge, 0, Math.max(w, d) * 0.7, 0.4, 1.1);
      burst(3, 4, 0.5, 8, 24, 0.6);
      wisps(9, Math.max(a, b), h * 0.8, ridge - h);
      break;
    }
  }
}
