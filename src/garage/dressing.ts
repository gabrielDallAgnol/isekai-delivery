import * as THREE from 'three';
import { byDay } from '../labs/house/paintedScene';
import { pictureTexture } from '../labs/house/pictures';
import type { Spot } from './place';

/**
 * Putting a drawing into the painting, so that it looks painted there and not laid on top (the owner's note of
 * 25 December 2026: "the image quality is too different, and the items seem not so well positioned").
 *
 * A decoration used to be a cut-out standing in the 3D room, as sharp as its own sheet whatever the painting behind it
 * was. Now it is painted, once, onto a clear patch of the room's own picture: dot for dot as fine as the room is, in
 * the perspective of the wall it hangs on, in the light of the place it stands in, with the room's thick ink line round
 * it, and with a shadow where it touches. The patch lies on the backdrop and moves with it, so the two can never differ
 * in sharpness however close the page looks. (Nothing that is put up is ever in front of the car.)
 */
export interface Thing {
  drawn: HTMLCanvasElement;
  /** Its height and the most it may be wide, metres. */
  tall: number;
  wide: number;
  /** It shines by itself. */
  lit?: boolean;
  /** It is turned over, left to right. */
  over?: boolean;
}
type Place = Pick<Spot, 'at' | 'kind' | 'turn' | 'size' | 'behind'>;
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

export class Dressing {
  private made = new Map<string, Patch>();
  private day = byDay();
  /** The room's mean colour, and a small copy of it to read the light of a place from. */
  private small: ImageData;
  private mean: [number, number, number];

  constructor(
    private room: HTMLCanvasElement,
    /** The painter's eye, with the room picture's own shape. */
    private eye: THREE.PerspectiveCamera,
    private camera: THREE.Camera
  ) {
    const small = canvasOf(96, 72);
    const g = small.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(room, 0, 0, 96, 72);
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
    const { drawn } = thing;
    const { kind, turn, size = 1 } = place;
    const stands = kind === 'shelf' || kind === 'floor';
    const shape = drawn.width / drawn.height;
    const high = Math.min(thing.tall, thing.wide / shape) * size;
    const half = (high * shape) / 2;
    // Its two ends, along the way it faces. What stands is drawn as the eye sees it and is not turned.
    const way = stands ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn));
    const foot = place.at.clone();
    if (kind === 'poster') foot.y -= high / 2;
    else if (kind === 'hook' || kind === 'beam') foot.y -= high - (kind === 'hook' ? 0.01 : 0.03);
    const corner = (along: number, up: number) => seen(foot.clone().addScaledVector(way, along * half).setY(foot.y + up * high));

    // What it stands on is seen at a slant: its base goes back as far as this, in dots, for each dot it is wide.
    const slant = stands ? Math.max(0.02, (eye.position.y - foot.y) / Math.hypot(foot.x, foot.z)) : 0;
    const [ax, ay] = corner(-1, 0);
    const [bx] = corner(1, 0);
    // (The drawing's lowest dot is the front of its base, and `at` is the middle of it.)
    const sink = stands ? (bx - ax) * 0.3 * slant : 0;
    const corners = [corner(-1, 0), corner(1, 0), corner(-1, 1), corner(1, 1)];
    const fine = W / 3456;
    const room_ = (thing.lit ? 90 : 26) * fine + (stands ? (bx - ax) * 0.12 : 0);
    const x0 = Math.floor(Math.min(...corners.map((c) => c[0])) - room_);
    const y0 = Math.floor(Math.min(...corners.map((c) => c[1])) - room_);
    const x1 = Math.ceil(Math.max(...corners.map((c) => c[0])) + room_);
    const y1 = Math.ceil(Math.max(...corners.map((c) => c[1])) + room_ + sink);
    const [w, h] = [x1 - x0, y1 - y0];

    // ---- The thing itself: brought down to the room's own fineness, and set in the wall's perspective.
    const layer = canvasOf(w, h);
    const g = layer.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    const least = brought(drawn, (Math.max(corners[0][1] - corners[2][1], corners[1][1] - corners[3][1]) * SHOWS) / FINER, !!thing.over);
    if (stands || !turn) g.drawImage(least, ax - x0, corners[2][1] - y0 + sink, bx - ax, ay - corners[2][1]);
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
    // (Its outline alone, for the shadows and the ink.)
    const plain = canvasOf(w, h);
    const pg = plain.getContext('2d')!;
    pg.drawImage(layer, 0, 0);
    pg.globalCompositeOperation = 'source-in';
    pg.fillStyle = INK;
    pg.fillRect(0, 0, w, h);

    // The light where it is: half as much lighter or darker than the room as the wall there is, and a little of the lamps' yellow.
    if (!thing.lit) {
      const here = this.light(x0 / W, y0 / H, x1 / W, y1 / H);
      const by = here.map((c, i) => Math.min(1, Math.max(0.68, 1 + 0.55 * (c / this.mean[i] - 1.05))) * [0.97, 0.93, 0.85][i]);
      const keep = canvasOf(w, h);
      keep.getContext('2d')!.drawImage(layer, 0, 0);
      const shade = g.createLinearGradient(0, corners[2][1] - y0, 0, ay - y0);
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
      // A pool under it, as wide as it is, and close dark where it touches.
      const [cx, cy, rx] = [(ax + bx) / 2 - x0, ay - y0 + sink * 0.2, (bx - ax) * 0.6];
      const ry = Math.max(3.5 * fine, rx * slant * 0.72);
      c.save();
      c.translate(cx, cy);
      c.scale(1, ry / rx);
      const pool = c.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
      pool.addColorStop(0, 'rgba(30,20,14,.62)');
      pool.addColorStop(0.6, 'rgba(30,20,14,.3)');
      pool.addColorStop(1, 'rgba(30,20,14,0)');
      c.fillStyle = pool;
      c.beginPath();
      c.arc(0, 0, rx, 0, 7);
      c.fill();
      c.restore();
      c.save();
      c.beginPath();
      c.rect(0, ay - y0 + sink - (ay - corners[2][1]) * 0.12, w, h);
      c.clip();
      cast(plain, 0, 2.2 * fine, 4 * fine, 'rgba(30,20,14,.75)');
      c.restore();
    } else if (kind !== 'beam') {
      // The lamps hang over the middle of the room: a shadow falls down the wall and away from there.
      const out = (kind === 'hook' ? 9 : 4) * fine * Math.sign(foot.x || 1);
      cast(plain, out, (kind === 'hook' ? 11 : 6) * fine, 9 * fine, 'rgba(30,20,14,.6)');
      cast(plain, out * 0.3, 2 * fine, 3 * fine, 'rgba(30,20,14,.5)');
    }
    // The room is drawn with a thicker pen than a small thing keeps when it is made this small.
    if (!thing.lit) c.drawImage(lineRound(plain, 1.5 * fine), 0, 0);
    c.drawImage(layer, 0, 0);
    // (Something painted stands before it, and hides its foot.)
    if (place.behind) c.clearRect(0, place.behind * H - y0, w, h);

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
 * An ink line round a drawing, this many dots wide, and as soft at its edge as the drawing's own. It goes round it and
 * not into the gaps that are seen through (a fan's guard, a steering wheel).
 */
function lineRound(plain: HTMLCanvasElement, wide: number): HTMLCanvasElement {
  const { width: w, height: h } = plain;
  const { data } = plain.getContext('2d')!.getImageData(0, 0, w, h);
  const solid = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) solid[p] = data[p * 4 + 3];
  // What is outside: all that is joined to the first corner. (The patch has room all round the drawing.)
  const out = new Uint8Array(w * h);
  const queue = [0];
  out[0] = 1;
  while (queue.length) {
    const p = queue.pop()!;
    const x = p % w;
    if (x > 0 && !out[p - 1] && solid[p - 1] <= 90) (out[p - 1] = 1), queue.push(p - 1);
    if (x < w - 1 && !out[p + 1] && solid[p + 1] <= 90) (out[p + 1] = 1), queue.push(p + 1);
    if (p >= w && !out[p - w] && solid[p - w] <= 90) (out[p - w] = 1), queue.push(p - w);
    if (p < w * (h - 1) && !out[p + w] && solid[p + w] <= 90) (out[p + w] = 1), queue.push(p + w);
  }
  // Each dot outside is as dark as the darkest of the drawing within the pen's reach, less so at the very end of it.
  const far = Math.ceil(wide);
  const reach: Array<[number, number, number]> = [];
  for (let dy = -far; dy <= far; dy++) for (let dx = -far; dx <= far; dx++) if (dx || dy) reach.push([dx, dy, Math.min(1, wide + 0.5 - Math.hypot(dx, dy))]);
  const near = reach.filter(([, , much]) => much > 0).sort((a, b) => b[2] - a[2]);
  const made = canvasOf(w, h);
  const g = made.getContext('2d')!;
  const image = g.createImageData(w, h);
  const [r, gr, b] = [0x23, 0x1a, 0x16];
  for (let y = far; y < h - far; y++) {
    for (let x = far; x < w - far; x++) {
      const p = y * w + x;
      let most = solid[p];
      if (out[p]) {
        for (const [dx, dy, much] of near) {
          const v = solid[p + dy * w + dx] * much;
          if (v > most) most = v;
          if (most > 254) break;
        }
      } else if (most <= 90) continue;
      image.data.set([r, gr, b, most], p * 4);
    }
  }
  g.putImageData(image, 0, 0);
  return made;
}

/** Brought down to so many dots tall, by halves first so that no line is skipped; and turned over if asked. */
function brought(from: HTMLCanvasElement, tall: number, over: boolean): HTMLCanvasElement {
  let at = from;
  while (at.height > tall * 2) at = drawnAt(at, at.width / 2, at.height / 2, false);
  return at.height > tall || over ? drawnAt(at, Math.min(at.width, (at.width * tall) / at.height), Math.min(at.height, tall), over) : at;
}
function drawnAt(from: HTMLCanvasElement, w: number, h: number, over: boolean): HTMLCanvasElement {
  const next = canvasOf(w, h);
  const g = next.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  if (over) g.setTransform(-1, 0, 0, 1, next.width, 0);
  g.drawImage(from, 0, 0, next.width, next.height);
  return next;
}

/** The colour a lit thing throws round it: the mean of its brightest, strongest colours. */
function glowOf(drawn: HTMLCanvasElement): string {
  const small = canvasOf(24, 24);
  const g = small.getContext('2d', { willReadFrequently: true })!;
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
