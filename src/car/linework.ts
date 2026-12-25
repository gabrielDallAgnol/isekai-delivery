import * as THREE from 'three';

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

/** A smooth line through points (Catmull-Rom), or straight ones. */
function path(g: CanvasRenderingContext2D, pts: P[], shut: boolean, smooth: boolean): void {
  g.beginPath();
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
  shape(pts: P[], fill: string | null, wide = 0.009, smooth = true): void {
    path(this.g, pts, true, smooth);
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

function drawSide(pen: Pen, right: boolean): void {
  // The rubber round both windows, then the two panes in it.
  pen.shape([[0.55, 0.905], [0.43, 0.975], [0.28, 1.09], [0.13, 1.2], [0, 1.28], [-0.17, 1.315], [-0.37, 1.32], [-0.62, 1.305], [-0.82, 1.25], [-1.02, 1.155], [-1.11, 1.09], [-1.122, 1.045], [-1.07, 0.99], [-0.97, 0.968], [-0.5, 0.945], [0, 0.925]], RUBBER, 0.008);
  pen.shape([[0.475, 0.935], [0.28, 1.07], [0.1, 1.195], [-0.02, 1.262], [-0.17, 1.29], [-0.42, 1.295], [-0.63, 1.276], [-0.63, 1.276], [-0.61, 1.12], [-0.595, 0.968], [-0.595, 0.968], [0, 0.948], [0.475, 0.935]], GLASS, 0);
  pen.shape([[-0.675, 1.268], [-0.675, 1.268], [-0.82, 1.22], [-1.0, 1.132], [-1.08, 1.072], [-1.068, 1.02], [-1.0, 0.996], [-0.64, 0.978], [-0.64, 0.978], [-0.655, 1.12]], GLASS, 0);
  // The door, its handle, and the crease along its foot.
  pen.line([[0.575, 0.9], [0.63, 0.86], [0.663, 0.78], [0.674, 0.65], [0.67, 0.5], [0.65, 0.37], [0.6, 0.312], [0.48, 0.302], [0, 0.302], [-0.4, 0.302], [-0.51, 0.335], [-0.58, 0.45], [-0.63, 0.6], [-0.657, 0.75], [-0.652, 0.87], [-0.62, 0.945]], 0.01);
  pen.round(-0.47, 0.808, 0.19, 0.075, 0.035, null, 0.007);
  pen.round(-0.455, 0.803, 0.13, 0.03, 0.014, DARK, 0.004);
  pen.line([[0.86, 0.47], [0, 0.478], [-0.84, 0.486]], 0.006);
  // Skirts and bumpers: where one panel ends and the next begins.
  pen.line([[0.88, 0.235], [0, 0.225], [-0.88, 0.235]], 0.007);
  pen.line([[1.66, 0.572], [1.8, 0.575], [1.85, 0.6], [1.9, 0.645], [2.0, 0.675]], 0.008);
  pen.line([[-1.68, 0.488], [-1.97, 0.498]], 0.008);
  pen.line([[-1.985, 0.72], [-1.985, 0.5], [-1.975, 0.28]], 0.008);
  // The tail lamp, as far as it comes round the corner.
  pen.shape([[-1.985, 0.715], [-1.985, 0.79], [-2.02, 0.86], [-2.09, 0.875], [-2.3, 0.875], [-2.3, 0.7], [-2.05, 0.7]], '#7d1719', 0.009);
  if (right) pen.round(-1.62, 0.79, 0.17, 0.14, 0.035, null, 0.007);
}
function drawTop(pen: Pen): void {
  // The windscreen and the rear window.
  const pane = (half: P[], fill: string, wide: number): void => pen.shape([...half, ...over(half).reverse()], fill, wide, false);
  pane([[0, 0.8], [0.3, 0.785], [0.52, 0.735], [0.66, 0.655], [0.68, 0.62], [0.6, 0.36], [0.535, 0.15], [0.5, 0.105], [0.3, 0.075], [0, 0.065]], RUBBER, 0.008);
  pane([[0, 0.765], [0.3, 0.75], [0.5, 0.705], [0.625, 0.64], [0.575, 0.38], [0.51, 0.165], [0.48, 0.13], [0.3, 0.103], [0, 0.093]], GLASS, 0);
  pane([[0, -0.94], [0.3, -0.945], [0.46, -0.96], [0.52, -1.0], [0.59, -1.28], [0.63, -1.5], [0.6, -1.56], [0.3, -1.6], [0, -1.61]], RUBBER, 0.008);
  pane([[0, -0.972], [0.3, -0.977], [0.44, -0.99], [0.49, -1.02], [0.56, -1.3], [0.595, -1.485], [0.57, -1.53], [0.3, -1.568], [0, -1.578]], GLASS, 0);
  // The bonnet and the two lids over the lamps; the boot lid.
  for (const way of [(p: P[]) => p, over]) {
    pen.line(way([[0.685, 0.7], [0.67, 0.86], [0.672, 1.2], [0.66, 1.5], [0.625, 1.75], [0.585, 1.88]]), 0.01);
    pen.shape(way([[0.375, 1.6], [0.4, 1.575], [0.625, 1.56], [0.65, 1.585], [0.6, 1.88], [0.565, 1.92], [0.41, 1.95], [0.375, 1.92]]), null, 0.009, false);
    pen.line(way([[0.66, -1.56], [0.655, -1.8], [0.64, -2.2]]), 0.009);
  }
}
function drawFront(pen: Pen): void {
  pen.shape([[0.39, 0.405], [0.375, 0.34], [0.33, 0.28], [0.26, 0.262], [0, 0.255], [-0.26, 0.262], [-0.33, 0.28], [-0.375, 0.34], [-0.39, 0.405], [0, 0.405]], DARK, 0.011, false);
  pen.round(0, 0.412, 0.35, 0.18, 0.015, PLATE, 0.009);
  pen.line([[-0.82, 0.255], [-0.5, 0.218], [0, 0.208], [0.5, 0.218], [0.82, 0.255]], 0.009);
  pen.line([[-0.66, 0.648], [0, 0.655], [0.66, 0.648]], 0.01);
  for (const way of [(p: P[]) => p, over]) {
    pen.shape(way([[0.47, 0.388], [0.7, 0.392], [0.69, 0.33], [0.64, 0.288], [0.47, 0.272]]), DARK, 0.01, false);
    const [u] = way([[0.52, 0]])[0];
    pen.disc(u, 0.33, 0.044, '#f3f1e6', 0.009);
    pen.disc(u, 0.33, 0.024, '#c9ccd0', 0.004);
  }
}
function drawBack(pen: Pen): void {
  for (const way of [(p: P[]) => p, over]) {
    pen.shape(way([[0.9, 0.668], [0.47, 0.668], [0.4, 0.69], [0.365, 0.766], [0.4, 0.842], [0.47, 0.864], [0.72, 0.864], [0.9, 0.85]]), '#5f1215', 0.01, false);
    for (const at of [0.458, 0.673]) {
      const [u] = way([[at, 0]])[0];
      pen.disc(u, 0.766, 0.07, '#b51f1f', 0.009);
      pen.disc(u, 0.766, 0.034, '#e8483c', 0.004);
    }
    const [u] = way([[0.566, 0]])[0];
    pen.round(u, 0.766, 0.042, 0.085, 0.01, '#d9b9a8', 0.006);
  }
  pen.line([[-0.365, 0.762], [0.365, 0.762]], 0.01);
  pen.line([[-0.86, 0.637], [0.86, 0.637]], 0.01);
  pen.line([[-0.82, 0.43], [0.82, 0.43]], 0.005);
  pen.round(0, 0.418, 0.43, 0.215, 0.03, DARK, 0.007);
  pen.round(0, 0.41, 0.35, 0.18, 0.012, PLATE, 0.008);
  pen.line([[-0.9, 0.262], [0.9, 0.262]], 0.008);
  // (The exhaust is on the car's right.)
  pen.round(-0.51, 0.255, 0.22, 0.12, 0.05, DARK, 0.008);
  for (const u of [-0.462, -0.558]) pen.disc(u, 0.25, 0.036, '#8f9499', 0.006), pen.disc(u, 0.25, 0.023, '#0c0c0e', 0);
}

let sheet: THREE.CanvasTexture | null = null;
/** The sheet: what is not paint, over nothing. Made once. */
export function lineworkSheet(): THREE.CanvasTexture {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d')!;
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
  on(LONG, LEFT, [0, 0, METRES, 1.17], () => drawSide(pen, false));
  on(LONG, RIGHT, [0, 1.18, METRES, 1.17], () => drawSide(pen, true));
  on(LONG, TOP, [0, 2.36, METRES, 1.5], () => (g.transform(0, 1, 1, 0, 0, 0), drawTop(pen)));
  on(FRONT, ENDS, [0, 3.87, 2.2, 0.93], () => drawFront(pen));
  on(BACK, ENDS, [2.4, 3.87, 2.2, 0.93], () => drawBack(pen));
  sheet = new THREE.CanvasTexture(canvas);
  sheet.flipY = false;
  sheet.premultiplyAlpha = true;
  sheet.anisotropy = 8;
  return sheet;
}

/** `linework(at, facing)`: the colour of what is drawn at a place on the body, already multiplied by how much of it there is, and how much. */
export const LINEWORK_GLSL = /* glsl */ `
uniform sampler2D uLines;
vec4 linework(vec3 p, vec3 n) {
  vec4 side = texture2D(uLines, vec2(p.z + ${LONG.toFixed(2)}, p.y + (p.x > 0.0 ? ${LEFT.toFixed(2)} : ${RIGHT.toFixed(2)})) / ${METRES.toFixed(1)});
  vec4 above = texture2D(uLines, vec2(p.z + ${LONG.toFixed(2)}, p.x + ${TOP.toFixed(2)}) / ${METRES.toFixed(1)});
  vec4 ends = texture2D(uLines, vec2(p.x + (p.z > 0.0 ? ${FRONT.toFixed(2)} : ${BACK.toFixed(2)}), p.y + ${ENDS.toFixed(2)}) / ${METRES.toFixed(1)});
  side *= smoothstep(0.44, 0.5, abs(n.x)) * step(p.y, 1.34) * step(0.21, p.y);
  above *= smoothstep(0.36, 0.42, n.y) * step(abs(p.x), 0.74) * step(0.6, p.y);
  ends *= smoothstep(0.42, 0.48, p.z > 0.0 ? n.z : -n.z) * step(1.6, abs(p.z)) * step(p.y, 0.92) * step(0.01, p.y);
  vec4 all = side;
  all = above + all * (1.0 - above.a);
  return ends + all * (1.0 - ends.a);
}`;
