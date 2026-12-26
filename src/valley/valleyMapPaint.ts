import { KEEP, SIGHTS, VIEWS, type WayKind } from '../map/valley';
import { atOnce, drawn, type Work } from './paceWork';
import type { ValleyLand, ValleyRoad } from './valleyLand';

/**
 * How the valley's maps are painted, from the land as it is driven and not from the plan: if a road lies elsewhere than
 * it should, the map shows it. The ground is a small picture made once; water and roads are lines laid over it, so they
 * stay sharp however near one looks.
 */
type G = CanvasRenderingContext2D;
export const INK = '#33261f';
export const PAPER = '#d9cfa6';
export const WATER = '#86aebb';
const FILL: Record<WayKind, string> = { highway: '#f0b04a', road: '#fff6dc', street: '#fff6dc', cut: '#c8412f' };
/** No road is drawn thinner than this, pixels of the page. */
const LEAST: Record<WayKind, number> = { highway: 3, road: 1.9, street: 1.2, cut: 1.7 };
/** Only its own metres are written of a road, and not each road's own path: a map is drawn again with every move of a finger. */
interface Lines {
  kind: WayKind;
  width: number;
  path: Path2D;
}
export interface MapInk {
  ground: HTMLCanvasElement | ImageBitmap;
  roads: Lines[];
  rivers: Array<{ width: number; path: Path2D }>;
  lake: Path2D;
}

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const LOW = rgb('#d3cf98');
const HIGH = rgb('#a9b58a');
const WOOD = rgb('#7f9d6b');
const SAND = rgb('#eadfb4');
const BARE = rgb('#b3aa98');
const FIELD = rgb('#cbd58d');
const SNOW = rgb('#f3f3ee');
const SEA_NEAR = rgb('#9cc3c6');
const SEA_FAR = rgb('#6f9db2');
const MOAT = rgb(WATER);
const LIT = rgb('#fffcec');
const SHADE = rgb('#3a3e4e');

/** What grows on the ground as one colour with its share (each colour times its share, then the share), at the size the land has it. */
function* covers(land: ValleyLand): Work<{ tint: Float32Array; count: number; step: number }> {
  const layers = ([['field', FIELD, 0.8], ['wood', WOOD, 0.85], ['bare', BARE, 0.8], ['sand', SAND, 1]] as const).map(([name, colour, most]) => ({ share: land.coverGrid(name).share, colour, most: most / 255 }));
  const { count, step } = land.coverGrid('wood');
  const tint = new Float32Array(count * count * 4);
  for (const { share, colour, most } of layers) {
    const some = (from: number, to: number) => {
      for (let k = from, p = from * 4; k < to; k++, p += 4) {
        const t = share[k] * most;
        if (!t) continue;
        for (let q = 0; q < 3; q++) tint[p + q] += (colour[q] - tint[p + q]) * t;
        tint[p + 3] += (1 - tint[p + 3]) * t;
      }
    };
    for (let from = 0; from < share.length; from += 64 * count) {
      some(from, from + 64 * count);
      yield;
    }
  }
  return { tint, count, step };
}

/** The ground, a pixel to each square of the land: its colours, and a light from the north-west that shows the hills. (Nearly a million of them, at the start, on a phone: so it is written out plainly, with nothing made on the way.) */
function* paintGround(land: ValleyLand): Work<HTMLCanvasElement> {
  const n = land.count;
  const h = land.heights;
  const { sea, moat, step, x0, z0 } = land;
  const canvas = Object.assign(document.createElement('canvas'), { width: n, height: n });
  const g = canvas.getContext('2d')!;
  const picture = g.createImageData(n, n);
  const to = picture.data;
  yield;
  const { tint, count: m, step: wide } = yield* covers(land);
  const per = step / wide;
  // (The colour by height alone, a metre at a time from the town's level up: with snow on the heights, and after that without. It only lies in the north.)
  const byHeight = new Float32Array(2 * 600 * 3);
  for (let y = 0; y < 600; y++) {
    const [up, snow] = [Math.min(1, y / 160), Math.min(1, Math.max(0, (y - 210) / 80))];
    for (let q = 0; q < 3; q++) {
      byHeight[1800 + y * 3 + q] = LOW[q] + (HIGH[q] - LOW[q]) * up;
      byHeight[y * 3 + q] = byHeight[1800 + y * 3 + q] * (1 - snow) + SNOW[q] * snow;
    }
  }
  const line = (j: number) => {
    const gj = Math.min(m - 1.001, j * per);
    const row = Math.floor(gj) * m;
    const v = gj - Math.floor(gj);
    const above = j ? n : 0;
    const snows = z0 + j * step < -500;
    const byKeep = Math.abs(z0 + j * step - KEEP.z) < 312;
    for (let i = 0, k = j * n; i < n; i++, k++) {
      const high = h[k];
      const p = k * 4;
      to[p + 3] = 255;
      if (high < sea) {
        const deep = Math.min(1, (sea - high) / 9);
        for (let q = 0; q < 3; q++) to[p + q] = SEA_NEAR[q] + (SEA_FAR[q] - SEA_NEAR[q]) * deep;
        continue;
      }
      if (byKeep && high < moat && Math.abs(x0 + i * step - KEEP.x) < 312) {
        for (let q = 0; q < 3; q++) to[p + q] = MOAT[q];
        continue;
      }
      const gi = Math.min(m - 1.001, i * per);
      const u = gi - Math.floor(gi);
      const c = (row + Math.floor(gi)) * 4;
      const d = c + m * 4;
      const [a00, a10, a01, a11] = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
      // (Snow lies on what grows there.)
      const left = 1 - (tint[c + 3] * a00 + tint[c + 7] * a10 + tint[d + 3] * a01 + tint[d + 7] * a11) * (high > 250 && snows ? 0 : 1);
      const y = Math.min(599, Math.max(0, high | 0)) * 3 + (snows ? 0 : 1800);
      // (Rising to the south-east is turned to the light.)
      const light = Math.max(-0.34, Math.min(0.2, ((high - h[i ? k - 1 : k] + (high - h[k - above])) / step) * 0.42));
      for (let q = 0; q < 3; q++) {
        const grows = left < 1 ? tint[c + q] * a00 + tint[c + 4 + q] * a10 + tint[d + q] * a01 + tint[d + 4 + q] * a11 : 0;
        const colour = byHeight[y + q] * left + grows;
        to[p + q] = light > 0 ? colour + (LIT[q] - colour) * light : colour + (colour - SHADE[q]) * light;
      }
    }
  };
  for (let j = 0; j < n; j++) {
    line(j);
    if (j % 16 === 15) yield;
  }
  g.putImageData(picture, 0, 0);
  yield;
  // Where the houses are: a warm ground under the streets that have them.
  g.setTransform(1 / land.step, 0, 0, 1 / land.step, -land.x0 / land.step, -land.z0 / land.step);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = 'rgba(214,176,146,.5)';
  g.lineWidth = 46;
  const built = new Path2D();
  for (const road of land.roads) if (road.city) trace(built, road.x, road.z);
  g.stroke(built);
  drawn(canvas);
  yield;
  return canvas;
}

function trace(path: Path2D, x: Float32Array, z: Float32Array): void {
  for (let i = 0; i < x.length; i++) i ? path.lineTo(x[i], z[i]) : path.moveTo(x[i], z[i]);
}

/** What of the maps is painted beside the page (helper.ts): the ground, and the sheet of the small map. */
export interface MapSent {
  ground: ImageBitmap;
  sheet: ImageBitmap;
}
/** `painted`: the ground, if a helper has painted it. */
export function* makeInk(land: ValleyLand, painted?: ImageBitmap): Work<MapInk> {
  const roads = new Map<string, Lines>();
  for (const road of land.roads) {
    const key = `${road.kind} ${road.width}`;
    let lines = roads.get(key);
    if (!lines) roads.set(key, (lines = { kind: road.kind, width: road.width, path: new Path2D() }));
    trace(lines.path, road.x, road.z);
  }
  const lake = new Path2D();
  trace(lake, land.lakeRing.x, land.lakeRing.z);
  const rivers = land.rivers.map((river) => {
    const path = new Path2D();
    trace(path, river.x, river.z);
    return { width: river.width, path };
  });
  yield;
  return { ground: painted ?? (yield* paintGround(land)), roads: [...roads.values()], rivers, lake };
}

/** The whole map with no words on it. The canvas is already set to metres; `scale` is the page's pixels to a metre. */
export function drawLand(g: G, land: ValleyLand, ink: MapInk, scale: number): void {
  drawGround(g, land, ink);
  atOnce(drawLines(g, ink, scale));
}
function drawGround(g: G, land: ValleyLand, ink: MapInk): void {
  const half = land.step / 2;
  g.drawImage(ink.ground, land.x0 - half, land.z0 - half, land.count * land.step, land.count * land.step);
}
function* drawLines(g: G, ink: MapInk, scale: number): Work<void> {
  g.lineJoin = g.lineCap = 'round';
  g.fillStyle = g.strokeStyle = WATER;
  g.fill(ink.lake);
  for (const river of ink.rivers) {
    g.lineWidth = Math.max(river.width * 0.8, 1.6 / scale);
    g.stroke(river.path);
  }
  yield;
  const edge = Math.max(3, 1.3 / scale);
  for (const pass of ['edge', 'fill'] as const) {
    for (const kind of ['street', 'road', 'highway'] as const) {
      for (const lines of ink.roads) {
        if (lines.kind !== kind) continue;
        g.lineWidth = Math.max(lines.width, LEAST[kind] / scale) + (pass === 'edge' ? edge : 0);
        // (Far off, the ink round the narrow streets would be all there is to see of the city.)
        g.strokeStyle = pass === 'fill' ? FILL[kind] : kind === 'street' && scale < 0.16 ? 'rgba(51,38,31,.35)' : INK;
        g.stroke(lines.path);
        yield;
      }
    }
  }
  g.lineCap = 'butt';
  const dash = Math.max(14, 4 / scale);
  g.setLineDash([dash, dash * 0.6]);
  g.strokeStyle = FILL.cut;
  for (const lines of ink.roads) {
    if (lines.kind !== 'cut') continue;
    g.lineWidth = Math.max(lines.width, LEAST.cut / scale);
    g.stroke(lines.path);
    yield;
  }
  g.setLineDash([]);
}

export const SIGHT_PAINT = '#7a4fa0';
export const LOOKOUT_PAINT = '#1f6f8f';
/** A sight's mark is round and a lookout's a pointed one. In whatever units the canvas is set to. */
export function drawDot(g: G, x: number, z: number, r: number, lookout: boolean): void {
  g.beginPath();
  if (lookout) {
    g.moveTo(x, z - r * 1.25);
    g.lineTo(x + r * 1.15, z + r * 0.85);
    g.lineTo(x - r * 1.15, z + r * 0.85);
    g.closePath();
  } else g.arc(x, z, r, 0, 7);
  g.lineJoin = 'round';
  g.lineWidth = r * 0.75;
  g.strokeStyle = '#fffaf0';
  g.stroke();
  g.fillStyle = lookout ? LOOKOUT_PAINT : SIGHT_PAINT;
  g.fill();
}

/** A secret that has been found: a small square on its corner. And a lookout that has not been: its mark is only an outline, and has no name. */
export const SECRET_PAINT = '#4c7a45';
export function drawFound(g: G, x: number, z: number, r: number): void {
  g.beginPath();
  for (const [a, b] of [[0, -1.2], [1.2, 0], [0, 1.2], [-1.2, 0]]) g.lineTo(x + a * r, z + b * r);
  g.closePath();
  g.lineJoin = 'round';
  g.lineWidth = r * 0.75;
  g.strokeStyle = '#fffaf0';
  g.stroke();
  g.fillStyle = SECRET_PAINT;
  g.fill();
}
export function drawUnfound(g: G, x: number, z: number, r: number): void {
  g.beginPath();
  for (const [a, b] of [[0, -1.25], [1.15, 0.85], [-1.15, 0.85]]) g.lineTo(x + a * r, z + b * r);
  g.closePath();
  g.lineJoin = 'round';
  g.fillStyle = 'rgba(255,250,240,.8)';
  g.fill();
  g.lineWidth = Math.max(1.3, r * 0.32);
  g.strokeStyle = LOOKOUT_PAINT;
  g.stroke();
}
/** A way by road, laid over the roads and under every mark. The canvas is set to metres; `scale` is the page's pixels to one. */
export function drawWay(g: G, way: { x: ArrayLike<number>; z: ArrayLike<number> }, paint: string, scale: number, edge = '#fffaf0'): void {
  const path = new Path2D();
  for (let i = 0; i < way.x.length; i++) path.lineTo(way.x[i], way.z[i]);
  g.lineJoin = g.lineCap = 'round';
  for (const [wide, colour] of [[9, INK], [6.6, edge], [4, paint]] as const) {
    g.lineWidth = wide / scale;
    g.strokeStyle = colour;
    g.stroke(path);
  }
  g.lineCap = 'butt';
}

/** The place he has marked himself. */
export const AIM_PAINT = '#1d62b0';
export const GOAL_PAINT = '#e9573c';
/** The same for a load that waits to be taken. */
export const WAITS_PAINT = '#f0b04a';
/** Where a load goes, or waits: a kite, as the one that flies there, with its middle on the place. For the small map as a drawing of the page's own, and for the large one. */
export const goalSvg = (paint: string): string => `<svg viewBox="-12 -12 24 24" width="24" height="24"><path d="M0-8 6.4 0 0 8-6.4 0Z" fill="${paint}" stroke="${INK}" stroke-width="5.4" stroke-linejoin="round" paint-order="stroke"/><path d="M0-8 6.4 0 0 8-6.4 0Z" fill="${paint}" stroke="#fffaf0" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/></svg>`;
export function drawGoal(g: G, x: number, y: number, r: number, paint: string): void {
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r * 0.8, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r * 0.8, y);
  g.closePath();
  g.lineJoin = 'round';
  for (const [wide, edge] of [[r * 0.75, INK], [r * 0.4, '#fffaf0']] as const) {
    g.lineWidth = wide;
    g.strokeStyle = edge;
    g.stroke();
  }
  g.fillStyle = paint;
  g.fill();
}

/** The sheet the small map is a hole over: everything on it at once, at one size. `shown`: how many times smaller it is shown, for how large its marks must be. */
export function* makeSheet(land: ValleyLand, ink: MapInk, perMetre: number, shown: number): Work<HTMLCanvasElement> {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round((land.x1 - land.x0) * perMetre), height: Math.round((land.z1 - land.z0) * perMetre) });
  const g = canvas.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  const metres = () => g.setTransform(perMetre, 0, 0, perMetre, -land.x0 * perMetre, -land.z0 * perMetre);
  // (The ground a strip at a time: drawn this much larger and smooth it is as much work as all the lines on it.)
  const STRIP = 128;
  for (let y = 0; y < canvas.height; y += STRIP) {
    g.save();
    g.beginPath();
    g.rect(0, y, canvas.width, STRIP);
    g.clip();
    metres();
    drawGround(g, land, ink);
    g.restore();
    drawn(canvas);
    yield;
  }
  metres();
  for (const lines = drawLines(g, ink, perMetre * shown); !lines.next().done; ) {
    drawn(canvas);
    yield;
  }
  const r = 4 / (perMetre * shown);
  for (const sight of SIGHTS) drawDot(g, sight.x, sight.z, r, false);
  for (const view of VIEWS) drawDot(g, view.x, view.z, r, true);
  return canvas;
}

/** The place on any road, or on the road of this name, that is nearest to a place, and which way (along it) is nearest to the way wanted. */
export function nearestRoad(land: ValleyLand, x: number, z: number, want: { x: number; z: number }, name?: string): { road: ValleyRoad; x: number; z: number; heading: number } {
  let least = Infinity;
  let [on, at, along] = [land.roads[0], 0, 0];
  for (const road of land.roads) {
    if (name && road.name !== name) continue;
    for (let i = 0; i + 1 < road.x.length; i++) {
      const [ax, az] = [road.x[i], road.z[i]];
      const [bx, bz] = [road.x[i + 1] - ax, road.z[i + 1] - az];
      const t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
      const far = Math.hypot(x - ax - bx * t, z - az - bz * t);
      if (far < least) [least, on, at, along] = [far, road, i, t];
    }
  }
  const [ax, az, bx, bz] = [on.x[at], on.z[at], on.x[at + 1], on.z[at + 1]];
  let way = Math.sign((bx - ax) * want.x + (bz - az) * want.z) || 1;
  // (Not nose first at the road's own end: a point is about six metres.)
  const left = way > 0 ? on.x.length - 2 - at : at;
  if (!on.round && left < 7 && on.x.length > 16) way = -way;
  return { road: on, x: ax + (bx - ax) * along, z: az + (bz - az) * along, heading: Math.atan2(-(bx - ax) * way, -(bz - az) * way) };
}
