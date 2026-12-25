import * as THREE from 'three';
import { addInk, inkMaterial, toonMaterial } from '../../look/toon';
import { lineMaterial, TOUGE_LINE, tougeMade } from '../touge';
import { fixed, LAMP_UP, MORE, OWN, PIECES, type Piece, type Pieces, type Slot } from './coupe';
import { Sheet } from './sheet';

/**
 * A car made of panels (skin.ts, sheet.ts, coupe.ts) and not read from a file. What is bolted to it is chosen slot by
 * slot, and every choice takes the place of what was there: nothing is hidden under anything.
 *
 * Shut, it is one mesh. The pieces that open are the same panels again, kept apart, and are made only if asked for.
 */
export interface Made {
  /** The whole car, shut. Its ink and its lines hang on it. */
  whole: THREE.Mesh;
  /** Its left head lamp when that is up, in the body's metres. */
  lampAt: readonly [number, number, number];
  /** The parts to wear in each slot, by name: its own where nothing is said or there is none of that name, `none` for an empty slot. */
  wear(parts: Partial<Record<Slot, string>>): void;
  /** One piece by itself, kept up to date as other parts are worn. `then` is called with its shape, and the thickness of its edges, each time those are new. */
  piece(name: Piece, then: (geometry: THREE.BufferGeometry, edges: THREE.BufferGeometry) => void): THREE.Mesh;
}

const SLOTS = Object.keys(OWN) as Slot[];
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

export function makeCoupe(): Made {
  const paint = tougeMade();
  const ink = lineMaterial(TOUGE_LINE.colour);
  const edge = inkMaterial(TOUGE_LINE.thick, TOUGE_LINE.colour);
  let worn: Pieces[] = [];
  let as = '';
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
    mesh.castShadow = true;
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
  const made: Made = {
    whole,
    lampAt: LAMP_UP,
    wear(asked) {
      const ids = SLOTS.map((slot) => {
        const id = asked[slot] ?? 'own';
        return `${slot}/${id === 'none' || MORE[slot]?.[id] ? id : 'own'}`;
      });
      if (ids.join() === as) return;
      as = ids.join();
      worn = [parts('fixed', fixed)];
      SLOTS.forEach((slot, i) => ids[i].endsWith('/none') || worn.push(parts(ids[i], MORE[slot]?.[ids[i].split('/')[1]] ?? OWN[slot])));
      shown.forEach(refresh);
    },
    piece(name, then) {
      const { mesh } = show([name], then);
      mesh.userData.panel = name;
      return mesh;
    },
  };
  made.wear({});
  return made;
}

const RIM = 0.262;
/** The wheels it came with, as drawn: five broad spokes that open out to the rim. The outer face looks along +x. */
export function makeWheels(): THREE.Object3D[] {
  const RADIUS = 0.366;
  const HALF = 0.108;
  const rubber = toonMaterial({ bare: true, color: 0x232126, rimStrength: 0.1 });
  const silver = toonMaterial({ bare: true, color: 0xb9bdc1, rimStrength: 0.15 });
  const dull = toonMaterial({ bare: true, color: 0x8b8f94, rimStrength: 0.1 });
  const dark = toonMaterial({ bare: true, color: 0x1c1b1f, rimStrength: 0 });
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
    const add = (g: THREE.BufferGeometry, m: THREE.Material, line = 0): void => {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = true;
      if (line) addInk(mesh, line, TOUGE_LINE.colour);
      turned.add(mesh);
    };
    add(tyre, rubber, 0.01);
    add(spokes, silver, 0.0065);
    add(new THREE.CircleGeometry(RIM + 0.01, 32).rotateY(Math.PI / 2).translate(-0.02, 0, 0), dark);
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 28).rotateZ(Math.PI / 2), dull);
    add(new THREE.RingGeometry(0.2385, 0.2425, 40).rotateY(Math.PI / 2).translate(HALF * 0.8 + 0.002, 0, 0), dark);
    add(new THREE.RingGeometry(0.026, 0.031, 20).rotateY(Math.PI / 2).translate(HALF * 0.8 + 0.002, 0, 0), dark);
    for (const nut of nuts) add(nut, dark);
    return wheel;
  });
}

