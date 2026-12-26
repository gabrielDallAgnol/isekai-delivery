import * as THREE from 'three';
import type { Car } from '../car/car';
import { makeDial } from '../car/dial';
import { makeDust } from '../car/dust';
import { makeFlames } from '../car/flames';
import { LabDrive, type Block } from '../car/labDrive';
import { poseCar } from '../car/pose';
import { makeUnderfoot } from '../car/underfoot';
import { wantsTouch, type DriveInput, type Input } from '../input';
import { airUniforms } from '../look/air';
import { addDaylight } from '../look/daylight';
import { Grade } from '../look/grade';
import { mountains } from '../look/horizon';
import { Hours } from '../look/hour';
import { lampsOut } from '../look/lamplight';
import { seasonNow, SEASONS, turnTo, type Season } from '../look/season';
import { READY } from '../look/readyArt';
import { addSky, AIR } from '../look/sky';
import { addWideShade } from '../look/wideShade';
import { yen } from '../garage/goods';
import { hasPad } from '../pad';
import { swayTrees } from '../look/trees';
import { inPieces } from '../steps';
import { districtNamed, SIGHTS, SQUARES, VIEWS } from '../map/valley';
import { Chase } from '../world/chase';
import type { DressPart } from './dressing';
import { makeCourses } from './courses';
import { ALL_FOUND, makeFound, type Find } from './found';
import { helperTook, isComing } from './helper';
import { lotsOf } from './housesPlan';
import { makeJobs } from './jobs';
import { END } from './jobsCards';
import { desk } from './jobsDesk';
import { HAND_OVER } from './jobsPlace';
import type { ValleyJob } from './jobsList';
import { ALL, comeMore, keepMore, more as drawn, moreBefore, moreStep, setMore } from './more';
import { PIECE, type Pace } from './pace';
import { Obstacles, type MakePart, type ValleyEye, type ValleyPart } from './part';
import { makeReadout } from './readout';
import { inCorner, Readying } from './ready';
import { makeSteady } from './steady';
import { loadValleyLand } from './valleyLand';
import { paintValleyMap, makeValleyMap } from './valleyMap';
import { nearestRoad } from './valleyMapPaint';
import { everyTap } from './taps';
import { makeTime, type Held } from './timeOfDay';
import { makeWading, makeWater } from './water';
import { makeLastResort, makeWayOut } from './wayOut';
import { netOf } from './wayTo';

/**
 * The whole valley, with a car in it, its deliveries, its map and the page's few buttons: everything but the page. The
 * game's page is the garage, whose door it lies behind (garage/way.ts); `?valley` opens it by itself, for trying it.
 *
 * It is made at the pace it is given (pace.ts): in one go behind a loading screen, or a few milliseconds at a time behind
 * the garage, so that it is standing there, all built and painted, when the door goes up.
 */

/** Each part: its name, what the loading screen says while it is made, and its code. */
const PARTS: Array<[string, string, () => Promise<MakePart>]> = [
  ['terrain', 'the ground', async () => (await import('./terrain')).makeTerrain],
  ['water', 'the water', async () => makeWater],
  ['woods', 'the woods', async () => (await import('./woods')).makeWoods],
  ['houses', 'the houses', async () => (await import('./houses')).makeHouses],
  ['dress', 'what stands at the doors', async () => (await import('./dress')).makeDress],
  ['landmarks', 'the bridges and sights', async () => (await import('./landmarks')).makeLandmarks],
  ['steam', 'the hot springs', async () => (await import('./steam')).makeSteam],
];
/** Pictures the houses will ask for. */
const earlyFor = (light: boolean) => [READY ? `art/ready/${READY.wall_sheet}` : 'art/house/walls.jpg', READY && light ? `art/ready/${READY.straw}` : 'art/house/roof.jpg'];
/** Where the air begins to thicken, and where nothing more is seen through it, metres. */
const AIR_FROM = 160;
const AIR_TO = 5200;
/** How long building may take in one frame, milliseconds. */
const SPARE = { light: 3, full: 4 };
/**
 * For so many seconds after the door has opened what lies behind the car goes on waiting: the chip gets much for the
 * first time then. (Whoever turns round at once has it made as it comes round to the front.)
 */
const AT_FIRST = 1.5;
/** What is drawn once and was not there in time is drawn on the road, with so many frames between two. */
const BETWEEN = 8;
/** On a phone the sun's fine shadows are drawn on so much ground, half its width in metres, its middle so far ahead of the car; and so many dots a side. (Beyond it are the wide ones: look/wideShade.ts.) */
const PHONE_SHADES = { reach: 34, side: 1024, ahead: 9 };
/** Whoever is put back on the road from nearer than this, metres, still has round him what stood there. */
const FEW_STEPS = 60;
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
/** The car is moved in steps of about this long, seconds. */
const STEP = 1 / 120;
/** The camera's arm is never longer than this, metres: it is not told of walls further off. */
const ARM = 14;
/** How long the page says how to drive, seconds: until so long after the pedal has been found, or no longer than this. */
const HINT = 12;
const FOUND_IT = 0.8;
/** Whoever has been off the road for so long, seconds, and further from its edge than this, metres, or stands and pushes, has a button that puts him back. */
const ASTRAY = 2;
const OFF_THE_ROAD = 4;
/** Home: the car stands this near to the middle of the gate, and has been this far from it first, metres. */
const HOME_WITHIN = 5;
const LEFT_HOME = 26;

export interface ValleyWants {
  renderer: THREE.WebGLRenderer;
  input: Input;
  /** Where the page's files are. */
  base: string;
  /** A phone's settings. */
  light: boolean;
  /** The car, loaded and dressed. */
  car: Car;
  easy: boolean;
  spins: boolean;
  season: Season;
  /** The time it is at first (timeOfDay.ts); in the game it is kept, and passes. */
  time?: { held: Held; at: number };
  pace: Pace;
  /** Only these parts, or all but these: for trying one by itself. */
  only?: string[];
  without?: string[];
  /** Where it starts: x, z, and the way it faces in degrees. Without it, in the red gate. */
  at?: number[];
  /** What is being made now, for a loading screen: it is waited for. */
  say?(what: string): Promise<void>;
  /** What the car wears that moves, once a frame: whoever dressed it sees to it. */
  worn?(dt: number, evening: number): void;
  /** Home, if there is one: the car stands in the red gate, or the button was pressed. */
  home?(): void;
  /** Whether he will come out of the garage in the evening. */
  late?(): boolean;
  /** The car's own settings are asked for. */
  setUp?(): void;
  /** What is in the tin and in the pocket, in a few words. */
  purse?(): string;
  /** How much of a knock reaches the load, by the car's springs: 1 is all of it. */
  cargo?(): number;
  /** Which job is in hand now, if any; and what one was paid, by which mark (0 the best, 3 none), and what it was worth. */
  hand?(job: ValleyJob | null, loaded?: boolean): void;
  paid?(sum: number, job: ValleyJob, mark: number, worth: number): void;
  /** Every delivery has been made once: what is said of that at home. */
  round?(text: string): void;
  /** What there is at home for whoever has done the five of the day. */
  gift?(day?: number): string;
  /** A few coins lay where he has just been for the first time; or `from` a road he has driven well. */
  coins?(sum: number, from?: string): void;
}
export type Valley = Awaited<ReturnType<typeof openValley>>;

/** Where to stop, chalked on the ground of the gate. */
function ringAt({ x, y, z }: { x: number; y: number; z: number }): THREE.Mesh {
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4ead2, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  ring.name = 'Home';
  ring.position.set(x, y + 0.07, z);
  ring.renderOrder = 1.6;
  return ring;
}

/** The code of every part asked for, before anybody has a moment to make one. */
export const askForParts = (): Promise<unknown> => Promise.allSettled(PARTS.map(([, , code]) => code()));

export async function openValley(asks: ValleyWants) {
  const { renderer, input, base, light, car, pace } = asks;
  const say = asks.say ?? (() => Promise.resolve());
  pace.fresh();
  if (pace.limited) await pace.rest();
  const grade = new Grade();
  if (!light) setMore(moreBefore(), true);
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(AIR, AIR_FROM, AIR_TO);
  scene.fog = fog;
  // (The sky and the far mountains are drawn after the ground, which hides most of them, and before the water.)
  const sky = addSky(scene, 1.5);
  const daylight = addDaylight(scene, (light ? PHONE_SHADES : drawn().shade).reach, (light ? PHONE_SHADES : drawn().shade).side);
  /** And those further out, for what is large (look/wideShade.ts). */
  const wide = addWideShade(scene);
  /** The sun's shadows where they are wanted: round the car, and on a computer further out before it than behind. */
  const shades = () => {
    const { reach, side, ahead } = light ? PHONE_SHADES : drawn().shade;
    if (!light) daylight.shape(reach, side);
    daylight.follow(drive.x + eye.dx * ahead, drive.z + eye.dz * ahead, drive.y);
    wide.follow(drive.x, drive.y, drive.z, daylight.sun);
  };
  const hours = new Hours(daylight, grade, fog);
  /** Whether the car is out here and the page is the valley's. (By itself it always is.) */
  let out = !asks.home;
  let season: Season = asks.season;
  turnTo(season, 1);
  const time = makeTime(hours, asks.time ?? { held: 'passes', at: 0 }, { is: !!asks.home, fresh: new URLSearchParams(location.search).has('fresh') });

  // Everything that has to come over the network is asked for at once, and then made in its order.
  const { only, without = [] } = asks;
  const coming = PARTS.filter(([name]) => (only ? only.includes(name) : !without.includes(name))).map(([name, title, code]) => ({ name, title, code: code() }));
  // (One that fails is told of where it is wanted.)
  for (const { code } of coming) code.catch(() => {});
  // (With a helper it is the helper that wants them.)
  if (coming.some(({ name }) => name === 'houses') && !isComing('kit'))
    for (const url of earlyFor(light)) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', href: base + url }));
  await say('the valley');
  pace.who = 'land';
  const land = await loadValleyLand(base, pace);
  pace.fresh();
  const obstacles = new Obstacles();
  const parts: ValleyPart[] = [];
  const madeIn: Record<string, number> = {};
  const readying = new Readying({ renderer, scene, pace });
  for (const { name, title, code } of coming) {
    await say(title);
    const make = await code;
    pace.fresh();
    if (pace.limited) await pace.rest();
    const from = performance.now();
    pace.who = name;
    pace.fresh();
    const part = await make({ land, base, light, obstacles, pace });
    void pace.due;
    madeIn[name] = Math.round(performance.now() - from);
    parts.push(part);
    scene.add(part.object);
    await readying.ahead(part.object);
  }
  // (Turned to stand round the three sides that are not the sea, well outside the map; no higher than they were, so that
  // the white mountain stays the greatest thing there is.)
  const horizon = mountains();
  horizon.position.set(-550, 0, -250);
  horizon.rotation.y = Math.PI / 2;
  horizon.scale.set(1.85, 1, 1.85);
  horizon.children.forEach((ridge, k) => (ridge.renderOrder = 1.4 + 0.01 * k));
  scene.add(horizon);
  if (pace.due) await pace.rest();

  if (pace.limited) await pace.rest();
  pace.who = 'the rest';
  const drive = new LabDrive([], { minX: land.x0 + EDGE, maxX: land.x1 - EDGE, minZ: land.z0 + EDGE, maxZ: land.z1 - EDGE });
  drive.easy = asks.easy;
  drive.spins = asks.spins;
  drive.posts = obstacles.nearPosts;
  drive.blocks = obstacles.nearBlocks;
  const ground = (x: number, z: number) => land.ground(x, z, drive.y);
  drive.ground = ground;
  const dust = makeDust();
  scene.add(dust.mesh);
  if (pace.due) await pace.rest();
  const underfoot = makeUnderfoot(land, dust, light, ground);
  scene.add(underfoot.group);
  if (pace.due) await pace.rest();
  const dress = parts.find((part) => part.name === 'dress') as DressPart | undefined;
  if (pace.due) await pace.rest();
  dress?.meet(drive, dust);
  if (pace.due) await pace.rest();
  const flames = makeFlames();
  scene.add(flames.mesh);
  // (The camera is told only of what it could reach: it works each one out anew every frame.)
  const walls: Block[] = [];
  const wallsNear = () => {
    walls.length = 0;
    for (const block of obstacles.nearBlocks) if (block.tall && Math.hypot(block.x - drive.x, block.z - drive.z) < block.halfW + block.halfD + ARM) walls.push(block);
    dress?.tall(drive.x, drive.z, walls);
  };
  const chase = new Chase({ drive, scene, land: { height: ground }, walls });
  chase.camera.far = SEES;
  chase.camera.updateProjectionMatrix();

  const eye: ValleyEye = { x: 0, y: 0, z: 0, dx: 0, dz: -1, camera: chase.camera, speed: 0, hides: dress?.hides };
  const way = new THREE.Vector3();
  const look = () => {
    const { camera } = chase;
    camera.getWorldDirection(way);
    const long = Math.hypot(way.x, way.z) || 1;
    Object.assign(eye, { x: camera.position.x, y: camera.position.y, z: camera.position.z, dx: way.x / long, dz: way.z / long, speed: Math.abs(drive.speed) });
    const { reach, ahead } = light ? PHONE_SHADES : drawn().shade;
    Object.assign((eye.shades ??= { x: 0, y: 0, z: 0, reach }), { x: drive.x + eye.dx * ahead, y: drive.y, z: drive.z + eye.dz * ahead, reach });
  };
  /** What a lookout shows, if the car is at one and faces it: whoever stops there is shown it. (Not all the way up to a summit, or the lake at its foot would be lost. And hardly down: the ground under a rock that stands in the sea is the sea's bed, and whoever looks there does not see the rock.) */
  const sights = VIEWS.map((view) => {
    const y = land.height(view.x, view.z) + 2;
    const up = land.height(view.to.x, view.to.z) - y;
    const far = Math.hypot(view.to.x - view.x, view.to.z - view.z);
    return { at: view, to: { x: view.to.x, y: y + (up > 0 ? 0.35 * up : Math.max(up, -0.05 * far)), z: view.to.z } };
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
  const put = (x: number, z: number, heading: number) => {
    const { x: rx, z: rz, heading: rh } = nearestRoad(land, x, z, { x: -Math.sin(heading), z: -Math.cos(heading) });
    Object.assign(road, { x: rx, z: rz, heading: rh });
    // (From high above, so that it is put on a bridge and not under it.)
    drive.y = 1e5;
    obstacles.gather(x, z);
    drive.place(x, z, heading);
    chase.snap(x, z, heading);
    wallsNear();
    chase.update(0);
  };
  const go = (x: number, z: number, heading: number) => {
    put(x, z, heading);
    settle();
  };
  /** The same as `settle`, a little at a time: the page behind which this is done stays smooth. */
  const settleSlowly = async () => {
    look();
    eye.frontOnly = true;
    for (let go = 0, more = true; more && go < 2000; go++) {
      more = false;
      for (const part of parts) {
        if (part.update(eye, 0, PIECE)) more = true;
        if (pace.due) await pace.rest();
      }
    }
    eye.frontOnly = false;
    building = false;
  };
  /**
   * Home's own gate, on the way it is driven out of: the red gate over the old main street, looking down it to the town.
   * (The street goes on through it to the south, so whoever drives through is only passing. Home is where one stops.)
   */
  const gate = (() => {
    const { x, z } = SIGHTS.find((sight) => sight.name === 'red_gate')!;
    const at = land.roadAt(x, z)!;
    const { road, i, t } = at;
    const [gx, gz] = [road.x[i] + (road.x[i + 1] - road.x[i]) * t, road.z[i] + (road.z[i + 1] - road.z[i]) * t];
    // (The way of the two that leads to the town, which is the shorter one to its own gate.)
    const way = at.dx * (0 - gx) + at.dz * (110 - gz) > 0 ? 1 : -1;
    return { x: gx, y: at.y, z: gz, heading: Math.atan2(-at.dx * way, -at.dz * way) };
  })();
  const ring = asks.home ? ringAt(gate) : null;
  if (ring) scene.add(ring);
  /** Stand the car in the gate and have everything round it built, before anybody drives out of it. */
  /** Seconds since the car stood ready in its gate. */
  let sinceGate = Infinity;
  const waitAtGate = async () => {
    sinceGate = 0;
    put(gate.x, gate.z, gate.heading);
    pace.who = 'round the gate';
    await settleSlowly();
  };
  const first = asks.at;
  if (first) go(first[0], first[1], THREE.MathUtils.degToRad(first[2] || 0));
  else await waitAtGate();
  const back = () => {
    eye.fewSteps = Math.hypot(road.x - drive.x, road.z - drive.z) < FEW_STEPS;
    go(road.x, road.z, road.heading);
    eye.fewSteps = false;
  };

  // ---- What is on the page. It is all in one box, which is not there while the garage is.
  const page = document.createElement('div');
  page.id = 'valley';
  page.style.display = asks.home ? 'none' : 'contents';
  document.body.appendChild(page);
  everyTap(page);
  const dial = makeDial(() => wantsTouch() || input.touching);
  if (pace.limited) await pace.rest();
  const readout = makeReadout({ renderer, land, drive, parts, light, thumbs: light || wantsTouch() });
  page.appendChild(readout.el);
  // (The garage is drawn finer than the road: the picture stands still there.)
  const garage = renderer.getPixelRatio();
  renderer.setPixelRatio(Math.min(garage, light ? 1.5 : 2));
  const steady = makeSteady(renderer, light, light ? undefined : { now: moreStep(), all: ALL });
  if (garage !== renderer.getPixelRatio()) renderer.setPixelRatio(garage);
  const labels: Array<() => void> = [];
  /** Every button's words, as things stand: a job changes the hour, too, and a run file the season. */
  const relabel = () => labels.forEach((write) => write());
  // (No key means anything to the map or the jobs until all is made.)
  desk.away = true;
  /** What a place is, when it has just been found; and what lay there. */
  const FOUND: Record<Find['kind'], string> = { lookout: 'A lookout', secret: 'A hidden place', cut: 'A short cut' };
  const found = makeFound(land, drive, ({ title, kind, district }, coins, all) => {
    // (There is a tin only where there is a garage.)
    const sum = coins + (all ? ALL_FOUND : 0);
    if (sum && asks.coins) asks.coins(sum), relabel();
    const whole = all ? ` That is all there is in ${districtNamed(district).title}${asks.coins ? `: ${yen(ALL_FOUND)} more` : ''}.` : '';
    jobs.place(title, `${FOUND[kind]}${coins && asks.coins ? `, and ${yen(coins)} under a stone` : ''}. ${all ? whole.trim() : 'It is on the map now.'}`);
  });
  pace.who = 'the net of roads';
  await netOf(land).soon(pace);
  const map = makeValleyMap({ land, drive, base, go, painted: await paintValleyMap(land, pace), found, there: (title) => jobs.say(`Here it is: ${title.replace(/^The /, 'the ')}`) });
  page.appendChild(map.el);
  if (pace.limited) await pace.rest();
  const jobs = makeJobs({ land, lots: lotsOf(land), drive, scene, camera: chase.camera, base, light, car: car.group, page, cargo: asks.cargo, hand: asks.hand, paid: (sum, job, mark, worth) => (asks.paid?.(sum, job, mark, worth), relabel()), mark: (at) => map.mark(at), evening: (on) => (time.wants(on), relabel()), season: (name) => void (season = name ?? asks.season), gift: asks.gift, go, mend: () => parts.forEach((part) => part.mend?.()), home: !!asks.home, hidden: () => found.all.filter(({ title }) => !found.has(title)).length, round: asks.round, showSlide: (on) => input.light(on ? 'HANDBRAKE' : null), slides: () => `To slide: steer into a bend and ${wantsTouch() ? 'flick the right thumb to HAND BRAKE' : hasPad() ? 'tap A' : 'tap Space'}.` });
  dress?.onBroke.push((what) => jobs.broke(what));
  pace.who = 'the roads to drive well';
  const courses = await makeCourses({ land, drive, car, obstacles, page, camera: chase.camera, pace, go, mend: () => parts.forEach((part) => part.mend?.()), place: (title, under) => jobs.place(title, under), follow: (way) => map.follow(way), coins: asks.coins && ((sum, from) => (asks.coins!(sum, from), relabel())) });
  scene.add(courses.object);
  map.roads(courses.list);

  // ---- Every picture is handed to the graphics chip and every shader is made ready now, behind the loading screen or
  // the garage. One that is met for the first time while driving stops the picture for as long as it takes: in a slide,
  // for the first dust. So each thing is drawn once by itself, very small, in a corner that the page's own picture then
  // covers: whoever gives the pace gives it before he draws.
  await say('the paint');
  // (Of the car only what is seen of it on the road: the rest of it stays in the garage.)
  pace.who = 'the car for the road';
  if (car.road) {
    await car.road.ahead();
    pace.fresh();
    if (pace.limited) await pace.rest();
    await inPieces(car.road.make(), pace);
  }
  const later = await readying.all({ camera: chase.camera, car: car.road?.show() ?? car.group, late: () => !!asks.late?.() || time.late > 0.5, evening: (on, then) => {
    // (The air is one for the whole page, so it is put back before the garage is drawn.)
    hours.wheel(on);
    shades();
    then();
    if (asks.home && !out) hours.wheel(0);
    else time.again();
  }, finish: () => grade.draw(renderer, scene, chase.camera, airUniforms.uSunWay.value), between: () => void parts.find((part) => part.name === 'water')?.update(eye, 0, Infinity) });

  // ---- The page's few buttons: three that are wanted while driving, large enough for a thumb, and the rest behind a fourth.
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:0;top:0;padding:8px;display:flex;flex-wrap:wrap;gap:6px;font:600 14px/1.2 ui-sans-serif,system-ui,sans-serif;z-index:3;max-width:calc(100vw - 150px)';
  // (Clear of a phone's notch, whichever way he holds it.)
  bar.style.paddingTop = 'max(8px, env(safe-area-inset-top))';
  bar.style.paddingLeft = 'calc(8px + env(safe-area-inset-left))';
  let more = false;
  /** The panel of numbers is for whoever tries the valley out: in the game it is there with `&frames` in the address. */
  const measures = !asks.home || new URLSearchParams(location.search).has('frames');
  const button = (says: () => string, act: () => void, behind = false, there = () => true) => {
    const b = document.createElement('button');
    b.style.cssText = 'font:inherit;min-width:44px;height:44px;padding:0 14px;border-radius:8px;border:0;background:#2a2f3a;color:#fff;cursor:pointer;touch-action:manipulation';
    labels.push(() => ((b.textContent = says()), (b.style.display = (behind && !more) || !there() ? 'none' : '')));
    b.onclick = () => (act(), relabel(), b.blur());
    bar.appendChild(b);
    return b;
  };
  button(() => 'Jobs', () => jobs.show(!jobs.open));
  button(() => 'Map', () => map.show(!map.open));
  if (asks.home) {
    // (It is beside the map, and a load that is on its way is lost by it: then it has to be pressed twice.)
    let sure = 0;
    /** The second press is an answer only when the question can have been read: two quick taps are one press by a hurried thumb. */
    let read = 0;
    const b = button(() => (performance.now() < sure && desk.inHand() ? 'Sure?' : 'Garage'), () => {
      const now = performance.now();
      if (now < sure && now < read && desk.inHand()) return;
      if (!desk.inHand() || now < sure) return (sure = 0), asks.home!();
      sure = now + 3000;
      read = now + 450;
      // (It stays where it is, and as wide as it was, under the thumb.)
      b.style.minWidth = `${b.offsetWidth}px`;
      jobs.say(`${desk.inHand() === 'the load' ? 'The load stays here' : 'The job is dropped'}. Press again to go home`);
      setTimeout(relabel, 3050);
    });
  }
  button(() => (more ? 'Less' : 'More'), () => (more = !more));
  // (There when it is of use, and behind the others, so that none of them moves under a thumb. On keys it is R, and on a pad Y.)
  let astray = 0;
  let mayGoBack = false;
  if (light || wantsTouch()) button(() => 'Put me back', () => ((astray = 0), (mayGoBack = false), back()), false, () => mayGoBack);
  let sinceAstray = 0;
  const mindAstray = (read: DriveInput, dt: number) => {
    if ((sinceAstray += dt) < 0.25) return;
    const at = land.roadAt(drive.x, drive.z);
    const square = SQUARES.some(({ x, z, wide, deep }) => Math.abs(drive.x - x) < wide / 2 && Math.abs(drive.z - z) < deep / 2);
    const off = !square && (!at || at.far > at.road.width / 2 + OFF_THE_ROAD);
    const held = Math.abs(drive.speed) < 0.8 && Math.max(read.throttle, read.brake) > 0.5;
    astray = off || held ? Math.min(ASTRAY, astray + sinceAstray) : Math.max(0, astray - sinceAstray);
    sinceAstray = 0;
    const may = astray >= ASTRAY || (mayGoBack && astray > 0);
    if (may !== mayGoBack) (mayGoBack = may), relabel();
  };
  if (asks.setUp) button(() => 'Set up the car', () => asks.setUp!(), true);
  button(courses.ghostSays, courses.ghostNext, true);
  button(() => time.says(), () => time.press(), true);
  button(() => `Season: ${season}`, () => (season = SEASONS[(SEASONS.indexOf(season) + 1) % 4]), true);
  if (asks.purse) {
    // (What is in the tin at home, and what is on the way to it.)
    const tin = document.createElement('div');
    tin.style.cssText = 'height:44px;padding:0 12px;border-radius:8px;background:rgba(26,18,14,.8);color:#fbeed3;display:flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums;pointer-events:none';
    labels.push(() => (tin.textContent = asks.purse!()));
    bar.appendChild(tin);
  }
  /** The words at the page's lower left that say how to drive, while they stand there (below). */
  let hint: HTMLElement | null = null;
  // (With keys or a gamepad: what drives, for whoever looks for it again. A phone's thumbs have it before their eyes.)
  const howTo = () => (hasPad() ? `Left stick and triggers drive, A is the handbrake${drive.nitrous ? ', X is nitro' : ''}. The two small buttons are the map and the jobs, Y puts you back on the road.` : `Arrow keys drive, Space is the handbrake${drive.nitrous ? ', Shift is nitro' : ''}. M is the map, J the jobs, R puts you back on the road.`);
  if (!wantsTouch()) {
    const says = document.createElement('div');
    says.style.cssText = 'flex:0 0 min(460px,60vw);padding:7px 12px;border-radius:8px;background:rgba(16,18,26,.72);color:#efe7d6;font-weight:500;font-size:13px;line-height:1.35;pointer-events:none;box-sizing:border-box';
    labels.push(() => ((says.textContent = howTo()), (says.style.display = more ? '' : 'none'), hint && (hint.style.display = more ? 'none' : '')));
    bar.appendChild(says);
  }
  // (However many rows of buttons there are, the job's line stands under the last one, and on a narrow page the figures
  // under that line.)
  labels.push(() => {
    const under = Math.round(bar.getBoundingClientRect().bottom);
    page.style.setProperty('--bar', `${under}px`);
    readout.el.style.display = more && measures ? '' : 'none';
    if (more) readout.el.style.top = `${under + (innerWidth < innerHeight ? 134 : 0)}px`;
  });
  relabel();
  page.appendChild(bar);

  // ---- How to drive, said once, until the pedal has been found. To thumbs it is said where all else is said on the road,
  // and nothing else is until they know it (jobs.ts, `lead`). With no thumbs on the page its left corner is free: there
  // the words lie over nothing one looks at.
  let how = howTo();
  let hinted = 0;
  let pressed = 0;
  const sayHow = () => {
    [hinted, pressed] = [0, 0];
    hint?.remove();
    hint = document.createElement('div');
    if (wantsTouch()) return;
    hint.textContent = how;
    hint.style.cssText = 'position:fixed;left:14px;bottom:14px;width:max-content;max-width:min(330px, 28vw);box-sizing:border-box;padding:8px 14px;border-radius:8px;background:rgba(16,18,26,.72);color:#efe7d6;font:14px/1.35 ui-sans-serif,system-ui,sans-serif;pointer-events:none;z-index:4';
    // (More says the same words above.)
    hint.style.display = more ? 'none' : '';
    page.appendChild(hint);
  };
  if (wantsTouch()) jobs.teach('Left thumb steers. GAS is on the right.');
  sayHow();
  let bottle = !!drive.nitrous;
  /** A gamepad has been put in, or the garage has put nitro on the car: the words are others now, and with nitro they are said again. */
  const saysAnew = () => {
    how = howTo();
    relabel();
    if (hint) hint.textContent = how;
    if (drive.nitrous && !bottle) sayHow();
    bottle = !!drive.nitrous;
  };

  // ---- Out of deep water, and back from the edge of the land. Shallows only slow the car. Where it would swim, or where
  // the land ends, the picture goes dark for a moment and it stands on the road again where it last was, facing the way
  // it was going: nothing else is lost.
  const dark = document.createElement('div');
  dark.style.cssText = 'position:fixed;inset:0;background:#0b1018;opacity:0;pointer-events:none;transition:opacity .25s;z-index:2';
  page.appendChild(dark);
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

  const comesFree = makeWayOut(drive);
  /** Whether the car stands in the ring of the job it has, or of the load that waits: whoever stands there is where he is to be. */
  const inRing = (): boolean => {
    const { job, waits, places } = jobs.state() as { job: string | null; waits: string | null; places: Record<string, Record<'from' | 'to' | 'first', { x: number; z: number } | null>> };
    const place = places[job ?? waits ?? ''];
    return !!place && [place.from, place.to, place.first].some((ring) => !!ring && Math.hypot(drive.x - ring.x, drive.z - ring.z) < HAND_OVER);
  };
  const holdsFast = makeLastResort(drive);

  // ---- Home: standing in the gate, once it has been left.
  let left = false;
  let told = false;
  const atHome = (): boolean => {
    const far = Math.hypot(drive.x - gate.x, drive.z - gate.z);
    if (far > LEFT_HOME) left = true;
    if (!left) return false;
    if (far < LEFT_HOME && !told && !desk.inHand()) (told = true), jobs.say('Stop under the red gate to go home');
    if (far > HOME_WITHIN || Math.abs(drive.speed) > 0.8) return false;
    if (!desk.inHand()) return true;
    // (Nobody loses a load by stopping, or by coming to grief, in the gate. It is said once, and the gate takes nobody home
    // until he has been away from it again: giving the load up in it is not asking to go home.)
    left = false;
    jobs.say(`${desk.inHand() === 'the load' ? 'You still have a load' : 'You still have a job'}. The Garage button takes you home`);
    return false;
  };

  // ---- Each frame.
  const size = new THREE.Vector2();
  const spare = light ? SPARE.light : SPARE.full;
  const work: Record<string, number> = {};
  /** Whether something is still to be drawn once (ready.ts), and frames since the last of it: on the road there are some between two. */
  let some = true;
  let since = 0;
  /** Which part builds first in this frame. */
  let turn = 0;
  const frame = (dt: number, draws = true, read: DriveInput = input.read()): void => {
    renderer.info.reset();
    renderer.getSize(size);
    if (size.x !== innerWidth || size.y !== innerHeight) {
      renderer.setSize(innerWidth, innerHeight, false);
      chase.shape(innerWidth, innerHeight);
      relabel();
    }
    // (Behind the large map the valley waits: nothing moves there and nothing is drawn.)
    if (map.open) return map.update(dt);
    // (A gamepad has no button left for "again": while the paper of a road is up, the one that puts him back takes him to its start. The paper says so. On keys that is T.)
    if (read.reset && !(courses.paper && hasPad() && courses.again())) back();
    if (!wantsTouch() && how !== howTo()) saysAnew();
    if (hint && !jobs.open && ((hinted += dt) > HINT || (read.throttle > 0.3 && (pressed += dt) > FOUND_IT))) hint.remove(), (hint = null), jobs.teach('');
    // (All steps of a frame are equally long. What was left over used to be a step by itself, and as short as chance had it:
    // the lip at a bridge's end, met in a ten-thousandth of a second, was a fall that broke half the load.)
    const steps = Math.max(1, Math.round(dt / STEP));
    for (let k = 0; dt > 0 && k < steps; k++) {
      const step = dt / steps;
      obstacles.gather(drive.x, drive.z);
      const asked = climb(jobs.open ? AT_REST : read, step);
      const before = drive.heading;
      drive.step(asked, step);
      // (The last resort is told what the hands ask for, not what a steep slope leaves of it: a slope can hold the car, too.)
      const fast = holdsFast(jobs.open ? AT_REST : read, step) && !inRing();
      if (comesFree(asked, before, step) || fast) {
        rescues++;
        back();
        break;
      }
      jobs.stepped(step);
      courses.stepped(step);
    }
    dress?.after(dt);
    mindWhere(dt);
    mindAstray(jobs.open ? AT_REST : read, dt);
    jobs.update(dt);
    found.update(dt);
    poseCar(car.group, drive);
    car.setWheels(drive.steer, drive.speed * dt * car.rollPerMetre);
    car.setLean(drive.lean.side, drive.lean.fore);
    car.made?.lights(dt, airUniforms.uLamp.value > 0.1);
    asks.worn?.(dt, time.late);
    swayTrees(dt);
    drive.hold = 1 - 0.22 * seasonNow.w;
    flames.update(dt, drive, car.group);
    underfoot.update(drive, dt, car.group);
    // (A delivery that is done, or given up, wants no evening any more.)
    if (time.wanted && !desk.inHand() && jobs.state().phase === 'idle' && !jobs.state().waits) time.wants(false), relabel();
    time.update(dt, drive.speed);
    if (dt > 0 && turnTo(season, dt / 4)) time.again(), wide.anew();
    wallsNear();
    // (Only while the car stands: whoever drives looks where he drives.)
    chase.glance = Math.abs(drive.speed) < 1.5 ? (jobs.look ?? worthALook()) : null;
    // (The paper at the door stands at the left of the page, or at its foot: the door is seen beside it.)
    if (jobs.look) chase.beside = size.x > size.y ? { right: END.wide / size.x, up: 0 } : { right: 0, up: Math.min(0.4, END.high / size.y) };
    else if (chase.glance) chase.beside = { right: 0, up: 0 };
    chase.update(dt);
    fog.near = AIR_FROM;
    // (Their lanterns are lit when the lamps are.)
    courses.update(dt, airUniforms.uLamp.value);
    look();
    // (The time there is for building is for all the parts together: each is given what those before it have left, and
    // another one is first in every frame. One that is given nothing still does one small step of what it has begun.)
    if (!light) comeMore(dt);
    building = false;
    let rest = spare;
    eye.frontOnly = sinceGate < AT_FIRST;
    sinceGate += dt;
    turn = (turn + 1) % parts.length;
    for (let k = 0; k < parts.length; k++) {
      const part = parts[(turn + k) % parts.length];
      const from = performance.now();
      if (part.update(eye, dt, Math.max(0, rest))) building = true;
      work[part.name] = performance.now() - from;
      rest -= work[part.name];
    }
    if (some && draws && ++since > BETWEEN) (since = 0), (some = later());
    sky.update(dt, chase.camera);
    shades();
    dial.show(drive);
    map.update(dt);
    if (asks.home && !jobs.open && jobs.state().phase !== 'done' && atHome()) asks.home();
    if (draws) grade.draw(renderer, scene, chase.camera, airUniforms.uSunWay.value);
  };

  /** One frame of the page's own clock: drawn, less finely if those before it were slow, and measured. */
  const tick = (between: number, read?: DriveInput) => {
    // (Before it is drawn, not after: a picture whose size changes is empty until the next one, and one black frame is seen.)
    if (!map.open && steady.frame(between)) {
      renderer.setSize(innerWidth, innerHeight, false);
      if (!light && steady.more !== moreStep()) setMore(steady.more), keepMore();
    }
    const from = performance.now();
    frame(Math.min(0.05, Math.max(0, between / 1000)), true, read);
    if (map.open) return;
    readout.frame(between, performance.now() - from);
  };

  /** The page's buttons, maps and papers, there or not: another paper lies over the valley, or the garage has the page. */
  const hud = (on: boolean) => {
    page.style.display = on ? 'contents' : 'none';
    desk.away = !on;
    if (on) relabel(), chase.shape(innerWidth, innerHeight);
    else dial.hide();
  };
  desk.away = !!asks.home;

  return {
    scene,
    car,
    land,
    parts,
    drive,
    chase,
    obstacles,
    readout,
    steady,
    /** Where the shadows are, and the eye as the parts are given it: for whoever looks for what changes on the way (scripts/runs/valley_steady.js). */
    shadesAt: () => {
      const { ahead } = light ? PHONE_SHADES : drawn().shade;
      Object.assign(eye.shades!, { x: drive.x + eye.dx * ahead, y: drive.y, z: drive.z + eye.dz * ahead });
      shades();
    },
    eye,
    map,
    jobs,
    courses,
    found,
    dress,
    madeIn,
    /** How long the helpers beside the page took over each of theirs, ms. */
    beside: helperTook,
    pieces: pace.longest,
    work,
    gate,
    /** One more piece of what may be drawn for the first time while the car rolls out of the garage, before that is drawn. */
    later: () => some && (some = later()),
    frame,
    tick,
    go,
    waitAtGate,
    hud,
    /** The picture again, as things stand. */
    draw: () => {
      chase.shape(innerWidth, innerHeight);
      grade.draw(renderer, scene, chase.camera, airUniforms.uSunWay.value);
    },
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
    /** Another step of what a computer shows more than a phone (more.ts), at once: for pictures and for what they cost. */
    more: (step: number) => light || setMore(step, true),
    /** The time at once, and held there: 0 day, 1 evening, 2 night, 3 morning. */
    hour: (t: number) => {
      time.put(t);
      relabel();
    },
    time,
    season: (name: Season) => {
      turnTo((season = name), 1);
      wide.anew();
      relabel();
      time.again();
    },
    get building() {
      return building;
    },
    /** What the page says, written again: the money has changed. */
    relabel,

    /**
     * What is seen through the open door of the garage, by an eye that stands so far behind the gate as it does behind the
     * door. It is drawn in a corner of the page's picture and copied into this one: whoever asks draws over it.
     */
    throughTheDoor(eye: THREE.PerspectiveCamera, late: boolean, into: THREE.FramebufferTexture) {
      time.asSeen(late);
      lampsOut();
      shades();
      eye.applyMatrix4(new THREE.Matrix4().makeRotationY(gate.heading).setPosition(gate.x, gate.y, gate.z));
      eye.updateMatrixWorld();
      // (The sky is a ball round whoever looks, and may still be where the car last was.)
      sky.update(0, eye);
      const shown = ring?.visible;
      if (ring) ring.visible = false;
      inCorner(renderer, into.image.width, into.image.height, () => renderer.render(scene, eye));
      renderer.copyFramebufferToTexture(into);
      if (ring) ring.visible = !!shown;
      hours.wheel(0);
    },
    /** Out of the gate, moving as it was when it went out of the garage's door: so far aside, so fast. */
    enter(aside: number, ahead: number, speed: number, steer: number, late: boolean) {
      out = true;
      renderer.info.autoReset = false;
      renderer.setPixelRatio(steady.ratio);
      size.set(0, 0);
      renderer.setSize(innerWidth, innerHeight, false);
      chase.shape(innerWidth, innerHeight);
      turnTo(season, 1);
      time.comesOut(late);
      scene.add(car.group);
      car.road?.on();
      const [sin, cos] = [Math.sin(gate.heading), Math.cos(gate.heading)];
      put(gate.x - sin * ahead + cos * aside, gate.z - cos * ahead - sin * aside, gate.heading);
      drive.speed = speed;
      drive.steer = steer;
      left = false;
      sinceRoad = sunk = 0;
      hud(true);
    },
    /** The page is another's again, and the air is the day's. (Whoever takes the car puts it where he wants it.) */
    leave() {
      out = false;
      map.show(false);
      jobs.leave();
      courses.leave();
      turnTo(season, 1);
      hud(false);
      // (Home now: it is not to be seen from there through the door.)
      scene.remove(car.group);
      car.road?.off();
      hours.wheel(0);
      lampsOut();
      renderer.info.autoReset = true;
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
