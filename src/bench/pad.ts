import { Rig, STEP, type Build } from './rig';

/**
 * The test pad: open flat ground, and the same short tests for every car. They are the ones car games and car
 * magazines both use (how soon to 100, how far to stop, how hard it corners), and four that this game needs of its
 * own: how soon it answers the wheel, what a slide is like, what nitro adds, and how much of a knock the load feels.
 */
export type MeasureName = 'to50' | 'to100' | 'pull' | 'top' | 'nitro' | 'stop' | 'slow' | 'mid' | 'fast' | 'answers' | 'angle' | 'turned' | 'kept' | 'load';
export interface Measure {
  name: MeasureName;
  title: string;
  unit: string;
  /** Which way is better: 1 for more, -1 for less, 0 where it is a matter of taste. */
  better: 1 | -1 | 0;
  digits: number;
  says: string;
}
export const MEASURES: Measure[] = [
  { name: 'to50', title: '0 to 50 km/h', unit: 's', better: -1, digits: 2, says: 'From rest, full throttle.' },
  { name: 'to100', title: '0 to 100 km/h', unit: 's', better: -1, digits: 2, says: 'From rest, full throttle.' },
  { name: 'pull', title: '60 to 120 km/h', unit: 's', better: -1, digits: 2, says: 'Already rolling, the turbo asleep: the pull out of a bend.' },
  { name: 'top', title: 'Top speed', unit: 'km/h', better: 1, digits: 0, says: 'After 25 seconds flat out, no nitro.' },
  { name: 'nitro', title: 'Top speed on nitro', unit: 'km/h', better: 1, digits: 0, says: 'A full tank, burnt from top speed. A car with no nitro has only its top speed.' },
  { name: 'stop', title: '100 km/h to rest', unit: 'm', better: -1, digits: 1, says: 'Full brakes.' },
  { name: 'slow', title: 'Cornering at 50 km/h', unit: 'g', better: 1, digits: 2, says: 'Full steering, speed held.' },
  { name: 'mid', title: 'Cornering at 80 km/h', unit: 'g', better: 1, digits: 2, says: 'Full steering, speed held.' },
  { name: 'fast', title: 'Cornering at 110 km/h', unit: 'g', better: 1, digits: 2, says: 'Full steering, speed held.' },
  { name: 'answers', title: 'Answers the wheel', unit: 's', better: -1, digits: 3, says: 'At 80 km/h, from the steering going over until the car is turning two thirds as fast as it will.' },
  { name: 'angle', title: 'Angle of a slide', unit: '°', better: 0, digits: 0, says: 'From 65 km/h, a 0.3 s pull of the handbrake, then steering and throttle held.' },
  { name: 'turned', title: 'Turned by that slide', unit: '°', better: 1, digits: 0, says: 'How far round the car is going 2.5 seconds later.' },
  { name: 'kept', title: 'Speed after it', unit: 'km/h', better: 1, digits: 0, says: 'What it is still doing at the end of the slide.' },
  { name: 'load', title: 'Knock reaching the load', unit: '%', better: -1, digits: 0, says: 'Read off the parts and not measured: it is a plain multiplier.' },
];
export type Pad = Record<MeasureName, number>;
export const KMH = 3.6;
const deg = (r: number) => (r * 180) / Math.PI;

/** A car already doing this speed (metres a second) with its turbo asleep. It is got there under its own power, so the tyres and the weight are where they would be. */
export function rolling(build: Build, speed: number): Rig {
  const rig = new Rig(build);
  rig.hold({ throttle: 1 }, 40, () => rig.drive.speed < speed);
  rig.hold({ throttle: 0.3 }, 0.25);
  rig.drive.speed = Math.min(speed, rig.drive.speed);
  rig.drive.nitro = 0;
  return rig;
}

/** Full steering with the speed held: how hard it corners (metres a second, each second) and the tightest bend, as one over its radius, at the speed it really held. */
export function corner(build: Build, speed: number): { side: number; bend: number; speed: number } {
  const rig = rolling(build, speed);
  let turned = 0;
  let far = 0;
  let time = 0;
  let way = rig.drive.heading + rig.drive.slip;
  for (let i = 0; i < 264; i++) {
    const short = speed - rig.going;
    rig.hold({ steer: 1, throttle: Math.min(1, Math.max(0, 0.35 + short * 1.5)), brake: short < -1 ? 0.3 : 0 }, STEP);
    const now = rig.drive.heading + rig.drive.slip;
    if (i >= 144) {
      turned += Math.abs(now - way);
      far += rig.going / 120;
      time += 1 / 120;
    }
    way = now;
  }
  const going = far / time;
  return { side: (turned / time) * going, bend: turned / far, speed: going };
}

/** How tight a bend each of these amounts of steering gives at this speed: one over the radius, and never less for more steering. */
export function steering(build: Build, speed: number, hands: number[]): number[] {
  const rig = rolling(build, speed);
  let most = 0;
  return hands.map((hand) => {
    if (!hand) return 0;
    let turned = 0;
    let far = 0;
    for (let i = 0; i < 120; i++) {
      const short = speed - rig.going;
      const was = rig.drive.heading + rig.drive.slip;
      rig.hold({ steer: hand, throttle: Math.min(1, Math.max(0, 0.35 + short * 1.5)), brake: short < -1 ? 0.3 : 0 }, STEP);
      if (i < 72) continue;
      turned += Math.abs(rig.drive.heading + rig.drive.slip - was);
      far += rig.going * STEP;
    }
    return (most = Math.max(most, turned / far));
  });
}

/** Full brakes from this speed: how far, and how hard on average. */
export function stopping(build: Build, speed: number): { far: number; hard: number } {
  const rig = rolling(build, speed);
  const from = rig.drive.z;
  const was = rig.drive.speed;
  rig.hold({ brake: 1 }, 12, () => rig.drive.speed > 0.3);
  const far = Math.abs(rig.drive.z - from);
  return { far, hard: (was * was) / (2 * far) };
}

/** Speed against time and distance, flat out from rest: what a dyno's paper shows. */
export function launch(build: Build, seconds: number): Array<{ t: number; v: number; far: number; gear: number }> {
  const rig = new Rig(build);
  rig.drive.nitro = 0;
  const out = [{ t: 0, v: 0, far: 0, gear: 1 }];
  let next = 0.1;
  rig.hold({ throttle: 1 }, seconds, (t) => {
    if (t < next - 1e-6) return;
    next += 0.1;
    out.push({ t, v: rig.drive.speed, far: Math.abs(rig.drive.z), gear: rig.drive.gear });
  });
  return out;
}

export function measure(build: Build): Pad {
  const out = { load: 0 } as Pad;
  const from = new Rig(build);
  from.drive.nitro = 0;
  out.to50 = out.to100 = Infinity;
  from.hold({ throttle: 1 }, 25, (t) => {
    if (out.to50 === Infinity && from.drive.speed >= 50 / KMH) out.to50 = t;
    if (out.to100 === Infinity && from.drive.speed >= 100 / KMH) out.to100 = t;
  });
  out.top = from.drive.speed * KMH;
  from.drive.nitro = 1;
  out.nitro = 0;
  from.hold({ throttle: 1, nitro: true }, from.fitted.nitro?.lasts ?? 0.1, () => void (out.nitro = Math.max(out.nitro, from.drive.speed * KMH)));

  const pulls = rolling(build, 60 / KMH);
  const took = pulls.hold({ throttle: 1 }, 25, () => pulls.drive.speed < 120 / KMH);
  out.pull = took < 25 ? took : Infinity;
  out.stop = stopping(build, 100 / KMH).far;
  for (const [name, speed] of [['slow', 50], ['mid', 80], ['fast', 110]] as const) out[name] = corner(build, speed / KMH).side / 9.81;

  // How soon it answers: the car's path is watched, and not its nose.
  const answers = rolling(build, 80 / KMH);
  const rates: number[] = [];
  let way = answers.drive.heading + answers.drive.slip;
  answers.hold({ steer: 1, throttle: 0.5, keys: true }, 1.2, () => {
    const now = answers.drive.heading + answers.drive.slip;
    rates.push(Math.abs(now - way) * 120);
    way = now;
  });
  const full = rates.slice(-24).reduce((a, b) => a + b, 0) / 24;
  out.answers = (rates.findIndex((r) => r >= full * 0.667) + 1) / 120;

  const slides = rolling(build, 65 / KMH);
  const began = slides.drive.heading + slides.drive.slip;
  slides.hold({ throttle: 1, steer: 1, handbrake: 1 }, 0.3);
  const angles: number[] = [];
  slides.hold({ throttle: 1, steer: 1 }, 2.2, (t) => void (t > 0.6 && angles.push(Math.abs(deg(slides.drive.slip)))));
  out.angle = angles.reduce((a, b) => a + b, 0) / angles.length;
  out.turned = Math.abs(deg(slides.drive.heading + slides.drive.slip - began));
  out.kept = slides.going * KMH;
  out.load = slides.fitted.cargo * 100;
  return out;
}
