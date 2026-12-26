import { C, chance, Kit, paint, type Paint, type Point } from './landmarksKit';
import { mast } from './landmarksBridges';
import { seaCave } from './landmarksCoast';
import { boat } from './landmarksRiver';
import { offRoad, type Lookout, type Mouth, type Site } from './landmarksSites';
import { hollow, parasol, teaHouse } from './landmarksSights';
import { lavaCave } from './landmarksSprings';
import { BARK, THATCH, TILED } from './landmarksWalls';
import type { ValleyLand } from './valleyLand';

/**
 * The small things that tell a driver something: here one can stop and look, here a short cut begins, here one can be
 * out of sight. They are read at speed, so each is one clear shape beside the way and never in it.
 */

const QUARTER = Math.PI / 2;

// ---- Lookouts.

/** A half ring of fitted stone round a place to stop, a low rail on it, and a lantern at one end. Each has one thing more. */
export function lookout(k: Kit, site: Lookout, land: ValleyLand): void {
  const R = 9;
  const n = 14;
  const reach = 1.42;
  const at = (i: number, r = R): Point => {
    const a = -reach + (2 * reach * i) / n;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    return [x, k.floor(x, z), z];
  };
  const free = (p: Point) => offRoad(land, ...k.world(p[0], p[2])) > 1.2;
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i), at(i + 1)];
    if (!free(p) || !free(q)) continue;
    k.rail(i % 2 ? C.stone : C.stonePale, [p[0], p[1] - 1.6, p[2]], [q[0], q[1] - 1.6, q[2]], 0.75, 2.02);
    k.rail(C.timber, [p[0], p[1] + 0.92, p[2]], [q[0], q[1] + 0.92, q[2]], 0.16, 0.14);
    k.box(C.timber, 0.2, 0.66, 0.2, p[0], p[1] + 0.4, p[2]);
    k.stopBox((p[0] + q[0]) / 2, (p[2] + q[2]) / 2, 0.4, Math.hypot(q[0] - p[0], q[2] - p[2]) / 2, Math.atan2(q[0] - p[0], q[2] - p[2]));
  }
  const beside = (s: number, out: number, along: number): Point => [s * out, k.floor(s * out, along), along];
  // (Whichever side has the more room.)
  const s = offRoad(land, ...k.world(12, 2)) > offRoad(land, ...k.world(-12, 2)) ? 1 : -1;
  const l = beside(s, 9.4, 1.2);
  if (free(l) && site.title !== 'Cape Lantern') k.stoneLantern(l[0], l[1] - 0.1, l[2], 2.8);
  const more = beside(s, 14.5, 4.5);
  if (site.title === 'Cape Lantern') {
    // The cape's own light: a tall lantern house on a stone foot, seen from the sea and from right along the coast.
    // (Off to one side: what is looked at from here lies straight ahead.)
    k.within(-s * 13, k.floor(-s * 13, 7), 7, 0, () => lanternHouse(k));
    capeTrack(k, site, land);
  } else if (site.title === 'The Moor Stone') {
    k.within(-s * 5, k.floor(-s * 5, 13), 13, 0.5, () => {
      // One great stone, taller than a house, leaning a little, with a rope round it.
      k.taper(C.basalt, 3.4, 2.4, 2.7, 1.9, 4.4, 0, -0.8, 0, 0.1);
      k.taper(C.stoneDark, 2.7, 1.9, 2.2, 1.3, 3, 0.05, 3.6, 0.05, 0.1);
      k.taper(C.basalt, 2.2, 1.3, 0.7, 0.4, 1.5, 0.1, 6.6, 0.1, 0.1);
      k.taper(C.rope, 3.1, 2.3, 3.05, 2.25, 0.5, 0, 3, 0, 0.1);
      for (const x of [-0.9, 0, 0.9]) k.sheet([x - 0.2, 2, 1.25], [x + 0.2, 2, 1.25], [x + 0.2, 3, 1.2], [x - 0.2, 3, 1.2], C.paper);
      for (let i = 0; i < 6; i++) k.rock(C.stone, Math.sin(i * 1.05) * 3.4, -0.4, Math.cos(i * 1.05) * 2.8, 0.7 + 0.5 * chance(i, 3), 0.9, 0.7, i, 5, 2);
      k.stopBox(0, 0, 1.7, 1.3, 0.1);
    });
  } else {
    // A tea house, where the ground beside it lets one stand.
    const flat = Math.abs(more[1] - l[1]) < 2.5 && offRoad(land, ...k.world(more[0], more[2])) > 5;
    if (flat) k.within(more[0], more[1], more[2], -s * QUARTER, () => (teaHouse(k, 3.4, 2.3, site.title === 'The Cloud Terrace' ? BARK : THATCH), parasol(k, 4.8, 1.8)));
    if (site.title === 'Pilgrims\' Ridge') k.within(-s * 10.5, k.floor(-s * 10.5, 5), 5, 0, () => k.shrineGate(1.9, 4.6, 0.22, 7));
    // The pilgrims' way goes on down the hill from its gate, between two rows of old lanterns: they lead the eye over the empty hollow to the castle, and are lit at dusk.
    if (site.title === 'Pilgrims\' Ridge')
      for (let i = 0; i < 9; i++) {
        const [on, bend] = [15 + i * 7.5, -s * 10.5 * (1 - i / 5) ** 2 * (i < 5 ? 1 : 0) + s * 0.16 * i * i];
        for (const side of [1, -1]) {
          const [x, z] = [bend + side * 2.4, on + side * 0.8];
          if (offRoad(land, ...k.world(x, z)) > 3) k.stoneLantern(x, k.floor(x, z) - 0.15, z, 2.5 + 0.5 * chance(i, side));
        }
      }
  }
}

/** Earth as the country roads are, and no paler. */
const WORN = paint(0x9a835a, 0.88);
/**
 * The way from the headland road to Cape Lantern. From the road one sees only the tops of the two roped rocks over the brow,
 * which is twelve metres high: so a worn track turns off there, between tall lanterns of stone, and leads over the grass to
 * the edge, where all of it lies open. It is painted on the ground and no road: nothing is asked of it but to be followed.
 */
function capeTrack(k: Kit, site: Lookout, land: ValleyLand): void {
  const [from, to] = [[1345, 800], [1486, 879]];
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [dx, dz] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const [sin, cos] = [Math.sin(site.turn), Math.cos(site.turn)];
  /** A place on it: so far along, and so far to one side. */
  const at = (on: number, off: number, up = 0.1): Point => {
    const sway = 3.2 * Math.sin((on / long) * Math.PI * 2);
    const [x, z] = [from[0] + dx * on - dz * (off + sway) - site.x, from[1] + dz * on + dx * (off + sway) - site.z];
    const [lx, lz] = [x * cos - z * sin, x * sin + z * cos];
    return [lx, k.floor(lx, lz) + up, lz];
  };
  const n = Math.round(long / 2.8);
  k.plain(() => {
    for (let i = 0; i < n; i++) {
      const edge = (j: number, s: number) => at((j / n) * long, s * (1.15 + 0.95 * chance(j, s, 31)));
      const [x, , z] = at(((i + 0.5) / n) * long, 0);
      if (offRoad(land, ...k.world(x, z)) < 0.6) continue;
      k.quad(edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1), WORN, 0.94 + 0.12 * chance(i, 32));
    }
  });
  // (The road bends away beside its beginning: a lantern that would stand on it is left out.)
  for (let on = 11, i = 0; on < long - 8; on += 21, i++)
    for (const s of [1, -1]) {
      const [x, y, z] = at(on, s * 3.6, -0.1);
      if (offRoad(land, ...k.world(x, z)) > 1.6) k.stoneLantern(x, y, z, i ? 2.6 : 3.8);
    }
}

function lanternHouse(k: Kit): void {
  k.stones(3.4, 3.4, 2.4, 2.4, -1.5, 5, 5, 4, C.stonePale);
  k.box(C.timberDark, 5.4, 0.3, 5.4, 0, 3.5, 0, 0, true);
  k.taper(C.ivory, 3.6, 3.6, 2.9, 2.9, 4.4, 0, 3.8, 0);
  k.box(C.timberDark, 4.4, 0.3, 4.4, 0, 8.2, 0, 0, true);
  for (let i = 0; i < 4; i++) k.within(0, 0, 0, i * QUARTER, () => k.rail(C.timber, [-2.15, 9.2, 2.15], [2.15, 9.2, 2.15], 0.12, 0.12));
  k.box(C.lamp, 2.1, 2.1, 2.1, 0, 8.5, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(C.timberDark, 0.24, 2.3, 0.24, x * 1.1, 8.4, z * 1.1);
  k.hip({ w: 2.7, d: 2.7, y: 10.7, w1: 0.15, d1: 0.15, y1: 13, curl: 0.45, sag: 0.5, cols: 4, wallW: 1.2, wallD: 1.2 }, TILED);
  k.taper(C.bronze, 0.4, 0.4, 0.08, 0.08, 1.2, 0, 12.9, 0);
  k.stopBox(0, 0, 3.3, 3.3);
}

// ---- The mouths of the short cuts.

/**
 * What says "you may turn in here", twice over. From far off, the one sign that every short cut has and nothing else in
 * the valley: a tall red and white cloth at the edge of the road that is left, on either side of the turning, flat to
 * whoever comes along that road. And in the turning itself two posts with something between them over the car's head,
 * clear of it by far, which are the place's own.
 */
export function mouth(k: Kit, site: Mouth, land: ValleyLand): void {
  frame(k, site, land);
  flags(k, site, land);
}

/** The two cloths. (No car is stopped by them: they are light poles, and stand where a corner is cut.) */
function flags(k: Kit, site: Mouth, land: ValleyLand): void {
  const { road } = site;
  const from = land.roadAt(site.x, site.z, 40, (other) => other !== road);
  if (!from) return;
  const n = road.x.length;
  const end = Math.hypot(road.x[0] - site.x, road.z[0] - site.z) < Math.hypot(road.x[n - 1] - site.x, road.z[n - 1] - site.z) ? 0 : n - 1;
  const [ex, ez] = [road.x[end], road.z[end]];
  const HIGH = 7.6;
  const WIDE = 1.35;
  k.stand(0, 0, 0);
  for (const s of [1, -1]) {
    // (A little nearer or further, if the first place is on a bridge or down a bank.)
    for (const far of [5, 3, 8, 1.5, 11]) {
      const at = land.roadAt(ex + from.dx * s * (road.width / 2 + far), ez + from.dz * s * (road.width / 2 + far), 40, (other) => other === from.road);
      if (!at || at.road.on[at.i] || at.road.on[at.i + 1]) continue;
      const [mx, mz] = [at.road.x[at.i] + (at.road.x[at.i + 1] - at.road.x[at.i]) * at.t, at.road.z[at.i] + (at.road.z[at.i + 1] - at.road.z[at.i]) * at.t];
      // Across the road, toward the turning.
      const side = (site.x - mx) * -at.dz + (site.z - mz) * at.dx > 0 ? 1 : -1;
      const [ox, oz] = [-at.dz * side, at.dx * side];
      const off = at.road.width / 2 + 1.1;
      const [x, z] = [mx + ox * off, mz + oz * off];
      const y = k.floor(x, z);
      if (Math.abs(y - at.y) > 1.2 || offRoad(land, x, z) < 0.7) continue;
      k.rod(C.bamboo, 0.1, 0.06, HIGH + 0.3, x, y - 0.3, z, 5, false);
      k.beam(C.bamboo, [x, y + HIGH - 0.15, z], [x - ox * WIDE, y + HIGH - 0.15, z - oz * WIDE], 0.08, 0.08);
      const cloth = [C.red, C.ivory, C.red, C.ivory, C.red];
      cloth.forEach((tone, i) => {
        const [low, high] = [y + 2.7 + ((HIGH - 2.9) * i) / cloth.length, y + 2.7 + ((HIGH - 2.9) * (i + 1)) / cloth.length];
        k.sheet([x, low, z], [x - ox * WIDE, low, z - oz * WIDE], [x - ox * WIDE, high, z - oz * WIDE], [x, high, z], tone);
      });
      break;
    }
  }
}

function frame(k: Kit, site: Mouth, land: ValleyLand): void {
  const half = site.road.width / 2 + 1.1;
  const name = site.road.name;
  // (Its foot is the land's, which beside a short cut may fall away.)
  const foot = (x: number, z = 0) => Math.min(k.floor(x, z), 0.4);
  const post = (c: Paint, s: number, high: number, r: number, lean = 0) => {
    const y = foot(s * half);
    k.rod(c, r, r * 0.8, high - y + 0.4, s * half, y - 0.4, 0, 6, true, lean);
    k.stopPost(s * half, 0, r + 0.1);
  };
  /** A bit of fence going off from each post, so that the gap between is seen from the side. */
  const wing = (c: Paint, s: number, broken: number) => {
    let last: Point | null = null;
    for (let i = 1; i <= 4; i++) {
      const [x, z] = [s * (half + i * 1.7), -i * 0.5];
      if (offRoad(land, ...k.world(x, z)) < 0.8) break;
      const lean = broken * (chance(i, s, 3) - 0.5);
      const p: Point = [x, k.floor(x, z), z];
      k.rod(c, 0.11, 0.09, 1.5 - broken * 0.5 * chance(i, 4), p[0], p[1] - 0.2, p[2], 5, true, lean, lean * 0.6);
      if (last && !(broken && i === 3)) for (const up of [0.45, 0.95]) k.beam(c, [last[0], last[1] + up, last[2]], [p[0], p[1] + up - broken * 0.3 * chance(i, up * 9), p[2]], 0.09, 0.13, true, 0.92);
      last = p;
    }
  };
  if (name === 'Through the castle garden') {
    k.shrineGate(half + 0.1, 5.6, 0.26, 8, C.timber);
    return;
  }
  if (name === 'Along the canal') {
    for (const s of [1, -1]) {
      post(C.timberDark, s, 5.2, 0.2);
      k.rod(C.lamp, 0.3, 0.3, 0.85, s * (half - 0.5), 3.6, 0, 7, true);
      k.box(C.timberDark, 0.9, 0.12, 0.12, s * (half - 0.3), 4.6, 0);
    }
    k.rope([-half, 5, 0], [half, 5, 0], 0.35, 0.16, 5);
    return;
  }
  if (name === 'Over the sand') {
    for (const s of [1, -1]) post(C.timberPale, s, 5.4, 0.24, s * 0.5), wing(C.timberPale, s, 1);
    // An old net between them, and strips of cloth in the wind.
    k.rope([-half - 0.4, 5, 0], [half + 0.4, 5, 0], 0.5, 0.12, 0);
    for (const t of [-0.6, -0.2, 0.2, 0.6]) k.sheet([t * half, 3.5, 0.1], [t * half + 0.45, 3.6, 0.35], [t * half + 0.4, 4.6, 0], [t * half, 4.6, 0], t < 0 ? C.cloth : C.ivoryDim);
    return;
  }
  if (name === 'Down the river bed') {
    // A fence that a cart went through once.
    for (const s of [1, -1]) post(C.timber, s, 2.6, 0.2, s * 0.5), wing(C.timber, s, 1);
    for (const [x, z, a] of [[-half - 1, -2.4, 0.4], [half + 1.6, -3, -0.5]]) k.beam(C.timber, [x - 1.2, foot(x) + 0.12, z - a], [x + 1.2, foot(x) + 0.5, z + a], 0.12, 0.16);
    return;
  }
  if (name === 'Through the bamboo') {
    for (const s of [1, -1]) {
      for (const [x, z, h] of [[0, 0, 7.4], [0.35, -0.3, 6.6], [0.5, 0.25, 8]]) k.rod(C.bamboo, 0.11, 0.07, h, s * (half + x), foot(s * half) - 0.3, z, 5, false, -s * 0.7);
      k.stopPost(s * half, 0, 0.3);
      // A woven fence.
      for (let i = 0; i < 4; i++) {
        const [x0, x1] = [s * (half + 0.5 + i * 1.5), s * (half + 2 + i * 1.5)];
        if (offRoad(land, ...k.world(x1, -i * 0.4)) < 0.8) break;
        k.rail(C.bamboo, [x0, k.floor(x0, -i * 0.4) - 0.2, -i * 0.4], [x1, k.floor(x1, -i * 0.4 - 0.4) - 0.2, -i * 0.4 - 0.4], 0.14, 1.75, i % 2 ? 0.86 : 1);
        k.stopBox((x0 + x1) / 2, -i * 0.4 - 0.2, 0.75, 0.2);
      }
    }
    k.rope([-half, 4.9, 0], [half, 4.9, 0], 0.45, 0.18, 5);
    return;
  }
  // The rest: two trunks and a rope of straw with paper on it.
  const barns = name === 'Through the open barns';
  for (const s of [1, -1]) {
    post(name === 'Over the vine bridge' ? C.bark : C.timber, s, 5.6, 0.27);
    k.taper(C.thatch, 0.9, 0.9, 0.12, 0.12, 0.55, s * half, 5.5, 0, 0, true);
    wing(C.timber, s, barns ? 0.6 : 0);
  }
  k.rope([-half, 5, 0], [half, 5, 0], 0.55, 0.24, 5);
}

// ---- Hiding places.

/** A building with both its ends open, for driving into and out of: along z. */
function openBarn(k: Kit, o: { half: number; high: number; long: number; wall: Paint; low?: Paint; roof: typeof TILED; rise: number; walls?: boolean; foot?: number }): void {
  const { half, high, long } = o;
  const w = half + 0.35;
  for (const s of [1, -1]) {
    const n = Math.round(long / 3.4);
    for (let i = 0; i <= n; i++) {
      const z = (i / n - 0.5) * long;
      const y = Math.min(0, k.floor(s * w, z)) - 0.4 + (o.foot ?? 0);
      k.box(C.timberDark, 0.36, high - y, 0.36, s * w, y, z);
      if (o.walls === false) k.stopPost(s * w, z, 0.28);
    }
    if (o.walls !== false) {
      k.box(o.wall, 0.24, high + 0.6, long + 0.1, s * (w + 0.16), -0.6, 0);
      if (o.low) k.box(o.low, 0.36, 1.9, long + 0.2, s * (w + 0.16), -0.6, 0);
      k.stopBox(s * (w + 0.1), 0, 0.22, long / 2);
    }
    k.box(C.timberDark, w * 2 + 0.5, 0.5, 0.4, 0, high - 0.5, s * (long / 2), 0, true);
  }
  k.within(0, 0, 0, QUARTER, () => k.gable({ w: long / 2 + 1, d: w + 1.2, y: high, rise: o.rise, cols: 6, sag: 0.15, thick: 0.36, inset: 1.1 }, o.roof, o.wall));
}

const HIDE_MAKERS: Record<string, (k: Kit, site: Site, land: ValleyLand) => void> = {
  hide_barn: (k) => {
    openBarn(k, { half: 3.5, high: 4.7, long: 16, wall: C.timber, roof: THATCH, rise: 6 });
    for (const [x, z] of [[5.6, 5], [6.2, 2.6], [-5.8, -4]]) k.pad(C.rope, C.thatch, x, k.floor(x, z) + 0.35, z, 1.4, 1.9, 7, x);
  },
  hide_boat_shed: (k) => {
    // A roof of loose boards on posts, that the light falls through in stripes, over where the boats are drawn up.
    const [w, high, long] = [4.25, 4.5, 13];
    for (const s of [1, -1]) {
      for (let i = 0; i <= 3; i++) {
        const z = (i / 3 - 0.5) * (long - 1);
        const y = k.floor(s * w, z) - 0.5;
        k.box(C.timber, 0.32, high - y, 0.32, s * w, y, z);
        k.stopPost(s * w, z, 0.28);
        k.beam(C.timber, [s * w, high - 1.1, z], [s * (w - 1.2), high + 0.1, z], 0.18, 0.18, false);
      }
      k.box(C.timber, 0.3, 0.34, long + 0.6, s * w, high, 0, 0, true);
      for (let i = 0; i < 15; i++) {
        // (One is gone here and there.)
        if (chance(i, s, 8) < 0.12) continue;
        const z = ((i + 0.5) / 15 - 0.5) * (long + 0.8);
        k.beam(i % 3 ? C.timberPale : C.plankOld, [s * (w + 0.9), high + 0.12 - 0.1 * chance(i, s), z], [-s * 0.06, high + 1.86, z], 0.62, 0.07, true, 0.88 + 0.24 * chance(i, s, 3));
      }
      // Half a wall of boards against the wind, with a net and floats on it.
      k.rail(C.timberPale, [s * (w + 0.2), 1.3, -long / 2 + 0.6], [s * (w + 0.2), 1.3, -0.6], 0.1, 1.9, 0.92);
      for (let i = 0; i < 5; i++) k.rod(C.goldDim, 0.14, 0.14, 0.3, s * (w + 0.02), 1.15 - 0.12 * (i % 2), -long / 2 + 1.4 + i * 0.9, 6, true);
    }
    for (const z of [-long / 2 + 0.5, 0, long / 2 - 0.5]) k.box(C.timber, w * 2 + 0.7, 0.28, 0.26, 0, high + 0.32, z, 0, true), k.box(C.timber, 0.22, 1.4, 0.22, 0, high + 0.5, z);
    k.box(C.timber, 0.24, 0.24, long + 1.4, 0, high + 1.82, 0, 0, true);
    for (const z of [-3.4, 3.4]) k.paperLantern(0, high - 1, z, 0.36, 1.05, 9);
  },
  hide_garden: (k) => {
    // A trellis over the path, with a vine that hangs from it.
    for (const s of [1, -1]) for (const z of [-7, -3.5, 0, 3.5, 7]) k.box(C.timber, 0.26, 4.9, 0.26, s * 3.3, Math.min(0, k.floor(s * 3.3, z)) - 0.3, z), k.stopPost(s * 3.3, z, 0.22);
    for (const z of [-7, -3.5, 0, 3.5, 7]) k.box(C.timber, 7.6, 0.22, 0.2, 0, 4.5, z, 0, true);
    for (const x of [-3.3, -1.1, 1.1, 3.3]) k.box(C.timber, 0.16, 0.16, 15.4, x, 4.72, 0, 0, true);
    for (let i = 0; i < 12; i++) k.pad(C.leaf, C.vine, (chance(i, 1) - 0.5) * 6.4, 4.75, (i / 11 - 0.5) * 13.6, 1.9, 0.9, 6, i);
    for (let i = 0; i < 14; i++) {
      const [x, z] = [(chance(i, 7) > 0.5 ? 1 : -1) * (2.5 + chance(i, 8)), (i / 13 - 0.5) * 14];
      k.rod(WISTERIA, 0.05, 0.24, 1.1, x, 3.6, z, 5, false);
    }
    for (const s of [1, -1]) for (const z of [-5, -1.6, 1.8, 5.2]) k.rock(C.leafDark, s * 4.7, k.floor(s * 4.7, z) - 0.3, z, 1.2, 1.9, 1.7, z + s, 6, 2, 0.2, C.leaf);
  },
  hide_canal: (k, site, land) => {
    openBarn(k, { half: 3.25, high: 4.5, long: 15, wall: C.ivory, roof: TILED, rise: 2.2, walls: false, foot: -0.3 });
    for (const s of [1, -1]) {
      k.rail(C.timberDark, [s * 3.6, 0.2, -7.5], [s * 3.6, 0.2, 7.5], 0.16, 1.1);
      k.stopBox(s * 3.6, 0, 0.2, 7.5);
      for (const z of [-5.6, 0, 5.6]) k.paperLantern(s * 2.7, 3, z, 0.3, 0.9, 8);
    }
    // Where the canal's boats are unloaded: two of them tied up below, steps down to them, and lanterns along the edge.
    k.stand(0, 0, 0);
    const canal = land.rivers[2];
    let at = 0;
    for (let i = 1; i < canal.x.length; i++) if (Math.hypot(canal.x[i] - site.x, canal.z[i] - site.z) < Math.hypot(canal.x[at] - site.x, canal.z[at] - site.z)) at = i;
    const [cx, level] = [canal.x[at], canal.level[at]];
    boat(k, cx + 4.6, level - 0.16, site.z - 3, 0.06, 7.6, true);
    boat(k, cx + 4.4, level - 0.16, site.z + 6.5, -0.05, 6.6);
    for (let i = 0; i < 9; i++) {
      const x = cx + 11.6 - i * 0.62;
      k.box(i % 2 ? C.stone : C.stonePale, 0.72, 1, 2.6, x, level + 3.4 - i * 0.44, site.z + 1.8);
    }
    for (const z of [-17, -9, 11, 19]) {
      const x = cx + 12.2;
      mast(k, x, land.height(x, site.z + z) - 0.3, site.z + z, 3.6);
      k.stopPost(x, site.z + z, 0.25);
    }
  },
  hide_grove: (k) => {
    // Two thick stands of bamboo with a gap between them as wide as a car.
    for (const s of [1, -1]) {
      for (let i = 0; i < 26; i++) {
        const [x, z] = [s * (2.6 + 3 * chance(i, s, 1)), (chance(i, s, 2) - 0.5) * 11];
        k.rod(C.bamboo, 0.1, 0.05, 9 + 4 * chance(i, s, 3), x, k.floor(x, z) - 0.2, z, 4, false, s * 0.9 * chance(i, 4) - s * 1.1, chance(i, 5) - 0.5, 0.85 + 0.25 * chance(i, 6));
      }
      for (let i = 0; i < 13; i++) k.pad(i % 3 ? C.bamboo : C.leaf, C.leaf, s * (2 + 3.4 * chance(i, s, 7)), 5.2 + 5.4 * chance(i, s, 8), (i / 12 - 0.5) * 11, 1.5 + 0.8 * chance(i, 9), 1.9, 6, i + s);
      k.stopBox(s * 4.1, 0, 1.4, 5.4);
    }
  },
  hide_cave: (k) => void [...seaCave(k)],
  hide_lava: (k) => lavaCave(k),
  hide_ice_house: (k) => {
    // Earth heaped over a way through, with a porch of timber at each end and thatch on the top.
    hollow(k, 3.3, 4.5, 17, C.moss, 3, C.leaf);
    for (const s of [1, -1]) {
      for (const e of [1, -1]) k.box(C.timberDark, 0.45, 4.6, 0.45, e * 3.4, k.floor(e * 3.4, s * 9.2) - 0.2, s * 9.2), k.stopPost(e * 3.4, s * 9.2, 0.35);
      k.within(0, 0, s * 9, 0, () => k.gable({ w: 4.6, d: 1.6, y: 4.5, rise: 1.6, cols: 4, thick: 0.4 }, THATCH, C.timber));
    }
  },
  hide_cedars: (k) => {
    // A woodcutters' shed with its logs.
    openBarn(k, { half: 3.6, high: 4.4, long: 13, wall: C.timber, roof: BARK, rise: 2.6, walls: false });
    for (const s of [1, -1]) {
      for (let row = 0; row < 3; row++)
        for (let i = 0; i < 4 - row; i++) {
          const [x, y] = [s * (4.6 + i * 0.86 + row * 0.43), k.floor(s * 5.5, 0) + 0.35 + row * 0.72];
          k.beam(C.bark, [x, y, -5], [x, y, 5], 0.76, 0.72, false, 0.85 + 0.2 * chance(i, row));
          for (const e of [1, -1]) k.box(C.timberPale, 0.6, 0.56, 0.06, x, y - 0.28, e * 5.02);
        }
      k.stopBox(s * 6, 0, 1.9, 5);
    }
  },
  hide_boat_house: (k) => {
    openBarn(k, { half: 3.7, high: 4.8, long: 15, wall: C.timber, roof: TILED, rise: 3.4 });
    k.box(C.paper, 2, 1, 0.1, 0, 5.4, 7.5);
  },
  hide_storehouse: (k) => {
    openBarn(k, { half: 3.8, high: 5.4, long: 20, wall: C.ivory, low: C.timberDark, roof: TILED, rise: 3.2 });
    for (const s of [1, -1]) k.rod(C.lamp, 0.36, 0.36, 1, s * 3.2, 4, 10.6, 7, true);
  },
};
const WISTERIA: Paint = [0.33, 0.24, 0.5, 1];

export function hide(k: Kit, site: Site, land: ValleyLand): void {
  HIDE_MAKERS[site.name]?.(k, site, land);
}
