import { LOOKS, standIn as personStandIn } from './peopleStandIns';

/**
 * Stand-ins for the animals and the traffic, drawn in code until the owner has drawn them (docs/animals.md has the
 * prompts).
 *
 * They are not the game's animals. They are here so that the valley can be seen lived in, and so that whoever draws
 * the real ones can see what each sheet has to hold: a kind of animal in four poses, from the front, from behind and
 * from the side looking right. They are made as the people's stand-ins are made (peopleStandIns.ts): flat shapes in
 * the town's own colours with an ink line, one shade on the side away from the sun, nothing written.
 *
 * Everything is drawn in metres, up the page, standing on (0, 0). There are two makers, each given a look: a bird
 * (the fowl, the sparrow, the crow, the heron) and a beast on four legs (the dog, the cat, the horse, the ox). The
 * pack horse and the ox cart are a beast with what it carries or draws, and one of the people's own stand-ins beside it.
 */

type G = CanvasRenderingContext2D;
type V = [number, number];

const INK = '#1b1517';
const STRAW = '#dcc98f';
const PALE = '#e9dcbe';
const WOOD = '#92795e';
const DARK_WOOD = '#6d5340';
const HAIR = '#2a2321';
const INDIGO = '#4b5a82';
const MADDER = '#a8504a';
const OCHRE = '#d2a550';
const ROPE = '#7d6c4c';

/** The ink line's width for whatever is being drawn now: a sparrow's is finer than an ox's. */
let LINE = 0.02;

/** The same colour on the side away from the sun. */
function shadeOf(colour: string): string {
  const n = parseInt(colour.slice(1), 16);
  const part = (shift: number, by: number) => Math.round(((n >> shift) & 255) * by);
  return `rgb(${part(16, 0.74)},${part(8, 0.69)},${part(0, 0.8)})`;
}

const rot = (p: V, a: number): V => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
const way = (a: number, far = 1): V => [Math.cos(a) * far, Math.sin(a) * far];

/** A closed outline with corners. */
function sharp(points: V[]): Path2D {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

/** A closed outline with no corners: it runs through the middle of each side and bends toward each point. */
function soft(points: V[]): Path2D {
  const path = new Path2D();
  const n = points.length;
  const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[n - 1], points[0]);
  path.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const next = mid(points[i], points[(i + 1) % n]);
    path.quadraticCurveTo(points[i][0], points[i][1], next[0], next[1]);
  }
  path.closePath();
  return path;
}

function egg(at: V, rx: number, ry: number, turn = 0): Path2D {
  const path = new Path2D();
  path.ellipse(at[0], at[1], Math.max(1e-4, rx), Math.max(1e-4, ry), turn, 0, Math.PI * 2);
  return path;
}

/** Fill an outline, shade what of it lies under a line that rises a little to the right, and ink it. */
function paint(g: G, path: Path2D, colour: string, shadeUnder?: number, ink = true): void {
  g.fillStyle = colour;
  g.fill(path);
  if (shadeUnder !== undefined) {
    g.save();
    g.clip(path);
    g.fillStyle = shadeOf(colour);
    g.fill(sharp([[-9, shadeUnder - 2.7], [9, shadeUnder + 2.7], [9, -9], [-9, -9]]));
    g.restore();
  }
  if (ink) {
    g.lineWidth = LINE;
    g.strokeStyle = INK;
    g.lineJoin = 'round';
    g.stroke(path);
  }
}

/** A leg, a neck, a shaft: a thick line with ink along both sides. */
function limb(g: G, points: V[], wide: number, colour: string): void {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  g.strokeStyle = INK;
  g.lineWidth = wide + LINE * 1.7;
  g.stroke(path);
  g.strokeStyle = colour;
  g.lineWidth = wide;
  g.stroke(path);
}

function stroke(g: G, points: V[], wide = LINE * 0.8, colour = INK): void {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = colour;
  g.lineWidth = wide;
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  g.stroke(path);
}

function dot(g: G, at: V, r: number, colour = INK): void {
  g.fillStyle = colour;
  g.fill(egg(at, r, r));
}

// ---------------------------------------------------------------------------------------------------- birds

export interface BirdLook {
  line: number;
  /** Its body's length and depth, and how high the middle of its body is when it stands. */
  long: number;
  deep: number;
  high: number;
  /** How far the body is tipped up when it stands, and the neck's length and its angle above level then. */
  upright: number;
  neck: number;
  neckUp: number;
  head: number;
  beak: number;
  tail: number;
  /** How far above level the tail is carried: a fowl's stands up. */
  tailUp: number;
  /** One wing's length, spread. */
  wing: number;
  body: string;
  wings: string;
  tailColour: string;
  neckColour?: string;
  headColour?: string;
  legs: string;
  beakColour: string;
  comb?: string;
  /** A long plume from the back of the head (a heron), a cap of another colour and a pale cheek with a dark spot (a sparrow). */
  crest?: string;
  cap?: string;
  cheek?: string;
  /** Its neck bends like an S when it stands and is drawn back in the air, and its legs trail behind it there. */
  wader?: boolean;
}

/** What a bird can be drawn doing. `rise` is the moment of leaving the ground: wings up, legs hanging. */
export type BirdPose = 'stand' | 'peck' | 'run' | 'rise' | 'up' | 'down' | 'caw';

/** A wing spread, from where it joins the body to its tip, with a hand of feathers along its trailing edge. */
function spread(g: G, root: V, tip: V, chord: number, colour: string, shaded: boolean): void {
  const along: V = [tip[0] - root[0], tip[1] - root[1]];
  const far = Math.hypot(along[0], along[1]) || 1;
  // (Across the wing, toward its trailing edge: behind it, or under it.)
  const across: V = [(along[1] / far) * chord, (-along[0] / far) * chord];
  const lead: V = [-across[0] * 0.35, -across[1] * 0.35];
  const at = (t: number, c: number): V => [root[0] + along[0] * t + across[0] * c + lead[0], root[1] + along[1] * t + across[1] * c + lead[1]];
  const path = soft([at(-0.05, 0.1), at(0.45, -0.25), at(1.0, 0.05), at(0.98, 0.5), at(0.72, 0.75), at(0.42, 1.1), at(0.1, 1.2), at(-0.08, 0.7)]);
  paint(g, path, shaded ? shadeOf(colour) : colour, shaded ? undefined : Math.min(root[1], tip[1]) + Math.abs(tip[1] - root[1]) * 0.35);
  if (!shaded) for (const t of [0.5, 0.72]) stroke(g, [at(t, 0.45), at(t - 0.02, 0.98 - (t - 0.5) * 1.0)], LINE * 0.7);
}

function birdSide(g: G, b: BirdLook, pose: BirdPose): void {
  const flying = pose === 'up' || pose === 'down';
  const tilt = pose === 'peck' ? -0.55 : pose === 'run' ? -0.08 : flying ? 0.1 : pose === 'rise' ? 0.42 : b.upright;
  const legLong = b.high - b.deep / 2;
  const cy = pose === 'peck' ? b.high * 0.92 : flying ? Math.max(b.deep * 0.5 + legLong * 0.3, b.wing * 0.62) : pose === 'rise' ? b.high * 1.12 : b.high;
  const C: V = [0, cy];
  const at = (f: number, u: number): V => add(C, rot([f * b.long, u * b.deep], tilt));
  const hip = at(-0.06, -0.36);
  const shoulder = at(0.14, 0.3);
  const lifted = flying || pose === 'rise';
  const wingTip = (far: boolean): V => {
    const off = far ? b.long * 0.14 : 0;
    if (pose === 'down') return [C[0] - b.long * 0.12 + off, cy - b.wing * 0.6];
    if (pose === 'rise') return [C[0] - b.long * 0.45 + off, cy + b.wing * 0.82];
    return [C[0] - b.long * 0.2 + off, cy + b.wing * 0.92];
  };
  // The far wing and the far leg, behind everything.
  if (lifted) spread(g, add(shoulder, [b.long * 0.1, 0]), wingTip(true), b.wing * 0.42, b.wings, true);
  const legWide = Math.max(LINE * 1.3, b.head * 0.22);
  const toe = b.head * 1.25;
  const leg = (far: boolean): void => {
    const from: V = [hip[0] + (far ? b.long * 0.07 : 0), hip[1]];
    const colour = far ? shadeOf(b.legs) : b.legs;
    if (flying) {
      // In the air a wader's legs trail out behind it; a small bird's are drawn up under it.
      if (b.wader) limb(g, [from, add(from, [-legLong * 0.95, far ? 0.0 : -0.03]), add(from, [-legLong * 1.25, far ? -0.04 : -0.08])], legWide, colour);
      else limb(g, [from, add(from, [-legLong * 0.35, -legLong * 0.3])], legWide, colour);
      return;
    }
    let foot: V = [from[0] + (far ? -0.25 : 0.3) * legLong * 0.4, 0];
    if (pose === 'run') foot = far ? [from[0] - legLong * 1.0, legLong * 0.32] : [from[0] + legLong * 0.85, legLong * 0.12];
    if (pose === 'rise') foot = [from[0] + (far ? 0.12 : -0.05) * legLong, Math.max(0.01, from[1] - legLong * 0.92)];
    const ankle: V = [(from[0] + foot[0]) / 2 - legLong * 0.16, (from[1] + foot[1]) / 2];
    limb(g, [from, ankle, foot], legWide, colour);
    limb(g, [foot, add(foot, pose === 'rise' ? [toe * 0.6, -toe * 0.5] : [toe, 0])], legWide, colour);
  };
  leg(true);
  // The tail, the body, the folded wing.
  const tailWay = Math.PI - b.tailUp + tilt;
  const root = at(-0.44, 0.08);
  const end = add(root, way(tailWay, b.tail));
  const fan = way(tailWay + Math.PI / 2, b.tail * 0.34);
  paint(g, soft([at(-0.36, 0.36), add(end, fan), add(end, [fan[0] * 0.2, fan[1] * 0.2]), add(end, [-fan[0], -fan[1]]), at(-0.4, -0.22)]), b.tailColour, end[1] - b.tail * 0.2);
  paint(g, egg(C, b.long / 2, b.deep / 2, tilt), b.body, cy - b.deep * 0.12);
  leg(false);
  // The neck and the head.
  const neckFrom = at(0.34, 0.2);
  let H: V;
  if (pose === 'peck') H = [neckFrom[0] + Math.max(b.neck * 0.75, b.long * 0.22), b.head * 1.05];
  else {
    const up = pose === 'run' ? 0.5 : flying ? 0.16 : pose === 'rise' ? 0.85 : pose === 'caw' ? b.neckUp * 0.8 : b.neckUp;
    const far = flying && b.wader ? b.neck * 0.38 : b.neck;
    H = add(neckFrom, way(up, far));
  }
  const neckWide = b.wader ? b.head * 1.15 : b.head * 1.7;
  const neckColour = b.neckColour ?? b.body;
  if (b.wader && !flying && pose !== 'peck') limb(g, [neckFrom, add(neckFrom, [b.neck * 0.2, b.neck * 0.3]), add(neckFrom, [-b.neck * 0.02, b.neck * 0.62]), H], neckWide, neckColour);
  else limb(g, [neckFrom, H], neckWide, neckColour);
  if (!lifted) {
    paint(g, egg(at(-0.1, 0.06), b.long * 0.31, b.deep * 0.29, tilt - 0.18), b.wings, cy - b.deep * 0.02);
    stroke(g, [at(-0.34, -0.02), at(-0.12, -0.12)], LINE * 0.7);
  }
  const beakWay = pose === 'peck' ? -1.15 : pose === 'caw' ? 0.38 : pose === 'rise' ? 0.2 : flying ? -0.05 : -0.16;
  const open = pose === 'caw' || (pose === 'rise' && !b.wader);
  const base = add(H, way(beakWay, b.head * 0.8));
  const across = way(beakWay + Math.PI / 2, b.head * 0.36);
  if (open) {
    for (const s of [-1, 1]) paint(g, sharp([add(base, [across[0] * s, across[1] * s]), add(base, way(beakWay + s * 0.3, b.beak)), base]), b.beakColour);
  } else paint(g, sharp([add(base, across), add(base, way(beakWay, b.beak)), add(base, [-across[0], -across[1]])]), b.beakColour);
  if (b.comb) {
    const c = (x: number, y: number): V => add(H, [x * b.head, y * b.head]);
    paint(g, soft([c(-0.7, 0.6), c(-0.5, 1.7), c(0.0, 1.1), c(0.35, 1.8), c(0.7, 1.0), c(1.0, 1.25), c(0.9, 0.3)]), b.comb);
    paint(g, egg(c(0.75, -0.95), b.head * 0.3, b.head * 0.5), b.comb);
  }
  paint(g, egg(H, b.head * 1.08, b.head), b.headColour ?? neckColour, H[1] - b.head * 0.25);
  if (b.cap) {
    g.save();
    g.clip(egg(H, b.head * 1.08, b.head));
    g.fillStyle = b.cap;
    g.fill(sharp([[H[0] - 9, H[1] + b.head * 0.25], [H[0] + 9, H[1] + b.head * 0.45], [H[0] + 9, 9], [H[0] - 9, 9]]));
    g.restore();
    g.lineWidth = LINE;
    g.strokeStyle = INK;
    g.stroke(egg(H, b.head * 1.08, b.head));
  }
  if (b.cheek) {
    paint(g, egg(add(H, [b.head * 0.05, -b.head * 0.2]), b.head * 0.5, b.head * 0.4), b.cheek, undefined, false);
    dot(g, add(H, [b.head * 0.0, -b.head * 0.25]), b.head * 0.2);
  }
  if (b.crest) limb(g, [add(H, [-b.head * 0.5, b.head * 0.5]), add(H, [-b.head * 1.6, b.head * 0.3]), add(H, [-b.head * 2.8, -b.head * 0.5])], LINE * 1.6, b.crest);
  dot(g, add(H, rot([b.head * 0.38, b.head * 0.22], beakWay * 0.4)), Math.max(LINE * 0.6, b.head * 0.17));
  // The near wing, spread, over the body.
  if (lifted) spread(g, shoulder, wingTip(false), b.wing * 0.42, b.wings, false);
}

function birdEndOn(g: G, b: BirdLook, pose: BirdPose, back: boolean): void {
  const flying = pose === 'up' || pose === 'down';
  const lifted = flying || pose === 'rise';
  const legLong = b.high - b.deep / 2;
  const wide = b.deep * 0.98;
  const cy = pose === 'peck' ? b.high * 0.92 : flying ? Math.max(b.deep * 0.5 + legLong * 0.3, b.wing * 0.42) : pose === 'rise' ? b.high * 1.12 : b.high;
  const legWide = Math.max(LINE * 1.3, b.head * 0.22);
  const stands = b.tailUp > 0.6;
  // A tail that stands up is seen over the back, from either end.
  const fan = (): void => {
    const top = cy + b.deep * 0.3 + b.tail * (pose === 'peck' ? 1.0 : 0.8);
    paint(g, soft([[-wide * 0.3, cy], [-wide * 0.42, top - b.tail * 0.15], [-wide * 0.12, top], [wide * 0.12, top], [wide * 0.42, top - b.tail * 0.15], [wide * 0.3, cy]]), b.tailColour, top - b.tail * 0.5);
  };
  if (stands && !back) fan();
  if (lifted) {
    for (const s of [-1, 1]) {
      const tip: V = pose === 'down' ? [s * b.wing * 0.95, cy - b.wing * 0.38] : pose === 'rise' ? [s * b.wing * 0.72, cy + b.wing * 0.74] : [s * b.wing * 0.88, cy + b.wing * 0.55];
      const root: V = [s * wide * 0.2, cy + b.deep * 0.22];
      const mid: V = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2];
      const sag = b.wing * 0.2;
      paint(g, soft([root, [mid[0], mid[1] + sag * 0.9], tip, [mid[0] + s * b.wing * 0.08, mid[1] - sag], [s * wide * 0.25, cy - b.deep * 0.25]]), b.wings, mid[1] - sag * 0.2);
      for (const t of [0.45, 0.7]) stroke(g, [[root[0] + (tip[0] - root[0]) * t, root[1] + (tip[1] - root[1]) * t + sag * 0.2], [root[0] + (tip[0] - root[0]) * t + s * 0.02, root[1] + (tip[1] - root[1]) * t - sag * 0.55]], LINE * 0.7);
    }
  }
  // The legs.
  if (!flying) {
    [-1, 1].forEach((s, i) => {
      const from: V = [s * wide * 0.2, cy - b.deep * 0.42];
      let foot: V = [s * wide * 0.24, 0];
      if (pose === 'run' && i === 0) foot = [s * wide * 0.3, legLong * 0.42];
      if (pose === 'rise') foot = [s * wide * 0.16, Math.max(0.01, from[1] - legLong * 0.9)];
      limb(g, [from, foot], legWide, b.legs);
      if (pose !== 'rise' && !(pose === 'run' && i === 0)) for (const t of [-1, 0, 1]) limb(g, [foot, [foot[0] + t * b.head * 0.7, foot[1] - (back ? -1 : 1) * 0 + (t === 0 ? 0 : 0.0)]], legWide, b.legs);
    });
  } else if (b.wader && back) {
    for (const s of [-1, 1]) limb(g, [[s * wide * 0.12, cy - b.deep * 0.2], [s * wide * 0.1, cy - b.deep * 0.75]], legWide, b.legs);
  }
  paint(g, egg([0, cy], wide / 2, b.deep * 0.54), b.body, cy - b.deep * 0.1);
  if (!lifted) for (const s of [-1, 1]) paint(g, egg([s * wide * 0.37, cy - b.deep * 0.03], wide * 0.17, b.deep * 0.38, s * 0.12), b.wings, cy - b.deep * 0.05);
  if (back) {
    if (stands) fan();
    else paint(g, soft([[-wide * 0.2, cy + b.deep * 0.12], [0, cy + b.deep * 0.2], [wide * 0.2, cy + b.deep * 0.12], [wide * 0.16, cy - b.deep * 0.5 - b.tail * 0.25], [-wide * 0.16, cy - b.deep * 0.5 - b.tail * 0.25]]), b.tailColour, cy - b.deep * 0.3);
  }
  // The head: before the breast when it pecks, and then from behind it is not seen at all.
  if (pose === 'peck' && back) return;
  const neckColour = b.neckColour ?? b.body;
  let H: V;
  if (pose === 'peck') H = [wide * 0.12, b.head * 1.05];
  else if (flying) H = [0, cy + b.deep * 0.2 + b.neck * (b.wader ? 0.12 : 0.22)];
  else H = [pose === 'run' ? wide * 0.06 : 0, cy + b.deep * 0.32 + b.neck * (pose === 'run' ? 0.5 : pose === 'rise' ? 0.75 : Math.sin(b.neckUp) * 0.95)];
  if (pose !== 'peck') limb(g, [[0, cy + b.deep * 0.25], H], b.wader ? b.head * 1.15 : b.head * 1.7, neckColour);
  if (b.comb) paint(g, soft([[H[0] - b.head * 0.35, H[1] + b.head * 0.5], [H[0] - b.head * 0.3, H[1] + b.head * 1.7], [H[0], H[1] + b.head * 1.2], [H[0] + b.head * 0.3, H[1] + b.head * 1.7], [H[0] + b.head * 0.35, H[1] + b.head * 0.5]]), b.comb);
  paint(g, egg(H, b.head, b.head), b.headColour ?? neckColour, H[1] - b.head * 0.25);
  if (b.cap) {
    g.save();
    g.clip(egg(H, b.head, b.head));
    g.fillStyle = b.cap;
    g.fillRect(H[0] - 1, H[1] + b.head * (back ? -0.2 : 0.3), 2, 2);
    g.restore();
    g.lineWidth = LINE;
    g.strokeStyle = INK;
    g.stroke(egg(H, b.head, b.head));
  }
  if (b.crest && back) limb(g, [[H[0], H[1] + b.head * 0.3], [H[0] + b.head * 0.2, H[1] - b.head * 1.6]], LINE * 1.6, b.crest);
  if (back) return;
  if (b.cheek) for (const s of [-1, 1]) dot(g, [H[0] + s * b.head * 0.62, H[1] - b.head * 0.2], b.head * 0.2);
  const open = pose === 'caw' || (pose === 'rise' && !b.wader);
  const drop = pose === 'peck' ? 0.75 : 0.55;
  paint(g, sharp([[H[0] - b.head * 0.36, H[1] - b.head * 0.05], [H[0], H[1] + b.head * 0.25], [H[0] + b.head * 0.36, H[1] - b.head * 0.05], [H[0], H[1] - b.head * 0.05 - Math.min(b.beak, b.head * 2.2) * drop]]), b.beakColour);
  if (open) stroke(g, [[H[0] - b.head * 0.3, H[1] - b.head * 0.2], [H[0], H[1] - b.head * 0.42], [H[0] + b.head * 0.3, H[1] - b.head * 0.2]], LINE * 0.8);
  if (b.comb) for (const s of [-1, 1]) paint(g, egg([H[0] + s * b.head * 0.28, H[1] - b.head * 0.95], b.head * 0.22, b.head * 0.42), b.comb);
  for (const s of [-1, 1]) dot(g, [H[0] + s * b.head * 0.5, H[1] + b.head * 0.2], Math.max(LINE * 0.6, b.head * 0.16));
}

/** Draw a bird: `view` is 0 from the front, 1 from behind, 2 from the side looking right. */
export function bird(g: G, b: BirdLook, pose: BirdPose, view: number): void {
  LINE = b.line;
  if (view === 2) birdSide(g, b, pose);
  else birdEndOn(g, b, pose, view === 1);
}

// ---------------------------------------------------------------------------------------------------- beasts

export interface BeastLook {
  line: number;
  /** Its body from breast to rump, its depth, how high its belly is when it stands, and its width seen end on. */
  long: number;
  deep: number;
  leg: number;
  wide: number;
  legWide: number;
  neck: number;
  /** The neck's angle above level when it stands, and its thickness at the body. */
  neckUp: number;
  neckWide: number;
  /** The head's length from poll to nose, its depth at the poll, and how far the nose points below level. */
  head: number;
  headDeep: number;
  nose: number;
  coat: string;
  /** Its muzzle, breast and belly, where they are paler than its coat. */
  under?: string;
  /** Its mane and tail, or its points. */
  dark: string;
  hoof: string;
  ears: 'prick' | 'leaf' | 'side';
  tail: 'curl' | 'hair' | 'tuft' | 'bob';
  horns?: string;
  mane?: boolean;
  /** Patches of two other colours on a pale coat: a cat of three colours. */
  patches?: [string, string];
}

/** What a beast can be drawn doing. A walk is `walk` and `step`; a run is `run` (gathered) and `stride` (stretched). */
export type BeastPose = 'stand' | 'walk' | 'step' | 'look' | 'sit' | 'run' | 'stride' | 'bark' | 'wash' | 'crouch' | 'toss' | 'nod';

/** What the maker says back, for whoever hangs a load or a rope on the beast: places on the page. */
interface Drawn {
  /** The top of the back at its middle, the withers, the nose, and the top of the head. */
  back: V;
  withers: V;
  nose: V;
  poll: V;
}

function beastSide(g: G, b: BeastLook, pose: BeastPose, over?: (where: Drawn) => void): Drawn {
  const sitting = pose === 'sit' || pose === 'wash';
  const xs = b.long / 2 - b.deep * 0.22;
  const xh = -b.long / 2 + b.deep * 0.25;
  // How the body is tipped about its hips, and how far the hips are let down.
  const pitch = sitting ? 0.74 : pose === 'bark' ? 0.1 : pose === 'run' ? -0.06 : pose === 'stride' ? 0.05 : pose === 'toss' ? 0.03 : 0;
  const drop = sitting ? -b.leg * 0.86 : pose === 'crouch' ? -b.leg * 0.5 : pose === 'stride' ? b.leg * 0.12 : pose === 'run' ? -b.leg * 0.06 : 0;
  const pivot: V = [xh, b.leg + b.deep * 0.4];
  const T = (x: number, u: number): V => add(add(pivot, rot([x - pivot[0], b.leg + u * b.deep - pivot[1]], pitch)), [0, drop]);
  const shoulder = T(xs, 0.3);
  const hip = T(xh, 0.38);
  // Where each foot is from under its own joint: forward, and up off the ground. Near fore, near hind, far fore, far hind.
  const L = b.leg;
  let feet: [V, V, V, V] = [[0.02, 0], [-0.02, 0], [0.1 * L, 0], [0.08 * L, 0]];
  if (pose === 'walk') feet = [[0.36 * L, 0], [-0.3 * L, 0.05 * L], [-0.3 * L, 0.07 * L], [0.3 * L, 0]];
  if (pose === 'step') feet = [[-0.3 * L, 0.07 * L], [0.3 * L, 0], [0.36 * L, 0], [-0.3 * L, 0.05 * L]];
  if (pose === 'run') feet = [[-0.5 * L, 0.3 * L], [0.85 * L, 0.08 * L], [-0.25 * L, 0.2 * L], [0.6 * L, 0.02 * L]];
  if (pose === 'stride') feet = [[1.0 * L, 0.5 * L], [-1.05 * L, 0.42 * L], [0.75 * L, 0.42 * L], [-0.8 * L, 0.5 * L]];
  if (pose === 'bark') feet = [[0.3 * L, 0], [-0.12 * L, 0], [0.42 * L, 0], [0.0, 0]];
  if (pose === 'crouch') feet = [[0.3 * L, 0], [0.25 * L, 0], [0.4 * L, 0], [0.35 * L, 0]];
  if (pose === 'toss') feet = [[0.1 * L, 0.12 * L], [-0.02, 0], [0.1 * L, 0], [0.08 * L, 0]];
  const foreLeg = (far: boolean): void => {
    const from: V = [shoulder[0] + (far ? b.deep * 0.08 : 0), shoulder[1]];
    const f = feet[far ? 2 : 0];
    let foot: V = sitting ? [from[0] + (far ? 0.1 : 0.02) * L, 0] : [from[0] + f[0] - (far ? b.deep * 0.08 : 0), f[1]];
    // (A cat that washes holds one paw up to its face.)
    if (pose === 'wash' && !far) foot = [from[0] + b.neck * 0.9 + b.head * 0.3, from[1] + b.neck * 0.35];
    const knee: V = [(from[0] + foot[0]) / 2 + L * 0.06 + f[1] * 0.4, (from[1] + foot[1]) / 2];
    const colour = far ? shadeOf(b.coat) : b.coat;
    limb(g, [from, knee, foot], b.legWide, colour);
    if (!(pose === 'wash' && !far)) limb(g, [[foot[0], foot[1] + b.legWide * 0.35], foot], b.legWide * 1.08, far ? shadeOf(b.hoof) : b.hoof);
  };
  const hindLeg = (far: boolean): void => {
    const from: V = [hip[0] + (far ? b.deep * 0.08 : 0), hip[1]];
    const f = feet[far ? 3 : 1];
    const colour = far ? shadeOf(b.coat) : b.coat;
    if (sitting) {
      // Folded under it: the foot lies forward along the ground.
      const foot: V = [from[0] + L * (far ? 0.95 : 0.8), b.legWide * 0.4];
      limb(g, [[from[0] + L * 0.1, from[1] - b.deep * 0.1], [from[0] + L * 0.3, b.legWide * 0.5], foot], b.legWide, colour);
      return;
    }
    const foot: V = [from[0] + f[0] - (far ? b.deep * 0.08 : 0), f[1]];
    const hock: V = [(from[0] + foot[0]) / 2 - L * 0.16 - f[1] * 0.2, (from[1] + foot[1]) / 2 - L * 0.06];
    limb(g, [from, hock, foot], b.legWide * 1.05, colour);
    limb(g, [[foot[0], foot[1] + b.legWide * 0.35], foot], b.legWide * 1.12, far ? shadeOf(b.hoof) : b.hoof);
  };
  foreLeg(true);
  hindLeg(true);
  // The tail.
  const dock = T(-b.long / 2 + b.deep * 0.04, 0.82);
  const swing = pose === 'walk' ? 0.06 : pose === 'step' ? -0.05 : pose === 'stride' ? -0.3 : 0;
  if (b.tail === 'hair') {
    const long = (b.leg + b.deep) * 0.62;
    paint(g, soft([add(dock, [0.02, 0.03]), add(dock, [-long * 0.34 + swing, -long * 0.12]), add(dock, [-long * 0.3 + swing * 2, -long * 0.75]), add(dock, [-long * 0.12 + swing * 2.4, -long]), add(dock, [long * 0.04 + swing, -long * 0.55]), add(dock, [0.05, -long * 0.12])]), b.dark, dock[1] - long * 0.5);
  } else if (b.tail === 'tuft') {
    const end = add(dock, [-b.deep * 0.16 + swing, -(b.leg + b.deep) * 0.52]);
    limb(g, [dock, add(dock, [-b.deep * 0.18, -b.deep * 0.3]), end], b.legWide * 0.3, b.coat);
    paint(g, egg(add(end, [0, -b.deep * 0.1]), b.deep * 0.07, b.deep * 0.16), b.dark);
  } else if (b.tail === 'bob') paint(g, egg(add(dock, [-b.deep * 0.08, b.deep * 0.04]), b.deep * 0.2, b.deep * 0.17), b.patches?.[1] ?? b.coat);
  // The body.
  const tuck = b.tail === 'curl' || b.tail === 'bob' ? 0.2 : 0.06;
  const body = soft([T(b.long / 2 + b.deep * 0.04, 0.55), T(b.long / 2 - b.deep * 0.25, 1.06), T(0, 0.93), T(-b.long / 2 + b.deep * 0.3, 1.04), T(-b.long / 2 - b.deep * 0.06, 0.62), T(-b.long / 2 + b.deep * 0.12, 0.08), T(-b.long * 0.18, tuck), T(b.long * 0.22, -0.04), T(b.long / 2 - b.deep * 0.05, 0.08)]);
  const mid = T(0, 0.5);
  paint(g, body, b.coat, mid[1] - b.deep * 0.2);
  if (b.under || b.patches) {
    g.save();
    g.clip(body);
    if (b.under) {
      g.fillStyle = b.under;
      g.fill(soft([T(b.long / 2 + b.deep * 0.3, 0.75), T(b.long * 0.25, 0.2), T(-b.long * 0.3, 0.2), T(-b.long * 0.4, -0.3), T(b.long / 2 + b.deep * 0.3, -0.3)]));
    }
    if (b.patches) {
      g.fillStyle = b.patches[0];
      g.fill(egg(T(b.long * 0.18, 0.9), b.long * 0.2, b.deep * 0.32));
      g.fillStyle = b.patches[1];
      g.fill(egg(T(-b.long * 0.3, 0.8), b.long * 0.2, b.deep * 0.36));
    }
    g.restore();
    g.lineWidth = LINE;
    g.strokeStyle = INK;
    g.stroke(body);
  }
  if (sitting) paint(g, egg([hip[0] + b.deep * 0.2, b.deep * 0.42], b.deep * 0.5, b.deep * 0.42, 0.3), b.patches?.[1] ?? b.coat, b.deep * 0.3);
  if (b.tail === 'curl') {
    // Curled up over the back, the pale underside of it showing in the ring.
    const at = add(dock, [b.deep * 0.2, b.deep * 0.22]);
    paint(g, egg(at, b.deep * 0.3, b.deep * 0.3), b.coat, at[1] - b.deep * 0.05);
    paint(g, egg(add(at, [b.deep * 0.04, -b.deep * 0.02]), b.deep * 0.13, b.deep * 0.13), b.under ?? b.coat);
  }
  hindLeg(false);
  foreLeg(false);
  // The neck and the head.
  const neckFrom = T(b.long / 2 - b.deep * 0.12, 0.74);
  const up = pose === 'bark' ? b.neckUp + 0.3 : pose === 'toss' ? b.neckUp + 0.38 : pose === 'nod' ? b.neckUp - 0.75 : pose === 'look' ? b.neckUp + 0.14 : pose === 'run' || pose === 'stride' ? b.neckUp * 0.55 : pose === 'wash' ? b.neckUp - 0.25 : pose === 'crouch' ? b.neckUp * 0.4 : sitting ? b.neckUp + 0.15 : b.neckUp;
  const poll = add(neckFrom, way(up, b.neck));
  const across = way(up + Math.PI / 2, 1);
  const thick = b.neckWide;
  const neck = soft([add(neckFrom, [across[0] * thick * 0.75 - b.deep * 0.1, across[1] * thick * 0.75]), add(poll, [across[0] * thick * 0.42, across[1] * thick * 0.42]), add(poll, [-across[0] * thick * 0.42, -across[1] * thick * 0.42]), add(neckFrom, [-across[0] * thick * 0.8 + b.deep * 0.05, -across[1] * thick * 0.8 - b.deep * 0.1]), add(neckFrom, [-b.deep * 0.3, -b.deep * 0.2])]);
  paint(g, neck, b.coat, poll[1] - b.neck * 0.55, false);
  stroke(g, [add(neckFrom, [across[0] * thick * 0.55 - b.deep * 0.05, across[1] * thick * 0.55]), add(poll, [across[0] * thick * 0.4, across[1] * thick * 0.4])], LINE);
  stroke(g, [add(neckFrom, [-across[0] * thick * 0.62 + b.deep * 0.04, -across[1] * thick * 0.62 - b.deep * 0.05]), add(poll, [-across[0] * thick * 0.4, -across[1] * thick * 0.4])], LINE);
  if (b.mane) paint(g, soft([add(neckFrom, [across[0] * thick * 0.6 - b.deep * 0.16, across[1] * thick * 0.6 + b.deep * 0.02]), add(poll, [across[0] * thick * 0.62, across[1] * thick * 0.62 + b.deep * 0.03]), add(poll, [across[0] * thick * 0.2 + b.head * 0.12, across[1] * thick * 0.2]), add(neckFrom, [across[0] * thick * 0.3 - b.deep * 0.02, across[1] * thick * 0.3 - b.deep * 0.08])]), b.dark);
  const noseWay = pose === 'bark' ? 0.25 : pose === 'toss' ? -b.nose * 0.45 : pose === 'nod' ? -b.nose - 0.3 : pose === 'wash' ? -b.nose - 0.5 : -b.nose;
  const nose = add(poll, way(noseWay, b.head));
  const hx = way(noseWay + Math.PI / 2, 1);
  const hp = (t: number, c: number): V => [poll[0] + (nose[0] - poll[0]) * t + hx[0] * c * b.headDeep, poll[1] + (nose[1] - poll[1]) * t + hx[1] * c * b.headDeep];
  // The ear behind the head, the horns, the head, the ear before it.
  const ear = (far: boolean): void => {
    const at = hp(far ? 0.12 : 0.02, 0.4);
    const colour = far ? shadeOf(b.coat) : b.coat;
    if (b.ears === 'prick') paint(g, sharp([add(at, [-b.headDeep * 0.28, -b.headDeep * 0.05]), add(at, [-b.headDeep * 0.12 + (far ? 0.02 : 0), b.headDeep * 0.62]), add(at, [b.headDeep * 0.26, b.headDeep * 0.02])]), colour);
    else if (b.ears === 'leaf') paint(g, soft([add(at, [-b.headDeep * 0.12, 0]), add(at, [-b.headDeep * 0.22, b.headDeep * 0.5]), add(at, [-b.headDeep * 0.02, b.headDeep * 0.85]), add(at, [b.headDeep * 0.14, b.headDeep * 0.4]), add(at, [b.headDeep * 0.12, 0])]), colour);
    else paint(g, soft([add(at, [0, -b.headDeep * 0.1]), add(at, [-b.headDeep * 0.5, b.headDeep * 0.12]), add(at, [-b.headDeep * 0.85, -b.headDeep * 0.08]), add(at, [-b.headDeep * 0.45, -b.headDeep * 0.3])]), colour);
  };
  ear(true);
  if (b.horns) for (const far of [true, false]) limb(g, [hp(0.0, 0.42), add(hp(0.0, 0.42), [b.headDeep * (far ? 0.42 : 0.3), b.headDeep * 0.42]), add(hp(0.0, 0.42), [b.headDeep * (far ? 0.75 : 0.62), b.headDeep * 0.95])], b.headDeep * 0.17, far ? shadeOf(b.horns) : b.horns);
  const skull = soft([hp(-0.12, 0.5), hp(0.45, 0.46), hp(1.0, 0.3), hp(1.06, -0.05), hp(0.95, -0.34), hp(0.4, -0.52), hp(-0.1, -0.5), hp(-0.2, 0)]);
  paint(g, skull, b.coat, poll[1] - b.headDeep * 0.5);
  g.save();
  g.clip(skull);
  if (b.under) {
    g.fillStyle = b.under;
    g.fill(egg(hp(0.95, -0.2), b.head * 0.4, b.headDeep * 0.42));
  }
  if (b.patches) {
    g.fillStyle = b.patches[0];
    g.fill(egg(hp(0.1, 0.4), b.head * 0.45, b.headDeep * 0.4));
  }
  g.restore();
  g.lineWidth = LINE;
  g.strokeStyle = INK;
  g.stroke(skull);
  dot(g, hp(1.0, 0.12), Math.max(LINE * 0.7, b.headDeep * 0.09));
  dot(g, hp(0.36, 0.2), Math.max(LINE * 0.7, b.headDeep * 0.085));
  if (pose === 'bark') {
    // The mouth open: a dark wedge, and the lower jaw let down.
    paint(g, sharp([hp(0.45, -0.25), hp(1.0, -0.2), hp(0.92, -0.75)]), '#5a2f2f');
    limb(g, [hp(0.45, -0.42), hp(0.9, -0.8)], b.headDeep * 0.2, b.under ?? b.coat);
  } else stroke(g, [hp(0.7, -0.28), hp(1.02, -0.2)], LINE * 0.8);
  if (b.mane) paint(g, soft([hp(-0.1, 0.5), hp(0.12, 0.72), hp(0.42, 0.5), hp(0.3, 0.3)]), b.dark);
  ear(false);
  const where: Drawn = { back: T(0, 0.96), withers: T(xs, 1.04), nose, poll };
  over?.(where);
  return where;
}

function beastEndOn(g: G, b: BeastLook, pose: BeastPose, back: boolean): Drawn {
  const sitting = pose === 'sit' || pose === 'wash';
  const L = b.leg;
  const drop = sitting ? -L * 0.45 : pose === 'crouch' ? -L * 0.5 : pose === 'stride' ? L * 0.15 : 0;
  const cy = L + b.deep * 0.5 + drop;
  const tall = sitting ? b.deep * 0.72 : b.deep * 0.54;
  const legAt = b.wide * 0.3;
  // Which fore foot and which hind foot is off the ground, and by how much.
  const liftFore = pose === 'walk' || pose === 'run' ? [0.28 * L, 0] : pose === 'step' ? [0, 0.28 * L] : pose === 'stride' ? [0.4 * L, 0.3 * L] : pose === 'toss' ? [0.14 * L, 0] : [0, 0];
  const liftHind = pose === 'walk' || pose === 'run' ? [0, 0.18 * L] : pose === 'step' ? [0.18 * L, 0] : pose === 'stride' ? [0.3 * L, 0.4 * L] : [0, 0];
  const legs = (fore: boolean, far: boolean): void => {
    [-1, 1].forEach((s, i) => {
      const lift = (fore ? liftFore : liftHind)[i];
      const from: V = [s * legAt * (far ? 0.82 : 1), cy - (sitting && fore ? b.deep * 0.3 : b.deep * 0.2)];
      const foot: V = [s * legAt * (far ? 0.86 : 1.04), lift];
      const colour = far ? shadeOf(b.coat) : b.coat;
      if (sitting && !fore) {
        // The haunches, either side of it on the ground.
        paint(g, egg([s * b.wide * 0.4, b.deep * 0.3], b.wide * 0.24, b.deep * 0.3), colour, b.deep * 0.2);
        limb(g, [[s * b.wide * 0.42, b.legWide * 0.4], [s * b.wide * 0.3, b.legWide * 0.4]], b.legWide, b.hoof);
        return;
      }
      limb(g, lift > 0.02 ? [from, [foot[0] + s * b.legWide * 0.2, (from[1] + foot[1]) / 2 + lift * 0.3], foot] : [from, foot], b.legWide * (fore ? 1 : 1.05), colour);
      limb(g, [[foot[0], foot[1] + b.legWide * 0.35], foot], b.legWide * 1.1, far ? shadeOf(b.hoof) : b.hoof);
    });
  };
  legs(back, true);
  const body = egg([0, cy], b.wide / 2, tall);
  paint(g, body, b.coat, cy - b.deep * 0.15);
  if ((b.under && !back) || b.patches) {
    g.save();
    g.clip(body);
    if (b.under && !back) {
      g.fillStyle = b.under;
      g.fill(egg([0, cy - tall * 0.35], b.wide * 0.28, tall * 0.7));
    }
    if (b.patches) {
      g.fillStyle = b.patches[back ? 1 : 0];
      g.fill(egg([b.wide * 0.25, cy + tall * 0.4], b.wide * 0.3, tall * 0.5));
      g.fillStyle = b.patches[back ? 0 : 1];
      g.fill(egg([-b.wide * 0.3, cy - tall * 0.1], b.wide * 0.22, tall * 0.4));
    }
    g.restore();
    g.lineWidth = LINE;
    g.strokeStyle = INK;
    g.stroke(body);
  }
  legs(!back, false);
  // The head, which from behind is seen over the back only if it is carried high.
  const up = pose === 'toss' ? b.neckUp + 0.38 : pose === 'nod' ? b.neckUp - 0.75 : pose === 'bark' ? b.neckUp + 0.3 : pose === 'run' || pose === 'stride' || pose === 'crouch' ? b.neckUp * 0.5 : b.neckUp;
  const lean = pose === 'look' ? b.wide * 0.22 : 0;
  const poll: V = [lean, cy + tall * 0.55 + Math.max(-0.1, Math.sin(up)) * b.neck * 0.95];
  const wideHead = b.headDeep * (b.ears === 'side' ? 1.25 : 1.05);
  const hangs = b.head * Math.max(0.45, Math.min(1, 0.35 + b.nose * 0.75));
  const nose: V = [poll[0] + lean * 0.4, poll[1] - hangs];
  const where: Drawn = { back: [0, cy + tall], withers: [0, cy + tall], nose, poll };
  const ears = (): void => {
    for (const s of [-1, 1]) {
      const at: V = [poll[0] + s * wideHead * 0.36, poll[1] - b.headDeep * 0.05];
      if (b.ears === 'prick') paint(g, sharp([add(at, [-s * wideHead * 0.2, -b.headDeep * 0.1]), add(at, [s * wideHead * 0.08, b.headDeep * 0.6]), add(at, [s * wideHead * 0.26, -b.headDeep * 0.12])]), b.coat);
      else if (b.ears === 'leaf') paint(g, soft([add(at, [-s * wideHead * 0.14, 0]), add(at, [-s * wideHead * 0.05, b.headDeep * 0.75]), add(at, [s * wideHead * 0.2, b.headDeep * 0.8]), add(at, [s * wideHead * 0.2, 0])]), b.coat);
      else paint(g, soft([add(at, [0, -b.headDeep * 0.05]), add(at, [s * wideHead * 0.75, b.headDeep * 0.08]), add(at, [s * wideHead * 0.85, -b.headDeep * 0.22]), add(at, [s * wideHead * 0.2, -b.headDeep * 0.35])]), b.coat);
      if (b.horns) limb(g, [add(at, [-s * wideHead * 0.05, b.headDeep * 0.12]), add(at, [s * wideHead * 0.5, b.headDeep * 0.4]), add(at, [s * wideHead * 0.62, b.headDeep * 0.95])], b.headDeep * 0.17, b.horns);
    }
  };
  if (back) {
    if (poll[1] > cy + tall * 0.5) {
      limb(g, [[0, cy + tall * 0.6], [poll[0], poll[1] - b.headDeep * 0.2]], b.neckWide * 0.8, b.coat);
      ears();
      paint(g, egg([poll[0], poll[1] - b.headDeep * 0.1], wideHead * 0.5, b.headDeep * 0.5), b.coat, poll[1] - b.headDeep * 0.3);
      if (b.mane) paint(g, soft([[poll[0] - wideHead * 0.12, poll[1] + b.headDeep * 0.3], [poll[0] + wideHead * 0.12, poll[1] + b.headDeep * 0.3], [b.wide * 0.08, cy + tall * 0.7], [-b.wide * 0.08, cy + tall * 0.7]]), b.dark);
    } else if (b.horns) ears();
    // The tail, down the middle of it.
    const dock: V = [0, cy + tall * 0.62];
    if (b.tail === 'hair') {
      const long = (L + b.deep) * 0.6;
      paint(g, soft([[-b.wide * 0.1, dock[1]], [b.wide * 0.1, dock[1]], [b.wide * 0.2, dock[1] - long * 0.7], [b.wide * 0.04, dock[1] - long], [-b.wide * 0.16, dock[1] - long * 0.75]]), b.dark, dock[1] - long * 0.5);
    } else if (b.tail === 'tuft') {
      const end: V = [b.wide * 0.03, dock[1] - (L + b.deep) * 0.5];
      limb(g, [dock, end], b.legWide * 0.3, b.coat);
      paint(g, egg([end[0], end[1] - b.deep * 0.1], b.deep * 0.07, b.deep * 0.16), b.dark);
    } else if (b.tail === 'curl') {
      const at: V = [b.wide * 0.08, cy + tall * 0.95];
      paint(g, egg(at, b.deep * 0.3, b.deep * 0.3), b.coat, at[1] - b.deep * 0.05);
      paint(g, egg(add(at, [-b.deep * 0.03, -b.deep * 0.02]), b.deep * 0.13, b.deep * 0.13), b.under ?? b.coat);
    } else paint(g, egg([0, dock[1] + b.deep * 0.05], b.deep * 0.2, b.deep * 0.18), b.patches?.[1] ?? b.coat);
    return where;
  }
  // From the front: the neck, the ears, the long face hanging from the poll.
  limb(g, [[0, cy + tall * 0.2], [poll[0], poll[1] - b.headDeep * 0.3]], b.neckWide * 0.9, b.coat);
  if (pose === 'wash') limb(g, [[-legAt, cy], [poll[0] - wideHead * 0.3, nose[1] + b.headDeep * 0.1]], b.legWide, b.coat);
  ears();
  const face = soft([[poll[0] - wideHead * 0.52, poll[1] + b.headDeep * 0.12], [poll[0] + wideHead * 0.52, poll[1] + b.headDeep * 0.12], [poll[0] + wideHead * 0.5, poll[1] - hangs * 0.45], [nose[0] + wideHead * 0.3, nose[1] - b.headDeep * 0.1], [nose[0] - wideHead * 0.3, nose[1] - b.headDeep * 0.1], [poll[0] - wideHead * 0.5, poll[1] - hangs * 0.45]]);
  paint(g, face, b.coat, poll[1] - hangs * 0.5);
  g.save();
  g.clip(face);
  if (b.under) {
    g.fillStyle = b.under;
    g.fill(egg([nose[0], nose[1] + b.headDeep * 0.05], wideHead * 0.34, hangs * 0.36));
  }
  if (b.patches) {
    g.fillStyle = b.patches[0];
    g.fill(egg([poll[0] + wideHead * 0.3, poll[1]], wideHead * 0.34, b.headDeep * 0.5));
    g.fillStyle = b.patches[1];
    g.fill(egg([poll[0] - wideHead * 0.36, poll[1] - b.headDeep * 0.1], wideHead * 0.26, b.headDeep * 0.4));
  }
  g.restore();
  g.lineWidth = LINE;
  g.strokeStyle = INK;
  g.stroke(face);
  if (b.mane) paint(g, soft([[poll[0] - wideHead * 0.2, poll[1] + b.headDeep * 0.2], [poll[0] + wideHead * 0.2, poll[1] + b.headDeep * 0.2], [poll[0] + wideHead * 0.1, poll[1] - hangs * 0.3], [poll[0] - wideHead * 0.12, poll[1] - hangs * 0.26]]), b.dark);
  for (const s of [-1, 1]) dot(g, [poll[0] + s * wideHead * 0.3 + lean * 0.2, poll[1] - hangs * 0.34], Math.max(LINE * 0.7, b.headDeep * 0.085));
  for (const s of [-1, 1]) dot(g, [nose[0] + s * wideHead * 0.1, nose[1] + b.headDeep * 0.1], Math.max(LINE * 0.6, b.headDeep * 0.06));
  if (pose === 'bark') paint(g, egg([nose[0], nose[1] - b.headDeep * 0.12], wideHead * 0.16, b.headDeep * 0.2), '#5a2f2f');
  return where;
}

/** Draw a beast: `view` is 0 from the front, 1 from behind, 2 from the side looking right. */
export function beast(g: G, b: BeastLook, pose: BeastPose, view: number, over?: (where: Drawn) => void): void {
  LINE = b.line;
  if (view === 2) beastSide(g, b, pose, over);
  else {
    const where = beastEndOn(g, b, pose, view === 1);
    over?.(where);
  }
}

// ---------------------------------------------------------------------------------------------------- traffic

/** The man who leads the horse and the one who walks by the ox: two of the people's own stand-ins, in their own clothes. */
LOOKS.packman = { size: 1, head: 'gasa', robe: '#8a7a66', sash: HAIR, legs: INDIGO, shins: PALE, work: 'talk' };
LOOKS.drover = { size: 1, head: 'band', robe: INDIGO, sash: PALE, legs: '#6f7389', work: 'talk' };

/** One of the people's stand-ins at a place on the page, looking left as they are drawn or turned to look right. */
function man(g: G, name: string, at: number, pose: number, back: boolean, right: boolean, line: number): void {
  g.save();
  g.translate(at, 0);
  if (right) g.scale(-1, 1);
  personStandIn(g, name, pose, back);
  g.restore();
  LINE = line;
}

/** A bale in straw matting, roped twice. */
function bale(g: G, at: V, wide: number, tall: number): void {
  paint(g, soft([[at[0] - wide / 2, at[1]], [at[0] - wide / 2, at[1] + tall], [at[0] + wide / 2, at[1] + tall], [at[0] + wide / 2, at[1]]]), STRAW, at[1] + tall * 0.4);
  for (const t of [0.3, 0.7]) stroke(g, [[at[0] - wide / 2 + wide * t, at[1] + tall * 0.06], [at[0] - wide / 2 + wide * t, at[1] + tall * 0.94]], LINE * 0.8, ROPE);
}

/** The small stocky horse of the country, with straw shoes on its feet. */
export const HORSE: BeastLook = { line: 0.022, long: 1.42, deep: 0.56, leg: 0.72, wide: 0.56, legWide: 0.1, neck: 0.62, neckUp: 0.78, neckWide: 0.36, head: 0.5, headDeep: 0.24, nose: 1.05, coat: '#8f6242', dark: HAIR, hoof: STRAW, ears: 'leaf', tail: 'hair', mane: true };

const TRAFFIC_POSES: BeastPose[] = ['stand', 'walk', 'step', 'look'];

/** A pack horse led by a man: two bales on a pack saddle, a rope from the halter to his hand. */
export function packHorse(g: G, pose: number, view: number): void {
  const how = TRAFFIC_POSES[pose];
  const walks = pose === 1 ? 1 : pose === 2 ? 2 : 0;
  const line = HORSE.line;
  if (view === 2) {
    g.save();
    g.translate(-0.62, 0);
    beast(g, HORSE, how, 2, (where) => {
      // The saddle cloth, the bales high on each side, the ropes over them.
      const top = where.back;
      paint(g, soft([[top[0] - 0.36, top[1] + 0.05], [top[0] + 0.34, top[1] + 0.05], [top[0] + 0.36, top[1] - 0.34], [top[0] - 0.38, top[1] - 0.34]]), INDIGO, top[1] - 0.2);
      bale(g, [top[0] - 0.02, top[1] - 0.2], 0.78, 0.4);
      bale(g, [top[0] - 0.02, top[1] + 0.2], 0.56, 0.22);
      stroke(g, [[top[0] + 0.3, top[1] - 0.3], [top[0] + 0.5, top[1] - 0.44]], LINE * 0.8, ROPE);
      // The halter's rope, to the man's hand.
      stroke(g, [where.nose, [where.nose[0] + 0.3, where.nose[1] - 0.24], [1.72, 0.9]], LINE * 0.9, ROPE);
    });
    g.restore();
    // (Turned to look, he faces back along the road, past the horse.)
    man(g, 'packman', 1.25, walks, false, pose !== 3, line);
    return;
  }
  const back = view === 1;
  // From the front he walks before the horse and a little to one side; from behind the horse's rump is nearest.
  if (back) man(g, 'packman', 0.5, walks, true, false, line);
  g.save();
  g.translate(back ? -0.28 : 0.32, 0);
  beast(g, HORSE, how, view, (where) => {
    for (const s of [-1, 1]) bale(g, [s * 0.38, where.back[1] - 0.36], 0.34, 0.42);
    paint(g, soft([[-0.3, where.back[1] - 0.02], [0.3, where.back[1] - 0.02], [0.24, where.back[1] + 0.24], [-0.24, where.back[1] + 0.24]]), STRAW, where.back[1] + 0.08);
    stroke(g, [[-0.5, where.back[1] - 0.1], [0, where.back[1] + 0.2], [0.5, where.back[1] - 0.1]], LINE * 0.8, ROPE);
  });
  g.restore();
  if (!back) man(g, 'packman', -0.5, walks, false, pose === 3, line);
}

/** The black ox of the country. */
export const OX: BeastLook = { line: 0.024, long: 1.72, deep: 0.74, leg: 0.6, wide: 0.72, legWide: 0.13, neck: 0.4, neckUp: 0.12, neckWide: 0.5, head: 0.5, headDeep: 0.3, nose: 0.7, coat: '#3d3533', under: '#8d8377', dark: HAIR, hoof: '#55483c', ears: 'side', tail: 'tuft', horns: PALE };

/** A wheel of wood seen from the side: a rim, a hub, and spokes that have turned a little between one step and the next. */
function wheel(g: G, at: V, r: number, turned: number): void {
  paint(g, egg(at, r, r), DARK_WOOD);
  paint(g, egg(at, r * 0.82, r * 0.82), '#c9b88f', undefined, true);
  for (let k = 0; k < 6; k++) {
    const a = turned + (k * Math.PI) / 3;
    limb(g, [add(at, way(a, r * 0.16)), add(at, way(a, r * 0.84))], r * 0.09, WOOD);
  }
  paint(g, egg(at, r * 0.2, r * 0.2), WOOD);
  // (What is seen between the spokes is whatever is behind the wheel; here it is the road's pale earth, as paper is cut away.)
}

/** An ox drawing a cart on two big wheels, loaded with bales, its driver walking beside it. */
export function oxCart(g: G, pose: number, view: number): void {
  const how = TRAFFIC_POSES[pose];
  const walks = pose === 1 ? 1 : pose === 2 ? 2 : 0;
  const line = OX.line;
  LINE = line;
  const R = 0.64;
  if (view === 2) {
    // The far wheel, the bed and its load, the shafts, the ox, the near wheel, the man.
    const axle: V = [-1.3, R];
    const bed = 0.86;
    paint(g, sharp([[-2.25, bed], [-0.32, bed], [-0.32, bed + 0.14], [-2.25, bed + 0.14]]), WOOD, bed + 0.05);
    for (const x of [-2.2, -0.42]) limb(g, [[x, bed + 0.12], [x, bed + 0.72]], 0.06, DARK_WOOD);
    bale(g, [-1.68, bed + 0.14], 0.86, 0.42);
    bale(g, [-0.84, bed + 0.14], 0.8, 0.42);
    bale(g, [-1.28, bed + 0.56], 0.9, 0.4);
    stroke(g, [[-2.2, bed + 0.5], [-1.28, bed + 1.0], [-0.42, bed + 0.5]], LINE * 0.9, ROPE);
    limb(g, [[-0.34, bed + 0.06], [1.5, 1.2]], 0.07, WOOD);
    g.save();
    g.translate(0.78, 0);
    beast(g, OX, how, 2, (where) => {
      // The yoke over its neck.
      limb(g, [[where.withers[0] + 0.1, where.withers[1] + 0.08], [where.withers[0] + 0.16, where.withers[1] - 0.34]], 0.09, DARK_WOOD);
    });
    g.restore();
    wheel(g, axle, R, pose === 2 ? Math.PI / 6 : pose === 1 ? Math.PI / 12 : 0);
    man(g, 'drover', 0.2, walks, false, pose !== 3, line);
    return;
  }
  const back = view === 1;
  const load = (): void => {
    // The load, seen end on over the bed, and the wheels edge on at each side.
    for (const s of [-1, 1]) paint(g, soft([[s * 0.86 - 0.07, 0], [s * 0.86 - 0.07, R * 2], [s * 0.86 + 0.07, R * 2], [s * 0.86 + 0.07, 0]]), DARK_WOOD, R);
    paint(g, sharp([[-0.8, 0.86], [0.8, 0.86], [0.8, 1.0], [-0.8, 1.0]]), WOOD, 0.9);
    bale(g, [-0.36, 1.0], 0.68, 0.42);
    bale(g, [0.36, 1.0], 0.68, 0.42);
    bale(g, [0, 1.42], 0.72, 0.4);
    stroke(g, [[-0.7, 1.0], [-0.3, 1.82], [0.3, 1.82], [0.7, 1.0]], LINE * 0.9, ROPE);
  };
  if (back) {
    man(g, 'drover', 1.5, walks, true, false, line);
    beast(g, OX, how, 1);
    load();
    return;
  }
  load();
  beast(g, OX, how, 0);
  limb(g, [[-0.42, 1.24], [0.42, 1.24]], 0.09, DARK_WOOD);
  man(g, 'drover', -1.5, walks, false, pose === 3, line);
}

// ---------------------------------------------------------------------------------------------------- the looks

/** A brown hen of the old small kind: a red comb, a dark tail that stands up, yellow legs. */
export const FOWL: BirdLook = { line: 0.012, long: 0.3, deep: 0.2, high: 0.23, upright: 0.2, neck: 0.12, neckUp: 1.2, head: 0.045, beak: 0.045, tail: 0.15, tailUp: 1.05, wing: 0.3, body: '#a9683e', wings: '#8b5230', tailColour: '#3b302d', legs: OCHRE, beakColour: OCHRE, comb: '#b8483e' };

/** A tree sparrow: a brown cap, a pale cheek with a dark spot. Drawn a little larger than life, to be seen from a car. */
export const SPARROW: BirdLook = { line: 0.008, long: 0.15, deep: 0.1, high: 0.085, upright: 0.3, neck: 0.03, neckUp: 0.95, head: 0.036, beak: 0.026, tail: 0.075, tailUp: 0.12, wing: 0.15, body: '#c9b596', wings: '#8a6444', tailColour: '#6f5138', headColour: PALE, legs: '#9a7450', beakColour: '#4a3f38', cap: '#8a5236', cheek: PALE };

/** A grey heron: a long neck and long legs, a black plume behind the head. */
export const HERON: BirdLook = { line: 0.016, long: 0.52, deep: 0.24, high: 0.52, upright: 0.42, neck: 0.4, neckUp: 1.45, head: 0.055, beak: 0.17, tail: 0.14, tailUp: -0.1, wing: 0.78, body: '#b3b8b8', wings: '#868f97', tailColour: '#868f97', neckColour: '#e3ddcf', legs: '#9a8858', beakColour: OCHRE, crest: HAIR, wader: true };

/** A crow. */
export const CROW: BirdLook = { line: 0.013, long: 0.38, deep: 0.19, high: 0.2, upright: 0.3, neck: 0.07, neckUp: 0.8, head: 0.062, beak: 0.085, tail: 0.2, tailUp: -0.05, wing: 0.44, body: '#39343a', wings: '#2a262c', tailColour: '#2a262c', legs: '#2a262c', beakColour: '#2a262c' };

/** A village dog of the old kind: prick ears, a tail curled over its back, a tan coat with a pale muzzle and breast. */
export const DOG: BeastLook = { line: 0.014, long: 0.62, deep: 0.24, leg: 0.27, wide: 0.24, legWide: 0.06, neck: 0.2, neckUp: 0.95, neckWide: 0.17, head: 0.2, headDeep: 0.15, nose: 0.22, coat: '#c58e54', under: PALE, dark: HAIR, hoof: PALE, ears: 'prick', tail: 'curl' };

/** A cat of three colours with a bobbed tail. */
export const CAT: BeastLook = { line: 0.011, long: 0.38, deep: 0.15, leg: 0.15, wide: 0.16, legWide: 0.04, neck: 0.09, neckUp: 0.8, neckWide: 0.11, head: 0.1, headDeep: 0.11, nose: 0.25, coat: PALE, dark: HAIR, hoof: PALE, ears: 'prick', tail: 'bob', patches: ['#c98a4e', '#3b302d'] };

/** A saddle horse, tied and waiting: the same small horse with a saddle cloth and no load. */
export function tiedHorse(g: G, pose: number, view: number): void {
  const how: BeastPose = (['stand', 'toss', 'nod', 'look'] as const)[pose];
  beast(g, HORSE, how, view, (where) => {
    if (view === 2) {
      paint(g, soft([[where.back[0] - 0.3, where.back[1] + 0.05], [where.back[0] + 0.3, where.back[1] + 0.05], [where.back[0] + 0.3, where.back[1] - 0.32], [where.back[0] - 0.3, where.back[1] - 0.32]]), MADDER, where.back[1] - 0.15);
      paint(g, soft([[where.back[0] - 0.2, where.back[1] + 0.02], [where.back[0] - 0.24, where.back[1] + 0.16], [where.back[0] + 0.2, where.back[1] + 0.14], [where.back[0] + 0.22, where.back[1] + 0.02]]), DARK_WOOD);
      // The halter's rope, hanging to the rail it is tied to.
      stroke(g, [where.nose, [where.nose[0] + 0.2, where.nose[1] - 0.5]], LINE * 0.9, ROPE);
    } else paint(g, soft([[-0.3, where.back[1] - 0.3], [-0.26, where.back[1] + 0.02], [0.26, where.back[1] + 0.02], [0.3, where.back[1] - 0.3]]), MADDER, where.back[1] - 0.15);
  });
}

/** One sheet of stand-ins as a picture on white paper, to try the cutting of a drawn sheet with (the run file does). */
export function paperSheet(draw: (g: G, pose: number, view: number) => void, poses: number, views: number, wide: number, tall: number, scale = 110): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const gapX = 0.35 * wide;
  const gapY = 0.3 * tall;
  canvas.width = Math.round((poses * (wide + gapX) + gapX) * scale);
  canvas.height = Math.round((views * (tall + gapY) + gapY) * scale);
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  for (let view = 0; view < views; view++) {
    for (let pose = 0; pose < poses; pose++) {
      g.save();
      g.translate((gapX + pose * (wide + gapX) + wide / 2) * scale, (gapY + view * (tall + gapY) + tall) * scale);
      g.scale(scale, -scale);
      draw(g, pose, view);
      g.restore();
    }
  }
  return canvas;
}
