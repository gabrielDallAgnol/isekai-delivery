import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadModelIfThere } from '../look/model';
import { addInk, toonMaterial } from '../look/toon';
import { aMoment } from '../steps';
import { loadStandInCar, type StandInCar } from './standInCar';
import type { Made } from './maker/made';
import type { RoadCar } from './roadCar';
import { atRest, evenNormals, madeAsked, TOUGE_LINE, tougeAsked, tougeBody, trimRim } from './touge';

/**
 * The car that is driven: the owner's car, from its drawings (docs/car.md). There are three of it, and a stand-in:
 *
 *   made       panels cut in code along the drawing's own lines (car/maker): the car of the game
 *   generated  the body is a shape an image-to-3D service made from the drawings (car_generated.glb)
 *   built      the body is shaped in code from the drawings alone (car.glb)
 *   standin    a free low-poly coupe, not the owner's car
 *
 * `&car=built` (or `generated`, or `standin`) in a page's address says which. The two that are read from files keep
 * their paint: the drawings are their colours, lines and glass.
 * Their wheels are real, and turn.
 */
export type Car = StandInCar & { which: 'generated' | 'built' | 'standin' | 'made'; made?: Made; road?: RoadCar };

const WHEEL_RADIUS_FALLBACK = 0.36;
const FILES = { generated: 'car_generated.glb', built: 'car.glb' } as const;

export async function loadCar(base: string, asked: string | null = null): Promise<Car> {
  if (asked === 'made' || (!asked && madeAsked())) return madeCar();
  const order = asked === 'standin' ? [] : asked === 'built' ? (['built', 'generated'] as const) : (['generated', 'built'] as const);
  for (const which of order) {
    try {
      const gltf = await loadModelIfThere(`${base}models/car/${FILES[which]}`);
      if (gltf) return { ...drawnCar(gltf), which };
    } catch (error) {
      console.warn(`The ${which} car did not load:`, error);
    }
  }
  return { ...(await loadStandInCar(base)), which: 'standin' };
}

/**
 * The four round tail lamps, lit when the town's lamps are. They are painted on the body, so the light is put where
 * they are painted: this far to each side of the middle and this high (measured off the car seen square from behind).
 */
type Lamps = { inner: number; outer: number; high: number; radius: number };
const LAMPS: Lamps = { inner: 0.458, outer: 0.673, high: 0.766, radius: 0.066 };
/** How hard the car is braking, 0 to 1: the tail lamps burn brighter for it, and by day they light for it alone. Set by whoever drives the car (car/lamps.ts). */
export const carLights = { uBrake: { value: 0 } };
/**
 * The lamps of the car made of panels, with something in them: a bowl of dark red glass, light gathered at its foot, the
 * bulb's own ring in the middle and a slip of sky on its shoulder. Lit, the bulb goes to amber and under the brake to
 * white, and the glass round it burns.
 */
const drawnTail = ({ inner, outer, high, radius }: Lamps): string => /* glsl */ `
  if (vBodyAt.z < -1.9) {
    float tailOn = max(0.72 * uLamp, uBrake);
    float tailSide = abs(vBodyAt.x) < ${((inner + outer) / 2).toFixed(4)} ? ${inner} : ${outer};
    vec2 tailIn = vec2(vBodyAt.x - sign(vBodyAt.x) * tailSide, vBodyAt.y - ${high}) / ${radius};
    float tailFar = length(tailIn);
    float tailGlass = 1.0 - smoothstep(0.97, 1.0, tailFar);
    float tailBulb = 1.0 - smoothstep(0.46, 0.50, tailFar);
    float tailDay = mix(0.5, 1.0, carSun) * mix(1.0, 0.25, uNight);
    vec3 tailSeen = mix(vec3(0.085, 0.002, 0.004), vec3(0.62, 0.022, 0.016), smoothstep(1.05, 0.15, length(tailIn - vec2(0.0, -0.62))));
    tailSeen = mix(tailSeen, mix(vec3(0.30, 0.008, 0.008), vec3(0.95, 0.10, 0.05), smoothstep(0.3, -0.45, tailIn.y)), tailBulb) * tailDay;
    vec2 tailSlip = vec2(tailIn.x * 0.8 + tailIn.y * 0.6, tailIn.y * 0.8 - tailIn.x * 0.6) - vec2(0.02, 0.70);
    tailSeen += vec3(0.95, 0.80, 0.78) * tailDay * (1.0 - smoothstep(0.85, 1.1, length(tailSlip / vec2(0.34, 0.11)))) * 0.8;
    vec3 tailLit = mix(vec3(0.80, 0.012, 0.006), vec3(1.55, 0.11, 0.03), smoothstep(1.0, 0.45, tailFar));
    tailLit = mix(tailLit, mix(vec3(2.0, 0.62, 0.16), vec3(3.2, 2.3, 1.5), uBrake), 1.0 - smoothstep(0.18, 0.46, tailFar)) * (1.0 + 0.5 * uBrake);
    outgoingLight = mix(outgoingLight, mix(tailSeen, tailLit, tailOn), tailGlass);
    outgoingLight += (1.0 - tailGlass) * tailOn * (0.55 + 1.1 * uBrake) * vec3(0.42, 0.012, 0.0) * exp(-(tailFar - 1.0) * 1.1);
  }
  #include <opaque_fragment>`;
/** `moved`: a kit may have moved its points, and where they were is told beside where they are. */
function lightTail(material: THREE.Material, moved: boolean, LAMPS_: Lamps = LAMPS, drawn = false): void {
  const inner = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    inner.call(material, shader, renderer);
    Object.assign(shader.uniforms, carLights);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vBodyAt;${moved ? '\nattribute vec3 aRest;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvBodyAt = ${moved ? 'aRest' : 'position'};`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBodyAt;\nuniform float uBrake;').replace(
      '#include <opaque_fragment>',
      drawn ? drawnTail(LAMPS_) : `float tailOn = max(uLamp, uBrake);
      if (tailOn > 0.0 && vBodyAt.z < -1.6) {
        float tailFar = min(distance(vec2(abs(vBodyAt.x), vBodyAt.y), vec2(${LAMPS_.inner}, ${LAMPS_.high})), distance(vec2(abs(vBodyAt.x), vBodyAt.y), vec2(${LAMPS_.outer}, ${LAMPS_.high})));
        float tailLit = 1.0 - smoothstep(${LAMPS_.radius} * 0.82, ${LAMPS_.radius}, tailFar);
        float tailCore = 1.0 - smoothstep(0.0, ${LAMPS_.radius} * 0.75, tailFar);
        // (Under the brake they burn half as bright again, and their middles go to white.)
        outgoingLight = mix(outgoingLight, (vec3(1.1, 0.02, 0.01) + vec3(1.5, 0.24, 0.05) * tailCore) * (1.0 + 0.5 * uBrake) + vec3(0.6, 0.5, 0.3) * tailCore * uBrake, tailOn * tailLit);
        outgoingLight += tailOn * (1.0 + 1.6 * uBrake) * vec3(0.35, 0.02, 0.0) * exp(-tailFar * 13.0);
      }
      #include <opaque_fragment>`
    );
  };
  material.customProgramCacheKey = () => `tail${LAMPS_.outer}:${key}`;
}

function drawnCar(gltf: GLTF): StandInCar {
  const root = gltf.scene;
  const touge = tougeAsked();
  const dark = toonMaterial({ bare: true, color: 0x1b1a1d, rimStrength: 0.08 });
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshes.push(obj as THREE.Mesh);
  });
  for (const mesh of meshes) {
    const was = mesh.material as THREE.MeshStandardMaterial;
    mesh.castShadow = true;
    if (was.name === 'Body') {
      if (was.map) was.map.anisotropy = 8;
      if (touge) evenNormals(mesh.geometry), atRest(mesh.geometry);
      mesh.material = touge ? tougeBody() : toonMaterial({ bare: true, map: was.map, glint: 0.35, rimStrength: 0.2 });
      lightTail(mesh.material, touge);
      if (touge) addInk(mesh, TOUGE_LINE.thick, TOUGE_LINE.colour);
      else addInk(mesh, 0.024);
    } else if (was.name === 'Rim') {
      const rim = toonMaterial({ bare: true, map: was.map, rimStrength: 0.1 });
      if (touge) trimRim(rim);
      mesh.material = rim;
    }
    else mesh.material = dark;
  }
  // The body leans on its springs; the wheels stay on the road.
  const body = new THREE.Group();
  body.name = 'body';
  const wheels: THREE.Object3D[] = [];
  for (const child of [...root.children]) {
    if (child.name.startsWith('Wheel_')) {
      child.rotation.order = 'YXZ';
      wheels.push(child);
    } else body.add(child);
  }
  return standing(root, body, wheels, (gltf.parser.json as { extras?: { length?: number; wheel_radius?: number } }).extras);
}

/** The car made of panels. Its code is only fetched if it is asked for. */
async function madeCar(): Promise<Car> {
  const [{ cutOwn, makeCoupe, makeWheels }, { LAMP }, { makeRoadCar }] = await Promise.all([import('./maker/made'), import('./maker/coupe'), import('./roadCar')]);
  // (Cut a slot at a time: the page can still draw, and take in its pictures.)
  for (const _ of cutOwn()) await aMoment();
  const made = makeCoupe();
  lightTail(made.whole.material as THREE.Material, false, LAMP, true);
  const [root, body] = [new THREE.Group(), new THREE.Group()];
  body.name = 'body';
  body.add(made.whole, made.lamps);
  const wheels = makeWheels();
  for (const wheel of wheels) wheel.rotation.order = 'YXZ', root.add(wheel);
  const car = standing(root, body, wheels);
  // (Its light starts in front of its nose: from inside, it lit the nose itself.)
  car.group.userData.beamFrom = -2.3;
  Object.defineProperty(car.group.userData, 'lampAt', { enumerable: true, get: () => made.lampAt });
  // (The same car as it is driven, in few pieces: roadCar.ts. Whoever drives it says so.)
  const road = makeRoadCar(root, body, wheels, made);
  return { ...car, which: 'made', made, road, setWheels: (steer, rolledBy) => (car.setWheels(steer, rolledBy), road.update()) };
}

/** A body and four wheels, as something that can be driven. */
function standing(root: THREE.Object3D, body: THREE.Object3D, wheels: THREE.Object3D[], made: { length?: number; wheel_radius?: number } = {}): StandInCar {
  root.add(body);
  root.rotation.y = Math.PI; // the model's nose is +z; the car's, when not turned, is -z
  const group = new THREE.Group();
  group.name = 'car';
  group.add(root);
  const radius = made.wheel_radius ?? WHEEL_RADIUS_FALLBACK;
  let rolled = 0;
  return {
    group,
    length: made.length ?? 4.4,
    rollPerMetre: 1 / radius,
    setWheels(steer, rolledBy) {
      rolled = (rolled + rolledBy) % (Math.PI * 2);
      for (const wheel of wheels) wheel.rotation.set(rolled, wheel.name.startsWith('Wheel_F') ? steer : 0, 0);
    },
    setLean(side, fore) {
      body.rotation.z = THREE.MathUtils.clamp(side * 0.07, -0.07, 0.07);
      body.rotation.x = THREE.MathUtils.clamp(-fore * 0.035, -0.03, 0.03);
    },
  };
}
