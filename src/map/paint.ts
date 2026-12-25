import { HILLS, RIVERS, SIGHTS, VALLEY, WAYS, coastAt, coastLine, districtAt, lineOf, smooth, type Spot } from './valley';

/**
 * The land of the map, painted: paper, sea, hills, woods, fields and rivers, in the manner of an old picture map that
 * looks straight down on the ground and from the side at whatever stands on it. No road, no name and no sight is on
 * it: those are drawn over it (draw.ts), so they stay sharp at any size and the land can be exchanged for a picture
 * that is painted properly. It is the same land each time.
 */
type G = CanvasRenderingContext2D;
export const INK = '#33261f';

export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function trace(g: G, line: Spot[]): void {
  line.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)));
}

/** What can be driven today, a little wider: nothing is made up inside it. */
export const TODAY = { x0: -378, x1: 378, z0: -288, z1: 468 };
const inside = (x: number, z: number, by: number): boolean => x > TODAY.x0 - by && x < TODAY.x1 + by && z > TODAY.z0 - by && z < TODAY.z1 + by;

/** One hill seen from the side, its foot at (x, z). */
function hill(g: G, x: number, z: number, wide: number, high: number, snow: boolean, roll: () => number): void {
  const half = wide / 2;
  const lean = (roll() - 0.5) * wide * 0.16;
  const line: Array<[number, number]> = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const up = Math.pow(Math.sin(t * Math.PI), 1.25) * (0.93 + roll() * 0.12);
    line.push([x - half + t * wide + lean * up, z - up * high]);
  }
  const path = () => {
    g.beginPath();
    line.forEach(([px, pz], i) => (i ? g.lineTo(px, pz) : g.moveTo(px, pz)));
  };
  const fill = g.createLinearGradient(0, z - high, 0, z);
  fill.addColorStop(0, snow ? '#7f94a0' : '#6f9079');
  fill.addColorStop(0.55, snow ? '#93a99f' : '#93ad7f');
  fill.addColorStop(1, 'rgba(190,196,140,0)');
  path();
  g.fillStyle = fill;
  g.fill();
  // The side away from the light.
  g.save();
  path();
  g.clip();
  g.fillStyle = 'rgba(48,66,72,.17)';
  g.beginPath();
  g.moveTo(x + lean, z - high * 1.1);
  g.lineTo(x + half * 1.1, z);
  g.lineTo(x + half * 0.18, z);
  g.lineTo(x + half * 0.26, z - high * 0.42);
  g.closePath();
  g.fill();
  if (snow) {
    g.fillStyle = '#f4f2ea';
    g.beginPath();
    g.moveTo(x - half, z - high * 1.2);
    g.lineTo(x + half, z - high * 1.2);
    for (let i = 0; i <= 8; i++) g.lineTo(x + half - (wide * i) / 8, z - high * (i % 2 ? 0.62 : 0.76));
    g.fill();
  }
  g.restore();
  path();
  g.strokeStyle = 'rgba(51,38,31,.72)';
  g.lineWidth = 4;
  g.stroke();
}

/** A tree a few metres high would not be seen: these stand for a wood. */
function tree(g: G, x: number, z: number, s: number, kind: 'pine' | 'round' | 'pink' | 'bamboo', roll: () => number): void {
  g.lineWidth = 2.2;
  g.strokeStyle = 'rgba(51,38,31,.62)';
  if (kind === 'bamboo') {
    g.strokeStyle = '#4f7a45';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, z);
    g.quadraticCurveTo(x, z - s * 1.4, x + s * 0.5, z - s * 1.9);
    g.stroke();
    g.fillStyle = 'rgba(126,164,84,.85)';
    g.beginPath();
    g.ellipse(x + s * 0.4, z - s * 1.6, s * 0.55, s * 0.36, 0.5, 0, 7);
    g.fill();
    return;
  }
  g.beginPath();
  if (kind === 'pine') {
    g.moveTo(x, z - s * 1.9);
    g.lineTo(x + s * 0.62, z);
    g.lineTo(x - s * 0.62, z);
    g.closePath();
    g.fillStyle = ['#4f7157', '#587b5a', '#496a57'][(roll() * 3) | 0];
  } else {
    g.arc(x, z - s * 0.6, s * 0.68, 0, 7);
    g.fillStyle = kind === 'pink' ? ['#eeb6bd', '#f4c9cc', '#e7a3b0'][(roll() * 3) | 0] : ['#7f9d58', '#8ca95f', '#73934f'][(roll() * 3) | 0];
  }
  g.fill();
  g.stroke();
}

/** Which roads have houses along them: from and to how far along (0 to 1), how thickly, and the colour of the roofs. */
const TILE = '#59677a';
const THATCH = '#a98a58';
const STREETS: Array<[string, number, number, number, string]> = [
  ["Merchants' street", 0, 1, 0.95, TILE], ['East gate street', 0, 0.8, 0.95, TILE], ['West gate street', 0, 0.8, 0.95, TILE], ["Dyers' street", 0, 1, 0.9, TILE], ['The castle avenue', 0, 0.9, 0.95, TILE], ['The moat ring', 0.02, 0.98, 0.5, TILE],
  ['The ring road', 0, 0.045, 0.85, TILE], ['The ring road', 0.93, 1, 0.85, TILE], ['Fish market street', 0, 1, 0.95, '#6f7f86'], ['The headland road', 0, 0.5, 0.45, '#6f7f86'],
  ['Steam lane', 0, 1, 0.95, '#7a5d4b'], ['The springs ring', 0.12, 0.6, 0.45, '#7a5d4b'], ['The dike road', 0.1, 0.32, 0.6, THATCH], ['Through the open barns', 0.1, 0.55, 0.5, THATCH], ['The tea road', 0.35, 0.95, 0.22, THATCH],
  ['The gate road', 0.4, 0.9, 0.4, '#7a5d4b'], ['The west highway', 0.2, 0.8, 0.3, THATCH], ['The east highway', 0.2, 0.9, 0.35, THATCH], ['The north highway', 0.1, 0.5, 0.35, THATCH], ['The river road', 0.1, 0.9, 0.25, THATCH], ['The cape road', 0.2, 0.7, 0.25, THATCH],
];
/** A house from the side, its foot at (x, z). */
function house(g: G, x: number, z: number, s: number, paint: string): void {
  g.strokeStyle = 'rgba(51,38,31,.8)';
  g.lineWidth = 1.9;
  g.fillStyle = '#f1e7cf';
  g.beginPath();
  g.rect(x - s * 0.8, z - s * 0.8, s * 1.6, s * 0.8);
  g.fill();
  g.stroke();
  g.fillStyle = paint;
  g.beginPath();
  g.moveTo(x - s * 1.12, z - s * 0.72);
  g.lineTo(x - s * 0.62, z - s * 1.55);
  g.lineTo(x + s * 0.62, z - s * 1.55);
  g.lineTo(x + s * 1.12, z - s * 0.72);
  g.closePath();
  g.fill();
  g.stroke();
}

/** A bank of cloud laid in flat rounded bars, as on a folding screen. */
function cloud(g: G, x: number, z: number, wide: number, roll: () => number, gold = true): void {
  const bars = 4;
  g.fillStyle = gold ? '#e9cf8f' : '#f3ead0';
  g.strokeStyle = 'rgba(150,108,44,.75)';
  g.lineWidth = 3.5;
  const path = new Path2D();
  for (let i = 0; i < bars; i++) {
    const w = wide * (0.55 + roll() * 0.45);
    const h = 44;
    path.roundRect(x - w / 2 + (roll() - 0.5) * wide * 0.36, z + (i - bars / 2) * h * 0.86, w, h, h / 2);
  }
  g.stroke(path);
  g.fill(path);
}

/**
 * Paint it, `size` pixels a side. `guide` leaves out what only the stand-in needs, for the picture that is shown to
 * whoever paints the real one.
 */
export function paintLand(size: number, guide = false): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = canvas.getContext('2d')!;
  const k = size / VALLEY.size;
  const roll = dice(1603);
  g.setTransform(k, 0, 0, k, -VALLEY.x0 * k, -VALLEY.z0 * k);
  g.lineJoin = g.lineCap = 'round';
  g.fillStyle = '#dccf9d';
  g.fillRect(VALLEY.x0, VALLEY.z0, VALLEY.size, VALLEY.size);

  // ---- The ground's colour: each district its own, run softly into the next.
  const cells = 30;
  const wash = Object.assign(document.createElement('canvas'), { width: cells, height: cells });
  const w = wash.getContext('2d')!;
  for (let i = 0; i < cells; i++) {
    for (let j = 0; j < cells; j++) {
      w.fillStyle = districtAt(VALLEY.x0 + ((i + 0.5) / cells) * VALLEY.size, VALLEY.z0 + ((j + 0.5) / cells) * VALLEY.size).tint;
      w.fillRect(i, j, 1, 1);
    }
  }
  g.globalAlpha = 0.72;
  g.imageSmoothingQuality = 'high';
  g.drawImage(wash, VALLEY.x0, VALLEY.z0, VALLEY.size, VALLEY.size);
  g.globalAlpha = 1;
  for (let i = 0; i < 900; i++) {
    g.fillStyle = roll() < 0.5 ? 'rgba(120,140,70,.06)' : 'rgba(250,240,200,.10)';
    g.beginPath();
    g.ellipse(VALLEY.x0 + roll() * VALLEY.size, VALLEY.z0 + roll() * VALLEY.size, 30 + roll() * 110, 16 + roll() * 40, 0, 0, 7);
    g.fill();
  }

  // ---- The sea, its shallows, and its waves.
  const shore = coastLine();
  const sea = (out: number) => {
    g.beginPath();
    trace(g, shore.map((p) => ({ x: p.x + out, z: p.z })));
    g.lineTo(VALLEY.x1 + 400, VALLEY.z1);
    g.lineTo(VALLEY.x1 + 400, VALLEY.z0);
    g.closePath();
  };
  sea(-16);
  g.fillStyle = '#efe0b4';
  g.fill();
  // ---- The rivers.
  for (const river of RIVERS) {
    const line = smooth(river.through);
    for (const [paint, more] of [['rgba(51,38,31,.7)', 7], ['#7db4bb', 0], ['rgba(244,246,232,.5)', -river.width * 0.82]] as const) {
      g.strokeStyle = paint;
      g.lineWidth = river.width + more;
      g.beginPath();
      trace(g, line);
      g.stroke();
    }
  }
  const deep = g.createLinearGradient(700, 0, VALLEY.x1, 0);
  deep.addColorStop(0, '#8fc0bd');
  deep.addColorStop(0.5, '#5f9fae');
  deep.addColorStop(1, '#3f7d97');
  sea(8);
  g.fillStyle = deep;
  g.fill();
  g.strokeStyle = 'rgba(51,38,31,.75)';
  g.lineWidth = 4;
  g.stroke();
  g.save();
  sea(8);
  g.clip();
  g.strokeStyle = 'rgba(248,246,230,.55)';
  for (const [out, wide] of [[30, 4], [58, 2.5], [90, 1.8]]) {
    g.lineWidth = wide;
    g.beginPath();
    trace(g, shore.map((p) => ({ x: p.x + out, z: p.z })));
    g.stroke();
  }
  g.strokeStyle = 'rgba(240,246,240,.34)';
  g.lineWidth = 2.4;
  for (let row = 0; row * 34 < VALLEY.size; row++) {
    const z = VALLEY.z0 + row * 34;
    for (let x = 700 + (row % 2) * 36; x < VALLEY.x1 + 40; x += 72) {
      if (x < coastAt(z) + 130 || Math.sin(x * 0.011 + z * 0.006) + Math.sin(z * 0.017) < 0.1) continue;
      g.beginPath();
      g.arc(x, z, 34, Math.PI * 1.15, Math.PI * 1.85);
      g.moveTo(x + 19, z - 9);
      g.arc(x, z, 21, Math.PI * 1.18, Math.PI * 1.82);
      g.stroke();
    }
  }
  g.restore();

  // ---- The fields: rice in steps, tea in rows, sand in waves, and squares of rice round the villages.
  const fields = (x0: number, z0: number, rows: number, wide: number, bend: number) => {
    for (let r = 0; r < rows; r++) {
      const z = z0 + r * 21;
      const w2 = wide * (0.72 + 0.28 * Math.sin((r / rows) * Math.PI + 0.4));
      g.beginPath();
      g.moveTo(x0 - w2 / 2, z);
      g.quadraticCurveTo(x0, z + bend, x0 + w2 / 2, z);
      g.lineTo(x0 + w2 / 2, z + 17);
      g.quadraticCurveTo(x0, z + bend + 17, x0 - w2 / 2, z + 17);
      g.closePath();
      g.fillStyle = r % 3 === 1 ? '#a9c9b2' : r % 3 ? '#b9cf74' : '#cbd98a';
      g.fill();
      g.strokeStyle = 'rgba(80,76,40,.6)';
      g.lineWidth = 2;
      g.stroke();
    }
  };
  fields(-1080, -310, 8, 210, 34);
  fields(-1330, -270, 9, 150, 26);
  g.lineWidth = 9;
  for (const [cx, cz] of [[-560, -640], [-450, -560], [-640, -590], [-480, -700]]) {
    for (let r = 0; r < 6; r++) {
      g.strokeStyle = r % 2 ? '#7ea052' : '#93b35c';
      g.beginPath();
      g.arc(cx, cz + 60, 26 + r * 12, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
    }
  }
  g.lineWidth = 3;
  for (let r = 0; r < 9; r++) {
    g.strokeStyle = r % 2 ? 'rgba(170,126,66,.5)' : 'rgba(255,244,206,.8)';
    g.beginPath();
    for (let x = 620; x <= 880; x += 20) g.lineTo(Math.min(x, coastAt(850 + r * 26) - 24), 850 + r * 26 + Math.sin(x * 0.035 + r) * 9);
    g.stroke();
  }
  for (const [cx, cz, n] of [[470, -170, 6], [540, 130, 5], [-520, 90, 5], [170, -480, 5], [180, 620, 5], [-180, 620, 5], [560, 470, 4], [-560, -330, 5], [330, -980, 4], [-200, -880, 0]] as const) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) {
        if (roll() < 0.16) continue;
        g.fillStyle = ['#b9cf74', '#cbd98a', '#a9c9b2', '#d8cf7e'][(roll() * 4) | 0];
        g.strokeStyle = 'rgba(80,76,40,.45)';
        g.lineWidth = 1.8;
        g.beginPath();
        g.rect(cx + (i - n / 2) * 32, cz + (j - 2) * 25, 29, 22);
        g.fill();
        g.stroke();
      }
    }
  }

  // ---- What stands up, from the back of the map to the front of it, so that the near hides the far.
  const roads = WAYS.flatMap((way) => lineOf(way).filter((_, i) => i % 3 === 0).map((p) => ({ ...p, room: way.width / 2 + 24 })));
  const waters = RIVERS.flatMap((river) => smooth(river.through, false, 25).map((p) => ({ ...p, room: river.width / 2 + 14 })));
  const kept = [...roads, ...waters];
  // (In squares, so that ten thousand trees need not each ask every road.)
  const grid = new Map<string, typeof kept>();
  const square = 100;
  for (const p of kept) {
    const key = `${Math.floor(p.x / square)},${Math.floor(p.z / square)}`;
    (grid.get(key) ?? grid.set(key, []).get(key)!).push(p);
  }
  const free = (x: number, z: number): boolean => {
    if (x > coastAt(z) - 34 || inside(x, z, 6)) return false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(`${Math.floor(x / square) + i},${Math.floor(z / square) + j}`) ?? []) if (Math.hypot(p.x - x, p.z - z) < p.room) return false;
    return !SIGHTS.some((s) => Math.abs(s.x - x) < s.wide * 0.4 && z > s.z - s.wide * 0.55 && z < s.z + s.wide * 0.34);
  };
  const things: Array<{ z: number; x?: number; draw: () => void }> = [];
  for (const h of HILLS) things.push({ z: h.z, draw: () => hill(g, h.x, h.z, h.wide, h.high, !!h.snow, roll) });
  const wood = (x: number, z: number, wide: number, deep_: number, many: number, kind: 'pine' | 'round' | 'pink' | 'bamboo', s: number) => {
    for (let i = 0; i < many; i++) {
      const a = roll() * Math.PI * 2;
      const r = Math.sqrt(roll());
      const [px, pz] = [x + Math.cos(a) * r * wide, z + Math.sin(a) * r * deep_];
      const big = s * (0.8 + roll() * 0.45);
      if (free(px, pz)) things.push({ z: pz, x: px, draw: () => tree(g, px, pz, big, kind, roll) });
    }
  };
  wood(-1020, 560, 330, 420, 330, 'pine', 20);
  wood(-620, 560, 150, 330, 130, 'pine', 20);
  wood(-450, 1040, 330, 170, 130, 'round', 19);
  wood(-1240, 980, 260, 230, 110, 'pine', 20);
  wood(-1330, 60, 170, 260, 90, 'pine', 19);
  wood(-545, -140, 130, 110, 210, 'bamboo', 19);
  wood(-1290, -600, 180, 200, 80, 'pine', 19);
  wood(-1060, -1330, 330, 260, 150, 'pine', 18);
  wood(-560, -1330, 200, 190, 90, 'pine', 18);
  wood(560, -1290, 170, 150, 190, 'pink', 19);
  wood(790, -1370, 120, 150, 40, 'round', 18);
  wood(-430, -1390, 110, 110, 40, 'pine', 17);
  wood(320, 1050, 300, 180, 90, 'round', 19);
  wood(480, 560, 170, 170, 80, 'round', 18);
  wood(-440, 600, 140, 170, 60, 'pine', 18);
  wood(560, -360, 170, 130, 70, 'round', 18);
  wood(-330, -800, 170, 80, 50, 'round', 17);
  wood(360, -740, 160, 80, 40, 'round', 17);
  wood(0, 0, 1400, 1400, 260, 'round', 16);
  // Rows of houses along the streets of each town, whatever the roads leave room for.
  const built: Spot[] = [];
  for (const [name, from, to, gap, paint] of STREETS) {
    const way = WAYS.find((w) => w.name === name)!;
    const line = lineOf(way);
    for (let i = Math.round(from * (line.length - 1)); i < to * (line.length - 1); i++) {
      const [p, q] = [line[i], line[Math.min(line.length - 1, i + 1)]];
      const long = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      for (const row of [1, 2]) {
        for (const side of [-1, 1]) {
          if (roll() > gap / row) continue;
          const out = side * (way.width / 2 + 4 + row * 19);
          const [x, z] = [p.x - ((q.z - p.z) / long) * out, p.z + ((q.x - p.x) / long) * out + 7];
          if (x > coastAt(z) - 26 || inside(x, z, 10) || built.some((b) => Math.abs(b.x - x) < 25 && Math.abs(b.z - z) < 21)) continue;
          if (roads.some((r) => Math.hypot(r.x - x, r.z - 7 - z + 7) < r.room - 7) || SIGHTS.some((t) => Math.abs(t.x - x) < t.wide * 0.4 && z > t.z - t.wide * 0.6 && z < t.z + t.wide * 0.42)) continue;
          built.push({ x, z });
          things.push({ z, draw: () => house(g, x, z, 10 + roll() * 3, paint) });
        }
      }
    }
  }
  const crowded = (t: { z: number; x?: number }) => t.x !== undefined && built.some((b) => Math.abs(b.x - t.x!) < 24 && t.z > b.z - 26 && t.z < b.z + 24);
  for (let i = things.length - 1; i >= 0; i--) if (crowded(things[i])) things.splice(i, 1);
  things.sort((a, b) => a.z - b.z).forEach((thing) => thing.draw());
  if (guide) return canvas;

  // ---- Gold cloud along the edges: the valley goes on, and the map does not.
  for (let i = 0; i < 9; i++) cloud(g, VALLEY.x0 + 90 + i * 350, VALLEY.z1 - 6, 430, roll);
  for (let i = 0; i < 6; i++) cloud(g, VALLEY.x0 + (i % 2) * 40, VALLEY.z0 + 520 + i * 460, 300, roll);
  for (let i = 0; i < 8; i++) cloud(g, VALLEY.x0 + 460 + i * 370, VALLEY.z0 + 4, 380, roll);
  for (let i = 0; i < 6; i++) cloud(g, VALLEY.x1 - (i % 2) * 40, VALLEY.z0 + 300 + i * 500, 300, roll);
  return canvas;
}
