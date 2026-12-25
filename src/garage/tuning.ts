import type { Tune } from '../car/labDrive';
import type { Fitted, KindName } from './goods';

/**
 * The ECU: how the car feels, set by its driver. The parts say the most the car can do; the ECU says how much of it is
 * used, and in what manner. It costs nothing and can be changed at any time, at home or on the road.
 *
 * Each dial is a whole number, and 0 is as the workshop left it. A dial that would make the car better for nothing (its
 * power, its grip, its brakes) only goes down from there; one that is a matter of taste goes both ways. A preset is a
 * set of dials, and a driver can keep three of his own.
 */
export type DialName = 'power' | 'top' | 'coast' | 'boost' | 'front' | 'rear' | 'springs' | 'steer' | 'quick' | 'slide' | 'hand' | 'brakes' | 'balance';
export interface Dial {
  name: DialName;
  title: string;
  group: string;
  from: number;
  to: number;
  /** What each end of it means. */
  low: string;
  high: string;
  /** It does nothing until this kind of part is on the car. */
  needs?: KindName;
  does(to: Fitted, by: number): void;
}
const times = (key: keyof Tune, base: number) => (to: Fitted, by: number) => void (to.tune[key] *= base ** by);
const less = (key: keyof Tune, each: number) => (to: Fitted, by: number) => void (to.tune[key] *= 1 + by * each);

export const DIALS: Dial[] = [
  { name: 'power', title: 'Power', group: 'Engine', from: -10, to: 0, low: 'Gentle', high: 'All of it', does: less('push', 0.055) },
  { name: 'top', title: 'Top speed', group: 'Engine', from: -10, to: 0, low: 'Held back', high: 'All of it', does: less('top', 0.05) },
  { name: 'boost', title: 'Turbo', group: 'Engine', from: -5, to: 5, low: 'Early, small', high: 'Late, big', needs: 'turbo', does: (to, by) => {
    if (to.boost) to.boost = { idle: to.boost.idle - 0.02 * Math.max(0, by), full: 1 + (to.boost.full - 1) * (1 + 0.1 * by), lag: to.boost.lag * 1.22 ** by };
  } },
  { name: 'coast', title: 'Foot off the gas', group: 'Engine', from: -5, to: 5, low: 'Rolls on', high: 'Slows itself', does: times('coast', 1.25) },
  { name: 'front', title: 'Front grip', group: 'Grip', from: -10, to: 0, low: 'Runs wide', high: 'All of it', does: less('front', 0.03) },
  { name: 'rear', title: 'Rear grip', group: 'Grip', from: -10, to: 0, low: 'Lets go', high: 'All of it', does: less('rear', 0.03) },
  { name: 'springs', title: 'Springs', group: 'Grip', from: -5, to: 5, low: 'Soft: kind to the load', high: 'Stiff: flat and quick', does: (to, by) => {
    to.tune.settles *= 1.22 ** by;
    to.cargo *= 1.11 ** by;
    to.roll *= 0.86 ** by;
  } },
  { name: 'steer', title: 'How far it turns', group: 'Steering', from: -5, to: 5, low: 'Calm', high: 'Sharp', does: times('turnIn', 1.085) },
  { name: 'quick', title: 'How fast it answers', group: 'Steering', from: -5, to: 5, low: 'Smooth', high: 'At once', does: times('quick', 1.2) },
  { name: 'slide', title: 'Angle of a slide', group: 'Sliding', from: -5, to: 5, low: 'Shallow', high: 'Deep', does: times('hold', 1.1) },
  { name: 'hand', title: 'Handbrake', group: 'Sliding', from: -10, to: 0, low: 'Eases it out', high: 'Locks at once', does: less('handbrake', 0.085) },
  { name: 'brakes', title: 'Brakes', group: 'Stopping', from: -10, to: 0, low: 'Soft pedal', high: 'All of it', does: less('brakes', 0.05) },
  { name: 'balance', title: 'Which end brakes', group: 'Stopping', from: -5, to: 5, low: 'More rear', high: 'More front', does: (to, by) => void (to.tune.balance *= 1 + by * 0.07) },
];
export type Dials = Partial<Record<DialName, number>>;

export interface Preset {
  name: string;
  title: string;
  says: string;
  dials: Dials;
}
export const PRESETS: Preset[] = [
  { name: 'workshop', title: 'Workshop', says: 'As the parts came. Everything at nought.', dials: {} },
  { name: 'rails', title: 'On rails', says: 'Holds its line and hates to slide.', dials: { slide: -3, hand: -6, quick: 1, coast: 2, springs: 2 } },
  { name: 'sideways', title: 'Sideways', says: 'The tail comes out when you ask and stays there.', dials: { rear: -4, slide: 2, quick: 2, steer: 1 } },
  { name: 'longslide', title: 'Long slide', says: 'Deep, lazy slides for the wide bends.', dials: { rear: -2, slide: 4, springs: -2, coast: -3, quick: -1 } },
  { name: 'eggs', title: 'Carrying eggs', says: 'Soft on everything. The load arrives whole.', dials: { springs: -5, power: -3, brakes: -3, quick: -2, coast: 2 } },
  { name: 'switchback', title: 'Hairpins', says: 'Snaps round tight bends, and is nervous on a straight.', dials: { steer: 4, quick: 4, springs: 4, slide: 1, balance: -2 } },
  { name: 'wetnight', title: 'Wet night', says: 'Calm hands and a gentle right foot.', dials: { power: -5, top: -3, steer: -1, quick: -2, springs: -2, slide: -2, balance: 2 } },
];
/** How many setups of his own a driver can keep. */
export const OWN_SETUPS = 3;

export const dialNamed = (name: string): Dial | undefined => DIALS.find((d) => d.name === name);
/** Only dials there are, within their ends, and none that is at nought: so two setups that are the same read the same. */
export function tidy(dials: unknown): Dials {
  const out: Dials = {};
  if (!dials || typeof dials !== 'object') return out;
  for (const dial of DIALS) {
    const by = (dials as Record<string, unknown>)[dial.name];
    if (typeof by !== 'number' || !Number.isFinite(by)) continue;
    const at = Math.min(dial.to, Math.max(dial.from, Math.round(by)));
    if (at) out[dial.name] = at;
  }
  return out;
}
export const same = (a: Dials, b: Dials): boolean => DIALS.every((d) => (a[d.name] ?? 0) === (b[d.name] ?? 0));

/** What the parts come to once the ECU has had its say. */
export function setUp(fitted: Fitted, dials: Dials): Fitted {
  const out: Fitted = { ...fitted, tune: { ...fitted.tune }, boost: fitted.boost && { ...fitted.boost } };
  for (const dial of DIALS) if (dials[dial.name]) dial.does(out, dials[dial.name]!);
  return out;
}

/** The car in six bars, 1 being the car as it was found: a rough guide for the eye, reckoned and not measured. */
export function bars(f: Fitted): Array<[string, number]> {
  const { tune: t } = f;
  return [
    ['Go', t.push * (f.boost ? 0.35 + 0.65 * f.boost.full : 1) * t.top ** 0.5],
    ['Grip', (t.front + t.rear) / 2],
    ['Turn', t.turnIn * t.quick ** 0.35 * (t.front / t.rear) ** 0.7],
    // (Half as much again to hold a slide with lets the tail about a fifth further out: measured, docs/bench.md.)
    ['Slide', t.hold ** 0.5 * t.handbrake ** 0.4 * (t.front / t.rear)],
    ['Stop', t.brakes],
    ['Load', (1 / f.cargo) ** 0.7],
  ];
}
