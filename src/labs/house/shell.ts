import * as THREE from 'three';
import { addInk, toonMaterial } from '../../look/toon';
import { pictureTexture } from './pictures';

/**
 * The painted shell: the house as the simplest solid that can carry its drawings. Four flat walls wear the drawn wall
 * pictures; a hipped thatch roof with deep eaves wears the thatch square; the corner posts, the beam under the roof,
 * the roof's cut edge and its ridge are real pieces, because depth at the eaves is what makes a flat wall read as a
 * building. Nothing else is modelled: doors, windows and boards are paint.
 *
 * The house stands on the origin, front toward +z, sizes in metres.
 */

/** The drawings a shell wears. Any that is missing is shown as a sheet of paper with its name on it. */
export interface ShellPictures {
  front?: HTMLCanvasElement | null;
  side?: HTMLCanvasElement | null;
  thatch?: HTMLCanvasElement | null;
}

export interface ShellOptions {
  /** Plain pale shapes with no drawings and no notes: the guide a drawing is made over. */
  plain: boolean;
  /** Height of the walls. The walls' widths follow from the drawings' shapes. */
  wallHeight: number;
  /** The roof's slope, degrees. Thatch is steep. */
  pitch: number;
  /** How far the roof reaches past the walls. */
  overhang: number;
  /** How thick the thatch is. */
  thatch: number;
  /** How many metres one thatch square covers. */
  thatchSpan: number;
}

export const SHELL_DEFAULTS: ShellOptions = { plain: false, wallHeight: 2.7, pitch: 42, overhang: 0.9, thatch: 0.42, thatchSpan: 3.2 };

export interface Shell {
  group: THREE.Group;
  /** Width (along the front) and depth of the walls. */
  width: number;
  depth: number;
  /** Ground to ridge. */
  height: number;
  /** The radius that holds the whole house on the ground, for keeping the car out. */
  reach: number;
}

const TIMBER = 0x3d2c22;
const UNDER = 0x2b211c;

/** A sheet of paper with a name on it, for a picture that has not been drawn yet. */
export function paperNote(lines: string[], width = 1024, height = 512): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#efe6d2';
  g.fillRect(0, 0, width, height);
  g.strokeStyle = 'rgba(60,44,34,0.5)';
  g.lineWidth = Math.max(4, height / 90);
  g.setLineDash([height / 18, height / 30]);
  g.strokeRect(height / 22, height / 22, width - height / 11, height - height / 11);
  g.setLineDash([]);
  g.fillStyle = '#3d2c22';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const size = Math.min(height / (lines.length + 1.5), width / 14);
  lines.forEach((line, i) => {
    g.font = `${i === 0 ? 600 : 400} ${i === 0 ? size : size * 0.6}px ui-serif, Georgia, serif`;
    g.fillText(line, width / 2, height / 2 + (i - (lines.length - 1) / 2) * size * 1.15);
  });
  return canvas;
}

/**
 * A wall's drawing with the shade of the eaves drawn onto it: soft, and only along the top. The sun's real shadow of
 * a roof this deep covers most of the wall with one hard dark tone, which hides the drawing; a drawn house has a
 * soft band under the eaves and the rest of the wall in the light, and that is what the cut-out beside it shows.
 */
function underEaves(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = canvas.width;
  out.height = canvas.height;
  const g = out.getContext('2d')!;
  g.drawImage(canvas, 0, 0);
  const shade = g.createLinearGradient(0, 0, 0, canvas.height * 0.34);
  shade.addColorStop(0, 'rgba(38,32,52,0.5)');
  shade.addColorStop(0.45, 'rgba(38,32,52,0.26)');
  shade.addColorStop(1, 'rgba(38,32,52,0)');
  g.fillStyle = shade;
  g.fillRect(0, 0, canvas.width, canvas.height * 0.34);
  return out;
}

function wallMaterial(canvas: HTMLCanvasElement | null | undefined, note: string, plain: boolean, mirror = false): THREE.Material {
  if (plain) return toonMaterial({ color: 0xe7dfcf, rimStrength: 0 });
  const tex = pictureTexture(canvas ? underEaves(canvas) : paperNote([note, 'not drawn yet']));
  if (mirror) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
  }
  return toonMaterial({ map: tex, rimStrength: 0.06 });
}

/**
 * The roof as one solid: the thatch on top, the cut edge round the eaves, the underside. `a` and `b` are half the eave
 * rectangle (a along the ridge, a >= b), `eave` the height of the eave's lower edge, `rise` the ridge above it.
 */
function roofGeometry(a: number, b: number, eave: number, rise: number, thick: number, span: number): { top: THREE.BufferGeometry; edge: THREE.BufferGeometry; under: THREE.BufferGeometry } {
  const r = a - b; // half the ridge
  const slope = Math.hypot(b, rise) / b; // metres of roof per metre across
  const surface = (y0: number, flip: boolean) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const tri = (p: number[][], t: number[][]) => {
      const order = flip ? [0, 2, 1] : [0, 1, 2];
      for (const i of order) {
        pos.push(...p[i]);
        uv.push(...t[i]);
      }
    };
    const y1 = y0 + rise;
    // Front and back: the long faces. The thatch runs down the slope, so v climbs with the slope and u runs along the eave.
    for (const s of [1, -1]) {
      const A = [-a, y0, s * b];
      const B = [a, y0, s * b];
      const C = [r, y1, 0];
      const D = [-r, y1, 0];
      const u = (x: number) => (s * x) / span;
      const v1 = (b * slope) / span;
      const quad = s > 0 ? [A, B, C, D] : [B, A, D, C];
      const uvs = s > 0 ? [[u(-a), 0], [u(a), 0], [u(r), v1], [u(-r), v1]] : [[u(a), 0], [u(-a), 0], [u(-r), v1], [u(r), v1]];
      tri([quad[0], quad[1], quad[2]], [uvs[0], uvs[1], uvs[2]]);
      tri([quad[0], quad[2], quad[3]], [uvs[0], uvs[2], uvs[3]]);
    }
    // The two ends.
    for (const s of [1, -1]) {
      const A = [s * a, y0, s * b];
      const B = [s * a, y0, -s * b];
      const C = [s * r, y1, 0];
      tri([A, B, C], [[-b / span, 0], [b / span, 0], [0, (b * slope) / span]]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    return geo;
  };
  // The cut edge: a band round the eaves, as tall as the thatch is thick.
  const pos: number[] = [];
  const uv: number[] = [];
  const corners = [[-a, b], [a, b], [a, -b], [-a, -b]];
  let along = 0;
  for (let i = 0; i < 4; i++) {
    const [x0, z0] = corners[i];
    const [x1, z1] = corners[(i + 1) % 4];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const u0 = along / span;
    const u1 = (along + len) / span;
    const v1 = thick / span;
    pos.push(x0, eave, z0, x1, eave, z1, x1, eave + thick, z1, x0, eave, z0, x1, eave + thick, z1, x0, eave + thick, z0);
    uv.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1);
    along += len;
  }
  const edge = new THREE.BufferGeometry();
  edge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  edge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  edge.computeVertexNormals();
  return { top: surface(eave + thick, false), edge, under: surface(eave, true) };
}

export function buildShell(pictures: ShellPictures, options: Partial<ShellOptions> = {}): Shell {
  const o = { ...SHELL_DEFAULTS, ...options };
  const { front, thatch } = pictures;
  // (With no side wall drawn, the front's own drawing is used: a house is better than a note on its side.)
  const side = pictures.side ?? (front ? front : null);
  const h = o.wallHeight;
  // The walls are as wide as their drawings say, within what a farmhouse can be.
  const width = THREE.MathUtils.clamp(h * (front ? front.width / front.height : 3.4), 4, 16);
  const depth = THREE.MathUtils.clamp(h * (pictures.side ? pictures.side.width / pictures.side.height : 2.3), 3, 11);

  const group = new THREE.Group();
  group.name = 'house_shell';

  // Walls. A box's sides are, in order: +x, -x, +y, -y, +z, -z; each wears its picture upright, seen from outside.
  const inside = toonMaterial({ color: UNDER });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(width, h, depth), [
    wallMaterial(side, 'walls.png (side)', o.plain),
    wallMaterial(side, 'walls.png (side)', o.plain, true),
    inside,
    inside,
    wallMaterial(front, 'walls.png (front)', o.plain),
    // (No back wall is drawn: the back wears the front, the other way round.)
    wallMaterial(front, 'walls.png (front)', o.plain, true),
  ]);
  walls.name = 'walls';
  walls.position.y = h / 2;
  walls.castShadow = true;
  // (No shadows fall on the walls: the eaves' shade is drawn on them, above.)
  walls.receiveShadow = o.plain;
  group.add(walls);

  // Corner posts and the beam the roof sits on: real timber, a hand's width proud of the paint.
  const timber = toonMaterial({ color: o.plain ? 0x8d8276 : TIMBER, rimStrength: 0.08 });
  const post = 0.2;
  const proud = 0.05;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(post, h, post), timber);
      p.name = 'post';
      p.position.set(sx * (width / 2 - post / 2 + proud), h / 2, sz * (depth / 2 - post / 2 + proud));
      p.castShadow = p.receiveShadow = true;
      group.add(p);
      addInk(p, 0.03);
    }
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(width + proud * 2 + 0.08, 0.22, depth + proud * 2 + 0.08), timber);
  beam.name = 'beam';
  beam.position.y = h - 0.11;
  beam.castShadow = beam.receiveShadow = true;
  group.add(beam);

  // The roof. Its ridge runs along the longer side.
  const along = width >= depth;
  const a = (along ? width : depth) / 2 + o.overhang;
  const b = (along ? depth : width) / 2 + o.overhang;
  const tan = Math.tan(THREE.MathUtils.degToRad(o.pitch));
  // The underside meets the top of the wall at the wall, so the eave hangs lower by the overhang's fall.
  const eave = h - o.overhang * tan;
  const rise = b * tan;
  const geo = roofGeometry(a, b, eave, rise, o.thatch, o.thatchSpan);
  const straw = (tint: number, rim: number, along = 0) => {
    if (o.plain) return toonMaterial({ color: new THREE.Color(0xb9ad9c).multiply(new THREE.Color(tint)), rimStrength: 0 });
    const map = pictureTexture(thatch ?? paperNote(['roof.png', 'not drawn yet'], 512, 512), true);
    if (along) {
      // Turned a quarter, so the courses lie along the cap and not round it like hoops on a barrel.
      map.center.set(0.5, 0.5);
      map.rotation = Math.PI / 2;
      map.repeat.set(along / o.thatchSpan, 0.5);
    }
    return toonMaterial({ map, color: tint, rimStrength: rim });
  };
  const roofGroup = new THREE.Group();
  roofGroup.name = 'roof';
  const top = new THREE.Mesh(geo.top, straw(0xffffff, 0.1));
  top.name = 'thatch';
  const edge = new THREE.Mesh(geo.edge, straw(0x9a8a78, 0));
  edge.name = 'thatch_edge';
  const under = new THREE.Mesh(geo.under, toonMaterial({ color: o.plain ? 0x9d9488 : UNDER, rimStrength: 0 }));
  under.name = 'thatch_under';
  for (const m of [top, edge, under]) {
    m.castShadow = m.receiveShadow = true;
    roofGroup.add(m);
  }
  // The ridge: a long rounded cap of darker thatch, lying along the top.
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, (a - b) * 2 + 1.1, 9, 1, false, -Math.PI / 2, Math.PI), straw(0x8c7b68, 0.08, (a - b) * 2 + 1.1));
  ridge.name = 'ridge';
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = eave + o.thatch + rise - 0.16;
  ridge.castShadow = true;
  roofGroup.add(ridge);
  addInk(top, 0.05);
  addInk(ridge, 0.04);
  if (!along) roofGroup.rotation.y = Math.PI / 2;
  group.add(roofGroup);
  addInk(walls, 0.035);

  return { group, width, depth, height: eave + o.thatch + rise + 0.36, reach: Math.hypot(a, b) };
}
