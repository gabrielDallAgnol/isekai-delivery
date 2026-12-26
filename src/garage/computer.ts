import type { Art } from './art';
import { GAMES, newGame, type Game, type GameName } from './games';
import { DECOR, decorNamed, yen, type DecorName, type Job } from './goods';
import { boardHead } from '../valley/boardWords';
import { giftToday } from './dayGift';
import { board, isFurther, isRare, OLD_TOWN, partOf, waiting, WORK } from './work';
import type { Save } from './save';

/**
 * The old computer on the desk, as a computer: a desktop with a bar along its top, programs that open in windows, and a
 * picture behind them. It is this game's own and copies nobody's. The owner asked for it on 25 December 2026: "the jobs
 * but also some mini games and some other small features like maybe other car offers in the future or some specific
 * decorations".
 *
 * Like the rest of the page it holds no rules: it shows what it is given and says what was pressed (`data-act`). Only
 * the two small games run here, and what they come to is said as an act too.
 */
export type AppName = 'work' | 'market' | GameName | 'book' | 'walls';
export const APPS: Array<{ name: AppName; title: string; bar: string }> = [
  { name: 'work', title: 'Job board', bar: '#2c5568' },
  { name: 'market', title: 'Market', bar: '#a63a28' },
  { name: 'hairpins', title: GAMES.hairpins.title, bar: '#33593f' },
  { name: 'roof', title: GAMES.roof.title, bar: '#8a5a22' },
  { name: 'book', title: 'Log book', bar: '#574469' },
  { name: 'walls', title: 'Wallpaper', bar: '#4a4a48' },
];
export const isApp = (name: string): name is AppName => APPS.some((a) => a.name === name);

// ---- What is behind the windows --------------------------------------------------------------------------------------
const svg = (body: string, box = '0 0 800 500', more = 'preserveAspectRatio="xMidYMax slice"') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${more}>${body}</svg>`;
const url = (picture: string) => `url("data:image/svg+xml,${encodeURIComponent(picture)}")`;
const ridge = (y: number, high: number, n: number, colour: string) => {
  let d = `M0 500 V${y}`;
  for (let x = 0; x <= 800; x += 40) d += ` L${x} ${(y - Math.abs(Math.sin(x * 0.011 * n + n * 1.7)) * high - Math.abs(Math.sin(x * 0.027 + n)) * high * 0.35).toFixed(0)}`;
  return `<path d="${d} V500 Z" fill="${colour}"/>`;
};
export type WallName = 'dusk' | 'waves' | 'night' | 'indigo';
/** Each: its name, how it is laid, and one colour that stands for it on the small screen in the room. */
export const WALLS: Record<WallName, { title: string; css: string; dab: string }> = {
  dusk: { title: 'Dusk on the pass', dab: '#c97f52', css: `${url(svg(`<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#51688a"/><stop offset=".55" stop-color="#d99a68"/><stop offset="1" stop-color="#f2cf94"/></linearGradient></defs><rect width="800" height="500" fill="url(#a)"/><circle cx="560" cy="250" r="46" fill="#f6e2b0"/>${ridge(330, 90, 1, '#8b6f78')}${ridge(390, 70, 2, '#5d5468')}${ridge(450, 60, 3, '#363a4c')}`))} center bottom / cover` },
  waves: { title: 'Blue waves', dab: '#2f6a86', css: `${url(svg([0, 1].flatMap((r) => [0, 1, 2].map((c) => [26, 19, 12, 5].map((q, i) => `<circle cx="${c * 54 + (r ? 27 : 0) - 27}" cy="${r * 15 + 28}" r="${q}" fill="${i % 2 ? '#e8dcbe' : '#2f6a86'}" stroke="#1f4a60" stroke-width="1.4"/>`).join(''))).join(''), '0 0 54 30', ''))} 0 0 / 81px 45px #2f6a86` },
  night: { title: 'Night road', dab: '#26355a', css: `${url(svg(`<rect width="800" height="500" fill="#1d2947"/>${Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 137) % 800}" cy="${(i * 71) % 300}" r="${i % 5 ? 1.2 : 2.2}" fill="#f3e8cf" opacity="${0.35 + (i % 4) * 0.2}"/>`).join('')}<circle cx="190" cy="120" r="34" fill="#f3e6bf"/>${ridge(380, 90, 2, '#16203a')}${ridge(450, 50, 1, '#0f1729')}<path d="M330 500 Q440 440 380 410 T470 350" fill="none" stroke="#c79a4a" stroke-width="7"/>`))} center bottom / cover` },
  indigo: { title: 'Indigo cloth', dab: '#33466e', css: `${url(svg('<rect width="44" height="44" fill="#33466e"/><path d="M22 6v32M6 22h32" stroke="#dfe3ea" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M0 0l8 8M44 0l-8 8M0 44l8-8M44 44l-8-8" stroke="#8fa0c2" stroke-width="2"/>', '0 0 44 44', ''))} 0 0 / 44px 44px #33466e` },
};
export const isWall = (name: unknown): name is WallName => typeof name === 'string' && name in WALLS;

// ---- The programs' small pictures: the owner's sheet (apps.png) goes before these ------------------------------------
const L = 'stroke="#231a16" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const PICTURES: Record<AppName, string> = {
  work: `<rect x="8" y="9" width="32" height="34" rx="3" fill="#b98247" ${L}/><path d="M14 16h20v21H14z" fill="#f6ecd2" ${L}/><path d="M18 22h12M18 27h12M18 32h7" fill="none" ${L}/><rect x="18" y="5" width="12" height="8" rx="2" fill="#c8412f" ${L}/>`,
  market: `<path d="M7 20h34v22H7z" fill="#e8d3a2" ${L}/><path d="M5 9h38l3 11H2z" fill="#c8412f" ${L}/><path d="M13 9l-2 11M24 9v11M35 9l2 11" fill="none" ${L}/><rect x="13" y="27" width="10" height="15" fill="#33593f" ${L}/><rect x="28" y="27" width="8" height="7" fill="#f6ecd2" ${L}/>`,
  hairpins: `<rect x="5" y="5" width="38" height="38" rx="7" fill="#3f6b4d" ${L}/><path d="M17 43c0-10 18-8 18-16S15 20 17 5" fill="none" stroke="#231a16" stroke-width="11"/><path d="M17 43c0-10 18-8 18-16S15 20 17 5" fill="none" stroke="#e9dcc0" stroke-width="7"/><rect x="26" y="20" width="9" height="13" rx="2.5" fill="#d2432e" ${L} transform="rotate(-24 30 26)"/>`,
  roof: `<rect x="15" y="5" width="18" height="11" rx="1.5" fill="#e0c06c" ${L}/><rect x="11" y="16" width="24" height="11" rx="1.5" fill="#c08a4c" ${L}/><path d="M4 41c-1-7 2-8 8-8l4-6h16l6 6c5 0 7 2 6 8z" fill="#d2432e" ${L}/><circle cx="14" cy="41" r="4.4" fill="#c9ccc6" ${L}/><circle cx="34" cy="41" r="4.4" fill="#c9ccc6" ${L}/>`,
  book: `<path d="M9 6h27a4 4 0 0 1 4 4v32H13a4 4 0 0 1-4-4z" fill="#574469" ${L}/><path d="M13 37h27" fill="none" ${L}/><path d="M17 13h16v9H17z" fill="#f6ecd2" ${L}/><path d="M30 6v0" ${L}/>`,
  walls: `<rect x="5" y="8" width="38" height="29" rx="2" fill="#f0c98a" ${L}/><circle cx="31" cy="18" r="4.6" fill="#c8412f"/><path d="M6 36l11-14 8 9 6-6 11 11z" fill="#4a6f7c" ${L}/><path d="M17 42h14" ${L}/>`,
};

/** How many loads he has brought home altogether: the market has new things after each. */
export const trips = (save: Save): number => save.trips;
/** What the market has now: three things at a little over two thirds of their price. */
export const FINDS = 3;
export const findPrice = (price: number): number => Math.round((price * 0.7) / 100) * 100;
export function newFinds(save: Save, has: (name: DecorName) => boolean): DecorName[] {
  const able = DECOR.filter((d) => d.price && !d.rare && has(d.name) && !save.decor.includes(d.name)).map((d) => d.name);
  const out: DecorName[] = [];
  let seed = save.trips * 7919 + 17;
  while (out.length < FINDS && able.length) {
    seed = (seed * 48271) % 2147483647;
    out.push(...able.splice(seed % able.length, 1));
  }
  return out;
}

export const COMPUTER_CSS = `
#g-pc { position:fixed; inset:0; z-index:6; box-sizing:border-box; padding:max(9px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(17px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left)); background:linear-gradient(#d9ccab,#b9aa86); color:#231a16; animation:g-boot .3s .12s both; }
@keyframes g-boot { from { opacity:0; transform:scale(.86); } }
@media (prefers-reduced-motion:reduce) { #g-pc { animation:none; } }
#g-pc::after { content:""; position:absolute; right:26px; bottom:5px; width:16px; height:5px; border-radius:2px; background:#58c878; box-shadow:0 0 0 1.5px #231a16,0 0 7px #58c878; }
#g-pc .screen { position:relative; height:100%; border-radius:11px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 0 0 2px #231a16,0 0 0 5px #8f8262,0 0 0 6.5px #231a16; background:var(--wall); }
#g-pc .top { flex:none; display:flex; align-items:center; gap:2px; height:44px; background:#f3e8cf; border-bottom:2px solid #231a16; padding:0 2px 0 10px; font-weight:900; font-size:14px; white-space:nowrap; }
#g-pc .top .sun { width:14px; height:14px; border-radius:50%; background:#c8412f; margin-right:8px; flex:none; } #g-pc .top b { font:400 14px/1.5 var(--sign); flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; } #g-pc .top span { padding:0 8px; }
#g-pc .off { min-width:44px; height:44px; padding:0 12px; font-weight:900; background:#231a16; color:#fbeed3; }
#g-pc .desk { flex:1; min-height:0; display:flex; flex-flow:row wrap; align-content:flex-start; gap:6px 4px; padding:14px 10px; }
#g-pc .app { width:96px; min-height:92px; display:flex; flex-direction:column; align-items:center; gap:4px; padding-top:4px; position:relative; border-radius:6px; }
#g-pc .app svg, #g-pc .app img { width:58px; height:58px; object-fit:contain; filter:drop-shadow(0 2px 0 rgba(20,12,8,.35)); } #g-pc .app .t { background:#f3e8cf; border:1.5px solid #231a16; border-radius:3px; padding:2px 7px 3px; font-weight:900; font-size:12.5px; line-height:1.1; }
#g-pc .app .n { position:absolute; right:12px; top:0; min-width:21px; height:21px; border-radius:11px; box-sizing:border-box; padding:0 5px; background:#c8412f; color:#fff; font:900 12.5px/18px "Zen Maru Gothic",sans-serif; border:1.5px solid #231a16; }
#g-pc .app:active svg { transform:scale(.94); }
#g-pc .win { position:absolute; left:8px; right:8px; top:50px; bottom:7px; max-width:860px; margin:0 auto; background:#f6eedb; border:2px solid #231a16; border-radius:6px; box-shadow:4px 4px 0 rgba(20,12,8,.4); display:flex; flex-direction:column; overflow:hidden; }
#g-pc .win > header { flex:none; display:flex; align-items:center; height:44px; background:var(--bar); color:#fbeed3; border-bottom:2px solid #231a16; padding-left:12px; } #g-pc .win h2 { flex:1; font:400 15px/1 var(--sign); margin:0; }
#g-pc .win .x { width:48px; height:44px; position:relative; border-left:2px solid #231a16; } #g-pc .x::before, #g-pc .x::after { content:""; position:absolute; left:15px; top:20px; width:16px; height:3px; background:currentColor; transform:rotate(45deg); } #g-pc .x::after { transform:rotate(-45deg); }
#g-pc .in { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:12px 14px; box-sizing:border-box; }
#g-pc h3 { font:400 15px/1.2 var(--sign); margin:0 0 6px; } #g-pc p { margin:0 0 8px; line-height:1.4; font-size:14.5px; } #g-pc .soft { color:#6a5140; font-size:13.5px; }
#g-pc .go { min-height:46px; padding:6px 20px 7px; background:#c8412f; color:#fff6e2; border:2px solid #231a16; border-radius:5px; font:400 15px/1.1 var(--sign); box-shadow:0 3px 0 #231a16; } #g-pc .go:active { transform:translateY(2px); box-shadow:0 1px 0 #231a16; } #g-pc .go.two { background:#f3e8cf; color:#231a16; } #g-pc .go:disabled { background:#b9ae98; color:#574b40; box-shadow:none; }
/* The job board: the list, and the one that is being read. */
#g-pc .work { padding:0; display:grid; grid-template-columns:minmax(210px,42%) 1fr; overflow:hidden; } #g-pc .work .list { overflow:auto; border-right:2px solid #231a16; touch-action:pan-y; overscroll-behavior:contain; } #g-pc .work .read { overflow:hidden; min-height:0; padding:12px 16px; display:flex; flex-direction:column; align-items:flex-start; gap:8px; } #g-pc .work .read .text { flex:1 1 auto; min-height:0; overflow:auto; touch-action:pan-y; overscroll-behavior:contain; }
#g-pc .job { display:grid; grid-template-columns:1fr auto; gap:1px 8px; width:100%; text-align:left; padding:9px 12px 10px; min-height:54px; border-bottom:1.5px solid #cdbb95; } #g-pc .job b { font-size:14.5px; line-height:1.2; } #g-pc .job .num { font-weight:900; font-size:14px; } #g-pc .job em { font-style:normal; font-size:12.5px; color:#6a5140; } #g-pc .job.on { background:#2c5568; color:#fbeed3; } #g-pc .job.on em { color:#cfe0e6; } #g-pc .job .has { color:#a63a28; font-weight:900; } #g-pc .job.on .has { color:#ffd08a; }
#g-pc .job s { text-decoration:none; } #g-pc .job s::before { content:"\\00b7"; padding:0 5px; } #g-pc .got { display:flex; gap:3px; align-items:center; justify-content:flex-end; } #g-pc .got i { width:9px; height:9px; box-sizing:border-box; border:1.5px solid currentColor; transform:rotate(45deg) scale(.85); } #g-pc .got .yes { background:#c8412f; border-color:#c8412f; } #g-pc .job.on .got .yes { background:#ffb547; border-color:#ffb547; }
#g-pc .work h4 { margin:0; padding:6px 12px 6px; display:flex; gap:10px; align-items:baseline; background:#e4d3ab; border-bottom:1.5px solid #cdbb95; font:400 13.5px/1.2 var(--sign); } #g-pc .work h4 span { flex:1; text-align:right; font:500 12.5px/1.2 "Zen Maru Gothic",sans-serif; color:#6a5140; }
#g-pc .work .more { margin:0; padding:10px 14px 14px; font-size:13px; line-height:1.35; color:#6a5140; }
#g-pc .rates { display:grid; grid-template-columns:repeat(3,1fr); margin:0 0 7px; border:solid #cdbb95; border-width:1.5px 0; } #g-pc .rates span { padding:5px 4px 5px 8px; font-size:12.5px; line-height:1.25; white-space:nowrap; } #g-pc .rates span:first-child { padding-left:0; } #g-pc .rates span + span { border-left:1.5px solid #cdbb95; } #g-pc .rates .got { justify-content:flex-start; margin:2px 0 4px 1px; } #g-pc .rates b { display:block; font-size:14px; }
#g-pc .read ul { margin:0 0 10px; padding:0; list-style:none; font-size:14px; } #g-pc .read li { padding:2px 0 2px 16px; position:relative; } #g-pc .read li::before { content:""; position:absolute; left:2px; top:10px; width:7px; height:7px; background:#c8412f; border-radius:50%; } #g-pc .read .go { margin-top:auto; flex:none; }
@media (max-aspect-ratio:1/1) { #g-pc .work { grid-template-columns:none; grid-template-rows:minmax(100px,max-content) minmax(min(330px,62%),1fr); }
  #g-pc .work .read { padding:10px 14px 12px; } #g-pc .work .read p { margin-bottom:7px; font-size:14px; line-height:1.32; } #g-pc .work .read ul { margin:0; font-size:13.5px; line-height:1.3; } #g-pc .work .list { border-right:0; border-bottom:2px solid #231a16; } }
/* The market. */
#g-pc .finds { display:grid; grid-template-columns:repeat(auto-fit,minmax(158px,1fr)); gap:10px; margin-bottom:16px; } #g-pc .find { border:2px solid #231a16; border-radius:5px; background:#fffaf0; padding:8px 10px 11px; display:flex; flex-direction:column; align-items:center; text-align:center; gap:3px; } #g-pc .find img { height:92px; max-width:140px; object-fit:contain; } #g-pc .find b { font-size:14.5px; line-height:1.15; } #g-pc .find s { color:#6a5140; font-size:13px; } #g-pc .find .go { width:100%; margin-top:auto; padding:6px 8px 7px; } #g-pc .find .num { font-size:14px; }
#g-pc .cars { display:flex; align-items:center; gap:16px; border:2px dashed #a8946b; border-radius:5px; padding:10px 14px; } #g-pc .cars svg { width:150px; flex:none; } #g-pc .cars p { margin:0; }
/* The games. */
#g-pc .play { padding:0; overflow:hidden; position:relative; touch-action:none; cursor:pointer; background:#231a16; } #g-pc canvas { width:100%; height:100%; display:block; }
#g-pc .score { position:absolute; left:12px; top:8px; font:400 30px/1 var(--sign); color:#fff6e2; text-shadow:0 0 4px #231a16,0 2px 0 #231a16,2px 0 0 #231a16,-2px 0 0 #231a16; pointer-events:none; }
#g-pc .card { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); width:min(300px,86%); box-sizing:border-box; background:#f6eedb; border:2px solid #231a16; border-radius:6px; box-shadow:4px 4px 0 rgba(20,12,8,.45); padding:14px 18px 16px; text-align:center; color:#231a16; } #g-pc .card .prize { display:flex; align-items:center; gap:10px; text-align:left; font-size:13.5px; line-height:1.25; margin:0 0 10px; justify-content:center; } #g-pc .card .prize img { height:46px; } #g-pc .card .go { width:100%; } #g-pc .card .go + .go { margin-top:9px; }
/* The log book and the wallpapers. */
#g-pc table { width:100%; border-collapse:collapse; font-size:14.5px; } #g-pc td { padding:7px 0; border-bottom:1.5px dashed #cdbb95; } #g-pc td:last-child { text-align:right; font-weight:900; font-variant-numeric:tabular-nums; } #g-pc tr:last-child td { font-size:inherit; font-weight:inherit; } #g-pc tr:last-child td:last-child { font-weight:900; }
#g-pc .papers { display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:12px; } #g-pc .papers button { font-weight:900; font-size:13.5px; } #g-pc .papers i { display:block; height:92px; border:2px solid #231a16; border-radius:5px; margin-bottom:5px; } #g-pc .papers .on i { box-shadow:0 0 0 3px #f6eedb,0 0 0 6px #c8412f; }
/* (On a low page five jobs fit under each other, their titles on one line.) */
@media (min-aspect-ratio:1/1) and (max-height:480px) { #g-pc .work { grid-template-columns:minmax(210px,45%) 1fr; } #g-pc .job { padding:4px 10px 5px; min-height:44px; gap:0 8px; } #g-pc .job b { font-size:13.5px; } #g-pc .job .num { font-size:13.5px; } #g-pc .job em { font-size:12px; } #g-pc .work .read { padding:7px 14px 8px; gap:5px; } #g-pc .work .read h3 { margin-bottom:3px; } #g-pc .work .read p { margin-bottom:4px; font-size:13px; line-height:1.27; } #g-pc .work .read ul { font-size:12.75px; line-height:1.27; margin:0; } #g-pc .rates { margin-bottom:4px; } #g-pc .rates span { display:grid; grid-template-columns:1fr auto; padding:4px 7px; } #g-pc .rates b { grid-column:1; grid-row:2; font-size:13.5px; } #g-pc .rates .got { grid-column:2; grid-row:2; margin:0; align-self:center; } #g-pc .rates .got i { width:8px; height:8px; } #g-pc .work .read li { padding-top:1px; padding-bottom:1px; } #g-pc .work .read li::before { top:7px; } #g-pc .work .read .go { min-height:44px; } }
@media (min-aspect-ratio:1/1) and (max-height:480px) { #g-pc .find img { height:64px; } #g-pc .in:not(.play):not(.work) { padding:8px 12px; } #g-pc .card p { margin-bottom:6px; font-size:13.5px; } #g-pc .card { padding:10px 16px 14px; width:min(420px,86%); } #g-pc .card .two-up { display:flex; gap:9px; } #g-pc .card .two-up .go + .go { margin-top:0; } }
`;

export interface Reads {
  /** The program that is open, or null for the desktop; and the job that is being read. */
  app: AppName | null;
  peek: string | null;
}

export class Computer {
  readonly el = document.createElement('div');
  private key = '';
  private game: { name: GameName; is: Game | null; canvas: HTMLCanvasElement; score: HTMLElement; box: HTMLElement; said: number } | null = null;
  private held = false;
  private struck = false;
  private best = 0;

  constructor(
    private art: Art,
    private image: (name: DecorName) => string,
    private paysFor: (j: Job) => string[],
    private act: (what: string, with_: string) => void
  ) {
    this.el.id = 'g-pc';
    this.el.style.display = 'none';
    this.el.addEventListener('pointerdown', (e) => {
      const t = e.target as HTMLElement;
      if (!t.closest('.play') || t.closest('button')) return;
      e.preventDefault();
      this.press(true);
    });
    for (const end of ['pointerup', 'pointercancel', 'blur']) addEventListener(end, () => this.press(false));
    addEventListener('keydown', (e) => this.game?.is && !e.repeat && ['Space', 'ArrowRight', 'Enter'].includes(e.code) && (e.preventDefault(), this.press(true)));
    addEventListener('keyup', (e) => ['Space', 'ArrowRight', 'Enter'].includes(e.code) && this.press(false));
  }
  /** The thumb goes down on a game, or comes up from it. */
  press(down: boolean): void {
    this.held = down;
    if (down) this.struck = true;
  }
  get on(): boolean {
    return this.el.style.display !== 'none';
  }
  /** The game that is being played: for checking. */
  get playing(): (Game & { wants(): boolean }) | null {
    return (this.game?.is as (Game & { wants(): boolean }) | null) ?? null;
  }
  private picture(name: AppName): string {
    const drawn = this.art.apps.get(name);
    return drawn ? `<img src="${drawn.toDataURL()}" alt="">` : `<svg viewBox="0 0 48 48" aria-hidden="true">${PICTURES[name]}</svg>`;
  }

  hide(): void {
    this.el.style.display = 'none';
    this.game = null;
    this.key = '';
  }
  show(save: Save, reads: Reads): void {
    const { app, peek } = reads;
    // (A game goes on when something else on the page is written again.)
    const key = JSON.stringify([app, peek, save.job, save.money, save.wall, save.finds, save.decor.length, save.games, this.art.decor.size]);
    if (this.on && key === this.key) return;
    const [same, running] = [this.on && this.game?.name === app, this.game?.is];
    this.key = key;
    this.el.style.setProperty('--wall', WALLS[save.wall].css);
    this.el.style.display = 'block';
    if (same && running) return;
    const kept = [...this.el.querySelectorAll('.in, .list')].map((e) => e.scrollTop);
    const was = this.el.dataset.app;
    this.el.dataset.app = app ?? '';
    const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const about = APPS.find((a) => a.name === app);
    const badge: Partial<Record<AppName, string>> = { work: save.job ? '' : String(waiting()), market: save.seen === save.trips ? '' : 'new' };
    this.el.innerHTML = `<div class="screen"><div class="top"><i class="sun"></i><b>Garage</b><span class="num">${yen(save.money)}</span><span class="num">${time}</span><button class="off" data-act="close">Leave</button></div>
      <div class="desk">${APPS.map((a) => `<button class="app" data-act="app" data-with="${a.name}">${this.picture(a.name)}<span class="t">${a.title}</span>${badge[a.name] ? `<span class="n">${badge[a.name]}</span>` : ''}</button>`).join('')}</div>
      ${about ? `<section class="win" style="--bar:${about.bar}"><header><h2>${about.title}</h2><button class="x" data-act="app" data-with="" aria-label="Close ${about.title}"></button></header>${this.inside(save, about.name, peek)}</section>` : ''}</div>`;
    // (What is being read is in sight in the list, with a piece of what comes after it: so it can be seen that there is more.)
    const [rows, on] = [this.el.querySelector<HTMLElement>('.work .list'), this.el.querySelector<HTMLElement>('.job.on')];
    if (rows && on && was !== app) rows.scrollTop = Math.max(0, on.offsetTop - rows.offsetTop + on.offsetHeight + 26 - rows.clientHeight);
    if (was === app) [...this.el.querySelectorAll('.in, .list')].forEach((e, i) => (e.scrollTop = kept[i] ?? 0));
    this.game = null;
    if (app === 'hairpins' || app === 'roof') this.ready(app, save);
  }

  private inside(save: Save, app: AppName, peek: string | null): string {
    if (app === 'work') {
      const { jobs: written, days, today, waits, more, bests } = board(save.job);
      const jobs = [...days, ...written];
      const marks = (name: string) => bests[name as keyof typeof bests]?.mark;
      // (Whoever has not chosen is shown the first he has never done; when there is none, the first with a mark left to be had.)
      const read = jobs.find((j) => j.name === (peek ?? save.job)) ?? [...written, ...days].find((j) => marks(j.name) === undefined && !save.best[j.name]) ?? written.find((j) => (marks(j.name) ?? 3) > 0) ?? jobs[0];
      /** Taken; or the marks it has been done with; or, of the further ones, that it has never been done. */
      const says = (j: Job) => {
        const mark = marks(j.name);
        if (save.job === j.name) return `<em class="has">${OLD_TOWN ? 'Loaded' : 'Taken'}</em>`;
        if (mark !== undefined) return `<em class="got" role="img" aria-label="${3 - mark} of 3 marks">${[2, 1, 0].map((k) => `<i class="${mark <= k ? 'yes' : ''}"></i>`).join('')}</em>`;
        return `<em class="has">${isRare(j) ? 'Rare' : isFurther(j) ? 'New' : ''}</em>`;
      };
      const most = (j: Job) => yen(j.kind === 'sideways' ? j.slide * (j.most ?? 4) + j.pays : j.pays);
      const on = save.job === read.name;
      const best = save.best[read.name] ?? bests[read.name as keyof typeof bests]?.paid;
      const row = (j: Job): string => `<button class="job ${j === read ? 'on' : ''}" data-act="peek" data-with="${j.name}"><b>${j.title}</b><span class="num">${most(j)}</span><em>${{ careful: 'Careful', sideways: 'Sideways', clock: 'Against the clock', trouble: 'Trouble' }[j.kind]}${partOf(j) ? `<s>${partOf(j)}</s>` : ''}</em>${says(j)}</button>`;
      // (The day's stand first, once there are any: they are what is new. Until then it is said below that they will come.)
      const day = today && days.length ? `${boardHead({ ...today, gift: giftToday(save, this.art.known) }, 'h4')}${days.map(row).join('')}${waits ? `<p class="more">${waits}</p>` : ''}<h4>Any day</h4>` : '';
      return `<div class="in work"><div class="list">${day}${written.map(row).join('')}${more ? `<p class="more">${more}</p>` : ''}${waits && !days.length ? `<p class="more">${waits}</p>` : ''}</div>
        <div class="read"><div class="text"><h3>${read.title}</h3><p>${read.asks}</p>${read.rates ? `<div class="rates">${read.rates.map(([asks, pays], k) => `<span><em class="got">${[2, 1, 0].map((i) => `<i class="${k <= i ? 'yes' : ''}"></i>`).join('')}</em>${asks}<b class="num">${pays}</b></span>`).join('')}</div>` : ''}<ul>${[...this.paysFor(read), ...(best ? [`Your best: ${yen(best)}`] : [])].map((l) => `<li>${l}</li>`).join('')}</ul></div><button class="go ${on ? 'two' : ''}" data-act="job" data-with="${read.name}">${on ? 'Put it back' : 'Take this job'}</button></div></div>`;
    }
    if (app === 'market') {
      const card = (name: DecorName, price: number, was?: number) => {
        const d = decorNamed(name)!;
        const mine = save.decor.includes(name);
        const up = Object.values(save.hung).includes(name);
        return `<div class="find"><img src="${this.image(name)}" alt=""><b>${d.title}</b>${mine ? '<span class="num">Yours</span>' : `<span class="num">${was ? `<s>${yen(was)}</s> ` : ''}<b>${yen(price)}</b></span>`}${mine ? (up ? '<button class="go two" disabled>In the garage</button>' : `<button class="go two" data-act="putup" data-with="${name}">Find it a place</button>`) : `<button class="go" data-act="find" data-with="${name}" ${price > save.money ? 'disabled' : ''}>${price > save.money ? 'Not enough yet' : 'Buy'}</button>`}</div>`;
      };
      const rare = DECOR.filter((d) => d.rare && this.art.known.has(d.name));
      return `<div class="in"><h3>Second-hand</h3><p class="soft">Three things, cheaper than new. There are others after every delivery.</p><div class="finds">${save.finds.names.map((n) => card(n, findPrice(decorNamed(n)!.price!), decorNamed(n)!.price)).join('')}</div>
        ${rare.length ? `<h3>Only here</h3><p class="soft">Not sold anywhere else.</p><div class="finds">${rare.map((d) => card(d.name, d.price!)).join('')}</div>` : ''}
        <h3>Cars</h3><div class="cars"><svg viewBox="0 0 150 62" aria-hidden="true"><ellipse cx="75" cy="56" rx="68" ry="5" fill="rgba(35,26,22,.25)"/><path d="M8 54c-2-14 2-21 16-24 8-13 20-21 36-22 22-2 38 3 50 19 20 1 32 7 32 27-8-3-12 2-18 0s-10 2-17 0-12 2-19 0-13 2-20 0-12 2-19 0-12 2-19 0-14 3-22 0z" fill="#8f9a86" ${L}/><path d="M40 27c10 3 16 14 14 26M108 28c-8 5-10 14-8 25M60 9c4 6 4 12 1 18" fill="none" stroke="#5f6b5c" stroke-width="2.2" stroke-linecap="round"/></svg><p>No cars for sale yet. When there are, they will stand here.</p></div></div>`;
    }
    if (app === 'book') {
      const jobs = WORK.filter((j) => save.best[j.name]).map((j): [string, string] => [j.title, yen(save.best[j.name]!)]);
      const rows: Array<[string, string]> = [
        ['Loads brought home', String(save.trips)],
        ['Things for the garage', `${save.decor.length} of ${DECOR.filter((d) => this.art.known.has(d.name)).length}`],
        ...(Object.keys(GAMES) as GameName[]).map((g): [string, string] => [`${GAMES[g].title}, most ${GAMES[g].counts}`, String(save.games[g] ?? 0)]),
        ...jobs.map(([a, b]): [string, string] => [`Best pay: ${a.charAt(0).toLowerCase()}${a.slice(1)}`, b]),
      ];
      return `<div class="in"><table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>${jobs.length ? '' : '<p class="soft" style="margin-top:10px">The best pay for each job is written here.</p>'}</div>`;
    }
    if (app === 'walls') return `<div class="in"><div class="papers">${(Object.keys(WALLS) as WallName[]).map((w) => `<button class="${save.wall === w ? 'on' : ''}" data-act="wall" data-with="${w}" aria-pressed="${save.wall === w}"><i style='background:${WALLS[w].css}'></i>${WALLS[w].title}</button>`).join('')}</div></div>`;
    return '<div class="in play"><canvas></canvas><div class="score"></div><div class="box"></div></div>';
  }

  // ---- A game: a card first, then the game, then the card again.
  private ready(name: GameName, save: Save): void {
    this.best = save.games[name] ?? 0;
    const find = <T extends HTMLElement>(what: string) => this.el.querySelector<T>(what)!;
    this.game = { name, is: null, canvas: find('canvas'), score: find('.score'), box: find('.box'), said: -1 };
    this.card(save);
    this.paint(newGame(name));
  }
  private card(save: Save, made: number | null = null): void {
    const { game } = this;
    if (!game) return;
    const about = GAMES[game.name];
    const prize = DECOR.find((d) => d.wins === game.name)!;
    const mine = save.decor.includes(prize.name);
    const won = mine && made !== null && made >= about.target && this.best < about.target;
    game.box.innerHTML = `<div class="card"><h3>${won ? 'You won it' : made === null ? about.title : `${made} ${about.counts}`}</h3>${made === null ? `<p>${about.how}</p>` : ''}
      <div class="prize"><img src="${this.image(prize.name)}" alt=""><span>${mine ? `<b>${prize.title}</b>: yours` : `Reach <b>${about.target} ${about.counts}</b> and win the <b>${prize.title.toLowerCase()}</b>`}<br>Your best: ${Math.max(this.best, made ?? 0)}</span></div>
      <div class="two-up"><button class="go" data-act="play" data-with="${game.name}">${made === null ? 'Play' : 'Again'}</button>${won ? `<button class="go two" data-act="putup" data-with="${prize.name}">Find it a place</button>` : ''}</div></div>`;
    this.best = Math.max(this.best, made ?? 0);
  }
  play(): void {
    const { game } = this;
    if (!game) return;
    game.is = newGame(game.name);
    game.box.innerHTML = '';
    game.said = -1;
    this.held = this.struck = false;
  }
  private paint(is: Game): void {
    const { canvas } = this.game!;
    const fine = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * fine) || canvas.height !== Math.round(h * fine)) [canvas.width, canvas.height] = [Math.round(w * fine), Math.round(h * fine)];
    const g = canvas.getContext('2d')!;
    g.setTransform(fine, 0, 0, fine, 0, 0);
    is.draw(g, w, h);
  }
  private after = 0;
  step(dt: number, save: Save, draws = true): void {
    const { game } = this;
    if (!game?.is) return;
    const { is } = game;
    is.step(dt, this.held, this.struck);
    this.struck = false;
    if (draws) this.paint(is);
    if (is.score !== game.said) game.score.textContent = String((game.said = is.score));
    if (!is.over) return void (this.after = 0);
    // (What fell is seen falling before the card comes up.)
    if ((this.after += dt) < 1) return;
    game.is = null;
    this.act('score', `${game.name}:${is.score}`);
    this.card(save, is.score);
  }
}
