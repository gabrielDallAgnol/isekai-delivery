import * as THREE from 'three';
import { loadCar } from '../car/car';
import { makeDial } from '../car/dial';
import { makeDust } from '../car/dust';
import { makeFlames } from '../car/flames';
import { chosenHandling, chosenSpins } from '../car/handling';
import { LabDrive } from '../car/labDrive';
import { poseCar } from '../car/pose';
import { makeTracks } from '../car/tracks';
import { Input, wantsTouch, type DriveInput } from '../input';
import { airUniforms } from '../look/air';
import { addDaylight, developPicture } from '../look/daylight';
import { Grade } from '../look/grade';
import { mountains } from '../look/horizon';
import { Hours } from '../look/hour';
import { isSeason, seasonNow, SEASONS, turnTo, type Season } from '../look/season';
import { addSky, AIR } from '../look/sky';
import { swayTrees } from '../look/trees';
import type { DressPart } from '../valley/dressing';
import { lotsOf } from '../valley/housesPlan';
import { makeJobs } from '../valley/jobs';
import { Obstacles, type MakePart, type ValleyEye, type ValleyPart } from '../valley/part';
import { makeReadout } from '../valley/readout';
import { makeSteady } from '../valley/steady';
import { loadValleyLand } from '../valley/valleyLand';
import { makeValleyMap } from '../valley/valleyMap';
import { nearestRoad } from '../valley/valleyMapPaint';
import { VIEWS } from '../map/valley';
import { makeWading, makeWater } from '../valley/water';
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

/** Each part: its name, what the loading screen says while it is made, and its code. */
const PARTS: Array<[string, string, () => Promise<MakePart>]> = [
  ['terrain', 'the ground', async () => (await import('../valley/terrain')).makeTerrain],
  ['water', 'the water', async () => makeWater],
  ['woods', 'the woods', async () => (await import('../valley/woods')).makeWoods],
  ['houses', 'the houses', async () => (await import('../valley/houses')).makeHouses],
  ['dress', 'what stands at the doors', async () => (await import('../valley/dress')).makeDress],
  ['landmarks', 'the bridges and sights', async () => (await import('../valley/landmarks')).makeLandmarks],
];
/** Pictures the houses will ask for. */
const EARLY = ['art/house/walls.jpg', 'art/house/roof.jpg'];
/** Where the air begins to thicken, and where nothing more is seen through it, metres. */
const AIR_FROM = 160;
const AIR_TO = 5200;
/** How long building may take in one frame, milliseconds. */
const SPARE = { light: 3, full: 4 };
/** How far the camera sees: to the last of the mountains from the far corner of the map. */
const SEES = 12000;
/** Nobody drives nearer to the land's edge than the first; from the second on the car is held back and the picture goes dark. */
const EDGE = 25;
const EDGE_FROM = 85;
/** Where it gets too steep to climb, and where it is, radians: no road and no bank beside one comes near it. */
const STEEP_FROM = (30 * Math.PI) / 180;
const STEEP_FULL = (40 * Math.PI) / 180;
/** The half of a slope's pull that the car is spared everywhere else (SLOPE_PULL in labDrive.ts). */
const STEEP_PULL = 9.81 * 0.5;
/** The pedals while a card is open: the car is held where it is. */
const AT_REST: DriveInput = { steer: 0, throttle: 0, brake: 0, handbrake: 1, reset: false };
/** How long the page says how to drive, seconds. */
const HINT = 8;

/** Say on the loading screen what is being made, and let it be painted before the page is busy again. */
async function saying(what: string): Promise<void> {
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = `Loading: ${what}`;
  // (A page in the background is not painted at all, and must not wait for it.)
  await new Promise<void>((done) => {
    requestAnimationFrame(() => setTimeout(done));
    setTimeout(done, 120);
  });
}

/** The car's painted sheet is 2048 dots a side, two fifths of all the pictures a phone would hold, for a car 150 dots wide on its screen: there it is halved. */
function halved(car: THREE.Object3D, most: number): void {
  const done = new Set<THREE.Texture>();
  car.traverse((o) => {
    for (const m of [(o as THREE.Mesh).material ?? []].flat()) {
      const map = (m as THREE.MeshBasicMaterial).map;
      const from = map?.image as (CanvasImageSource & { width: number; height: number; close?(): void }) | undefined;
      if (!map || !from || done.has(map) || Math.max(from.width, from.height) <= most) continue;
      done.add(map);
      const by = most / Math.max(from.width, from.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(from.width * by);
      canvas.height = Math.round(from.height * by);
      const g = canvas.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(from, 0, 0, canvas.width, canvas.height);
      from.close?.();
      map.image = canvas;
      map.needsUpdate = true;
    }
  });
}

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
  // (The sky and the far mountains are drawn after the ground, which hides most of them, and before the water.)
  const sky = addSky(scene, 1.5);
  const daylight = addDaylight(scene, light ? 34 : 46, light ? 1024 : 2048);
  const hours = new Hours(daylight, grade, fog);
  let hour = asks.get('hour') === 'evening' ? 1 : 0;
  let evening = hour > 0;
  const wanted = asks.get('season');
  let season: Season = isSeason(wanted) ? wanted : 'summer';
  turnTo(season, 1);
  hours.set(hour);

  // Everything that has to come over the network is asked for at once, and then made in its order.
  const only = asks.get('only')?.split(',');
  const without = asks.get('without')?.split(',') ?? [];
  const coming = PARTS.filter(([name]) => (only ? only.includes(name) : !without.includes(name))).map(([name, title, code]) => ({ name, title, code: code() }));
  // (One that fails is told of where it is wanted.)
  for (const { code } of coming) code.catch(() => {});
  if (coming.some(({ name }) => name === 'houses'))
    for (const url of EARLY) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', href: base + url }));
  await saying('the valley');
  const [land, car] = await Promise.all([loadValleyLand(base), loadCar(base, asks.get('car'))]);
  if (light) halved(car.group, 1024);
  const obstacles = new Obstacles();
  const parts: ValleyPart[] = [];
  const madeIn: Record<string, number> = {};
  for (const { name, title, code } of coming) {
    await saying(title);
    const make = await code;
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
  horizon.children.forEach((ridge, k) => (ridge.renderOrder = 1.4 + 0.01 * k));
  scene.add(horizon);
  scene.add(car.group);

  const drive = new LabDrive([], { minX: land.x0 + EDGE, maxX: land.x1 - EDGE, minZ: land.z0 + EDGE, maxZ: land.z1 - EDGE });
  drive.easy = chosenHandling(asks);
  drive.spins = chosenSpins(asks);
  drive.posts = obstacles.nearPosts;
  drive.blocks = obstacles.nearBlocks;
  const ground = (x: number, z: number) => land.ground(x, z, drive.y);
  drive.ground = ground;
  const tracks = makeTracks(light ? 500 : 900, ground);
  scene.add(tracks.mesh);
  const dust = makeDust();
  scene.add(dust.mesh);
  const dress = parts.find((part) => part.name === 'dress') as DressPart | undefined;
  dress?.meet(drive, dust);
  const flames = makeFlames();
  scene.add(flames.mesh);
  const chase = new Chase({ drive, scene, land: { height: ground }, walls: obstacles.nearBlocks });
  chase.camera.far = SEES;
  chase.camera.updateProjectionMatrix();

  const eye: ValleyEye = { x: 0, y: 0, z: 0, dx: 0, dz: -1, camera: chase.camera, speed: 0 };
  const way = new THREE.Vector3();
  const look = () => {
    const { camera } = chase;
    camera.getWorldDirection(way);
    const long = Math.hypot(way.x, way.z) || 1;
    Object.assign(eye, { x: camera.position.x, y: camera.position.y, z: camera.position.z, dx: way.x / long, dz: way.z / long, speed: Math.abs(drive.speed) });
  };
  /** What a lookout shows, if the car is at one and faces it: whoever stops there is shown it. (Not all the way up to a summit, or the lake at its foot would be lost.) */
  const sights = VIEWS.map((view) => {
    const y = land.height(view.x, view.z) + 2;
    const up = land.height(view.to.x, view.to.z) - y;
    return { at: view, to: { x: view.to.x, y: y + (up > 0 ? 0.35 * up : up), z: view.to.z } };
  });
  const worthALook = () => {
    for (const { at, to } of sights) {
      if (Math.hypot(at.x - drive.x, at.z - drive.z) > 30) continue;
      const [x, z] = [to.x - drive.x, to.z - drive.z];
      if ((-Math.sin(drive.heading) * x - Math.cos(drive.heading) * z) / (Math.hypot(x, z) || 1) > 0.2) return to;
    }
    return null;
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
  /** The road the car was last on, or the nearest one to where it was put, and which way along it: where it is put back. */
  const road = { x: 0, z: 0, heading: 0 };
  const go = (x: number, z: number, heading: number) => {
    const { x: rx, z: rz, heading: rh } = nearestRoad(land, x, z, { x: -Math.sin(heading), z: -Math.cos(heading) });
    Object.assign(road, { x: rx, z: rz, heading: rh });
    // (From high above, so that it is put on a bridge and not under it.)
    drive.y = 1e5;
    obstacles.gather(x, z);
    drive.place(x, z, heading);
    chase.snap(x, z, heading);
    chase.update(0);
    settle();
  };
  const start = (asks.get('at') ?? '0,150,0').split(',').map(Number);
  go(start[0], start[1], THREE.MathUtils.degToRad(start[2] || 0));
  const back = () => go(road.x, road.z, road.heading);

  // ---- Every shader is made ready now, behind the loading screen. One that is met for the first time while driving
  // stops the picture for as long as it takes to make: in a slide, for the first dust. Most are made all together. What
  // only turns up while drawing (the shadows of each kind of thing, the evening's glow) is drawn once, on a small picture.
  await saying('the paint');
  await renderer.compileAsync(scene, chase.camera);
  {
    const kinds = new Set<string>();
    const put: Array<() => void> = [];
    scene.traverse((o) => {
      const mesh = o as THREE.InstancedMesh;
      if (!mesh.isMesh || !mesh.castShadow) return;
      const material = mesh.material as THREE.Material;
      const kind = [mesh.customDepthMaterial?.uuid ?? (material.alphaTest > 0 ? material.uuid : ''), !!mesh.isInstancedMesh, material.shadowSide, material.side, 'uv' in mesh.geometry.attributes].join();
      if (kinds.has(kind)) return;
      kinds.add(kind);
      const { visible, frustumCulled, count, onBeforeShadow, onAfterShadow } = mesh;
      put.push(() => Object.assign(mesh, { visible, frustumCulled, onBeforeShadow, onAfterShadow }, mesh.isInstancedMesh ? { count } : null));
      Object.assign(mesh, { visible: true, frustumCulled: false, onBeforeShadow() {}, onAfterShadow() {} }, mesh.isInstancedMesh ? { count: Math.max(1, count) } : null);
    });
    renderer.setSize(64, 36, false);
    hours.set(1);
    daylight.follow(drive.x, drive.z, drive.y);
    grade.draw(renderer, scene, chase.camera, airUniforms.uSunWay.value);
    for (const each of put) each();
    hours.set(hour);
  }

  const dial = makeDial(() => wantsTouch() || input.touching);
  const readout = makeReadout({ renderer, land, drive, parts, light, thumbs: light || wantsTouch() });
  document.body.appendChild(readout.el);
  const steady = makeSteady(renderer, light);
  const map = makeValleyMap({ land, drive, base, go });
  document.body.appendChild(map.el);
  const jobs = makeJobs({ land, lots: lotsOf(land), drive, scene, camera: chase.camera, base, light, car: car.group, mark: (at) => map.mark(at), evening: (on) => (evening = on), go, mend: () => dress?.mend() });
  dress?.onBroke.push((what) => jobs.broke(what));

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
  button(() => 'Jobs', () => jobs.show(!jobs.open));
  button(() => (evening ? 'Day' : 'Evening'), () => (evening = !evening));
  button(() => `Season: ${season}`, () => (season = SEASONS[(SEASONS.indexOf(season) + 1) % 4]));
  // (On keys it is R, and on a pad Y.)
  if (light || wantsTouch()) button(() => 'To the road', back);
  document.body.appendChild(bar);

  // ---- How to drive, said once, until the first turn of the wheel or for a moment: high up, clear of the pedals and of the dial.
  let hint: HTMLElement | null = document.createElement('div');
  hint.textContent = wantsTouch() ? 'Slide your left thumb to steer. The map takes you anywhere.' : 'Arrow keys to drive, M for the map, R to be put back on the road.';
  hint.style.cssText = 'position:fixed;left:50%;top:24%;transform:translateX(-50%);width:max-content;max-width:240px;box-sizing:border-box;padding:8px 14px;border-radius:8px;background:rgba(16,18,26,.72);color:#efe7d6;font:14px/1.35 ui-sans-serif,system-ui,sans-serif;text-align:center;pointer-events:none;z-index:4';
  document.body.appendChild(hint);
  let hinted = 0;

  // ---- Out of deep water, and back from the edge of the land. Shallows only slow the car. Where it would swim, or where
  // the land ends, the picture goes dark for a moment and it stands on the road again where it last was, facing the way
  // it was going: nothing else is lost.
  const dark = document.createElement('div');
  dark.style.cssText = 'position:fixed;inset:0;background:#0b1018;opacity:0;pointer-events:none;transition:opacity .25s;z-index:2';
  document.body.appendChild(dark);
  let sinceRoad = 0;
  let sunk = 0;
  let rescues = 0;
  const wade = makeWading(land);
  const mindWhere = (dt: number) => {
    const water = wade(drive.x, drive.z, drive.y, dt);
    // (To the east there is only sea, and the water is met first.)
    const edge = Math.min(drive.x - land.x0, drive.z - land.z0, land.z1 - drive.z);
    const out = THREE.MathUtils.clamp((EDGE_FROM - edge) / (EDGE_FROM - EDGE), 0, 1);
    drive.drag = Math.max(water.drag, 1.6 * out);
    sunk = out > 0.4 ? sunk + dt : 0;
    dark.style.opacity = water.dark || sunk > 0.4 ? '1' : '0';
    if (water.out || sunk > 0.75) {
      rescues++;
      sunk = 0;
      back();
      return;
    }
    if ((sinceRoad += dt) < 0.5 || water.drag > 0) return;
    sinceRoad = 0;
    const at = land.roadAt(drive.x, drive.z);
    if (!at || at.far > at.road.width / 2 || Math.abs(at.y - drive.y) > 1.5) return;
    const along = -Math.sin(drive.heading) * at.dx - Math.cos(drive.heading) * at.dz >= 0 ? 1 : -1;
    Object.assign(road, { x: drive.x, z: drive.z, heading: Math.atan2(-at.dx * along, -at.dz * along) });
  };

  // ---- A cliff is a cliff. Climbing ground too steep for it, straight up or aslant, the car has less and less from its
  // engine and then nothing, and slides back down. (The wheels grip, though: it can go along such a slope, and down it.)
  const hands: DriveInput = { steer: 0, throttle: 0, brake: 0, handbrake: 0, reset: false };
  const climb = (read: DriveInput, dt: number): DriveInput => {
    const { pitch } = drive;
    const steep = THREE.MathUtils.smoothstep(Math.acos(Math.cos(pitch) * Math.cos(drive.roll)), STEEP_FROM, STEEP_FULL);
    if (steep === 0) return read;
    if (pitch > 0 || drive.speed < 0.5) drive.speed -= STEEP_PULL * Math.sin(pitch) * steep * dt;
    Object.assign(hands, read);
    const up = steep * THREE.MathUtils.smoothstep(pitch, 0, 0.1);
    // (Never quite nothing: with no pedal down at all the car would stand where it is.)
    hands.throttle = Math.max(0.02 * steep, read.throttle * (1 - up));
    hands.nitro = read.nitro && up < 0.5;
    return hands;
  };

  // ---- Each frame.
  const size = new THREE.Vector2();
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
    // (Behind the large map the valley waits: nothing moves there and nothing is drawn.)
    if (map.open) return map.update(dt);
    if (read.reset) back();
    if (hint && (read.steer !== 0 || (hinted += dt) > HINT)) hint.remove(), (hint = null);
    for (let left = dt; left > 1e-5; left -= 1 / 120) {
      const step = Math.min(left, 1 / 120);
      obstacles.gather(drive.x, drive.z);
      drive.step(climb(jobs.open ? AT_REST : read, step), step);
      jobs.stepped(step);
    }
    dress?.after(dt);
    mindWhere(dt);
    jobs.update(dt);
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
    chase.glance = jobs.look ?? (Math.abs(drive.speed) < 1.5 ? worthALook() : null);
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
    if (draws) grade.draw(renderer, scene, chase.camera, airUniforms.uSunWay.value);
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
    jobs,
    dress,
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
