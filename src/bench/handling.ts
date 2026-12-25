import { KMH } from './pad';
import { REST, Rig, STEP, type Build } from './rig';

/**
 * How a car answers its driver: not how fast it is (pad.ts) but whether it does what the hands asked. Every test is
 * what a thumb or a key really does, all of it or none of it: a short tap of the handbrake a little before or after
 * the steering, a correction in the middle of a slide, the steering let go at the end of one, a street corner.
 */
export type FeelName = 'starts' | 'soon' | 'keeps' | 'deep' | 'placed' | 'range' | 'exit' | 'snap' | 'round' | 'corner' | 'fast' | 'drifted' | 'across' | 'spin' | 'after' | 'after turn' | 'bites' | 'costs' | 'backwards' | 'nudge' | 'steady';
export interface FeelTest {
  name: FeelName;
  title: string;
  unit: string;
  /** 1 if more is better, -1 if less is; 0 for a matter of taste. */
  better: 1 | -1 | 0;
  digits: number;
  says: string;
}
export const FEELS: FeelTest[] = [
  { name: 'starts', title: 'Taps that start a slide', unit: '%', better: 1, digits: 0, says: 'Sixty taps of the handbrake, 0.05 to 0.25 s long, up to 0.1 s before the steering and 0.25 s after it, at 43, 65 and 90 km/h.' },
  { name: 'soon', title: 'From the tap to sideways', unit: 's', better: -1, digits: 2, says: 'Until the tail is 15 degrees out.' },
  { name: 'keeps', title: 'Slides that live through a correction', unit: '%', better: 1, digits: 0, says: 'In a slide: steering the other way, letting it go or lifting off the gas, for 0.15 to 0.45 s, then steering in again.' },
  { name: 'deep', title: 'Most the tail swings out', unit: '°', better: 0, digits: 0, says: 'In the slide a short tap starts, with the steering held in. Past 45 or so the car looks lost.' },
  { name: 'placed', title: 'How near a chosen angle is held', unit: '°', better: -1, digits: 0, says: 'A driver with a thumb, who sees everything 0.2 s late, tries to hold the slide at 20, 30 and 40 degrees for three seconds: how far off he is, on average. 10 or less is a slide that can be placed.' },
  { name: 'range', title: 'Angles the steering can reach', unit: '°', better: 0, digits: 0, says: 'Between the shallowest and the deepest slide that driver holds. A slide that is held for him has a narrow range.' },
  { name: 'exit', title: 'Straight again after letting go', unit: 's', better: 0, digits: 2, says: 'From the steering let go in a slide until the tail is within 4 degrees. Too soon is a snap, too late is a car that will not stop turning.' },
  { name: 'snap', title: 'How hard it snaps straight', unit: '°/s', better: -1, digits: 0, says: 'The fastest the tail comes back when the steering is let go.' },
  { name: 'round', title: 'Way it still turns after letting go', unit: '°', better: -1, digits: 0, says: 'How much further its path bends once the steering is let go in a slide.' },
  { name: 'corner', title: 'Room for a street corner, on grip', unit: 'm', better: -1, digits: 1, says: 'A right angle at 50 km/h with the throttle held: how far down the old street it gets.' },
  { name: 'fast', title: 'Room for a right angle at 80 km/h, on grip', unit: 'm', better: -1, digits: 1, says: 'The same, faster.' },
  { name: 'drifted', title: 'Room for a right angle at 80 km/h, sliding', unit: 'm', better: -1, digits: 1, says: 'The same with a tap of the handbrake as the steering goes over.' },
  { name: 'across', title: 'From one slide into the other', unit: 's', better: -1, digits: 2, says: 'The steering thrown over in a slide, with no second tap, until the tail is 20 degrees out the other side.' },
  { name: 'spin', title: 'Right round, and driving on', unit: 's', better: -1, digits: 2, says: 'At 65 km/h, the handbrake held for 0.9 s with the steering over, then let go with the throttle down: until the car has gone all the way round and is in hand again.' },
  { name: 'after', title: 'Speed left after going round', unit: '%', better: 1, digits: 0, says: 'Of what it had when the handbrake went up.' },
  { name: 'after turn', title: 'Way it goes on turning on grip', unit: '°', better: -1, digits: 0, says: 'A second of full steering at 43, 72 and 108 km/h with no slide, then let go: how much further its way turns by itself.' },
  { name: 'bites', title: 'How hard the tyres bite, side on', unit: 'g', better: 1, digits: 2, says: 'What the car loses while it goes sideways with nothing pressed, from 65 km/h. Under about 0.4 it feels like ice; braking in a straight line is 1.6.' },
  { name: 'costs', title: 'What a slide costs', unit: 'g', better: 0, digits: 2, says: 'Speed lost in two seconds of a held slide at 80 km/h with the throttle down. Nought is a slide that is free.' },
  { name: 'backwards', title: 'Nose turns, gas pressed going backwards', unit: '°', better: -1, digits: 0, says: 'Spun until it slides backwards, at 45, 65 and 90 km/h, then only the gas, steering straight: how much further the nose turns before the car drives off. It should go where it points; some is the turning it still had.' },
  { name: 'nudge', title: 'Turned by one tap of a key', unit: '°', better: -1, digits: 1, says: 'The steering held for a twelfth of a second, at 40 or at 110 km/h, whichever turns it more. Too much and it is nervous.' },
  { name: 'steady', title: 'Most the tail steps out on its own', unit: '°', better: -1, digits: 0, says: 'Full steering and throttle at 36 to 130 km/h, with no slide asked for.' },
];
export type Feel = Record<FeelName, number>;

const deg = (r: number): number => (r * 180) / Math.PI;
const outOf = (rig: Rig): number => Math.abs(deg(rig.drive.slip));
const way = (rig: Rig): number => rig.drive.heading + rig.drive.slip;
const GO = { throttle: 1, keys: true };
/** At this speed, or as near it as the car gets, on the throttle. */
function at(build: Build, speed: number): Rig {
  const rig = new Rig(build);
  rig.hold(GO, 20, () => rig.drive.speed < speed);
  rig.drive.nitro = 0;
  return rig;
}
/** In a slide that has settled: a good long pull, and the steering held in. */
function sliding(build: Build, speed: number): Rig {
  const rig = at(build, speed);
  rig.hold({ ...GO, steer: 1, handbrake: 1 }, 0.25);
  rig.hold({ ...GO, steer: 1 }, 1);
  return rig;
}
const SPEEDS = [12, 18, 25];
const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length;

/** Taps, each with the steering going over `lead` seconds before it (or after). Whether each started a slide, and how soon. */
export function taps(build: Build): Array<{ speed: number; tap: number; lead: number; starts: boolean; soon: number; deep: number }> {
  const out = [];
  for (const speed of SPEEDS) for (const tap of [0.05, 0.08, 0.12, 0.17, 0.25]) for (const lead of [-0.1, 0, 0.06, 0.25]) {
    const rig = at(build, speed);
    let soon = Infinity;
    let deep = 0;
    rig.hold({ ...GO, steer: 1 }, Math.max(0, lead));
    const steps = Math.round(1.6 / STEP);
    for (let i = 0; i < steps; i++) {
      const t = i * STEP;
      rig.hold({ ...GO, steer: t >= -lead ? 1 : 0, handbrake: t < tap ? 1 : 0 }, STEP);
      if (outOf(rig) > 15) soon = Math.min(soon, t);
      deep = Math.max(deep, outOf(rig));
    }
    out.push({ speed, tap, lead, starts: soon < 1.2 && outOf(rig) > 12, soon, deep });
  }
  return out;
}

/** Corrections in the middle of a slide, each followed by the steering held in again. Whether the slide is still there after it. */
export function corrections(build: Build): Array<{ speed: number; what: string; seconds: number; least: number; keeps: boolean }> {
  const out = [];
  for (const speed of SPEEDS) for (const [what, asked] of [['steers the other way', { steer: -1 }], ['lets the steering go', { steer: 0 }], ['lifts off the gas', { steer: 1, throttle: 0 }]] as const) for (const seconds of [0.15, 0.3, 0.45]) {
    const rig = sliding(build, speed);
    const side = Math.sign(rig.drive.slip);
    let least = Infinity;
    const see = () => void (least = Math.min(least, side * deg(rig.drive.slip)));
    rig.hold({ ...GO, ...asked }, seconds, see);
    rig.hold({ ...GO, steer: 1 }, 0.8, see);
    out.push({ speed, what, seconds, least, keeps: least > 5 && side * deg(rig.drive.slip) > 14 });
  }
  return out;
}

/** A right angle, from when the steering goes over: how far the car gets along the way it was going. */
export function rightAngle(build: Build, speed: number, tap: number): { far: number; seconds: number; out: number } {
  const rig = at(build, speed);
  const [x, z, h] = [rig.drive.x, rig.drive.z, way(rig)];
  let far = 0;
  const seconds = rig.hold({ ...GO, steer: 1, handbrake: 1 }, tap, () => undefined) + rig.hold({ ...GO, steer: 1 }, 8, () => {
    far = Math.max(far, -Math.sin(h) * (rig.drive.x - x) - Math.cos(h) * (rig.drive.z - z));
    return Math.abs(deg(way(rig) - h)) < 90;
  });
  return { far, seconds, out: rig.going };
}

/** A thumb that tries to hold a slide at an angle, and sees everything LATE seconds after it happened: how far off it is on average, and the angle it kept. */
const LATE = 0.2;
export function places(build: Build, speed: number, angle: number): { off: number; mean: number } {
  const rig = at(build, speed);
  rig.hold({ ...GO, steer: 1, handbrake: 1 }, 0.1);
  const seen: number[] = [];
  let off = 0;
  let sum = 0;
  let n = 0;
  const lag = Math.round(LATE / STEP);
  for (let t = 0; t < 4; t += STEP) {
    // (Steered right, the car goes to the left of its nose.)
    const now = deg(rig.drive.slip);
    seen.push(now);
    const saw = seen[Math.max(0, seen.length - 1 - lag)];
    const swings = (saw - seen[Math.max(0, seen.length - 1 - lag * 2)]) / LATE;
    rig.step({ ...REST, throttle: 1, steer: Math.max(-1, Math.min(1, 0.35 + (angle - saw) * 0.05 - swings * 0.012)) });
    if (t < 1) continue;
    off += Math.abs(now - angle);
    sum += now;
    n++;
  }
  return { off: off / n, mean: sum / n };
}
export function feel(build: Build): Feel {
  const out = {} as Feel;
  const all = taps(build);
  const good = all.filter((t) => t.starts);
  out.starts = (100 * good.length) / all.length;
  out.soon = good.length ? mean(good.map((t) => t.soon)) : Infinity;
  out.deep = Math.max(...all.map((t) => t.deep));
  const held = corrections(build);
  out.keeps = (100 * held.filter((c) => c.keeps).length) / held.length;

  const [exits, snaps, rounds, spans, offs] = [[], [], [], [], []] as number[][];
  for (const speed of SPEEDS) {
    const rig = sliding(build, speed);
    const from = way(rig);
    let was = outOf(rig);
    let snap = 0;
    exits.push(rig.hold({ ...GO }, 3, () => {
      const now = outOf(rig);
      snap = Math.max(snap, (was - now) / STEP);
      was = now;
      return now > 4;
    }));
    snaps.push(snap);
    rounds.push(Math.abs(deg(way(rig) - from)));
    const [slight, , deep] = [20, 30, 40].map((angle) => {
      const got = places(build, speed, angle);
      offs.push(got.off);
      return got;
    });
    spans.push(deep.mean - slight.mean);
  }
  out.exit = mean(exits);
  out.snap = mean(snaps);
  out.round = mean(rounds);
  out.range = mean(spans);
  out.placed = mean(offs);

  out.corner = rightAngle(build, 50 / KMH, 0).far;
  out.fast = rightAngle(build, 80 / KMH, 0).far;
  out.drifted = rightAngle(build, 80 / KMH, 0.1).far;

  const crossed: number[] = [];
  for (const speed of SPEEDS) {
    const rig = sliding(build, speed);
    const side = Math.sign(rig.drive.slip);
    crossed.push(rig.hold({ ...GO, steer: -1 }, 3, () => -side * deg(rig.drive.slip) < 20));
  }
  out.across = mean(crossed);
  const round = at(build, 18);
  const [nose, had] = [round.drive.heading, round.going];
  round.hold({ ...GO, steer: 1, handbrake: 1 }, 0.9);
  const rest = round.hold({ ...GO, steer: 1 }, 4, () => round.drive.round);
  const whole = Math.abs(deg(round.drive.heading - nose)) > 270 && !round.drive.round;
  out.spin = whole ? 0.9 + rest : Infinity;
  out.after = whole ? (100 * round.going) / had : 0;

  const further: number[] = [];
  for (const speed of [12, 20, 30]) {
    const rig = at(build, speed);
    rig.hold({ ...GO, steer: 1 }, 1);
    const goes = rig.drive.heading + rig.drive.slip;
    rig.hold(GO, 1.5);
    further.push(Math.abs(deg(rig.drive.heading + rig.drive.slip - goes)));
  }
  out['after turn'] = mean(further);
  const side = at(build, 18);
  side.hold({ ...GO, steer: 1, handbrake: 1 }, 0.8);
  let from = side.going;
  side.hold({}, 0.4);
  out.bites = (from - side.going) / 0.4 / 9.81;
  const long = sliding(build, 22);
  from = long.going;
  long.hold({ ...GO, steer: 1 }, 2);
  out.costs = (from - long.going) / 2 / 9.81;
  out.backwards = mean([12, 18, 25].map((speed) => {
    const rig = at(build, speed);
    rig.hold({ ...GO, steer: 1, handbrake: 1 }, 3, () => outOf(rig) < 150);
    const nose = rig.drive.heading;
    rig.hold(GO, 4);
    return Math.abs(deg(rig.drive.heading - nose));
  }));

  out.nudge = Math.max(...[40, 110].map((speed) => {
    const tapped = at(build, speed / KMH);
    const before = way(tapped);
    tapped.hold({ ...GO, steer: 1 }, 1 / 12);
    tapped.hold(GO, 0.8);
    return Math.abs(deg(way(tapped) - before));
  }));

  out.steady = 0;
  for (const speed of [10, 15, 20, 25, 30, 36]) {
    const rig = at(build, speed);
    rig.hold({ ...GO, steer: 1 }, 2, () => void (out.steady = Math.max(out.steady, outOf(rig))));
  }
  return out;
}
