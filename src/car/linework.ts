import * as THREE from 'three';
import { DOOR, hasFull, JOINT, LID, NOSE_TOP, type Cut } from './fitted';

/**
 * The car's lines, glass, lamps and plates as shapes, not as a stretched picture (docs/car.md, "The line work"). They
 * are read off the owner's model sheet in metres and drawn on one sheet of four views; the paint is left out of it and
 * stays one plain colour. So a line is as crisp as the sheet is fine, nothing of the red is in the drawing, and a new
 * paint has nothing to tear.
 *
 * Each thing is drawn in ONE view only, and the shader looks at a view only where the body faces it (`linework` in LINEWORK_GLSL).
 * That is what keeps a line from being drawn twice, a little apart, where two views meet.
 *
 * In the body's own metres: nose +z, left +x, up +y. The sides are drawn as (z, y), the top as (x, z), the two ends as
 * (x, y). Everything here is even, left and right, but for the exhaust and the fuel flap.
 */
type P = [number, number];
/** The sheet is square: this many pixels, and this many metres of car. */
const SIZE = 3072;
const METRES = 4.8;
/** How far down the sheet each view's height 0 is (the top view's middle line, which lies along the sheet), metres; and how far along. */
const LEFT = -0.2;
const RIGHT = 0.98;
const TOP = 3.11;
const ENDS = 3.87;
const LONG = 2.4;
const FRONT = 1.1;
const BACK = 3.5;

const INK = '#1a0c0f';
const GLASS = '#222c3a';
const RUBBER = '#121216';
const DARK = '#141317';
const PLATE = '#ecebe4';

/** A smooth line through points (Catmull-Rom), or straight ones. The corners of a straight-sided shape are a little rounded, unless told not to be. */
function path(g: CanvasRenderingContext2D, pts: P[], shut: boolean, smooth: boolean, corner = 0.02): void {
  g.beginPath();
  if (shut && !smooth && corner) {
    const n = pts.length;
    const long = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
    pts.forEach((p, i) => g.arcTo(...p, ...pts[(i + 1) % n], Math.min(corner, 0.4 * Math.min(long(p, pts[(i + 1) % n]), long(p, pts[(i + n - 1) % n])))));
    g.closePath();
    return;
  }
  g.moveTo(...pts[0]);
  const n = pts.length;
  const at = (i: number): P => (shut ? pts[((i % n) + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  for (let i = 0; i < (shut ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (smooth) g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    else g.lineTo(...c);
  }
  if (shut) g.closePath();
}
class Pen {
  constructor(readonly g: CanvasRenderingContext2D) {}
  line(pts: P[], wide = 0.009, smooth = true, colour = INK): void {
    path(this.g, pts, false, smooth);
    this.g.lineWidth = wide;
    this.g.strokeStyle = colour;
    this.g.stroke();
  }
  shape(pts: P[], fill: string | null, wide = 0.009, smooth = true, corner = 0.02): void {
    path(this.g, pts, true, smooth, corner);
    this.close(fill, wide);
  }
  round(u: number, v: number, w: number, h: number, r: number, fill: string | null, wide = 0.009): void {
    this.g.beginPath();
    this.g.roundRect(u - w / 2, v - h / 2, w, h, r);
    this.close(fill, wide);
  }
  disc(u: number, v: number, r: number, fill: string | null, wide = 0.009): void {
    this.g.beginPath();
    this.g.arc(u, v, r, 0, Math.PI * 2);
    this.close(fill, wide);
  }
  private close(fill: string | null, wide: number): void {
    if (fill) (this.g.fillStyle = fill), this.g.fill();
    if (wide) (this.g.lineWidth = wide), (this.g.strokeStyle = INK), this.g.stroke();
  }
}
/** The same on the other side of the middle. */
const over = (pts: P[]): P[] => pts.map(([u, v]) => [-u, v]);

/** Woven wire in an opening: two sets of slanting lines, kept inside it. */
function wire(pen: Pen, pts: P[], each = 0.026): void {
  const { g } = pen;
  g.save();
  path(g, pts, true, false);
  g.clip();
  const [us, vs] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  for (let u = u0 - (v1 - v0); u < u1 + (v1 - v0); u += each) for (const way of [1, -1]) pen.line([[u, way > 0 ? v0 : v1], [u + v1 - v0, way > 0 ? v1 : v0]], 0.0035, false, '#4a4b52');
  g.restore();
}
/** An opening: dark, with wire in it and a black edge. */
function mouth(pen: Pen, pts: P[], wired = true): void {
  pen.shape(pts, DARK, 0, false);
  if (wired) wire(pen, pts);
  pen.shape(pts, null, 0.011, false);
}

function drawSide(pen: Pen, right: boolean, cut: Cut, whole: boolean): void {
  // The rubber round both windows, then the two panes in it.
  pen.shape([[0.55, 0.905], [0.43, 0.975], [0.28, 1.09], [0.13, 1.2], [0, 1.28], [-0.17, 1.315], [-0.37, 1.32], [-0.62, 1.305], [-0.82, 1.25], [-1.02, 1.155], [-1.11, 1.09], [-1.122, 1.045], [-1.07, 0.99], [-0.97, 0.968], [-0.5, 0.945], [0, 0.925]], RUBBER, 0.008);
  pen.shape([[0.475, 0.935], [0.28, 1.07], [0.1, 1.195], [-0.02, 1.262], [-0.17, 1.29], [-0.42, 1.295], [-0.63, 1.276], [-0.63, 1.276], [-0.61, 1.12], [-0.595, 0.968], [-0.595, 0.968], [0, 0.948], [0.475, 0.935]], GLASS, 0);
  pen.shape([[-0.675, 1.268], [-0.675, 1.268], [-0.82, 1.22], [-1.0, 1.132], [-1.08, 1.072], [-1.068, 1.02], [-1.0, 0.996], [-0.64, 0.978], [-0.64, 0.978], [-0.655, 1.12]], GLASS, 0);
  // The door, its handle, and the crease along its foot.
  pen.line(DOOR, 0.01);
  pen.round(-0.47, 0.808, 0.19, 0.075, 0.035, null, 0.007);
  pen.round(-0.455, 0.803, 0.13, 0.03, 0.014, DARK, 0.004);
  pen.line([[0.9, JOINT.crease], [-0.9, JOINT.crease]], 0.006);
  // Skirts and bumpers: where one panel ends and the next begins.
  if (cut.sides === 'own') pen.line([[0.88, 0.235], [0, 0.225], [-0.88, 0.235]], 0.007);
  const { nose, tail } = JOINT;
  // (The joints themselves are drawn only where no panel sits in them: a panel has its own black edge.)
  if (whole) pen.line([[1.6, nose.arch], [1.78, nose.arch]], 0.009), pen.line([[-1.6, tail.arch], [tail.cut, tail.arch]], 0.009, false);
  // The upright cut before the rear bumper, from the lamp down to the hem.
  if (whole) pen.line([[tail.cut + 0.005, 0.662], [tail.cut + 0.005, 0.23]], 0.012, false);
  // Cut into the body for wide arches: air in behind the door, and out behind the front wheel.
  if (cut.arches === 'box') {
    mouth(pen, [[-0.672, 0.74], [-0.655, 0.62], [-0.635, 0.53], [-0.7, 0.53], [-0.752, 0.6], [-0.775, 0.68], [-0.775, 0.755]]);
    for (const v of [0.72, 0.665, 0.61, 0.555]) pen.line([[0.715, v], [0.77, v + 0.012]], 0.02, false, DARK);
  }
  if (right) pen.round(-1.69, 0.805, 0.17, 0.14, 0.035, null, 0.007); // (the fuel flap, clear of the widest arch)
}
function drawTop(pen: Pen): void {
  // The windscreen and the rear window.
  const pane = (half: P[], fill: string, wide: number): void => pen.shape([...half, ...over(half).reverse()], fill, wide, false);
  pane([[0, 0.8], [0.3, 0.785], [0.52, 0.735], [0.66, 0.655], [0.68, 0.62], [0.6, 0.36], [0.535, 0.15], [0.5, 0.105], [0.3, 0.075], [0, 0.065]], RUBBER, 0.008);
  pane([[0, 0.765], [0.3, 0.75], [0.5, 0.705], [0.625, 0.64], [0.575, 0.38], [0.51, 0.165], [0.48, 0.13], [0.3, 0.103], [0, 0.093]], GLASS, 0);
  pane([[0, -0.94], [0.3, -0.945], [0.46, -0.96], [0.52, -1.0], [0.59, -1.28], [0.63, -1.5], [0.6, -1.56], [0.3, -1.6], [0, -1.61]], RUBBER, 0.008);
  pane([[0, -0.972], [0.3, -0.977], [0.44, -0.99], [0.49, -1.02], [0.56, -1.3], [0.595, -1.485], [0.57, -1.53], [0.3, -1.568], [0, -1.578]], GLASS, 0);
  // The bonnet's side edges, down to where the front view takes them on, and the boot lid's. (None of the kits changes these.)
  for (const way of [(p: P[]) => p, over]) {
    pen.line(way([[0.7, 0.7], [0.712, 0.95], [0.722, 1.25], [0.725, 1.5], [0.725, 2]]), 0.01);
    pen.line(way([[0.66, -1.56], [0.65, -1.8], [0.643, -2.0], [0.643, -2.3]]), 0.009);
  }
}
/** What a kit's own front bumper has cut in it, drawn on it as the car's own are. */
const NOSES: Record<string, (pen: Pen) => void> = {
  pass(pen) {
    mouth(pen, [[-0.5, 0.485], [0.5, 0.485], [0.53, 0.45], [0.43, 0.225], [0.4, 0.205], [-0.4, 0.205], [-0.43, 0.225], [-0.53, 0.45]]);
    for (const way of [(p: P[]) => p, over]) {
      mouth(pen, way([[0.6, 0.45], [0.73, 0.47], [0.725, 0.27], [0.55, 0.235], [0.525, 0.27]]));
      // (Two struts in the paint: what is not drawn is paint, so they are cut back out of the drawing.)
      strut(pen, way([[0.215, 0.49], [0.245, 0.49], [0.205, 0.2], [0.175, 0.2]]));
    }
    pen.round(0, 0.555, 0.34, 0.125, 0.012, PLATE, 0.009);
  },
  broad(pen) {
    // One tall frame from the joint down, and a long low intake to each side of it.
    pen.shape([[-0.36, 0.605], [0.36, 0.605], [0.385, 0.58], [0.3, 0.205], [0.27, 0.185], [-0.27, 0.185], [-0.3, 0.205], [-0.385, 0.58]], '#b9bec3', 0.011, false);
    const hole: P[] = [[-0.335, 0.585], [0.335, 0.585], [0.358, 0.565], [0.282, 0.22], [0.26, 0.205], [-0.26, 0.205], [-0.282, 0.22], [-0.358, 0.565]];
    pen.shape(hole, DARK, 0.008, false);
    for (const v of [0.545, 0.505, 0.29, 0.25]) pen.line([[-0.27 - (v - 0.205) * 0.2, v], [0.27 + (v - 0.205) * 0.2, v]], 0.011, false, '#8f959b');
    pen.round(0, 0.4, 0.34, 0.165, 0.012, PLATE, 0.009);
    for (const way of [(p: P[]) => p, over]) {
      mouth(pen, way([[0.445, 0.41], [0.735, 0.435], [0.73, 0.315], [0.7, 0.285], [0.415, 0.265]]));
      strut(pen, way([[0.436, 0.35], [0.728, 0.372], [0.727, 0.352], [0.432, 0.33]]));
    }
  },
  trail: (pen) => void pen.round(0, 0.54, 0.34, 0.125, 0.012, PLATE, 0.009),
  smith(pen) {
    mouth(pen, [[-0.27, 0.4], [0.27, 0.4], [0.27, 0.26], [-0.27, 0.26]], false);
    for (let u = -0.24; u < 0.25; u += 0.08) pen.line([[u, 0.4], [u, 0.26]], 0.018, false, '#c9973c');
    pen.shape([[-0.27, 0.4], [0.27, 0.4], [0.27, 0.26], [-0.27, 0.26]], null, 0.012, false);
    pen.round(0, 0.5, 0.34, 0.125, 0.012, PLATE, 0.009);
  },
};
/** Paint across an opening. */
function strut(pen: Pen, pts: P[]): void {
  pen.g.save();
  pen.g.globalCompositeOperation = 'destination-out';
  pen.shape(pts, '#000', 0, false, 0);
  pen.g.restore();
  pen.line([pts[0], pts[3]], 0.008, false);
  pen.line([pts[1], pts[2]], 0.008, false);
}
function drawFront(pen: Pen, cut: Cut, whole: boolean): void {
  for (const way of [(p: P[]) => p, over]) {
    // The lids over the headlamps, on the edge of the bonnet, which goes on up from their outer corners.
    pen.line(way(LID), 0.01);
    pen.line(way([[0.716, 0.75], [0.724, 0.79], [0.725, 0.84]]), 0.01);
    if (whole) pen.line(way(NOSE_TOP), 0.01, false);
    // Two short creases that come in from the arch and end.
    if (['own', 'street', 'pass'].includes(cut.front)) pen.line(way([[0.8, 0.555], [0.77, 0.54], [0.735, 0.526]]), 0.006);
    if (['own', 'street'].includes(cut.front)) pen.line(way([[0.8, 0.412], [0.75, 0.402]]), 0.006);
  }
  if (hasFull(cut.front)) return NOSES[cut.front](pen);
  pen.shape([[0.385, 0.407], [0.378, 0.345], [0.35, 0.285], [0.3, 0.262], [0, 0.256], [-0.3, 0.262], [-0.35, 0.285], [-0.378, 0.345], [-0.385, 0.407], [0, 0.407]], DARK, 0.011, false);
  pen.round(0, 0.412, 0.35, 0.18, 0.015, PLATE, 0.009);
  if (cut.front === 'own') pen.line([[-0.82, 0.255], [-0.5, 0.218], [0, 0.208], [0.5, 0.218], [0.82, 0.255]], 0.009);
  for (const way of [(p: P[]) => p, over]) {
    // (The opening is beside the fog lamp, which sits in the paint.)
    pen.shape(way([[0.583, 0.383], [0.718, 0.386], [0.705, 0.338], [0.665, 0.298], [0.61, 0.278], [0.583, 0.276]]), DARK, 0.01, false);
    const [u] = way([[0.518, 0]])[0];
    pen.disc(u, 0.33, 0.044, '#f3f1e6', 0.009);
    pen.disc(u, 0.33, 0.024, '#c9ccd0', 0.004);
  }
}
const TAILS: Record<string, (pen: Pen) => void> = {
  pass(pen) {
    mouth(pen, [[-0.6, 0.315], [0.6, 0.315], [0.66, 0.16], [-0.66, 0.16]], false);
    pen.round(0, 0.455, 0.42, 0.205, 0.02, null, 0.007);
    for (const way of [(p: P[]) => p, over]) mouth(pen, way([[0.6, 0.52], [0.74, 0.52], [0.74, 0.38], [0.65, 0.38]]));
  },
  broad(pen) {
    mouth(pen, [[-0.56, 0.31], [0.56, 0.31], [0.63, 0.275], [0.68, 0.14], [-0.68, 0.14], [-0.63, 0.275]]);
    pen.round(0, 0.465, 0.42, 0.205, 0.02, null, 0.007);
    for (const way of [(p: P[]) => p, over]) {
      // (Slats at each corner, under the lamps.)
      const at: P[] = [[0.42, 0.575], [0.745, 0.585], [0.745, 0.375], [0.5, 0.375]];
      pen.shape(way(at), DARK, 0.011, false);
      for (const v of [0.54, 0.497, 0.454, 0.411]) pen.line(way([[0.44 + (0.575 - v) * 0.4, v], [0.738, v + 0.004]]), 0.012, false, '#6d7278');
    }
  },
  trail: () => {},
  smith: () => {},
};
function drawBack(pen: Pen, cut: Cut, whole: boolean): void {
  for (const way of [(p: P[]) => p, over]) {
    // (Round at its inner end; outside it ends at the upright cut.)
    const bow = Array.from({ length: 13 }, (_, i): P => { const a = (i / 12 - 0.5) * Math.PI; return [0.463 - Math.cos(a) * 0.097, 0.759 + Math.sin(a) * 0.097]; });
    pen.shape(way([[0.818, 0.662], ...bow, [0.76, 0.856], [0.79, 0.85], [0.81, 0.828], [0.818, 0.79]]), '#5f1215', 0.011, false);
    for (const at of [0.458, 0.673]) {
      const [u] = way([[at, 0]])[0];
      pen.disc(u, 0.763, 0.074, '#b51f1f', 0.009);
      pen.disc(u, 0.763, 0.034, '#e8483c', 0.004);
    }
    const [u] = way([[0.566, 0]])[0];
    pen.round(u, 0.763, 0.042, 0.088, 0.01, '#d9b9a8', 0.006);
  }
  pen.line([[-0.366, 0.76], [0.366, 0.76]], 0.01);
  // (The boot's sides, from the lamps up to the wing.)
  for (const x of [-0.643, 0.643]) pen.line([[x, 0.856], [x, 0.95]], 0.009, false);
  if (whole) pen.line([[-0.86, JOINT.tail.level], [0.86, JOINT.tail.level]], 0.01);
  if (hasFull(cut.rear)) {
    TAILS[cut.rear](pen);
    pen.round(0, cut.rear === 'broad' ? 0.465 : 0.455, 0.35, 0.165, 0.012, PLATE, 0.008);
  } else {
    for (const way of [(p: P[]) => p, over]) pen.line(way([[0.83, 0.446], [0.77, 0.44]]), 0.006);
    pen.round(0, 0.418, 0.43, 0.215, 0.03, null, 0.008);
    pen.round(0, 0.41, 0.35, 0.18, 0.012, PLATE, 0.008);
  }
  if (cut.exhaust !== 'own') return;
  // (The exhaust is on the car's right.)
  // (Over a lip, not across it.)
  const up = cut.rear === 'street' ? 0.075 : 0;
  pen.round(-0.51, 0.255 + up, 0.22, 0.12, 0.05, DARK, 0.008);
  for (const u of [-0.467, -0.563]) pen.disc(u, 0.25 + up, 0.04, '#8f9499', 0.006), pen.disc(u, 0.25 + up, 0.027, '#0c0c0e', 0);
}

let sheet: THREE.CanvasTexture | null = null;
let drawn = '';
const BARE: Cut = { front: 'own', sides: 'own', rear: 'own', arches: 'own', exhaust: 'own' };
/** The sheet: what is not paint, over nothing. */
export function lineworkSheet(): THREE.CanvasTexture {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  sheet = new THREE.CanvasTexture(canvas);
  sheet.flipY = false;
  sheet.premultiplyAlpha = true;
  sheet.anisotropy = 8;
  drawLines(BARE, true);
  return sheet;
}
/** Draw the car's lines as they are with this kit on: its own where the kit leaves them, and what the kit cuts. `whole`: the body is in one piece, with no panels in its joints. */
export function drawLines(cut: Cut, whole = false): void {
  const now = [whole, cut.front, cut.sides, cut.rear, cut.arches === 'box', cut.exhaust === 'own'].join();
  if (now === drawn) return;
  drawn = now;
  const canvas = lineworkSheet().image as HTMLCanvasElement;
  const g = canvas.getContext('2d')!;
  g.clearRect(0, 0, SIZE, SIZE);
  g.lineCap = g.lineJoin = 'round';
  const pen = new Pen(g);
  /** Draw a view with its own (0, 0) at a place on the sheet, and nothing of it outside its box. */
  const on = (u: number, v: number, box: [number, number, number, number], draw: () => void): void => {
    g.save();
    g.scale(SIZE / METRES, SIZE / METRES);
    g.beginPath();
    g.rect(...box);
    g.clip();
    g.translate(u, v);
    draw();
    g.restore();
  };
  on(LONG, LEFT, [0, 0, METRES, 1.17], () => drawSide(pen, false, cut, whole));
  on(LONG, RIGHT, [0, 1.18, METRES, 1.17], () => drawSide(pen, true, cut, whole));
  on(LONG, TOP, [0, 2.36, METRES, 1.5], () => (g.transform(0, 1, 1, 0, 0, 0), drawTop(pen)));
  on(FRONT, ENDS, [0, 3.87, 2.2, 0.93], () => drawFront(pen, cut, whole));
  on(BACK, ENDS, [2.4, 3.87, 2.2, 0.93], () => drawBack(pen, cut, whole));
  lineworkSheet().needsUpdate = true;
}

/** `linework(at, facing)`: the colour of what is drawn at a place on the body, already multiplied by how much of it there is, and how much. */
export const LINEWORK_GLSL = /* glsl */ `
uniform sampler2D uLines;
vec4 linework(vec3 p, vec3 n) {
  vec4 side = texture2D(uLines, vec2(p.z + ${LONG.toFixed(2)}, p.y + (p.x > 0.0 ? ${LEFT.toFixed(2)} : ${RIGHT.toFixed(2)})) / ${METRES.toFixed(1)});
  vec4 above = texture2D(uLines, vec2(p.z + ${LONG.toFixed(2)}, p.x + ${TOP.toFixed(2)}) / ${METRES.toFixed(1)});
  vec4 ends = texture2D(uLines, vec2(p.x + (p.z > 0.0 ? ${FRONT.toFixed(2)} : ${BACK.toFixed(2)}), p.y + ${ENDS.toFixed(2)}) / ${METRES.toFixed(1)});
  side *= smoothstep(0.44, 0.5, abs(n.x)) * step(p.y, 1.34) * step(0.21, p.y);
  // (The nose is seen from in front up to the tops of its lids, and only from above from there on.)
  float nose = step(1.6, p.z) * step(p.y, 0.79);
  above *= smoothstep(0.36, 0.42, n.y) * step(abs(p.x), 0.78) * step(0.6, p.y) * (1.0 - nose);
  ends *= (p.z > 0.0 ? smoothstep(0.1, 0.16, n.z) * nose : smoothstep(0.1, 0.16, -n.z) * step(p.z, ${JOINT.tail.cut.toFixed(3)})) * step(p.y, 0.92) * step(0.01, p.y);
  vec4 all = side;
  all = above + all * (1.0 - above.a);
  return ends + all * (1.0 - ends.a);
}`;
