import type * as THREE from 'three';
import type { Free } from './home';

/**
 * What can be changed, seen from afar: a mark on each thing in the picture. On the car each mark has a thin line out to
 * its name, as on a workshop drawing, with the names in a row over the car and a row under it. In the room, where
 * things stand well apart, the mark is on the place and its name is under it. A pressed mark goes deeper.
 */
export interface Pin {
  name: string;
  title: string;
  act: string;
  /** Where in the room it is, now. */
  at: () => THREE.Vector3;
  /** Its name stands over the car, or under it; with neither, by the mark itself. */
  lead?: 'up' | 'down';
  /** A few letters under its name: a price. */
  note?: string;
  /** Something is there already, and is his; or something is being tried there and is in the basket. */
  has?: boolean;
  tries?: boolean;
  /** How many things of his have no place yet and would go here. */
  waits?: number;
}

export const PIN_CSS = `
#g-pins { position:fixed; inset:0; z-index:2; pointer-events:none; animation:g-in .25s both; }
@keyframes g-in { from { opacity:0; } }
#g-pins svg { position:absolute; inset:0; width:100%; height:100%; }
#g-pins line { stroke:#f3e8cf; stroke-width:1.5; } #g-pins line.under { stroke:rgba(28,20,16,.7); stroke-width:3.6; }
#g-pins button { position:absolute; left:0; top:0; pointer-events:auto; min-width:44px; min-height:44px; display:flex; flex-direction:column; align-items:center; justify-content:center; white-space:nowrap; font:900 13.5px/1 "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif; will-change:transform; }
#g-pins .word { background:rgba(26,18,14,.9); color:#fbeed3; padding:7px 10px 8px; border-radius:3px; box-shadow:0 0 0 1.5px rgba(251,238,211,.3); }
#g-pins .word::after { content:none; display:inline-block; width:7px; height:7px; border-radius:50%; margin-left:6px; vertical-align:1px; background:#fbeed3; } #g-pins .has .word::after { content:""; } #g-pins .tries .word::after { content:""; background:#ff6a4d; }
#g-pins .word small { display:block; font-size:11.5px; line-height:1; margin-top:3px; text-align:center; color:#f2b13c; font-variant-numeric:tabular-nums; }
#g-pins .dot { position:absolute; left:0; top:0; width:9px; height:9px; margin:-4.5px 0 0 -4.5px; border-radius:50%; background:#f3e8cf; box-shadow:0 0 0 1.5px #231a16; }
#g-pins .mark { position:relative; width:22px; height:22px; border-radius:50%; background:#f3e8cf; box-shadow:0 0 0 1.5px #231a16,0 2px 5px 1px rgba(28,20,16,.5); }
#g-pins .mark::before, #g-pins .mark::after { content:""; position:absolute; left:6px; top:10px; width:10px; height:2px; background:#231a16; } #g-pins .mark::after { transform:rotate(90deg); }
#g-pins .has .mark::before, #g-pins .tries .mark::before { left:6px; top:6px; width:10px; height:10px; border-radius:50%; } #g-pins .has .mark::after, #g-pins .tries .mark::after { content:none; } #g-pins .tries .mark::before { background:#c8412f; }
#g-pins .mark i { position:absolute; inset:0; font:900 13px/22px "Zen Maru Gothic",sans-serif; text-align:center; color:#231a16; } #g-pins .waits .mark { width:26px; height:26px; background:#f2992b; box-shadow:0 0 0 2px #231a16,0 0 0 4.5px #ffd892,0 2px 6px 4px rgba(28,20,16,.5); } #g-pins .waits .mark i { line-height:26px; } #g-pins .waits .mark::before, #g-pins .waits .mark::after { content:none!important; }
#g-pins .name { position:absolute; top:calc(50% + 14px); color:#fff6e2; font-size:12px; font-weight:900; text-shadow:0 0 3px #1c1410,0 0 3px #1c1410,0 1px 4px #1c1410,0 0 7px #1c1410; }
#g-pins .more { top:50%; height:72px; margin-top:-36px; background:rgba(26,18,14,.88); border-radius:0 4px 4px 0; width:34px; min-width:0; } #g-pins .more.right { left:auto; right:0; border-radius:4px 0 0 4px; }
#g-pins .more::before { content:""; width:10px; height:10px; border-left:3px solid #fbeed3; border-bottom:3px solid #fbeed3; transform:translateX(3px) rotate(45deg); } #g-pins .more.right::before { transform:translateX(-3px) rotate(225deg); }
/* (On an upright phone what waits may lie beside the picture.) */
#g-pins .to-waits::before { border-color:#f2992b; }
@media (hover:hover) { #g-pins button:hover .word { background:#3a2a21; } #g-pins button:hover .mark { transform:scale(1.15); } }
@media (prefers-reduced-motion:reduce) { #g-pins { animation:none; } }
`;

interface Shown { pin: Pin; button: HTMLButtonElement; dot?: HTMLElement; lines?: SVGLineElement[]; half: number; x: number }

export class Pins {
  readonly el = document.createElement('div');
  private lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  private shown: Shown[] = [];
  private key = '';
  /** At the page's two sides, when there are more places out there: a step along the wall. */
  private more = (['left', 'right'] as const).map((side) => {
    const b = document.createElement('button');
    b.className = `more ${side}`;
    b.dataset.act = 'along';
    b.dataset.with = side === 'left' ? '-1' : '1';
    b.setAttribute('aria-label', `More places to the ${side}`);
    return b;
  });

  constructor() {
    this.el.id = 'g-pins';
    this.el.style.display = 'none';
  }

  /** Show these. The same ones again only have their marks put right. */
  set(pins: Pin[]): void {
    const key = pins.map((p) => p.name + p.act + (p.note ?? '') + (p.waits || '')).join();
    if (key !== this.key) {
      this.key = key;
      this.lines.replaceChildren();
      this.el.style.display = pins.length ? 'block' : 'none';
      this.el.replaceChildren(this.lines, ...this.more);
      this.shown = pins.map((pin) => {
        const button = document.createElement('button');
        button.dataset.act = pin.act;
        button.dataset.with = pin.name;
        button.innerHTML = pin.lead ? `<span class="word">${pin.title}${pin.note ? `<small>${pin.note}</small>` : ''}</span>` : `<span class="mark">${pin.waits ? `<i>${pin.waits}</i>` : ''}</span><span class="name">${pin.title}</span>`;
        const one: Shown = { pin, button, half: 0, x: NaN };
        if (pin.lead) {
          one.dot = Object.assign(document.createElement('span'), { className: 'dot' });
          one.lines = ['under', ''].map((name) => {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            if (name) line.setAttribute('class', name);
            this.lines.append(line);
            return line;
          });
          this.el.append(one.dot);
        }
        this.el.append(button);
        return one;
      });
    }
    pins.forEach((pin, i) => {
      const one = this.shown[i];
      one.pin = pin;
      one.button.className = pin.tries ? 'tries' : pin.waits ? 'waits' : pin.has ? 'has' : '';
      one.button.setAttribute('aria-label', `${pin.title}${pin.note ? `, ${pin.note}` : ''}${pin.tries ? ', being tried' : pin.waits ? `, ${pin.waits} of yours to put here` : pin.has ? ', yours' : ''}`);
    });
    for (const one of this.shown) one.half = one.button.offsetWidth / 2;
  }

  /** Put them where their things now are on the page. `car` is how high on the page the car's roof and the floor under it are. */
  step(dt: number, onPage: (at: THREE.Vector3) => { x: number; y: number }, free: Free, car: { top: number; bottom: number }): void {
    if (!this.shown.length) return;
    const by = 1 - Math.exp(-dt * 10);
    for (const lead of ['up', 'down'] as const) {
      const row = this.shown.filter((s) => s.pin.lead === lead).map((s) => ({ s, at: onPage(s.pin.at()) }));
      if (!row.length) continue;
      row.sort((a, b) => a.at.x - b.at.x);
      // The names stand over their marks if they can, and make room for one another if they must; a page too narrow
      // for them all in a row has every other one a step farther out.
      const GAP = 9;
      const all = row.reduce((sum, r) => sum + r.s.half * 2 + GAP, GAP);
      const steps = all > free.right - free.left ? 2 : 1;
      const want = row.map((r) => r.at.x);
      for (const way of [1, -1]) {
        const last = [NaN, NaN];
        for (let k = 0; k < row.length; k++) {
          const i = way === 1 ? k : row.length - 1 - k;
          const { half } = row[i].s;
          const edge = way === 1 ? free.left + GAP + half : free.right - GAP - half;
          want[i] = way === 1 ? Math.max(want[i], edge) : Math.min(want[i], edge);
          const before = last[i % steps];
          if (!Number.isNaN(before)) want[i] = way === 1 ? Math.max(want[i], before + half) : Math.min(want[i], before - half);
          last[i % steps] = want[i] + way * (half + GAP);
        }
      }
      const base = lead === 'up' ? Math.max(free.top + 74 + (steps - 1) * 42, car.top - 44) : Math.min(free.bottom - 30 - (steps - 1) * 42, car.bottom + 44);
      row.forEach(({ s, at }, i) => {
        s.x = Number.isNaN(s.x) ? want[i] : s.x + (want[i] - s.x) * by;
        const y = base + (i % steps) * 42 * (lead === 'up' ? -1 : 1);
        s.button.style.transform = `translate(${(s.x - s.half).toFixed(1)}px,${(y - 22).toFixed(1)}px)`;
        s.dot!.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`;
        for (const line of s.lines!) for (const [name, v] of [['x1', s.x], ['y1', y + (lead === 'up' ? 13 : -13)], ['x2', at.x], ['y2', at.y]] as const) line.setAttribute(name, v.toFixed(1));
      });
    }
    const beyond = [false, false];
    const waits = [false, false];
    for (const s of this.shown) {
      if (s.pin.lead) continue;
      const { x, y } = onPage(s.pin.at());
      if (x < free.left - 4) (beyond[0] = true), (waits[0] ||= !!s.pin.waits);
      if (x > free.right + 4) (beyond[1] = true), (waits[1] ||= !!s.pin.waits);
      const out = x < free.left - 4 || x > free.right + 4 || y > free.bottom || y < free.top;
      s.button.style.visibility = out ? 'hidden' : '';
      if (!out) s.button.style.transform = `translate(${(Math.min(free.right - 24, Math.max(free.left + 24, x)) - s.half).toFixed(1)}px,${(Math.min(free.bottom - 34, Math.max(free.top + 24, y)) - 22).toFixed(1)}px)`;
    }
    this.more.forEach((b, i) => ((b.style.display = beyond[i] ? 'flex' : 'none'), b.classList.toggle('to-waits', waits[i])));
  }
}
