import type { Block, LabDrive, Post } from '../car/labDrive';
import type { DriveInput } from '../input';
import { REST, Rig, type Build } from './rig';

/**
 * SOMEBODY WHO SLIDES ROUND STREET CORNERS AS A PERSON DOES: he knows his car, and he looks at the corner.
 *
 * The slider of before (scripts/runs/valley_jobs.js) came to every corner at fifty with the wheel full over, whatever he drove and
 * however wide the street was. A car with every part turns in a metre or two tighter from the same hands, and so he slid it into the
 * inside of each corner and the bench said that parts spoil the slide. This one learns first, on open ground, how hard each car
 * draws round at which angle of its tail and which hand holds it there (learnSlide). Then he looks what is free at each corner, lays
 * the widest bend into it that touches nothing, comes to it as fast as this car can go round it sideways, and holds the angle that
 * takes him round. He is late by as much as a hand is, and with keys he can only tap.
 *
 * What a slide is, and which counts, is the game's own rule (src/garage/delivery.ts), not his.
 */

/** One place every two metres along the middle of the way, and how far from there the street is free. */
export interface StreetSpot { x: number; z: number; half: number }
export interface Things { posts: Post[]; blocks: Block[] }
export interface Hands {
  /** How long after he saw it his hand does it, seconds. */
  late: number;
  /** Keys: all or nothing, and tapped for less. */
  keys: boolean;
  /** How much of what the car can hold at thirty degrees he asks of it in a corner, 0 to 1. */
  dares: number;
  /** How much room he leaves beside the car, metres. */
  margin: number;
  /** How much sooner than most he throws it in, seconds. */
  soon: number;
  /** How firmly he puts right an angle that is not the one he wants. */
  firm: number;
}
export const THUMB: Hands = { late: 0.1, keys: false, dares: 0.9, margin: 0.3, soon: 0, firm: 1.6 };
export const FINGERS: Hands = { ...THUMB, keys: true };

const D = Math.PI / 180;
const DT = 1 / 60;
const turnOf = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** At each angle of the tail that he tried (radians): how hard the car draws its way round, m/s², and where the wheel stands meanwhile. */
interface Slips { angles: number[]; pulls: number[]; hands: number[] }
const known = new Map<string, Slips>();
/** He tries the car on open ground: four angles, on the gas. */
export function learnSlide(build: Build): Slips {
  const key = JSON.stringify(build);
  let it = known.get(key);
  if (!it) {
    it = { angles: [], pulls: [], hands: [] };
    for (const angle of [14, 22, 30, 38]) {
      const rig = new Rig(build);
      const { drive } = rig;
      rig.hold({ throttle: 1 }, 20, () => drive.speed < 15);
      rig.hold({ throttle: 1, steer: 1, handbrake: 1 }, 0.1);
      let was = drive.slip / D;
      let wasWay = 0;
      let [pull, out, over, n] = [0, 0, 0, 0];
      for (let t = 0; t < 1.5; t += 1 / 120) {
        const now = drive.slip / D;
        const hand = Math.max(-1, Math.min(1, 0.35 + (angle - now) * 0.12 - (now - was) * 2.4));
        rig.step({ ...REST, throttle: 1, steer: hand });
        was = now;
        const way = drive.heading + drive.slip;
        if (t > 0.7) (pull += Math.abs(turnOf(way - wasWay)) * 120 * drive.going), (out += now), (over += hand), n++;
        wasWay = way;
      }
      it.angles.push((out / n) * D);
      it.pulls.push(pull / n);
      it.hands.push(over / n);
    }
    known.set(key, it);
  }
  return it;
}
const between = (xs: number[], ys: number[], x: number): number => {
  let i = 1;
  while (i < xs.length - 1 && x > xs[i]) i++;
  return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
};

/** How hard this car draws its way round with its tail so far out, m/s². */
export const drawsAt = (build: Build, out: number): number => between(learnSlide(build).angles, learnSlide(build).pulls, out);

interface Corner { s: number; turn: number; radius: number; from: number; to: number; speed: number; cx: number; cz: number }

export interface Things { posts: Post[]; blocks: Block[] }
/** How far a car's middle can go that way from a place before it touches something. */
function freeTo(things: Things, x: number, z: number, dx: number, dz: number, most: number): number {
  for (let d = 0; d <= most; d += 0.15) {
    const [px, pz] = [x + dx * d, z + dz * d];
    for (const p of things.posts) if ((px - p.x) ** 2 + (pz - p.z) ** 2 < (p.radius + 1.25) ** 2) return d - 0.15;
    for (const b of things.blocks) {
      const [ox, oz] = [px - b.x, pz - b.z];
      if (ox * ox + oz * oz > (Math.hypot(b.halfW, b.halfD) + 1.25) ** 2) continue;
      const [c, s] = [Math.cos(b.angle), Math.sin(b.angle)];
      if (Math.hypot(Math.max(0, Math.abs(ox * c - oz * s) - b.halfW), Math.max(0, Math.abs(ox * s + oz * c) - b.halfD)) < 1.25) return d - 0.15;
    }
  }
  return most;
}

/** Who drives this way in this car, sliding round every corner of it but one right before the door. */
export function streetSlider(build: Build, middle: StreetSpot[], things: Things, hands: Hands = THUMB): (drive: LabDrive) => DriveInput {
  const car = learnSlide(build);
  const n0 = middle.length;
  // The middle of what is free, where something stands in the way of the road's own.
  const straight = (i: number) => Math.atan2(-(middle[Math.min(n0 - 1, i + 2)].x - middle[Math.max(0, i - 2)].x), -(middle[Math.min(n0 - 1, i + 2)].z - middle[Math.max(0, i - 2)].z));
  const shift = middle.map((p, i) => {
    const w = straight(i);
    const [lx, lz] = [-Math.cos(w), Math.sin(w)];
    let best = 0;
    if (freeTo(things, p.x, p.z, lx, lz, 0.6) >= 0.5 && freeTo(things, p.x, p.z, -lx, -lz, 0.6) >= 0.5) return 0;
    // (The nearest place either side with half a metre to spare.)
    for (best = 0.2; best < 4; best += 0.2) for (const side of [1, -1]) {
      const [x, z] = [p.x + lx * best * side, p.z + lz * best * side];
      if (freeTo(things, x, z, lx, lz, 0.6) >= 0.5 && freeTo(things, x, z, -lx, -lz, 0.6) >= 0.5) return best * side;
    }
    return 0;
  });
  const wider = shift.map((_, i) => { let m = 0; for (let k = -3; k <= 3; k++) if (Math.abs(shift[i + k] ?? 0) > Math.abs(m)) m = shift[i + k]; return m; });
  const spots = middle.map((p, i) => { let sum = 0; for (let k = -3; k <= 3; k++) sum += (wider[i + k] ?? 0) / 7; const w = straight(i); return { ...p, x: p.x - Math.cos(w) * sum, z: p.z + Math.sin(w) * sum }; });
  const wayAt = (i: number, k: number) => Math.atan2(-(spots[Math.min(n0 - 1, i + k)].x - spots[Math.max(0, i)].x), -(spots[Math.min(n0 - 1, i + k)].z - spots[Math.max(0, i)].z));
  // Corners of the middle line.
  const corners: Array<{ i: number; turn: number; side: number; half: number; wa: number; wb: number }> = [];
  // (One right before the door is only a corner: he has to stop.)
  for (let i = 6; i < n0 - 18; i++) {
    const turn = turnOf(wayAt(i + 2, 4) - wayAt(i - 6, 4));
    if (Math.abs(turn) < 0.9) continue;
    let [best, at] = [0, i];
    for (let k = i; k < Math.min(n0 - 8, i + 8); k++) {
      const t = Math.abs(turnOf(wayAt(k + 2, 4) - wayAt(k - 6, 4)));
      if (t > best + 1e-6) (best = t), (at = k);
    }
    const last = (() => { let k = at; while (k < n0 - 8 && Math.abs(turnOf(wayAt(k + 3, 4) - wayAt(k - 5, 4))) > best - 1e-3) k++; return k; })();
    const mid = Math.round((at + last) / 2);
    const [wa, wb] = [wayAt(mid - 9, 5), wayAt(mid + 4, 5)];
    // (Both legs may have their own width.)
    corners.push({ i: mid, turn: turnOf(wb - wa), side: Math.sign(turn), half: Math.min(spots[Math.max(0, mid - 6)].half, spots[Math.min(n0 - 1, mid + 6)].half), wa, wb });
    i = mid + 9;
  }
  // The way he means to go: the middle, but before and after each corner out to the far side, and round it in one even bend.
  const px: number[] = [];
  const pz: number[] = [];
  const speeds: number[] = [];
  const arcs: Corner[] = [];
  let from = 0;
  const put = (x: number, z: number) => void (px.push(x), pz.push(z));
  const plans = corners.map((c) => {
    const half = Math.abs(c.turn) / 2;
    // The corner itself: where the two middle lines cross.
    const [a, b] = [middle[Math.max(0, c.i - 9)], middle[Math.min(n0 - 1, c.i + 9)]];
    const [ax, az, bx, bz] = [-Math.sin(c.wa), -Math.cos(c.wa), -Math.sin(c.wb), -Math.cos(c.wb)];
    const den = ax * bz - az * bx;
    const t = ((b.x - a.x) * bz - (b.z - a.z) * bx) / den;
    const [ox, oz] = [a.x + ax * t, a.z + az * t];
    // Outside: away from the way it turns. To the left of a way w is (-cos w, sin w).
    const out = -c.side;
    const [lax, laz] = [-Math.cos(c.wa) * out, Math.sin(c.wa) * out];
    const [lbx, lbz] = [-Math.cos(c.wb) * out, Math.sin(c.wb) * out];
    // How far out he can come to it and leave it, and how near the inside he can go.
    const room = (x: number, z: number, dx: number, dz: number, from: number, to: number, lx: number, lz: number) => {
      let least = 3.4;
      for (let d = from; d <= to; d += 1) least = Math.min(least, freeTo(things, x + dx * d, z + dz * d, lx, lz, 3.4));
      return Math.max(0, least - hands.margin);
    };
    const ea = room(ox, oz, ax, az, -20, -5, lax, laz);
    const eb = room(ox, oz, bx, bz, 5, 20, lbx, lbz);
    const [p1x, p1z, p2x, p2z] = [ox + lax * ea, oz + laz * ea, ox + lbx * eb, oz + lbz * eb];
    const u = ((p2x - p1x) * bz - (p2z - p1z) * bx) / den;
    const [qx, qz] = [p1x + ax * u, p1z + az * u];
    // The widest bend between the two that touches nothing.
    let radius = Math.min(15, 13 / Math.tan(half));
    let [sx, sz, tx, tz, cx, cz] = [0, 0, 0, 0, 0, 0];
    for (; radius >= 8; radius -= 0.5) {
      const reach = radius * Math.tan(half);
      [sx, sz] = [qx - ax * reach, qz - az * reach];
      [tx, tz] = [qx + bx * reach, qz + bz * reach];
      [cx, cz] = [sx - Math.cos(c.wa) * c.side * radius, sz + Math.sin(c.wa) * c.side * radius];
      let clear = true;
      for (let k = 0; clear && k <= 12; k++) {
        const a = c.wa + (c.turn * k) / 12;
        const [ux, uz] = [Math.cos(a) * c.side, -Math.sin(a) * c.side];
        clear = freeTo(things, cx + ux * radius, cz + uz * radius, -ux, -uz, hands.margin) >= hands.margin - 0.01;
      }
      if (clear) break;
    }
    return { ...c, radius, sx, sz, tx, tz, cx, cz, ax, az, bx, bz };
  });
  for (const p of plans) {
    // Up to where he moves out for it.
    for (; from < n0; from++) {
      const q = spots[from];
      if ((q.x - p.sx) * p.ax + (q.z - p.sz) * p.az > -20 && Math.hypot(q.x - p.sx, q.z - p.sz) < 40) break;
      put(q.x, q.z);
    }
    for (let k = 4; k >= 0; k--) put(p.sx - p.ax * k * 2, p.sz - p.az * k * 2);
    const many = Math.max(4, Math.round((Math.abs(p.turn) * p.radius) / 2));
    const start = px.length - 1;
    for (let k = 1; k <= many; k++) {
      const a = p.wa + (p.turn * k) / many;
      // (The place on the circle: from its middle, away to the outside of the way there.)
      put(p.cx + Math.cos(a) * p.side * p.radius, p.cz - Math.sin(a) * p.side * p.radius);
    }
    arcs.push({ s: 0, turn: p.turn, radius: p.radius, from: start, to: px.length - 1, speed: 0, cx: p.cx, cz: p.cz });
    for (let k = 1; k <= 3; k++) put(p.tx + p.bx * k * 2, p.tz + p.bz * k * 2);
    while (from < n0 && (from < p.i || (spots[from].x - p.tx) * p.bx + (spots[from].z - p.tz) * p.bz < Math.max(12, p.radius))) from++;
  }
  for (; from < n0; from++) put(spots[from].x, spots[from].z);
  const n = px.length;
  const s = new Float64Array(n);
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]);
  const wayOf = (i: number) => Math.atan2(-(px[Math.min(n - 1, i + 1)] - px[Math.max(0, i)]), -(pz[Math.min(n - 1, i + 1)] - pz[Math.max(0, i)]));
  const ends = s[n - 1];
  const at30 = drawsAt(build, 30 * D);
  for (const a of arcs) a.speed = Math.min(20, Math.sqrt(at30 * a.radius * hands.dares));
  for (let i = 0; i < n; i++) {
    let v = 20;
    for (const a of arcs) if (s[a.from] > s[i] - 1) v = Math.min(v, Math.sqrt(a.speed ** 2 + 2 * 6 * Math.max(0, s[a.from] - s[i] - 5)));
    v = Math.min(v, Math.sqrt(2 * 6 * Math.max(0, ends - s[i] - 1)) + 1);
    speeds.push(v);
  }
  let at = 0;
  let now: { arc: Corner; t: number; done: number } | null = null;
  let next = 0;
  let was = 0;
  const wait = Math.round(hands.late * 60);
  const queue: DriveInput[] = [];
  let wasWay: number | null = null;
  const look = (drive: LabDrive): DriveInput => {
    const going = Math.max(2, drive.going);
    const goes = drive.heading + drive.slip;
    const rateWay = turnOf(goes - (wasWay ?? goes)) * 60;
    wasWay = goes;
    const way = goes + rateWay * hands.late;
    const mean = (way + goes) / 2;
    const [x, z] = [drive.x - Math.sin(mean) * going * hands.late, drive.z - Math.cos(mean) * going * hands.late];
    let best = Infinity;
    for (let i = Math.max(0, at - 3), to = Math.min(n - 1, at + 14); i <= to; i++) {
      const far = Math.hypot(px[i] - x, pz[i] - z);
      if (far < best) (best = far), (at = i);
    }
    const home = Math.hypot(px[n - 1] - drive.x, pz[n - 1] - drive.z);
    if (home < 2.2) return { ...REST, brake: 1 };
    const along = s[at] + ((x - px[at]) * -Math.sin(wayOf(at)) + (z - pz[at]) * -Math.cos(wayOf(at)));
    while (arcs[next] && along > s[arcs[next].to]) next++;
    const arc = arcs[next];
    const over = drive.speed - speeds[Math.min(n - 1, at + 1)];
    // Holding the road: he looks ahead along his way.
    const grip = (): DriveInput => {
      const far = 6 + going * 0.5;
      let j = at;
      while (j < n - 1 && s[j] < along + far) j++;
      const angle = turnOf(Math.atan2(-(px[j] - x), -(pz[j] - z)) - way);
      return { ...REST, steer: Math.max(-1, Math.min(1, -angle * 2.2)), throttle: over < 0 ? 1 : 0, brake: over > 0.8 ? Math.min(1, over / 3) : 0 };
    };
    const lead = going * (0.22 + hands.soon);
    if (!now && arc && along > s[arc.from] - lead && drive.speed > 8) (now = { arc, t: 0, done: 0 }), (was = 0);
    if (!now) return grip();
    now.t += DT;
    const side = Math.sign(now.arc.turn);
    const seen = -drive.slip * side;
    const rate = (seen - was) * 60;
    was = seen;
    const held = seen + rate * hands.late;
    // What is left to turn, and how far he is off his bend.
    const left = turnOf(wayOf(Math.min(n - 2, now.arc.to + 1)) - way) * side;
    const inBend = along < s[now.arc.to];
    let pull: number;
    if (along < s[now.arc.from]) pull = (going * going) / now.arc.radius;
    else {
      const [dx, dz] = [x - now.arc.cx, z - now.arc.cz];
      const gap = Math.hypot(dx, dz) - now.arc.radius;
      // The way of the bend where he is.
      const tangent = Math.atan2(-(side * dz), side * dx);
      const across = turnOf(tangent - way) * side;
      const settles = 3 + going * 0.45;
      pull = going * going * (1 / now.arc.radius + (2 * Math.sin(across)) / settles + gap / settles ** 2);
    }
    if (now.done || (now.t > 0.5 && (left < 24 * D || !inBend))) {
      now.done += DT;
      const g = grip();
      if ((Math.abs(drive.slip) < 7 * D && now.done > 0.2) || now.done > 1.6) now = null;
      return { ...g, throttle: 0, brake: 0, steer: Math.max(-1, Math.min(1, g.steer * 0.8)) };
    }
    const target = Math.max(17 * D, Math.min(46 * D, between(car.pulls, car.angles, pull)));
    let hand = Math.max(-1, Math.min(1, between(car.angles, car.hands, target) + (target - held) * hands.firm - rate * hands.firm * 0.12));
    if (now.t < 0.3 && held < 14 * D) hand = 1;
    // (Gas keeps the slide, and too much of it carries her wide: he eases it when she is faster than he came.)
    const fast = going - now.arc.speed;
    return { ...REST, steer: -side * hand, throttle: now.t < 0.5 ? 1 : Math.max(0.35, Math.min(1, 1 - fast * 0.7)), handbrake: now.t < 0.17 ? 1 : 0 };
  };
  let keyed = 0;
  let key = 0;
  let since = 1;
  let gas = 1;
  let gasFor = 0;
  return (drive) => {
    let asked = look(drive);
    if (hands.keys) {
      // (A key is all or nothing: he taps it for less, and no finger is quicker than so.)
      const d = asked.steer - keyed * 0.5;
      const want = d > 0.4 ? 1 : d < -0.4 ? -1 : 0;
      if (want !== key && since > 0.075) (key = want), (since = 0);
      since += DT;
      keyed += (key - keyed) * 0.2;
      // (The gas is a key too. Let go for longer than so, and the slide is over.)
      if (now && !now.done && asked.throttle < 1) {
        gas += asked.throttle - 0.5;
        const up = gas < 0;
        gasFor = up ? gasFor + DT : 0;
        if (gasFor > 0.25) gas = 6;
        gas = Math.max(-6, Math.min(12, gas));
        asked = { ...asked, throttle: up ? 0 : 1 };
      }
      asked = { ...asked, steer: key, keys: true };
    }
    queue.push(asked);
    return queue.length > wait ? queue.shift()! : { ...REST, throttle: 1 };
  };
}
