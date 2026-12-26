import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import type { JobKind } from './goods';

/**
 * How a door is found from across the town, with no map: whoever waits for a load flies a kite from their door.
 *
 * A kite was chosen over a banner on a pole or a column of smoke for three reasons. It is true to the place (paper
 * kites were flown over every town of the time). It can be as high as it needs to be, well clear of the roofs, where
 * a banner tall enough to show over a two-storey inn would be a mast. And it has a string: from anywhere in the
 * street the eye can follow the string down to the very door.
 *
 * It is a paper square on a card that turns to the eye, a tail, and a string of a dozen points, drawn in three goes.
 * Far off it is drawn larger than it is, so that it never shrinks to nothing: a kite half a kilometre away is still
 * a mark in the sky. Nothing is made while it flies.
 *
 * THE KITE'S PICTURE IS A STAND-IN, drawn in code below, one for each kind of job. A drawing of the owner's can be
 * handed to `new Kite(...)` in its place; no prompt for one has been written yet (docs/garage.md, "One world").
 */

/** How high above the roof it flies, and how far downwind of the door, metres. */
const ABOVE = 15;
const DOWNWIND = { x: 5.5, z: -4.2 };
/** The paper's size, and the tail's length under it. */
const WIDE = 3.1;
const TALL = 3.6;
const TAIL = 4.4;
/** Nearer than this it is its own size; further, it is drawn larger in step, up to so many times. */
const TRUE_TO = 55;
const MOST = 6;
const POINTS = 12;

/** The paper's one colour for each kind of job, and the mark painted on it. (Never a red disc on pale paper: that is a nation's flag, and not a kite.) */
const PAPERS: Record<JobKind, { disc: string; ground: string }> = {
  careful: { disc: '#4f7a45', ground: '#f4ead2' },
  sideways: { disc: '#2f4f8f', ground: '#f4ead2' },
  clock: { disc: '#f0a030', ground: '#b5301f' },
  trouble: { disc: '#f4ead2', ground: '#231a16' },
};

/** The stand-in: a square paper kite with an ink edge, its bamboo cross, one great disc, and two paper tails. */
function standIn(kind: JobKind): HTMLCanvasElement {
  const { disc, ground } = PAPERS[kind];
  const px = 256;
  const high = Math.round((px * (TALL + TAIL)) / WIDE);
  const paper = Math.round((px * TALL) / WIDE);
  const canvas = Object.assign(document.createElement('canvas'), { width: px, height: high });
  const g = canvas.getContext('2d')!;
  g.lineJoin = 'round';
  // The tails first, so the paper lies over where they are tied.
  g.strokeStyle = disc === '#f4ead2' ? '#d8402c' : disc;
  g.lineWidth = 15;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(px / 2 + side * 62, paper - 12);
    for (let y = paper; y < high - 12; y += 6) g.lineTo(px / 2 + side * 62 + Math.sin((y - paper) / 34 + side) * 15, y);
    g.stroke();
  }
  g.fillStyle = ground;
  g.strokeStyle = '#231a16';
  g.lineWidth = 11;
  g.beginPath();
  g.roundRect(9, 9, px - 18, paper - 18, 7);
  g.fill();
  g.stroke();
  g.fillStyle = disc;
  g.beginPath();
  g.arc(px / 2, paper / 2, px * 0.29, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // (The bamboo behind the paper shows through as two thin lines.)
  g.globalAlpha = 0.28;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(14, 14);
  g.lineTo(px - 14, paper - 14);
  g.moveTo(px - 14, 14);
  g.lineTo(14, paper - 14);
  g.stroke();
  return canvas;
}

export class Kite {
  /** Goes in the scene. */
  readonly group = new THREE.Group();
  /** Where the kite itself is, for a pointer at the screen's edge. */
  readonly at = new THREE.Vector3();
  private sail: THREE.Mesh;
  private paint: THREE.MeshBasicMaterial;
  private string: THREE.Line;
  private papers = new Map<JobKind, THREE.Texture>();
  private drawn: Partial<Record<JobKind, HTMLCanvasElement>>;
  private foot = new THREE.Vector3();
  private rest = new THREE.Vector3();
  private clock = 0;
  /** Let go: it climbs away for a few seconds and is gone. */
  private loose = -1;

  constructor(drawn: Partial<Record<JobKind, HTMLCanvasElement>> = {}) {
    this.drawn = drawn;
    const card = new THREE.PlaneGeometry(WIDE, TALL + TAIL);
    // (Hung from the middle of its paper, which is where the string is tied.)
    card.translate(0, TALL / 2 - (TALL + TAIL) / 2, 0);
    // (Paper has no inside: its two sides are drawn in one go. Otherwise three.js draws each by itself, and to do so works out
    // afresh, twice in every frame, which shader the kite is to have: that was a tenth of the page's work for a whole frame.)
    this.paint = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, forceSinglePass: true, fog: false });
    this.sail = new THREE.Mesh(card, this.paint);
    const line = new THREE.BufferGeometry();
    line.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.string = new THREE.Line(line, new THREE.LineBasicMaterial({ color: 0x3a2e28, transparent: true, opacity: 0.75, fog: false }));
    for (const each of [this.sail, this.string]) each.frustumCulled = false;
    this.group.add(this.sail, this.string);
    this.group.visible = false;
  }

  get flying(): boolean {
    return this.group.visible;
  }

  /** Fly it from here (a hand's height at a door, on the ground of the world), over a roof this high. */
  fly(kind: JobKind, x: number, y: number, z: number, roof: number): void {
    let paper = this.papers.get(kind);
    if (!paper) this.papers.set(kind, (paper = pictureTexture(this.drawn[kind] ?? standIn(kind))));
    this.paint.map = paper;
    this.paint.needsUpdate = true;
    this.foot.set(x, y, z);
    this.rest.set(x + DOWNWIND.x, y + roof + ABOVE, z + DOWNWIND.z);
    this.loose = -1;
    this.group.visible = true;
  }
  /** Pulled in: it is gone at once. */
  land(): void {
    this.group.visible = false;
  }
  /** Its string let go: it climbs away. */
  letGo(): void {
    if (this.group.visible && this.loose < 0) this.loose = 0;
  }

  /** Once a frame, after the eye has been placed. */
  update(dt: number, eye: THREE.Camera): void {
    if (!this.group.visible) return;
    const t = (this.clock += dt);
    const { at, rest, foot, sail } = this;
    // It hangs on the wind and wanders a little, as a kite does.
    at.set(rest.x + Math.sin(t * 0.7) * 1.3 + Math.sin(t * 1.9) * 0.4, rest.y + Math.sin(t * 0.9 + 1) * 0.9, rest.z + Math.cos(t * 0.6) * 1.1);
    if (this.loose >= 0) {
      this.loose += dt;
      at.y += this.loose * this.loose * 9;
      at.x += this.loose * 6;
      if (this.loose > 3.2) this.group.visible = false;
    }
    const e = eye.matrixWorld.elements;
    const far = Math.hypot(e[12] - at.x, e[13] - at.y, e[14] - at.z);
    sail.position.copy(at);
    sail.scale.setScalar(Math.min(MOST, Math.max(1, far / TRUE_TO)));
    sail.rotation.set(0, Math.atan2(e[12] - at.x, e[14] - at.z), Math.sin(t * 1.3) * 0.12);
    // The string: straight from the door to the kite, and sagging between. Let go, it trails under the kite.
    const points = this.string.geometry.getAttribute('position') as THREE.BufferAttribute;
    const from = this.loose >= 0 ? this.loose * 14 : 0;
    for (let i = 0; i < POINTS; i++) {
      const k = i / (POINTS - 1);
      const sag = 4 * k * (1 - k) * 3.2;
      points.setXYZ(i, foot.x + (at.x - foot.x) * k, Math.min(at.y, foot.y + from) + (at.y - Math.min(at.y, foot.y + from)) * k - sag, foot.z + (at.z - foot.z) * k);
    }
    points.needsUpdate = true;
  }
}
