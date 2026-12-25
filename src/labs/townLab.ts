import * as THREE from 'three';
import { chosenHandling, setHandling } from '../car/handling';
import { Input, wantsTouch } from '../input';
import { developPicture } from '../look/daylight';
import { RICH_KINDS, type RichKind, type RichLook } from '../look/rich';
import { isSeason, SEASONS, type Season } from '../look/season';
import { Trouble } from '../town/trouble';
import { Chase } from '../world/chase';
import { buildWorld } from '../world/world';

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

  // The world itself is made elsewhere (src/world/world.ts), so that the garage's road is the same world. This page
  // is a camera on it, a few buttons, and what a run file needs.
  // (It starts in the evening for now, as the owner asked; `&hour=day` starts by day.)
  const wanted = asks.get('season');
  const world = await buildWorld({
    base: import.meta.env.BASE_URL,
    place,
    proving: asks.has('proving'),
    seed: Number(asks.get('seed')) || undefined,
    pass: asks.get('pass'),
    light,
    car: asks.get('car'),
    easy: chosenHandling(asks),
    evening: asks.get('hour') !== 'day',
    // (`&hour=night` starts at night. `&rich=0` leaves the rich look out, `&rich=night,car` keeps only those kinds of it; `&wet=1` is the ground after rain.)
    night: asks.get('hour') === 'night',
    rich: asks.has('rich') ? (asks.get('rich')!.split(',').filter((kind) => (RICH_KINDS as readonly string[]).includes(kind)) as RichKind[]) : null,
    wet: Number(asks.get('wet')) || 0,
    season: isSeason(wanted) ? wanted : 'summer',
    // (`&people=0` leaves the townspeople out, `&people=40` says how many; `&standins` draws them in code.)
    people: asks.has('people') ? Number(asks.get('people')) : null,
    standIns: asks.has('standins'),
  });
  const { plan, land, drive, grade, pass, kit, town, breaking, pieces, trouble } = world;
  const chase = new Chase(world);
  const look = world.part<RichLook>('look')!;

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
  button('town', () => place !== 'town' && change('town'), () => place === 'town');
  button('real pass', () => place !== 'pass' && change('pass'), () => place === 'pass');
  button('house test', () => change('house'));
  button('dusk', () => (world.evening = !world.evening), () => world.evening);
  button('night', () => (look.night = !look.night), () => look.night);
  button('rich look', () => (look.on = !look.on), () => look.on);
  button('season', () => world.setSeason(SEASONS[(SEASONS.indexOf(world.season) + 1) % 4]), undefined, () => world.season);
  button('from above', () => (chase.above = !chase.above), () => chase.above);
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
  let manual = false;
  const frame = (dt: number, draws = true) => {
    renderer.info.reset();
    const w = innerWidth;
    const h = innerHeight;
    renderer.getSize(size);
    if (size.x !== w || size.y !== h) {
      renderer.setSize(w, h, false);
      chase.shape(w, h);
    }
    const asked = input.read();
    if (asked.reset) {
      world.restart();
      chase.behind = plan.start.heading;
    }
    world.step(dt, asked);
    showTrouble();
    stuck.style.display = drive.pinned > 1.4 ? 'block' : 'none';
    chase.update(dt);
    world.see(dt, chase.camera);
    if (names) {
      for (const { el, at } of labels) {
        spot.copy(at).project(chase.camera);
        const seen = at.distanceTo(chase.camera.position) < (chase.above ? 150 : 70) && spot.z < 1 && Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 1.05;
        el.style.display = seen ? 'block' : 'none';
        if (seen) {
          el.style.left = `${(spot.x * 0.5 + 0.5) * w}px`;
          el.style.top = `${(-spot.y * 0.5 + 0.5) * h}px`;
        }
      }
    }
    if (draws) world.draw(renderer, chase.camera);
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
    /** The world itself (src/world/world.ts), and the camera that follows the car in it. */
    world,
    chase,
    scene: world.scene,
    drive,
    /** What can break and what has (town/breaking.ts), the pieces lying about, and the trouble made (town/trouble.ts). */
    breaking,
    pieces,
    trouble,
    /** The town's people, the cards they are drawn on, and what they stand on: for whoever builds on them, and for run files. */
    people: world.people,
    walks: world.walks,
    /** Where each thing stands in the yard of things to break, if the address asked for that (`&proving`). */
    proving: world.proving?.yard ?? null,
    /** Put the car somewhere, facing a way (degrees, 0 is north, growing to the left). */
    place: (x: number, z: number, degrees = 0) => {
      drive.place(x, z, THREE.MathUtils.degToRad(degrees));
      chase.snap(x, z, drive.heading);
    },
    /** Look from [x, y, z] at [x, y, z] (six numbers), or null to follow the car again. */
    view: (to: number[] | null) => (chase.view = to),
    above: (on: boolean) => (chase.above = on),
    /** The first road's line, for run files that place the car along it. */
    road: plan.roads[0].points,
    names: (on: boolean) => ((names = on), (labelLayer.style.display = on ? 'block' : 'none')),
    grade: (on: boolean) => (grade.on = on),
    glow: (on: boolean) => (grade.glowing = on),
    /** 0 the day .. 1 the evening .. 2 the night, at once. */
    hour: (t: number) => look.setHour(t),
    /** The rich look (look/rich.ts): its one switch, each of its kinds, the night and the wet. */
    look,
    /** A season by its name, at once. */
    season: (name: Season) => {
      world.setSeason(name, true);
      for (const each of repaint) each();
    },
    state: () => ({
      ...world.state(),
      buildings: Object.fromEntries(counts),
      bays: kit.bays.map((b) => `${b.kind} ${b.width.toFixed(2)}`),
      meshes: town.children.length,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
  };
  (window as unknown as Record<string, unknown>).__LAB__ = lab;
  (window as unknown as Record<string, unknown>).__TOWN__ = lab;
}
