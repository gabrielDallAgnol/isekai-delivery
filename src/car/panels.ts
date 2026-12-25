import * as THREE from 'three';
import { addInk, toonMaterial } from '../look/toon';
import { TOUGE_LINE, tougeAsked } from './touge';
import type { CutSpec } from './cars';
import type { Made } from './maker/made';
import type { Shape } from './measure';

/**
 * A car that opens. The model is one shell with no parts, so its doors, bonnet, boot lid and roof are cut out of it
 * here, along the lines the owner drew on it (cars.ts, `cuts`), and hung on hinges. Behind them, where the shell was
 * hollow, are put a cabin, an engine and a boot, made of a few plain solids in the same ink and flat colour.
 *
 * Shut, the car is the one shell it always was, to the last face: the cut one is only shown while something is open,
 * or while the roof is off. So nothing is paid for it on the road, and nothing about the shut car can look different.
 *
 * Everything is in the body's own metres: nose +z, left +x, up +y (measure.ts).
 */
export type Opens = 'left' | 'right' | 'bonnet' | 'boot';
export const OPENS: Opens[] = ['left', 'right', 'bonnet', 'boot'];
/** What is seen inside, by the stage of each upgrade that is on the car. */
export interface Inside {
  engine: number;
  turbo: number;
  springs: number;
  shell: number;
  nitro: number;
}

export interface Panels {
  /** How far open each is wanted, 0 to 1. */
  readonly want: Record<Opens, number>;
  /** Where things that ride on a panel are hung (a wing on the boot lid), in the body's own metres. */
  readonly on: Record<'bonnet' | 'boot' | 'roof', THREE.Object3D>;
  /** The roof is off. */
  topless: boolean;
  /** A wheel is off, so what stands behind it can be seen. */
  bared: boolean;
  fill(inside: Inside): void;
  step(dt: number): void;
  /** Everything shut, now: the car is about to be driven. */
  shut(): void;
  /** Shut for a photograph: call what it gives back to have everything as it was. */
  still(): () => void;
  /** Which of them a line through the car meets first, or null. */
  hit(ray: THREE.Raycaster): Opens | null;
}

type Plane = (p: number[]) => number;
/** A corner: where it is, which way it faces, and where on the drawing it lies. */
type Corner = number[];

/** The planes of a many-sided hole through the car, square to one of its axes. `u` and `v` say which two numbers of a corner it is drawn in. */
function outline(points: Array<[number, number]>, u: number, v: number): Plane[] {
  const [mu, mv] = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
  return points.map(([au, av], i) => {
    const [bu, bv] = points[(i + 1) % points.length];
    let [nu, nv] = [-(bv - av), bu - au];
    const long = Math.hypot(nu, nv);
    const way = (mu - au) * nu + (mv - av) * nv < 0 ? -1 : 1;
    [nu, nv] = [(nu / long) * way, (nv / long) * way];
    return (p) => (p[u] - au) * nu + (p[v] - av) * nv;
  });
}

/** Cut a flat, many-sided piece in two by a plane. */
function halve(piece: Corner[], plane: Plane): [Corner[], Corner[]] {
  const within: Corner[] = [];
  const without: Corner[] = [];
  const far = piece.map(plane).map((d) => (Math.abs(d) < 1e-6 ? 0 : d));
  piece.forEach((a, i) => {
    const j = (i + 1) % piece.length;
    const b = piece[j];
    if (far[i] >= 0) within.push(a);
    if (far[i] <= 0) without.push(a);
    if (far[i] * far[j] < 0) {
      const t = far[i] / (far[i] - far[j]);
      const cut = a.map((n, k) => n + (b[k] - n) * t);
      within.push(cut);
      without.push(cut);
    }
  });
  return [within.length > 2 ? within : [], without.length > 2 ? without : []];
}

function toGeometry(pieces: Corner[][]): THREE.BufferGeometry {
  const at: number[] = [];
  const facing: number[] = [];
  const uv: number[] = [];
  for (const piece of pieces) {
    for (let i = 1; i + 1 < piece.length; i++) {
      for (const c of [piece[0], piece[i], piece[i + 1]]) {
        at.push(c[0], c[1], c[2]);
        facing.push(c[3], c[4], c[5]);
        uv.push(c[6], c[7]);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(facing, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: at.length / 3 }, (_, i) => i), 1));
  return geometry;
}

/** The thickness of a cut panel: a strip along every edge that no other face shares, going in from it. */
function rim(geometry: THREE.BufferGeometry, deep: number, skip: (x: number, y: number, z: number) => boolean): THREE.BufferGeometry {
  const at = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  const name = (i: number) => `${Math.round(at.getX(i) * 2000)},${Math.round(at.getY(i) * 2000)},${Math.round(at.getZ(i) * 2000)}`;
  const names = Array.from({ length: at.count }, (_, i) => name(i));
  const edges = new Map<string, [number, number] | null>();
  for (let i = 0; i < at.count; i += 3) {
    for (const [a, b] of [[i, i + 1], [i + 1, i + 2], [i + 2, i]]) {
      if (names[a] === names[b]) continue;
      const id = names[a] < names[b] ? `${names[a]}/${names[b]}` : `${names[b]}/${names[a]}`;
      edges.set(id, edges.has(id) ? null : [a, b]);
    }
  }
  const out: number[] = [];
  for (const edge of edges.values()) {
    if (!edge) continue;
    const [a, b] = edge.map((i) => [at.getX(i), at.getY(i), at.getZ(i)]);
    if (skip((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)) continue;
    const [c, d] = edge.map((i) => [at.getX(i) - n.getX(i) * deep, at.getY(i) - n.getY(i) * deep, at.getZ(i) - n.getZ(i) * deep]);
    out.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  const strip = new THREE.BufferGeometry();
  strip.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  strip.computeVertexNormals();
  return strip;
}

export function cutPanels(body: THREE.Object3D, whole: THREE.Mesh, shape: Shape, cuts: CutSpec, isWing: (x: number, y: number, z: number) => boolean, made?: Made): Panels {
  const src = whole.geometry;
  const [at, facing, uv] = ['position', 'normal', 'uv'].map((n) => src.getAttribute(n));
  const index = src.index!;

  // ---- What is cut out, in the order it is taken: whatever is left belongs to the body.
  const [X, Y, Z] = [0, 1, 2];
  const beside = (s: number, from: number): Plane => (p) => p[X] * s - from;
  const over = (y: number): Plane => (p) => p[Y] - y;
  type Part = Opens | 'leftGlass' | 'rightGlass' | 'roof' | 'well';
  const holes: Array<[Part, Plane[]]> = [];
  for (const [s, door, glass] of [[1, 'left', 'leftGlass'], [-1, 'right', 'rightGlass']] as Array<[number, Part, Part]>) {
    holes.push([door, [...outline(cuts.mirror.side, Z, Y), beside(s, cuts.mirror.from)]]);
    holes.push([door, [...outline(cuts.door, Z, Y), beside(s, 0.4)]]);
    holes.push([glass, [...outline(cuts.window, Z, Y), beside(s, 0.3)]]);
  }
  // (The model's arches are closed discs that hang below the sills, where a wheel always hid them. That part is left out.)
  for (const s of [1, -1]) for (const z of cuts.wheels) holes.push(['well', [beside(s, 0.3), (p) => 0.2 - p[Y], (p) => 0.4 - Math.abs(p[Z] - z)]]);
  holes.push(['bonnet', [...outline(cuts.bonnet, X, Z), (p) => p[Y] - 0.87 + (p[Z] - 0.86) * 0.225]]);
  holes.push(['boot', [...outline(cuts.boot.plan, X, Z), over(cuts.boot.above)]]);
  holes.push(['roof', outline(cuts.roof, Z, Y)]);

  const bootFrom = Math.max(...cuts.boot.plan.map((p) => p[1]));
  const cut = new Map<Part | 'rest', Corner[][]>();
  const put = (part: Part | 'rest', piece: Corner[]) => (cut.get(part) ?? cut.set(part, []).get(part)!).push(piece);
  // (A car made of panels was never whole: there is nothing to cut.)
  for (let i = 0; !made && i < index.count; i += 3) {
    const face: Corner[] = [0, 1, 2].map((k) => {
      const n = index.getX(i + k);
      return [at.getX(n), at.getY(n), at.getZ(n), facing.getX(n), facing.getY(n), facing.getZ(n), uv.getX(n), uv.getY(n)];
    });
    // (The wing goes with the lid it stands on, whatever its shape; cut first where the lid begins, or its edge is ragged.)
    const [behind, before] = halve(face, (p) => bootFrom - p[Z]);
    let left: Corner[][] = before.length ? [before] : [];
    if (behind.length) {
      const middle = (k: number) => behind.reduce((sum, c) => sum + c[k], 0) / behind.length;
      if (isWing(middle(X), middle(Y), middle(Z))) put('boot', behind);
      else left.push(behind);
    }
    const [a, b, c] = face;
    const level = (b[Z] - a[Z]) * (c[X] - a[X]) - (b[X] - a[X]) * (c[Z] - a[Z]);
    const steep = level < 0.3 * Math.hypot(level, (b[X] - a[X]) * (c[Y] - a[Y]) - (b[Y] - a[Y]) * (c[X] - a[X]), (b[Y] - a[Y]) * (c[Z] - a[Z]) - (b[Z] - a[Z]) * (c[Y] - a[Y]));
    for (const [part, planes] of holes) {
      const next: Corner[][] = [];
      for (const piece of left) {
        // (Most faces are nowhere near most holes.)
        // (And what stands upright under the bonnet is the inside of the wheel arches, not the bonnet.)
        if ((part === 'bonnet' && steep) || planes.some((plane) => piece.every((c) => plane(c) <= 1e-6))) {
          next.push(piece);
          continue;
        }
        let within = piece;
        for (const plane of planes) {
          const [a, b] = halve(within, plane);
          if (b.length) next.push(b);
          within = a;
          if (!a.length) break;
        }
        // (Nor is anything under the bonnet that is well below its skin.)
        const [mx, my, mz] = [X, Y, Z].map((k) => within.reduce((sum, c) => sum + c[k], 0) / (within.length || 1));
        if (part === 'bonnet' && within.length && my < (shape.top(mx, mz) ?? my) - 0.05) next.push(within);
        else if (within.length) put(part, within);
      }
      left = next;
      if (!left.length) break;
    }
    for (const piece of left) put('rest', piece);
  }

  // ---- Each piece as it is seen from outside, from inside, and at its edges.
  const lining = toonMaterial({ bare: true, color: 0x74675c, rimStrength: 0, side: THREE.BackSide });
  const edge = toonMaterial({ bare: true, color: 0x241f20, rimStrength: 0, side: THREE.DoubleSide });
  const open = new THREE.Group();
  open.name = 'opened';
  open.visible = false;
  body.add(open);
  const piece = (part: Part | 'rest', deep: number, into: THREE.Object3D): THREE.Group => {
    const group = new THREE.Group();
    if (made && part !== 'well') {
      const inside = new THREE.Mesh(new THREE.BufferGeometry(), lining);
      const strip = new THREE.Mesh(new THREE.BufferGeometry(), edge);
      const mesh = made.piece(part === 'rest' ? 'shell' : part, (geometry, edges) => {
        inside.geometry = geometry;
        strip.geometry.dispose();
        strip.geometry = edges;
      });
      for (const each of [mesh, inside, strip]) each.userData.bolted = true;
      group.add(mesh, inside, strip);
      into.add(group);
      return group;
    }
    group.userData.cut = part;
    const geometry = toGeometry(cut.get(part) ?? []);
    const mesh = new THREE.Mesh(geometry, whole.material);
    mesh.castShadow = true;
    mesh.userData.panel = part;
    if (tougeAsked()) addInk(mesh, TOUGE_LINE.thick, TOUGE_LINE.colour);
    else addInk(mesh, 0.02);
    const inner = new THREE.Mesh(geometry, lining);
    // (The model's own open edges, at its underside and in its arches, are left as they were.)
    const strip = new THREE.Mesh(rim(geometry, deep, (_x, y) => part === 'rest' && y < 0.3), edge);
    for (const each of [mesh, inner, strip]) each.userData.bolted = true;
    group.add(mesh, inner, strip);
    into.add(group);
    return group;
  };
  piece('rest', 0.05, open);

  const hinge = (x: number, y: number, z: number): [THREE.Group, THREE.Group] => {
    const turns = new THREE.Group();
    turns.position.set(x, y, z);
    const inside = new THREE.Group();
    inside.position.set(-x, -y, -z);
    turns.add(inside);
    body.add(turns);
    return [turns, inside];
  };
  const out = (z: number, y: number) => shape.side(z, y) ?? shape.half;
  const doorAt = cuts.hinge.door;
  const backOf = (list: Array<[number, number]>) => Math.min(...list.map((p) => p[1]));
  const bonnetAt = backOf(cuts.bonnet);
  const [leftTurns, left] = hinge(out(doorAt, 0.6) - 0.03, 0.6, doorAt);
  const [rightTurns, right] = hinge(-(out(doorAt, 0.6) - 0.03), 0.6, doorAt);
  const [bonnetTurns, bonnet] = hinge(0, (shape.top(0, bonnetAt) ?? 0.95) - 0.02, bonnetAt);
  const [bootTurns, boot] = hinge(0, (shape.top(0, bootFrom) ?? 1) - 0.02, bootFrom);
  const roof = new THREE.Group();
  body.add(roof);
  const cutOnes: THREE.Object3D[] = [];
  const windows: THREE.Object3D[] = [];
  const solid: THREE.Object3D[] = [];
  for (const [part, deep, into] of [['left', 0.05, left], ['right', 0.05, right], ['bonnet', 0.028, bonnet], ['boot', 0.03, boot]] as Array<[Part, number, THREE.Object3D]>) {
    const made = piece(part, deep, into);
    cutOnes.push(made);
    solid.push(made.children[0]);
  }
  for (const [part, into] of [['leftGlass', left], ['rightGlass', right]] as Array<[Part, THREE.Object3D]>) windows.push(piece(part, 0.02, into));
  const lid = piece('roof', 0.05, roof);
  cutOnes.push(...windows, lid);

  // ---- What is behind them. A few solids, each with its ink.
  const flat = (color: number, rimStrength = 0.1) => toonMaterial({ bare: true, color, rimStrength });
  const stuff = {
    carpet: flat(0x3d3431, 0), trim: flat(0x4c423d, 0.05), cloth: flat(0x8c7b66), red: flat(0xb83d2e, 0.12), black: flat(0x29272b), iron: flat(0x7d8288, 0.2), steel: flat(0xbcc1c5, 0.25),
    copper: flat(0xb06a3c, 0.25), brass: flat(0xd6a545, 0.3), rubber: flat(0x232126), blue: flat(0x2f6fb5, 0.3), pale: flat(0xe3d9c2, 0.05), canvas: flat(0x54483f, 0.05), wood: flat(0x9a6b41, 0.08),
  };
  type Stuff = keyof typeof stuff;
  const solidOf = (into: THREE.Object3D, geometry: THREE.BufferGeometry, what: Stuff, ink = 0.009): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, stuff[what]);
    mesh.userData.bolted = true;
    mesh.castShadow = true;
    if (ink) addInk(mesh, ink).userData.bolted = true;
    into.add(mesh);
    return mesh;
  };
  const block = (into: THREE.Object3D, [w, h, d]: number[], [x, y, z]: number[], what: Stuff, ink?: number) => {
    const mesh = solidOf(into, new THREE.BoxGeometry(w, h, d), what, ink);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const round = (into: THREE.Object3D, r: number, long: number, [x, y, z]: number[], what: Stuff, along: 'x' | 'y' | 'z' = 'y', ink?: number, r2 = r) => {
    const mesh = solidOf(into, new THREE.CylinderGeometry(r2, r, long, 18), what, ink);
    mesh.position.set(x, y, z);
    if (along === 'x') mesh.rotation.z = Math.PI / 2;
    if (along === 'z') mesh.rotation.x = Math.PI / 2;
    return mesh;
  };
  const pipe = (into: THREE.Object3D, points: number[][], r: number, what: Stuff) =>
    solidOf(into, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 24, r, 10), what, 0.007);

  // (An armrest and a handle on the inside of each door.)
  for (const [s, door] of [[1, left], [-1, right]] as Array<[number, THREE.Object3D]>) {
    cutOnes.push(block(door, [0.07, 0.06, 0.52], [s * (out(0, 0.62) - 0.085), 0.62, -0.02], 'cloth', 0.006), block(door, [0.02, 0.025, 0.11], [s * (out(0.3, 0.76) - 0.07), 0.76, 0.32], 'steel', 0.004));
  }

  // The cabin: the wheel is on the right, as in every car of that country.
  const cabin = new THREE.Group();
  body.add(cabin);
  const wide = out(0, 0.9) - 0.1;
  block(cabin, [wide * 2, 0.05, 2.35], [0, 0.3, -0.45], 'carpet', 0);
  block(cabin, [wide * 2, 0.5, 0.05], [0, 0.55, 0.78], 'carpet', 0);
  block(cabin, [0.2, 0.2, 1.4], [0, 0.4, 0.0], 'trim');
  const dash = block(cabin, [wide * 2 - 0.02, 0.24, 0.34], [0, 0.78, 0.55], 'trim');
  dash.rotation.x = 0.1;
  block(cabin, [0.42, 0.09, 0.2], [-0.35, 0.91, 0.47], 'black');
  for (const x of [-0.44, -0.27]) round(cabin, 0.052, 0.02, [x, 0.905, 0.363], 'pale', 'z', 0.005);
  block(cabin, [0.2, 0.13, 0.03], [0.02, 0.8, 0.37], 'black', 0.005);
  const helm = new THREE.Group();
  helm.position.set(-0.35, 0.8, 0.24);
  helm.rotation.x = -0.42;
  cabin.add(helm);
  solidOf(helm, new THREE.TorusGeometry(0.165, 0.017, 8, 28), 'black', 0.007);
  round(helm, 0.045, 0.03, [0, 0, 0], 'red', 'z', 0.005);
  for (const a of [0, Math.PI, -Math.PI / 2]) {
    const spoke = block(helm, [0.13, 0.026, 0.012], [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0], 'steel', 0.004);
    spoke.rotation.z = a;
  }
  round(cabin, 0.012, 0.18, [0, 0.58, 0.18], 'steel', 'y', 0.004);
  const knob = solidOf(cabin, new THREE.SphereGeometry(0.03, 12, 10), 'brass', 0.005);
  knob.position.set(0, 0.68, 0.18);
  /** A seat with shoulders, facing the nose: the back is one drawn outline, given thickness. */
  const seat = (x: number, what: Stuff): THREE.Group => {
    const group = new THREE.Group();
    const back = new THREE.Shape();
    back.moveTo(-0.2, 0);
    back.bezierCurveTo(-0.26, 0.2, -0.27, 0.36, -0.2, 0.46);
    back.bezierCurveTo(-0.14, 0.5, -0.13, 0.6, -0.1, 0.66);
    back.quadraticCurveTo(0, 0.7, 0.1, 0.66);
    back.bezierCurveTo(0.13, 0.6, 0.14, 0.5, 0.2, 0.46);
    back.bezierCurveTo(0.27, 0.36, 0.26, 0.2, 0.2, 0);
    const up = solidOf(group, new THREE.ExtrudeGeometry(back, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 6 }), what, 0.01);
    up.position.set(0, 0.42, -0.32);
    up.rotation.x = -0.2;
    const pad = block(group, [0.27, 0.36, 0.03], [0, 0.66, -0.262], what === 'red' ? 'black' : 'trim', 0);
    pad.rotation.x = -0.2;
    block(group, [0.44, 0.11, 0.46], [0, 0.43, -0.02], what);
    for (const s of [-1, 1]) block(group, [0.07, 0.13, 0.42], [s * 0.21, 0.5, -0.02], what);
    if (what === 'red') for (const s of [-1, 1]) block(group, [0.035, 0.42, 0.012], [s * 0.07, 0.72, -0.258], 'pale', 0).rotation.x = -0.2;
    group.position.set(x, 0, -0.12);
    cabin.add(group);
    return group;
  };
  const seats = { cloth: [-0.36, 0.36].map((x) => seat(x, 'cloth')), red: [-0.36, 0.36].map((x) => seat(x, 'red')) };
  const bench = new THREE.Group();
  cabin.add(bench);
  block(bench, [wide * 1.7, 0.16, 0.4], [0, 0.46, -1.0], 'cloth');
  block(bench, [wide * 1.7, 0.42, 0.12], [0, 0.68, -1.22], 'cloth').rotation.x = -0.25;
  /** With the seats and the lining out there are bars. */
  const cage = new THREE.Group();
  cabin.add(cage);
  pipe(cage, [[-0.62, 0.32, -0.62], [-0.62, 0.9, -0.62], [-0.5, 1.16, -0.62], [0, 1.2, -0.62], [0.5, 1.16, -0.62], [0.62, 0.9, -0.62], [0.62, 0.32, -0.62]], 0.022, 'pale');
  pipe(cage, [[-0.6, 0.4, -0.63], [0.1, 0.8, -0.63], [0.5, 1.14, -0.63]], 0.018, 'pale');

  // With the roof off: the folded cover behind the seats, and a frame along the top of the windscreen.
  const bare = new THREE.Group();
  body.add(bare);
  {
    const [from, to] = cuts.cover;
    const rows = 14;
    const cols = 16;
    const cover = new THREE.PlaneGeometry(1, 1, cols, rows);
    const p = cover.getAttribute('position');
    const belt = (z: number) => cuts.belt[0] + ((z - from) / (to - from)) * (cuts.belt[1] - cuts.belt[0]);
    for (let j = 0; j <= rows; j++) {
      const z = from + ((to - from) * j) / rows;
      const half = Math.max(0.3, (shape.side(z, belt(z) - 0.03) ?? 0.8) - 0.012);
      for (let i = 0; i <= cols; i++) {
        const u = (i / cols) * 2 - 1;
        // (Folded cloth: a high roll in front, a lower one behind it.)
        const t = j / rows;
        const folds = 0.085 * Math.exp(-(((t - 0.2) / 0.13) ** 2)) + 0.05 * Math.exp(-(((t - 0.52) / 0.12) ** 2)) + 0.012;
        p.setXYZ(j * (cols + 1) + i, u * half, belt(z) - 0.02 + folds * Math.min(1, (1 - Math.abs(u)) * 5), z);
      }
    }
    cover.computeVertexNormals();
    const cloth = solidOf(bare, cover, 'canvas', 0);
    (cloth.material as THREE.Material) = toonMaterial({ bare: true, color: 0x5b4e44, rimStrength: 0.06, side: THREE.DoubleSide });
    const half = (shape.side(from, belt(from) - 0.03) ?? 0.8) - 0.03;
    block(bare, [half * 2, 0.4, 0.03], [0, belt(from) - 0.2, from + 0.01], 'trim', 0);
    const top = cuts.header;
    const pts: number[][] = [];
    for (let x = -top.half; x <= top.half + 1e-6; x += top.half / 6) pts.push([x, (shape.top(Math.abs(x) * 0.96, top.z) ?? 1.35) - 0.012, top.z - 0.005]);
    pipe(bare, pts, 0.02, 'black');
  }

  // The engine, lengthwise, behind its radiator.
  const bay = new THREE.Group();
  body.add(bay);
  // (Its floor and walls stop short of the nose, which draws in at the corners.)
  block(bay, [1.3, 0.04, 0.99], [0, 0.32, 1.345], 'black', 0);
  for (const s of [-1, 1]) block(bay, [0.03, 0.42, 1.0], [s * 0.63, 0.52, 1.32], 'black', 0);
  block(bay, [1.24, 0.6, 0.03], [0, 0.62, 0.9], 'black', 0);
  block(bay, [0.3, 0.26, 0.66], [0, 0.52, 1.34], 'iron');
  block(bay, [0.27, 0.06, 0.62], [0, 0.67, 1.34], 'steel');
  const heads = ([['black', 'iron'], ['black', 'steel'], ['red', 'steel'], ['brass', 'red']] as Array<[Stuff, Stuff]>).map(([cap, rail]) => {
    const group = new THREE.Group();
    bay.add(group);
    const top = new THREE.Shape();
    top.moveTo(-0.12, 0);
    top.lineTo(-0.12, 0.045);
    top.quadraticCurveTo(-0.115, 0.075, -0.08, 0.075);
    top.lineTo(-0.035, 0.075);
    top.lineTo(-0.028, 0.05);
    top.lineTo(0.028, 0.05);
    top.lineTo(0.035, 0.075);
    top.lineTo(0.08, 0.075);
    top.quadraticCurveTo(0.115, 0.075, 0.12, 0.045);
    top.lineTo(0.12, 0);
    solidOf(group, new THREE.ExtrudeGeometry(top, { depth: 0.58, bevelEnabled: false }), cap, 0.009).position.set(0, 0.7, 1.05);
    block(group, [0.05, 0.012, 0.5], [0, 0.755, 1.34], rail, 0.004);
    for (let i = 0; i < 4; i++) round(group, 0.012, 0.03, [0, 0.77, 1.15 + i * 0.125], 'black', 'y', 0.003);
    const filler = round(group, 0.03, 0.025, [0.075, 0.785, 1.12], rail, 'y', 0.005);
    filler.name = 'cap';
    return group;
  });
  for (let i = 0; i < 4; i++) {
    const z = 1.13 + i * 0.14;
    pipe(bay, [[0.12, 0.66, z], [0.22, 0.7, z], [0.3, 0.66, z], [0.33, 0.6, z]], 0.024, 'steel');
    pipe(bay, [[-0.12, 0.64, z], [-0.21, 0.64, z], [-0.26, 0.56, z + (1.4 - z) * 0.4], [-0.27, 0.46, 1.4]], 0.021, 'copper');
  }
  round(bay, 0.055, 0.56, [0.34, 0.58, 1.34], 'steel', 'z');
  for (const [x, r] of [[0, 0.085], [0.1, 0.05], [-0.11, 0.05]]) round(bay, r, 0.035, [x, 0.5 + (x ? 0.1 : 0), 1.7], 'black', 'z');
  // (On the car made of panels it ends between the lamps, whose lids stay on the body.)
  const across = made ? 0.8 : 0.98;
  block(bay, [across, 0.3, 0.06], [0, 0.55, 1.92], 'black');
  block(bay, [across + 0.02, 0.035, 0.085], [0, 0.71, 1.92], 'steel');
  block(bay, [0.2, 0.18, 0.15], [0.47, 0.64, 1.02], 'black');
  for (const x of [0.42, 0.52]) round(bay, 0.013, 0.02, [x, 0.74, 1.02], 'brass', 'y', 0.003);
  const plainBox = block(bay, [0.22, 0.2, 0.26], [-0.45, 0.6, 1.62], 'black');
  const cone = round(bay, 0.085, 0.2, [-0.45, 0.62, 1.66], 'red', 'z', 0.008, 0.06);
  pipe(bay, [[-0.45, 0.64, 1.52], [-0.4, 0.72, 1.3], [-0.2, 0.76, 1.03], [0.1, 0.74, 1.0], [0.32, 0.64, 1.08]], 0.034, 'rubber');
  for (const s of [-1, 1]) round(bay, 0.085, 0.05, [s * 0.52, 0.76, 1.27], 'iron');
  const brace = new THREE.Group();
  bay.add(brace);
  for (const s of [-1, 1]) round(brace, 0.07, 0.02, [s * 0.52, 0.795, 1.27], 'red');
  pipe(brace, [[-0.52, 0.81, 1.27], [-0.3, 0.835, 1.27], [0.3, 0.835, 1.27], [0.52, 0.81, 1.27]], 0.017, 'red');
  const turbo = new THREE.Group();
  bay.add(turbo);
  turbo.position.set(-0.33, 0.6, 1.3);
  solidOf(turbo, new THREE.TorusGeometry(0.07, 0.042, 10, 22), 'steel').rotation.y = 0.25;
  round(turbo, 0.05, 0.1, [0.02, 0, 0.05], 'steel', 'z', 0.007, 0.062);
  round(turbo, 0.036, 0.012, [0.025, 0, 0.105], 'black', 'z', 0);
  solidOf(turbo, new THREE.TorusGeometry(0.055, 0.045, 10, 20), 'copper').position.set(-0.02, 0, -0.11);
  const boostPipe = pipe(bay, [[-0.33, 0.66, 1.33], [-0.42, 0.72, 1.52], [-0.4, 0.68, 1.78], [0, 0.735, 1.84], [0.4, 0.68, 1.75], [0.42, 0.66, 1.55], [0.35, 0.6, 1.5]], 0.032, 'steel');

  // The boot: a tray, the spare, and a box of tools.
  const hold = new THREE.Group();
  body.add(hold);
  const tray = { front: bootFrom, back: shape.back + 0.12 };
  const long = tray.front - tray.back;
  block(hold, [1.36, 0.04, long], [0, 0.62, (tray.front + tray.back) / 2], 'carpet', 0);
  block(hold, [1.36, 0.4, 0.03], [0, 0.82, tray.front + 0.02], 'carpet', 0);
  const spare = solidOf(hold, new THREE.TorusGeometry(0.17, 0.065, 12, 28), 'rubber');
  spare.rotation.x = Math.PI / 2 - 0.12;
  spare.position.set(0.25, 0.72, tray.front - long / 2);
  round(hold, 0.12, 0.05, [0.25, 0.72, tray.front - long / 2], 'steel');
  block(hold, [0.36, 0.14, 0.2], [-0.35, 0.71, tray.front - long / 2], 'red');
  block(hold, [0.16, 0.02, 0.03], [-0.35, 0.8, tray.front - long / 2], 'steel', 0.004);
  /** Nitro lies across the boot, in front of the rest: a small bottle, a big one, or two. */
  const bottles = [1, 2, 3].map((stage) => {
    const set = new THREE.Group();
    hold.add(set);
    const [r, h] = stage === 1 ? [0.06, 0.4] : [0.08, 0.56];
    for (const s of stage === 3 ? [-1, 1] : [0]) {
      const [x, y, z] = [s * 0.31, 0.9, tray.front - 0.12];
      round(set, r, h, [x, y, z], 'blue', 'x', 0.03);
      round(set, 0.022, 0.07, [x + h / 2 + 0.03, y, z], 'brass', 'x', 0.004);
      for (const t of [-0.3, 0.3]) round(set, r + 0.006, 0.03, [x + t * h, y, z], 'steel', 'x', 0.003);
    }
    return set;
  });

  // ---- Opening and shutting.
  const now: Record<Opens, number> = { left: 0, right: 0, bonnet: 0, boot: 0 };
  let lifted = 0;
  const ease = (t: number) => t * t * (3 - 2 * t);
  const panels: Panels = {
    want: { left: 0, right: 0, bonnet: 0, boot: 0 },
    on: { bonnet, boot, roof },
    topless: false,
    bared: false,
    fill(inside) {
      heads.forEach((head, i) => (head.visible = i === inside.engine));
      plainBox.visible = !inside.engine;
      cone.visible = !!inside.engine;
      brace.visible = inside.springs > 0;
      turbo.visible = boostPipe.visible = inside.turbo > 0;
      turbo.scale.setScalar(0.8 + inside.turbo * 0.16);
      bench.visible = !inside.shell;
      cage.visible = inside.shell > 2;
      bottles.forEach((set, i) => (set.visible = i + 1 === inside.nitro));
      seats.cloth.forEach((s) => (s.visible = inside.shell < 2));
      seats.red.forEach((s) => (s.visible = inside.shell >= 2));
    },
    step(dt) {
      for (const name of OPENS) {
        const to = panels.want[name];
        now[name] += Math.sign(to - now[name]) * Math.min(Math.abs(to - now[name]), dt / 0.55);
      }
      const off = panels.topless ? 1 : 0;
      lifted += Math.sign(off - lifted) * Math.min(Math.abs(off - lifted), dt / 0.7);
      leftTurns.rotation.y = -1.08 * ease(now.left);
      rightTurns.rotation.y = 1.08 * ease(now.right);
      bonnetTurns.rotation.x = -0.98 * ease(now.bonnet);
      bootTurns.rotation.x = 1.15 * ease(now.boot);
      roof.position.y = ease(lifted) * 1.6;
      roof.visible = lifted < 1;
      const some = panels.bared || lifted > 0 || OPENS.some((name) => now[name] > 0);
      whole.visible = !some;
      open.visible = some;
      for (const each of cutOnes) each.visible = some;
      for (const each of windows) each.visible = some && lifted === 0;
      cabin.visible = lifted > 0 || now.left > 0 || now.right > 0;
      bare.visible = lifted > 0.4;
      bay.visible = now.bonnet > 0;
      hold.visible = now.boot > 0;
    },
    shut() {
      for (const name of OPENS) panels.want[name] = now[name] = 0;
      lifted = panels.topless ? 1 : 0;
      panels.step(0);
    },
    still() {
      const was = { now: { ...now }, want: { ...panels.want }, lifted };
      panels.shut();
      return () => {
        Object.assign(now, was.now);
        Object.assign(panels.want, was.want);
        lifted = was.lifted;
        panels.step(0);
      };
    },
    hit(ray) {
      // (Shut or open, each panel is asked where it now is; a panel that is not drawn is still there to be touched.)
      const [first] = ray.intersectObjects([...solid, whole], false);
      if (!first) return null;
      const near = ray.intersectObjects(solid, false)[0];
      return near && near.distance < first.distance + 0.06 ? ((near.object.userData.panel as Opens) ?? null) : null;
    },
  };
  panels.fill({ engine: 0, turbo: 0, springs: 0, shell: 0, nitro: 0 });
  panels.step(0);
  return panels;
}
