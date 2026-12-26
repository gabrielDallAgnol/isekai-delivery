/**
 * What the player asks of the car this frame, from keys, a gamepad or thumbs, as one answer.
 *
 * Keys: arrows or WASD, space for the handbrake, Shift (or N) for nitro, R to be put back. Thumbs: one to each side.
 * The left one steers, by sliding sideways from wherever it landed; the steering wheel drawn there (car/dial.ts) turns
 * with it. The right one has a stick: down on the middle it is the accelerator, and pushed from there, up is nitro,
 * down is the brake (which backs the car up once it has stopped and stood a moment, as the down arrow does), and in
 * toward the middle of the page is the handbrake. Nitro and the handbrake keep the accelerator down, so a flick to the
 * handbrake and back starts a slide. A gamepad: left stick, triggers, A or the right bumper for the handbrake, X or B
 * for nitro, Y to be put back. The car does nothing by itself.
 */
export interface DriveInput {
  /** -1 (left) to 1 (right). */
  steer: number;
  /** 0 to 1. */
  throttle: number;
  /** 0 to 1. Held at a standstill it backs the car up. */
  brake: number;
  /** 0 to 1. It locks the rear wheels: with the steering, it swings the tail out. */
  handbrake: number;
  /** Burn nitro while it is held. */
  nitro?: boolean;
  /** True on the frame the player asks to be put back. */
  reset: boolean;
  /** True when the steering comes from keys, which are all or nothing. */
  keys?: boolean;
}

type Push = 'GAS' | 'BRAKE' | 'HANDBRAKE' | 'NITRO';
/** The stick: how wide it is, how far from the middle it has to be pushed to mean a side, and how far back it has to come to be in the middle again, CSS pixels. */
export const STICK = 156;
const PUSHED = 32;
const BACK = 23;
/** A side has to be left by this much (degrees) before the next one counts, so that a thumb between two does not flicker. */
const STICKS = 10;
/** How far the stick and the wheel stand off the foot of an upright page, CSS pixels: a thumb does not reach the very foot, and the speed dial is between them there (car/dial.ts). */
export const HANDS_UP = 64;
/** How far a thumb slides for full lock, in CSS pixels. */
const FULL_LOCK = 95;

export function wantsTouch(): boolean {
  return typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && matchMedia('(pointer: coarse)').matches;
}

/** Whether the page is drawn with a phone's settings: said by `&quality=low|high`, or else by whether it is worked with fingers. */
export const isLight = (asks: URLSearchParams): boolean => asks.get('quality') === 'low' || (asks.get('quality') !== 'high' && wantsTouch());

export class Input {
  private keys = new Set<string>();
  private steerTouch: { id: number; from: number; now: number } | null = null;
  /** The thumb on the stick, and what it is asking for. */
  private stick: { id: number; push: Push } | null = null;
  private resetAsked = false;
  private pedals: HTMLElement | null = null;
  private shows: () => void = () => {};
  /** True once a thumb has driven. */
  touching = false;

  private has = true;
  private lit: Push | null = null;
  /** One side of the stick shines by itself, for whoever has yet to find it; null: none does. */
  light(push: Push | null): void {
    if (push === this.lit) return;
    this.lit = push;
    this.shows();
  }
  /** Whether the car has nitro: without it the stick has nothing at the top, and its keys do nothing. */
  set nitrous(has: boolean) {
    this.has = has;
    this.shows();
  }

  /** `until`: when it is aborted the keys and the stick are let go of, for a page that drives only now and then. */
  constructor(private surface: HTMLElement, private until?: AbortSignal) {
    const signal = until;
    addEventListener('keydown', (e) => {
      // (Only where words are typed. A slider that was just dragged still has the keyboard, and must not keep the
      // driving keys: they go to the car, and are kept from moving the slider.)
      const typing = e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'button', 'file'].includes(e.target.type));
      if (typing) return;
      this.keys.add(e.code);
      if (e.code === 'KeyR') this.resetAsked = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    }, { signal });
    addEventListener('keyup', (e) => this.keys.delete(e.code), { signal });
    addEventListener('blur', () => this.keys.clear(), { signal });
    until?.addEventListener('abort', () => this.pedals?.remove());
    // The left thumb steers, anywhere on the left half of the picture.
    surface.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      this.touching = true;
      this.showStick();
      if (e.clientX < innerWidth / 2) this.steerTouch ??= { id: e.pointerId, from: e.clientX, now: e.clientX };
      e.preventDefault();
    });
    surface.addEventListener('pointermove', (e) => {
      if (this.steerTouch?.id === e.pointerId) this.steerTouch.now = e.clientX;
    });
    const lift = (e: PointerEvent) => {
      if (this.steerTouch?.id === e.pointerId) this.steerTouch = null;
    };
    surface.addEventListener('pointerup', lift);
    surface.addEventListener('pointercancel', lift);
    if (wantsTouch()) this.showStick();
  }

  /** The stick, bottom right: made the first time it is wanted. */
  private showStick(): void {
    if (this.pedals) return;
    const box = document.createElement('div');
    box.id = 'pedals';
    box.style.cssText = `position:fixed;right:calc(14px + env(safe-area-inset-right));width:${STICK}px;height:${STICK}px;z-index:20;border-radius:50%;user-select:none;-webkit-user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent;font:700 11px ui-sans-serif,system-ui,sans-serif;letter-spacing:.05em`;
    // (Each side is a quarter of the ring, lit while it is pushed.)
    const quarter = (name: Push, turn: number) => `<path data-push="${name}" d="M 80 80 L 26.3 26.3 A 76 76 0 0 1 133.7 26.3 Z" transform="rotate(${turn} 80 80)" fill="#d69634" opacity="0"/>`;
    const words = (name: Push, x: number, y: number, lines: string[]) =>
      `<g data-says="${name}" fill="#efe7d6" text-anchor="middle">${lines.map((line, i) => `<text x="${x}" y="${y + i * 12}" ${line === 'reverse' ? 'font-size="9.5" font-weight="500" opacity=".75"' : ''}>${line}</text>`).join('')}</g>`;
    box.innerHTML = `<svg viewBox="0 0 160 160" width="100%" height="100%" style="display:block" aria-hidden="true">
      <circle cx="80" cy="80" r="77" fill="rgba(16,18,26,.5)" stroke="rgba(239,231,214,.55)" stroke-width="2"/>
      ${quarter('NITRO', 0)}${quarter('BRAKE', 180)}${quarter('HANDBRAKE', 270)}
      ${words('NITRO', 80, 27, ['NITRO'])}${words('BRAKE', 80, 137, ['BRAKE', 'reverse'])}${words('HANDBRAKE', 27, 78, ['HAND', 'BRAKE'])}
      <g data-knob><circle cx="80" cy="80" r="29" fill="rgba(28,30,40,.92)" stroke="#efe7d6" stroke-width="2.5"/><text x="80" y="85" fill="#efe7d6" text-anchor="middle" font-size="14">GAS</text></g>
    </svg>`;
    const knob = box.querySelector<SVGGElement>('[data-knob]')!;
    const face = knob.querySelector('circle')!;
    const name = knob.querySelector('text')!;
    const lights = [...box.querySelectorAll<SVGPathElement>('[data-push]')];
    const top = box.querySelector<SVGGElement>('[data-says=NITRO]')!;
    let at = { x: 0, y: 0 };
    this.shows = () => {
      const push = this.stick?.push;
      for (const each of lights) each.setAttribute('opacity', each.dataset.push === push ? '.8' : each.dataset.push === this.lit ? '.5' : '0');
      top.setAttribute('visibility', this.has ? 'visible' : 'hidden');
      const far = Math.hypot(at.x, at.y);
      const by = push ? (Math.min(1, 46 / Math.max(far, 1)) * 160) / STICK : 0;
      knob.setAttribute('transform', `translate(${(at.x * by).toFixed(1)} ${(at.y * by).toFixed(1)})`);
      // (The knob lies over the word it was pushed onto, so it says it itself.)
      name.textContent = push === 'HANDBRAKE' ? 'HAND' : (push ?? 'GAS');
      face.setAttribute('fill', push && push !== 'BRAKE' ? 'rgba(176,116,30,.95)' : 'rgba(28,30,40,.92)');
    };
    // What a thumb this far from the middle asks for. Past the edge it is still the side it went to: nobody looks at
    // their thumb. Out to the right there is nothing, and it is the accelerator still.
    const meant = (x: number, y: number, was: Push | null): Push => {
      if (Math.hypot(x, y) < (was && was !== 'GAS' ? BACK : PUSHED)) return 'GAS';
      const degrees = (Math.atan2(y, x) * 180) / Math.PI;
      const sides: Array<[Push, number]> = [['GAS', 0], ['BRAKE', 90], ['HANDBRAKE', 180], ['NITRO', -90]];
      let best: Push = 'GAS';
      let least = Infinity;
      for (const [side, middle] of sides) {
        const off = Math.abs(((degrees - middle + 540) % 360) - 180) - (side === was ? STICKS : 0);
        if (off < least) (least = off), (best = side);
      }
      return best === 'NITRO' && !this.has ? 'GAS' : best;
    };
    const place = (e: PointerEvent) => {
      if (this.stick?.id !== e.pointerId) return;
      const r = box.getBoundingClientRect();
      at = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
      this.stick.push = meant(at.x, at.y, this.stick.push);
      this.shows();
    };
    box.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (this.stick) return;
      this.touching = true;
      this.stick = { id: e.pointerId, push: 'GAS' };
      box.setPointerCapture(e.pointerId);
      place(e);
    });
    box.addEventListener('pointermove', place);
    const up = (e: PointerEvent) => {
      if (this.stick?.id !== e.pointerId) return;
      this.stick = null;
      this.shows();
    };
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    box.addEventListener('contextmenu', (e) => e.preventDefault());
    document.body.appendChild(box);
    this.pedals = box;
    this.shows();
    // (A phone on its side has no height to spare: there it sits at the foot.)
    const sit = () => (box.style.bottom = innerWidth >= innerHeight ? 'max(12px, env(safe-area-inset-bottom))' : `calc(${HANDS_UP}px + env(safe-area-inset-bottom))`);
    addEventListener('resize', sit, { signal: this.until });
    sit();
  }

  /** Forget that thumbs drove (a new mode starts at rest). */
  rest(): void {
    this.touching = false;
    this.steerTouch = null;
  }

  read(): DriveInput {
    const k = (...codes: string[]) => codes.some((c) => this.keys.has(c));
    let steer = (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0);
    let throttle = k('ArrowUp', 'KeyW') ? 1 : 0;
    let brake = k('ArrowDown', 'KeyS') ? 1 : 0;
    let handbrake = k('Space') ? 1 : 0;
    let nitro = k('ShiftLeft', 'ShiftRight', 'KeyN');
    if (this.steerTouch) {
      // (Finer near the middle: half the throw is a third of the lock, so a thumb can hold a gentle bend.)
      // (A thumb that landed near the screen's left edge has less room that way than a full throw: the throw to the
      // left is then what room there is, or it could never reach full left lock.)
      const moved = this.steerTouch.now - this.steerTouch.from;
      const room = moved < 0 ? Math.min(FULL_LOCK, Math.max(28, this.steerTouch.from - 6)) : FULL_LOCK;
      const slid = Math.max(-1, Math.min(1, moved / room));
      steer = Math.sign(slid) * Math.abs(slid) ** 1.6;
    }
    const keysSteer = steer !== 0 && !this.steerTouch;
    let analogue = false;
    const push = this.stick?.push;
    if (push === 'BRAKE') brake = 1;
    else if (push) throttle = 1;
    if (push === 'HANDBRAKE') handbrake = 1;
    if (push === 'NITRO') nitro = true;
    const pad = navigator.getGamepads?.().find((p) => p && p.connected && p.mapping === 'standard');
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.12) {
        steer = pad.axes[0];
        analogue = true;
      }
      throttle = Math.max(throttle, pad.buttons[7]?.value ?? 0);
      brake = Math.max(brake, pad.buttons[6]?.value ?? 0);
      handbrake = Math.max(handbrake, pad.buttons[0]?.value ?? 0, pad.buttons[5]?.value ?? 0);
      nitro ||= !!pad.buttons[1]?.pressed || !!pad.buttons[2]?.pressed;
      if (pad.buttons[3]?.pressed) this.resetAsked = true;
    }
    const reset = this.resetAsked;
    this.resetAsked = false;
    return { steer, throttle, brake, handbrake, nitro: nitro && this.has, reset, keys: keysSteer && !analogue };
  }
}
