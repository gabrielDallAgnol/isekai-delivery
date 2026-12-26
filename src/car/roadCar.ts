import * as THREE from 'three';
import { carLights } from './car';
import { carFlat, carStands, carWorld, inked } from './carLight';
import { atOnce, type Steps } from '../steps';
import type { Made } from './maker/made';
import { thinning, type Thinned } from './thin';
import { thinBeside } from './thinBeside';

/**
 * The car as it is driven. In the garage it is a hundred things that can each be opened, taken off or looked at from a
 * hand's breadth away, and every one of them is asked for by itself in every frame. On the road nothing of it opens, and
 * the camera is never nearer than a few metres. So for the road what stands still against something else is laid together
 * with it, by its paint, and has no more faces than can be told apart from there:
 *
 *   on the body    the painted panels with their colours; what is one flat colour; what shines by itself; the ink round
 *                  all of it, which also casts its shadow; and the lines of the joints
 *   the wheels     all four at once, and their ink: one wheel, drawn in four places
 *   the lamps      as they are, for they lift and go down
 *
 * The garage's own car is not changed by this. Its things are taken out of the tree while the car is on the road, where
 * they cost nothing at all, and are put back in the same places when it comes home. What the car wears is read off it
 * each time it goes out, so whatever was bolted on, sprayed or let down is there.
 */
export interface RoadCar {
  /** Drive it: from now on this is what is seen. */
  on(): void;
  /** Home: the whole car again. */
  off(): void;
  readonly out: boolean;
  /** Whatever takes long about it, a little at a time, for the car as it now stands: it need not be done, but then `on` takes that much longer. Nothing to do if it has been done. */
  make(): Steps<void>;
  /** What takes longest of that, done beside the page (thinBeside.ts): `make` then only lays together. It may be left out, and fails for nobody. */
  ahead(): Promise<void>;
  /** All that is drawn of it, by itself: for being handed to the graphics chip before it is first seen (valley/ready.ts). */
  show(): THREE.Object3D;
  /** Once a frame, after its wheels have been turned. */
  update(): void;
}

/** What is left alone on the body: a load, which comes and goes while the car is on the road. */
export const RIDES = 'rides';
/** How far a shape bolted on may leave its own, metres, and how alike its corners stay: its ink and its shadow (maker/sheet.ts has the car's own). */
const INK = { within: 0.0015, alike: 0.8 };
const SHADE = { within: 0.02, alike: -1, shut: true, least: 0.05 };
/** What is seen of a wheel through its spokes ends at a dark disc, this far in from its middle. */
const DISC = -0.02;
/** A thing without ink that is no larger casts no shadow that could be seen, metres. */
const SMALL = 0.2;

type Toon = THREE.MeshToonMaterial & { userData: { uniforms?: Record<string, THREE.IUniform> } };
/** One flat colour, lit as everything is, and nothing more: those can all be one paint. */
const isFlat = (paint: THREE.Material): paint is Toon => {
  const { isMeshToonMaterial, map, userData, emissive } = paint as Toon;
  const u = userData.uniforms;
  return isMeshToonMaterial && !map && !!u && !Object.keys(paint.defines ?? {}).some((d) => d !== 'TOON') && ['toon-round', 'car-flat'].includes(paint.customProgramCacheKey()) && emissive.getHex() === 0 && !u.uGlint.value && !u.uSnows.value && !u.uTurns.value && !u.uThrough.value;
};
const isInk = (paint: THREE.Material): boolean => paint.userData.thick !== undefined && !(paint as THREE.MeshBasicMaterial).map;
const isLit = (paint: THREE.Material): paint is THREE.MeshBasicMaterial => (paint as THREE.MeshBasicMaterial).isMeshBasicMaterial && !isInk(paint) && !(paint as THREE.MeshBasicMaterial).map && !paint.polygonOffset && !paint.transparent;

/** Each corner says its own colour, how strong the light along its edge is, whether it is seen from behind as well, whether it wears the picture (a rim's drawing), and how much it is metal. */
function flatPaint(): THREE.MeshToonMaterial {
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;
  const paint = carFlat({ map: white, alphaTest: 0.5, side: THREE.DoubleSide });
  paint.vertexColors = true;
  const inner = paint.onBeforeCompile;
  paint.onBeforeCompile = (shader, renderer) => {
    inner.call(paint, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSays;\nvarying vec4 vSays;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSays = aSays;');
    shader.fragmentShader = shader.fragmentShader
      .replace('uniform float uRimStrength;', 'varying vec4 vSays;\n#define uRimStrength vSays.x')
      .replace('uniform float uEdge;', '#define uEdge step(0.0001, vSays.x)')
      .replace('uniform float uMetal;', '#define uMetal vSays.w')
      .replace('void main() {', 'void main() {\n  if (!gl_FrontFacing && vSays.y < 0.5) discard;')
      .replace('#include <map_fragment>', 'diffuseColor *= mix(vec4(1.0), texture2D(map, vMapUv), vSays.z);');
  };
  paint.customProgramCacheKey = () => 'road-flat';
  return paint;
}
/** The ink of all of it: the way a corner is moved out for its line is as long as that line is thick. */
function inkPaint(): THREE.MeshBasicMaterial {
  const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, shadowSide: THREE.BackSide });
  inked(paint, 'normal');
  paint.customProgramCacheKey = () => 'road-ink';
  return paint;
}

/** So many of a list are taken over before the page may have a rest. */
const BITE = 1500;

/** Shapes laid together: only the corners that are used are taken over. */
class Gather {
  private lists: Record<string, number[]> = {};
  readonly index: number[] = [];
  /** Faces that are only drawn into the shadow, over the same corners. */
  readonly shade: number[] = [];
  private count = 0;
  constructor(private sizes: Record<string, number>) {
    for (const name of Object.keys(sizes)) this.lists[name] = [];
  }
  /** Begin on another shape: gives back what takes over one corner of it, and says which it is here. */
  corners(take: (from: number, put: (name: string, ...values: number[]) => void) => void): (from: number) => number {
    const known = new Map<number, number>();
    return (from) => {
      const had = known.get(from);
      if (had !== undefined) return had;
      known.set(from, this.count);
      take(from, (name, ...values) => void this.lists[name].push(...values));
      return this.count++;
    };
  }
  get empty(): boolean {
    return !this.index.length;
  }
  *shape(): Steps<THREE.BufferGeometry | null> {
    if (this.empty) return null;
    const shape = new THREE.BufferGeometry();
    for (const [name, size] of Object.entries(this.sizes)) shape.setAttribute(name, new THREE.Float32BufferAttribute(this.lists[name], size)), yield;
    shape.setIndex([...this.index, ...this.shade]);
    shape.setDrawRange(0, this.index.length);
    return shape;
  }
}

/** Draw a mesh's own faces, and into the shadow those laid behind them. */
function shaded(mesh: THREE.Mesh): void {
  let many = 0;
  mesh.onBeforeShadow = (_renderer, _object, _camera, _sun, shape) => {
    many = shape.drawRange.count;
    shape.setDrawRange(many, shape.index!.count - many);
  };
  mesh.onAfterShadow = (_renderer, _object, _camera, _sun, shape) => shape.setDrawRange(0, many);
}

interface Seen { mesh: THREE.Mesh; at: THREE.Matrix4 }
/** What is drawn of a thing, and where it is in it. */
function seenIn(top: THREE.Object3D, but: (o: THREE.Object3D) => boolean): Seen[] {
  const found: Seen[] = [];
  const go = (o: THREE.Object3D, at: THREE.Matrix4): void => {
    if ((o as THREE.Mesh).isMesh) found.push({ mesh: o as THREE.Mesh, at });
    for (const child of o.children) {
      if (!child.visible || but(child)) continue;
      child.updateMatrix();
      go(child, at.clone().multiply(child.matrix));
    }
  };
  go(top, new THREE.Matrix4());
  return found;
}

/**
 * What a paint is on until there is something for it: one face without a size. It has every number a corner can have,
 * because a shader is made for what the first shape had. One made for a shape that did not say which way it faces would
 * lay the evening's shadows wrongly on every shape after it.
 */
function nothing(): THREE.BufferGeometry {
  const shape = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries({ position: 3, normal: 3, uv: 2, color: 3, aSays: 4 })) shape.setAttribute(name, new THREE.Float32BufferAttribute(new Array<number>(size * 3).fill(0), size));
  return shape;
}

/**
 * The dark under her: soft, always there, and blackest where a tyre stands. The sun throws her shadow to one side, and in
 * a street's shade it throws none, but no light ever comes under a car: without this she hung a hand over the road.
 */
export const SHADE_NAME = 'road_shade';
function underHer(): THREE.Mesh {
  const lies = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 6).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      name: 'Car_Shade',
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
      // (What is there already, times this: so it is right on every ground and at every hour.)
      blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.ZeroFactor,
      toneMapped: false,
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        void main() {
          vec2 q = abs(vAt) - vec2(0.62, 1.86);
          float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
          float dark = 0.80 * (1.0 - smoothstep(-0.12, 0.70, d));
          // (A tyre presses its own small dark into the road.)
          float tyre = length((abs(vAt) - vec2(0.77, 1.277)) / vec2(0.20, 0.34));
          dark = max(dark, 0.92 * (1.0 - smoothstep(0.45, 1.0, tyre)));
          gl_FragColor = vec4(mix(vec3(1.0), vec3(0.12, 0.09, 0.15), dark), 1.0);
        }`,
    })
  );
  lies.name = SHADE_NAME;
  lies.position.y = 0.03;
  lies.renderOrder = 1.1;
  lies.visible = false;
  return lies;
}

export function makeRoadCar(root: THREE.Object3D, body: THREE.Object3D, wheels: THREE.Object3D[], made: Made): RoadCar {
  // (The wheels have paints of their own: one that is worn by one thing and by four at once is looked up anew at each change.)
  const paints = { flat: flatPaint(), ink: inkPaint(), wheel: flatPaint(), wheelInk: inkPaint(), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  /** All of it that is on the body, and the wheels, which stand in the car's frame and not in the body's. */
  const onBody = new THREE.Group();
  onBody.name = 'driven';
  const mesh = (name: string, paint: THREE.Material): THREE.Mesh => {
    const one = new THREE.Mesh(nothing(), paint);
    one.name = name;
    one.visible = false;
    one.matrixAutoUpdate = false;
    one.receiveShadow = true;
    return one;
  };
  const four = (name: string, paint: THREE.Material): THREE.InstancedMesh => {
    const all = new THREE.InstancedMesh(nothing(), paint, 4);
    all.name = name;
    all.matrixAutoUpdate = false;
    all.receiveShadow = true;
    // (They are always in sight, and three would ask each time.)
    all.frustumCulled = false;
    return all;
  };
  const flat = mesh('road_flat', paints.flat);
  const lit = mesh('road_lit', paints.lit);
  const ink = mesh('road_ink', paints.ink);
  ink.renderOrder = -1;
  ink.castShadow = true;
  shaded(ink);
  onBody.add(flat, lit, ink);
  /** One mesh for each paint that is not one of those three: the car's own, the joints' ink, what is sprayed, the tubes of the under-glow. */
  const others = new Map<THREE.Material, THREE.Mesh>();
  const wheel = four('road_wheels', paints.wheel);
  const wheelInk = four('road_wheels_ink', paints.wheelInk);
  wheelInk.renderOrder = -1;
  wheelInk.castShadow = true;
  shaded(wheelInk);
  wheelInk.instanceMatrix = wheel.instanceMatrix;
  wheel.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const brakes = mesh('road_brakes', paints.flat);
  const inFrame = new THREE.Group();
  inFrame.name = 'driven_wheels';
  inFrame.add(wheel, wheelInk, brakes);
  const shade = underHer();
  root.add(shade);

  const v = new THREE.Vector3();
  const colour = new THREE.Color();
  const FLAT = { position: 3, normal: 3, uv: 2, color: 3, aSays: 4 };
  const INKED = { position: 3, normal: 3, color: 3 };
  const bare = { position: 3, color: 3 };
  const facesOf = (shape: THREE.BufferGeometry): ArrayLike<number> => shape.index?.array ?? Array.from({ length: shape.getAttribute('position').count }, (_, i) => i);
  /** Take a flat thing over. `hides`: whether a face can never be seen, by where it is and how it looks. */
  const addFlat = function* (to: Gather, { mesh: { geometry, material }, at }: Seen, hides?: (n: THREE.Vector3, x: number, r: number) => boolean): Steps<void> {
    const paint = material as Toon;
    const [p, n, uv] = ['position', 'normal', 'uv'].map((name) => geometry.getAttribute(name));
    const turned = new THREE.Matrix3().getNormalMatrix(at);
    // (What is only seen from behind is turned over.)
    const back = paint.side === THREE.BackSide ? -1 : 1;
    const wears = paint.map ? 1 : 0;
    const corner = to.corners((i, put) => {
      put('position', ...v.fromBufferAttribute(p, i).applyMatrix4(at).toArray());
      put('normal', ...v.fromBufferAttribute(n, i).applyMatrix3(turned).normalize().multiplyScalar(back).toArray());
      put('uv', uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      put('color', paint.color.r, paint.color.g, paint.color.b);
      put('aSays', paint.userData.uniforms!.uRimStrength.value as number, paint.side === THREE.DoubleSide ? 1 : 0, wears, (paint.userData.uniforms!.uMetal?.value as number) ?? 0);
    });
    const index = made.lighter(geometry)?.skin ?? facesOf(geometry);
    const [a, b, c, face] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Triangle()];
    for (let i = 0; i < index.length; i += 3) {
      if (i % BITE === BITE - 3) yield;
      if (hides) {
        face.set(a.fromBufferAttribute(p, index[i]).applyMatrix4(at), b.fromBufferAttribute(p, index[i + 1]).applyMatrix4(at), c.fromBufferAttribute(p, index[i + 2]).applyMatrix4(at));
        const inmost = Math.min(a.x, b.x, c.x);
        if (hides(face.getNormal(v), inmost, Math.max(Math.hypot(a.y, a.z), Math.hypot(b.y, b.z), Math.hypot(c.y, c.z)))) continue;
      }
      const f = [corner(index[i]), corner(index[i + 1]), corner(index[i + 2])];
      to.index.push(...(back < 0 ? [f[0], f[2], f[1]] : f));
    }
  };
  /** The faces of a bolted-on shape as ink and as shadow, worked out once for each shape. */
  const eased = new WeakMap<THREE.BufferGeometry, { ink?: ArrayLike<number>; shade?: ArrayLike<number> }>();
  const ease = (shape: THREE.BufferGeometry) => {
    const had = eased.get(shape) ?? eased.set(shape, {}).get(shape)!;
    const as = (how: Thinned) => thinning(shape.getAttribute('position').array, shape.getAttribute('normal').array, facesOf(shape), how);
    return {
      *ink(): Steps<ArrayLike<number>> {
        return (had.ink ??= yield* as(INK));
      },
      *shade(): Steps<ArrayLike<number>> {
        return (had.shade ??= yield* as(SHADE));
      },
    };
  };
  /** The same faces, worked out beside the page: for the shapes that `build` will ask for. (Several things may have one shape: it is asked for once.) */
  const coming = new WeakMap<THREE.BufferGeometry, { ink?: Promise<unknown>; shade?: Promise<unknown> }>();
  const easeBeside = (shape: THREE.BufferGeometry, which: 'ink' | 'shade'): Promise<unknown> => {
    const had = eased.get(shape) ?? eased.set(shape, {}).get(shape)!;
    if (had[which]) return Promise.resolve();
    const asked = coming.get(shape) ?? coming.set(shape, {}).get(shape)!;
    return (asked[which] ??= thinBeside(shape.getAttribute('position').array, shape.getAttribute('normal').array, facesOf(shape), which === 'ink' ? INK : SHADE).then((index) => void (index && (had[which] ??= index))));
  };
  /** A shadow is cast by the side of a face that looks away from the sun, as three does it; by either, where the paint has two sides. */
  const casts = function* (to: Gather, corner: (i: number) => number, shade: ArrayLike<number>, paint: THREE.Material): Steps<void> {
    for (let i = 0; i < shade.length; i += 3) {
      if (i % BITE === BITE - 3) yield;
      const [a, b, c] = [corner(shade[i]), corner(shade[i + 1]), corner(shade[i + 2])];
      if (paint.side !== THREE.BackSide) to.shade.push(a, b, c);
      if (paint.side !== THREE.FrontSide) to.shade.push(a, c, b);
    }
  };
  /** Take over the ink round a thing, and the thing itself as what casts the shadow: a line (toon.ts, `addInk`) has the same corners as what it is drawn round, but not always the same faces. */
  const addInk = function* (to: Gather, { mesh: line, at }: Seen, ink_: ArrayLike<number>, shade: ArrayLike<number>, of: THREE.Material): Steps<void> {
    const paint = line.material as THREE.MeshBasicMaterial;
    const thick = paint.userData.thick as number;
    const [p, n] = ['position', 'normal'].map((name) => line.geometry.getAttribute(name));
    const turned = new THREE.Matrix3().getNormalMatrix(at);
    const corner = to.corners((i, put) => {
      put('position', ...v.fromBufferAttribute(p, i).applyMatrix4(at).toArray());
      put('normal', ...v.fromBufferAttribute(n, i).applyMatrix3(turned).setLength(thick).toArray());
      put('color', paint.color.r, paint.color.g, paint.color.b);
    });
    for (let i = 0; i < ink_.length; i++) {
      if (i % BITE === BITE - 1) yield;
      to.index.push(corner(ink_[i]));
    }
    yield* casts(to, corner, shade, of);
  };
  /** What casts a shadow and has no ink. */
  const addShade = function* (to: Gather, { mesh: { geometry, material }, at }: Seen): Steps<void> {
    const p = geometry.getAttribute('position');
    const corner = to.corners((i, put) => (put('position', ...v.fromBufferAttribute(p, i).applyMatrix4(at).toArray()), put('normal', 0, 0, 0), put('color', 0, 0, 0)));
    yield* casts(to, corner, yield* ease(geometry).shade(), material as THREE.Material);
  };
  /** Things of one paint, whose shapes may each have some corners' numbers that others have not. */
  const together = function* (things: Seen[]): Steps<THREE.BufferGeometry> {
    const sizes: Record<string, number> = {};
    for (const { mesh: { geometry } } of things) for (const [name, { itemSize }] of Object.entries(geometry.attributes)) sizes[name] = itemSize;
    const all = new Gather(sizes);
    for (const { mesh: { geometry }, at } of things) {
      const from = Object.entries(sizes).map(([name, size]) => ({ name, size, attribute: geometry.getAttribute(name) as THREE.BufferAttribute | undefined }));
      const turned = new THREE.Matrix3().getNormalMatrix(at);
      const corner = all.corners((i, put) => {
        for (const { name, size, attribute } of from) {
          if (!attribute) put(name, ...new Array<number>(size).fill(0));
          else if (name === 'position') put(name, ...v.fromBufferAttribute(attribute, i).applyMatrix4(at).toArray());
          else if (name === 'normal') put(name, ...v.fromBufferAttribute(attribute, i).applyMatrix3(turned).normalize().toArray());
          else for (let k = 0; k < size; k++) put(name, attribute.getComponent(i, k));
        }
      });
      const index = made.lighter(geometry)?.[geometry.getAttribute('aOut') ? 'line' : 'skin'] ?? facesOf(geometry);
      for (let i = 0; i < index.length; i++) {
        if (i % BITE === BITE - 1) yield;
        all.index.push(corner(index[i]));
      }
    }
    return (yield* all.shape())!;
  };
  const wearing = (one: THREE.Mesh, now: THREE.BufferGeometry | null): void => {
    one.visible = !!now;
    if (!now) return;
    one.geometry.dispose();
    one.geometry = now;
  };

  const leftAlone = (o: THREE.Object3D): boolean => o === made.lamps || !!o.userData[RIDES] || o === onBody || o === inFrame;
  /** The one of a wheel's sets of parts that is on it now. */
  const worn = (of: THREE.Object3D): THREE.Object3D => of.children.find((c) => c.visible) ?? of;
  // (By the age of their paints, which is the order three draws them in: where two of them lie in one plane, the later wins.)
  const inOrder = (all: Seen[]): Seen[] => all.sort((a, b) => (a.mesh.material as THREE.Material).id - (b.mesh.material as THREE.Material).id);
  const things = (): { body: Seen[]; wheel: Seen[]; brakes: Seen[] } => ({
    body: inOrder(seenIn(body, leftAlone)),
    wheel: inOrder(seenIn(worn(wheels[0]), () => false)),
    // (Beside each wheel hangs what does not turn with it.)
    brakes: wheels.flatMap((w) => (w.parent === root ? [] : (w.parent!.updateMatrix(), seenIn(w.parent!, (o) => o === w)).map(({ mesh: m, at }) => ({ mesh: m, at: at.premultiply(w.parent!.matrix) })))),
  });
  /** What it was last made from: made again only if that is another car. */
  let as = '';
  const signed = (all: ReturnType<typeof things>): string =>
    [all.body, all.wheel, all.brakes].map((list) => list.map(({ mesh: m, at }) => {
      const paint = m.material as Toon;
      return [m.geometry.uuid, paint.uuid, paint.color?.getHex(), paint.map?.uuid, at.elements.map((n) => n.toFixed(4))].join();
    }).join(';')).join('|');

  let turn = 0;
  /** Read the car off as it now stands, and lay it together. (Whoever begins on it anew leaves what was begun before undone.) */
  const build = function* (): Steps<void> {
    const mine = ++turn;
    const all = things();
    const now = signed(all);
    if (now === as) return;
    yield* made.lighten();
    const flats = new Gather(FLAT);
    const lights = new Gather(bare);
    const lines = new Gather(INKED);
    const byPaint = new Map<THREE.Material, Seen[]>();
    const inks = new Map(all.body.filter(({ mesh: m }) => isInk(m.material as THREE.Material)).map((s) => [s.mesh.parent!, s]));
    for (const thing of all.body) {
      const { mesh: m, at } = thing;
      const paint = m.material as THREE.Material;
      if (isInk(paint)) continue;
      if (isFlat(paint)) yield* addFlat(flats, thing);
      else if (isLit(paint)) {
        const p = m.geometry.getAttribute('position');
        const corner = lights.corners((i, put) => (put('position', ...v.fromBufferAttribute(p, i).applyMatrix4(at).toArray()), put('color', ...colour.copy(paint.color).toArray())));
        for (const i of Array.from(facesOf(m.geometry))) lights.index.push(corner(i));
      } else (byPaint.get(paint) ?? byPaint.set(paint, []).get(paint)!).push(thing);
      const line = inks.get(m);
      if (line) {
        const [inked, shade] = [made.lighter(m.geometry)?.ink ?? (yield* ease(line.mesh.geometry).ink()), m.castShadow ? yield* ease(m.geometry).shade() : []];
        yield* addInk(lines, line, inked, shade, paint);
      } else if (m.castShadow) yield* addShade(lines, thing);
      yield;
    }
    const painted = new Map<THREE.Material, THREE.BufferGeometry>();
    for (const [paint, list] of byPaint) {
      painted.set(paint, yield* together(list));
    }

    // ---- One wheel, its outer side to +x: what lies behind its spokes and in front of its dark disc is not seen from within.
    const turns = new Gather(FLAT);
    const turnsInk = new Gather(INKED);
    let picture: THREE.Texture | null = null;
    const hidden = (n: THREE.Vector3, x: number, r: number) => n.x < -0.5 && x > DISC && r < 0.3;
    for (const thing of all.wheel) {
      const { mesh: m } = thing;
      const paint = m.material as Toon;
      if (isInk(paint)) {
        const of = m.parent as THREE.Mesh;
        const [inked, shade] = [yield* ease(m.geometry).ink(), of.castShadow ? yield* ease(of.geometry).shade() : []];
        yield* addInk(turnsInk, thing, inked, shade, of.material as THREE.Material);
        continue;
      }
      if (paint.map) picture = paint.map;
      yield* addFlat(turns, thing, hidden);
      // (Its dark disc has no ink, but no light falls through it.)
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      if (m.castShadow && !m.children.length && m.geometry.boundingSphere!.radius > SMALL) yield* addShade(turnsInk, thing);
      yield;
    }
    const hangs = new Gather(FLAT);
    for (const thing of all.brakes) yield* addFlat(hangs, thing);
    const shapes: Array<[THREE.Mesh, THREE.BufferGeometry | null]> = [];
    for (const [one, of] of [[flat, flats], [lit, lights], [ink, lines], [wheel, turns], [wheelInk, turnsInk], [brakes, hangs]] as const) shapes.push([one, yield* of.shape()]);

    // ---- All of it is there: now it is put on, at once.
    if (mine !== turn) return;
    as = now;
    for (const one of others.values()) one.visible = false;
    for (const [paint, shape] of painted) {
      let one = others.get(paint);
      if (!one) others.set(paint, (one = mesh('road_paint', paint))), onBody.add(one);
      one.renderOrder = byPaint.get(paint)![0].mesh.renderOrder;
      wearing(one, shape);
    }
    if (picture) paints.wheel.map = picture;
    for (const [one, shape] of shapes) wearing(one, shape);
  };

  /** (What is asked for here is what `build` asks of `ease`, and nothing more.) */
  const ahead = async (): Promise<void> => {
    const all = things();
    if (signed(all) === as) return;
    const wanted: Array<Promise<unknown>> = [made.lightenBeside(thinBeside)];
    const isOwn = new Set(all.body.filter(({ mesh: m }) => made.isOwn(m.geometry)).map(({ mesh: m }) => m));
    const inks = new Map(all.body.filter(({ mesh: m }) => isInk(m.material as THREE.Material)).map(({ mesh: m }) => [m.parent!, m]));
    for (const { mesh: m } of all.body) {
      if (isInk(m.material as THREE.Material)) continue;
      const line = inks.get(m);
      if (line && !isOwn.has(m)) wanted.push(easeBeside(line.geometry, 'ink'));
      if (m.castShadow) wanted.push(easeBeside(m.geometry, 'shade'));
    }
    for (const { mesh: m } of all.wheel) {
      if (isInk(m.material as THREE.Material)) {
        const of = m.parent as THREE.Mesh;
        wanted.push(easeBeside(m.geometry, 'ink'));
        if (of.castShadow) wanted.push(easeBeside(of.geometry, 'shade'));
      } else if (m.castShadow && !m.children.length) {
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        if (m.geometry.boundingSphere!.radius > SMALL) wanted.push(easeBeside(m.geometry, 'shade'));
      }
    }
    await Promise.all(wanted);
  };

  let out = false;
  const taken: Array<[THREE.Object3D, THREE.Object3D[]]> = [];
  const take = (from: THREE.Object3D, but: (o: THREE.Object3D) => boolean): void => {
    const all = [...from.children];
    const go = all.filter((o) => !but(o));
    if (!go.length) return;
    taken.push([from, all]);
    from.remove(...go);
  };
  const m = new THREE.Matrix4();
  const update = (): void => {
    carStands(root);
    if (!out) return;
    wheels.forEach((w, i) => {
      m.identity();
      for (let o: THREE.Object3D | null = worn(w); o && o !== root; o = o.parent) o.updateMatrix(), m.premultiply(o.matrix);
      wheel.setMatrixAt(i, m);
    });
    wheel.instanceMatrix.needsUpdate = true;
    // (Shut, they lie within the shadow of the rest.)
    made.lamps.castShadow = !!made.lampAt;
  };
  return {
    get out() {
      return out;
    },
    on() {
      if (out) return;
      atOnce(build());
      const stand = body.parent!;
      take(body, leftAlone);
      if (stand !== root) take(stand, (o) => o === body);
      for (const w of wheels) {
        for (const set of w.children) take(set, () => false);
        if (w.parent !== root) take(w.parent!, (o) => o === w);
      }
      body.add(onBody);
      root.add(inFrame);
      out = shade.visible = true;
      update();
    },
    off() {
      if (!out) return;
      out = shade.visible = false;
      // (Indoors no street's lantern reaches her, nobody brakes, and the floor under her is concrete.)
      carWorld.uCarLantern.value.w = carLights.uBrake.value = 0;
      carWorld.uCarGround.value.set(0xa39c8c);
      onBody.removeFromParent();
      inFrame.removeFromParent();
      // (In the order they stood in, and with whatever has been put there meanwhile.)
      for (const [from, all] of taken.splice(0)) {
        const since = from.children.filter((o) => !all.includes(o));
        from.add(...all, ...since);
      }
      made.lamps.castShadow = true;
    },
    *make() {
      if (!out) yield* build();
    },
    ahead: () => (out ? Promise.resolve() : ahead()),
    show() {
      const alone = new THREE.Group();
      const lamps = made.lamps.clone();
      alone.add(onBody, inFrame, lamps);
      return alone;
    },
    update,
  };
}
