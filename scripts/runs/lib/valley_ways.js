/**
 * The way between any two places in the valley, for the bench's drivers (src/bench/driver.ts, valley_drivers.js): along the
 * roads as the map shows it (src/valley/wayTo.ts), and round whatever stands in them, as anybody with eyes goes. The
 * drivers look at nothing but the line they are given, so what is in the way has to be known to the line: it is moved aside
 * where something stands, and is told how much room there is left.
 */
import { wayTo } from '/src/valley/wayTo.ts';

/** Metres from here to a post's skin or a box's side. */
const toPost = (p, x, z) => Math.hypot(p.x - x, p.z - z) - p.radius;
const toBlock = (b, x, z) => {
  const [dx, dz] = [x - b.x, z - b.z];
  const [c, s] = [Math.cos(b.angle), Math.sin(b.angle)];
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.halfW), Math.max(0, Math.abs(dx * s + dz * c) - b.halfD));
};
const EVERY = 2;
/** The line is moved in steps of so much, metres, and by no more than two of them from one point to the next. */
const ASIDE = 0.35;
const WIDEST = 14;
/** The car's half width and a hand's breadth. */
const CAR = 1.05;

/** Through these places in their order; `null` if no road leads there. `metres` is by road, from the first to the last. */
export function wayBy(g, stops, { loose = false } = {}) {
  const { land, obstacles } = g;
  const points = [];
  let metres = 0;
  stops.slice(1).forEach((to, k) => {
    const from = stops[k];
    const way = wayTo(land, from, to);
    if (!way) return points.push(null);
    let line = way.x.map((x, i) => [x, way.z[i]]);
    // (The net's nearest point may lie behind him, or past the door.)
    while (line.length > 1 && (line[1][0] - line[0][0]) * (line[0][0] - from.x) + (line[1][1] - line[0][1]) * (line[0][1] - from.z) < 0) line.shift();
    while (line.length > 1 && (line.at(-1)[0] - line.at(-2)[0]) * (to.x - line.at(-1)[0]) + (line.at(-1)[1] - line.at(-2)[1]) * (to.z - line.at(-1)[1]) < 0) line.pop();
    line = line.filter(([x, z]) => Math.hypot(x - from.x, z - from.z) > 5 && Math.hypot(x - to.x, z - to.z) > 5);
    if (!k) points.push([from.x, from.z]);
    points.push(...line);
    if (k === stops.length - 2 || !to.past) points.push([to.x, to.z]);
  });
  if (points.includes(null)) return null;
  const line = [];
  let left = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [[ax, az], [bx, bz]] = [points[i], points[i + 1]];
    const long = Math.hypot(bx - ax, bz - az);
    metres += long;
    let t = left;
    for (; t < long; t += EVERY) line.push({ x: ax + ((bx - ax) * t) / long, z: az + ((bz - az) * t) / long });
    left = t - long;
  }
  line.push({ x: points.at(-1)[0], z: points.at(-1)[1] });
  const n = line.length;
  // (What stands in the streets is only there near the car: he is put along the whole way once, and remembers what he saw.)
  const [allPosts, allBlocks] = [new Set(), new Set()];
  for (let i = 0; i < n + 20; i += 20) {
    const p = line[Math.min(n - 1, i)];
    g.place(p.x, p.z, 0);
    for (let k = 0; k < 3; k++) g.step(1 / 60, false);
    obstacles.gather(p.x, p.z);
    for (const post of obstacles.nearPosts) allPosts.add(post);
    for (const block of obstacles.nearBlocks) allBlocks.add(block);
  }
  const [everyPost, everyBlock] = [[...allPosts].filter((o) => !loose || !o.soft), [...allBlocks].filter((o) => !loose || !o.soft)];
  // What room there is at each point, so far to the one side and to the other.
  const room = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(n - 1, i + 1)]];
    const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const [sx, sz] = [-(b.z - a.z) / long, (b.x - a.x) / long];
    const at = land.roadAt(p.x, p.z);
    const half = at ? at.road.width / 2 : 4;
    // (The ring is not on the middle of the road.)
    const mid = at ? at.far : 0;
    const posts = everyPost.filter((o) => Math.hypot(o.x - p.x, o.z - p.z) < half + 4);
    const blocks = everyBlock.filter((o) => Math.hypot(o.x - p.x, o.z - p.z) < half + 4 + o.halfW + o.halfD);
    const out = [];
    for (let k = -WIDEST; k <= WIDEST; k++) {
      const [x, z] = [p.x + sx * k * ASIDE, p.z + sz * k * ASIDE];
      let free = half + 0.4 - Math.abs(k * ASIDE) - (k ? 0 : mid * 0);
      if (free > -1) for (const o of posts) free = Math.min(free, toPost(o, x, z));
      if (free > -1) for (const o of blocks) free = Math.min(free, toBlock(o, x, z));
      out.push(free);
    }
    return { sx, sz, out };
  });
  // The easiest way through: little aside, no sudden moves, and never where the car does not fit.
  const W = WIDEST * 2 + 1;
  let cost = Array.from({ length: W }, (_, k) => (k === WIDEST ? 0 : Infinity));
  const came = [];
  for (let i = 1; i < n; i++) {
    const next = new Array(W).fill(Infinity);
    const by = new Int16Array(W);
    for (let k = 0; k < W; k++) {
      const free = room[i].out[k] - CAR;
      const here = Math.abs(k - WIDEST) * 0.015 + (free < 0 ? 60 - free * 60 : 4 / (0.4 + Math.min(free, 1.8)));
      for (let d = -2; d <= 2; d++) {
        const was = cost[k + d];
        if (was === undefined || was === Infinity) continue;
        const sum = was + here + d * d * 0.25;
        if (sum < next[k]) (next[k] = sum), (by[k] = k + d);
      }
    }
    cost = next;
    came.push(by);
  }
  let k = WIDEST;
  const aside = new Array(n).fill(0);
  for (let i = n - 1; i > 0; i--) (aside[i] = k - WIDEST), (k = came[i - 1][k] ?? WIDEST);
  let tight = 0;
  const line2 = line.map((p, i) => {
    const { sx, sz, out } = room[i];
    const off = aside[i];
    const free = out[off + WIDEST];
    if (i > 3 && i < n - 4 && free < CAR - 0.15) tight++;
    // (The bench keeps 1.7 m from the edge it is told: here that is the car's half and a little.)
    return { x: p.x + sx * off * ASIDE, z: p.z + sz * off * ASIDE, y: 0, half: Math.min(4.5, Math.max(1.8, free + 0.6)) };
  });
  // (As narrow as the narrowest place within a car's length or two.)
  const half = line2.map((_, i) => Math.min(...line2.slice(Math.max(0, i - 3), i + 4).map((p) => p.half)));
  line2.forEach((p, i) => (p.half = half[i]));
  return { name: '', title: '', line: line2, length: metres, metres, tight, enters: 0, stops: true, job: null, posts: [], blocks: [], roads: [], square: null };
}
