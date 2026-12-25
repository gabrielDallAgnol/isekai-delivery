import * as THREE from 'three';
import { loadCar } from '../car/car';
import { chosenHandling, setHandling } from '../car/handling';
import { LabDrive, STOCK } from '../car/labDrive';
import { dress } from '../car/looks';
import { loadArt } from '../garage/art';
import { BARE as carBare, LOOK_NAMES, LOOKS, STANCE, STANDS, type LookName, type StanceName, type Wears } from '../car/wardrobe';
import { decorNamed, DECOR, fittedFrom, JOBS, KEEPSAKE_WHOLE, kindNamed, KINDS, yen, type DecorName, type Fitted, type JobName, type KindName } from '../garage/goods';
import { Home, type View } from '../garage/home';
import { DOOR, PICTURE, SPOT_NAMES, SPOTS, type SpotName } from '../garage/place';
import { Load } from '../garage/load';
import { Road } from '../garage/road';
import { garageView } from '../garage/room';
import { fresh, owns, readSave, writeSave, type CarSave, type Save } from '../garage/save';
import { basket, kitOf, POSES, TABS, turnedFor, type Shelf, type TabName } from '../garage/shop';
import { Studio } from '../garage/studio';
import { bars, DIALS, dialNamed, OWN_SETUPS, PRESETS, setUp, tidy } from '../garage/tuning';
import { Turbo } from '../garage/turbo';
import { Ui, type Panel, type Showing } from '../garage/ui';
import { Input, wantsTouch, type DriveInput } from '../input';
import { developPicture } from '../look/daylight';
import { Grade, STORYBOOK_DAY, type Look } from '../look/grade';

/** How the picture is finished indoors: quieter than out of doors, so a paint on the car is the paint in the pot. */
const INDOORS: Look = { ...STORYBOOK_DAY, colour: 0.98, contrast: 0.16 };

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
  let save: Save = asks.has('fresh') ? fresh() : readSave();
  const looks = dress(car, save.car);
  const load = new Load(looks);
  const room = art.room ?? garageView(renderer, false, !light);
  const home = new Home(art, room, car, looks, light ? 1024 : 2048);
  const studio = new Studio(renderer);
  let road: Road | null = null;

  let mode: 'home' | 'leaving' | 'road' = 'home';
  let busy = false;
  /** What is remembered of the car on the turntable. */
  const mine = (): CarSave => save.cars[save.car]!;
  const s: Showing = { panel: null, kind: null, stage: 1, tab: 'body', shelf: 'kit', wears: { ...mine().wears }, spot: 'poster', tries: null, fit: null, note: null, easy: chosenHandling(asks) };
  /** A build made to be tried out can fill the tin for nothing. */
  const trial = asks.has('purse') || !!import.meta.env.VITE_LAB;

  // ---- What the car wears: what is saved, or what is being tried on.
  const rimOf = (wears: Wears) => (wears.wheel === 'own' ? null : (art.wheels.get(wears.wheel) ?? null));
  const wear = () => {
    looks.wear(s.wears, mine().stance, rimOf(s.wears));
    load.on(s.wears.roof);
  };
  /** Whatever is worn and paid for (or free) is kept; the rest is only being tried on. */
  const settleLooks = () => {
    for (const look of LOOK_NAMES) if (owns(save, look, s.wears[look])) mine().wears[look] = s.wears[look];
    wear();
  };
  const takeOff = () => {
    s.wears = { ...mine().wears };
    s.tries = null;
    wear();
  };
  /** The car as it drives: its parts, and what the ECU makes of them. */
  const driven = (): Fitted => setUp(fittedFrom(mine().fitted), mine().dials);

  // ---- Photographs for the shop, one a frame while the shop is open, each taken once for each paint.
  const album = new Map<string, string>();
  let wanted: Array<{ id: string; shelf: Shelf; option: string }> = [];
  const photoId = (shelf: Shelf, option: string) => `${shelf}/${option}/${s.wears.paint}/${shelf === 'split' ? s.wears.paint2 : shelf === 'finish' ? '' : shelf === 'size' || shelf === 'tyre' ? `${s.wears.wheel}${s.wears.metal}` : ''}`;
  const photo = (shelf: Shelf, option: string): string => {
    const id = photoId(shelf, option);
    const had = album.get(id);
    if (!had && !wanted.some((w) => w.id === id)) wanted.push({ id, shelf, option });
    return had ?? '';
  };
  const develop = () => {
    const next = wanted.shift();
    if (!next || photoId(next.shelf, next.option) !== next.id) return;
    const { shelf, option } = next;
    // (Dressed in the thing itself and the car's paint, and otherwise as it came, so that the thing is what is seen.)
    const wears: Wears = { ...(carBare as Wears), paint: s.wears.paint, finish: 'gloss', ...(shelf === 'kit' ? kitOf(option) : { [shelf]: option }) };
    if (shelf === 'split') wears.paint2 = s.wears.paint2;
    if (shelf === 'size' || shelf === 'tyre') Object.assign(wears, { wheel: s.wears.wheel, metal: s.wears.metal });
    if (shelf === 'tyre') wears.size = 'small';
    const loaded = load.shown;
    load.show(false);
    looks.wear(wears, { front: 0, rear: 0, poke: 0, lean: 0 }, rimOf(wears));
    const url = studio.shoot(car.group, POSES[shelf]!, 240, 180).toDataURL('image/jpeg', 0.86);
    load.show(loaded);
    wear();
    album.set(next.id, url);
    ui.developed(shelf, option, url);
  };

  const hint = (): string => {
    if (mode === 'leaving') return home.ready || home.driving ? (wantsTouch() ? 'Door is up. Hold GAS, and out.' : 'Door is up. Hold the up arrow, and out.') : 'Turning her round';
    if (save.job || s.panel) return '';
    return Object.keys(save.done).length ? '' : 'There is work on the computer. Tap Jobs.';
  };
  const VIEWS: Record<Exclude<Panel, null>, View> = { jobs: 'desk', parts: 'rack', ecu: 'car', car: 'car', room: 'all', fit: 'work', note: 'car' };
  let seen = '';
  const paint = (at_once = false) => {
    document.body.classList.toggle('at-home', mode === 'home' || (mode === 'leaving' && !home.driving) || (mode === 'road' && !!s.panel));
    ui.show(mode, save, s, hint());
    if (mode !== 'road') load.show(!!save.job);
    const free = ui.free(!!s.panel);
    road?.cover(innerWidth - free.right, innerHeight - free.bottom);
    home.furnish(mine().fitted, s.tries && s.panel === 'room' ? { ...save.hung, [s.spot]: s.tries } : save.hung);
    home.say(save.job ? ['LOADED', JOBS.find((j) => j.name === save.job)!.tag] : ['JOBS', `${JOBS.length} NEW`]);
    const view: View = mode === 'leaving' ? 'leave' : !s.panel ? 'all' : s.panel === 'room' ? { spot: s.spot } : VIEWS[s.panel];
    const now = JSON.stringify([view, s.panel === 'car' ? turnedFor(s.tab, s.shelf) : 0]);
    const other = now !== seen;
    seen = now;
    home.look(view, free, at_once);
    home.dark = mode === 'home' && s.panel === 'car' && s.tab === 'glow' ? 0.66 : 0;
    home.turned = s.panel === 'car' ? turnedFor(s.tab, s.shelf) : null;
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
      road = await Road.build(car, looks, load, { light, easy: s.easy, people: asks.has('people') ? Number(asks.get('people')) : null, standIns: asks.has('standins') });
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
    const out = await openRoad();
    if (!out) return paint();
    mode = 'leaving';
    const scale = light ? 0.5 : 0.75;
    home.setOutside(out.throughTheDoor(renderer, job(), Math.round(PICTURE.width * scale), Math.round((PICTURE.width * scale * room.height) / room.width)));
    size.set(0, 0);
    grade.set(INDOORS, INDOORS, 0);
    load.show(!!save.job);
    home.aim = 0;
    home.opens = true;
    home.drive.tune = { ...driven().tune };
    input.rest();
    paint();
  };
  const goHome = () =>
    through(() => {
      road!.leave();
      grade.set(INDOORS, INDOORS, 0);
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
  const startFit = (kind: KindName, stage: number) => {
    s.fit = { kind, stage, tight: 0, turn: 0 };
    s.panel = 'fit';
    bites = true;
    holding = false;
    const { where } = kindNamed(kind)!;
    home.jack = where === 'nose' ? 0 : 0.09;
    home.aim = where === 'wheel' ? Math.PI - 1.15 : where === 'tail' ? 0.55 : Math.PI - 0.5;
    paint();
  };
  const stepFit = (dt: number) => {
    const { fit } = s;
    if (!fit) return;
    const kind = kindNamed(fit.kind)!;
    const { where, bolts } = kind;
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
    if (fit.stage) mine().fitted[fit.kind] = fit.stage;
    else delete mine().fitted[fit.kind];
    s.fit = null;
    s.panel = 'parts';
    s.stage = Math.min(3, (mine().bought[fit.kind] ?? 0) + 1);
    home.drop();
    navigator.vibrate?.([30, 40, 60]);
    ui.say(fit.stage ? `${kind.stages[fit.stage - 1].title}: on` : `${kind.stock}: back on`, true, 2.4);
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
      s.kind = null;
      takeOff();
    } else if (what === 'close') {
      s.panel = s.note = null;
      if (s.fit) {
        s.fit = null;
        home.drop();
      }
      takeOff();
      if (mode === 'road') road?.retune(driven());
    } else if (what === 'job') {
      save.job = save.job === with_ ? null : (with_ as JobName);
      if (save.job) {
        s.panel = null;
        ui.say(`${job()!.load}: loaded`, true, 2.2);
      }
    } else if (what === 'kind') {
      s.kind = kindNamed(with_)?.name ?? null;
      if (s.kind) s.stage = Math.min(3, (mine().bought[s.kind] ?? 0) + 1);
    } else if (what === 'stage') s.stage = +with_;
    else if (what === 'handling') {
      // (The same choice as the town's own button, and remembered with it.)
      setHandling(home.drive, with_ !== 'drift');
      s.easy = home.drive.easy;
      if (road) road.drive.easy = s.easy;
    } else if (what === 'buy' || what === 'fit') {
      const kind = kindNamed(s.kind);
      const stage = +with_;
      if (!kind || !(stage >= 0 && stage <= 3)) return;
      if (what === 'buy') {
        if ((mine().bought[kind.name] ?? 0) >= stage || !stage || !spend(kind.stages[stage - 1].price)) return;
        mine().bought[kind.name] = stage;
        writeSave(save);
      } else if (stage > (mine().bought[kind.name] ?? 0)) return;
      return startFit(kind.name, stage);
    } else if (what === 'dial' || what === 'stance') {
      // (Under the thumb: nothing is drawn again but what it changes. It is kept when the thumb lets go.)
      const [name, to] = with_.split(':');
      if (what === 'dial') {
        if (!dialNamed(name)) return;
        mine().dials = tidy({ ...mine().dials, [name]: +to });
      } else {
        const { from, to: most } = STANCE[name as StanceName];
        mine().stance[name as StanceName] = Math.min(most, Math.max(from, Math.round(+to)));
        wear();
      }
      return ui.tuned(save);
    } else if (what === 'kept') return void writeSave(save);
    else if (what === 'preset') mine().dials = tidy(PRESETS.find((p) => p.name === with_)?.dials);
    else if (what === 'recall') mine().dials = tidy(mine().setups[+with_]);
    else if (what === 'store') {
      if (!(+with_ >= 0 && +with_ < OWN_SETUPS)) return;
      mine().setups[+with_] = { ...mine().dials };
      ui.say(`Kept as setup ${+with_ + 1}`, true);
    } else if (what === 'stand') {
      mine().stance = { ...STANDS[+with_].stance };
      wear();
    } else if (what === 'tab') {
      s.tab = with_ as TabName;
      s.shelf = TABS.find((t) => t.name === s.tab)!.shelves[0] ?? s.shelf;
      wanted = [];
    } else if (what === 'shelf') {
      s.shelf = with_ as Shelf;
      wanted = [];
    } else if (what === 'wear' || what === 'kit') {
      if (what === 'kit') Object.assign(s.wears, kitOf(with_));
      else {
        const [look, option] = with_.split(':');
        s.wears[look as LookName] = option;
        // (A second colour the same as the first shows nothing: another is offered.)
        if (look === 'split' && s.wears.paint2 === s.wears.paint) s.wears.paint2 = s.wears.paint === 'rice' ? 'ink' : 'rice';
      }
      settleLooks();
    } else if (what === 'keep') {
      const { things, sum } = basket(save, s.wears);
      if (!things.length || !spend(sum)) return;
      for (const t of things) (LOOKS[t.look].shared ? save.owned : mine().owned).push(t.key);
      settleLooks();
      ui.say(things.length === 1 ? `${things[0].title}: on the car` : `All ${things.length}: on the car`, true, 2);
    } else if (what === 'undo') takeOff();
    else if (what === 'tin') {
      if (mode !== 'home' || s.fit) return;
      s.panel = 'note';
      s.note = { title: `${yen(save.money)} in the tin`, rows: [], words: 'It fills up by carrying things: whole loads, and clean slides on the way.', buttons: [...(trial ? ([['lend', 'Put in ¥100,000, to try things']] as Array<[string, string]>) : []), ['close', 'Close']] };
    } else if (what === 'lend') {
      if (!trial) return;
      save.money += 100000;
      s.note!.title = `${yen(save.money)} in the tin`;
    } else if (what === 'spot') (s.spot = with_ as SpotName), (s.tries = null);
    else if (what === 'untry') s.tries = null;
    else if (what === 'decor') {
      const decor = decorNamed(with_)!;
      if (decor.kind !== SPOTS[s.spot].kind || !art.decor.has(decor.name)) return;
      // What is not paid for is only tried there, like everything the car wears.
      if (!save.decor.includes(decor.name)) {
        if (decor.from) return;
        s.tries = s.tries === decor.name ? null : decor.name;
      } else if (save.hung[s.spot] === decor.name) delete save.hung[s.spot];
      else {
        for (const n of SPOT_NAMES) if (save.hung[n] === decor.name) delete save.hung[n];
        save.hung[s.spot] = decor.name;
      }
      if (save.decor.includes(decor.name)) s.tries = null;
    } else if (what === 'keep_decor') {
      const decor = decorNamed(s.tries);
      if (!decor || !spend(decor.price!)) return;
      save.decor.push(decor.name);
      save.hung[s.spot] = decor.name;
      s.tries = null;
      ui.say(`${decor.title}: yours`, true, 2);
    } else if (what === 'hang') (s.panel = 'room'), (s.note = null);
    else if (what === 'rack') (s.panel = 'parts'), (s.kind = null), (s.note = null);
    else if (what === 'out') return leave();
    else if (what === 'stay') {
      mode = 'home';
      home.putBack();
    } else if (what === 'home') return void goHome();
    else if (what === 'drive') (s.panel = null), (s.note = null);
    else if (what === 'unstick') road?.backOnRoad();
    keep();
  };
  const ui = new Ui(art, (what, with_) => void act(what, with_), (down) => (holding = down), photo);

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
    if (mode === 'home' && s.panel === 'car' && draws) develop();
    if (mode === 'road' && road && s.panel === 'ecu') {
      // (The road waits while the ECU is open.)
      if (draws) road.draw(renderer);
    } else if (mode === 'road' && road) {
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
        const name = j.name as JobName;
        save.owed = { pay: sum, words: `From ${j.to}.`, keepsake: delivery.whole >= KEEPSAKE_WHOLE && !save.done[name] ? j.keepsake : null };
        save.done[name] = (save.done[name] ?? 0) + (delivery.whole >= KEEPSAKE_WHOLE ? 1 : 0);
        if (!save.done[name]) delete save.done[name];
        save.job = null;
        s.panel = 'note';
        s.note = { title: 'Received', words, rows: [[`${j.load}, ${Math.round(delivery.whole * 100)}% whole`, yen(load)], [`${delivery.slides} clean slide${delivery.slides === 1 ? '' : 's'}`, yen(slides)], ['Paid when you are home', yen(sum)]], buttons: [['drive', 'Drive back up to the gate'], ['home', 'Go straight home']] };
        keep();
      }
      if (told.home) goHome();
      ui.roadSlip(delivery, road.place ? Math.hypot(road.place.x - road.drive.x, road.place.z - road.drive.z) : 0, road.handed);
      if (draws) road.draw(renderer);
    } else {
      const was = { ready: home.ready, arriving: home.arriving };
      const asked = mode === 'leaving' && home.driving ? (pilot?.() ?? input.read()) : null;
      stepFit(dt);
      home.step(dt, asked, driven().roll);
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
          road!.enter(job(), driven(), x - (DOOR.left + DOOR.right) / 2, speed, steer);
          paint();
          const j = job();
          if (j) ui.say(j.load ? `${j.load}. Follow the kite.` : 'Follow the kite.', false, 3);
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
  grade.set(INDOORS, INDOORS, 0);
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
    room: (plain: boolean) => garageView(renderer, plain, !plain).toDataURL('image/jpeg', 0.95),
    /** Give or take money, for looking at the shop. */
    money: (n: number) => ((save.money = n), keep()),
    /** For measuring what parts and dials do: the drive, and their numbers, on their own. */
    bench: { LabDrive, STOCK, fittedFrom, Turbo, KINDS, DIALS, PRESETS, setUp, bars },
    looks,
    wanted: () => wanted.length,
    state: () => ({ mode, panel: s.panel, wears: { ...s.wears }, save: structuredClone(save), up: +home.up.toFixed(2), art: art.says, car: car.which, along: road && Math.round(road.along), off: road && +road.off.toFixed(1), whole: road && +road.delivery.whole.toFixed(3), slides: road?.delivery.slides, speed: +(mode === 'road' ? road!.drive : home.drive).speed.toFixed(1) }),
    goods: { DECOR: DECOR.map((d): DecorName => d.name) },
  };
}
