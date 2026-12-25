import * as THREE from 'three';
import type { Car } from '../car/car';
import { braking, makeCarLamps, swinging } from '../car/lamps';
import { makeTownLights, type Lamp, type TownLights } from '../town/lights';
import type { Part, World } from '../world/world';
import { airUniforms } from './air';
import { skyUniforms } from './sky';
import { makeSpeedLines } from './speed';
import { glossUniforms } from './toon';

/**
 * The rich look: what the owner asked for as "anime looking but richer". The night beyond the evening and the town's
 * light in it, the car lit and shining, speed drawn at the edges of the picture, wet ground, and air. It is still the
 * painted look: nothing here is a mirror, a real lamp post or a photograph's blur. Each thing is the cheapest fake
 * that reads as painted, and each says what it costs in docs/town.md, "The rich look".
 *
 * All of it is behind one switch, `on`, so that a slow phone can do without it and so that before and after can be
 * set side by side. Each of its five kinds can also be switched by itself (`kinds`), which is how its pictures are
 * taken. Switched off, the world is drawn exactly as it was before there was any of this, except that the night's
 * own hour can still be asked for: it is then only dark.
 *
 * It is a part of the world (world.ts): `world.part('look')` finds it. A page asks it for the night
 * (`look.night = true`, or `look.setHour(2)` at once) as it asks the world for the evening.
 */
export const RICH_KINDS = ['night', 'car', 'speed', 'wet', 'air'] as const;
export type RichKind = (typeof RICH_KINDS)[number];

export interface RichAsks {
  /** Which kinds are on: all of them unless said. `false` or an empty list is none. */
  rich?: boolean | RichKind[] | null;
  /** Whether it starts at night. */
  night?: boolean;
  /** How wet the ground is, whatever the hour: 0 dry .. 1 just rained on. (At night in the town it is always a little wet.) */
  wet?: number;
}

export interface RichLook extends Part {
  name: 'look';
  /** The one switch: all of it on, or all of it off. */
  on: boolean;
  /** Each kind by itself. */
  kinds: Record<RichKind, boolean>;
  /** Send the hour on into the night, or back to the evening; it turns over a few seconds. Asking for the night asks for the evening too. */
  night: boolean;
  /** 0 the day .. 1 the evening .. 2 the night, at once. */
  setHour(t: number): void;
  /** The colour of the car's head lamps (the garage sells yellow ones): set it and the beam, the cone and the glows follow. */
  lampColour: THREE.Color;
  /** How far into the night it is now, 0 to 1. */
  readonly dark: number;
  /** Rain that has just stopped: 0 dry .. 1. */
  wet: number;
}

export function makeRichLook(world: World, asks: RichAsks = {}): RichLook {
  const { hours, scene, drive } = world;
  const kinds = Object.fromEntries(RICH_KINDS.map((kind) => [kind, asks.rich === undefined || asks.rich === null || asks.rich === true || (Array.isArray(asks.rich) && asks.rich.includes(kind))])) as Record<RichKind, boolean>;
  let night = !!asks.night;
  let dark = night ? 1 : 0;
  let rained = Math.min(1, Math.max(0, asks.wet ?? 0));
  if (night) world.setHour(1);
  hours.night = dark;

  // ---- The town's light on the ground (town/lights.ts).
  const lamps = (world.town.userData.lamps as Lamp[] | undefined) ?? [];
  const lights: TownLights | null = lamps.length || world.plan.footprints.length ? makeTownLights({ lamps, footprints: world.plan.footprints, ground: world.ground, land: world.land.height }) : null;
  if (lights) scene.add(lights.pools, lights.smears);

  // ---- The car's own light (car/lamps.ts), and the shine on its paint (toon.ts).
  const carLamps = makeCarLamps(world.ground);
  scene.add(carLamps.group);

  // ---- Speed (speed.ts, and the grade's `rush`): lines at the picture's edges, thick smoke in a held slide, the
  // camera leaning into the slide, and one short shake when something is broken or the car is stopped hard.
  const lines = makeSpeedLines();
  scene.add(lines.mesh);
  /** The pace at which the lines begin, and at which there are all of them, as shares of the car's most. */
  const FAIR = 0.45;
  const FLAT_OUT = 0.95;
  let rush = 0;
  /** How long the slide has been held, seconds; how far the camera leans, radians; what is left of the shake, 1 to 0. */
  let held = 0;
  let leans = 0;
  let shake = 0;
  let shaken = 0;
  /** How many times it has shaken, for a run file: a shake is over too soon to be caught in a picture. */
  let shakes = 0;
  let heard = world.trouble.total;
  const was = { x: drive.x, z: drive.z, speed: 0 };
  /** The camera as the page left it and as this left it, to take the lean off again if the page has not moved it. */
  const pages = new THREE.Quaternion();
  const mine = new THREE.Quaternion();

  const eased = (t: number) => t * t * (3 - 2 * t);

  const look: RichLook = {
    name: 'look',
    kinds,
    lampColour: carLamps.colour,
    get on() {
      return RICH_KINDS.some((kind) => kinds[kind]);
    },
    set on(all: boolean) {
      for (const kind of RICH_KINDS) kinds[kind] = all;
    },
    get night() {
      return night;
    },
    set night(to: boolean) {
      night = to;
      if (to) world.evening = true;
    },
    setHour(t) {
      world.setHour(Math.min(1, Math.max(0, t)));
      dark = Math.min(1, Math.max(0, t - 1));
      night = dark >= 0.5;
      hours.night = eased(dark);
    },
    get dark() {
      return dark;
    },
    get wet() {
      return rained;
    },
    set wet(to: number) {
      rained = Math.min(1, Math.max(0, to));
    },

    step(dt) {
      // The night comes once the evening has, and goes when the evening is sent back to the day.
      if (night && !world.evening) night = false;
      const to = night && world.hour >= 0.999 ? 1 : night ? dark : 0;
      if (dark !== to) {
        dark = dark < to ? Math.min(to, dark + dt / 4) : Math.max(to, dark - dt / 2.5);
        hours.night = eased(dark);
      }
      const deep = airUniforms.uNight.value;
      const lit = airUniforms.uLamp.value;
      // The night's own dressing: stars and a moon, and the lamps' light on the ground.
      skyUniforms.uStars.value = kinds.night ? 1 : 0;
      // (How wet: what the rain left, and at night the town's stones are never quite dry.)
      const wet = kinds.wet ? Math.max(rained, 0.7 * deep) : 0;
      airUniforms.uWet.value = wet;
      lights?.update(dt, kinds.night ? lit * (0.2 + 0.8 * deep) : 0, wet);

      // The car. It is braking when it is losing speed faster than lifting off alone would lose it; its tail is
      // swinging when it is going somewhere other than where its nose points.
      const pace = Math.abs(drive.speed);
      const brake = kinds.car ? braking(drive) : 0;
      const swing = swinging(drive);
      glossUniforms.uGloss.value = kinds.car ? 1 : 0;
      (world.car as Partial<Car>).made?.lights(dt, kinds.car && lit > 0.02);
      carLamps.update(dt, world.car.group, kinds.car ? lit : 0, deep, brake, swing);

      // Speed.
      const fast = kinds.speed ? Math.min(1, THREE.MathUtils.smoothstep(pace / drive.top, FAIR, FLAT_OUT) + (drive.burning ? 0.35 : 0)) : 0;
      rush += (fast - rush) * Math.min(1, dt * 3);
      world.grade.rush = rush < 0.01 ? 0 : rush;
      held = drive.sliding > 0.5 && pace > 4 ? held + dt : Math.max(0, held - dt * 2);
      world.dust.thick = kinds.speed ? THREE.MathUtils.smoothstep(held, 0.3, 1.0) : 0;
      // Something was broken, or the car lost most of its speed in one frame against something that did not give.
      // (Not when it has been picked up and put somewhere else.)
      const moved = Math.hypot(drive.x - was.x, drive.z - was.z);
      const stopped = dt > 0 && moved < 3 && Math.abs(was.speed) - pace > 5;
      if (kinds.speed && dt > 0 && (world.trouble.total > heard || stopped) && shake < 0.3) {
        shake = 1;
        shakes++;
      }
      heard = world.trouble.total;
      was.x = drive.x;
      was.z = drive.z;
      was.speed = drive.speed;
    },

    see(dt, eye) {
      lines.update(dt, rush, airUniforms.uNight.value, eye.aspect);
      // The camera leans into a slide, a degree or two, and shakes once, for a quarter of a second. Both are turns of
      // the camera where it stands, taken off again before the next frame if the page has not placed it afresh.
      if (eye.quaternion.equals(mine)) eye.quaternion.copy(pages);
      pages.copy(eye.quaternion);
      const into = kinds.speed ? -Math.max(-1, Math.min(1, drive.slip / 0.45)) * Math.min(1, Math.abs(drive.speed) / 8) * 0.03 : 0;
      leans += (into - leans) * Math.min(1, dt * 4);
      shake = Math.max(0, shake - dt / 0.26);
      shaken += dt;
      const jolt = shake * shake * 0.011;
      if (Math.abs(leans) > 1e-4 || jolt > 0) {
        eye.rotateZ(leans + jolt * Math.sin(shaken * 61));
        eye.rotateX(jolt * 0.8 * Math.sin(shaken * 47 + 1));
        eye.updateMatrixWorld();
      }
      mine.copy(eye.quaternion);
    },

    state() {
      return { on: look.on, kinds: { ...kinds }, night, dark: +dark.toFixed(2), wet: +airUniforms.uWet.value.toFixed(2), lights: lights?.count ?? 0, rush: +rush.toFixed(2), thick: +world.dust.thick.toFixed(2), lean: +((leans * 180) / Math.PI).toFixed(2), shake: +shake.toFixed(2), shakes };
    },
  };
  return look;
}
