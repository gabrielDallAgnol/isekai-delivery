import { SIGHTS, type PlaceName } from './valley';

/**
 * Stand-ins for the drawings of the valley's sights, made in code until they are drawn properly.
 * Each is on a square 100 by 100, its foot at the bottom, and is only meant to be known at a glance.
 */
type G = CanvasRenderingContext2D;
const INK = '#33261f';
const RED = '#c8412f';
const ROOF = '#4c5566';
const WALL = '#f0e8d4';
const WOOD = '#8a5f3c';
const STONE = '#a09a8c';
const GREEN = '#5e8156';

const shape = (g: G, fill: string | null, points: number[], line = 2.6): void => {
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  if (fill) (g.fillStyle = fill), g.fill();
  if (line) (g.lineWidth = line), (g.strokeStyle = INK), g.stroke();
};
const box = (g: G, fill: string, x: number, y: number, w: number, h: number, line = 2.6): void => shape(g, fill, [x, y, x + w, y, x + w, y + h, x, y + h], line);
const round = (g: G, fill: string, x: number, y: number, rx: number, ry = rx, line = 2.4): void => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 7);
  g.fillStyle = fill;
  g.fill();
  if (line) (g.lineWidth = line), (g.strokeStyle = INK), g.stroke();
};
const stroke = (g: G, paint: string, wide: number, points: number[]): void => {
  g.beginPath();
  for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.strokeStyle = paint;
  g.lineWidth = wide;
  g.stroke();
};
/** A tiled roof with turned-up eaves: the middle of its foot, half its width, and how high. */
const roof = (g: G, x: number, y: number, half: number, high: number, fill = ROOF): void => {
  g.beginPath();
  g.moveTo(x - half, y - 2);
  g.quadraticCurveTo(x - half * 0.55, y - high * 0.35, x - half * 0.42, y - high);
  g.lineTo(x + half * 0.42, y - high);
  g.quadraticCurveTo(x + half * 0.55, y - high * 0.35, x + half, y - 2);
  g.quadraticCurveTo(x, y + 3, x - half, y - 2);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 2.6;
  g.strokeStyle = INK;
  g.stroke();
};
/** A shrine gate: the middle of its foot, how high. */
const gate = (g: G, x: number, y: number, h: number, paint = RED, top = '#2c2524'): void => {
  const w = h * 0.42;
  const thick = h * 0.1;
  shape(g, paint, [x - w, y, x - w + thick * 1.1, y, x - w * 0.82 + thick * 0.5, y - h * 0.86, x - w * 0.82 - thick * 0.4, y - h * 0.86], 2);
  shape(g, paint, [x + w, y, x + w - thick * 1.1, y, x + w * 0.82 - thick * 0.5, y - h * 0.86, x + w * 0.82 + thick * 0.4, y - h * 0.86], 2);
  box(g, paint, x - w * 0.95, y - h * 0.7, w * 1.9, thick * 0.8, 2);
  shape(g, top, [x - w * 1.4, y - h, x, y - h * 0.95, x + w * 1.4, y - h, x + w * 1.28, y - h * 0.84, x - w * 1.28, y - h * 0.84], 2);
};
const pine = (g: G, x: number, y: number, s: number, fill = GREEN): void => shape(g, fill, [x, y - s * 2, x + s * 0.7, y, x - s * 0.7, y], 2);
const water = (g: G, y: number, from = 6, to = 94): void => {
  for (let i = 0; i < 2; i++) {
    g.beginPath();
    for (let x = from; x < to - 8; x += 16) (g.moveTo(x + i * 5, y + i * 7), g.quadraticCurveTo(x + 4 + i * 5, y - 5 + i * 7, x + 10 + i * 5, y + i * 7));
    g.strokeStyle = i ? '#f4f2e4' : '#3d7c93';
    g.lineWidth = 2.6;
    g.stroke();
  }
};

const DRAWN: Record<PlaceName, (g: G) => void> = {
  red_gate: (g) => gate(g, 50, 96, 84),
  old_pine: (g) => {
    box(g, STONE, 12, 78, 76, 18);
    stroke(g, WOOD, 8, [66, 78, 70, 52, 62, 30]);
    for (const [x, y, r] of [[52, 44, 17], [80, 40, 16], [64, 22, 20]]) round(g, GREEN, x, y, r, r * 0.6);
    gate(g, 34, 94, 38);
  },
  checkpoint: (g) => {
    for (const x of [6, 16, 78, 88]) box(g, '#5a4632', x, 58, 7, 38, 2);
    box(g, '#3e332c', 24, 40, 9, 56);
    box(g, '#3e332c', 67, 40, 9, 56);
    box(g, '#6d5540', 33, 56, 16, 40, 2);
    box(g, '#6d5540', 51, 56, 16, 40, 2);
    roof(g, 50, 42, 42, 20, '#4a4038');
  },
  thousand_gates: (g) => {
    shape(g, GREEN, [2, 96, 14, 46, 48, 6, 86, 36, 98, 96], 2.4);
    stroke(g, '#e8d9ac', 9, [58, 95, 34, 60, 47, 41, 66, 26]);
    for (const [x, y, h] of [[66, 27, 13], [47, 41, 19], [34, 60, 27], [58, 97, 46]]) gate(g, x, y, h, '#d8472f', '#d8472f');
  },
  stage_temple: (g) => {
    for (const [x, y, c] of [[14, 84, '#d9713c'], [86, 86, '#c8412f'], [30, 92, '#e09a43'], [72, 93, '#d9713c']] as const) round(g, c, x, y, 13);
    for (let x = 24; x <= 76; x += 10.4) stroke(g, WOOD, 3.4, [x, 58, x, 90]);
    for (const y of [68, 78]) stroke(g, WOOD, 3, [20, y, 80, y]);
    box(g, WOOD, 14, 52, 72, 7);
    box(g, WALL, 26, 36, 48, 16);
    roof(g, 50, 38, 42, 28, '#7a5a45');
  },
  red_bridge: (g) => {
    water(g, 84);
    g.beginPath();
    g.moveTo(4, 74);
    g.quadraticCurveTo(50, 32, 96, 74);
    g.lineTo(96, 82);
    g.quadraticCurveTo(50, 42, 4, 82);
    g.closePath();
    g.fillStyle = RED;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    g.stroke();
    for (const x of [10, 26, 42, 58, 74, 90]) stroke(g, '#8f2a1e', 4, [x, 74 - Math.sin((x / 100) * Math.PI) * 21, x, 57 - Math.sin((x / 100) * Math.PI) * 21]);
    g.beginPath();
    g.moveTo(8, 60);
    g.quadraticCurveTo(50, 20, 92, 60);
    g.strokeStyle = RED;
    g.lineWidth = 4;
    g.stroke();
  },
  gold_pavilion: (g) => {
    water(g, 88);
    box(g, WALL, 20, 64, 60, 20);
    roof(g, 50, 66, 40, 9, '#6d5a48');
    box(g, '#e8b93a', 24, 42, 52, 15);
    roof(g, 50, 44, 38, 10, '#6d5a48');
    box(g, '#e8b93a', 34, 24, 32, 11);
    roof(g, 50, 26, 28, 13, '#6d5a48');
  },
  waterfall: (g) => {
    shape(g, '#7d8a78', [2, 96, 12, 24, 34, 8, 62, 12, 70, 50, 74, 96]);
    shape(g, '#eef4f2', [30, 12, 44, 12, 48, 90, 28, 90], 2);
    for (const x of [34, 40]) stroke(g, '#8fc0c9', 2.2, [x, 18, x + 1, 86]);
    for (const [y, w] of [[92, 17], [78, 15], [64, 13]]) (box(g, RED, 78 - w * 0.5, y - 9, w, 9, 2), roof(g, 78, y - 8, w, 7));
  },
  hairpins: (g) => {
    shape(g, '#c9794a', [2, 96, 24, 34, 52, 8, 80, 36, 98, 96]);
    for (const [paint, w] of [[INK, 11], ['#f0dfb2', 7]] as const) {
      g.beginPath();
      g.moveTo(22, 94);
      g.bezierCurveTo(96, 90, 92, 72, 50, 74);
      g.bezierCurveTo(12, 76, 18, 58, 50, 57);
      g.bezierCurveTo(80, 55, 74, 42, 52, 42);
      g.bezierCurveTo(34, 42, 40, 28, 54, 26);
      g.strokeStyle = paint;
      g.lineWidth = w;
      g.stroke();
    }
    for (const [x, y] of [[26, 48], [80, 62], [68, 34]]) round(g, '#c8412f', x, y, 6);
  },
  thatch_village: (g) => {
    for (const [x, y, s] of [[70, 74, 0.7], [36, 96, 1]]) {
      box(g, WALL, x - 24 * s, y - 24 * s, 48 * s, 24 * s);
      box(g, '#4a382c', x - 7 * s, y - 18 * s, 14 * s, 18 * s, 2);
      shape(g, '#a88b5c', [x - 34 * s, y - 20 * s, x, y - 72 * s, x + 34 * s, y - 20 * s]);
      for (const d of [0.35, 0.6]) stroke(g, 'rgba(70,48,30,.6)', 2, [x - 34 * s * d, y - (72 - 52 * d) * s, x - 30 * s * d, y - 20 * s]);
    }
  },
  rice_steps: (g) => {
    for (let i = 0; i < 6; i++) {
      const [y, w] = [22 + i * 13, 24 + i * 5];
      g.beginPath();
      g.moveTo(50 - w, y);
      g.quadraticCurveTo(50, y + 16, 50 + w, y - 3);
      g.lineTo(50 + w + 3, y + 9);
      g.quadraticCurveTo(50, y + 28, 50 - w - 3, y + 12);
      g.closePath();
      g.fillStyle = i % 2 ? '#a9d0cc' : '#b9cf74';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 2.2;
      g.stroke();
    }
  },
  tea_hills: (g) => {
    shape(g, '#8fb05a', [2, 94, 14, 58, 40, 38, 66, 44, 90, 66, 98, 94]);
    for (let r = 0; r < 4; r++) {
      g.beginPath();
      g.moveTo(10 + r * 3, 88 - r * 11);
      g.quadraticCurveTo(46, 66 - r * 9, 90 - r * 5, 88 - r * 10);
      g.strokeStyle = '#55773a';
      g.lineWidth = 5;
      g.stroke();
    }
    shape(g, '#d8b571', [58, 36, 74, 24, 90, 36], 2.4);
  },
  vine_bridge: (g) => {
    shape(g, '#7d8a78', [0, 96, 0, 40, 18, 36, 26, 96]);
    shape(g, '#7d8a78', [100, 96, 100, 40, 82, 36, 74, 96]);
    water(g, 90, 28, 78);
    for (const [y, dip, w, c] of [[40, 34, 6, WOOD], [24, 34, 3.4, '#6b7a3c']] as const) {
      g.beginPath();
      g.moveTo(12, y);
      g.quadraticCurveTo(50, y + dip, 88, y);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
    for (let x = 20; x <= 80; x += 10) {
      const t = (x - 12) / 76;
      const y = 40 + 2 * t * (1 - t) * 34;
      stroke(g, '#6b7a3c', 2, [x, y, x, y - 16]);
    }
  },
  bamboo: (g) => {
    for (const [x, lean] of [[16, -3], [28, 2], [72, -2], [84, 4], [40, -1], [61, 1]]) {
      stroke(g, INK, 7.5, [x, 96, x + lean, 10]);
      stroke(g, '#86ad52', 4.6, [x, 96, x + lean, 10]);
      for (const y of [30, 52, 74]) stroke(g, INK, 1.8, [x - 3, y, x + 4, y]);
    }
    for (const [x, y] of [[14, 14], [34, 10], [54, 14], [74, 10], [88, 18]]) round(g, '#6f9a48', x, y, 13, 8, 2);
    shape(g, '#e2cf9c', [44, 96, 49, 56, 52, 56, 60, 96], 2);
  },
  white_castle: (g) => {
    shape(g, STONE, [8, 97, 18, 72, 82, 72, 92, 97]);
    for (const [y, half, high, wall] of [[72, 32, 13, 17], [54, 25, 12, 15], [38, 18, 13, 13]]) {
      box(g, '#fbf7ec', 50 - half * 0.84, y - wall, half * 1.68, wall);
      for (const x of [-0.45, 0, 0.45]) box(g, '#3e4552', 50 + half * x - 2, y - wall * 0.62, 4, 5, 0);
      roof(g, 50, y - wall + 3, half * 1.16, high);
    }
    shape(g, '#fbf7ec', [40, 56, 50, 44, 60, 56], 2.2);
  },
  arch_bridge: (g) => {
    water(g, 88);
    for (let i = 0; i < 4; i++) shape(g, STONE, [16 + i * 20, 66, 24 + i * 20, 66, 26 + i * 20, 86, 14 + i * 20, 86], 2);
    for (const [paint, w] of [[INK, 11], [WOOD, 7]] as const) {
      g.beginPath();
      for (let i = 0; i < 5; i++) (g.moveTo(1 + i * 19.6, 68), g.quadraticCurveTo(10.5 + i * 19.6, 42, 20.5 + i * 19.6, 68));
      g.strokeStyle = paint;
      g.lineWidth = w;
      g.stroke();
    }
  },
  pagoda: (g) => {
    stroke(g, INK, 3.4, [50, 20, 50, 2]);
    for (let i = 0; i < 5; i++) {
      const [y, half] = [96 - i * 16, 28 - i * 3];
      box(g, i % 2 ? WALL : RED, 50 - half * 0.56, y - 12, half * 1.12, 12, 2);
      roof(g, 50, y - 9, half, 9);
    }
  },
  bell_tower: (g) => {
    shape(g, WOOD, [32, 97, 38, 34, 62, 34, 68, 97]);
    for (const y of [54, 74]) stroke(g, INK, 2.2, [34, y, 66, y]);
    box(g, '#4a382c', 38, 26, 24, 15, 2);
    shape(g, '#b58a3a', [45, 40, 47, 29, 53, 29, 55, 40], 2);
    roof(g, 50, 28, 28, 18);
  },
  snow_mountain: (g) => {
    g.beginPath();
    g.moveTo(0, 96);
    g.quadraticCurveTo(34, 70, 43, 22);
    g.lineTo(57, 22);
    g.quadraticCurveTo(66, 70, 100, 96);
    g.closePath();
    g.fillStyle = '#7f9bb4';
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = INK;
    g.stroke();
    shape(g, '#fbf8f0', [43, 22, 57, 22, 63, 46, 58, 42, 54, 52, 50, 43, 45, 53, 41, 43, 36, 48], 0);
  },
  spring_field: (g) => {
    for (const x of [18, 80]) (box(g, WALL, x - 14, 48, 28, 20), roof(g, x, 50, 20, 13, '#7a5a45'));
    box(g, '#8fcfc4', 18, 64, 64, 32);
    for (const x of [28, 40, 52, 64]) box(g, WOOD, x, 64, 6, 30, 1.8);
    for (const x of [32, 50, 68]) {
      g.beginPath();
      g.moveTo(x, 58);
      g.bezierCurveTo(x - 12, 44, x + 12, 32, x, 14);
      g.strokeStyle = INK;
      g.lineWidth = 7.5;
      g.stroke();
      g.strokeStyle = '#fbf8f0';
      g.lineWidth = 4.4;
      g.stroke();
    }
  },
  monkey_pool: (g) => {
    for (const [x, y] of [[16, 76], [84, 76], [28, 90], [72, 90], [50, 94]]) round(g, STONE, x, y, 13, 9);
    round(g, '#8fcfc4', 50, 76, 34, 14);
    for (const [x, y, s] of [[36, 62, 1], [64, 64, 0.86]]) {
      round(g, '#a9927a', x, y + 8 * s, 13 * s, 13 * s);
      round(g, '#a9927a', x, y - 9 * s, 12 * s);
      round(g, '#e0846c', x, y - 7 * s, 7.4 * s, 8 * s, 1.4);
      for (const d of [-3, 3]) round(g, INK, x + d * s, y - 9 * s, 1.4, 1.4, 0);
      round(g, '#fbf8f0', x, y - 20 * s, 9 * s, 3.6 * s, 1.8);
    }
  },
  cherry_hill: (g) => {
    shape(g, '#9db676', [2, 96, 20, 58, 50, 40, 82, 58, 98, 96], 2.4);
    for (const [x, y, r] of [[22, 66, 14], [78, 66, 14], [50, 40, 18], [36, 54, 14], [66, 52, 15], [50, 70, 15], [28, 86, 12], [72, 87, 12]]) round(g, r > 14 ? '#f4c3ca' : '#eda9b6', x, y, r, r * 0.8, 2);
    stroke(g, WOOD, 4, [50, 92, 50, 80]);
  },
  sea_gate: (g) => {
    gate(g, 50, 84, 76);
    for (const x of [16, 84]) box(g, RED, x - 3, 52, 6, 32, 2);
    water(g, 86);
  },
  boat_houses: (g) => {
    for (const x of [18, 50, 82]) {
      box(g, '#a57c54', x - 13, 46, 26, 34);
      box(g, '#2f3d44', x - 8, 60, 16, 20, 2);
      shape(g, ROOF, [x - 18, 48, x, 24, x + 18, 48]);
    }
    shape(g, WOOD, [38, 80, 62, 80, 57, 89, 43, 89], 2);
    water(g, 88);
  },
  pine_islands: (g) => {
    for (const [x, y, s] of [[70, 50, 0.8], [26, 62, 0.9], [62, 86, 1.15]]) {
      shape(g, '#e6d9b8', [x - 22 * s, y, x - 15 * s, y - 13 * s, x + 14 * s, y - 14 * s, x + 23 * s, y], 2.2);
      for (const d of [-9, 1, 11]) round(g, GREEN, x + d * s, y - (19 + (d === 1 ? 6 : 0)) * s, 9 * s, 6 * s, 2);
    }
    water(g, 92);
  },
  rope_rocks: (g) => {
    shape(g, '#7b746a', [6, 88, 14, 44, 30, 16, 46, 40, 54, 88]);
    shape(g, '#8d857a', [66, 88, 72, 62, 80, 54, 90, 64, 95, 88]);
    g.beginPath();
    g.moveTo(41, 42);
    g.quadraticCurveTo(58, 72, 76, 62);
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.stroke();
    g.strokeStyle = '#e2c98a';
    g.lineWidth = 3.4;
    g.stroke();
    gate(g, 30, 19, 15);
    water(g, 88);
  },
  dunes: (g) => {
    shape(g, '#e6c786', [20, 80, 58, 30, 98, 84, 98, 94, 20, 94]);
    shape(g, '#cfa35f', [58, 30, 64, 62, 98, 84], 0);
    shape(g, '#efd69a', [2, 96, 32, 56, 74, 96]);
    shape(g, '#d9b06a', [32, 56, 38, 80, 74, 96], 0);
    for (const y of [84, 90]) stroke(g, 'rgba(120,80,36,.5)', 2, [14, y, 24, y - 3, 34, y]);
  },
};

/** Every stand-in, each on its own square with a pale edge that keeps it clear of what is under it. */
export function drawnSights(size = 200): Map<PlaceName, HTMLCanvasElement> {
  const out = new Map<PlaceName, HTMLCanvasElement>();
  for (const { name } of SIGHTS) {
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const g = canvas.getContext('2d')!;
    g.lineJoin = g.lineCap = 'round';
    g.setTransform(size / 108, 0, 0, size / 108, (size / 108) * 4, (size / 108) * 4);
    DRAWN[name](g);
    out.set(name, canvas);
  }
  return out;
}
