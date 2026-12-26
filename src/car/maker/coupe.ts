import * as THREE from 'three';
import { curve, ease, facing, settle, together, within, type Skin, type V3 } from './skin';
import { back, beside, chain, from, joint, round, seen, Sheet, STUFF, VIEWS, type Path, type Side, type Stuff } from './sheet';

/**
 * The coupe, traced from the owner's model sheet (art/reference/car/sheet.jpg). Everything here is read off that
 * drawing: a side view gives (z, y), the front and back views (x, y). The sheet has no view from above, so how far the
 * nose and the roof draw in is an estimate between the other three.
 */

// ---- Its shape.
/** Half its width by height, amidships: the sill, the tuck above it, the widest of the door, the shoulder. */
const SIDE = curve([[0.1, 0.853], [0.2, 0.855], [0.3, 0.857], [0.42, 0.866], [0.55, 0.877], [0.66, 0.879], [0.75, 0.866], [0.83, 0.828], [0.92, 0.766], [1.02, 0.68], [1.15, 0.55]]);
/** How much lower that shoulder sits, along the car: it falls with the bonnet and climbs a little to the tail. */
const SHOULDER = curve([[-2.2, -0.01], [-1.3, -0.03], [-0.5, -0.02], [0.2, 0], [0.8, 0.02], [1.277, 0.05], [1.8, 0.1], [2.2, 0.15]]);
const TAPER = curve([[-2.2, 0.018], [-1.3, 0.002], [-0.3, 0], [0.6, 0.001], [1.277, 0.004], [2.2, 0.02]]);
const sideX = (z: number, y: number): number => SIDE(y + SHOULDER(z) * ease(y, 0.6, 0.86)) - TAPER(z);
/** How far the nose and the tail reach beyond their axles, by height. */
const NOSE = curve([[0.12, 0.872], [0.2, 0.876], [0.28, 0.872], [0.38, 0.884], [0.47, 0.897], [0.55, 0.893], [0.62, 0.862], [0.68, 0.822], [0.76, 0.76], [0.9, 0.64]]);
const TAIL = curve([[0.15, 0.79], [0.25, 0.835], [0.35, 0.885], [0.45, 0.925], [0.54, 0.941], [0.605, 0.932], [0.65, 0.878], [0.7, 0.858], [0.8, 0.848], [0.9, 0.836], [1.0, 0.818], [1.1, 0.79]]);
export const AXLE = 1.277;
/** Along its middle: the bonnet and the tail's deck (between them it runs on out of sight, under the cabin), and the glass and roof. */
const DECK = curve([[-2.4, 0.9], [-2.1, 0.974], [-1.75, 1.018], [-1.2, 1.045], [-0.4, 1.05], [0.3, 1.01], [0.8, 0.976], [1.05, 0.95], [1.3, 0.915], [1.55, 0.866], [1.8, 0.796], [2, 0.713], [2.2, 0.6]]);
const DECK_ROUND = curve([[-2.2, 0.07], [-1.6, 0.06], [-0.5, 0.06], [0.3, 0.1], [0.7, 0.098], [1, 0.08], [1.3, 0.057], [1.8, 0.03], [2.2, 0.03]]);
const ROOF = curve([[-2.12, 0.62], [-2.02, 0.82], [-1.9, 0.965], [-1.76, 1.04], [-1.44, 1.18], [-1.1, 1.3], [-0.75, 1.376], [-0.38, 1.395], [-0.08, 1.38], [0.15, 1.322], [0.4, 1.198], [0.65, 1.054], [0.83, 0.945], [1, 0.84]]);
const ROOF_ROUND = curve([[-1.9, 0.19], [-1.5, 0.19], [-1.1, 0.155], [-0.5, 0.115], [0, 0.14], [0.2, 0.21], [0.45, 0.28], [0.7, 0.3], [0.9, 0.3]]);
/** How far the cabin's sides stand out, leaning in as they go up; and how they draw in to the front and the tail. */
const CABIN = curve([[0.2, 0.66], [0.55, 0.76], [0.85, 0.792], [0.95, 0.75], [1.05, 0.702], [1.15, 0.65], [1.25, 0.594], [1.4, 0.5]]);
const CABIN_IN = curve([[-2.0, 0.17], [-1.7, 0.1], [-1.3, 0.035], [-0.9, 0.006], [-0.4, 0], [0.1, 0], [0.5, 0.012], [0.9, 0.05]]);
const HAUNCH = curve([[-2, 0.05], [-1.6, 0.05], [-1.2, 0.07], [-0.8, 0.045], [-0.3, 0.03], [0.3, 0.03], [0.9, 0.02]]);

/** What a kit may do to the skin: move its side, its nose or its tail out, at a place. */
export interface Moved {
  side?: (z: number, y: number) => number;
  nose?: (x: number, y: number) => number;
  tail?: (x: number, y: number) => number;
}
export function skinOf(moved: Moved = {}): Skin {
  return (x0, y, z) => {
    const x = Math.abs(x0);
    const end = z > 0 ? 1 : -1;
    const dz = Math.max(0, z * end - AXLE);
    // (Under the lamps the corners of the tail draw in as they go down.)
    let wide = sideX(z, y) - (z < 0 ? 0.06 * ease(-z, 1.5, 2.2) * (1 - ease(y, 0.15, 0.55)) : 0);
    if (moved.side) wide += moved.side(z, y);
    let low = x / wide;
    if (dz > 0) {
      let long = end > 0 ? NOSE(y) : TAIL(y);
      if (end > 0 && moved.nose) long += moved.nose(x, y);
      if (end < 0 && moved.tail) long += moved.tail(x, y);
      const n = end > 0 ? 3.5 : 5.4;
      low = (low ** n + (dz / long) ** n) ** (1 / n);
    }
    const tub = within((low - 1) * 0.86, (y - DECK(z) + DECK_ROUND(z) * x * x) * 0.97, 0.05);
    const cabin = within(within((x - CABIN(y) + CABIN_IN(z)) * 0.88, (y - ROOF(z) + ROOF_ROUND(z) * x * x) * 0.92, 0.055), 0.75 - y, 0.02);
    return together(tub, cabin, HAUNCH(z));
  };
}
export const SKIN = skinOf();

// ---- Its joints: every line of the drawing, as one curve on that shape.
const { side: S, front: F, back: B, top: T } = seen(SKIN);
export const topAt = T;
const on = (...through: V3[]): Path => joint(SKIN, through);
/** Where a path crosses from one side of something to the other, it is cut in two. */
export function part(path: Path, where: (p: V3) => number): [Path, Path] {
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [where(path[i - 1]), where(path[i])];
    if (a === 0 || a * b < 0) {
      const t = a / (a - b);
      const [p, q] = [path[i - 1], path[i]];
      const at: V3 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      return [chain(path.slice(0, i), [at]), chain([at], path.slice(i))];
    }
  }
  throw new Error('That path never crosses there');
}
export const last = (p: Path): V3 => p[p.length - 1];
/** An arch, seen from the side: from one height to another, over the wheel. `way` 1 begins at the side of the nose. */
export const ARCH = { y: 0.362, r: 0.402 };
export function arch(axle: number, y0: number, way0: number, y1: number, way1: number, r = ARCH.r, side = S): Path {
  let a0 = Math.atan2(y0 - ARCH.y, way0 * Math.sqrt(r * r - (y0 - ARCH.y) ** 2));
  if (way0 < 0 && a0 < 0) a0 += Math.PI * 2;
  let a1 = Math.atan2(y1 - ARCH.y, way1 * Math.sqrt(r * r - (y1 - ARCH.y) ** 2));
  if (way1 < 0 && a1 < 0) a1 += Math.PI * 2;
  const many = Math.max(3, Math.ceil((Math.abs(a1 - a0) * r) / (side === S ? 0.022 : 0.012)));
  return Array.from({ length: many + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / many; return side(axle + Math.cos(a) * r, ARCH.y + Math.sin(a) * r); });
}
export const along = (axle: number, y: number, way: number): number => axle + way * Math.sqrt(ARCH.r ** 2 - (y - ARCH.y) ** 2);

export const LEVEL = { nose: 0.66, wing: 0.569, crease: 0.438, tail: 0.668, boot: 0.759, sill: 0.16, chin: 0.163, hem: 0.25, quarter: 0.235 };
// The front.
const lidTop = on(F(0.422, LEVEL.nose), F(0.4215, 0.7), F(0.4225, 0.735), F(0.428, 0.753), F(0.446, 0.764), F(0.5, 0.765), F(0.6, 0.761), F(0.717, 0.752));
const lidOut = on(F(0.717, 0.752), F(0.704, 0.7), F(0.69, LEVEL.nose));
const lidFoot = on(F(0.69, LEVEL.nose), F(0.684, 0.638), F(0.67, 0.622), F(0.645, 0.6155), F(0.56, 0.614), F(0.47, 0.6145), F(0.443, 0.617), F(0.428, 0.629), F(0.4225, 0.645), F(0.422, LEVEL.nose));
const noseLine = on(F(0, LEVEL.nose), F(0.14, LEVEL.nose), F(0.28, LEVEL.nose), F(0.422, LEVEL.nose));
const bonnetSide = on(F(0.717, 0.752), T(0.7215, 1.5), T(0.72, 1.25), T(0.713, 0.98), T(0.694, 0.72));
const bonnetBack = on(T(0, 0.862), T(0.3, 0.846), T(0.55, 0.79), T(0.694, 0.72));
const wingDrop = on(F(0.69, LEVEL.nose), F(0.735, 0.651), F(0.77, 0.625), F(0.79, 0.598), F(0.8, LEVEL.wing));
const wingFoot = on(last(wingDrop), S(1.74, LEVEL.wing), S(along(AXLE, LEVEL.wing, 1), LEVEL.wing));
const chin = on(F(0, LEVEL.chin), F(0.3, LEVEL.chin), F(0.55, LEVEL.chin), F(0.72, LEVEL.chin), F(0.8, LEVEL.chin), S(along(AXLE, LEVEL.chin, 1), LEVEL.chin));
// The glass.
const screenFoot = on(T(0, 0.822), T(0.3, 0.805), T(0.55, 0.735), T(0.682, 0.65));
const screenSide = on(last(screenFoot), F(0.645, 1.06), F(0.6, 1.166), F(0.556, 1.25));
const screenTop = on(F(0.556, 1.25), F(0.538, 1.281), F(0.512, 1.303), F(0.47, 1.315), F(0.3, 1.327), F(0, 1.333));
const rearTop = on(B(0, 1.327), B(0.3, 1.322), B(0.47, 1.31), B(0.515, 1.296), B(0.545, 1.272), B(0.566, 1.24));
const rearSide = on(B(0.566, 1.24), B(0.605, 1.166), B(0.64, 1.088), B(0.657, 1.036));
const rearFoot = on(last(rearSide), T(0.55, -1.703), T(0.32, -1.744), T(0, -1.757));
/** Round the side windows: from the foot of the windscreen's pillar over the top, round the back, and along the belt again. */
const frame = on(
  S(0.53, 0.912), S(0.341, 1.05), S(0.153, 1.198), S(0.06, 1.252), S(-0.04, 1.285), S(-0.22, 1.309), S(-0.47, 1.31), S(-0.72, 1.288), S(-0.91, 1.236), S(-1.055, 1.163), S(-1.125, 1.102), S(-1.142, 1.058), S(-1.118, 1.012), S(-1.05, 0.983),
  S(-0.9, 0.969), S(-0.6, 0.954), S(-0.04, 0.931), S(0.53, 0.912)
);
const [frameOver, frameBack] = part(frame, (p) => (p[2] < 0 && p[1] < 1.03 ? -1 : 1) * 1);
/** (No line is drawn where this one runs: the roof goes over into the side.) */
const spine = on(T(0, -0.985), T(0, -0.5), T(0, 0.092));
spine[0] = rearTop[0];
spine[spine.length - 1] = last(screenTop);
const seamQuarter = on(last(frameOver), S(-1.35, 1.022), last(rearSide));
const belt = frameBack;
const [framePillar, frameTop] = part(frameOver, (p) => p[1] - 1.252);
const seamPillar = on(F(0.556, 1.25), last(framePillar));
/** The same, a finger's breadth further in: where the glass begins. */
const glassRing: Path = (() => {
  const inner = beside(SKIN, frame, -0.02);
  // (At the front, where the two edges meet in a point, they cross; the ring is cut off there.)
  for (let i = 0; i < 40; i++) {
    for (let j = inner.length - 2; j > inner.length - 40; j--) {
      const [a, b, c, d] = [inner[i], inner[i + 1], inner[j], inner[j + 1]];
      const by = (b[2] - a[2]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[2] - c[2]);
      const s = ((c[2] - a[2]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[2] - c[2])) / by;
      const t = ((c[2] - a[2]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[2] - a[2])) / by;
      if (s >= 0 && s <= 1 && t >= 0 && t <= 1) {
        const at: V3 = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
        return chain([at], inner.slice(i + 1, j + 1), [at]);
      }
    }
  }
  return inner;
})();
/** The pillar between the two side windows leans back a little: its front and its back edge. */
const pillarAt = (z: number) => (p: V3) => p[2] - z + (p[1] - 0.95) * 0.12;
const cutRing = (z: number): { front: Path; behind: Path; up: Path } => {
  const [over, rest] = part(glassRing, pillarAt(z));
  const [round_, under] = part(rest.slice(1), (p) => -pillarAt(z)(p));
  const up = on(last(round_), [(last(round_)[0] + last(over)[0]) / 2, (last(round_)[1] + last(over)[1]) / 2, (last(round_)[2] + last(over)[2]) / 2], last(over));
  return { front: chain(under, over), behind: chain([last(over)], round_), up };
};
const postFront = cutRing(-0.602);
const postBack = cutRing(-0.655);
// The door.
const doorFront = on(S(0.572, 0.909), S(0.622, 0.86), S(0.655, 0.785), S(0.668, 0.69), S(0.668, 0.56), S(0.661, 0.45), S(0.645, 0.375), S(0.605, 0.32), S(0.535, 0.302));
const doorFoot = on(last(doorFront), S(0.2, 0.302), S(-0.41, 0.302));
const doorBack = on(last(doorFoot), S(-0.487, 0.316), S(-0.54, 0.358), S(-0.588, 0.44), S(-0.634, 0.59), S(-0.659, 0.73), S(-0.665, 0.83), S(-0.65, 0.91), S(-0.632, 0.9555));
const doorTop = on(S(0.53, 0.912), S(0.572, 0.909));
const beltDoor = part(belt, (p) => p[2] + 0.632);
beltDoor[0][beltDoor[0].length - 1] = beltDoor[1][0] = last(doorBack);
const [doorFrontUp, doorFrontLow] = part(doorFront, (p) => p[1] - LEVEL.crease);
const [doorBackLow, doorBackUp] = part(doorBack, (p) => p[1] - LEVEL.crease);
const creaseFront = on(S(along(AXLE, LEVEL.crease, -1), LEVEL.crease), last(doorFrontUp));
const creaseBack = on(last(doorBackLow), S(along(-AXLE, LEVEL.crease, 1), LEVEL.crease));
const sill = on(S(along(AXLE, LEVEL.sill, -1), LEVEL.sill), S(0.55, LEVEL.sill + 0.01), S(-0.5, LEVEL.sill + 0.01), S(along(-AXLE, LEVEL.sill, 1), LEVEL.sill));
// The tail.
const lampUp = on(B(0.363, LEVEL.boot), B(0.369, 0.797), B(0.387, 0.828), B(0.418, 0.851), B(0.46, 0.861), B(0.55, 0.863), B(0.632, 0.8625));
const lampOut = on(B(0.632, 0.8625), B(0.7, 0.86), B(0.745, 0.85), B(0.776, 0.825), B(0.791, 0.775), B(0.799, 0.715), B(0.8, 0.668));
const lampLow = on(B(0.8, 0.668), B(0.7, 0.665), B(0.55, 0.664), B(0.46, 0.665), B(0.416, 0.678), B(0.385, 0.703), B(0.368, 0.732), B(0.363, LEVEL.boot));
const bootSide = on(last(rearSide), T(0.655, -1.78), B(0.643, 0.925), B(0.632, 0.8625));
const bootLine = on(B(0, LEVEL.boot), B(0.2, LEVEL.boot), B(0.363, LEVEL.boot));
/** The bumper's upper joint has no line of its own across the back: it is the boot's lower edge, then the lamps' inner side and foot. */
const tailTop = chain(bootLine, back(lampLow));
// (From the lamp's outer corner it runs on round the car's, level, to the rear wheel, as the front one's does.)
const tailSide = on(last(tailTop), S(-1.8, LEVEL.tail), S(along(-AXLE, LEVEL.tail, -1), LEVEL.tail));
const hem = on(B(0, LEVEL.hem), B(0.3, LEVEL.hem), B(0.58, LEVEL.hem), S(-1.972, 0.252));
const quarterHem = on(last(hem), S(-1.8, 0.242), S(along(-AXLE, LEVEL.quarter, -1), LEVEL.quarter));
/** Not joints: where two panels that look like one meet, with no line. */
const seamWing = chain([last(bonnetBack)], on(last(screenFoot), T(0.715, 0.59), S(0.53, 0.912)));

// ---- Its parts.
/** The pieces that move by themselves, and the rest. */
export const PIECES = ['shell', 'left', 'right', 'leftGlass', 'rightGlass', 'bonnet', 'boot', 'roof'] as const;
export type Piece = (typeof PIECES)[number];
export type Pieces = Record<Piece, Sheet>;
/** Lines of ink: round glass and openings, along a joint, and where the drawing has only a crease. */
export const INK = { bold: 0.011, joint: 0.0068, fine: 0.0042 };

export const LOOK = { front: from([0.62, 0.55, 0.42]), rear: from([0.6, 0.45, -0.5]), over: from([0.25, 1, 0.12]), boot: from([0, 0.75, -0.7]), screen: from([0, 0.8, 0.6]), window: from([0, 0.9, -0.44]), nose: round(0.95, 1), tail: round(-1.1, -1) };
const paint = { skin: SKIN, as: STUFF.paint };
/** The same where the car turns fast, at its nose and its tail: cut finer, or the edge of a shadow is ragged there. */
export const FINE: [number, number] = [0.035, 0.022];
export const closed = (path: Path): Path => [...path, path[0]];
export const ring = (view: (x: number, y: number) => V3, x: number, y: number, r: number, many = 28): Path => Array.from({ length: many }, (_, i) => { const a = (i / many) * Math.PI * 2; return view(x + Math.cos(a) * r, y + Math.sin(a) * r); });

/** An edge turned in, so that it has thickness: a strip going `by` from it, which looks `way`. */
export const drop = (path: Path, deep: number): Path => path.map((p) => { const n = facing(SKIN, p); return [p[0] - n[0] * deep, p[1] - n[1] * deep, p[2] - n[2] * deep]; });
export function turnIn(sheet: Sheet, path: Path, by: V3, way: V3, as: Stuff = STUFF.dark, sides?: Side[]): void {
  sheet.strip(path, path.map((p): V3 => [Math.max(0, p[0] + by[0]), p[1] + by[1], p[2] + by[2]]), { skin: SKIN, as, sides }, () => way, 1, true);
}
/** The same, all along a wheel's arch. (With ink: seen from the end of the car, the edge of a wide arch is the outline.) */
export function lip(sheet: Sheet, path: Path, axle: number, deep = 0.12): void {
  const middle = (path.length - 1) / 2;
  sheet.strip(path, path.map((p): V3 => [p[0] - deep, p[1], p[2]]), { skin: SKIN, as: STUFF.dark }, (t) => { const p = path[Math.round(t * middle * 2)]; const [dy, dz] = [ARCH.y - p[1], axle - p[2]]; const far = Math.hypot(dy, dz); return [0, dy / far, dz / far]; }, 1, true);
}

/** The round tail lamps: how far out their middles are, how high, how big. */
export const LAMP = { inner: 0.463, outer: 0.68, high: 0.76, radius: 0.07 };

/** What never changes, whatever is bolted to the car. */
export function fixed({ shell, left, right, leftGlass, rightGlass, boot, roof }: Pieces): void {
  const glass = { skin: SKIN, as: STUFF.glass, cell: [0.09, 0.07] as [number, number] };
  // The windscreen, its pillars, and the dark strip at its foot.
  shell.panel(chain(screenFoot, screenSide, screenTop), LOOK.screen, glass);
  shell.panel(chain(screenFoot, back(bonnetBack)), VIEWS.top, { skin: SKIN, as: STUFF.frame });
  shell.panel(chain(screenSide, seamPillar, back(framePillar), back(seamWing).slice(0, -1)), LOOK.front, paint);
  shell.line(chain(screenFoot, screenSide), SKIN, INK.bold);
  // The roof, with everything behind the windscreen and over the belt.
  const [one, two] = [chain(postFront.front, back(postFront.up)), chain(postBack.behind, postBack.up)];
  roof.panel(chain(rearTop, rearSide, rearFoot), LOOK.window, glass);
  roof.panel(chain(back(screenTop), seamPillar, frameTop, seamQuarter, back(rearSide), back(rearTop), spine), LOOK.over, paint);
  roof.panel(frame, VIEWS.side, { skin: SKIN, as: STUFF.frame }, [one, two]);
  roof.panel(two, VIEWS.side, glass);
  for (const line of [chain(rearTop, rearSide, rearFoot), screenTop, frame]) roof.line(line, SKIN, INK.bold);
  roof.line(closed(two), SKIN, INK.fine);
  // The doors.
  const handle = on(S(-0.405, 0.8), S(-0.408, 0.825), S(-0.43, 0.839), S(-0.48, 0.845), S(-0.54, 0.846), S(-0.568, 0.838), S(-0.577, 0.81), S(-0.572, 0.782), S(-0.55, 0.769), S(-0.48, 0.767), S(-0.43, 0.77), S(-0.41, 0.78), S(-0.405, 0.8));
  const grip = on(S(-0.417, 0.797), S(-0.45, 0.8), S(-0.515, 0.801), S(-0.543, 0.797), S(-0.54, 0.785), S(-0.515, 0.778), S(-0.45, 0.779), S(-0.425, 0.785), S(-0.417, 0.797));
  for (const [s, door, pane] of [[1, left, leftGlass], [-1, right, rightGlass]] as Array<[Side, Sheet, Sheet]>) {
    pane.panel(one, VIEWS.side, { ...glass, sides: [s] });
    pane.line(closed(one), SKIN, INK.fine, [s]);
    door.panel(chain(doorTop, doorFront, doorFoot, doorBack, beltDoor[1]), VIEWS.side, { ...paint, sides: [s] });
    door.panel(grip, VIEWS.side, { skin: SKIN, as: STUFF.shade, sides: [s], deep: -0.001 });
    door.line(chain(doorFront, doorFoot, doorBack), SKIN, INK.joint, [s]);
    door.line(handle, SKIN, INK.joint, [s]);
  }
  // The boot's lid and the lamps. (Between the lamps the bumper goes up to the lid.)
  boot.panel(chain(back(rearFoot), bootSide, back(lampUp), back(bootLine)), LOOK.boot, paint);
  boot.line(bootSide, SKIN, INK.joint);
  boot.line(bootLine, SKIN, INK.joint);
  shell.panel(chain(lampUp, lampOut, lampLow), VIEWS.back, { skin: SKIN, as: STUFF.lamp });
  shell.line(chain(lampUp, lampOut, lampLow), SKIN, INK.bold);
  for (const x of [LAMP.inner, LAMP.outer]) {
    for (const [r, as, deep] of [[LAMP.radius, STUFF.red, -0.001], [LAMP.radius * 0.48, STUFF.redCore, -0.002]] as const) {
      const disc = ring(B, x, LAMP.high, r);
      shell.panel(disc, VIEWS.back, { skin: SKIN, as, deep });
      shell.line(closed(disc), SKIN, r === LAMP.radius ? INK.bold : INK.fine, undefined, deep);
    }
  }
  const mark = on(B(0.594, 0.72), B(0.594, 0.796), B(0.589, 0.801), B(0.557, 0.801), B(0.552, 0.796), B(0.552, 0.72), B(0.557, 0.715), B(0.589, 0.715), B(0.594, 0.72));
  shell.panel(mark, VIEWS.back, { skin: SKIN, as: STUFF.amber, deep: -0.001 });
  shell.line(mark, SKIN, INK.joint);
  // What is under it, and the dark inside the arches.
  const half: Array<[number, number]> = [[0.4, 2.02], [0.72, 1.72], [0.5, 1.7], [0.5, 0.86], [0.76, 0.8], [0.76, -0.8], [0.5, -0.86], [0.5, -1.7], [0.7, -1.74], [0.6, -1.98]];
  const floor = new THREE.Shape([...half, ...[...half].reverse().map(([x, z]): [number, number] => [-x, z])].map(([x, z]) => new THREE.Vector2(x, -z)));
  shell.solid(new THREE.ExtrudeGeometry(floor, { depth: 0.05, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 0.236, 0), STUFF.dark);
  for (const s of [1, -1]) {
    for (const z of [AXLE, -AXLE]) {
      const r = ARCH.r + 0.012;
      // (Down to the body's own lower edge at each end, or the light under the car shows between.)
      const hem = (y: number): number => Math.asin((y - ARCH.y) / r);
      const [a0, a1] = z > 0 ? [hem(LEVEL.chin + 0.004), Math.PI - hem(LEVEL.sill + 0.004)] : [hem(LEVEL.sill + 0.004), Math.PI - hem(LEVEL.quarter + 0.004)];
      const round = (t: number): number => a0 + (a1 - a0) * t;
      const over = Array.from({ length: 29 }, (_, i): V3 => [0.79, ARCH.y + Math.sin(round(i / 28)) * r, z + Math.cos(round(i / 28)) * r]);
      if (s > 0) shell.strip(over, over.map((p): V3 => [0.48, p[1], p[2]]), { skin: SKIN, as: STUFF.dark }, (t) => [0, -Math.sin(round(t)), -Math.cos(round(t))]);
      // (Its end, flat at the foot: a whole round would hang out under the car.)
      const end = new THREE.Shape(over.map(([, y, along]) => new THREE.Vector2((z - along) * s, y - ARCH.y)));
      shell.solid(new THREE.ShapeGeometry(end).rotateY((s * Math.PI) / 2).translate(s * 0.485, ARCH.y, z), STUFF.dark);
    }
  }
}

/**
 * The body that the changeable parts are cut from. Wide arches swell the body itself, and whatever stands next to them
 * is cut from the same swollen shape, so any bumper meets any arch along the same joint. `lay` puts one of the car's
 * joints on it.
 */
export interface Body {
  skin: Skin;
  arches: string;
  /** How far the arches stand out at the front and at the rear, metres. */
  out: readonly [number, number];
  S: typeof S;
  F: typeof F;
  B: typeof B;
  on(...through: V3[]): Path;
  lay(path: Path): Path;
}
/** The swelling over the wheels, for each kind of arch that has one: how far it stands out, front and rear. */
const FLARES: Record<string, readonly [number, number]> = { box: [0.046, 0.06], gt: [0.074, 0.09], flare: [0.024, 0.032], bolted: [0.034, 0.04], smith: [0.036, 0.042] };
/** Arches that are something bolted on over the swollen body: what of, and what with. */
const BANDS: Record<string, { as: Stuff; stud: Stuff }> = { bolted: { as: STUFF.frame, stud: STUFF.steel }, smith: { as: STUFF.iron, stud: STUFF.brass } };
/** Has the swelling an edge to draw? A soft one has none: it only fills out what is there. */
export const edged = (b: Body, end: 0 | 1): boolean => !!b.out[end] && b.arches !== 'flare';
/** How far out from the wheel's middle it begins, and where it has come all the way out: it is gone before the door, the lamps and the tail. */
export const FLARE = { from: 0.592, to: 0.44, further: 0.16 };
export const flareOf = ([front, rear]: readonly [number, number]) => (z: number, y: number): number => {
  const [axle, out] = z > 0 ? [AXLE, front] : [-AXLE, rear];
  if (!out) return 0;
  // (Toward the car's ends there is more room for it to die away in.)
  const far = Math.hypot(z - axle, y - ARCH.y);
  const from = FLARE.from + FLARE.further * Math.max(0, ((z - axle) * Math.sign(axle)) / (far || 1)) ** 2;
  return out * (1 - ease(far, FLARE.to, from)) * (1 - ease(y, 0.62, 0.89));
};
const bodies = new Map<string, Body>();
export function bodyOf(arches: string): Body {
  const had = bodies.get(arches);
  if (had) return had;
  const out = FLARES[arches] ?? [0, 0];
  const plainly = !FLARES[arches];
  const skin = plainly ? SKIN : skinOf({ side: flareOf(out) });
  const views = plainly ? { side: S, front: F, back: B } : seen(skin);
  // (Where it swells a joint needs a place every half centimetre: the panels on its two sides are cut in different views, and
  // between two places far apart each would bulge in its own way and leave a crack.)
  const lay = (path: Path): Path => {
    const off = path.map((p) => Math.abs(skin(...p)) >= 1e-5);
    return path.flatMap((p, i): Path => {
      const own = off[i] ? views.side(p[2], p[1]) : p;
      const next = path[i + 1];
      if (!next || !(off[i] || off[i + 1])) return [own];
      const many = Math.ceil(Math.hypot(next[0] - p[0], next[1] - p[1], next[2] - p[2]) / 0.005);
      return [own, ...Array.from({ length: many - 1 }, (_, k): V3 => { const t = (k + 1) / many; return views.side(p[2] + (next[2] - p[2]) * t, p[1] + (next[1] - p[1]) * t); })];
    });
  };
  const body: Body = { skin, arches, out, S: views.side, F: views.front, B: views.back, on: (...through) => joint(skin, through), lay: plainly ? (path) => path : lay };
  // (Straight out sideways: seen from the side, a joint runs just as it does on the plain car.)
  bodies.set(arches, body);
  return body;
}
/** All the joints a changeable part may meet. */
export const JOINTS = { noseLine, lidTop, bonnetBack, lidFoot, lidOut, wingDrop, wingFoot, chin, bonnetSide, seamWing, doorTop, doorFrontUp, doorFrontLow, doorFoot, doorBackLow, doorBackUp, beltBack: beltDoor[0], creaseFront, creaseBack, sill, seamQuarter, bootSide, lampOut, tailTop, tailSide, hem, quarterHem };
/** The same car's joints, on that body. */
const laid = new Map<Body, typeof JOINTS>();
export function jointsOn(b: Body): typeof JOINTS {
  const had = laid.get(b);
  if (had) return had;
  const all = Object.fromEntries(Object.entries(JOINTS).map(([name, path]) => [name, b.lay(path)])) as typeof JOINTS;
  laid.set(b, all);
  return all;
}

/** How far from the wheel's middle the edge of a swelling is drawn, how wide, and how far off the skin (so that it is one line over every joint). */
export const CREASE = 0.492;
export const EDGE = { wide: 0.0055, off: -0.0015 };
/** The edge of the swelling round a wheel, from one height to another; `way` as for an arch. */
export function swell(b: Body, axle: number, y0: number, way0: number, y1: number, way1: number): Path {
  return b.on(...arch(axle, y0, way0, y1, way1, CREASE, b.S).filter((_, i, all) => i % 3 === 0 || i === all.length - 1));
}
/** A small round head of a bolt or a rivet, lying on the skin at `p`. */
export function stud(sheet: Sheet, skin: Skin, p: V3, r: number, as: Stuff, off = 0.002): void {
  const n = facing(skin, p);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n));
  for (const [size, by, of] of [[r + 0.0035, off, STUFF.dark], [r, off + 0.002, as]] as const) {
    const disc = new THREE.CircleGeometry(size, 10).applyQuaternion(turn).translate(p[0] + n[0] * by, p[1] + n[1] * by, p[2] + n[2] * by);
    for (const s of p[0] < 0.001 ? [false] : [false, true]) sheet.solid(disc, of, s, false);
  }
}
/** A stretch of a band that is bolted on round a wheel, from the arch to the edge of the swelling. It lies over any joint in its way. */
export function band(sheet: Sheet, b: Body, axle: number, y0: number, way0: number, y1: number, way1: number): void {
  const kind = BANDS[b.arches];
  if (!kind) return;
  const HIGH = -0.006;
  const [outer, inner, middle] = [CREASE, ARCH.r, (CREASE + ARCH.r) / 2].map((r) => arch(axle, y0, way0, y1, way1, r, b.S));
  sheet.panel(chain(outer, back(inner)), VIEWS.side, { skin: b.skin, as: kind.as, cell: FINE, deep: HIGH });
  // (Its thickness, on the side of the wheel: or the paint under it shows there.)
  const off = (by: number): Path => inner.map((p) => { const n = facing(b.skin, p); return [p[0] - n[0] * by, p[1] - n[1] * by, p[2] - n[2] * by]; });
  sheet.strip(off(HIGH), off(0.004).map((p): V3 => { const far = Math.hypot(ARCH.y - p[1], axle - p[2]); return [p[0], p[1] + ((ARCH.y - p[1]) / far) * 0.002, p[2] + ((axle - p[2]) / far) * 0.002]; }), { skin: b.skin, as: STUFF.dark }, (t) => { const p = inner[Math.round(t * (inner.length - 1))]; const far = Math.hypot(ARCH.y - p[1], axle - p[2]); return [0, (ARCH.y - p[1]) / far, (axle - p[2]) / far]; });
  sheet.line(outer, b.skin, INK.joint, undefined, HIGH - 0.0012);
  sheet.line(inner, b.skin, INK.bold, undefined, HIGH - 0.0012);
  const EVERY = Math.PI / 9;
  const turn = (p: V3) => (Math.atan2(p[1] - ARCH.y, p[2] - axle) + Math.PI * 2.5) % (Math.PI * 2);
  for (let i = 1; i < middle.length; i++) {
    const [u, v] = [turn(middle[i - 1]) / EVERY, turn(middle[i]) / EVERY];
    if (Math.floor(u) === Math.floor(v) || Math.abs(u - v) > 1) continue;
    const a = Math.floor(Math.max(u, v)) * EVERY - Math.PI * 2.5;
    const r = (CREASE + ARCH.r) / 2;
    // (None half over the edge at its foot.)
    if (ARCH.y + Math.sin(a) * r < Math.min(y0, y1) + 0.018 && Math.min(y0, y1) < 0.3) continue;
    stud(sheet, b.skin, b.S(axle + Math.cos(a) * r, ARCH.y + Math.sin(a) * r), 0.0095, kind.stud, 0.009);
  }
}
/** It goes on over whatever stands beside the arch: down the bumper before the wheel, and down the skirt, each to its `foot`. */
export function swellNose(sheet: Sheet, b: Body, foot = LEVEL.chin): void {
  if (edged(b, 0)) sheet.line(swell(b, AXLE, LEVEL.wing, 1, foot + 0.01, 1), b.skin, EDGE.wide, undefined, EDGE.off);
  band(sheet, b, AXLE, LEVEL.wing, 1, foot, 1);
}
/** Where the rear bumper ends: its joint round the corner, and the stretch of the wheel's arch that is its own, down to `foot`. */
export function tailEnd(sheet: Sheet, b: Body, foot = LEVEL.quarter): Path {
  const j = jointsOn(b);
  const side = arch(-AXLE, LEVEL.tail, -1, foot, -1, ARCH.r, b.S);
  // (The joint stops at a swelling, whose edge runs on over it in one piece.)
  const stop = Math.sqrt(CREASE ** 2 - (LEVEL.tail - ARCH.y) ** 2);
  sheet.line(edged(b, 1) ? part(j.tailSide, (p) => -AXLE - p[2] - stop)[0] : j.tailSide, b.skin, INK.joint);
  sheet.line(side, b.skin, INK.joint, undefined, EDGE.off);
  lip(sheet, side, -AXLE, 0.12 + b.out[1]);
  if (edged(b, 1)) sheet.line(swell(b, -AXLE, LEVEL.tail, -1, foot + 0.004, -1), b.skin, EDGE.wide, undefined, EDGE.off);
  band(sheet, b, -AXLE, LEVEL.tail, -1, foot, -1);
  return side;
}
export function swellFoot(sheet: Sheet, b: Body, foot: number): void {
  if (edged(b, 0)) sheet.line(swell(b, AXLE, LEVEL.crease, -1, foot + 0.006, -1), b.skin, EDGE.wide, undefined, EDGE.off);
  if (edged(b, 1)) sheet.line(swell(b, -AXLE, LEVEL.crease, 1, foot + 0.006, 1), b.skin, EDGE.wide, undefined, EDGE.off);
  band(sheet, b, AXLE, LEVEL.crease, -1, foot, -1);
  band(sheet, b, -AXLE, LEVEL.crease, 1, foot, 1);
}

/** The parts that can be changed, as the car came with them. Each takes its place between the same joints. */
export type Slot = 'bonnet' | 'arches' | 'sides' | 'front' | 'rear' | 'wing' | 'exhaust' | 'mirrors' | 'lamps';
export type Make = (into: Pieces, body?: Body) => void;
export const OWN: Record<Slot, Make> = {
  bonnet({ bonnet }) {
    bonnet.panel(chain(noseLine, lidTop, bonnetSide, back(bonnetBack)), VIEWS.top, paint);
    bonnet.line(noseLine, SKIN, INK.joint);
    bonnet.line(bonnetSide, SKIN, INK.joint);
    bonnet.line(bonnetBack, SKIN, INK.bold);
  },
  /** The front wings, and the panels behind the doors that go round the rear wheels and the corners. */
  arches({ shell }, b = bodyOf('own')) {
    const { skin, S, F, B, on } = b;
    const j = jointsOn(b);
    const paint = { skin, as: STUFF.paint };
    const turning = { ...paint, cell: FINE };
    const over = arch(AXLE, LEVEL.wing, 1, LEVEL.crease, -1, ARCH.r, S);
    shell.panel(chain(j.bonnetSide, j.seamWing, j.doorTop, j.doorFrontUp, back(j.creaseFront), back(over), back(j.wingFoot), back(j.wingDrop), back(j.lidOut)), LOOK.front, paint);
    shell.line(chain(j.wingDrop, j.wingFoot), skin, INK.joint);
    const rear = arch(-AXLE, LEVEL.crease, 1, LEVEL.tail, -1, ARCH.r, S);
    shell.panel(chain(j.doorBackUp, back(j.beltBack), j.seamQuarter, j.bootSide, j.lampOut, j.tailSide, back(rear), back(j.creaseBack)), LOOK.rear, turning);
    for (const [path, axle] of [[over, AXLE], [rear, -AXLE]] as Array<[Path, number]>) {
      shell.line(path, skin, INK.joint);
      lip(shell, path, axle, 0.12 + (axle > 0 ? b.out[0] : b.out[1]));
    }
  },
  sides({ shell }, b = bodyOf('own')) {
    const { skin, S, F, B, on } = b;
    const j = jointsOn(b);
    const paint = { skin, as: STUFF.paint };
    const turning = { ...paint, cell: FINE };
    const [fore, aft] = [arch(AXLE, LEVEL.crease, -1, LEVEL.sill, -1, ARCH.r, S), arch(-AXLE, LEVEL.crease, 1, LEVEL.sill, 1, ARCH.r, S)];
    // (Its cells are as long as those of the arches: where the two meet, their corners meet, and no crack shows.)
    shell.panel(chain(j.creaseFront, j.doorFrontLow, j.doorFoot, j.doorBackLow, j.creaseBack, aft, back(j.sill), back(fore)), VIEWS.side, { ...paint, cell: [0.035, 0.035] });
    // (The skirt and the wings meet with no line: the side is one smooth panel from wheel to wheel.)
    for (const line of [fore, aft, j.sill]) shell.line(line, skin, INK.joint);
    swellFoot(shell, b, LEVEL.sill);
    shell.line(on(S(0.583, 0.303), S(0.583, 0.24), S(0.583, LEVEL.sill + 0.012)), skin, INK.fine);
    lip(shell, fore, AXLE, 0.12 + b.out[0]);
    lip(shell, aft, -AXLE, 0.12 + b.out[1]);
    turnIn(shell, j.sill, [-0.12, 0.03, 0], [0, -1, 0]);
  },
  front({ shell }, b = bodyOf('own')) {
    const { skin, S, F, B, on } = b;
    const j = jointsOn(b);
    const paint = { skin, as: STUFF.paint };
    const turning = { ...paint, cell: FINE };
    const side = arch(AXLE, LEVEL.wing, 1, LEVEL.chin, 1, ARCH.r, S);
    // The mouth is open: its edge, and a smaller one that much further in.
    const mouth = on(F(0, 0.412), F(0.2, 0.411), F(0.36, 0.408), F(0.392, 0.4), F(0.404, 0.375), F(0.396, 0.32), F(0.376, 0.262), F(0.346, 0.234), F(0.3, 0.226), F(0.15, 0.223), F(0, 0.222));
    const throat = on(F(0, 0.4), F(0.2, 0.399), F(0.345, 0.397), F(0.374, 0.389), F(0.384, 0.366), F(0.376, 0.322), F(0.356, 0.28), F(0.326, 0.262), F(0.285, 0.256), F(0.15, 0.253), F(0, 0.252));
    const pocket = on(F(0.44, 0.384), F(0.56, 0.392), F(0.68, 0.396), F(0.712, 0.39), F(0.722, 0.366), F(0.708, 0.316), F(0.675, 0.275), F(0.62, 0.257), F(0.54, 0.252), F(0.44, 0.246), F(0.437, 0.315), F(0.44, 0.384));
    const slot = on(F(0.575, 0.38), F(0.65, 0.384), F(0.69, 0.38), F(0.702, 0.36), F(0.69, 0.32), F(0.662, 0.288), F(0.62, 0.274), F(0.575, 0.272), F(0.572, 0.326), F(0.575, 0.38));
    shell.panel(chain(j.noseLine, back(j.lidFoot), j.wingDrop, j.wingFoot, side, back(j.chin), back(mouth)), LOOK.nose, turning, [pocket]);
    const sunk = { skin: skin, deep: 0.03 };
    for (const [edge, inner] of [[mouth, throat], [pocket, pocket]] as Array<[Path, Path]>) {
      const to = edge === inner ? drop(inner, sunk.deep) : drop(resample(inner, edge.length), sunk.deep);
      const middle: V3 = edge === mouth ? [0, 0.32, 2.1] : [0.57, 0.32, 2.0];
      shell.strip(edge, to, { skin: skin, as: STUFF.shade }, (t) => { const p = edge[Math.round(t * (edge.length - 1))]; const [x, y] = [middle[0] - p[0], middle[1] - p[1]]; const far = Math.hypot(x * 0.3, y) || 1; return [(x * 0.24) / far, (y * 0.8) / far, 0.6]; });
      shell.line(edge, skin, edge === mouth ? INK.joint : INK.bold);
    }
    shell.panel(throat, VIEWS.front, { ...sunk, as: STUFF.dark });
    shell.line(throat, skin, INK.bold, undefined, sunk.deep);
    shell.panel(pocket, VIEWS.front, { ...sunk, as: STUFF.shade });
    shell.panel(slot, VIEWS.front, { skin: skin, as: STUFF.dark, deep: sunk.deep - 0.002 });
    shell.line(slot, skin, INK.joint, undefined, sunk.deep - 0.002);
    for (const [r, as, deep] of [[0.047, STUFF.lens, 0.012], [0.024, STUFF.lensCore, 0.01]] as const) {
      const lamp = ring(F, 0.508, 0.322, r);
      shell.panel(lamp, VIEWS.front, { skin: skin, as, deep });
      if (r > 0.04) shell.line(closed(lamp), skin, INK.bold, undefined, deep);
    }
    // The lip along its foot.
    shell.line(on(F(0, 0.205), F(0.3, 0.208), F(0.52, 0.219), F(0.7, 0.236), S(1.76, 0.256), S(1.69, 0.262)), skin, INK.fine);
    shell.line(side, skin, INK.joint);
    swellNose(shell, b);
    shell.line(j.chin, skin, INK.joint);
    lip(shell, side, AXLE, 0.12 + b.out[0]);
    turnIn(shell, j.chin, [-0.02, 0.012, -0.1], [0, -1, 0]);
    plate(shell, 0.413, F(0, 0.413)[2] + 0.006, 1, -0.1);
  },
  rear({ shell }, b = bodyOf('own')) {
    const { skin, S, F, B, on } = b;
    const j = jointsOn(b);
    const paint = { skin, as: STUFF.paint };
    const turning = { ...paint, cell: FINE };
    // On the right its foot is cut away round the exhaust.
    const notch = on(B(0.395, LEVEL.hem), B(0.408, 0.285), B(0.43, 0.312), B(0.47, 0.322), B(0.565, 0.322), B(0.605, 0.312), B(0.628, 0.285), B(0.64, LEVEL.hem));
    const [near] = part(j.hem, (p) => p[0] - 0.395);
    const [, far] = part(j.hem, (p) => p[0] - 0.64);
    const foot = chain(near, notch, far);
    const side = tailEnd(shell, b);
    for (const [s, edge] of [[1, j.hem], [-1, foot]] as Array<[Side, Path]>) {
      shell.panel(chain(j.tailTop, j.tailSide, side, back(j.quarterHem), back(edge)), LOOK.tail, { ...turning, sides: [s] });
      shell.line(edge, skin, INK.joint, [s]);
      turnIn(shell, edge, [0, 0.008, 0.1], [0, -1, 0], STUFF.dark, [s]);
    }
    shell.line(j.quarterHem, skin, INK.joint);
    turnIn(shell, j.quarterHem, [-0.08, 0.01, 0], [0, -1, 0]);
    // The hollow the number plate sits in.
    const hollow = on(B(0, 0.514), B(0.17, 0.514), B(0.2, 0.509), B(0.215, 0.49), B(0.217, 0.44), B(0.208, 0.39), B(0.198, 0.362));
    shell.line(hollow, skin, INK.joint);
    plate(shell, 0.41, B(0, 0.41)[2] - 0.012, -1, 0.2);
  },
  mirrors(into) {
    mirror(into);
  },
  /** The lamps' lids belong to the body: they stay where they are when the bonnet opens. */
  lamps({ shell }) {
    shell.panel(LID, VIEWS.front, paint);
    shell.line(LID, SKIN, INK.bold);
    bucket(shell);
  },
  wing({ boot }) {
    wing(boot);
  },
  exhaust({ shell }) {
    for (const x of [-0.469, -0.566]) {
      const [y, z] = [0.268, -2.08];
      shell.solid(new THREE.CylinderGeometry(0.041, 0.041, 0.24, 24, 1, true).rotateX(Math.PI / 2).translate(x, y, z), STUFF.steel);
      shell.solid(new THREE.RingGeometry(0.032, 0.041, 24).rotateY(Math.PI).translate(x, y, z - 0.12), STUFF.steel);
      shell.solid(new THREE.CircleGeometry(0.033, 24).rotateY(Math.PI).translate(x, y, z - 0.112), STUFF.dark);
    }
    shell.solid(new THREE.CapsuleGeometry(0.085, 0.16, 6, 16).rotateZ(Math.PI / 2).scale(1, 0.8, 1.9).translate(-0.5, 0.25, -1.86), STUFF.under);
  },
};

// ---- The lamps that lift. The lid itself tips up on a hinge at its back edge, and under it hangs a black housing with the lamp in it.
const LID = chain(lidTop, lidOut, lidFoot);
const LID_MIDDLE: V3 = [0.565, 0.7, 1.95];
const HINGE = { y: 0.75, z: 1.8 };
/** How far up they go. */
export const RISE = { up: 25, sleepy: 13 };
/** Where the lamp is when it is up, in the body's metres (its left one). */
export const LAMP_UP: V3 = [0.56, 0.68, 2.08];
const tip = (degrees: number): THREE.Matrix4 =>
  new THREE.Matrix4().makeTranslation(0, HINGE.y, HINGE.z).multiply(new THREE.Matrix4().makeRotationX((-degrees * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(0, -HINGE.y, -HINGE.z));
/** Drawn in toward the middle of the lid by a part of the way, still on the skin. */
const drawnIn = (path: Path, by: number): Path => path.map((p) => settle(SKIN, [p[0] + (LID_MIDDLE[0] - p[0]) * by, p[1] + (LID_MIDDLE[1] - p[1]) * by, p[2] + (LID_MIDDLE[2] - p[2]) * by]));
const lowered = (path: Path, by: number): Path => path.map(([x, y, z]) => [x, y - by, z]);
/** A wall between two paths, that looks away from the middle of the lid (1) or toward it (-1). */
function wall(sheet: Sheet, one: Path, two: Path, as: Stuff, out: 1 | -1, ink = false): void {
  const looks = one.map((p, i): V3 => {
    const [a, b] = [one[Math.max(0, i - 1)], one[Math.min(one.length - 1, i + 1)]];
    const along = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const down = new THREE.Vector3(two[i][0] - p[0], two[i][1] - p[1], two[i][2] - p[2]);
    const n = along.cross(down).normalize();
    const away = n.x * (p[0] - LID_MIDDLE[0]) + n.z * (p[2] - LID_MIDDLE[2]) >= 0 ? out : -out;
    return [n.x * away, n.y * away, n.z * away];
  });
  sheet.strip(one, two, { skin: SKIN, as }, (t) => looks[Math.round(t * (one.length - 1))], 1, ink);
}
/** The side of the lamp's box that shows when the bonnet is open. */
function bucket(sheet: Sheet): void {
  wall(sheet, lidTop, lowered(lidTop, 0.2), STUFF.paint, 1);
}
/** The hole the lid leaves, the dark in it, and the painted side of the lamp's box: what stays where it is while the lamp moves. */
function lampHole(shell: Sheet): void {
  shell.line(LID, SKIN, INK.bold);
  wall(shell, LID, drop(LID, 0.07), STUFF.dark, -1);
  shell.panel(LID, VIEWS.front, { skin: SKIN, as: STUFF.dark, deep: 0.07 });
  bucket(shell);
}
/**
 * The lid and what hangs under it, made as it is when it is right up. The lamp is let into the housing: the housing's
 * face goes round it, a bright frame leads in, and the glass lies at the bottom. All of it bends as the housing does,
 * so no corner of a flat lamp comes out of it. `set` is how far the housing stands back from the lid's front edge.
 */
function lampPod(set: number, glass: Stuff, core: Stuff): Sheet {
  const up = tip(RISE.up);
  const raised = (path: Path): Path => path.map((p) => new THREE.Vector3(...p).applyMatrix4(up).toArray() as V3);
  const lid = new Sheet();
  lid.panel(LID, VIEWS.front, { ...paint, inlaid: true });
  lid.line(LID, SKIN, INK.bold);
  const pod = lid.turned(up);
  const side = chain(lidTop, lidOut);
  wall(pod, raised(side), lowered(drawnIn(side, 0.05), 0.14), STUFF.paint, 1, true);
  const top = raised(drawnIn(lidFoot, 0.06)).map(([x, y, z]): V3 => [x, y - 0.008, z - set]);
  const foot = lowered(drawnIn(lidFoot, 0.1), 0.14).map(([x, y, z]): V3 => [x, y, z - set + 0.022]);
  pod.strip(raised(lidFoot), top, { skin: SKIN, as: STUFF.dark }, () => [0, -1, 0]);
  // A place on the housing's face: how far along it, how high, and how far in.
  const MANY = 48;
  const [over, under] = [resample(top, MANY + 1), resample(foot, MANY + 1)];
  const between = (path: Path, u: number): V3 => {
    const at = Math.min(MANY - 1e-6, Math.max(0, u * MANY));
    const i = Math.floor(at);
    return [0, 1, 2].map((n) => path[i][n] + (path[i + 1][n] - path[i][n]) * (at - i)) as V3;
  };
  const looks = (u: number): V3 => {
    const [a, b] = [between(over, Math.max(0, u - 0.06)), between(over, Math.min(1, u + 0.06))];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const long = Math.hypot(dx, dz) || 1;
    const way = dx < 0 ? 1 : -1;
    return [(way * dz) / long, 0, (-way * dx) / long];
  };
  const place = (u: number, y: number, deep: number): V3 => {
    const [a, b, n] = [between(over, u), between(under, u), looks(u)];
    const t = Math.min(1, Math.max(0, (a[1] - y) / (a[1] - b[1])));
    return [a[0] + (b[0] - a[0]) * t - n[0] * deep, Math.max(b[1], Math.min(a[1], y)), a[2] + (b[2] - a[2]) * t - n[2] * deep];
  };
  /** How far along the face it is `x` from the middle of the car. */
  const reach = (x: number): number => {
    let best = 0;
    for (let i = 0; i <= 200; i++) if (Math.abs(between(over, i / 200)[0] - x) < Math.abs(between(over, best)[0] - x)) best = i / 200;
    return best;
  };
  const [u0, u1] = [reach(HEAD.out), reach(HEAD.in)];
  const long = Math.hypot(between(over, u1)[0] - between(over, u0)[0], between(over, u1)[2] - between(over, u0)[2]);
  const [middle, half] = [(u0 + u1) / 2, (u1 - u0) / 2];
  const [y, high] = [(HEAD.low + HEAD.high) / 2, (HEAD.high - HEAD.low) / 2];
  /** Round the lamp, its corners rounded, drawn in by `by` metres and laid `deep` in. */
  const ROUND = 40;
  const ringAt = (k: number, by: number, corner: number): [number, number] => {
    const [w, h, r] = [long / 2 - by, high - by, Math.max(0.003, corner - by)];
    // (A quarter at a time: a few places round the corner, and one in the middle of each side.)
    const quarter = ROUND / 4;
    const [q, n] = [Math.floor(k / quarter) % 4, k % quarter];
    const [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][q];
    const t = q % 2 ? quarter - n : n;
    if (t === 0) return [sx * w, 0];
    if (t === quarter) return [0, sy * h];
    const a = ((t - 1) / (quarter - 2)) * (Math.PI / 2);
    return [sx * (w - r + Math.cos(a) * r), sy * (h - r + Math.sin(a) * r)];
  };
  const ring = (by: number, deep: number, corner = 0.02, wide = 1): Path =>
    Array.from({ length: ROUND + 1 }, (_, k) => { const [x, h] = ringAt(k, by, corner); return place(middle + ((x * wide) / (long / 2)) * half, y + h, deep); });
  const facingOut = (t: number): V3 => looks(middle + (ringAt(Math.round(t * ROUND), 0, 0.02)[0] / (long / 2)) * half);
  const lay = (one: Path, two: Path, as: Stuff): void => pod.strip(one, two, { skin: SKIN, as }, facingOut);
  // The housing's face: the whole of it, less the lamp.
  const edge = Array.from({ length: ROUND + 1 }, (_, k): V3 => {
    const [x, h] = ringAt(k, 0, 0.02);
    const [px, py] = [x / (long / 2), h / high];
    const m = 1 / Math.max(Math.abs(px), Math.abs(py));
    return place(middle + px * m * half * 1.02, y + (py * m > 0.99 ? 1 : py * m < -0.99 ? -1 : py * m) * (Math.abs(py * m) > 0.99 ? 1 : high), 0);
  });
  lay(edge, ring(0, 0), STUFF.dark);
  for (const [from, to] of [[0, u0 + half * 0.03], [u1 - half * 0.03, 1]]) {
    const some = Array.from({ length: 9 }, (_, i) => from + ((to - from) * i) / 8);
    pod.strip(some.map((u) => place(u, 9, 0)), some.map((u) => place(u, -9, 0)), { skin: SKIN, as: STUFF.dark }, (t) => looks(from + (to - from) * t));
  }
  // In it: the frame, a dark line, the glass, and the bright of the bulb.
  lay(ring(0.001, 0.001), ring(0.0085, 0.013), STUFF.steel);
  lay(ring(0.0085, 0.013), ring(0.0115, 0.0135), STUFF.dark);
  const heart = Array.from({ length: ROUND + 1 }, () => place(middle, y, 0.0135));
  lay(ring(0.0115, 0.0135), ring(0.018, 0.0135, 0.02, 0.42), glass);
  lay(ring(0.018, 0.0135, 0.02, 0.42), heart, core);
  return pod;
}
/** Where the glass is in the housing when it is up: across, from the car's middle, and in height. */
const HEAD = { in: 0.468, out: 0.65, low: 0.632, high: 0.728 };
const pods = new Map<string, Sheet>();
/** The lamps up, `degrees` of the way: it is one thing, turned about its hinge. */
export function popUp({ shell }: Pieces, degrees: number, glass: Stuff = STUFF.lens, core: Stuff = STUFF.lensCore): void {
  lampHole(shell);
  // (Further back if it is not right up, or it would come through the nose.)
  const set = degrees >= RISE.up ? 0.022 : 0.05;
  const id = `${set}/${glass.colour.getHex()}`;
  const pod = pods.get(id) ?? lampPod(set, glass, core);
  pods.set(id, pod);
  shell.add(degrees === RISE.up ? pod : pod.turned(tip(degrees - RISE.up)));
}
/** Where the left lamp is when it is `degrees` up. */
export const lampAt = (degrees: number): V3 => new THREE.Vector3(...LAMP_UP).applyMatrix4(tip(degrees - RISE.up)).toArray() as V3;

/** A scoop that grows out of the bonnet: over the engine, its mouth to the front. */
function scoop({ bonnet }: Pieces): void {
  OWN.bonnet({ bonnet } as Pieces);
  const top = seen(SKIN).top;
  const [ROWS, ACROSS] = [14, 14];
  const [mouth, tail, tall] = [1.5, 0.98, 0.062];
  const soft = (t: number): number => t * t * (3 - 2 * t);
  /** A place on it: `v` from the mouth back, `u` from the middle out, `by` how much smaller, `inside` how far into the mouth. */
  const spot = (u: number, v: number, by = 0, inside = 0): V3 => {
    const a = (u * Math.PI) / 2;
    const [wide, high] = [0.2 - 0.045 * soft(v) - by, tall * (1 - soft(v)) + 0.0025];
    const x = wide * Math.sin(a) ** 0.42;
    const z = mouth - (mouth - tail) * v - 0.045 * (x / 0.2) ** 2 * (1 - v) - inside;
    const on = top(x, z);
    return [u === 0 ? 0 : x, on[1] + Math.max(by && u < 1 ? by * 0.9 : 0.0005, (high - by) * Math.max(0, Math.cos(a)) ** 0.42 - (u === 1 && !by ? 0.002 : 0)), z];
  };
  const row = (v: number, by = 0, inside = 0): Path => Array.from({ length: ACROSS + 1 }, (_, i) => spot(i / ACROSS, v, by, inside));
  const at: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= ROWS; r++) for (const p of row(r / ROWS)) at.push(...p);
  for (let r = 0; r < ROWS; r++) {
    for (let i = 0; i < ACROSS; i++) {
      const k = r * (ACROSS + 1) + i;
      index.push(k, k + 1, k + ACROSS + 1, k + 1, k + ACROSS + 2, k + ACROSS + 1);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  const n = shape.getAttribute('normal');
  // (Its two halves meet along the middle without a crease.)
  for (let r = 0; r <= ROWS; r++) { const k = r * (ACROSS + 1); const long = Math.hypot(n.getY(k), n.getZ(k)); n.setXYZ(k, 0, n.getY(k) / long, n.getZ(k) / long); }
  for (const s of [false, true]) bonnet.solid(shape, STUFF.paint, s);
  // The mouth: a painted lip, and the dark behind it.
  const [lipOut, lipIn, deep] = [row(0), row(0, 0.009), row(0, 0.009, 0.05)];
  bonnet.strip(lipOut, lipIn, { skin: SKIN, as: STUFF.paint }, () => [0, 0, 1]);
  bonnet.strip(lipIn, deep, { skin: SKIN, as: STUFF.dark }, (t) => (t > 0.7 ? [-1, 0, 0] : [-0.3 * t, -1, 0]));
  bonnet.strip(deep, deep.map((p): V3 => [p[0], top(p[0], p[2])[1] + 0.001, p[2]]), { skin: SKIN, as: STUFF.dark }, () => [0, 0, 1]);
  const floor = lipIn.map((p): V3 => { const q = top(p[0], p[2]); return [q[0], q[1] + 0.0012, q[2]]; });
  bonnet.strip(floor, deep.map((p): V3 => { const q = top(p[0], p[2]); return [q[0], q[1] + 0.0012, q[2]]; }), { skin: SKIN, as: STUFF.dark }, () => [0, 1, 0]);
  bonnet.line(lipOut, SKIN, INK.joint, [1, -1], -0.002);
  bonnet.line(lipIn, SKIN, INK.fine, [1, -1], -0.002);
  bonnet.line(Array.from({ length: ROWS + 1 }, (_, r): V3 => { const p = spot(1, r / ROWS); return top(p[0], p[2]); }), SKIN, INK.joint);
  bonnet.line(row(1).map((p) => top(p[0], p[2])), SKIN, INK.fine);
}
/** What else there is to put in a slot, by the name it has in the garage. */
export const MORE: Partial<Record<Slot, Record<string, Make>>> = {
  bonnet: { scoop },
  lamps: {
    up: (into) => popUp(into, RISE.up),
    sleepy: (into) => popUp(into, RISE.sleepy),
    yellow: (into) => popUp(into, RISE.up, STUFF.yellow, STUFF.yellowCore),
  },
};

/**
 * How far out the middle of a wheel may stand before its tyre comes through the body: where the tyre goes up past the
 * arch's edge it has to be inside the wing. `drop` is how far the body has been let down over it, `lean` how far its top
 * leans in, radians, `half` half the tyre's width.
 */
const room = new Map<string, number>();
export function roomFor(front: boolean, drop: number, lean: number, half: number, arches = 'own'): number {
  const body = bodyOf(arches);
  const id = [body.out.some(Boolean) ? arches : 'own', front, drop.toFixed(3), lean.toFixed(3), half.toFixed(4)].join();
  const had = room.get(id);
  if (had !== undefined) return had;
  const axle = front ? AXLE : -AXLE;
  const RADIUS = 0.366;
  let most = Infinity;
  for (const [r, t] of [[RADIUS - 0.045, 1], [RADIUS - 0.026, 0.95], [RADIUS - 0.011, 0.86], [RADIUS, 0.55]]) {
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI;
      const [x, y, z] = [t * half, r * Math.sin(a), r * Math.cos(a)];
      const up = RADIUS + x * Math.sin(lean) + y * Math.cos(lean) + drop;
      if (Math.hypot(up - ARCH.y, z) < ARCH.r - 0.012 || up < LEVEL.sill) continue;
      most = Math.min(most, body.S(axle + z, up)[0] - 0.016 - (x * Math.cos(lean) - y * Math.sin(lean)));
    }
  }
  room.set(id, most);
  return most;
}

/** A path of as many places as another, evenly laid. */
export function resample(path: Path, many: number): Path {
  const far = [0];
  for (let i = 1; i < path.length; i++) far.push(far[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
  return Array.from({ length: many }, (_, k) => {
    const at = (far[far.length - 1] * k) / (many - 1);
    let i = 1;
    while (i < far.length - 1 && far[i] < at) i++;
    const t = (at - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return [0, 1, 2].map((n) => path[i - 1][n] + (path[i][n] - path[i - 1][n]) * t) as V3;
  });
}
const [PLATE_SHADE, PLATE_LIT] = [new THREE.Color(0.44, 0.42, 0.50), new THREE.Color(1, 1, 1)];
const PLATE_EDGE: Stuff = { ...STUFF.plate, colour: new THREE.Color(0x8f918f) };
/** A number plate, flat, leaning by `lean`. */
export function plate(sheet: Sheet, y: number, z: number, end: 1 | -1, lean: number): void {
  const flat = new THREE.Shape();
  const [w, h, r] = [0.176, 0.091, 0.012];
  flat.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  const place = (g: THREE.BufferGeometry, deep: number) => g.translate(0, 0, deep).rotateX(-lean * end).rotateY(end > 0 ? 0 : Math.PI).translate(0, y, z);
  sheet.solid(place(new THREE.ExtrudeGeometry(flat, { depth: 0.012, bevelEnabled: false, curveSegments: 4 }).scale(1.03, 1.05, 1), 0), STUFF.dark);
  // (It hangs in a hollow: its upper edge is in the shade of what is over it. A pressed edge and two bolts, and nothing written.)
  const shaded = (p: V3): Stuff => ({ ...STUFF.plate, colour: STUFF.plate.colour.clone().multiply(PLATE_SHADE.clone().lerp(PLATE_LIT, Math.min(1, Math.max(0, (y + h - p[1]) / (1.5 * h))))) });
  sheet.solid(place(new THREE.ShapeGeometry(flat, 4), 0.0135), shaded);
  const rim = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector2(a * (w - 0.013), b * (h - 0.013))));
  rim.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(a * (w - 0.0175), b * (h - 0.0175)))));
  sheet.solid(place(new THREE.ShapeGeometry(rim), 0.0143), PLATE_EDGE, false, false);
  for (const s of [-1, 1]) sheet.solid(place(new THREE.CircleGeometry(0.009, 6).translate(s * 0.088, h - 0.032, 0), 0.0146), STUFF.frame, false, false);
}
/** A door mirror: a rounded box on a short foot, with its glass behind. */
function mirror({ left, right }: Pieces): void {
  const [cx, cy, cz] = [0.83, 1.007, 0.3];
  const [rx, ry, rz] = [0.08, 0.066, 0.085];
  const ball = new THREE.SphereGeometry(1, 28, 20);
  const at = ball.getAttribute('position');
  const n = ball.getAttribute('normal');
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const k = (Math.abs(x) ** 3.4 + Math.abs(y) ** 3 + Math.abs(z) ** 2.6) ** (-1 / 3);
    // (Flat behind, where the glass is, and a little smaller toward the car.)
    const flat = Math.max(z * k, -0.62);
    const slim = 1 - 0.14 * (0.5 - 0.5 * x * k);
    at.setXYZ(i, cx + x * k * rx, cy + y * k * ry * slim + (x * k) * 0.006, cz + flat * rz - x * k * 0.02);
    n.setXYZ(i, x, y, z);
  }
  ball.computeVertexNormals();
  const pane = new THREE.Shape(Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const k = (Math.abs(c) ** 3.4 + Math.abs(s) ** 3) ** (-1 / 3); return new THREE.Vector2(c * k * 0.066, s * k * 0.053); }));
  const paneAt = new THREE.ShapeGeometry(pane).rotateY(Math.PI).rotateY(0.245).translate(cx, cy, cz - 0.62 * rz - 0.004);
  const foot = new THREE.CylinderGeometry(0.018, 0.034, 0.13, 14).scale(1, 1, 1.5).rotateZ(-1.05).translate(0.765, 0.955, 0.33);
  for (const [s, door] of [[1, left], [-1, right]] as Array<[number, Sheet]>) {
    for (const [g, as] of [[ball, STUFF.paint], [paneAt, STUFF.mirror], [foot, STUFF.paint]] as Array<[THREE.BufferGeometry, Stuff]>) door.solid(g, as, s < 0);
  }
}
/** The wing the car came with: a blade across the boot on two feet, its ends bent down to the lid. */
function wing(boot: Sheet): void {
  const HALF = 0.695;
  const across = 48;
  // One slice of the blade, from its front edge over the top to the back and under it again: along, up.
  const slice: Array<[number, number]> = [[0, 0], [0.02, 0.014], [0.07, 0.02], [0.15, 0.022], [0.23, 0.023], [0.275, 0.026], [0.28, 0.021], [0.27, 0.008], [0.2, -0.002], [0.12, -0.008], [0.05, -0.011], [0.012, -0.008]];
  const grid: V3[][] = [];
  for (let i = 0; i <= across; i++) {
    const u = (i / across) * 2 - 1;
    const x = u * HALF;
    const down = ease(Math.abs(u), 0.72, 1.04);
    const y = 1.042 - 0.012 * u * u - 0.07 * down;
    const z = -1.842 + 0.045 * down - 0.02 * u * u;
    const thin = 1 - 0.75 * ease(Math.abs(u), 0.9, 1);
    grid.push(slice.map(([a, h]): V3 => [x, y + h * thin + a * 0.085 * (1 - down * 0.5), z - a * (1 - 0.1 * down)]));
  }
  const at: number[] = [];
  const index: number[] = [];
  const m = slice.length;
  for (const row of grid) for (const p of row) at.push(...p);
  for (let i = 0; i < across; i++) for (let j = 0; j < m; j++) {
    const [a, b, c, d] = [i * m + j, i * m + ((j + 1) % m), (i + 1) * m + j, (i + 1) * m + ((j + 1) % m)];
    index.push(a, c, b, b, c, d);
  }
  for (const [row, turn] of [[0, 1], [across, -1]]) for (let j = 1; j + 1 < m; j++) { const o = row * m; if (turn > 0) index.push(o, o + j, o + j + 1); else index.push(o, o + j + 1, o + j); }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  blade.setIndex(index);
  blade.computeVertexNormals();
  boot.solid(blade, STUFF.paint);
  for (const s of [1, -1]) boot.solid(new THREE.CylinderGeometry(0.5, 0.56, 0.09, 18).scale(0.036, 1, 0.13).translate(s * 0.345, 1.0, -1.95), STUFF.paint);
}
