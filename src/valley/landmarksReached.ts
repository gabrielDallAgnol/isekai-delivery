import { C, chance, Kit, paint, type Point } from './landmarksKit';
import { lineOf } from './landmarksMountain';
import type { Site } from './landmarksSites';
import type { ValleyLand } from './valleyLand';

/**
 * One thing each for the stretches that had none: something that is seen from the far end of a street, driven at, and then
 * driven through or round.
 *
 *   - NEEDLE STREET is five hundred metres of brown boards. In the middle of its long north half stands a needle as high
 *     as three houses, its eye over the street, and the thread that comes out of it goes from roof to roof ahead of the car, as far as Ink Lane.
 *   - INK LANE meets Needle Street and the diagonal in one bare square. A crooked pine stands in the middle of it now,
 *     with a way round it on every side: ink is made of the soot of pines.
 *   - FAN ISLAND had four corners between the same two rows. The outer row is taken away at each (CLEARED in landmarksSites.ts),
 *     so that the car comes out over the sea, every time with something else on its other side.
 */

const STEEL = paint(0xb9bcc0);
const THREAD = paint(0xc8792f);
const CANE = paint(0xb59a5e);

/** Half as wide as the street, and how high the eye is and the whole needle. */
const [EYE, SHAFT] = [12.4, 23];
/**
 * The thread goes out of the eye to a cane on a roof on the one side, to one on the other side further on, and so on: metres
 * along the street, and how high. To the south it ends before Salt Lane, and to the north it is tied to the pine at Ink Lane.
 */
const STITCHES: Record<'south' | 'north', Array<[along: number, up: number]>> = { south: [[15, 7.2], [33, 6.6]], north: [[-15, 7.2], [-33, 6.6], [-50, 7]] };
const TO_THE_PINE: Point = [8.8, 7.4, -72.6];

export function needleEye(k: Kit, half: number): void {
  // The eye: upright as high as a car with its load, and from there both sides lean over to each other.
  const n = 9;
  const side = (i: number): [x: number, y: number] => {
    const t = i / n;
    return [half * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.3) / 0.7) ** 2)), -0.4 + t * EYE];
  };
  for (const s of [1, -1]) {
    const y = k.floor(s * half, 0);
    k.box(C.stone, 0.95, 0.75, 1.2, s * half, y - 0.4, 0);
    k.stopPost(s * half, 0, 0.34);
    for (let i = 0; i < n; i++) {
      const [[x0, y0], [x1, y1]] = [side(i), side(i + 1)];
      const low = i ? y0 : Math.min(y0, y - 0.3);
      k.beam(STEEL, [s * x0, low, 0], [s * x1, y1, 0], 0.5, 0.62, i === 0, i % 2 ? 0.94 : 1.05);
    }
  }
  // And above it the needle goes on to its point.
  k.rod(STEEL, 0.62, 0.42, 4.6, 0, EYE - 0.9, 0, 8, false);
  k.rod(STEEL, 0.42, 0.03, SHAFT - EYE - 3.7, 0, EYE + 3.7, 0, 8);
  // The thread, over the beam's own middle and out to both ends of the street.
  for (const way of ['south', 'north'] as const) {
    let from: Point = [0, 7.6, 0];
    for (const [i, [along, up]] of STITCHES[way].entries()) {
      const s = (i % 2 ? 1 : -1) * Math.sign(along);
      const foot = k.floor(s * half, along);
      const to: Point = [s * (half + 0.9), foot + up, along];
      k.rope(from, to, 0.9, 0.17, 0, THREAD);
      k.beam(CANE, [to[0], foot + 2.6, along], [to[0], to[1] + 0.35, along], 0.15, 0.15, false);
      from = to;
    }
    if (way === 'north') k.rope(from, TO_THE_PINE, 0.7, 0.17, 0, THREAD);
  }
}

/** The pine in the square at Ink Lane, in a ring of stones: its crown leans over the street, higher than any load. */
export function inkPine(k: Kit): void {
  const y = k.floor(0, 0);
  k.pineTree(0, y - 0.2, 0, 12.5, 4, 8);
  k.rod(C.moss, 1.45, 1.2, 0.5, 0, y - 0.2, 0, 11);
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI * 2;
    k.rock(i % 3 ? C.stone : C.stonePale, Math.sin(a) * 1.4, y - 0.25, Math.cos(a) * 1.4, 0.46, 0.55 + 0.25 * chance(i, 4), 0.5, i, 5, 2, 0.3);
  }
  k.stopPost(0, 0, 1.6);
}

/** From the road's middle to the wall at a corner of Fan Island, metres: the houses that stood there began at five and a half. */
const WALL = 13;
/**
 * A corner of Fan Island without its outer houses: a verge as wide as the street itself, a low wall where the bank falls
 * off to the water, and on the wall as many lanterns as the corner has gone by since the bridge: one, two, three, four.
 */
export function* seaView(k: Kit, site: Site, land: ValleyLand): Generator<void> {
  k.stand(0, 0, 0);
  const road = land.roads.find((each) => each.name === 'Fan Island street')!;
  const all = lineOf(road, 0, 600, 1);
  const mid = all.reduce((best, p) => (Math.hypot(p.x - site.x, p.z - site.z) < Math.hypot(best.x - site.x, best.z - site.z) ? p : best)).s;
  const long = all[all.length - 1].s;
  const half = site.halfW - 1;
  // (It is driven round with the sea on the left; at both ends the wall comes forward to the front of the next house, so that no corner holds a car.)
  const MANY = 18;
  const line = Array.from({ length: MANY + 1 }, (_, i): Point => {
    const t = (i / MANY) * 2 - 1;
    const p = all[Math.round((mid + t * half + long) % long)] ?? all[0];
    const off = Math.abs(t) > 0.99 ? 6.2 : Math.abs(t) > 0.85 ? 10.5 : WALL;
    const [x, z] = [p.x + p.dz * off, p.z - p.dx * off];
    return [x, Math.max(land.height(x, z), p.y - 0.4), z];
  });
  const lanterns = CORNERS.indexOf(CORNERS.reduce((best, c) => (Math.abs(c - mid) < Math.abs(best - mid) ? c : best))) + 1;
  for (let i = 0; i < MANY; i++) {
    if (i % 6 === 5) yield;
    const [p, q] = [line[i], line[i + 1]];
    const h = 0.6 + 0.1 * chance(i, 3);
    const [low, top] = [Math.min(p[1], q[1]) - 2.4, Math.max(p[1], q[1]) + h];
    k.rail(C.stone, [p[0], low, p[2]], [q[0], low, q[2]], 0.8, top - low, 0.92 + 0.16 * chance(i, 5));
    k.rail(C.stonePale, [p[0], top - 0.02, p[2]], [q[0], top - 0.02, q[2]], 1.02, 0.2);
    const [mx, mz, dx, dz] = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, q[0] - p[0], q[2] - p[2]];
    k.stopBox(mx, mz, 0.5, Math.hypot(dx, dz) / 2 + 0.1, Math.atan2(dx, dz));
    // (Two lengths of wall from one to the next, about the corner's middle.)
    const place = (i - (MANY / 2 - lanterns)) / 2;
    if (Number.isInteger(place) && place >= 0 && place < lanterns) k.stoneLantern(mx, top + 0.16, mz, 2.8, false);
  }
}
/** Where the four corners are, metres along the street from where the bridge comes to it. */
const CORNERS = [32, 170, 328, 488];
