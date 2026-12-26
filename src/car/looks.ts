import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { addInk, toonMaterial } from '../look/toon';
import type { Car } from './car';
import { carFlat, carInk } from './carLight';
import { carNamed, type CarName, type CarSpec } from './cars';
import { bolt, SHAPED, type Stuff } from './kit';
import { measure, type Shape } from './measure';
import { BONNET, cutOf, darkArches, fit, fitsBeside, makeFair, outBy, reshape } from './fitted';
import { drawLines } from './linework';
import { atRest, tougeAsked, tougeBare, tougePart, TOUGE_LINE } from './touge';
import { cutPanels, type Panels } from './panels';
import { BARE, LEVEL, optionNamed, type LookName, type Stance, type Wears } from './wardrobe';

/**
 * What the car wears: its paint, its wheels, how it stands, what is bolted to it and what shines under it. None of it
 * is read by the drive.
 *
 * Paint. The car's colours are the owner's drawing, wrapped round the body, and the drawing is one red in a few tones.
 * So a new colour is not laid over it: wherever the drawing is that red, the red is taken out, how light or dark the
 * painter made it there is kept, and the new colour is put in. Ink lines, glass, lamps and shadows stay the painter's.
 * The four tail lamps are the same red as the body, so they are left alone by where they are. A second colour goes on
 * by a pattern reckoned from where a point is on the car, and everything bolted on is sprayed with the same two.
 *
 * Wheels. The tyre is a solid; the rim is a drawing seen square on (one cell of a sheet of wheels). The gaps between
 * its spokes are found by their darkness and cut out, and behind them lies a brake disc in a dark hollow: so the
 * wheel has real depth when the car is turned, from one flat drawing.
 *
 * Shapes are made in kit.ts to the car's own measurements, and made once each.
 */
export interface Looks {
  readonly spec: CarSpec;
  readonly shape: Shape;
  /** The body, which leans on its springs. */
  readonly body: THREE.Object3D;
  /** Something is roped to the roof, or no longer is: with something to carry, an open car's roof is put back on. */
  carry(something: boolean): void;
  /** Take the front left wheel off (0 on, 1 standing beside the car), to show the brake and the spring behind it, at these stages. `down` is how far the floor is below where the car would have it. */
  wheelOff(by: number, brakes: number, springs: number, down: number): void;
  /** Its doors, bonnet, boot and roof, if this car opens and was asked to (panels.ts). */
  readonly panels: Panels | null;
  /** Put all of it on at once. `rim` is the chosen rim's drawing, or null for the wheels the car came with. */
  wear(wears: Wears, stance: Stance, rim: HTMLCanvasElement | null): void;
  /** Move whatever moves (the under-glow), and say how strongly it shows: 0 in full sun, 1 in the dark. */
  glow(dt: number, strength: number): void;
  /** Where a wheel's middle is, in the world. */
  hub(front: boolean, left: boolean, into: THREE.Vector3): THREE.Vector3;
  /** The colour of the lamps that are fitted. */
  lampColour(): number;
}

const RED = new THREE.Color(0xc94539);
/** How light the red is, reckoned as the shader reckons it. */
const LIGHT = RED.r * 0.5 + RED.g * 0.35 + RED.b * 0.15;
/** The tail lamps on the body, in its own metres: two round ones each side seen from behind, and the lamp's edge seen from the side. */
const KEEP_LAMPS = /* glsl */ `
  float lampFar = min(distance(vec2(abs(vBodyAt.x), vBodyAt.y), vec2(0.458, 0.766)), distance(vec2(abs(vBodyAt.x), vBodyAt.y), vec2(0.673, 0.766)));
  float lampKeep = vBodyAt.z < -1.6 ? (1.0 - smoothstep(0.080, 0.088, lampFar)) * smoothstep(0.690, 0.698, vBodyAt.y) : 0.0;
  if (abs(vBodyAt.x) > 0.55) lampKeep = max(lampKeep, 1.0 - smoothstep(0.92, 1.0, length((vBodyAt.zy - vec2(-2.055, 0.815)) / vec2(0.105, 0.105))));
`;
/** Where the second colour goes, and what the finish does to a colour. `uFit` is the car: its height, where the bonnet and the tail begin, and its sill. */
const SPRAY = /* glsl */ `
uniform vec3 uPaint;
uniform vec3 uPaint2;
uniform float uPainted;
uniform int uSplit;
uniform float uFlake;
uniform float uPearl;
uniform vec4 uFit;
float secondHere(vec3 p) {
  float y = p.y / uFit.x;
  if (uSplit == 1) return step(p.y, uFit.x * 0.41 - 0.03 * p.z);
  if (uSplit == 2) return step(uFit.x * 0.735, p.y) * step(p.z, uFit.y + 0.1) * step(uFit.z + 0.1, p.z);
  if (uSplit == 3) return step(uFit.y + 0.03, p.z) * step(0.0, p.y - uFit.x * 0.5) * step(abs(p.x), 0.66);
  if (uSplit == 4) return step(abs(abs(p.x) - 0.17), 0.1);
  if (uSplit == 5) return max(step(abs(p.x - 0.36), 0.11), step(abs(p.x - 0.55), 0.022));
  if (uSplit == 6) { float d = p.z + (p.y - 0.6) * 1.5; return max(step(d, -0.55), step(abs(d + 0.36), 0.035)); }
  if (uSplit == 7) return step(p.z, uFit.z + 0.5 + (p.y - 0.6) * 0.7);
  if (uSplit == 8) return step(p.y, uFit.x * 0.42 + 0.075 * sin(p.z * 4.2) + 0.03 * sin(p.z * 9.7 + 1.0));
  if (uSplit == 9) return step(0.6, abs(p.x)) * step(length(vec2(p.z + 0.06, p.y - 0.62)), 0.235);
  return 0.0;
}
vec3 sprayed(vec3 p, vec3 colour) {
  if (uPearl > 0.0) {
    float turned = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
    colour = mix(colour, colour.brg * 0.7 + vec3(0.16, 0.14, 0.22), uPearl * smoothstep(0.1, 0.75, turned));
  }
  if (uFlake > 0.0) {
    vec3 cell = floor(p * 95.0);
    float spark = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))) * 43758.5453);
    float seen = fract(spark * 17.0 + dot(normalize(vViewPosition), vec3(3.1, 5.3, 2.7)));
    colour = colour * 0.94 + step(0.8, spark) * smoothstep(0.55, 1.0, seen) * uFlake * (colour * 0.9 + 0.12);
  }
  return colour;
}
`;
const SPLITS = ['none', 'low', 'roof', 'bonnet', 'stripes', 'band', 'slash', 'tail', 'wave', 'disc'];
const FINISH: Record<string, { glint: number; flake: number; pearl: number }> = {
  gloss: { glint: 0.35, flake: 0, pearl: 0 },
  satin: { glint: 0.13, flake: 0, pearl: 0 },
  matt: { glint: 0, flake: 0, pearl: 0 },
  flake: { glint: 0.45, flake: 1, pearl: 0 },
  pearl: { glint: 0.5, flake: 0, pearl: 0.75 },
};
/** How far a rim reaches from the wheel's middle, metres; the tyre's outside never changes. */
const RIMS: Record<string, number> = { small: 0.232, middle: 0.268, large: 0.298 };

export function dress(car: Car, name: CarName = 'coupe', opens = false): Looks {
  const fits = tougeAsked() && car.which === 'generated';
  // (On the car drawn to the model sheet the lids of the lamps are where the sheet has them, and the bonnet opens on its line.)
  const plainSpec = carNamed(name);
  const { made } = car;
  const clean = tougeAsked() || !!made;
  const spec: CarSpec = made ? { ...plainSpec, wing: null, lid: null, popups: plainSpec.popups && { x: 0.565, z: 1.88, wide: 0.27, long: 0.18 }, cuts: plainSpec.cuts && { ...plainSpec.cuts, bonnet: BONNET, boot: { ...plainSpec.cuts.boot, plan: [[-0.65, -1.73], [0.65, -1.73], [0.64, -2.2], [-0.64, -2.2]] } } } : fits ? { ...plainSpec, popups: plainSpec.popups && { x: 0.565, z: 1.9, wide: 0.27, long: 0.18 }, cuts: plainSpec.cuts && { ...plainSpec.cuts, bonnet: BONNET } } : plainSpec;
  const body = car.group.getObjectByName('body') ?? car.group;
  const root = body.parent ?? car.group;
  const wheels = root.children.filter((c) => c.name.startsWith('Wheel_'));
  const spots = wheels.map((w) => w.position.clone());
  const RADIUS = 0.366;
  const HALF = 0.108;
  const ownWing = (x: number, y: number, z: number): boolean => !!spec.wing && y > spec.wing.y - (Math.abs(x) > 0.62 ? 0.045 : 0) + Math.max(0, z - spec.wing.z) * 9 && z < spec.wing.z + 0.02 && Math.abs(x) < 2;
  // (It is measured without what can be taken off it.)
  made?.wear({ wing: 'none', exhaust: 'none', mirrors: 'none' });
  const shape = measure(body, spots, RADIUS, HALF, ownWing);
  made?.wear({});

  // ---- The body stands on its springs by a frame of its own, so how it is set and how it leans do not meet.
  const stand = new THREE.Group();
  root.add(stand);
  stand.add(body);

  // ---- Paint.
  const uniforms = {
    uPaint: { value: RED.clone() }, uPaint2: { value: new THREE.Color(1, 1, 1) }, uPainted: { value: 0 }, uSplit: { value: 0 }, uFlake: { value: 0 }, uPearl: { value: 0 },
    uFit: { value: new THREE.Vector4(shape.high, shape.bonnet.from, shape.deck.to, shape.sill) },
  };
  const plain: THREE.MeshToonMaterial[] = [];
  const glossy: THREE.MeshToonMaterial[] = [];
  body.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const material = mesh.material as THREE.MeshToonMaterial;
    if (!mesh.isMesh || mesh.userData.ink || !material?.isMeshToonMaterial) return;
    // (The free stand-in car is one flat red.)
    if (!material.map) {
      if (material.color.getHex() === 0xc94539) plain.push(material);
      return;
    }
    // (Two meshes may share one paint: it is taught this once.)
    if (glossy.includes(material)) return;
    glossy.push(material);
    const inner = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      inner.call(material, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${SPRAY}\nvoid main() {`).replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          float second = secondHere(vBodyAt);
          if (uPainted + second + uFlake + uPearl > 0.0) {
            vec3 was = diffuseColor.rgb;
            // How much of this is the car's red: it is far redder than it is green, which ink, glass and lamps' glass are not.
            float red = smoothstep(0.30, 0.52, (was.r - max(was.g, was.b)) / max(was.r, 0.02)) * smoothstep(0.02, 0.10, was.r);
            float shade = (was.r * 0.5 + was.g * 0.35 + was.b * 0.15) / ${LIGHT.toFixed(4)};
            ${KEEP_LAMPS}
            #ifdef TOUGE
              lampKeep = 0.0; // (its lamps are drawn over the paint, not in it)
            #endif
            vec3 coat = sprayed(vBodyAt, mix(uPaint, uPaint2, second));
            // (A very dark paint would lose the painter's lighter tones altogether: they are given back as a sheen.)
            vec3 now = coat * min(shade, 1.0) + (coat * 0.55 + 0.10) * max(shade - 1.0, 0.0);
            diffuseColor.rgb = mix(was, now, red * (1.0 - lampKeep));
          }
        }`
      );
    };
    material.customProgramCacheKey = () => `paint:${key}`;
    material.needsUpdate = true;
  });
  /** The same two colours, for what is bolted on: it has no drawing under it. */
  const coat = clean ? tougePart() : toonMaterial({ bare: true, color: 0xffffff, glint: 0.35, rimStrength: 0.2, side: THREE.DoubleSide });
  glossy.push(coat);
  const inner = coat.onBeforeCompile;
  coat.onBeforeCompile = (shader, renderer) => {
    inner.call(coat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBodyAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBodyAt = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBodyAt;').replace('void main() {', `${SPRAY}\nvoid main() {`).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = sprayed(vBodyAt, mix(uPaint, uPaint2, secondHere(vBodyAt)));');
  };
  coat.customProgramCacheKey = () => (clean ? 'coat-touge' : 'coat');

  // ---- Cut so that it opens. (After the paint, which the pieces share; only the shell the lines were measured on.)
  const shell = body.children.find((c) => (c as THREE.Mesh).isMesh && !c.userData.ink) as THREE.Mesh | undefined;
  if (fits && shell) {
    const { attributes } = shell.geometry;
    makeFair(shape, attributes.position.array as Float32Array, attributes.normal.array as Float32Array);
    attributes.position.needsUpdate = attributes.normal.needsUpdate = true;
    for (const was of ['aRest', 'aFaces']) shell.geometry.deleteAttribute(was);
    atRest(shell.geometry);
    darkArches(shape, attributes.position.array, attributes.aFaces.array as Float32Array);
  }
  const panels = opens && spec.cuts && (made || car.which === 'generated') && shell?.geometry.index ? cutPanels(body, shell, shape, spec.cuts, ownWing, made) : null;

  // ---- The wing that is part of the body: which of the body's faces it is, so it can be left out.
  const wings: Array<{ mesh: THREE.Mesh; all: THREE.BufferAttribute; without: THREE.BufferAttribute }> = [];
  body.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const { index } = mesh.geometry ?? {};
    if (!mesh.isMesh || !index || !spec.wing || car.which === 'standin') return;
    const at = mesh.geometry.getAttribute('position');
    const keep: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const middle = (get: (n: number) => number) => (get(a) + get(b) + get(c)) / 3;
      if (!ownWing(middle((n) => at.getX(n)), middle((n) => at.getY(n)), middle((n) => at.getZ(n)))) keep.push(a, b, c);
    }
    if (keep.length < index.count) wings.push({ mesh, all: index, without: new THREE.BufferAttribute(new Uint32Array(keep), 1) });
  });

  // ---- What a kit moves (fitted.ts): the body and whatever has been cut out of it, and what is bolted on to it.
  let cut = cutOf({ ...BARE });
  interface Moves { geometry: THREE.BufferGeometry; at: Float32Array; faces: Float32Array | null; shell: boolean; as: string }
  const moving = new Map<THREE.BufferGeometry, Moves>();
  const canMove = (geometry: THREE.BufferGeometry, isShell: boolean): void => {
    if (moving.has(geometry)) return;
    atRest(geometry);
    moving.set(geometry, { geometry, at: Float32Array.from(geometry.getAttribute('aRest').array), faces: geometry.getAttribute('normal') ? Float32Array.from(geometry.getAttribute('normal').array) : null, shell: isShell, as: '' });
  };
  const move = (geometry: THREE.BufferGeometry): void => {
    const m = moving.get(geometry);
    const as = JSON.stringify(m?.shell ? cut : cut.arches);
    if (!m || m.as === as) return;
    m.as = as;
    const [at, faces] = [geometry.getAttribute('position'), geometry.getAttribute('normal')];
    reshape(shape, cut, m.shell, m.at, m.faces, at.array as Float32Array, m.faces && (faces.array as Float32Array));
    at.needsUpdate = faces.needsUpdate = true;
    geometry.computeBoundingSphere();
  };
  const shells: THREE.BufferGeometry[] = [];
  if (fits) {
    body.children.forEach((c) => (c as THREE.Mesh).isMesh && !c.userData.ink && shells.push((c as THREE.Mesh).geometry));
    body.traverse((c) => c.userData.cut && c.children.forEach((piece) => shells.push((piece as THREE.Mesh).geometry)));
    for (const geometry of shells) canMove(geometry, true);
  }

  // ---- Shapes: made the first time each is worn.
  const flat = (color: number, rim = 0.1, metal = 0): THREE.Material => carFlat({ color, rimStrength: rim, side: THREE.DoubleSide, metal });
  const lit = (color: number): THREE.Material => new THREE.MeshBasicMaterial({ color });
  const stuffs: Record<Stuff, THREE.Material> = {
    paint: coat, dark: flat(0x2a2a2f, 0.12), mesh: flat(0x111114, 0), iron: flat(0x565b63, 0.22, 0.5), brass: flat(0xd6a545, 0.3, 0.7), wood: flat(0xb0814c, 0.08), steel: flat(0xb4bac0, 0.25, 0.8),
    pale: flat(0xd9d8d0, 0), red: flat(0xc9402c, 0.12), copper: flat(0xb9713f, 0.25, 0.7), lens: lit(0xfff6d8), amber: lit(0xffc23e), paper: lit(0xffd98e),
    skin: fits ? (shell!.material as THREE.Material) : coat, darkskin: fits ? tougeBare(0x2a2a2f) : coat, ironskin: fits ? tougeBare(0x565b63) : coat,
  };
  const shapes = new Map<string, THREE.Group | null>();
  const worn = new Map<LookName, THREE.Group>();
  const put = (look: LookName, option: string): void => {
    // (A car made of panels has these cut to fit it, or goes without: none of the old ones is hung on it.)
    if (made && ['front', 'sides', 'rear', 'arches', 'lamps'].includes(look)) return;
    const id = `${look}/${option}${fits ? fitsBeside(look, cut) : ''}`;
    if (!shapes.has(id)) {
      const bits = (fits && fit(look, option, shape, cut)) || bolt(look, option, shape, spec);
      const group = bits && new THREE.Group();
      if (bits && group) {
        for (const [stuff, geometry] of bits.welded()) {
          const mesh = new THREE.Mesh(geometry, stuffs[stuff]);
          mesh.userData.bolted = true;
          mesh.castShadow = mesh.receiveShadow = true;
          if (!['lens', 'amber', 'mesh', 'pale'].includes(stuff)) {
            const line = addInk(mesh, 0.011, clean ? TOUGE_LINE.colour : undefined);
            line.userData.bolted = true;
            if (made) line.material = carInk(0.011, TOUGE_LINE.colour);
          }
          if (fits) canMove(geometry, false);
          group.add(mesh);
        }
      }
      shapes.set(id, group);
    }
    const now = shapes.get(id) ?? null;
    if (fits) now?.children.forEach((c) => move((c as THREE.Mesh).geometry));
    const was = worn.get(look);
    if (was === now) return;
    was?.removeFromParent();
    // (What sits on a panel moves with it.)
    const on = panels && (look === 'bonnet' || look === 'lamps' ? panels.on.bonnet : look === 'wing' ? panels.on.boot : look === 'roof' ? panels.on.roof : null);
    if (now) (on || body).add(now), worn.set(look, now);
    else worn.delete(look);
  };

  // ---- Wheels. Each hangs in a holder of its own, which leans in and stands out; the car turns and steers the wheel in it.
  const holders = wheels.map((wheel, i) => {
    const holder = new THREE.Group();
    holder.position.copy(spots[i]);
    root.add(holder);
    holder.add(wheel);
    wheel.position.set(0, 0, 0);
    return holder;
  });
  const isRight = (i: number) => wheels[i].name.endsWith('R');
  const rubber = carFlat({ color: 0x232126, rimStrength: 0.1 });
  const hollow = carFlat({ color: 0x1a191d, rimStrength: 0, side: THREE.DoubleSide });
  const iron = carFlat({ color: 0x777c82, rimStrength: 0.1, metal: 0.6 });
  const caliper = carFlat({ color: 0xc9a13a, rimStrength: 0.1, metal: 0.4 });
  const barrel = carFlat({ color: 0xbfc4c9, rimStrength: 0.2, metal: 0.7, side: THREE.DoubleSide });
  const face = carFlat({ alphaTest: 0.5, rimStrength: 0, metal: 0.35 });
  const wall = carFlat({ color: 0xe9e4d6, rimStrength: 0 });
  const tyres = new Map<string, THREE.Group[]>();
  /** The four wheels at one size of rim, made the first time that size is worn. */
  const sized = (size: string): THREE.Group[] => {
    const had = tyres.get(size);
    if (had) return had;
    const RIM = RIMS[size] ?? RIMS.middle;
    const profile = [[RIM, -HALF * 0.86], [RIM + 0.02, -HALF], [RADIUS - 0.03, -HALF], [RADIUS - 0.008, -HALF * 0.82], [RADIUS, -HALF * 0.5], [RADIUS, HALF * 0.5], [RADIUS - 0.008, HALF * 0.82], [RADIUS - 0.03, HALF], [RIM + 0.02, HALF], [RIM, HALF * 0.86]].map(([r, y]) => new THREE.Vector2(r, y));
    const tyreShape = new THREE.LatheGeometry(profile, 40).rotateZ(-Math.PI / 2);
    const barrelShape = new THREE.CylinderGeometry(RIM + 0.004, RIM - 0.03, HALF * 1.5, 40, 1, true).rotateZ(-Math.PI / 2);
    const faceShape = new THREE.CircleGeometry(RIM + 0.004, 40).rotateY(Math.PI / 2);
    const [r0, r1] = [RIM + 0.02, RADIUS - 0.03];
    const band = (a: number, b: number) => new THREE.RingGeometry(r0 + (r1 - r0) * a, r0 + (r1 - r0) * b, 40).rotateY(Math.PI / 2);
    const [broad, thin] = [band(0.12, 0.78), band(0.45, 0.72)];
    const made = wheels.map((wheel, i) => {
      const group = new THREE.Group();
      group.name = 'made';
      // (The model's left is +x: a left wheel's outer face looks along +x, a right one's is turned half round.)
      if (isRight(i)) group.rotation.y = Math.PI;
      const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, as = ''): THREE.Mesh => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.x = x;
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.name = as;
        group.add(mesh);
        return mesh;
      };
      const line = addInk(add(tyreShape, rubber), 0.012);
      if (car.made) line.material = carInk(0.012, TOUGE_LINE.colour);
      add(barrelShape, barrel, 0.012);
      add(new THREE.CircleGeometry(RIM, 32).rotateY(Math.PI / 2), hollow, -0.02);
      add(new THREE.CylinderGeometry(0.17, 0.17, 0.016, 32).rotateZ(Math.PI / 2), iron, 0.0);
      add(faceShape, face, HALF * 0.72);
      add(broad, wall, HALF + 0.002, 'broad');
      add(thin, wall, HALF + 0.002, 'thin');
      group.visible = false;
      wheel.add(group);
      return group;
    });
    tyres.set(size, made);
    return made;
  };
  // The brake's caliper does not turn with the wheel; it hangs beside it.
  const calipers = wheels.map((wheel, i) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.075), caliper);
    mesh.position.set((isRight(i) ? -1 : 1) * 0.022, 0.03, wheel.name.includes('_F') ? -0.135 : 0.135);
    mesh.visible = false;
    holders[i].add(mesh);
    return mesh;
  });
  const own = wheels.map((wheel) => wheel.children.filter((c) => c.name !== 'made'));
  let rimWas: HTMLCanvasElement | null = null;
  const metalOf = (n: string): THREE.Color => {
    const metal = new THREE.Color(optionNamed('metal', n)?.hex ?? 0xffffff);
    return n === 'white' ? metal.multiplyScalar(1.35) : metal;
  };
  const shoe = (wears: Wears, stance: Stance, rim: HTMLCanvasElement | null): void => {
    if (rim && rim !== rimWas) {
      face.map?.dispose();
      face.map = pictureTexture(cutGaps(rim));
      face.needsUpdate = true;
      rimWas = rim;
    }
    const metal = metalOf(wears.metal);
    face.color.copy(metal);
    barrel.color.set(0xbfc4c9).multiply(metal);
    wall.color.set({ white: 0xe9e4d6, line: 0xd1372a, gold: 0xe0ac3c }[wears.tyre] ?? 0xe9e4d6);
    const now = rim ? sized(wears.size) : null;
    wheels.forEach((wheel, i) => {
      // (A wheel that is itself the drawn mesh keeps its place and is only not drawn; its children still are.)
      if ((wheel as THREE.Mesh).isMesh) wheel.layers.set(rim ? 31 : 0);
      for (const part of own[i]) part.visible = !rim;
      for (const set of tyres.values()) set[i].visible = set === now;
      now?.[i].children.forEach((part) => {
        if (part.name) part.visible = part.name === 'broad' ? wears.tyre === 'white' : wears.tyre === 'line' || wears.tyre === 'gold';
      });
      calipers[i].visible = !!rim;
      const out = isRight(i) ? -1 : 1;
      holders[i].position.x = spots[i].x + out * (stance.poke * 0.01 + (fits ? outBy(wears.arches, wheels[i].name.includes('_F')) : (made?.outBy(wears.arches, wheels[i].name.includes('_F')) ?? 0)));
      if (made) {
        // (Let down, the body comes over the wheel: it stands as far out as the wing has room for, and no further.)
        const front = wheels[i].name.includes('_F');
        const room = made.roomFor(front, -(front ? stance.front : stance.rear) * 0.01, THREE.MathUtils.degToRad(stance.lean), HALF * (now ? 1 + stance.poke * 0.035 : 1), wears.arches);
        holders[i].position.x = out * Math.min(Math.abs(holders[i].position.x), room);
      }
      holders[i].rotation.z = out * THREE.MathUtils.degToRad(stance.lean);
      // (Wide wheels are fat ones: the tyre grows with it, so they do not look like coins on sticks.)
      if (now) now[i].scale.x = 1 + stance.poke * 0.035;
    });
  };

  // ---- Under-glow: a light laid on the ground round the car, and the tubes it comes from.
  // (`uWheels`: from the car's own frame into each wheel's, its outer side to +x, so that the light is not laid over a tyre. Far off where there is no need of it.)
  const shine = { uWheels: { value: spots.map(() => new THREE.Matrix4().makeTranslation(-1e3, 0, 0)) }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uStrength: { value: 0 }, uTime: { value: 0 }, uPulse: { value: 0 }, uHalf: { value: new THREE.Vector2(shape.half - 0.02, (shape.front - shape.back) / 2 - 0.12) } };
  const PULSE = /* glsl */ `
    uniform vec3 uA; uniform vec3 uB; uniform float uStrength; uniform float uTime; uniform int uPulse; uniform vec2 uHalf;
    vec3 lightAt(vec2 p) {
      float by = 1.0;
      if (uPulse == 1) by = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.9));
      if (uPulse == 2) by = 0.18 + 0.82 * pow(0.5 + 0.5 * cos(atan(p.x / uHalf.x, p.y / uHalf.y) * 2.0 - uTime * 4.0), 2.0);
      if (uPulse == 3) by = 0.72 + 0.16 * sin(uTime * 13.0) * sin(uTime * 7.3) + 0.12 * sin(uTime * 31.0);
      return mix(uB, uA, smoothstep(-0.35, 0.35, p.y / uHalf.y)) * by;
    }`;
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 7).rotateX(-Math.PI / 2).translate(0, 0, (shape.front + shape.back) / 2),
    new THREE.ShaderMaterial({
      uniforms: shine, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
      vertexShader: 'varying vec2 vAt; varying vec3 vWay; void main() { vAt = position.xz; vWay = position + vec3(0.0, 0.035, 0.0) - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vAt; varying vec3 vWay; ${PULSE}
uniform mat4 uWheels[4];
      // Does the line of sight go through a drum of this size, before it comes to the floor? (Both as the wheel has them.)
      bool drum(vec3 from, vec3 way, float half_, float r) {
        vec2 slab = (vec2(-1.0, 1.0) * half_ - from.x) / (abs(way.x) < 1e-4 ? 1e-4 : way.x);
        float a = dot(way.yz, way.yz), b = dot(from.yz, way.yz), c = dot(from.yz, from.yz) - r * r;
        float h = b * b - a * c;
        if (h <= 0.0) return false;
        h = sqrt(h);
        // (Its light lies 35 mm over the floor; it starts from above the whole wheel, so nothing on this side of the light is lit either.)
        return max(max(min(slab.x, slab.y), (-b - h) / a), 0.0) < min(min(max(slab.x, slab.y), (-b + h) / a), 0.835);
      }
      /** 0 where a tyre stands in the way; less light than elsewhere in under the arch behind it. */
      float past(mat4 wheel) {
        vec3 at = (wheel * vec4(vAt.x, 0.035, vAt.y, 1.0)).xyz;
        if (at.x < -1e2) return 1.0;
        vec3 way = mat3(wheel) * (vWay / max(-vWay.y, 1e-4));
        vec3 from = at - way * 0.8;
        float ink = 0.009 * clamp(length(vWay) / 3.8, 0.22, 1.0);
        // (The tyre's own shape, near enough: its shoulders are round.)
        if (drum(from, way, ${HALF} + ink, ${RADIUS} + ink) && (drum(from, way, ${(HALF * 0.7).toFixed(4)}, ${RADIUS - 0.001} + ink) || drum(from, way, ${(HALF * 0.88).toFixed(4)}, ${RADIUS - 0.011} + ink) || drum(from, way, ${HALF} + ink, ${RADIUS - 0.027}))) return 0.0;
        float under = (1.0 - smoothstep(0.02, 0.12, at.x)) * smoothstep(-0.45, -0.3, at.x) * (1.0 - smoothstep(0.3, 0.44, abs(at.z)));
        return 1.0 - 0.85 * under;
      }
      void main() {
        float seen = 1.0;
        for (int i = 0; i < 4; i++) seen *= past(uWheels[i]);
        if (seen <= 0.0) discard;
        vec2 q = abs(vAt) - uHalf + 0.25;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.25;
        float far = d > 0.0 ? exp(-d * 2.9) : exp(d * 1.6);
        far *= 1.0 - smoothstep(0.7, 1.25, d);
        gl_FragColor = vec4(lightAt(vAt) * far * uStrength * 1.25 * seen, 1.0);
      }`,
    })
  );
  pool.position.y = 0.035;
  /** Where the wheels are now: how far out, how they lean, how they are steered. (Not how far they have rolled.) */
  const wheelFrames = (): void => {
    if (!made) return;
    wheels.forEach((wheel, i) => {
      holders[i].updateMatrix();
      const turn = new THREE.Matrix4().makeRotationY(wheel.rotation.y + (isRight(i) ? Math.PI : 0)).setPosition(wheel.position);
      const wide = new THREE.Matrix4().makeScale(wheel.children.find((c) => c.name === 'made' && c.visible)?.scale.x ?? 1, 1, 1);
      shine.uWheels.value[i].copy(holders[i].matrix).multiply(turn).multiply(wide).invert();
    });
  };
  pool.renderOrder = 2;
  pool.visible = false;
  root.add(pool);
  const tubes = new THREE.Group();
  const tubeStuff = new THREE.ShaderMaterial({
    uniforms: shine,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; ${PULSE} void main() { gl_FragColor = vec4(lightAt(vAt) * 1.5 + 0.25, 1.0); }`,
  });
  const long = shape.axles.front - shape.axles.rear - 2 * RADIUS - 0.3;
  for (const s of [-1, 1]) tubes.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, long).translate(s * (shape.half - (made ? 0.16 : 0.05)), shape.sill + (made ? 0.02 : -0.005), 0), tubeStuff));
  // (The one at the back lies in front of the opening a kit may have under the tail.)
  for (const z of [shape.front - 0.2, shape.back + (made ? 0.44 : 0.2)]) tubes.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.03).translate(0, (z > 0 ? shape.chin : shape.hem) - 0.005, z), tubeStuff));
  tubes.visible = false;
  tubes.traverse((o) => (o.userData.bolted = true));
  body.add(tubes);

  // ---- Behind a wheel: a disc, a caliper and a spring for each stage of each, on the front left corner.
  const cornerAt = Math.max(0, wheels.findIndex((w) => w.name === 'Wheel_FL'));
  const corner = new THREE.Group();
  corner.visible = false;
  corner.position.set(spots[cornerAt].x - 0.02, spots[cornerAt].y, spots[cornerAt].z);
  stand.add(corner);
  const tint = (color: number, rim = 0.15) => toonMaterial({ bare: true, color, rimStrength: rim });
  const part = (into: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.userData.bolted = true;
    addInk(mesh, 0.007).userData.bolted = true;
    into.add(mesh);
    return mesh;
  };
  const [disc, dull, bolts] = [tint(0xb9bec2, 0.25), tint(0x6f7479), tint(0xd8dadb)];
  const brakeSets = ([[0.15, 0x6f7479, 0.1], [0.165, 0xc9a13a, 0.12], [0.18, 0xc9a13a, 0.15], [0.198, 0xc9402c, 0.19]] as const).map(([r, colour, long]) => {
    const set = new THREE.Group();
    corner.add(set);
    part(set, new THREE.CylinderGeometry(r, r, 0.028, 36).rotateZ(Math.PI / 2), disc);
    part(set, new THREE.CylinderGeometry(0.08, 0.08, 0.05, 24).rotateZ(Math.PI / 2), dull, 0.02);
    for (let i = 0; i < 5; i++) part(set, new THREE.CylinderGeometry(0.009, 0.009, 0.04, 8).rotateZ(Math.PI / 2), bolts, 0.055, Math.cos(i * 1.2566) * 0.05, Math.sin(i * 1.2566) * 0.05);
    // (Holes drilled through the better ones: dark dots, in two rings.)
    if (r > 0.17) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 8).rotateY(Math.PI / 2), hollow); mesh.position.set(0.0155, Math.cos(a) * (i % 2 ? r - 0.03 : r - 0.062), Math.sin(a) * (i % 2 ? r - 0.03 : r - 0.062)); set.add(mesh); }
    const grip = part(set, new THREE.BoxGeometry(0.085, long, 0.075), tint(colour), 0, 0.03, -(r - 0.02));
    grip.rotation.x = 0.12;
    if (r > 0.17) for (const y of [-0.04, 0.04]) part(grip, new THREE.CylinderGeometry(0.02, 0.02, 0.012, 14).rotateZ(Math.PI / 2), dull, 0.046, y, 0);
    return set;
  });
  const springSets = ([[0x3a3a40, 5, 0.013], [0x3f6f8f, 5, 0.014], [0xd8a62f, 6, 0.015], [0xc9402c, 7, 0.016]] as const).map(([colour, turns, thick], i) => {
    const set = new THREE.Group();
    corner.add(set);
    set.position.set(-0.1, 0.09, 0);
    set.rotation.z = 0.1;
    const coil = new THREE.CatmullRomCurve3(Array.from({ length: turns * 12 + 1 }, (_, n) => new THREE.Vector3(Math.cos((n / 12) * Math.PI * 2) * 0.062, 0.02 + (n / (turns * 12)) * 0.25, Math.sin((n / 12) * Math.PI * 2) * 0.062)));
    part(set, new THREE.TubeGeometry(coil, turns * 24, thick, 8), tint(colour));
    part(set, new THREE.CylinderGeometry(0.03, 0.03, 0.32, 16), i === 3 ? tint(0xd6a545, 0.3) : dull, 0, 0.1, 0);
    part(set, new THREE.CylinderGeometry(0.075, 0.075, 0.018, 20), dull, 0, 0.005, 0);
    return set;
  });
  part(corner, new THREE.CylinderGeometry(0.022, 0.022, 0.5, 10).rotateZ(Math.PI / 2), dull, -0.28, -0.04, 0);

  // (And the dark of the arch, behind them.)
  const arch = new THREE.Shape();
  arch.absarc(0, 0, 0.335, -0.5, Math.PI + 0.5, false);
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(arch, 24).rotateY(Math.PI / 2), hollow);
  dark.position.x = -0.163;
  dark.userData.bolted = true;
  corner.add(dark);

  /** A part made for this car, the one it came with, or an empty place for an older one to be bolted on. */
  const madeOr = (slot: string, name: string): string => (name === 'own' || made?.has(slot, name) ? name : 'none');
  let open = false;
  let carries = false;
  let lamps = 'own';
  const looks: Looks = {
    spec,
    shape,
    body,
    panels,
    wear(wears, stance, rim) {
      const hex = optionNamed('paint', wears.paint)?.hex ?? 0xc94539;
      uniforms.uPainted.value = wears.paint === BARE.paint ? 0 : 1;
      uniforms.uPaint.value.set(hex);
      uniforms.uPaint2.value.set(optionNamed('paint2', wears.paint2)?.hex ?? 0xffffff);
      uniforms.uSplit.value = Math.max(0, SPLITS.indexOf(wears.split));
      const finish = FINISH[wears.finish] ?? FINISH.gloss;
      uniforms.uFlake.value = finish.flake;
      uniforms.uPearl.value = finish.pearl;
      for (const m of glossy) (m.userData.uniforms as { uGlint: { value: number } }).uGlint.value = finish.glint;
      for (const material of plain) material.color.set(hex);
      if (fits) {
        cut = cutOf(wears);
        for (const geometry of shells) move(geometry);
        drawLines(cut);
      }
      made?.wear({ wing: madeOr('wing', wears.wing), exhaust: madeOr('exhaust', wears.exhaust), lamps: wears.lamps, bonnet: wears.bonnet, front: wears.front, sides: wears.sides, rear: wears.rear, arches: wears.arches });
      for (const look of SHAPED) put(look, made?.has(look, wears[look]) ? 'own' : wears[look]);
      for (const { mesh, all, without } of wings) mesh.geometry.setIndex(wears.wing === 'own' ? all : without);
      if (panels) panels.topless = (open = wears.top === 'off' && wears.roof === 'none') && !carries;
      shoe(wears, stance, rim);
      // How it stands: up or down at each end, which tips it about its middle.
      const [front, rear] = [stance.front * 0.01, stance.rear * 0.01];
      stand.position.y = (front + rear) / 2;
      stand.rotation.x = -Math.atan((front - rear) / (shape.axles.front - shape.axles.rear));
      const neon = optionNamed('neon', wears.neon)?.hex;
      pool.visible = tubes.visible = neon !== undefined;
      if (neon !== undefined) wheelFrames();
      if (neon !== undefined) {
        shine.uA.value.set(neon);
        shine.uB.value.set(wears.neon === 'gate' ? 0x2f8cff : neon);
      }
      shine.uPulse.value = Math.max(0, ['steady', 'breathe', 'chase', 'flicker'].indexOf(wears.pulse));
      lamps = wears.lamps;
    },
    carry(something) {
      carries = something;
      if (panels) panels.topless = open && !carries;
    },
    wheelOff(by, brakes, springs, down) {
      const wheel = wheels[cornerAt];
      const eased = by * by * (3 - 2 * by);
      // (Out along its bolts first, then down on the floor and back, out of the way.)
      wheel.position.set(0.5 * Math.min(1, eased * 2) + 0.05 * eased, -down * eased, -0.95 * Math.max(0, eased * 2 - 1));
      corner.visible = by > 0;
      if (panels) panels.bared = by > 0;
      if (by > 0) calipers[cornerAt].visible = false;
      else calipers[cornerAt].visible = calipers[(cornerAt + 1) % 4].visible;
      brakeSets.forEach((set, i) => (set.visible = i === brakes));
      springSets.forEach((set, i) => (set.visible = i === springs));
    },
    glow(dt, strength) {
      shine.uTime.value += dt;
      shine.uStrength.value = strength;
      if (pool.visible) wheelFrames();
    },
    hub(front, left, into) {
      const i = Math.max(0, wheels.findIndex((w) => w.name === `Wheel_${front ? 'F' : 'R'}${left ? 'L' : 'R'}`));
      return wheels[i].getWorldPosition(into);
    },
    lampColour: () => (lamps === 'yellow' ? 0xffca4a : 0xffe6b0),
  };
  looks.wear({ ...BARE }, { ...LEVEL }, null);
  return looks;
}

/**
 * A rim's drawing with the gaps between its spokes made clear. A gap is dark and wider than any ink line: so the dark
 * is shrunk until lines are gone, and what is left is grown back to its edge (one ink line short of it).
 */
export function cutGaps(rim: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  const n = (out.width = out.height = rim.width);
  const g = out.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(rim, 0, 0);
  const image = g.getImageData(0, 0, n, n);
  const { data } = image;
  let dark: Uint8Array = new Uint8Array(n * n);
  for (let p = 0; p < n * n; p++) dark[p] = data[p * 4 + 3] > 128 && data[p * 4] * 0.3 + data[p * 4 + 1] * 0.6 + data[p * 4 + 2] * 0.1 < 52 ? 1 : 0;
  const pass = (from: Uint8Array, keepIf: 'all' | 'any'): Uint8Array => {
    const to = new Uint8Array(n * n);
    for (let y = 1; y < n - 1; y++) {
      for (let x = 1; x < n - 1; x++) {
        const p = y * n + x;
        const sum = from[p] + from[p - 1] + from[p + 1] + from[p - n] + from[p + n];
        to[p] = keepIf === 'all' ? (sum === 5 ? 1 : 0) : sum ? 1 : 0;
      }
    }
    return to;
  };
  const line = Math.max(2, Math.round(n / 128));
  for (let i = 0; i < line; i++) dark = pass(dark, 'all');
  for (let i = 0; i < line - 1; i++) dark = pass(dark, 'any');
  for (let p = 0; p < n * n; p++) if (dark[p]) data[p * 4 + 3] = 0;
  g.putImageData(image, 0, 0);
  return out;
}
