import type { LabDrive } from '../car/labDrive';
import { districtAt, DISTRICTS, QUARTERS, SIGHTS, VALLEY, VIEWS, WILDS, type DistrictName, type PlaceName } from '../map/valley';
import { drawnSights } from '../map/sights';
import type { Courses } from './courses';
import type { Found } from './found';
import { helped } from './helper';
import { desk } from './jobsDesk';
import type { Pace } from './pace';
import { atOnce, paced, type Work } from './paceWork';
import { everyTap } from './taps';
import type { ValleyLand } from './valleyLand';
import { WayLine } from './wayLine';
import { wayTo, type WayThere } from './wayTo';
import { AIM_PAINT, drawDot, drawFound, drawGoal, drawLand, drawUnfound, drawWay, GOAL_PAINT, goalSvg, INK, LOOKOUT_PAINT, makeInk, makeSheet, type MapInk, nearestRoad, PAPER, SECRET_PAINT, WAITS_PAINT } from './valleyMapPaint';

export interface ValleyMapAsks {
  land: ValleyLand;
  drive: LabDrive;
  base: string;
  /** Put the car somewhere, facing a way (radians, as LabDrive.heading: 0 is north, growing to the left). */
  go(x: number, z: number, heading: number): void;
  /** What `paintValleyMap` has painted before, if there was time for that; else it is painted now, in one go. */
  painted?: MapPainted;
  /** What there is to find, and what of it has been found. */
  found?: Found;
  /** He is where he had marked. */
  there?(title: string): void;
}
export interface MapPainted {
  ink: MapInk;
  sheet: HTMLCanvasElement;
}
export interface Marked {
  x: number;
  z: number;
  title: string;
  waits?: boolean;
  /** The way there is shown: with the load in hand, or to the one he means to fetch. */
  way?: boolean;
}
type Way = { x: ArrayLike<number>; z: ArrayLike<number> };
export interface ValleyMap {
  /** The small map in the corner. */
  el: HTMLElement;
  /** Whether the valley should stand still: the large one is open, or the list of jobs is (jobsDesk.ts). */
  readonly open: boolean;
  show(open: boolean): void;
  /** Show one place on both maps, at the small one's rim if it is further off than that shows; null: no place. `waits`: a load is to be had there. */
  mark(at: Marked | null): void;
  update(dt: number): void;
  /** The roads to drive well (courses.ts) have a list of their own, over all others. */
  roads(list: Courses['list']): void;
  /** The road he is on now of those, to be shown on the small map: in the streets nobody else says where it turns. */
  follow(way: Way | null): void;
}

/**
 * Where the car is, what has been found, and how to get to a place.
 *
 * THE SMALL MAP is a round hole over one large sheet, which is painted once at the start. The sheet is only slid and
 * turned under the hole (one CSS transform, done by the graphics chip), so it costs next to nothing while driving. It
 * turns with the car: at 140 km/h a bend to the left has to be a bend to the left on the map too, and nobody has time
 * to turn it round in the head. North is a letter on its rim. The car stands below the middle and the map draws back as
 * it goes faster, so that about nine seconds of road are seen ahead.
 *
 * THE LARGE MAP is north up, and drawn again only when it is moved. It says where one is, shows the way to where the load
 * in hand goes, and what has been found: a lookout that has not been has a mark and no name, a secret has nothing. A tap
 * marks the nearest road, or the sight that was tapped: the way there is drawn, and its mark is on the small map's rim until
 * the car is there. From there, and from the list beside the map, the car can also be put somewhere at once: that is for
 * trying things, and finds nothing (found.ts). With a load on the roof whoever would do that is asked first, since the load
 * stays behind.
 */

// ---- The small one.
/** Pixels of the sheet to a metre: 4.5 km come to about 2,000. */
const SHEET = 0.45;
/** How far it shows to its rim, metres: standing, and at full speed. */
const REACH = { still: 185, fast: 270 };
/** The car stands this much of the way from the middle to the lower rim. */
const LOW = 0.34;
const RIM = 3;

// ---- The large one.
/** Pixels to a metre at the nearest. */
const NEAREST = 1.6;
/** Nearer than this, everything has its name if there is room for it. */
const PICTURES = 0.13;
/** So near to a sight or a place that was found, pixels, and it is that which was tapped, and not the road beside it. */
const A_FINGER = 20;
/** The ways the arrow keys move the large map, and by how much for each press, the page's pixels. */
const PANS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const PAN = 60;
/** Within so many metres of the place he has marked he is there. */
const ARRIVED = 26;
/** A finger that moved less than this has tapped, pixels. */
const A_TAP = 9;

interface Going {
  x: number;
  z: number;
  heading: number;
}
interface Quick {
  title: string;
  /** Near here, on the road of this name if one is given, looking this way. */
  x: number;
  z: number;
  to: { x: number; z: number };
  road?: string;
  /** A lookout: the car stands on it, and not on the road beside it, and faces what there is to see. */
  faces?: boolean;
}
const quick = (title: string, x: number, z: number, dx: number, dz: number, road?: string): Quick => ({ title, x, z, to: { x: x + dx, z: z + dz }, road });
/** The red gate, as a sign for home. */
const HOME_SIGN = '<svg viewBox="-12 -12 24 24" width="24" height="24"><g fill="none" stroke-linecap="round" stroke="#fffaf0" stroke-width="5.4"><path d="M-6.5-5Q0-3.6 6.5-5M-4.8-.6H4.8M-4-4.4V6M4-4.4V6"/></g><g fill="none" stroke-linecap="round" stroke="#b8321f" stroke-width="2.3"><path d="M-6.5-5Q0-3.6 6.5-5M-4.8-.6H4.8M-4-4.4V6M4-4.4V6"/></g></svg>';
const PLACES: Array<{ title: string; places: Quick[] }> = [
  { title: 'Lookouts', places: VIEWS.map((v) => ({ title: v.title, x: v.x, z: v.z, to: v.to, faces: true })) },
  {
    title: 'The city',
    places: [
      quick('Castle Square', 0, -640, 0, -1, 'The great avenue'),
      quick('The great ring', -655, -900, 0, -1, 'The great ring'),
      quick('Harbour quay', 948, -1100, 0, 1, 'Quay Street'),
      quick('Temple quarter', -200, -1482, 1, 0, 'Temple Street'),
      quick('Post town', 0, 150, 0, -1),
    ],
  },
  {
    title: 'Bridges',
    places: [
      quick('The five arches', 0, -335, 0, -1, 'The great avenue'),
      quick('Across the bay', 1098, 960, 0, -1, 'The valley ring'),
      quick('The harbour bridge', 960, -590, 1, 0, 'The harbour bridge'),
      quick('The long bridge', 965, -975, 1, 0, 'The long bridge'),
      quick('The vine bridge', -1060, -560, 0, -1, 'Over the vine bridge'),
    ],
  },
  {
    title: 'Roads',
    places: [
      quick('The white mountain', -1197, -1500, 0, -1, 'The white mountain road'),
      quick('The cloud road', -1240, -1600, -1, 0, 'The cloud road'),
      quick('The shrine touge', -1250, 500, -1, 0, 'The shrine touge'),
      quick('The maple hairpins', -335, 1290, 0, 1, 'The maple hairpins'),
      quick('The cliff shrine', -1760, 845, -1, 0, 'The cliff shrine road'),
      quick('The north cliffs', 300, -2242, 1, 0, 'The cliff road'),
      quick('The high terraces', -1700, 24, -1, 0, 'The high terraces'),
      quick('The fishing cove', 905, -85, 1, 0, 'Fish Market Street'),
      quick('Over the sand', 1130, 1060, 0, 1, 'Over the sand'),
    ],
  },
];

const CSS = `
#v-mini { position:fixed; top:calc(8px + env(safe-area-inset-top)); right:calc(8px + env(safe-area-inset-right)); z-index:4; padding:0; margin:0; border:0; border-radius:50%; background:${PAPER}; overflow:hidden; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; contain:strict; }
#v-mini canvas { position:absolute; left:0; top:0; transform-origin:0 0; will-change:transform; } #v-mini canvas.way { width:100%; height:100%; will-change:auto; }
#v-mini svg { position:absolute; pointer-events:none; }
#v-mini i { position:absolute; inset:0; border-radius:50%; box-shadow:inset 0 0 0 ${RIM}px ${INK}, inset 0 0 0 ${RIM + 1.5}px #d9b566; }
#v-mini b { position:absolute; left:50%; top:50%; width:16px; height:16px; margin:-8px; border-radius:50%; background:${INK}; color:#fff1d6; font:800 12px/16px ui-sans-serif,system-ui,sans-serif; text-align:center; will-change:transform; }
#v-mini span { position:absolute; left:0; top:0; width:24px; height:24px; will-change:transform; }
#v-map { position:fixed; inset:0; z-index:30; display:none; grid-template:100% / minmax(0,1fr) 206px; background:${PAPER}; color:${INK}; font:14px/1.25 ui-sans-serif,system-ui,sans-serif; }
#v-map.open { display:grid; }
#v-map .field { position:relative; overflow:hidden; }
#v-map canvas { position:absolute; inset:0; width:100%; height:100%; touch-action:none; cursor:pointer; }
#v-map button { font:inherit; color:inherit; margin:0; border:0; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; }
#v-map .near { position:absolute; left:calc(8px + env(safe-area-inset-left)); top:calc(8px + env(safe-area-inset-top)); display:flex; flex-direction:column; gap:6px; align-items:flex-start; }
#v-map .near button { min-width:44px; height:44px; padding:0 11px; border-radius:8px; background:${INK}; color:#fff1d6; font-weight:600; }
#v-map .near .sign { font-size:22px; padding:0; }
#v-map .side { display:flex; flex-direction:column; min-height:0; background:#efe5c6; border-left:2px solid ${INK}; padding-right:env(safe-area-inset-right); }
#v-map .side header { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 8px 7px 12px; border-bottom:1px solid rgba(51,38,31,.3); font-size:13px; line-height:1.2; }
#v-map .side header button { height:44px; padding:0 14px; border-radius:8px; background:#c8412f; color:#fff; font-weight:700; }
#v-map .list { overflow-y:auto; touch-action:pan-y; overscroll-behavior:contain; padding:2px 8px calc(12px + env(safe-area-inset-bottom)); flex:1; min-height:0; }
#v-map h3 { margin:10px 4px 5px; font-size:12px; font-weight:700; opacity:.75; }
#v-map .list div:not(.tally) { display:flex; flex-direction:column; gap:5px; }
#v-map .list button { min-height:44px; padding:5px 11px; border-radius:7px; background:#fffaf0; box-shadow:0 0 0 1px rgba(51,38,31,.28); text-align:left; }
#v-map .wait { position:absolute; left:50%; bottom:14px; transform:translateX(-50%); max-width:calc(100% - 24px); padding:8px 15px; border-radius:8px; background:${INK}; color:#fff1d6; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; pointer-events:none; }
#v-map .wait:empty { display:none; }
#v-map .ask { position:absolute; left:50%; bottom:14px; transform:translateX(-50%); width:max-content; max-width:calc(100% - 24px); box-sizing:border-box; padding:11px 14px 13px; border-radius:10px; background:${INK}; color:#fff1d6; font-size:15px; font-weight:600; text-align:center; }
#v-map .ask[hidden], #v-map .cross[hidden] { display:none; }
#v-map .cross { position:absolute; left:50%; top:50%; width:30px; height:30px; margin:-15px 0 0 -15px; pointer-events:none; background:linear-gradient(${INK},${INK}) center/3px 100% no-repeat,linear-gradient(${INK},${INK}) center/100% 3px no-repeat; }
#v-map .ask div { display:flex; gap:10px; margin-top:9px; }
#v-map .ask button { flex:1; min-height:46px; padding:0 16px; border-radius:8px; background:#c8412f; color:#fff; font-weight:700; white-space:nowrap; }
#v-map .aim { position:absolute; left:50%; bottom:12px; transform:translateX(-50%); width:max-content; max-width:calc(100% - 20px); box-sizing:border-box; padding:8px 8px 8px 14px; border-radius:10px; background:${INK}; color:#fff1d6; display:flex; align-items:center; gap:8px; } #v-map .aim[hidden] { display:none; }
#v-map .aim span { min-width:0; font-size:13px; line-height:1.25; } #v-map .aim b { display:block; font-size:15px; }
#v-map .aim button { min-height:44px; padding:0 13px; border-radius:8px; box-shadow:inset 0 0 0 1.5px #fff1d688; background:none; color:#fff1d6; font-weight:700; white-space:nowrap; }
#v-map .tally { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px; }
#v-map .tally button { min-width:0; padding:4px 8px; font-size:12px; line-height:1.3; } #v-map .tally b, #v-map .tally span { display:block; } #v-map .tally span { font-variant-numeric:tabular-nums; opacity:.75; }
#v-map .tally button[aria-pressed=true] { background:${INK}; color:#fff1d6; }
#v-map .tally + p { min-height:3.9em; margin:7px 4px 2px; font-size:13px; line-height:1.3; }
#v-map .unseen { margin:7px 4px 2px; font-size:12px; line-height:1.35; opacity:.8; } #v-map .unseen:empty { display:none; }
#v-map .ask .leave { background:none; box-shadow:inset 0 0 0 1.5px #fff1d688; color:#fff1d6; }
@media (max-aspect-ratio:1/1) {
  #v-map { grid-template:minmax(0,1fr) 41% / 100%; }
  #v-map .near { flex-direction:row; }
  #v-map .side { border-left:0; border-top:2px solid ${INK}; }
  #v-map .list div:not(.tally) { flex-direction:row; flex-wrap:wrap; }
  #v-map .tally { grid-template-columns:repeat(3,minmax(0,1fr)); }
  #v-map .tally + p { min-height:2.6em; }
}
`;

export function* paintingMap(land: ValleyLand): Work<MapPainted> {
  const ink = yield* makeInk(land);
  return { ink, sheet: yield* makeSheet(land, ink, SHEET, 0.27 / SHEET) };
}
/** The painting of the maps, which is nearly all there is to do for them, a little at a time: for `painted`. */
export async function paintValleyMap(land: ValleyLand, pace: Pace): Promise<MapPainted> {
  const sent = await helped('map', pace);
  if (!sent) return paced(pace, paintingMap(land));
  const { width, height } = sent.sheet;
  const sheet = Object.assign(document.createElement('canvas'), { width, height });
  // (A picture handed over as it is, and not drawn a second time.)
  sheet.getContext('bitmaprenderer')!.transferFromImageBitmap(sent.sheet);
  return { ink: await paced(pace, makeInk(land, sent.ground)), sheet };
}

export function makeValleyMap({ land, drive, go, painted = atOnce(paintingMap(land)), found, there }: ValleyMapAsks): ValleyMap {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const { ink, sheet } = painted;

  // ==== The small map ================================================================================================
  const el = document.createElement('button');
  el.id = 'v-mini';
  el.setAttribute('aria-label', 'Open the map');
  const north = document.createElement('b');
  north.textContent = 'N';
  const goal = document.createElement('span');
  goal.innerHTML = goalSvg(GOAL_PAINT);
  goal.hidden = true;
  const pin = document.createElement('span');
  pin.innerHTML = goalSvg(AIM_PAINT);
  pin.hidden = true;
  // (Home, small, for whoever has nothing else to go by: the way back is found without the large map.)
  const home = document.createElement('span');
  home.innerHTML = HOME_SIGN;
  const red = SIGHTS.find((sight) => sight.name === 'red_gate')!;
  // (The sheet under it is one picture that is only moved. The way is drawn over it, on a canvas no larger than the map itself.)
  const line = new WayLine(land, drive);
  const over = document.createElement('canvas');
  over.className = 'way';
  const pen = over.getContext('2d')!;
  let drawnOver = false;
  el.append(sheet, over, document.createElement('i'), north, home, pin, goal);
  el.insertAdjacentHTML('beforeend', `<svg viewBox="-10 -10 20 20" width="20" height="20"><path d="M0-8 6 7 0 3.6-6 7Z" fill="#e0402c" stroke="#fffaf0" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/></svg>`);
  const arrow = el.lastElementChild as SVGElement;
  let size = 0;
  let seat = '';
  /** Clear of the pedals under it, which on a phone held sideways reach to within 200 pixels of the top (input.ts). */
  const place = () => {
    const now = `${innerWidth} ${innerHeight}`;
    if (now === seat) return;
    seat = now;
    const sideways = innerWidth > innerHeight;
    size = Math.round(innerWidth >= 1500 && innerHeight >= 940 ? 216 : innerWidth > 1100 && innerHeight > 560 ? 176 : sideways ? Math.min(132, Math.max(84, innerHeight - 214)) : 124);
    el.style.width = el.style.height = `${size}px`;
    over.width = over.height = Math.round(size * Math.min(2, devicePixelRatio || 1));
    arrow.style.left = `${size / 2 - 10}px`;
    arrow.style.top = `${size / 2 + (size / 2) * LOW - 10}px`;
    last.x = Infinity;
  };
  /** The place that is shown, if one is. */
  let marked: Marked | null = null;
  /** The place he has marked himself, on a road: until he is there, or takes it off. */
  let aim: { x: number; z: number; title: string; heading?: number; way?: Way } | null = null;
  let follows: Way | null = null;
  let roads = null as ReturnType<Courses['list']> | null;
  let anew = false;
  const last = { x: Infinity, z: 0, turn: 0, reach: 0 };
  let turn = drive.heading;
  let reach = REACH.still;
  const slide = (dt: number) => {
    place();
    const fast = Math.min(1, drive.going / 39);
    if (Math.hypot(drive.x - last.x, drive.z - last.z) > 60) (turn = drive.heading), (reach = REACH.still);
    reach += (REACH.still + (REACH.fast - REACH.still) * fast - reach) * Math.min(1, dt * 1.2);
    // (By where the car is going, and a little late: a slide would else swing the whole map.)
    const off = drive.follow - turn;
    turn += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 7);
    if (line.update(dt)) anew = true;
    if (!anew && Math.hypot(drive.x - last.x, drive.z - last.z) < 0.3 && Math.abs(turn - last.turn) < 0.004 && Math.abs(reach - last.reach) < 0.3) return;
    anew = false;
    Object.assign(last, { x: drive.x, z: drive.z, turn, reach });
    const mid = size / 2;
    const scale = (mid - RIM) / reach / SHEET;
    sheet.style.transform = `translate(${mid}px,${mid + mid * LOW}px) rotate(${turn.toFixed(4)}rad) scale(${scale.toFixed(4)}) translate(${((land.x0 - drive.x) * SHEET).toFixed(2)}px,${((land.z0 - drive.z) * SHEET).toFixed(2)}px)`;
    north.style.transform = `translate(${(Math.sin(turn) * (mid - 9)).toFixed(1)}px,${(-Math.cos(turn) * (mid - 9)).toFixed(1)}px)`;
    drawOver(mid, scale * SHEET);
    if (marked) onRim(goal, marked);
    onRim(home, red);
    if (!aim) return;
    onRim(pin, aim);
    if (Math.hypot(aim.x - drive.x, aim.z - drive.z) < ARRIVED) there?.(aim.title), aimAt(null);
  };
  /** What of a road lies near the car, every other of its points. */
  const traceNear = ({ x, z }: Way): boolean => {
    pen.beginPath();
    let on = false;
    let any = false;
    for (let i = 0; i < x.length; i += 2) {
      const near = Math.abs(x[i] - drive.x) < reach * 1.5 && Math.abs(z[i] - drive.z) < reach * 1.5;
      if (near) on ? pen.lineTo(x[i], z[i]) : pen.moveTo(x[i], z[i]), (any = true);
      on = near;
    }
    return any;
  };
  /** The road that he is driving for its marks, or the way to where the load goes, or else to his own mark. */
  const drawOver = (mid: number, metre: number) => {
    if (drawnOver) pen.setTransform(1, 0, 0, 1, 0, 0), pen.clearRect(0, 0, over.width, over.height);
    drawnOver = false;
    if (!line.shows && !follows) return;
    const sharp = over.width / size;
    const [cos, sin] = [Math.cos(turn) * metre * sharp, Math.sin(turn) * metre * sharp];
    const [cx, cy] = [mid * sharp, (mid + mid * LOW) * sharp];
    pen.setTransform(cos, sin, -sin, cos, cx - drive.x * cos + drive.z * sin, cy - drive.x * sin - drive.z * cos);
    if (follows ? !traceNear(follows) : !line.trace(pen, reach * 1.45)) return;
    drawnOver = true;
    pen.lineJoin = pen.lineCap = 'round';
    // (The highway is painted much like a load that waits: so the way to one has a dark edge, as its mark has.)
    for (const [wide, colour] of [[6, marked?.way && marked.waits ? INK : '#fffaf0'], [3.4, follows ? '#c8412f' : marked?.way ? (marked.waits ? WAITS_PAINT : GOAL_PAINT) : AIM_PAINT]] as const) {
      pen.lineWidth = wide / metre;
      pen.strokeStyle = colour;
      pen.stroke();
    }
  };
  /** Where a place is on the page, from the round map's own middle; if that is past the rim, on the rim, straight on from the car. */
  const onRim = (mark: HTMLElement, at: { x: number; z: number }) => {
    const mid = size / 2;
    const [dx, dz, metre] = [at.x - drive.x, at.z - drive.z, (mid - RIM) / reach];
    const [cos, sin, rim] = [Math.cos(turn), Math.sin(turn), mid - 13];
    const [ax, ay, low] = [(dx * cos - dz * sin) * metre, (dx * sin + dz * cos) * metre, mid * LOW];
    let share = 1;
    if (Math.hypot(ax, low + ay) > rim) {
      const [a, b] = [ax * ax + ay * ay, ay * low];
      share = (-b + Math.sqrt(Math.max(0, b * b - a * (low * low - rim * rim)))) / a;
    }
    mark.style.transform = `translate(${(mid - 12 + ax * share).toFixed(1)}px,${(mid + low - 12 + ay * share).toFixed(1)}px)`;
  };

  // ==== The large map ================================================================================================
  const big = document.createElement('div');
  big.id = 'v-map';
  big.setAttribute('role', 'dialog');
  big.setAttribute('aria-label', 'Map of the valley');
  big.innerHTML = '<div class="field"><canvas></canvas><div class="near"><button class="sign" data-do="in" aria-label="Nearer">+</button><button class="sign" data-do="out" aria-label="Further">−</button><button data-do="me">My car</button><button data-do="all">All</button></div><div class="wait"></div><div class="aim" hidden><span></span><button data-do="off">Remove mark</button><button data-do="now">Be there now</button></div><div class="ask" hidden><span></span><div><button class="leave" data-do="leave">Leave it</button><button data-do="keep"></button></div></div></div><div class="side"><header><span></span><button data-do="shut">Close</button></header><div class="list"></div></div>';
  const field = big.querySelector<HTMLElement>('.field')!;
  const canvas = big.querySelector('canvas')!;
  const near = big.querySelector<HTMLElement>('.near')!;
  const wait = big.querySelector<HTMLElement>('.wait')!;
  const list = big.querySelector<HTMLElement>('.list')!;
  const ask = big.querySelector<HTMLElement>('.ask')!;
  const says = big.querySelector<HTMLElement>('header span')!;
  const about = big.querySelector<HTMLElement>('.aim')!;
  const tally = Object.assign(document.createElement('div'), { className: 'tally' });
  const whisper = document.createElement('p');
  if (found) list.append(Object.assign(document.createElement('h3'), { textContent: 'Hidden things still to find' }), tally, whisper);
  /** How much there is left to find in each district, and of the one he is in, or has pressed, what is said there. */
  const count = (of: DistrictName) => {
    tally.innerHTML = DISTRICTS.map((d) => [d, ...found!.of(d.name)] as const).map(([d, have, all]) => `<button data-do="ask" data-with="${d.name}" aria-pressed="${d.name === of}"><b>${d.kind}</b><span>${have === all ? 'all found' : `${all - have} left`}</span></button>`).join('');
    whisper.textContent = found!.whisper(of) ?? 'Nothing here that you have not seen.';
  };
  list.append(Object.assign(document.createElement('h3'), { textContent: 'Be there at once' }));
  const g = canvas.getContext('2d')!;
  /** The lookouts' buttons: one that has not been found is not named here either. */
  const lookouts: Array<[string, HTMLElement]> = [];
  const unseen = Object.assign(document.createElement('p'), { className: 'unseen' });
  for (const { title, places } of PLACES) {
    const those = document.createElement('div');
    for (const at of places) {
      const b = document.createElement('button');
      if (found && at.faces) lookouts.push([at.title, b]);
      b.textContent = at.title;
      b.onclick = () => {
        // (A lookout is stood on, and not the road beside it.)
        if (at.faces) jump({ x: at.x, z: at.z, heading: Math.atan2(-(at.to.x - at.x), -(at.to.z - at.z)) }, at.title);
        else jump(nearestRoad(land, at.x, at.z, { x: at.to.x - at.x, z: at.to.z - at.z }, at.road), at.title);
      };
      those.appendChild(b);
    }
    list.append(Object.assign(document.createElement('h3'), { textContent: title }), those);
    if (found && title === 'Lookouts') list.append(unseen);
  }
  document.body.appendChild(big);
  everyTap(big);

  /** The keys move the map under a cross in its middle, until something has been marked with it. */
  const cross = Object.assign(document.createElement('i'), { className: 'cross', hidden: true });
  field.append(cross);
  let panned = false;

  let open = false;
  let stale = true;
  /** What is in the middle, and the page's pixels to a metre. 0: not looked at yet. */
  const eye = { x: 0, z: 0, scale: 0 };
  const page = { w: 0, h: 0, sharp: 1 };
  /** Where the car is being taken, until it is there. */
  let going: { x: number; z: number } | null = null;
  let sights: Map<PlaceName, HTMLCanvasElement> | null = null;
  /** The ways that are drawn: to where the load goes, and to his own mark. Found anew when the map is opened: the car stands still behind it. */
  let ways: Array<{ way: WayThere; paint: string }> = [];
  const findWays = () => {
    ways = [];
    for (const [to, paint] of [[aim, AIM_PAINT], [marked?.way ? marked : null, marked?.waits ? WAITS_PAINT : GOAL_PAINT]] as const) {
      const way = to && wayTo(land, drive, to);
      if (way) ways.push({ way, paint });
    }
    stale = true;
    about.hidden = !aim;
    if (!aim) return;
    const far = ways.find(({ paint }) => paint === AIM_PAINT)?.way.metres;
    const district = districtAt(aim.x, aim.z).title;
    about.querySelector('span')!.innerHTML = `<b>${aim.title}</b>${district}${far ? `, ${far < 950 ? `${Math.max(1, Math.round(far / 50)) * 50} m` : `${(far / 1000).toFixed(1)} km`} by road` : ''}`;
  };
  const leads = () => line.set(marked?.way ? marked : aim);
  const aimAt = (at: typeof aim) => {
    aim = at;
    leads();
    pin.hidden = !at;
    anew = true;
    if (open) findWays(), roads?.write(aim?.title);
  };
  /** In which district the car is, and on which road, if it is on one. */
  const whereIs = (): string => {
    const at = land.roadAt(drive.x, drive.z);
    const on = at && at.far < at.road.width / 2 + 2 ? at.road.name : '';
    return `You are in ${districtAt(drive.x, drive.z).title}${on ? `, on ${on.replace(/^The /, 'the ')}` : ', off the road'}.`;
  };
  const least = () => (Math.min(page.w, page.h) - 8) / VALLEY.size;
  const look = (x: number, z: number, scale: number) => {
    eye.scale = Math.min(NEAREST, Math.max(least(), scale));
    // (Never past the edge of the map by more than what does not fit it.)
    const [halfW, halfH] = [page.w / 2 / eye.scale, page.h / 2 / eye.scale];
    const hold = (v: number, from: number, to: number, half: number) => (to - from < half * 2 ? (from + to) / 2 : Math.min(to - half, Math.max(from + half, v)));
    eye.x = hold(x, VALLEY.x0, VALLEY.x1, halfW);
    eye.z = hold(z, VALLEY.z0, VALLEY.z1, halfH);
    stale = true;
  };
  const measure = () => {
    const box = field.getBoundingClientRect();
    const sharp = Math.min(2, devicePixelRatio || 1);
    if (box.width === page.w && box.height === page.h && sharp === page.sharp) return;
    const whole = !eye.scale || eye.scale <= least() * 1.01;
    Object.assign(page, { w: box.width, h: box.height, sharp });
    canvas.width = Math.round(page.w * sharp);
    canvas.height = Math.round(page.h * sharp);
    look(eye.x, eye.z, whole ? 0 : eye.scale);
  };
  /** The middle of the picture stays, or this place on the page does. */
  const nearer = (by: number, px = page.w / 2, py = page.h / 2) => {
    const at = { x: eye.x + (px - page.w / 2) / eye.scale, z: eye.z + (py - page.h / 2) / eye.scale };
    const scale = Math.min(NEAREST, Math.max(least(), eye.scale * by));
    look(at.x - (px - page.w / 2) / scale, at.z - (py - page.h / 2) / scale, scale);
  };

  /** So near that he sees where he is and where he is going, if there is such a place, with the way between them: else as it was. */
  const both = () => {
    const to = marked ?? aim;
    if (!to) return;
    const room = Math.min(page.w, page.h) * 0.62;
    look((drive.x + to.x) / 2, (drive.z + to.z) / 2, Math.min(0.42, room / Math.max(1, Math.abs(to.x - drive.x), Math.abs(to.z - drive.z))));
  };

  /** Where the car would be taken, if the load may stay behind. */
  let asked: { to: Going; title: string } | null = null;
  const show = (on: boolean) => {
    if (on === open) return;
    if (on) desk.shutCards();
    open = desk.map = on;
    big.classList.toggle('open', on);
    asked = null;
    ask.hidden = cross.hidden = true;
    panned = false;
    if (!on) return fingers.clear();
    says.textContent = whereIs();
    if (found) count(districtAt(drive.x, drive.z).name);
    roads?.write(aim?.title);
    for (const [title, b] of lookouts) b.hidden = !found!.has(title);
    const left = lookouts.filter(([, b]) => b.hidden).length;
    unseen.textContent = left ? `${left === lookouts.length ? left : `${left} more`} to be found. Each is here from then on.` : '';
    sights ??= drawnSights(120);
    wait.textContent = '';
    measure();
    both();
    findWays();
  };
  const jump = (to: Going, title: string) => {
    if (going) return;
    const what = desk.inHand();
    if (!what) return leap(to, title);
    asked = { to, title };
    ask.querySelector('span')!.textContent = `Go there and leave ${what} behind?`;
    ask.querySelector('[data-do=keep]')!.textContent = `Keep ${what}`;
    ask.hidden = false;
    about.hidden = true;
  };
  /** Building everything round the new place takes a moment, so the page says so first. */
  const leap = (to: Going, title: string) => {
    going = to;
    stale = true;
    about.hidden = true;
    wait.textContent = `Going to ${title.replace(/^The /, 'the ')}`;
    requestAnimationFrame(() =>
      setTimeout(() => {
        try {
          desk.carriedOff(to);
          go(to.x, to.z, to.heading);
        } finally {
          going = null;
          show(false);
        }
      }, 40)
    );
  };

  big.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-do]');
    const does = button?.dataset.do;
    if (does === 'in' || does === 'out') nearer(does === 'in' ? 1.6 : 1 / 1.6);
    else if (does === 'me') look(drive.x, drive.z, Math.max(eye.scale, 0.42));
    else if (does === 'all') look(0, 0, 0);
    else if (does === 'shut') show(false);
    else if (does === 'ask') count(button!.dataset.with as DistrictName);
    else if (does === 'keep') (asked = null), (ask.hidden = true), (about.hidden = !aim);
    else if (does === 'off') aimAt(null);
    else if (does === 'now' && aim) jump(aim.heading !== undefined ? { ...aim, heading: aim.heading } : nearestRoad(land, aim.x, aim.z, { x: -Math.sin(drive.heading), z: -Math.cos(drive.heading) }), aim.title);
    else if (does === 'leave' && asked) {
      const { to, title } = asked;
      ask.hidden = true;
      leap(to, title);
    }
  });
  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLTextAreaElement || desk.away || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyM' && !e.repeat) return show(!open);
    if (!open || going) return;
    const by = PANS[e.code];
    if (asked) {
      // (The question has two answers: the keys go from one to the other, and Esc is the one by which nothing is lost.)
      const [keep, leave] = ['keep', 'leave'].map((does) => ask.querySelector<HTMLElement>(`[data-do=${does}]`)!);
      if (e.code === 'Escape') keep.click();
      else if (by) (document.activeElement === keep ? leave : keep).focus();
      else if (e.code === 'Enter' && !e.repeat) (document.activeElement === leave ? leave : keep).click();
      else return;
    } else if (by) {
      look(eye.x + (by[0] * PAN) / eye.scale, eye.z + (by[1] * PAN) / eye.scale, eye.scale);
      panned = true;
      cross.hidden = false;
    } else if (['+', '=', 'Equal'].includes(e.key)) nearer(1.25);
    else if (['-', 'Minus'].includes(e.key)) nearer(1 / 1.25);
    else if (e.repeat) return;
    else if (e.code === 'Escape') show(false);
    else if (e.code === 'Enter') {
      // (One of the page's own buttons that is marked is pressed by the page itself.)
      if (e.isTrusted && big.contains(document.activeElement)) return;
      // First the place under the cross is marked, and then, if he means it, he is there.
      if (panned) choose(page.w / 2, page.h / 2);
      else about.querySelector<HTMLElement>('[data-do=now]')!.click();
    } else return;
    e.preventDefault();
  });
  el.onclick = () => (show(true), el.blur());

  // ---- Fingers: one drags, two pinch, a short one that stays where it is marks the place.
  const fingers = new Map<number, { x: number; y: number }>();
  let moved = 0;
  const spread = (): [number, number, number] => {
    const [a, b] = [...fingers.values()];
    return [Math.hypot(a.x - b.x, a.y - b.y), (a.x + b.x) / 2, (a.y + b.y) / 2];
  };
  const spot = (e: PointerEvent | WheelEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (!fingers.size) moved = 0;
    else moved = Infinity;
    fingers.set(e.pointerId, spot(e));
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const now = spot(e);
    if (fingers.size === 1) {
      moved += Math.hypot(now.x - was.x, now.y - was.y);
      fingers.set(e.pointerId, now);
      if (moved > A_TAP) look(eye.x - (now.x - was.x) / eye.scale, eye.z - (now.y - was.y) / eye.scale, eye.scale);
    } else if (fingers.size === 2) {
      const [d0, x0, y0] = spread();
      fingers.set(e.pointerId, now);
      const [d1, x1, y1] = spread();
      look(eye.x - (x1 - x0) / eye.scale, eye.z - (y1 - y0) / eye.scale, eye.scale);
      nearer(d1 / Math.max(1, d0), x1, y1);
    }
  });
  const lift = (e: PointerEvent) => {
    const was = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (e.type !== 'pointerup' || !was || fingers.size || moved > A_TAP) return;
    choose(was.x, was.y);
  };
  /** The place at this point of the page is his mark. */
  const choose = (px: number, py: number) => {
    panned = false;
    cross.hidden = true;
    const [x, z] = [eye.x + (px - page.w / 2) / eye.scale, eye.z + (py - page.h / 2) / eye.scale];
    if (going || asked) return;
    // (A sight or a place he knows, if he meant one; else the road.)
    let what: { title: string; x: number; z: number } | null = null;
    let least = A_FINGER / eye.scale;
    for (const each of [...SIGHTS, ...(found ? found.all.filter(({ title }) => found.has(title)) : VIEWS)]) {
      const far = Math.hypot(each.x - x, each.z - z);
      if (far < least) (least = far), (what = each);
    }
    const to = nearestRoad(land, what?.x ?? x, what?.z ?? z, { x: 0, z: -1 });
    aimAt({ x: to.x, z: to.z, title: what?.title ?? to.road.name });
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => {
    const at = spot(e);
    nearer(Math.exp(-e.deltaY * 0.0016), at.x, at.y);
    e.preventDefault();
  }, { passive: false });

  // ---- The drawing.
  /** What is written already, and the marks: [left, top, right, bottom]. */
  let taken: Array<[number, number, number, number]> = [];
  const widths = new Map<string, number>();
  const wide = (text: string, font: string): number => {
    const key = font + text;
    let w = widths.get(key);
    if (w === undefined) {
      g.font = font;
      widths.set(key, (w = g.measureText(text).width));
    }
    return w;
  };
  /**
   * Write a name by its mark if there is room for all of it: on the page, on nothing else that is written, and on no
   * other mark. Each of the places in `tries` (sideways and down from the mark, in halves of the name's own size) is
   * tried in turn. A second, smaller line may go under it.
   */
  const name = (x: number, y: number, away: number, text: string, px: number, paint: string, tries: ReadonlyArray<readonly [number, number]>, under = ''): boolean => {
    const font = `700 ${px}px ui-sans-serif,system-ui,sans-serif`;
    const small = `500 ${Math.max(11, px - 5)}px ui-sans-serif,system-ui,sans-serif`;
    const w = Math.max(wide(text, font), under ? wide(under, small) : 0) + 6;
    const h = px * 1.2 + (under ? Math.max(11, px - 5) * 1.25 : 0);
    for (const [sx, sy] of tries) {
      const mx = x + sx * (w / 2 + away);
      const my = y + sy * (h / 2 + away);
      const [a, b, c, d] = [mx - w / 2, my - h / 2, mx + w / 2, my + h / 2];
      if (a < 4 || b < 4 || c > page.w - 4 || d > page.h - 4) continue;
      if (taken.some((t) => a < t[2] && c > t[0] && b < t[3] && d > t[1])) continue;
      taken.push([a - 4, b - 2, c + 4, d + 2]);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(255,250,236,.92)';
      const line = (words: string, how: string, at: number, thick: number) => {
        g.font = how;
        g.lineWidth = thick;
        g.strokeText(words, mx, at);
        g.fillStyle = paint;
        g.fillText(words, mx, at);
      };
      line(text, font, b + px * 0.62, 4);
      if (under) line(under, small, d - Math.max(11, px - 5) * 0.62, 3.4);
      return true;
    }
    return false;
  };
  const BESIDE = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
  const ABOUT = [[0, 0], [0, 0.4], [0, -0.4], [0.3, 0], [-0.3, 0], [0.3, 0.6], [-0.3, 0.6], [0, 1], [0, -1], [0.6, 0], [-0.6, 0], [0, 2], [0, -2], [0.6, 1.4], [-0.6, 1.4], [0.6, -1.4], [-0.6, -1.4]] as const;
  const draw = () => {
    const { scale } = eye;
    const { w, h, sharp } = page;
    const at = (x: number, z: number): [number, number] => [w / 2 + (x - eye.x) * scale, h / 2 + (z - eye.z) * scale];
    const seen = (x: number, y: number, by: number) => x > -by && y > -by && x < w + by && y < h + by;
    g.setTransform(sharp, 0, 0, sharp, 0, 0);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, w, h);
    const k = scale * sharp;
    g.setTransform(k, 0, 0, k, (w / 2 - eye.x * scale) * sharp, (h / 2 - eye.z * scale) * sharp);
    drawLand(g, land, ink, scale);
    // (The highways are painted much like the way to a load that waits: that one has a dark edge, as on the small map.)
    for (const { way, paint } of ways) drawWay(g, way, paint, scale, paint === WAITS_PAINT ? INK : undefined);
    if (aim?.way) drawWay(g, aim.way, '#c8412f', scale);
    g.lineWidth = 2 / scale;
    g.strokeStyle = INK;
    g.strokeRect(VALLEY.x0, VALLEY.z0, VALLEY.size, VALLEY.size);
    g.setTransform(sharp, 0, 0, sharp, 0, 0);

    // What nothing may be written on: the page's own buttons and the car; then the names of the districts; then every mark.
    const from = field.getBoundingClientRect();
    taken = [...near.children].map((b) => {
      const r = b.getBoundingClientRect();
      return [r.left - from.left - 3, r.top - from.top - 3, r.right - from.left + 3, r.bottom - from.top + 3];
    });
    const pictures = scale > PICTURES;
    const [cx, cy] = at(drive.x, drive.z);
    taken.push([cx - 11, cy - 11, cx + 11, cy + 11]);
    for (const view of VIEWS) {
      const [x, y] = at(view.x, view.z);
      const r = scale > PICTURES ? 6 : 4.4;
      taken.push([x - r, y - r, x + r, y + r]);
    }
    /** Half of how large each sight's picture is. */
    const large = (wide: number) => (pictures ? Math.min(30, Math.max(11, wide * scale * 0.4)) : 3.2);
    const theirs: typeof taken = [];
    if (pictures) {
      for (const sight of SIGHTS) {
        const [x, y] = at(sight.x, sight.z);
        const r = sight.name === 'snow_mountain' ? 5 : large(sight.wide);
        theirs.push([x - r, y - r, x + r, y + r]);
      }
    }
    const before = taken.length;
    // (Where the load in hand goes comes before every other name.)
    if (marked) {
      const [x, y] = at(marked.x, marked.z);
      taken.push([x - 12, y - 14, x + 12, y + 14]);
      drawGoal(g, x, y, 12, marked.waits ? WAITS_PAINT : GOAL_PAINT);
      name(x, y, 13, marked.title, 15, marked.waits ? '#8a5a10' : GOAL_PAINT, BESIDE);
    }
    if (aim) {
      const [x, y] = at(aim.x, aim.z);
      taken.push([x - 12, y - 14, x + 12, y + 14]);
      name(x, y, 13, aim.title, 14, AIM_PAINT, BESIDE);
    }
    for (const d of DISTRICTS) {
      const [x, y] = at(d.label.x, d.label.z);
      if (!seen(x, y, 0)) continue;
      const write = () => name(x, y, 2, d.title, pictures ? 19 : 15, '#8a2417', ABOUT, d.kind);
      // (Clear of the pictures if it can be; but a district without its name is worse than a roof with a letter on it.)
      const alone = taken;
      taken = [...alone, ...theirs];
      const clear = write();
      const last = taken[taken.length - 1];
      taken = alone;
      if (clear) taken.push(last);
      else write();
    }
    // (Seen from far off, a mark that would lie under a district's name, or under where the load goes, is left out. Nearer there is room for both.)
    const names = taken.slice(before);
    const under = (x: number, y: number) => !pictures && names.some((t) => x > t[0] - 3 && x < t[2] + 3 && y > t[1] - 3 && y < t[3] + 3);
    taken.push(...theirs);
    const marks: Array<{ x: number; y: number; r: number; title: string; lookout: boolean }> = [];
    const secrets: Array<{ x: number; y: number; r: number; title: string; paint: string }> = [];
    for (const sight of [...SIGHTS].sort((a, b) => a.z - b.z)) {
      const [x, y] = at(sight.x, sight.z);
      if (!seen(x, y, 40) || under(x, y)) continue;
      const r = sight.name === 'snow_mountain' ? 4 : large(sight.wide);
      // (The mountain is on the ground already, and needs no picture of itself.)
      if (pictures && sight.name !== 'snow_mountain') {
        const from = sights!.get(sight.name)!;
        const fit = (r * 2) / Math.max(from.width, from.height);
        g.drawImage(from, x - (from.width * fit) / 2, y - (from.height * fit) / 2, from.width * fit, from.height * fit);
      } else drawDot(g, x, y, 3.2, false);
      marks.push({ x, y, r, title: sight.title, lookout: false });
    }
    for (const view of VIEWS) {
      const [x, y] = at(view.x, view.z);
      if (!seen(x, y, 20)) continue;
      const r = pictures ? 6 : 4.4;
      const known = !found || found.has(view.title);
      if (known) drawDot(g, x, y, r, true);
      else drawUnfound(g, x, y, r);
      marks.push({ x, y, r, title: known ? view.title : '', lookout: true });
    }
    for (const each of found?.all ?? []) {
      if (each.kind === 'lookout' || !found!.has(each.title)) continue;
      const [x, y] = at(each.x, each.z);
      if (!seen(x, y, 20)) continue;
      const r = pictures ? 5.4 : 4;
      if (each.kind === 'secret') drawFound(g, x, y, r);
      secrets.push({ x, y, r, title: each.title, paint: each.kind === 'secret' ? SECRET_PAINT : '#a5301f' });
    }
    for (const m of marks) if (!pictures && !m.lookout) taken.push([m.x - m.r, m.y - m.r, m.x + m.r, m.y + m.r]);

    const px = pictures ? 13 : 11.5;
    for (const m of marks) if (m.lookout && m.title) name(m.x, m.y, m.r + 1, m.title, px, LOOKOUT_PAINT, BESIDE);
    for (const m of secrets) name(m.x, m.y, m.r + 1, m.title, px, m.paint, BESIDE);
    // (With the whole valley on a phone there is room for the districts' names, and not for these as well.)
    if (pictures) for (const m of marks) if (!m.lookout) name(m.x, m.y, m.r + 1, m.title, px, INK, BESIDE);
    if (scale > 0.18) {
      for (const q of QUARTERS) {
        const [x, y] = at(q.x, q.z);
        if (seen(x, y, 0)) name(x, y, 0, q.title, 13, '#8a4a30', ABOUT);
      }
      for (const wild of WILDS) {
        const [x, y] = at(wild.x, wild.z);
        if (seen(x, y, 0)) name(x, y, 0, wild.title, 13, '#4c5a34', ABOUT);
      }
    }
    // (Over whatever sight was drawn there since.)
    if (marked) drawGoal(g, ...at(marked.x, marked.z), 12, marked.waits ? WAITS_PAINT : GOAL_PAINT);
    if (aim) drawGoal(g, ...at(aim.x, aim.z), 12, AIM_PAINT);
    if (going) {
      const [x, y] = at(going.x, going.z);
      g.beginPath();
      g.arc(x, y, 13, 0, 7);
      g.lineWidth = 4;
      g.strokeStyle = '#e0402c';
      g.stroke();
    }
    g.save();
    g.translate(cx, cy);
    g.rotate(-drive.heading);
    g.beginPath();
    for (const [x, y] of [[0, -11], [8, 9], [0, 4.6], [-8, 9]]) g.lineTo(x, y);
    g.closePath();
    g.lineWidth = 4;
    g.strokeStyle = '#fffaf0';
    g.stroke();
    g.fillStyle = '#e0402c';
    g.fill();
    g.restore();
  };

  return {
    el,
    get open() {
      return open || desk.waits;
    },
    show,
    mark(at) {
      marked = at;
      leads();
      goal.hidden = !at;
      home.hidden = !!at && (!!at.way || !at.waits);
      if (at) goal.innerHTML = goalSvg(at.waits ? WAITS_PAINT : GOAL_PAINT);
      anew = true;
      if (open) findWays();
    },
    roads(give) {
      roads = give((at) => {
        aimAt(at);
        // (All of it is seen, and where it begins.)
        const [xs, zs] = [Array.from(at.way.x), Array.from(at.way.z)];
        const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
        look((x0 + x1) / 2, (z0 + z1) / 2, Math.min((page.w * 0.72) / (x1 - x0 + 60), (page.h * 0.62) / (z1 - z0 + 60)));
      });
      list.prepend(roads.el);
    },
    follow: (way) => ((follows = way), void (anew = true)),
    update(dt) {
      if (!open) return slide(dt);
      measure();
      if (!stale) return;
      stale = false;
      draw();
    },
  };
}
