import dela from './fonts/dela-gothic-one-400.woff2?inline';
import yusei from './fonts/yusei-magic-400.woff2?inline';
import zen from './fonts/zen-maru-gothic-500.woff2?inline';
import zenBlack from './fonts/zen-maru-gothic-900.woff2?inline';

/**
 * What the page's papers, signs and labels are made of: wood, enamel, tape, card and steel, drawn here in the room's
 * own way (a wash of colour, wear, and a brown-black ink line that is never quite straight), so that what lies over the
 * painting looks as if it hung in it. Each is one small picture whose corners keep their size while its middle
 * stretches (CSS border-image), so one plate serves for every width of button.
 *
 * Six of them can be painted instead (docs/garage.md, "The signs and papers"): a sheet of those goes before these.
 */
export type FrameName = 'board' | 'red' | 'cream' | 'steel' | 'card' | 'box';
/** In the order they stand on the sheet. */
export const FRAMES: FrameName[] = ['board', 'red', 'cream', 'steel', 'card', 'box'];
type Piece = FrameName | 'tape' | 'tape_red' | 'label' | 'label_on' | 'amber' | 'ring' | 'brush' | 'brush_red' | 'tag' | 'bezel' | 'paper';

const INK = '#231a16';
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a: number, b: number) => a + (b - a) * random();

type G = CanvasRenderingContext2D;
/** Twice as many dots as the page has points. */
const FINE = 2;
function sheet(w: number, h: number, draw: (g: G) => void): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: w * FINE, height: h * FINE });
  // (It is drawn once and read straight back: that is quicker away from the graphics card.)
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.scale(FINE, FINE);
  g.lineJoin = g.lineCap = 'round';
  draw(g);
  return canvas;
}
/** A box with corners cut round, drawn by a hand: every few points it strays a little. */
function box(g: G, x: number, y: number, w: number, h: number, r: number, stray = 0.7): void {
  const points: Array<[number, number]> = [];
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= 4; i++) points.push([cx + Math.cos(from + (i / 4) * (Math.PI / 2)) * r, cy + Math.sin(from + (i / 4) * (Math.PI / 2)) * r]);
  };
  const edge = (ax: number, ay: number, bx: number, by: number) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 22));
    for (let i = 1; i < n; i++) points.push([ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]);
  };
  corner(x + r, y + r, Math.PI);
  edge(x + r, y, x + w - r, y);
  corner(x + w - r, y + r, -Math.PI / 2);
  edge(x + w, y + r, x + w, y + h - r);
  corner(x + w - r, y + h - r, 0);
  edge(x + w - r, y + h, x + r, y + h);
  corner(x + r, y + h - r, Math.PI / 2);
  edge(x, y + h - r, x, y + r);
  const at = points.map(([px, py]) => [px + between(-stray, stray), py + between(-stray, stray)]);
  g.beginPath();
  at.forEach(([px, py], i) => {
    const [nx, ny] = at[(i + 1) % at.length];
    const [mx, my] = [(px + nx) / 2, (py + ny) / 2];
    if (i) g.quadraticCurveTo(px, py, mx, my);
    else g.moveTo(mx, my);
  });
  const [px, py] = at[0];
  const [nx, ny] = at[1];
  g.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
  g.closePath();
}
/** Pools of lighter and darker colour, as a wash dries. With `round`, what leaves one edge comes in at the other. */
function wash(g: G, w: number, h: number, dark: string, light: string, much: number, n = 26, round = false): void {
  for (let i = 0; i < n; i++) {
    const [x, y, r] = [between(0, w), between(0, h), between(w * 0.06, w * 0.22)];
    const [squash, turn] = [between(0.4, 0.9), between(0, 3)];
    for (const [dx, dy] of round ? [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h], [w, h], [-w, -h], [w, -h], [-w, h]] : [[0, 0]]) {
      g.save();
      g.translate(x + dx, y + dy);
      g.rotate(turn);
      g.scale(1, squash);
      const blot = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
      blot.addColorStop(0, i % 2 ? dark : light);
      // (To the same colour with nothing of it left: a wash has no rim but where it dried against another.)
      blot.addColorStop(1, `${i % 2 ? dark : light}00`);
      g.globalAlpha = much * between(0.4, 1);
      g.fillStyle = blot;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.restore();
    }
  }
}
/** The outline: gone over twice, so that it is thick here and thin there. */
function ink(g: G, again: () => void, wide = 1.9): void {
  g.strokeStyle = INK;
  for (const [width, alpha] of [[wide, 0.95], [wide * 0.55, 0.8]]) {
    again();
    g.lineWidth = width;
    g.globalAlpha = alpha;
    g.stroke();
  }
  g.globalAlpha = 1;
}
function bolt(g: G, x: number, y: number, r: number, colour = '#a7a59a'): void {
  g.fillStyle = 'rgba(35,26,22,.35)';
  g.beginPath();
  g.arc(x + 0.4, y + 1.2, r + 0.8, 0, 7);
  g.fill();
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1;
  g.stroke();
  const a = between(0, 3);
  g.beginPath();
  g.moveTo(x - Math.cos(a) * r * 0.6, y - Math.sin(a) * r * 0.6);
  g.lineTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
  g.stroke();
}
/** Where the enamel has come off: a rusty spot with a dark heart. */
function chip(g: G, x: number, y: number, r: number): void {
  for (const [size, colour] of [[1, '#8a4a2a'], [0.62, '#4b2d22']] as const) {
    g.fillStyle = colour;
    g.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const far = r * size * between(0.6, 1.15);
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * far * 1.3, y + Math.sin(a) * far);
    }
    g.fill();
  }
}
/** A plate of painted metal with a bolt at each corner. */
const plate = (colour: string, dark: string, light: string, line: string | null, chips = 7) =>
  sheet(200, 84, (g) => {
    const [w, h] = [200, 84];
    const again = () => box(g, 2, 2, w - 4, h - 6, 6, 0.6);
    // (Its thickness, under it.)
    g.save();
    g.translate(0, 3);
    again();
    g.fillStyle = dark;
    g.fill();
    ink(g, () => undefined, 1.8);
    g.restore();
    again();
    g.save();
    g.clip();
    g.fillStyle = colour;
    g.fillRect(0, 0, w, h);
    wash(g, w, h, dark, light, 0.2, 22);
    const shade = g.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(255,244,220,.34)');
    shade.addColorStop(0.16, 'rgba(255,244,220,.06)');
    shade.addColorStop(0.7, 'rgba(35,26,22,0)');
    shade.addColorStop(1, 'rgba(35,26,22,.26)');
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    if (line) {
      box(g, 7, 7, w - 14, h - 16, 3, 0.4);
      g.strokeStyle = line;
      g.globalAlpha = 0.75;
      g.lineWidth = 1.6;
      g.stroke();
      g.globalAlpha = 1;
    }
    // (Only at the corners and close to the edges: the middle is stretched, and words stand on it.)
    for (let i = 0; i < chips; i++) chip(g, i % 2 ? between(2, 20) : between(w - 20, w - 2), [between(2, 7), between(h - 11, h - 4)][i % 3 ? 1 : 0], between(1.2, 3));
    g.restore();
    ink(g, again, 2.1);
    for (const [x, y] of [[13, 13], [w - 13, 13], [13, h - 17], [w - 13, h - 17]]) bolt(g, x, y, 3);
  });
const tape = (colour: string, dark: string, light: string, see = 1) =>
  sheet(150, 50, (g) => {
    const [w, h] = [150, 50];
    // Torn at its two ends.
    const line: Array<[number, number]> = [];
    for (let x = 6; x <= w - 6; x += 23) line.push([x, 3 + between(-0.4, 0.4)]);
    for (let y = 3; y <= h - 5; y += 4) line.push([w - between(1, 6), y]);
    for (let x = w - 6; x >= 6; x -= 23) line.push([x, h - 4 + between(-0.4, 0.4)]);
    for (let y = h - 5; y >= 3; y -= 4) line.push([between(1, 6), y]);
    const again = () => {
      g.beginPath();
      line.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      g.closePath();
    };
    g.save();
    g.translate(0.8, 2);
    again();
    g.fillStyle = 'rgba(35,26,22,.34)';
    g.fill();
    g.restore();
    again();
    g.save();
    g.clip();
    g.globalAlpha = see;
    g.fillStyle = colour;
    g.fillRect(0, 0, w, h);
    wash(g, w, h, dark, light, 0.24, 18);
    // The creases of the paper.
    g.strokeStyle = dark;
    g.lineWidth = 0.7;
    for (let x = 3; x < w; x += between(3, 8)) {
      g.globalAlpha = between(0.05, 0.24);
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + between(-2, 2), h);
      g.stroke();
    }
    g.restore();
    again();
    g.strokeStyle = INK;
    g.globalAlpha = 0.72;
    g.lineWidth = 1.2;
    g.stroke();
  });
/** A brush gone once across and once back. */
const brushed = (colour: string) =>
  sheet(220, 60, (g) => {
    g.strokeStyle = g.fillStyle = colour;
    for (let i = 0; i < 90; i++) {
      const y = between(5, 55);
      const out = Math.abs(y - 30) / 25;
      g.globalAlpha = 0.9;
      g.lineWidth = between(2, 5);
      g.beginPath();
      g.moveTo(between(3, 16) + out * 8, y);
      g.quadraticCurveTo(110, y + between(-1.5, 1.5), 217 - between(0, 22) - out * 6, y);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillRect(24, 8, 168, 44);
  });

/** Each piece: how it is drawn, what share of it its corners are (from the top and from the side), and how large those are on the page. */
const PIECES: Record<Piece, { draw: () => HTMLCanvasElement; cut: [number, number]; at: [number, number] }> = {
  board: {
    draw: () =>
      sheet(260, 92, (g) => {
        const [w, h] = [260, 92];
        const again = () => box(g, 1.5, 1.5, w - 3, h - 4, 3, 0.7);
        again();
        g.save();
        g.clip();
        g.fillStyle = '#a06f42';
        g.fillRect(0, 0, w, h);
        wash(g, w, h, '#74492a', '#c08d58', 0.3, 24);
        for (let i = 0; i < 34; i++) {
          const y = between(2, h - 3);
          g.strokeStyle = i % 4 ? '#5d3a22' : '#d2a06a';
          g.globalAlpha = between(0.14, 0.42);
          g.lineWidth = between(0.5, 1.3);
          g.beginPath();
          g.moveTo(-4, y);
          g.bezierCurveTo(w * 0.3, y + between(-3, 3), w * 0.6, y + between(-3, 3), w + 4, y + between(-2, 2));
          g.stroke();
        }
        g.globalAlpha = 1;
        const shade = g.createLinearGradient(0, 0, 0, h);
        shade.addColorStop(0, 'rgba(255,236,200,.5)');
        shade.addColorStop(0.1, 'rgba(255,236,200,.05)');
        shade.addColorStop(0.75, 'rgba(35,26,22,0)');
        shade.addColorStop(1, 'rgba(35,26,22,.42)');
        g.fillStyle = shade;
        g.fillRect(0, 0, w, h);
        g.restore();
        ink(g, again, 2.2);
        for (const [x, y] of [[11, 13], [w - 11, 13], [11, h - 15], [w - 11, h - 15]]) bolt(g, x, y, 2.4, '#6f6a62');
      }),
    cut: [0.26, 0.085],
    at: [24, 22],
  },
  red: { draw: () => plate('#c43d2b', '#7e2417', '#e2644a', '#f4e3c0'), cut: [0.3, 0.13], at: [25, 26] },
  cream: { draw: () => plate('#ecdfc0', '#b59c6d', '#fbf3dc', '#2f5a5f'), cut: [0.3, 0.13], at: [25, 26] },
  steel: { draw: () => plate('#8b908c', '#5a615f', '#b4b8b2', null, 12), cut: [0.3, 0.13], at: [25, 26] },
  amber: { draw: () => plate('#e3a133', '#97651a', '#f7c968', '#3a2a12'), cut: [0.3, 0.13], at: [25, 26] },
  card: {
    draw: () =>
      sheet(150, 120, (g) => {
        const [w, h] = [150, 120];
        g.save();
        g.translate(1, 2.5);
        box(g, 3, 2, w - 7, h - 7, 2, 0.6);
        g.fillStyle = 'rgba(35,26,22,.32)';
        g.fill();
        g.restore();
        const again = () => box(g, 3, 2, w - 7, h - 7, 2, 0.6);
        again();
        g.save();
        g.clip();
        g.fillStyle = '#f7efda';
        g.fillRect(0, 0, w, h);
        wash(g, w, h, '#d9c79c', '#fffaf0', 0.24, 24);
        g.restore();
        ink(g, again, 1.5);
      }),
    cut: [0.12, 0.1],
    at: [14, 15],
  },
  box: {
    draw: () =>
      sheet(260, 260, (g) => {
        const s = 260;
        const again = () => box(g, 2, 2, s - 4, s - 4, 9, 0.7);
        again();
        g.save();
        g.clip();
        g.fillStyle = '#33403f';
        g.fillRect(0, 0, s, s);
        wash(g, s, s, '#1f2828', '#4d5c59', 0.24, 50);
        box(g, 21, 21, s - 42, s - 42, 4, 0.5);
        g.fillStyle = 'rgba(16,20,21,.5)';
        g.fill();
        g.strokeStyle = 'rgba(8,10,10,.8)';
        g.lineWidth = 2;
        g.stroke();
        for (let i = 0; i < 9; i++) chip(g, i % 2 ? between(2, 16) : between(s - 16, s - 2), i % 3 ? between(2, 16) : between(s - 16, s - 2), between(1.5, 4));
        g.restore();
        ink(g, again, 2.4);
        for (const [x, y] of [[11.5, 11.5], [s - 11.5, 11.5], [11.5, s - 11.5], [s - 11.5, s - 11.5]]) bolt(g, x, y, 4.2);
      }),
    cut: [0.09, 0.09],
    at: [23, 23],
  },
  bezel: {
    draw: () =>
      sheet(260, 260, (g) => {
        const s = 260;
        const again = () => box(g, 2, 2, s - 4, s - 4, 12, 0.7);
        again();
        g.save();
        g.clip();
        g.fillStyle = '#d8ccae';
        g.fillRect(0, 0, s, s);
        wash(g, s, s, '#a8987a', '#efe6cd', 0.26, 40);
        g.restore();
        const glass = () => box(g, 20, 20, s - 40, s - 40, 10, 0.6);
        glass();
        g.fillStyle = '#0d1f19';
        g.fill();
        ink(g, glass, 2.2);
        ink(g, again, 2.4);
      }),
    cut: [0.12, 0.12],
    at: [31, 31],
  },
  tape: { draw: () => tape('#ead9a8', '#b2955a', '#fbf2d2'), cut: [0.2, 0.08], at: [10, 12] },
  tape_red: { draw: () => tape('#c8412f', '#8d2a1c', '#e36a50'), cut: [0.2, 0.08], at: [10, 12] },
  label: { draw: () => tape('#1c2223', '#0b0e0e', '#343c3d'), cut: [0.2, 0.08], at: [10, 12] },
  label_on: { draw: () => tape('#e8a636', '#a26c1b', '#f9cf74'), cut: [0.2, 0.08], at: [10, 12] },
  ring: {
    draw: () =>
      sheet(150, 120, (g) => {
        g.strokeStyle = '#c8412f';
        for (const [inset, wide, alpha] of [[4, 3.6, 0.95], [5.5, 2, 0.7]]) {
          box(g, inset, inset, 150 - inset * 2, 120 - inset * 2, 12, 1.5);
          g.globalAlpha = alpha;
          g.lineWidth = wide;
          g.stroke();
        }
      }),
    cut: [0.17, 0.14],
    at: [20, 21],
  },
  brush: { draw: () => brushed('#231a16'), cut: [0.2, 0.13], at: [12, 28] },
  brush_red: { draw: () => brushed('#c03726'), cut: [0.2, 0.13], at: [12, 28] },
  tag: {
    draw: () =>
      sheet(150, 56, (g) => {
        const again = () => {
          g.beginPath();
          for (const [i, [x, y]] of ([[16, 3], [147, 2.5], [146.4, 51], [16.5, 51.5], [3, 38], [3.5, 16]] as const).entries()) g[i ? 'lineTo' : 'moveTo'](x, y);
          g.closePath();
        };
        g.save();
        g.translate(1, 2.6);
        again();
        g.fillStyle = 'rgba(35,26,22,.36)';
        g.fill();
        g.restore();
        again();
        g.save();
        g.clip();
        g.fillStyle = '#e6cf9c';
        g.fillRect(0, 0, 150, 56);
        wash(g, 150, 56, '#b8935a', '#f8ebc8', 0.28, 20);
        g.restore();
        ink(g, again, 1.7);
        g.fillStyle = '#c8412f';
        g.beginPath();
        g.arc(16, 27, 6, 0, 7);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 1.2;
        g.stroke();
        g.fillStyle = '#2b201c';
        g.beginPath();
        g.arc(16, 27, 2.6, 0, 7);
        g.fill();
      }),
    cut: [0.3, 0.21],
    at: [14, 27],
  },
  // (This one is a ground, laid edge to edge, and not a frame.)
  paper: {
    draw: () =>
      sheet(300, 300, (g) => {
        g.fillStyle = '#e8d9b4';
        g.fillRect(0, 0, 300, 300);
        wash(g, 300, 300, '#cbb27c', '#f8efd6', 0.5, 70, true);
        for (let i = 0; i < 260; i++) {
          g.globalAlpha = between(0.08, 0.3);
          g.strokeStyle = i % 3 ? '#8b6b3f' : '#fff8e2';
          g.lineWidth = 0.6;
          const [x, y] = [between(4, 296), between(4, 296)];
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + between(-4, 4), y + between(-3, 3));
          g.stroke();
        }
      }),
    cut: [0, 0],
    at: [0, 0],
  },
};

/** A painted card, with the ink line and the shadow that lift it off a paper of nearly its own colour. */
function lifted(card: HTMLCanvasElement): HTMLCanvasElement {
  const line = Math.max(1.5, card.width / 130);
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(card.width + line * 4), height: Math.round(card.height + line * 6) });
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const [x, y] = [line * 1.5, line * 1.5];
  const cast = (dx: number, dy: number, colour: string) => {
    g.shadowColor = colour;
    g.shadowOffsetX = dx;
    g.shadowOffsetY = dy;
    g.drawImage(card, x, y);
  };
  cast(line, line * 3.2, 'rgba(35,26,22,.45)');
  for (let a = 0; a < 8; a++) cast(Math.cos((a * Math.PI) / 4) * line, Math.sin((a * Math.PI) / 4) * line, INK);
  g.shadowColor = 'transparent';
  g.drawImage(card, x, y);
  return canvas;
}

/** Put them where the page's style can use them: `class="sk-red"`, or `var(--sk-paper)`. */
export function layOutSkin(painted: Map<string, HTMLCanvasElement>): void {
  const css = [
    ['"Dela Gothic One"', 400, dela], ['"Yusei Magic"', 400, yusei], ['"Zen Maru Gothic"', 500, zen], ['"Zen Maru Gothic"', 900, zenBlack],
  ].map(([name, weight, url]) => `@font-face { font-family:${name}; font-weight:${weight}; font-display:block; src:url(${url}) format("woff2"); }`);
  const names: string[] = [];
  for (const [name, { draw, cut, at }] of Object.entries(PIECES)) {
    const given = painted.get(name);
    const url = (given ? (name === 'card' ? lifted(given) : given) : draw()).toDataURL('image/webp', 0.9);
    names.push(`--sk-${name}:url(${url});`);
    // (A painted one has its bolts in its outer fifth, whatever its shape.)
    const [down, across] = given ? [0.24, 0.135] : cut;
    if (at[0]) names.push(`--bi-${name}:var(--sk-${name}) ${(down * 100).toFixed(1)}% ${(across * 100).toFixed(1)}% fill / ${at[0]}px ${at[1]}px stretch;`);
  }
  const style = document.createElement('style');
  style.textContent = `${css.join('\n')}\n.g { ${names.join(' ')} }`;
  document.head.appendChild(style);
}

/** The old computer as it stands in the owner's picture of the room, cut out along its own ink line, with work on its screen. */
export function computerFrom(room: HTMLCanvasElement): HTMLCanvasElement {
  const line = [[475, 53], [734, 50], [743, 58], [747, 214], [712, 246], [706, 262], [680, 289], [469, 280], [484, 250]];
  // (Read off a picture 2304 wide: the piece looked at began at 622, 725, and was enlarged 3.005 times.)
  const scale = room.width / 2304;
  const at = line.map(([x, y]) => [(622 + x / 3.005) * scale, (725 + y / 3.005) * scale]);
  const [x0, y0] = [0, 1].map((k) => Math.min(...at.map((p) => p[k])) - 2);
  const [x1, y1] = [0, 1].map((k) => Math.max(...at.map((p) => p[k])) + 2);
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round((x1 - x0) * 2), height: Math.round((y1 - y0) * 2) });
  const g = canvas.getContext('2d')!;
  g.scale(2, 2);
  g.lineJoin = 'round';
  g.beginPath();
  at.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x - x0, y - y0));
  g.closePath();
  g.save();
  g.clip();
  g.drawImage(room, -x0, -y0);
  g.restore();
  g.strokeStyle = INK;
  g.lineWidth = 1.6 * scale;
  g.stroke();
  const [sx, sy] = [(622 + 512 / 3.005) * scale - x0, (725 + 92 / 3.005) * scale - y0];
  g.fillStyle = '#7fe0a0';
  for (const [i, long] of [44, 30, 38, 18].entries()) g.fillRect(sx, sy + i * 9 * scale, long * scale, 3.6 * scale);
  return canvas;
}
