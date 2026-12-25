import type { Art, IconName } from './art';
import { STANCE, STANCE_NAMES, STANDS, isFree, optionsOf, type LookName, type StanceName, type Wears } from '../car/wardrobe';
import { DECOR, decorNamed, fittedFrom, HEAT, JOBS, KINDS, kindNamed, TROUBLE_DOCKS, yen, type DecorName, type Job, type JobName, type KindName } from './goods';
import type { Free } from './home';
import { SPOT_KINDS, SPOT_NAMES, SPOTS, type SpotName } from './place';
import { owns, type Save } from './save';
import { basket, counts, KIT_CHOICES, kitOf, kitWorn, SHELVES, TABS, type Shelf, type TabName } from './shop';
import { layOutSkin } from './skin';
import { bars, DIALS, PRESETS, same, setUp, type Dials } from './tuning';

/**
 * The garage's page: words, buttons and papers laid over the picture. It holds no rules: it shows what it is given and
 * says what was pressed (`act`). Everything is reachable with one thumb on a phone held upright: papers come up from the
 * bottom edge, nothing to press is smaller than 44 pixels, and the picture stays in view above them. On a wide page
 * the papers stand at the right instead.
 */
export type Panel = 'jobs' | 'parts' | 'ecu' | 'car' | 'room' | 'fit' | 'note' | null;
export interface Showing {
  panel: Panel;
  /** The kind of part being looked at on the rack, and which of its three stages. */
  kind: KindName | null;
  stage: number;
  /** Where in the car's looks, and everything on the car now, paid for or not. */
  tab: TabName;
  shelf: Shelf;
  wears: Wears;
  spot: SpotName;
  /** A decoration being tried in that place, not yet paid for. */
  tries: DecorName | null;
  /** The part being bolted on: its kind, its stage (0: back to the old one), how many nuts are tight, and how far round the next is. */
  fit: { kind: KindName; stage: number; tight: number; turn: number } | null;
  /** How the car is handled: easy, or drift (src/car/handling.ts). */
  easy: boolean;
  /** What of the car stands open, while it is being looked at and can be opened. */
  swings: Record<'doors' | 'bonnet' | 'boot', boolean> | null;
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

/** Minutes and seconds, as a clock shows them. */
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** What a job pays and for what, in a line or two: on the job board before it is taken, and on an errand's card. */
export function paysFor(j: Job): string[] {
  if (j.kind === 'sideways') return [`${yen(j.slide)} a clean slide, up to ${j.most ?? 4}`, `${yen(j.pays)} for arriving`];
  if (j.kind === 'clock' && j.marks) return HEAT.slice(0, 3).map((heat, i) => `${heat.name}: under ${clock(j.marks![i])}, ${yen(j.pays * heat.share)}`);
  if (j.kind === 'trouble') return [`${yen(j.pays)} when it is down`, `less ${yen(TROUBLE_DOCKS * 2)} for each barrel's worth of anything else`];
  return [`${yen(j.pays)} if whole`, ...(j.slide ? [`+${yen(j.slide)} a clean slide`] : [])];
}

const CSS = `
.g { --ink:#231a16; --soft:#6a5140; --red:#c8412f; --sign:"Dela Gothic One","Arial Black",sans-serif; --hand:"Yusei Magic","Comic Sans MS",cursive; font:500 15px/1.35 "Zen Maru Gothic","Hiragino Maru Gothic ProN",ui-rounded,ui-sans-serif,system-ui,sans-serif; color:var(--ink); }
.g button { font:inherit; color:inherit; border:0; background:none; padding:0; margin:0; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; }
.g button:focus-visible { outline:3px solid #f2b13c; outline-offset:2px; }
.g button:disabled { cursor:default; }
.g b { font-weight:900; }
.g .num { font-variant-numeric:tabular-nums; }
#g-money, #g-road .tin { border:1px solid transparent; border-image:var(--bi-tag); font-family:var(--sign); font-size:18px; line-height:1.2; padding:9px 16px 11px 31px; transform:rotate(-1.6deg); }
#g-money { cursor:pointer; position:fixed; left:9px; top:calc(8px + env(safe-area-inset-top)); z-index:4; }
#g-foot { position:fixed; left:0; right:0; bottom:0; z-index:4; display:flex; flex-direction:column; gap:7px; align-items:center; pointer-events:none; }
#g-foot > * { pointer-events:auto; }
/* What is pressed to do a thing is a painted plate, bolted on. */
.g .main, #g-go, .g .plain { border:1px solid transparent; font-family:var(--sign); line-height:1.15; text-align:center; }
#g-go { border-image:var(--bi-red); color:#fff1d6; min-height:66px; width:min(calc(100% - 28px),380px); padding:9px 30px 13px; font-size:21px; letter-spacing:.02em; }
#g-go small { display:block; font:500 13px/1.25 "Zen Maru Gothic",sans-serif; letter-spacing:0; margin-top:2px; }
.g .main:active, #g-go:active, .g .plain:active, #g-tabs button:active .on-it, #g-swing button:active { transform:translateY(2px); }
/* The shelf along the bottom of the page, with a real thing on it for each place to go. */
#g-tabs { position:relative; display:grid; grid-template-columns:repeat(5,1fr); width:100%; max-width:560px; padding:0 8px calc(4px + env(safe-area-inset-bottom)); box-sizing:border-box; }
#g-tabs::before { content:""; position:absolute; left:-6px; right:-6px; bottom:-10px; height:calc(56px + env(safe-area-inset-bottom)); border:1px solid transparent; border-image:var(--bi-board); }
#g-tabs button { position:relative; min-height:100px; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; }
#g-tabs .on-it { height:64px; width:100%; margin-bottom:-6px; display:flex; align-items:flex-end; justify-content:center; filter:drop-shadow(0 3px 0 rgba(35,22,14,.5)); } #g-tabs .on-it img { max-height:100%; max-width:94%; object-fit:contain; display:block; }
#g-tabs .on-it.wide img { max-width:112%; }
.g .tape { display:inline-block; border:1px solid transparent; border-image:var(--bi-tape); font-family:var(--hand); font-size:16px; line-height:1; padding:7px 15px 9px; }
#g-tabs .tape { position:relative; margin-bottom:2px; } #g-tabs button:nth-child(odd) .tape { transform:rotate(-2deg); } #g-tabs button:nth-child(even) .tape { transform:rotate(1.4deg); }
/* A paper: a board to carry it by along its top, and what it says under that. */
#g-sheet { position:fixed; left:0; right:0; bottom:0; z-index:6; height:min(50vh,450px); background:var(--sk-paper) 0 0/300px 300px; box-shadow:0 -8px 22px rgba(20,12,8,.45); display:flex; flex-direction:column; }
#g-sheet header { position:relative; z-index:1; flex:none; display:flex; align-items:center; gap:8px; margin:-6px -5px 0; padding:6px 10px 9px 28px; min-height:42px; border:1px solid transparent; border-image:var(--bi-board); color:#fff1d6; }
#g-sheet h2 { margin:0; flex:1; font:400 19px/1.1 var(--sign); text-shadow:0 2px 0 rgba(35,26,22,.75); }
#g-sheet .shut { flex:none; width:46px; height:44px; position:relative; font-size:0; }
#g-sheet .shut::before { content:""; position:absolute; left:5px; top:4px; width:34px; height:34px; border-radius:50%; border:2px solid var(--ink); background:radial-gradient(circle at 36% 30%,#e06a50,#c8412f 45%,#8d2a1c); box-shadow:0 2px 0 rgba(35,26,22,.5); }
#g-sheet .shut::after { content:"\\00d7"; position:absolute; left:7px; top:2px; width:34px; text-align:center; font:400 24px/38px var(--sign); color:#fff1d6; }
#g-sheet .in { flex:1; overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:12px 14px calc(16px + env(safe-area-inset-bottom)); }
@media (min-aspect-ratio:1/1) {
  #g-sheet { left:auto; top:0; width:min(390px,46vw); height:auto; box-shadow:-8px 0 22px rgba(20,12,8,.45); }
  #g-sheet header { margin-top:-2px; }
  #g-foot { flex-direction:row; justify-content:center; align-items:flex-end; gap:16px; }
  #g-go { width:250px; margin-bottom:12px; } #g-tabs { width:470px; } #g-tabs::before { left:0; right:0; }
}
.g .main { border-image:var(--bi-red); color:#fff1d6; display:block; width:100%; min-height:56px; margin-top:10px; padding:8px 26px 12px; font-size:17px; }
.g .in > .main { position:sticky; bottom:0; }
.g .main:disabled { border-image:var(--bi-steel); color:#23201d; font-size:14px; }
.g .plain { border-image:var(--bi-cream); color:#2f4a4d; display:block; width:100%; min-height:54px; margin-top:6px; padding:8px 24px 12px; font-size:15px; }
/* The computer. */
#g-sheet.crt { background:none; box-shadow:none; border:1px solid transparent; border-image:var(--bi-bezel); padding:24px 25px 27px; box-sizing:border-box; color:#9ff2bb; font-family:ui-monospace,Menlo,Consolas,monospace; height:min(56vh,490px); }
#g-sheet.crt .in { padding:10px 8px 8px; margin:0 -2px; background-image:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 2px,transparent 2px 4px); }
#g-sheet.crt header { border-image:none; margin:0; padding:0 0 0 8px; border-bottom:1.5px dashed #2f6b4c; color:#9ff2bb; } #g-sheet.crt h2 { font:700 17px/1 ui-monospace,Menlo,Consolas,monospace; text-shadow:0 0 9px rgba(120,240,170,.6); }
#g-sheet.crt .shut::before { border-radius:4px; background:none; border-color:#2f6b4c; box-shadow:none; } #g-sheet.crt .shut::after { color:#9ff2bb; font-family:ui-monospace,Menlo,Consolas,monospace; }
@media (min-aspect-ratio:1/1) { #g-sheet.crt { height:auto; } }
.crt .job { display:block; width:100%; text-align:left; border:1.5px solid #2f6b4c!important; padding:11px 12px!important; margin-bottom:10px!important; }
.crt .job.on { border-color:#9ff2bb!important; background:rgba(143,242,187,.12); }
.crt .job b { font-size:15.5px; font-weight:700; } .crt .tag { background:#9ff2bb; color:#0c1f18; padding:1px 7px; font-weight:800; margin-right:8px; font-size:13px; }
.crt .job p { margin:6px 0 7px; color:#8bdcaa; font-size:13px; line-height:1.4; }
.crt .pay { display:flex; justify-content:space-between; gap:10px; font-size:13px; } .crt .pays { display:block; font-size:13px; } .crt .pays span { display:block; }
.crt .foot { color:#8bdcaa; font-size:12.5px; margin:2px 0 0; }
/* Things for sale: each on a card of its own, and a ring in red pencil round the one that is chosen. */
.g .rack { display:grid; grid-template-columns:repeat(3,1fr); gap:7px; } .g .rack.four { grid-template-columns:repeat(4,1fr); gap:5px; }
.g .thing { position:relative; min-height:100px; padding:9px 7px 11px; border:1px solid transparent; border-image:var(--bi-card); display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:3px; font-family:var(--hand); font-size:13.5px; line-height:1.12; text-align:center; }
.g .thing img { height:54px; max-width:92%; object-fit:contain; }
.g .thing em { font:900 12px/1.2 "Zen Maru Gothic",sans-serif; color:var(--soft); font-variant-numeric:tabular-nums; }
.g .thing.on::after, .g .stage.on::after, #g-swing .on::after { content:""; position:absolute; inset:-4px; border:1px solid transparent; border-image:var(--bi-ring); pointer-events:none; } .g .thing.on em { color:#a92f1f; }
.g .thing.far { opacity:.62; }
.g .part { display:grid; grid-template-columns:84px 1fr; gap:14px; align-items:center; margin-bottom:10px; } .g .part img { width:84px; height:84px; object-fit:contain; filter:drop-shadow(0 3px 0 rgba(35,26,22,.3)); } .g .part .bars { margin:0; }
.g .asis { width:44px; height:44px; margin-bottom:4px; border-radius:50%; border:9px solid #37343a; background:radial-gradient(circle,#8b9095 0 18%,#c9cdcf 20% 100%); box-sizing:border-box; }
/* Bolting on. */
.g .bolts { display:flex; gap:16px; align-items:center; justify-content:center; }
#g-hold { flex:none; width:190px; height:190px; border-radius:50%; touch-action:none; user-select:none; -webkit-user-select:none; }
#g-hold svg { width:100%; height:100%; display:block; pointer-events:none; }
.g .bolts div { max-width:170px; } #g-turns { font:400 19px/1.1 var(--sign); margin:0 0 8px; }
/* Paints: each a tin with its lid off, seen from above. */
.g .paints { display:grid; grid-template-columns:repeat(6,1fr); gap:12px 11px; padding:3px 3px 6px; } .g .paints button { aspect-ratio:1; min-height:42px; border-radius:50%; position:relative; border:2px solid var(--ink); box-shadow:0 0 0 3.5px #b9b4a6,0 0 0 5.5px var(--ink),2px 6px 0 4px rgba(35,26,22,.28),inset 0 5px 0 rgba(20,12,8,.28),inset 9px 13px 0 -8px rgba(255,255,255,.4); }
.g .paints .on::before { content:""; position:absolute; inset:-13px; border:1px solid transparent; border-image:var(--bi-ring); } .g .paints .new::after { content:""; position:absolute; right:-5px; bottom:-5px; width:13px; height:13px; border-radius:50%; background:#f7efda; border:2px solid var(--ink); }
.g .line { display:flex; justify-content:space-between; gap:10px; margin:14px 0 0; align-items:baseline; } .g .line b { font:400 18px/1.2 var(--hand); }
/* What is chosen between is written on strips of tape. */
.g .chips { display:flex; gap:5px; overflow-x:auto; touch-action:pan-x; margin:-3px -14px 9px; padding:3px 14px; scrollbar-width:none; } .g .chips::-webkit-scrollbar { display:none; }
.g .chips button, .g .seg button, .g .own button, #g-sheet header.tabs nav button { flex:none; min-height:44px; padding:4px 15px 7px; border:1px solid transparent; border-image:var(--bi-tape); font-family:var(--hand); font-size:15.5px; line-height:1; }
.g .chips .on, .g .seg .on, .g .own .on, #g-sheet header.tabs nav .on { border-image:var(--bi-tape_red); color:#fff1d6; }
.g .where button { opacity:.86; } .g .where .on { opacity:1; }
.g .seg { display:flex; gap:5px; margin-bottom:12px; } .g .seg button { flex:1; padding:4px 8px 7px; }
#g-sheet header.tabs { padding:2px 4px 5px 10px; gap:2px; }
#g-sheet header.tabs nav { flex:1; display:flex; justify-content:space-between; gap:1px; overflow-x:auto; scrollbar-width:none; }
#g-sheet header.tabs nav::-webkit-scrollbar { display:none; }
#g-sheet header.tabs nav button { flex:1 0 auto; padding:3px 8px 6px; font-size:14.5px; color:var(--ink); } #g-sheet header.tabs nav .on { color:#fff1d6; }
.g .shots { display:grid; grid-template-columns:repeat(3,1fr); gap:7px; } .g .shots .thing { justify-content:flex-start; padding:7px 7px 10px; }
.g .shots .thing img { width:100%; max-width:none; height:auto; aspect-ratio:4/3; object-fit:cover; background:#d8c69c; display:block; box-shadow:0 0 0 1.5px var(--ink); margin-bottom:2px; }
.g .buy { position:relative; flex:none; margin:0 -5px -6px; padding:7px 14px calc(13px + env(safe-area-inset-bottom)); border:1px solid transparent; border-image:var(--bi-board); display:flex; gap:7px; align-items:stretch; }
.g .buy .main, .g .buy .plain { margin:0; } .g .buy .plain { width:auto; padding:8px 20px 12px; flex:none; }
/* Upgrades. */
.g .pips { display:flex; gap:3px; justify-content:center; } .g .pips i { width:14px; height:7px; border-radius:2px; border:1.5px solid var(--ink); box-sizing:border-box; background:#d9c79c; } .g .pips i.mine { background:#8f9a9a; } .g .pips i.on { background:var(--red); }
.g .stage { position:relative; display:grid; grid-template-columns:1fr auto; gap:1px 12px; width:100%; min-height:60px; text-align:left; padding:9px 15px 12px!important; margin-bottom:5px!important; border:1px solid transparent!important; border-image:var(--bi-card)!important; }
.g .stage b { font:400 16.5px/1.2 var(--hand); } .g .stage span { color:var(--soft); font-size:13px; line-height:1.25; } .g .stage em { font:900 13.5px/1 "Zen Maru Gothic",sans-serif; grid-row:1/3; grid-column:2; align-self:center; }
.g .bars { display:grid; grid-template-columns:auto 1fr; gap:4px 10px; align-items:center; font-size:12.5px; font-weight:900; margin:0 0 12px; }
.g .bars.two { grid-template-columns:auto 1fr auto 1fr; }
.g .bars i { display:block; position:relative; height:11px; border-radius:2px; border:1.5px solid var(--ink); box-sizing:border-box; background:#cdbb90; overflow:hidden; } .g .bars i b, .g .bars i u { position:absolute; left:0; top:0; bottom:0; background:#3f5f63; } .g .bars i u { background:#5f9a6d; } .g .bars i.less u { background:#d0705a; }
.g .bars i::after { content:""; position:absolute; top:0; bottom:0; left:40%; width:2px; background:rgba(35,26,22,.55); }
/* The ECU: a steel box with its lid off. */
#g-sheet.ecu { --soft:#c6ccc2; background:none; border:1px solid transparent; border-image:var(--bi-box); padding:21px 21px 20px; box-sizing:border-box; color:#ece6d4; } #g-sheet.ecu .in { padding:10px 10px 12px; } #g-sheet.ecu .in, #g-sheet.ecu header { background:rgba(14,20,19,.56); } #g-sheet.ecu header { border-image:none; margin:0; padding:0 0 0 10px; border-bottom:2px solid rgba(8,10,10,.8); } #g-sheet.ecu .chips { margin:-3px -10px 9px; padding:3px 10px; }
.ecu .chips button, .ecu .seg button, .ecu .own button { border-image:var(--bi-label); color:#ece6d4; } .ecu .chips .on, .ecu .seg .on, .ecu .own .on { border-image:var(--bi-label_on)!important; color:#231a16!important; } .ecu .bars i { background:#1a2122; border-color:#0a0d0d; } .ecu .bars i b { background:#f2b13c; } .ecu .bars i::after { background:rgba(255,255,255,.45); }
.ecu .says { color:#d3d4c8; margin:-1px 0 12px; font-size:13.5px; }
.g h3 { margin:16px 0 2px; font:400 15px/1.2 var(--sign); color:var(--soft); }
.g .dial { display:block; padding:7px 0 5px; } .g .dial.idle { opacity:.45; } .g .dial .t { display:flex; justify-content:space-between; font-weight:900; font-size:14.5px; } .g .dial output { font-variant-numeric:tabular-nums; min-width:2.6em; text-align:right; }
.g .dial .e { display:flex; justify-content:space-between; font-size:12.5px; color:var(--soft); }
.g .dial input { -webkit-appearance:none; appearance:none; width:100%; height:40px; margin:0; background:none; touch-action:pan-y; display:block; cursor:pointer; }
.g .dial input::-webkit-slider-runnable-track { height:9px; border-radius:3px; box-shadow:0 0 0 1.8px #14110f; background:linear-gradient(90deg,transparent calc(var(--o) - 1.5px),var(--mark) calc(var(--o) - 1.5px) calc(var(--o) + 1.5px),transparent calc(var(--o) + 1.5px)),var(--track); }
.g .dial input::-moz-range-track { height:9px; border-radius:3px; box-shadow:0 0 0 1.8px #14110f; background:linear-gradient(90deg,transparent calc(var(--o) - 1.5px),var(--mark) calc(var(--o) - 1.5px) calc(var(--o) + 1.5px),transparent calc(var(--o) + 1.5px)),var(--track); }
.g .dial input::-webkit-slider-thumb { -webkit-appearance:none; width:28px; height:32px; margin-top:-12px; border-radius:5px; background:linear-gradient(90deg,transparent 45%,#fff1d6 45% 55%,transparent 55%),linear-gradient(180deg,rgba(255,255,255,.35),transparent 35% 70%,rgba(20,10,8,.35)),var(--thumb); border:2px solid #14110f; box-shadow:0 2px 0 rgba(20,10,8,.45); }
.g .dial input::-moz-range-thumb { width:24px; height:28px; border-radius:5px; background:linear-gradient(90deg,transparent 45%,#fff1d6 45% 55%,transparent 55%),var(--thumb); border:2px solid #14110f; }
.g { --track:#cdbb90; --mark:#231a16; --thumb:#c8412f; } #g-sheet.ecu { --track:#1a2122; --mark:#e9e4d4; --thumb:#d9972c; }
.g .own { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; } .g .own div { display:flex; flex-direction:column; gap:4px; } .g .own button { padding:3px 6px 6px; font-size:14px; } .g .own button:disabled { opacity:.5; }
.g table { width:100%; border-collapse:collapse; } .g td { padding:7px 0; border-bottom:1.5px dashed #b79f6e; } .g td:last-child { text-align:right; font-weight:900; font-variant-numeric:tabular-nums; } .g tr:last-child td { font-size:18px; font-weight:900; border-bottom:0; }
/* The car's own doors and lids: three small photographs over the paper's edge. */
#g-swing { position:absolute; right:7px; bottom:calc(100% + 11px); display:flex; gap:6px; }
#g-swing button { position:relative; width:70px; height:62px; border:1px solid transparent; border-image:var(--bi-card); display:flex; flex-direction:column; align-items:center; justify-content:flex-end; padding:5px 4px 9px; font:400 13.5px/1 var(--hand); } #g-swing img { height:31px; max-width:58px; object-fit:contain; margin-bottom:2px; }
@media (min-aspect-ratio:1/1) { #g-swing { right:calc(100% + 12px); bottom:12px; } }
/* On the road. */
#g-road { position:fixed; left:8px; right:8px; top:calc(8px + env(safe-area-inset-top)); z-index:4; display:flex; align-items:flex-start; justify-content:space-between; gap:8px; pointer-events:none; }
#g-road .left { display:flex; flex-direction:column; align-items:flex-start; gap:5px; min-width:0; }
#g-road .tin { position:relative; font-size:16px; padding:8px 14px 10px 29px; }
#g-road .tin small { font-size:12.5px; color:#2f6a4c; margin-left:7px; }
#g-road .slip { border:1px solid transparent; border-image:var(--bi-card); padding:9px 13px 13px; width:208px; max-width:calc(100vw - 118px); box-sizing:border-box; }
#g-road .slip .tag { display:inline-block; background:var(--ink); color:#fff1d6; font-weight:900; font-size:10.5px; letter-spacing:.05em; padding:2px 6px; border-radius:2px; vertical-align:2px; margin-right:6px; }
#g-road .slip b { font:400 16px/1.2 var(--hand); } #g-road .slip .who { font-size:12.5px; color:var(--soft); line-height:1.25; margin:1px 0 0; }
#g-road .meter { height:10px; background:#c9b78f; border:1.5px solid var(--ink); box-sizing:border-box; border-radius:2px; margin:6px 0 0; overflow:hidden; } #g-road .meter i { display:block; height:100%; background:#2f6a4c; }
#g-road .row { display:flex; justify-content:space-between; align-items:baseline; gap:8px; font-size:12.5px; margin-top:4px; } #g-road .row .num { font-weight:900; }
#g-road .marks { display:flex; gap:5px; align-items:center; margin-top:7px; } #g-road .marks i { width:11px; height:11px; transform:rotate(45deg); border:2px solid var(--ink); margin-right:3px; } #g-road .marks i.on { background:var(--red); border-color:var(--red); } #g-road .marks i.now { background:#f2b13c; }
#g-road .marks.few i { width:8px; height:8px; border-width:1.5px; }
#g-road .time { font:400 24px/1 var(--sign); font-variant-numeric:tabular-nums; margin-top:6px; } #g-road .time small { display:block; font:900 12px/1.2 "Zen Maru Gothic",sans-serif; margin-top:4px; color:var(--soft); }
#g-road .side { display:flex; flex-direction:column; gap:3px; pointer-events:auto; } #g-road .side button, #g-stay { min-height:46px; min-width:82px; padding:4px 15px 8px; border:1px solid transparent; border-image:var(--bi-tape); font:400 14.5px/1 var(--hand); }
#g-stay { position:fixed; right:10px; top:calc(8px + env(safe-area-inset-top)); }
#g-road #trouble { margin:1px 0 0 2px; }
/* Whose words a paper's are. */
.g .face { display:flex; gap:12px; align-items:center; margin:0 0 9px; } .g .face img { width:62px; height:62px; flex:none; border:2px solid var(--ink); box-shadow:0 0 0 4px #f7efda,0 0 0 5.5px var(--ink); margin:5px; background:#e3d3ae; object-fit:cover; }
.g .face b { display:block; font:400 18px/1.2 var(--hand); } .g .face span { color:var(--soft); font-size:13px; line-height:1.25; display:block; }
.g .said { margin:0 0 9px; font-size:15.5px; line-height:1.4; }
#g-sheet.note { height:auto; max-height:min(58vh,500px); }
@media (max-height:699px) { #g-sheet.note { max-height:min(78vh,500px); } }
/* A card's buttons stand under the part that scrolls, as what is to be paid does: on a short page they were over its words, or out of sight. */
#g-sheet.note .buy { flex-direction:column; }
@media (min-aspect-ratio:1/1) { #g-sheet.note { max-height:none; } #g-sheet.note .buy { flex-direction:row; } }
#g-toast { position:fixed; left:50%; top:max(22%, calc(168px + env(safe-area-inset-top))); transform:translateX(-50%); z-index:5; border:1px solid transparent; border-image:var(--bi-brush); color:#fff1d6; font:400 19px/1.2 var(--hand); padding:11px 32px 13px; white-space:nowrap; max-width:92vw; box-sizing:border-box; overflow:hidden; text-overflow:ellipsis; pointer-events:none; }
#g-toast.good { border-image:var(--bi-brush_red); }
#g-hint { border:1px solid transparent; border-image:var(--bi-tape); font:400 15px/1.2 var(--hand); padding:8px 20px 10px; text-align:center; pointer-events:none!important; }
#g-black { position:fixed; inset:0; background:#000; z-index:3; pointer-events:none; display:none; }
body.at-home #pedals { display:none!important; }
`;

export class Ui {
  private root = document.createElement('div');
  private money = document.createElement('div');
  private foot = document.createElement('div');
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
    layOutSkin(this.art.frames);
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.root.className = 'g';
    this.money.id = 'g-money';
    this.money.dataset.act = 'tin';
    this.money.className = 'num';
    this.foot.id = 'g-foot';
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
    this.root.append(this.black, this.money, this.foot, this.sheet, this.road, this.toast);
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
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());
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
  free(open: boolean): Free {
    const all = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (!open || this.sheet.style.display === 'none') return all;
    const at = this.sheet.getBoundingClientRect();
    // (The photographs of its doors stand over the paper's edge.)
    const over = this.sheet.querySelector('#g-swing') ? 44 : 0;
    return innerWidth >= innerHeight ? { ...all, right: at.left } : { ...all, top: 0, bottom: at.top - over };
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
  step(dt: number): void {
    if (this.toastFor > 0 && (this.toastFor -= dt) <= 0) this.toast.style.display = 'none';
  }

  /** Everything at home. `mode` says whether the car is standing, leaving, or away. */
  show(mode: 'home' | 'leaving' | 'road', save: Save, s: Showing, hint: string): void {
    const home = mode === 'home';
    this.money.style.display = mode === 'road' ? 'none' : 'block';
    this.money.textContent = yen(save.money);
    this.road.style.display = mode === 'road' && !s.panel ? 'flex' : 'none';
    const job = JOBS.find((j) => j.name === save.job);
    this.foot.style.display = s.panel ? 'none' : 'flex';
    if (home) {
      this.foot.innerHTML = `${hint ? `<div id="g-hint">${hint}</div>` : ''}<button id="g-go" data-act="out">Drive out<small>${job ? `${job.load || job.title}, to ${job.to.split(',')[0]}` : 'No load: the open valley'}</small></button>
      <div id="g-tabs">${[['jobs', 'Jobs'], ['parts', 'Parts'], ['ecu', 'ECU'], ['car', 'Car'], ['room', 'Room']].map(([k, t]) => `<button data-act="open" data-with="${k}"><span class="on-it ${k === 'car' ? 'wide' : ''}">${this.icon(k)}</span><span class="tape">${t}</span></button>`).join('')}</div>`;
    } else this.foot.innerHTML = mode === 'leaving' ? `<div id="g-hint" style="position:fixed;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);white-space:nowrap">${hint}</div>` : '';
    if (mode === 'leaving') this.foot.insertAdjacentHTML('beforeend', `<button data-act="stay" id="g-stay">Stay</button>`);

    const { sheet } = this;
    const page = `${s.panel}/${s.panel === 'car' ? s.shelf + s.tab : s.panel === 'room' ? SPOTS[s.spot].kind : s.kind ?? ''}`;
    const kept = sheet.dataset.page === page ? (sheet.querySelector('.in')?.scrollTop ?? 0) : 0;
    const rowsAt = [...sheet.querySelectorAll('.chips, .row')].map((row) => row.scrollLeft);
    sheet.dataset.page = page;
    const tabsAt = sheet.querySelector('nav')?.scrollLeft ?? 0;
    sheet.style.display = s.panel ? 'flex' : 'none';
    sheet.className = s.panel === 'jobs' ? 'crt' : s.panel === 'ecu' ? 'ecu' : s.panel === 'note' ? 'note' : '';
    if (!s.panel) return;
    const [title, body] = this.panel(save, s);
    const tabs = s.panel === 'car' ? `<nav>${TABS.map((t) => `<button class="${t.name === s.tab ? 'on' : ''}" data-act="tab" data-with="${t.name}">${t.title}</button>`).join('')}</nav>` : '';
    sheet.innerHTML = `<header class="${tabs ? 'tabs' : ''}">${tabs || `<h2>${title}</h2>`}${s.panel === 'note' ? '' : '<button class="shut" data-act="close" aria-label="Close">×</button>'}</header><div class="in">${body}</div>${s.swings ? `<div id="g-swing">${(['doors', 'bonnet', 'boot'] as const).map((n) => `<button class="${s.swings![n] ? 'on' : ''}" data-act="swing" data-with="${n}" aria-pressed="${s.swings![n]}" aria-label="${s.swings![n] ? 'Shut' : 'Open'} the ${n}">${this.icon(n)}${n[0].toUpperCase()}${n.slice(1)}</button>`).join('')}</div>` : ''}`;
    // (What is to be paid stands under the part that scrolls, always in reach.)
    const buy = sheet.querySelector('.buy');
    if (buy) sheet.append(buy);
    sheet.querySelector('.in')!.scrollTop = kept;
    if (tabs) sheet.querySelector('nav')!.scrollLeft = tabsAt;
    for (const [i, chips] of sheet.querySelectorAll('.chips, .row').entries()) {
      chips.scrollLeft = rowsAt[i] ?? 0;
      const on = chips.querySelector<HTMLElement>('.on');
      if (on && (on.offsetLeft < chips.scrollLeft || on.offsetLeft + on.offsetWidth > chips.scrollLeft + chips.clientWidth)) chips.scrollLeft = on.offsetLeft - 16;
    }
    this.turned = sheet.querySelector('#g-hold svg');
    if (s.fit) this.turn(s.fit);
  }

  /** A photograph asked for earlier is ready. */
  developed(shelf: Shelf, option: string, url: string): void {
    this.sheet.querySelectorAll<HTMLImageElement>(`img[data-photo="${shelf}/${option}"]`).forEach((img) => (img.src = url));
  }

  private bars(now: Array<[string, number]>, then: Array<[string, number]> = now, two = false): string {
    // (The mark at two fifths is the car as it was found; the end is two and a half times that.)
    const at = (v: number) => Math.min(100, Math.max(2, v * 40)).toFixed(1);
    return `<div class="bars ${two ? 'two' : ''}">${now.map(([name, v], i) => {
      const next = then[i][1];
      return `<span>${name}</span><i class="${next < v ? 'less' : ''}"><u style="width:${at(Math.max(v, next))}%"></u><b style="width:${at(Math.min(v, next))}%"></b></i>`;
    }).join('')}</div>`;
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
    return `<div class="chips">${PRESETS.map((p) => `<button class="${p === preset ? 'on' : ''}" data-act="preset" data-with="${p.name}" aria-pressed="${p === preset}">${p.title}</button>`).join('')}</div><p class="says">${preset?.says ?? (ownAt >= 0 ? `Your own setup ${ownAt + 1}.` : 'Your own hand. Keep it below if you like it.')}</p>${this.bars(bars(setUp(fittedFrom(mine.fitted), dials)), undefined, true)}`;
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
      const at = head.querySelector('.chips')?.scrollLeft ?? 0;
      head.innerHTML = this.setupsHead(save);
      head.querySelector('.chips')!.scrollLeft = at;
      sheet.querySelector('#g-own')!.innerHTML = this.ownSetups(save);
    }
    const mine = save.cars[save.car]!;
    sheet.querySelectorAll<HTMLInputElement>('.dial input').forEach((input) => {
      const at = input.dataset.dial ? ((mine.dials as Dials)[input.dataset.dial as keyof Dials] ?? 0) : mine.stance[input.dataset.stance as StanceName];
      if (+input.value !== at) input.value = String(at);
      input.closest('.dial')!.querySelector('output')!.textContent = this.reads(at, input.dataset.unit ?? '');
    });
  }

  private pay(save: Save, act: string, with_: string, words: string, price: number): string {
    const short = price - save.money;
    return `<button class="main" data-act="${act}" data-with="${with_}" ${short > 0 ? 'disabled' : ''}>${short > 0 ? `${yen(price)}: you are ${yen(short)} short` : price ? `${words}, ${yen(price)}` : words}</button>`;
  }

  private panel(save: Save, s: Showing): [string, string] {
    if (s.panel === 'jobs')
      return [
        'JOB BOARD',
        `${JOBS.map((j: Job) => {
          const on = save.job === j.name;
          const times = save.done[j.name as JobName] ?? 0;
          const best = save.best[j.name as JobName] ?? 0;
          return `<button class="job ${on ? 'on' : ''}" data-act="job" data-with="${j.name}" aria-pressed="${on}"><span class="tag">${j.tag}</span><b>${j.title}</b><p>${j.asks}</p><span class="pays">${paysFor(j).map((line) => `<span>${line}</span>`).join('')}</span><span class="pay" style="margin-top:6px"><span>${times ? `done ${times} time${times > 1 ? 's' : ''}${best ? `, best ${yen(best)}` : ''}` : `to ${j.to.split(',')[0]}`}</span><span>${on ? 'LOADED &#9632;' : 'TAKE IT &gt;'}</span></span></button>`;
        }).join('')}<p class="foot">Each job is paid for one thing done well. Only hot food is paid for speed. More work is found in the town, from whoever waves.</p>`,
      ];
    if (s.panel === 'parts') {
      const mine = save.cars[save.car]!;
      const kind = kindNamed(s.kind);
      const pips = (name: KindName) => `<span class="pips">${[1, 2, 3].map((n) => `<i class="${n <= (mine.fitted[name] ?? 0) ? 'on' : n <= (mine.bought[name] ?? 0) ? 'mine' : ''}"></i>`).join('')}</span>`;
      if (!kind)
        return [
          'The rack',
          `<div class="rack four">${KINDS.map((k) => {
            const next = k.stages[mine.bought[k.name] ?? 0];
            return `<button class="thing" data-act="kind" data-with="${k.name}"><img src="${this.image('parts', k.name)}" alt="">${k.title}${pips(k.name)}<em>${next ? yen(next.price) : 'The best'}</em></button>`;
          }).join('')}</div><p style="color:var(--soft);margin:12px 0 0;font-size:13.5px">Every part makes her better. How she feels is set with the ECU, for nothing.</p>`,
        ];
      const on = mine.fitted[kind.name] ?? 0;
      const best = mine.bought[kind.name] ?? 0;
      const at = Math.min(3, Math.max(1, s.stage));
      const stage = kind.stages[at - 1];
      const now = bars(setUp(fittedFrom(mine.fitted), mine.dials));
      const then = bars(setUp(fittedFrom({ ...mine.fitted, [kind.name]: at }), mine.dials));
      return [
        kind.title,
        `<div class="part"><img src="${this.image('parts', kind.name)}" alt="">${this.bars(now, then)}</div>
        ${kind.stages.map((st, i) => `<button class="stage ${i + 1 === at ? 'on' : ''}" data-act="stage" data-with="${i + 1}" aria-pressed="${i + 1 === at}"><b>${st.title}</b><em>${i + 1 === on ? 'On the car' : i + 1 <= best ? 'Yours' : yen(st.price)}</em><span>${st.says}</span></button>`).join('')}
        <div class="buy">${on === at ? `<button class="main" data-act="fit" data-with="0">Take it off</button>` : at <= best ? `<button class="main" data-act="fit" data-with="${at}">Put it on</button>` : this.pay(save, 'buy', String(at), 'Buy and fit', stage.price)}<button class="plain" data-act="kind" data-with="">The rack</button></div>`,
      ];
    }
    if (s.panel === 'ecu') {
      const mine = save.cars[save.car]!;
      let group = '';
      return [
        'ECU',
        `<div id="g-setups">${this.setupsHead(save)}</div>
        <div class="seg" style="margin:0 0 6px"><button class="${s.easy ? 'on' : ''}" data-act="handling" data-with="easy">Street handling</button><button class="${s.easy ? '' : 'on'}" data-act="handling" data-with="drift">Drift handling</button></div>
        <p class="says" style="margin:0">${s.easy ? 'Fast, and she holds her line. Tap the handbrake in a bend and she drifts for as long as you steer.' : 'No help: firm steering with the throttle down is enough to slide.'}</p>
        ${DIALS.map((d) => {
          const head = d.group === group ? '' : `<h3>${(group = d.group)}</h3>`;
          const idle = !!d.needs && !mine.fitted[d.needs];
          return head + this.dial('dial', d.name, idle ? `${d.title} (none fitted)` : d.title, mine.dials[d.name] ?? 0, d.from, d.to, d.low, d.high, '', idle);
        }).join('')}
        <h3>Your own setups</h3><div id="g-own" style="margin-top:8px">${this.ownSetups(save)}</div>`,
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
        s.fit.stage ? kind.stages[s.fit.stage - 1].title : kind.stock,
        `<div class="bolts"><button id="g-hold" aria-label="Hold to tighten"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" fill="#8f9a9a" stroke="#231a16" stroke-width="4"/><circle cx="100" cy="100" r="84" fill="#aab2b0" stroke="#231a16" stroke-opacity=".35" stroke-width="2"/><circle cx="100" cy="100" r="17" fill="#6b7473" stroke="#231a16" stroke-width="3"/>${nuts}</svg></button><div><p id="g-turns"></p><p style="margin:0;color:var(--soft)">Press and hold until it bites, then let go for the next.</p></div></div>`,
      ];
    }
    if (s.panel === 'car') return ['The car', this.carPanel(save, s)];
    if (s.panel === 'room') {
      const spot = SPOTS[s.spot];
      const here = save.hung[s.spot];
      // (What has no picture yet is not for sale, and a kind of place with nothing for it is not spoken of.)
      const drawn = DECOR.filter((d) => this.art.decor.has(d.name));
      const fits = drawn.filter((d) => d.kind === spot.kind);
      const kinds = SPOT_KINDS.filter(([kind]) => drawn.some((d) => d.kind === kind));
      const places = SPOT_NAMES.filter((n) => SPOTS[n].kind === spot.kind);
      const tried = decorNamed(s.tries);
      return [
        'The room',
        `<div class="chips">${kinds.map(([kind, title]) => `<button class="${kind === spot.kind ? 'on' : ''}" data-act="spot" data-with="${SPOT_NAMES.find((n) => SPOTS[n].kind === kind)}">${title}</button>`).join('')}</div>
        ${places.length > 1 ? `<div class="chips where">${places.map((n) => `<button class="${n === s.spot ? 'on' : ''}" data-act="spot" data-with="${n}">${SPOTS[n].says}${save.hung[n] ? ' •' : ''}</button>`).join('')}</div>` : ''}
        <div class="rack">${fits.map((d) => {
          const mine = save.decor.includes(d.name);
          const job = JOBS.find((j) => j.name === d.from);
          const elsewhere = SPOT_NAMES.some((n) => n !== s.spot && save.hung[n] === d.name);
          return `<button class="thing ${(s.tries ?? here) === d.name ? 'on' : ''} ${mine || !d.from ? '' : 'far'}" data-act="decor" data-with="${d.name}" ${!mine && d.from ? 'disabled' : ''}><img src="${this.image('decor', d.name)}" alt="">${d.title}<em>${here === d.name ? 'Take it down' : mine ? (elsewhere ? 'Move it here' : 'Put it here') : d.from ? `A gift: ${job!.tag.toLowerCase()} job` : yen(d.price!)}</em></button>`;
        }).join('')}</div>${tried ? `<div class="buy">${this.pay(save, 'keep_decor', '', 'Buy it', tried.price!)}<button class="plain" data-act="untry">Undo</button></div>` : ''}`,
      ];
    }
    const note = s.note!;
    // On a page with little height (a small phone, or a phone on its side) a card's buttons are a foot row under the
    // part that scrolls, so that both stay in sight and off its words. On a tall upright page they stay in the card
    // as they were: there the foot row left a black band across the top of the picture while a card was up (seen in
    // every picture of a card on 25 December 2026, and not yet understood), and the card fits as it is.
    const short = innerHeight < 700 || innerWidth >= innerHeight;
    return [note.title, `${note.face ? `<div class="face"><img src="${note.face.picture}" alt=""><div><b>${note.face.called}</b><span>${note.face.at}</span></div></div>` : ''}${note.words ? `<p class="said">${note.words}</p>` : ''}${note.rows.length ? `<table>${note.rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` : ''}${short ? '<div class="buy">' : ''}${note.buttons.map(([act, words], i) => `<button class="${i ? 'plain' : 'main'}" data-act="${act}">${words}</button>`).join('')}${short ? '</div>' : ''}`];
  }

  private carPanel(save: Save, s: Showing): string {
    const mine = save.cars[save.car]!;
    const { things, sum } = basket(save, s.wears);
    const buys = things.length ? `<div class="buy">${this.pay(save, 'keep', '', things.length === 1 ? `Buy ${things[0].title.toLowerCase()}` : `Buy all ${things.length}`, sum)}<button class="plain" data-act="undo">Undo</button></div>` : '';
    if (s.tab === 'stance') {
      const st = mine.stance;
      return `<div class="chips">${STANDS.map((x, i) => `<button class="${STANCE_NAMES.every((n) => x.stance[n] === st[n]) ? 'on' : ''}" data-act="stand" data-with="${i}">${x.title}</button>`).join('')}</div>
        ${STANCE_NAMES.map((n) => this.dial('stance', n, STANCE[n].title, st[n], STANCE[n].from, STANCE[n].to, STANCE[n].low, STANCE[n].high, STANCE[n].unit)).join('')}
        <p style="color:var(--soft);margin:8px 0 0;font-size:13.5px">Free: it is a spanner and ten minutes. Only looks, and changes nothing about how she drives.</p>${buys}`;
    }
    const tab = TABS.find((t) => t.name === s.tab)!;
    const shelves = tab.shelves.filter((shelf) => shelf === 'kit' || counts(s.wears, shelf));
    const shelf = shelves.includes(s.shelf) ? s.shelf : shelves[0];
    const chips = shelves.length > 1 ? `<div class="chips">${shelves.map((x) => `<button class="${x === shelf ? 'on' : ''}" data-act="shelf" data-with="${x}">${SHELVES[x].title}</button>`).join('')}</div>` : '';
    const photo = (option: string) => `<img data-photo="${shelf}/${option}" src="${this.photo(shelf, option) || NOTHING}" alt="">`;
    if (shelf === 'kit') {
      const worn = kitWorn(s.wears);
      return `${chips}<div class="shots">${KIT_CHOICES.map((k) => {
        const more = basket(save, { ...mine.wears, ...kitOf(k.name) }).sum;
        return `<button class="thing ${k.name === worn ? 'on' : ''}" data-act="kit" data-with="${k.name}">${photo(k.name)}${k.title}<em>${k.name === worn && !more ? 'On the car' : more ? yen(more) : 'Yours'}</em></button>`;
      }).join('')}</div>${buys}`;
    }
    const look = shelf as LookName;
    const now = s.wears[look];
    const as = SHELVES[shelf].as;
    const says = (name: string, price: number) => (owns(save, look, name) ? (mine.wears[look] === name ? 'On the car' : isFree(look, name) ? 'Free' : 'Yours') : yen(price));
    const options = optionsOf(look);
    if (as === 'dab') {
      const chosen = options.find((o) => o.name === now)!;
      return `${chips}<div class="paints">${options.map((o) => {
        const c = `#${(o.hex ?? 0x2b2623).toString(16).padStart(6, '0')}`;
        const paint = o.hex === undefined ? 'linear-gradient(135deg,#cbb98f 46%,#231a16 47% 53%,#cbb98f 54%)' : look === 'metal' && o.name === 'silver' ? '#b9bec2' : look === 'neon' ? (o.name === 'gate' ? 'radial-gradient(circle at 30% 30%,#ff4a2a,#2f8cff)' : `radial-gradient(circle,#fff 0 12%,${c} 42%,${c}66 100%),#231a16`) : c;
        return `<button class="${o.name === now ? 'on' : ''} ${owns(save, look, o.name) ? '' : 'new'}" style="background:${paint}" data-act="wear" data-with="${look}:${o.name}" aria-label="${o.title}"></button>`;
      }).join('')}</div><div class="line"><b>${chosen.title}</b><span>${says(chosen.name, chosen.price)}</span></div>${buys}`;
    }
    const cls = as === 'photo' ? 'shots' : 'rack';
    return `${chips}<div class="${cls}">${options.map((o) => `<button class="thing ${o.name === now ? 'on' : ''}" ${as === 'word' ? 'style="min-height:64px;justify-content:center"' : ''} data-act="wear" data-with="${look}:${o.name}">${as === 'photo' ? photo(o.name) : as === 'rim' ? (o.name === 'own' ? '<span class="asis"></span>' : `<img src="${this.image('wheels', o.name)}" alt="">`) : ''}${o.title}<em>${says(o.name, o.price)}</em></button>`).join('')}</div>${buys}`;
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

export const decorTitle = (name: DecorName): string => decorNamed(name)!.title;
