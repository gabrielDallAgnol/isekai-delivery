import * as THREE from 'three';
import { loadCar } from '../car/car';
import { chosenHandling, setHandling } from '../car/handling';
import { LabDrive, STOCK } from '../car/labDrive';
import { dress } from '../car/looks';
import { loadArt } from '../garage/art';
import { decorNamed, DECOR, fittedFrom, HEIGHTS, JOBS, KEEPSAKE_WHOLE, METALS, PAINT_PRICE, PAINTS, partNamed, PARTS, SLOTS, WHEELS, yen, type DecorName, type HeightName, type JobName, type PartName, type SlotName, type WheelName } from '../garage/goods';
import { Home, type View } from '../garage/home';
import { DOOR, PICTURE, SPOT_NAMES, SPOTS, type SpotName } from '../garage/place';
import { Load } from '../garage/load';
import { Road } from '../garage/road';
import { garageView } from '../garage/room';
import { fresh, readSave, writeSave, type Save } from '../garage/save';
import { Turbo } from '../garage/turbo';
import { Ui, type Panel, type Showing } from '../garage/ui';
import { Input, wantsTouch, type DriveInput } from '../input';
import { developPicture } from '../look/daylight';
import { Grade, STORYBOOK_DAY } from '../look/grade';

/**
 * The garage: `?garage`. Home in present-day Japan, and the loop that starts and ends there: take a job on the
 * computer, drive out through the roller door and find yourself under the red gate on the pass, bring the load to the
 * town's gate, come back up through the red gate, be paid, and spend it on the car and the room (docs/garage.md).
 *
 * This file only joins the pieces: the room (garage/home.ts), the road (garage/road.ts), what a delivery is worth
 * (garage/delivery.ts), the page (garage/ui.ts), the tables (garage/goods.ts) and what is remembered (garage/save.ts).
 */
export async function startGarageLab(asks: URLSearchParams): Promise<void> {
  document.title = 'Isekai Delivery: the garage';
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#000;touch-action:none;user-select:none;-webkit-user-select:none';
  const light = asks.get('quality') === 'low' || (asks.get('quality') !== 'high' && wantsTouch());
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  developPicture(renderer);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1.5 : 2));
  const page = renderer.domElement;
  page.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none';
  document.body.appendChild(page);
  const input = new Input(page);
  const grade = new Grade();

  const [art, car] = await Promise.all([loadArt(), loadCar(import.meta.env.BASE_URL, asks.get('car'))]);
  const looks = dress(car);
  const load = new Load(looks);
  const room = art.room ?? garageView(renderer, false);
  const home = new Home(art, room, car, looks, light ? 1024 : 2048);
  let road: Road | null = null;

  let save: Save = asks.has('fresh') ? fresh() : readSave();
  let mode: 'home' | 'leaving' | 'road' = 'home';
  let busy = false;
  const s: Showing = { panel: null, part: null, tab: 'paint', paint: save.paint, wheel: save.wheel, metal: save.metal, spot: 'poster', fit: null, note: null, easy: chosenHandling(asks) };

  // ---- What the car wears: what is saved, or what is being tried on.
  const wear = () => {
    looks.paint(s.paint === 'persimmon' ? null : PAINTS.find((p) => p.name === s.paint)!.hex);
    const metal = new THREE.Color(METALS.find((m) => m.name === s.metal)!.hex);
    if (s.metal === 'white') metal.multiplyScalar(1.35);
    looks.wheels(s.wheel === 'own' ? null : art.wheels.get(s.wheel)!, metal);
    looks.height(HEIGHTS.find((h) => h.name === save.height)!.by);
  };
  const takeOff = () => Object.assign(s, { paint: save.paint, wheel: save.wheel, metal: save.metal });

  const hint = (): string => {
    if (mode === 'leaving') return home.ready || home.driving ? (wantsTouch() ? 'Door is up. Hold GAS, and out.' : 'Door is up. Hold the up arrow, and out.') : 'Turning her round';
    if (save.job || s.panel) return '';
    return Object.keys(save.done).length ? '' : 'There is work on the computer. Tap Jobs.';
  };
  const VIEWS: Record<Exclude<Panel, null>, View> = { jobs: 'desk', parts: 'rack', car: 'car', room: 'all', fit: 'work', note: 'car' };
  let seen = '';
  const paint = (at_once = false) => {
    document.body.classList.toggle('at-home', mode === 'home' || (mode === 'leaving' && !home.driving) || (mode === 'road' && !!s.note));
    ui.show(mode, save, s, hint());
    if (mode !== 'road') load.show(!!save.job);
    const free = ui.free(!!s.panel);
    road?.cover(innerWidth - free.right, innerHeight - free.bottom);
    const taken = [...Object.values(save.fitted), ...(s.fit?.part ? [s.fit.part] : [])].filter((p) => !(s.fit && p !== s.fit.part && partNamed(p)?.slot === s.fit.slot));
    home.furnish(taken as PartName[], save.hung);
    home.say(save.job ? ['LOADED', JOBS.find((j) => j.name === save.job)!.tag] : ['JOBS', '3 NEW']);
    const view: View = mode === 'leaving' ? 'leave' : !s.panel ? 'all' : s.panel === 'room' ? { spot: s.spot } : VIEWS[s.panel];
    const other = JSON.stringify(view) !== seen;
    seen = JSON.stringify(view);
    home.look(view, free, at_once);
    if (mode === 'home' && other && !s.fit && !home.arriving) home.aim = home.rests;
  };
  const keep = () => {
    writeSave(save);
    paint();
  };

  // ---- Changing places in the dark.
  let fade: { t: number; way: 1 | -1; then: () => void } | null = null;
  const FADE = 0.22;
  const through = (then: () => void) => (fade ??= { t: 0, way: 1, then });

  const openRoad = async (): Promise<Road | null> => {
    if (road) return road;
    busy = true;
    ui.say('Warming her up', false, 600);
    // (Let the words be drawn before the seconds of building.)
    await new Promise((done) => setTimeout(done, 60));
    try {
      road = await Road.build(car, looks, load, grade, light);
      road.setWithin(room);
      road.resize();
      ui.say('', false, 0.01);
    } catch (error) {
      console.error(error);
      ui.say('The road would not open', false, 4);
    }
    busy = false;
    return road;
  };
  const job = () => JOBS.find((j) => j.name === save.job) ?? null;

  const leave = async () => {
    if (busy || mode !== 'home') return;
    s.panel = null;
    takeOff();
    wear();
    const out = await openRoad();
    if (!out) return paint();
    mode = 'leaving';
    const scale = light ? 0.5 : 0.75;
    home.setOutside(out.throughTheDoor(renderer, job(), Math.round(PICTURE.width * scale), Math.round((PICTURE.width * scale * room.height) / room.width)));
    size.set(0, 0);
    grade.set(STORYBOOK_DAY, STORYBOOK_DAY, 0);
    load.show(!!save.job);
    home.aim = 0;
    home.opens = true;
    home.drive.tune = { ...fittedFrom(save.fitted).tune };
    input.rest();
    paint();
  };
  const goHome = () =>
    through(() => {
      road!.leave();
      grade.set(STORYBOOK_DAY, STORYBOOK_DAY, 0);
      mode = 'home';
      s.panel = s.note = null;
      home.arrive();
      paint(true);
      home.look('leave', ui.free(false), true);
    });
  /** It has come home and stands still: what it earned is counted out. */
  const payday = () => {
    const { owed } = save;
    if (!owed) return paint();
    save.money += owed.pay;
    save.owed = null;
    const gift = owed.keepsake && !save.decor.includes(owed.keepsake) ? owed.keepsake : null;
    if (gift) save.decor.push(gift);
    if (gift) s.spot = SPOT_NAMES.find((n) => SPOTS[n].kind === decorNamed(gift)!.kind && !save.hung[n]) ?? s.spot;
    s.panel = 'note';
    s.note = { title: `${yen(owed.pay)} in the tin`, rows: [], words: `${owed.words}${gift ? ` And something for the wall: <b>${decorNamed(gift)!.title.toLowerCase()}</b>.` : ''}`, buttons: gift ? [['hang', 'Find it a place'], ['close', 'Later']] : [['rack', 'Look at the rack'], ['close', 'Close']] };
    keep();
  };

  // ---- Bolting a part on.
  let holding = false;
  let bites = true;
  const startFit = (slot: SlotName, part: PartName | null) => {
    s.fit = { slot, part, tight: 0, turn: 0 };
    s.panel = 'fit';
    bites = true;
    holding = false;
    const where = SLOTS[slot].where;
    home.jack = where === 'nose' ? 0 : 0.09;
    home.aim = where === 'wheel' ? Math.PI - 1.15 : where === 'tail' ? 0.55 : Math.PI - 0.5;
    paint();
  };
  const stepFit = (dt: number) => {
    const { fit } = s;
    if (!fit) return;
    const { where, bolts } = SLOTS[fit.slot];
    if (where === 'wheel') looks.hub(true, true, home.work);
    else car.group.localToWorld(home.work.set(where === 'nose' ? 0.2 : -0.2, where === 'nose' ? 0.72 : 0.42, where === 'nose' ? -1.7 : 1.9));
    if (!holding) bites = true;
    else if (bites) {
      // (Quick at first, then harder as it bites.)
      fit.turn += (dt / 0.6) * (1 - 0.55 * fit.turn);
      if (fit.turn >= 1) {
        fit.turn = 0;
        fit.tight++;
        bites = false;
        navigator.vibrate?.(18);
      }
      ui.turn(fit);
    }
    if (fit.tight < bolts) return;
    const part = partNamed(fit.part);
    if (part) save.fitted[fit.slot] = part.name;
    else delete save.fitted[fit.slot];
    s.fit = null;
    s.panel = 'parts';
    s.part = null;
    home.drop();
    navigator.vibrate?.([30, 40, 60]);
    ui.say(part ? `${part.title}: on` : `${SLOTS[fit.slot].stock}: back on`, true, 2.4);
    keep();
  };

  // ---- What each press does.
  const spend = (price: number): boolean => {
    if (price > save.money) return false;
    save.money -= price;
    return true;
  };
  const act = async (what: string, with_ = ''): Promise<void> => {
    if (busy) return;
    if (what === 'open') {
      s.panel = with_ as Panel;
      s.part = null;
      takeOff();
      wear();
    } else if (what === 'close') {
      s.panel = s.note = null;
      if (s.fit) {
        s.fit = null;
        home.drop();
      }
      takeOff();
      wear();
    } else if (what === 'job') {
      save.job = save.job === with_ ? null : (with_ as JobName);
      if (save.job) {
        s.panel = null;
        ui.say(`${job()!.load}: loaded`, true, 2.2);
      }
    } else if (what === 'part') s.part = (partNamed(with_)?.name ?? null) as PartName | null;
    else if (what === 'handling') {
      // (The same choice as the town's own button, and remembered with it.)
      setHandling(home.drive, with_ !== 'drift');
      s.easy = home.drive.easy;
    } else if (what === 'buy') {
      const part = partNamed(with_)!;
      if (save.parts.includes(part.name) || !spend(part.price)) return;
      save.parts.push(part.name);
      writeSave(save);
      return startFit(part.slot, part.name);
    } else if (what === 'fit') {
      if (with_.startsWith('-')) return startFit(with_.slice(1) as SlotName, null);
      const part = partNamed(with_)!;
      if (!save.parts.includes(part.name)) return;
      return startFit(part.slot, part.name);
    } else if (what === 'tab') {
      s.tab = with_ as Showing['tab'];
      takeOff();
      wear();
    } else if (what === 'paint') {
      s.paint = with_;
      if (save.paints.includes(with_)) save.paint = with_;
      wear();
    } else if (what === 'spray') {
      if (save.paints.includes(s.paint) || !spend(PAINT_PRICE)) return;
      save.paints.push(s.paint);
      save.paint = s.paint;
    } else if (what === 'wheel') {
      s.wheel = with_ as WheelName;
      if (save.wheels.includes(s.wheel)) save.wheel = s.wheel;
      wear();
    } else if (what === 'wheels') {
      if (save.wheels.includes(s.wheel) || !spend(WHEELS.find((w) => w.name === s.wheel)!.price)) return;
      save.wheels.push(s.wheel);
      save.wheel = s.wheel;
      save.metal = s.metal;
    } else if (what === 'metal') {
      s.metal = with_;
      if (save.wheels.includes(s.wheel)) save.metal = with_;
      wear();
    } else if (what === 'height') {
      save.height = with_ as HeightName;
      wear();
    } else if (what === 'spot') s.spot = with_ as SpotName;
    else if (what === 'decor') {
      const decor = decorNamed(with_)!;
      if (decor.kind !== SPOTS[s.spot].kind) return;
      if (save.hung[s.spot] === decor.name) delete save.hung[s.spot];
      else {
        if (!save.decor.includes(decor.name)) {
          if (decor.from || !spend(decor.price!)) return;
          save.decor.push(decor.name);
        }
        for (const n of SPOT_NAMES) if (save.hung[n] === decor.name) delete save.hung[n];
        save.hung[s.spot] = decor.name;
      }
    } else if (what === 'hang') (s.panel = 'room'), (s.note = null);
    else if (what === 'rack') (s.panel = 'parts'), (s.part = null), (s.note = null);
    else if (what === 'out') return leave();
    else if (what === 'stay') {
      mode = 'home';
      home.putBack();
    } else if (what === 'home') return void goHome();
    else if (what === 'drive') (s.panel = null), (s.note = null);
    else if (what === 'unstick') road?.backOnRoad();
    keep();
  };
  const ui = new Ui(art, (what, with_) => void act(what, with_), (down) => (holding = down));

  // ---- Thumbs on the picture: turn the car, slide the page along the wall, tap a thing to go to it.
  let thumb: { id: number; x: number; y: number; from: number; far: number; car: boolean } | null = null;
  page.addEventListener('pointerdown', (e) => {
    if (mode !== 'home' || home.arriving || thumb) return;
    const on = home.hit(e.clientX, e.clientY);
    thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, from: e.clientX, far: 0, car: on === 'car' || s.panel === 'car' };
    page.setPointerCapture(e.pointerId);
  });
  page.addEventListener('pointermove', (e) => {
    if (thumb?.id !== e.pointerId) return;
    const dx = e.clientX - thumb.x;
    thumb.x = e.clientX;
    thumb.far = Math.max(thumb.far, Math.abs(e.clientX - thumb.from), Math.abs(e.clientY - thumb.y));
    if (thumb.far < 6 || s.fit) return;
    if (thumb.car) home.aim = home.yaw = home.yaw + dx * 0.011;
    else if (!s.panel) home.slide(dx);
  });
  const lift = (e: PointerEvent) => {
    if (thumb?.id !== e.pointerId) return;
    const tapped = thumb.far < 8 && e.type === 'pointerup';
    thumb = null;
    if (!tapped || s.fit || s.panel === 'note') return;
    const on = home.hit(e.clientX, e.clientY);
    if (!on) return;
    if (on === 'desk' || on === 'rack' || on === 'car') void act('open', on === 'desk' ? 'jobs' : on === 'rack' ? 'parts' : 'car');
    else {
      s.spot = on;
      void act('open', 'room');
    }
  };
  page.addEventListener('pointerup', lift);
  page.addEventListener('pointercancel', lift);

  // ---- Each frame.
  const size = new THREE.Vector2();
  let manual = false;
  /** For checking: something other than a hand that says what is asked of the car. */
  let pilot: (() => DriveInput) | null = null;
  const frame = (dt: number, draws = true) => {
    if (size.x !== innerWidth || size.y !== innerHeight) {
      size.set(innerWidth, innerHeight);
      renderer.setSize(innerWidth, innerHeight, false);
      home.resize();
      road?.resize();
      paint(true);
    }
    ui.step(dt);
    if (mode === 'road' && road) {
      const asked = pilot?.() ?? input.read();
      const told = road.step(dt, s.note ? { steer: 0, throttle: 0, brake: 0, handbrake: 1, reset: false } : asked);
      const { delivery } = road;
      for (const news of told.news) {
        if (!delivery.job) continue;
        if (news.kind === 'slide') ui.say(`Clean slide  +${yen(news.by)}`, true);
        else if (news.kind === 'spoilt') ui.say('Untidy: that one does not count');
        else if (news.kind === 'knock' && news.by > 0.03) ui.say('The load took a knock');
        else if (news.kind === 'rough') ui.say('Rough ground: mind the load');
        else if (news.kind === 'splash') ui.say(news.by > 0.02 ? 'Too fast into the water' : 'Through the ford, gently', news.by <= 0.02);
      }
      if (told.delivered) {
        const { load, slides, sum } = delivery.pay();
        const j = delivery.job!;
        const words = delivery.whole > 0.95 ? 'Not a scratch on it.' : delivery.whole > KEEPSAKE_WHOLE ? 'Most of it is as it should be.' : delivery.whole > 0.25 ? 'There were more when you left.' : 'They thanked you for the crate.';
        save.owed = { pay: sum, words: `From ${j.to}.`, keepsake: delivery.whole >= KEEPSAKE_WHOLE && !save.done[j.name] ? j.keepsake : null };
        save.done[j.name] = (save.done[j.name] ?? 0) + (delivery.whole >= KEEPSAKE_WHOLE ? 1 : 0);
        if (!save.done[j.name]) delete save.done[j.name];
        save.job = null;
        s.panel = 'note';
        s.note = { title: 'Received', words, rows: [[`${j.load}, ${Math.round(delivery.whole * 100)}% whole`, yen(load)], [`${delivery.slides} clean slide${delivery.slides === 1 ? '' : 's'}`, yen(slides)], ['Paid when you are home', yen(sum)]], buttons: [['drive', 'Drive back up to the gate'], ['home', 'Go straight home']] };
        keep();
      }
      if (told.home) goHome();
      ui.roadSlip(delivery, road.length - road.along, road.handed);
      if (draws) grade.draw(renderer, road.world, road.chase);
    } else {
      const was = { ready: home.ready, arriving: home.arriving };
      const asked = mode === 'leaving' && home.driving ? (pilot?.() ?? input.read()) : null;
      stepFit(dt);
      home.step(dt, asked, 1);
      if (mode === 'leaving' && !home.driving && home.ready) {
        input.rest();
        home.take();
        paint();
      } else if (home.ready !== was.ready && mode === 'leaving') paint();
      if (was.arriving && !home.arriving) payday();
      if (home.gone && !fade && road) {
        const { x, speed, steer } = home.drive;
        through(() => {
          mode = 'road';
          home.driving = false;
          home.opens = false;
          road!.drive.easy = s.easy;
          road!.enter(job(), fittedFrom(save.fitted), x - (DOOR.left + DOOR.right) / 2, speed, steer);
          paint();
          const j = job();
          if (j) ui.say(`${j.load}. Down to the town gate.`, false, 3);
        });
      }
      if (draws) grade.draw(renderer, home.painted.scene, home.painted.camera);
    }
    if (fade) {
      fade.t += (dt / FADE) * fade.way;
      if (fade.way === 1 && fade.t >= 1) {
        fade.then();
        fade.way = -1;
        fade.t = 1;
      } else if (fade.way === -1 && fade.t <= 0) fade = null;
      ui.veil(fade ? Math.min(1, Math.max(0, fade.t)) : 0);
    }
  };

  wear();
  home.painted.scene.add(car.group);
  grade.set(STORYBOOK_DAY, STORYBOOK_DAY, 0);
  frame(0);
  // (Money earned and not brought home before the page was shut is waiting on the bench.)
  if (save.owed) payday();
  let last = -1;
  const tick = (now: number) => {
    if (last < 0) last = now;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!manual && !busy) frame(dt);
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
    home,
    get road() {
      return road;
    },
    get drive() {
      return mode === 'road' ? road!.drive : home.drive;
    },
    act,
    pilot: (by: typeof pilot) => (pilot = by),
    hold: (down: boolean) => (holding = down),
    /** The guide (true) or the stand-in (false), as a picture. */
    room: (plain: boolean) => garageView(renderer, plain).toDataURL('image/jpeg', 0.95),
    /** Give or take money, for looking at the shop. */
    money: (n: number) => ((save.money = n), keep()),
    /** For measuring what a part does: the drive, and the parts' numbers, on their own. */
    bench: { LabDrive, STOCK, fittedFrom, Turbo, PARTS },
    state: () => ({ mode, panel: s.panel, save: structuredClone(save), up: +home.up.toFixed(2), art: art.says, car: car.which, along: road && Math.round(road.along), off: road && +road.off.toFixed(1), whole: road && +road.delivery.whole.toFixed(3), slides: road?.delivery.slides, speed: +(mode === 'road' ? road!.drive : home.drive).speed.toFixed(1) }),
    goods: { DECOR: DECOR.map((d): DecorName => d.name) },
  };
}
