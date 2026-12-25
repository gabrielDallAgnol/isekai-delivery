import type { Trace } from '../driver';
import { HAND_OVER } from '../../garage/doors';
import type { Route } from '../roads';
import { colours } from './look';

/**
 * The road from above, with the cars on it. The same drawing serves the replay (the whole road, or close behind the
 * cars) and the road under somebody who is driving it himself (his car in the middle, the way it points always up).
 */
export interface Car {
  key: 'a' | 'b';
  /** Where it is, and everywhere it has been or will be. */
  now: Trace | null;
  trail: Trace[];
  ghost?: boolean;
}
export interface View {
  /** Metres to pixels, turned by so much, with this place in the middle of the picture (0.5, 0.5). */
  scale: number;
  turn: number;
  x: number;
  z: number;
  up?: number;
}
/** The view that shows a whole road, laid along the picture's longer side. */
export function whole(route: Route, w: number, h: number): View {
  const xs = route.line.map((p) => p.x);
  const zs = route.line.map((p) => p.z);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const [wide, tall] = [x1 - x0 + 24, z1 - z0 + 24];
  const fits = (a: number, b: number) => Math.min((w - 40) / a, (h - 40) / b);
  const turned = fits(tall, wide) > fits(wide, tall) * 1.1;
  return { scale: turned ? fits(tall, wide) : fits(wide, tall), turn: turned ? Math.PI / 2 : 0, x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
}
export function sized(canvas: HTMLCanvasElement): { pen: CanvasRenderingContext2D; w: number; h: number } {
  const ratio = Math.min(2, devicePixelRatio || 1);
  const { clientWidth: w, clientHeight: h } = canvas;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) (canvas.width = Math.round(w * ratio)), (canvas.height = Math.round(h * ratio));
  const pen = canvas.getContext('2d')!;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { pen, w, h };
}
export function drawMap(canvas: HTMLCanvasElement, route: Route, view: View, cars: Car[], ink = colours()): void {
  const { pen, w, h } = sized(canvas);
  const [cos, sin] = [Math.cos(view.turn), Math.sin(view.turn)];
  const at = (x: number, z: number): [number, number] => {
    const [dx, dz] = [(x - view.x) * view.scale, (z - view.z) * view.scale];
    return [w / 2 + dx * cos - dz * sin, h * (view.up ?? 0.5) + dx * sin + dz * cos];
  };
  const shown = ([x, y]: [number, number], room = 60) => x > -room && y > -room && x < w + room && y < h + room;
  pen.fillStyle = ink.field;
  pen.fillRect(0, 0, w, h);
  pen.lineJoin = pen.lineCap = 'round';
  // Every road of the place, and the square; the one that is driven has an edge.
  const way = (points: Array<[number, number]>) => {
    pen.beginPath();
    points.forEach(([x, z], i) => (i ? pen.lineTo(...at(x, z)) : pen.moveTo(...at(x, z))));
  };
  const thick = (metres: number, least: number) => Math.max(least, metres * view.scale);
  const roads = route.roads.map((r) => ({ width: r.width, points: r.points.map((p) => [p[0], p[1]] as [number, number]) }));
  pen.strokeStyle = ink.line;
  for (const r of roads) (pen.lineWidth = thick(r.width, 2) + 2), way(r.points), pen.stroke();
  pen.strokeStyle = ink.road;
  for (const r of roads) (pen.lineWidth = thick(r.width, 2)), way(r.points), pen.stroke();
  if (route.square) {
    const { x0, x1, z0, z1 } = route.square;
    pen.fillStyle = ink.road;
    way([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    pen.fill();
  }
  const mid = route.line.map((p) => [p.x, p.z] as [number, number]);
  const half = route.line[Math.floor(route.line.length / 2)].half;
  pen.strokeStyle = ink.soft;
  pen.lineWidth = thick(half * 2, 7) + 2;
  way(mid);
  pen.stroke();
  pen.strokeStyle = ink.road;
  pen.lineWidth = thick(half * 2, 7);
  way(mid);
  pen.stroke();
  // Houses, and what else a car can hit.
  pen.fillStyle = ink.brown;
  pen.globalAlpha = 0.55;
  for (const b of route.blocks) {
    if (!shown(at(b.x, b.z))) continue;
    const [c, s] = [Math.cos(b.angle ?? 0), Math.sin(b.angle ?? 0)];
    way([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [b.x + i * b.halfW * c + j * b.halfD * s, b.z - i * b.halfW * s + j * b.halfD * c]));
    pen.fill();
  }
  for (const p of route.posts) {
    const spot = at(p.x, p.z);
    if (!shown(spot) || p.radius * view.scale < 0.4) continue;
    pen.beginPath();
    pen.arc(...spot, Math.max(1, p.radius * view.scale), 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
  // The end of it.
  const last = route.line[route.line.length - 1];
  const ring = at(last.x, last.z);
  pen.strokeStyle = ink.magenta;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(...ring, Math.max(9, HAND_OVER * view.scale), 0, 7);
  pen.stroke();
  // Where the cars go, and the cars.
  for (const car of cars) {
    pen.strokeStyle = ink[car.key];
    pen.globalAlpha = car.ghost ? 0.4 : 0.9;
    pen.lineWidth = 2;
    way(car.trail.filter((_, i) => i % 6 === 0 || i === car.trail.length - 1).map((p) => [p.x, p.z]));
    pen.stroke();
  }
  for (const car of cars) {
    if (!car.now) continue;
    const [x, y] = at(car.now.x, car.now.z);
    const size = Math.max(view.scale, 3.4);
    pen.save();
    pen.translate(x, y);
    pen.rotate(view.turn - car.now.heading);
    pen.globalAlpha = car.ghost ? 0.5 : 1;
    pen.fillStyle = ink[car.key];
    pen.strokeStyle = ink.land;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.roundRect(-0.85 * size, -2.1 * size, 1.7 * size, 4.2 * size, 0.6 * size);
    pen.stroke();
    pen.fill();
    pen.fillStyle = ink.land;
    pen.fillRect(-0.62 * size, -0.95 * size, 1.24 * size, 0.6 * size);
    if (car.now.burning) {
      pen.fillStyle = ink.magenta;
      pen.fillRect(-0.4 * size, 2.1 * size, 0.8 * size, 1.4 * size);
    }
    pen.restore();
    pen.globalAlpha = 1;
  }
}
