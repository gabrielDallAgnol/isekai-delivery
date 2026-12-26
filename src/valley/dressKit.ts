import * as THREE from 'three';
import { SKY_PARS, skyUniforms } from '../look/sky';
import { inCloth, REEDS } from '../look/dyes';
import { inkMaterial, toonMaterial } from '../look/toon';
import type { Steps } from '../steps';
import { boards } from '../town/bays';
import { drumOf } from '../town/lent';
import { LIT_PAPER, type Lamp } from '../town/lights';
import { Things, type Thing } from '../town/things';
import { layFeet, SOFT_FRAGMENT, SOFT_VERTEX, type Poured } from './dressFoot';
import type { Maker } from './dressing';
import type { Clump } from './greens';
import type { ValleyKit } from './wallKit';

/**
 * A builder for what stands near the car, that makes ONE mesh of everything it is given, and one more for its ink.
 *
 * The town's builder (town/builder.ts) keeps a material for every colour and joins what shares one. That is right for a
 * town that is made once and is there for good, but here a piece of a street is made every second and the next street's
 * things have other colours. So the colour is written into the corners of the shapes, and with it everything else a
 * material of the town's would have said: how much of its own light a thing gives off, whether it is cloth the evening
 * sun comes through, whether it is lit paper. Then one material draws it all, and looks as the town's many do.
 *
 * What `flat`, `cloth`, `planks` and the others hand out are therefore no paints but TOKENS: small material objects that
 * nothing is ever drawn with, each with a RECIPE that `add` reads. The recipes themselves are a short table the shader
 * holds; a corner says which line of it is its own.
 *
 * Cloth is seen from both sides, and all else from one. Rather than a second material, cloth is laid down twice, back to
 * back. The drawn surfaces (planks, straw) repeat, so they cannot lie side by side in one picture: they are the two
 * sheets of an array of pictures, which can.
 *
 * What cannot be seen is left out here: a face that looks straight down, close to the ground.
 *
 * It is used over and over: the lists it fills stay as large as they ever had to be, and a finished piece takes a copy.
 */

/** Everything a paint of the town's says but its colour. */
interface Recipe {
  rim: number;
  lift: number;
  /** 0 plain, 1 a lamp, 2 still water. */
  what: number;
  through: number;
  /** Which sheet of the pictures, or -1: one flat colour. */
  sheet: number;
  /** Which of the colours that turn in autumn it turns to, from 1; 0: it does not turn. */
  turns: number;
}
interface Token {
  recipe: Recipe;
  /** Its line in the table, for what takes shadows and for what does not (-1: not asked for yet). */
  rows: [number, number];
  colour: [number, number, number];
}

const PLANKS = 0;
const STRAW = 1;
/** Lines there is room for in the shader's table, and colours to turn to. */
const ROWS = 48;
const TURNS = 6;
/** A drawn surface is kept at this many dots a side. */
const SHEET = 512;
/** A place on a sheet is kept in steps this fine; it can lie this many repeats from the start. */
const FINE = 2048;
/** The thickest line there can be, metres: what a corner's one small number stands for. */
const THICKEST = 0.127;
/** A line is drawn out to this many times its own thickness: from there on it is thinner than a dot of a phone's picture. */
const INK_REACH = 2200;
/** Lines this thick go on being drawn when the finer ones are not any more. */
const BOLD = 0.03;
/** Faces that look down are left out below this height: nobody's eye is ever under them. (The line round one is seen past its edge, and is only left out on the ground itself.) */
const LOW = 0.7;
const ON_GROUND = 0.12;
/** Up to this height above the ground a thing lies in the dark that is at the foot of everything, metres. */
const FORM_HIGH = 0.75;

/** What is added is not there at `to` metres from the eye and all there at `from`: between them it comes dot by dot. */
export interface Rim {
  from: number;
  to: number;
}

/** A piece of ground's things, joined. */
export interface Joined {
  solid: THREE.BufferGeometry;
  ink: THREE.BufferGeometry | null;
  /** How much of the solid's list throws shadows: the first so many. */
  casts: number;
  /** How much of the ink's list is thick lines, and how far off the thickest is still seen. */
  bold: number;
  boldTo: number;
  thinTo: number;
  bytes: number;
}

/** A list of numbers that grows and is used again. */
class Run<A extends Float32Array | Int8Array | Uint8Array | Int16Array | Uint32Array> {
  length = 0;
  constructor(public data: A) {}
  /** See to it that there is room for so many more. */
  room(more: number): void {
    if (this.length + more <= this.data.length) return;
    const wider = new (this.data.constructor as new (n: number) => A)(Math.max(this.length + more, this.data.length * 2));
    wider.set(this.data);
    this.data = wider;
  }
  copy(): A {
    return this.data.slice(0, this.length) as A;
  }
}

/** The corners of a box one metre a side: for each its place, the way its face looks and where it is on its paint; and its triangles. */
const BOX = (() => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const get = (name: string) => Float32Array.from(geo.getAttribute(name).array);
  const place = get('position');
  // (An ink line swells a box along its own diagonals.)
  return { place, normal: get('normal'), uv: get('uv'), index: Uint16Array.from(geo.index!.array), welded: place.map((v) => Math.sign(v) / Math.sqrt(3)) };
})();
const boxed = new Float32Array(BOX.place.length);
const turnedNormal = new Float32Array(BOX.place.length);
const turnedWelded = new Float32Array(BOX.place.length);

/** Shapes that are closed all round. */
const CLOSED = new Set(['BoxGeometry', 'OctahedronGeometry', 'IcosahedronGeometry', 'SphereGeometry']);

/** The town's colour as the picture is kept: red, green and blue, 0 to 255. */
function bytesOf(colour: THREE.Color): [number, number, number] {
  const hex = colour.getHex();
  return [hex >> 16, (hex >> 8) & 255, hex & 255];
}

export class DressKit implements Maker {
  things = new Things();
  lamps: Lamp[] = [];
  /** The boughs of what is green: they are drawn with all others of the valley (greens.ts). */
  greens: Clump[] = [];
  readonly kit;
  readonly plaster: number;
  /** The paint of all solid things, and the line's. */
  readonly paint: THREE.Material;
  readonly ink: THREE.Material;
  /** How high the ground is where the thing being made stands. */
  foot = 0;

  private tokens = new Map<string, THREE.Material>();
  private table = { value: Array.from({ length: ROWS * 2 }, () => new THREE.Vector4()) };
  private rows: string[] = [];
  private turns = { value: Array.from({ length: TURNS }, () => new THREE.Color()) };
  private turnsTo: number[] = [];

  private place = new Run(new Float32Array(3 * 8192));
  private normal = new Run(new Int8Array(4 * 8192));
  private painted = new Run(new Uint8Array(4 * 8192));
  private uv = new Run(new Int16Array(2 * 8192));
  private welded = new Run(new Int8Array(4 * 8192));
  /** Triangles: what throws a shadow, what throws none, thick lines, thin lines. */
  private casting = new Run(new Uint32Array(3 * 8192));
  private resting = new Run(new Uint32Array(3 * 4096));
  private boldInk = new Run(new Uint32Array(3 * 4096));
  private thinInk = new Run(new Uint32Array(3 * 4096));
  private thickest = 0;
  private thinnest = 0;
  /** Whose the corners are, in the order they lie in: [thing, first corner, how many]. */
  private spans: Array<[Thing, number, number]> = [];
  /** The shapes laid down since the last feet were. */
  private poured: Poured[] = [];

  /** For each corner of the shape being added: where it went, or -1. */
  private went = new Int32Array(1024);
  private weld = new Float32Array(3 * 1024);
  /** Corners by their place, for finding the ones that meet. */
  private slots = new Int32Array(4096);
  private slotOf = new Int32Array(1024);
  private turner = new THREE.Matrix3();

  /** `pictures`: the drawn surfaces, from `sheetsOf`. */
  constructor(
    kit: ValleyKit,
    private pictures: THREE.DataArrayTexture,
    rim: Rim
  ) {
    this.rimAt(rim.from, rim.to);
    this.kit = kit.walls;
    this.plaster = kit.plaster;
    this.paint = this.paintOf(null);
    this.ink = inkOf();
  }

  /** The paint for what comes in: dot by dot, by how far off it is and by `come` (0 none of it .. 1 all). */
  coming(come: { value: number }): THREE.Material {
    return this.paintOf(come);
  }

  // ---- The tokens. (The numbers are those of the methods of the same name in town/builder.ts.)

  private token(key: string, colour: () => THREE.Color, recipe: () => Partial<Recipe>): THREE.Material {
    let token = this.tokens.get(key);
    if (!token) {
      token = new THREE.Material();
      token.userData.token = { recipe: { rim: 0, lift: 0, what: 0, through: 0, sheet: -1, turns: 0, ...recipe() }, rows: [-1, -1], colour: bytesOf(colour()) } satisfies Token;
      this.tokens.set(key, token);
    }
    return token;
  }
  flat(colour: number, rim = 0.05, lift = 0): THREE.Material {
    return this.token(`flat${colour}_${rim}_${lift}`, () => new THREE.Color(colour), () => ({ rim, lift }));
  }
  leaves(colour: number, autumn: number, rim = 0.05): THREE.Material {
    return this.token(`leaves${colour}_${autumn}_${rim}`, () => new THREE.Color(colour), () => {
      let at = this.turnsTo.indexOf(autumn);
      if (at < 0 && this.turnsTo.length < TURNS) {
        at = this.turnsTo.push(autumn) - 1;
        this.turns.value[at].set(autumn);
      }
      return { rim, turns: Math.max(0, at) + 1 };
    });
  }
  glow(colour: number): THREE.Material {
    return this.token(`glow${colour}`, () => new THREE.Color(colour), () => ({ lift: 0.55, what: 1 }));
  }
  straw(tint: number, rim: number, lift = 0): THREE.Material {
    return this.token(`straw${tint}_${rim}_${lift}`, () => new THREE.Color(tint), () => ({ rim, lift, sheet: STRAW }));
  }
  cloth(colour: number): THREE.Material {
    return this.token(`cloth${colour}`, () => (colour === REEDS ? new THREE.Color(colour) : inCloth(colour)), () => ({ through: colour === REEDS ? 0.4 : 1 }));
  }
  planks(): THREE.Material {
    return this.token('planks', () => new THREE.Color(0xffffff), () => ({ rim: 0.05, lift: 0.2, sheet: PLANKS }));
  }
  water(): THREE.Material {
    return this.token('water', () => new THREE.Color(0x6f8494), () => ({ what: 2 }));
  }

  /** A token's line in the table. When the table is full the nearest line there is will do: a rim a hair weaker is not seen. */
  private row(token: Token, takes: boolean): number {
    const at = takes ? 1 : 0;
    if (token.rows[at] >= 0) return token.rows[at];
    const { rim, lift, what, through, sheet, turns } = token.recipe;
    const line = [rim, lift, what, through, takes ? 1 : 0, sheet, turns];
    let row = this.rows.indexOf(line.join());
    if (row < 0 && this.rows.length < ROWS) {
      row = this.rows.push(line.join()) - 1;
      this.table.value[row * 2].set(rim, lift, what, through);
      this.table.value[row * 2 + 1].set(takes ? 1 : 0, sheet, turns, 0);
    }
    if (row < 0) {
      const off = (k: number) => this.rows[k].split(',').reduce((sum, v, i) => sum + Math.abs(Number(v) - line[i]) * (i < 2 ? 1 : 100), 0);
      row = this.rows.reduce((best, _, k) => (off(k) < off(best) ? k : best), 0);
    }
    return (token.rows[at] = row);
  }

  // ---- What is made with them.

  add(geometry: THREE.BufferGeometry, material: THREE.Material, at: THREE.Matrix4, ink = 0, cast = true, receive = true): void {
    const place = geometry.getAttribute('position').array;
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
    this.pour(place, geometry.getAttribute('normal').array, geometry.getAttribute('uv')?.array ?? null, geometry.index?.array ?? null, null, at, material, ink, cast, receive, CLOSED.has(geometry.type), geometry.getAttribute('tint')?.array ?? null);
  }

  box(material: THREE.Material, at: THREE.Matrix4, w: number, h: number, d: number, x: number, y: number, z: number, ink = 0, turn = 0): void {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const spin = (from: Float32Array, to: Float32Array, w: number, h: number, d: number, x: number, y: number, z: number) => {
      for (let i = 0; i < from.length; i += 3) {
        to[i] = x + from[i] * w * cos + from[i + 2] * d * sin;
        to[i + 1] = y + from[i + 1] * h;
        to[i + 2] = z - from[i] * w * sin + from[i + 2] * d * cos;
      }
    };
    spin(BOX.place, boxed, w, h, d, x, y + h / 2, z);
    spin(BOX.normal, turnedNormal, 1, 1, 1, 0, 0, 0);
    spin(BOX.welded, turnedWelded, 1, 1, 1, 0, 0, 0);
    this.pour(boxed, turnedNormal, BOX.uv, BOX.index, turnedWelded, at, material, ink, true, true, true);
  }

  rod(material: THREE.Material, at: THREE.Matrix4, top: number, bottom: number, h: number, x: number, y: number, z: number, ink = 0, sides = 10): void {
    this.add(drumOf(top, bottom, h, sides, false).translate(x, y + h / 2, z), material, at, ink);
  }

  /** Lay a shape down where it stands, corner by corner. */
  private pour(place: ArrayLike<number>, normal: ArrayLike<number>, uv: ArrayLike<number> | null, index: ArrayLike<number> | null, welded: ArrayLike<number> | null, at: THREE.Matrix4, material: THREE.Material, ink: number, cast: boolean, receive: boolean, closed: boolean, tint: ArrayLike<number> | null = null): void {
    const token = material.userData.token as Token | undefined;
    if (!token) throw new Error(`the things at the doors are painted with what the builder hands out, not with a material of their own (${material.name || material.type})`);
    const corners = place.length / 3;
    const many = index ? index.length : corners;
    if (corners > this.went.length) {
      this.went = new Int32Array(corners * 2);
      this.weld = new Float32Array(corners * 6);
      this.slotOf = new Int32Array(corners * 2);
    }
    if (ink > 0 && !welded) welded = this.weldOf(place, normal, corners);
    const row = this.row(token, receive);
    const sheet = token.recipe.sheet >= 0 && uv !== null;
    const [red, green, blue] = token.colour;
    const cloth = token.recipe.through > 0;
    // (A lamp has its own light, and water the sky's.)
    const formed = !tint && token.recipe.what === 0;
    const m = at.elements;
    const n = this.turner.getNormalMatrix(at).elements;
    const line = ink > 0 ? Math.max(1, Math.round((Math.min(ink, THICKEST) / THICKEST) * 127)) : 0;
    const first = this.place.length / 3;
    const solid = cast ? this.casting : this.resting;
    const lines = ink >= BOLD ? this.boldInk : this.thinInk;
    if (ink >= BOLD) this.thickest = Math.max(this.thickest, ink);
    else this.thinnest = Math.max(this.thinnest, ink);
    const sides = token.recipe.through > 0 && !closed ? 2 : 1;
    for (const run of [this.place, this.normal, this.painted, this.uv, this.welded]) run.room(corners * 4 * sides);
    solid.room(many * sides);
    lines.room(many);
    // (Cloth is laid down a second time, looking the other way. Not so a cushion or a pot in the colour of a dye, whose inside nobody sees.)
    for (let side = 1; side > -sides; side -= 2) {
      const went = this.went.fill(-1, 0, corners);
      for (let t = 0; t < many; t += 3) {
        const a = index ? index[t] : t;
        const b = index ? index[t + 1] : t + 1;
        const c = index ? index[t + 2] : t + 2;
        // What looks straight down close to the ground is not seen.
        let hidden = false;
        if (side > 0) {
          const down = n[1] * normal[a * 3] + n[4] * normal[a * 3 + 1] + n[7] * normal[a * 3 + 2];
          const east = n[0] * normal[a * 3] + n[3] * normal[a * 3 + 1] + n[6] * normal[a * 3 + 2];
          const south = n[2] * normal[a * 3] + n[5] * normal[a * 3 + 1] + n[8] * normal[a * 3 + 2];
          if (down < 0 && down < -0.985 * Math.sqrt(east * east + down * down + south * south)) {
            const y = (k: number) => m[1] * place[k * 3] + m[5] * place[k * 3 + 1] + m[9] * place[k * 3 + 2] + m[13];
            const high = Math.max(y(a), y(b), y(c)) - this.foot;
            hidden = high < LOW;
            if (hidden && (!line || high < ON_GROUND)) continue;
          }
        }
        for (let j = 0; j < 3; j++) {
          const k = j === 0 ? a : j === 1 ? b : c;
          if (went[k] >= 0) continue;
          const x = place[k * 3];
          const y = place[k * 3 + 1];
          const z = place[k * 3 + 2];
          const p = this.place.length;
          went[k] = p / 3;
          this.place.data[p] = m[0] * x + m[4] * y + m[8] * z + m[12];
          this.place.data[p + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
          this.place.data[p + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
          this.place.length += 3;
          turnInto(this.normal, n, normal, k * 3, side, 0);
          // (A corner with no line keeps its place in the list, so that both meshes can share it.)
          turnInto(this.welded, n, line && welded ? welded : normal, k * 3, 1, line);
          const q = this.painted.length;
          let [ownRed, ownGreen, ownBlue] = [red, green, blue];
          if (tint) (ownRed *= Math.min(1, tint[k * 3])), (ownGreen *= Math.min(1, tint[k * 3 + 1])), (ownBlue *= Math.min(1, tint[k * 3 + 2]));
          else if (formed) {
            // What looks up is lighter, what looks down lies in shade, and everything is darker where it stands on the ground.
            const up = cloth ? 0 : this.normal.data[this.normal.length - 3] / 127;
            const high = (this.place.data[p + 1] - this.foot) / FORM_HIGH;
            const shade = Math.min(1, (0.86 + (up > 0 ? 0.2 : 0.3) * up) * (high < 1 && up < 0.8 ? 0.68 + 0.32 * Math.max(0, high) : 1) * 1.08);
            (ownRed *= shade), (ownGreen *= shade), (ownBlue *= 0.2 + 0.8 * shade);
          }
          this.painted.data[q] = ownRed;
          this.painted.data[q + 1] = ownGreen;
          this.painted.data[q + 2] = ownBlue;
          this.painted.data[q + 3] = row;
          this.painted.length += 4;
          const u = this.uv.length;
          // (Where on it a cloth's folds are goes by metres, whatever its shape: along it and down it.)
          this.uv.data[u] = sheet ? Math.max(-32767, Math.min(32767, Math.round(uv[k * 2] * FINE))) : cloth ? Math.max(-32767, Math.min(32767, Math.round((x + 0.7 * z) * FINE))) : 0;
          this.uv.data[u + 1] = sheet ? Math.max(-32767, Math.min(32767, Math.round(uv[k * 2 + 1] * FINE))) : cloth ? Math.max(-32767, Math.min(32767, Math.round(y * FINE))) : 0;
          this.uv.length += 2;
        }
        if (!hidden) {
          const s = solid.length;
          solid.length += 3;
          solid.data[s] = went[a];
          solid.data[s + 1] = went[side > 0 ? b : c];
          solid.data[s + 2] = went[side > 0 ? c : b];
        }
        if (line && side > 0) {
          const l = lines.length;
          lines.length += 3;
          lines.data[l] = went[a];
          lines.data[l + 1] = went[b];
          lines.data[l + 2] = went[c];
        }
      }
    }
    const thing = this.things.open;
    const count = this.place.length / 3 - first;
    if (count) this.poured.push({ thing, first, count, ux: m[0], uz: m[2] });
    if (!thing) return;
    const last = this.spans[this.spans.length - 1];
    if (last && last[0] === thing && last[1] + last[2] === first) last[2] += count;
    else if (count) this.spans.push([thing, first, count]);
  }

  /** The way each corner's line swells: the ways of all the faces that meet there, together (look/toon.ts, weldedNormals). */
  private weldOf(place: ArrayLike<number>, normal: ArrayLike<number>, corners: number): Float32Array {
    const size = corners * 3;
    if (this.slots.length < size) this.slots = new Int32Array(size * 2);
    const { slots, slotOf, weld } = this;
    slots.fill(-1, 0, size);
    weld.fill(0, 0, corners * 3);
    for (let i = 0; i < corners; i++) {
      const x = Math.round(place[i * 3] * 1e4);
      const y = Math.round(place[i * 3 + 1] * 1e4);
      const z = Math.round(place[i * 3 + 2] * 1e4);
      let slot = ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0) % size;
      for (;;) {
        const k = slots[slot];
        if (k < 0) {
          slots[slot] = i;
          slotOf[i] = i;
          break;
        }
        if (Math.round(place[k * 3] * 1e4) === x && Math.round(place[k * 3 + 1] * 1e4) === y && Math.round(place[k * 3 + 2] * 1e4) === z) {
          slotOf[i] = k;
          break;
        }
        slot = (slot + 1) % size;
      }
      const sum = slotOf[i] * 3;
      weld[sum] += normal[i * 3];
      weld[sum + 1] += normal[i * 3 + 1];
      weld[sum + 2] += normal[i * 3 + 2];
    }
    for (let i = 0; i < corners; i++) if (slotOf[i] !== i) weld.copyWithin(i * 3, slotOf[i] * 3, slotOf[i] * 3 + 3);
    return weld;
  }

  /** Lay the soft dark round the feet of all that was made since the last time (dressFoot.ts), among the ink. */
  feet(height: (x: number, z: number) => number): void {
    const { place, normal, painted, uv, welded, boldInk } = this;
    layFeet(this.poured, place.data, this.foot, height, (thing, corners, faces) => {
      const first = place.length / 3;
      const count = corners.length / 4;
      for (const run of [place, normal, painted, uv, welded]) run.room(count * 4);
      for (let k = 0; k < corners.length; k += 4) {
        place.data.set([corners[k], corners[k + 1], corners[k + 2]], place.length);
        normal.data.set([0, 127, 0, 0], normal.length);
        painted.data.fill(0, painted.length, painted.length + 4);
        uv.data.fill(0, uv.length, uv.length + 2);
        welded.data.set([0, 127, 0, -Math.round(127 * corners[k + 3])], welded.length);
        (place.length += 3), (normal.length += 4), (painted.length += 4), (uv.length += 2), (welded.length += 4);
      }
      boldInk.room(faces.length);
      for (const at of faces) boldInk.data[boldInk.length++] = first + at;
      this.thickest = Math.max(this.thickest, BOLD);
      if (thing) this.spans.push([thing, first, count]);
    });
    this.poured = [];
  }

  /** How many corners have been laid down, and the room that is taken up by those from one of them on. */
  get laid(): number {
    return this.place.length / 3;
  }
  roomFrom(corner: number): THREE.Box3 {
    const box = new THREE.Box3();
    const { data, length } = this.place;
    for (let i = corner * 3; i < length; i += 3) {
      box.min.set(Math.min(box.min.x, data[i]), Math.min(box.min.y, data[i + 1]), Math.min(box.min.z, data[i + 2]));
      box.max.set(Math.max(box.max.x, data[i]), Math.max(box.max.y, data[i + 1]), Math.max(box.max.z, data[i + 2]));
    }
    return box;
  }

  // ---- Joining.

  /** Forget what has been made, and begin again. */
  clear(): void {
    for (const run of [this.place, this.normal, this.painted, this.uv, this.welded, this.casting, this.resting, this.boldInk, this.thinInk]) run.length = 0;
    this.spans = [];
    this.poured = [];
    this.thickest = this.thinnest = 0;
    this.things = new Things();
    this.lamps = [];
    this.greens = [];
  }

  /**
   * Everything made since the last time, as shapes to draw. `mesh` is what will be drawn with the solid one: each thing
   * that can break is told where in it its own corners are. (The ink shares those corners, so they are moved once for both.)
   */
  join(mesh: THREE.Mesh): Joined {
    const corners = this.place.length / 3;
    const listed = (a: Run<Uint32Array>, b: Run<Uint32Array>) => {
      const list = new (corners > 65535 ? Uint32Array : Uint16Array)(a.length + b.length);
      list.set(a.data.subarray(0, a.length));
      list.set(b.data.subarray(0, b.length), a.length);
      return new THREE.BufferAttribute(list, 1);
    };
    const place = new THREE.BufferAttribute(this.place.copy(), 3);
    const solid = new THREE.BufferGeometry();
    solid.setAttribute('position', place);
    solid.setAttribute('normal', new THREE.BufferAttribute(this.normal.copy(), 4, true));
    solid.setAttribute('painted', new THREE.BufferAttribute(this.painted.copy(), 4));
    solid.setAttribute('uv', new THREE.BufferAttribute(this.uv.copy(), 2));
    solid.setIndex(listed(this.casting, this.resting));
    let ink: THREE.BufferGeometry | null = null;
    let bytes = corners * 24 + (solid.index!.array as Uint16Array).byteLength;
    if (this.boldInk.length + this.thinInk.length) {
      ink = new THREE.BufferGeometry();
      ink.setAttribute('position', place);
      ink.setAttribute('welded', new THREE.BufferAttribute(this.welded.copy(), 4, true));
      ink.setIndex(listed(this.boldInk, this.thinInk));
      bytes += corners * 4 + (ink.index!.array as Uint16Array).byteLength;
    }
    for (const [thing, start, count] of this.spans) thing.spans.push({ mesh, start, count });
    return { solid, ink, casts: this.casting.length, bold: this.boldInk.length, boldTo: this.thickest * INK_REACH, thinTo: this.thinnest * INK_REACH, bytes };
  }

  // ---- The one paint.

  /** From where to where things come in dot by dot: all paints have the same one. */
  private rimNow = { value: new THREE.Vector2() };
  rimAt(from: number, to: number): void {
    this.rimNow.value.set(from, to);
  }

  private paintOf(come: { value: number } | null): THREE.Material {
    const paint = toonMaterial({});
    const first = paint.onBeforeCompile;
    const uniforms = { uTable: this.table, uTurnsTo: this.turns, uSheets: { value: this.pictures }, uSkyHigh: skyUniforms.uSkyHigh, uRim: this.rimNow, ...(come ? { uCome: come } : {}) };
    paint.onBeforeCompile = (shader, renderer) => {
      first.call(paint, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = swapped(shader.vertexShader, [
        [
          '#include <common>',
          `#include <common>
          attribute vec4 painted;
          uniform vec4 uTable[${ROWS * 2}];
          uniform vec3 uTurnsTo[${TURNS}];
          varying vec4 vPaint;
          varying vec4 vHow;
          varying vec3 vSheet;
          ${come ? 'uniform vec2 uRim;\nuniform float uCome;\nvarying float vCome;' : ''}`,
        ],
        [
          '#include <begin_vertex>',
          `#include <begin_vertex>
          int line = int(painted.w + 0.5) * 2;
          vec4 how = uTable[line];
          vec4 more = uTable[line + 1];
          vec3 colour = painted.rgb / 255.0;
          colour = mix(colour / 12.92, pow((colour + 0.055) / 1.055, vec3(2.4)), step(0.04045, colour));
          // (What turns in autumn hangs dry and pale brown in winter.)
          if (more.z > 0.5) colour = mix(mix(colour, uTurnsTo[int(more.z + 0.5) - 1], uSeason.z), vec3(0.235, 0.165, 0.085), 0.88 * uSeason.w);
          vPaint = vec4(colour, how.y);
          vHow = vec4(how.x, more.x, how.z, how.w);
          vSheet = vec3(uv / ${FINE.toFixed(1)}, more.y);`,
        ],
        // (The seasons are read here too: leaves turn corner by corner.)
        ['#include <fog_pars_vertex>', '#include <fog_pars_vertex>\nuniform vec4 uSeason;'],
        ...(come ? [['#include <fog_vertex>', '#include <fog_vertex>\nvCome = uCome * (1.0 - smoothstep(uRim.x, uRim.y, length(mvPosition.xyz)));'] as [string, string]] : []),
      ]);
      shader.fragmentShader = swapped(shader.fragmentShader, [
        ['uniform float uRimStrength;', 'varying vec4 vPaint;\nvarying vec4 vHow;\nvarying vec3 vSheet;\nuniform highp sampler2DArray uSheets;\nuniform vec3 uSkyHigh;\n#define uRimStrength vHow.x'],
        ['uniform float uEdge;', '#define uEdge step(0.001, vHow.x)'],
        ['uniform float uThrough;', `#define uThrough vHow.w${come ? '\nvarying float vCome;' : ''}`],
        // Coming in at the rim: dot by dot, in an order that has no pattern to it.
        ...(come ? [['#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vCome) discard;'] as [string, string]] : []),
        // (The picture is asked for even where it is not used: asked for only sometimes, it would come out coarse along the edges between.)
        ['#include <color_fragment>', `vec3 own = vPaint.rgb * mix(vec3(1.0), texture(uSheets, vec3(vSheet.xy, max(vSheet.z, 0.0))).rgb, step(-0.5, vSheet.z));
          if (vHow.w > 0.2 && vHow.w < 0.5) {
            // A blind: stalk beside stalk, each with its own tone, its dark side and here and there a knot, and wider bundles of lighter
            // and darker ones where they can no longer be told apart.
            float stalk = vSheet.x * 24.0;
            float told = 1.0 - smoothstep(0.35, 0.9, fwidth(stalk));
            float which = skyHash(vec2(floor(stalk), 3.0));
            float round_ = fract(stalk);
            own *= mix(vec3(0.80, 0.77, 0.72), vec3(1.10, 1.08, 1.02), skyNoise(vec2(vSheet.x * 5.0, 1.5)));
            own *= 1.0 + told * (0.30 * (which - 0.5) - 0.42 * smoothstep(0.62, 0.95, round_) + 0.12 * smoothstep(0.5, 0.2, round_));
            own *= 1.0 - 0.30 * told * step(0.93, fract(vSheet.y * 1.3 + which * 7.0));
          }
          if (vHow.w > 0.5 && vSheet.z < -0.5) {
            // Cloth hangs in folds, slack ones that wander: only for as long as they can be told apart.
            float fold = vSheet.x * 13.0 + 0.9 * sin(vSheet.y * 1.7 + vSheet.x * 2.0);
            float seen = 1.0 - smoothstep(0.7, 1.8, fwidth(fold));
            float lies = 0.62 * sin(fold) + 0.38 * sin(fold * 2.3 + 1.0);
            own *= mix(vec3(1.0), mix(vec3(0.56, 0.56, 0.60), vec3(1.12, 1.11, 1.08), 0.5 + 0.5 * lies), 0.85 * seen);
          }
          diffuseColor.rgb = own;`],
        ['#include <emissivemap_fragment>', 'totalEmissiveRadiance = own * vPaint.a;'],
        ['#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('receiveShadow', '(receiveShadow && vHow.y > 0.5)')],
        [
          '#include <opaque_fragment>',
          `if (vHow.z > 1.5) {
            // Water in a tub: the sky it looks at, a little darker.
            vec3 up = reflect(normalize(vAirWay), vec3(0.0, 1.0, 0.0));
            outgoingLight = 0.8 * mix(airAt(up), uSkyHigh, pow(clamp(up.y, 0.0, 1.0), 0.6));
          } else if (vHow.z > 0.5) {
            // Lit paper: the flame is in the middle of it, and toward its edge there is more paper to come through.
            float core = smoothstep(0.35, 0.95, abs(dot(normal, normalize(vViewPosition))));
            outgoingLight = mix(outgoingLight, diffuseColor.rgb * ${LIT_PAPER} * mix(0.6, 1.15, core), uLamp);
          }
          #include <opaque_fragment>`,
        ],
      ]);
    };
    paint.customProgramCacheKey = () => `valley-dress-${come ? 'coming' : 'there'}`;
    paint.name = come ? 'Dress_coming' : 'Dress';
    return paint;
  }
}

/** One corner's way, turned as its shape is and made one long, into a list of small numbers; and a fourth number with it. */
function turnInto(run: Run<Int8Array>, n: ArrayLike<number>, from: ArrayLike<number>, k: number, side: number, fourth: number): void {
  const x = from[k];
  const y = from[k + 1];
  const z = from[k + 2];
  const tx = n[0] * x + n[3] * y + n[6] * z;
  const ty = n[1] * x + n[4] * y + n[7] * z;
  const tz = n[2] * x + n[5] * y + n[8] * z;
  // (Not Math.hypot, which takes many times as long: this is done twice for every corner of a street, while the car drives.)
  const by = (127 * side) / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1);
  const { data, length: o } = run;
  run.length = o + 4;
  data[o] = Math.round(tx * by);
  data[o + 1] = Math.round(ty * by);
  data[o + 2] = Math.round(tz * by);
  data[o + 3] = fourth;
}

/** A shader's text with some of it changed. Whatever is not found is told of at once: a look that is quietly wrong is found much later. */
function swapped(text: string, changes: Array<[string, string]>): string {
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw new Error(`the things at the doors: the common paint has changed, and "${from}" is not in it`);
    text = text.replace(from, () => to);
  }
  return text;
}

/** The line round things (look/toon.ts, inkMaterial), whose thickness is each corner's own, and which thins away where it would be finer than a dot. */
export function inkOf(): THREE.Material {
  const ink = inkMaterial(1);
  // (The soft dark at the feet of things is among its triangles, and lets the ground through. It is laid on the ground, and must not
  // keep the light of lanterns or the marks of tyres from being laid there too.)
  ink.transparent = true;
  ink.depthWrite = false;
  const first = ink.onBeforeCompile;
  ink.onBeforeCompile = (shader, renderer) => {
    first.call(ink, shader, renderer);
    shader.vertexShader = swapped(shader.vertexShader, [
      ['uniform float uInk;', 'attribute vec4 welded;'],
      ['normalize(normal) * (uInk *', `welded.xyz / max(length(welded.xyz), 0.001) * (max(welded.w, 0.0) * ${THICKEST} * (1.0 - smoothstep(0.65, 1.0, inkDist / (max(welded.w, 0.001) * ${(THICKEST * INK_REACH).toFixed(1)}))) *`],
      ...SOFT_VERTEX,
    ]);
    shader.fragmentShader = swapped(shader.fragmentShader, SOFT_FRAGMENT);
  };
  ink.customProgramCacheKey = () => 'valley-dress-ink';
  ink.name = 'Dress_ink';
  return ink;
}

/** The drawn surfaces, one behind the other, each made square. */
export function* sheetsOf(kit: ValleyKit, light: boolean): Steps<THREE.DataArrayTexture> {
  const from = [boards(kit.walls), kit.straw];
  const data = new Uint8Array(SHEET * SHEET * 4 * from.length);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  // (Such a picture is kept from the foot up, as three.js would turn it if it could.)
  g.setTransform(1, 0, 0, -1, 0, SHEET);
  for (const [k, picture] of from.entries()) {
    yield;
    g.drawImage(picture, 0, 0, SHEET, SHEET);
    data.set(g.getImageData(0, 0, SHEET, SHEET).data, k * SHEET * SHEET * 4);
  }
  yield;
  const texture = new THREE.DataArrayTexture(data, SHEET, SHEET, from.length);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = light ? 4 : 8;
  texture.needsUpdate = true;
  return texture;
}
