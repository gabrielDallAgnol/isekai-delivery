import { tougeAsked } from '../car/touge';
import * as THREE from 'three';
import { loadCar, type Car } from '../car/car';
import { makeDust } from '../car/dust';
import { makeFlames } from '../car/flames';
import { LabDrive } from '../car/labDrive';
import { poseCar } from '../car/pose';
import { makeSplash, WHEELS } from '../car/splash';
import { makeTracks } from '../car/tracks';
import type { DriveInput } from '../input';
import { loadFolder } from '../labs/house/pictures';
import { airUniforms } from '../look/air';
import { addDaylight } from '../look/daylight';
import { fireflies, makeFalling } from '../look/falling';
import { Grade } from '../look/grade';
import { buildGround } from '../look/ground';
import { mountains } from '../look/horizon';
import { Hours } from '../look/hour';
import { makeRichLook, type RichAsks } from '../look/rich';
import { seasonNow, turnTo, type Season } from '../look/season';
import { AIR, addSky } from '../look/sky';
import { loadTrees, plantTrees, swayTrees, type TreeModels } from '../look/trees';
import { carInWater, Fields, youngRice } from '../look/water';
import { takeApart } from '../town/bays';
import { makeBreaking } from '../town/breaking';
import { TownBuilder } from '../town/builder';
import { CarWay } from '../town/carWay';
import { makeAnimals } from '../town/animals';
import { buildPass, loadPass } from '../town/pass';
import { makePeople } from '../town/people';
import { makePieces } from '../town/pieces';
import { buildTown } from '../town/plan';
import { buildProving } from '../town/proving';
import { loadRoofArt } from '../town/roofs';
import { trouble } from '../town/trouble';
import { makeWatch } from '../town/watch';
import { WATCH_KINDS } from '../town/watchKinds';

/**
 * The world the car drives in: the land, the town on it, the weather and the hour, the car, and everything that
 * lives there and answers to it. One of these is built by whatever page wants to drive in it (the town's own page,
 * the garage's road), which then gives it a camera and a place on the screen. So a thing added to the world here is
 * in every page that has a world.
 *
 * A page's frame is: `step` (the car moves and the world answers), then the page puts its camera where it wants
 * it, then `see` (what follows the eye), then `draw`.
 *
 * WHATEVER LIVES IN THE WORLD is a `Part`: the watch, the animals, a delivery. A part is made in its own file,
 * given the world, and added with `world.add(part)` at the place marked PARTS below, one line each.
 */
export interface Part {
  /** Its name, by which a run file finds it: `world.part('watch')`. */
  name: string;
  /** Before the car moves: a part may change what the driver is asking for (the watch, once it has the car, takes the pedals). */
  pedals?(asked: DriveInput): void;
  /** Once a frame, after the car has moved. */
  step?(dt: number): void;
  /** Once a frame, after the page has placed its camera: for what turns to face the eye, or is only drawn near it. */
  see?(dt: number, eye: THREE.PerspectiveCamera): void;
  /** What a run file may want to read, as plain numbers and words. */
  state?(): unknown;
}

export interface WorldAsks extends RichAsks {
  /** Where the page's files are (import.meta.env.BASE_URL). */
  base: string;
  /** The town in its made-up valley, or a real pass read from a file. */
  place: 'town' | 'pass';
  /** In place of the town, the yard of things to break (town/proving.ts). */
  proving?: boolean;
  /** Which town: the same number is the same town. */
  seed?: number;
  /** A real pass's name, for public/land/<name>.json. */
  pass?: string | null;
  /** A phone's settings: fewer trees, smaller pictures, shorter shadows. */
  light: boolean;
  /** A car already loaded and dressed (the garage's own), or the name of one to load, or nothing for the usual one. */
  car?: Car | string | null;
  /** Street handling, or the drift tuning (docs/town.md, "Two handlings"). */
  easy: boolean;
  /** Whether it starts in the evening. */
  evening: boolean;
  season: Season;
  /** How many townspeople, if not the usual number; 0 for none. */
  people?: number | null;
  /** Draw the people's stand-ins even where the owner has drawn their sheets. */
  standIns?: boolean;
  /** The town's watch (town/watch.ts) answers trouble unless this is false. */
  watch?: boolean;
}

export type World = Awaited<ReturnType<typeof buildWorld>>;

export async function buildWorld(asks: WorldAsks) {
  const { light, base } = asks;
  const grade = new Grade();
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(AIR, 70, 560);
  const sky = addSky(scene);
  const daylight = addDaylight(scene, light ? 34 : 46, light ? 1024 : 2048);
  // The hour: 0 the day, 1 the evening. `evening` is where it is going; it gets there over a few seconds.
  const hours = new Hours(daylight, grade, scene.fog);
  let evening = asks.evening;
  let hour = evening ? 1 : 0;
  // The season, which turns the same way.
  let season: Season = asks.season;
  turnTo(season, 1);
  hours.set(hour);

  const [car, trees, pictures] = await Promise.all([
    asks.car && typeof asks.car !== 'string' ? asks.car : loadCar(base, asks.car ?? null),
    loadTrees(base).catch(() => null as TreeModels | null),
    loadFolder(),
    // (The owner's roof tiles and roof boards, when he has drawn them: until then the roofs wear stand-ins. roofs.ts.)
    loadRoofArt(base, light),
  ]);
  // (With the trial look a car that did not come through the garage is given its own clean bumpers and arches here: car/fitted.ts.)
  if (car !== asks.car && car.which === 'generated' && tougeAsked()) {
    const [{ dress }, { BARE, LEVEL }] = await Promise.all([import('../car/looks'), import('../car/wardrobe')]);
    dress(car).wear({ ...BARE }, { ...LEVEL }, null);
  }
  const walls = pictures.get('walls')?.walls;
  if (!walls?.front) throw new Error('the town needs the wall sheet (public/art/house/walls.jpg)');
  const kit = takeApart(walls.front, walls.side, 2.7);
  const thatch = pictures.get('roof')?.canvas ?? null;
  const builder = new TownBuilder(kit, thatch, light);
  // The town in its made-up valley, or a real pass read from a file (tools/real_pass.py).
  const pass = asks.place === 'pass' ? buildPass(builder, await loadPass(base, asks.pass || 'usui'), light ? 90 : 150, light ? 200 : 300) : null;
  // (In place of the town, a yard of things to break. See town/proving.ts.)
  const proving = !pass && asks.proving ? buildProving(builder, light ? 170 : 256) : null;
  const seed = asks.seed || 1603;
  const plan = pass ?? proving ?? buildTown(builder, seed, light ? 120 : 190, light ? 170 : 256);
  const land = plan.land;
  if (pass) scene.add(pass.beyond);
  const town = builder.finish();
  scene.add(town);
  const horizon = mountains({ x: plan.middle.x, z: plan.middle.z });
  // (A real pass has its own mountains round it; the far painted ones are kept low behind them.)
  if (pass) horizon.position.y = -120;
  scene.add(horizon);
  scene.add(
    buildGround({
      x: plan.middle.x,
      z: plan.middle.z,
      size: plan.size,
      pixels: light ? 2048 : 4096,
      shape: land.geometry(),
      roads: plan.roads,
      yards: plan.yards,
      trees: plan.trees,
    })
  );
  if (trees) scene.add(plantTrees(trees, plan.trees));
  scene.add(car.group);
  const fields = plan.paddies?.length ? new Fields(plan.paddies) : null;
  const rice = fields ? youngRice(fields.paddies, light ? 4 : 6) : null;
  const falling = [makeFalling(light ? 420 : 800)];
  if (fields) falling.push(fireflies(fields.paddies, light ? 160 : 260));
  if (rice) scene.add(rice.mesh);
  for (const f of falling) scene.add(f.mesh);
  const splash = makeSplash(light);
  scene.add(splash.group);
  /** How far the ground under a wheel stands above the land itself: a field's bank, and whatever a part adds. */
  const rises: Array<(x: number, z: number) => number> = [];
  if (fields) rises.push(fields.bump);
  // (A walkway stands a little above the road: the car rides up onto it as it rides over a field's bank.)
  const walks = plan.walks ?? null;
  if (walks) rises.push(walks.rise);
  const rise = (x: number, z: number) => {
    let up = 0;
    for (const each of rises) up += each(x, z);
    return up;
  };
  const tracks = makeTracks(light ? 500 : 900, (x, z) => land.height(x, z) + rise(x, z));
  scene.add(tracks.mesh);
  const dust = makeDust();
  scene.add(dust.mesh);
  const flames = makeFlames();
  scene.add(flames.mesh);

  const drive = new LabDrive(plan.posts, plan.limits);
  // Things break (town/breaking.ts): the pieces they throw, and the buildings' boxes now that some of them give way.
  const pieces = makePieces(kit, thatch, builder.plaster, light ? 12000 : 24000, land.height);
  scene.add(pieces.group);
  const breaking = makeBreaking({ things: builder.things, posts: plan.posts, footprints: plan.footprints, drive, pieces, dust });
  drive.blocks = breaking.blocks;
  drive.ground = land.height;
  drive.bumps = rise;
  drive.easy = asks.easy;
  drive.place(plan.start.x, plan.start.z, plan.start.heading);

  // The people of the town, on its walkways (town/people.ts). When there is trouble near them they go indoors.
  const people = asks.people === 0 ? null : await makePeople(plan, { base, seed, light, count: asks.people || undefined, standIns: asks.standIns, extra: WATCH_KINDS });
  if (people) scene.add(people.mesh);
  let heard = trouble.total;

  const parts: Part[] = [];
  /** Where the car is going, for whatever has to keep clear of it (town/carWay.ts): tracked once a frame. */
  const way = new CarWay();
  const eased = () => hour * hour * (3 - 2 * hour);
  const restartAt = { x: plan.start.x, z: plan.start.z, heading: plan.start.heading };

  const world = {
    scene,
    grade,
    sky,
    daylight,
    hours,
    car,
    kit,
    /** The wall sheet's bays and the thatch, for a part that builds something of the town's own stuff. */
    thatch,
    plaster: builder.plaster,
    plan,
    land,
    pass,
    proving,
    town,
    fields,
    drive,
    breaking,
    pieces,
    dust,
    trouble,
    /** The town's people and the cards they are drawn on (null where there is no town for them), and what they walk on. */
    people,
    walks,
    way,
    light,
    base,
    seed,
    parts,
    /** Ground that stands above the land (a walkway, a bridge's deck): the car's wheels and its tracks ride up onto it. */
    rises,
    rise,
    /** The ground's height at a place, with whatever stands on the land there. */
    ground: (x: number, z: number) => land.height(x, z) + rise(x, z),

    add(part: Part): void {
      parts.push(part);
    },
    part<T extends Part = Part>(name: string): T | null {
      return (parts.find((each) => each.name === name) as T | undefined) ?? null;
    },

    get evening() {
      return evening;
    },
    /** Send the hour toward the evening or the day; it turns over a few seconds. */
    set evening(on: boolean) {
      evening = on;
    },
    /** 0 the day .. 1 the evening, as it is now. */
    get hour() {
      return hour;
    },
    /** The hour at once. */
    setHour(t: number): void {
      evening = t >= 0.5;
      hour = t;
      hours.set(t);
    },
    get season() {
      return season;
    },
    /** A season by its name: turned to over a few seconds, or at once. */
    setSeason(name: Season, atOnce = false): void {
      season = name;
      if (atOnce) {
        turnTo(name, 1);
        hours.set(hour);
      }
    },

    /** Where `restart` puts the car: where the road begins, unless the page has a place of its own for that and sets it here (the garage's road: where its door lets out). */
    restartAt,
    /** Put the car back where the road begins. */
    restart(): void {
      drive.place(restartAt.x, restartAt.z, restartAt.heading);
    },
    /** Whether a place is road, walkway or neither, where the town knows; 'none' elsewhere. */
    where: (x: number, z: number) => people?.where(x, z) ?? 'none',

    /** The car moves and the world answers. */
    step(dt: number, asked: DriveInput): void {
      for (const part of parts) part.pedals?.(asked);
      let left = dt;
      while (left > 1e-5) {
        const step = Math.min(left, 1 / 120);
        drive.step(asked, step);
        left -= step;
      }
      poseCar(car.group, drive);
      flames.update(dt, drive, car.group);
      if (dt > 0) way.track(drive, dt);
      // What the wheels are in: standing water, ripe rice, snow, or the road.
      const deep = fields ? splash.update(drive, dt, Fields.wet() > 0.5 ? (x, z) => fields.at(x, z) : () => null) : 0;
      const field = fields?.at(drive.x, drive.z) ?? null;
      if (deep) drive.drag = 0.36 * (deep / 4);
      else drive.drag = field ? 0.3 * seasonNow.z : 0;
      drive.hold = 1 - 0.22 * seasonNow.w;
      breaking.update(dt);
      pieces.update(dt);
      trouble.cool(dt);
      // Whatever was added to the trouble since the last frame is told to the people near it: a pot is a start, a
      // shop front brought down sends the street indoors.
      if (people && trouble.total > heard) {
        for (const spot of trouble.latest) {
          if (spot.ago > dt + 1e-4) break;
          if (spot.worth > 0) people.trouble(spot.x, spot.z, Math.min(1, 0.15 + spot.worth / 14));
        }
      }
      heard = trouble.total;
      dust.update(drive, dt, deep ? -1 : seasonNow.w);
      tracks.update(drive);
      if (rice && field && Math.abs(drive.speed) > 0.3) {
        const [sin, cos] = [Math.sin(drive.heading), Math.cos(drive.heading)];
        for (const [fore, left] of [...WHEELS, [1.6, 0], [0, 0], [-1.6, 0]]) rice.tread(drive.x - sin * fore - cos * left, drive.z - cos * fore + sin * left, 0.62, -sin * Math.sign(drive.speed), -cos * Math.sign(drive.speed));
      }
      const pace = Math.min(1, Math.abs(drive.speed) / 7);
      carInWater.uCarAt.value.set(drive.x, drive.y, drive.z, 1);
      carInWater.uCarWay.value.set(Math.sin(drive.heading), Math.cos(drive.heading));
      carInWater.uCarStirs.value += ((deep ? 0.12 + 0.88 * pace : 0) - carInWater.uCarStirs.value) * Math.min(1, dt * 4);
      car.setWheels(drive.steer, drive.speed * dt * car.rollPerMetre);
      car.setLean(drive.lean.side, drive.lean.fore);
      swayTrees(dt);
      if (hour !== Number(evening)) {
        hour = THREE.MathUtils.clamp(hour + (evening ? dt : -dt) / 3.5, 0, 1);
        hours.set(eased());
      }
      if (dt > 0 && turnTo(season, dt / 4)) hours.set(eased());
      for (const part of parts) part.step?.(dt);
    },

    /** What follows the eye, once the page has put its camera where it wants it. */
    see(dt: number, eye: THREE.PerspectiveCamera): void {
      sky.update(dt, eye);
      for (const f of falling) f.update(dt, eye);
      daylight.follow(drive.x, drive.z, drive.y);
      for (const part of parts) part.see?.(dt, eye);
      // (Last, so that a part which moves a figure of its own has moved it before the cards are laid out.)
      people?.update(dt, drive, eye);
    },

    draw(renderer: THREE.WebGLRenderer, eye: THREE.PerspectiveCamera): void {
      grade.draw(renderer, scene, eye, airUniforms.uSunWay.value);
    },

    /** For run files: what the world is doing, as plain numbers and words. */
    state() {
      const said: Record<string, unknown> = {};
      for (const part of parts) if (part.state) said[part.name] = part.state();
      return {
        car: { which: car.which, x: +drive.x.toFixed(2), z: +drive.z.toFixed(2), speed: +drive.speed.toFixed(2) },
        meshes: town.children.length,
        broken: breaking.broken(),
        torn: breaking.torn(),
        pieces: pieces.live(),
        people: people ? { out: people.out, of: people.count, unrest: +people.unrest.toFixed(2) } : null,
        trouble: { heat: +trouble.heat.toFixed(2), marks: +trouble.marks.toFixed(2), total: trouble.total, latest: trouble.latest.map((spot) => ({ what: spot.what, x: +spot.x.toFixed(1), z: +spot.z.toFixed(1), worth: spot.worth, ago: +spot.ago.toFixed(1) })) },
        ...said,
      };
    },
  };

  // ---- PARTS: whatever lives in the world, one line each. (`import` its maker at the top of this file.)
  if (asks.watch !== false) world.add(makeWatch(world));
  world.add(makeRichLook(world, asks));
  world.add(await makeAnimals(world));

  return world;
}
