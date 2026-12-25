import { CAST, CELL, POSES, loadSheet } from '../town/peopleSheet';

/**
 * The people's sheets: `?people`.
 *
 * Every kind of person the town has, in each of its poses from the front and from behind, as the town will show
 * them: the owner's drawing where there is one in public/art/people, and a stand-in drawn in code where there is
 * not. It is here to check a new sheet against: that it was cut into its twelve figures rightly, that the figures
 * stand on one line and are of a size with the others. `&standins` shows the stand-ins whatever is in the folder;
 * `&who=porter` shows one kind large.
 */
export async function startPeopleLab(asks: URLSearchParams): Promise<void> {
  document.title = 'Isekai Delivery: the people';
  document.body.style.cssText = 'margin:0;background:#b9a57c;overflow:auto';
  const sheet = await loadSheet(import.meta.env.BASE_URL, CAST, asks.get('quality') === 'low', asks.has('standins'));
  const only = CAST.findIndex((member) => member.name === asks.get('who'));
  const shown = only < 0 ? CAST.map((_, i) => i) : [only];
  const view = document.createElement('canvas');
  view.width = innerWidth;
  view.height = innerHeight;
  view.style.cssText = 'display:block';
  document.body.appendChild(view);
  const g = view.getContext('2d')!;
  // The road's own earth behind them, and a band of the walkway's stone, which is what they will be seen against.
  g.fillStyle = '#c9a868';
  g.fillRect(0, 0, view.width, view.height);
  const perRow = only < 0 ? 2 : 1;
  const rows = Math.ceil(shown.length / perRow);
  const wide = view.width / perRow;
  const tall = view.height / rows;
  const each = Math.min(wide / POSES.length, (tall - 16) / 2 / (CELL.tall / CELL.wide));
  shown.forEach((m, i) => {
    const left = (i % perRow) * wide + (wide - each * POSES.length) / 2;
    const top = Math.floor(i / perRow) * tall + 16;
    const high = each * (CELL.tall / CELL.wide);
    for (let row = 0; row < 2; row++) {
      g.fillStyle = '#aaa393';
      g.fillRect(left, top + row * high + high * (1 - CELL.ground / CELL.tall) - 2, each * POSES.length, high * (CELL.ground / CELL.tall) + 2);
    }
    for (let c = 0; c < POSES.length * 2; c++) {
      const [u, v, du, dv] = sheet.cells[m].subarray(c * 4, c * 4 + 4);
      const sx = u * sheet.canvas.width;
      const sy = (1 - v - dv) * sheet.canvas.height;
      g.drawImage(sheet.canvas, sx, sy, du * sheet.canvas.width, dv * sheet.canvas.height, left + (c % POSES.length) * each, top + Math.floor(c / POSES.length) * high, each, high);
    }
    g.fillStyle = '#2a2321';
    g.font = '600 12px ui-sans-serif,system-ui,sans-serif';
    g.fillText(`${CAST[m].name}${sheet.drawn[m] ? '' : ' (stand-in)'}: ${POSES.join(', ')}; from the front above, from behind below`, left, top - 4);
  });
  // (For `npm run play`: there is nothing to step, and the picture is this canvas.)
  (window as unknown as Record<string, unknown>).__LAB__ = { ready: true, manual: false, step: () => undefined, renderer: { domElement: view }, state: () => ({ drawn: sheet.drawn, size: [sheet.canvas.width, sheet.canvas.height] }) };
}
