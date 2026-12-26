import * as THREE from 'three';
import type { Steps } from '../../steps';
import { addInk } from '../../look/toon';
import { carFlat, carInk } from '../carLight';
import { lineMaterial, TOUGE_LINE, tougeMade } from '../touge';
import { bodyOf, fixed, lampAt, OWN, PIECES, popUp, RISE, roomFor, type Piece, type Pieces, type Slot } from './coupe';
import type { Beside } from '../thinBeside';
import { CHOICES } from './kits';
import { Sheet, type Lighter } from './sheet';

/**
 * A car made of panels (skin.ts, sheet.ts, coupe.ts) and not read from a file. What is bolted to it is chosen slot by
 * slot, and every choice takes the place of what was there: nothing is hidden under anything.
 *
 * Shut, it is one mesh. The pieces that open are the same panels again, kept apart, and are made only if asked for.
 */
export interface Made {
  /** The whole car, shut. Its ink and its lines hang on it. */
  whole: THREE.Mesh;
  /** The head lamps and their lids: by themselves, as they move. */
  lamps: THREE.Mesh;
  /** Where its left head lamp is, in the body's metres, or undefined while they are shut. */
  readonly lampAt: readonly [number, number, number] | undefined;
  /** Its lights are on (or off): shut lamps lift for it, and go down again after. Called every frame. */
  lights(dt: number, on: boolean): void;
  /** Is there a part of this name for this slot, made for this car? */
  has(slot: string, name: string): boolean;
  /** How far out the middle of a wheel may stand (coupe.ts). */
  roomFor: typeof roomFor;
  /** How much further out the wheels stand under these arches, metres. */
  outBy(arches: string, front: boolean): number;
  /** The parts to wear in each slot, by name: its own where nothing is said or there is none of that name, `none` for an empty slot. */
  wear(parts: Partial<Record<Slot, string>>): void;
  /** One piece by itself, kept up to date as other parts are worn. `then` is called with its shape, and the thickness of its edges, each time those are new. */
  piece(name: Piece, then: (geometry: THREE.BufferGeometry, edges: THREE.BufferGeometry) => void): THREE.Mesh;
  /** Work out what `lighter` will be asked for, a little at a time. Nothing to do if that has been done. */
  lighten(): Steps<void>;
  /** The same, beside the page (thinBeside.ts): for whoever knows early that the car will be driven. */
  lightenBeside(beside: Beside): Promise<void>;
  /** Is this shape the car's own, so that `lighter` has an answer for it? */
  isOwn(shape: THREE.BufferGeometry): boolean;
  /** The faces of the whole car or of a piece of it as it is driven, over the corners of that shape; or nothing, if it is not the car's own (sheet.ts). */
  lighter(shape: THREE.BufferGeometry): Lighter | undefined;
}

/** (The lamps are not among them: they move, and are a mesh of their own.) */
const SLOTS = (Object.keys(OWN) as Slot[]).filter((slot) => slot !== 'lamps');
/** The lamps lift as they would be drawn: in a few held steps, degrees and seconds. */
const LIFT: ReadonlyArray<readonly [number, number]> = [[0, 0], [RISE.sleepy, 0.07], [20, 0.07], [RISE.up + 1.5, 0.08], [RISE.up, 0]];
const empty = (): Pieces => Object.fromEntries(PIECES.map((p) => [p, new Sheet()])) as Pieces;
/** Cut once, whatever number of cars there are. */
const cut = new Map<string, Pieces>();
function parts(id: string, make: (into: Pieces) => void): Pieces {
  const had = cut.get(id);
  if (had) return had;
  const made = empty();
  make(made);
  cut.set(id, made);
  return made;
}

/** The panels the car comes with, cut one slot after another: whoever can wait does this before `makeCoupe`, which then has them. */
export function* cutOwn(): Steps<void> {
  parts('fixed', fixed), yield;
  const body = bodyOf('own');
  for (const slot of SLOTS) parts(`${slot}/own${['front', 'sides', 'rear', 'arches'].includes(slot) && body.out.some(Boolean) ? `/${body.arches}` : ''}`, (into) => OWN[slot](into, body)), yield;
}

export function makeCoupe(): Made {
  const paint = tougeMade();
  const ink = lineMaterial(TOUGE_LINE.colour);
  const edge = carInk(TOUGE_LINE.thick, TOUGE_LINE.colour);
  let worn: Pieces[] = [];
  let as = '';
  let lampsWorn = 'own';
  /** Which step of LIFT the lamps are at, and how long they have been there. */
  let [step, held] = [0, 0];
  interface Shown { mesh: THREE.Mesh; line: THREE.Mesh; outline: THREE.Mesh; of: readonly Piece[]; then?: Parameters<Made['piece']>[1] }
  const shown: Shown[] = [];
  const refresh = ({ mesh, line, outline, of, then }: Shown): void => {
    const sheet = new Sheet();
    for (const each of worn) for (const piece of of) sheet.add(each[piece]);
    for (const old of [mesh, line, outline]) old.geometry.dispose();
    mesh.geometry = sheet.skinGeometry();
    line.geometry = sheet.lineGeometry();
    outline.geometry = sheet.inkGeometry(mesh.geometry);
    then?.(mesh.geometry, sheet.edgeGeometry());
  };
  const show = (of: readonly Piece[], then?: Shown['then']): Shown => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)), paint);
    mesh.castShadow = mesh.receiveShadow = true;
    const line = new THREE.Mesh(new THREE.BufferGeometry(), ink);
    line.userData.ink = true;
    const outline = new THREE.Mesh(new THREE.BufferGeometry(), edge);
    outline.userData.ink = true;
    outline.renderOrder = -1;
    mesh.add(outline, line);
    const made = { mesh, line, outline, of, then };
    shown.push(made);
    if (worn.length) refresh(made);
    return made;
  };
  const { mesh: whole } = show(PIECES);
  whole.name = 'made';
  // ---- The lamps. What they look like at each step is kept, so that lifting them costs nothing the second time.
  const lampSheets = (): Pieces => {
    if (lampsWorn !== 'own') return parts(`lamps/${lampsWorn}`, CHOICES.lamps![lampsWorn]);
    const [degrees] = LIFT[step];
    return parts(`lamps/${degrees}`, degrees ? (into) => popUp(into, degrees) : OWN.lamps);
  };
  const lampMesh = new THREE.Mesh(new THREE.BufferGeometry(), paint);
  lampMesh.name = 'lamps';
  lampMesh.castShadow = lampMesh.receiveShadow = true;
  const [lampLine, lampInk] = [new THREE.Mesh(new THREE.BufferGeometry(), ink), new THREE.Mesh(new THREE.BufferGeometry(), edge)];
  lampLine.userData.ink = lampInk.userData.ink = true;
  lampInk.renderOrder = -1;
  lampMesh.add(lampInk, lampLine);
  const lampShapes = new Map<Pieces, [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry]>();
  const showLamps = (): void => {
    const sheets = lampSheets();
    let shapes = lampShapes.get(sheets);
    if (!shapes) {
      const skin = sheets.shell.skinGeometry();
      lampShapes.set(sheets, (shapes = [skin, sheets.shell.lineGeometry(), sheets.shell.inkGeometry(skin)]));
    }
    [lampMesh.geometry, lampLine.geometry, lampInk.geometry] = shapes;
  };
  const made: Made = {
    whole,
    lamps: lampMesh,
    get lampAt() {
      const degrees = lampsWorn === 'own' ? LIFT[step][0] : lampsWorn === 'sleepy' ? RISE.sleepy : RISE.up;
      return degrees ? lampAt(degrees) : undefined;
    },
    lights(dt, on) {
      if (lampsWorn !== 'own') return;
      const to = on ? LIFT.length - 1 : 0;
      if (step === to) return;
      held += dt;
      if (held < LIFT[step][1]) return;
      held = 0;
      step += Math.sign(to - step);
      showLamps();
    },
    has: (slot, name) => !!CHOICES[slot as Slot]?.[name],
    roomFor,
    outBy: (arches, front) => bodyOf(arches).out[front ? 0 : 1],
    wear(asked) {
      const lamps = asked.lamps && CHOICES.lamps?.[asked.lamps] ? asked.lamps : 'own';
      if (lamps !== lampsWorn || !as) {
        lampsWorn = lamps;
        showLamps();
      }
      const has = (slot: Slot): string => { const id = asked[slot] ?? 'own'; return id === 'none' || CHOICES[slot]?.[id] ? id : 'own'; };
      // (What stands beside the arches is cut from the body they make.)
      const body = bodyOf(has('arches'));
      const beside = ['front', 'sides', 'rear', 'arches'];
      const ids = SLOTS.map((slot) => `${slot}/${has(slot)}${beside.includes(slot) && body.out.some(Boolean) ? `/${body.arches}` : ''}`);
      if (ids.join() === as) return;
      as = ids.join();
      worn = [parts('fixed', fixed)];
      SLOTS.forEach((slot, i) => has(slot) === 'none' || worn.push(parts(ids[i], (into) => (CHOICES[slot]?.[has(slot)] ?? OWN[slot])(into, body))));
      shown.forEach(refresh);
    },
    piece(name, then) {
      const { mesh } = show([name], then);
      mesh.userData.panel = name;
      return mesh;
    },
    *lighten() {
      for (const each of worn)
        for (const piece of PIECES) {
          if (each[piece].isLighter) continue;
          yield* each[piece].lighten();
        }
    },
    async lightenBeside(beside) {
      await Promise.all(worn.flatMap((each) => PIECES.map((piece) => each[piece].lightenBeside(beside))));
    },
    isOwn: (shape) => shown.some(({ mesh, line }) => mesh.geometry === shape || line.geometry === shape),
    lighter(shape) {
      const which = shown.find(({ mesh, line }) => mesh.geometry === shape || line.geometry === shape);
      if (!which) return undefined;
      const all: Record<keyof Lighter, number[]> = { skin: [], ink: [], line: [] };
      let [first, line] = [0, 0];
      for (const each of worn)
        for (const piece of which.of) {
          const { [piece]: sheet } = each;
          const light = sheet.lighter();
          for (const list of ['skin', 'ink', 'line'] as const) for (let i = 0; i < light[list].length; i++) all[list].push(light[list][i] + (list === 'line' ? line : first));
          first += sheet.corners;
          line += sheet.lineCorners;
        }
      return all;
    },
  };
  made.wear({});
  return made;
}

/**
 * An outline without the face at `x` = `front`, which can never be seen from outside: moved out for the ink, the thin
 * slivers a face with holes is cut into turn over and show as scratches.
 */
function without(g: THREE.BufferGeometry, front: number): THREE.BufferGeometry {
  const at = g.getAttribute('position');
  const keep: number[] = [];
  for (let i = 0; i < (g.index ? g.index.count : at.count); i += 3) {
    const face = [0, 1, 2].map((k) => (g.index ? g.index.getX(i + k) : i + k));
    if (face.some((k) => Math.abs(at.getX(k) - front) > 1e-5)) keep.push(...face);
  }
  return g.setIndex(keep);
}

const RIM = 0.262;
/** The wheels it came with, as drawn: five broad spokes that open out to the rim. The outer face looks along +x. */
export function makeWheels(): THREE.Object3D[] {
  const RADIUS = 0.366;
  const HALF = 0.108;
  const rubber = carFlat({ color: 0x232126, rimStrength: 0.1 });
  const silver = carFlat({ color: 0xb9bdc1, rimStrength: 0.15, metal: 0.75 });
  const dull = carFlat({ color: 0x8b8f94, rimStrength: 0.1, metal: 0.6 });
  const dark = carFlat({ color: 0x1c1b1f, rimStrength: 0 });
  // (From the rim's edge out over the wall, round the shoulder, across the tread, and back.)
  const half = [[RIM, 0.8], [RIM + 0.02, 0.98], [RIM + 0.055, 1], [RADIUS - 0.026, 0.95], [RADIUS - 0.011, 0.86], [RADIUS - 0.003, 0.73], [RADIUS, 0.55]];
  const profile = [...half.map(([r, y]) => [r, -y]), ...[...half].reverse()].map(([r, y]) => new THREE.Vector2(r, y * HALF));
  const tyre = new THREE.LatheGeometry(profile, 56).rotateZ(-Math.PI / 2);
  const face = new THREE.Shape(Array.from({ length: 48 }, (_, i) => new THREE.Vector2(Math.cos((i / 24) * Math.PI) * RIM, Math.sin((i / 24) * Math.PI) * RIM)));
  const polar = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < 5; i++) {
    const at = ((i + 0.5) / 5) * Math.PI * 2 + Math.PI / 2;
    const gap = new THREE.Path();
    // (Wide at the rim, its corners rounded, and drawn in toward the hub: so a spoke is narrowest at its middle.)
    gap.moveTo(...polar(0.221, at - 0.34));
    gap.absarc(0, 0, 0.221, at - 0.34, at + 0.34, false);
    gap.quadraticCurveTo(...polar(0.219, at + 0.44), ...polar(0.196, at + 0.43));
    gap.quadraticCurveTo(...polar(0.155, at + 0.42), ...polar(0.122, at + 0.31));
    gap.quadraticCurveTo(...polar(0.102, at + 0.2), ...polar(0.1, at));
    gap.quadraticCurveTo(...polar(0.102, at - 0.2), ...polar(0.122, at - 0.31));
    gap.quadraticCurveTo(...polar(0.155, at - 0.42), ...polar(0.196, at - 0.43));
    gap.quadraticCurveTo(...polar(0.219, at - 0.44), ...polar(0.221, at - 0.34));
    face.holes.push(gap);
  }
  // (Drawn flat, given a little depth, and turned to look out.)
  const spokes = new THREE.ExtrudeGeometry(face, { depth: 0.03, bevelEnabled: false, curveSegments: 7 }).rotateY(Math.PI / 2).translate(HALF * 0.8 - 0.03, 0, 0);
  const nuts = Array.from({ length: 5 }, (_, i) => new THREE.CircleGeometry(0.011, 8).rotateY(Math.PI / 2).translate(HALF * 0.8 + 0.002, ...polar(0.057, (i / 5) * Math.PI * 2 + Math.PI / 2)));
  return ['FL', 'FR', 'RL', 'RR'].map((name) => {
    const wheel = new THREE.Group();
    wheel.name = `Wheel_${name}`;
    const s = name[1] === 'L' ? 1 : -1;
    wheel.position.set(s * 0.772, RADIUS, (name[0] === 'F' ? 1 : -1) * 1.277);
    const turned = new THREE.Group();
    if (s < 0) turned.rotation.y = Math.PI;
    wheel.add(turned);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, line = 0, front = Infinity): void => {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = true;
      if (line) {
        const outline = addInk(mesh, line, TOUGE_LINE.colour);
        outline.material = carInk(line, TOUGE_LINE.colour);
        if (front < Infinity) outline.geometry = without(outline.geometry, front);
      }
      turned.add(mesh);
    };
    add(tyre, rubber, 0.01);
    add(spokes, silver, 0.0065, HALF * 0.8);
    add(new THREE.CircleGeometry(RIM + 0.01, 32).rotateY(Math.PI / 2).translate(-0.02, 0, 0), dark);
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 28).rotateZ(Math.PI / 2), dull);
    add(new THREE.RingGeometry(0.2385, 0.2425, 40).rotateY(Math.PI / 2).translate(HALF * 0.8 + 0.002, 0, 0), dark);
    add(new THREE.RingGeometry(0.026, 0.031, 20).rotateY(Math.PI / 2).translate(HALF * 0.8 + 0.002, 0, 0), dark);
    for (const nut of nuts) add(nut, dark);
    return wheel;
  });
}

