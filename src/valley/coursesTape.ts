/**
 * What a car did on a road, kept small: ten times a second where it was, which way it pointed and how far its tail was out. A run
 * of two minutes is thirteen kilobytes, as letters that a browser's own store takes.
 *
 * Eight bytes for each moment: how far it has come since the one before, east and south, in steps of three centimetres (two bytes
 * each); which way it points, in steps of a 65,536th of a turn (two); the slip in steps of a degree and a half (one); and how long
 * after the one before it is, in hundredths of a second (one).
 */
const EVERY = 0.1;
const BYTES = 8;
const FINE = 1 / 32;
const TURN = 65536 / (Math.PI * 2);
const SLIP = 40;
/** Nobody's run is kept that is longer than this, seconds. */
export const LONGEST = 600;

interface Seen { x: number; z: number; heading: number; slip: number }

/** The tape while it runs. */
export class Taking {
  private t: number[] = [];
  private all: number[] = [];
  private next = 0;
  take(t: number, { x, z, heading, slip }: Seen, last = false): void {
    if ((t < this.next && !last) || t > LONGEST) return;
    this.next = t + EVERY - ((t - this.next) % EVERY);
    this.t.push(t);
    this.all.push(x, z, heading, slip);
  }
  get many(): number {
    return this.t.length;
  }
  /** As letters: the first place in full, and then steps. */
  packed(): string {
    const n = this.t.length;
    if (!n) return '';
    const bytes = new Uint8Array(12 + n * BYTES);
    const view = new DataView(bytes.buffer);
    view.setFloat32(0, this.all[0], true);
    view.setFloat32(4, this.all[1], true);
    view.setUint32(8, n, true);
    // (Each step is taken from where the steps before it have come to, so that nothing adds up.)
    let [x, z, t] = [Math.fround(this.all[0]), Math.fround(this.all[1]), 0];
    const step = (by: number) => Math.max(-32768, Math.min(32767, Math.round(by / FINE)));
    for (let i = 0; i < n; i++) {
      const [px, pz, heading, slip] = this.all.slice(i * 4, i * 4 + 4);
      const [dx, dz] = [step(px - x), step(pz - z)];
      const dt = Math.max(0, Math.min(255, Math.round((this.t[i] - t) * 100)));
      x += dx * FINE;
      z += dz * FINE;
      t += dt / 100;
      const at = 12 + i * BYTES;
      view.setInt16(at, dx, true);
      view.setInt16(at + 2, dz, true);
      view.setUint16(at + 4, Math.round(heading * TURN) & 65535, true);
      view.setInt8(at + 6, Math.max(-127, Math.min(127, Math.round(slip * SLIP))));
      view.setUint8(at + 7, dt);
    }
    let text = '';
    for (let i = 0; i < bytes.length; i += 3072) text += btoa(String.fromCharCode(...bytes.subarray(i, i + 3072)));
    return text;
  }
}

/** A tape to be played. */
export interface Tape {
  t: Float32Array;
  x: Float32Array;
  z: Float32Array;
  heading: Float32Array;
  slip: Float32Array;
}
/** Whatever is no tape, or a piece of one, is null: it may have been written by another game, or by nobody. */
export function unpacked(text: unknown): Tape | null {
  if (typeof text !== 'string' || text.length < 32) return null;
  try {
    const raw = atob(text);
    const view = new DataView(Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer);
    const n = view.getUint32(8, true);
    if (n < 2 || n > LONGEST * 12 || view.byteLength !== 12 + n * BYTES) return null;
    const tape: Tape = { t: new Float32Array(n), x: new Float32Array(n), z: new Float32Array(n), heading: new Float32Array(n), slip: new Float32Array(n) };
    let [x, z, t, way] = [view.getFloat32(0, true), view.getFloat32(4, true), 0, 0];
    if (!Number.isFinite(x + z)) return null;
    for (let i = 0; i < n; i++) {
      const at = 12 + i * BYTES;
      tape.x[i] = x += view.getInt16(at, true) * FINE;
      tape.z[i] = z += view.getInt16(at + 2, true) * FINE;
      const heading = view.getUint16(at + 4, true) / TURN;
      // (Without a jump where a whole turn is full: what lies between two moments is looked for between their numbers.)
      way += Math.atan2(Math.sin(heading - way), Math.cos(heading - way));
      tape.heading[i] = way;
      tape.slip[i] = view.getInt8(at + 6) / SLIP;
      tape.t[i] = t += view.getUint8(at + 7) / 100;
    }
    // (The end is read whenever it comes, and may be a hundredth of a second after the moment before it. Led through in a
    // bow, two places so close in time are a leap: the one before the end is left out then.)
    if (n < 3 || tape.t[n - 1] - tape.t[n - 2] > EVERY * 0.6) return tape;
    return Object.fromEntries(Object.entries(tape).map(([name, list]: [string, Float32Array]) => ((list[n - 2] = list[n - 1]), [name, list.subarray(0, n - 1)]))) as unknown as Tape;
  } catch {
    return null;
  }
}
/** Where it was at that moment: `into` is written, and says which of its moments that was, to look from the next time. */
export function atMoment(tape: Tape, t: number, into: { i: number; x: number; z: number; heading: number; slip: number }): void {
  const last = tape.t.length - 1;
  let i = Math.min(into.i, last - 1);
  while (i > 0 && tape.t[i] > t) i--;
  while (i < last - 1 && tape.t[i + 1] < t) i++;
  const long = tape.t[i + 1] - tape.t[i] || 1;
  const k = Math.min(1, Math.max(0, (t - tape.t[i]) / long));
  const mix = (list: Float32Array) => list[i] + (list[i + 1] - list[i]) * k;
  // (Places are led through in a bow and not from corner to corner: ten a second are four metres apart.)
  const bow = (list: Float32Array) => {
    const [a, b, c, d] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(last, i + 2)]];
    return b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)));
  };
  into.i = i;
  into.x = bow(tape.x);
  into.z = bow(tape.z);
  into.heading = mix(tape.heading);
  into.slip = mix(tape.slip);
}
