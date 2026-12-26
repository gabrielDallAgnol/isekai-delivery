import { CARS, type CarName } from '../car/cars';
import { BARE, isFree, LEVEL, LOOK_NAMES, LOOKS, optionNamed, STANCE, STANCE_NAMES, type LookName, type Stance, type Wears } from '../car/wardrobe';
import { isWall, type WallName } from './computer';
import { ERRANDS } from './errands';
import { EVER, workNamed } from './work';
import { GAMES, type GameName } from './games';
import { DECOR, decorNamed, fits, KINDS, type DecorName, type Hung, type Stages } from './goods';
import { SPOT_NAMES } from './place';
import { OWN_SETUPS, tidy, type Dials } from './tuning';
import { keepText, readKept } from '../safe';

/** What is remembered of one car. */
export interface CarSave {
  /** The best stage of each kind that has been bought, and the stage that is on the car. */
  bought: Stages;
  fitted: Stages;
  /** The ECU: as it is set now, and the setups the driver has kept. */
  dials: Dials;
  setups: Array<Dials | null>;
  wears: Wears;
  stance: Stance;
  /** Shapes made for this car that are its own ('front/pass'). */
  owned: string[];
}
/** What is remembered between visits, kept in the browser under one name. Read back with care: whatever is not known is left out. */
export interface Save {
  money: number;
  /** Earned out in the valley and not yet brought home: what is in his pocket, who it is from, and anything given with it. */
  owed: { pay: number; words: string; loads: Record<string, number>; gifts: DecorName[] } | null;
  /** The job that has been taken; and whether its load was on the car when this was written. A phone may drop the page on the way: the load is then where it came from, and he is told so (garageLab.ts). */
  job: string | null;
  loaded: boolean;
  /** How many times each of the computer's jobs has been done well, and the most each has paid. */
  done: Partial<Record<string, number>>;
  best: Partial<Record<string, number>>;
  /** How many times each errand found in the street has been delivered (errands.ts). */
  errands: Record<string, number>;
  /** The car on the turntable, and every car that has been bought. */
  car: CarName;
  cars: Partial<Record<CarName, CarSave>>;
  /** Paints, wheels and glows that are his, for any car ('paint/indigo'). */
  owned: string[];
  decor: DecorName[];
  hung: Hung;
  /** The computer: loads brought home, for which the market has new things (and for which it was last looked at); the most in each game; and what is behind the windows. */
  trips: number;
  seen: number;
  finds: { at: number; names: DecorName[] };
  games: Partial<Record<GameName, number>>;
  wall: WallName;
  /** The days whose five deliveries have all been done, and that there has been something for (dayGift.ts). */
  days: number[];
}
export const KEY = 'isekai-garage-2';
/** The first garage's (24 December 2026, for a day): read once and turned into the new one. */
const OLD = 'isekai-garage-1';

export const freshCar = (): CarSave => ({ bought: {}, fitted: {}, dials: {}, setups: Array.from({ length: OWN_SETUPS }, () => null), wears: { ...BARE }, stance: { ...LEVEL }, owned: [] });
export const fresh = (): Save => ({ money: 3000, owed: null, job: null, loaded: false, done: {}, best: {}, errands: {}, car: 'coupe', cars: { coupe: freshCar() }, owned: [], decor: [], hung: {}, trips: 0, seen: -1, finds: { at: -1, names: [] }, games: {}, wall: 'dusk', days: [] });

export const owns = (save: Save, look: LookName, name: string): boolean => isFree(look, name) || (LOOKS[look].shared ? save.owned : save.cars[save.car]!.owned).includes(key(look, name));
/** (A second colour is a paint like any other: bought once.) */
export const key = (look: LookName, name: string): string => `${look === 'paint2' ? 'paint' : look}/${name}`;

type Loose = Record<string, unknown>;
const isObject = (x: unknown): x is Loose => !!x && typeof x === 'object' && !Array.isArray(x);
const sum = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
const read = (from: string): Loose | null => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(from) ?? 'null');
    return isObject(kept) ? kept : null;
  } catch {
    return null;
  }
};

/** What is kept, or what is given: a save code is looked at by the same eyes (saveCode.ts). */
export function readSave(given: unknown = readKept(KEY)): Save {
  const save = fresh();
  const kept = isObject(given) ? given : null;
  const from = kept ?? read(OLD);
  if (!from) return save;
  if ('money' in from) save.money = sum(from.money);
  if (isObject(from.owed) && sum(from.owed.pay)) save.owed = { pay: sum(from.owed.pay), words: String(from.owed.words ?? ''), loads: {}, gifts: [] };
  if (save.owed && isObject(from.owed)) {
    const { loads, gifts, keepsake } = from.owed;
    if (isObject(loads)) for (const [name, times] of Object.entries(loads)) if (sum(times)) save.owed.loads[name] = sum(times);
    // (A save of before knew of one gift only.)
    for (const name of Array.isArray(gifts) ? gifts : [keepsake]) if (decorNamed(name as string)) save.owed.gifts.push(decorNamed(name as string)!.name);
  }
  save.job = workNamed(from.job)?.name ?? null;
  save.loaded = !!save.job && from.loaded === true;
  if (isObject(from.done)) for (const name of EVER) if (sum(from.done[name])) save.done[name] = sum(from.done[name]);
  if (isObject(from.best)) for (const name of EVER) if (sum(from.best[name])) save.best[name] = sum(from.best[name]);
  if (isObject(from.errands)) for (const errand of ERRANDS) if (sum(from.errands[errand.name])) save.errands[errand.name] = sum(from.errands[errand.name]);
  if (Array.isArray(from.decor)) save.decor = DECOR.map((d) => d.name).filter((name) => (from.decor as unknown[]).includes(name));
  if (isObject(from.hung)) {
    for (const spot of SPOT_NAMES) {
      const decor = decorNamed(from.hung[spot] as string);
      if (decor && fits(decor, spot) && save.decor.includes(decor.name) && !Object.values(save.hung).includes(decor.name)) save.hung[spot] = decor.name;
    }
    // (What hung where it no longer may goes to the first of its own places that is free.)
    for (const name of Object.values(from.hung)) {
      const decor = decorNamed(name as string);
      if (!decor || !save.decor.includes(decor.name) || Object.values(save.hung).includes(decor.name)) continue;
      const free = decor.goes.find((spot) => !save.hung[spot]);
      if (free) save.hung[free] = decor.name;
    }
  }
  // (A save from before the computer was one has no count of loads: it is made up from what was counted.)
  save.trips = 'trips' in from ? sum(from.trips) : [...Object.values(save.done), ...Object.values(save.errands)].reduce((a: number, b) => a + (b ?? 0), 0);
  if ('seen' in from) save.seen = typeof from.seen === 'number' ? from.seen : -1;
  if (isObject(from.finds) && Array.isArray(from.finds.names)) save.finds = { at: sum(from.finds.at), names: DECOR.filter((d) => d.price && (from.finds as { names: unknown[] }).names.includes(d.name)).map((d) => d.name) };
  if (isObject(from.games)) for (const game of Object.keys(GAMES) as GameName[]) if (sum(from.games[game])) save.games[game] = sum(from.games[game]);
  if (isWall(from.wall)) save.wall = from.wall;
  if (Array.isArray(from.days)) save.days = from.days.filter((day): day is number => Number.isInteger(day));
  if (!kept) return fromOld(save, from);

  const things = (list: unknown, shared: boolean): string[] =>
    Array.isArray(list) ? LOOK_NAMES.filter((look) => LOOKS[look].shared === shared && look !== 'paint2').flatMap((look) => LOOKS[look].options.map((o) => key(look, o.name)).filter((k) => list.includes(k))) : [];
  save.owned = things(kept.owned, true);
  for (const { name } of CARS) {
    const was = isObject(kept.cars) ? kept.cars[name] : null;
    if (!isObject(was)) continue;
    const car = (save.cars[name] = freshCar());
    for (const kind of KINDS) {
      const best = Math.min(3, sum((was.bought as Loose)?.[kind.name]));
      const on = Math.min(best, sum((was.fitted as Loose)?.[kind.name]));
      if (best) car.bought[kind.name] = best;
      if (on) car.fitted[kind.name] = on;
    }
    car.dials = tidy(was.dials);
    if (Array.isArray(was.setups)) car.setups = car.setups.map((_, i) => (isObject((was.setups as unknown[])[i]) ? tidy((was.setups as unknown[])[i]) : null));
    car.owned = things(was.owned, false);
    if (isObject(was.stance)) {
      for (const n of STANCE_NAMES) {
        const at = was.stance[n];
        if (typeof at === 'number' && Number.isFinite(at)) car.stance[n] = Math.min(STANCE[n].to, Math.max(STANCE[n].from, Math.round(at)));
      }
    }
    save.car = name;
    if (isObject(was.wears)) for (const look of LOOK_NAMES) if (optionNamed(look, was.wears[look] as string) && owns(save, look, was.wears[look] as string)) car.wears[look] = was.wears[look] as string;
  }
  save.car = CARS.find((c) => c.name === kept.car && save.cars[c.name])?.name ?? 'coupe';
  return save;
}

/**
 * The first garage sold six parts that were trades. Each is made the first stage of its kind here, on the car or on the
 * shelf as it was; paints, wheels and height come over as they were.
 */
function fromOld(save: Save, old: Loose): Save {
  const car = save.cars.coupe!;
  const became = { grip: 'tyres', slide: 'tyres', locked: 'diff', soft: 'springs', stiff: 'springs', turbo: 'turbo' } as const;
  const parts = Array.isArray(old.parts) ? old.parts : [];
  const on = isObject(old.fitted) ? Object.values(old.fitted) : [];
  for (const [part, kind] of Object.entries(became)) {
    if (parts.includes(part)) car.bought[kind] = 1;
    if (parts.includes(part) && on.includes(part)) car.fitted[kind] = 1;
  }
  const mine = (look: LookName, list: unknown) => Array.isArray(list) && list.forEach((n) => optionNamed(look, n as string) && !isFree(look, n as string) && save.owned.push(key(look, n as string)));
  mine('paint', old.paints);
  mine('wheel', old.wheels);
  for (const look of ['paint', 'wheel', 'metal'] as const) if (optionNamed(look, old[look] as string) && owns(save, look, old[look] as string)) car.wears[look] = old[look] as string;
  const by = { high: 5, low: -4, floor: -7 }[String(old.height)] ?? 0;
  car.stance = { ...LEVEL, front: by, rear: by };
  return save;
}

/** False if nothing keeps it (private browsing, or a host that allows no store): it lasts for this visit then. */
export const writeSave = (save: Save): boolean => keepText(KEY, JSON.stringify(save));
