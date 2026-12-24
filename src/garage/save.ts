import { DECOR, decorNamed, HEIGHTS, JOBS, METALS, PAINTS, PARTS, partNamed, WHEELS, type DecorName, type HeightName, type Hung, type JobName, type PartName, type SlotName, type WheelName } from './goods';
import { SPOT_NAMES, SPOTS } from './place';

/** What is remembered between visits, kept in the browser under one name. Read back with care: whatever is not known is left out. */
export interface Save {
  money: number;
  /** Earned at the town gate and not yet brought home. */
  owed: { pay: number; words: string; keepsake: DecorName | null } | null;
  /** The job that has been taken. */
  job: JobName | null;
  done: Partial<Record<JobName, number>>;
  parts: PartName[];
  fitted: Partial<Record<SlotName, PartName>>;
  paints: string[];
  paint: string;
  wheels: WheelName[];
  wheel: WheelName;
  metal: string;
  height: HeightName;
  decor: DecorName[];
  hung: Hung;
}
const KEY = 'isekai-garage-1';

export const fresh = (): Save => ({ money: 3000, owed: null, job: null, done: {}, parts: [], fitted: {}, paints: ['persimmon'], paint: 'persimmon', wheels: ['own'], wheel: 'own', metal: 'silver', height: 'stock', decor: [], hung: {} });

export function readSave(): Save {
  const save = fresh();
  let kept: Partial<Save>;
  try {
    kept = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save>;
    if (!kept || typeof kept !== 'object') return save;
  } catch {
    return save;
  }
  const sum = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0);
  /** Those of a kept list that are in the shop today. */
  const known = <T extends string>(list: unknown, all: ReadonlyArray<{ name: T }>): T[] => (Array.isArray(list) ? all.map((a) => a.name).filter((name) => list.includes(name)) : []);
  if ('money' in kept) save.money = sum(kept.money);
  if (kept.owed && sum(kept.owed.pay)) save.owed = { pay: sum(kept.owed.pay), words: String(kept.owed.words ?? ''), keepsake: decorNamed(kept.owed.keepsake)?.name ?? null };
  save.job = JOBS.find((j) => j.name === kept.job)?.name ?? null;
  for (const job of JOBS) if (sum(kept.done?.[job.name])) save.done[job.name] = sum(kept.done?.[job.name]);
  save.parts = known(kept.parts, PARTS);
  for (const name of Object.values(kept.fitted ?? {})) {
    const part = partNamed(name);
    if (part && save.parts.includes(part.name)) save.fitted[part.slot] = part.name;
  }
  save.paints = [...new Set(['persimmon', ...known(kept.paints, PAINTS)])];
  if (save.paints.includes(kept.paint ?? '')) save.paint = kept.paint!;
  save.wheels = [...new Set<WheelName>(['own', ...known(kept.wheels, WHEELS)])];
  if (kept.wheel && save.wheels.includes(kept.wheel)) save.wheel = kept.wheel;
  save.metal = METALS.find((m) => m.name === kept.metal)?.name ?? 'silver';
  save.height = HEIGHTS.find((h) => h.name === kept.height)?.name ?? 'stock';
  save.decor = known(kept.decor, DECOR);
  for (const spot of SPOT_NAMES) {
    const decor = decorNamed(kept.hung?.[spot]);
    if (decor && decor.kind === SPOTS[spot].kind && save.decor.includes(decor.name) && !Object.values(save.hung).includes(decor.name)) save.hung[spot] = decor.name;
  }
  return save;
}

export function writeSave(save: Save): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    // (Private browsing, or a host that keeps nothing: it lasts for this visit.)
    return false;
  }
}
