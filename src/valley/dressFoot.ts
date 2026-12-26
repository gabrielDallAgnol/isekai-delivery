import type { Thing } from '../town/things';

/**
 * The soft dark on the ground round whatever stands on it: a barrel, a cart, the four feet of a bench. The sun's shadow falls to
 * one side and is not there at all where a house is in the way; this is what is always there, and without it things float.
 *
 * It is worked out once, when a thing is made, and laid as a few triangles flat on the ground among those of the ink line, which
 * is drawn anyway: no call more, and nothing in a frame. Its corners belong to the thing, so they go when the thing is broken.
 */

/** Where one shape's corners lie, whose they are, and which way it was turned (a flat vector along its width). */
export interface Poured {
  thing: Thing | null;
  first: number;
  count: number;
  ux: number;
  uz: number;
}

/** One dark place: the middle of it, half its size along the way it is turned and across, and how dark it is (0..1). */
interface Dark {
  thing: Thing | null;
  a0: number;
  a1: number;
  b0: number;
  b1: number;
  high: number;
}

/** What is lower than this stands on the ground; and what is this near to another foot shares one dark place with it. Metres. */
const STANDS = 0.17;
const JOINS = 0.32;
/** The corners of one: four of the dark middle and eight of the rim. And its triangles, looking down: ink is drawn from behind. */
export const CORNERS = 12;
const FACES = [0, 1, 2, 0, 2, 3, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 7, 1, 7, 2, 2, 7, 8, 2, 8, 9, 2, 9, 3, 3, 9, 10, 3, 10, 11, 3, 11, 0, 0, 11, 4];

/**
 * The dark places under what one item is made of. `lay` is given each one's corners (x, y, z and how dark, four numbers each)
 * and its triangles.
 */
export function layFeet(
  poured: Poured[],
  place: Float32Array,
  foot: number,
  height: (x: number, z: number) => number,
  lay: (thing: Thing | null, corners: number[], faces: number[]) => void
): void {
  const turned = poured.find(({ ux, uz }) => ux * ux + uz * uz > 0.5);
  if (!turned) return;
  const by = Math.hypot(turned.ux, turned.uz);
  const [ux, uz] = [turned.ux / by, turned.uz / by];
  const darks: Dark[] = [];
  for (const { thing, first, count } of poured) {
    const own: Dark = { thing, a0: Infinity, a1: -Infinity, b0: Infinity, b1: -Infinity, high: 0 };
    for (let i = first * 3; i < (first + count) * 3; i += 3) {
      const up = place[i + 1] - foot;
      own.high = Math.max(own.high, up);
      if (up > STANDS || up < -0.5) continue;
      const a = place[i] * ux + place[i + 2] * uz;
      const b = place[i + 2] * ux - place[i] * uz;
      own.a0 = Math.min(own.a0, a);
      own.a1 = Math.max(own.a1, a);
      own.b0 = Math.min(own.b0, b);
      own.b1 = Math.max(own.b1, b);
    }
    if (own.a0 > own.a1) {
      // (What hangs or lies above the last foot makes its shadow deeper, but has none of its own.)
      const last = darks[darks.length - 1];
      if (last && last.thing === thing) last.high = Math.max(last.high, own.high);
      continue;
    }
    const near = darks.find((d) => d.thing === thing && own.a0 < d.a1 + JOINS && own.a1 > d.a0 - JOINS && own.b0 < d.b1 + JOINS && own.b1 > d.b0 - JOINS);
    if (!near) darks.push(own);
    else {
      near.a0 = Math.min(near.a0, own.a0);
      near.a1 = Math.max(near.a1, own.a1);
      near.b0 = Math.min(near.b0, own.b0);
      near.b1 = Math.max(near.b1, own.b1);
      near.high = Math.max(near.high, own.high);
    }
  }
  for (const { thing, a0, a1, b0, b1, high } of darks) {
    // (A pebble has none, nor a mat: they lie, they do not stand.)
    if (high < 0.12 || Math.max(a1 - a0, b1 - b0) < 0.07) continue;
    const reach = 0.16 + 0.34 * Math.min(1, high / 0.9);
    // (Along the foot of a long bench or a step a little less: there is much of it.)
    const dark = (0.38 + 0.26 * Math.min(1, high / 0.6)) * (Math.max(a1 - a0, b1 - b0) > 3 ? 0.8 : 1);
    const corners: number[] = [];
    const corner = (a: number, b: number, how: number) => {
      const x = a * ux - b * uz;
      const z = a * uz + b * ux;
      corners.push(x, height(x, z) + 0.02, z, how);
    };
    // The middle ends a hand's breadth inside the thing, so that the dark is deepest where it meets the ground.
    const [ia, ib] = [Math.min(0.06, (a1 - a0) * 0.3), Math.min(0.06, (b1 - b0) * 0.3)];
    corner(a0 + ia, b0 + ib, dark);
    corner(a1 - ia, b0 + ib, dark);
    corner(a1 - ia, b1 - ib, dark);
    corner(a0 + ia, b1 - ib, dark);
    // The rim, its corners cut off: 0 at the first corner's side and so on round.
    const cut = 0.62 * reach;
    corner(a0 - reach, b0 - reach + cut, 0);
    corner(a0 - reach + cut, b0 - reach, 0);
    corner(a1 + reach - cut, b0 - reach, 0);
    corner(a1 + reach, b0 - reach + cut, 0);
    corner(a1 + reach, b1 + reach - cut, 0);
    corner(a1 + reach - cut, b1 + reach, 0);
    corner(a0 - reach + cut, b1 + reach, 0);
    corner(a0 - reach, b1 + reach - cut, 0);
    lay(thing, corners, FACES);
  }
}

/** The ink line's paint, taught to draw them: a corner with less than no thickness is one of these, and says how dark it is. */
export const SOFT_VERTEX: Array<[string, string]> = [
  ['void main() {', 'varying float vSoft;\nvoid main() {\n  vSoft = welded.w > 0.0 ? 1.0 : -welded.w;'],
  // (Drawn a little nearer than it is, or the ground, which is coarser far off, would swallow it in places. And far off it is gone.)
  [
    '#include <project_vertex>',
    `#include <project_vertex>
  if (welded.w <= 0.0) {
    vSoft *= 1.0 - smoothstep(38.0, 62.0, -mvPosition.z);
    gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 0.015 / max(1.0, -mvPosition.z) - 0.0035), 1.0);
  }`,
  ],
];
export const SOFT_FRAGMENT: Array<[string, string]> = [
  ['void main() {', 'varying float vSoft;\nvoid main() {'],
  ['#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.a *= vSoft;\n  // (Not black, which is soot on pale ground: brown with a little violet, as shade is everywhere here.)\n  diffuseColor.rgb = mix(vec3(0.055, 0.030, 0.034), diffuseColor.rgb, step(0.999, vSoft));'],
];
