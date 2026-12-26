/**
 * A GAMEPAD'S BUTTONS THAT ARE NOT FOR DRIVING: the cross goes about like the arrow keys, A is Enter, B is Esc, the button
 * with the menu's lines on it is the job board and the one beside it the map; on the map the two buttons over the triggers
 * go nearer and further. Each is said to the page as the key it stands for, so that whoever listens for keys (the map, the
 * jobs, the garage) need not know that there are gamepads. What drives the car is read elsewhere (input.ts).
 *
 * Nothing at all is done until a gamepad is there.
 */
const KEYS: Record<number, string> = { 0: 'Enter', 1: 'Escape', 4: 'Minus', 5: 'Equal', 8: 'KeyM', 9: 'KeyJ', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' };
/** An arrow that is held goes on after so long, and then so often, milliseconds. */
const HELD = 380;
const AGAIN = 90;

let watching = false;
/** Whether one is there, for whoever says how to drive. */
export const hasPad = (): boolean => !!navigator.getGamepads?.().some((p) => p && p.connected && p.mapping === 'standard');

export function watchPad(): void {
  if (watching || typeof window === 'undefined' || !navigator.getGamepads) return;
  watching = true;
  const since = new Map<number, number>();
  const say = (type: 'keydown' | 'keyup', code: string, repeat = false) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(type, { code, key: code, repeat, bubbles: true, cancelable: true }));
  const look = () => {
    const pad = navigator.getGamepads().find((p) => p && p.connected && p.mapping === 'standard');
    const now = performance.now();
    for (const [k, code] of Object.entries(KEYS)) {
      const n = Number(k);
      const down = !!pad?.buttons[n]?.pressed;
      const at = since.get(n);
      if (down && at === undefined) since.set(n, now + HELD), say('keydown', code);
      else if (down && n >= 12 && now > at!) since.set(n, now + AGAIN), say('keydown', code, true);
      else if (!down && at !== undefined) since.delete(n), say('keyup', code);
    }
    if (pad) requestAnimationFrame(look);
    // (It was taken out: from the next one on.)
    else (watching = false), watchPad();
  };
  if (hasPad()) requestAnimationFrame(look);
  else {
    watching = false;
    addEventListener('gamepadconnected', () => watchPad(), { once: true });
  }
}
