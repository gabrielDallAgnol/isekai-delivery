import * as THREE from 'three';
import { arch, ARCH, AXLE, bodyOf, closed, CREASE, EDGE, FINE, flareOf, INK, jointsOn, last, LEVEL, lip, LOOK, MORE, part, plate, ring, skinOf, swell, swellFoot, swellNose, turnIn, along, type Body, type Make, type Slot } from './coupe';
import { back, beside, chain, joint, seen, Sheet, STUFF, VIEWS, type Path, type Stuff, type View } from './sheet';
import { ease, facing, settle, type Skin, type V3 } from './skin';

/**
 * The body kits of the car made of panels, each drawn from nothing on the car's own joints (docs/car.md). A bumper, a
 * skirt or an arch takes the place of the one the car came with and ends on the same lines, whatever stands beside it.
 *
 *   street  what the car has, and a lip hung under all of it: she looks like herself, lower
 *   broad   the body itself swells over the wheels; an open mouth, deep skirts, and black blades along the ground
 */

// ---- Things every kit is made of.
/** The same skin, `by` metres further out. */
const outside = (skin: Skin, by: number): Skin => (x, y, z) => skin(x, y, z) - by;
const lay = (skin: Skin, path: Path): Path => path.map((p) => settle(skin, p));
/** The same path at another height, on a skin. */
const at = (skin: Skin, path: Path, down: number | ((p: V3) => number)): Path => path.map((p) => {
  let q: V3 = [p[0], p[1] - (typeof down === 'number' ? down : down(p)), p[2]];
  // (Straight in or out, and not up or down the slope of the skin.)
  for (let i = 0; i < 4; i++) {
    const y = q[1];
    q = settle(skin, q);
    q = [q[0], y, q[2]];
  }
  return q;
});
/** One half of a car's end, from its middle line, closed over that line. */
const spread = (path: Path): number => {
  const middle = [0, 1, 2].map((n) => path.reduce((sum, p) => sum + p[n], 0) / path.length);
  return path.reduce((sum, p) => sum + Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]), 0);
};
/** A ring drawn in by `by` metres, still on the skin. What begins and ends on the car's middle line stays there. */
function inset(skin: Skin, path: Path, by: number, whole: boolean): Path {
  const [a, b] = [beside(skin, path, by, whole), beside(skin, path, -by, whole)];
  const inner = spread(a) < spread(b) ? a : b;
  return whole ? inner : inner.map((p, i): V3 => (i === 0 || i === inner.length - 1 ? settle(skin, [0, p[1], p[2]]) : p));
}
interface Hollow { deep: number; edge?: number; floor?: Stuff; bold?: boolean; way?: V3 }
/**
 * An opening: its edge leads in to a smaller one, and there is the dark (or whatever its floor is). `whole` if it is a
 * ring by itself, not one half of an opening across the middle. It gives the smaller edge.
 */
function hollow(sheet: Sheet, skin: Skin, edge: Path, view: View, whole: boolean, { deep, edge: wide = 0.014, floor = STUFF.dark, bold = true }: Hollow): Path {
  const inner = inset(skin, edge, wide, whole);
  const sunk = inner.map((p): V3 => { const n = facing(skin, p); return [p[0] - n[0] * deep, p[1] - n[1] * deep, p[2] - n[2] * deep]; });
  const middle = [0, 1, 2].map((n) => (whole || n ? edge.reduce((sum, p) => sum + p[n], 0) / edge.length : 0)) as V3;
  sheet.strip(edge, sunk, { skin, as: STUFF.shade }, (t) => {
    const p = edge[Math.round(t * (edge.length - 1))];
    const n = facing(skin, p);
    const to: V3 = [middle[0] - p[0], middle[1] - p[1], middle[2] - p[2]];
    const far = Math.hypot(...to) || 1;
    return [n[0] * 0.5 + (to[0] / far) * 0.8, n[1] * 0.5 + (to[1] / far) * 0.8, n[2] * 0.5 + (to[2] / far) * 0.8];
  });
  sheet.panel(inner, view, { skin, as: floor, deep });
  sheet.line(edge, skin, bold ? INK.bold : INK.joint);
  sheet.line(inner, skin, INK.fine, undefined, deep);
  return inner;
}
/** A lamp in a hollow. */
function lampIn(sheet: Sheet, skin: Skin, x: number, y: number, r: number, deep: number, F: Body['F']): void {
  for (const [size, as, by] of [[r, STUFF.lens, deep], [r * 0.52, STUFF.lensCore, deep - 0.002]] as const) {
    const disc = ring(F, x, y, size);
    sheet.panel(disc, VIEWS.front, { skin, as, deep: by });
    if (size === r) sheet.line(closed(disc), skin, INK.bold, undefined, by);
  }
}
interface Hung { out: number; down: number | ((p: V3) => number); as?: Stuff; view: View; under?: number; sides?: Array<1 | -1> }
/**
 * What hangs under an edge: a lip or a blade. It stands `out` from the body, with a narrow shelf on top where it does,
 * and is closed underneath and at both its ends.
 */
function hang(sheet: Sheet, skin: Skin, edge: Path, { out, down, as = STUFF.paint, view, under = 0.09, sides }: Hung): void {
  const wider = outside(skin, out);
  const middle = (path: Path): Path => path.map((p, i): V3 => (edge[i][0] === 0 ? [0, p[1], p[2]] : p));
  const top = middle(at(wider, edge, 0));
  /** Is this end beside a wheel (it is cut back at a slant there), or does it run into an opening across the car? */
  const ends = ([[0, 1], [edge.length - 1, edge.length - 2]] as const).filter(([i]) => edge[i][0] !== 0).map(([i, k]) => ({ i, k, wheel: Math.abs(edge[i][2] - edge[k][2]) > Math.abs(edge[i][0] - edge[k][0]) }));
  const foot = at(wider, middle(at(wider, edge, down)).map((p, i): V3 => {
    let z = p[2];
    for (const end of ends) if (end.wheel) z += Math.sign(edge[end.k][2] - edge[end.i][2]) * 0.03 * (1 - ease(Math.abs(edge[i][2] - edge[end.i][2]), 0, 0.12));
    return [p[0], p[1], z];
  }), 0).map((p, i): V3 => (edge[i][0] === 0 ? [0, p[1], p[2]] : p));
  sheet.strip(edge, top, { skin, as, sides }, () => [0, 1, 0]);
  sheet.panel(chain(top, back(foot)), view, { skin: wider, as, cell: FINE, sides });
  sheet.line(edge, skin, INK.joint, sides);
  // (Black on black needs no lines within it.)
  const drawn = as !== STUFF.dark;
  if (drawn) sheet.line(top, wider, INK.fine, sides);
  sheet.line(foot, wider, INK.joint, sides);
  // (Closed underneath, straight in from wherever it is.)
  const within = foot.map((p): V3 => { const n = facing(wider, p); const flat = Math.hypot(n[0], n[2]); return [Math.max(0, p[0] - (n[0] / flat) * under), p[1] + 0.01, p[2] - (n[2] / flat) * under]; });
  sheet.strip(foot, within, { skin, as: STUFF.dark, sides }, () => [0, -1, 0], 1, true);
  for (const { i, k, wheel } of ends) {
    const wall = [edge[i], top[i], foot[i]];
    const way: V3 = wheel ? [0, 0, Math.sign(edge[i][2] - edge[k][2])] : [Math.sign(edge[i][0] - edge[k][0]), 0, 0];
    sheet.strip(wall, wall.map((p): V3 => (wheel ? [p[0] - 0.06, p[1], p[2]] : [p[0], p[1], p[2] - Math.sign(p[2]) * 0.05])), { skin, as: STUFF.dark, sides }, () => way);
    if (drawn) sheet.line([top[i], foot[i]], wider, INK.joint, sides);
  }
}
const front = (b: Body) => ({ j: jointsOn(b), side: arch(AXLE, LEVEL.wing, 1, LEVEL.chin, 1, ARCH.r, b.S) });

// ---- Street.
const street: Partial<Record<Slot, Make>> = {
  front({ shell }, b = bodyOf('own')) {
    const { skin, F, S, on } = b;
    const { j, side } = front(b);
    // One long low mouth, its ends leaning out, and beside it a slot that leans the same way with the lamp in it.
    const mouth = on(F(0, 0.418), F(0.25, 0.417), F(0.44, 0.413), F(0.476, 0.405), F(0.486, 0.386), F(0.474, 0.34), F(0.446, 0.262), F(0.428, 0.234), F(0.396, 0.223), F(0.2, 0.219), F(0, 0.218));
    const slot = on(F(0.558, 0.4), F(0.64, 0.405), F(0.71, 0.401), F(0.737, 0.386), F(0.737, 0.352), F(0.715, 0.3), F(0.684, 0.262), F(0.645, 0.248), F(0.57, 0.241), F(0.518, 0.241), F(0.506, 0.256), F(0.516, 0.29), F(0.535, 0.36), F(0.542, 0.388), F(0.558, 0.4));
    shell.panel(chain(j.noseLine, back(j.lidFoot), j.wingDrop, j.wingFoot, side, back(j.chin), back(mouth)), LOOK.nose, { skin, as: STUFF.paint, cell: FINE }, [slot]);
    const throat = hollow(shell, skin, mouth, VIEWS.front, false, { deep: 0.04, edge: 0.016 });
    // (Two bars across it.)
    for (const y of [0.268, 0.31]) {
      const far = Math.max(...throat.filter((p) => Math.abs(p[1] - y) < 0.03).map((p) => p[0])) - 0.004;
      shell.line(on(F(0, y), F(far / 2, y), F(far, y)), skin, INK.joint, undefined, 0.036);
    }
    hollow(shell, skin, slot, VIEWS.front, true, { deep: 0.035, edge: 0.012 });
    lampIn(shell, skin, 0.588, 0.323, 0.045, 0.014, F);
    swellNose(shell, b);
    shell.line(side, skin, INK.joint);
    lip(shell, side, AXLE, 0.12 + b.out[0]);
    hang(shell, skin, j.chin, { out: 0.024, down: (p) => 0.036 + 0.014 * ease(p[0], 0.45, 0.8), view: LOOK.nose, under: 0.1 });
    plate(shell, 0.425, F(0, 0.425)[2] + 0.006, 1, -0.1);
  },
  sides({ shell }, b = bodyOf('own')) {
    const { skin, S, on } = b;
    const j = jointsOn(b);
    const [fore, aft] = [arch(AXLE, LEVEL.crease, -1, LEVEL.sill, -1, ARCH.r, S), arch(-AXLE, LEVEL.crease, 1, LEVEL.sill, 1, ARCH.r, S)];
    shell.panel(chain(j.creaseFront, j.doorFrontLow, j.doorFoot, j.doorBackLow, j.creaseBack, aft, back(j.sill), back(fore)), VIEWS.side, { skin, as: STUFF.paint });
    for (const line of [fore, aft]) shell.line(line, skin, INK.joint);
    swellFoot(shell, b, LEVEL.sill);
    lip(shell, fore, AXLE, 0.12 + b.out[0]);
    lip(shell, aft, -AXLE, 0.12 + b.out[1]);
    // (The skirt climbs a little to the rear wheel, and stands out more there.)
    shell.line(on(S(0.72, 0.232), S(0, 0.24), S(-0.72, 0.262)), skin, INK.fine);
    hang(shell, skin, back(j.sill), { out: 0.026, down: 0.05, view: VIEWS.side, under: 0.1 });
  },
  rear({ shell }, b = bodyOf('own')) {
    const { skin, B, S, on } = b;
    const j = jointsOn(b);
    // The middle of its foot is cut up into a low black opening with fins, where the exhaust comes out as well.
    const cut = on(B(0, 0.345), B(0.3, 0.345), B(0.56, 0.343), B(0.6, 0.336), B(0.626, 0.315), B(0.652, LEVEL.hem));
    const [, far] = part(j.hem, (p) => p[0] - 0.652);
    shell.panel(chain(j.tailTop, j.tailCut, back(far), back(cut)), LOOK.tail, { skin, as: STUFF.paint, cell: FINE });
    shell.line(j.tailTop, skin, INK.joint);
    shell.line(j.tailCut, skin, INK.joint);
    shell.line(cut, skin, INK.bold);
    tunnel(shell, skin, cut, 0.16, 0.19);
    for (const x of [0.13, 0.33]) fin(shell, x, 0.335, 0.185, -2.13, 0.2, STUFF.frame);
    // (What hangs under the car's corners, from the rear wheel round to the opening.)
    hang(shell, skin, chain(back(j.quarterHem), back(far)), { out: 0.022, down: (p) => 0.05 - 0.012 * ease(-p[2], 1.9, 2.1), view: LOOK.tail, under: 0.1 });
    plate(shell, 0.457, B(0, 0.457)[2] - 0.012, -1, 0.05);
  },
};
/** The dark under the tail: from an opening's upper edge in under the car, falling to `low`. */
function tunnel(sheet: Sheet, skin: Skin, cut: Path, low: number, deep: number): void {
  const inner = cut.map((p): V3 => [p[0] * 0.98, Math.max(low + 0.02, p[1] - 0.012), p[2] + 0.035]);
  sheet.strip(cut, inner, { skin, as: STUFF.dark }, () => [0, -0.4, -1]);
  const under = inner.map((p): V3 => [p[0], low, p[2] + deep]);
  sheet.strip(inner, under, { skin, as: STUFF.dark }, () => [0, -0.5, -1]);
}
/** An upright blade under the tail, or under the nose (`way` 1). */
function fin(sheet: Sheet, x: number, high: number, low: number, z: number, long: number, as: Stuff): void {
  const flat = new THREE.Shape([new THREE.Vector2(z + 0.012, high), new THREE.Vector2(z - 0.006, low + 0.03), new THREE.Vector2(z + 0.02, low), new THREE.Vector2(z + long, low), new THREE.Vector2(z + long, high - 0.06)]);
  const shape = new THREE.ExtrudeGeometry(flat, { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006).applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  // (Turned so, its faces look inward: they are wound the other way about.)
  const index = Array.from({ length: shape.getAttribute('position').count }, (_, i) => i);
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  shape.setIndex(index);
  const flatN = shape.toNonIndexed();
  flatN.computeVertexNormals();
  for (const s of [false, true]) sheet.solid(flatN, as, s);
}

// ---- Broad.
/** Wider where it has to be: the flares' own swelling, or a skirt's, whichever stands out more. */
const more = (a: number, b: number): number => 0.5 * (a + b + Math.sqrt((a - b) ** 2 + 0.0002)) - 0.00707;
const broad: Partial<Record<Slot, Make>> = {
  front({ shell }, b = bodyOf('own')) {
    const { j, side } = front(b);
    const flare = flareOf(b.out);
    // Its jaw comes forward, square, below the line of the lamps.
    const skin = skinOf({ side: flare, nose: (_, y) => 0.034 * (1 - ease(y, 0.45, 0.56)) });
    const body: Body = { ...b, skin, ...viewsOf({ ...b, skin }) };
    const { F, on } = body;
    const chin = at(skin, j.chin, 0);
    const mouth = on(F(0, 0.485), F(0.3, 0.484), F(0.44, 0.48), F(0.482, 0.47), F(0.498, 0.446), F(0.5, 0.35), F(0.494, 0.25), F(0.478, 0.222), F(0.444, 0.212), F(0.2, 0.209), F(0, 0.208));
    const slot = on(F(0.592, 0.492), F(0.66, 0.489), F(0.712, 0.478), F(0.734, 0.452), F(0.738, 0.36), F(0.73, 0.262), F(0.708, 0.232), F(0.66, 0.222), F(0.598, 0.219), F(0.574, 0.234), F(0.568, 0.35), F(0.572, 0.474), F(0.592, 0.492));
    shell.panel(chain(j.noseLine, back(j.lidFoot), j.wingDrop, j.wingFoot, side, back(chin), back(mouth)), LOOK.nose, { skin, as: STUFF.paint, cell: FINE }, [slot]);
    // Behind the mouth, the cooler: pale, with its ribs.
    hollow(shell, skin, mouth, VIEWS.front, false, { deep: 0.075, edge: 0.018 });
    const cooler = on(F(0, 0.442), F(0.2, 0.442), F(0.405, 0.44), F(0.418, 0.43), F(0.42, 0.35), F(0.418, 0.27), F(0.405, 0.26), F(0.2, 0.258), F(0, 0.258));
    shell.panel(cooler, VIEWS.front, { skin, as: STUFF.steel, deep: 0.06 });
    shell.line(cooler, skin, INK.joint, undefined, 0.06);
    for (let y = 0.283; y < 0.43; y += 0.025) shell.line(on(F(0, y), F(0.2, y), F(0.416, y)), skin, INK.fine, undefined, 0.059);
    hollow(shell, skin, slot, VIEWS.front, true, { deep: 0.04, edge: 0.013 });
    lampIn(shell, skin, 0.652, 0.418, 0.044, 0.016, F);
    shell.line(on(F(0.592, 0.345), F(0.65, 0.345), F(0.714, 0.345)), skin, INK.joint, undefined, 0.03);
    shell.line(side, skin, INK.joint);
    lip(shell, side, AXLE, 0.12 + b.out[0]);
    swellNose(shell, body);
    // A black blade along the ground.
    hang(shell, skin, chin, { out: 0.05, down: 0.026, as: STUFF.dark, view: LOOK.nose, under: 0.1 });
    plate(shell, 0.345, F(0, 0.345)[2] + 0.004, 1, -0.06);
  },
  sides({ shell }, b = bodyOf('own')) {
    const j = jointsOn(b);
    const flare = flareOf(b.out);
    // Below the doors it comes out as far as the arches do, and joins them.
    const skin = skinOf({ side: (z, y) => { const f = flare(z, y); return f + (more(f, 0.05) - f) * (1 - ease(y, 0.232, 0.292)); } });
    const { S, on } = viewsOf({ ...b, skin });
    const low = 0.14;
    const [fore, aft] = [arch(AXLE, LEVEL.crease, -1, low, -1, ARCH.r, S), arch(-AXLE, LEVEL.crease, 1, low, 1, ARCH.r, S)];
    const foot = on(last(fore), S(0.5, low), S(-0.5, low), last(aft));
    // (With a slot that feeds the rear brakes.)
    const slot = on(S(-0.5, 0.232), S(-0.66, 0.235), S(-0.757, 0.237), S(-0.775, 0.226), S(-0.768, 0.186), S(-0.752, 0.172), S(-0.62, 0.171), S(-0.55, 0.186), S(-0.49, 0.216), S(-0.485, 0.227), S(-0.5, 0.232));
    shell.panel(chain(j.creaseFront, j.doorFrontLow, j.doorFoot, j.doorBackLow, j.creaseBack, aft, back(foot), back(fore)), VIEWS.side, { skin, as: STUFF.paint, cell: [0.035, 0.018] }, [slot]);
    for (const line of [fore, aft]) shell.line(line, skin, INK.joint, undefined, -0.0015);
    skirtTop(shell, { ...b, skin, ...viewsOf({ ...b, skin }) }, 0.291);
    lip(shell, fore, AXLE, 0.18);
    lip(shell, aft, -AXLE, 0.18);
    hollow(shell, skin, slot, VIEWS.side, true, { deep: 0.03, edge: 0.007, bold: false });
    hang(shell, skin, back(foot), { out: 0.026, down: 0.024, as: STUFF.dark, view: VIEWS.side, under: 0.1 });
  },
  rear({ shell }, b = bodyOf('own')) {
    const j = jointsOn(b);
    const flare = flareOf(b.out);
    const skin = skinOf({ side: flare, tail: (x, y) => 0.03 * (1 - ease(y, 0.5, 0.63)) * (1 - ease(x, 0.5, 0.77)) });
    const { B, S, on } = viewsOf({ ...b, skin });
    const hem = at(skin, j.hem, 0);
    hem[hem.length - 1] = last(j.hem);
    const cut = on(B(0, 0.4), B(0.3, 0.4), B(0.56, 0.397), B(0.61, 0.388), B(0.64, 0.362), B(0.672, LEVEL.hem));
    const [, far] = part(hem, (p) => p[0] - 0.672);
    far[0] = last(cut);
    const slot = on(B(0.668, 0.545), B(0.715, 0.543), B(0.73, 0.532), B(0.733, 0.48), B(0.73, 0.408), B(0.717, 0.396), B(0.682, 0.396), B(0.668, 0.408), B(0.66, 0.46), B(0.655, 0.53), B(0.668, 0.545));
    shell.panel(chain(j.tailTop, j.tailCut, back(far), back(cut)), LOOK.tail, { skin, as: STUFF.paint, cell: FINE }, [slot]);
    hollow(shell, skin, slot, VIEWS.back, true, { deep: 0.03, edge: 0.01 });
    for (const line of [j.tailTop, j.tailCut]) shell.line(line, skin, INK.joint);
    shell.line(cut, skin, INK.bold);
    tunnel(shell, skin, cut, 0.17, 0.3);
    for (const x of [0.13, 0.27, 0.39]) fin(shell, x, 0.39, 0.165, -2.17, 0.3, STUFF.frame);
    hang(shell, skin, chain(back(j.quarterHem), back(far)), { out: 0.03, down: 0.03, as: STUFF.dark, view: LOOK.tail, under: 0.1 });
    plate(shell, 0.5, B(0, 0.5)[2] - 0.012, -1, 0.0);
  },
};
/** A body's own ways of being looked at, for one part that has a skin of its own. */
function viewsOf(b: Body): Pick<Body, 'S' | 'F' | 'B' | 'on'> {
  const made = bodySkins.get(b.skin) ?? madeViews(b.skin);
  bodySkins.set(b.skin, made);
  return made;
}
const bodySkins = new Map<Skin, Pick<Body, 'S' | 'F' | 'B' | 'on'>>();
/** Arches that swell: the wings and the panels behind the doors in one piece with them, and cut where air goes in and out. */
function wide(shell: Sheet, b: Body, holes: { front: Path[]; rear: Path[] }): void {
  const { skin, S } = b;
  const j = jointsOn(b);
  const paint = { skin, as: STUFF.paint, cell: FINE };
  const over = arch(AXLE, LEVEL.wing, 1, LEVEL.crease, -1, ARCH.r, S);
  const rear = arch(-AXLE, LEVEL.crease, 1, LEVEL.quarter, -1, ARCH.r, S);
  shell.panel(chain(j.bonnetSide, j.seamWing, j.doorTop, j.doorFrontUp, back(j.creaseFront), back(over), back(j.wingFoot), back(j.wingDrop), back(j.lidOut)), LOOK.front, paint, holes.front);
  shell.panel(chain(j.doorBackUp, back(j.beltBack), j.seamQuarter, j.bootSide, j.lampOut, j.lampDrop, j.tailCut, j.quarterHem, back(rear), back(j.creaseBack)), LOOK.rear, paint, holes.rear);
  for (const hole of [...holes.front, ...holes.rear]) hollow(shell, skin, hole, VIEWS.side, true, { deep: 0.035, edge: 0.008 });
  // (The joint of the bumper stops at the swelling, which runs on over it in one piece.)
  shell.line(chain(j.wingDrop, part(j.wingFoot, (p) => p[2] - AXLE - Math.sqrt(CREASE ** 2 - (LEVEL.wing - ARCH.y) ** 2))[0]), skin, INK.joint);
  shell.line(j.quarterHem, skin, INK.joint);
  turnIn(shell, j.quarterHem, [-0.08, 0.01, 0], [0, -1, 0]);
  for (const [path, axle, out] of [[over, AXLE, b.out[0]], [rear, -AXLE, b.out[1]]] as Array<[Path, number, number]>) {
    shell.line(path, skin, INK.bold, undefined, EDGE.off);
    lip(shell, path, axle, 0.12 + out);
  }
  // The one new line on the body: the edge of the swelling, from joint to joint.
  shell.line(swell(b, AXLE, LEVEL.wing, 1, LEVEL.crease, -1), skin, EDGE.wide, undefined, EDGE.off);
  shell.line(swell(b, -AXLE, LEVEL.crease, 1, LEVEL.quarter + 0.004, -1), skin, EDGE.wide, undefined, EDGE.off);
}
/** The arches of the Broad kit. (The openings lie against the edge of the swelling, and follow it round.) */
const box: Make = ({ shell }, b = bodyOf('box')) =>
  wide(shell, b, {
    front: [slotBy(b.on, b.S, AXLE, Math.PI - 0.6, Math.PI - 0.215, CREASE + 0.004, CREASE + 0.062)],
    rear: [slotBy(b.on, b.S, -AXLE, 0.6, 0.215, CREASE + 0.004, CREASE + 0.085)],
  });
/** The top of a skirt. Between wide arches it is one line with their edges, down the one, along, and up the other. */
function skirtTop(shell: Sheet, b: Body, high: number): void {
  const { S, on } = b;
  const ends = [b.out[0] ? swell(b, AXLE, LEVEL.crease, -1, high + 0.05, -1) : [S(along(AXLE, high, -1), high)], b.out[1] ? swell(b, -AXLE, LEVEL.crease, 1, high + 0.05, 1) : [S(along(-AXLE, high, 1), high)]];
  shell.line(on(...ends[0], S(b.out[0] ? 0.74 : 0.6, high), S(0.4, high), S(-0.4, high), S(b.out[1] ? -0.74 : -0.6, high), ...back(ends[1])), b.skin, EDGE.wide, undefined, EDGE.off);
}
/** An opening between two rounds about a wheel, its corners rounded and its outer edge a little shorter. */
function slotBy(on: Body['on'], S: Body['S'], axle: number, a0: number, a1: number, r0: number, r1: number): Path {
  const spot = (t: number, u: number): V3 => { const a = a0 + (a1 - a0) * t; const r = r0 + (r1 - r0) * u; return S(axle + Math.cos(a) * r, ARCH.y + Math.sin(a) * r); };
  const round: Array<[number, number]> = [[0.5, 0], [0.9, 0], [0.98, 0.06], [0.99, 0.25], [0.95, 0.78], [0.9, 0.95], [0.82, 1], [0.5, 1], [0.24, 1], [0.15, 0.95], [0.09, 0.78], [0.01, 0.25], [0.02, 0.06], [0.1, 0], [0.5, 0]];
  return on(...round.map(([t, u]) => spot(t, u)));
}
function madeViews(skin: Skin): Pick<Body, 'S' | 'F' | 'B' | 'on'> {
  const { side: S, front: F, back: B } = seen(skin);
  return { S, F, B, on: (...through) => joint(skin, through) };
}

/** Everything there is to put in a slot besides what the car came with, by the name it has in the garage. */
export const CHOICES: Partial<Record<Slot, Record<string, Make>>> = {
  ...MORE,
  front: { street: street.front!, broad: broad.front! },
  sides: { street: street.sides!, broad: broad.sides! },
  rear: { street: street.rear!, broad: broad.rear! },
  arches: { box },
};
