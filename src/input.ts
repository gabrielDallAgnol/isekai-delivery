/**
 * What the player asks of the car this frame, from keys, a gamepad or thumbs, as one answer.
 *
 * Keys: arrows or WASD, space to brake, R to be put back. Thumbs: the left one steers by sliding sideways from where
 * it landed; the car goes by itself and the right thumb brakes (held at a standstill, it backs up).
 */
export interface DriveInput {
  /** -1 (left) to 1 (right). */
  steer: number;
  /** 0 to 1. */
  throttle: number;
  /** 0 to 1. Held at a standstill it backs the car up. */
  brake: number;
  /** True on the frame the player asks to be put back. */
  reset: boolean;
}

/** How far a thumb slides for full lock, in CSS pixels. */
const FULL_LOCK = 70;

export function wantsTouch(): boolean {
  return typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && matchMedia('(pointer: coarse)').matches;
}

export class Input {
  private keys = new Set<string>();
  private steerTouch: { id: number; from: number; now: number } | null = null;
  private brakeTouch: number | null = null;
  private resetAsked = false;
  /** True once a thumb has driven: from then the car goes by itself. */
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
    surface.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      this.touching = true;
      if (e.clientX < innerWidth / 2) this.steerTouch ??= { id: e.pointerId, from: e.clientX, now: e.clientX };
      else this.brakeTouch ??= e.pointerId;
      e.preventDefault();
    });
    surface.addEventListener('pointermove', (e) => {
      if (this.steerTouch?.id === e.pointerId) this.steerTouch.now = e.clientX;
    });
    const lift = (e: PointerEvent) => {
      if (this.steerTouch?.id === e.pointerId) this.steerTouch = null;
      if (this.brakeTouch === e.pointerId) this.brakeTouch = null;
    };
    surface.addEventListener('pointerup', lift);
    surface.addEventListener('pointercancel', lift);
  }

  /** Forget that thumbs drove (a new mode starts at rest). */
  rest(): void {
    this.touching = false;
    this.steerTouch = null;
    this.brakeTouch = null;
  }

  read(): DriveInput {
    const k = (...codes: string[]) => codes.some((c) => this.keys.has(c));
    let steer = (k('ArrowRight', 'KeyD') ? 1 : 0) - (k('ArrowLeft', 'KeyA') ? 1 : 0);
    let throttle = k('ArrowUp', 'KeyW') ? 1 : 0;
    let brake = k('ArrowDown', 'KeyS', 'Space') ? 1 : 0;
    if (this.touching) {
      if (this.steerTouch) steer = Math.max(-1, Math.min(1, (this.steerTouch.now - this.steerTouch.from) / FULL_LOCK));
      brake = this.brakeTouch !== null ? 1 : brake;
      throttle = brake ? 0 : 0.7;
    }
    const pad = navigator.getGamepads?.().find((p) => p && p.connected && p.mapping === 'standard');
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.12) steer = pad.axes[0];
      throttle = Math.max(throttle, pad.buttons[7]?.value ?? 0);
      brake = Math.max(brake, pad.buttons[6]?.value ?? 0);
      if (pad.buttons[3]?.pressed) this.resetAsked = true;
    }
    const reset = this.resetAsked;
    this.resetAsked = false;
    return { steer, throttle, brake, reset };
  }
}
