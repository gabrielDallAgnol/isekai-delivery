import type { TownPlan } from '../town/plan';
import { INK, TODAY, trace } from './paint';
import { SQUARES, WAYS, lineOf, type Spot, type WayKind } from './valley';

/** What is drawn over the land, roads, houses, and the marks for whoever is where. */
type G = CanvasRenderingContext2D;

export type MarkKind = 'home' | 'door' | 'sender' | 'watch' | 'pin';
export interface Mark extends Spot {
  kind: MarkKind;
  title: string;
  says: string;
}
export const MARK_PAINT: Record<MarkKind, string> = { home: '#2f6a4c', door: '#e9573c', sender: '#dd9a22', watch: '#2f4f9a', pin: '#7a4fa0' };

const FILL: Record<WayKind, string> = { highway: '#f0b659', road: '#fbf1d3', street: '#fbf1d3', cut: '#c8412f' };
const LEAST: Record<WayKind, number> = { highway: 3.6, road: 2.4, street: 1.6, cut: 1.8 };

/** The roads that are still to be built. `scale`: pixels to a metre, for a road is never drawn too thin to see. */
export function drawWays(g: G, scale: number, cuts: boolean): void {
  g.lineJoin = g.lineCap = 'round';
  const wide = (kind: WayKind, width: number) => Math.max(width, LEAST[kind] / scale);
  const edge = Math.max(3, 1.7 / scale);
  for (const pass of ['edge', 'fill'] as const) {
    for (const kind of ['street', 'road', 'highway'] as const) {
      for (const way of WAYS) {
        if (way.kind !== kind) continue;
        g.beginPath();
        trace(g, lineOf(way));
        g.lineWidth = wide(kind, way.width) + (pass === 'edge' ? edge : 0);
        g.strokeStyle = pass === 'edge' ? INK : FILL[kind];
        g.stroke();
      }
    }
  }
  g.fillStyle = FILL.road;
  g.strokeStyle = INK;
  g.lineWidth = edge * 0.6;
  for (const q of SQUARES) {
    g.beginPath();
    g.roundRect(q.x - q.wide / 2, q.z - q.deep / 2, q.wide, q.deep, 8);
    g.stroke();
    g.fill();
  }
  if (!cuts) return;
  g.lineCap = 'butt';
  const dash = Math.max(16, 6 / scale);
  g.setLineDash([dash, dash * 0.75]);
  for (const way of WAYS) {
    if (way.kind !== 'cut') continue;
    g.beginPath();
    trace(g, lineOf(way));
    g.lineWidth = wide('cut', way.width);
    g.strokeStyle = FILL.cut;
    g.stroke();
  }
  g.setLineDash([]);
}

/** What stands in the world today, from the plan it was built by: fields, trees, roads, houses. */
export function drawToday(g: G, plan: TownPlan, scale: number): void {
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = Math.max(0.6, 0.5 / scale);
  g.strokeStyle = 'rgba(80,76,40,.6)';
  for (const p of plan.paddies ?? []) {
    g.fillStyle = '#b4cf86';
    g.fillRect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d);
    g.strokeRect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d);
  }
  g.fillStyle = '#e4d6a8';
  for (const y of plan.yards) g.fillRect(y.x - y.halfX, y.z - y.halfZ, y.halfX * 2, y.halfZ * 2);
  const edge = Math.max(2.4, 1.6 / scale);
  for (const pass of ['edge', 'fill'] as const) {
    for (const road of plan.roads) {
      g.beginPath();
      trace(g, road.points);
      g.lineWidth = Math.max(road.width * 0.86, 2.4 / scale) + (pass === 'edge' ? edge : 0);
      g.strokeStyle = pass === 'edge' ? INK : road.width >= 11 ? FILL.highway : FILL.road;
      g.stroke();
    }
  }
  if (scale > 0.45) {
    for (const t of plan.trees) {
      g.beginPath();
      g.arc(t.x, t.z, 2.7 * t.scale, 0, 7);
      g.fillStyle = t.kind.includes('pine') ? '#57795a' : '#86a55c';
      g.fill();
    }
  }
  g.lineWidth = Math.max(0.5, 0.7 / scale);
  g.strokeStyle = INK;
  for (const f of plan.footprints) {
    g.save();
    g.translate(f.x, f.z);
    g.rotate(-f.angle);
    g.fillStyle = f.name.includes('farm') || f.name === 'shed' ? '#b08f5c' : '#5d6675';
    g.beginPath();
    g.rect(-f.halfW, -f.halfD, f.halfW * 2, f.halfD * 2);
    g.fill();
    if (scale > 0.8) {
      g.stroke();
      // (The ridge of the roof.)
      g.beginPath();
      g.moveTo(-f.halfW, 0);
      g.lineTo(f.halfW, 0);
      g.stroke();
    }
    g.restore();
  }
}

/** A pale wash over everything that cannot be driven yet, and a line round what can. */
export function drawClosed(g: G, scale: number, strength = 0.36): void {
  const big = 6000;
  const path = new Path2D();
  path.rect(-big, -big, big * 2, big * 2);
  path.roundRect(TODAY.x0, TODAY.z0, TODAY.x1 - TODAY.x0, TODAY.z1 - TODAY.z0, 46);
  g.fillStyle = `rgba(238,228,198,${strength})`;
  g.fill(path, 'evenodd');
  g.beginPath();
  g.roundRect(TODAY.x0, TODAY.z0, TODAY.x1 - TODAY.x0, TODAY.z1 - TODAY.z0, 46);
  g.strokeStyle = '#c8412f';
  g.lineWidth = 2.5 / scale;
  g.setLineDash([10 / scale, 7 / scale]);
  g.stroke();
  g.setLineDash([]);
}

/** The car, seen from above as an arrow: at this place on the page, turned this far clockwise from straight up. */
export function drawCar(g: G, x: number, y: number, turn: number, size: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.beginPath();
  g.moveTo(0, -size);
  g.lineTo(size * 0.72, size * 0.78);
  g.lineTo(0, size * 0.4);
  g.lineTo(-size * 0.72, size * 0.78);
  g.closePath();
  g.lineJoin = 'round';
  g.lineWidth = size * 0.5;
  g.strokeStyle = INK;
  g.stroke();
  g.lineWidth = size * 0.24;
  g.strokeStyle = '#fffaf0';
  g.stroke();
  g.fillStyle = '#e0402c';
  g.fill();
  g.restore();
}

/** A mark: a round of its colour with a small sign in it. */
export function drawMark(g: G, kind: MarkKind, x: number, y: number, r: number): void {
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.arc(0, 0, r, 0, 7);
  g.fillStyle = MARK_PAINT[kind];
  g.fill();
  g.lineWidth = r * 0.2;
  g.strokeStyle = '#fffaf0';
  g.stroke();
  g.beginPath();
  g.arc(0, 0, r * 1.14, 0, 7);
  g.lineWidth = r * 0.12;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = '#fffaf0';
  g.beginPath();
  if (kind === 'home') {
    for (const [px, py] of [[0, -0.58], [0.62, -0.02], [0.4, -0.02], [0.4, 0.5], [-0.4, 0.5], [-0.4, -0.02], [-0.62, -0.02]]) g.lineTo(px * r, py * r);
  } else if (kind === 'door') {
    // The kite.
    for (const [px, py] of [[0, -0.6], [0.45, -0.1], [0, 0.6], [-0.45, -0.1]]) g.lineTo(px * r, py * r);
  } else if (kind === 'sender') {
    g.roundRect(-r * 0.13, -r * 0.6, r * 0.26, r * 0.72, r * 0.1);
    g.moveTo(r * 0.17, r * 0.42);
    g.arc(0, r * 0.42, r * 0.17, 0, 7);
  } else if (kind === 'watch') {
    // Their lantern on its pole.
    g.ellipse(0, -r * 0.05, r * 0.32, r * 0.44, 0, 0, 7);
  } else {
    g.moveTo(-r * 0.3, r * 0.6);
    for (const [px, py] of [[-0.3, -0.6], [0.5, -0.28], [-0.1, 0.04], [-0.1, 0.6]]) g.lineTo(px * r, py * r);
  }
  g.closePath();
  g.fill();
  g.restore();
}
