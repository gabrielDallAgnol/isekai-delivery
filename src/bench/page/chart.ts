import { note } from './look';

/** A chart of lines over one measure, drawn as wide as it is given, with a line that follows the pointer. */
export interface Lines {
  /** What is along the bottom and up the side. */
  across: (v: number) => string;
  up: (v: number) => string;
  /** A round step for the marks up the side. */
  each: number;
  /** Down from here at least, up to here at least. */
  least: [number, number];
  lines: Array<{ colour: string; name: string; points: Array<[number, number]> }>;
  tall: number;
  /** The words for a place along the bottom; and where the pointer is, told to whoever wants to follow. */
  says: (at: number) => string;
  moved?: (at: number) => void;
}
export function valueAt(points: Array<[number, number]>, x: number): number {
  let [low, high] = [0, points.length - 1];
  if (high < 0 || x < points[0][0] || x > points[high][0]) return NaN;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (points[mid][0] <= x) low = mid;
    else high = mid;
  }
  const [a, b] = [points[low], points[high]];
  return b[0] === a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}
/** Draws it, and gives back how to put the follower somewhere (or nowhere). */
export function drawLines(svg: SVGSVGElement, it: Lines): (at: number | null) => void {
  const wide = Math.max(260, svg.clientWidth);
  const [left, right, top, foot] = [44, 14, 10, 26];
  const tall = it.tall;
  const all = it.lines.flatMap((l) => l.points);
  const most = Math.max(1e-6, ...all.map((p) => p[0]));
  let [low, high] = it.least;
  for (const [, v] of all) (low = Math.min(low, v)), (high = Math.max(high, v));
  low = Math.floor(low / it.each) * it.each;
  high = Math.ceil(high / it.each) * it.each;
  while ((high - low) / it.each > 6) it = { ...it, each: it.each * 2 };
  const x = (v: number) => left + (v / most) * (wide - left - right);
  const y = (v: number) => top + ((high - v) / (high - low)) * (tall - top - foot);
  const marks: string[] = [];
  for (let v = Math.ceil(low / it.each) * it.each; v <= high + 1e-6; v += it.each) marks.push(`<line x1="${left}" x2="${wide - right}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="${Math.abs(v) < 1e-6 ? 2 : 1}"/><text x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${it.up(v)}</text>`);
  const step = [50, 100, 200, 250, 500].find((s) => most / s <= Math.max(3, wide / 110)) ?? 500;
  for (let v = 0; v <= most; v += step) marks.push(`<text x="${x(v)}" y="${tall - 6}" text-anchor="${v ? 'middle' : 'start'}">${it.across(v)}</text>`);
  const paths = it.lines.map((l) => `<path fill="none" stroke="${l.colour}" stroke-width="2" stroke-linejoin="round" d="${l.points.map(([a, b], i) => `${i ? 'L' : 'M'}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join('')}"/>`);
  svg.setAttribute('viewBox', `0 0 ${wide} ${tall}`);
  svg.style.height = `${tall}px`;
  svg.innerHTML = `${marks.join('')}${paths.join('')}<g visibility="hidden"><line y1="${top}" y2="${tall - foot}" stroke="var(--ink)" stroke-width="1"/>${it.lines.map((l) => `<circle r="5" fill="${l.colour}" stroke="var(--land)" stroke-width="2"/>`).join('')}</g><rect x="${left}" y="0" width="${wide - left - right}" height="${tall}" fill="transparent"/>`;
  const follower = svg.querySelector('g')!;
  const dots = [...follower.querySelectorAll('circle')];
  const put = (at: number | null) => {
    follower.setAttribute('visibility', at === null ? 'hidden' : 'visible');
    if (at === null) return;
    follower.querySelector('line')!.setAttribute('transform', `translate(${x(at)} 0)`);
    dots.forEach((dot, i) => {
      const v = valueAt(it.lines[i].points, at);
      dot.setAttribute('visibility', Number.isFinite(v) ? 'inherit' : 'hidden');
      if (Number.isFinite(v)) dot.setAttribute('cx', `${x(at)}`), dot.setAttribute('cy', `${y(v)}`);
    });
  };
  const area = svg.querySelector('rect')!;
  area.style.touchAction = 'pan-y';
  const follow = (e: PointerEvent) => {
    const box = svg.getBoundingClientRect();
    const at = Math.min(most, Math.max(0, (((e.clientX - box.left) * (wide / box.width) - left) / (wide - left - right)) * most));
    put(at);
    note(it.says(at), e.clientX, e.clientY);
    it.moved?.(at);
  };
  area.addEventListener('pointermove', follow);
  area.addEventListener('pointerdown', follow);
  area.addEventListener('pointerleave', () => (note(null), put(null)));
  return put;
}
