import { DECOR, PARTS, WHEELS } from './goods';

/**
 * Stand-ins for the three sheets the owner is to draw: the wheels, the parts and the decorations. Each is drawn here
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

// ---- Wheels: six rims seen square on, three across and two down, silver, the gaps between the spokes near-black.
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
  } else {
    lip(0.15);
    for (const lean of [-0.12, 0.12]) spokes(8, 0.16, 0.87, () => 0.034, '#c2c7cc', lean);
    hub(0.23, 5);
  }
}
export function wheelSheet(): HTMLCanvasElement {
  const { canvas, g } = onWhite(2400, 1600);
  WHEELS.slice(1).forEach((wheel, i) => {
    g.save();
    g.translate(400 + (i % 3) * 800, 400 + Math.floor(i / 3) * 800);
    rim(g, wheel.name, 330);
    g.restore();
  });
  return canvas;
}

// ---- Parts, three across and two down. Each is drawn in a square 600 across with its foot at y = 560.
function part(g: G, name: string): void {
  if (name === 'grip' || name === 'slide') {
    shape(g, '#2b2a30', disc(300, 300, 260), 9);
    shape(g, '#3d3c44', disc(300, 300, 205), 5);
    shape(g, '#18171b', disc(300, 300, 150), 7);
    shape(g, '#8c8794', oval(300, 318, 120, 116), 0);
    shape(g, '#18171b', oval(300, 330, 116, 104), 0);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * 6.283;
      const deep = name === 'grip' ? 0.86 : 0.96;
      shape(g, null, (c) => (c.moveTo(300 + Math.sin(a) * 258, 300 - Math.cos(a) * 258), c.lineTo(300 + Math.sin(a + 0.05) * 258 * deep, 300 - Math.cos(a + 0.05) * 258 * deep)), 7);
    }
    // (A band of colour chalked on the wall tells the two apart.)
    g.strokeStyle = name === 'grip' ? '#e5b13a' : '#d9d5cc';
    g.lineWidth = 15;
    g.beginPath();
    g.arc(300, 300, 180, -2.4, -0.7);
    g.stroke();
  } else if (name === 'locked') {
    const all: Shape[] = [['#6b747c', rect(40, 270, 520, 60, 14)], ['#8d979f', (c) => (c.moveTo(150, 300), c.bezierCurveTo(150, 90, 450, 90, 450, 300), c.bezierCurveTo(450, 560, 150, 560, 150, 300))], ['#b5bdc3', disc(300, 310, 118)], ['#5a626a', disc(300, 310, 62)], ['#c9ced1', disc(300, 310, 28)], ['#5a626a', rect(24, 250, 44, 100, 8)], ['#5a626a', rect(532, 250, 44, 100, 8)]];
    for (const [fill, path] of all) shape(g, fill, path, 8);
    for (let i = 0; i < 8; i++) shape(g, '#3a4047', disc(300 + Math.sin(i * 0.785) * 92, 310 - Math.cos(i * 0.785) * 92, 10), 4);
  } else if (name === 'soft' || name === 'stiff') {
    const [top, coils, fill, wide] = name === 'soft' ? [70, 6, '#4f8fa8', 104] : [210, 5, '#c94b39', 104];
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
  const { canvas, g } = onWhite(2400, 1600);
  PARTS.forEach((p, i) => {
    g.save();
    g.translate(100 + (i % 3) * 800, 100 + Math.floor(i / 3) * 800);
    part(g, p.name);
    g.restore();
  });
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
  DECOR.forEach((decor, i) => {
    g.save();
    g.translate(61 + (i % 3) * 682.7, 61 + Math.floor(i / 3) * 682.7);
    DRAWN[decor.name](g);
    g.restore();
  });
  return canvas;
}
