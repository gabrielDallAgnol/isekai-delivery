import type { WayKind } from '../map/valley';
import { atOnce, Once, type Steps } from '../steps';
import { ON_BRIDGE, type ValleyLand } from './valleyLand';

/**
 * The way by road from one place to another, for the map: over the points the roads are made of, about ten thousand of
 * them, joined wherever two roads meet. It is laid out once, with the valley (`netOf`), and each way after that takes a few
 * milliseconds. The large map stands still and has it at once (`wayTo`). The small one asks for it while the car is being
 * driven, and so has it a little at a time (`waySteps`).
 */
/** How much further a metre feels on each kind of road. (A short cut is for whoever knows it: the map does not send anyone there.) */
const FEELS: Record<WayKind, number> = { highway: 1, road: 1.12, street: 1.4, cut: 3 };
/** Two roads meet where points of theirs are this near to each other, and no further apart in height than that. */
const MEET = 5.6;
const LEVEL = 1.6;

interface Net {
  x: Float32Array;
  z: Float32Array;
  y: Float32Array;
  feels: Float32Array;
  /** The first of each point's links; and to which point each link goes. */
  first: Uint32Array;
  to: Uint32Array;
}
function* lay(land: ValleyLand): Steps<Net> {
  const count = land.roads.reduce((sum, road) => sum + road.x.length, 0);
  const [x, y, z, feels] = [0, 1, 2, 3].map(() => new Float32Array(count));
  const [of, bridge] = [new Uint16Array(count), new Uint8Array(count)];
  const links: number[] = [];
  const boxes = new Map<number, number[]>();
  const box = (px: number, pz: number) => Math.floor(px / MEET) * 65536 + Math.floor(pz / MEET);
  let n = 0;
  for (const [r, road] of land.roads.entries()) {
    yield;
    const from = n;
    for (let i = 0; i < road.x.length; i++, n++) {
      x[n] = road.x[i];
      y[n] = road.y[i];
      z[n] = road.z[i];
      of[n] = r;
      bridge[n] = Number(road.on[i] === ON_BRIDGE);
      feels[n] = FEELS[road.kind];
      if (i) links.push(n - 1, n);
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          for (const other of boxes.get(box(x[n] + a * MEET, z[n] + b * MEET)) ?? []) {
            // (Over a bridge and under it are two places, however low the bridge.)
            if (of[other] !== r && Math.hypot(x[other] - x[n], z[other] - z[n]) < MEET && Math.abs(y[other] - y[n]) < (bridge[other] === bridge[n] ? LEVEL : LEVEL / 2)) links.push(other, n);
          }
        }
      }
    }
    if (road.round) links.push(from, n - 1);
    for (let i = from; i < n; i++) {
      const at = box(x[i], z[i]);
      const those = boxes.get(at);
      if (those) those.push(i);
      else boxes.set(at, [i]);
    }
  }
  yield;
  const first = new Uint32Array(count + 1);
  for (const end of links) first[end + 1]++;
  for (let i = 0; i < count; i++) first[i + 1] += first[i];
  const next = first.slice();
  const to = new Uint32Array(links.length);
  for (let k = 0; k < links.length; k += 2) {
    to[next[links[k]]++] = links[k + 1];
    to[next[links[k + 1]]++] = links[k];
  }
  return { x, y, z, feels, first, to };
}

export interface WayThere {
  x: number[];
  z: number[];
  /** By road, metres. */
  metres: number;
}
const nets = new WeakMap<ValleyLand, Once<Net>>();
/** The roads as one net: for whoever makes the valley, to have it laid out in good time. */
export function netOf(land: ValleyLand): Once<Net> {
  let net = nets.get(land);
  if (!net) nets.set(land, (net = new Once(lay(land))));
  return net;
}
/** So many points are looked at between two places where the search may be left: some tenths of a millisecond. */
const AT_A_TIME = 250;

/** The way from here to there, along the roads' middle lines; or nothing, if there is none. */
export const wayTo = (land: ValleyLand, from: { x: number; z: number }, there: { x: number; z: number }): WayThere | null => atOnce(waySteps(land, from, there));
export function* waySteps(land: ValleyLand, from: { x: number; z: number }, there: { x: number; z: number }): Steps<WayThere | null> {
  const { x, z, feels, first, to } = netOf(land).now();
  const nearest = (p: { x: number; z: number }) => {
    let [best, least] = [0, Infinity];
    for (let i = 0; i < x.length; i++) {
      const far = (x[i] - p.x) ** 2 + (z[i] - p.z) ** 2;
      if (far < least) (least = far), (best = i);
    }
    return best;
  };
  const [start, end] = [nearest(from), nearest(there)];
  const long = new Float64Array(x.length).fill(Infinity);
  const before = new Int32Array(x.length).fill(-1);
  // (A heap of points by how far off they feel: each entry is a point and the distance it was put in with.)
  const heap: Array<[number, number]> = [[start, 0]];
  long[start] = 0;
  const put = (entry: [number, number]) => {
    let k = heap.push(entry) - 1;
    while (k) {
      const up = (k - 1) >> 1;
      if (heap[up][1] <= entry[1]) break;
      heap[k] = heap[up];
      k = up;
    }
    heap[k] = entry;
  };
  const take = (): [number, number] => {
    const [top, last] = [heap[0], heap.pop()!];
    if (!heap.length) return top;
    let k = 0;
    for (;;) {
      let down = k * 2 + 1;
      if (down >= heap.length) break;
      if (down + 1 < heap.length && heap[down + 1][1] < heap[down][1]) down++;
      if (heap[down][1] >= last[1]) break;
      heap[k] = heap[down];
      k = down;
    }
    heap[k] = last;
    return top;
  };
  for (let looked = 1; heap.length; looked++) {
    if (looked % AT_A_TIME === 0) yield;
    const [i, at] = take();
    if (i === end) break;
    if (at > long[i]) continue;
    for (let k = first[i]; k < first[i + 1]; k++) {
      const j = to[k];
      const far = at + Math.hypot(x[j] - x[i], z[j] - z[i]) * Math.max(feels[i], feels[j]);
      if (far < long[j]) (long[j] = far), (before[j] = i), put([j, far]);
    }
  }
  if (long[end] === Infinity) return null;
  const way: WayThere = { x: [], z: [], metres: 0 };
  for (let i = end; i >= 0; i = before[i]) way.x.push(x[i]), way.z.push(z[i]);
  way.x.reverse();
  way.z.reverse();
  for (let i = 1; i < way.x.length; i++) way.metres += Math.hypot(way.x[i] - way.x[i - 1], way.z[i] - way.z[i - 1]);
  return way;
}
