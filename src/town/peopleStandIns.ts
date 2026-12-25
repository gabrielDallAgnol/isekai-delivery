/**
 * Stand-ins for the people, drawn in code until the owner has drawn them (docs/people.md has the prompts).
 *
 * They are not the game's people. They are here so that the town can be seen lived in, and so that whoever draws the
 * real ones can see what each sheet has to hold: a kind of person in six poses, from the front and from behind,
 * turned a little to the left so that a stride shows. They are made as the town's small things are made: flat shapes
 * in the town's own colours with an ink line, one shade on the side away from the sun, nothing written.
 *
 * A figure is drawn in metres, up the page, standing on (0, 0). It is a jointed doll: where the feet and the hands
 * are says how the knees and elbows bend, and what it wears is hung on that.
 */

type G = CanvasRenderingContext2D;
type V = [number, number];

const INK = '#1b1517';
const LINE = 0.021;
const SKIN = '#ecc19a';
const HAIR = '#2a2321';
const GREY = '#bdb7ab';
const STRAW = '#dcc98f';
const PALE = '#e9dcbe';
const WOOD = '#92795e';
// The four dyes, taken down toward unbleached cloth as the town's curtains are.
const INDIGO = '#4b5a82';
const MADDER = '#a8504a';
const MOSS = '#768155';
const PERSIMMON = '#c48b52';
const EARTH = '#8a7a66';
const DUSK = '#6f7389';

/** The same colour on the side away from the sun. */
function shadeOf(colour: string): string {
  const n = parseInt(colour.slice(1), 16);
  const part = (shift: number, by: number) => Math.round(((n >> shift) & 255) * by);
  return `rgb(${part(16, 0.74)},${part(8, 0.69)},${part(0, 0.8)})`;
}

/** How far the figure is turned from square on, as its sine and cosine. */
const TURN = [Math.sin(0.62), Math.cos(0.62)];

interface Look {
  /** Its size against a grown person, and how much bigger its head is for that. */
  size: number;
  head: 'kasa' | 'gasa' | 'band' | 'scarf' | 'bun' | 'knot' | 'bob' | 'bald';
  robe: string;
  /** A robe to the ankle; without it, to the thigh. */
  long?: boolean;
  sash: string;
  /** Leggings, and gaiters over the shins; with neither the legs are bare. */
  legs?: string;
  shins?: string;
  apron?: string;
  over?: { kind: 'haori' | 'vest' | 'cape'; colour: string };
  carries?: 'pole' | 'broom' | 'staff' | 'cane';
  pack?: string;
  /** How far it stoops. */
  bent?: number;
  work: 'talk' | 'bow' | 'sweep' | 'sit' | 'rest' | 'wave';
}

/** The kinds there are. Whoever adds a kind (the watch) adds its look here, or draws its sheet. */
export const LOOKS: Record<string, Look> = {
  farmer: { size: 1, head: 'kasa', robe: INDIGO, sash: PALE, legs: DUSK, work: 'talk' },
  townswoman: { size: 0.95, head: 'bun', robe: MADDER, long: true, sash: MOSS, apron: PALE, work: 'talk' },
  porter: { size: 1, head: 'band', robe: PERSIMMON, sash: INDIGO, carries: 'pole', work: 'rest' },
  merchant: { size: 1, head: 'knot', robe: MOSS, long: true, sash: EARTH, apron: INDIGO, over: { kind: 'haori', colour: '#4a423c' }, work: 'bow' },
  sweeper: { size: 0.93, head: 'scarf', robe: DUSK, long: true, sash: PERSIMMON, apron: PALE, carries: 'broom', work: 'sweep' },
  child: { size: 0.66, head: 'bob', robe: PERSIMMON, sash: MADDER, work: 'wave' },
  traveller: { size: 1, head: 'gasa', robe: EARTH, sash: HAIR, legs: INDIGO, shins: PALE, over: { kind: 'cape', colour: DUSK }, carries: 'staff', pack: MOSS, work: 'sit' },
  elder: { size: 0.93, head: 'bald', robe: '#8d8672', long: true, sash: HAIR, over: { kind: 'vest', colour: '#5c5046' }, carries: 'cane', bent: 0.1, work: 'sit' },
};

/** Where the feet and the hands are: each foot forward of the hips and lifted, each hand forward of its shoulder and above it. */
interface Stance {
  near: V;
  far: V;
  nearHand: V;
  farHand: V;
  /** How far each hand is out to its own side, past the shoulder. */
  nearOut?: number;
  farOut?: number;
  /** The chest forward of the hips, and the hips lower than standing. */
  lean: number;
  drop: number;
  /** 0 calm, 1 cross, 2 startled. */
  mood: number;
}

const STAND: Stance = { near: [0.03, 0], far: [-0.03, 0], nearHand: [0.04, -0.49], farHand: [-0.02, -0.49], lean: 0, drop: 0, mood: 0 };
const STANCES: Stance[] = [
  STAND,
  { near: [0.27, 0], far: [-0.26, 0.07], nearHand: [-0.18, -0.44], farHand: [0.2, -0.41], lean: 0.03, drop: 0.02, mood: 0 },
  { near: [-0.26, 0.07], far: [0.27, 0], nearHand: [0.2, -0.41], farHand: [-0.18, -0.44], lean: 0.03, drop: 0.02, mood: 0 },
  STAND,
  { near: [0.3, 0.2], far: [-0.3, 0.36], nearHand: [0.06, 0.36], farHand: [-0.04, 0.4], nearOut: 0.3, farOut: 0.24, lean: 0.1, drop: 0, mood: 2 },
  { near: [0.13, 0], far: [-0.12, 0], nearHand: [0.08, 0.37], farHand: [0.1, -0.33], nearOut: 0.17, lean: 0.02, drop: 0, mood: 1 },
];
const WORK: Record<Look['work'], Stance> = {
  talk: { ...STAND, nearHand: [0.25, -0.1], farHand: [0.06, -0.4] },
  bow: { ...STAND, nearHand: [0.14, -0.4], farHand: [0.12, -0.42], lean: 0.25, drop: 0.03 },
  sweep: { near: [0.15, 0], far: [-0.13, 0], nearHand: [0.26, -0.34], farHand: [0.13, -0.14], lean: 0.1, drop: 0.03, mood: 0 },
  sit: { near: [0.4, 0], far: [0.34, 0], nearHand: [0.3, -0.36], farHand: [0.24, -0.38], lean: 0, drop: 0.35, mood: 0 },
  rest: { ...STAND, nearHand: [0.22, -0.12], farHand: [0.1, 0.13] },
  wave: { ...STAND, nearHand: [0.06, 0.36], farHand: [-0.04, 0.38], nearOut: 0.2, farOut: 0.2 },
};

/** The joint between two bones of these lengths that reach from `root` to `end`, bent to one side. */
function bend(root: V, end: V, a: number, b: number, side: number): V {
  const dx = end[0] - root[0];
  const dy = end[1] - root[1];
  const far = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, Math.hypot(dx, dy)));
  const angle = Math.atan2(dy, dx) + side * Math.acos((a * a + far * far - b * b) / (2 * a * far));
  return [root[0] + Math.cos(angle) * a, root[1] + Math.sin(angle) * a];
}

function trace(points: V[], close = true): Path2D {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  if (close) path.closePath();
  return path;
}

/** Fill an outline, shade the part of it right of a line that leans, and ink it. */
function paint(g: G, path: Path2D, colour: string, shadeFrom?: number, ink = true): void {
  g.fillStyle = colour;
  g.fill(path);
  if (shadeFrom !== undefined) {
    g.save();
    g.clip(path);
    g.fillStyle = shadeOf(colour);
    g.fill(trace([[shadeFrom, 3], [3, 3], [3, -1], [shadeFrom - 0.07, -1]]));
    g.restore();
  }
  if (ink) {
    g.lineWidth = LINE;
    g.strokeStyle = INK;
    g.lineJoin = 'round';
    g.stroke(path);
  }
}

/** A shape with its corners rounded off, each by no more than its two sides have room for. */
function shape(g: G, points: V[], colour: string, shadeFrom?: number, round = 0.03): void {
  const path = new Path2D();
  const n = points.length;
  const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[n - 1], points[0]);
  path.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const [before, at, after] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n]];
    const next = mid(at, after);
    const a = Math.hypot(before[0] - at[0], before[1] - at[1]);
    const b = Math.hypot(after[0] - at[0], after[1] - at[1]);
    const corner = a > 1e-5 && b > 1e-5 ? Math.acos(Math.max(-1, Math.min(1, ((before[0] - at[0]) * (after[0] - at[0]) + (before[1] - at[1]) * (after[1] - at[1])) / (a * b)))) : 0;
    const room = Math.min(round, 0.45 * Math.min(a, b) * Math.tan(corner / 2));
    if (room > 1e-4) path.arcTo(at[0], at[1], next[0], next[1], room);
    else path.lineTo(at[0], at[1]);
    path.lineTo(next[0], next[1]);
  }
  path.closePath();
  paint(g, path, colour, shadeFrom);
}

/** A limb, or anything long and round: a thick line with ink along both sides. */
function limb(g: G, points: V[], wide: number, colour: string): void {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const path = trace(points, false);
  g.strokeStyle = INK;
  g.lineWidth = wide + LINE * 1.7;
  g.stroke(path);
  g.strokeStyle = colour;
  g.lineWidth = wide;
  g.stroke(path);
}

function oval(g: G, at: V, rx: number, ry: number, colour: string, ink = true, shadeFrom?: number): void {
  const path = new Path2D();
  path.ellipse(at[0], at[1], rx, ry, 0, 0, Math.PI * 2);
  paint(g, path, colour, shadeFrom, ink);
}

function stroke(g: G, points: V[], wide = LINE * 0.8, colour = INK): void {
  g.lineCap = 'round';
  g.strokeStyle = colour;
  g.lineWidth = wide;
  g.stroke(trace(points, false));
}

/** A broom of twigs from the top of its handle to its foot. */
function broom(g: G, top: V, foot: V): void {
  const long = Math.hypot(foot[0] - top[0], foot[1] - top[1]);
  const along: V = [(foot[0] - top[0]) / long, (foot[1] - top[1]) / long];
  const across: V = [-along[1], along[0]];
  const neck: V = [foot[0] - along[0] * 0.3, foot[1] - along[1] * 0.3];
  limb(g, [top, neck], 0.028, WOOD);
  shape(g, [[neck[0] - across[0] * 0.035, neck[1] - across[1] * 0.035], [neck[0] + across[0] * 0.035, neck[1] + across[1] * 0.035], [foot[0] + across[0] * 0.12, foot[1] + across[1] * 0.12], [foot[0] - across[0] * 0.12, foot[1] - across[1] * 0.12]], STRAW, undefined, 0.012);
  stroke(g, [[neck[0] + along[0] * 0.04, neck[1] + along[1] * 0.04], [neck[0] + along[0] * 0.04 + across[0] * 0.05, neck[1] + along[1] * 0.04 + across[1] * 0.05]], LINE, INK);
}

/** A load as a porter carries it: a bale in straw matting on two ropes from `from`, or stood on the ground with no ropes. */
function load(g: G, from: V | null, at: V): void {
  if (from) for (const s of [-1, 1]) stroke(g, [from, [at[0] + s * 0.1, at[1] + 0.26]], LINE * 0.7, '#6d5f4a');
  shape(g, [[at[0] - 0.13, at[1] + 0.27], [at[0] + 0.13, at[1] + 0.27], [at[0] + 0.16, at[1]], [at[0] - 0.16, at[1]]], STRAW, at[0] + 0.05, 0.04);
  for (const y of [0.09, 0.19]) stroke(g, [[at[0] - 0.15, at[1] + y], [at[0] + 0.15, at[1] + y]], LINE * 0.7, '#8c7748');
}

/** Draw one figure of one kind: `pose` is its place on the sheet, `back` the view from behind. */
export function standIn(g: G, name: string, pose: number, back: boolean): void {
  const look = LOOKS[name] ?? LOOKS.farmer;
  const s = pose === 3 ? WORK[look.work] : STANCES[pose];
  const k = look.size;
  const big = 1 + (1 - k) * 0.75;
  const [sin, cos] = TURN;
  /** A point of the body on the page: so far forward, so far up, so far to the figure's left. */
  const P = (f: number, u: number, d = 0): V => (back ? [(-f * sin - d * cos) * k, (u - (-f * cos + d * sin) * 0.09) * k] : [(-f * sin + d * cos) * k, (u - (f * cos + d * sin) * 0.09) * k]);
  const W = (w: number) => w * k;
  const sitting = s.drop > 0.2;
  const leaping = pose === 4;
  const carries = look.carries;

  // ---- Where everything is.
  const hipU = 0.82 - s.drop;
  const chest = s.lean + (look.bent ?? 0);
  const shU = hipU + 0.46 - Math.abs(chest) * 0.35;
  const headAt = P(chest * 1.35 + 0.02, shU + 0.21 - Math.abs(chest) * 0.12);
  let nearHand = s.nearHand;
  let farHand = s.farHand;
  // What is carried says where a hand is: on the pole, on the staff, on the cane.
  if (carries === 'pole' && pose < 3) farHand = [0.27, 0.0];
  if (carries === 'staff' && !leaping) farHand = sitting ? [0.22, -0.12] : [0.2, -0.2];
  if (carries === 'cane' && pose < 3) nearHand = [0.2, -0.36];
  if (carries === 'broom' && pose < 3) farHand = [0.08, -0.3];
  const leg = (foot: V, d: number) => {
    const ankle: V = [foot[0], 0.075 + foot[1]];
    const knee = bend([0, hipU], ankle, 0.41, 0.41, 1);
    // (A foot that is off the ground points its toe down.)
    const toe: V = foot[1] > 0.02 ? [ankle[0] + 0.12, ankle[1] - 0.1] : [ankle[0] + 0.17, 0.03];
    return { hip: P(0, hipU, d), knee: P(knee[0], knee[1], d), ankle: P(ankle[0], ankle[1], d), heel: P(ankle[0] - 0.04, foot[1] > 0.02 ? ankle[1] - 0.03 : 0.03, d), toe: P(toe[0], toe[1], d) };
  };
  const arm = (hand: V, d: number, out = 0) => {
    const from: V = [chest, shU - 0.035];
    const to: V = [from[0] + hand[0], from[1] + hand[1]];
    const elbow = bend(from, to, 0.26, 0.25, hand[1] > 0 ? 1 : -1);
    const side = Math.sign(d);
    return { shoulder: P(from[0], from[1], d), elbow: P(elbow[0], elbow[1], d * 1.2 + side * out * 0.6), hand: P(to[0], to[1], d * 1.15 + side * out) };
  };
  const nearLeg = leg(s.near, 0.085);
  const farLeg = leg(s.far, -0.085);
  const nearArm = arm(nearHand, 0.17, s.nearOut);
  const farArm = arm(farHand, -0.17, s.farOut);
  /** The body's two edges at a height: it is widest at the shoulders and the hips. */
  const edge = (u: number, more = 0): [V, V] => {
    const t = Math.min(1, Math.max(0, (u - hipU) / (shU - hipU)));
    const mid = P(chest * t * t, u);
    const half = W(0.178 + 0.02 * t - 0.03 * Math.sin(Math.PI * t) + more);
    return [[mid[0] - half, mid[1]], [mid[0] + half, mid[1]]];
  };
  const sleeves = look.over && look.over.kind !== 'vest' && look.over.kind !== 'cape' ? look.over.colour : look.robe;

  // ---- The pieces, each drawn whole.
  const drawArm = (a: ReturnType<typeof arm>, fist: boolean) => {
    limb(g, [a.elbow, a.hand], W(0.06), SKIN);
    oval(g, a.hand, W(fist ? 0.05 : 0.042), W(fist ? 0.05 : 0.042), SKIN);
    if (look.long && !sitting) {
      // A long sleeve hangs from the forearm.
      const cuff: V = [a.elbow[0] + (a.hand[0] - a.elbow[0]) * 0.72, a.elbow[1] + (a.hand[1] - a.elbow[1]) * 0.72];
      const long = Math.hypot(cuff[0] - a.elbow[0], cuff[1] - a.elbow[1]) || 1;
      // (Off whichever side of the forearm is the lower; down an arm that hangs straight, off its back.)
      let off: V = [-(cuff[1] - a.elbow[1]) / long, (cuff[0] - a.elbow[0]) / long];
      if (off[1] > 0.05 || (Math.abs(off[1]) <= 0.05 && off[0] < 0)) off = [-off[0], -off[1]];
      shape(g, [a.elbow, cuff, [cuff[0] + off[0] * W(0.13), cuff[1] + off[1] * W(0.13) - W(0.07)], [a.elbow[0] + off[0] * W(0.1), a.elbow[1] + off[1] * W(0.1) - W(0.05)]], sleeves, undefined, 0.025);
    }
    limb(g, [a.shoulder, a.elbow, [a.elbow[0] + (a.hand[0] - a.elbow[0]) * (look.long ? 0.6 : 0.3), a.elbow[1] + (a.hand[1] - a.elbow[1]) * (look.long ? 0.6 : 0.3)]], W(look.long ? 0.125 : 0.13), sleeves);
  };
  const drawLeg = (l: ReturnType<typeof leg>) => {
    const robed = look.long && sitting;
    if (!look.long || sitting) limb(g, [l.hip, l.knee, l.ankle], W(robed ? 0.16 : 0.09), robed ? look.robe : (look.legs ?? SKIN));
    if (look.shins && !robed) limb(g, [[l.knee[0] + (l.ankle[0] - l.knee[0]) * 0.25, l.knee[1] + (l.ankle[1] - l.knee[1]) * 0.25], l.ankle], W(0.092), look.shins);
    // The foot: a sock in a sandal for those in long robes, a straw sandal for the rest.
    limb(g, [l.heel, l.toe], W(0.062), look.long ? PALE : SKIN);
    stroke(g, [[l.heel[0], l.heel[1] - W(0.03)], [l.toe[0], l.toe[1] - W(0.03)]], LINE, look.long ? HAIR : '#a98f58');
  };
  const drawBody = () => {
    const hem = look.long ? 0.1 : hipU - 0.3;
    const rows = [hipU, hipU + 0.14, hipU + 0.3, shU - 0.04];
    const left: V[] = rows.map((u) => edge(u)[0]);
    const right: V[] = rows.map((u) => edge(u)[1]);
    const neck = P(chest, shU + 0.05);
    let skirt: [V, V];
    if (look.long && !sitting) {
      // A long robe hangs to the ankles and is as wide there as the stride.
      const feet = [nearLeg.ankle[0], farLeg.ankle[0], nearLeg.toe[0], farLeg.toe[0]];
      const mid = P(0, hem)[0];
      skirt = [[Math.min(mid - W(0.17), Math.min(...feet) - W(0.02)), W(hem + (leaping ? 0.2 : 0))], [Math.max(mid + W(0.17), Math.max(...feet) + W(0.02)), W(hem + (leaping ? 0.26 : 0))]];
    } else skirt = sitting ? [edge(hipU - 0.06)[0], edge(hipU - 0.06)[1]] : [edge(hem, 0.03)[0], edge(hem, 0.03)[1]];
    shape(g, [skirt[0], ...left, [neck[0] - W(0.07), neck[1]], [neck[0] + W(0.07), neck[1]], ...right.reverse(), skirt[1]], look.robe, P(chest * 0.5, shU)[0] + W(0.06), 0.035);
    if (back) {
      // From behind: the collar at the nape and the seam down the back.
      stroke(g, [[neck[0] - W(0.06), neck[1] - W(0.01)], [neck[0], neck[1] - W(0.045)], [neck[0] + W(0.06), neck[1] - W(0.01)]], LINE, PALE);
      stroke(g, [[neck[0], neck[1] - W(0.06)], P(0, sitting ? hipU : look.long ? (leaping ? 0.4 : 0.14) : hipU - 0.26)], LINE * 0.55);
    } else {
      // From the front: the under-collar at the throat, and the robe's left side folded over its right.
      shape(g, [[neck[0] - W(0.065), neck[1]], [neck[0] + W(0.065), neck[1]], [neck[0] - W(0.01), neck[1] - W(0.13)]], PALE, undefined, 0.01);
      const lap = edge(hipU + 0.17);
      stroke(g, [[neck[0] + W(0.065), neck[1]], [lap[0][0] + W(0.07), lap[0][1]]]);
      stroke(g, [[neck[0] - W(0.065), neck[1]], [neck[0] - W(0.005), neck[1] - W(0.15)]]);
      if (!look.long && !sitting) stroke(g, [[lap[0][0] + W(0.07), lap[0][1] - W(0.1)], [edge(hem)[0][0] + W(0.11), W(hem)]], LINE * 0.6);
    }
    const over = look.over;
    if (over && over.kind !== 'cape') {
      // A coat or a waistcoat over the robe: open down the front, whole across the back.
      const foot = hipU - (over.kind === 'haori' ? 0.2 : 0.03);
      const side = (which: 0 | 1, inner: number): V[] => {
        const up: V[] = [foot, hipU + 0.15, shU - 0.04].map((u) => edge(u, 0.012)[which]);
        const sign = which ? -1 : 1;
        return [...up, [neck[0] - sign * W(0.075), neck[1]], [edge(hipU + 0.2)[which][0] + sign * W(inner), edge(hipU + 0.2)[which][1]], [edge(foot)[which][0] + sign * W(inner), W(foot)]];
      };
      if (back) {
        shape(g, [...[foot, hipU + 0.15, shU - 0.04].map((u) => edge(u, 0.012)[0]), [neck[0] - W(0.075), neck[1]], [neck[0] + W(0.075), neck[1]], ...[shU - 0.04, hipU + 0.15, foot].map((u) => edge(u, 0.012)[1])], over.colour, neck[0] + W(0.06), 0.03);
        if (over.kind === 'haori') oval(g, [neck[0], neck[1] - W(0.13)], W(0.03), W(0.03), PALE, false);
      } else {
        shape(g, side(0, 0.1), over.colour, undefined, 0.025);
        shape(g, side(1, 0.09), shadeOf(over.colour), undefined, 0.025);
      }
    }
    // The sash, and from behind its knot.
    const wide = look.long && !look.over ? 0.19 : 0.1;
    const [low, high] = [edge(hipU + 0.07, 0.008), edge(hipU + 0.07 + wide, 0.008)];
    if (!over || over.kind === 'cape' || !back) {
      const inset = over && over.kind !== 'cape' ? W(0.1) : 0;
      shape(g, [[low[0][0] + inset, low[0][1]], [low[1][0] - inset, low[1][1]], [high[1][0] - inset, high[1][1]], [high[0][0] + inset, high[0][1]]], look.sash, inset ? undefined : low[1][0] - W(0.1), 0.012);
      if (back) {
        const knot = P(0, hipU + 0.07 + wide / 2);
        if (look.long) shape(g, [[knot[0] - W(0.11), knot[1] - W(0.11)], [knot[0] + W(0.11), knot[1] - W(0.11)], [knot[0] + W(0.12), knot[1] + W(0.12)], [knot[0] - W(0.12), knot[1] + W(0.12)]], look.sash, knot[0] + W(0.04), 0.03);
        else shape(g, [[knot[0] - W(0.05), knot[1] - W(0.1)], [knot[0] + W(0.04), knot[1] - W(0.09)], [knot[0] + W(0.06), knot[1] + W(0.05)], [knot[0] - W(0.06), knot[1] + W(0.05)]], look.sash, undefined, 0.02);
      }
    }
    if (look.apron && !back && !sitting) {
      const top = P(chest * 0.1, hipU + 0.08);
      const drop = look.long ? 0.46 : 0.36;
      shape(g, [[top[0] - W(0.125), top[1]], [top[0] + W(0.125), top[1]], [top[0] + W(0.135), top[1] - W(drop)], [top[0] - W(0.135), top[1] - W(drop)]], look.apron, top[0] + W(0.07), 0.02);
      if (look.apron === INDIGO) oval(g, [top[0], top[1] - W(drop * 0.5)], W(0.045), W(0.045), PALE, false);
    }
    if (look.pack) {
      // A traveller's bundle: seen whole from behind, and from the front as its cloth tied across the chest.
      const at = P(chest - 0.1, shU - 0.16);
      if (back) {
        oval(g, at, W(0.17), W(0.15), look.pack);
        stroke(g, [[at[0] - W(0.05), at[1] + W(0.13)], [at[0] + W(0.02), at[1] + W(0.2)]], LINE * 2.2, look.pack);
      } else stroke(g, [edge(shU - 0.05)[1], edge(hipU + 0.24)[0]], LINE * 2.4, look.pack);
    }
  };
  const drawCape = () => {
    if (look.over?.kind !== 'cape') return;
    const top = P(chest, shU + 0.04);
    const low = P(chest * 0.4, hipU + 0.05);
    shape(g, [[top[0] - W(0.09), top[1]], [top[0] + W(0.09), top[1]], [top[0] + W(0.25), top[1] - W(0.16)], [low[0] + W(0.29), low[1]], [low[0] - W(0.29), low[1]], [top[0] - W(0.25), top[1] - W(0.16)]], look.over.colour, top[0] + W(0.08), 0.05);
    if (!back) stroke(g, [[top[0] - W(0.01), top[1] - W(0.02)], [low[0] - W(0.03), low[1]]], LINE * 0.7);
  };
  const drawHead = () => {
    const e = k * big;
    const [x, y] = headAt;
    const rx = 0.126 * e;
    const ry = 0.146 * e;
    const hat = leaping ? 0.11 * e : 0;
    limb(g, [[x + 0.01 * e, y - ry * 0.7], P(chest, shU + 0.03)], W(0.07), SKIN);
    const cloth = look.head === 'scarf';
    const hairy = look.head !== 'bald';
    const hair = cloth ? PALE : HAIR;
    if (back) {
      oval(g, [x, y], rx, ry, SKIN);
      for (const s2 of [-1, 1]) oval(g, [x + s2 * rx * 0.98, y - 0.012 * e], 0.022 * e, 0.032 * e, SKIN);
      g.save();
      // (Hair to the nape; a shaved crown for the man with a topknot; a fringe of grey for the old man.)
      const low = look.head === 'bald' ? y - ry * 0.75 : y - ry * (cloth ? 1.2 : 0.62);
      const high = low + (look.head === 'bald' ? ry * 0.55 : look.head === 'knot' ? ry * 1.05 : 0.6);
      g.clip(trace([[x - 0.3, low], [x + 0.3, low], [x + 0.3, high], [x - 0.3, high]]));
      oval(g, [x, y], rx + 0.004, ry + 0.004, look.head === 'bald' ? GREY : hair);
      g.restore();
      if (look.head === 'bun') {
        oval(g, [x, y + ry * 0.95], 0.062 * e, 0.052 * e, HAIR);
        stroke(g, [[x - 0.09 * e, y + ry * 0.98], [x + 0.09 * e, y + ry * 0.9]], LINE * 0.9, PERSIMMON);
      }
      if (look.head === 'knot') limb(g, [[x, y + ry * 0.55], [x, y + ry * 1.02]], 0.034 * e, HAIR);
      if (look.head === 'bob') shape(g, [[x - rx - 0.012 * e, y + 0.02 * e], [x - rx - 0.012 * e, y - ry * 0.95], [x + rx + 0.012 * e, y - ry * 0.95], [x + rx + 0.012 * e, y + 0.02 * e]], HAIR, undefined, 0.03 * e);
      if (cloth) {
        // (A headcloth from behind: its fold across the crown, and its corner hanging at the nape.)
        shape(g, [[x - 0.07 * e, y - ry * 0.8], [x + 0.07 * e, y - ry * 0.8], [x, y - ry * 1.55]], PALE, x + 0.01, 0.012);
        stroke(g, [[x - rx * 0.9, y + 0.03 * e], [x, y - 0.03 * e], [x + rx * 0.9, y + 0.03 * e]], LINE * 0.7);
      }
      if (look.head === 'band') {
        stroke(g, [[x - rx, y + 0.055 * e], [x + rx, y + 0.055 * e]], 0.036 * e, PALE);
        for (const s2 of [-1, 1]) stroke(g, [[x, y + 0.05 * e], [x + s2 * 0.035 * e, y - 0.01 * e]], 0.022 * e, PALE);
      }
    } else {
      if (hairy) oval(g, [x + 0.028 * e, y + 0.014 * e], rx + 0.012 * e + (look.head === 'bob' ? 0.012 * e : 0), ry + 0.012 * e, hair);
      else oval(g, [x + 0.05 * e, y - 0.02 * e], rx * 0.8, ry * 0.5, GREY);
      oval(g, [x, y], rx, ry, SKIN);
      oval(g, [x + rx * 0.93, y - 0.015 * e], 0.022 * e, 0.034 * e, SKIN);
      if (hairy && look.head !== 'knot') {
        // The hair over the brow: the top of the head down to a line that falls toward the ear.
        g.save();
        g.clip(trace([[x - 0.3, y + 0.4], [x + 0.3, y + 0.4], [x + 0.3, y - 0.05 * e], [x + rx * 0.55, y + 0.01 * e], [x - rx, y + (look.head === 'bob' ? 0.04 : 0.065) * e]]));
        oval(g, [x, y], rx + 0.002, ry + 0.002, hair);
        g.restore();
        const round = new Path2D();
        round.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        g.lineWidth = LINE;
        g.strokeStyle = INK;
        g.stroke(round);
      }
      if (look.head === 'bun') oval(g, [x + 0.045 * e, y + ry * 1.02], 0.064 * e, 0.05 * e, HAIR);
      if (look.head === 'knot') limb(g, [[x + 0.07 * e, y + ry * 0.8], [x - 0.03 * e, y + ry * 1.04]], 0.034 * e, HAIR);
      if (cloth) shape(g, [[x - 0.05 * e, y - ry * 0.95], [x + 0.02 * e, y - ry * 0.95], [x - 0.02 * e, y - ry * 1.4]], PALE, undefined, 0.012);
      if (look.head === 'band') {
        g.save();
        const within = new Path2D();
        within.ellipse(x, y, rx + 0.014 * e, ry + 0.014 * e, 0, 0, Math.PI * 2);
        g.clip(within);
        stroke(g, [[x - 0.2, y + 0.05 * e], [x + 0.2, y + 0.07 * e]], 0.04 * e, INK);
        stroke(g, [[x - 0.2, y + 0.05 * e], [x + 0.2, y + 0.07 * e]], 0.027 * e, PALE);
        g.restore();
      }
      // The face: turned a little to the left, so the far eye is nearer the edge.
      const eyes: V[] = [[x - 0.074 * e, y - 0.004 * e], [x + 0.016 * e, y - 0.004 * e]];
      for (const [i, at] of eyes.entries()) {
        if (s.mood === 2) {
          oval(g, at, 0.022 * e, 0.028 * e, '#fbf6ea');
          oval(g, at, 0.008 * e, 0.01 * e, INK, false);
        } else oval(g, at, (i ? 0.014 : 0.012) * e, 0.023 * e, INK, false);
        if (s.mood === 1) stroke(g, [[at[0] + (i ? 0.03 : -0.028) * e, at[1] + 0.05 * e], [at[0] + (i ? -0.022 : 0.02) * e, at[1] + 0.028 * e]], LINE * 0.9);
        else if (look.head === 'bald') stroke(g, [[at[0] - 0.02 * e, at[1] + 0.036 * e], [at[0] + 0.02 * e, at[1] + 0.04 * e]], LINE * 1.2, GREY);
      }
      const mouth: V = [x - 0.032 * e, y - 0.068 * e];
      if (s.mood === 2) oval(g, mouth, 0.022 * e, 0.03 * e, '#5a2a22');
      else if (s.mood === 1) oval(g, mouth, 0.026 * e, 0.016 * e, '#5a2a22');
      else stroke(g, [[mouth[0] - 0.016 * e, mouth[1] + 0.004 * e], [mouth[0] + 0.016 * e, mouth[1]]], LINE * 0.7);
      if (look.head === 'bald') shape(g, [[x - 0.07 * e, y - ry * 0.72], [x + 0.01 * e, y - ry * 0.72], [x - 0.035 * e, y - ry * 1.35]], '#f1ece0', undefined, 0.012);
    }
    if (look.head === 'kasa' || look.head === 'gasa') {
      // A straw hat: a cone for the farmer, wide and low for the traveller. It leaves the head in a leap.
      const flat = look.head === 'gasa';
      const [bx, by] = [x + (leaping ? 0.03 : 0), y + (flat ? 0.085 : 0.07) * e + hat];
      const half = (flat ? 0.36 : 0.32) * e;
      g.save();
      if (leaping) {
        g.translate(bx, by);
        g.rotate(back ? 0.22 : -0.22);
        g.translate(-bx, -by);
      }
      const brim = new Path2D();
      brim.ellipse(bx, by, half, 0.055 * e, 0, Math.PI, Math.PI * 2);
      if (flat) {
        brim.quadraticCurveTo(bx + half * 0.45, by + 0.15 * e, bx, by + 0.17 * e);
        brim.quadraticCurveTo(bx - half * 0.45, by + 0.15 * e, bx - half, by);
      } else brim.lineTo(bx, by + 0.23 * e);
      brim.closePath();
      paint(g, brim, STRAW, bx + 0.06 * e);
      for (const s2 of [-0.45, 0.4]) stroke(g, [[bx, by + (flat ? 0.165 : 0.22) * e], [bx + s2 * half, by - 0.04 * e]], LINE * 0.5, '#8c7748');
      g.restore();
    }
  };
  /** What is carried, behind the figure or before it. */
  const drawCarried = (front: boolean) => {
    const hand = nearArm.hand;
    if (carries === 'pole') {
      const high = shU + 0.035;
      if (pose < 3) {
        // On the shoulder, a load before and a load behind, which swing a little against the stride.
        const swing = pose === 1 ? 0.04 : pose === 2 ? -0.04 : 0;
        const ends: V[] = [P(0.72, high + 0.01, -0.08), P(-0.72, high + 0.05, -0.08)];
        const nearer = back ? 1 : 0;
        if (front) {
          limb(g, ends, 0.03, WOOD);
          load(g, ends[nearer], [ends[nearer][0] + (nearer ? -swing : swing), W(0.28) + ends[nearer][1] - W(high) + (back ? 0.02 : -0.02)]);
        } else load(g, ends[1 - nearer], [ends[1 - nearer][0] + (nearer ? swing : -swing), W(0.28) + ends[1 - nearer][1] - W(high) + (back ? -0.02 : 0.02)]);
      } else if (leaping) {
        if (!front) return;
        // Thrown up: the pole turning over, the loads flying out on their ropes.
        const mid: V = [headAt[0] + 0.02, headAt[1] + 0.4];
        const ends: V[] = [[mid[0] - 0.46, mid[1] - 0.1], [mid[0] + 0.46, mid[1] + 0.1]];
        limb(g, ends, 0.03, WOOD);
        load(g, ends[0], [ends[0][0] - 0.03, ends[0][1] - 0.46]);
        load(g, ends[1], [ends[1][0] - 0.07, ends[1][1] - 0.42]);
      } else if (front) {
        // Set down: the pole stood upright in a hand, the loads on the ground.
        const held = pose === 5 ? farArm.hand : hand;
        limb(g, [[held[0], 0.02], [held[0] + 0.02, W(1.72)]], 0.03, WOOD);
      } else {
        load(g, null, [(back ? 0.5 : -0.5) * k, 0.03]);
        load(g, null, [(back ? 0.3 : -0.3) * k, 0.0]);
      }
      return;
    }
    if (!front) return;
    if (carries === 'broom') {
      if (pose === 3) broom(g, [farArm.hand[0] + W(0.1), farArm.hand[1] + W(0.2)], P(0.78, 0.03, 0.1));
      else if (pose >= 4) broom(g, [hand[0] + (back ? -1 : 1) * W(0.05), hand[1] - W(0.3)], [hand[0] + (back ? 1 : -1) * W(0.12), hand[1] + W(0.52)]);
      else broom(g, [farArm.hand[0] - W(0.02), farArm.hand[1] + W(0.72)], [farArm.hand[0] + W(0.03), W(0.06)]);
    }
    if (carries === 'staff') {
      // In the far hand, its foot on the ground; in a leap it is flung up in the near one.
      const held = leaping ? hand : farArm.hand;
      if (leaping) limb(g, [[held[0] - W(0.15), held[1] - W(0.45)], [held[0] + W(0.26), held[1] + W(0.7)]], 0.03, WOOD);
      else limb(g, [[held[0] - W(sitting ? 0.05 : 0), 0.02], [held[0] + W(sitting ? 0.06 : 0.01), held[1] + W(0.6)]], 0.03, WOOD);
      oval(g, held, W(0.044), W(0.044), SKIN);
    }
    if (carries === 'cane') {
      if (leaping) limb(g, [[hand[0], hand[1]], [hand[0] + W(0.2), hand[1] + W(0.55)]], 0.028, WOOD);
      else if (pose === 5) limb(g, [[hand[0], hand[1] - W(0.1)], [hand[0] + (back ? 1 : -1) * W(0.22), hand[1] + W(0.5)]], 0.028, WOOD);
      else limb(g, [[hand[0], hand[1] + W(0.03)], [hand[0] + (back ? 1 : -1) * W(-0.03), 0.02]], 0.028, WOOD);
    }
  };

  // ---- Back to front. From either side the figure's left is the nearer.
  drawCarried(false);
  drawArm(farArm, false);
  drawLeg(farLeg);
  drawLeg(nearLeg);
  drawBody();
  if (look.over?.kind === 'cape') {
    drawArm(nearArm, pose === 5);
    drawCape();
    drawHead();
    oval(g, nearArm.hand, W(0.044), W(0.044), SKIN);
  } else if (carries === 'pole') {
    // (The pole lies on the far shoulder, behind the head, and the far hand steadies it.)
    if (pose < 3) drawCarried(true);
    if (pose < 3) oval(g, farArm.hand, W(0.044), W(0.044), SKIN);
    drawHead();
    if (pose >= 3) drawCarried(true);
    drawArm(nearArm, pose === 5);
    if (pose === 3) oval(g, nearArm.hand, W(0.044), W(0.044), SKIN);
  } else {
    drawHead();
    drawCarried(true);
    drawArm(nearArm, pose === 5);
  }
  if (look.over?.kind === 'cape') {
    // (What a hand holds is drawn over the hand's arm, and the hand over that.)
    drawCarried(true);
    oval(g, nearArm.hand, W(0.044), W(0.044), SKIN);
  }
}
