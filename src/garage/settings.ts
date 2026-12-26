import { isApple, isFramed, isFull, fill, mayFill, mayPut, offline, onHomeScreen, putThere, standsAlone } from '../homeScreen';
import { wantsTouch } from '../input';
import { homePaper } from './homePaper';
import { savePaper } from './savePaper';

/**
 * THE SETTINGS: the small wheel at the top right of the garage opens a card with one row under another. A row is a few
 * lines in ROWS below, and nothing else has to be told of it.
 *
 * TO ADD ONE, put an object into ROWS where it should stand, or call `addRow` from the file of whatever it sets:
 *
 *   { name: 'sound', title: 'Sound', says: () => 'Engine, tyres and the valley', turn: { is: () => sound.on, to: (on) => sound.set(on) } }
 *   { name: 'loud', title: 'How loud', there: () => sound.on, slide: { from: 0, to: 10, is: () => sound.loud, set: (n) => sound.setLoud(n), low: 'Soft', high: 'Loud' } }
 *   { name: 'again', title: 'Begin again', press: { word: 'Begin', does: () => ... } }
 *   { name: 'code', title: 'Save code', opens: savePaper }          a page of its own behind the row (savePaper.ts is one)
 *
 * `says` is read each time the card is written: a short sentence of what it is now, or what it is for. `there` leaves the row
 * out where it is of no use: a row that cannot do anything here is not shown grey, it is not shown. After a press the card
 * is written again by itself; whoever changes something at another time calls `settings.again()`.
 *
 * It must be kept under a name of its own by whoever it belongs to (safe.ts: `keepText`, `readKept`).
 */
export interface Row {
  name: string;
  title: string;
  says?(): string;
  there?(): boolean;
  /** One of these: a switch, a slider, a button, a page behind it, or none, for a row that only says something. */
  turn?: { is(): boolean; to(on: boolean): unknown };
  slide?: { from: number; to: number; is(): number; set(n: number): unknown; low: string; high: string };
  press?: { word: string; does(): unknown };
  opens?: Paper;
}
/** A page behind a row. `html` is written again only when it says something else than before, so what is being typed into it stays. */
export interface Paper {
  title(): string;
  html(): string;
  /** What stands under the part that scrolls. */
  foot?(): string;
  /** A button with `data-act="set"` and `data-with="press:<what>"` was pressed. */
  press?(what: string, card: Card): unknown;
  /** One step back out inside this page: false if there is none, and the rows come next. */
  back?(): boolean;
}
/** What a page can do to the card, and say on the picture. */
export interface Card {
  el: HTMLElement;
  again(): void;
  say(words: string, good?: boolean): void;
}

const ROWS: Row[] = [
  { name: 'newer', title: 'There is a newer game', says: () => 'It opens the next time you come, or now. Nothing you have is lost.', there: () => offline.newer, press: { word: 'Open it', does: () => location.reload() } },
  { name: 'full', title: 'Full screen', says: () => 'Without the bars of the browser', there: mayFill, turn: { is: isFull, to: fill } },
  { name: 'put', title: 'On the home screen', says: () => 'With a picture of its own, like any other game', there: mayPut, press: { word: 'Put it there', does: putThere } },
  { name: 'home', title: 'On the home screen', says: () => 'With a picture of its own, like any other game', there: () => !mayPut() && !isFramed && !standsAlone() && (isApple || wantsTouch()), opens: homePaper },
  { name: 'code', title: 'Save code', says: () => 'Take what you have to another phone', opens: savePaper },
  {
    name: 'net',
    title: 'Without the net',
    there: () => offline.is !== 'no',
    says: () => ({ no: '', waits: 'Not yet. It is made ready when the net has time for it.', coming: `Being made ready: ${Math.floor(offline.share * 100)} %`, full: 'Your phone has too little room left for it.', whole: 'Ready. The game opens and plays with no net at all.' })[offline.is],
  },
];
/** `before` is the name of the row it stands before; without one it is the last. */
export function addRow(row: Row, before?: string): void {
  const at = ROWS.findIndex((r) => r.name === before);
  ROWS.splice(at < 0 ? ROWS.length : at, 0, row);
}

export const SETTINGS_CSS = `
#g-gear { position:fixed; right:calc(8px + env(safe-area-inset-right)); top:calc(8px + env(safe-area-inset-top)); z-index:4; width:48px; height:48px; display:grid; place-items:center; } #g-gear svg { width:30px; height:30px; filter:drop-shadow(0 1px 3px rgba(12,7,5,.9)); } #g-gear i { position:absolute; right:6px; top:7px; width:11px; height:11px; border-radius:50%; background:var(--red); border:1.5px solid #231a16; }
.g .set { display:grid; grid-template-columns:1fr auto; align-items:center; gap:2px 14px; width:100%; min-height:58px; padding:8px 0; text-align:left; border-bottom:1.5px dashed rgba(251,238,211,.2); box-sizing:border-box; } .g .set:last-child { border-bottom:0; }
.g .set b { display:block; font-size:16px; line-height:1.2; } .g .set span { display:block; font-size:13px; line-height:1.3; color:var(--soft); } .g .set .word { font-weight:900; font-size:14.5px; text-decoration:underline; text-underline-offset:4px; color:var(--ink); }
.g .set .turn { width:50px; height:28px; border-radius:15px; background:#4a3a2e; border:var(--line); position:relative; box-sizing:border-box; } .g .set .turn::after { content:""; position:absolute; left:3px; top:2.5px; width:20px; height:20px; border-radius:50%; background:var(--soft); transition:transform .12s; } .g .set[aria-checked=true] .turn { background:var(--red); } .g .set[aria-checked=true] .turn::after { transform:translateX(21px); background:#fff1d6; }
.g .set .on { width:10px; height:10px; border-right:3px solid var(--ink); border-top:3px solid var(--ink); transform:rotate(45deg); margin-right:6px; }
.g .set.dial { display:block; } .g .set.dial .t b { font-size:16px; }
#g-sheet .to-rows { order:-1; margin:0 -6px 0 -14px; } #g-sheet .to-rows::before { left:18px; top:17px; width:11px; height:11px; background:none; border-left:3px solid; border-bottom:3px solid; } #g-sheet .to-rows::after { display:none; }
#g-sheet .in p.set-says { margin:0 0 10px; font-size:14.5px; line-height:1.4; } #g-sheet .in h3 { margin:16px 0 6px; font-size:16px; } #g-sheet .in h3:first-child { margin-top:4px; }
#g-sheet textarea { display:block; width:100%; box-sizing:border-box; height:66px; resize:none; font:500 16px/1.3 ui-monospace,Menlo,Consolas,monospace; color:#231a16; background:#f6eedb; border:2px solid #120c09; border-radius:4px; padding:7px 9px; user-select:text; -webkit-user-select:text; touch-action:pan-y; word-break:break-all; } #g-sheet textarea::placeholder { color:#7d6a55; font-family:"Zen Maru Gothic",sans-serif; }
#g-sheet .two-of { display:flex; gap:10px; margin:9px 0 0; } #g-sheet .two-of > * { flex:1; }
.g .quiet { min-height:46px; padding:6px 12px 7px; border:var(--line); border-radius:3px; font-weight:900; font-size:14.5px; text-align:center; background:rgba(251,238,211,.07); }
#g-sheet .wrong { margin:9px 0 0; color:#ffab8f; font-weight:900; font-size:14px; line-height:1.35; }
#g-sheet table.held td, #g-sheet table.held th { padding:6px 0 6px 10px; font-size:14px; } #g-sheet table.held th { font-weight:900; font-size:12.5px; line-height:1.2; color:var(--soft); text-align:right; vertical-align:bottom; } #g-sheet table.held td:first-child { padding-left:0; } #g-sheet table.held td + td { text-align:right; font-weight:900; } #g-sheet table.held td:nth-child(3) { color:var(--soft); } #g-sheet table.held tr:last-child td { font-size:14px; border-bottom:0; } #g-sheet table.held tr:last-child td:first-child { font-weight:inherit; } @media (max-height:430px) { #g-sheet table.held td, #g-sheet table.held th { padding-top:3px; padding-bottom:3px; } #g-sheet table.held th { white-space:nowrap; } }
#g-sheet ol { margin:0; padding:0 0 0 24px; font-size:14.5px; line-height:1.4; } #g-sheet ol li { padding:0 0 11px 4px; } #g-sheet ol li::marker { font-weight:900; color:#ff8a72; } #g-sheet ol .quiet { display:block; width:100%; margin-top:7px; }
`;
/** The small wheel. It has eight teeth, and a dot when it has something to say. */
export const gear = (): string =>
  `<button id="g-gear" data-act="open" data-with="settings" aria-label="Settings"><svg viewBox="0 0 48 48" aria-hidden="true"><g fill="#fbeed3" stroke="#231a16" stroke-width="2.4" stroke-linejoin="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M20 11l1.6-8h4.8L28 11z" transform="rotate(${a} 24 24)"/>`).join('')}<circle cx="24" cy="24" r="14"/></g><circle cx="24" cy="24" r="14" fill="#fbeed3"/><circle cx="24" cy="24" r="5.6" fill="#231a16"/></svg>${offline.newer ? '<i></i>' : ''}</button>`;

export class Settings {
  private at: Paper | null = null;
  private sheet: HTMLElement | null = null;
  private said = '';
  constructor(private paint: () => void, private say: (words: string, good?: boolean) => void) {
    // (What the phone or the worker does by itself is seen on the open card.)
    onHomeScreen(() => this.paint());
  }
  again = (): void => this.paint();
  /** One step back out: false if the rows themselves are what is shown. */
  back(): boolean {
    if (!this.at) return false;
    if (!this.at.back?.()) this.at = null;
    return true;
  }
  /** Opened afresh, it begins with the rows. */
  begin(): void {
    while (this.back());
    this.said = '';
  }
  /** Write itself into the garage's sheet: only what has changed, or what is being typed would be gone. */
  into(sheet: HTMLElement): void {
    if (!this.sheet) {
      sheet.addEventListener('input', ({ target }) => {
        const { set } = (target as HTMLInputElement).dataset;
        const slide = set && ROWS.find((r) => r.name === set)?.slide;
        if (!slide) return;
        slide.set(+(target as HTMLInputElement).value);
        (target as HTMLElement).closest('.set')!.querySelector('output')!.textContent = String(slide.is());
      });
      // (The garage's own keys leave a box alone that is written in: so Esc leaves the box first.)
      sheet.addEventListener('keydown', ({ code, target }) => code === 'Escape' && target instanceof HTMLTextAreaElement && target.blur());
      // (An iPhone leaves the page pushed up after its keyboard has gone.)
      sheet.addEventListener('focusout', () => scrollTo(0, 0));
    }
    this.sheet = sheet;
    const { at } = this;
    const foot = at?.foot?.() ?? '';
    const html = `<header><h2>${at?.title() ?? 'Settings'}</h2><button class="shut${at ? ' to-rows' : ''}" data-act="back" aria-label="${at ? 'Back' : 'Close'}"></button></header><div class="in">${at?.html() ?? ROWS.filter((r) => r.there?.() ?? true).map(rowOf).join('')}</div>${foot && `<div class="foot">${foot}</div>`}`;
    if (html === this.said && sheet.querySelector('.in')) return;
    this.said = html;
    sheet.innerHTML = html;
  }
  /** `row:<name>`, or `press:<what>` for the page that is open. */
  press(with_: string): unknown {
    const [kind, name] = [with_.slice(0, with_.indexOf(':')), with_.slice(with_.indexOf(':') + 1)];
    if (kind === 'press') return this.at?.press?.(name, { el: this.sheet!, again: this.again, say: this.say });
    const row = ROWS.find((r) => r.name === name);
    if (row?.opens) this.at = row.opens;
    return row?.turn ? row.turn.to(!row.turn.is()) : row?.press?.does();
  }
}

function rowOf({ name, title, says, turn, slide, press, opens }: Row): string {
  const words = `<div><b>${title}</b>${says ? `<span>${says()}</span>` : ''}</div>`;
  if (slide) return `<label class="set dial" style="--o:14px"><span class="t"><b>${title}</b><output>${slide.is()}</output></span><input type="range" min="${slide.from}" max="${slide.to}" step="1" value="${slide.is()}" data-set="${name}"><span class="e"><span>${slide.low}</span><span>${slide.high}</span></span></label>`;
  if (turn) return `<button class="set" data-act="set" data-with="row:${name}" role="switch" aria-checked="${turn.is()}">${words}<i class="turn"></i></button>`;
  if (press || opens) return `<button class="set" data-act="set" data-with="row:${name}">${words}${press ? `<span class="word">${press.word}</span>` : '<i class="on"></i>'}</button>`;
  return `<div class="set">${words}</div>`;
}
