import * as THREE from 'three';
import type { Look } from './boardLoads';
import { BLUE, box, CREAM, DARK, piece, RED, ROPE, round, STRAW, WOOD } from './jobsShapes';
import type { WrittenJob } from './jobsList';

/**
 * What the loads of the day's board look like on the roof (boardLoads.ts, `look`): built as the written ones are
 * (jobsThings.ts), x across the car, z toward its nose, y up from the roof. Each has to be known for what it is from behind
 * and at 40 m/s, so it is one large shape in its own colours and no more than some hundred triangles.
 */
/** These look like a load there is already. */
export const AS_WRITTEN: Partial<Record<Look, WrittenJob>> = { crate: 'bowls', tub: 'carp', ice: 'ice', letter: 'letter', lamp: 'candle' };

const EARTH = 0x7a4a30;
const LEAF = 0x5d7a3f;
const PINK = 0xe9a3ae;
const SNOW = 0xeef4f8;
const ball = (colour: number, r: number, x: number, y: number, z: number, flat = 1, sides = 8) => piece(new THREE.SphereGeometry(r, sides, 6).scale(1, flat, 1), colour, x, y, z);
/** Two ropes across it, at its height and as wide as it is. */
const ropes = (wide: number, high: number, at = 0.3) => [-at, at].flatMap((z) => [box(ROPE, wide + 0.04, 0.035, 0.05, 0, high + 0.012, z), ...[-1, 1].map((k) => box(ROPE, 0.035, high, 0.05, (k * (wide + 0.02)) / 2, high / 2, z))]);
/** A barrel standing up, open or shut. */
const barrel = (x: number, z: number, r: number, h: number, top: number) => [
  round(WOOD, r * 0.9, r * 0.86, h, x, h / 2, z, 14), round(WOOD, r, r, h * 0.42, x, h / 2, z, 14),
  ...[0.13, 0.87].map((y) => round(DARK, r * 0.95, r * 0.95, 0.05, x, h * y, z, 14)), round(top, r * 0.8, r * 0.8, 0.02, x, h + 0.005, z, 14),
];
/** A clay jar, tied shut with a cloth. */
const jar = (x: number, z: number, colour: number, size = 1) => [round(colour, 0.1 * size, 0.13 * size, 0.15 * size, x, 0.075 * size, z, 9), round(colour, 0.07 * size, 0.13 * size, 0.14 * size, x, 0.22 * size, z, 9), round(CREAM, 0.045 * size, 0.09 * size, 0.07 * size, x, 0.32 * size, z, 9)];

export const BOARD_LOADS: Partial<Record<Look, () => THREE.BufferGeometry[]>> = {
  // A flat box in a green cloth, its corners knotted on top.
  box: () => [
    box(LEAF, 0.86, 0.34, 0.9, 0, 0.17, 0), box(0x6f8f4c, 0.9, 0.05, 0.94, 0, 0.03, 0), ...[-1, 1].map((k) => box(0x6f8f4c, 0.42, 0.1, 0.13, k * 0.15, 0.41, 0, [0, 0.3 * k, k * -0.5])), round(CREAM, 0.07, 0.09, 0.1, 0, 0.38, 0, 8), ...ropes(0.88, 0.35, 0.33),
  ],
  // Rolls and folds of cloth, one end hanging loose.
  cloth: () => [
    ...[[-0.3, 0.12, CREAM], [0, 0.12, BLUE], [0.3, 0.12, RED], [-0.15, 0.36, 0x6f8f4c], [0.16, 0.36, 0xf0a030]].map(([x, y, colour]) => round(colour, 0.14, 0.14, 1.15, x, y, 0, 10, [Math.PI / 2, 0, 0])),
    ...[[-0.3, 0.12], [0, 0.12], [0.3, 0.12], [-0.15, 0.36], [0.16, 0.36]].map(([x, y]) => round(DARK, 0.03, 0.03, 1.22, x, y, 0, 6, [Math.PI / 2, 0, 0])),
    box(RED, 0.27, 0.02, 0.42, 0.3, 0.15, -0.72, [0.45, 0, 0]), ...ropes(0.9, 0.5, 0.34),
  ],
  // Four straw sacks and one on top.
  sacks: () => [
    ...[[-0.24, 0.17, -0.27], [0.24, 0.17, -0.27], [-0.24, 0.17, 0.27], [0.24, 0.17, 0.27], [0, 0.44, 0]].flatMap(([x, y, z]) => [round(STRAW, 0.18, 0.2, 0.44, x, y, z, 9, [Math.PI / 2, 0, 0]), ...[-0.13, 0.13].map((d) => round(0xa8793f, 0.21, 0.21, 0.035, x, y, z + d, 9, [Math.PI / 2, 0, 0]))]),
    ...ropes(0.92, 0.42, 0.27),
  ],
  // Rows of jars in a tray.
  jars: () => [box(WOOD, 0.96, 0.1, 1.02, 0, 0.05, 0), box(DARK, 0.86, 0.02, 0.92, 0, 0.105, 0), ...[-0.3, 0, 0.3].flatMap((x) => [-0.33, 0, 0.33].flatMap((z) => jar(x, z, (x + z) * 10 % 2 ? EARTH : 0x8a5a3c))).map((g) => g.translate(0, 0.1, 0)), box(ROPE, 1, 0.04, 0.04, 0, 0.3, 0.17), box(ROPE, 1, 0.04, 0.04, 0, 0.3, -0.17)],
  // One large barrel, open, full to the brim.
  barrel: () => [...barrel(0, 0, 0.5, 0.7, 0xcfe3dc), round(0xeef6f2, 0.16, 0.16, 0.02, 0.12, 0.722, 0.1, 9), ...[-1, 1].map((k) => box(ROPE, 0.75, 0.035, 0.035, k * 0.5, 0.32, 0, [0, 0, -k * 0.95]))],
  // A wide vat with blue in it and blue over its edge.
  vat: () => [round(WOOD, 0.56, 0.5, 0.42, 0, 0.21, 0, 16), ...[0.12, 0.33].map((y) => round(DARK, 0.55 + y * 0.07, 0.545 + y * 0.07, 0.05, 0, y, 0, 16)), round(0x2b3f8c, 0.5, 0.5, 0.02, 0, 0.425, 0, 16), round(0x5a74c4, 0.2, 0.2, 0.012, 0.16, 0.44, 0.14, 10), box(0x2b3f8c, 0.13, 0.26, 0.02, 0.1, 0.31, -0.565, [0.1, 0, 0]), box(0x2b3f8c, 0.07, 0.17, 0.02, -0.12, 0.35, -0.565, [0.1, 0, 0])],
  // Two round steaming baskets, one on the other, with a cloth between.
  basket: () => [0, 1].flatMap((k) => [round(0xc79a58, 0.47, 0.45, 0.2, 0, 0.12 + k * 0.25, 0, 14), round(0x8a6232, 0.485, 0.485, 0.035, 0, 0.04 + k * 0.25, 0, 14), round(0x8a6232, 0.485, 0.485, 0.035, 0, 0.21 + k * 0.25, 0, 14)]).concat([round(CREAM, 0.1, 0.44, 0.13, 0, 0.55, 0, 12), ball(0x8a6232, 0.055, 0, 0.63, 0), box(ROPE, 1.02, 0.04, 0.05, 0, 0.5, 0.2), box(ROPE, 1.02, 0.04, 0.05, 0, 0.5, -0.2)]),
  // A drum lying on its side, its skin toward whoever drives behind.
  drum: () => [box(DARK, 0.9, 0.08, 0.14, 0, 0.04, -0.3), box(DARK, 0.9, 0.08, 0.14, 0, 0.04, 0.3), round(RED, 0.42, 0.42, 0.62, 0, 0.5, 0, 16, [Math.PI / 2, 0, 0]), round(0xb23626, 0.45, 0.45, 0.3, 0, 0.5, 0, 16, [Math.PI / 2, 0, 0]), ...[-1, 1].flatMap((k) => [round(0x2b1a18, 0.43, 0.43, 0.09, 0, 0.5, k * 0.31, 16, [Math.PI / 2, 0, 0]), round(CREAM, 0.385, 0.385, 0.02, 0, 0.5, k * 0.36, 16, [Math.PI / 2, 0, 0]), round(0x2b1a18, 0.1, 0.1, 0.012, 0, 0.5, k * 0.372, 10, [Math.PI / 2, 0, 0])]), box(ROPE, 0.94, 0.05, 0.05, 0, 0.2, 0)],
  // A bell in a frame of beams, wrapped where it could be struck.
  bell: () => [
    box(WOOD, 0.98, 0.08, 0.9, 0, 0.04, 0), ...[-1, 1].map((k) => box(DARK, 0.09, 0.95, 0.09, k * 0.42, 0.5, 0)), box(DARK, 1.04, 0.09, 0.12, 0, 0.98, 0),
    round(0x4f6b52, 0.23, 0.29, 0.5, 0, 0.45, 0, 14), round(0x4f6b52, 0.1, 0.23, 0.13, 0, 0.765, 0, 14), round(0x6f8f70, 0.305, 0.305, 0.05, 0, 0.22, 0, 14), round(DARK, 0.03, 0.03, 0.12, 0, 0.88, 0, 6), round(CREAM, 0.3, 0.3, 0.11, 0, 0.38, 0, 14), box(ROPE, 1.02, 0.04, 0.05, 0, 0.1, 0.2), box(ROPE, 1.02, 0.04, 0.05, 0, 0.1, -0.2),
  ],
  // A great coil of rope, and its end.
  rope: () => [...[0, 1, 2, 3].map((k) => piece(new THREE.TorusGeometry(0.42 - (k % 2) * 0.03, 0.085, 6, 16), k % 2 ? 0xc9b37c : ROPE, 0, 0.09 + k * 0.13, 0, [Math.PI / 2, 0, k * 0.5])), round(ROPE, 0.045, 0.045, 0.6, 0.3, 0.55, -0.25, 6, [1.1, 0, 0.5]), box(DARK, 1, 0.04, 0.08, 0, 0.02, 0)],
  // Seven flat stones, each smaller than the one under it and none quite over it.
  stones: () => [box(WOOD, 0.98, 0.06, 0.98, 0, 0.03, 0), ...[[0.44, 0, 0x7d7b76], [0.38, 0.05, 0x928d84], [0.33, -0.03, 0x6d6c69], [0.27, 0.04, 0x9a968c], [0.21, -0.02, 0x7d7b76], [0.15, 0.03, 0xa39c8d], [0.09, 0, 0x6d6c69]].map(([r, off, colour], k) => ball(colour, r, off, 0.13 + k * 0.145, off * -0.6, 0.2 / r > 0.75 ? 0.75 : 0.09 / r + 0.02, 9)), ...[-1, 1].map((k) => box(ROPE, 0.7, 0.03, 0.03, k * 0.47, 0.3, 0, [0, 0, -k * 0.9]))],
  // A tall chest with drawn iron corners.
  chest: () => [box(0x7a3b26, 0.72, 0.52, 1.02, 0, 0.3, 0), box(0x8c4a30, 0.78, 0.07, 1.08, 0, 0.58, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => box(0x2b1a18, 0.1, 0.56, 0.1, x * 0.33, 0.3, z * 0.48))), box(0xd9a441, 0.16, 0.14, 0.03, 0, 0.42, -0.52), ...[-0.3, 0.3].map((z) => box(DARK, 0.86, 0.06, 0.1, 0, 0.03, z)), ...ropes(0.8, 0.62, 0.24)],
  // A tall vase with a bough in flower over the whole roof.
  branch: () => [
    round(BLUE, 0.1, 0.2, 0.3, 0, 0.17, 0, 12), round(BLUE, 0.13, 0.1, 0.12, 0, 0.37, 0, 12), box(WOOD, 0.8, 0.05, 0.8, 0, 0.025, 0),
    round(EARTH, 0.025, 0.04, 0.8, 0.08, 0.75, 0, 6, [0.25, 0, -0.3]), round(EARTH, 0.015, 0.025, 0.55, -0.12, 0.8, 0.02, 5, [-0.3, 0, 0.75]), round(EARTH, 0.012, 0.02, 0.5, 0.36, 1.05, 0.2, 5, [0.6, 0, -0.95]),
    ...[[0.2, 1.15, 0.14, 0.17], [-0.3, 1.02, -0.08, 0.15], [0.52, 1.18, 0.33, 0.14], [0.02, 0.98, 0.16, 0.12], [-0.13, 0.88, -0.12, 0.1], [0.35, 0.95, 0.12, 0.12], [0.24, 1.3, 0.28, 0.1], [-0.42, 1.13, -0.13, 0.09]].map(([x, y, z, r], k) => ball(k % 3 ? PINK : 0xf6d3d6, r, x, y, z, 0.8, 7)),
    ...[-1, 1].map((k) => box(ROPE, 0.6, 0.03, 0.03, k * 0.3, 0.2, 0, [0, 0, -k * 0.6])),
  ],
  // A box that is shut, with snow coming out of it all the same.
  snow: () => [box(WOOD, 0.86, 0.5, 0.96, 0, 0.27, 0), ...[0.08, 0.45].map((y) => box(DARK, 0.9, 0.05, 1, 0, y, 0)), box(SNOW, 0.94, 0.09, 1.04, 0, 0.55, 0), ball(SNOW, 0.3, -0.12, 0.58, 0.1, 0.4), ball(SNOW, 0.24, 0.2, 0.58, -0.2, 0.45), ...[[-0.36, -0.53], [0.05, -0.53], [0.3, -0.53]].map(([x, z], k) => round(0xcfe6f2, 0.045, 0.002, 0.18 + k * 0.05, x, 0.44, z, 6)), ...ropes(0.92, 0.6, 0.28)],
  // White walls, red roofs, and a flag that says nothing.
  cake: () => [
    round(CREAM, 0.52, 0.52, 0.07, 0, 0.035, 0, 18), box(0xfffaf0, 0.62, 0.26, 0.62, 0, 0.2, 0), box(PINK, 0.68, 0.04, 0.68, 0, 0.34, 0), box(0xfffaf0, 0.38, 0.22, 0.38, 0, 0.47, 0), round(PINK, 0.03, 0.34, 0.16, 0, 0.66, 0, 4, [0, Math.PI / 4, 0]),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].flatMap(([x, z]) => [round(0xfffaf0, 0.09, 0.1, 0.42, x * 0.31, 0.28, z * 0.31, 9), round(RED, 0.005, 0.13, 0.17, x * 0.31, 0.57, z * 0.31, 9)]), box(0xa8793f, 0.2, 0.03, 0.2, 0, 0.09, -0.42),
  ],
  // An iron pot under a wide lid that does not quite shut, on a ring of straw.
  pot: () => [round(STRAW, 0.42, 0.46, 0.1, 0, 0.05, 0, 14), round(0x3a3431, 0.46, 0.3, 0.32, 0, 0.25, 0, 14), round(0x4a433f, 0.48, 0.48, 0.05, 0, 0.42, 0, 14), round(0xd98a3a, 0.4, 0.4, 0.02, 0, 0.45, 0, 14), round(0xf6c266, 0.17, 0.17, 0.012, 0.1, 0.465, -0.08, 9), ...[-1, 1].map((k) => piece(new THREE.TorusGeometry(0.1, 0.025, 5, 10), 0x3a3431, k * 0.5, 0.4, 0, [0, 0, 0])), ...[-1, 1].map((k) => box(ROPE, 0.6, 0.035, 0.035, k * 0.55, 0.2, 0, [0, 0, -k * 0.75]))],
  // A sack that is too full, and red leaves out of its mouth.
  leaves: () => [ball(0xb89a62, 0.46, 0, 0.36, 0.05, 0.85, 10), round(0xb89a62, 0.3, 0.2, 0.2, 0, 0.76, -0.12, 10, [-0.5, 0, 0]), box(ROPE, 0.42, 0.05, 0.42, 0, 0.68, -0.08, [-0.5, 0.4, 0]), ...[[0, 0.93, -0.2, 0xc8412f], [0.16, 0.88, -0.24, 0xd9702a], [-0.16, 0.9, -0.12, 0xa92d20], [0.05, 0.98, -0.1, 0xe0912f], [0.42, 0.06, -0.4, 0xc8412f], [-0.36, 0.06, -0.45, 0xd9702a], [-0.45, 0.06, 0.3, 0xa92d20]].map(([x, y, z, colour]) => ball(colour, 0.13, x, y, z, 0.5, 6)), box(ROPE, 1, 0.04, 0.05, 0, 0.55, 0.22), box(ROPE, 1, 0.04, 0.05, 0, 0.3, -0.35)],
  // A paper kite wider than the car, propped up toward whoever drives behind, or he would see its edge and no more; its tail hangs down.
  kite: () => [
    ...[
      box(CREAM, 1.2, 0.02, 0.95, 0, 0, 0), box(BLUE, 0.44, 0.03, 0.44, 0, 0.005, 0, [0, Math.PI / 4, 0]), box(DARK, 1.26, 0.03, 0.035, 0, 0.02, 0.2), box(DARK, 0.035, 0.03, 1.02, 0, 0.015, 0), ...[-1, 1].map((k) => box(RED, 0.2, 0.025, 0.95, k * 0.5, 0.003, 0)), ...[-0.42, 0.42].map((x) => box(RED, 0.1, 0.02, 0.4, x, -0.02, -0.62, [-0.35, x * 0.5, 0])),
    ].map((g) => g.rotateX(-0.72).translate(0, 0.42, 0.05)),
    ...[-0.35, 0.35].map((x) => box(WOOD, 0.05, 0.62, 0.05, x, 0.32, 0.36)), box(WOOD, 0.9, 0.05, 0.95, 0, 0.025, 0),
  ],
};
