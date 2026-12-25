import { HILLS, ISLAND, KEEP, LAKES, RIVERS, SIGHTS, SQUARES, VALLEY, WAYS, coastAt, coastLine, districtAt, lineOf, smooth, type Spot } from './valley';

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

/** Which roads outside the city have houses along them: from and to how far along (0 to 1), how thickly, and the colour of the roofs. The city's streets all have. */
const TILE = '#59677a';
const THATCH = '#a98a58';
const INN = '#7a5d4b';
const STREETS: Array<[string, number, number, number, string]> = [
  ['The headland road', 0.02, 0.4, 0.45, '#6f7f86'], ['Steam Street', 0, 1, 0.9, INN], ['The springs ring', 0, 0.9, 0.45, INN], ['The terrace sweep', 0.12, 0.42, 0.45, THATCH], ['Through the open barns', 0.1, 0.8, 0.5, THATCH],
  ['The gate road', 0.5, 1, 0.3, INN], ['The west highway', 0.6, 0.85, 0.4, THATCH], ['The east highway', 0.35, 0.9, 0.3, THATCH], ['The river road', 0.3, 0.7, 0.35, THATCH], ['The great avenue', 0, 0.2, 0.95, TILE],
  ['The west fields road', 0.42, 0.56, 0.5, THATCH],
];
/** Whether a place is inside this ring. */
function within(ring: Spot[], x: number, z: number): boolean {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) is = !is;
  }
  return is;
}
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
  const cells = 45;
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
  for (let i = 0; i < 1900; i++) {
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
  // ---- The rivers, the canal and the moats.
  const wet = (line: Spot[], width: number) => {
    for (const [paint, more] of [['rgba(51,38,31,.7)', 7], ['#7db4bb', 0], ['rgba(244,246,232,.5)', -width * 0.86]] as const) {
      g.strokeStyle = paint;
      g.lineWidth = width + more;
      g.beginPath();
      trace(g, line);
      g.stroke();
    }
  };
  for (const lake of LAKES) {
    const ring = smooth([...lake.ring, lake.ring[0]], true);
    g.beginPath();
    trace(g, ring);
    g.closePath();
    g.strokeStyle = 'rgba(51,38,31,.7)';
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = '#8cc0c6';
    g.fill();
    // The mountain, upside down in it.
    g.save();
    g.clip();
    const far = SIGHTS.find((s) => s.name === 'snow_mountain')!.x;
    g.fillStyle = 'rgba(84,118,158,.55)';
    g.beginPath();
    g.moveTo(far - 330, -1140);
    g.quadraticCurveTo(far - 90, -1090, far - 36, -960);
    g.lineTo(far + 36, -960);
    g.quadraticCurveTo(far + 90, -1090, far + 330, -1140);
    g.fill();
    g.fillStyle = 'rgba(250,250,244,.8)';
    g.beginPath();
    g.moveTo(far - 62, -1010);
    g.lineTo(far - 36, -955);
    g.lineTo(far + 36, -955);
    g.lineTo(far + 62, -1010);
    g.lineTo(far + 26, -990);
    g.lineTo(far, -1014);
    g.lineTo(far - 26, -990);
    g.fill();
    g.strokeStyle = 'rgba(244,246,232,.6)';
    g.lineWidth = 3;
    for (let z = -1100; z < -930; z += 24) {
      g.beginPath();
      g.moveTo(far - 260 + (z % 7) * 14, z);
      g.lineTo(far - 90 + (z % 5) * 20, z);
      g.moveTo(far + 80 + (z % 6) * 12, z + 9);
      g.lineTo(far + 230 + (z % 4) * 16, z + 9);
      g.stroke();
    }
    g.restore();
  }
  for (const river of RIVERS) wet(smooth(river.through), river.width);
  const round = (r: number) => Array.from({ length: 73 }, (_, i) => ({ x: KEEP.x + Math.cos((i * Math.PI) / 36) * r, z: KEEP.z + Math.sin((i * Math.PI) / 36) * r }));
  g.fillStyle = '#b9c48a';
  g.beginPath();
  g.arc(KEEP.x, KEEP.z, KEEP.outer - 22, 0, 7);
  g.fill();
  wet(round(KEEP.outer - 34), 30);
  wet(round(KEEP.inner - 26), 24);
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

  // ---- The island made by hand, and the quays.
  g.beginPath();
  for (const [x, z] of ISLAND) g.lineTo(x, z);
  g.closePath();
  g.fillStyle = '#e6d3a8';
  g.strokeStyle = 'rgba(51,38,31,.8)';
  g.lineWidth = 9;
  g.stroke();
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = '#8a6a48';
  for (let z = -1160; z < -560; z += 62) {
    if (Math.abs(z + 975) < 40 || Math.abs(z + 600) < 30) continue;
    g.beginPath();
    g.moveTo(coastAt(z) - 4, z);
    g.lineTo(coastAt(z) + 46, z);
    g.stroke();
  }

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
  fields(-1530, -200, 7, 200, 30);
  fields(-1535, 0, 4, 230, 30);
  fields(-1530, -400, 6, 150, 26);
  g.lineWidth = 9;
  for (const [cx, cz] of [[-1225, -180], [-1225, -80], [-1200, -20]]) {
    for (let r = 0; r < 5; r++) {
      g.strokeStyle = r % 2 ? '#7ea052' : '#93b35c';
      g.beginPath();
      g.arc(cx, cz + 60, 20 + r * 11, Math.PI * 1.12, Math.PI * 1.88);
      g.stroke();
    }
  }
  g.lineWidth = 3;
  for (let r = 0; r < 9; r++) {
    g.strokeStyle = r % 2 ? 'rgba(170,126,66,.5)' : 'rgba(255,244,206,.8)';
    g.beginPath();
    for (let x = 800; x <= 1190; x += 20) g.lineTo(Math.min(x, coastAt(1390 + r * 26) - 24), 1390 + r * 26 + Math.sin(x * 0.035 + r) * 9);
    g.stroke();
  }
  for (const [cx, cz, n] of [[620, 150, 6], [780, -60, 4], [-620, -90, 4], [-760, 160, 6], [-560, 160, 4], [170, 600, 6], [-180, 600, 5], [560, 420, 5], [560, 540, 4], [-560, 560, 5], [500, -250, 5], [-420, -250, 5], [-600, -250, 4], [-340, 540, 3], [860, 200, 3]] as const) {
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
  const roads = WAYS.flatMap((way) => lineOf(way).filter((_, i) => i % 4 === 0).map((p) => ({ ...p, room: way.width / 2 + 24 })));
  const lakes = LAKES.map((lake) => smooth([...lake.ring, lake.ring[0]], true));
  const waters = RIVERS.flatMap((river) => smooth(river.through, false, 25).map((p) => ({ ...p, room: river.width / 2 + 14 })));
  const kept = [...roads, ...waters];
  // (In squares, so that ten thousand trees need not each ask every road.)
  const grid = new Map<string, typeof kept>();
  const square = 100;
  for (const p of kept) {
    const key = `${Math.floor(p.x / square)},${Math.floor(p.z / square)}`;
    (grid.get(key) ?? grid.set(key, []).get(key)!).push(p);
  }
  const walls = lineOf(WAYS[0]);
  const free = (x: number, z: number): boolean => {
    if (lakes.some((ring) => within(ring, x, z)) || x > coastAt(z) - 34 || inside(x, z, 6) || (within(walls, x, z) && !((x - 628) ** 2 + (z + 1470) ** 2 < 150 ** 2 || (x - KEEP.x) ** 2 + (z - KEEP.z) ** 2 < (KEEP.outer - 60) ** 2))) return false;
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
  wood(-1510, 760, 350, 420, 420, 'pine', 20);
  wood(-960, 720, 130, 330, 130, 'pine', 20);
  wood(-2130, 560, 420, 380, 420, 'pine', 21);
  wood(-1900, 1500, 520, 300, 330, 'pine', 21);
  wood(-900, 1600, 420, 220, 230, 'pine', 20);
  wood(-200, 1440, 190, 140, 190, 'round', 18);
  wood(-585, -180, 120, 95, 230, 'bamboo', 19);
  wood(-1900, -600, 330, 130, 150, 'pine', 19);
  wood(-2150, -200, 330, 260, 120, 'pine', 19);
  wood(-950, -1230, 330, 370, 230, 'pine', 18);
  wood(-780, -1480, 160, 190, 110, 'pine', 18);
  wood(-1330, -1350, 190, 330, 150, 'pine', 18);
  wood(-2380, -1500, 170, 420, 200, 'pine', 19);
  wood(-1800, -2230, 560, 160, 170, 'pine', 18);
  wood(-1950, -1160, 560, 60, 90, 'pine', 17);
  wood(-800, -1900, 330, 150, 60, 'pine', 18);
  wood(700, -1900, 260, 170, 110, 'pine', 18);
  wood(628, -1470, 150, 130, 230, 'pink', 18);
  wood(KEEP.x, KEEP.z, 270, 270, 210, 'pine', 14);
  wood(KEEP.x, KEEP.z, 270, 270, 70, 'pink', 14);
  wood(400, 1660, 380, 190, 190, 'round', 19);
  wood(720, 850, 230, 200, 130, 'round', 18);
  wood(620, -170, 140, 100, 70, 'round', 18);
  wood(-790, 430, 130, 150, 60, 'round', 18);
  wood(1280, 880, 90, 110, 40, 'pine', 18);
  wood(0, 300, 1900, 1500, 420, 'round', 16);
  // Rows of houses along the streets of each town, whatever the roads leave room for.
  const plots = new Map<string, Spot[]>();
  const beside = (x: number, z: number, wide: number, deep: number): boolean => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of plots.get(`${Math.floor(x / 50) + i},${Math.floor(z / 50) + j}`) ?? []) if (Math.abs(b.x - x) < wide && Math.abs(b.z - z) < deep) return true;
    return false;
  };
  const onRoad = (x: number, z: number): boolean => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(`${Math.floor(x / square) + i},${Math.floor(z / square) + j}`) ?? []) if (Math.hypot(p.x - x, p.z - (z - 7)) < p.room - 12) return true;
    return false;
  };
  const rows: typeof STREETS = [...WAYS.filter((way) => way.city && way.name !== 'The great avenue').map((way): (typeof STREETS)[number] => [way.name, 0, 1, 1, TILE]), ['The great avenue', 0.55, 1, 1, TILE], ['The great ring', 0, 1, 0.8, TILE], ...STREETS];
  for (const [name, from, to, gap, paint] of rows) {
    const city = gap >= 0.8 && paint === TILE;
    const way = WAYS.find((w) => w.name === name)!;
    const line = lineOf(way);
    for (let i = Math.round(from * (line.length - 1)); i < to * (line.length - 1); i++) {
      const [p, q] = [line[i], line[Math.min(line.length - 1, i + 1)]];
      const long = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      for (const row of city ? [1, 2, 3] : [1, 2]) {
        for (const side of [-1, 1]) {
          if (roll() > (city ? gap : gap / row)) continue;
          const out = side * (way.width / 2 + 1 + row * (city ? 20 : 19));
          const [x, z] = [p.x - ((q.z - p.z) / long) * out, p.z + ((q.x - p.x) / long) * out + 7];
          if ((x > coastAt(z) - 26 && !within(ISLAND.map(([ix, iz]) => ({ x: ix, z: iz })), x, z)) || inside(x, z, 10) || beside(x, z, city ? 23 : 25, 20)) continue;
          if (onRoad(x, z) || Math.hypot(x - KEEP.x, z - KEEP.z) < KEEP.outer - 4 || (x - 628) ** 2 + (z + 1470) ** 2 < 125 ** 2) continue;
          if (SQUARES.some((t) => Math.abs(t.x - x) < t.wide / 2 + 12 && z > t.z - t.deep / 2 && z < t.z + t.deep / 2 + 18)) continue;
          if (SIGHTS.some((t) => Math.abs(t.x - x) < t.wide * 0.4 && z > t.z - t.wide * 0.6 && z < t.z + t.wide * 0.42)) continue;
          const plot = `${Math.floor(x / 50)},${Math.floor(z / 50)}`;
          (plots.get(plot) ?? plots.set(plot, []).get(plot)!).push({ x, z });
          things.push({ z, draw: () => house(g, x, z, city ? 8.6 + roll() * 2.4 : 10 + roll() * 3, city && roll() < 0.18 ? '#7b6152' : paint) });
        }
      }
    }
  }
  const crowded = (t: { z: number; x?: number }) => t.x !== undefined && beside(t.x, t.z, 24, 25);
  for (let i = things.length - 1; i >= 0; i--) if (crowded(things[i])) things.splice(i, 1);
  things.sort((a, b) => a.z - b.z).forEach((thing) => thing.draw());
  if (guide) return canvas;

  // ---- Gold cloud along the edges: the valley goes on, and the map does not.
  for (let i = 0; i < 12; i++) cloud(g, VALLEY.x0 + 90 + i * 400, VALLEY.z1 - 14, 480, roll);
  for (let i = 0; i < 8; i++) cloud(g, VALLEY.x0 - 20 + (i % 2) * 40, VALLEY.z0 + 260 + i * 560, 280, roll);
  for (let i = 0; i < 12; i++) cloud(g, VALLEY.x0 + 120 + i * 400, VALLEY.z0 + 2, 460, roll);
  for (let i = 0; i < 8; i++) cloud(g, VALLEY.x1 + 20 - (i % 2) * 40, VALLEY.z0 + 380 + i * 560, 280, roll);
  return canvas;
}
