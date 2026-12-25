/**
 * Many things of one kind as a few lists of numbers, for sending them from a helper to the page (helper.ts). Seven
 * thousand houses sent as they are would be read by the page in one piece of forty milliseconds; lists of numbers cost it
 * nothing, and it makes the houses out of them a few at a time.
 *
 * It knows nothing of what it packs: a thing may have numbers, words, yes and no, lists of those that are all of one
 * length, and others of its own kind (or null) under the names it is told of. Anything else it refuses, loudly, and then
 * the page makes the things itself. So whoever gives a house something new need not think of this.
 */
type Plain = number | string | boolean | undefined | null;
type Column = { exact: Float64Array } | { words: Plain[]; which: Uint16Array };
export interface Table<T> {
  many: number;
  columns: Array<{ name: string; parts: Column[]; list: boolean }>;
  /** Names under which there is another of the same kind: its number, or -1. */
  others: Array<{ name: string; which: Int32Array }>;
  /** (Never there: only so that a table of houses is not taken for one of trees.) */
  of?: T;
}
export type Steps<T> = Generator<void, T, void>;

function column(all: ArrayLike<unknown>, name: string): Column {
  const n = all.length;
  let exact = true;
  for (let i = 0; i < n && exact; i++) exact = typeof all[i] === 'number';
  if (exact) return { exact: Float64Array.from(all as ArrayLike<number>) };
  const known = new Map<unknown, number>();
  const which = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const v = all[i];
    if (v !== null && typeof v === 'object') throw new Error(`"${name}" is nothing a table can hold`);
    let k = known.get(v);
    if (k === undefined) known.set(v, (k = known.size));
    which[i] = k;
  }
  if (known.size > 65535) throw new Error(`"${name}" has too many values for a table`);
  return { words: [...known.keys()] as Plain[], which };
}

export function* tableOf<T extends object>(things: T[], others: Array<keyof T & string>): Steps<Table<T>> {
  const at = new Map<unknown, number>(things.map((thing, i) => [thing, i]));
  yield;
  const names = new Set<string>();
  for (const thing of things) for (const name in thing) names.add(name);
  yield;
  const out: Table<T> = { many: things.length, columns: [], others: [] };
  for (const name of names) {
    const all = things.map((thing) => (thing as Record<string, unknown>)[name]);
    if (others.includes(name as never)) {
      const which = Int32Array.from(all, (other) => (other ? (at.get(other) ?? NaN) : -1));
      if (all.some((other, i) => other && things[which[i]] !== other)) throw new Error(`"${name}" is of another kind`);
      out.others.push({ name, which });
    } else if (Array.isArray(all[0])) {
      const long = (all[0] as unknown[]).length;
      if (all.some((list) => !Array.isArray(list) || list.length !== long)) throw new Error(`"${name}" is not always of one length`);
      out.columns.push({ name, list: true, parts: Array.from({ length: long }, (_, k) => column(all.map((list) => (list as unknown[])[k]), name)) });
    } else out.columns.push({ name, list: false, parts: [column(all, name)] });
    yield;
  }
  return out;
}

/** The things again: new ones, the same in all they say. */
export function* thingsOf<T extends object>({ many, columns, others }: Table<T>): Steps<T[]> {
  const read = (from: Column, i: number): Plain => ('exact' in from ? from.exact[i] : from.words[from.which[i]]);
  const out: Array<Record<string, unknown>> = [];
  const some = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      const thing: Record<string, unknown> = {};
      for (const { name, list, parts } of columns) {
        // (What a thing never had is left out of it again, as far as that can be told: `undefined` says nothing either way.)
        const value = list ? parts.map((part) => read(part, i)) : read(parts[0], i);
        if (value !== undefined) thing[name] = value;
      }
      out.push(thing);
    }
  };
  for (let i = 0; i < many; i += 128) {
    some(i, Math.min(many, i + 128));
    yield;
  }
  for (const { name, which } of others) {
    for (let i = 0; i < many; i++) out[i][name] = which[i] < 0 ? null : out[which[i]];
    yield;
  }
  return out as T[];
}
