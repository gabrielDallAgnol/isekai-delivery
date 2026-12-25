import { Trouble } from './trouble';

/**
 * The trouble made (trouble.ts), as a page shows it: a row of marks that fill, with no number and no word. It is not
 * there at all while the town is calm. Whatever page drives in the world puts this where it has room for it and
 * calls `show` once a frame; the page is touched only when what is shown changes.
 */
export function makeTroubleMarks(trouble: Trouble): { el: HTMLElement; show(): void } {
  const marks = document.createElement('div');
  marks.id = 'trouble';
  marks.style.cssText = 'display:flex;gap:5px;pointer-events:none;opacity:0;transition:opacity .6s';
  const fills = Array.from({ length: Trouble.MARKS }, () => {
    const mark = document.createElement('div');
    mark.style.cssText = 'position:relative;width:13px;height:20px;border-radius:6px;background:rgba(20,22,30,.6);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.8);overflow:hidden';
    const fill = mark.appendChild(document.createElement('div'));
    fill.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:0;background:#e2562f';
    marks.appendChild(mark);
    return fill;
  });
  /** How much is shown, in eighths of a mark. */
  let shown = 0;
  return {
    el: marks,
    show(): void {
      const now = Math.round(trouble.marks * 8);
      if (now === shown) return;
      shown = now;
      marks.style.opacity = now ? '1' : '0';
      fills.forEach((fill, i) => (fill.style.height = `${Math.min(1, Math.max(0, now / 8 - i)) * 100}%`));
    },
  };
}
