import { optionsOf } from '../car/wardrobe';
import { DECOR, KINDS } from './goods';

/**
 * Stand-ins for the sheets the owner is to draw: the wheels (two sheets), the parts and the decorations. Each is drawn here
 * with the 2D canvas laid out as its prompt asks (docs/garage.md), on white, and is then cut up by the same code as a
 * drawn sheet (art.ts): so what works for these works for the real ones. They are not art and are never kept as files.
 */
const INK = '#1a1416';
type G = CanvasRenderingContext2D;
type Shape = [string | null, (g: G) => void];

function onWhite(side: number, high = side): { canvas: HTMLCanvasElement; g: G } {
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = high;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, side, high);
  g.lineJoin = g.lineCap = 'round';
  return { canvas, g };
}
/** Fill a shape and ink its edge. */
function shape(g: G, fill: string | null, path: (g: G) => void, line = 5): void {
  g.beginPath();
  path(g);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (line) {
    g.strokeStyle = INK;
    g.lineWidth = line;
    g.stroke();
  }
}
const disc = (x: number, y: number, r: number) => (g: G) => g.arc(x, y, r, 0, Math.PI * 2);
const oval = (x: number, y: number, a: number, b: number, turn = 0) => (g: G) => g.ellipse(x, y, a, b, turn, 0, Math.PI * 2);
const rect = (x: number, y: number, w: number, h: number, r = 0) => (g: G) => (r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h));
const poly = (...p: number[]) => (g: G) => {
  for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]);
  g.closePath();
};

// ---- Wheels: rims seen square on, six on the first sheet (three across, two down) and nine on the second (three by three), silver, the gaps between the spokes near-black.
const GAP = '#17161a';
function rim(g: G, name: string, r: number): void {
  const spokes = (n: number, inner: number, outer: number, wide: (out: number) => number, fill = '#c2c7cc', from = 0) => {
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate(from + (i / n) * Math.PI * 2);
      const [a, b] = [wide(0) * r, wide(1) * r];
      shape(g, fill, poly(-a, -inner * r, -b, -outer * r, b, -outer * r, a, -inner * r), 4);
      shape(g, 'rgba(250,250,248,0.75)', poly(-a * 0.7, -inner * r * 1.1, -b * 0.7, -outer * r * 0.97, -b * 0.2, -outer * r * 0.97, -a * 0.2, -inner * r * 1.1), 0);
      g.restore();
    }
  };
  const lip = (wide: number) => {
    shape(g, '#d6d9da', disc(0, 0, r), 7);
    shape(g, '#a8adb3', (c) => c.arc(0, 0, r * 0.985, 0.2, Math.PI * 0.95), 0);
    shape(g, GAP, disc(0, 0, r * (1 - wide)), 5);
  };
  const hub = (size: number, nuts: number) => {
    shape(g, '#b3b9bf', disc(0, 0, r * size), 5);
    shape(g, '#dfe2e2', disc(0, 0, r * size * 0.42), 4);
    for (let i = 0; i < nuts; i++) shape(g, '#5b6067', disc(Math.sin((i / nuts) * 6.283) * r * size * 0.7, -Math.cos((i / nuts) * 6.283) * r * size * 0.7, r * 0.032), 3);
  };
  if (name === 'five') {
    lip(0.1);
    spokes(5, 0.12, 0.93, (o) => 0.13 + o * 0.07);
    hub(0.25, 5);
  } else if (name === 'mesh') {
    lip(0.17);
    for (const lean of [0.3, -0.3]) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        shape(g, '#c2c7cc', (c) => {
          const [x0, y0] = [Math.sin(a) * r * 0.22, -Math.cos(a) * r * 0.22];
          const [x1, y1] = [Math.sin(a + lean) * r * 0.86, -Math.cos(a + lean) * r * 0.86];
          const [nx, ny] = [Math.cos(a + lean / 2) * r * 0.032, Math.sin(a + lean / 2) * r * 0.032];
          poly(x0 - nx, y0 - ny, x1 - nx, y1 - ny, x1 + nx, y1 + ny, x0 + nx, y0 + ny)(c);
        }, 3.5);
      }
    }
    hub(0.24, 5);
  } else if (name === 'six') {
    lip(0.07);
    spokes(6, 0.1, 0.95, (o) => 0.105 - o * 0.02);
    hub(0.27, 6);
  } else if (name === 'steel') {
    lip(0.1);
    shape(g, '#aeb4b8', disc(0, 0, r * 0.86), 5);
    for (let i = 0; i < 12; i++) shape(g, GAP, disc(Math.sin((i / 12) * 6.283) * r * 0.68, -Math.cos((i / 12) * 6.283) * r * 0.68, r * 0.092), 4);
    shape(g, '#c6cbce', disc(0, 0, r * 0.46), 5);
    hub(0.3, 4);
  } else if (name === 'dish') {
    lip(0.06);
    shape(g, '#c2c7cc', disc(0, 0, r * 0.9), 5);
    for (let i = 0; i < 16; i++) {
      g.save();
      g.rotate((i / 16) * Math.PI * 2);
      shape(g, GAP, poly(-r * 0.03, -r * 0.62, -r * 0.075, -r * 0.84, r * 0.05, -r * 0.84, r * 0.02, -r * 0.62), 4);
      g.restore();
    }
    shape(g, null, disc(0, 0, r * 0.52), 4);
    hub(0.2, 5);
  } else if (name === 'split') {
    lip(0.15);
    for (const lean of [-0.12, 0.12]) spokes(8, 0.16, 0.87, () => 0.034, '#c2c7cc', lean);
    hub(0.23, 5);
  } else if (name === 'lattice') {
    // The joinery of a paper window: six-sided stars let into one another.
    lip(0.1);
    g.save();
    g.beginPath();
    g.arc(0, 0, r * 0.9, 0, 6.2832);
    g.clip();
    const a = r * 0.36;
    const line = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
      const long = Math.hypot(x1 - x0, y1 - y0);
      const [nx, ny] = [(-(y1 - y0) / long) * wide, ((x1 - x0) / long) * wide];
      shape(g, '#c2c7cc', poly(x0 - nx, y0 - ny, x1 - nx, y1 - ny, x1 + nx, y1 + ny, x0 + nx, y0 + ny), 3);
    };
    for (let q = -4; q <= 4; q++) {
      for (let w = -4; w <= 4; w++) {
        const [cx, cy] = [a * 1.732 * (q + w / 2), a * 1.5 * w];
        if (Math.hypot(cx, cy) > r * 1.3) continue;
        for (let i = 0; i < 3; i++) line(cx, cy, cx + a * Math.sin(i * 2.0944), cy - a * Math.cos(i * 2.0944), r * 0.036);
        for (let i = 0; i < 3; i++) line(cx, cy, cx + a * Math.sin(i * 2.0944 + 1.0472) , cy - a * Math.cos(i * 2.0944 + 1.0472), r * 0.022);
      }
    }
    g.restore();
    shape(g, null, disc(0, 0, r * 0.9), 8);
    hub(0.24, 5);
  } else if (name === 'moon') {
    lip(0.05);
    shape(g, '#cfd3d6', disc(0, 0, r * 0.93), 5);
    shape(g, '#b4babf', (c) => (c.arc(0, 0, r * 0.93, 0.35, Math.PI * 0.95), c.quadraticCurveTo(r * 0.1, r * 0.55, r * 0.86, r * 0.32)), 0);
    shape(g, 'rgba(250,250,248,0.8)', oval(-r * 0.36, -r * 0.44, r * 0.34, r * 0.1, -0.7), 0);
    shape(g, null, disc(0, 0, r * 0.72), 4);
    for (let i = 0; i < 3; i++) shape(g, '#5b6067', disc(Math.sin(i * 2.094) * r * 0.82, -Math.cos(i * 2.094) * r * 0.82, r * 0.035), 4);
  } else if (name === 'fan') {
    lip(0.09);
    for (let i = 0; i < 9; i++) {
      g.save();
      g.rotate((i / 9) * 6.2832);
      shape(g, '#c2c7cc', (c) => (c.moveTo(-r * 0.05, -r * 0.2), c.quadraticCurveTo(-r * 0.02, -r * 0.62, r * 0.36, -r * 0.88), c.lineTo(r * 0.52, -r * 0.78), c.quadraticCurveTo(r * 0.16, -r * 0.56, r * 0.12, -r * 0.18)), 4);
      shape(g, 'rgba(250,250,248,0.75)', (c) => (c.moveTo(0, -r * 0.26), c.quadraticCurveTo(r * 0.04, -r * 0.6, r * 0.38, -r * 0.85), c.quadraticCurveTo(r * 0.1, -r * 0.58, r * 0.04, -r * 0.24)), 0);
      g.restore();
    }
    hub(0.25, 5);
  } else if (name === 'petal') {
    lip(0.08);
    for (const [n, out, fill] of [[16, 0.92, '#b9bfc4'], [16, 0.62, '#d2d6d8']] as const) {
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate(((i + (out < 0.7 ? 0.5 : 0)) / n) * 6.2832);
        const w = out * r * 0.15;
        shape(g, fill, (c) => (c.moveTo(0, -r * 0.14), c.lineTo(-w * 0.86, -r * out * 0.84), c.quadraticCurveTo(0, -r * out * 1.13, w * 0.86, -r * out * 0.84)), 4);
        g.restore();
      }
      if (out > 0.7) shape(g, GAP, disc(0, 0, r * 0.6), 4);
    }
    hub(0.2, 5);
  } else if (name === 'cart') {
    // An ox-cart's wheel: a thick rim in pieces, and stout spokes that swell in the middle.
    lip(0.04);
    shape(g, '#b7bdc2', disc(0, 0, r * 0.95), 5);
    shape(g, GAP, disc(0, 0, r * 0.74), 5);
    for (let i = 0; i < 8; i++) shape(g, null, (c) => (c.moveTo(Math.sin(i * 0.785 + 0.39) * r * 0.75, -Math.cos(i * 0.785 + 0.39) * r * 0.75), c.lineTo(Math.sin(i * 0.785 + 0.39) * r * 0.95, -Math.cos(i * 0.785 + 0.39) * r * 0.95)), 5);
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i / 8) * 6.2832);
      shape(g, '#c6cbcf', (c) => (c.moveTo(-r * 0.05, -r * 0.2), c.quadraticCurveTo(-r * 0.1, -r * 0.48, -r * 0.045, -r * 0.76), c.lineTo(r * 0.045, -r * 0.76), c.quadraticCurveTo(r * 0.1, -r * 0.48, r * 0.05, -r * 0.2)), 4);
      g.restore();
    }
    hub(0.29, 4);
  } else if (name === 'ten') {
    lip(0.06);
    spokes(10, 0.12, 0.95, (o) => 0.05 - o * 0.012);
    hub(0.21, 5);
  } else if (name === 'star') {
    lip(0.12);
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i / 6) * 6.2832);
      shape(g, '#c2c7cc', poly(0, -r * 0.92, -r * 0.2, -r * 0.34, 0, -r * 0.1, r * 0.2, -r * 0.34), 4);
      shape(g, 'rgba(250,250,248,0.75)', poly(0, -r * 0.88, -r * 0.17, -r * 0.34, 0, -r * 0.12), 0);
      g.restore();
    }
    hub(0.24, 6);
  } else if (name === 'gate') {
    // Four of the red gate, foot to foot: two posts and two beams each.
    lip(0.09);
    for (let i = 0; i < 4; i++) {
      g.save();
      g.rotate((i / 4) * 6.2832);
      for (const x of [-0.21, 0.21]) shape(g, '#c2c7cc', rect(x * r - r * 0.05, -r * 0.86, r * 0.1, r * 0.7), 4);
      shape(g, '#c2c7cc', rect(-r * 0.27, -r * 0.6, r * 0.54, r * 0.075), 4);
      shape(g, '#d6d9da', (c) => (c.moveTo(-r * 0.4, -r * 0.83), c.quadraticCurveTo(0, -r * 0.74, r * 0.4, -r * 0.83), c.lineTo(r * 0.36, -r * 0.72), c.quadraticCurveTo(0, -r * 0.645, -r * 0.36, -r * 0.72)), 4);
      g.restore();
    }
    hub(0.27, 4);
  } else {
    // Scales, row behind row, as waves are drawn.
    lip(0.08);
    shape(g, '#b0b6bb', disc(0, 0, r * 0.92), 5);
    for (const [n, far, size] of [[14, 0.8, 0.2], [14, 0.62, 0.17], [10, 0.45, 0.15]] as const) {
      for (let i = 0; i < n; i++) {
        const a = ((i + (far === 0.62 ? 0.5 : 0)) / n) * 6.2832;
        const [x, y] = [Math.sin(a) * r * far, -Math.cos(a) * r * far];
        shape(g, '#cfd4d7', disc(x, y, r * size), 4);
        shape(g, GAP, disc(x, y, r * size * 0.62), 4);
        shape(g, '#c2c7cc', disc(x, y, r * size * 0.26), 3);
      }
    }
    hub(0.3, 5);
  }
}
const sheetOf = (names: string[], down: number): HTMLCanvasElement => {
  const { canvas, g } = onWhite(2400, down * 800);
  names.forEach((name, i) => {
    g.save();
    g.translate(400 + (i % 3) * 800, 400 + Math.floor(i / 3) * 800);
    rim(g, name, 330);
    g.restore();
  });
  return canvas;
};
/** The rims in the order they are drawn: the first six, and the nine after them. */
export const RIMS = optionsOf('wheel').slice(1).map((o) => o.name);
export const wheelSheet = (): HTMLCanvasElement => sheetOf(RIMS.slice(0, 6), 2);
export const wheelSheet2 = (): HTMLCanvasElement => sheetOf(RIMS.slice(6), 3);

// ---- Parts, four across and two down. Each is drawn in a square 600 across with its foot at y = 560.
function part(g: G, name: string): void {
  if (name === 'tyres') {
    shape(g, '#2b2a30', disc(300, 300, 260), 9);
    shape(g, '#3d3c44', disc(300, 300, 205), 5);
    shape(g, '#18171b', disc(300, 300, 150), 7);
    shape(g, '#8c8794', oval(300, 318, 120, 116), 0);
    shape(g, '#18171b', oval(300, 330, 116, 104), 0);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * 6.283;
      const deep = 0.86;
      shape(g, null, (c) => (c.moveTo(300 + Math.sin(a) * 258, 300 - Math.cos(a) * 258), c.lineTo(300 + Math.sin(a + 0.05) * 258 * deep, 300 - Math.cos(a + 0.05) * 258 * deep)), 7);
    }
    // (A band of colour chalked on the wall.)
    g.strokeStyle = '#e5b13a';
    g.lineWidth = 15;
    g.beginPath();
    g.arc(300, 300, 180, -2.4, -0.7);
    g.stroke();
  } else if (name === 'diff') {
    const all: Shape[] = [['#6b747c', rect(40, 270, 520, 60, 14)], ['#8d979f', (c) => (c.moveTo(150, 300), c.bezierCurveTo(150, 90, 450, 90, 450, 300), c.bezierCurveTo(450, 560, 150, 560, 150, 300))], ['#b5bdc3', disc(300, 310, 118)], ['#5a626a', disc(300, 310, 62)], ['#c9ced1', disc(300, 310, 28)], ['#5a626a', rect(24, 250, 44, 100, 8)], ['#5a626a', rect(532, 250, 44, 100, 8)]];
    for (const [fill, path] of all) shape(g, fill, path, 8);
    for (let i = 0; i < 8; i++) shape(g, '#3a4047', disc(300 + Math.sin(i * 0.785) * 92, 310 - Math.cos(i * 0.785) * 92, 10), 4);
  } else if (name === 'springs') {
    const [top, coils, fill, wide] = [130, 6, '#c94b39', 104];
    for (const x of [170, 430]) {
      shape(g, '#8d979f', rect(x - 13, top - 40, 26, 560 - top + 40, 8), 6);
      const step = (520 - top) / coils;
      for (let i = 0; i < coils; i++) {
        g.strokeStyle = INK;
        g.lineWidth = 46;
        const y = top + 26 + i * step;
        g.beginPath();
        g.moveTo(x - wide / 1.3, y + step * 0.55);
        g.lineTo(x + wide / 1.3, y);
        g.stroke();
        g.strokeStyle = fill;
        g.lineWidth = 32;
        g.stroke();
      }
      shape(g, '#5a626a', rect(x - 90, 520, 180, 40, 10), 7);
      shape(g, '#5a626a', rect(x - 82, top - 18, 164, 34, 10), 7);
    }
  } else if (name === 'engine') {
    const all: Shape[] = [['#6b747c', rect(110, 300, 380, 230, 18)], ['#8d979f', rect(80, 210, 440, 110, 14)], ['#b8432f', rect(100, 110, 400, 110, 26)], ['#5a626a', rect(170, 530, 260, 40, 12)], ['#4a5158', disc(150, 450, 66)], ['#aab1b7', disc(150, 450, 34)], ['#4a5158', disc(300, 420, 40)]];
    for (const [fill, path] of all) shape(g, fill, path, 8);
    for (let i = 0; i < 4; i++) {
      shape(g, '#2b2a30', rect(140 + i * 88, 76, 40, 50, 8), 6);
      shape(g, '#a65f3c', (c) => (c.moveTo(500, 238 + i * 14), c.quadraticCurveTo(570, 250 + i * 22, 560, 350 + i * 34), c.lineTo(530, 350 + i * 34), c.quadraticCurveTo(536, 280 + i * 20, 500, 262 + i * 14)), 5);
    }
    shape(g, null, (c) => (c.moveTo(96, 408), c.lineTo(260, 390), c.moveTo(150, 516), c.lineTo(310, 460)), 9);
    for (const x of [130, 470]) for (const y of [240, 290]) shape(g, '#dfe2e2', disc(x, y, 9), 4);
  } else if (name === 'brakes') {
    shape(g, '#aab1b7', disc(280, 300, 240), 9);
    shape(g, '#c7ccd0', disc(280, 300, 222), 4);
    for (let i = 0; i < 14; i++) for (const [far, lean] of [[190, 0], [158, 0.1], [128, 0.2]]) shape(g, '#4a5158', disc(280 + Math.sin(i * 0.4488 + lean) * far, 300 - Math.cos(i * 0.4488 + lean) * far, 9), 0);
    shape(g, '#6b747c', disc(280, 300, 96), 7);
    shape(g, '#2a2b31', disc(280, 300, 36), 6);
    for (let i = 0; i < 5; i++) shape(g, '#dfe2e2', disc(280 + Math.sin(i * 1.2566) * 66, 300 - Math.cos(i * 1.2566) * 66, 12), 4);
    shape(g, '#e0b13c', (c) => (c.moveTo(438, 110), c.quadraticCurveTo(580, 210, 560, 420), c.lineTo(452, 440), c.quadraticCurveTo(470, 280, 380, 190)), 9);
    for (const [x, y] of [[470, 200], [510, 300], [508, 390]]) shape(g, '#c08f24', disc(x, y, 24), 5);
  } else if (name === 'steering') {
    shape(g, '#8d979f', rect(30, 392, 540, 34, 16), 7);
    shape(g, '#59626b', rect(190, 366, 220, 86, 20), 8);
    for (const x of [130, 470]) for (let i = 0; i < 4; i++) shape(g, '#2a2b31', oval(x - 42 + i * 28, 409, 15, 40 - Math.abs(i - 1.5) * 6), 5);
    for (const x of [26, 574]) shape(g, '#c7ccd0', disc(x, 409, 24), 7);
    shape(g, '#6b747c', rect(284, 250, 32, 124, 8), 7);
    g.strokeStyle = INK;
    g.lineWidth = 52;
    g.beginPath();
    g.ellipse(300, 170, 176, 108, 0, 0, 6.2832);
    g.stroke();
    g.strokeStyle = '#3d3c44';
    g.lineWidth = 36;
    g.stroke();
    for (const x of [-1, 0, 1]) shape(g, '#aab1b7', poly(300 + x * 20 - 12, 176, 300 + x * 150 - 12, x ? 190 : 262, 300 + x * 150 + 12, x ? 164 : 262, 300 + x * 20 + 12, 158), 6);
    shape(g, '#c94b39', oval(300, 172, 44, 30), 7);
  } else if (name === 'shell') {
    // A thin shell of a seat, with holes for a belt.
    shape(g, '#c94b39', (c) => (c.moveTo(170, 60), c.quadraticCurveTo(290, 10, 390, 62), c.quadraticCurveTo(440, 190, 430, 360), c.lineTo(512, 470), c.quadraticCurveTo(500, 560, 400, 560), c.lineTo(180, 560), c.quadraticCurveTo(80, 556, 78, 470), c.lineTo(134, 360), c.quadraticCurveTo(122, 190, 170, 60)), 9);
    shape(g, '#2f2e35', (c) => (c.moveTo(200, 100), c.quadraticCurveTo(290, 60, 362, 100), c.quadraticCurveTo(396, 220, 384, 366), c.lineTo(430, 470), c.quadraticCurveTo(300, 530, 150, 470), c.lineTo(182, 366), c.quadraticCurveTo(172, 220, 200, 100)), 6);
    for (const x of [232, 332]) shape(g, '#e9e6dc', rect(x - 24, 128, 48, 22, 11), 5);
    shape(g, null, (c) => (c.moveTo(186, 372), c.quadraticCurveTo(284, 410, 382, 372)), 6);
    for (let y = 200; y < 350; y += 36) shape(g, null, (c) => (c.moveTo(200, y), c.lineTo(368, y)), 3);
  } else {
    const all: Shape[] = [['#59626b', rect(330, 220, 210, 190, 22)], ['#a65f3c', rect(470, 180, 86, 270, 18)], ['#c7ccd0', disc(235, 330, 205)], ['#aab1b7', disc(235, 330, 148)], ['#c7ccd0', rect(20, 80, 160, 150, 14)], ['#2a2b31', disc(235, 330, 88)]];
    for (const [fill, path] of all) shape(g, fill, path, 8);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      shape(g, '#e3e6e6', (c) => (c.moveTo(235, 330), c.quadraticCurveTo(235 + Math.cos(a) * 62, 330 + Math.sin(a) * 62, 235 + Math.cos(a + 0.5) * 80, 330 + Math.sin(a + 0.5) * 80), c.lineTo(235 + Math.cos(a + 0.72) * 78, 330 + Math.sin(a + 0.72) * 78)), 3);
    }
    shape(g, '#c7ccd0', disc(235, 330, 18), 4);
    shape(g, '#59626b', rect(190, 520, 200, 40, 10), 7);
  }
}
export function partSheet(): HTMLCanvasElement {
  const { canvas, g } = onWhite(2800, 1400);
  KINDS.slice(0, 8).forEach((p, i) => {
    g.save();
    g.translate(50 + (i % 4) * 700, 50 + Math.floor(i / 4) * 700);
    part(g, p.name);
    g.restore();
  });
  return canvas;
}

/** The nitro bottle, with no paper round it, until its own sheet is drawn (docs/garage.md, prompt 9). */
export function bottle(): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: 700, height: 1100 });
  const g = canvas.getContext('2d')!;
  shape(g, '#59626b', rect(190, 960, 320, 60, 16), 9);
  shape(g, '#2f6fb5', (c) => (c.moveTo(200, 980), c.lineTo(200, 360), c.bezierCurveTo(200, 250, 290, 230, 300, 190), c.lineTo(400, 190), c.bezierCurveTo(410, 230, 500, 250, 500, 360), c.lineTo(500, 980)), 11);
  shape(g, 'rgba(255,255,255,0.3)', rect(232, 360, 34, 560, 16), 0);
  shape(g, 'rgba(20,34,66,0.28)', rect(440, 340, 52, 630, 16), 0);
  for (const y of [430, 850]) shape(g, '#c7ccd0', rect(188, y, 324, 44, 8), 8);
  shape(g, '#e9dfc4', rect(276, 560, 160, 190, 10), 6);
  shape(g, '#d6863a', poly(356, 580, 316, 664, 350, 664, 338, 732, 396, 640, 362, 640, 384, 580), 5);
  shape(g, '#d6a545', rect(306, 130, 88, 66, 8), 9);
  shape(g, '#d6a545', rect(390, 142, 90, 36, 8), 8);
  shape(g, '#c94b39', rect(270, 76, 160, 50, 18), 9);
  return canvas;
}

// ---- Decorations, three rows of three. Each is drawn in a square 560 across.
const DRAWN: Record<string, (g: G) => void> = {
  sandals: (g) => {
    shape(g, null, (c) => (c.moveTo(280, 0), c.lineTo(280, 90), c.lineTo(215, 150), c.moveTo(280, 90), c.lineTo(345, 150)), 11);
    for (const [x, turn] of [[195, 0.1], [365, -0.1]]) {
      shape(g, '#d3b06a', oval(x, 330, 92, 205, turn), 8);
      for (let y = 165; y < 510; y += 27) shape(g, null, (c) => (c.moveTo(x - 74, y), c.quadraticCurveTo(x, y + 12, x + 74, y)), 3);
      shape(g, null, (c) => (c.moveTo(x, 215), c.lineTo(x - 78, 330), c.moveTo(x, 215), c.lineTo(x + 78, 330)), 24);
      g.strokeStyle = '#b5402f';
      g.lineWidth = 14;
      g.stroke();
    }
  },
  lantern: (g) => {
    shape(g, null, (c) => (c.moveTo(280, 10), c.lineTo(280, 90)), 9);
    shape(g, '#f1d08a', (c) => (c.moveTo(190, 110), c.bezierCurveTo(70, 200, 70, 390, 190, 470), c.lineTo(370, 470), c.bezierCurveTo(490, 390, 490, 200, 370, 110)), 8);
    shape(g, 'rgba(255,248,214,0.85)', oval(280, 310, 100, 120), 0);
    for (let y = 150; y < 460; y += 42) shape(g, null, (c) => (c.moveTo(112 + Math.abs(y - 290) * 0.26, y), c.quadraticCurveTo(280, y + 22, 448 - Math.abs(y - 290) * 0.26, y)), 3);
    shape(g, '#3a2c28', rect(180, 78, 200, 40, 6), 7);
    shape(g, '#3a2c28', rect(180, 462, 200, 40, 6), 7);
    shape(g, '#b5402f', disc(280, 300, 54), 6);
  },
  bell: (g) => {
    shape(g, null, (c) => (c.moveTo(280, 10), c.lineTo(280, 90)), 7);
    shape(g, '#7fb6b2', (c) => (c.moveTo(150, 260), c.bezierCurveTo(150, 40, 410, 40, 410, 260), c.quadraticCurveTo(280, 300, 150, 260)), 8);
    shape(g, 'rgba(240,250,246,0.7)', oval(222, 160, 22, 58, 0.4), 0);
    shape(g, null, (c) => (c.moveTo(280, 270), c.lineTo(280, 350)), 6);
    shape(g, '#efe3c6', rect(236, 350, 88, 190, 4), 7);
    shape(g, '#c9543c', oval(280, 430, 24, 24), 0);
  },
  bowl: (g) => {
    shape(g, '#5c4a44', rect(205, 470, 150, 50, 8), 8);
    shape(g, '#52706d', (c) => (c.moveTo(70, 210), c.bezierCurveTo(80, 420, 180, 490, 280, 490), c.bezierCurveTo(380, 490, 480, 420, 490, 210)), 9);
    shape(g, '#36514f', oval(280, 212, 210, 46), 8);
    g.strokeStyle = '#e4b548';
    g.lineWidth = 13;
    g.beginPath();
    for (const p of [[330, 252], [308, 320], [348, 372], [322, 440]]) g.lineTo(p[0], p[1]);
    g.moveTo(348, 372);
    g.lineTo(424, 336);
    g.stroke();
  },
  radio: (g) => {
    shape(g, null, (c) => (c.moveTo(420, 180), c.lineTo(520, 20)), 9);
    shape(g, '#b8683c', rect(40, 170, 480, 340, 34), 9);
    shape(g, '#eadfc2', rect(76, 206, 408, 268, 16), 6);
    shape(g, '#4a3a34', disc(200, 340, 104), 7);
    for (const r of [80, 54, 28]) shape(g, null, disc(200, 340, r), 4);
    shape(g, '#f3d58d', rect(330, 236, 130, 66, 6), 6);
    shape(g, null, (c) => (c.moveTo(400, 236), c.lineTo(400, 302)), 5);
    for (const x of [360, 432]) shape(g, '#7a4a30', disc(x, 390, 30), 6);
    shape(g, '#4a3a34', rect(80, 508, 60, 22), 5);
    shape(g, '#4a3a34', rect(420, 508, 60, 22), 5);
  },
  fox: (g) => {
    shape(g, '#efe5d0', (c) => (c.moveTo(410, 520), c.bezierCurveTo(560, 460, 540, 250, 450, 230), c.bezierCurveTo(480, 330, 440, 400, 380, 430)), 8);
    shape(g, '#efe5d0', (c) => (c.moveTo(150, 520), c.bezierCurveTo(140, 330, 200, 270, 290, 260), c.bezierCurveTo(390, 270, 430, 390, 420, 520)), 8);
    shape(g, '#efe5d0', poly(160, 150, 175, 10, 245, 100, 315, 100, 385, 10, 400, 150, 280, 300), 8);
    for (const s of [-1, 1]) {
      shape(g, '#c94b39', poly(280 + s * 90, 90, 280 + s * 98, 42, 280 + s * 64, 92), 0);
      shape(g, null, (c) => (c.moveTo(280 + s * 80, 168), c.quadraticCurveTo(280 + s * 55, 190, 280 + s * 32, 178)), 8);
    }
    shape(g, INK, oval(280, 280, 14, 10), 0);
    shape(g, '#c94b39', (c) => (c.moveTo(190, 300), c.quadraticCurveTo(280, 360, 372, 300), c.lineTo(360, 370), c.quadraticCurveTo(280, 410, 200, 366)), 7);
  },
  poster: (g) => {
    shape(g, '#efdfb9', rect(95, 5, 370, 550), 8);
    shape(g, '#e2a06a', rect(120, 30, 320, 330), 0);
    shape(g, '#c9402f', disc(330, 160, 62), 0);
    shape(g, '#7a7596', poly(120, 250, 220, 130, 300, 230, 380, 170, 440, 240, 440, 360, 120, 360), 0);
    shape(g, '#3f5a56', poly(120, 320, 230, 250, 350, 330, 440, 280, 440, 530, 120, 530), 0);
    shape(g, '#e9d7a8', (c) => (c.moveTo(210, 530), c.bezierCurveTo(300, 470, 420, 470, 380, 420), c.bezierCurveTo(340, 385, 250, 400, 270, 350), c.lineTo(284, 350), c.bezierCurveTo(280, 385, 400, 380, 412, 420), c.bezierCurveTo(430, 480, 330, 490, 320, 530)), 0);
    shape(g, null, rect(120, 30, 320, 500), 5);
  },
  pine: (g) => {
    shape(g, '#3a5d8a', poly(170, 440, 390, 440, 360, 550, 200, 550), 8);
    shape(g, '#4a70a2', rect(155, 418, 250, 40, 6), 7);
    shape(g, '#6a4a36', (c) => (c.moveTo(262, 420), c.bezierCurveTo(300, 330, 190, 290, 270, 190), c.lineTo(300, 196), c.bezierCurveTo(240, 290, 350, 330, 300, 420)), 7);
    for (const [x, y, a] of [[180, 270, 120], [370, 300, 112], [260, 170, 136], [310, 80, 96]]) {
      shape(g, '#3f6b45', (c) => {
        for (let i = 0; i <= 14; i++) c.quadraticCurveTo(x + Math.cos((i - 0.5) * 0.4488) * a * 1.12, y + Math.sin((i - 0.5) * 0.4488) * a * 0.5, x + Math.cos(i * 0.4488) * a, y + Math.sin(i * 0.4488) * a * 0.42);
      }, 7);
      shape(g, 'rgba(120,166,98,0.8)', oval(x - a * 0.2, y - a * 0.12, a * 0.55, a * 0.16), 0);
    }
  },
  fan: (g) => {
    shape(g, '#6f8a84', rect(262, 300, 36, 220), 7);
    shape(g, '#58716c', oval(280, 530, 130, 26), 8);
    shape(g, '#e6e2d2', disc(280, 190, 178), 9);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      shape(g, '#8fb3ab', oval(280 + Math.cos(a) * 82, 190 + Math.sin(a) * 82, 80, 48, a), 6);
    }
    for (const r of [150, 110, 70]) shape(g, null, disc(280, 190, r), 3);
    for (let i = 0; i < 16; i++) shape(g, null, (c) => (c.moveTo(280, 190), c.lineTo(280 + Math.cos(i * 0.3927) * 174, 190 + Math.sin(i * 0.3927) * 174)), 2.5);
    shape(g, '#c94b39', disc(280, 190, 34), 7);
  },
};
export function decorSheet(): HTMLCanvasElement {
  const { canvas, g } = onWhite(2048);
  DECOR.filter((d) => d.sheet === 'decor').forEach((decor, i) => {
    g.save();
    g.translate(61 + (i % 3) * 682.7, 61 + Math.floor(i / 3) * 682.7);
    DRAWN[decor.name](g);
    g.restore();
  });
  return canvas;
}
