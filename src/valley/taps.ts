/**
 * Every tap on the valley's buttons counts, whichever finger it comes from, and none counts twice.
 *
 * A phone sends a click only for a lone finger's tap, and whoever drives has a thumb on GAS: the other thumb's tap goes
 * down and comes up and nothing more. So a touch that comes up on the button it went down on presses it there and then,
 * and the click that a lone tap sends after it is let go by. (The garage's page does the same: garage/ui.ts.)
 *
 * And a hurried thumb taps twice. If the first tap has opened or shut a paper, the second one falls on whatever lies
 * there now, which nobody meant: the button that opened the map would set a mark on it, and Close would open it again.
 * So a tap on the heels of another, in the same place but on another thing, is no tap.
 */
/** By the clock of the taps themselves: on a page that is busy opening the paper both are only heard afterwards. */
const HEELS = 400;
/** Pixels between two taps of one hurried thumb. */
const SAME_PLACE = 30;
/** A lone tap's own click comes within so many ms after it. */
const ITS_CLICK = 500;

const papers: HTMLElement[] = [];
/** Take care of all buttons in this box, those that come later as well. */
export function everyTap(box: HTMLElement): void {
  if (!papers.length) listen();
  papers.push(box);
}

function listen(): void {
  /** The fingers that are down on a button. */
  const down = new Map<number, HTMLButtonElement>();
  let last = { on: null as Element | null, x: 0, y: 0, at: -HEELS };
  let pressed = -ITS_CLICK;
  /** The finger that went down last is not heard, nor is its click. */
  let deaf = false;
  const ours = (e: Event): Element | null => (e.target instanceof Element && papers.some((box) => box.contains(e.target as Element)) ? e.target : null);
  // (All of it before anybody else hears of it, or what is not to be heard would have been already.)
  addEventListener('pointerdown', (e) => {
    const on = ours(e);
    deaf = !!on && e.timeStamp - last.at < HEELS && Math.hypot(e.clientX - last.x, e.clientY - last.y) < SAME_PLACE && !last.on?.contains(on);
    if (deaf) return e.stopPropagation();
    const button = e.pointerType === 'touch' && on?.closest('button');
    if (button) down.set(e.pointerId, button);
  }, true);
  addEventListener('pointerup', (e) => {
    const button = down.get(e.pointerId);
    down.delete(e.pointerId);
    // (A touch stays with what it went down on wherever it slides to: what is under it now has to be asked.)
    if (!button || button.disabled || !button.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
    last = { on: button, x: e.clientX, y: e.clientY, at: e.timeStamp };
    try {
      button.click();
    } finally {
      pressed = performance.now();
    }
  }, true);
  // (A thumb that scrolls a paper ends so, and was not a tap.)
  addEventListener('pointercancel', (e) => down.delete(e.pointerId), true);
  addEventListener('click', (e) => {
    // (One that we have made, or that a key has.)
    if (!e.isTrusted || !e.detail) return;
    if (deaf || performance.now() - pressed < ITS_CLICK) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    const on = ours(e);
    if (on) last = { on: on.closest('button') ?? on, x: e.clientX, y: e.clientY, at: e.timeStamp };
  }, true);
}
