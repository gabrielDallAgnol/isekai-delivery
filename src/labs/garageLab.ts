import * as THREE from 'three';
import { loadCar } from '../car/car';
import { carNamed } from '../car/cars';
import { makeDial } from '../car/dial';
import { chosenHandling, chosenSpins, setHandling, type Handling } from '../car/handling';
import { LabDrive, STOCK } from '../car/labDrive';
import { dress } from '../car/looks';
import { OPENS, type Opens } from '../car/panels';
import { aMoment, type Steps } from '../steps';
import { PaintedScene } from './house/paintedScene';
import { garageKeys } from '../garage/keys';
import { watchPad } from '../pad';
import { cutSheet, loadArt, roomOn } from '../garage/art';
import { findPrice, isApp, isWall, newFinds, WALLS } from '../garage/computer';
import { GAMES, type GameName } from '../garage/games';
import { computerFrom, layOutSkin } from '../garage/skin';
import { BARE as carBare, LEVEL, LOOK_NAMES, LOOKS, STANCE, STANDS, type LookName, type StanceName, type Wears } from '../car/wardrobe';
import { ERRANDS, errandJob, type Errand } from '../garage/errands';
import { decorNamed, DECOR, fits, fittedFrom, HEAT, KEEPSAKE_WHOLE, kindNamed, KINDS, yen, type DecorName, type Fitted, type Job, type KindName } from '../garage/goods';
import { PART_FOCUS, shelfFocus, wholeCar, type Focus } from '../garage/focus';
import { Home, type View } from '../garage/home';
import { DOOR, PICTURE, placeOf, PLACES, SPOT_NAMES, SPOTS, type PlaceName, type SpotName } from '../garage/place';
import { Load } from '../garage/load';
import type { Pin } from '../garage/pins';
import { Pointer } from '../garage/pointer';
import type { Road } from '../garage/road';
import { garageView } from '../garage/room';
import { fresh, KEY as SAVED, owns, readSave, writeSave, type CarSave, type Save } from '../garage/save';
import { basket, fitting, GROUPS, kitOf, PART_PINS, POSES, shelvesOf, wearKit, wornLines, type GroupName, type Shelf } from '../garage/shop';
import { Studio } from '../garage/studio';
import { bars, DIALS, dialNamed, OWN_SETUPS, PRESETS, setUp, tidy } from '../garage/tuning';
import { Turbo } from '../garage/turbo';
import { askForValley, Way } from '../garage/way';
import { heardOf } from '../kept';
import { isOutdated, keepOffline } from '../homeScreen';
import { askToKeep, mended } from '../safe';
import { giftFor, giftToday } from '../garage/dayGift';
import { inShort, OLD_TOWN, waiting, workNamed } from '../garage/work';
import { clock, paysFor, Ui, type Panel, type RoadView, type Showing, type Side } from '../garage/ui';
import { Input, isLight, wantsTouch, type DriveInput } from '../input';
import { developPicture } from '../look/daylight';
import { Grade, STORYBOOK_DAY, type Look } from '../look/grade';
import { indoors } from '../look/hour';
import { firstPictures } from '../look/readyArt';
import { trouble } from '../town/trouble';
import { makeTroubleMarks } from '../town/troubleMarks';

/** The road is ready: so long after that the net has nothing more to do for the game, and it is kept for playing without (homeScreen.ts), ms. */
const CALM = 5000;
/** How the picture is finished indoors: quieter than out of doors, so a paint on the car is the paint in the pot. */
const INDOORS: Look = { ...STORYBOOK_DAY, colour: 0.98, contrast: 0.16 };

/**
 * The garage: `?garage`. Home in present-day Japan, and the loop that starts and ends there: take a job on the
 * computer, drive out through the roller door and find yourself under the red gate, fetch the load and bring it where it
 * goes, stop under the red gate again, be paid, and spend it on the car and the room (docs/garage.md).
 *
 * Out of the door lies the valley (garage/way.ts), which is made while the car is still being looked at. With
 * `&world=town` it is the town of before, with its people, their errands and the watch (garage/road.ts): it waits there
 * until the people are built properly.
 *
 * This file only joins the pieces: the room (garage/home.ts), the road (garage/road.ts), what a delivery is worth
 * (garage/delivery.ts), the page (garage/ui.ts), the tables (garage/goods.ts) and what is remembered (garage/save.ts).
 */
export async function startGarageLab(asks: URLSearchParams): Promise<void> {
  document.title = 'Isekai Delivery: the garage';
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#000;touch-action:none;user-select:none;-webkit-user-select:none';
  const light = isLight(asks);
  // (The last picture is kept only for a run from a command, which reads it back. Keeping it costs a phone one more copy of
  // the whole page in every frame, and the memory for it.)
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: asks.has('keep') || navigator.webdriver || /Headless/.test(navigator.userAgent), powerPreference: 'high-performance' });
  developPicture(renderer);
  /** Drawn finer at home, where the picture stands still and is looked at closely, than on the road. */
  const fineness = (atHome: boolean) => renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light && !atHome ? 1.5 : 2));
  fineness(true);
  const page = renderer.domElement;
  page.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none';
  document.body.appendChild(page);
  const input = new Input(page);
  const grade = new Grade();

  let save: Save = asks.has('fresh') ? fresh() : readSave();
  // (What hangs on the walls, what is still to be given to him, and the rims he drives on are waited for. The shop's other pictures are not.)
  const seenAtOnce = new Set<string>([...Object.values(save.hung), ...(save.owed?.gifts ?? []), save.cars[save.car]!.wears.wheel]);
  /**
   * What the garage's own first pictures leave of the line goes to the road next, and the shop's pictures, as large as all the
   * rest together, wait for its code: on a slow line it came after them. Whoever opens the shop has them sent for at once.
   */
  let shopOpens = () => {};
  const roadHere = OLD_TOWN ? Promise.resolve() : firstPictures.then(askForValley);
  const pictures = loadArt({}, seenAtOnce, { framed: layOutSkin, canvas: OLD_TOWN, after: Promise.race([roadHere, new Promise<void>((done) => (shopOpens = done))]) });
  pictures.catch(() => {});
  const coming = loadCar(import.meta.env.BASE_URL, asks.get('car'));
  // The garage's own pictures are some megabytes. Until they are here the page has nothing to wait for but them: so all
  // that does not need one is done now, a piece at a time, and the graphics chip has the shaders to make meanwhile.
  const car = await coming;
  await aMoment();
  const looks = dress(car, save.car, true);
  await aMoment();
  const load = new Load(looks);
  // (He will drive it: what takes longest about the car for the road is begun now, beside the page.)
  void car.road?.ahead();
  await aMoment();
  const painted = new PaintedScene(light ? 1024 : 2048, true);
  painted.scene.add(car.group);
  renderer.compile(painted.scene, painted.camera);
  const art = await pictures;
  let shopThere = !art.rest;
  const room = art.room ?? roomOn(garageView(renderer, false, !light));
  const home = new Home(art, room, car, looks, painted, renderer);
  await aMoment();
  const studio = new Studio(renderer);
  let road: Road | null = null;

  let mode: 'home' | 'leaving' | 'road' = 'home';
  let busy = false;
  /** What is remembered of the car on the turntable. */
  const mine = (): CarSave => save.cars[save.car]!;
  /** A build made to be tried out can fill the tin for nothing. */
  const trial = asks.has('purse') || !!import.meta.env.VITE_LAB;
  for (const car of Object.values(save.cars)) if (car) fitting(car.wears);
  const s: Showing = { panel: null, side: 'looks', group: null, shelf: 'paint', kind: null, app: null, peek: null, place: null, spot: 'poster', wears: { ...mine().wears }, picks: { parts: {}, hung: {} }, leaving: false, opens: false, fit: null, easy: chosenHandling(asks), spins: chosenSpins(asks), trial, note: null };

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
  /** Nothing is being tried any more: the car and the room are as they are paid for. */
  const takeOff = () => {
    s.wears = { ...mine().wears };
    s.picks = { parts: {}, hung: {} };
    wear();
  };
  /** The car as it drives: its parts, and what the ECU makes of them. */
  const driven = (): Fitted => setUp(fittedFrom(mine().fitted, carNamed(save.car).tune), mine().dials);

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
    // (Not while a rim he tries on may still be on its way.)
    if (!shopThere) return;
    const next = wanted.shift();
    if (!next || photoId(next.shelf, next.option) !== next.id) return;
    const { shelf, option } = next;
    // (Dressed in the thing itself and the car's paint, and otherwise as it came, so that the thing is what is seen.)
    const wears: Wears = { ...(carBare as Wears), paint: s.wears.paint, finish: 'gloss', ...(shelf === 'kit' ? kitOf(option) : shelf === 'stand' ? {} : { [shelf]: option }) };
    if (shelf === 'split') wears.paint2 = s.wears.paint2;
    if (shelf === 'size' || shelf === 'tyre') Object.assign(wears, { wheel: s.wears.wheel, metal: s.wears.metal });
    if (shelf === 'tyre') wears.size = 'small';
    const loaded = load.shown;
    load.show(false);
    const asItWas = looks.panels?.still();
    looks.wear(wears, shelf === 'stand' ? STANDS[+option].stance : LEVEL, rimOf(wears));
    looks.panels?.shut();
    const url = studio.shoot(car.group, POSES[shelf]!, 240, 180, 0xc4ad82).toDataURL('image/jpeg', 0.86);
    load.show(loaded);
    wear();
    asItWas?.();
    album.set(next.id, url);
    ui.developed(shelf, option, url);
  };

  // ---- The page's small picture of the car itself, as it now is.
  let taken = '';
  let lit = false;
  const snap = () => {
    if (!lit) return;
    const now = JSON.stringify([mine().wears, mine().stance]);
    if (taken === now) return;
    taken = now;
    const loaded = load.shown;
    load.show(false);
    const asItWas = looks.panels?.still();
    looks.wear(mine().wears, mine().stance, rimOf(mine().wears));
    const [shot] = cutSheet(studio.shoot(car.group, { at: [0, 0.62, 0], wide: 5, round: 40, up: 9 }, 400, 260, 0xffffff), 1, 1);
    load.show(loaded);
    wear();
    asItWas?.();
    if (shot) ui.setIcon('car', shot);
  };

  const NEW_TYRES = kindNamed('tyres')!.stages[0].price;
  const nothingBought = () => Object.values(save.cars).every((one) => !one || !Object.values(one.bought).some(Boolean));
  const hint = (): string => {
    if (mode === 'leaving' && !OLD_TOWN) return way!.ready ? '' : 'The road is being cleared';
    if (mode === 'leaving') return home.ready || home.driving ? (wantsTouch() ? 'Door is up. Hold GAS, and out.' : 'Door is up. Hold the up arrow, and out.') : 'Turning her round';
    if (mode === 'road' || s.panel) return '';
    // (What the first money is for: once, until something has been bought for it.)
    if (save.trips && nothingBought() && save.money >= NEW_TYRES) return `The money buys her new tyres. ${wantsTouch() ? 'Tap' : 'Go to'} Car.`;
    return save.job || save.trips ? '' : wantsTouch() ? 'There is work on the computer. Tap Computer.' : 'There is work on the computer.';
  };
  /** The receipt was opened from the room, and not from the car. */
  let fromRoom = false;
  /** The part of the car that is being looked at, or the whole of it; or null, if it is not the car that is looked at. */
  const focus = (): Focus | null => {
    const narrow = innerWidth < innerHeight;
    if (s.panel === 'fit') return s.fit && PART_FOCUS[s.fit.kind];
    if (s.panel === 'stance') return shelfFocus('stand');
    if (s.panel === 'ecu') return wholeCar('feel', narrow);
    if (s.panel === 'pay') return fromRoom ? null : { ...wholeCar('looks', narrow), wide: narrow ? 4.6 : 5 };
    if (s.panel !== 'car') return null;
    if (s.side === 'looks' && s.group) return shelfFocus(s.shelf);
    if (s.side === 'parts' && s.kind) return PART_FOCUS[s.kind];
    return wholeCar(s.side, narrow);
  };
  /** What the next better part of a kind costs, if there is the money for it: whoever has little sees at once where it goes. */
  const nextOf = (name: KindName): string => {
    const price = kindNamed(name)!.stages[mine().bought[name] ?? 0]?.price;
    return price && price <= save.money ? yen(price) : '';
  };
  /** The marks on the picture for what can be changed: on the car, or about the room. */
  /** Where a thing would go: the first of its own places that is free. */
  const homeOf = (name: DecorName): SpotName => decorNamed(name)!.goes.find((n) => !save.hung[n]) ?? decorNamed(name)!.goes[0];
  /** What is his and stands nowhere: a gift that was put off with "Later", or what he took down. */
  const waitsAt = (place: string) => save.decor.filter((name) => art.known.has(name) && !Object.values(save.hung).includes(name) && placeOf(homeOf(name)).name === place);
  /** The gifts of one payday that are still to be found a place, one after another. */
  let toPlace: DecorName[] = [];
  const pins = (): Pin[] => {
    if (mode !== 'home') return [];
    if (s.panel === 'car' && s.side === 'looks' && !s.group) {
      const trying = wornLines(save, s.wears).map((l) => l.look as Shelf);
      const level = JSON.stringify(mine().stance) === JSON.stringify(LEVEL);
      return GROUPS.map((g) => ({
        name: g.name, title: g.title, act: 'group', lead: g.lead, at: () => home.onCar(g.at),
        has: g.shelves.some((x) => (x === 'stand' ? !level : x !== 'kit' && shelvesOf(g.name, s.wears).includes(x) && s.wears[x] !== carBare[x])),
        tries: g.shelves.some((x) => trying.includes(x)),
      }));
    }
    if (s.panel === 'car' && s.side === 'parts' && !s.kind) return KINDS.map((k) => ({ name: k.name, title: k.title, act: 'kind', note: nextOf(k.name), lead: PART_PINS[k.name].lead, at: () => home.onCar(PART_PINS[k.name].at), has: !!mine().fitted[k.name], tries: !!s.picks.parts[k.name] }));
    if (s.panel === 'room' && !s.place)
      return PLACES.filter((p) => DECOR.some((d) => p.spots.some((n) => fits(d, n)) && art.known.has(d.name))).map((p) => ({ name: p.name, title: p.title, act: 'place', at: () => p.pin ?? SPOTS[p.spots[0]].at, has: p.spots.some((n) => save.hung[n]), tries: p.spots.some((n) => s.picks.hung[n]), waits: waitsAt(p.name).length }));
    return [];
  };
  /** What he has opened or shut himself, whatever the part being looked at wants open. */
  let byHand: Partial<Record<Opens, boolean>> = {};
  let seen = '';
  const paint = (at_once = false) => {
    const on = mode === 'road' ? null : focus();
    const looks_at = JSON.stringify([s.panel, s.place, on]);
    const other = looks_at !== seen;
    seen = looks_at;
    // (What another part had shut is not held shut for this one; what he opened stays open until he drives.)
    if (other) for (const name of OPENS) if (byHand[name] === false) delete byHand[name];
    const swung = (name: Opens) => mode === 'home' && (byHand[name] ?? !!on?.opens?.includes(name));
    s.opens = OPENS.every(swung);
    document.body.classList.toggle('at-home', mode === 'home' || (mode === 'leaving' && !home.driving) || (mode === 'road' && !!s.panel));
    if (s.panel && s.panel !== 'settings' && s.panel !== 'note') shopOpens();
    ui.show(mode, save, s, hint());
    ui.pins.set(pins());
    // (In the valley a load waits where it comes from: nothing is on the roof at home.)
    if (mode !== 'road') load.show(OLD_TOWN && !!job()?.load);
    const free = ui.free();
    road?.cover(innerWidth - free.right, innerHeight - free.bottom);
    if (mode !== 'road' || s.panel) pointer.hide();
    home.furnish({ ...mine().fitted, ...s.picks.parts }, { ...save.hung, ...s.picks.hung });
    home.say(save.job ? [OLD_TOWN ? 'Loaded' : 'Taken', workNamed(save.job)!.tag] : [waiting() === 1 ? '1 job' : `${waiting()} jobs`, 'new'], WALLS[save.wall].dab);
    const view: View = mode === 'leaving' ? 'leave' : on ? { car: on.at, wide: on.wide * (s.fit ? 0.9 : 1) } : s.panel === 'computer' ? 'screen' : s.panel === 'room' && s.place ? { spot: s.spot } : s.panel === 'note' ? 'car' : 'all';
    // (What is chosen for a place is looked at below the price tag, and not behind it.)
    home.look(view, typeof view === 'object' && 'spot' in view ? { ...free, top: free.top + 46 } : free, at_once);
    // (It stands in front of the door and on the turntable: while either is being painted it is out of the way.)
    car.group.visible = !(mode === 'home' && s.panel === 'room' && (s.place === 'door' || s.place === 'table'));
    home.dark = mode === 'home' && s.panel === 'car' && s.side === 'looks' && s.group === 'glow' ? 0.66 : 0;
    home.turned = on?.turn ?? null;
    if (looks.panels) for (const name of OPENS) looks.panels.want[name] = swung(name) ? 1 : 0;
    // A stage that is being tried is shown in its place, before it is bought.
    const seen_ = { ...mine().fitted, ...s.picks.parts, ...(s.fit ? { [s.fit.kind]: s.fit.stage } : {}) };
    looks.panels?.fill({ engine: seen_.engine ?? 0, turbo: seen_.turbo ?? 0, springs: seen_.springs ?? 0, shell: seen_.shell ?? 0, nitro: seen_.nitro ?? 0 });
    home.wheelOff = { want: on?.wheelOff ? 1 : 0, brakes: seen_.brakes ?? 0, springs: seen_.springs ?? 0 };
    home.steer = on?.steer ?? 0;
    home.jack = on?.jack ? 0.09 : 0;
    if (mode === 'home' && other && !home.arriving) home.aim = home.rests;
  };
  const keep = () => {
    write();
    paint();
  };
  /** A browser that keeps nothing (a private window, or one that is full) lets one play as well, but he is told so: once, at home, when nothing else is being said. */
  let lost: 'no' | 'to be told' | 'told' = 'no';
  const write = () => {
    if (!writeSave(save) && lost === 'no') lost = 'to be told';
  };
  /** The page was closed, or dropped by the phone, with a load on the roof: he stands at home without it, and is told so once. */
  let wentBack = save.loaded;
  save.loaded = false;
  const tellBack = () => {
    if (!wentBack || save.owed || mode !== 'home' || s.panel || home.arriving || !ui.quiet) return;
    wentBack = false;
    write();
    if (save.job) ui.say('The load went back. It waits where it came from', false, 6);
  };
  const tellLost = () => {
    if (mended.is && mode === 'home' && ui.quiet && !s.panel) (mended.is = false), ui.say('The save was damaged. This is the one kept beside it', false, 6);
    if (lost !== 'to be told' || mode !== 'home' || !ui.quiet) return;
    lost = 'told';
    ui.say('Nothing is saved in this browser', false, 6);
  };
  // (The game is open a second time, and something was earned or bought there.)
  heardOf(SAVED, () => {
    save = readSave();
    for (const car of Object.values(save.cars)) if (car) fitting(car.wears);
    takeOff();
    paint();
  });

  // ---- Changing places in the dark.
  let fade: { t: number; way: 1 | -1; then: () => void; waits: boolean } | null = null;
  const FADE = OLD_TOWN ? 0.22 : 0.13;
  const through = (then: () => void, until?: Promise<unknown>) => {
    // (Asked for while the last one is still getting light again, it gets dark again from there.)
    if (fade && fade.way > 0) return;
    const dark = (fade = { t: fade?.t ?? 0, way: 1, then, waits: !!until });
    // (It stays dark until what is seen next is there, but never for long.)
    if (until) void Promise.race([until.catch(() => {}), new Promise((done) => setTimeout(done, 2000))]).then(() => (dark.waits = false));
  };

  /** (The people of the town of before are fetched with it, and not by whoever plays in the valley.) */
  let faceOf: typeof import('../garage/faces').faceOf | null = null;
  const openRoad = async (): Promise<Road | null> => {
    if (road) return road;
    busy = true;
    ui.say('Warming her up', false, 600);
    // (Let the words be drawn before the seconds of building.)
    await new Promise((done) => setTimeout(done, 60));
    try {
      const [{ Road }, faces] = await Promise.all([import('../garage/road'), import('../garage/faces')]);
      faceOf = faces.faceOf;
      road = await Road.build(car, looks, load, { light, easy: s.easy, people: asks.has('people') ? Number(asks.get('people')) : null, standIns: asks.has('standins'), errands: save.errands });
      road.setWithin(room.canvas!);
      road.resize();
      ui.say('', false, 0.01);
    } catch (error) {
      console.error(error);
      ui.say('The road would not open', false, 4);
    }
    busy = false;
    return road;
  };
  /** The way into the valley: what is made of it, and by whom it is made, is there from the start. */
  const way = OLD_TOWN
    ? null
    : new Way({
        renderer, input, car, light, easy: s.easy, spins: s.spins,
        view: { shape: room.width / room.height, high: light ? 512 : 1024 },
        late: () => late(),
        home: () => goHome(),
        worn(dt, evening, roll) {
          // (Soft springs let the body go over further than the car's own lean allows, stiff ones hold it flat.)
          looks.body.rotation.z *= roll;
          looks.body.rotation.x *= roll;
          looks.glow(dt, 0.3 + 0.35 * evening);
        },
        setUp: () => void act('open', 'ecu'),
        purse: () => `${yen(save.money)}${save.owed ? `, +${yen(save.owed.pay)} at home` : ''}`,
        hand(job, loaded = false) {
          save.job = job?.name ?? null;
          save.loaded = loaded && !!job?.load;
          write();
        },
        paid(sum, { name }, mark, worth) {
          const about = workNamed(name)!;
          const gift = mark < 2 && about.keepsake && !save.decor.includes(about.keepsake) ? about.keepsake : null;
          // (The day's have their own count, in the valley: a save is not to grow by five names a day.)
          if (mark < 2 && !name.startsWith('day:')) save.done[name] = (save.done[name] ?? 0) + 1;
          if (worth > (save.best[name] ?? 0) && !name.startsWith('day:')) save.best[name] = worth;
          // (Nothing brought, nothing counted.)
          if (sum) save.trips++, pocket(sum, inShort(name), gift);
          const all = giftFor(save, art.known, name);
          if (all) pocket(all.sum, 'the whole board', all.name);
          write();
        },
        round(text) {
          if (save.owed) save.owed.words = text;
          write();
        },
        gift: (day) => giftToday(save, art.known, day),
        coins(sum, from = 'under a stone') {
          pocket(sum, from);
          write();
        },
      });
  /** Whether it is evening where the job in hand is done. */
  const late = () => (job()?.hour ?? 'day') !== 'day';
  /** The door goes up, onto the valley: it is there. */
  const opensNow = () => {
    home.setOutside(way!.throughTheDoor(), way!.part);
    home.opens = true;
  };
  const job = () => workNamed(save.job) ?? null;

  /** A new version was put up while this page was open, and the host has thrown away what this one had not fetched yet: then only the new one has a road. */
  const newerOne = async () => {
    if (!(await isOutdated()) || mode !== 'home') return;
    s.panel = 'note';
    s.note = { title: 'There is a newer game', rows: [], words: 'This page is from an older one, and its road is no longer there. Open the new one: all you have is kept.', buttons: [['anew', 'Open the new one'], ['close', 'Later']] };
    paint();
  };
  const leave = async () => {
    if (busy || mode !== 'home') return;
    // (Still rolling in from the last time out: it stands at once, and what it earned is in the tin.)
    if (home.arriving) home.settle(), payday(true);
    s.panel = s.group = s.kind = s.place = null;
    s.leaving = false;
    byHand = {};
    takeOff();
    if (way) {
      // The car turns to the door at once, whatever is still to be made behind it.
      mode = 'leaving';
      home.quick = true;
      home.aim = 0;
      home.drive.fit(driven().tune, driven().nitro);
      input.nitrous = !!driven().nitro;
      input.rest();
      load.show(false);
      if (way.ready) opensNow();
      else {
        void way.open().then(() => {
          if (mode !== 'leaving' || !way.failed) return;
          act('stay');
          ui.say('The road would not open', false, 4);
          void newerOne();
        });
      }
      return paint();
    }
    const out = await openRoad();
    if (!out) return paint();
    mode = 'leaving';
    const scale = light ? 0.5 : 0.75;
    home.setOutside(out.throughTheDoor(renderer, job(), Math.round(PICTURE.width * scale), Math.round((PICTURE.width * scale * room.height) / room.width)));
    size.set(0, 0);
    grade.set(INDOORS, INDOORS, 0);
    load.show(OLD_TOWN && !!job()?.load);
    home.aim = 0;
    home.opens = true;
    home.drive.fit(driven().tune, driven().nitro);
    input.nitrous = !!driven().nitro;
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
    save.owed = { pay: (had?.pay ?? 0) - pocketed, words: `${had?.words ?? ''} The watch had ${yen(pocketed + tin)} for the trouble.`.trim(), loads: had?.loads ?? {}, gifts: had?.gifts ?? [] };
    write();
  };
  const goHome = () =>
    through(() => {
      if (way) way.leave();
      else {
        // (The road is left before the fines are paid: leaving it finishes a catch that was under way, and that fine is paid with the rest.)
        road!.leave();
        payFines();
      }
      grade.set(INDOORS, INDOORS, 0);
      save.loaded = wentBack = false;
      mode = 'home';
      fineness(true);
      size.set(0, 0);
      s.panel = s.note = null;
      home.arrive();
      paint(true);
      home.look('leave', ui.free(), true);
      void art.bringBack().then(() => mode !== 'road' && shopIsThere());
    }, home.wake());
  /** It has come home and stands still: what it earned is counted out. */
  /** One, two and three. */
  const listed = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]);
  /** What he brought home is counted into the tin; `quiet`: he is on his way out again, and a word has to do. */
  const payday = (quiet = false) => {
    const { owed } = save;
    if (!owed) return paint();
    save.money += owed.pay;
    save.owed = null;
    // (There is something to lose from now on.)
    askToKeep();
    const gifts = owed.gifts.filter((g) => !save.decor.includes(g));
    save.decor.push(...gifts);
    const gift = gifts[0];
    if (quiet) {
      ui.say(`${yen(owed.pay)} in the tin${gifts.length ? `, and ${listed(gifts.map((g) => decorNamed(g)!.title.toLowerCase()))} for the garage` : ''}`, true, gifts.length ? 3.5 : 1.8);
      return keep();
    }
    const loads = Object.entries(owed.loads).map(([from, times]) => (times > 1 ? `${from} (${times} times)` : from));
    const from = loads.length ? `From ${listed(loads)}.` : '';
    toPlace = quiet ? [] : gifts;
    // (Said on the note when there is one, or it would lie over it.)
    const back = wentBack && !quiet && save.job ? ' And the load went back: it waits where it came from.' : '';
    if (back) wentBack = false;
    if (gift) s.spot = homeOf(gift);
    s.panel = 'note';
    s.note = { title: `${yen(owed.pay)} in the tin`, rows: [], words: `${from} ${owed.words}${gift ? ` And something for the garage: ${listed(gifts.map((g) => `<b>${decorNamed(g)!.title.toLowerCase()}</b>`))}.` : ''}${back}`.trim(), buttons: gift ? [['hang', 'Find it a place'], ['close', 'Later']] : [['rack', 'Spend some on the car'], ['close', 'Later']] };
    keep();
  };

  // ---- Bolting a part on.
  let holding = false;
  let bites = true;
  /** The parts that are paid for and not yet on the car. */
  let queue: Array<{ kind: KindName; stage: number }> = [];
  const nextFit = () => {
    const next = queue.shift();
    s.fit = next ? { ...next, tight: 0, turn: 0, more: queue.length } : null;
    bites = true;
    holding = false;
    if (next) s.panel = 'fit';
    else {
      s.panel = 'car';
      s.side = 'parts';
      s.kind = s.group = null;
    }
  };
  const fitted = ({ kind, stage }: { kind: KindName; stage: number }) => {
    if (stage) mine().fitted[kind] = stage;
    else delete mine().fitted[kind];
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
    fitted(fit);
    home.drop();
    navigator.vibrate?.([30, 40, 60]);
    ui.say(`${kind.stages[fit.stage - 1].title}: on`, true, 2.4);
    nextFit();
    write();
    if (!s.fit && s.leaving) return void leave();
    paint();
  };

  // ---- What each press does.
  /** One step back out, from wherever the page is. */
  const back = () => {
    if (mode === 'road') {
      if (s.panel === 'ecu') road?.retune(driven()), way?.fit(driven());
      s.panel = null;
      way?.valley?.hud(true);
    } else if (s.panel === 'settings' && ui.settings.back()) return;
    else if (s.panel === 'ecu') s.panel = 'car';
    else if (s.panel === 'stance') s.panel = 'car';
    else if (s.panel === 'pay') s.panel = s.leaving ? null : fromRoom ? 'room' : 'car';
    else if (s.panel === 'car' && s.side === 'looks' && s.group) s.group = null;
    else if (s.panel === 'car' && s.side === 'parts' && s.kind) s.kind = null;
    else if (s.panel === 'room' && s.place) s.place = null;
    else if (s.panel === 'computer' && s.app) s.app = null;
    else s.panel = null;
    s.leaving = false;
  };
  const act = async (what: string, with_ = ''): Promise<void> => {
    if (busy) return;
    if (what === 'open') {
      if (s.fit) return;
      // ('jobs' is the computer with its job board open.)
      s.panel = (with_ === 'jobs' ? 'computer' : with_) as Panel;
      if (mode === 'road') way?.valley?.hud(false);
      if (s.panel === 'computer') (s.app = with_ === 'jobs' ? 'work' : null), (s.peek = null);
      if (with_ === 'car') s.group = s.kind = null;
      // (Until the first part has been bought: that is what the first money is for, and looks can wait.)
      if (with_ === 'car' && nothingBought()) s.side = 'parts';
      if (with_ === 'room') s.place = null;
      if (with_ === 'settings') ui.settings.begin();
    } else if (what === 'back') back();
    else if (what === 'close') s.panel = s.note = null, (toPlace = []);
    else if (what === 'job') {
      save.job = save.job === with_ ? null : (workNamed(with_)?.name ?? null);
      if (save.job) {
        s.panel = null;
        ui.say(`${job()!.load || job()!.title}: ${OLD_TOWN && job()!.load ? 'loaded' : 'taken'}`, true, 2.2);
      }
    } else if (what === 'swing') {
      // A door, the bonnet or the boot, opened or shut by hand; 'doors' is both, 'all' is everything that opens.
      if (mode !== 'home' || !looks.panels) return;
      const names: Opens[] = with_ === 'all' ? [...OPENS] : with_ === 'doors' ? ['left', 'right'] : [with_ as Opens];
      const to = with_ === 'all' ? !s.opens : !names.some((n) => looks.panels!.want[n]);
      for (const n of names) byHand[n] = to;
      return paint();
    }
    // ---- The settings (garage/settings.ts): a row, or something on the page behind one. ('': something in them has changed by itself.)
    else if (what === 'set') {
      if (s.panel !== 'settings') return;
      if (with_) await ui.settings.press(with_);
      return paint();
    }
    // ---- The computer: a program, a job that is read, a thing from the market, a game, a wallpaper.
    else if (what === 'app') {
      s.panel = 'computer';
      s.app = isApp(with_) ? with_ : null;
      s.peek = null;
      if (s.app === 'market') {
        if (save.finds.at !== save.trips) save.finds = { at: save.trips, names: newFinds(save, (n) => art.known.has(n)) };
        save.seen = save.trips;
      }
    } else if (what === 'peek') s.peek = workNamed(with_)?.name ?? null;
    else if (what === 'wall') {
      if (isWall(with_)) save.wall = with_;
    } else if (what === 'find') {
      const decor = decorNamed(with_);
      if (!decor?.price || save.decor.includes(decor.name) || !(decor.rare || save.finds.names.includes(decor.name))) return;
      const price = decor.rare ? decor.price : findPrice(decor.price);
      if (price > save.money) return;
      save.money -= price;
      save.decor.push(decor.name);
      ui.say(`${decor.title}: yours`, true, 2);
    } else if (what === 'putup') {
      // To the first of its own places that is free, where it can be moved on from.
      const decor = decorNamed(with_);
      if (!decor || !save.decor.includes(decor.name)) return;
      const spot = decor.goes.find((n) => !save.hung[n]) ?? decor.goes[0];
      delete s.picks.hung[spot];
      for (const n of SPOT_NAMES) if (save.hung[n] === decor.name) delete save.hung[n];
      save.hung[spot] = decor.name;
      s.panel = 'room';
      s.spot = spot;
      s.place = placeOf(spot).name;
    } else if (what === 'play') return ui.computer.play();
    else if (what === 'score') {
      const [name, made] = with_.split(':') as [GameName, string];
      if (!GAMES[name]) return;
      save.games[name] = Math.max(save.games[name] ?? 0, Math.round(+made) || 0);
      const prize = DECOR.find((d) => d.wins === name)!;
      if (+made >= GAMES[name].target && !save.decor.includes(prize.name)) save.decor.push(prize.name);
      return void write();
    }
    // ---- The car: a side of it, a pin, a row, a choice.
    else if (what === 'side') {
      s.panel = 'car';
      s.side = with_ as Side;
      s.group = s.kind = null;
    } else if (what === 'group') {
      if (!GROUPS.some((g) => g.name === with_)) return;
      s.panel = 'car';
      s.side = 'looks';
      s.group = with_ as GroupName;
      s.shelf = shelvesOf(s.group, s.wears)[0];
      wanted = [];
    } else if (what === 'shelf') {
      s.shelf = with_ as Shelf;
      wanted = [];
    } else if (what === 'kind') {
      s.panel = 'car';
      s.side = 'parts';
      s.kind = kindNamed(with_)?.name ?? null;
    } else if (what === 'stage') {
      // What is his goes on and comes off as he likes. What is not is tried, and is in the basket.
      const stage = +with_;
      if (!s.kind || !(stage >= 0 && stage <= 3)) return;
      delete s.picks.parts[s.kind];
      if (stage > (mine().bought[s.kind] ?? 0)) s.picks.parts[s.kind] = stage;
      else fitted({ kind: s.kind, stage });
    } else if (what === 'wear' || what === 'kit') {
      if (what === 'kit') wearKit(s.wears, with_);
      else {
        const [look, option] = with_.split(':');
        s.wears[look as LookName] = option;
        // (A second colour the same as the first shows nothing: another is offered.)
        if (look === 'split' && s.wears.paint2 === s.wears.paint) s.wears.paint2 = s.wears.paint === 'rice' ? 'ink' : 'rice';
      }
      settleLooks();
    } else if (what === 'stand') {
      mine().stance = { ...STANDS[+with_].stance };
      wear();
    } else if (what === 'handling') {
      // (The same choice as the town's own button, and remembered with it.)
      setHandling(home.drive, with_ as Handling);
      s.easy = home.drive.easy;
      s.spins = home.drive.spins;
      for (const out of [road, way?.valley]) if (out) [out.drive.easy, out.drive.spins] = [s.easy, s.spins];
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
    } else if (what === 'kept') return void write();
    else if (what === 'preset') mine().dials = tidy(PRESETS.find((p) => p.name === with_)?.dials);
    else if (what === 'recall') mine().dials = tidy(mine().setups[+with_]);
    else if (what === 'store') {
      if (!(+with_ >= 0 && +with_ < OWN_SETUPS)) return;
      mine().setups[+with_] = { ...mine().dials };
      ui.say(`Kept as setup ${+with_ + 1}`, true);
    }
    // ---- The room: a place, a spot there, a thing for it.
    else if (what === 'place') {
      const place = PLACES.find((p) => p.name === with_);
      if (!place) return;
      s.panel = 'room';
      s.place = place.name as PlaceName;
      // (Something of his that has no place yet is looked at first, where it would go.)
      const [waits] = waitsAt(place.name);
      s.spot = waits ? homeOf(waits) : place.spots[0];
    } else if (what === 'spot') {
      if (!(with_ in SPOTS)) return;
      s.panel = 'room';
      s.spot = with_ as SpotName;
      s.place = placeOf(s.spot).name;
    } else if (what === 'along') return home.slide(-Math.sign(+with_) * innerWidth * 0.8);
    else if (what === 'decor') {
      const decor = decorNamed(with_);
      if (with_ && (!decor || !fits(decor, s.spot) || !art.decor.has(decor.name))) return;
      if (decor && !save.decor.includes(decor.name) && (!decor.price || decor.rare)) return;
      // (There is one of each: put up here, it is gone from where it was.)
      for (const hung of [save.hung, s.picks.hung]) {
        for (const n of SPOT_NAMES) if (n === s.spot || (decor && hung[n] === decor.name)) if (hung !== save.hung || !decor || save.decor.includes(decor.name)) delete hung[n];
      }
      if (decor) (save.decor.includes(decor.name) ? save.hung : s.picks.hung)[s.spot] = decor.name;
      if (decor && toPlace.includes(decor.name)) {
        toPlace = toPlace.filter((name) => name !== decor.name);
        const [next] = toPlace;
        const at = s.spot;
        // (After a moment, in which he sees this one stand; and only if he has not gone elsewhere himself.)
        if (next) {
          ui.say(`Now the ${decorNamed(next)!.title.toLowerCase()}`, true, 2.5);
          setTimeout(() => mode === 'home' && s.panel === 'room' && s.spot === at && void act('spot', homeOf(next)), 1800);
        }
      }
    }
    // ---- The one receipt, for the car and the room together.
    else if (what === 'pay') {
      if (!basket(save, s.wears, s.picks).lines.length) return;
      fromRoom = s.panel === 'room';
      s.panel = 'pay';
    } else if (what === 'unpick' || what === 'empty') {
      const [kind, name] = with_.split('/');
      if (what === 'empty') takeOff();
      else if (kind === 'part') delete s.picks.parts[name as KindName];
      else if (kind === 'decor') delete s.picks.hung[name as SpotName];
      else {
        s.wears[name as LookName] = mine().wears[name as LookName];
        settleLooks();
      }
      if (!basket(save, s.wears, s.picks).lines.length) back();
    } else if (what === 'buy') {
      const { lines, sum } = basket(save, s.wears, s.picks);
      if (!lines.length || sum > save.money) return;
      save.money -= sum;
      for (const line of wornLines(save, s.wears)) (LOOKS[line.look].shared ? save.owned : mine().owned).push(line.key);
      for (const spot of SPOT_NAMES) {
        const name = s.picks.hung[spot];
        if (!name) continue;
        save.decor.push(name);
        save.hung[spot] = name;
      }
      queue = KINDS.flatMap(({ name }) => (s.picks.parts[name] ? [{ kind: name, stage: s.picks.parts[name] }] : []));
      for (const { kind, stage } of queue) mine().bought[kind] = stage;
      s.picks = { parts: {}, hung: {} };
      settleLooks();
      write();
      ui.say(lines.length === 1 ? `${lines[0].title}: yours` : `All ${lines.length}: yours`, true, 2);
      // (Parts are bolted on, one after another; the rest is on already.)
      if (queue.length) nextFit();
      else if (s.leaving) return leave();
      else back();
    } else if (what === 'skip') {
      if (!s.fit) return;
      for (const each of [s.fit, ...queue]) fitted(each);
      queue = [];
      home.drop();
      nextFit();
      if (s.leaving) {
        write();
        return leave();
      }
    } else if (what === 'tin') {
      if (mode !== 'home' || s.fit || s.panel === 'pay') return;
      s.panel = 'note';
      s.note = { title: `${yen(save.money)} in the tin`, rows: [], words: 'It fills up by carrying things: whole loads, and clean slides on the way. Spend it on parts and looks under Car, and on things for the room under Garage.', buttons: [...(trial ? ([['lend', 'Put in ¥100,000, to try things']] as Array<[string, string]>) : []), ['close', 'Close']] };
    } else if (what === 'lend') {
      if (!trial) return;
      save.money += 100000;
      if (s.note) s.note.title = `${yen(save.money)} in the tin`;
    } else if (what === 'hang') {
      s.panel = 'room';
      s.place = placeOf(s.spot).name;
      s.note = null;
    } else if (what === 'rack') {
      s.panel = 'car';
      s.side = 'parts';
      s.kind = s.group = null;
      s.note = null;
    } else if (what === 'out') {
      // What is being tried and is not paid for does not go out of the door: he is asked first.
      if (with_ !== 'without' && basket(save, s.wears, s.picks).lines.length) {
        fromRoom = false;
        s.leaving = true;
        s.panel = 'pay';
      } else return leave();
    } else if (what === 'stay') {
      mode = 'home';
      home.putBack();
    } else if (what === 'home') return void goHome();
    else if (what === 'anew') return location.reload();
    else if (what === 'drive') (s.panel = null), (s.note = null);
    else if (what === 'take' || what === 'leave_it') {
      // An errand offered in the street: taken, it is roped to the roof and its door has a kite over it.
      const taken = what === 'take' ? road?.senders.take() : null;
      if (taken) {
        road!.take(taken);
        ui.say(`${taken.load}: on the roof`, true, 2.2);
      } else road?.senders.leave();
      s.panel = s.note = null;
    } else if (what === 'unstick') road?.backOnRoad();
    // (A row that has nothing left to show, like the metal of wheels that are off, is not stood in.)
    if (s.group && !shelvesOf(s.group, s.wears).includes(s.shelf)) s.shelf = shelvesOf(s.group, s.wears)[0];
    keep();
  };
  const ui = new Ui(art, (what, with_) => void act(what, with_), (down) => (holding = down), photo);
  // (Without a mouse: the keys, and a gamepad's buttons.)
  garageKeys({ page: ui.page, act: (what, with_) => void act(what, with_), now: () => (ui.computer.playing || busy ? 'none' : mode === 'home' ? 'home' : mode === 'leaving' ? 'leaving' : s.panel ? 'sheet' : 'none') });
  watchPad();
  if (art.room) ui.setIcon('jobs', computerFrom(art.room));
  const lantern = () => art.decor.has('lantern') && ui.setIcon('room', art.decor.get('lantern')!);
  lantern();
  // The shop's own pictures are here now: whatever is open is shown again, with them.
  const shopIsThere = () => ((shopThere = true), home.bringMoving(), lantern(), wear(), mode !== 'road' && paint());
  void art.rest?.then(shopIsThere);

  // ---- Thumbs on the picture: turn the car, slide the page along the wall, tap a thing to go to it.
  let thumb: { id: number; x: number; y: number; from: number; far: number; car: boolean } | null = null;
  page.addEventListener('pointerdown', (e) => {
    if (mode !== 'home' || home.arriving || thumb) return;
    const on = home.hit(e.clientX, e.clientY);
    thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, from: e.clientX, far: 0, car: !!focus() || (on === 'car' && !s.panel) };
    page.setPointerCapture(e.pointerId);
  });
  page.addEventListener('pointermove', (e) => {
    if (thumb?.id !== e.pointerId || mode !== 'home') return;
    const dx = e.clientX - thumb.x;
    thumb.x = e.clientX;
    thumb.far = Math.max(thumb.far, Math.abs(e.clientX - thumb.from), Math.abs(e.clientY - thumb.y));
    if (thumb.far < 6 || s.fit) return;
    if (thumb.car) home.aim = home.yaw = home.yaw + dx * 0.011;
    else if (!s.panel || (s.panel === 'room' && !s.place)) home.slide(dx);
  });
  const lift = (e: PointerEvent) => {
    if (thumb?.id !== e.pointerId) return;
    const tapped = thumb.far < 8 && e.type === 'pointerup';
    thumb = null;
    // (He may have gone meanwhile, with the other thumb.)
    if (mode !== 'home') return;
    if (!tapped || s.fit || s.panel === 'note' || s.panel === 'pay') return;
    // (While the car is being looked at, a tap on a door opens it.)
    if (focus()) {
      const panel = home.touch(e.clientX, e.clientY);
      return panel ? void act('swing', panel) : undefined;
    }
    const on = home.hit(e.clientX, e.clientY);
    if (!on || (s.panel === 'room' && (on === 'desk' || on === 'rack' || on === 'car'))) return;
    if (on === 'desk') void act('open', 'computer');
    else if (on === 'rack') void act('side', 'parts');
    else if (on === 'car') void act('open', 'car');
    else void act('spot', on);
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
    return figures && faceOf ? faceOf(figures.sheet, figures.kind(who)) : '';
  };
  /** What is in his pocket grows: it is counted out at home. */
  const pocket = (pay: number, from: string, gift: DecorName | null = null) => {
    const { pay: had, words, loads, gifts } = (save.owed ??= { pay: 0, words: '', loads: {}, gifts: [] });
    save.owed = { pay: had + pay, words, loads: { ...loads, [from]: (loads[from] ?? 0) + 1 }, gifts: gift && !gifts.includes(gift) ? [...gifts, gift] : gifts };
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
      const { name } = j;
      keepsake = well && !save.done[name] ? j.keepsake : null;
      if (well) save.done[name] = (save.done[name] ?? 0) + 1;
      if (sum > (save.best[name] ?? 0)) save.best[name] = sum;
      save.job = null;
    }
    save.trips++;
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
  let screened = 0;
  const size = new THREE.Vector2();
  let manual = false;
  /** Whether the garage's picture that is on the page was drawn when nothing moved in it any more. */
  let asLast = false;
  /** For checking: something other than a hand that says what is asked of the car. */
  let pilot: (() => DriveInput) | null = null;
  const frame = (dt: number, draws = true, between?: number) => {
    const out = mode === 'road' ? way?.valley : null;
    // (The valley sees to its own picture's size.)
    if ((!out || s.panel) && (size.x !== innerWidth || size.y !== innerHeight)) {
      size.set(innerWidth, innerHeight);
      renderer.setSize(innerWidth, innerHeight, false);
      home.resize();
      road?.resize();
      asLast = false;
      paint(true);
    }
    ui.step(dt);
    tellLost();
    tellBack();
    // (Out in the valley, and not over a paper that is being read.)
    if (mode === 'road' && road && !s.panel) dial.show(road.drive);
    else if (!out) dial.hide();
    looks.panels?.step(dt);
    if (mode === 'home' && draws && !home.arriving) snap();
    if (mode === 'home' && (s.panel === 'car' || s.panel === 'pay') && draws) develop();
    if (out && s.panel) {
      // (The valley waits while the ECU is open.)
      if (draws) out.draw();
    } else if (out) {
      const asked = pilot?.() ?? input.read();
      if (between === undefined) out.frame(dt, draws, asked);
      else out.tick(between, asked);
    } else if (mode === 'road' && road && s.panel === 'ecu') {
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
      let asked = mode === 'leaving' && home.driving ? (pilot?.() ?? input.read()) : null;
      // (It drives itself out of the door, unless he does.)
      if (asked && way && !asked.throttle && !asked.brake && !asked.handbrake) asked = { ...asked, throttle: 1 };
      if (mode === 'leaving' && way?.ready && !home.opens && !home.driving) opensNow(), paint();
      stepFit(dt);
      home.step(dt, asked, driven().roll);
      if (mode === 'leaving' && !home.driving && home.ready) {
        input.rest();
        home.take();
        paint();
      } else if (home.ready !== was.ready && mode === 'leaving') paint();
      if (was.arriving && !home.arriving) payday();
      if (home.gone && !fade && way) {
        const { x, speed, steer } = home.drive;
        through(() => {
          mode = 'road';
          home.driving = home.opens = home.quick = false;
          const { drive } = way.valley!;
          [drive.easy, drive.spins] = [s.easy, s.spins];
          way.enter(driven(), save.job, late(), x - (DOOR.left + DOOR.right) / 2, speed, steer);
          paint();
          ui.hush();
          // (What only the garage shows, a hundred megabytes and more, is let go meanwhile. What hangs there and is worn stays.)
          if (shopThere) art.letGo(new Set<string>([...Object.values(save.hung), mine().wears.wheel, ...home.inUse])), (shopThere = false);
          void home.rest();
        });
      } else if (home.gone && !fade && road) {
        const { x, speed, steer } = home.drive;
        through(() => {
          mode = 'road';
          fineness(false);
          size.set(0, 0);
          home.driving = false;
          home.opens = false;
          [road!.drive.easy, road!.drive.spins] = [s.easy, s.spins];
          road!.enter(job(), driven(), x - (DOOR.left + DOOR.right) / 2, speed, steer);
          paint();
          const j = job();
          ui.say(j ? 'Follow the kite' : 'The valley is open', false, 3);
        });
      }
      if (mode === 'home') {
        const high = (at: [number, number, number]) => home.onPage(home.onCar(at)).y;
        ui.pins.step(dt, (at) => home.onPage(at), ui.free(), { top: high([0, 1.3, 0.2]), bottom: Math.max(...[-0.9, 0.9].flatMap((x) => [-2.1, 2.1].map((z) => high([x, 0.1, z])))) });
      }
      // (Behind the computer's own page, once it covers all, the room need not be drawn.)
      screened = s.panel === 'computer' ? screened + dt : 0;
      ui.computer.step(dt, save, draws);
      // (Nor again while the car stands still at the shut door: what is on the page stays there, and the chip has the valley to see to.)
      const again = !(way?.stands && asLast && home.still);
      if (draws && again && screened < 0.8) (asLast = home.still), indoors(), grade.draw(renderer, home.painted.scene, home.painted.camera);
    }
    if (fade) {
      fade.t += (dt / FADE) * fade.way;
      if (fade.way === 1 && fade.t >= 1 && (!fade.waits || manual)) {
        fade.then();
        fade.way = -1;
        fade.t = 1;
      } else if (fade.way === -1 && fade.t <= 0) fade = null;
      ui.veil(fade ? Math.min(1, Math.max(0, fade.t)) : 0);
    }
  };

  wear();
  grade.set(INDOORS, INDOORS, 0);
  await aMoment();
  for (const _ of home.furnishing(mine().fitted, save.hung, renderer)) await aMoment();
  frame(0);
  // (Money earned and not brought home before the page was shut is waiting on the bench.)
  if (save.owed) payday();
  let last = -1;
  /** So much of a late picture is made up for on the way out, seconds. */
  const LATE = 0.3;
  const tick = (now: number) => {
    if (last < 0) last = now;
    let dt = Math.max(0, (now - last) / 1000);
    const was = last;
    last = now;
    // (Asked for first: a fault in one picture must not be the last of the game.)
    requestAnimationFrame(tick);
    if (manual || busy) return;
    // (On the way out the clock is kept even if a picture was late, as one may be when the chip is given something new: he
    // has pressed Drive, and what the garage does then is only in his way. Else what was missed is left out.)
    for (dt = Math.min(dt, mode === 'leaving' ? LATE : 0.05); dt > 0.05 && mode === 'leaving'; dt -= 0.05) frame(0.05, false);
    frame(Math.min(dt, 0.05), true, now - was);
  };
  // What is made of the valley behind the garage is made before the garage is drawn, frame by frame: some of it is drawn
  // small in a corner of the picture, and must be covered again before anybody sees it (valley/ready.ts).
  let made = performance.now();
  // The car as it is driven (car/roadCar.ts) is laid together here too, after each change to it, a little in each frame:
  // all at once, as he drives out, it would be a third of a second in which nothing moves.
  let laid: Steps<void> | null = null;
  let look = 0;
  /** What takes longest of it is worked out beside the page first. */
  let ahead: 'not asked' | 'coming' | 'there' = 'not asked';
  const lay = (now: number) => {
    if (!car.road || !way!.ready || OPENS.some((name) => looks.panels?.want[name])) return;
    if (!laid) {
      if (now < look || ahead === 'coming') return;
      if (ahead === 'not asked') {
        ahead = 'coming';
        return void car.road.ahead().finally(() => (ahead = 'there'));
      }
      ahead = 'not asked';
      laid = car.road.make();
    }
    const until = performance.now() + (mode === 'leaving' ? 6 : 2.5);
    do {
      if (laid.next().done) [laid, look] = [null, now + 400];
    } while (laid && performance.now() < until);
  };
  const make = (now: number) => {
    requestAnimationFrame(make);
    if (mode === 'road') return;
    lay(now);
    way!.going = mode === 'leaving' && !way!.ready;
    way!.give(now - made, !!thumb || holding || wanted.length > 0);
    made = now;
  };
  if (way) {
    requestAnimationFrame(make);
    // (The garage is seen first, and answers the first finger.)
    setTimeout(() => void way.open().then(() => (home.outsideAhead(renderer), setTimeout(() => void keepOffline(), CALM))), asks.has('late') ? 1e9 : 100);
  }
  requestAnimationFrame(tick);
  // (The car's own picture on the bar is taken once the garage has been seen.)
  setTimeout(() => void studio.ready(car.group).finally(() => (lit = true)), 60);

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
      return mode === 'road' ? (road ?? way!.valley!).drive : home.drive;
    },
    act,
    pilot: (by: typeof pilot) => (pilot = by),
    hold: (down: boolean) => (holding = down),
    /** The computer, and the game that is on it. */
    computer: ui.computer,
    /** The guide (true) or the stand-in (false), as a picture. */
    room: (plain: boolean) => garageView(renderer, plain, !plain).toDataURL('image/jpeg', 0.95),
    /** Give or take money, for looking at the shop. */
    money: (n: number) => ((save.money = n), keep()),
    /** For measuring what parts and dials do: the drive, and their numbers, on their own. */
    bench: { LabDrive, STOCK, fittedFrom, Turbo, KINDS, DIALS, PRESETS, setUp, bars },
    looks,
    /** Photograph the car as the shop does, from anywhere round it: a canvas. */
    photo: (pose: Parameters<Studio['shoot']>[1], width: number, height: number) => studio.shoot(car.group, pose, width, height, 0xc4ad82),
    wanted: () => wanted.length,
    state: () => ({
      mode,
      panel: s.panel,
      side: s.side,
      at: s.group ?? s.kind ?? s.place,
      app: s.panel === 'computer' ? s.app : null,
      shelf: s.shelf,
      basket: basket(save, s.wears, s.picks),
      pins: ui.pins.el.querySelectorAll('button:not(.more)').length,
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
      speed: +(mode === 'road' ? (road ?? way!.valley!).drive : home.drive).speed.toFixed(1),
    }),
    /** The way into the valley, and the valley once it is made. */
    way,
    get valley() {
      return way?.valley ?? null;
    },
    /** The world the road is (src/world/world.ts), once the door has been up: for run files, as the town's own page gives it. */
    get world() {
      return road?.world ?? null;
    },
    goods: { DECOR: DECOR.map((d): DecorName => d.name) },
  };
}
