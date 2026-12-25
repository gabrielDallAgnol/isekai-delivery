/**
 * What the player asks of the car this frame, from keys, a gamepad or thumbs, as one answer.
 *
 * Keys: arrows or WASD, space for the handbrake, Shift (or N) for nitro, R to be put back. Thumbs: the left one steers by sliding sideways
 * from where it landed; the right one has three pedals drawn on the page: the accelerator, the brake (which backs the
 * car up once it has stopped and stood a moment, as the down arrow does), and above the accelerator a smaller one for
 * the handbrake, which a thumb rolls up onto from the accelerator to hold both. Beside that one, over the brake, is
 * nitro, and it is held the same way. A thumb can slide from one pedal to another without lifting. A gamepad: left
 * stick, triggers, A or the right bumper for the handbrake, X or B for nitro, Y to be put back. The car does nothing by itself.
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

/** A thumb off the accelerator and down on the handbrake within this long (milliseconds) has hopped across, and is still on the accelerator. */
const HOPS = 450;
const PEDALS = ['GAS', 'BRAKE', 'DRIFT', 'NITRO'] as const;
type Pedal = (typeof PEDALS)[number];

/** How far the pedals stand off the foot of an upright page, CSS pixels: the speed dial is under them (car/dial.ts). */
export const PEDALS_UP = 106;
/** How far a thumb slides for full lock, in CSS pixels. */
const FULL_LOCK = 95;

export function wantsTouch(): boolean {
  return typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && matchMedia('(pointer: coarse)').matches;
}

export class Input {
  private keys = new Set<string>();
  private steerTouch: { id: number; from: number; now: number } | null = null;
  /** Each thumb that is down on the pedals: the accelerator or brake it has, and whether it is on the handbrake or the nitro. */
  /** When a thumb last came off the accelerator, milliseconds. */
  private gasUp = -Infinity;
  private thumbs = new Map<number, { foot: 'GAS' | 'BRAKE' | null; on: 'DRIFT' | 'NITRO' | null }>();
  private resetAsked = false;
  private pedals: HTMLElement | null = null;
  /** True once a thumb has driven. */
  touching = false;

  private has = true;
  /** Whether the car has nitro: without it there is no pedal for it, and its keys do nothing. */
  set nitrous(has: boolean) {
    this.has = has;
    this.pedals?.querySelector<HTMLElement>('[data-pedal=NITRO]')?.style.setProperty('display', has ? 'flex' : 'none');
  }

  /** `until`: when it is aborted the keys and the pedals are let go of, for a page that drives only now and then. */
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
      this.showPedals();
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
    if (wantsTouch()) this.showPedals();
  }

  /** The four pedals, bottom right: made the first time they are wanted. */
  private showPedals(): void {
    if (this.pedals) return;
    const box = document.createElement('div');
    box.id = 'pedals';
    box.style.cssText = 'position:fixed;right:14px;bottom:12px;z-index:20;display:flex;align-items:flex-end;gap:12px;user-select:none;-webkit-user-select:none;touch-action:none';
    const rest = 'rgba(18,20,28,0.55)';
    const lit = 'rgba(214,150,52,0.8)';
    const pedal = (name: Pedal, small: string, width: number, height: number) => {
      const el = document.createElement('div');
      el.dataset.pedal = name;
      el.style.cssText = `width:${width}px;height:${height}px;border-radius:14px;border:2px solid rgba(239,231,214,0.55);background:${rest};color:rgba(239,231,214,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 13px ui-sans-serif,system-ui,sans-serif;letter-spacing:0.08em;touch-action:none;-webkit-tap-highlight-color:transparent`;
      const words = document.createElement('div');
      words.textContent = name;
      const less = document.createElement('div');
      less.textContent = small;
      less.style.cssText = 'font-weight:400;font-size:10px;letter-spacing:0.02em;opacity:0.75;margin-top:3px';
      el.append(words, less);
      return el;
    };
    const els: Record<Pedal, HTMLElement> = { BRAKE: pedal('BRAKE', 'hold: reverse', 96, 84), GAS: pedal('GAS', '', 82, 122), DRIFT: pedal('DRIFT', 'tap, hold: spin', 82, 50), NITRO: pedal('NITRO', '', 96, 50) };
    const show = () => {
      const down = this.pedalsDown();
      for (const name of PEDALS) els[name].style.background = down[name] ? lit : rest;
    };
    // A thumb goes where it likes once it is down, and presses what it is over. It can slide from the accelerator to
    // the brake and back. One thumb has to be able to hold the accelerator and the handbrake together, since the
    // other is steering: the handbrake sits on top of the accelerator, and a thumb that came up onto it from the
    // accelerator holds both. A thumb that has strayed off every pedal keeps the accelerator or the brake it had,
    // and never the handbrake.
    const over = (name: Pedal, e: PointerEvent, inset: number) => {
      const r = els[name].getBoundingClientRect();
      return e.clientX > r.left + inset && e.clientX < r.right - inset && e.clientY > r.top + inset && e.clientY < r.bottom - inset;
    };
    const place = (e: PointerEvent) => {
      const thumb = this.thumbs.get(e.pointerId);
      if (!thumb) return;
      // (The handbrake has to be touched well inside its edge: it is three pixels from the accelerator, and brushing
      // it by mistake starts a slide. The others reach a little past theirs: a thumb is wide.)
      if (over('DRIFT', e, 7)) thumb.on = 'DRIFT';
      else if (over('NITRO', e, 2)) thumb.on = 'NITRO';
      else {
        thumb.on = null;
        if (over('GAS', e, -8)) thumb.foot = 'GAS';
        else if (over('BRAKE', e, -8)) thumb.foot = 'BRAKE';
      }
      show();
    };
    for (const name of PEDALS) {
      const el = els[name];
      el.addEventListener('pointerdown', (e) => {
        this.touching = true;
        // (A thumb that hops from the accelerator to the handbrake means to go on driving, the same as one that rolls up to it.)
        const hopped = name === 'DRIFT' && performance.now() - this.gasUp < HOPS;
        this.thumbs.set(e.pointerId, name === 'DRIFT' || name === 'NITRO' ? { foot: hopped ? 'GAS' : null, on: name } : { foot: name, on: null });
        el.setPointerCapture(e.pointerId);
        show();
        e.preventDefault();
      });
      el.addEventListener('pointermove', place);
      const up = (e: PointerEvent) => {
        const thumb = this.thumbs.get(e.pointerId);
        if (thumb?.foot === 'GAS' && !thumb.on) this.gasUp = performance.now();
        if (this.thumbs.delete(e.pointerId)) show();
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    const right = document.createElement('div');
    right.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    right.append(els.DRIFT, els.GAS);
    // (Nitro is as low as it can be over the brake: a thumb goes to it straight across from the top of the accelerator.)
    const left = document.createElement('div');
    left.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    left.append(els.NITRO, els.BRAKE);
    box.append(left, right);
    document.body.appendChild(box);
    this.pedals = box;
    this.nitrous = this.has;
    // (A phone on its side has no height to spare: as far up as on an upright page, the handbrake lay over the buttons at the top right. On a
    // page wider than it is tall the pedals sit at the foot.)
    const sit = () => (box.style.bottom = innerWidth >= innerHeight ? '12px' : `${PEDALS_UP}px`);
    addEventListener('resize', sit, { signal: this.until });
    sit();
  }

  /** Which pedals the thumbs have down. */
  private pedalsDown(): Record<Pedal, boolean> {
    const down = { GAS: false, BRAKE: false, DRIFT: false, NITRO: false };
    for (const thumb of this.thumbs.values()) {
      if (thumb.on) down[thumb.on] = true;
      // (A thumb on the handbrake alone is not on the accelerator: only one that came from it, rolling up or hopping across. Nitro is nothing without it, so that goes down with it.)
      if (thumb.foot) down[thumb.foot] = true;
      else if (thumb.on === 'NITRO') down.GAS = true;
    }
    return down;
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
    const down = this.pedalsDown();
    if (down.GAS) throttle = 1;
    if (down.BRAKE) brake = 1;
    if (down.DRIFT) handbrake = 1;
    if (down.NITRO) nitro = true;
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
