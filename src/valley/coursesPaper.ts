import { yen } from '../garage/goods';
import { time } from './jobsBest';
import type { CourseDef, CourseName } from './coursesList';
import type { Kept, Way } from './coursesKept';

/**
 * What is seen of the roads on the page: the one line while one is being driven, the small paper after it, and the list beside
 * the map. They hold no rules: they show what they are told and say what was pressed.
 *
 * The line hangs where a delivery's does (jobsCards.ts), and the two are never there at once. The paper lies over nothing one
 * steers by: on a phone on its side it is under the buttons at the left, on an upright one it hangs in the same corner, beside the small map, or the road ahead would be behind it. Of both only the button
 * hears a thumb. The game goes on behind it, and it goes away by itself.
 */
export interface Home {
  def: CourseDef;
  seconds: number;
  points: number;
  /** The mark each has come to, 0 the best and 3 none; the best before it; and whether it is better. */
  marks: Record<Way, number>;
  was: { clock?: number; slide?: number };
  better: Record<Way, boolean>;
  /** What the marks had for the first time are worth together, yen: 0 for none. */
  pays: number;
  /** There is a tin to put it into. */
  tin: boolean;
}
export interface Line {
  seconds: number;
  points: number;
  /** Against the ghost, seconds; null when there is none. */
  behind: number | null;
  open: number;
  times: number;
}
/** With commas, as money has them. */
export const points = (n: number): string => Math.round(n).toLocaleString('en-GB');
const pips = (got: number, what: string) => `<span class="pips" role="img" aria-label="${got} of 3 for ${what}">${[1, 2, 3].map((k) => `<i class="${k <= got ? 'on' : ''}"></i>`).join('')}</span>`;
/** A clock's face, and the two tracks a sliding car leaves. */
const SIGNS = {
  clock: '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="11" r="7"/><path d="M10 7v4l2.6 1.8M8 1.6h4"/></g></svg>',
  slide: '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M3 18.5C3 9.5 8 4.6 16.5 3M9.5 18.5c0-4.6 2.6-7.4 8-8.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
  again: '<svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true"><path d="M15.6 6.2A7 7 0 1 0 17 11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M16.8 1.8v5.4h-5.4Z" fill="currentColor"/></svg>',
};

const CSS = `
.vj #vr-line { display:none; align-items:center; gap:10px; height:44px; max-width:100%; box-sizing:border-box; padding:0 4px 0 13px; background:rgba(26,18,14,.8); color:#fbeed3; border-radius:10px; white-space:nowrap; overflow:hidden; }
#vj-hang.road #vr-line { display:flex; } #vj-hang.road #vj-line, #vj-hang.road #vj-again { display:none; }
#vr-line b { font:400 19px/1 var(--sign); padding-bottom:3px; } #vr-line span { display:flex; align-items:center; gap:5px; } #vr-line svg { flex:none; opacity:.85; }
#vr-line .t b { min-width:3.3em; } #vr-line .d { min-width:3em; font-weight:900; font-size:14px; } #vr-line .d.ahead { color:#a5e69a; } #vr-line .d.late { color:#ffb39a; } #vr-line .d:empty { display:none; }
#vr-line .p b { min-width:2.1em; }
#vr-line .o { min-width:6.2em; justify-content:center; padding:3px 9px 4px; border-radius:7px; background:#ffb547; color:#33261f; font-weight:900; font-size:14.5px; visibility:hidden; } #vr-line .o.on { visibility:visible; } #vr-line .o.kept { background:#8fd77c; } #vr-line .o.lost { background:#7d2418; color:#ffd9c6; text-decoration:line-through; }
.vj #vr-line button { width:44px; height:44px; display:flex; align-items:center; justify-content:center; pointer-events:auto; }
#vr-paper { position:fixed; z-index:4; left:max(8px,env(safe-area-inset-left)); top:calc(max(58px, var(--bar, 0px)) + 4px); width:min(246px, calc(100vw - 16px)); box-sizing:border-box; padding:8px 12px 10px; background:var(--paper); border:2px solid var(--ink); border-radius:11px; box-shadow:0 6px 20px rgba(20,10,0,.35); pointer-events:none; visibility:hidden; opacity:0; transform:translateY(-6px); transition:opacity .2s, transform .2s, visibility 0s .2s; }
#vr-paper.on { visibility:visible; opacity:1; transform:none; transition:opacity .2s, transform .2s; }
#vr-paper h2 { margin:0 0 5px; font:400 15.5px/1.15 var(--sign); }
#vr-paper .row { display:grid; grid-template-columns:15px 1fr auto; align-items:center; gap:0 7px; padding:2px 0; } #vr-paper .row b { font:400 20px/1.1 var(--sign); } #vr-paper .row .pips i { width:13px; height:13px; }
#vr-paper .row em { grid-column:2 / 4; font-style:normal; font-size:12.5px; line-height:1.2; } #vr-paper .row em.new { color:var(--red); font-weight:900; }
#vr-paper .pay { margin:5px 0 0; font-size:13px; line-height:1.25; font-weight:900; }
.vj #vr-paper .main, #vr-paper .main { pointer-events:auto; display:block; width:100%; min-height:44px; margin-top:8px; font-size:16px; }
@media (max-width:700px) { #vr-line { gap:7px; padding-left:10px; } #vr-line b { font-size:17px; } #vr-line .o { min-width:5.6em; padding:3px 6px 4px; font-size:13px; } #vr-line .d { min-width:2.7em; font-size:13px; } #vr-line .p b { min-width:0; } }
@media (max-height:400px) and (min-aspect-ratio:1/1) { #vr-paper { width:232px; padding:6px 10px 8px; } #vr-paper h2 { font-size:14px; margin-bottom:2px; } #vr-paper .row { padding:0; } #vr-paper .row b { font-size:17px; } #vr-paper .row em { font-size:12px; line-height:1.1; } #vr-paper .pay { margin-top:3px; font-size:12px; line-height:1.15; } #vr-paper .main { margin-top:5px; } }
@media (max-aspect-ratio:1/1) { #vr-paper { width:min(246px, calc(100vw - 144px)); min-width:200px; } #vj-hang.road ~ #vr-paper { top:calc(max(140px, var(--bar, 0px)) + 52px); } }
#vj-hang.road ~ #vr-paper { width:172px; min-width:0; } #vj-hang.road ~ #vr-paper .main { display:none; }
@media (min-height:940px) and (min-width:1500px) and (pointer:fine) { #vr-paper, #vr-line { zoom:1.2; } }
#v-map .roads { margin-top:8px; display:flex; flex-direction:column; gap:5px; } #v-map .roads section { display:flex; flex-direction:column; } #v-map .list .roads button { width:100%; } #v-map .roads > section { gap:4px; margin-top:4px; } #v-map .roads:not(.open) > section { display:none; }
#v-map .roads .head { display:grid; grid-template-columns:1fr auto; gap:0 8px; align-items:center; font-weight:700; } #v-map .roads .head span { grid-column:1; font-weight:500; font-size:12px; opacity:.8; } #v-map .roads .head i { grid-column:2; grid-row:1 / 3; width:9px; height:9px; border:solid currentColor; border-width:0 2.5px 2.5px 0; transform:translateY(-3px) rotate(45deg); } #v-map .roads.open .head i { transform:translateY(2px) rotate(225deg); }
#v-map .roads .one { font-size:13px; line-height:1.25; padding:6px 9px 7px; } #v-map .roads .one b { display:block; } #v-map .roads .one[aria-pressed=true] { background:#33261f; color:#fff1d6; }
#v-map .roads .one span.w { display:inline-flex; align-items:center; gap:5px; margin-right:9px; font-size:12px; font-variant-numeric:tabular-nums; white-space:nowrap; }
#v-map .roads .pips { display:inline-flex; gap:2px; } #v-map .roads .pips i { width:8px; height:8px; transform:rotate(45deg) scale(.8); border:1.8px solid currentColor; box-sizing:border-box; } #v-map .roads .pips .on { background:#c8412f; border-color:#c8412f; } #v-map .roads .one[aria-pressed=true] .pips .on { background:#ffb547; border-color:#ffb547; }
#v-map .roads p { margin:6px 4px 2px; font-size:12px; line-height:1.35; opacity:.85; }
@media (max-aspect-ratio:1/1) { #v-map .roads > section { flex-direction:row; flex-wrap:wrap; } #v-map .roads .one { flex:1 1 46%; width:auto; } }
`;

export interface RoadPaper {
  /** The line is there, or not. */
  line(on: boolean): void;
  /** A few times a second. */
  shows(line: Line): void;
  /** The slide that was open is over: his, or lost. */
  closed(kept: boolean, points: number): void;
  home(what: Home, hint: string): void;
  shut(): void;
  /** He is on his next round already: it stays only for a glance, narrower, and without its button: the line has one. */
  soon(): void;
  readonly open: boolean;
  /** Words on its button, while the car is being taken back. */
  waits(): void;
  update(dt: number): void;
}
/** Seconds the paper stays; and the word for a slide that is over. */
const STAYS = 14;
const GLANCE = 5;
const SAID = 1.1;

export function makePaper(page: HTMLElement, again: () => void): RoadPaper {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const hang = page.querySelector<HTMLElement>('#vj-hang')!;
  const line = document.createElement('div');
  line.id = 'vr-line';
  line.innerHTML = `<span class="t"><b></b></span><span class="d"></span><span class="p">${SIGNS.slide.replace('<svg', '<svg class="s"')}<b></b></span><span class="o"></span><button aria-label="Again from the start">${SIGNS.again}</button>`;
  hang.prepend(line);
  const paper = document.createElement('div');
  paper.id = 'vr-paper';
  paper.className = 'vj';
  paper.setAttribute('role', 'status');
  paper.innerHTML = '<div class="says"></div><button class="main">Again</button>';
  page.append(paper);
  const says = paper.querySelector<HTMLElement>('.says')!;
  const button = paper.querySelector<HTMLButtonElement>('button')!;
  for (const b of [button, line.querySelector('button')!]) b.addEventListener('click', () => (b.blur(), again()));
  const [t, d, p, o] = ['.t b', '.d', '.p b', '.o'].map((what) => line.querySelector<HTMLElement>(what)!);
  const write = (el: HTMLElement, text: string) => void (el.textContent !== text && (el.textContent = text));
  let left = 0;
  let said = 0;
  return {
    line: (on) => (hang.classList.toggle('road', on), void (on && ((said = 0), (o.className = 'o')))),
    shows({ seconds, points: his, behind, open, times }) {
      write(t, time(seconds));
      write(d, behind === null ? '' : `${behind < 0 ? '−' : '+'}${Math.min(99, Math.abs(behind)).toFixed(1)}`);
      d.classList.toggle('ahead', behind !== null && behind < 0);
      d.classList.toggle('late', behind !== null && behind >= 0);
      write(p, points(his));
      if (said > 0) return;
      o.className = open >= 1 ? 'o on' : 'o';
      if (open >= 1) write(o, `${points(open)}${times > 1 ? ` ×${times}` : ''}`);
    },
    closed(kept, sum) {
      said = SAID;
      o.className = `o on ${kept ? 'kept' : 'lost'}`;
      write(o, `${kept ? '+' : ''}${points(sum)}`);
    },
    home({ def, seconds, points: his, marks, was, better, pays, tin }, hint) {
      const row = (way: Way, figure: string, had: string | null, next: string | null) => {
        const what = way === 'clock' ? 'the clock' : 'the slide';
        // (What there is to beat: his own best, and when this is it, the next mark.)
        const under = better[way] ? [had ? `Your best. It was ${had}` : '', next && `${next} for the next mark`].filter(Boolean).join('. ') || 'Your best, and all three marks' : [had && `Best ${had}`, next && `${next} for the next mark`].filter(Boolean).join(', ');
        return `<div class="row">${SIGNS[way]}<b>${figure}</b>${pips(3 - marks[way], what)}<em class="${better[way] && had ? 'new' : ''}">${under}</em></div>`;
      };
      const next = (way: Way) => (marks[way] > 0 ? (way === 'clock' ? time(def.clock[marks.clock - 1]) : points(def.slide[marks.slide - 1])) : null);
      says.innerHTML = `<h2>${def.title}</h2>${row('clock', time(seconds), was.clock === undefined ? null : time(was.clock), next('clock'))}${row('slide', points(his), was.slide === undefined ? null : points(was.slide), next('slide'))}${pays ? `<p class="pay">${tin ? `${yen(pays)} for new marks. It is in your pocket.` : 'New marks.'}</p>` : ''}`;
      button.textContent = `Again${hint}`;
      paper.classList.add('on');
      left = STAYS;
    },
    soon: () => void (left = Math.min(left, GLANCE)),
    shut: () => ((left = 0), paper.classList.remove('on')),
    waits: () => void (button.textContent = 'Back to the start'),
    get open() {
      return left > 0;
    },
    update(dt) {
      said -= dt;
      if (left > 0 && (left -= dt) <= 0) paper.classList.remove('on');
    },
  };
}

/** The list beside the map: one button for all of them, and under it, when that has been pressed, each road. */
export interface RoadList {
  el: HTMLElement;
  /** Written again: the map has been opened, or another road is marked. */
  write(marked: CourseName | null): void;
}
export function makeRoadList(courses: CourseDef[], kept: (name: CourseName) => Kept | undefined, pick: (name: CourseName) => void): RoadList {
  // (No div: whoever looks for the first place in the map's list, as the runs do, looks in its divs.)
  const el = document.createElement('section');
  el.className = 'roads';
  const head = Object.assign(document.createElement('button'), { className: 'head' });
  const all = document.createElement('section');
  el.append(head, all);
  const write = (marked: CourseName | null) => {
    const got = courses.reduce((sum, { name }) => sum + (kept(name)?.got.clock ?? 0) + (kept(name)?.got.slide ?? 0), 0);
    const open = el.classList.contains('open');
    head.setAttribute('aria-expanded', String(open));
    head.innerHTML = `Roads to drive well<span>${got ? `${got} of ${courses.length * 6} marks` : `${courses.length} of them, for the driving`}</span><i></i>`;
    all.innerHTML = `${courses.map(({ name, title, says }) => {
      const mine = kept(name);
      const way = (which: Way, words: string | null) => `<span class="w">${pips(mine?.got[which] ?? 0, which === 'clock' ? 'the clock' : 'the slide')}${words ?? (which === 'clock' ? 'clock' : 'slide')}</span>`;
      return `<button class="one" data-road="${name}" aria-pressed="${name === marked}"><b>${title}</b>${name === marked ? `<em style="font-style:normal;display:block;margin:2px 0 4px">${says}</em>` : ''}${way('clock', mine?.clock === undefined ? null : time(mine.clock))}${way('slide', mine?.slide === undefined ? null : points(mine.slide))}</button>`;
    }).join('')}<p>Drive between the two tall lanterns and it counts. The first time a mark is reached, it pays.</p>`;
  };
  let at: CourseName | null = null;
  el.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (button === head) return el.classList.toggle('open'), write(at);
    const name = button?.dataset.road as CourseName | undefined;
    if (name) pick(name);
  });
  return { el, write: (marked) => ((at = marked), write(marked)) };
}
