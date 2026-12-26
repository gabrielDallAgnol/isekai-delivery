import type { Art, IconName } from './art';
import { OLD_TOWN, WORK } from './work';
import { STANCE, STANCE_NAMES, STANDS, isFree, optionsOf, type LookName, type StanceName, type Wears } from '../car/wardrobe';
import { wantsTouch } from '../input';
import { hasPad } from '../pad';
import { Computer, COMPUTER_CSS } from './computer';
import type { AppName } from './computer';
import { DECOR, fits as canGo, fittedFrom, HEAT, KINDS, kindNamed, TROUBLE_DOCKS, yen, type Decor, type DecorName, type Job, type KindName } from './goods';
import { GAMES } from './games';
import type { Free } from './home';
import { Pins, PIN_CSS } from './pins';
import { PLACES, SPOT_NAMES, SPOTS, type PlaceName, type SpotName } from './place';
import { owns, type Save } from './save';
import { basket, GROUPS, KIT_CHOICES, kitOf, kitWorn, SHELVES, shelvesOf, sold, wornLines, type GroupName, type Line, type Picks, type Shelf } from './shop';
import { gear, Settings, SETTINGS_CSS } from './settings';
import { layOutSkin } from './skin';
import { bars, DIALS, PRESETS, same, setUp, type Dials } from './tuning';

/**
 * The garage's page: words, buttons and papers laid over the picture. It holds no rules: it shows what it is given and
 * says what was pressed (`act`).
 *
 * At home there is one bar along the bottom, and it only ever says where you are and what can be done there. From afar
 * it is three words and Drive. The car, or the room, puts pins on the picture (pins.ts); a pin goes in to that one
 * thing, and the bar becomes a single row of choices, each tried on as it is touched. The arrow at its left goes back
 * out, and the one red plate at its right is always what comes next: drive, or pay for what has been picked. The few
 * things that are more than a row (the job board, every dial of the ECU, the receipt) are sheets.
 */
export type Panel = 'computer' | 'car' | 'room' | 'settings' | 'ecu' | 'stance' | 'pay' | 'fit' | 'note' | null;
export type Side = 'looks' | 'parts' | 'feel';
export interface Showing {
  panel: Panel;
  /** Which of the car's three sides is open; and how deep: a pin on its looks and the row that is open there, or a kind of part. */
  side: Side;
  group: GroupName | null;
  shelf: Shelf;
  kind: KindName | null;
  /** On the computer: the program that is open, and the job that is being read. */
  app: AppName | null;
  peek: string | null;
  /** Where in the room, if a pin there is open. */
  place: PlaceName | null;
  spot: SpotName;
  /** Everything on the car now, paid for or not; and what else is in the basket. */
  wears: Wears;
  picks: Picks;
  /** The receipt was come to by way of Drive. */
  leaving: boolean;
  /** Everything on the car that opens stands open. */
  opens: boolean;
  /** The part being bolted on: its kind, its stage, how many nuts are tight, how far round the next is, and how many parts are still to come. */
  fit: { kind: KindName; stage: number; tight: number; turn: number; more: number } | null;
  /** How the car is handled: easy, or drift (src/car/handling.ts). */
  easy: boolean;
  /** And whether street handling is without its limit. */
  spins: boolean;
  /** A build made to be tried out: the tin can be filled for nothing. */
  trial: boolean;
  /** A paper with words on it: an errand offered in the street, the receipt at a door, the pay when it comes home. `face` is whose words they are: a picture, a name and where they are. */
  note: { title: string; rows: Array<[string, string]>; words: string; buttons: Array<[string, string]>; face?: { picture: string; called: string; at: string } } | null;
}

/** What the paper on the road shows: the money, the job in hand, and its one measure. */
export interface RoadView {
  /** In the tin at home, and in the pocket: earned on this outing and not yet brought home. */
  money: number;
  carried: number;
  job: Job | null;
  handed: boolean;
  whole: number;
  slides: number;
  most: number;
  /** A slide is being held now. */
  sliding: boolean;
  /** Hot food: seconds since it was taken. */
  seconds: number;
  /** Trouble: the worth of what has been broken that was not asked for. */
  other: number;
}

/** A picture with nothing in it, until there is one. */
const NOTHING = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** Said on the page with the three ways in, and nowhere else. */
const keysSaid = () => `<span class="keys">${hasPad() ? 'The cross chooses, A takes it, B goes back, the menu button is the job board' : 'Arrow keys choose, Enter takes it, Esc goes back, J is the job board'}</span>`;

/** Minutes and seconds, as a clock shows them. */
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** What a job pays and for what, in a line or two: on the job board before it is taken, and on an errand's card. */
export function paysFor(j: Job): string[] {
  if (j.lines) return j.lines;
  if (j.kind === 'sideways') return [`${yen(j.slide)} a clean slide, up to ${j.most ?? 4}`, `${yen(j.pays)} for arriving`];
  if (j.kind === 'clock' && j.marks) return HEAT.slice(0, 3).map((heat, i) => `${heat.name}: under ${clock(j.marks![i])}, ${yen(j.pays * heat.share)}`);
  if (j.kind === 'trouble') return [`${yen(j.pays)} when it is down`, `less ${yen(TROUBLE_DOCKS * 2)} for each barrel's worth of anything else`];
  return [`${yen(j.pays)} if whole`, ...(j.slide ? [`+${yen(j.slide)} a clean slide`] : [])];
}

const CSS = `
.g { --ink:#fbeed3; --soft:#cdb893; --red:#e4553c; --night:#1a120e; --paper:rgba(26,18,14,.93); --line:1.5px solid rgba(251,238,211,.24); --sign:"Dela Gothic One","Arial Black",sans-serif; font:500 15px/1.35 "Zen Maru Gothic","Hiragino Maru Gothic ProN",ui-rounded,ui-sans-serif,system-ui,sans-serif; color:var(--ink); }
.g button { font:inherit; color:inherit; border:0; background:none; padding:0; margin:0; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; }
.g button:focus-visible { outline:3px solid #f2b13c; outline-offset:2px; }
/* (In a row that slides an edge outside the button would be cut off.) */
#g-bar .row button:focus-visible, .g .tabs button:focus-visible, #g-pc .list button:focus-visible { outline-offset:-3px; }
.g button:disabled { cursor:default; }
.g b { font-weight:900; }
.g .num { font-variant-numeric:tabular-nums; }
.g h2, .g h3 { margin:0; font:400 18px/1.15 var(--sign); }
#g-money, #g-road .tin { border:1px solid transparent; border-image:var(--bi-tag); color:#231a16; font-family:var(--sign); font-size:16px; line-height:1.2; padding:8px 14px 10px 29px; transform:rotate(-1.4deg); }
#g-money { cursor:pointer; position:fixed; left:calc(9px + env(safe-area-inset-left)); top:calc(8px + env(safe-area-inset-top)); z-index:4; }
/* The one plate on the page: what comes next. */
.g .main { border:1px solid transparent; border-image:var(--bi-red); color:#fff1d6; font:400 17px/1.15 var(--sign); text-align:center; min-height:54px; padding:6px 24px 10px; display:block; width:100%; }
.g .main small { display:block; font:500 12.5px/1.2 "Zen Maru Gothic",sans-serif; margin-top:1px; }
.g .main:active { transform:translateY(2px); }
.g .main:disabled { border-image:var(--bi-steel); color:#23201d; }
.g .plain { display:block; width:100%; min-height:46px; padding:6px 14px; font-weight:900; text-decoration:underline; text-underline-offset:4px; text-decoration-thickness:1.5px; }
/* The bar. */
#g-bar { position:fixed; left:0; right:0; bottom:0; z-index:4; padding:22px env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); background:linear-gradient(to top,rgba(20,13,10,.96) 0,rgba(20,13,10,.9) calc(100% - 64px),rgba(20,13,10,.62) calc(100% - 26px),rgba(20,13,10,0) 100%); }
#g-bar.far, #g-bar.plainly { background:linear-gradient(to top,rgba(20,13,10,.92) 0,rgba(20,13,10,.7) 45%,rgba(20,13,10,0) 100%); }
#g-bar h2, #g-bar .far-to, #g-bar .tabs, #g-bar .one { text-shadow:0 1px 3px rgba(12,7,5,.8); }
#g-bar .head { display:flex; align-items:center; gap:4px; min-height:64px; padding:4px 10px 4px 2px; box-sizing:border-box; max-width:1100px; margin:0 auto; }
#g-bar.far .head { padding-left:8px; gap:2px; }
#g-bar .far-to { flex:1 1 0; max-width:96px; min-height:58px; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:2px; font-weight:900; font-size:13.5px; line-height:1; padding-bottom:4px; }
#g-bar .far-to img { filter:drop-shadow(0 2px 3px rgba(12,7,5,.6)); height:34px; max-width:52px; object-fit:contain; } #g-bar .far-to .wide { max-width:62px; }
#g-bar .head > .main { flex:none; width:auto; min-width:128px; margin-left:auto; }
#g-bar.far .main { font-size:19px; min-width:138px; }
#g-bar .keys { flex:1; align-self:flex-end; margin:0 24px 5px; font-size:13px; line-height:1.3; color:var(--soft); text-align:center; }
@media (max-width:899px) { #g-bar .keys { display:none; } }
/* A large window is looked at from further away than a phone is. (The pins stand where the things are, so of them only the words grow.) */
@media (min-height:940px) and (min-width:1500px) and (pointer:fine) { #g-bar, #g-money, #g-hint, #g-sheet, #g-stay, #g-gear, #g-pc .win { zoom:1.25; } #g-toast { font-size:20px; } .g #g-pins .name { font-size:15px; } .g #g-pins .word { font-size:17px; } }
#g-bar .back { flex:none; width:44px; height:52px; position:relative; } #g-bar .back::before { content:""; position:absolute; left:18px; top:19px; width:11px; height:11px; border-left:3px solid var(--ink); border-bottom:3px solid var(--ink); transform:rotate(45deg); }
#g-bar .what { flex:0 1 auto; min-width:0; } #g-bar .what h2 { white-space:nowrap; } #g-bar .what p { margin:1px 0 0; font-size:13px; line-height:1.2; color:var(--soft); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } #g-bar .what p b { color:var(--ink); }
/* Words to turn between: the chosen one is underlined in red. */
.g .tabs { display:flex; gap:2px; overflow-x:auto; touch-action:pan-x; scrollbar-width:none; } .g .tabs::-webkit-scrollbar { display:none; }
.g .tabs button { flex:none; min-height:44px; padding:0 10px; font-weight:900; font-size:14.5px; color:var(--soft); position:relative; } .g .tabs .on { color:var(--ink); } .g .tabs .on::after { content:""; position:absolute; left:9px; right:9px; bottom:7px; height:3px; background:var(--red); }
#g-bar .head .tabs { flex:1 1 auto; min-width:0; margin-left:10px; }
#g-bar .sides button { font:400 16px/1 var(--sign); }
/* The row of choices. */
#g-bar .row { display:flex; gap:4px; overflow-x:auto; overscroll-behavior-x:contain; touch-action:pan-x; scrollbar-width:none; padding:2px 12px 10px; max-width:1100px; margin:0 auto; box-sizing:border-box; } #g-bar .row::-webkit-scrollbar { display:none; }
#g-bar .one { flex:none; position:relative; width:92px; min-height:98px; padding:5px 4px 6px; box-sizing:border-box; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:2px; text-align:center; font-weight:900; font-size:12.5px; line-height:1.12; border-radius:4px; }
#g-bar .one img { height:46px; max-width:82px; object-fit:contain; margin:auto 0 2px; } #g-bar .one .shot { width:86px; height:56px; max-width:none; object-fit:cover; } .g img[data-photo] { border-radius:4px; } #g-bar .one img:not(.shot) { background:radial-gradient(closest-side,rgba(255,224,168,.3),transparent); }
#g-bar .one em { font:500 12px/1.1 "Zen Maru Gothic",sans-serif; color:var(--soft); font-variant-numeric:tabular-nums; } #g-bar .one em.gain { color:#a6d68f; font-weight:900; }
#g-bar .one em.price.dear { opacity:.5; }
#g-bar .one.on { box-shadow:inset 0 0 0 2px var(--ink); } #g-bar .one.pick { box-shadow:inset 0 0 0 2px var(--red); } #g-bar .one.pick em.price { color:#ffab8f; font-weight:900; }
#g-bar .one:disabled { opacity:.5; }
#g-bar .one.word { width:auto; min-width:104px; max-width:176px; padding:9px 12px; align-items:flex-start; justify-content:flex-start; text-align:left; font-size:14.5px; } #g-bar .one.word em { font-size:12.5px; line-height:1.25; } #g-bar .one.word .price { margin-top:auto; }
#g-bar .one .none { width:26px; height:26px; margin:auto; border-radius:50%; border:2px solid var(--soft); position:relative; } #g-bar .one .none::after { content:""; position:absolute; left:12px; top:-2px; height:30px; width:2px; background:var(--soft); transform:rotate(45deg); }
#g-bar .asis { width:40px; height:40px; margin:auto 0 3px; border-radius:50%; border:9px solid #37343a; background:radial-gradient(circle,#8b9095 0 18%,#c9cdcf 20% 100%); box-sizing:border-box; }
#g-bar .dabs { display:grid; grid-auto-flow:column; grid-template-rows:repeat(2,44px); grid-auto-columns:46px; gap:3px 2px; justify-content:start; min-height:91px; } #g-bar .dabs button { width:44px; height:44px; position:relative; }
#g-bar .dabs i { position:absolute; inset:5px; border-radius:50%; border:var(--line); } #g-bar .dabs .on i { box-shadow:0 0 0 2.5px var(--night),0 0 0 5px var(--ink); } #g-bar .dabs .pick i { box-shadow:0 0 0 2.5px var(--night),0 0 0 5px var(--red); }
@media (min-aspect-ratio:1/1) { #g-bar.deep .head { min-height:52px; } #g-bar.deep .main { min-height:48px; padding-top:4px; padding-bottom:8px; } #g-bar.deep .back { height:46px; } #g-bar.deep .back::before { top:16px; } }
@media (max-aspect-ratio:1/1) { #g-bar.deep .head.many { flex-wrap:wrap; } #g-bar.deep .what { flex:1 1 0; } #g-bar.deep .what p { white-space:normal; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; } #g-bar.deep .head.many .tabs { order:3; flex:1 0 100%; margin:-4px 0 -2px 2px; } #g-bar.deep .head > .main { min-width:112px; font-size:15px; padding:5px 18px 9px; } }
@media (max-width:480px) { #g-bar .sides { margin-left:2px!important; } #g-bar .sides button { padding:0 7px; font-size:15px; } #g-bar .sides button::after { left:6px!important; right:6px!important; } #g-bar .sides + .main { min-width:0; font-size:15px; padding:5px 15px 9px; } #g-bar .sides + .main .n { display:none; } }
@media (max-width:374px) { #g-bar .sides button { padding:0 5px; font-size:14px; } #g-bar .sides button::after { left:4px!important; right:4px!important; } }
#g-hint { position:fixed; left:50%; transform:translateX(-50%); bottom:calc(80px + env(safe-area-inset-bottom)); z-index:4; white-space:nowrap; background:var(--paper); border:var(--line); border-radius:3px; font-weight:900; font-size:14px; padding:8px 13px 9px; pointer-events:none; } #g-hint.top { bottom:auto; top:calc(66px + env(safe-area-inset-top)); }
/* A sheet: more than a row can hold. */
#g-sheet { position:fixed; left:0; right:0; bottom:0; z-index:6; max-height:min(66vh,560px); background:var(--paper); border-top:var(--line); display:flex; flex-direction:column; }
#g-sheet header { flex:none; display:flex; align-items:center; gap:8px; padding:4px 6px 0 18px; min-height:48px; } #g-sheet header h2 { flex:1; }
#g-sheet .shut { flex:none; width:46px; height:46px; position:relative; font-size:0; } #g-sheet .shut::before, #g-sheet .shut::after { content:""; position:absolute; left:14px; top:21.5px; width:18px; height:3px; background:currentColor; transform:rotate(45deg); } #g-sheet .shut::after { transform:rotate(-45deg); }
#g-sheet .in { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:4px 18px 14px; } #g-sheet .in:last-child { padding-bottom:calc(14px + env(safe-area-inset-bottom)); }
#g-sheet .foot { flex:none; padding:8px 18px calc(12px + env(safe-area-inset-bottom)); display:flex; flex-direction:column; gap:2px; }
@media (min-aspect-ratio:1/1) {
  #g-sheet { left:auto; top:0; width:min(360px,48vw); max-height:none; border-top:0; border-left:var(--line); padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 0; }
  #g-sheet .foot.two { flex-direction:row; }
}
/* The receipt. */
#g-sheet .lines { list-style:none; margin:0; padding:0; } #g-sheet .lines li { display:grid; grid-template-columns:46px 1fr auto 40px; gap:8px; align-items:center; min-height:54px; border-bottom:1.5px dashed rgba(251,238,211,.2); }
#g-sheet .lines img { width:46px; height:42px; object-fit:contain; } #g-sheet .lines .dab { width:30px; height:30px; margin:0 8px; border-radius:50%; border:var(--line); box-sizing:border-box; }
#g-sheet .lines b { display:block; font-size:14.5px; line-height:1.15; } #g-sheet .lines span { font-size:12.5px; color:var(--soft); line-height:1.2; } #g-sheet .lines .num { font-weight:900; font-size:14.5px; color:var(--ink); }
#g-sheet .lines .off { width:40px; height:46px; position:relative; } #g-sheet .lines .off::before, #g-sheet .lines .off::after { content:""; position:absolute; left:13px; top:22px; width:14px; height:2px; background:var(--soft); transform:rotate(45deg); } #g-sheet .lines .off::after { transform:rotate(-45deg); }
#g-sheet .sum { display:grid; grid-template-columns:1fr auto; gap:2px 12px; margin-bottom:8px; font-size:13.5px; color:var(--soft); } #g-sheet .sum span:nth-child(even) { text-align:right; } #g-sheet .sum .all { font:400 21px/1.3 var(--sign); color:var(--ink); } #g-sheet .sum .short { color:#ffab8f; font-weight:900; }
/* Bolting on. */
.g .bolts { display:flex; gap:14px; align-items:center; justify-content:center; }
#g-hold { flex:none; width:178px; height:178px; border-radius:50%; touch-action:none; user-select:none; -webkit-user-select:none; }
#g-hold svg { width:100%; height:100%; display:block; pointer-events:none; }
.g .bolts div { max-width:150px; font-size:14px; color:var(--soft); } #g-turns { font:400 18px/1.1 var(--sign); margin:0 0 6px; color:var(--ink); }
@media (min-aspect-ratio:1/1) { .g .bolts { flex-direction:column; text-align:center; gap:8px; } .g .bolts div { max-width:none; } }
/* The ECU: a steel box with its lid off. */
#g-sheet.ecu { --soft:#c6ccc2; background:none; border:1px solid transparent; border-image:var(--bi-box); padding:21px 21px 20px; box-sizing:border-box; color:#ece6d4; height:min(60vh,500px); } #g-sheet.ecu .in { padding:4px 12px 12px; } #g-sheet.ecu .in, #g-sheet.ecu header { background:rgba(14,20,19,.6); } #g-sheet.ecu header { padding:0 0 0 12px; border-bottom:1.5px solid rgba(8,10,10,.8); }
@media (min-aspect-ratio:1/1) { #g-sheet.ecu { height:auto; right:env(safe-area-inset-right); } }
.ecu .tabs { margin:0 -12px; padding:0 4px; } .ecu .tabs .on { color:#f2b13c; } .ecu .tabs .on::after { background:#f2b13c; }
.ecu .says { color:#d3d4c8; margin:4px 0 10px; font-size:13.5px; }
.g .bars { display:grid; grid-template-columns:auto 1fr auto 1fr; gap:4px 10px; align-items:center; font-size:12.5px; font-weight:900; margin:0 0 8px; }
.g .bars i { display:block; position:relative; height:9px; border-radius:2px; border:1.5px solid #0a0d0d; box-sizing:border-box; background:#1a2122; overflow:hidden; } .g .bars i b { position:absolute; left:0; top:0; bottom:0; background:#f2b13c; } .g .bars i::after { content:""; position:absolute; top:0; bottom:0; left:40%; width:2px; background:rgba(255,255,255,.45); }
.ecu h3 { margin:16px 0 0; font-size:15px; }
.g .dial { display:block; padding:7px 0 5px; } .g .dial.idle { opacity:.45; } .g .dial .t { display:flex; justify-content:space-between; font-weight:900; font-size:14.5px; } .g .dial output { font-variant-numeric:tabular-nums; min-width:2.6em; text-align:right; }
.g .dial .e { display:flex; justify-content:space-between; font-size:12.5px; color:var(--soft); }
.g .dial input { -webkit-appearance:none; appearance:none; width:100%; height:40px; margin:0; background:none; touch-action:pan-y; display:block; cursor:pointer; }
.g .dial input::-webkit-slider-runnable-track { height:7px; border-radius:3px; box-shadow:0 0 0 1.5px #14110f; background:linear-gradient(90deg,transparent calc(var(--o) - 1.5px),var(--mark) calc(var(--o) - 1.5px) calc(var(--o) + 1.5px),transparent calc(var(--o) + 1.5px)),var(--track); }
.g .dial input::-moz-range-track { height:7px; border-radius:3px; box-shadow:0 0 0 1.5px #14110f; background:linear-gradient(90deg,transparent calc(var(--o) - 1.5px),var(--mark) calc(var(--o) - 1.5px) calc(var(--o) + 1.5px),transparent calc(var(--o) + 1.5px)),var(--track); }
.g .dial input::-webkit-slider-thumb { -webkit-appearance:none; width:28px; height:30px; margin-top:-12px; border-radius:4px; background:linear-gradient(90deg,transparent 46%,#fff1d6 46% 54%,transparent 54%),var(--thumb); border:1.5px solid #14110f; }
.g .dial input::-moz-range-thumb { width:25px; height:27px; border-radius:4px; background:linear-gradient(90deg,transparent 46%,#fff1d6 46% 54%,transparent 54%),var(--thumb); border:1.5px solid #14110f; }
.g { --track:#4a3a2e; --mark:#fbeed3; --thumb:#c8412f; } #g-sheet.ecu { --track:#1a2122; --mark:#e9e4d4; --thumb:#d9972c; }
.g .own { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-top:6px; } .g .own div { display:flex; flex-direction:column; } .g .own button { min-height:44px; font-size:14px; font-weight:900; } .g .own .on { color:#f2b13c; } .g .own button:disabled { opacity:.5; } .g .own button + button { font-weight:500; text-decoration:underline; text-underline-offset:3px; }
.g table { width:100%; border-collapse:collapse; } .g td { padding:7px 0; border-bottom:1.5px dashed rgba(251,238,211,.2); } .g td:last-child { text-align:right; font-weight:900; font-variant-numeric:tabular-nums; } .g tr:last-child td { font-size:17px; font-weight:900; border-bottom:0; }
/* On the road. */
#g-road { position:fixed; left:calc(8px + env(safe-area-inset-left)); right:calc(8px + env(safe-area-inset-right)); top:calc(8px + env(safe-area-inset-top)); z-index:4; display:flex; align-items:flex-start; justify-content:space-between; gap:8px; pointer-events:none; }
#g-road .left { display:flex; flex-direction:column; align-items:flex-start; gap:5px; min-width:0; }
#g-road .tin { position:relative; }
#g-road .tin small { font-size:12.5px; color:#2f6a4c; margin-left:7px; }
#g-road .slip { background:var(--paper); border:var(--line); border-radius:3px; padding:8px 11px 10px; width:204px; max-width:calc(100vw - 118px); box-sizing:border-box; }
#g-road .slip .tag { display:inline-block; background:var(--ink); color:#231a16; font-weight:900; font-size:10.5px; letter-spacing:.05em; padding:2px 6px; border-radius:2px; vertical-align:2px; margin-right:6px; }
#g-road .slip b { font-size:15px; line-height:1.2; } #g-road .slip .who { font-size:12.5px; color:var(--soft); line-height:1.25; margin:1px 0 0; }
#g-road .meter { height:9px; background:#3d2f26; border:var(--line); box-sizing:border-box; border-radius:2px; margin:6px 0 0; overflow:hidden; } #g-road .meter i { display:block; height:100%; background:#2f6a4c; }
#g-road .row { display:flex; justify-content:space-between; align-items:baseline; gap:8px; font-size:12.5px; margin-top:4px; } #g-road .row .num { font-weight:900; }
#g-road .marks { display:flex; gap:5px; align-items:center; margin-top:7px; } #g-road .marks i { width:11px; height:11px; transform:rotate(45deg); border:2px solid var(--ink); margin-right:3px; } #g-road .marks i.on { background:var(--red); border-color:var(--red); } #g-road .marks i.now { background:#f2b13c; }
#g-road .marks.few i { width:8px; height:8px; border-width:1.5px; }
#g-road .time { font:400 24px/1 var(--sign); font-variant-numeric:tabular-nums; margin-top:6px; } #g-road .time small { display:block; font:900 12px/1.2 "Zen Maru Gothic",sans-serif; margin-top:4px; color:var(--soft); }
#g-road .side { display:flex; flex-direction:column; gap:5px; pointer-events:auto; } #g-road .side button, #g-stay { min-height:44px; min-width:82px; padding:4px 12px 5px; background:var(--paper); border:var(--line); border-radius:3px; font-weight:900; font-size:13.5px; }
#g-stay { position:fixed; right:calc(10px + env(safe-area-inset-right)); top:calc(8px + env(safe-area-inset-top)); z-index:4; }
#g-road #trouble { margin:1px 0 0 2px; }
/* Whose words a paper's are. */
.g .face { display:flex; gap:12px; align-items:center; margin:0 0 9px; } .g .face img { width:60px; height:60px; flex:none; border:var(--line); border-radius:3px; background:#e3d3ae; object-fit:cover; }
.g .face b { display:block; font-size:17px; line-height:1.2; } .g .face span { color:var(--soft); font-size:13px; line-height:1.25; display:block; }
.g .said { margin:0 0 9px; font-size:15.5px; line-height:1.4; }
@media (max-height:699px) { #g-sheet.note { max-height:min(78vh,500px); } }
@media (min-aspect-ratio:1/1) { #g-sheet.note { max-height:none; } }
#g-toast { position:fixed; left:50%; top:max(22%, calc(168px + env(safe-area-inset-top))); transform:translateX(-50%); z-index:7; border:1px solid transparent; border-image:var(--bi-brush); color:#fff1d6; font-weight:900; font-size:16.5px; line-height:1.2; padding:11px 32px 13px; white-space:nowrap; max-width:92vw; box-sizing:border-box; overflow:hidden; text-overflow:ellipsis; pointer-events:none; }
#g-toast.good { border-image:var(--bi-brush_red); }
body.at-home #g-toast { top:calc(64px + env(safe-area-inset-top)); }
/* (Over all there is on the page: the buttons go and come with the picture.) */
#g-black { position:fixed; inset:0; background:#000; z-index:60; pointer-events:none; display:none; }
body.at-home #pedals { display:none!important; }
${PIN_CSS}
${COMPUTER_CSS}
${SETTINGS_CSS}
`;

/** Where a thing comes from that is not sold in the room: given with a job, won at a game, or on the computer's market. */
const elsewhereGot = (d: Decor): string | null => (d.from ? `Gift: ${WORK.find((j) => j.keepsake === d.name)!.tag.toLowerCase()} job` : d.wins ? `Prize: ${GAMES[d.wins].title}` : d.rare ? 'On the computer' : null);

/** A dab of a colour, as CSS has it. */
function dabOf(look: LookName, name: string): string {
  const { hex } = optionsOf(look).find((o) => o.name === name)!;
  const c = `#${(hex ?? 0x2b2623).toString(16).padStart(6, '0')}`;
  if (hex === undefined) return 'linear-gradient(135deg,#f3e8cf 46%,#231a16 47% 53%,#f3e8cf 54%)';
  if (look === 'metal' && name === 'silver') return '#b9bec2';
  if (look !== 'neon') return c;
  return name === 'gate' ? 'radial-gradient(circle at 30% 30%,#ff4a2a,#2f8cff)' : `radial-gradient(circle,#fff 0 12%,${c} 42%,${c}66 100%),#231a16`;
}

export class Ui {
  private root = document.createElement('div');
  private money = document.createElement('div');
  private bar = document.createElement('div');
  private hint = document.createElement('div');
  readonly pins = new Pins();
  readonly computer: Computer;
  /** The card behind the small wheel (settings.ts). */
  readonly settings: Settings;
  private sheet = document.createElement('div');
  private road = document.createElement('div');
  /** The left of the paper on the road: whatever else belongs under the job is put in here. */
  readonly roadLeft = document.createElement('div');
  private roadTin = document.createElement('div');
  private roadSlip = document.createElement('div');
  /** Everything that is on the page: for whatever else is laid over the picture. */
  get page(): HTMLElement {
    return this.root;
  }
  private toast = document.createElement('div');
  private black = document.createElement('div');
  private images = new Map<string, string>();
  private toastFor = 0;
  private roadSaid = '';
  private turned: SVGElement | null = null;
  /** Small pictures that are not on a sheet, or not yet: the car itself, the computer. */
  private icons = new Map<string, string>();

  constructor(
    private art: Art,
    private act: (what: string, with_: string) => void,
    hold: (down: boolean) => void,
    /** A photograph of a thing on this car: at once if there is one, or nothing now and `developed` later. */
    private photo: (shelf: Shelf, option: string) => string
  ) {
    void layOutSkin(this.art.frames);
    this.settings = new Settings(() => act('set', ''), (words, good) => this.say(words, good, 2.6));
    this.computer = new Computer(art, (name) => this.image('decor', name), paysFor, act);
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.root.className = 'g';
    this.money.id = 'g-money';
    this.money.dataset.act = 'tin';
    this.money.className = 'num';
    this.bar.id = 'g-bar';
    this.hint.id = 'g-hint';
    this.sheet.id = 'g-sheet';
    this.road.id = 'g-road';
    this.toast.id = 'g-toast';
    this.black.id = 'g-black';
    this.toast.setAttribute('role', 'status');
    this.toast.style.display = 'none';
    // The paper on the road: the money and the job (written again when they change), the trouble marks under them
    // (whoever makes them hands them over: `roadLeft`), and three buttons, which are made once.
    this.roadTin.className = 'tin num';
    this.roadLeft.className = 'left';
    this.roadLeft.append(this.roadTin, this.roadSlip);
    const side = document.createElement('div');
    side.className = 'side';
    side.innerHTML = '<button data-act="open" data-with="ecu">ECU</button><button data-act="home">Go home</button><button data-act="unstick">Back on road</button>';
    this.road.append(this.roadLeft, side);
    this.root.append(this.black, this.pins.el, this.money, this.hint, this.bar, this.sheet, this.computer.el, this.road, this.toast);
    // (A mouse has no thumb to slide a row with: its wheel does it.)
    this.bar.addEventListener('wheel', (e) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>('.row, .tabs');
      if (row && Math.abs(e.deltaY) > Math.abs(e.deltaX)) row.scrollLeft += e.deltaY;
    }, { passive: true });
    document.body.appendChild(this.root);
    // A phone sends a click only for a lone finger's tap, and this is driven with two thumbs: while one steers or
    // holds a pedal, the other's tap is a touch that goes down and comes up and nothing more. So a touch that comes
    // up on the button it went down on acts there and then, and the click a lone tap sends after it is let go by.
    const taps = new Map<number, string>();
    const named = (b: HTMLElement) => `${b.dataset.act}/${b.dataset.with ?? ''}`;
    let tapped = -1000;
    this.root.addEventListener('pointerdown', (e) => {
      const b = e.pointerType === 'touch' && (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (b) taps.set(e.pointerId, named(b));
    });
    this.root.addEventListener('pointerup', (e) => {
      const went = taps.get(e.pointerId);
      taps.delete(e.pointerId);
      // (A touch stays with what it went down on wherever it slides to: what is under it now has to be asked.)
      const b = went && document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-act]');
      if (!b || named(b) !== went || (b as HTMLButtonElement).disabled) return;
      try {
        this.act(b.dataset.act!, b.dataset.with ?? '');
      } finally {
        tapped = performance.now();
      }
    });
    // (A thumb that scrolls a paper ends so, and was not a tap.)
    this.root.addEventListener('pointercancel', (e) => taps.delete(e.pointerId));
    this.root.addEventListener('click', (e) => {
      if (performance.now() - tapped < 500) return;
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (b && !(b as HTMLButtonElement).disabled) this.act(b.dataset.act!, b.dataset.with ?? '');
    });
    // A dial goes round under the thumb: the paper is not drawn again until it is let go.
    this.root.addEventListener('input', (e) => {
      const { dial, stance } = (e.target as HTMLInputElement).dataset;
      if (dial || stance) this.act(dial ? 'dial' : 'stance', `${dial ?? stance}:${(e.target as HTMLInputElement).value}`);
    });
    this.root.addEventListener('change', (e) => {
      const { dial, stance } = (e.target as HTMLInputElement).dataset;
      if (dial || stance) this.act('kept', '');
    });
    // Holding the spanner: down anywhere on the bolts, up anywhere at all.
    this.root.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('#g-hold')) (e.preventDefault(), hold(true));
    });
    this.root.addEventListener('contextmenu', (e) => !(e.target as HTMLElement).closest('textarea') && e.preventDefault());
    for (const end of ['pointerup', 'pointercancel', 'blur']) addEventListener(end, () => hold(false));
    this.root.addEventListener('keydown', (e) => {
      if (['Space', 'Enter'].includes(e.code) && (e.target as HTMLElement).id === 'g-hold') (e.preventDefault(), hold(true));
    });
    addEventListener('keyup', (e) => ['Space', 'Enter'].includes(e.code) && hold(false));
  }

  private image(kind: 'parts' | 'wheels' | 'decor', name: string): string {
    const key = `${kind}/${name}`;
    let url = this.images.get(key);
    if (!url) {
      const from = (this.art[kind] as Map<string, HTMLCanvasElement>).get(name);
      if (!from) return '';
      const small = document.createElement('canvas');
      const scale = Math.min(1, 200 / Math.max(from.width, from.height));
      small.width = Math.max(1, Math.round(from.width * scale));
      small.height = Math.max(1, Math.round(from.height * scale));
      small.getContext('2d')!.drawImage(from, 0, 0, small.width, small.height);
      this.images.set(key, (url = small.toDataURL()));
    }
    return url;
  }

  /** One of the page's own small pictures. What has been drawn for it goes before anything made here. */
  private icon(name: string): string {
    const drawn = this.art.icons.get(name as IconName);
    if (drawn && !this.icons.has(name)) this.setIcon(name, drawn);
    return `<img data-icon="${name}" src="${this.icons.get(name) ?? NOTHING}" alt="">`;
  }
  /** Give it one (the car as it now is, photographed), unless it has been drawn. */
  setIcon(name: string, from: HTMLCanvasElement): void {
    const drawn = this.art.icons.get(name as IconName);
    const of = drawn ?? from;
    const small = document.createElement('canvas');
    const scale = Math.min(1, 220 / Math.max(of.width, of.height));
    small.width = Math.max(1, Math.round(of.width * scale));
    small.height = Math.max(1, Math.round(of.height * scale));
    small.getContext('2d')!.drawImage(of, 0, 0, small.width, small.height);
    const url = small.toDataURL();
    this.icons.set(name, url);
    this.root.querySelectorAll<HTMLImageElement>(`img[data-icon="${name}"]`).forEach((img) => (img.src = url));
  }

  /** What part of the page is left for the picture. */
  free(): Free {
    const all = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (this.sheet.style.display !== 'none') {
      const at = this.sheet.getBoundingClientRect();
      return innerWidth >= innerHeight ? { ...all, right: at.left } : { ...all, bottom: at.top };
    }
    return this.bar.style.display === 'none' ? all : { ...all, bottom: this.bar.getBoundingClientRect().top };
  }

  veil(dark: number): void {
    this.black.style.display = dark > 0.002 ? 'block' : 'none';
    this.black.style.opacity = String(dark);
  }

  say(words: string, good = false, seconds = 1.8): void {
    this.toast.textContent = words;
    this.toast.className = good ? 'good' : '';
    this.toast.style.display = 'block';
    this.toastFor = seconds;
  }
  /** Whether nothing is being said. */
  get quiet(): boolean {
    return this.toastFor <= 0;
  }
  /** Nothing more of what was last said. */
  hush(): void {
    this.toastFor = 0;
    this.toast.style.display = 'none';
  }
  step(dt: number): void {
    if (this.toastFor > 0 && (this.toastFor -= dt) <= 0) this.toast.style.display = 'none';
  }

  /** Everything at home. `mode` says whether the car is standing, leaving, or away. */
  show(mode: 'home' | 'leaving' | 'road', save: Save, s: Showing, hint: string): void {
    this.money.style.display = mode === 'road' ? 'none' : 'block';
    this.money.textContent = yen(save.money);
    this.road.style.display = OLD_TOWN && mode === 'road' && !s.panel ? 'flex' : 'none';
    this.hint.style.display = hint ? 'block' : 'none';
    this.hint.textContent = hint;
    this.hint.className = mode === 'leaving' ? 'top' : '';
    this.root.querySelectorAll('#g-stay, #g-gear').forEach((b) => b.remove());
    if (mode === 'home' && !s.panel) this.root.insertAdjacentHTML('beforeend', gear());
    // (One word at the top right, when there is one: to stay after all, or to throw the whole car open.)
    const top = mode === 'leaving' ? ['stay', '', 'Stay'] : mode === 'home' && s.panel === 'car' && !s.group && !s.kind && s.side !== 'feel' ? ['swing', 'all', s.opens ? 'Shut her up' : 'Open her up'] : null;
    if (top) this.root.insertAdjacentHTML('beforeend', `<button data-act="${top[0]}" data-with="${top[1]}" id="g-stay">${top[2]}</button>`);

    // ---- The bar, when there is no sheet.
    const { bar, sheet } = this;
    const inBar = mode === 'home' && (!s.panel || s.panel === 'car' || s.panel === 'room');
    bar.style.display = inBar ? 'block' : 'none';
    if (inBar) {
      const page = `${s.panel}/${s.side}/${s.group ?? s.kind ?? s.place}/${s.group ? s.shelf : s.place ? s.spot : ''}`;
      const same = bar.dataset.page === page;
      const at = [...bar.querySelectorAll('.row, .tabs')].map((r) => r.scrollLeft);
      bar.dataset.page = page;
      const [cls, html] = this.barOf(save, s);
      bar.className = cls;
      bar.innerHTML = html;
      for (const [i, row] of [...bar.querySelectorAll<HTMLElement>('.row, .tabs')].entries()) {
        if (same) row.scrollLeft = at[i] ?? 0;
        // (Come to afresh, a row begins where what is chosen can be seen.)
        const on = row.querySelector<HTMLElement>('.pick, .on');
        const [left, right] = on ? [on.offsetLeft - row.offsetLeft, on.offsetLeft - row.offsetLeft + on.offsetWidth] : [0, 0];
        if (on && (left < row.scrollLeft || right > row.scrollLeft + row.clientWidth)) row.scrollLeft = left - Math.max(16, (row.clientWidth - on.offsetWidth) / 2);
      }
    }

    // ---- A sheet.
    if (mode === 'home' && s.panel === 'computer') this.computer.show(save, s);
    else this.computer.hide();
    const sheetUp = !!s.panel && !inBar && s.panel !== 'computer';
    const kept = sheet.dataset.page === s.panel ? (sheet.querySelector('.in')?.scrollTop ?? 0) : 0;
    const tabsAt = sheet.querySelector('.tabs')?.scrollLeft ?? 0;
    sheet.dataset.page = s.panel ?? '';
    sheet.style.display = sheetUp ? 'flex' : 'none';
    sheet.className = s.panel === 'ecu' ? 'ecu' : s.panel === 'note' ? 'note' : '';
    this.middle();
    if (!sheetUp) return;
    if (s.panel === 'settings') return this.settings.into(sheet);
    const [title, body, foot] = this.panel(save, s);
    sheet.innerHTML = `<header><h2>${title}</h2>${s.panel === 'note' || s.panel === 'fit' ? '' : '<button class="shut" data-act="back" aria-label="Close"></button>'}</header><div class="in">${body}</div>${foot ? `<div class="foot ${s.panel === 'note' ? 'two' : ''}">${foot}</div>` : ''}`;
    sheet.querySelector('.in')!.scrollTop = kept;
    if (tabsAt) sheet.querySelector('.tabs')!.scrollLeft = tabsAt;
    this.turned = sheet.querySelector('#g-hold svg');
    if (s.fit) this.turn(s.fit);
    this.middle();
  }

  /** Words that pass stand over the middle of the picture, and not over a sheet beside it. */
  private middle(): void {
    const { left, right } = this.free();
    this.toast.style.left = `${(left + right) / 2}px`;
    this.toast.style.maxWidth = `${(right - left) * 0.94}px`;
  }

  /** What the bar says: its class, and what is in it. */
  private barOf(save: Save, s: Showing): [string, string] {
    /** (What there is no money for yet is seen to be so before it is pressed: it can be tried all the same.) */
    const price = (of: number, his: boolean) => `price${!his && of > save.money ? ' dear' : ''}`;
    const { lines, sum } = basket(save, s.wears, s.picks);
    const pay = lines.length ? `<button class="main num" data-act="pay">Checkout<small><span class="n">${lines.length} thing${lines.length > 1 ? 's' : ''}, </span>${yen(sum)}</small></button>` : '';
    if (!s.panel) {
      const job = WORK.find((j) => j.name === save.job);
      const to = (act: string, words: string, icon: string, wide = '') => `<button class="far-to" data-act="open" data-with="${act}"><span>${this.icon(icon).replace('<img', `<img class="${wide}"`)}</span>${words}</button>`;
      return ['far', `<div class="head">${to('computer', 'Computer', 'jobs')}${to('car', 'Car', 'car', 'wide')}${to('room', 'Garage', 'room')}${wantsTouch() ? '' : keysSaid()}<button class="main" data-act="out">Drive<small>${lines.length ? `${lines.length} not paid for` : job ? job.load || job.title : 'No load'}</small></button></div>`];
    }
    const back = '<button class="back" data-act="back" aria-label="Back"></button>';
    const tabs = (list: Array<[string, string, string]>, on: string, cls = '') => (list.length > 1 ? `<div class="tabs ${cls}">${list.map(([act, name, title]) => `<button class="${name === on ? 'on' : ''}" data-act="${act}" data-with="${name}" aria-pressed="${name === on}">${title}</button>`).join('')}</div>` : '');
    const deep = (title: string, says: string, among: string, row: string) => ['deep', `<div class="head ${among ? 'many' : ''}">${back}<div class="what"><h2>${title}</h2>${says ? `<p>${says}</p>` : ''}</div>${among}${pay}</div>${row}`] as [string, string];

    if (s.panel === 'room') {
      const place = PLACES.find((p) => p.name === s.place);
      if (!place) return ['plainly', `<div class="head">${back}<div class="what"><h2>Garage</h2><p>${innerWidth < innerHeight ? 'Slide along, and tap a place' : 'Tap a place'}</p></div>${pay}</div>`];
      const here = s.picks.hung[s.spot] ?? save.hung[s.spot] ?? null;
      // (What has no picture yet is not for sale; and what is only given, won or sold elsewhere stands at the end of the row, faint, until it is his.)
      const fits = DECOR.filter((d) => this.art.known.has(d.name) && canGo(d, s.spot));
      const mine = (name: DecorName) => save.decor.includes(name);
      fits.sort((a, b) => Number(!!elsewhereGot(a) && !mine(a.name)) - Number(!!elsewhereGot(b) && !mine(b.name)) || Number(mine(b.name)) - Number(mine(a.name)));
      const chosen = DECOR.find((d) => d.name === here);
      const elsewhere = (name: DecorName) => SPOT_NAMES.some((n) => n !== s.spot && (s.picks.hung[n] ?? save.hung[n]) === name);
      const row = `<div class="row"><button class="one ${here ? '' : 'on'}" data-act="decor" data-with=""><span class="none"></span>Nothing<em>&nbsp;</em></button>${fits
        .map((d) => `<button class="one ${here === d.name ? (mine(d.name) ? 'on' : 'pick') : ''}" data-act="decor" data-with="${d.name}" ${elsewhereGot(d) && !mine(d.name) ? 'disabled' : ''}><img src="${this.image('decor', d.name)}" alt="">${d.title}<em class="${price(d.price ?? 0, mine(d.name) || !!elsewhereGot(d))}">${mine(d.name) ? (elsewhere(d.name) ? 'Yours, elsewhere' : 'Yours') : elsewhereGot(d) ?? yen(d.price!)}</em></button>`)
        .join('')}</div>`;
      return deep(place.title, chosen ? `<b>${chosen.title}</b>` : 'Nothing here yet', tabs(place.spots.map((n) => ['spot', n, SPOTS[n].tab ?? SPOTS[n].says]), s.spot), row);
    }

    // The car: its three sides, each with pins; then one thing.
    const car = save.cars[save.car]!;
    const kind = s.side === 'parts' ? kindNamed(s.kind) : undefined;
    const group = s.side === 'looks' ? GROUPS.find((g) => g.name === s.group) : undefined;
    const sides = `<div class="tabs sides">${([['looks', 'Looks'], ['parts', 'Parts'], ['feel', 'ECU']] as const).map(([n, t]) => `<button class="${s.side === n ? 'on' : ''}" data-act="side" data-with="${n}" aria-pressed="${s.side === n}">${t}</button>`).join('')}</div>`;
    if (kind) {
      const on = s.picks.parts[kind.name] ?? car.fitted[kind.name] ?? 0;
      const best = car.bought[kind.name] ?? 0;
      const now = bars(setUp(fittedFrom(car.fitted), car.dials));
      const gains = (stage: number) => {
        // (A burst is not a bar: it is said as how long it lasts and how much faster it goes.)
        const burst = stage ? kind.stages[stage - 1].nitro : undefined;
        if (burst) return `<em class="gain">${burst.lasts} s burst<br>Top speed +${Math.round((burst.reach - 1) * 100)}%</em>`;
        const then = bars(setUp(fittedFrom({ ...car.fitted, [kind.name]: stage }), car.dials));
        const by = then.map(([name, v], i) => [name, Math.round((v / now[i][1] - 1) * 100)] as const).filter(([, d]) => Math.abs(d) > 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 2);
        return by.length ? `<em class="${by[0][1] > 0 ? 'gain' : ''}">${by.map(([name, d]) => `${name} ${d > 0 ? '+' : '&minus;'}${Math.abs(d)}%`).join('<br>')}</em>` : '';
      };
      const says = (stage: number) => ((car.fitted[kind.name] ?? 0) === stage ? 'On the car' : stage <= best ? (stage ? 'Yours' : 'Free') : yen(kind.stages[stage - 1].price));
      return deep(kind.title, on ? kind.stages[on - 1].says : kind.stock, '', `<div class="row">${[0, 1, 2, 3].map((n) => `<button class="one word ${n === on ? (n <= best ? 'on' : 'pick') : ''}" data-act="stage" data-with="${n}">${n ? kind.stages[n - 1].title : 'As it came'}${gains(n)}<em class="${price(n ? kind.stages[n - 1].price : 0, n <= best)}">${says(n)}</em></button>`).join('')}</div>`);
    }
    if (s.side === 'feel') {
      const preset = PRESETS.find((p) => same(p.dials, car.dials));
      const own = car.setups.flatMap((d, i) => (d ? [`<button class="one word ${same(d, car.dials) && !preset ? 'on' : ''}" data-act="recall" data-with="${i}">Setup ${i + 1}<em>Your own</em></button>`] : []));
      return ['deep', `<div class="head">${back}${sides}${pay}</div><div class="row">${PRESETS.map((p) => `<button class="one word ${p === preset ? 'on' : ''}" data-act="preset" data-with="${p.name}">${p.title}<em>${p.says}</em></button>`).join('')}${own.join('')}<button class="one word" data-act="open" data-with="ecu">Every dial &rsaquo;<em>Street or drift handling, and 13 dials to turn yourself.</em></button></div>`];
    }
    if (group) return this.looksRow(save, s, group, deep, tabs);
    return ['plainly', `<div class="head">${back}${sides}${pay}</div>`];
  }

  private looksRow(save: Save, s: Showing, group: (typeof GROUPS)[number], deep: (title: string, says: string, among: string, row: string) => [string, string], tabs: (list: Array<[string, string, string]>, on: string) => string): [string, string] {
    const mine = save.cars[save.car]!;
    const shelves = shelvesOf(group.name, s.wears);
    const shelf = shelves.includes(s.shelf) ? s.shelf : shelves[0];
    const among = tabs(shelves.map((x) => ['shelf', x, SHELVES[x].title]), shelf);
    const photo = (option: string) => `<img class="shot" data-photo="${shelf}/${option}" src="${this.photo(shelf, option) || NOTHING}" alt="">`;
    if (shelf === 'stand') {
      const on = STANDS.findIndex((x) => STANCE_NAMES.every((n) => x.stance[n] === mine.stance[n]));
      return deep(group.title, on >= 0 ? `<b>${STANDS[on].title}</b>, free` : 'Set by hand', '', `<div class="row">${STANDS.map((x, i) => `<button class="one ${i === on ? 'on' : ''}" data-act="stand" data-with="${i}">${photo(String(i))}${x.title}<em>Free</em></button>`).join('')}<button class="one word" data-act="open" data-with="stance">By hand &rsaquo;<em>Front, rear, how far out and how much they lean.</em></button></div>`);
    }
    if (shelf === 'kit') {
      const worn = kitWorn(s.wears);
      const at = KIT_CHOICES.find((k) => k.name === worn);
      return deep(group.title, at ? `<b>${at.title}</b>` : 'A mixture', among, `<div class="row">${KIT_CHOICES.filter((k) => sold('kit', k.name)).map((k) => {
        const more = wornLines(save, { ...mine.wears, ...kitOf(k.name) }).filter((l) => l.look in kitOf(k.name)).reduce((sum, l) => sum + l.price, 0);
        return `<button class="one ${k.name === worn ? (more ? 'pick' : 'on') : ''}" data-act="kit" data-with="${k.name}">${photo(k.name)}${k.title}<em class="price">${more ? yen(more) : k.name === 'own' ? 'Free' : 'Yours'}</em></button>`;
      }).join('')}</div>`);
    }
    const look = shelf as LookName;
    const now = s.wears[look];
    const says = (name: string, price: number) => (isFree(look, name) ? 'Free' : owns(save, look, name) ? 'Yours' : yen(price));
    const options = optionsOf(look).filter((o) => sold(look, o.name));
    const chosen = options.find((o) => o.name === now)!;
    const cls = (name: string) => (name === now ? (owns(save, look, name) ? 'on' : 'pick') : '');
    const words = `<b>${chosen.title}</b>, ${says(chosen.name, chosen.price).replace(/^[FY]/, (c) => c.toLowerCase())}`;
    if (SHELVES[shelf].as === 'dab')
      return deep(group.title, words, among, `<div class="row"><div class="dabs">${options.map((o) => `<button class="${cls(o.name)}" data-act="wear" data-with="${look}:${o.name}" aria-label="${o.title}, ${says(o.name, o.price)}"><i style="background:${dabOf(look, o.name)}"></i></button>`).join('')}</div></div>`);
    const as = SHELVES[shelf].as;
    return deep(group.title, words, among, `<div class="row">${options.map((o) => `<button class="one ${as === 'word' ? 'word' : ''} ${cls(o.name)}" data-act="wear" data-with="${look}:${o.name}">${as === 'photo' ? photo(o.name) : as === 'rim' ? (o.name === 'own' ? '<span class="asis"></span>' : `<img src="${this.image('wheels', o.name)}" alt="">`) : ''}${o.title}<em class="price">${says(o.name, o.price)}</em></button>`).join('')}</div>`);
  }

  /** A photograph asked for earlier is ready. */
  developed(shelf: Shelf, option: string, url: string): void {
    this.root.querySelectorAll<HTMLImageElement>(`img[data-photo="${shelf}/${option}"]`).forEach((img) => (img.src = url));
  }

  private bars(now: Array<[string, number]>): string {
    // (The mark at two fifths is the car as it was found; the end is two and a half times that.)
    return `<div class="bars">${now.map(([name, v]) => `<span>${name}</span><i><b style="width:${Math.min(100, Math.max(2, v * 40)).toFixed(1)}%"></b></i>`).join('')}</div>`;
  }
  /** One slider. `o` is where its nought is. */
  private dial(kind: 'dial' | 'stance', name: string, title: string, at: number, from: number, to: number, low: string, high: string, unit = '', idle = false): string {
    const share = (0 - from) / (to - from);
    return `<label class="dial ${idle ? 'idle' : ''}" style="--o:calc(14px + (100% - 28px) * ${share.toFixed(4)})"><span class="t">${title}<output>${this.reads(at, unit)}</output></span><input type="range" min="${from}" max="${to}" step="1" value="${at}" data-${kind}="${name}" data-unit="${unit}" ${idle ? 'disabled' : ''}><span class="e"><span>${low}</span><span>${high}</span></span></label>`;
  }
  private reads(at: number, unit: string): string {
    return `${at > 0 ? '+' : at < 0 ? '−' : ''}${Math.abs(at)}${unit ? ` ${unit}` : ''}`;
  }
  private setupsHead(save: Save): string {
    const mine = save.cars[save.car]!;
    const { dials } = mine;
    const preset = PRESETS.find((p) => same(p.dials, dials));
    const ownAt = mine.setups.findIndex((d) => d && same(d, dials));
    return `<div class="tabs">${PRESETS.map((p) => `<button class="${p === preset ? 'on' : ''}" data-act="preset" data-with="${p.name}" aria-pressed="${p === preset}">${p.title}</button>`).join('')}</div><p class="says">${preset?.says ?? (ownAt >= 0 ? `Your own setup ${ownAt + 1}.` : 'Your own hand. Keep it below if you like it.')}</p>${this.bars(bars(setUp(fittedFrom(mine.fitted), dials)))}`;
  }
  private ownSetups(save: Save): string {
    const mine = save.cars[save.car]!;
    return `<div class="own">${mine.setups.map((d, i) => `<div><button class="${d && same(d, mine.dials) ? 'on' : ''}" data-act="recall" data-with="${i}" ${d ? '' : 'disabled'}>${d ? `Setup ${i + 1}` : 'Empty'}</button><button data-act="store" data-with="${i}">Keep here</button></div>`).join('')}</div>`;
  }
  /** A dial has been turned: what hangs on it is put right without drawing the paper again under the thumb. */
  tuned(save: Save): void {
    const { sheet } = this;
    const head = sheet.querySelector('#g-setups');
    if (head) {
      const at = head.querySelector('.tabs')?.scrollLeft ?? 0;
      head.innerHTML = this.setupsHead(save);
      head.querySelector('.tabs')!.scrollLeft = at;
      sheet.querySelector('#g-own')!.innerHTML = this.ownSetups(save);
    }
    const mine = save.cars[save.car]!;
    sheet.querySelectorAll<HTMLInputElement>('.dial input').forEach((input) => {
      const at = input.dataset.dial ? ((mine.dials as Dials)[input.dataset.dial as keyof Dials] ?? 0) : mine.stance[input.dataset.stance as StanceName];
      if (+input.value !== at) input.value = String(at);
      input.closest('.dial')!.querySelector('output')!.textContent = this.reads(at, input.dataset.unit ?? '');
    });
  }

  /** What is on a sheet: its title, what it says, and what stands under the part that scrolls. */
  private panel(save: Save, s: Showing): [string, string, string?] {
    if (s.panel === 'pay') {
      const { lines, sum } = basket(save, s.wears, s.picks);
      const short = sum - save.money;
      return [
        'Checkout',
        `<ul class="lines">${lines.map((l) => `<li>${this.lineShot(l)}<div><b>${l.title}</b><span>${l.says}</span></div><span class="num">${yen(l.price)}</span><button class="off" data-act="unpick" data-with="${l.id}" aria-label="Leave out ${l.title}"></button></li>`).join('')}</ul>`,
        `<div class="sum num"><span class="all">Total</span><span class="all">${yen(sum)}</span>${short > 0 ? `<span class="short">You have ${yen(save.money)}</span><span class="short">${yen(short)} short</span>` : `<span>Left in the tin</span><span>${yen(-short)}</span>`}</div>
        <button class="main" data-act="buy" ${short > 0 ? 'disabled' : ''}>${short > 0 ? 'Leave something out' : 'Pay'}</button>
        ${s.trial && short > 0 ? '<button class="plain" data-act="lend">Put in ¥100,000, to try things</button>' : ''}<button class="plain" data-act="${s.leaving ? 'out' : 'empty'}" ${s.leaving ? 'data-with="without"' : ''}>${s.leaving ? 'Drive without them' : 'Put it all back'}</button>`,
      ];
    }
    if (s.panel === 'stance') {
      const st = save.cars[save.car]!.stance;
      return ['Stance, by hand', STANCE_NAMES.map((n) => this.dial('stance', n, STANCE[n].title, st[n], STANCE[n].from, STANCE[n].to, STANCE[n].low, STANCE[n].high, STANCE[n].unit)).join('')];
    }
    if (s.panel === 'ecu') {
      const mine = save.cars[save.car]!;
      let group = '';
      return [
        'ECU',
        `<div id="g-setups">${this.setupsHead(save)}</div>
        <div class="tabs"><button class="${s.easy && !s.spins ? 'on' : ''}" data-act="handling" data-with="easy" aria-pressed="${s.easy && !s.spins}">Street handling</button><button class="${s.spins ? 'on' : ''}" data-act="handling" data-with="free" aria-pressed="${s.spins}">Street, no limit</button><button class="${s.easy ? '' : 'on'}" data-act="handling" data-with="drift" aria-pressed="${!s.easy}">Drift handling</button></div>
        <p class="says">${s.spins ? 'A try-out. As street handling, but nothing holds the tail back: keep the steering right over in a drift and she spins. Let go or steer the other way in time to save her.' : s.easy ? 'Fast, and she holds her line. Tap the handbrake in a bend and she drifts for as long as you steer; steer across and she swings to the other side. Hold it and she goes right round.' : 'No help: firm steering with the throttle down is enough to slide.'}</p>
        ${DIALS.map((d) => {
          const head = d.group === group ? '' : `<h3>${(group = d.group)}</h3>`;
          const idle = !!d.needs && !mine.fitted[d.needs];
          return head + this.dial('dial', d.name, idle ? `${d.title} (none fitted)` : d.title, mine.dials[d.name] ?? 0, d.from, d.to, d.low, d.high, '', idle);
        }).join('')}
        <h3>Your own setups</h3><div id="g-own">${this.ownSetups(save)}</div>`,
      ];
    }
    if (s.panel === 'fit' && s.fit) {
      const kind = kindNamed(s.fit.kind)!;
      const n = kind.bolts;
      const nuts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return `<g transform="translate(${100 + Math.sin(a) * 52} ${100 - Math.cos(a) * 52})"><circle r="21" fill="none" stroke="#231a16" stroke-opacity=".2" stroke-width="5"/><circle class="arc" r="21" fill="none" stroke="#c8412f" stroke-width="5" stroke-dasharray="0 132" transform="rotate(-90)"/><g class="nut"><path d="M0 -14 L12.1 -7 V7 L0 14 L-12.1 7 V-7 Z" fill="#c9ccc6" stroke="#231a16" stroke-width="2.6"/><circle r="5.4" fill="#6b716f" stroke="#231a16" stroke-width="2"/><path class="mark" d="M0 -13 V-6" stroke="#c8412f" stroke-width="3.4"/></g></g>`;
      }).join('');
      return [
        kind.stages[s.fit.stage - 1].title,
        `<div class="bolts"><button id="g-hold" aria-label="Hold to tighten"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" fill="#8f9a9a" stroke="#231a16" stroke-width="4"/><circle cx="100" cy="100" r="84" fill="#aab2b0" stroke="#231a16" stroke-opacity=".35" stroke-width="2"/><circle cx="100" cy="100" r="17" fill="#6b7473" stroke="#231a16" stroke-width="3"/>${nuts}</svg></button><div><p id="g-turns"></p>Hold until it bites, let go, and hold for the next.</div></div>`,
        `<button class="plain" data-act="skip">${s.fit.more ? `Have all ${s.fit.more + 1} fitted for you` : 'Have it fitted for you'}</button>`,
      ];
    }
    const note = s.note!;
    return [note.title, `${note.face ? `<div class="face"><img src="${note.face.picture}" alt=""><div><b>${note.face.called}</b><span>${note.face.at}</span></div></div>` : ''}${note.words ? `<p class="said">${note.words}</p>` : ''}${note.rows.length ? `<table>${note.rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` : ''}`, note.buttons.map(([act, words], i) => `<button class="${i ? 'plain' : 'main'}" data-act="${act}">${words}</button>`).join('')];
  }

  /** The small picture of a thing on the receipt. */
  private lineShot({ shows }: Line): string {
    if (shows.kind === 'part') return `<img src="${this.image('parts', shows.part)}" alt="">`;
    if (shows.kind === 'decor') return `<img src="${this.image('decor', shows.decor)}" alt="">`;
    const { look, option } = shows;
    if (look === 'wheel') return `<img src="${this.image('wheels', option)}" alt="">`;
    if (SHELVES[look].as === 'dab') return `<span class="dab" style="background:${dabOf(look, option)}"></span>`;
    if (SHELVES[look].as === 'word') return '<span></span>';
    return `<img data-photo="${look}/${option}" src="${this.photo(look, option) || NOTHING}" alt="">`;
  }

  /** The nuts as they are now: called while one is being turned, without drawing the paper again. */
  turn(fit: NonNullable<Showing['fit']>): void {
    const n = kindNamed(fit.kind)!.bolts;
    // (Tightened across from one another, as it should be done.)
    const order = Array.from({ length: n }, (_, i) => (n % 2 ? (i * Math.ceil(n / 2)) % n : i % 2 ? ((i - 1) / 2 + n / 2) % n : i / 2));
    this.turned?.querySelectorAll('.arc').forEach((arc, i) => {
      const place = order.indexOf(i);
      const done = place < fit.tight ? 1 : place === fit.tight ? fit.turn : 0;
      arc.setAttribute('stroke-dasharray', `${done * 132} 132`);
      arc.setAttribute('stroke', done === 1 ? '#2f6a4c' : '#c8412f');
      const nut = arc.parentElement!.querySelector('.nut')!;
      nut.setAttribute('transform', `rotate(${done * 300}) scale(${place === fit.tight ? 1.12 : 1})`);
    });
    const left = this.sheet.querySelector('#g-turns');
    if (left) left.textContent = `${fit.tight} of ${n} tight`;
  }

  /** The paper on the road: the money, and the job in hand with its one measure. Written again only when what it says has changed. */
  roadPaper(v: RoadView): void {
    const { job } = v;
    const whole = Math.round(v.whole * 100);
    const heat = job?.marks ? Math.max(0, job.marks.findIndex((mark) => v.seconds <= mark)) : 0;
    const cold = !!job?.marks && v.seconds > job.marks[2];
    const said = [v.money, v.carried, job?.name, v.handed, whole, v.slides, v.sliding, job?.kind === 'clock' && !v.handed ? Math.floor(v.seconds) : 0, v.other].join();
    if (said === this.roadSaid) return;
    this.roadSaid = said;
    this.roadTin.innerHTML = `${yen(v.money)}${v.carried ? `<small>+${yen(v.carried)}</small>` : ''}`;
    if (!job || v.handed) {
      this.roadSlip.innerHTML = `<div class="slip"><b>${v.handed ? 'Done' : 'No load'}</b><div class="who">${v.carried ? 'What is in your pocket is counted at home, up through the red gate.' : 'The valley is open. Somebody in the town may be waving.'}</div></div>`;
      return;
    }
    const pips = (few: boolean) => `<div class="marks ${few ? 'few' : ''}">${Array.from({ length: v.most }, (_, i) => `<i class="${i < v.slides ? 'on' : i === v.slides && v.sliding ? 'now' : ''}"></i>`).join('')}</div>`;
    const bar = `<div class="meter"><i style="width:${whole}%;background:${whole > 60 ? '#2f6a4c' : whole > 30 ? '#c98a2b' : '#c8412f'}"></i></div>`;
    const measure =
      job.kind === 'sideways'
        ? `${pips(false)}<div class="row"><span>Clean slides</span><span class="num">${v.slides} of ${v.most}</span></div>`
        : job.kind === 'clock'
          ? `<div class="time">${clock(v.seconds)}<small>${cold ? HEAT[3].name : `${HEAT[heat].name} until ${clock(job.marks![heat])}`}</small></div>`
          : job.kind === 'trouble'
            ? `<div class="row"><span>${v.other ? 'Else broken' : 'Nothing else broken'}</span><span class="num">${v.other ? `&minus;${yen(Math.min(job.pays * 0.8, v.other * TROUBLE_DOCKS))}` : ''}</span></div>`
            : `${bar}<div class="row"><span>Whole</span><span class="num">${whole}%</span></div>${job.slide ? pips(true) : ''}`;
    this.roadSlip.innerHTML = `<div class="slip"><span class="tag">${job.tag}</span><b>${job.load || job.title}</b><div class="who">${job.kind === 'trouble' ? job.to : `for ${job.to.split(',')[0]}`}</div>${measure}</div>`;
  }
}

