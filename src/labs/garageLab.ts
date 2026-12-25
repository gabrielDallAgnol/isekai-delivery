import * as THREE from 'three';
import { loadCar } from '../car/car';
import { makeDial } from '../car/dial';
import { chosenHandling, setHandling } from '../car/handling';
import { LabDrive, STOCK } from '../car/labDrive';
import { dress } from '../car/looks';
import { OPENS, type Opens } from '../car/panels';
import { cutSheet, loadArt } from '../garage/art';
import { computerFrom } from '../garage/skin';
import { BARE as carBare, LOOK_NAMES, LOOKS, STANCE, STANDS, type LookName, type StanceName, type Wears } from '../car/wardrobe';
import { ERRANDS, errandJob, type Errand } from '../garage/errands';
import { faceOf } from '../garage/faces';
import { decorNamed, DECOR, fittedFrom, HEAT, JOBS, KEEPSAKE_WHOLE, kindNamed, KINDS, yen, type DecorName, type Fitted, type Job, type JobName, type KindName } from '../garage/goods';
import { PART_FOCUS, shopFocus, type Focus } from '../garage/focus';
import { Home, type View } from '../garage/home';
import { DOOR, PICTURE, SPOT_NAMES, SPOTS, type SpotName } from '../garage/place';
import { Load } from '../garage/load';
import { Pointer } from '../garage/pointer';
import { Road } from '../garage/road';
import { garageView } from '../garage/room';
import { fresh, owns, readSave, writeSave, type CarSave, type Save } from '../garage/save';
import { basket, kitOf, POSES, TABS, type Shelf, type TabName } from '../garage/shop';
import { Studio, type Pose } from '../garage/studio';
import { bars, DIALS, dialNamed, OWN_SETUPS, PRESETS, setUp, tidy } from '../garage/tuning';
import { Turbo } from '../garage/turbo';
import { clock, paysFor, Ui, type Panel, type RoadView, type Showing } from '../garage/ui';
import { Input, wantsTouch, type DriveInput } from '../input';
import { developPicture } from '../look/daylight';
import { Grade, STORYBOOK_DAY, type Look } from '../look/grade';
import { trouble } from '../town/trouble';
import { makeTroubleMarks } from '../town/troubleMarks';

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
  const looks = dress(car, save.car, true);
  const load = new Load(looks);
  const room = art.room ?? garageView(renderer, false, !light);
  const home = new Home(art, room, car, looks, light ? 1024 : 2048);
  const studio = new Studio(renderer);
  let road: Road | null = null;

  let mode: 'home' | 'leaving' | 'road' = 'home';
  let busy = false;
  /** What is remembered of the car on the turntable. */
  const mine = (): CarSave => save.cars[save.car]!;
  const s: Showing = { panel: null, kind: null, stage: 1, tab: 'body', shelf: 'kit', wears: { ...mine().wears }, spot: 'poster', tries: null, fit: null, note: null, swings: null, easy: chosenHandling(asks) };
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
    const asItWas = looks.panels?.still();
    looks.wear(wears, { front: 0, rear: 0, poke: 0, lean: 0 }, rimOf(wears));
    looks.panels?.shut();
    const url = studio.shoot(car.group, POSES[shelf]!, 240, 180).toDataURL('image/jpeg', 0.86);
    load.show(loaded);
    wear();
    asItWas?.();
    album.set(next.id, url);
    ui.developed(shelf, option, url);
  };

  // ---- The page's small pictures of the car itself: one on the shelf, as it now is, and three of it standing open.
  const SMALL: Record<string, { pose: Pose; opens: Opens[] }> = {
    car: { pose: { at: [0, 0.62, 0], wide: 5, round: 40, up: 9 }, opens: [] },
    doors: { pose: { at: [0, 0.7, 0], wide: 6, round: 16, up: 24 }, opens: ['left', 'right'] },
    bonnet: { pose: { at: [0, 0.8, -0.3], wide: 5.6, round: 58, up: 8 }, opens: ['bonnet'] },
    boot: { pose: { at: [0, 0.8, 0.3], wide: 5.6, round: 122, up: 8 }, opens: ['boot'] },
  };
  const taken: Record<string, string> = {};
  const snap = () => {
    for (const [name, { pose, opens }] of Object.entries(SMALL)) {
      const now = JSON.stringify([mine().wears, mine().stance]);
      if (taken[name] === now || (opens.length && !s.swings)) continue;
      taken[name] = now;
      const loaded = load.shown;
      load.show(false);
      const asItWas = looks.panels?.still();
      looks.wear(mine().wears, mine().stance, rimOf(mine().wears));
      if (looks.panels) {
        for (const each of opens) looks.panels.want[each] = 1;
        looks.panels.step(9);
      }
      const [cut] = cutSheet(studio.shoot(car.group, pose, 400, 260, 0xffffff), 1, 1);
      load.show(loaded);
      wear();
      asItWas?.();
      if (cut) ui.setIcon(name, cut);
      // (One a frame.)
      return;
    }
  };

  const hint = (): string => {
    if (mode === 'leaving') return home.ready || home.driving ? (wantsTouch() ? 'Door is up. Hold GAS, and out.' : 'Door is up. Hold the up arrow, and out.') : 'Turning her round';
    if (save.job || s.panel) return '';
    return Object.keys(save.done).length ? '' : 'There is work on the computer. Tap Jobs.';
  };
  const VIEWS: Record<Exclude<Panel, null>, View> = { jobs: 'desk', parts: 'rack', ecu: 'car', car: 'car', room: 'all', fit: 'car', note: 'car' };
  /** The part of the car that is being looked at, if it is one part. */
  const focus = (): Focus | null => {
    const kind = s.panel === 'fit' ? s.fit?.kind : s.panel === 'parts' ? s.kind : null;
    return kind ? PART_FOCUS[kind] : s.panel === 'car' ? shopFocus(s.tab, s.shelf) : null;
  };
  /** What he has opened or shut himself, whatever the part being looked at wants open. */
  let byHand: Partial<Record<Opens, boolean>> = {};
  let seen = '';
  const paint = (at_once = false) => {
    const on = mode === 'road' ? null : focus();
    const other = JSON.stringify([s.panel, on]) !== seen;
    seen = JSON.stringify([s.panel, on]);
    // (What another part had shut is not held shut for this one; what he opened stays open until he drives.)
    if (other) for (const name of OPENS) if (byHand[name] === false) delete byHand[name];
    const swung = (name: Opens) => mode === 'home' && (byHand[name] ?? !!on?.opens?.includes(name));
    s.swings = on && !s.fit && looks.panels ? { doors: swung('left') || swung('right'), bonnet: swung('bonnet'), boot: swung('boot') } : null;
    document.body.classList.toggle('at-home', mode === 'home' || (mode === 'leaving' && !home.driving) || (mode === 'road' && !!s.panel));
    ui.show(mode, save, s, hint());
    if (mode !== 'road') load.show(!!job()?.load);
    const free = ui.free(!!s.panel);
    road?.cover(innerWidth - free.right, innerHeight - free.bottom);
    if (mode !== 'road' || s.panel) pointer.hide();
    home.furnish(mine().fitted, s.tries && s.panel === 'room' ? { ...save.hung, [s.spot]: s.tries } : save.hung);
    home.say(save.job ? ['LOADED', JOBS.find((j) => j.name === save.job)!.tag] : ['JOBS', `${JOBS.length} NEW`]);
    const view: View = mode === 'leaving' ? 'leave' : !s.panel ? 'all' : on ? { car: on.at, wide: on.wide * (s.fit ? 0.9 : 1) } : s.panel === 'room' ? { spot: s.spot } : VIEWS[s.panel];
    home.look(view, free, at_once);
    home.dark = mode === 'home' && s.panel === 'car' && s.tab === 'glow' ? 0.66 : 0;
    home.turned = on?.turn ?? null;
    if (looks.panels) for (const name of OPENS) looks.panels.want[name] = swung(name) ? 1 : 0;
    // The stage that is being looked at is shown in its place, before it is bought.
    const seen_ = s.panel === 'parts' && s.kind ? { ...mine().fitted, [s.kind]: s.stage } : s.fit ? { ...mine().fitted, [s.fit.kind]: s.fit.stage } : mine().fitted;
    looks.panels?.fill({ engine: seen_.engine ?? 0, turbo: seen_.turbo ?? 0, springs: seen_.springs ?? 0, shell: seen_.shell ?? 0 });
    home.wheelOff = { want: on?.wheelOff ? 1 : 0, brakes: seen_.brakes ?? 0, springs: seen_.springs ?? 0 };
    home.steer = on?.steer ?? 0;
    home.jack = on?.jack ? 0.09 : 0;
    if (mode === 'home' && other && !home.arriving) home.aim = home.rests;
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
      road = await Road.build(car, looks, load, { light, easy: s.easy, people: asks.has('people') ? Number(asks.get('people')) : null, standIns: asks.has('standins'), errands: save.errands });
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
    byHand = {};
    takeOff();
    const out = await openRoad();
    if (!out) return paint();
    mode = 'leaving';
    const scale = light ? 0.5 : 0.75;
    home.setOutside(out.throughTheDoor(renderer, job(), Math.round(PICTURE.width * scale), Math.round((PICTURE.width * scale * room.height) / room.width)));
    size.set(0, 0);
    grade.set(INDOORS, INDOORS, 0);
    load.show(!!job()?.load);
    home.aim = 0;
    home.opens = true;
    home.drive.tune = { ...driven().tune };
    input.rest();
    paint();
  };
  /**
   * What the town's watch has fined the driver, if the watch is in the world: it is a part of the world named
   * 'watch', built in its own file, and it says its fines as one sum in yen that only grows. Whatever is new of it is
   * paid on the way home: out of his pocket first, then out of the tin, and neither goes below nothing.
   */
  let finesPaid = 0;
  const payFines = () => {
    const watch = road?.world.part('watch') as { fines?: unknown; state?: () => unknown } | undefined;
    const said = watch?.fines ?? (watch?.state?.() as { fines?: unknown } | undefined)?.fines;
    const fine = typeof said === 'number' ? Math.round(said - finesPaid) : 0;
    if (!(fine > 0)) return;
    finesPaid += fine;
    const had = save.owed;
    const pocketed = Math.min(fine, had?.pay ?? 0);
    const tin = Math.min(fine - pocketed, save.money);
    save.money -= tin;
    save.owed = { pay: (had?.pay ?? 0) - pocketed, words: `${had?.words ?? ''} The watch had ${yen(pocketed + tin)} for the trouble.`.trim(), keepsake: had?.keepsake ?? null };
    writeSave(save);
  };
  const goHome = () =>
    through(() => {
      // (The road is left before the fines are paid: leaving it finishes a catch that was under way, and that fine is paid with the rest.)
      road!.leave();
      payFines();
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
    paint();
  };
  const stepFit = (dt: number) => {
    const { fit } = s;
    if (!fit) return;
    const kind = kindNamed(fit.kind)!;
    const { bolts } = kind;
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
    } else if (what === 'swing') {
      // A door, the bonnet or the boot, opened or shut by hand; 'doors' is both.
      if (mode !== 'home' || !looks.panels) return;
      const names: Opens[] = with_ === 'doors' ? ['left', 'right'] : [with_ as Opens];
      const to = !names.some((n) => looks.panels!.want[n]);
      for (const n of names) byHand[n] = to;
      return paint();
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
    else if (what === 'take' || what === 'leave_it') {
      // An errand offered in the street: taken, it is roped to the roof and its door has a kite over it.
      const taken = what === 'take' ? road?.senders.take() : null;
      if (taken) {
        road!.take(taken);
        ui.say(`${taken.load}: on the roof`, true, 2.2);
      } else road?.senders.leave();
      s.panel = s.note = null;
    }
    else if (what === 'unstick') road?.backOnRoad();
    keep();
  };
  const ui = new Ui(art, (what, with_) => void act(what, with_), (down) => (holding = down), photo);
  if (art.room) ui.setIcon('jobs', computerFrom(art.room));
  ui.setIcon('parts', art.parts.get('turbo')!);
  ui.setIcon('ecu', art.parts.get('steering')!);
  ui.setIcon('room', art.decor.get('lantern')!);

  // ---- Thumbs on the picture: turn the car, slide the page along the wall, tap a thing to go to it.
  let thumb: { id: number; x: number; y: number; from: number; far: number; car: boolean } | null = null;
  page.addEventListener('pointerdown', (e) => {
    if (mode !== 'home' || home.arriving || thumb) return;
    const on = home.hit(e.clientX, e.clientY);
    thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, from: e.clientX, far: 0, car: on === 'car' || !!focus() };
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
    // (While the car is being looked at, a tap on a door opens it.)
    if (focus()) {
      const panel = home.touch(e.clientX, e.clientY);
      return panel ? void act('swing', panel) : undefined;
    }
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

  // ---- Out in the valley: what is on the page there, and the papers that come up at a door.
  const HELD: DriveInput = { steer: 0, throttle: 0, brake: 0, handbrake: 1, reset: false };
  const view: RoadView = { money: 0, carried: 0, job: null, handed: false, whole: 1, slides: 0, most: 4, sliding: false, seconds: 0, other: 0 };
  const dial = makeDial(() => wantsTouch() || input.touching);
  const marks = makeTroubleMarks(trouble);
  ui.roadLeft.appendChild(marks.el);
  const pointer = new Pointer(ui.page);
  /** Whoever the job in hand is for, as the pointer calls them: worked out when the job changes, not each frame. */
  let calledFor: Job | null = null;
  let called = '';
  /** Whoever a job is for, in a word or two. */
  const calls = (j: Job, short = false): string => (j.kind === 'trouble' ? 'The stall' : j.to.split(short ? /,| at | on / : ',')[0].replace(/^the /, 'The '));
  /** The face of a kind of townsperson, from the sheet the town's people are drawn from. */
  const face = (who: string): string => {
    const figures = road?.world.people?.figures;
    return figures ? faceOf(figures.sheet, figures.kind(who)) : '';
  };
  /** What is in his pocket grows: it is counted out at home. */
  const pocket = (pay: number, from: string, keepsake: DecorName | null = null) => {
    const had = save.owed;
    save.owed = { pay: (had?.pay ?? 0) + pay, words: had?.words ? `${had.words.replace(/\.$/, '')}, and ${from}.` : `From ${from}.`, keepsake: had?.keepsake ?? keepsake };
  };
  /** Somebody has something to send: their card, with their face, what they say, what it is, who it is for and what it pays. */
  const offer = (errand: Errand) => {
    const j = errandJob(errand);
    s.panel = 'note';
    s.note = {
      title: errand.load,
      face: { picture: face(errand.from.who), called: errand.from.called, at: errand.from.at },
      words: `&ldquo;${errand.says}&rdquo;`,
      rows: [['For', `${errand.to.called}, ${errand.to.at}`], ...(j.kind === 'clock' ? ([['Hot food', 'against the clock']] as Array<[string, string]>) : paysFor(j).slice(1).map((line): [string, string] => [line, ''])), [j.kind === 'sideways' ? 'For arriving' : j.kind === 'clock' ? `If it ${HEAT[0].name.toLowerCase()}` : 'Pays, if whole', yen(errand.pays)]],
      buttons: [['take', 'Take it'], ['leave_it', 'Leave it']],
    };
    paint();
  };
  /** A load has been handed over, or what was to come down is down: what it came to, and whose words go with it. */
  const received = () => {
    const { delivery } = road!;
    const j = delivery.job!;
    const { load, slides, sum } = delivery.pay();
    const errand = j.name.startsWith('errand:') ? ERRANDS.find((e) => `errand:${e.name}` === j.name) : undefined;
    const whole = Math.round(delivery.whole * 100);
    const well = j.kind === 'sideways' ? delivery.slides > 0 : j.kind === 'clock' ? delivery.heat < 3 : j.kind === 'trouble' ? true : delivery.whole >= KEEPSAKE_WHOLE;
    const how = delivery.whole > 0.95 ? 'Not a scratch on it.' : delivery.whole > KEEPSAKE_WHOLE ? 'Most of it is as it should be.' : delivery.whole > 0.25 ? 'There were more when you left.' : 'They thanked you for the crate.';
    const rows: Array<[string, string]> =
      j.kind === 'clock'
        ? [[`${j.load}: ${HEAT[delivery.heat].name.toLowerCase()}, in ${clock(delivery.seconds)}${whole < 100 ? `, ${whole}% whole` : ''}`, yen(load)]]
        : j.kind === 'trouble'
          ? [[`The stall is down${delivery.other ? `, and ${delivery.other} worth of what was not asked for` : ', and nothing else'}`, yen(load)]]
          : [[`${j.load}, ${whole}% whole`, yen(load)]];
    if (j.slide) rows.push([`${delivery.slides} clean slide${delivery.slides === 1 ? '' : 's'}`, yen(slides)]);
    let keepsake: DecorName | null = null;
    if (!errand) {
      const name = j.name as JobName;
      keepsake = well && !save.done[name] ? j.keepsake : null;
      if (well) save.done[name] = (save.done[name] ?? 0) + 1;
      if (sum > (save.best[name] ?? 0)) save.best[name] = sum;
      save.job = null;
    }
    pocket(sum, errand ? errand.to.called : j.kind === 'trouble' ? 'the brewer on the east side' : j.to.split(',')[0], keepsake);
    rows.push([errand ? 'In your pocket' : 'Paid: counted when you are home', yen(sum)]);
    s.panel = 'note';
    s.note = {
      title: j.kind === 'trouble' ? 'It is down' : 'Received',
      face: j.kind === 'trouble' ? undefined : { picture: face(j.who), called: errand ? errand.to.called : calls(j), at: errand ? errand.to.at : j.to.split(',').slice(1).join(',').trim() },
      words: j.kind === 'trouble' ? 'The whole street heard that. So, before long, will the watch.' : j.thanks ? `&ldquo;${j.thanks}&rdquo;${j.kind === 'careful' && whole <= 95 ? ` ${how}` : ''}` : how,
      rows,
      buttons: [['drive', 'Drive on'], ['home', 'Go straight home']],
    };
    keep();
  };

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
    // (Out in the valley, and not over a paper that is being read.)
    if (mode === 'road' && road && !s.panel) dial.show(road.drive);
    else dial.hide();
    looks.panels?.step(dt);
    if (mode === 'home' && draws && !home.arriving) snap();
    if (mode === 'home' && s.panel === 'car' && draws) develop();
    if (mode === 'road' && road && s.panel === 'ecu') {
      // (The road waits while the ECU is open.)
      if (draws) road.draw(renderer);
    } else if (mode === 'road' && road) {
      const asked = pilot?.() ?? input.read();
      // (While a paper is being read the car is held where it stands, and the world goes on round it.)
      const told = road.step(dt, s.note ? HELD : asked);
      const { delivery, senders } = road;
      for (const news of told.news) {
        if (!delivery.job) continue;
        if (news.kind === 'slide') ui.say(`Clean slide  +${yen(news.by)}`, true);
        else if (news.kind === 'spoilt') ui.say('Untidy: that one does not count');
        else if (!delivery.job.load) continue;
        else if (news.kind === 'knock' && news.by > 0.03) ui.say('The load took a knock');
        else if (news.kind === 'rough') ui.say('Rough ground: mind the load');
        else if (news.kind === 'splash') ui.say(news.by > 0.02 ? 'Too fast into the water' : 'Through the ford, gently', news.by <= 0.02);
      }
      if (told.delivered) received();
      if (told.home) goHome();
      // Somebody the car has stopped beside has something to send: their card comes up.
      if (senders.offer && !s.panel && !fade) offer(senders.offer);
      // And an offer that has been withdrawn (the watch took the car from beside them) takes its card with it.
      else if (!senders.offer && s.panel === 'note' && s.note?.buttons[0]?.[0] === 'take') {
        s.panel = s.note = null;
        paint();
      }
      const job = delivery.job;
      view.money = save.money;
      view.carried = save.owed?.pay ?? 0;
      view.job = job;
      view.handed = road.handed;
      view.whole = delivery.whole;
      view.slides = delivery.slides;
      view.most = delivery.most;
      view.sliding = delivery.sliding > 0.25;
      view.seconds = delivery.seconds;
      view.other = delivery.other;
      ui.roadPaper(view);
      marks.show();
      // The pointer: to the door the load goes to; with no load, to whoever is waving nearby, or else to the red gate and home.
      const { drive, place, kite, gate } = road;
      const hailing = !job || road.handed ? senders.nearest(drive.x, drive.z) : null;
      if (job !== calledFor) called = (calledFor = job) ? calls(job, true) : '';
      if (s.panel) pointer.hide();
      else if (job && !road.handed && place) pointer.show(road.chase.camera, kite.at.x, kite.at.y, kite.at.z, called, Math.hypot(place.x - drive.x, place.z - drive.z), 'door');
      else if (hailing && hailing.far < 130) pointer.show(road.chase.camera, hailing.x, drive.y + 3.2, hailing.z, 'Someone waves', hailing.far, 'sender');
      else pointer.show(road.chase.camera, gate.x, gate.y + 4.6, gate.z, 'Home', Math.hypot(gate.x - drive.x, gate.z - drive.z), 'home');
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
          ui.say(j ? 'Follow the kite' : 'The valley is open', false, 3);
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
    state: () => ({
      mode,
      panel: s.panel,
      note: s.note && { title: s.note.title, words: s.note.words, rows: s.note.rows, who: s.note.face?.called },
      wears: { ...s.wears },
      opens: looks.panels && { ...looks.panels.want, topless: looks.panels.topless },
      save: structuredClone(save),
      up: +home.up.toFixed(2),
      art: art.says,
      car: car.which,
      along: road && Math.round(road.along),
      off: road && +road.off.toFixed(1),
      whole: road && +road.delivery.whole.toFixed(3),
      slides: road?.delivery.slides,
      /** The job in hand out in the valley, and what it is measured by. */
      job: road?.delivery.job?.name ?? null,
      kind: road?.delivery.job?.kind ?? null,
      seconds: road && +road.delivery.seconds.toFixed(1),
      other: road?.delivery.other,
      handed: road?.handed,
      place: road?.place && { x: +road.place.x.toFixed(1), z: +road.place.z.toFixed(1) },
      speed: +(mode === 'road' ? road!.drive : home.drive).speed.toFixed(1),
    }),
    /** The world the road is (src/world/world.ts), once the door has been up: for run files, as the town's own page gives it. */
    get world() {
      return road?.world ?? null;
    },
    goods: { DECOR: DECOR.map((d): DecorName => d.name) },
  };
}
