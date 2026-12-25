import dela from '../garage/fonts/dela-gothic-one-400.woff2?inline';
import zen from '../garage/fonts/zen-maru-gothic-500.woff2?inline';
import zenBlack from '../garage/fonts/zen-maru-gothic-900.woff2?inline';
import { yen } from '../garage/goods';
import type { Bests } from './jobsBest';
import { BELL, KETTLE, SHARES, VALLEY_JOBS, type ValleyJob, type ValleyJobName } from './jobsList';

/**
 * The deliveries' papers: the list of jobs, the one line that is read while driving, and the paper when a load has been
 * handed in. It holds no rules: it shows what it is told, and says what was pressed.
 *
 * It is laid out for a phone on its side first: the line hangs under the page's buttons at the top, in the middle, where
 * neither thumb, nor the dial, nor the pedals, nor the small map are. Nothing is written to the page unless it is
 * another thing than what stands there.
 */
export interface CardsAsks {
  take(job: ValleyJobName): void;
  giveUp(): void;
  /** The line was pressed: the list, please. */
  show(): void;
  /** The card was shut, and the car may go on. */
  shut(): void;
}
export interface Finished {
  job: ValleyJob;
  mark: number;
  /** What was measured, line by line: what, and how much. */
  rows: Array<[string, string]>;
  paid: number;
  /** Better than ever before. */
  best: boolean;
  /** What the best was before this, if there was one. */
  was: number | null;
}

/** The kite's paper and disc for each kind (garage/kite.ts), as a small square mark. */
const SIGIL: Record<ValleyJob['kind'], [string, string]> = { careful: ['#f4ead2', '#4f7a45'], sideways: ['#f4ead2', '#2f4f8f'], clock: ['#b5301f', '#f0a030'], trouble: ['#231a16', '#f4ead2'] };
const sigil = (kind: ValleyJob['kind']) => `<i class="sigil" style="background:radial-gradient(circle at 50% 50%, ${SIGIL[kind][1]} 0 34%, ${SIGIL[kind][0]} 37%)"></i>`;
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const pips = (got: number) => `<span class="pips" role="img" aria-label="${got} of 3">${[1, 2, 3].map((k) => `<i class="${k <= got ? 'on' : ''}"></i>`).join('')}</span>`;

/** What a mark asks for, in a few words. */
export function asksFor(job: ValleyJob, mark: 0 | 1 | 2): string {
  const n = job.marks![mark];
  if (job.kind === 'clock') return `under ${clock(n)}`;
  if (job.kind === 'sideways') return n === 1 ? 'one clean slide' : `${n} clean slides`;
  if (job.kind === 'trouble') return `${n} pots’ worth`;
  return `${Math.round(n * 100)}% whole${mark === 0 ? `, by ${clock(KETTLE)}` : ''}`;
}
/** The most a job pays. */
const most = (job: ValleyJob) => job.pays + job.slide * (job.most ?? 0);
const paysFor = (job: ValleyJob, mark: 0 | 1 | 2) => (job.kind === 'clock' || job.kind === 'trouble' ? yen(job.pays * SHARES[mark]) : job.kind === 'sideways' ? yen(job.pays + job.slide * job.marks![mark]) : '');
const RULE: Record<ValleyJob['kind'], string> = {
  careful: `Paid by how whole it is. Knocks hurt it, and so do the arches taken fast. The kettle boils at ${clock(KETTLE)}.`,
  sideways: 'Each clean slide pays: out, held, and gathered up without touching anything. Never twice in one place.',
  clock: 'The clock starts when your wheels turn, and stops when you stand in the ring.',
  trouble: `A barrel is two pots’ worth, a cart five, a stall’s roof twelve. The bell rings at ${clock(BELL)}, and by then you stand in the ring over the river.`,
};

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
#vj-cards .two { display:grid; grid-template-columns:minmax(0,1.28fr) minmax(0,1fr); min-height:0; flex:1; }
#vj-cards .rows { overflow-y:auto; touch-action:pan-y; overscroll-behavior:contain; border-right:2px solid var(--ink); }
#vj-cards .row { display:grid; grid-template-columns:22px minmax(0,1fr) auto; gap:0 10px; align-items:center; width:100%; min-height:62px; padding:6px 10px 7px 12px; text-align:left; border-bottom:1.5px solid #33261f33; } #vj-cards .row:last-child { border-bottom:0; }
#vj-cards .row b { display:block; font-size:14.5px; line-height:1.15; } #vj-cards .row em { font-style:normal; font-size:12px; line-height:1.22; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; opacity:.82; margin-top:1px; }
#vj-cards .row .r { text-align:right; font-size:12px; line-height:1.3; } #vj-cards .row .r b { font-size:14px; }
#vj-cards .row.on { background:#fffaf0; box-shadow:inset 5px 0 0 var(--red); }
#vj-cards .one { padding:10px 14px 12px; display:flex; flex-direction:column; min-height:0; overflow-y:auto; touch-action:pan-y; }
#vj-cards .one .way { font-size:13px; line-height:1.25; margin:3px 0 7px; } #vj-cards .one .rule { font-size:12px; line-height:1.28; opacity:.85; margin:7px 0 9px; }
#vj-cards .marks { display:grid; grid-template-columns:auto 1fr auto; gap:3px 10px; font-size:12.5px; line-height:1.2; align-items:center; } #vj-cards .marks b { display:block; font-size:13px; } #vj-cards .marks span.v { text-align:right; font-weight:900; }
#vj-cards .do { margin-top:auto; padding-top:8px; display:flex; gap:8px; flex-wrap:wrap; } #vj-cards .do .main { flex:1 1 auto; } #vj-cards .do .plain { flex:1 1 auto; }
#vj-cards .one .do > * + *, #vj-cards .one .do > :not(:last-child) { padding-left:11px; padding-right:11px; }
#vj-cards .end { width:min(470px,100%); padding:13px 16px 14px; overflow-y:auto; }
#vj-cards .end .top { display:flex; align-items:center; gap:10px; font-weight:900; font-size:14px; } #vj-cards .end .top span { flex:1; }
#vj-cards .end .word { display:flex; align-items:center; gap:14px; margin:7px 0 3px; font:400 27px/1.05 var(--sign); } #vj-cards .end .word .pips { gap:6px; } #vj-cards .end .word .pips i { width:18px; height:18px; border-width:2.5px; }
#vj-cards .end .note { margin:5px 0 9px; padding:7px 11px 8px; background:#fffaf0; border-left:4px solid var(--red); font-size:14px; line-height:1.3; }
#vj-cards .sum { display:grid; grid-template-columns:1fr auto; gap:1px 12px; font-size:13.5px; } #vj-cards .sum span:nth-child(even) { text-align:right; font-weight:900; } #vj-cards .sum .all { font:400 21px/1.35 var(--sign); border-top:1.5px solid #33261f55; margin-top:4px; padding-top:2px; } #vj-cards .sum .new { color:var(--red); font-size:12.5px; font-weight:900; font-family:"Zen Maru Gothic",sans-serif; margin-left:9px; vertical-align:middle; }
#vj-cards .end .do { margin-top:11px; }
#vj-line { position:fixed; left:50%; top:calc(48px + env(safe-area-inset-top)); transform:translateX(-50%); z-index:4; display:none; align-items:center; gap:9px; min-height:44px; max-width:min(420px,calc(100vw - 370px)); padding:0 14px 0 9px; background:rgba(26,18,14,.8); color:#fbeed3; border-radius:10px; white-space:nowrap; }
#vj-line.on { display:flex; } #vj-line .to { overflow:hidden; text-overflow:ellipsis; font-weight:900; font-size:13.5px; } #vj-line .far { font-size:13.5px; opacity:.9; } #vj-line .how { font:400 19px/1 var(--sign); padding-bottom:3px; } #vj-line .how.late { color:#ff9c7c; } #vj-line .pips .on { background:#ffb547; border-color:#ffb547; }
#vj-line .sigil { width:20px; height:23px; border-color:#fbeed3; border-width:1.5px; }
#vj-news { position:fixed; left:50%; top:calc(98px + env(safe-area-inset-top)); transform:translateX(-50%); z-index:4; padding:5px 13px 6px; border-radius:8px; background:rgba(26,18,14,.8); color:#fbeed3; font-weight:900; font-size:14px; line-height:1.25; pointer-events:none; opacity:0; transition:opacity .18s; max-width:min(330px,calc(100vw - 28px)); width:max-content; text-align:center; box-sizing:border-box; } #vj-news.on { opacity:1; } #vj-news.good { background:#b5301f; color:#fff1d6; }
@media (max-aspect-ratio:1/1) {
  #vj-line { top:calc(140px + env(safe-area-inset-top)); max-width:calc(100vw - 24px); } #vj-news { top:calc(190px + env(safe-area-inset-top)); }
  #vj-cards .two { display:flex; flex-direction:column; overflow-y:auto; touch-action:pan-y; } #vj-cards .rows { border-right:0; border-bottom:2px solid var(--ink); overflow:visible; flex:none; } #vj-cards .row em { -webkit-line-clamp:3; } #vj-cards .one { overflow:visible; flex:none; gap:0; }
}
`;

export interface Cards {
  readonly open: boolean;
  /** The list of jobs, with this one looked at; `on` is the one that is under way. */
  list(bests: Bests, look: ValleyJobName, on: ValleyJobName | null): void;
  finish(what: Finished, next: ValleyJobName): void;
  shut(): void;
  /** The line while driving: false takes it away. */
  line(job: ValleyJob | false): void;
  say(what: 'to' | 'far' | 'how', text: string): void;
  /** How many of the marks are still to be had, or have been reached; and whether it is getting late. */
  got(marks: number, late: boolean): void;
  /** A few words for a moment. */
  news(text: string, good?: boolean): void;
  /** Once a frame, for the news to go away again. */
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
  const line = document.createElement('button');
  line.id = 'vj-line';
  line.className = 'vj';
  line.setAttribute('aria-label', 'The delivery under way');
  line.innerHTML = '<i class="sigil"></i><span class="to"></span><span class="far"></span><span class="pips"><i></i><i></i><i></i></span><span class="how"></span>';
  const parts = { to: line.querySelector<HTMLElement>('.to')!, far: line.querySelector<HTMLElement>('.far')!, how: line.querySelector<HTMLElement>('.how')! };
  const dots = [...line.querySelectorAll<HTMLElement>('.pips i')];
  // (The line is a small black board by itself: only the wrapper's fonts and colours are the papers'.)
  line.style.cssText = 'border:0;margin:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent';
  line.addEventListener('click', () => asks.show());
  const news = document.createElement('div');
  news.id = 'vj-news';
  news.className = 'vj';
  news.setAttribute('role', 'status');
  document.head.append(style);
  document.body.append(sheet, line, news);

  let open = false;
  let showing: { bests: Bests; on: ValleyJobName | null } | null = null;
  let look: ValleyJobName = VALLEY_JOBS[0].name;
  let under: ValleyJob | false = false;
  let going = false;
  const seen = () => {
    sheet.classList.toggle('open', open);
    line.classList.toggle('on', !!under && !open);
  };
  const shut = () => {
    if (!open) return;
    open = going = false;
    showing = null;
    seen();
  };

  const draw = () => {
    const { bests, on } = showing!;
    const job = VALLEY_JOBS.find((j) => j.name === look)!;
    const got = VALLEY_JOBS.reduce((sum, j) => sum + 3 - (bests[j.name]?.mark ?? 3), 0);
    const rows = VALLEY_JOBS.map((j) => {
      const best = bests[j.name];
      return `<button class="row ${j === job ? 'on' : ''}" data-look="${j.name}">${sigil(j.kind)}<span><b>${j.title}</b><em>${j.says}</em></span><span class="r"><b>${yen(most(j))}</b>${on === j.name ? 'on the way' : best ? `${pips(3 - best.mark)}<br>${yen(best.paid)}` : 'not done yet'}</span></button>`;
    }).join('');
    const marks = ([0, 1, 2] as const).map((k) => `${pips(3 - k)}<span><b>${job.words[k]}</b>${asksFor(job, k)}</span><span class="v">${paysFor(job, k)}</span>`).join('');
    const buttons = on === job.name ? '<button class="main" data-do="shut">Drive on</button><button class="plain" data-do="take">Begin again</button><button class="plain" data-do="up">Give up</button>' : `<button class="main" data-do="take">${on ? 'Take this instead' : 'Take it'}</button>`;
    sheet.innerHTML = `<div class="paper list"><header><h2>Deliveries</h2><span>${got} of ${VALLEY_JOBS.length * 3} marks</span><button class="x" data-do="shut" aria-label="Close"></button></header><div class="two"><div class="rows">${rows}</div><div class="one"><h2>${job.title}</h2><p class="way">${job.load ? `<b>${job.load}</b>, from` : 'From'} ${job.from.called} to <b>${job.to.called}</b>.</p><div class="marks">${marks}</div>${on === job.name ? '' : `<p class="rule">${RULE[job.kind]}</p>`}<div class="do">${buttons}</div></div></div></div>`;
  };
  /** Putting the car there builds everything round it, which takes a moment: the button says so before the page is busy. */
  const take = (name: ValleyJobName, button: HTMLElement) => {
    if (going) return;
    going = true;
    button.textContent = 'On the way there';
    requestAnimationFrame(() =>
      setTimeout(() => {
        shut();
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
    if (does === 'take') take((button!.dataset.with as ValleyJobName | undefined) ?? look, button!);
    else if (does === 'up') shut(), asks.giveUp();
    else if (does === 'shut' || from === sheet) shut(), asks.shut();
  });
  // (Before the car hears of it: a card has the keys while it is open.)
  addEventListener('keydown', (e) => {
    if (!open || e.repeat) return;
    if (e.code === 'Escape') shut(), asks.shut();
    else if (e.code === 'Enter') sheet.querySelector<HTMLElement>('.main')?.click();
    else return;
    e.preventDefault();
  });

  // ---- The line, and the news under it: written only when it says something else.
  const said = { to: '', far: '', how: '' };
  let marked = -1;
  let since = 0;
  return {
    get open() {
      return open;
    },
    list(bests, at, on) {
      showing = { bests, on };
      look = at;
      open = true;
      going = false;
      draw();
      seen();
    },
    finish({ job, mark, rows, paid, best, was }, next) {
      showing = null;
      open = true;
      going = false;
      look = job.name;
      const more = best ? `<i class="new" style="font-style:normal">${was === null ? 'your first' : `your best, was ${yen(was)}`}</i>` : '';
      sheet.innerHTML = `<div class="paper end"><div class="top">${sigil(job.kind)}<span>${job.title}</span></div><div class="word">${job.words[mark]}${pips(3 - mark)}</div><div class="note">${job.notes[mark < 2 ? 0 : 1]}</div><div class="sum">${rows.map(([what, how]) => `<span>${what}</span><span>${how}</span>`).join('')}<span class="all">Paid${more}</span><span class="all">${yen(paid)}</span></div><div class="do"><button class="plain" data-do="shut">Drive on</button><button class="plain" data-do="take">Again</button><button class="main" data-do="take" data-with="${next}">Next</button></div></div>`;
      seen();
    },
    shut,
    line(job) {
      under = job;
      if (job) {
        const [paper, disc] = SIGIL[job.kind];
        line.querySelector<HTMLElement>('.sigil')!.style.background = `radial-gradient(circle at 50% 50%, ${disc} 0 34%, ${paper} 37%)`;
      }
      seen();
    },
    say(what, text) {
      if (said[what] !== text) parts[what].textContent = said[what] = text;
    },
    got(marks, late) {
      const now = marks * 2 + Number(late);
      if (now === marked) return;
      marked = now;
      dots.forEach((dot, k) => dot.classList.toggle('on', k < marks));
      parts.how.classList.toggle('late', late);
    },
    news(text, good = false) {
      news.textContent = text;
      news.classList.toggle('good', good);
      news.classList.add('on');
      since = 2.6;
    },
    update(dt) {
      if (since > 0 && (since -= dt) <= 0) news.classList.remove('on');
    },
  };
}
