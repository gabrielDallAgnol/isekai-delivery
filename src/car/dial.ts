import { PEDALS_UP } from '../input';
import type { LabDrive } from './labDrive';

/**
 * The speed dial: how fast, in km/h, the gear, how high the engine is turning, and what nitro is left. It stands at the
 * foot of the page in the middle, under the car. And the steering wheel, on the right: how far over the hands have it,
 * which on a phone, where a thumb slides on bare glass, nothing else says. Where thumbs drive, the pedals have the
 * right-hand corner: the wheel stands on top of them on an upright page, and beside them on a page on its side.
 *
 * It is drawn as the page's own shapes (SVG), and an attribute is written only when what it shows has changed.
 */
export interface Dial {
  el: HTMLElement;
  /** Once a frame. */
  show(drive: LabDrive): void;
  hide(): void;
}

/** The arc runs from lower left, over the top, to lower right: degrees from straight up. */
const FROM = -125;
const TO = 125;
/** How far round the wheel goes for all of the steering, degrees. */
const TURNS = 125;
const point = (r: number, degrees: number): string => {
  const a = (degrees * Math.PI) / 180;
  return `${(80 + r * Math.sin(a)).toFixed(2)} ${(80 - r * Math.cos(a)).toFixed(2)}`;
};
const arc = (r: number, from: number, to: number): string => `M ${point(r, from)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(r, to)}`;

export function makeDial(touch: () => boolean): Dial {
  const el = document.createElement('div');
  el.id = 'dial';
  const ticks = Array.from({ length: 9 }, (_, i) => {
    const at = FROM + ((TO - FROM) * i) / 8;
    return `<path d="M ${point(62, at)} L ${point(i % 2 ? 57 : 53, at)}" stroke="${i > 6 ? '#ff5a3c' : '#efe7d6'}" stroke-width="2" opacity=".75"/>`;
  }).join('');
  // (pathLength makes each arc 100 long whatever its size, so a dash is a percentage.)
  el.innerHTML = `<svg viewBox="0 0 160 150" width="100%" height="100%" aria-hidden="true">
    <circle cx="80" cy="80" r="76" fill="rgba(16,18,26,.56)"/>
    <path d="${arc(68, FROM, TO)}" fill="none" stroke="rgba(239,231,214,.18)" stroke-width="7"/>
    <path data-is="revs" d="${arc(68, FROM, TO)}" fill="none" stroke="#efe7d6" stroke-width="7" pathLength="100" stroke-dasharray="0 200"/>
    ${ticks}
    <text data-is="speed" x="80" y="92" text-anchor="middle" fill="#fff" font-size="42" font-weight="800" font-style="italic">0</text>
    <text x="80" y="107" text-anchor="middle" fill="#efe7d6" font-size="11" font-weight="600" opacity=".8">km/h</text>
    <text data-is="gear" x="80" y="55" text-anchor="middle" fill="#ffb547" font-size="17" font-weight="800">1</text>
    <path data-is="tank" d="M 40 131 H 120" stroke="rgba(239,231,214,.2)" stroke-width="8" stroke-linecap="round"/>
    <path data-is="nitro" d="M 40 131 H 120" stroke="#39c6ff" stroke-width="8" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200"/>
  </svg>`;
  const wheel = document.createElement('div');
  wheel.id = 'wheel';
  // (The arc outside the rim fills from the top toward the side it is turned to.)
  wheel.innerHTML = `<svg viewBox="0 0 160 160" width="100%" height="100%" aria-hidden="true">
    <circle cx="80" cy="80" r="77" fill="rgba(16,18,26,.42)"/>
    <path d="${arc(72, -TURNS, TURNS)}" fill="none" stroke="rgba(239,231,214,.2)" stroke-width="6"/>
    <path data-is="left" d="${arc(72, -TURNS, 0)}" fill="none" stroke="#ffb547" stroke-width="6" pathLength="100" stroke-dasharray="0 200"/>
    <path data-is="right" d="${arc(72, 0, TURNS)}" fill="none" stroke="#ffb547" stroke-width="6" pathLength="100" stroke-dasharray="0 200"/>
    <g data-is="turns">
      <circle cx="80" cy="80" r="53" fill="none" stroke="#14110f" stroke-width="17"/>
      <circle cx="80" cy="80" r="53" fill="none" stroke="#efe7d6" stroke-width="11"/>
      <path d="M 80 80 L 31 74 M 80 80 L 129 74 M 80 80 V 130" stroke="#14110f" stroke-width="16"/>
      <path d="M 80 80 L 34 74.5 M 80 80 L 126 74.5 M 80 80 V 127" stroke="#efe7d6" stroke-width="9"/>
      <circle cx="80" cy="80" r="17" fill="#c8412f" stroke="#14110f" stroke-width="4"/>
      <path d="${arc(53, -9, 9)}" fill="none" stroke="#c8412f" stroke-width="11"/>
    </g>
  </svg>`;
  el.style.cssText = wheel.style.cssText = 'position:fixed;z-index:3;pointer-events:none;display:none;font-family:ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums';
  document.body.append(el, wheel);
  const part = (name: string) => (el.querySelector<SVGElement>(`[data-is="${name}"]`) ?? wheel.querySelector<SVGElement>(`[data-is="${name}"]`))!;
  const [revs, speed, gear, nitro, tank, left, right, turns] = ['revs', 'speed', 'gear', 'nitro', 'tank', 'left', 'right', 'turns'].map(part);
  const was = new Map<SVGElement, string>();
  const put = (to: SVGElement, what: 'textContent' | 'stroke-dasharray' | 'transform', value: string): void => {
    if (was.get(to) === value) return;
    was.set(to, value);
    if (what === 'textContent') to.textContent = value;
    else to.setAttribute(what, value);
  };
  let placed = '';
  let lit = '';
  /** Clear of the pedals and of whoever's hands are on the page. */
  const seat = (): void => {
    const thumbs = touch();
    const now = `${thumbs} ${innerWidth} ${innerHeight}`;
    if (now === placed) return;
    placed = now;
    const upright = innerHeight > innerWidth;
    // (An upright phone's pedals stand PEDALS_UP off the foot of the page, and the dial has that strip.)
    const wide = thumbs ? (upright ? 104 : 92) : 158;
    Object.assign(el.style, { width: `${wide}px`, height: `${(wide * 150) / 160}px`, left: `calc(50% - ${wide / 2}px)`, bottom: thumbs ? '4px' : '10px' });
    const round = thumbs ? 82 : 132;
    Object.assign(wheel.style, { width: `${round}px`, height: `${round}px`, right: thumbs && !upright ? '218px' : thumbs ? '14px' : '18px', bottom: thumbs && upright ? `${PEDALS_UP + 190}px` : '14px' });
  };
  addEventListener('resize', seat);

  return {
    el,
    show(drive) {
      seat();
      if (el.style.display !== 'block') el.style.display = wheel.style.display = 'block';
      put(speed, 'textContent', String(Math.round(drive.going * 3.6)));
      const over = Math.round(drive.hands * 100);
      put(turns, 'transform', `rotate(${(over * TURNS) / 100} 80 80)`);
      put(right, 'stroke-dasharray', `${Math.max(0, over)} 200`);
      // (The left one is drawn from its far end, so what is lit is the last of it.)
      put(left, 'stroke-dasharray', over < 0 ? `0 ${100 + over} ${-over} 200` : '0 200');
      put(gear, 'textContent', drive.gear < 1 ? 'R' : String(drive.gear));
      put(revs, 'stroke-dasharray', `${(drive.revs * 100).toFixed(0)} 200`);
      // (An empty tank shows nothing: a round-ended line of no length is still a dot.)
      put(nitro, 'stroke-dasharray', drive.nitro < 0.02 ? '0 200' : `${(drive.nitro * 100).toFixed(0)} 200`);
      const now = `${drive.revs > 0.88 ? 'high' : ''} ${drive.burning ? 'burning' : ''} ${drive.nitrous ? '' : 'none'}`;
      if (now === lit) return;
      lit = now;
      // (A car with no nitro has no bar for it.)
      for (const each of [tank, nitro]) each.setAttribute('visibility', drive.nitrous ? 'visible' : 'hidden');
      revs.setAttribute('stroke', drive.revs > 0.88 ? '#ff5a3c' : '#efe7d6');
      nitro.setAttribute('stroke', drive.burning ? '#ffffff' : '#39c6ff');
    },
    hide() {
      if (el.style.display !== 'none') el.style.display = wheel.style.display = 'none';
    },
  };
}
