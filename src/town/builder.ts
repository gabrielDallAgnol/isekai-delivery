import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { inkMaterial, toonMaterial, weldedNormals } from '../look/toon';
import { mirrorWater } from '../look/water';
import { pictureTexture } from '../labs/house/pictures';
import { baysOf, boards, plasterColour, wallStrip, type BayAsk, type BayKind, type StripOptions, type WallKit } from './bays';
import { curtain, paperLantern, within } from './props';
import { dressKura, KURA_WHITE } from './kura';
import { coverFor, roofSet, roofWear, type RoofCover } from './roofs';
import { Things, type Thing } from './things';

/**
 * Buildings put together from the painted shell's parts: walls that wear the drawn bays (bays.ts), a roof that wears
 * the drawn thatch, and real timber where depth makes a flat wall read as a building (corner posts, the beam under
 * the roof, eaves). One kit makes every kind of building in the town, so they all look like one hand drew them.
 *
 * Nothing is added to the scene as it is made. Each piece is kept with its material, and `finish()` joins all the
 * pieces that share a material into one mesh: a town of eighty buildings is then a few dozen things to draw and not
 * two thousand, which is what a phone can do.
 *
 * A building stands front toward +z before it is turned, sizes in metres.
 */

export type RoofKind = 'hip' | 'gable' | 'hipgable' | 'pyramid';

export interface BuildingSpec {
  /** What it is called, for its label. */
  name: string;
  /** The ground storey's walls, bay by bay, left to right seen from outside. */
  front: BayAsk[];
  side: BayAsk[];
  /** The back wall; left out, it is the front the other way round. */
  back?: BayAsk[];
  /** A second storey, set in from the first, with a skirt of roof round its foot. */
  upper?: { front: BayAsk[]; side: BayAsk[] };
  roof: RoofKind;
  /** The roof's slope, degrees. */
  pitch?: number;
  overhang?: number;
  /** Which of the roof's colours it wears: 0 fresh straw, 1 weathered, 2 mossy, 3 dark boards. */
  roofTone?: number;
  /** Plaster made pale (a storehouse): 0 to 1. */
  whiten?: number;
  /** The walls made taller or lower than drawn. */
  tall?: number;
  /** A lean-to roof on posts along the front, and what hangs under it. */
  awning?: { cloth?: number };
  /** A paper lantern by the door. */
  lantern?: boolean;
}

/**
 * A building's front as it was made, in the building's own space (its middle at 0, its front toward +z): where its
 * door is, how far its eaves reach, where a lean-to's posts stand. The things at its door are stood by this (props.ts).
 */
export interface Frontage {
  /** The walls' width and depth, and their height. */
  w: number;
  d: number;
  h: number;
  /** How far the roof reaches past the walls. */
  eaves: number;
  /** Each bay of the front wall, left to right seen from outside: what it is, its middle and its width. */
  bays: Array<{ kind: BayKind; x: number; width: number }>;
  /**
   * A lean-to along the front: how far out from the wall its posts stand and where they are along it, and its roof,
   * which reaches `reach` from the wall, is `edge` high at its lower edge and climbs `slope` for each metre back.
   * `thing` is the lean-to as something that can come down (things.ts): what stands on it is made part of that.
   */
  leanTo?: { line: number; posts: number[]; reach: number; edge: number; slope: number; thing?: Thing | null };
  /** How far in front of the building's middle its footprint's middle is (a lean-to moves the footprint forward). */
  forward: number;
}

/** Where a building stands and how much ground it takes, for keeping the car out and for its label. */
export interface Footprint {
  name: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  angle: number;
  height: number;
  /** How its front was made, for standing things at it. */
  front?: Frontage;
  /** The whole building as something that can be knocked flat, if it is small enough: a shed (things.ts). */
  thing?: Thing | null;
}

interface Piece {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  cast: boolean;
  receive: boolean;
  /** The thing it is a piece of, if that thing can break. */
  thing: Thing | null;
}

const TIMBER = 0x3d2c22;
const UNDER = 0x2b211c;
const THATCH_SPAN = 3.2;
/** [top, cut edge, ridge] for each tone of roof. */
const ROOF_TONES: Array<[number, number, number]> = [
  [0xffffff, 0x9a8a78, 0x8c7b68],
  [0xd9d2c6, 0x857869, 0x776a5c],
  [0xcfd8b4, 0x86866a, 0x74755c],
  [0x8f8a86, 0x5c5552, 0x4f4947],
];

/** A flat many-sided face as triangles, fanned from its first corner. Corners that fall on each other are dropped. */
function face(pos: number[], uv: number[], points: number[][], uvs: number[][], flip = false): void {
  const p: number[][] = [];
  const t: number[][] = [];
  points.forEach((point, i) => {
    const last = p[p.length - 1];
    if (last && Math.hypot(point[0] - last[0], point[1] - last[1], point[2] - last[2]) < 1e-5) return;
    p.push(point);
    t.push(uvs[i]);
  });
  if (p.length > 2 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1], p[0][2] - p[p.length - 1][2]) < 1e-5) {
    p.pop();
    t.pop();
  }
  for (let i = 1; i + 1 < p.length; i++) {
    const order = flip ? [0, i + 1, i] : [0, i, i + 1];
    for (const k of order) {
      pos.push(...p[k]);
      uv.push(...t[k]);
    }
  }
}

function shape(pos: number[], uv: number[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

/** A plain box or rod as a shape that joins with the others (no index, the three attributes every piece has). */
function solid(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(out.attributes)) if (!['position', 'normal', 'uv'].includes(name)) out.deleteAttribute(name);
  out.clearGroups();
  return out;
}

/**
 * A roof as a solid: thatch on top, the cut edge round it, the underside, and the flat ends a gable has.
 * `a` and `b` are half the eave rectangle (a along the ridge), `eave` the height of the eave's lower edge, `hipped`
 * how much of the way up the ends slope in before they stand up as a gable: 1 is a hipped roof, 0 a gabled one, and
 * between them is the farmhouse's own roof, hipped below and gabled above.
 */
function roofShapes(a: number, b: number, eave: number, pitch: number, hipped: number, thick: number): { top: THREE.BufferGeometry; edge: THREE.BufferGeometry; under: THREE.BufferGeometry; ends: THREE.BufferGeometry | null; rise: number; ridge: number } {
  const tan = Math.tan(THREE.MathUtils.degToRad(pitch));
  const rise = b * tan;
  const slope = Math.hypot(1, tan);
  const am = a - hipped * b;
  const bm = b * (1 - hipped);
  const span = THATCH_SPAN;
  const surface = (y0: number, flip: boolean) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const ym = y0 + hipped * rise;
    const y1 = y0 + rise;
    for (const s of [1, -1]) {
      // The long faces: thatch runs down the slope, so v climbs with it and u runs along the eave.
      const v = (z: number) => ((b - Math.abs(z)) * slope) / span;
      const points = [[-a, y0, s * b], [a, y0, s * b], [am, ym, s * bm], [am, y1, 0], [-am, y1, 0], [-am, ym, s * bm]];
      face(pos, uv, points, points.map((p) => [(s * p[0]) / span, v(p[2])]), flip !== s < 0);
      // The ends' sloping part.
      if (hipped > 0) {
        const end = [[s * a, y0, s * b], [s * a, y0, -s * b], [s * am, ym, -s * bm], [s * am, ym, s * bm]];
        face(pos, uv, end, end.map((p) => [(-s * p[2]) / span, ((a - Math.abs(p[0])) * slope) / span]), flip);
      }
    }
    return shape(pos, uv);
  };
  // The cut edge: a band as tall as the thatch is thick, round the eaves, and up the rakes of a gable.
  const pos: number[] = [];
  const uv: number[] = [];
  const band = (from: number[], to: number[]) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    face(pos, uv, [from, to, [to[0], to[1] + thick, to[2]], [from[0], from[1] + thick, from[2]]], [[0, 0], [len / span, 0], [len / span, thick / span], [0, thick / span]]);
  };
  const corners = [[-a, eave, b], [a, eave, b], [a, eave, -b], [-a, eave, -b]];
  for (let i = 0; i < 4; i++) {
    const end = i % 2 === 1;
    if (!end || hipped > 0) band(corners[i], corners[(i + 1) % 4]);
    else {
      // A gable's end: the edge climbs to the ridge and comes down again.
      const x = corners[i][0];
      const peak = [x, eave + rise, 0];
      band(corners[i], peak);
      band(peak, corners[(i + 1) % 4]);
    }
  }
  // The upright ends of a gable, where the hip stops: dark, as a smoke vent is.
  let ends: THREE.BufferGeometry | null = null;
  if (hipped < 1 && hipped > 0) {
    const p: number[] = [];
    const t: number[] = [];
    for (const s of [1, -1]) {
      const y0 = eave + thick + hipped * rise;
      face(p, t, [[s * am, y0, s * bm], [s * am, y0, -s * bm], [s * am, eave + thick + rise, 0]], [[0, 0], [1, 0], [0.5, 1]]);
    }
    ends = shape(p, t);
  }
  return { top: surface(eave + thick, false), edge: shape(pos, uv), under: surface(eave, true), ends, rise, ridge: am };
}

/** The cap along a ridge: half a round log of thatch, its courses lying along it. */
function ridgeShape(length: number, radius: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const steps = 6;
  const at = (x: number, k: number) => {
    const angle = (k / steps) * Math.PI;
    return [x, Math.sin(angle) * radius, Math.cos(angle) * radius];
  };
  for (let k = 0; k < steps; k++) {
    const v0 = (k / steps) * 0.5;
    const v1 = ((k + 1) / steps) * 0.5;
    face(pos, uv, [at(-length / 2, k), at(length / 2, k), at(length / 2, k + 1), at(-length / 2, k + 1)], [[0, v0], [length / THATCH_SPAN, v0], [length / THATCH_SPAN, v1], [0, v1]]);
  }
  for (const s of [1, -1]) {
    const fan = [[(s * length) / 2, 0, 0]];
    for (let k = 0; k <= steps; k++) fan.push(at((s * length) / 2, s > 0 ? steps - k : k));
    face(pos, uv, fan, fan.map(() => [0.5, 0.25]));
  }
  return shape(pos, uv);
}

/** Four walls, each with its own picture, upright and the right way round seen from outside. */
function wallShapes(w: number, d: number, y0: number, h: number): { front: THREE.BufferGeometry; back: THREE.BufferGeometry; left: THREE.BufferGeometry; right: THREE.BufferGeometry } {
  const wall = (p0: number[], p1: number[]) => {
    const pos: number[] = [];
    const uv: number[] = [];
    face(pos, uv, [[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y0 + h, p1[1]], [p0[0], y0 + h, p0[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    return shape(pos, uv);
  };
  return {
    front: wall([-w / 2, d / 2], [w / 2, d / 2]),
    back: wall([w / 2, -d / 2], [-w / 2, -d / 2]),
    right: wall([w / 2, d / 2], [w / 2, -d / 2]),
    left: wall([-w / 2, -d / 2], [-w / 2, d / 2]),
  };
}

export class TownBuilder {
  private pieces: Piece[] = [];
  private inks = new Map<number, THREE.BufferGeometry[]>();
  private materials = new Map<string, THREE.Material>();
  readonly footprints: Footprint[] = [];
  /** What can be broken: which pieces are whose, and after `finish()` where each thing's corners are (things.ts). */
  readonly things = new Things();
  /** Every lit lamp as it was made (props.ts, `lit`): where its paper is, how tall, and the thing it is part of. For whoever lays its light on the ground (lights.ts). */
  readonly lamps: Array<{ x: number; y: number; z: number; size: number; thing: Thing | null }> = [];
  private boardTile: HTMLCanvasElement | null = null;
  private thatchMap: THREE.Texture | null = null;
  readonly plaster: number;
  /** The plaster as it is under the eaves, where a gable's end is. */
  private plasterShade: number;

  constructor(
    readonly kit: WallKit,
    private thatch: HTMLCanvasElement | null,
    private light = false
  ) {
    this.plaster = plasterColour(kit);
    this.plasterShade = new THREE.Color(this.plaster).multiply(new THREE.Color(0xb9b3c4)).getHex();
  }

  private material(key: string, make: () => THREE.Material): THREE.Material {
    let m = this.materials.get(key);
    if (!m) this.materials.set(key, (m = make()));
    return m;
  }

  /**
   * A cel material of one colour. `lift` lets it give off a little of its own colour, as the walls do with their
   * pictures, so a small thing in the shade of an eave can still be read.
   */
  flat(colour: number, rim = 0.05, lift = 0): THREE.Material {
    return this.material(`flat${colour}_${rim}_${lift}`, () => toonMaterial({ color: colour, rimStrength: rim, ...(lift ? { emissive: colour, emissiveIntensity: lift } : {}) }));
  }

  /** The same for leaves that turn: larches among the dark conifers. */
  leaves(colour: number, autumn: number, rim = 0.05): THREE.Material {
    return this.material(`leaves${colour}_${autumn}_${rim}`, () => toonMaterial({ color: colour, rimStrength: rim, autumn }));
  }

  /** A flat colour that gives off a little light of its own: paper lanterns, lit screens. */
  glow(colour: number): THREE.Material {
    return this.material(`glow${colour}`, () => toonMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.55, rimStrength: 0, lamp: true }));
  }

  /** The drawn thatch, tinted. `lift` is for straw that is not a roof: a bale under a lean-to, lifted as the walls are. */
  straw(tint: number, rim: number, lift = 0): THREE.Material {
    return this.material(`straw${tint}_${rim}_${lift}`, () => {
      if (!this.thatch) return toonMaterial({ color: new THREE.Color(0xb9ad9c).multiply(new THREE.Color(tint)), rimStrength: 0 });
      // (One picture for every roof; each tone only tints it.)
      this.thatchMap ??= pictureTexture(this.thatch, true);
      const m = toonMaterial({ map: this.thatchMap, color: tint, rimStrength: rim, ...(lift ? { emissive: tint, emissiveIntensity: lift } : {}) });
      if (lift) m.emissiveMap = this.thatchMap;
      return m;
    });
  }

  /**
   * Dyed cloth, seen from both sides: curtains, banners, a parasol, and whatever else in the town is the colour of a
   * dye. The dye is taken down a little toward the colour of unbleached cloth, as cloth takes it: straight from the
   * number it is louder than anything the owner painted.
   */
  cloth(colour: number): THREE.Material {
    return this.material(`cloth${colour}`, () => toonMaterial({ color: new THREE.Color(colour).lerp(new THREE.Color(0xb7a48c), 0.28), rimStrength: 0, side: THREE.DoubleSide, through: 1 }));
  }

  private wall(asks: BayAsk[], options: StripOptions): { material: THREE.Material; width: number; height: number } {
    const strip = wallStrip(this.kit, asks, { ...options, light: this.light });
    const material = this.material(`wall${asks.join(',')}|${options.storey ?? 'ground'}|${options.whiten ?? 0}`, () => {
      const map = pictureTexture(strip.canvas);
      // (Lifted a little by its own picture, so the side of a street that is turned from the sun still shows its drawing.)
      const lampMap = strip.paper ? new THREE.CanvasTexture(strip.paper) : undefined;
      const m = toonMaterial({ map, rimStrength: 0.06, emissive: 0xffffff, emissiveIntensity: 0.2, shadowed: true, lampMap });
      m.emissiveMap = map;
      return m;
    });
    return { material, width: strip.width, height: strip.height };
  }

  /** Planks, as drawn at the foot of the walls: fences, gates, benches, staves. Lifted as the walls are, whose boards they are. */
  planks(): THREE.Material {
    return this.material('planks', () => {
      this.boardTile ??= boards(this.kit);
      const map = pictureTexture(this.boardTile, true);
      const m = toonMaterial({ map, rimStrength: 0.05, emissive: 0xffffff, emissiveIntensity: 0.2 });
      m.emissiveMap = map;
      return m;
    });
  }

  /** Still water that mirrors the sky. */
  water(): THREE.Material {
    return this.material('water', () => mirrorWater());
  }

  /** Keep a piece, moved to where it stands. `ink` is how thick its outline is; 0 leaves it without one. */
  add(geometry: THREE.BufferGeometry, material: THREE.Material, at: THREE.Matrix4, ink = 0, cast = true, receive = true): void {
    const geo = solid(geometry);
    if (ink > 0) {
      const line = weldedNormals(geo).clone();
      line.deleteAttribute('uv');
      line.applyMatrix4(at);
      line.userData.thing = this.things.open;
      const list = this.inks.get(ink) ?? this.inks.set(ink, []).get(ink)!;
      list.push(line);
    }
    geo.applyMatrix4(at);
    this.pieces.push({ geometry: geo, material, cast, receive, thing: this.things.open });
  }

  /** A box, by its size and the middle of its foot. */
  box(material: THREE.Material, at: THREE.Matrix4, w: number, h: number, d: number, x: number, y: number, z: number, ink = 0, turn = 0): void {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (turn) geo.rotateY(turn);
    geo.translate(x, y + h / 2, z);
    this.add(geo, material, at, ink);
  }

  /** An upright round thing, by its radii and the middle of its foot. */
  rod(material: THREE.Material, at: THREE.Matrix4, top: number, bottom: number, h: number, x: number, y: number, z: number, ink = 0, sides = 10): void {
    const geo = new THREE.CylinderGeometry(top, bottom, h, sides);
    geo.translate(x, y + h / 2, z);
    this.add(geo, material, at, ink);
  }

  /**
   * A roof, its eave rectangle centred on (0, 0): returns the height of its ridge. `cover` is what it is roofed with:
   * the thatch, or boards weighted with stones, or tile (roofs.ts), which bring their own thickness and ridge.
   */
  roof(at: THREE.Matrix4, kind: RoofKind, a: number, b: number, eave: number, pitch: number, tone: number, ridgeCap = true, thick = 0.42, wall?: { halfLong: number; halfShort: number; top: number }, cover: RoofCover = 'thatch'): number {
    const wear = cover === 'thatch' ? null : roofWear(this, cover);
    if (wear) thick = wear.thick;
    // (The ridge runs along the longer side.)
    const turned = b > a;
    const place = turned ? at.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)) : at;
    const long = Math.max(a, b);
    const short = Math.min(a, b);
    const hipped = kind === 'gable' ? 0 : kind === 'hipgable' ? 0.52 : 1;
    const shapes = roofShapes(long, short, eave, pitch, hipped, thick);
    const [top, edge, ridge] = ROOF_TONES[tone % ROOF_TONES.length];
    this.add(shapes.top, wear?.top ?? this.straw(top, 0.1), place, 0.05);
    this.add(shapes.edge, wear?.edge ?? this.straw(edge, 0), place);
    this.add(shapes.under, this.flat(UNDER, 0), place);
    if (shapes.ends) this.add(shapes.ends, this.flat(0x33261e, 0.04), place);
    if (kind === 'gable' && wall) {
      // A gable's end wall: plaster from the top of the wall up to the ridge, with a post up its middle.
      const pos: number[] = [];
      const uv: number[] = [];
      const peak = eave + shapes.rise - 0.02;
      for (const s of [1, -1]) {
        face(pos, uv, [[s * wall.halfLong, wall.top, s * wall.halfShort], [s * wall.halfLong, wall.top, -s * wall.halfShort], [s * wall.halfLong, peak, 0]], [[0, 0], [1, 0], [0.5, 1]]);
      }
      this.add(shape(pos, uv), this.flat(this.plasterShade, 0.03), place, 0, true, false);
      for (const s of [1, -1]) this.box(this.flat(TIMBER, 0.08), place, 0.14, peak - wall.top - 0.25, 0.16, s * (wall.halfLong + 0.03), wall.top, 0);
    }
    const peak = eave + thick + shapes.rise;
    if (wear) return wear.crown(place, { kind, long, short, eave: eave + thick, rise: shapes.rise, ridge: shapes.ridge, hipped, cap: ridgeCap });
    if (ridgeCap) {
      const radius = Math.min(0.5, short * 0.16);
      const cap = ridgeShape(shapes.ridge * 2 + Math.min(1.1, short * 0.4), radius);
      cap.translate(0, peak - radius * 0.32, 0);
      this.add(cap, this.straw(ridge, 0.08), place, 0.04);
      return peak + radius * 0.68;
    }
    return peak;
  }

  /** A building, turned by `angle` (radians, anticlockwise seen from above) and stood at (x, z). */
  building(spec: BuildingSpec, x: number, z: number, angle: number): Footprint {
    // A shed is small enough to be knocked flat: all of it is one thing that can break, and its box goes with it.
    let print: Footprint | undefined;
    const thing = spec.name === 'shed' ? this.things.one(() => (print = this.raise(spec, x, z, angle)), { at: new THREE.Matrix4().makeRotationY(angle).setPosition(x, 0, z), radius: 0 }) : null;
    print ??= this.raise(spec, x, z, angle);
    if (thing) {
      thing.box = print;
      print.thing = thing;
    }
    return print;
  }

  private raise(spec: BuildingSpec, x: number, z: number, angle: number): Footprint {
    const at = new THREE.Matrix4().makeRotationY(angle).setPosition(x, 0, z);
    const tall = spec.tall ?? 1;
    const whiten = spec.whiten ?? 0;
    const front = this.wall(spec.front, { whiten });
    const side = this.wall(spec.side, { whiten });
    const back = this.wall(spec.back ?? [...spec.front].reverse(), { whiten });
    const w = front.width;
    const d = side.width;
    const h = front.height * tall;
    const timber = this.flat(TIMBER, 0.08);
    // (A storehouse's walls are plaster to the corners: no timber shows on a kura. kura.ts.)
    const kura = spec.name === 'storehouse';
    const frame = kura ? this.flat(KURA_WHITE, 0.05, 0.2) : timber;
    // What it is roofed with, and that roof's own slope and eave (roofs.ts). `eaves` below stays as the plan asked,
    // so whatever is stood by a building's eaves stands where it did.
    const cover = coverFor(spec.name, spec.roof);
    const asked = spec.overhang ?? 0.9;
    const { pitch, overhang } = roofSet(cover, spec.pitch ?? 42, asked, x, z);

    const storey = (walls: { front: THREE.Material; back: THREE.Material; side: THREE.Material }, sw: number, sd: number, y0: number, sh: number) => {
      const shapes = wallShapes(sw, sd, y0, sh);
      // (No shadows fall on the walls: the shade under the eaves is drawn on them.)
      this.add(shapes.front, walls.front, at, 0, true, false);
      this.add(shapes.back, walls.back, at, 0, true, false);
      this.add(shapes.left, walls.side, at, 0, true, false);
      this.add(shapes.right, walls.side, at, 0, true, false);
      // The outline is the whole box's.
      const outline = new THREE.BoxGeometry(sw, sh, sd);
      outline.translate(0, y0 + sh / 2, 0);
      const line = weldedNormals(solid(outline)).clone();
      line.deleteAttribute('uv');
      line.applyMatrix4(at);
      line.userData.thing = this.things.open;
      (this.inks.get(0.035) ?? this.inks.set(0.035, []).get(0.035)!).push(line);
      // Corner posts and the beam the roof sits on: real timber, a hand's width proud of the paint.
      const post = 0.2;
      const proud = 0.05;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(frame, at, post, sh, post, sx * (sw / 2 - post / 2 + proud), y0, sz * (sd / 2 - post / 2 + proud), 0.03);
      this.box(frame, at, sw + proud * 2 + 0.08, 0.22, sd + proud * 2 + 0.08, 0, y0 + sh - 0.22, 0);
    };
    storey({ front: front.material, back: back.material, side: side.material }, w, d, 0, h);

    let top = h;
    let tw = w;
    let td = d;
    const tan = Math.tan(THREE.MathUtils.degToRad(pitch));
    if (spec.upper) {
      // The skirt: a low roof all round the first storey, which the second rises through.
      const low = 24;
      const reach = 0.75;
      this.roof(at, 'hip', w / 2 + reach, d / 2 + reach, h - reach * Math.tan(THREE.MathUtils.degToRad(low)), low, 3, false, 0.2, undefined, cover);
      const uf = this.wall(spec.upper.front, { whiten, storey: 'upper' });
      const us = this.wall(spec.upper.side, { whiten, storey: 'upper' });
      tw = Math.min(uf.width, w - 1.2);
      td = Math.min(us.width, d - 1.2);
      storey({ front: uf.material, back: uf.material, side: us.material }, tw, td, h + 0.12, uf.height);
      top = h + 0.12 + uf.height;
    }
    // The roof's underside meets the top of the wall at the wall, so the eave hangs lower by the overhang's fall.
    const height = this.roof(at, spec.roof, tw / 2 + overhang, td / 2 + overhang, top - overhang * tan, pitch, spec.roofTone ?? 0, true, spec.roof === 'pyramid' ? 0.3 : 0.42, { halfLong: Math.max(tw, td) / 2, halfShort: Math.min(tw, td) / 2, top }, cover);

    // Where each bay of the front is, for whatever is hung or stood by the door.
    const bays: Frontage['bays'] = [];
    let left = -w / 2 + this.kit.postWidth;
    for (const ask of spec.front) {
      const [kind, which] = ask.split(':') as [BayKind, string | undefined];
      const of = baysOf(this.kit, kind);
      const wide = of[Math.min(of.length - 1, Number(which ?? 0))].width;
      bays.push({ kind, x: left + wide / 2, width: wide });
      left += wide + this.kit.postWidth;
    }
    const door = bays.find((b) => b.kind === 'door')?.x ?? 0;
    let leanTo: Frontage['leanTo'];
    if (kura) dressKura(this, at, w, d, h, bays);

    let reach = overhang;
    if (spec.awning) {
      // A lean-to along the front: boards on a rail, on posts.
      const out = 1.7;
      const high = h - 0.35;
      const fall = 0.42;
      const pos: number[] = [];
      const uv: number[] = [];
      const p = [[-w / 2 - 0.2, high - fall, d / 2 + out], [w / 2 + 0.2, high - fall, d / 2 + out], [w / 2 + 0.2, high, d / 2], [-w / 2 - 0.2, high, d / 2]];
      const t = [[0, 0], [(w + 0.4) / THATCH_SPAN, 0], [(w + 0.4) / THATCH_SPAN, 0.5], [0, 0.5]];
      face(pos, uv, p, t);
      face(pos, uv, p.map((q) => [q[0], q[1] - 0.09, q[2]]), t, true);
      face(pos, uv, [p[0], p[1], [p[1][0], p[1][1] - 0.09, p[1][2]], [p[0][0], p[0][1] - 0.09, p[0][2]]], [[0, 0], [1, 0], [1, 0.03], [0, 0.03]], true);
      // The lean-to can come down (things.ts): its roof and rail are one thing, which has no circle of its own, and
      // each post is another, which holds it up. Knock out half the posts and the roof follows.
      const lean = this.things.one(
        () => {
          this.things.part('leanto', at, w, d, high, fall, out);
          this.add(shape(pos, uv), this.straw(ROOF_TONES[3][0], 0.06), at, 0.04);
          this.box(timber, at, w + 0.4, 0.12, 0.12, 0, high - fall - 0.1, d / 2 + out - 0.15);
        },
        { at: within(at, 0, d / 2 + out / 2), radius: 0, slight: true }
      );
      const posts = Math.max(2, Math.round(w / 3.2) + 1);
      for (let i = 0; i < posts; i++) {
        const stands = within(at, -w / 2 + (i / (posts - 1)) * w, d / 2 + out - 0.15);
        this.things.one(
          () => {
            this.things.part('post', stands, high - fall - 0.04);
            this.box(timber, at, 0.14, high - fall - 0.04, 0.14, -w / 2 + (i / (posts - 1)) * w, 0, d / 2 + out - 0.15, 0.025);
          },
          { at: stands, radius: 0.14, of: lean, holds: true }
        );
      }
      const xs: number[] = [];
      for (let i = 0; i < posts; i++) xs.push(-w / 2 + (i / (posts - 1)) * w);
      leanTo = { line: out - 0.15, posts: xs, reach: out, edge: high - fall, slope: fall / out, thing: lean };
      if (spec.awning.cloth !== undefined) {
        // A shop's curtain hangs from the rail between the two posts its door is behind, and its lantern (an inn's
        // two) from the same rail beside it, where the street can see it (props.ts).
        let k = 0;
        for (let i = 0; i + 1 < xs.length; i++) if (door >= xs[i]) k = i;
        const from = xs[k];
        const to = xs[k + 1];
        const lanterns = spec.lantern ? (spec.upper ? 2 : 1) : 0;
        // (One lantern hangs at the end of the stretch that is nearer the middle of the front.)
        const inner = Math.abs(from) < Math.abs(to) ? -1 : 1;
        const room = 0.52;
        const wide = Math.min(to - from - 0.34 - lanterns * room, 3);
        const mid = (from + to) / 2 - (lanterns === 1 ? (inner * room) / 2 : 0);
        const cloth = spec.awning.cloth;
        this.things.also(lean, () => curtain(this, within(at, mid, d / 2 + out - 0.24, 0, high - fall - 0.11), wide, 0.74, cloth, Math.abs(Math.round(x * 3 + z)) % 2 ? 'ring' : 'disc'));
        for (let i = 0; i < lanterns; i++) {
          const side = i ? -inner : inner;
          // (A lantern can be knocked down by itself, and comes down with the lean-to it hangs from.)
          const hangs = within(at, (side < 0 ? from : to) - side * 0.33, d / 2 + out - 0.21, 0, high - fall - 0.1);
          this.things.one(() => paperLantern(this, hangs), { at: hangs, radius: 0.22, slight: true, low: high - fall - 0.7, of: lean });
        }
      }
      reach = Math.max(reach, out);
    }
    if (spec.lantern && !spec.awning) {
      // With no lean-to to hang from, the lantern is on an arm from the post beside the door, on the side where there is more wall.
      const side = door > 0 ? -1 : 1;
      const bay = bays.find((b) => b.kind === 'door');
      const hangs = within(at, bay ? door + side * (bay.width / 2 + this.kit.postWidth / 2) : w / 2 - 0.5, d / 2, 0, h - 0.74);
      this.things.one(() => paperLantern(this, hangs, 0.5), { at: hangs, out: 0.5, radius: 0.22, slight: true, low: h - 1.34 });
    }
    const print: Footprint = { name: spec.name, x, z, halfW: w / 2 + 0.15, halfD: d / 2 + (spec.awning ? 0.95 : 0.15), angle, height, front: { w, d, h, eaves: asked, bays, leanTo, forward: spec.awning ? 0.8 : 0 } };
    if (spec.awning) {
      // (The awning stands out at the front only: the footprint is moved that way.)
      print.x += Math.sin(angle) * 0.8;
      print.z += Math.cos(angle) * 0.8;
    }
    void reach;
    // (Heard only where the building is being made as a thing that can break, which a shed is.)
    this.things.part('shed', at, w, d, h, overhang, height, spec.roofTone ?? 0);
    this.footprints.push(print);
    return print;
  }

  /** Join everything that shares a material, and hand over the town as one group. */
  finish(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'Town';
    const sets = new Map<string, Piece[]>();
    for (const piece of this.pieces) {
      const key = `${piece.material.uuid}|${piece.cast}|${piece.receive}`;
      (sets.get(key) ?? sets.set(key, []).get(key)!).push(piece);
    }
    for (const pieces of sets.values()) {
      const joined = mergeGeometries(pieces.map((p) => p.geometry), false);
      if (!joined) continue;
      const mesh = new THREE.Mesh(joined, pieces[0].material);
      mesh.castShadow = pieces[0].cast;
      mesh.receiveShadow = pieces[0].receive;
      mesh.frustumCulled = false;
      group.add(mesh);
      this.things.joined(mesh, pieces.map((p) => [p.thing, p.geometry.getAttribute('position').count]));
      for (const p of pieces) p.geometry.dispose();
    }
    for (const [thickness, lines] of this.inks) {
      const joined = mergeGeometries(lines, false);
      if (!joined) continue;
      const mesh = new THREE.Mesh(joined, inkMaterial(thickness));
      mesh.name = 'town_ink';
      mesh.renderOrder = -1;
      mesh.frustumCulled = false;
      group.add(mesh);
      this.things.joined(mesh, lines.map((line) => [line.userData.thing as Thing | null, line.getAttribute('position').count]));
      for (const line of lines) line.dispose();
    }
    this.pieces = [];
    this.inks.clear();
    group.userData.drawn = group.children.length;
    group.userData.lamps = this.lamps;
    return group;
  }
}
