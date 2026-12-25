import * as THREE from 'three';
import { loadCar } from '../car/car';
import { makeDial } from '../car/dial';
import { makeDust } from '../car/dust';
import { makeFlames } from '../car/flames';
import { chosenHandling } from '../car/handling';
import { LabDrive } from '../car/labDrive';
import { poseCar } from '../car/pose';
import { makeTracks } from '../car/tracks';
import { Input, wantsTouch } from '../input';
import { airUniforms } from '../look/air';
import { addDaylight, developPicture } from '../look/daylight';
import { Grade } from '../look/grade';
import { mountains } from '../look/horizon';
import { Hours } from '../look/hour';
import { isSeason, seasonNow, SEASONS, turnTo, type Season } from '../look/season';
import { addSky, AIR } from '../look/sky';
import { swayTrees } from '../look/trees';
import { Obstacles, type MakePart, type ValleyEye, type ValleyPart } from '../valley/part';
import { makeReadout } from '../valley/readout';
import { makeSteady } from '../valley/steady';
import { loadValleyLand } from '../valley/valleyLand';
import { makeValleyMap } from '../valley/valleyMap';
import { wetAt } from '../valley/water';
import { Chase } from '../world/chase';

/**
 * The whole valley, bare: `?valley`. Step 1 of docs/valley-plan.md.
 *
 * Every road of the map on the real shape of its land, with water, woods, plain rows of houses and stand-ins for the
 * sights: to find out whether the map is good to drive, and what it costs, before any of it is dressed. Nothing here
 * is in the game yet, and the game's own world (src/world/world.ts) knows nothing of it.
 *
 *   &quality=low|high   a phone's settings, or a desktop's
 *   &hour=evening       start in the evening; &season=autumn
 *   &at=x,z,degrees     start there
 *   &only=terrain,water build only these parts; &without=woods all but these
 */

const PARTS: Array<[string, MakePart]> = [
  ['terrain', async (asks) => (await import('../valley/terrain')).makeTerrain(asks)],
  ['water', async (asks) => (await import('../valley/water')).makeWater(asks)],
  ['woods', async (asks) => (await import('../valley/woods')).makeWoods(asks)],
  ['houses', async (asks) => (await import('../valley/houses')).makeHouses(asks)],
  ['landmarks', async (asks) => (await import('../valley/landmarks')).makeLandmarks(asks)],
];
/** Where the air begins to thicken, and where nothing more is seen through it, metres. */
const AIR_FROM = 160;
const AIR_TO = 5200;
/** How long building may take in one frame, milliseconds. */
const SPARE = { light: 3, full: 4 };

export async function startValleyLab(asks: URLSearchParams): Promise<void> {
  document.title = 'Isekai Delivery: the whole valley';
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#8a93a6;touch-action:none;user-select:none;-webkit-user-select:none';
  const light = asks.get('quality') === 'low' || (asks.get('quality') !== 'high' && wantsTouch());
  const base = import.meta.env.BASE_URL;

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: asks.has('keep') || navigator.webdriver || /Headless/.test(navigator.userAgent), powerPreference: 'high-performance' });
  developPicture(renderer);
  renderer.info.autoReset = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1.5 : 2));
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  document.body.appendChild(renderer.domElement);
  const input = new Input(renderer.domElement);

  const grade = new Grade();
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(AIR, AIR_FROM, AIR_TO);
  scene.fog = fog;
  const sky = addSky(scene);
  const daylight = addDaylight(scene, light ? 34 : 46, light ? 1024 : 2048);
  const hours = new Hours(daylight, grade, fog);
  let hour = asks.get('hour') === 'evening' ? 1 : 0;
  let evening = hour > 0;
  const wanted = asks.get('season');
  let season: Season = isSeason(wanted) ? wanted : 'summer';
  turnTo(season, 1);
  hours.set(hour);

  const [land, car] = await Promise.all([loadValleyLand(base), loadCar(base, asks.get('car'))]);
  const obstacles = new Obstacles();
  const only = asks.get('only')?.split(',');
  const without = asks.get('without')?.split(',') ?? [];
  const parts: ValleyPart[] = [];
  const madeIn: Record<string, number> = {};
  for (const [name, make] of PARTS) {
    if (only ? !only.includes(name) : without.includes(name)) continue;
    const from = performance.now();
    const part = await make({ land, base, light, obstacles });
    madeIn[name] = Math.round(performance.now() - from);
    parts.push(part);
    scene.add(part.object);
  }
  // (Turned to stand round the three sides that are not the sea, well outside the map; no higher than they were, so that
  // the white mountain stays the greatest thing there is.)
  const horizon = mountains();
  horizon.position.set(-550, 0, -250);
  horizon.rotation.y = Math.PI / 2;
  horizon.scale.set(1.85, 1, 1.85);
  scene.add(horizon);
  scene.add(car.group);

  const drive = new LabDrive([], { minX: land.x0 + 25, maxX: land.x1 - 25, minZ: land.z0 + 25, maxZ: land.z1 - 25 });
  drive.easy = chosenHandling(asks);
  drive.posts = obstacles.nearPosts;
  drive.blocks = obstacles.nearBlocks;
  const ground = (x: number, z: number) => land.ground(x, z, drive.y);
  drive.ground = ground;
  const tracks = makeTracks(light ? 500 : 900, ground);
  scene.add(tracks.mesh);
  const dust = makeDust();
  scene.add(dust.mesh);
  const flames = makeFlames();
  scene.add(flames.mesh);
  const chase = new Chase({ drive, scene, land: { height: ground } });

  const eye: ValleyEye = { x: 0, y: 0, z: 0, dx: 0, dz: -1, camera: chase.camera, speed: 0 };
  const way = new THREE.Vector3();
  const look = () => {
    const { camera } = chase;
    camera.getWorldDirection(way);
    const long = Math.hypot(way.x, way.z) || 1;
    Object.assign(eye, { x: camera.position.x, y: camera.position.y, z: camera.position.z, dx: way.x / long, dz: way.z / long, speed: Math.abs(drive.speed) });
  };
  /** Whether anything that should be there is still to be built. */
  let building = false;
  /** Everything that can be seen from here, now. */
  const settle = () => {
    look();
    for (let go = 0; go < 200; go++) {
      building = false;
      for (const part of parts) if (part.update(eye, 0, Infinity)) building = true;
      if (!building) break;
    }
  };
  const go = (x: number, z: number, heading: number) => {
    // (From high above, so that it is put on a bridge and not under it.)
    drive.y = 1e5;
    obstacles.gather(x, z);
    drive.place(x, z, heading);
    chase.snap(x, z, heading);
    chase.update(0);
    settle();
  };
  const start = (asks.get('at') ?? '0,150,0').split(',').map(Number);
  const restart = () => go(start[0], start[1], THREE.MathUtils.degToRad(start[2] || 0));
  restart();

  const dial = makeDial(() => wantsTouch() || input.touching);
  const readout = makeReadout({ renderer, land, drive, parts, light });
  document.body.appendChild(readout.el);
  const steady = makeSteady(renderer, light);
  const map = makeValleyMap({ land, drive, base, go });
  document.body.appendChild(map.el);

  // ---- The page's few buttons.
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:0;top:0;padding:8px;display:flex;flex-wrap:wrap;gap:5px;font:13px/1.2 ui-sans-serif,system-ui,sans-serif;z-index:3;max-width:calc(100vw - 150px)';
  bar.style.paddingTop = 'max(8px, env(safe-area-inset-top))';
  const button = (says: () => string, act: () => void) => {
    const b = document.createElement('button');
    b.style.cssText = 'font:inherit;padding:7px 11px;border-radius:6px;border:0;background:#2a2f3a;color:#fff;cursor:pointer';
    b.textContent = says();
    b.onclick = () => (act(), (b.textContent = says()), b.blur());
    bar.appendChild(b);
  };
  button(() => 'Map', () => map.show(!map.open));
  button(() => (evening ? 'Day' : 'Evening'), () => (evening = !evening));
  button(() => `Season: ${season}`, () => (season = SEASONS[(SEASONS.indexOf(season) + 1) % 4]));
  document.body.appendChild(bar);

  // ---- Out of deep water. Shallows only slow the car. Where it would swim, the picture goes dark for a moment and it
  // stands on the road again where it last was, facing the way it was going: nothing else is lost.
  const dark = document.createElement('div');
  dark.style.cssText = 'position:fixed;inset:0;background:#0b1018;opacity:0;pointer-events:none;transition:opacity .25s;z-index:2';
  document.body.appendChild(dark);
  const road = { x: start[0], z: start[1], heading: THREE.MathUtils.degToRad(start[2] || 0) };
  let sinceRoad = 0;
  let sunk = 0;
  let rescues = 0;
  const mindWater = (dt: number) => {
    const wet = wetAt(land, drive.x, drive.z, drive.y);
    drive.drag = wet > 0 ? Math.min(1.2, 2.5 * wet) : 0;
    sunk = wet > 0.7 ? sunk + dt : 0;
    if (sunk > 0.4) dark.style.opacity = '1';
    if (sunk > 0.75) {
      rescues++;
      sunk = 0;
      go(road.x, road.z, road.heading);
      dark.style.opacity = '0';
    }
    if ((sinceRoad += dt) < 0.5 || wet > 0) return;
    sinceRoad = 0;
    const at = land.roadAt(drive.x, drive.z);
    if (!at || at.far > at.road.width / 2 || Math.abs(at.y - drive.y) > 1.5) return;
    const along = -Math.sin(drive.heading) * at.dx - Math.cos(drive.heading) * at.dz >= 0 ? 1 : -1;
    Object.assign(road, { x: drive.x, z: drive.z, heading: Math.atan2(-at.dx * along, -at.dz * along) });
  };

  // ---- Each frame.
  const size = new THREE.Vector2();
  const still = { steer: 0, throttle: 0, brake: 1, handbrake: 0, reset: false };
  let manual = false;
  const spare = light ? SPARE.light : SPARE.full;
  const work: Record<string, number> = {};
  const frame = (dt: number, draws = true) => {
    renderer.info.reset();
    renderer.getSize(size);
    if (size.x !== innerWidth || size.y !== innerHeight) {
      renderer.setSize(innerWidth, innerHeight, false);
      chase.shape(innerWidth, innerHeight);
    }
    const read = input.read();
    const asked = map.open ? still : read;
    if (read.reset) restart();
    for (let left = dt; left > 1e-5; left -= 1 / 120) {
      obstacles.gather(drive.x, drive.z);
      drive.step(asked, Math.min(left, 1 / 120));
    }
    mindWater(dt);
    poseCar(car.group, drive);
    car.setWheels(drive.steer, drive.speed * dt * car.rollPerMetre);
    car.setLean(drive.lean.side, drive.lean.fore);
    swayTrees(dt);
    drive.hold = 1 - 0.22 * seasonNow.w;
    flames.update(dt, drive, car.group);
    tracks.update(drive);
    dust.update(drive, dt, seasonNow.w);
    if (hour !== Number(evening)) {
      hour = THREE.MathUtils.clamp(hour + (evening ? dt : -dt) / 4, 0, 1);
      hours.set(hour * hour * (3 - 2 * hour));
    }
    if (dt > 0 && turnTo(season, dt / 4)) hours.set(hour * hour * (3 - 2 * hour));
    chase.update(dt);
    fog.near = AIR_FROM;
    look();
    building = false;
    for (const part of parts) {
      const from = performance.now();
      if (part.update(eye, dt, spare)) building = true;
      work[part.name] = performance.now() - from;
    }
    sky.update(dt, chase.camera);
    daylight.follow(drive.x, drive.z, drive.y);
    dial.show(drive);
    map.update(dt);
    // (Nothing is drawn behind the large map.)
    if (draws && !map.open) grade.draw(renderer, scene, chase.camera, airUniforms.uSunWay.value);
  };
  let last = -1;
  const tick = (now: number) => {
    const between = last < 0 ? 16 : now - last;
    last = now;
    if (!manual) {
      const from = performance.now();
      frame(Math.min(0.05, Math.max(0, between / 1000)));
      if (map.open) return void requestAnimationFrame(tick);
      readout.frame(between, performance.now() - from);
      if (steady.frame(between)) renderer.setSize(innerWidth, innerHeight, false);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  (window as unknown as Record<string, unknown>).__LAB__ = {
    /** For `npm run play`: ready, step(seconds), and time only when stepped once `manual` is set. */
    ready: true,
    get manual() {
      return manual;
    },
    set manual(on: boolean) {
      manual = on;
    },
    step: (dt = 1 / 60, draws = true) => frame(dt, draws),
    renderer,
    scene,
    land,
    parts,
    drive,
    chase,
    obstacles,
    readout,
    steady,
    map,
    madeIn,
    work,
    part: (name: string) => parts.find((part) => part.name === name),
    /** Put the car somewhere, facing a way (degrees, 0 is north, growing to the left). Everything in sight is built at once. */
    place: (x: number, z: number, degrees = 0) => go(x, z, THREE.MathUtils.degToRad(degrees)),
    /** Look from [x, y, z] at [x, y, z] (six numbers), or null to follow the car again. Everything in sight is built at once. */
    view: (to: number[] | null) => {
      chase.view = to;
      chase.update(0);
      settle();
    },
    above: (on: boolean) => (chase.above = on),
    hour: (t: number) => {
      evening = t >= 0.5;
      hours.set((hour = t));
    },
    season: (name: Season) => {
      turnTo((season = name), 1);
      hours.set(hour);
    },
    get building() {
      return building;
    },
    state: () => ({
      car: { x: +drive.x.toFixed(1), y: +drive.y.toFixed(1), z: +drive.z.toFixed(1), speed: +drive.speed.toFixed(1) },
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      madeIn,
      building,
      rescues,
      parts: Object.fromEntries(parts.map((part) => [part.name, part.counts?.() ?? {}])),
    }),
  };
}
