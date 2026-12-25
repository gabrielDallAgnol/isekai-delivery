import * as THREE from 'three';
import { arch, ARCH, AXLE, band, bodyOf, closed, CREASE, EDGE, edged, FINE, flareOf, INK, JOINTS, jointsOn, last, LEVEL, lip, LOOK, MORE, OWN, part, plate, resample, ring, SKIN, skinOf, stud, swell, swellFoot, swellNose, tailEnd, topAt, turnIn, along, type Body, type Make, type Slot } from './coupe';
import { back, beside, chain, joint, seen, Sheet, STUFF, VIEWS, type Path, type Stuff, type View } from './sheet';
import { ease, facing, settle, type Skin, type V3 } from './skin';

/**
 * The body kits of the car made of panels, each drawn from nothing on the car's own joints (docs/car.md). A bumper, a
 * skirt or an arch takes the place of the one the car came with and ends on the same lines, whatever stands beside it.
 *
 *   street  what the car has, and a lip hung under all of it: she looks like herself, lower
 *   broad   the body itself swells over the wheels; an open mouth, deep skirts, and black blades along the ground
 *   sport   the super sport: a racing car's body on the same joints, wider again, open wherever air wants to go, with a
 *           bonnet, a wing and an exhaust of its own
 *   pass    for going down a mountain: deep and smooth, softly fuller over the wheels, a black blade and fins behind
 *   trail   for bad roads: black bumpers that end higher up, plates against stones, tubes, spare lamps, bolted arches
 *   smith   beaten by the town's smith: plates of iron in the same joints, brass rivets, iron hoops round the wheels
 */

// ---- Things every kit is made of.
/** The same skin, `by` metres further out. */
const outside = (skin: Skin, by: number): Skin => (x, y, z) => skin(x, y, z) - by;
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
interface Hollow { deep: number; edge?: number; floor?: Stuff; wall?: Stuff; bold?: boolean; way?: V3 }
/**
 * An opening: its edge leads in to a smaller one, and there is the dark (or whatever its floor is). `whole` if it is a
 * ring by itself, not one half of an opening across the middle. It gives the smaller edge.
 */
function hollow(sheet: Sheet, skin: Skin, edge: Path, view: View, whole: boolean, { deep, edge: wide = 0.014, floor = STUFF.dark, wall = STUFF.shade, bold = true }: Hollow): Path {
  const inner = inset(skin, edge, wide, whole);
  const sunk = inner.map((p): V3 => { const n = facing(skin, p); return [p[0] - n[0] * deep, p[1] - n[1] * deep, p[2] - n[2] * deep]; });
  const middle = [0, 1, 2].map((n) => (whole || n ? edge.reduce((sum, p) => sum + p[n], 0) / edge.length : 0)) as V3;
  sheet.strip(edge, sunk, { skin, as: wall }, (t) => {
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
    const side = tailEnd(shell, b);
    shell.panel(chain(j.tailTop, j.tailSide, side, back(j.quarterHem), back(far), back(cut)), LOOK.tail, { skin, as: STUFF.paint, cell: FINE });
    shell.line(j.tailTop, skin, INK.joint);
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
    skirtTop(shell, { ...b, skin, ...viewsOf({ ...b, skin }) }, 0.291, low);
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
    const side = tailEnd(shell, b);
    shell.panel(chain(j.tailTop, j.tailSide, side, back(j.quarterHem), back(far), back(cut)), LOOK.tail, { skin, as: STUFF.paint, cell: FINE }, [slot]);
    hollow(shell, skin, slot, VIEWS.back, true, { deep: 0.03, edge: 0.01 });
    shell.line(j.tailTop, skin, INK.joint);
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
  const rear = arch(-AXLE, LEVEL.crease, 1, LEVEL.tail, -1, ARCH.r, S);
  shell.panel(chain(j.bonnetSide, j.seamWing, j.doorTop, j.doorFrontUp, back(j.creaseFront), back(over), back(j.wingFoot), back(j.wingDrop), back(j.lidOut)), LOOK.front, paint, holes.front);
  shell.panel(chain(j.doorBackUp, back(j.beltBack), j.seamQuarter, j.bootSide, j.lampOut, j.lampDrop, j.tailSide, back(rear), back(j.creaseBack)), LOOK.rear, paint, holes.rear);
  for (const hole of [...holes.front, ...holes.rear]) hollow(shell, skin, hole, VIEWS.side, true, { deep: 0.035, edge: 0.008 });
  // (The joint of the bumper stops at the swelling, which runs on over it in one piece.)
  shell.line(chain(j.wingDrop, part(j.wingFoot, (p) => p[2] - AXLE - Math.sqrt(CREASE ** 2 - (LEVEL.wing - ARCH.y) ** 2))[0]), skin, INK.joint);
  for (const [path, axle, out] of [[over, AXLE, b.out[0]], [rear, -AXLE, b.out[1]]] as Array<[Path, number, number]>) {
    shell.line(path, skin, INK.bold, undefined, EDGE.off);
    lip(shell, path, axle, 0.12 + out);
  }
  // The one new line on the body: the edge of the swelling, from joint to joint.
  shell.line(swell(b, AXLE, LEVEL.wing, 1, LEVEL.crease, -1), skin, EDGE.wide, undefined, EDGE.off);
  shell.line(swell(b, -AXLE, LEVEL.crease, 1, LEVEL.tail, -1), skin, EDGE.wide, undefined, EDGE.off);
}
/** The arches of the Broad kit. (The openings lie against the edge of the swelling, and follow it round.) */
const box: Make = ({ shell }, b = bodyOf('box')) =>
  wide(shell, b, {
    front: [slotBy(b.on, b.S, AXLE, Math.PI - 0.6, Math.PI - 0.215, CREASE + 0.004, CREASE + 0.062)],
    rear: [slotBy(b.on, b.S, -AXLE, 0.6, 0.215, CREASE + 0.004, CREASE + 0.085)],
  });
/** The top of a skirt. Between wide arches it is one line with their edges, down the one, along, and up the other. */
function skirtTop(shell: Sheet, b: Body, high: number, low: number): void {
  const { S, on } = b;
  const ends = [edged(b, 0) ? swell(b, AXLE, LEVEL.crease, -1, high + 0.05, -1) : [S(along(AXLE, high, -1), high)], edged(b, 1) ? swell(b, -AXLE, LEVEL.crease, 1, high + 0.05, 1) : [S(along(-AXLE, high, 1), high)]];
  shell.line(on(...ends[0], S(edged(b, 0) ? 0.74 : 0.6, high), S(0.4, high), S(-0.4, high), S(edged(b, 1) ? -0.74 : -0.6, high), ...back(ends[1])), b.skin, EDGE.wide, undefined, EDGE.off);
  band(shell, b, AXLE, LEVEL.crease, -1, low, -1);
  band(shell, b, -AXLE, LEVEL.crease, 1, low, 1);
}
/** An opening between two rounds about a wheel, its corners rounded and its outer edge a little shorter. */
function slotBy(on: Body['on'], S: Body['S'], axle: number, a0: number, a1: number, r0: number, r1: number): Path {
  const spot = (t: number, u: number): V3 => { const a = a0 + (a1 - a0) * t; const r = r0 + (r1 - r0) * u; return S(axle + Math.cos(a) * r, ARCH.y + Math.sin(a) * r); };
  const round: Array<[number, number]> = [[0.5, 0], [0.9, 0], [0.98, 0.06], [0.99, 0.25], [0.95, 0.78], [0.9, 0.95], [0.82, 1], [0.5, 1], [0.24, 1], [0.15, 0.95], [0.09, 0.78], [0.01, 0.25], [0.02, 0.06], [0.1, 0], [0.5, 0]];
  return on(...round.map(([t, u]) => spot(t, u)));
}
// ---- Super sport.
/** A flat piece standing upright along the car, `thick` through, its outline given as (along, up), at `x` on both sides. */
function upright(sheet: Sheet, x: number, thick: number, outline: Array<[number, number]>, as: Stuff): void {
  const flat = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(-z, y)));
  // (Drawn looking from the left, where along runs to the left: turned, its faces keep looking outward.)
  const shape = new THREE.ExtrudeGeometry(flat, { depth: thick, bevelEnabled: false, curveSegments: 6 }).rotateY(Math.PI / 2).translate(x - thick / 2, 0, 0);
  for (const s of [false, true]) sheet.solid(shape, as, s);
}
const sport: Partial<Record<Slot, Make>> = {
  front({ shell }, b = bodyOf('own')) {
    const { j, side } = front(b);
    const skin = skinOf({ side: flareOf(b.out), nose: (_, y) => 0.05 * (1 - ease(y, 0.42, 0.57)) });
    const body: Body = { ...b, skin, ...viewsOf({ ...b, skin }) };
    const { F, on } = body;
    const chin = at(skin, j.chin, 0);
    // A mouth that is widest at its top, and beside it an opening that is widest at its foot: what is left between them is a slanting strut.
    const mouth = on(F(0, 0.502), F(0.25, 0.501), F(0.4, 0.497), F(0.437, 0.486), F(0.443, 0.462), F(0.42, 0.38), F(0.372, 0.245), F(0.352, 0.216), F(0.32, 0.206), F(0.16, 0.203), F(0, 0.202));
    const slot = on(F(0.53, 0.497), F(0.62, 0.493), F(0.7, 0.482), F(0.732, 0.462), F(0.742, 0.42), F(0.742, 0.28), F(0.728, 0.226), F(0.69, 0.208), F(0.56, 0.204), F(0.455, 0.204), F(0.437, 0.216), F(0.441, 0.25), F(0.488, 0.4), F(0.508, 0.475), F(0.53, 0.497));
    shell.panel(chain(j.noseLine, back(j.lidFoot), j.wingDrop, j.wingFoot, side, back(chin), back(mouth)), LOOK.nose, { skin, as: STUFF.paint, cell: FINE }, [slot]);
    hollow(shell, skin, mouth, VIEWS.front, false, { deep: 0.08, edge: 0.014 });
    const cooler = on(F(0, 0.47), F(0.25, 0.47), F(0.398, 0.466), F(0.4, 0.44), F(0.375, 0.36), F(0.34, 0.262), F(0.32, 0.248), F(0.16, 0.245), F(0, 0.244));
    shell.panel(cooler, VIEWS.front, { skin, as: STUFF.steel, deep: 0.065 });
    shell.line(cooler, skin, INK.joint, undefined, 0.065);
    for (let y = 0.272; y < 0.46; y += 0.028) { const far = 0.345 + (y - 0.262) * 0.29; shell.line(on(F(0, y), F(far / 2, y), F(far, y)), skin, INK.fine, undefined, 0.063); }
    hollow(shell, skin, slot, VIEWS.front, true, { deep: 0.05, edge: 0.012 });
    lampIn(shell, skin, 0.655, 0.418, 0.036, 0.018, F);
    lampIn(shell, skin, 0.655, 0.322, 0.036, 0.018, F);
    shell.line(side, skin, INK.joint);
    lip(shell, side, AXLE, 0.12 + b.out[0]);
    swellNose(shell, body);
    // A broad black blade along the ground, held by two rods.
    hang(shell, skin, chin, { out: 0.085, down: 0.022, as: STUFF.dark, view: LOOK.nose, under: 0.2 });
    for (const s of [false, true]) {
      const [from, to] = [new THREE.Vector3(0.21, 0.262, F(0.21, 0.262)[2] - 0.03), new THREE.Vector3(0.21, 0.158, F(0.21, 0.17)[2] + 0.066)];
      const way = to.clone().sub(from);
      shell.solid(new THREE.CylinderGeometry(0.0055, 0.0055, way.length(), 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize())).translate(...from.add(to).multiplyScalar(0.5).toArray()), STUFF.steel, s);
    }
  },
  sides({ shell }, b = bodyOf('own')) {
    const j = jointsOn(b);
    const flare = flareOf(b.out);
    // It leans out all the way down to a blade that is wide enough to stand on, and is drawn in at its middle.
    const skin = skinOf({ side: (z, y) => { const f = flare(z, y); return f + (more(f, 0.03 + 0.04 * ease(Math.abs(z + 0.05), 0.1, 0.62)) - f) * (1 - ease(y, 0.2, 0.3)); } });
    const body: Body = { ...b, skin, ...viewsOf({ ...b, skin }) };
    const { S, on } = body;
    const low = 0.142;
    const [fore, aft] = [arch(AXLE, LEVEL.crease, -1, low, -1, ARCH.r, S), arch(-AXLE, LEVEL.crease, 1, low, 1, ARCH.r, S)];
    const foot = on(last(fore), S(0.5, low), S(0, low), S(-0.5, low), last(aft));
    shell.panel(chain(j.creaseFront, j.doorFrontLow, j.doorFoot, j.doorBackLow, j.creaseBack, aft, back(foot), back(fore)), VIEWS.side, { skin, as: STUFF.paint, cell: [0.035, 0.018] });
    for (const line of [fore, aft]) shell.line(line, skin, INK.joint, undefined, -0.0015);
    skirtTop(shell, body, 0.291, low);
    lip(shell, fore, AXLE, 0.12 + Math.max(0.07, b.out[0]));
    lip(shell, aft, -AXLE, 0.12 + Math.max(0.07, b.out[1]));
    hang(shell, skin, back(foot), { out: 0.07, down: 0.02, as: STUFF.dark, view: VIEWS.side, under: 0.26 });
    // At its back end the blade turns up in a fin.
    const x = S(-0.68, 0.16)[0] + 0.058;
    upright(shell, x, 0.012, [[-0.5, 0.135], [-0.79, 0.135], [-0.8, 0.236], [-0.76, 0.246], [-0.7, 0.232]], STUFF.dark);
  },
  rear({ shell }, b = bodyOf('own')) {
    const j = jointsOn(b);
    const skin = skinOf({ side: flareOf(b.out), tail: (x, y) => 0.04 * (1 - ease(y, 0.5, 0.63)) * (1 - ease(x, 0.52, 0.78)) });
    const { B, S, on } = viewsOf({ ...b, skin });
    const hem = at(skin, j.hem, 0);
    hem[hem.length - 1] = last(j.hem);
    // Everything under the plate is open.
    const cut = on(B(0, 0.426), B(0.35, 0.426), B(0.6, 0.422), B(0.668, 0.406), B(0.7, 0.366), B(0.718, LEVEL.hem));
    const [, far] = part(hem, (p) => p[0] - 0.718);
    far[0] = last(cut);
    const side = tailEnd(shell, b);
    // (And an opening behind each wheel, for the air that comes round it.)
    const vent = on(S(-1.86, 0.515), S(-1.92, 0.515), S(-1.935, 0.5), S(-1.932, 0.4), S(-1.922, 0.31), S(-1.905, 0.297), S(-1.845, 0.297), S(-1.828, 0.31), S(-1.822, 0.4), S(-1.842, 0.5), S(-1.86, 0.515));
    shell.panel(chain(j.tailTop, j.tailSide, side, back(j.quarterHem), back(far), back(cut)), LOOK.tail, { skin, as: STUFF.paint, cell: FINE }, [vent]);
    hollow(shell, skin, vent, VIEWS.side, true, { deep: 0.035, edge: 0.008 });
    shell.line(j.tailTop, skin, INK.joint);
    shell.line(cut, skin, INK.bold);
    tunnel(shell, skin, cut, 0.17, 0.36);
    for (const [x, low, end] of [[0.2, 0.165, -2.19], [0.34, 0.165, -2.18], [0.48, 0.175, -2.15], [0.61, 0.19, -2.1]]) fin(shell, x, 0.41, low, end, 0.34, STUFF.frame);
    hang(shell, skin, chain(back(j.quarterHem), back(far)), { out: 0.03, down: 0.03, as: STUFF.dark, view: LOOK.tail, under: 0.1 });
    plate(shell, 0.533, B(0, 0.533)[2] - 0.012, -1, 0.0);
  },
  bonnet({ bonnet }) {
    const { on } = bodyOf('own');
    const j = JOINTS;
    // Two mouths that let the heat of the cooler out, leaning back toward the middle.
    const mouth = on(topAt(0.15, 1.42), topAt(0.3, 1.385), topAt(0.47, 1.335), topAt(0.5, 1.315), topAt(0.503, 1.285), topAt(0.48, 1.13), topAt(0.465, 1.108), topAt(0.44, 1.105), topAt(0.3, 1.155), topAt(0.15, 1.2), topAt(0.128, 1.215), topAt(0.122, 1.245), topAt(0.122, 1.39), topAt(0.13, 1.414), topAt(0.15, 1.42));
    bonnet.panel(chain(j.noseLine, j.lidTop, j.bonnetSide, back(j.bonnetBack)), VIEWS.top, { skin: SKIN, as: STUFF.paint }, [mouth]);
    bonnet.line(j.noseLine, SKIN, INK.joint);
    bonnet.line(j.bonnetSide, SKIN, INK.joint);
    bonnet.line(j.bonnetBack, SKIN, INK.bold);
    hollow(bonnet, SKIN, mouth, VIEWS.top, true, { deep: 0.05, edge: 0.01 });
    // (Painted slats across it, that lean as it does.)
    for (const back_ of [0.075, 0.145]) {
      const [a, c] = [[0.136, 1.418 - back_], [0.488, 1.322 - back_]];
      const edge = [0, 0.25, 0.5, 0.75, 1].map((t) => topAt(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t));
      const under = edge.map((p): V3 => [p[0], p[1] - 0.024, p[2] - 0.035]);
      bonnet.strip(edge, under, { skin: SKIN, as: STUFF.paint }, () => [0, 0.85, -0.5]);
      bonnet.line(edge, SKIN, INK.fine);
    }
    // And two pins that hold it down.
    for (const [r, as, deep] of [[0.02, STUFF.steel, -0.0015], [0.007, STUFF.dark, -0.003]] as const) {
      const pin = ring((x, z) => topAt(x, z), 0.33, 1.78, r, 18);
      bonnet.panel(pin, VIEWS.top, { skin: SKIN, as, deep });
      if (r > 0.01) bonnet.line(closed(pin), SKIN, INK.fine, undefined, deep);
    }
  },
  /** A tall plank as wide as the car, hung from above by two necks that stand on the boot. */
  wing({ boot }) {
    const [HALF, HIGH, FROM] = [0.79, 1.318, -1.9];
    const slice: Array<[number, number]> = [[0, 0], [0.006, 0.012], [0.03, 0.02], [0.09, 0.022], [0.17, 0.028], [0.25, 0.05], [0.256, 0.046], [0.2, 0.014], [0.12, -0.004], [0.05, -0.012], [0.012, -0.01]];
    const across = new THREE.Shape(slice.map(([a, h]) => new THREE.Vector2(a, h)));
    // (Drawn along and up, and pulled out across the car.)
    const plank = new THREE.ExtrudeGeometry(across, { depth: HALF * 2, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-HALF, HIGH, 0);
    plank.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI)).translate(0, 0, 0);
    plank.computeBoundingBox();
    plank.translate(0, 0, FROM - plank.boundingBox!.max.z);
    boot.solid(plank, STUFF.paint);
    upright(boot, HALF + 0.006, 0.012, [[-1.86, 1.36], [-1.85, 1.25], [-1.9, 1.215], [-2.15, 1.215], [-2.2, 1.26], [-2.2, 1.395], [-2.1, 1.39]], STUFF.dark);
    upright(boot, 0.4, 0.018, [[-1.8, 0.985], [-1.79, 1.12], [-1.8, 1.24], [-1.835, 1.33], [-1.9, 1.378], [-1.985, 1.385], [-2.01, 1.37], [-2.01, 1.335], [-1.94, 1.342], [-1.892, 1.31], [-1.872, 1.24], [-1.885, 1.13], [-1.93, 0.97]], STUFF.dark);
  },
  /** Two pipes side by side in the very middle. */
  exhaust({ shell }) {
    const [y, z, r] = [0.262, -2.13, 0.05];
    for (const x of [-0.06, 0.06]) {
      shell.solid(new THREE.CylinderGeometry(r, r, 0.3, 28, 1, true).rotateX(Math.PI / 2).translate(x, y, z + 0.05), STUFF.steel);
      shell.solid(new THREE.RingGeometry(r * 0.8, r, 28).rotateY(Math.PI).translate(x, y, z - 0.1), STUFF.steel);
      shell.solid(new THREE.CircleGeometry(r * 0.82, 28).rotateY(Math.PI).translate(x, y, z - 0.09), STUFF.dark);
    }
  },
};
/** The arches of the super sport: wider than Broad's, with slats over the front wheels, and open before and behind every wheel. */
const gt: Make = ({ shell }, b = bodyOf('gt')) => {
  const { S, on } = b;
  // (Each points at the wheel's middle, and lies between the arch and the edge of the swelling: it crosses no line.)
  const slats = [66, 77, 88, 99, 110].map((turn) => {
    const [a, wide] = [(turn * Math.PI) / 180, 0.0095];
    const place = (r: number, side: number) => S(AXLE + Math.cos(a) * r - Math.sin(a) * side, ARCH.y + Math.sin(a) * r + Math.cos(a) * side);
    return on(place(0.43, 0), place(0.434, wide), place(0.452, wide), place(0.47, wide), place(0.474, 0), place(0.47, -wide), place(0.452, -wide), place(0.434, -wide), place(0.43, 0));
  });
  wide(shell, b, {
    front: [slotBy(on, S, AXLE, Math.PI - 0.86, Math.PI - 0.19, CREASE + 0.004, CREASE + 0.082)],
    rear: [slotBy(on, S, -AXLE, 0.82, 0.18, CREASE + 0.004, CREASE + 0.112)],
  });
  // (The slats are laid on, not cut: as holes on the very top of the wing they would break the car's outline.)
  for (const slat of slats) {
    shell.panel(slat, VIEWS.side, { skin: b.skin, as: STUFF.dark, deep: -0.0012 });
    shell.line(slat, b.skin, INK.joint, undefined, -0.0012);
  }
};

// ---- Pass.
const pass: Partial<Record<Slot, Make>> = {
  front({ shell }, b = bodyOf('own')) {
    const { j, side } = front(b);
    const skin = skinOf({ side: flareOf(b.out), nose: (_, y) => 0.024 * (1 - ease(y, 0.44, 0.57)) });
    const body: Body = { ...b, skin, ...viewsOf({ ...b, skin }) };
    const { F, on } = body;
    const chin = at(skin, j.chin, 0);
    // A mouth that is widest at its foot. Beside it a narrow eye with the lamp in it, and under that a gill.
    const mouth = on(F(0, 0.452), F(0.22, 0.451), F(0.325, 0.448), F(0.355, 0.437), F(0.37, 0.41), F(0.436, 0.262), F(0.442, 0.232), F(0.42, 0.214), F(0.385, 0.208), F(0.2, 0.205), F(0, 0.204));
    const eye = on(F(0.475, 0.455), F(0.6, 0.458), F(0.7, 0.453), F(0.734, 0.437), F(0.737, 0.408), F(0.715, 0.375), F(0.675, 0.355), F(0.6, 0.345), F(0.51, 0.342), F(0.48, 0.352), F(0.456, 0.4), F(0.448, 0.434), F(0.475, 0.455));
    const gill = on(F(0.53, 0.282), F(0.63, 0.287), F(0.715, 0.298), F(0.733, 0.288), F(0.728, 0.255), F(0.705, 0.232), F(0.62, 0.222), F(0.525, 0.218), F(0.506, 0.226), F(0.507, 0.262), F(0.53, 0.282));
    shell.panel(chain(j.noseLine, back(j.lidFoot), j.wingDrop, j.wingFoot, side, back(chin), back(mouth)), LOOK.nose, { skin, as: STUFF.paint, cell: FINE }, [eye, gill]);
    const throat = hollow(shell, skin, mouth, VIEWS.front, false, { deep: 0.05, edge: 0.015 });
    for (const y of [0.262, 0.315, 0.368]) {
      const far = Math.max(...throat.filter((p) => Math.abs(p[1] - y) < 0.03).map((p) => p[0])) - 0.012;
      shell.line(on(F(0, y), F(far / 2, y), F(far, y)), skin, INK.joint, undefined, 0.046);
    }
    hollow(shell, skin, eye, VIEWS.front, true, { deep: 0.035, edge: 0.011 });
    lampIn(shell, skin, 0.545, 0.4, 0.036, 0.014, F);
    hollow(shell, skin, gill, VIEWS.front, true, { deep: 0.03, edge: 0.009, bold: false });
    shell.line(side, skin, INK.joint);
    lip(shell, side, AXLE, 0.12 + b.out[0]);
    swellNose(shell, body);
    hang(shell, skin, chin, { out: 0.042, down: 0.024, as: STUFF.dark, view: LOOK.nose, under: 0.1 });
    plate(shell, 0.42, F(0, 0.42)[2] + 0.004, 1, -0.08);
  },
  sides({ shell }, b = bodyOf('own')) {
    const j = jointsOn(b);
    const flare = flareOf(b.out);
    const skin = skinOf({ side: (z, y) => { const f = flare(z, y); return f + (more(f, 0.03) - f) * (1 - ease(y, 0.2, 0.286)); } });
    const body: Body = { ...b, skin, ...viewsOf({ ...b, skin }) };
    const { S, on } = body;
    const low = 0.148;
    const [fore, aft] = [arch(AXLE, LEVEL.crease, -1, low, -1, ARCH.r, S), arch(-AXLE, LEVEL.crease, 1, low, 1, ARCH.r, S)];
    const foot = on(last(fore), S(0.5, low), S(-0.5, low), last(aft));
    shell.panel(chain(j.creaseFront, j.doorFrontLow, j.doorFoot, j.doorBackLow, j.creaseBack, aft, back(foot), back(fore)), VIEWS.side, { skin, as: STUFF.paint, cell: [0.035, 0.018] });
    for (const line of [fore, aft]) shell.line(line, skin, INK.joint, undefined, -0.0015);
    swellFoot(shell, body, low);
    // (Its upper edge begins low behind the front wheel and climbs to the rear one.)
    shell.line(on(S(0.7, 0.205), S(0.3, 0.214), S(-0.3, 0.236), S(-0.6, 0.258), S(-0.74, 0.285)), skin, INK.fine);
    lip(shell, fore, AXLE, 0.16);
    lip(shell, aft, -AXLE, 0.16);
    hang(shell, skin, back(foot), { out: 0.022, down: 0.022, as: STUFF.dark, view: VIEWS.side, under: 0.1 });
  },
  rear({ shell }, b = bodyOf('own')) {
    const j = jointsOn(b);
    const skin = skinOf({ side: flareOf(b.out), tail: (x, y) => 0.02 * (1 - ease(y, 0.48, 0.63)) * (1 - ease(x, 0.5, 0.77)) });
    const { B, on } = viewsOf({ ...b, skin });
    const hem = at(skin, j.hem, 0);
    hem[hem.length - 1] = last(j.hem);
    // The opening for the fins climbs in the middle, up to the plate.
    const cut = on(B(0, 0.4), B(0.21, 0.4), B(0.245, 0.392), B(0.285, 0.352), B(0.32, 0.342), B(0.6, 0.34), B(0.636, 0.325), B(0.662, LEVEL.hem));
    const [, far] = part(hem, (p) => p[0] - 0.662);
    far[0] = last(cut);
    const side = tailEnd(shell, b);
    shell.panel(chain(j.tailTop, j.tailSide, side, back(j.quarterHem), back(far), back(cut)), LOOK.tail, { skin, as: STUFF.paint, cell: FINE });
    shell.line(j.tailTop, skin, INK.joint);
    shell.line(cut, skin, INK.bold);
    tunnel(shell, skin, cut, 0.165, 0.24);
    for (const x of [0.08, 0.2]) fin(shell, x, 0.385, 0.175, -2.16, 0.26, STUFF.frame);
    fin(shell, 0.34, 0.33, 0.185, -2.13, 0.22, STUFF.frame);
    hang(shell, skin, chain(back(j.quarterHem), back(far)), { out: 0.026, down: 0.026, as: STUFF.dark, view: LOOK.tail, under: 0.1 });
    plate(shell, 0.505, B(0, 0.505)[2] - 0.012, -1, 0.02);
  },
};

// ---- Trail.
/** A bent tube through some places. `both`: one on each side of the car, not one across it. */
function tube(sheet: Sheet, through: V3[], r: number, as: Stuff, both = true, fine = 0.035): void {
  const bend = new THREE.CatmullRomCurve3(through.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const pipe = new THREE.TubeGeometry(bend, Math.max(8, Math.ceil(bend.getLength() / fine)), r, 10);
  for (const s of both ? [false, true] : [false]) sheet.solid(pipe, as, s);
}
/** An edge that stops at another height than the joint it follows, where it meets the panel's side. */
const until = (path: Path, end: V3): Path => [...part(path, (p) => p[2] * Math.sign(end[2]) - Math.abs(end[2]) - 0.03)[0], end];
/** A side in two pieces, painted down to the doors' foot and of something else under that. It gives the lower edges. */
function halves(sheet: Sheet, b: Body, S: Body['S'], on: Body['on'], low: number, as: Stuff): { fore: Path; aft: Path; foot: Path } {
  const j = jointsOn(b);
  const { skin } = b;
  const HIGH = 0.291;
  const round = (axle: number, way: number, y0: number, y1: number): Path => arch(axle, y0, way, y1, way, ARCH.r, S);
  const [foreUp, fore, aftUp, aft] = [round(AXLE, -1, LEVEL.crease, HIGH), round(AXLE, -1, HIGH, low), round(-AXLE, 1, LEVEL.crease, HIGH), round(-AXLE, 1, HIGH, low)];
  const seam = on(last(foreUp), S(0.6, HIGH), S(0, HIGH), S(-0.6, HIGH), last(aftUp));
  const foot = on(last(fore), S(0.5, low), S(-0.5, low), last(aft));
  const cell: [number, number] = [0.035, 0.018];
  sheet.panel(chain(j.creaseFront, j.doorFrontLow, j.doorFoot, j.doorBackLow, j.creaseBack, aftUp, back(seam), back(foreUp)), VIEWS.side, { skin, as: STUFF.paint, cell });
  sheet.panel(chain(seam, aft, back(foot), back(fore)), VIEWS.side, { skin, as, cell });
  for (const line of [seam, foot, foreUp, fore, aftUp, aft]) sheet.line(line, skin, INK.joint, undefined, EDGE.off);
  return { fore: chain(foreUp, fore), aft: chain(aftUp, aft), foot };
}
const trail: Partial<Record<Slot, Make>> = {
  front({ shell }, b = bodyOf('own')) {
    const j = jointsOn(b);
    const { skin, S, F, on } = b;
    // Everything below the lamps is black and ends higher up, to climb with.
    const high = 0.245;
    const side = arch(AXLE, LEVEL.wing, 1, high, 1, ARCH.r, S);
    const chin = until(at(skin, j.chin, LEVEL.chin - high), last(side));
    const mouth = on(F(0, 0.482), F(0.3, 0.481), F(0.4, 0.478), F(0.424, 0.466), F(0.428, 0.43), F(0.416, 0.345), F(0.4, 0.322), F(0.37, 0.314), F(0.2, 0.312), F(0, 0.312));
    const eye = ring(F, 0.6, 0.41, 0.068);
    shell.panel(chain(j.noseLine, back(j.lidFoot), j.wingDrop, j.wingFoot, side, back(chin), back(mouth)), LOOK.nose, { skin, as: STUFF.frame, cell: FINE }, [closed(eye)]);
    hollow(shell, skin, mouth, VIEWS.front, false, { deep: 0.05, edge: 0.016, wall: STUFF.under });
    for (const x of [0.06, 0.12, 0.18, 0.24, 0.3, 0.36]) shell.line(on(F(x, 0.336), F(x, 0.4), F(x, 0.46)), skin, INK.joint, undefined, 0.046);
    hollow(shell, skin, closed(eye), VIEWS.front, true, { deep: 0.03, edge: 0.01, wall: STUFF.under });
    lampIn(shell, skin, 0.6, 0.41, 0.05, 0.016, F);
    // (Black bumper against painted wing: here the joint is the edge of the paint.)
    shell.line(chain(back(j.noseLine)), skin, INK.joint);
    shell.line(side, skin, INK.joint);
    shell.line(chin, skin, INK.joint);
    lip(shell, side, AXLE, 0.12 + b.out[0]);
    swellNose(shell, b, high);
    turnIn(shell, chin, [-0.02, 0.012, -0.1], [0, -1, 0]);
    // The plate that slides over stones, with its holes.
    const [top] = part(chin, (p) => p[0] - 0.44);
    const low = top.map((p): V3 => [p[0] * 0.93, p[1] - 0.098, p[2] - 0.13]);
    const slope: V3 = [0, -0.8, 0.6];
    shell.strip(top.map((p): V3 => [p[0], p[1], p[2] + 0.006]), low, { skin, as: STUFF.steel }, () => slope, 1, true);
    shell.line(low, skin, INK.joint);
    shell.line([last(top), last(low)], skin, INK.joint);
    for (const x of [0.1, 0.24, 0.36]) {
      const p = top.reduce((a, c) => (Math.abs(c[0] - x) < Math.abs(a[0] - x) ? c : a));
      for (const s of [false, true]) shell.solid(new THREE.CircleGeometry(0.02, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -0.8, 0.6))).translate(x, p[1] - 0.049 - 0.004, p[2] - 0.059 + 0.004), STUFF.dark, s);
    }
    // A tube before the nose, and two lamps standing on it.
    const out = (x: number, y: number, by: number): V3 => [x, y, F(Math.abs(x), Math.min(y, 0.5))[2] + by];
    const half: V3[] = [out(0.4, 0.272, -0.03), out(0.403, 0.29, 0.035), out(0.402, 0.33, 0.06), out(0.396, 0.44, 0.072), out(0.38, 0.486, 0.073), out(0.34, 0.51, 0.073), out(0.25, 0.514, 0.07)];
    tube(shell, [...half, out(0, 0.514, 0.066), ...half.map(([x, y, z]): V3 => [-x, y, z]).reverse()], 0.0185, STUFF.steel, false, 0.02);
    for (const s of [false, true]) {
      const [x, y, z, r] = [0.17, 0.59, out(0.17, 0.5, 0.075)[2], 0.07];
      shell.solid(new THREE.CylinderGeometry(r, r * 0.72, 0.062, 24).rotateX(Math.PI / 2).translate(x, y, z - 0.012), STUFF.dark, s);
      shell.solid(new THREE.CircleGeometry(r * 0.86, 24).translate(x, y, z + 0.0205), STUFF.yellow, s);
      shell.solid(new THREE.CircleGeometry(r * 0.42, 20).translate(x, y, z + 0.022), STUFF.yellowCore, s);
    }
    plate(shell, 0.4, F(0, 0.4)[2] + 0.004, 1, -0.06);
  },
  sides({ shell }, b = bodyOf('own')) {
    const { S, on } = b;
    const low = 0.2;
    // The paint ends level with the doors' foot; under it all is black.
    const { fore, aft, foot } = halves(shell, b, S, on, low, STUFF.frame);
    swellFoot(shell, b, low);
    lip(shell, fore, AXLE, 0.12 + b.out[0]);
    lip(shell, aft, -AXLE, 0.12 + b.out[1]);
    turnIn(shell, foot, [-0.12, 0.03, 0], [0, -1, 0]);
    // A tube to step on.
    const [x, y] = [S(0, 0.24)[0] + 0.05, 0.178];
    tube(shell, [[x - 0.13, y + 0.03, 0.72], [x - 0.03, y + 0.006, 0.68], [x, y, 0.6], [x, y, 0], [x, y, -0.6], [x - 0.03, y + 0.006, -0.68], [x - 0.13, y + 0.03, -0.72]], 0.02, STUFF.steel);
    for (const z of [0.36, -0.36]) tube(shell, [[x - 0.14, y + 0.045, z], [x - 0.06, y + 0.02, z], [x, y, z]], 0.012, STUFF.dark);
  },
  rear({ shell }, b = bodyOf('own')) {
    const { skin, B, S, on } = b;
    const j = jointsOn(b);
    const side = tailEnd(shell, b, 0.275);
    const hem = on(B(0, 0.325), B(0.3, 0.325), B(0.62, 0.322), S(-1.96, 0.308), S(-1.8, 0.29), last(side));
    shell.panel(chain(j.tailTop, j.tailSide, side, back(hem)), LOOK.tail, { skin, as: STUFF.frame, cell: FINE });
    for (const line of [j.tailTop, hem]) shell.line(line, skin, INK.joint);
    turnIn(shell, hem, [0, 0.008, 0.1], [0, -1, 0]);
    // The same plate again, a tube to be pulled by, and two lamps for going backwards.
    const [top] = part(hem, (p) => p[0] - 0.36);
    const low = top.map((p): V3 => [p[0] * 0.93, p[1] - 0.12, p[2] + 0.15]);
    shell.strip(top.map((p): V3 => [p[0], p[1], p[2] - 0.006]), low, { skin, as: STUFF.steel }, () => [0, -0.75, -0.66], 1, true);
    shell.line(low, skin, INK.joint);
    shell.line([last(top), last(low)], skin, INK.joint);
    const z = B(0.3, 0.38)[2];
    const half: V3[] = [[0.42, 0.335, z + 0.04], [0.425, 0.352, z - 0.045], [0.38, 0.365, z - 0.07], [0.25, 0.366, z - 0.076]];
    tube(shell, [...half, [0, 0.366, z - 0.08], ...half.map(([x, y, w]): V3 => [-x, y, w]).reverse()], 0.0185, STUFF.steel, false, 0.02);
    for (const [r, as, deep] of [[0.04, STUFF.lens, -0.002], [0.021, STUFF.lensCore, -0.0035]] as const) {
      const lamp = ring(B, 0.6, 0.47, r);
      shell.panel(lamp, VIEWS.back, { skin, as, deep });
      if (r > 0.03) shell.line(closed(lamp), skin, INK.bold, undefined, deep);
    }
    plate(shell, 0.505, B(0, 0.505)[2] - 0.012, -1, 0.02);
  },
};

// ---- Smith's.
/** Rivets all along a path, as far apart as `every`, none on its ends. */
function rivets(sheet: Sheet, skin: Skin, path: Path, every: number): void {
  const long = path.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1], p[2] - path[i - 1][2]) : 0), 0);
  const many = Math.max(1, Math.round(long / every));
  for (const p of resample(path, many * 2 + 1).filter((_, i) => i % 2)) stud(sheet, skin, settle(skin, p), 0.0085, STUFF.brass);
}
const smith: Partial<Record<Slot, Make>> = {
  front({ shell }, b = bodyOf('own')) {
    const { j, side } = front(b);
    const skin = skinOf({ side: flareOf(b.out), nose: (_, y) => 0.018 * (1 - ease(y, 0.46, 0.57)) });
    const body: Body = { ...b, skin, ...viewsOf({ ...b, skin }) };
    const { F, on } = body;
    const chin = at(skin, j.chin, 0);
    // A forge's mouth, with bars before the dark; the plates are parted at both its sides.
    const mouth = on(F(0, 0.43), F(0.3, 0.429), F(0.395, 0.426), F(0.418, 0.414), F(0.424, 0.385), F(0.424, 0.31), F(0.418, 0.28), F(0.395, 0.267), F(0.3, 0.264), F(0, 0.263));
    const eye = ring(F, 0.625, 0.36, 0.062);
    shell.panel(chain(j.noseLine, back(j.lidFoot), j.wingDrop, j.wingFoot, side, back(chin), back(mouth)), LOOK.nose, { skin, as: STUFF.iron, cell: FINE }, [closed(eye)]);
    hollow(shell, skin, mouth, VIEWS.front, false, { deep: 0.05, edge: 0.012, wall: STUFF.frame });
    for (const x of [0.055, 0.135, 0.215, 0.295, 0.37]) {
      const bar = on(F(x - 0.011, 0.422), F(x + 0.011, 0.422), F(x + 0.011, 0.35), F(x + 0.011, 0.272), F(x - 0.011, 0.272), F(x - 0.011, 0.35));
      shell.panel(bar, VIEWS.front, { skin, as: STUFF.iron, deep: 0.012 });
      for (const w of [-0.011, 0.011]) shell.line(on(F(x + w, 0.424), F(x + w, 0.35), F(x + w, 0.27)), skin, INK.fine, undefined, 0.011);
    }
    hollow(shell, skin, closed(eye), VIEWS.front, true, { deep: 0.026, edge: 0.009, wall: STUFF.frame });
    lampIn(shell, skin, 0.625, 0.36, 0.047, 0.014, F);
    const seams = [on(F(0.49, 0.606), F(0.49, 0.5), F(0.49, 0.36), F(0.49, 0.215), at(skin, [F(0.49, 0.2)], 0)[0]), on(F(0, 0.488), F(0.25, 0.488), F(0.49, 0.486))];
    for (const seam of seams) shell.line(seam, skin, INK.joint);
    rivets(shell, skin, on(F(0.462, 0.59), F(0.462, 0.4), F(0.462, 0.23)), 0.075);
    rivets(shell, skin, on(F(0.518, 0.59), F(0.518, 0.4), F(0.518, 0.23)), 0.075);
    rivets(shell, skin, on(F(0.03, 0.458), F(0.2, 0.458), F(0.44, 0.456)), 0.082);
    rivets(shell, skin, on(F(0.03, 0.236), F(0.2, 0.237), F(0.44, 0.239)), 0.082);
    shell.line(j.noseLine, skin, INK.joint);
    shell.line(side, skin, INK.joint);
    lip(shell, side, AXLE, 0.12 + b.out[0]);
    swellNose(shell, body);
    hang(shell, skin, chin, { out: 0.026, down: 0.03, as: STUFF.iron, view: LOOK.nose, under: 0.1 });
    // (It leans as the bumper does, and stands off it by its own thickness.)
    const [foot, head] = [F(0, 0.478)[2], F(0, 0.642)[2]];
    plate(shell, 0.56, Math.max((foot + head) / 2, F(0, 0.56)[2]) + 0.006, 1, Math.atan2(foot - head, 0.164));
  },
  sides({ shell }, b = bodyOf('own')) {
    const flare = flareOf(b.out);
    const skin = skinOf({ side: (z, y) => { const f = flare(z, y); return f + (more(f, 0.022) - f) * (1 - ease(y, 0.22, 0.29)); } });
    const body: Body = { ...b, skin, ...viewsOf({ ...b, skin }) };
    const { S, on } = body;
    const low = 0.15;
    // Under the doors it is three plates of iron.
    const { fore, aft, foot } = halves(shell, body, S, on, low, STUFF.iron);
    for (const z of [0.29, -0.29]) shell.line(on(S(z, 0.289), S(z, 0.22), S(z, low + 0.002)), skin, INK.joint, undefined, EDGE.off);
    for (const [from, to] of [[0.7, 0.32], [0.26, -0.26], [-0.32, -0.7]]) for (const y of [0.266, 0.176]) rivets(shell, skin, on(S(from, y), S((from + to) / 2, y), S(to, y)), 0.12);
    swellFoot(shell, body, low);
    lip(shell, fore, AXLE, 0.16);
    lip(shell, aft, -AXLE, 0.16);
    turnIn(shell, foot, [-0.12, 0.02, 0], [0, -1, 0]);
  },
  rear({ shell }, b = bodyOf('own')) {
    const { skin, B, S, on } = b;
    const j = jointsOn(b);
    // (The pipes come out of a low arch, the same on both sides.)
    const cut = on(B(0.3, LEVEL.hem), B(0.318, 0.305), B(0.36, 0.336), B(0.5, 0.342), B(0.62, 0.332), B(0.655, 0.3), B(0.668, LEVEL.hem));
    const [near] = part(j.hem, (p) => p[0] - 0.3);
    const [, far] = part(j.hem, (p) => p[0] - 0.668);
    const foot = chain(near, cut, far);
    const side = tailEnd(shell, b);
    shell.panel(chain(j.tailTop, j.tailSide, side, back(j.quarterHem), back(foot)), LOOK.tail, { skin, as: STUFF.iron, cell: FINE });
    for (const line of [j.tailTop, foot, j.quarterHem]) shell.line(line, skin, INK.joint);
    turnIn(shell, foot, [0, 0.008, 0.12], [0, -1, 0]);
    turnIn(shell, j.quarterHem, [-0.08, 0.01, 0], [0, -1, 0]);
    rivets(shell, skin, on(S(-1.96, 0.285), S(-1.88, 0.28), S(-1.8, 0.275)), 0.075);
    shell.line(on(B(0.29, 0.64), B(0.29, 0.5), B(0.29, LEVEL.hem)), skin, INK.joint);
    rivets(shell, skin, on(B(0.262, 0.615), B(0.262, 0.45), B(0.262, 0.28)), 0.075);
    rivets(shell, skin, on(B(0.318, 0.615), B(0.318, 0.45), B(0.318, 0.36)), 0.075);
    rivets(shell, skin, on(B(0.35, 0.612), B(0.5, 0.61), B(0.72, 0.608), S(-1.95, 0.608), S(-1.76, 0.608)), 0.085);
    rivets(shell, skin, on(B(0.35, 0.376), B(0.5, 0.378), B(0.7, 0.366)), 0.085);
    rivets(shell, skin, on(B(0.03, 0.282), B(0.12, 0.282), B(0.24, 0.282)), 0.085);
    plate(shell, 0.43, B(0, 0.43)[2] - 0.012, -1, 0.1);
  },
};
/** Arches bolted on: the body under them swells as for any other, and the band lies over its edge. */
const bandedOver = (name: string): Make => ({ shell }, b = bodyOf(name)) => {
  wide(shell, b, { front: [], rear: [] });
  band(shell, b, AXLE, LEVEL.wing, 1, LEVEL.crease, -1);
  band(shell, b, -AXLE, LEVEL.crease, 1, LEVEL.tail, -1);
};

function madeViews(skin: Skin): Pick<Body, 'S' | 'F' | 'B' | 'on'> {
  const { side: S, front: F, back: B } = seen(skin);
  return { S, F, B, on: (...through) => joint(skin, through) };
}

/** Everything there is to put in a slot besides what the car came with, by the name it has in the garage. */
export const CHOICES: Partial<Record<Slot, Record<string, Make>>> = {
  ...MORE,
  front: { street: street.front!, broad: broad.front!, sport: sport.front!, pass: pass.front!, trail: trail.front!, smith: smith.front! },
  sides: { street: street.sides!, broad: broad.sides!, sport: sport.sides!, pass: pass.sides!, trail: trail.sides!, smith: smith.sides! },
  rear: { street: street.rear!, broad: broad.rear!, sport: sport.rear!, pass: pass.rear!, trail: trail.rear!, smith: smith.rear! },
  arches: { box, gt, flare: (into, b = bodyOf('flare')) => OWN.arches(into, b), bolted: bandedOver('bolted'), smith: bandedOver('smith') },
  bonnet: { ...MORE.bonnet, race: sport.bonnet! },
  wing: { race: sport.wing! },
  exhaust: { race: sport.exhaust! },
};
