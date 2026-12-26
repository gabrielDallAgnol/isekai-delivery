/**
 * THE GARAGE WITHOUT A MOUSE. The arrow keys go from one thing that can be pressed to the next, by where they are on the
 * page; Enter presses the one that is marked, or, if none is, the one plate that says what comes next (Drive, Pay, Take
 * this job); Esc is one step back out, and marks again what one went in by. J is the job board. A gamepad does the same
 * with its cross, A and B (pad.ts).
 *
 * Nothing here knows what there is in the garage: it goes by the buttons that are on the page.
 */
export interface GarageKeys {
  /** Everything of the garage's page. */
  page: HTMLElement;
  /** Where they are pressed: at home, on a sheet that lies over the road, on the way out (only the way back in has a key there), or where they are not the garage's: on the road, or in a game. */
  now(): 'home' | 'sheet' | 'leaving' | 'none';
  act(what: string, with_?: string): void;
}

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Something that lies to the side of where one wants to go counts as this much further off. */
const ASIDE = 2.4;

const nameOf = (b: HTMLElement): string => (b.id === 'g-hold' ? 'hold' : b.dataset.act ? `${b.dataset.act}/${b.dataset.with ?? ''}` : (b.dataset.dial ?? b.dataset.stance ?? ''));

export function garageKeys({ page, now, act }: GarageKeys): void {
  const shown = (el: HTMLElement | null): el is HTMLElement => !!el && el.getClientRects().length > 0;
  /** What lies on top: a window on the computer, the computer, a sheet, or the whole page. */
  const top = (): HTMLElement => ['#g-pc .win', '#g-pc', '#g-sheet'].map((what) => page.querySelector<HTMLElement>(what)).find(shown) ?? page;
  const things = (): HTMLElement[] => [...top().querySelectorAll<HTMLElement>('button, input[type=range]')].filter((b) => shown(b) && !(b as HTMLButtonElement).disabled);
  /** The plate that says what comes next. */
  const next = (): HTMLElement | null => [...top().querySelectorAll<HTMLElement>('.main, .go:not(.two)')].find((b) => shown(b) && !(b as HTMLButtonElement).disabled) ?? null;
  const marked = (): HTMLElement | null => {
    const on = document.activeElement as HTMLElement | null;
    return on && on !== document.body && top().contains(on) && shown(on) ? on : null;
  };
  /** Where one is first, before any arrow has been pressed. */
  const first = (): HTMLElement | null => {
    const all = things();
    return all.find((b) => b.id === 'g-hold') ?? all.find((b) => b.matches('.job.on, .row .on, .row .pick, .dabs .on')) ?? all.find((b) => b.matches('.far-to, .app, .find button, #g-pins button:not(.more)')) ?? next() ?? all[0] ?? null;
  };
  /** The name of what is marked, since the page writes its buttons anew, and of what was gone in by. */
  let last = '';
  const trail: string[] = [];
  const mark = (b: HTMLElement | null) => {
    if (!b) return;
    b.focus();
    last = nameOf(b);
  };
  /** After the page has been written again: the same button, or the one that was gone in by, or where one begins here. */
  const markAgain = (...names: string[]) =>
    requestAnimationFrame(() => {
      if (['leaving', 'none'].includes(now()) || marked()) return;
      const all = things();
      mark(names.map((name) => name && all.find((b) => nameOf(b) === name)).find(Boolean) || first());
    });
  const go = ([dx, dy]: [number, number]) => {
    const from = marked();
    if (!from) return mark(first());
    // (A slider is moved by the keys that go along it.)
    if (from instanceof HTMLInputElement && dx) {
      if (dx > 0) from.stepUp();
      else from.stepDown();
      for (const what of ['input', 'change']) from.dispatchEvent(new Event(what, { bubbles: true }));
      return;
    }
    const a = from.getBoundingClientRect();
    let best: HTMLElement | null = null;
    let least = Infinity;
    for (const b of things()) {
      if (b === from) continue;
      const r = b.getBoundingClientRect();
      const [mx, my] = [(r.left + r.right - a.left - a.right) / 2, (r.top + r.bottom - a.top - a.bottom) / 2];
      const along = mx * dx + my * dy;
      if (along < 6) continue;
      // (Two that stand beside each other by any part of them are not aside of each other.)
      const aside = dx ? Math.max(0, r.top - a.bottom + 4, a.top - r.bottom + 4) : Math.max(0, r.left - a.right + 4, a.left - r.right + 4);
      const far = along + ASIDE * aside + 0.05 * Math.abs(dx ? my : mx);
      if (far < least) (least = far), (best = b);
    }
    if (!best) return;
    mark(best);
    // (A job is read as soon as one stands on it.)
    if (best.dataset.act === 'peek') best.click(), markAgain(last);
  };
  addEventListener('keydown', (e) => {
    const may = now();
    if (may === 'none' || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLTextAreaElement) return;
    const back = e.code === 'Escape';
    if (may === 'leaving') return void (back && !e.repeat && (e.preventDefault(), act('stay')));
    const arrow = ARROWS[e.code];
    if (arrow) {
      e.preventDefault();
      return go(arrow);
    }
    if (e.repeat) return;
    if (back) {
      e.preventDefault();
      // (Nuts are not left half tight.)
      if (page.querySelector('#g-hold')) return;
      // (From the three words and Drive there is nowhere further out.)
      if (may === 'home' && top() === page && page.querySelector('#g-bar.far')) return;
      const note = shown(page.querySelector<HTMLElement>('#g-sheet.note'));
      act(note ? 'close' : 'back');
      markAgain(trail.pop() ?? '');
    } else if (e.code === 'KeyJ') {
      if (may !== 'home' || page.querySelector('#g-hold')) return;
      e.preventDefault();
      trail.length = 0;
      act('open', 'jobs');
      markAgain();
    } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      const on = marked();
      // (The spanner is held down, and hears of the key itself. If it is not marked yet, it is now.)
      if (on?.id === 'g-hold') return;
      const hold = page.querySelector<HTMLElement>('#g-hold');
      e.preventDefault();
      if (hold && !on) return mark(hold);
      // (On a job in the list it is this one that is wanted.)
      const press = on && !on.matches('.job') && !(on instanceof HTMLInputElement) ? on : next();
      if (!press) return;
      const name = nameOf(press);
      const was = top();
      const page_ = page.querySelector<HTMLElement>('#g-bar')?.dataset.page;
      /** The settings' pages lie one behind another in the same sheet, and are written a moment later: by their titles they are known. */
      const title = () => page.querySelector('#g-sheet .set, #g-sheet .to-rows') && page.querySelector('#g-sheet h2')!.textContent;
      const title_ = title();
      press.click();
      // (Deeper in, what was pressed is what one comes back to.)
      if (top() !== was || page.querySelector<HTMLElement>('#g-bar')?.dataset.page !== page_) trail.push(name);
      else if (title_ && !press.matches('.shut')) requestAnimationFrame(() => title() !== title_ && trail.push(name));
      // (After a plate the next one: a job is taken, and then one drives.)
      const plate = press.matches('.main, .go');
      requestAnimationFrame(() => plate && ['home', 'sheet'].includes(now()) && !marked() && mark(next()));
      markAgain(name);
    }
  });
}
