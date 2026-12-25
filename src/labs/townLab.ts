import * as THREE from 'three';
import { loadCar } from '../car/car';
import { makeDust } from '../car/dust';
import { chosenHandling, setHandling } from '../car/handling';
import { LabDrive } from '../car/labDrive';
import { makeSplash, WHEELS } from '../car/splash';
import { makeTracks } from '../car/tracks';
import { poseCar } from '../car/pose';
import { Input, wantsTouch } from '../input';
import { addDaylight, developPicture } from '../look/daylight';
import { Grade } from '../look/grade';
import { airUniforms } from '../look/air';
import { fireflies, makeFalling } from '../look/falling';
import { buildGround } from '../look/ground';
import { mountains } from '../look/horizon';
import { Hours } from '../look/hour';
import { isSeason, SEASONS, seasonNow, turnTo, type Season } from '../look/season';
import { AIR, addSky } from '../look/sky';
import { carInWater, Fields, youngRice } from '../look/water';
import { loadTrees, plantTrees, swayTrees, type TreeModels } from '../look/trees';
import { takeApart } from '../town/bays';
import { makeBreaking } from '../town/breaking';
import { TownBuilder } from '../town/builder';
import { buildPass, loadPass } from '../town/pass';
import { makePieces } from '../town/pieces';
import { buildTown } from '../town/plan';
import { buildProving } from '../town/proving';
import { Trouble, trouble } from '../town/trouble';
import { loadFolder } from './house/pictures';

/**
 * The town: `?town`, or the page with no switch.
 *
 * A whole post town to drive through, every building made from the owner's one wall sheet and one thatch square
 * (public/art/house/walls.jpg and roof.jpg): the sheet is taken apart into bays, and the bays are put back together
 * as shops, an inn, row houses, merchants' houses, storehouses, sheds and farmhouses (src/town). It is here to see
 * whether a town can be made this way and still look drawn by one hand.
 *
 * Drawn by the same look as the house test: the same sun, sky, ground, trees and grade.
 */
export async function startTownLab(asks: URLSearchParams, change: (lab: string) => void, place: 'town' | 'pass' = 'town'): Promise<void> {
  document.title = place === 'pass' ? 'Isekai Delivery: a real pass' : 'Isekai Delivery: the town';
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#8a93a6;touch-action:none;user-select:none;-webkit-user-select:none';
  const light = asks.get('quality') === 'low' || (asks.get('quality') !== 'high' && wantsTouch());

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  developPicture(renderer);
  renderer.info.autoReset = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1.5 : 2));
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  document.body.appendChild(renderer.domElement);
  const input = new Input(renderer.domElement);
  const grade = new Grade();

  const world = new THREE.Scene();
  world.fog = new THREE.Fog(AIR, 70, 560);
  const sky = addSky(world);
  const daylight = addDaylight(world, light ? 34 : 46, light ? 1024 : 2048);
  // The hour: 0 the day, 1 the evening. The button sends it from one to the other over a few seconds.
  const hours = new Hours(daylight, grade, world.fog);
  // (It starts in the evening for now, as the owner asked; `&hour=day` starts by day.)
  let evening = asks.get('hour') !== 'day';
  let hour = evening ? 1 : 0;
  // The season, which goes round by its button and turns the same way.
  const wanted = asks.get('season');
  let season: Season = isSeason(wanted) ? wanted : 'summer';
  turnTo(season, 1);
  hours.set(hour);
  const chase = new THREE.PerspectiveCamera(52, 16 / 9, 0.3, 7000);

  const [car, trees, pictures] = await Promise.all([loadCar(import.meta.env.BASE_URL, asks.get('car')), loadTrees(import.meta.env.BASE_URL).catch(() => null as TreeModels | null), loadFolder()]);
  const walls = pictures.get('walls')?.walls;
  if (!walls?.front) throw new Error('the town needs the wall sheet (public/art/house/walls.jpg)');
  const kit = takeApart(walls.front, walls.side, 2.7);
  const builder = new TownBuilder(kit, pictures.get('roof')?.canvas ?? null, light);
  // The town in its made-up valley, or a real pass read from a file (tools/real_pass.py).
  const pass = place === 'pass' ? buildPass(builder, await loadPass(import.meta.env.BASE_URL, asks.get('pass') || 'usui'), light ? 90 : 150, light ? 200 : 300) : null;
  // (`&proving`: in place of the town, a yard of things to break. See town/proving.ts.)
  const proving = !pass && asks.has('proving') ? buildProving(builder, light ? 170 : 256) : null;
  const plan = pass ?? proving ?? buildTown(builder, Number(asks.get('seed')) || 1603, light ? 120 : 190, light ? 170 : 256);
  const land = plan.land;
  if (pass) world.add(pass.beyond);
  const town = builder.finish();
  world.add(town);
  const horizon = mountains({ x: plan.middle.x, z: plan.middle.z });
  // (A real pass has its own mountains round it; the far painted ones are kept low behind them.)
  if (pass) horizon.position.y = -120;
  world.add(horizon);
  world.add(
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
  if (trees) world.add(plantTrees(trees, plan.trees));
  world.add(car.group);
  const fields = plan.paddies?.length ? new Fields(plan.paddies) : null;
  const rice = fields ? youngRice(fields.paddies, light ? 4 : 6) : null;
  const falling = [makeFalling(light ? 420 : 800)];
  if (fields) falling.push(fireflies(fields.paddies, light ? 160 : 260));
  if (rice) world.add(rice.mesh);
  for (const f of falling) world.add(f.mesh);
  const splash = makeSplash(light);
  world.add(splash.group);
  const tracks = makeTracks(light ? 500 : 900, (x, z) => land.height(x, z) + (fields?.bump(x, z) ?? 0));
  world.add(tracks.mesh);
  const dust = makeDust();
  world.add(dust.mesh);

  const drive = new LabDrive(plan.posts, plan.limits);
  // Things break (town/breaking.ts): the pieces they throw, and the buildings' boxes now that some of them give way.
  const pieces = makePieces(kit, pictures.get('roof')?.canvas ?? null, builder.plaster, light ? 12000 : 24000, land.height);
  world.add(pieces.group);
  const breaking = makeBreaking({ things: builder.things, posts: plan.posts, footprints: plan.footprints, drive, pieces, dust });
  drive.blocks = breaking.blocks;
  drive.ground = land.height;
  drive.bumps = fields?.bump ?? null;
  drive.easy = chosenHandling(asks);
  drive.place(plan.start.x, plan.start.z, plan.start.heading);

  // ---- The page: a few buttons, the buildings' names, a line of words.
  const bar = document.createElement('div');
  bar.id = 'town-bar';
  bar.style.cssText = 'position:fixed;left:0;top:0;padding:8px;display:flex;flex-wrap:wrap;gap:5px;font:13px/1.2 ui-sans-serif,system-ui,sans-serif;color:#fff;z-index:3;max-width:calc(100vw - 16px)';
  document.body.appendChild(bar);
  const repaint: Array<() => void> = [];
  const button = (label: string, act: () => void, lit?: () => boolean, says?: () => string) => {
    const b = document.createElement('button');
    b.textContent = label;
    const paint = () => {
      if (says) b.textContent = says();
      b.style.cssText = `font:inherit;padding:5px 10px;border-radius:5px;border:0;background:${lit?.() ? '#c98a2b' : '#2a2f3a'};color:#fff;cursor:pointer`;
    };
    paint();
    b.onclick = () => {
      act();
      for (const each of repaint) each();
      b.blur();
    };
    repaint.push(paint);
    bar.appendChild(b);
  };
  let names = false;
  let above = false;
  button('town', () => place !== 'town' && change('town'), () => place === 'town');
  button('real pass', () => place !== 'pass' && change('pass'), () => place === 'pass');
  button('house test', () => change('house'));
  button('dusk', () => (evening = !evening), () => evening);
  button('season', () => (season = SEASONS[(SEASONS.indexOf(season) + 1) % 4]), undefined, () => season);
  button('from above', () => (above = !above), () => above);
  button('names', () => ((names = !names), (labelLayer.style.display = names ? 'block' : 'none')), () => names);
  button('grade', () => (grade.on = !grade.on), () => grade.on);
  button('glow', () => (grade.glowing = !grade.glowing), () => grade.glowing);
  button('drift handling', () => setHandling(drive, !drive.easy), () => !drive.easy);

  const labelLayer = document.createElement('div');
  labelLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;display:none';
  document.body.appendChild(labelLayer);
  const labels = plan.footprints.map((f) => {
    const el = document.createElement('div');
    el.textContent = f.name;
    el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);padding:2px 7px;border-radius:5px;background:rgba(20,22,30,.72);color:#fff;font:600 12px ui-sans-serif,system-ui,sans-serif;white-space:nowrap;display:none';
    labelLayer.appendChild(el);
    return { el, at: new THREE.Vector3(f.x, f.height + 0.6, f.z) };
  });

  const info = document.createElement('div');
  info.style.cssText = 'position:fixed;left:10px;bottom:10px;right:10px;font:12px/1.45 ui-sans-serif,system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.9);pointer-events:none;z-index:3;white-space:pre-line';
  const counts = new Map<string, number>();
  for (const f of plan.footprints) counts.set(f.name, (counts.get(f.name) ?? 0) + 1);
  info.textContent = `${wantsTouch() ? 'Left thumb steers. Right thumb: GAS to go, BRAKE to stop, and held, to reverse. To slide: roll the thumb up from GAS onto DRIFT and hold it there; steer against the slide to keep it; slide back down to GAS to end it.' : 'Arrows or WASD drive: up to go, down to brake and then reverse. Hold Space with the throttle and the steering to slide; let it go to end the slide. R puts the car back.'}\n${pass ? pass.words : `${plan.footprints.length} buildings from one wall sheet and one thatch square.`}`;
  // (On a phone the words go up under the buttons: at the foot they ran under the pedals.)
  if (wantsTouch()) {
    Object.assign(info.style, { bottom: 'auto', fontSize: '11px' });
    // (Under the buttons, however many rows of them this screen needs.)
    const under = () => (info.style.top = `${bar.offsetHeight + 4}px`);
    new ResizeObserver(under).observe(bar);
    under();
  }
  document.body.appendChild(info);
  // Held on the throttle and going nowhere: say how to back up, which on a phone is not to be guessed.
  const stuck = document.createElement('div');
  stuck.textContent = wantsTouch() ? 'Stuck? Hold BRAKE to back up.' : 'Stuck? Hold the down arrow to back up.';
  stuck.style.cssText = 'position:fixed;left:50%;top:38%;transform:translateX(-50%);padding:6px 12px;border-radius:8px;background:rgba(20,22,30,.78);color:#fff;font:600 14px ui-sans-serif,system-ui,sans-serif;pointer-events:none;z-index:4;display:none';
  document.body.appendChild(stuck);
  // The trouble made (town/trouble.ts), in the corner: a row of marks that fill, with no number and no word. It is
  // not there at all while the town is calm.
  const marks = document.createElement('div');
  marks.id = 'trouble';
  marks.style.cssText = 'position:fixed;right:10px;top:10px;display:flex;gap:5px;pointer-events:none;z-index:3;opacity:0;transition:opacity .6s';
  const fills = Array.from({ length: Trouble.MARKS }, () => {
    const mark = document.createElement('div');
    mark.style.cssText = 'position:relative;width:13px;height:20px;border-radius:6px;background:rgba(20,22,30,.6);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.8);overflow:hidden';
    const fill = mark.appendChild(document.createElement('div'));
    fill.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:0;background:#e2562f';
    marks.appendChild(mark);
    return fill;
  });
  document.body.appendChild(marks);
  {
    // (Under whatever already has that corner: the buttons where they run right across, and on a phone the words under them.)
    const seat = () => {
      const row = bar.getBoundingClientRect();
      marks.style.top = `${Math.max(10, row.right > innerWidth - 120 ? row.bottom + 2 : 0, wantsTouch() ? info.getBoundingClientRect().bottom + 4 : 0)}px`;
    };
    const watch = new ResizeObserver(seat);
    watch.observe(bar);
    watch.observe(info);
    seat();
  }
  /** How much is shown, in eighths of a mark: the page is touched only when that changes. */
  let shown = 0;
  const showTrouble = () => {
    const now = Math.round(trouble.marks * 8);
    if (now === shown) return;
    shown = now;
    marks.style.opacity = now ? '1' : '0';
    fills.forEach((fill, i) => (fill.style.height = `${Math.min(1, Math.max(0, now / 8 - i)) * 100}%`));
  };

  // ---- Each frame.
  const size = new THREE.Vector2();
  const spot = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  let behind = plan.start.heading;
  let manual = false;
  let view: number[] | null = null;
  chase.position.set(plan.start.x + Math.sin(plan.start.heading) * 7, 2.4 + land.height(plan.start.x, plan.start.z), plan.start.z + Math.cos(plan.start.heading) * 7);
  const frame = (dt: number, draws = true) => {
    renderer.info.reset();
    const w = innerWidth;
    const h = innerHeight;
    renderer.getSize(size);
    if (size.x !== w || size.y !== h) {
      renderer.setSize(w, h, false);
      chase.aspect = w / h;
      chase.updateProjectionMatrix();
    }
    const asked = input.read();
    if (asked.reset) {
      drive.place(plan.start.x, plan.start.z, plan.start.heading);
      behind = plan.start.heading;
    }
    let left = dt;
    while (left > 1e-5) {
      const step = Math.min(left, 1 / 120);
      drive.step(asked, step);
      left -= step;
    }
    poseCar(car.group, drive);
    // What the wheels are in: standing water, ripe rice, snow, or the road.
    const deep = fields ? splash.update(drive, dt, Fields.wet() > 0.5 ? (x, z) => fields.at(x, z) : () => null) : 0;
    const field = fields?.at(drive.x, drive.z) ?? null;
    if (deep) drive.drag = 0.36 * (deep / 4);
    else drive.drag = field ? 0.3 * seasonNow.z : 0;
    drive.hold = 1 - 0.22 * seasonNow.w;
    breaking.update(dt);
    pieces.update(dt);
    trouble.cool(dt);
    showTrouble();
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
    stuck.style.display = drive.pinned > 1.4 ? 'block' : 'none';
    // (The land's height under the car: the drive reads it under each wheel.)
    const high = drive.y;
    car.setWheels(drive.steer, drive.speed * dt * car.rollPerMetre);
    car.setLean(drive.lean.side, drive.lean.fore);
    swayTrees(dt);
    if (hour !== Number(evening)) {
      hour = THREE.MathUtils.clamp(hour + (evening ? dt : -dt) / 3.5, 0, 1);
      hours.set(hour * hour * (3 - 2 * hour));
    }
    if (dt > 0 && turnTo(season, dt / 4)) hours.set(hour * hour * (3 - 2 * hour));

    const lag = 1 - Math.exp(-dt * 3.2);
    // (It swings round to where the car is going more than to where its nose points, so a slide is seen from the side.)
    let turn = drive.heading + drive.slip * 0.8 - behind;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    behind += turn * lag;
    // (On an upright phone the view is narrow: the camera stands further back and a little higher.)
    const tall = Math.min(1.9, Math.max(1, 1 / chase.aspect)) ** 0.85;
    const back = 6.4 * tall;
    if (view) {
      chase.position.set(view[0], view[1], view[2]);
      chase.lookAt(view[3], view[4], view[5]);
    } else if (above) {
      // High over the car, looking down the street: the town as a map that is also a picture.
      spot.set(drive.x + Math.sin(behind) * 46, high + 58, drive.z + Math.cos(behind) * 46);
      chase.position.lerp(spot, 1 - Math.exp(-dt * 5));
      ahead.set(drive.x - Math.sin(behind) * 14, high, drive.z - Math.cos(behind) * 14);
      chase.lookAt(ahead);
    } else {
      spot.set(drive.x + Math.sin(behind) * back, 2.35 * (1 + 0.3 * (tall - 1)), drive.z + Math.cos(behind) * back);
      // (Over the land: as high above its own ground as it would be on the flat, and never under a rise behind the car.)
      spot.y += Math.max(high, land.height(spot.x, spot.z) - 1.2);
      chase.position.lerp(spot, 1 - Math.exp(-dt * 9));
      ahead.set(drive.x - Math.sin(drive.heading + drive.slip) * 3.2, 1.05, drive.z - Math.cos(drive.heading + drive.slip) * 3.2);
      ahead.y += land.height(ahead.x, ahead.z);
      chase.lookAt(ahead);
    }
    // (From above the haze is pushed back, or it would hide the far half of the town.)
    (world.fog as THREE.Fog).near = above || view ? 200 : 70;
    const wide = above ? 46 : 52 + 8 * Math.min(1, Math.abs(drive.speed) / 20);
    if (Math.abs(chase.fov - wide) > 0.05) {
      chase.fov += (wide - chase.fov) * Math.min(1, dt * 3);
      chase.updateProjectionMatrix();
    }
    chase.updateMatrixWorld();
    sky.update(dt, chase);
    for (const f of falling) f.update(dt, chase);
    daylight.follow(drive.x, drive.z, high);
    if (names) {
      for (const { el, at } of labels) {
        spot.copy(at).project(chase);
        const seen = at.distanceTo(chase.position) < (above ? 150 : 70) && spot.z < 1 && Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 1.05;
        el.style.display = seen ? 'block' : 'none';
        if (seen) {
          el.style.left = `${(spot.x * 0.5 + 0.5) * w}px`;
          el.style.top = `${(-spot.y * 0.5 + 0.5) * h}px`;
        }
      }
    }
    if (draws) grade.draw(renderer, world, chase, airUniforms.uSunWay.value);
  };
  let last = -1;
  const tick = (now: number) => {
    if (last < 0) last = now;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!manual) frame(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const lab = {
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
    scene: world,
    drive,
    /** What can break and what has (town/breaking.ts), the pieces lying about, and the trouble made (town/trouble.ts). */
    breaking,
    pieces,
    trouble,
    /** Where each thing stands in the yard of things to break, if the address asked for that (`&proving`). */
    proving: proving?.spots ?? null,
    /** Put the car somewhere, facing a way (degrees, 0 is north, growing to the left). */
    place: (x: number, z: number, degrees = 0) => {
      drive.place(x, z, THREE.MathUtils.degToRad(degrees));
      behind = drive.heading;
      chase.position.set(x + Math.sin(behind) * 6.4, 2.35 + land.height(x, z), z + Math.cos(behind) * 6.4);
    },
    /** Look from [x, y, z] at [x, y, z] (six numbers), or null to follow the car again. */
    view: (to: number[] | null) => (view = to),
    above: (on: boolean) => (above = on),
    /** The first road's line, for run files that place the car along it. */
    road: plan.roads[0].points,
    names: (on: boolean) => ((names = on), (labelLayer.style.display = on ? 'block' : 'none')),
    grade: (on: boolean) => (grade.on = on),
    glow: (on: boolean) => (grade.glowing = on),
    /** 0 the day .. 1 the evening, at once. */
    hour: (t: number) => {
      evening = t >= 0.5;
      hour = t;
      hours.set(t);
    },
    /** A season by its name, at once. */
    season: (name: Season) => {
      season = name;
      turnTo(name, 1);
      hours.set(hour);
      for (const each of repaint) each();
    },
    state: () => ({
      car: { which: car.which, x: +drive.x.toFixed(2), z: +drive.z.toFixed(2), speed: +drive.speed.toFixed(2) },
      buildings: Object.fromEntries(counts),
      bays: kit.bays.map((b) => `${b.kind} ${b.width.toFixed(2)}`),
      meshes: town.children.length,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      broken: breaking.broken(),
      torn: breaking.torn(),
      pieces: pieces.live(),
      trouble: { heat: +trouble.heat.toFixed(2), marks: +trouble.marks.toFixed(2), total: trouble.total, latest: trouble.latest.map((spot) => ({ what: spot.what, x: +spot.x.toFixed(1), z: +spot.z.toFixed(1), worth: spot.worth, ago: +spot.ago.toFixed(1) })) },
    }),
  };
  (window as unknown as Record<string, unknown>).__LAB__ = lab;
  (window as unknown as Record<string, unknown>).__TOWN__ = lab;
}
