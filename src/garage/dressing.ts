import * as THREE from 'three';
import { byDay } from '../labs/house/paintedScene';
import { pictureTexture } from '../labs/house/pictures';
import type { Steps } from '../steps';
import type { RoomPicture } from './art';
import { footOf, type Spot } from './place';
import { inRoom, paintSolid, type Solid } from './solid';

/**
 * Putting a drawing into the painting, so that it looks painted there and not laid on top (the owner's note of
 * 25 December 2026: "the image quality is too different, and the items seem not so well positioned").
 *
 * A decoration used to be a cut-out standing in the 3D room, as sharp as its own sheet whatever the painting behind it
 * was. Now it is painted, once, onto a clear patch of the room's own picture: dot for dot as fine as the room is, in
 * the perspective of the wall it hangs on, in the light of the place it stands in, with the room's thick ink line round
 * it, and with a shadow where it touches. The patch lies on the backdrop and moves with it, so the two can never differ
 * in sharpness however close the page looks. (Nothing that is put up is ever in front of the car.)
 *
 * What stands on the floor has a width, a height and a depth, a foot on the floor and, mostly, a back against a wall:
 * boxes are folded from their drawings (solid.ts), and the shadow under a thing is the shape of its foot, laid on the
 * floor and seen from the room's eye.
 */
export interface Thing {
  drawn: HTMLCanvasElement;
  /** Its height and the most it may be wide, metres. */
  tall: number;
  wide: number;
  /** How far it goes back (half its width, if not said); and its sides, if it is a box to be folded from its drawing. */
  deep?: number;
  solid?: Solid;
  /** It shines by itself. */
  lit?: boolean;
  /** It is turned over, left to right. */
  over?: boolean;
}
type Place = Pick<Spot, 'at' | 'kind' | 'turn' | 'wall' | 'before'>;
interface Patch { mesh: THREE.Mesh; paint: THREE.MeshBasicMaterial; lit: boolean }

const INK = '#231a16';
/** How many patches are kept made, for what is likely to be asked for again. */
const KEPT = 40;
/**
 * A patch has this many dots to each of the room's. At one for one its lines, which are far finer than the room's, came
 * out as steps when a phone enlarged them; so it is made finer, and what is drawn on it is first brought down to about
 * the finest the room itself shows (SHOWS dots to one of the room's), so that it is no sharper than the wall behind it.
 */
const FINER = 2;
const SHOWS = 1.35;
/** Any depth will do, as long as the patch is as large as the picture is there. */
const DEEP = 800;

const canvasOf = (w: number, h: number): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });

/** (What is read back in the end is drawn away from the graphics chip: fetched from there, each would hold up the page.) */
const brush = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => canvas.getContext('2d', { willReadFrequently: true })!;

export class Dressing {
  private made = new Map<string, Patch>();
  private day = byDay();
  /** The room's mean colour, and a small copy of it to read the light of a place from. */
  private small: ImageData;
  private mean: [number, number, number];

  constructor(
    private room: RoomPicture,
    /** The painter's eye, with the room picture's own shape. */
    private eye: THREE.PerspectiveCamera,
    private camera: THREE.Camera
  ) {
    const small = canvasOf(96, 72);
    const g = brush(small);
    room.onto(g, 0, 0, 96, 72);
    this.small = g.getImageData(0, 0, 96, 72);
    this.mean = this.light(0, 0, 1, 1);
  }

  /** The mean colour of a part of the room, in shares of it. */
  private light(u0: number, v0: number, u1: number, v1: number): [number, number, number] {
    const sum = [0, 0, 0];
    let n = 0;
    const { data, width, height } = this.small;
    for (let y = Math.max(0, Math.floor(v0 * height)); y <= Math.min(height - 1, Math.floor(v1 * height)); y++) {
      for (let x = Math.max(0, Math.floor(u0 * width)); x <= Math.min(width - 1, Math.floor(u1 * width)); x++) {
        for (let c = 0; c < 3; c++) sum[c] += data[(y * width + x) * 4 + c];
        n++;
      }
    }
    return sum.map((s) => s / Math.max(1, n) / 255) as [number, number, number];
  }

  /** What `show` will need of these, one after another, for whoever has the time to do it in pieces. */
  *making(things: Map<string, { thing: Thing; place: Place }>): Steps<void> {
    for (const [key, { thing, place }] of things) if (!this.made.has(key)) this.made.set(key, this.put(thing, place)), yield;
  }
  /** Show exactly these, and nothing else. The key says what it is and where, and must change if either does. */
  show(things: Map<string, { thing: Thing; place: Place }>): void {
    for (const [key, { mesh }] of this.made) mesh.visible = things.has(key);
    for (const [key, { thing, place }] of things) {
      const had = this.made.get(key);
      // (Asked for again: it goes to the end of the row, and is the last to be thrown away.)
      if (had) this.made.delete(key);
      this.made.set(key, had ?? this.put(thing, place));
    }
    for (const [key, { mesh, paint }] of this.made) {
      if (this.made.size <= Math.max(KEPT, things.size)) break;
      if (mesh.visible) continue;
      mesh.removeFromParent();
      mesh.geometry.dispose();
      paint.map?.dispose();
      paint.dispose();
      this.made.delete(key);
    }
  }
  /** How bright the lamps are: what shines by itself is dimmed less. */
  dim(bright: number): void {
    for (const { mesh, paint, lit } of this.made.values()) if (mesh.visible) paint.color.copy(this.day).multiplyScalar(lit ? 0.55 + 0.45 * bright : bright);
  }

  private put(thing: Thing, place: Place): Patch {
    const { eye } = this;
    const [W, H] = [this.room.width * FINER, this.room.height * FINER];
    const seen = (p: THREE.Vector3): [number, number] => {
      const at = p.clone().project(eye);
      return [(at.x * 0.5 + 0.5) * W, (0.5 - at.y * 0.5) * H];
    };
    const { drawn, solid } = thing;
    const { kind, turn } = place;
    const stands = kind === 'shelf' || kind === 'floor';
    const shape = drawn.width / drawn.height;
    const high = solid ? solid.high : Math.min(thing.tall, thing.wide / shape);
    const half = (high * shape) / 2;
    const deep = solid?.deep ?? thing.deep ?? half;
    // Its two ends, along the way it faces. What stands and is not a box is drawn as the eye sees it, and is not turned.
    const way = stands ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn));
    // (Against a side wall that is its width, which then runs out from the wall.)
    const middle = stands ? footOf(place, solid || !turn ? deep : half * 2) : place.at.clone();
    const foot = middle.clone();
    if (kind === 'poster') foot.y -= high / 2;
    else if (kind === 'hook' || kind === 'beam') foot.y -= high - (kind === 'hook' ? 0 : 0.03);
    // (A drawing's lowest dot is the front of its foot, and it is as large as it is there.)
    if (stands) foot.z += deep * 0.42;
    // (It hangs by its cord, wherever in the drawing that is.)
    if (kind === 'hook') foot.x -= (cordOf(drawn) * 2 - 1) * half;
    const corner = (along: number, up: number) => seen(foot.clone().addScaledVector(way, along * half).setY(foot.y + up * high));
    const stand = { at: middle, turn, over: !!thing.over };

    const [ax, ay] = corner(-1, 0);
    const [bx] = corner(1, 0);
    // The shape of its foot on the floor, a little larger than it is by `more` metres.
    const print = (more: number): Array<[number, number]> => {
      if (solid) {
        const at = inRoom(solid, stand);
        return ([[-more, -more], [solid.wide + more, -more], [solid.wide + more, solid.deep + more], [-more, solid.deep + more]] as const).map(([s, t]) => seen(at([s, 0, t])));
      }
      // (As wide as the drawing is where it touches: a pine's pot, and not its branches.)
      const [from, to] = footIn(drawn).map((u) => ((thing.over ? 1 - u : u) * 2 - 1) * half);
      return Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2;
        return seen(middle.clone().add(new THREE.Vector3((from + to) / 2 + Math.cos(a) * (Math.abs(to - from) / 2 + more), 0, Math.sin(a) * (deep * 0.46 + more))));
      });
    };
    const corners = solid
      ? [0, solid.high].flatMap((h) => [0, solid.wide].flatMap((s) => [0, solid.deep].map((t) => seen(inRoom(solid, stand)([s, h, t])))))
      : [corner(-1, 0), corner(1, 0), corner(-1, 1), corner(1, 1)];
    const fine = W / 3456;
    const room_ = (thing.lit ? 90 : 34) * fine;
    const around = stands ? [...corners, ...print(0.08)] : corners;
    const x0 = Math.floor(Math.min(...around.map((c) => c[0])) - room_);
    const y0 = Math.floor(Math.min(...around.map((c) => c[1])) - room_);
    const x1 = Math.ceil(Math.max(...around.map((c) => c[0])) + room_);
    const y1 = Math.ceil(Math.max(...around.map((c) => c[1])) + room_);
    const [w, h] = [x1 - x0, y1 - y0];
    const [topY, lowY] = [Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[1]))];

    // ---- The thing itself: brought down to the room's own fineness, and set in the wall's perspective.
    const layer = canvasOf(w, h);
    const g = brush(layer);
    g.imageSmoothingQuality = 'high';
    if (solid) paintSolid(g, solid, stand, drawn, eye, W, H, x0, y0, SHOWS / FINER, INK, 2.2 * fine);
    else {
      const least = brought(drawn, (Math.max(corners[0][1] - corners[2][1], corners[1][1] - corners[3][1]) * SHOWS) / FINER, !!thing.over);
      if (stands || !turn) g.drawImage(least, ax - x0, corners[2][1] - y0, bx - ax, ay - corners[2][1]);
      else {
        const strips = Math.max(8, Math.ceil(Math.abs(bx - ax) / 2));
        for (let i = 0; i < strips; i++) {
          const [from, to] = [i / strips, (i + 1) / strips];
          const [lx, ly] = corner(from * 2 - 1, 0);
          const [rx] = corner(to * 2 - 1, 0);
          const [, ty] = corner(from * 2 - 1, 1);
          g.drawImage(least, from * least.width, 0, least.width / strips, least.height, Math.min(lx, rx) - x0, ty - y0, Math.abs(rx - lx) + 1, ly - ty);
        }
      }
    }
    // (Its outline alone, for the shadows and the ink.)
    const plain = canvasOf(w, h);
    const pg = brush(plain);
    pg.drawImage(layer, 0, 0);
    pg.globalCompositeOperation = 'source-in';
    pg.fillStyle = INK;
    pg.fillRect(0, 0, w, h);

    // The light where it is: half as much lighter or darker than the room as the wall there is, and a little of the lamps' yellow.
    if (!thing.lit) {
      const here = this.light(x0 / W, y0 / H, x1 / W, y1 / H);
      const by = here.map((c, i) => Math.min(1, Math.max(0.68, 1 + 0.55 * (c / this.mean[i] - 1.05))) * [0.97, 0.93, 0.85][i]);
      const keep = canvasOf(w, h);
      brush(keep).drawImage(layer, 0, 0);
      const shade = g.createLinearGradient(0, topY - y0, 0, lowY - y0);
      const tone = (f: number) => `rgb(${by.map((c) => Math.round(255 * Math.min(1, c * f))).join()})`;
      shade.addColorStop(0, tone(1.04));
      shade.addColorStop(1, tone(stands ? 0.84 : 0.97));
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(keep, 0, 0);
      g.globalCompositeOperation = 'source-over';
    }

    // ---- Onto the patch: shadow, ink, thing.
    const canvas = canvasOf(w, h);
    const c = canvas.getContext('2d')!;
    /** Only the shadow of a picture, this soft: the picture itself is drawn off the patch. */
    const cast = (what: HTMLCanvasElement, dx: number, dy: number, blur: number, colour: string) => {
      c.save();
      c.shadowColor = colour;
      c.shadowBlur = blur;
      c.shadowOffsetX = w * 2 + dx;
      c.shadowOffsetY = dy;
      c.drawImage(what, -w * 2, 0);
      c.restore();
    };
    if (thing.lit) {
      const glow = glowOf(drawn);
      for (const [blur, much] of [[80, 0.5], [40, 0.45], [14, 0.4]]) cast(plain, 0, 0, blur * fine, `rgba(${glow},${much})`);
    } else if (stands) {
      // The shape of its foot, three times: wide and faint, closer, and dark where it touches. The lamps hang over the
      // middle of the room, so the wide one falls away from there.
      const small = kind === 'shelf' ? 0.4 : 1;
      const away = Math.sign(middle.x || 1) * 0.05 * small;
      for (const [more, blur, much, off] of [[0.07, 13, 0.3, 1], [0.03, 6, 0.42, 0.5], [0, 2.5, 0.6, 0]]) {
        const base = canvasOf(w, h);
        const b = base.getContext('2d')!;
        b.beginPath();
        for (const [x, y] of print(more * small)) b.lineTo(x - x0, y - y0);
        b.closePath();
        b.fill();
        const [mx] = seen(middle);
        cast(base, seen(middle.clone().add(new THREE.Vector3(away * off, 0, 0)))[0] - mx, 0, blur * (small < 1 ? 0.6 : 1) * fine, `rgba(30,20,14,${much})`);
      }
      // (And a breath of shade on the wall it stands against.)
      if (place.wall) cast(plain, Math.sign(middle.x || 1) * 5 * fine, 2 * fine, 16 * fine, 'rgba(30,20,14,.3)');
    } else if (kind === 'hook') {
      // It hangs a hand's breadth off the wall: a faint, soft shadow close beside it.
      cast(plain, Math.sign(foot.x || 1) * 4 * fine, 3 * fine, 8 * fine, 'rgba(50,32,20,.34)');
    } else if (kind !== 'beam') {
      // Flat on the wall: a thin edge of shade under it.
      cast(plain, Math.sign(foot.x || 1) * 1.5 * fine, 2.5 * fine, 5 * fine, 'rgba(30,20,14,.5)');
    }
    c.drawImage(layer, 0, 0);
    // The room is drawn with a thicker pen than a small thing keeps when it is made this small. (Over the edge of it, not
    // round it: a cut-out keeps a hair of its white paper there, which showed as a broken, pale line.)
    if (!thing.lit) c.drawImage(lineRound(plain, (kind === 'hook' ? 1 : 1.4) * fine, (solid ? 1 : kind === 'hook' ? 0.2 : 0.8) * fine), 0, 0);
    // Something painted stands before it, and hides what is behind it.
    if (place.before) {
      c.globalCompositeOperation = 'destination-out';
      c.beginPath();
      for (const [u, v] of place.before) c.lineTo(u * W - x0, v * H - y0);
      c.closePath();
      c.fill();
      c.globalCompositeOperation = 'source-over';
    }

    // ---- On the backdrop, after it and before all else. (Blended, and yet drawn with what is solid: so the car covers it.)
    const paint = new THREE.MeshBasicMaterial({ map: pictureTexture(canvas), color: this.day, fog: false, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const tall = 2 * DEEP * Math.tan(THREE.MathUtils.degToRad(eye.fov) / 2);
    const across = (tall * W) / H;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry((w / W) * across, (h / H) * tall), paint);
    mesh.position.set(((x0 + w / 2) / W - 0.5) * across, (0.5 - (y0 + h / 2) / H) * tall, -DEEP);
    // (What is nearer is laid on after what is farther off.)
    mesh.renderOrder = -9 + 1 / (1 + Math.abs(foot.z));
    mesh.frustumCulled = false;
    this.camera.add(mesh);
    return { mesh, paint, lit: !!thing.lit };
  }
}

/**
 * An ink line along the edge of a drawing, so many dots outward and so many inward, as soft at its ends as a pen's. It
 * goes round it and not into the gaps that are seen through (a fan's guard, a steering wheel).
 */
function lineRound(plain: HTMLCanvasElement, outward: number, inward: number): HTMLCanvasElement {
  const { width: w, height: h } = plain;
  const { data } = brush(plain).getImageData(0, 0, w, h);
  const solid = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) solid[p] = data[p * 4 + 3];
  // What is outside: all that is joined to the first corner. (The patch has room all round the drawing, so nothing solid is
  // ever on its own edge.) A dot is put on the row once at most, so the row is never longer than the patch.
  const out = new Uint8Array(w * h);
  const row = new Int32Array(w * h);
  const edge = new Int32Array(w * h);
  let [left, many] = [1, 0];
  out[0] = 1;
  const last = w * (h - 1);
  while (left) {
    const p = row[--left];
    const x = p % w;
    let on = false;
    if (x !== 0 && !out[p - 1]) {
      if (solid[p - 1] > 110) on = true;
      else (out[p - 1] = 1), (row[left++] = p - 1);
    }
    if (x !== w - 1 && !out[p + 1]) {
      if (solid[p + 1] > 110) on = true;
      else (out[p + 1] = 1), (row[left++] = p + 1);
    }
    if (p >= w && !out[p - w]) {
      if (solid[p - w] > 110) on = true;
      else (out[p - w] = 1), (row[left++] = p - w);
    }
    if (p < last && !out[p + w]) {
      if (solid[p + w] > 110) on = true;
      else (out[p + w] = 1), (row[left++] = p + w);
    }
    if (on) edge[many++] = p;
  }
  // The pen goes along the edge: each dot is as dark as the nearest bit of the edge makes it. (How dark, by how far off it
  // is, is the same all along: so it is reckoned once, for what lies outside and for what lies inside.)
  const far = Math.ceil(Math.max(outward, inward)) + 1;
  const wide = 2 * far + 1;
  const pen = [inward, outward].map((reach) => Uint8Array.from({ length: wide * wide }, (_, i) => {
    const [dx, dy] = [(i % wide) - far, Math.floor(i / wide) - far];
    return Math.max(0, Math.min(1, reach + 0.5 - Math.sqrt(dx * dx + dy * dy)) * 235);
  }));
  const ink = new Uint8Array(w * h);
  for (let n = 0; n < many; n++) {
    const e = edge[n];
    const ex = e % w;
    const ey = (e / w) | 0;
    const x0 = Math.max(0, ex - far);
    const x1 = Math.min(w - 1, ex + far);
    for (let y = Math.max(0, ey - far); y <= Math.min(h - 1, ey + far); y++) {
      const from = (y - ey + far) * wide + far - ex;
      for (let x = x0; x <= x1; x++) {
        const p = y * w + x;
        const much = pen[out[p]][from + x];
        if (much > ink[p]) ink[p] = much;
      }
    }
  }
  const made = canvasOf(w, h);
  const g = made.getContext('2d')!;
  const image = g.createImageData(w, h);
  const { data: line } = image;
  // (Drawn a little softly: the steps of the cut edge would show in it.)
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const cross = ink[p - 1] + ink[p + 1] + ink[p - w] + ink[p + w];
      const all = ink[p] * 4 + cross * 2 + ink[p - w - 1] + ink[p - w + 1] + ink[p + w - 1] + ink[p + w + 1];
      if (!all) continue;
      line[p * 4] = 0x23;
      line[p * 4 + 1] = 0x1a;
      line[p * 4 + 2] = 0x16;
      line[p * 4 + 3] = Math.min(235, (all / 16) * 1.25);
    }
  }
  g.putImageData(image, 0, 0);
  return made;
}

/** From where to where a drawing touches what it stands on, in shares of its width. */
function footIn(drawn: HTMLCanvasElement): [number, number] {
  const { width: w } = drawn;
  const deep = Math.max(2, Math.round(drawn.height * 0.1));
  const { data } = brush(drawn).getImageData(0, drawn.height - deep, w, deep);
  let [from, to] = [w, 0];
  for (let p = 0; p < w * deep; p++) if (data[p * 4 + 3] > 120) (from = Math.min(from, p % w)), (to = Math.max(to, p % w));
  return to > from ? [from / w, to / w] : [0, 1];
}

/** Where a drawing's cord ends at the top, in shares of its width. */
function cordOf(drawn: HTMLCanvasElement): number {
  const deep = Math.max(2, Math.round(drawn.height * 0.02));
  const { data } = brush(drawn).getImageData(0, 0, drawn.width, deep);
  let [sum, all] = [0, 0];
  for (let p = 0; p < drawn.width * deep; p++) (sum += (p % drawn.width) * data[p * 4 + 3]), (all += data[p * 4 + 3]);
  return all ? sum / all / drawn.width : 0.5;
}

/** Brought down to so many dots tall, by halves first so that no line is skipped; and turned over if asked. */
function brought(from: HTMLCanvasElement, tall: number, over: boolean): HTMLCanvasElement {
  let at = from;
  while (at.height > tall * 2) at = drawnAt(at, at.width / 2, at.height / 2, false);
  return at.height > tall || over ? drawnAt(at, Math.min(at.width, (at.width * tall) / at.height), Math.min(at.height, tall), over) : at;
}
function drawnAt(from: HTMLCanvasElement, w: number, h: number, over: boolean): HTMLCanvasElement {
  const next = canvasOf(w, h);
  const g = brush(next);
  g.imageSmoothingQuality = 'high';
  if (over) g.setTransform(-1, 0, 0, 1, next.width, 0);
  g.drawImage(from, 0, 0, next.width, next.height);
  return next;
}

/** The colour a lit thing throws round it: the mean of its brightest, strongest colours. */
function glowOf(drawn: HTMLCanvasElement): string {
  const small = canvasOf(24, 24);
  const g = brush(small);
  g.drawImage(drawn, 0, 0, 24, 24);
  const { data } = g.getImageData(0, 0, 24, 24);
  const sum = [0, 0, 0];
  let all = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, gr, b] = [data[i], data[i + 1], data[i + 2]];
    const much = ((Math.max(r, gr, b) - Math.min(r, gr, b)) / 255) ** 2 * (data[i + 3] / 255);
    all += much;
    [r, gr, b].forEach((v, k) => (sum[k] += v * much));
  }
  const most = Math.max(...sum, 1);
  return all ? sum.map((v) => Math.round((v / most) * 255)).join() : '255,220,170';
}
