import dela from '../garage/fonts/dela-gothic-one-400.woff2?inline';
import zen from '../garage/fonts/zen-maru-gothic-500.woff2?inline';
import zenBlack from '../garage/fonts/zen-maru-gothic-900.woff2?inline';
import { yen } from '../garage/goods';
import { boardAbout, boardHead } from './boardWords';
import { FIVE, moreToday, type Board } from './board';
import { clock } from './clock';
import { doneIn, figureOf, time, WAYS, type Bests } from './jobsBest';
import { desk } from './jobsDesk';
import { AGAIN, asksFor, nextOpens, SHARES, valleyJob, VALLEY_JOBS, type ValleyJob, type ValleyJobName } from './jobsList';

/**
 * The deliveries' papers: the list of jobs, the one line that is read while driving, and the paper when a load has been
 * handed in. It holds no rules: it shows what it is told, and says what was pressed.
 *
 * It is laid out for a phone on its side first: the line hangs under the page's buttons at the top, between the frame
 * counter and the small map, where neither thumb, nor the dial, nor the pedals are. What a paper says may be scrolled if a
 * page is very low; its buttons stand under that, and are always whole. Nothing is written to the page unless it is
 * another thing than what stands there.
 */
export interface CardsAsks {
  /** The box on the page that all of this is put into. */
  page: HTMLElement;
  take(job: ValleyJobName): void;
  /** The one after it, from the paper: its load is to be fetched. */
  next(job: ValleyJobName): void;
  giveUp(): void;
  /** The line was pressed: the list, please. */
  show(): void;
  /** The card was shut without anything being taken, and the car may go on. */
  shut(): void;
}
export interface Finished {
  job: ValleyJob;
  mark: number;
  /** What it is called, and the note on the door. */
  word: string;
  note: string;
  /** What was measured, line by line: what, and how much. */
  rows: Array<[string, string]>;
  paid: number;
  /** What it was worth, which is more than was paid when the trip to the load was left out; and then, what for. */
  worth: number;
  less: string;
  /** Better than ever before. */
  best: boolean;
  /** What the best was before this, if there was one. */
  was: number | null;
  /** What somebody new has to be told now, in a sentence each. */
  tells: string[];
}
/** How wide the paper at a door is, and about how high on an upright page, CSS pixels: the camera shows the door beside it (valley.ts). */
export const END = { wide: 470, high: 330 };

/** The kite's paper and disc for each kind (garage/kite.ts), as a small square mark. */
const SIGIL: Record<ValleyJob['kind'], [string, string]> = { careful: ['#f4ead2', '#4f7a45'], sideways: ['#f4ead2', '#2f4f8f'], clock: ['#b5301f', '#f0a030'], trouble: ['#231a16', '#f4ead2'] };
const sigil = (kind: ValleyJob['kind']) => `<i class="sigil" style="background:radial-gradient(circle at 50% 50%, ${SIGIL[kind][1]} 0 34%, ${SIGIL[kind][0]} 37%)"></i>`;
export { clock };
const pips = (got: number) => `<span class="pips" role="img" aria-label="${got} of 3">${[1, 2, 3].map((k) => `<i class="${k <= got ? 'on' : ''}"></i>`).join('')}</span>`;

/** The most a job pays. */
const most = (job: ValleyJob) => job.pays + job.slide * (job.most ?? 0);
const paysFor = (job: ValleyJob, mark: 0 | 1 | 2) => (job.kind === 'clock' || job.kind === 'trouble' ? yen(Math.round((job.pays * SHARES[mark]) / 100) * 100) : job.kind === 'sideways' ? yen(job.pays + job.slide * job.marks![mark]) : '');
/** How each kind is paid, where the job does not say so itself (`rule`). */
const RULE: Partial<Record<ValleyJob['kind'], string>> = {
  sideways: 'Each clean slide pays: held for a moment, and gathered up without touching anything. Never twice in one place.',
  clock: 'The clock starts when you drive off, and stops when you stand in the ring. Knocks cost you: what arrives broken is not paid for.',
};
/** Small signs for the figures in the line, so that a count is not read as a part of the clock beside it: a pot, a bell, a kettle and a box. */
const SIGNS = {
  pot: 'M5 3h10v2.4l-1.6 1.2C16.6 8 18 10 18 12.4c0 2.4-1.6 4.4-3.6 5.6H5.6C3.6 16.8 2 14.8 2 12.4 2 10 3.4 8 6.6 6.6L5 5.4Z',
  bell: 'M10 1.5a1.7 1.7 0 0 1 1.6 2.3C14.5 4.6 16 7 16 10v4.5h1.5V17h-15v-2.5H4V10c0-3 1.5-5.4 4.4-6.2A1.7 1.7 0 0 1 10 1.5ZM8 18h4a2 2 0 0 1-4 0Z',
  kettle: 'M8.5 2h3v2.2c2.4.4 4.3 1.9 5 4.1L19 7v3l-2 1.8c.1 2.4-.7 4.5-2 6.2H5c-1.9-2.3-2.6-5.2-1.9-8.6.6-2.9 2.6-4.8 5.4-5.2Z',
  box: 'M2 4h16v4H2ZM3 9.5h14V18H3ZM8 11v2h4v-2Z',
};
const sign = (what: keyof typeof SIGNS) => `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="${SIGNS[what]}" fill="currentColor"/></svg>`;
/** The signs before each kind's count and before its clock. */
const SIGNED: Record<ValleyJob['kind'], [string, string]> = { careful: ['', sign('kettle')], sideways: ['', ''], clock: [sign('box'), ''], trouble: [sign('pot'), sign('bell')] };

const CSS = `
@font-face { font-family:"Dela Gothic One"; font-weight:400; font-display:block; src:url(${dela}) format("woff2"); }
@font-face { font-family:"Zen Maru Gothic"; font-weight:500; font-display:block; src:url(${zen}) format("woff2"); }
@font-face { font-family:"Zen Maru Gothic"; font-weight:900; font-display:block; src:url(${zenBlack}) format("woff2"); }
.vj { --ink:#33261f; --paper:#f1e7ca; --red:#c8412f; --sign:"Dela Gothic One","Arial Black",sans-serif; font:500 14px/1.3 "Zen Maru Gothic",ui-rounded,ui-sans-serif,system-ui,sans-serif; color:var(--ink); font-variant-numeric:tabular-nums; }
.vj button { font:inherit; color:inherit; margin:0; border:0; background:none; padding:0; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; }
.vj b { font-weight:900; }
.vj .sigil { display:block; flex:none; width:22px; height:25px; border:2px solid var(--ink); border-radius:3px; box-sizing:border-box; }
.vj .pips { display:inline-flex; gap:3px; vertical-align:middle; } .vj .pips i { width:11px; height:11px; transform:rotate(45deg) scale(.8); border:2px solid currentColor; box-sizing:border-box; border-radius:1px; } .vj .pips .on { background:var(--red); border-color:var(--red); }
.vj .main { min-height:48px; padding:4px 22px 6px; border-radius:9px; background:var(--red); color:#fff6e2; font:400 17px/1.15 var(--sign); box-shadow:inset 0 0 0 2px #fff6e233, 0 2px 0 #7d2418; }
.vj .plain { min-height:48px; padding:4px 16px; border-radius:9px; background:#fffaf0; box-shadow:inset 0 0 0 1.5px #33261f55; font-weight:900; font-size:14.5px; }
#vj-cards { position:fixed; inset:0; z-index:25; display:none; align-items:center; justify-content:center; padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left)); box-sizing:border-box; background:rgba(20,14,10,.34); touch-action:none; }
#vj-cards.open { display:flex; }
#vj-cards .paper { background:var(--paper); border:2px solid var(--ink); border-radius:12px; box-shadow:0 10px 34px rgba(20,10,0,.45); max-height:100%; box-sizing:border-box; overflow:hidden; display:flex; flex-direction:column; }
#vj-cards h2 { margin:0; font:400 18px/1.15 var(--sign); }
#vj-cards .list { width:min(800px,100%); }
#vj-cards .list header { display:flex; align-items:center; gap:12px; padding:2px 2px 2px 14px; border-bottom:2px solid var(--ink); } #vj-cards .list header span { flex:1; font-size:13px; }
#vj-cards .x { width:46px; height:44px; position:relative; flex:none; } #vj-cards .x::before, #vj-cards .x::after { content:""; position:absolute; left:14px; top:20.5px; width:18px; height:3px; background:currentColor; transform:rotate(45deg); } #vj-cards .x::after { transform:rotate(-45deg); }
#vj-cards .two { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.06fr); min-height:0; flex:1; }
#vj-cards .rows { overflow-y:auto; min-height:0; touch-action:pan-y; overscroll-behavior:contain; border-right:2px solid var(--ink); }
#vj-cards .row { display:grid; grid-template-columns:22px minmax(0,1fr) auto; gap:0 10px; align-items:center; width:100%; min-height:56px; padding:6px 10px 7px 12px; text-align:left; border-bottom:1.5px solid #33261f33; } #vj-cards .row:last-child { border-bottom:0; }
#vj-cards .row b { display:block; font-size:14.5px; line-height:1.15; } #vj-cards .row em { font-style:normal; font-size:12px; line-height:1.22; opacity:.82; }
#vj-cards .rows h3 { margin:0; padding:7px 12px 6px 14px; background:var(--ink); color:#fbeed3; font:400 13.5px/1.2 var(--sign); display:flex; gap:10px; align-items:baseline; } #vj-cards .rows h3 span { flex:1; text-align:right; font:500 12px/1.2 "Zen Maru Gothic",sans-serif; }
#vj-cards .more { margin:0; padding:9px 14px 12px; font-size:12.5px; line-height:1.3; border-top:1.5px solid #33261f33; opacity:.85; }
#vj-cards .row .r { text-align:right; font-size:12px; line-height:1.3; } #vj-cards .row .r b { font-size:14px; }
#vj-cards .row.on { background:#fffaf0; box-shadow:inset 5px 0 0 var(--red); }
#vj-cards .one { display:flex; flex-direction:column; min-height:0; }
#vj-cards .words { flex:1 1 auto; min-height:0; overflow-y:auto; touch-action:pan-y; overscroll-behavior:contain; padding:10px 14px 4px; }
#vj-cards .one .says { font-size:13px; line-height:1.28; margin:4px 0 5px; } #vj-cards .one .way { font-size:13px; line-height:1.25; margin:3px 0 7px; } #vj-cards .one .rule, #vj-cards .one .yours { font-size:12px; line-height:1.28; margin:7px 0 0; } #vj-cards .one .rule { opacity:.85; } #vj-cards .one .yours { font-weight:900; }
#vj-cards .marks { display:grid; grid-template-columns:auto 1fr auto; gap:3px 10px; font-size:12.5px; line-height:1.2; align-items:center; } #vj-cards .marks b { display:block; font-size:13px; } #vj-cards .marks span.v { text-align:right; font-weight:900; }
#vj-cards .do { flex:none; padding:8px 14px 12px; display:flex; gap:8px; flex-wrap:wrap; } #vj-cards .do .main { flex:1 1 auto; } #vj-cards .do .plain { flex:1 1 auto; }
#vj-cards .one .do > * + *, #vj-cards .one .do > :not(:last-child) { padding-left:11px; padding-right:11px; }
/* (It stands aside, and on an upright page at the foot: the door that has just been opened is seen beside it.) */
#vj-cards .end { width:min(${END.wide}px,100%); margin-right:auto; } #vj-cards .end .words { padding:13px 16px 2px; }
#vj-cards .end .top { display:flex; align-items:center; gap:10px; font-weight:900; font-size:14px; } #vj-cards .end .top span { flex:1; }
#vj-cards .end .word { display:flex; align-items:center; gap:14px; margin:7px 0 3px; font:400 27px/1.05 var(--sign); } #vj-cards .end .word .pips { gap:6px; } #vj-cards .end .word .pips i { width:18px; height:18px; border-width:2.5px; }
#vj-cards .end .note { margin:5px 0 9px; padding:7px 11px 8px; background:#fffaf0; border-left:4px solid var(--red); font-size:14px; line-height:1.3; }
#vj-cards .sum { display:grid; grid-template-columns:1fr auto; gap:1px 12px; font-size:13.5px; } #vj-cards .sum span:nth-child(even) { text-align:right; font-weight:900; } #vj-cards .sum .all { font:400 21px/1.35 var(--sign); border-top:1.5px solid #33261f55; margin-top:4px; padding-top:2px; } #vj-cards .sum .new { color:var(--red); font-size:12.5px; font-weight:900; font-family:"Zen Maru Gothic",sans-serif; margin-left:9px; vertical-align:middle; }
#vj-cards .end .tells { margin:7px 0 0; font-size:13px; line-height:1.3; font-weight:900; }
#vj-cards .end .on { margin:7px 0 0; padding-top:6px; border-top:1.5px solid #33261f33; font-size:13px; line-height:1.3; }
#vj-cards .end .do { padding:10px 16px 14px; }
/* (A low page: a phone on its side inside a browser with its bars. Five jobs and the whole of one are seen without scrolling.) */
@media (max-height:400px) and (min-aspect-ratio:1/1) {
  #vj-cards { padding-top:max(5px,env(safe-area-inset-top)); padding-bottom:max(5px,env(safe-area-inset-bottom)); }
  #vj-cards .row { min-height:52px; padding-top:4px; padding-bottom:4px; }
  #vj-cards .one h2 { font-size:16px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } #vj-cards .one .says { font-size:12.5px; line-height:1.24; margin:2px 0 3px; } #vj-cards .one .way { font-size:12.5px; margin:2px 0 5px; } #vj-cards .one .rule, #vj-cards .one .yours { margin-top:5px; }
  #vj-cards .one .words { padding-top:7px; } #vj-cards .one .do { padding:6px 12px 8px; } #vj-cards .one .do button { min-height:44px; }
  #vj-cards .end .words { padding-top:9px; } #vj-cards .end .word { font-size:24px; margin-top:4px; } #vj-cards .end .note { margin:3px 0 6px; } #vj-cards .end .do { padding:7px 14px 9px; }
}
#vj-hang { position:fixed; left:calc(180px + env(safe-area-inset-left)); right:calc(148px + env(safe-area-inset-right)); top:max(calc(58px + env(safe-area-inset-top)), var(--bar, 0px)); z-index:4; display:flex; flex-direction:column; align-items:center; gap:6px; pointer-events:none; }
.vj #vj-line { position:relative; overflow:hidden; display:none; align-items:center; gap:9px; min-height:44px; max-width:100%; box-sizing:border-box; padding:0 14px 0 9px; background:rgba(26,18,14,.8); color:#fbeed3; border-radius:10px; white-space:nowrap; pointer-events:auto; }
.vj #vj-line.on { display:flex; } #vj-line .to { overflow:hidden; text-overflow:ellipsis; font-weight:900; font-size:14px; } #vj-line .far { font-size:13.5px; opacity:.9; } #vj-line .pips .on { background:#ffb547; border-color:#ffb547; }
#vj-line .count, #vj-line .left { display:flex; align-items:center; gap:4px; } #vj-line [hidden] { display:none; } #vj-line svg { flex:none; }
#vj-line b { font:400 19px/1 var(--sign); padding-bottom:3px; } #vj-line .small b { font-size:15px; padding-bottom:2px; } #vj-line .bad { color:#ff9c7c; }
#vj-line .sigil { width:20px; height:23px; border-color:#fbeed3; border-width:1.5px; }
#vj-line.waits { background:#f0b04a; color:#33261f; } #vj-line.waits .sigil { border-color:#33261f; } #vj-line.waits .pips { display:none; }
/* (How long the tail has been out, against how long it has to be: it fills the line's foot, and is lit when that is enough.) */
#vj-line .held { position:absolute; left:0; bottom:0; width:100%; height:5px; background:#ffb547; transform:scaleX(0); transform-origin:0 0; } #vj-line .held.enough { background:#8fe07a; height:7px; }
.vj #vj-again { display:none; min-height:44px; padding:2px 20px 5px; border-radius:10px; background:var(--red); color:#fff6e2; font:400 15px/1 var(--sign); pointer-events:auto; } .vj #vj-again.on { display:block; }
#vj-news { padding:5px 13px 6px; border-radius:8px; background:rgba(26,18,14,.8); color:#fbeed3; font-weight:900; font-size:14px; line-height:1.25; opacity:0; transition:opacity .18s; max-width:min(330px,100%); width:max-content; text-align:center; box-sizing:border-box; } #vj-news.on { opacity:1; } #vj-news.good { background:#b5301f; color:#fff1d6; }
/* (A place's name is no news: ink on the air, with no box round it.) */
#vj-place { display:flex; flex-direction:column; align-items:center; gap:1px; padding:3px 12px 5px; color:#fff6e2; text-align:center; text-shadow:0 0 3px #231a16,0 1px 2px #231a16,0 0 9px rgba(35,26,22,.75); opacity:0; transition:opacity .5s; } #vj-place.on { opacity:1; } #vj-place b { font:400 20px/1.15 var(--sign); } #vj-place span { font-weight:900; font-size:13px; } #vj-place:not(.on) { height:0; padding:0; }
@media (min-width:1101px) and (min-height:561px) { #vj-hang { right:192px; left:192px; } }
/* (Where the page is narrow the way to it is left to the small map, so that there is room for its name.) */
@media (max-width:760px) { #vj-line:not(.waits) .far { display:none; } }
/* A large window is looked at from further away than a phone is. */
@media (min-height:940px) and (min-width:1500px) and (pointer:fine) { #vj-cards .paper, #vj-hang > * { zoom:1.2; } }
@media (max-width:620px) { #vj-line { gap:7px; } #vj-line .sigil { display:none; } }
@media (max-aspect-ratio:1/1) {
  #vj-hang { left:12px; right:12px; top:max(calc(140px + env(safe-area-inset-top)), var(--bar, 0px)); }
  #vj-cards .two { display:flex; flex-direction:column; } #vj-cards .rows { border-right:0; border-bottom:2px solid var(--ink); flex:0 1 auto; } #vj-cards .one { flex:none; max-height:62%; }
  #vj-cards .end { margin:auto auto 0; }
}
`;

type Said = 'to' | 'far' | 'count' | 'left';
/** Seconds the news stands, and the offer to begin again. */
const NEWS = 2.6;
const OFFER = 8;
const NAMED = 4.5;

export interface Cards {
  readonly open: boolean;
  /** The list of the jobs that are to be had, with this one looked at; `on` is the one that is under way. */
  /** `taken`: the one in hand is not on the roof yet. `forLess`: which of them would be paid as done before if he were put there now. */
  list(bests: Bests, open: ValleyJob[], look: ValleyJobName, on: ValleyJobName | null, taken?: boolean, forLess?: (name: ValleyJobName) => boolean, today?: Board & { gift: string }): void;
  /** `far`: how far off the next one waits. */
  finish(what: Finished, next: ValleyJob, far: string): void;
  shut(): void;
  /** The line while driving: false takes it away. With `waits`, it says that this load is to be had near by. */
  line(job: ValleyJob | false, waits?: boolean): void;
  /** Where to, how far, what is counted, and the time that is left: nothing for one that says nothing now. */
  say(what: Said, text: string): void;
  /** How many of the marks are still to be had, or have been reached; and whether the clock and the count look bad. */
  got(marks: number, late: boolean, hurt: boolean): void;
  /** How much of what a slide needs has been held so far, 0 to 1. */
  held(share: number): void;
  /** Offer for a while to begin the job again: there is nothing more to be had from this go. */
  again(): void;
  /** A few words for a moment, or for so many seconds. */
  news(text: string, good?: boolean, seconds?: number): void;
  /** What somebody new has to know now: it stands where the news does, for as long as nothing else is said there, until it is taken away with ''. */
  stands(text: string): void;
  /** Nothing is said any more: neither the news nor a place's name. */
  hush(): void;
  /** A place's name, quietly, for a while: under everything else that is said, and never in place of it. */
  place(title: string, under: string): void;
  /** Once a frame, for the news and the offer to go away again. */
  update(dt: number): void;
}

export function makeCards(asks: CardsAsks): Cards {
  const style = document.createElement('style');
  style.textContent = CSS;
  const sheet = document.createElement('div');
  sheet.id = 'vj-cards';
  sheet.className = 'vj';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Deliveries');
  const hang = document.createElement('div');
  hang.id = 'vj-hang';
  hang.className = 'vj';
  const line = document.createElement('button');
  line.id = 'vj-line';
  line.setAttribute('aria-label', 'The delivery under way');
  line.innerHTML = '<i class="sigil"></i><span class="to"></span><span class="far"></span><span class="pips"><i></i><i></i><i></i></span><span class="count" hidden><i></i><b></b></span><span class="left" hidden><i></i><b></b></span><i class="held"></i>';
  const find = (what: string) => line.querySelector<HTMLElement>(what)!;
  const parts: Record<Said, HTMLElement> = { to: find('.to'), far: find('.far'), count: find('.count b'), left: find('.left b') };
  const bar = find('.held');
  const dots = [...line.querySelectorAll<HTMLElement>('.pips i')];
  line.addEventListener('click', () => asks.show());
  const news = document.createElement('div');
  news.id = 'vj-news';
  news.setAttribute('role', 'status');
  document.head.append(style);
  const again = document.createElement('button');
  again.id = 'vj-again';
  again.textContent = 'Begin again';
  again.addEventListener('click', () => under && asks.take(under.name));
  const place = document.createElement('div');
  place.id = 'vj-place';
  place.setAttribute('role', 'status');
  hang.append(line, again, news, place);
  asks.page.append(sheet, hang);

  let open = false;
  let showing: { bests: Bests; jobs: ValleyJob[]; on: ValleyJobName | null; taken: boolean; forLess: (name: ValleyJobName) => boolean; today: (Board & { gift: string }) | null } | null = null;
  let look: ValleyJobName = VALLEY_JOBS[0].name;
  let under: ValleyJob | false = false;
  let going = false;
  let offered = 0;
  const seen = () => {
    sheet.classList.toggle('open', open);
    line.classList.toggle('on', !!under && !open);
    again.classList.toggle('on', offered > 0 && !!under && !open);
    desk.waits = !!showing;
  };
  /** Shut it; if a job was about to be taken, it is not. */
  const close = () => {
    if (!open) return;
    open = going = false;
    showing = null;
    seen();
  };
  const shut = () => {
    if (!open) return;
    close();
    asks.shut();
  };
  desk.shutCards = shut;
  // (The picture behind the list is not drawn again while it waits, and is lost when the page is turned or was away:
  // for the next frame the valley does not wait, and `update` at that frame's end sets it to waiting again.)
  for (const what of ['resize', 'visibilitychange']) addEventListener(what, () => (desk.waits = false));

  const draw = () => {
    const { bests, jobs, on, taken, forLess, today } = showing!;
    const job = valleyJob(look)!;
    const got = VALLEY_JOBS.reduce((sum, j) => sum + 3 - (bests[j.name]?.mark ?? 3), 0);
    const written = jobs.filter((j) => !j.board);
    const row = (j: ValleyJob) => {
      const best = bests[j.name];
      return `<button class="row ${j === job ? 'on' : ''}" data-look="${j.name}">${sigil(j.kind)}<span><b>${j.title}</b><em>${j.part}</em></span><span class="r"><b>${yen(most(j))}</b>${on === j.name ? (taken ? 'taken' : 'on the way') : best ? `${pips(3 - best.mark)}<br>${yen(best.paid)}` : j.board?.rare ? 'rare' : 'not done yet'}</span></button>`;
    };
    // (The day's stand first, once there are any: they are what is new. Until then it is said below that they will come.)
    const more = nextOpens(written, doneIn(bests));
    const waits = today ? moreToday(today, doneIn(bests)) : '';
    const those = jobs.filter((j) => j.board);
    const day = today && those.length ? `${boardHead(today, 'h3')}${those.map(row).join('')}${waits ? `<p class="more">${waits}</p>` : ''}<h3>Any day</h3>` : '';
    const rows = day + written.map(row).join('');
    const marks = ([0, 1, 2] as const).map((k) => `${pips(3 - k)}<span><b>${job.words[k]}</b>${asksFor(job, k)}</span><span class="v">${paysFor(job, k)}</span>`).join('') + (job.slide && job.most! > job.marks![0] ? `<span></span><span>and each one more, up to ${job.most}</span><span class="v">${yen(job.slide)}</span>` : '');
    const best = bests[job.name];
    const via = boardAbout(job);
    const ways = WAYS.filter(([way]) => best?.ways?.[way] !== undefined).map(([way, called]) => `${called.toLowerCase()} ${time(best!.ways![way]!)}`);
    const yours = best?.figure === undefined ? '' : `<p class="yours">Your best: ${ways.length ? ways.join(', ') : figureOf(job, best.figure)}</p>`;
    // (One that has been done is worth its price again to whoever drives to its load; so that is the red button then, and
    // being put there is the other. What that costs is said over the two.)
    const less = forLess(job.name) && (on !== job.name || taken);
    const costs = less && job.board ? `<p class="yours">Handed in. Once more pays ${yen(Math.round((best!.paid * AGAIN) / 100) * 100)}, and what you do better.</p>` : less ? `<p class="yours">Fetch it yourself, and it pays the whole price again. Put there, it pays ${yen(Math.round((best!.paid * AGAIN) / 100) * 100)}, and what you do better.</p>` : '';
    const buttons = less && on !== job.name && !job.board ? `<button class="main" data-do="next" data-with="${job.name}">Fetch it</button><button class="plain" data-do="take">Take me there</button>` : on === job.name ? `<button class="main" data-do="shut">Drive on</button><button class="plain" data-do="take">${taken ? 'Take me there' : 'Begin again'}</button><button class="plain" data-do="up">Give up</button>` : `<button class="main" data-do="take">${on ? 'Take this instead' : less ? 'Do it again' : 'Take it'}</button>`;
    sheet.innerHTML = `<div class="paper list"><header><h2>Deliveries</h2><span>${those.length ? `${today!.done} of ${FIVE} today, ` : ''}${got} of ${written.length * 3} marks</span><button class="x" data-do="shut" aria-label="Close"></button></header><div class="two"><div class="rows">${rows}${more ? `<p class="more">${more}</p>` : ''}${waits && !those.length ? `<p class="more">${waits}</p>` : ''}</div><div class="one"><div class="words"><h2>${job.title}</h2><p class="says">${job.says}</p><p class="way">${job.load ? `<b>${job.load}</b>, from` : 'From'} ${job.from.called}${via} to <b>${job.to.called}</b>.</p><div class="marks">${marks}</div>${on === job.name || less ? '' : `<p class="rule">${job.rule ?? RULE[job.kind]}</p>`}${yours}${costs}</div><div class="do">${buttons}</div></div></div></div>`;
  };
  /** Putting the car there builds everything round it, which takes a moment: the button says so before the page is busy. */
  const take = (name: ValleyJobName, button: HTMLElement) => {
    if (going) return;
    going = true;
    button.textContent = 'On the way there';
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (!going) return;
        close();
        asks.take(name);
      }, 40)
    );
  };

  sheet.addEventListener('click', (e) => {
    const from = e.target as HTMLElement;
    const row = from.closest<HTMLElement>('[data-look]');
    if (row && showing) {
      const { scrollTop } = sheet.querySelector('.rows')!;
      look = row.dataset.look as ValleyJobName;
      draw();
      sheet.querySelector('.rows')!.scrollTop = scrollTop;
      return;
    }
    const button = from.closest<HTMLElement>('[data-do]');
    const does = button?.dataset.do;
    if (does === 'take') take(look, button!);
    else if (does === 'next') close(), asks.next(button!.dataset.with as ValleyJobName);
    else if (does === 'up') close(), asks.giveUp();
    else if (does === 'shut' || from === sheet) shut();
  });
  // (Before the car hears of it: a card has the keys while it is open.)
  addEventListener('keydown', (e) => {
    if (!open || desk.away) return;
    const step = showing ? { ArrowUp: -1, ArrowDown: 1 }[e.code] : undefined;
    if (step) {
      // (The one before or after it is read, and is in sight in the list.)
      const { jobs } = showing!;
      const to = jobs[jobs.findIndex((j) => j.name === look) + step];
      if (to) {
        const { scrollTop } = sheet.querySelector('.rows')!;
        look = to.name;
        draw();
        sheet.querySelector('.rows')!.scrollTop = scrollTop;
        sheet.querySelector('.row.on')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.repeat) return;
    else if (e.code === 'Escape') shut();
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      // (From one of the paper's buttons to the next: the red one is where Enter is to begin with.)
      const all = [...sheet.querySelectorAll<HTMLElement>('.do button')];
      const on = Math.max(0, all.indexOf((sheet.contains(document.activeElement) ? document.activeElement : sheet.querySelector('.main')) as HTMLElement));
      all[(on + (e.code === 'ArrowRight' ? 1 : all.length - 1)) % all.length]?.focus();
    } else if (e.code === 'Enter') (sheet.contains(document.activeElement) && document.activeElement!.matches('[data-do]') ? (document.activeElement as HTMLElement) : sheet.querySelector<HTMLElement>('.main'))?.click();
    else return;
    e.preventDefault();
  });

  // ---- The line, and the news under it: written only when it says something else.
  const said: Record<Said, string> = { to: '', far: '', count: '', left: '' };
  let marked = -1;
  let share = 0;
  let since = 0;
  let named = 0;
  let passing = '';
  let isGood = false;
  let stood = '';
  /** The one box for words on the road: the news, then a place's name (which has its own), and only then what stands. */
  const write = () => {
    const text = since > 0 ? passing : named > 0 ? '' : stood;
    // (What goes keeps its words while it fades.)
    if (text && news.textContent !== text) news.textContent = text;
    news.classList.toggle('good', since > 0 && isGood);
    news.classList.toggle('on', !!text);
  };
  /** (One thing is said at a time: a place's name waits until the news is gone.) */
  let waits = false;
  const say = (what: Said, text: string) => {
    if (said[what] === text) return;
    parts[what].textContent = said[what] = text;
    if (what === 'count' || what === 'left') find(`.${what}`).hidden = !text;
  };
  return {
    get open() {
      return open;
    },
    list(bests, jobs, at, on, taken = false, forLess = () => false, today = undefined) {
      // (In the order in which they stand in the list, for whoever goes through it by keys.)
      jobs = [...jobs.filter((j) => j.board), ...jobs.filter((j) => !j.board)];
      showing = { bests, jobs, on, taken, forLess, today: today ?? null };
      look = at;
      open = true;
      going = false;
      draw();
      seen();
      // (Further down than the page shows, it is brought into sight, with a piece of the one before it.)
      const [rows, at_] = [sheet.querySelector<HTMLElement>('.rows')!, sheet.querySelector<HTMLElement>('.row.on')];
      if (at_) rows.scrollTop = at_.offsetTop + at_.offsetHeight - rows.offsetTop - rows.clientHeight + 24;
    },
    finish({ job, mark, word, note, rows, paid, worth, best, was, less, tells }, next, far) {
      showing = null;
      open = true;
      going = false;
      look = job.name;
      // (Not when there is something better to say: a phone held flat has no room for both.)
      const again = paid > 0 && !less && !tells.length ? ` Again pays ${yen(Math.round((worth * AGAIN) / 100) * 100)}, and what you do better.` : '';
      const more = less ? `<i class="new" style="font-style:normal">${less}</i>` : best ? `<i class="new" style="font-style:normal">${was === null ? 'your first' : `your best, was ${yen(was)}`}</i>` : '';
      // (The red one is what there is to do now: the next job, or this one once more if there is much left to be had from it.)
      const red = mark < 2 ? 'next' : 'again';
      const buttons = `<button class="${red === 'again' ? 'main' : 'plain'}" data-do="take">Again</button><button class="${red === 'next' ? 'main' : 'plain'}" data-do="next" data-with="${next.name}">Next</button>`;
      sheet.innerHTML = `<div class="paper end"><div class="words"><div class="top">${sigil(job.kind)}<span>${job.title}</span></div><div class="word">${word}${pips(3 - mark)}</div><div class="note">${note}</div><div class="sum">${rows.map(([what, how]) => `<span>${what}</span><span>${how}</span>`).join('')}<span class="all">Paid${more}</span><span class="all">${yen(paid)}</span></div>${tells.map((each) => `<p class="tells">${each}</p>`).join('')}<p class="on">Next, ${far} from here: <b>${next.title}</b>, ${yen(most(next))}.${again}</p></div><div class="do"><button class="plain" data-do="shut">Drive on</button>${buttons}</div></div>`;
      seen();
    },
    shut,
    line(job, waits = false) {
      if (under === job && line.classList.contains('waits') === waits) return;
      under = job;
      offered = 0;
      // (The clock and the count belong to the job that was under way, and go with it: beside a load that waits they would
      // say that it is hurt already.)
      if (!job || waits) say('count', ''), say('left', '');
      line.classList.toggle('waits', waits);
      if (job) {
        const [paper, disc] = SIGIL[job.kind];
        find('.sigil').style.background = `radial-gradient(circle at 50% 50%, ${disc} 0 34%, ${paper} 37%)`;
        find('.count i').innerHTML = SIGNED[job.kind][0];
        find('.left i').innerHTML = SIGNED[job.kind][1];
        // (One of the two is what the job is about, and is the larger.)
        find('.count').classList.toggle('small', job.kind === 'clock');
        find('.left').classList.toggle('small', job.kind !== 'clock');
      }
      seen();
    },
    say,
    got(marks, late, hurt) {
      const now = marks * 4 + Number(late) * 2 + Number(hurt);
      if (now === marked) return;
      marked = now;
      dots.forEach((dot, k) => dot.classList.toggle('on', k < marks));
      find('.left').classList.toggle('bad', late);
      find('.count').classList.toggle('bad', hurt);
    },
    held(now) {
      if (now === share) return;
      share = now;
      bar.style.transform = `scaleX(${now.toFixed(2)})`;
      bar.classList.toggle('enough', now >= 1);
    },
    again() {
      offered = OFFER;
      seen();
    },
    news(text, good = false, seconds = NEWS) {
      passing = text;
      isGood = good;
      since = seconds;
      write();
    },
    stands(text) {
      if (text === stood) return;
      stood = text;
      write();
    },
    hush() {
      since = named = 0;
      waits = false;
      stood = '';
      write();
      place.classList.remove('on');
    },
    place(title, under) {
      // (Nothing: what was still waiting to be said is not true any more.)
      if (!title) return void (waits = false);
      place.innerHTML = '<b></b><span></span>';
      place.firstElementChild!.textContent = title;
      place.lastElementChild!.textContent = under;
      waits = true;
    },
    update(dt) {
      if (waits && since <= 0) (waits = false), (named = NAMED), place.classList.add('on'), write();
      if (named > 0 && (named -= dt) <= 0) place.classList.remove('on'), write();
      if (since > 0 && (since -= dt) <= 0) write();
      if (offered > 0 && (offered -= dt) <= 0) seen();
      desk.waits = !!showing;
    },
  };
}
