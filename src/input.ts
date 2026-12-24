/**
 * What the player asks of the car this frame, from keys, a gamepad or thumbs, as one answer.
 *
 * Keys: arrows or WASD, space for the handbrake, R to be put back. Thumbs: the left one steers by sliding sideways
 * from where it landed; the right one has three pedals, drawn on the page: the accelerator, the brake, which backs the
 * car up once it has stopped (as the down arrow does), and above the accelerator a smaller one for the handbrake, which
 * the thumb rolls up onto without letting go of the accelerator. A gamepad: the left stick, the two triggers, A or the
 * right bumper for the handbrake, Y to be put back. The car does nothing by itself.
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
  /** True on the frame the player asks to be put back. */
  reset: boolean;
}

/** How far a thumb slides for full lock, in CSS pixels. */
const FULL_LOCK = 95;

export function wantsTouch(): boolean {
  return typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && matchMedia('(pointer: coarse)').matches;
}

export class Input {
  private keys = new Set<string>();
  private steerTouch: { id: number; from: number; now: number } | null = null;
  private gasTouch: number | null = null;
  private brakeTouch: number | null = null;
  private driftTouch: number | null = null;
  /** A thumb that is down on the accelerator has rolled onto the handbrake as well, or the other way about. */
  private driftToo = false;
  private gasToo = false;
  private resetAsked = false;
  private pedals: HTMLElement | null = null;
  /** True once a thumb has driven. */
  touching = false;

  constructor(private surface: HTMLElement) {
    addEventListener('keydown', (e) => {
      // (Only where words are typed. A slider that was just dragged still has the keyboard, and must not keep the
      // driving keys: they go to the car, and are kept from moving the slider.)
      const typing = e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'button', 'file'].includes(e.target.type));
      if (typing) return;
      this.keys.add(e.code);
      if (e.code === 'KeyR') this.resetAsked = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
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

  /** The three pedals, bottom right: made the first time they are wanted. */
  private showPedals(): void {
    if (this.pedals) return;
    const box = document.createElement('div');
    box.id = 'pedals';
    box.style.cssText = 'position:fixed;right:14px;bottom:92px;z-index:20;display:flex;align-items:flex-end;gap:12px;user-select:none;-webkit-user-select:none;touch-action:none';
    const rest = 'rgba(18,20,28,0.55)';
    const lit = 'rgba(214,150,52,0.8)';
    const pedal = (name: string, small: string, width: number, height: number, held: (id: number | null) => void) => {
      const el = document.createElement('div');
      el.dataset.pedal = name;
      el.style.cssText = `width:${width}px;height:${height}px;border-radius:14px;border:2px solid rgba(239,231,214,0.55);background:${rest};color:rgba(239,231,214,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;font:600 13px ui-sans-serif,system-ui,sans-serif;letter-spacing:0.08em;touch-action:none;-webkit-tap-highlight-color:transparent`;
      const words = document.createElement('div');
      words.textContent = name;
      const less = document.createElement('div');
      less.textContent = small;
      less.style.cssText = 'font-weight:400;font-size:10px;letter-spacing:0.02em;opacity:0.75;margin-top:3px';
      el.append(words, less);
      let mine: number | null = null;
      el.addEventListener('pointerdown', (e) => {
        this.touching = true;
        mine = e.pointerId;
        el.setPointerCapture(e.pointerId);
        held(e.pointerId);
        e.preventDefault();
      });
      const up = (e: PointerEvent) => {
        if (e.pointerId !== mine) return;
        mine = null;
        held(null);
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
      return el;
    };
    const show = () => {
      brake.style.background = this.brakeTouch !== null ? lit : rest;
      gas.style.background = this.gasTouch !== null || this.gasToo ? lit : rest;
      drift.style.background = this.driftTouch !== null || this.driftToo ? lit : rest;
    };
    const brake = pedal('BRAKE', 'hold: reverse', 96, 84, (id) => ((this.brakeTouch = id), show()));
    const gas = pedal('GAS', '', 82, 122, (id) => ((this.gasTouch = id), (this.driftToo &&= id !== null), show()));
    const drift = pedal('DRIFT', 'handbrake', 82, 50, (id) => ((this.driftTouch = id), (this.gasToo &&= id !== null), show()));
    // One thumb has to be able to hold the accelerator and the handbrake together, since the other is steering: the
    // handbrake sits on top of the accelerator, and a thumb that is down on either also presses the other for as long
    // as it is over it (or nearly: a thumb is wide).
    const over = (el: HTMLElement, e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 10 && e.clientY < r.bottom + 6;
    };
    gas.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.gasTouch && this.driftToo !== over(drift, e)) ((this.driftToo = !this.driftToo), show());
    });
    drift.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.driftTouch && this.gasToo !== over(gas, e)) ((this.gasToo = !this.gasToo), show());
    });
    const right = document.createElement('div');
    right.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    right.append(drift, gas);
    box.append(brake, right);
    document.body.appendChild(box);
    this.pedals = box;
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
    if (this.steerTouch) {
      // (Finer near the middle: half the throw is a third of the lock, so a thumb can hold a gentle bend.)
      const slid = Math.max(-1, Math.min(1, (this.steerTouch.now - this.steerTouch.from) / FULL_LOCK));
      steer = Math.sign(slid) * Math.abs(slid) ** 1.6;
    }
    if (this.gasTouch !== null || this.gasToo) throttle = 1;
    if (this.brakeTouch !== null) brake = 1;
    if (this.driftTouch !== null || this.driftToo) handbrake = 1;
    const pad = navigator.getGamepads?.().find((p) => p && p.connected && p.mapping === 'standard');
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.12) steer = pad.axes[0];
      throttle = Math.max(throttle, pad.buttons[7]?.value ?? 0);
      brake = Math.max(brake, pad.buttons[6]?.value ?? 0);
      handbrake = Math.max(handbrake, pad.buttons[0]?.value ?? 0, pad.buttons[5]?.value ?? 0);
      if (pad.buttons[3]?.pressed) this.resetAsked = true;
    }
    const reset = this.resetAsked;
    this.resetAsked = false;
    return { steer, throttle, brake, handbrake, reset };
  }
}
