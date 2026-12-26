import * as THREE from 'three';
import { airUniforms } from '../look/air';
import { seasonNow } from '../look/season';
import { wetAt } from '../valley/water';
import type { ValleyLand } from '../valley/valleyLand';
import { carWorld } from './carLight';
import type { Dust, LiesThere } from './dust';
import type { LabDrive } from './labDrive';
import { braking, makeCarLamps, swinging } from './lamps';
import { makeSplash } from './splash';
import { makeTracks } from './tracks';

/**
 * What the car does to the valley, and what the valley's ground is to the car: which dust she throws up and how much of
 * it, the marks a slide leaves, the water she drives through, her lamps on the road, and the ground's colour on her own
 * lower panels. All of that hangs on one question, what lies under her, which is asked here a few times a second.
 */
export interface Underfoot {
  group: THREE.Group;
  /** Once a frame, after the car has been put where it is. */
  update(drive: LabDrive, dt: number, car: THREE.Object3D): void;
}

/** The colour of each kind of ground, and how much dust it gives. (terrainSkin.ts paints them.) */
const GROUND = {
  way: [0xac9b73, 1],
  highway: [0xb1a487, 0.75],
  town: [0xbdab8a, 0.6],
  stone: [0xa5a29a, 0.12],
  planks: [0x8a6f52, 0.05],
  sand: [0xcdb68a, 1],
  wood: [0x6c6844, 0.35],
  field: [0x7d8a50, 0.25],
  grass: [0x869055, 0.2],
} as const;

/** Where lanterns hang, for their light on her: told by whoever hangs them (valley/dress.ts), and read each frame. */
let lanterns: ReadonlyArray<{ x: number; z: number; heights: readonly number[]; bright: number }> = [];
export const lanternsHang = (those: typeof lanterns): void => void (lanterns = those);
const REACH = 9;

export function makeUnderfoot(land: ValleyLand, dust: Dust, light: boolean, ground: (x: number, z: number) => number): Underfoot {
  const tracks = makeTracks(light ? 500 : 900, ground);
  const splash = makeSplash(light);
  // (Without the beam: a lamp that comes on is a new number of lamps for every paint there is, and all are made again.)
  const lamps = makeCarLamps(ground, false);
  const group = new THREE.Group();
  group.name = 'Underfoot';
  group.add(tracks.mesh, splash.group, lamps.group);

  const on: LiesThere = { loose: 1, leaves: 0, shade: 0 };
  const under = new THREE.Color(GROUND.way[0]);
  const PALE = new THREE.Color(0xf2e4c8);
  const goal = { colour: under.clone(), loose: 1, leaves: 0, shade: 0 };
  let since = 1;
  const look = ({ x, z }: LabDrive) => {
    const at = land.roadAt(x, z, 14);
    const onRoad = !!at && at.far < at.road.width / 2 + 0.6;
    // (A road through the woods is no wood itself: it is asked on both sides of it as well.)
    const [dx, dz, by] = at ? [at.dx, at.dz, at.road.width / 2 + 4] : [0, 0, 0];
    const wood = land.cover('wood', x, z);
    const trees = Math.max(wood, 0.8 * land.cover('wood', x - dz * by, z + dx * by), 0.8 * land.cover('wood', x + dz * by, z - dx * by));
    const name = onRoad ? (at.road.on[at.i] || at.road.on[at.i + 1] ? 'planks' : land.cover('sand', x, z) > 0.55 ? 'sand' : at.road.kind === 'highway' ? 'highway' : at.road.city ? 'town' : 'way') : wood > 0.45 ? 'wood' : land.cover('sand', x, z) > 0.45 ? 'sand' : land.cover('field', x, z) > 0.45 ? 'field' : 'grass';
    goal.colour.set(GROUND[name][0]);
    goal.loose = GROUND[name][1];
    // (Leaves lie where trees stand, also on the road that goes through them; most of them in autumn.)
    goal.leaves = Math.min(1, trees * (0.35 + 0.65 * seasonNow.z + 0.15 * seasonNow.x)) * (name === 'planks' ? 0.3 : 1);
    goal.shade = Math.min(1, Math.max(wood * (0.9 + 0.3 * airUniforms.uGolden.value), onRoad && at.road.city ? 0.7 * airUniforms.uGolden.value : 0));
  };
  const water = { x: 0, z: 0, w: 0, d: 0, y: 0 };
  let wet = 0;
  let looksAside = 0;

  return {
    group,
    update(drive, dt, car) {
      if ((since += dt) > 0.12) {
        since = 0;
        look(drive);
        wet = wetAt(land, drive.x, drive.z, drive.y);
      }
      const goes = Math.min(1, dt * 5);
      under.lerp(goal.colour, goes);
      on.loose += (goal.loose - on.loose) * goes;
      on.leaves += (goal.leaves - on.leaves) * goes;
      on.shade += (goal.shade - on.shade) * goes;
      carWorld.uCarGround.value.copy(under);
      // (Dust in the air is much paler than the earth it came from.)
      dust.colour.copy(under).lerp(PALE, 0.28);
      tracks.update(drive, on.loose);

      // The water round her is wide and flat as far as she is concerned: a box she is in the middle of.
      Object.assign(water, { x: drive.x - 30, z: drive.z - 30, w: 60, d: 60, y: drive.y + wet });
      splash.update(drive, dt, () => (wet > 0.03 && wet < 0.9 ? water : null));
      dust.update(drive, dt, wet > 0.03 ? -1 : seasonNow.w, on);
      // (The lamps look a little into the bend, and in a slide the way she is going and not the way her nose points: what one
      // wants to see is where one will be.)
      const aside = Math.max(-0.5, Math.min(0.5, 0.65 * drive.slip + 0.3 * drive.steer)) * Math.min(1, Math.abs(drive.speed) / 8);
      looksAside += (aside - looksAside) * Math.min(1, dt * 6);
      lamps.update(dt, car, airUniforms.uLamp.value, airUniforms.uNight.value, braking(drive), swinging(drive), looksAside);

      // The lanterns about her, as one: nearest counts most.
      const lantern = carWorld.uCarLantern.value;
      let [x, z, y, all] = [0, 0, 0, 0];
      if (airUniforms.uLamp.value > 0)
        for (const each of lanterns) {
          const near = 1 - Math.hypot(each.x - drive.x, each.z - drive.z) / REACH;
          if (near <= 0) continue;
          const counts = near * near * near * each.bright;
          x += each.x * counts;
          z += each.z * counts;
          y += each.heights[0] * counts;
          all += counts;
        }
      if (all > 0) lantern.set(x / all, y / all + 2.3, z / all, airUniforms.uLamp.value * (0.35 + 0.65 * airUniforms.uNight.value) * Math.min(1, all * 6));
      else lantern.w = 0;
    },
  };
}
