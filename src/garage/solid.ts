import * as THREE from 'three';

/**
 * Furniture as volumes. A drawing of a drinks machine shows two of its sides from wherever the painter stood; put flat
 * against a wall it fights the wall. So each side of such a thing is said here twice: where it is in the drawing, and
 * where it is in metres. Its sides are then lifted off the drawing and folded round the real box, and the box is seen
 * from the room's own eye, square to its wall. (The owner, 25 December 2026: "treat the garage as a 3D place, where
 * things have actual size and an architectural intent".)
 *
 * In a thing's own metres `s` runs from left to right as one stands before it, `h` up, and `t` from its front to its back.
 */
type Dot = [x: number, y: number];
type Point = [s: number, h: number, t: number];
interface Side {
  /** In the drawing, in dots of its sheet: top left, top right, bottom right, bottom left. */
  from: [Dot, Dot, Dot, Dot];
  /** In metres: top left, top right, bottom left. */
  at: [Point, Point, Point];
  /** How far past its corners the drawing goes on (feet, hinges, a rounded edge), in shares of the side: left, right, up, down. */
  past?: [number, number, number, number];
  /** Ink is drawn round it. */
  ink?: true;
}
/** A side the drawing does not show, in one colour: the tops, which its painter did not see. */
interface Plain { colour: string; at: Point[]; ink?: true }
export interface Solid {
  wide: number;
  high: number;
  deep: number;
  /** Where the drawing is on its sheet: left, top, right, bottom, in the dots that the sides are given in. */
  box: [number, number, number, number];
  /** From the farthest back to the nearest. */
  sides: Array<Side | Plain>;
}

/** A box drawn with its left side and its front, and never its top. */
function crate(wide: number, high: number, deep: number, foot: number, box: Solid['box'], left: [Dot, Dot], edge: [Dot, Dot], right: [Dot, Dot], top: { colour: string; in?: number; at?: number; from?: number; to?: number }, past = 0.06): Solid {
  const inside = top.in ?? 0;
  const up = high - (top.at ?? 0);
  const [from, to] = [top.from ?? 0, top.to ?? deep];
  return {
    wide, high, deep, box,
    sides: [
      { colour: top.colour, at: [[inside, up, from + inside], [wide - inside, up, from + inside], [wide - inside, up, to - inside], [inside, up, to - inside]] },
      { from: [left[0], edge[0], edge[1], left[1]], at: [[0, high, deep], [0, high, 0], [0, foot, deep]], past: [0.04, 0, 0.05, past] },
      { from: [edge[0], right[0], right[1], edge[1]], at: [[0, high, 0], [wide, high, 0], [0, foot, 0]], past: [0, 0.06, 0.05, past] },
    ],
  };
}

/** The sofa, with its near (right) end drawn: legs, seat, back and two rolled arms, each a side or two. */
const SOFA: Solid = (() => {
  const [W, H, D, SEAT, ARM, BASE] = [1.46, 0.84, 0.84, 0.44, 0.63, 0.11];
  const [IN, OUT] = [0.2, W - 0.2];
  return {
    wide: W, high: H, deep: D, box: [1604, 1265, 2231, 1660],
    sides: [
      // The top and the near end of its back: neither is in the drawing, and both are made of leather that is.
      { from: [[1660, 1392], [1742, 1368], [1756, 1398], [1674, 1424]], at: [[IN, H - 0.01, D], [OUT, H - 0.01, D], [IN, H - 0.01, 0.42]], ink: true },
      { from: [[2110, 1520], [2196, 1478], [2192, 1552], [2110, 1600]], at: [[OUT, H - 0.01, 0.4], [OUT, H - 0.01, D], [OUT, ARM - 0.06, 0.345]], ink: true },
      { from: [[1768, 1268], [2180, 1286], [2140, 1455], [1776, 1424]], at: [[IN, H, 0.42], [OUT, H, 0.42], [IN, SEAT, 0.33]], past: [0.03, 0, 0.03, 0] },
      { from: [[1672, 1460], [1778, 1423], [2140, 1460], [2050, 1508]], at: [[IN, SEAT, 0.03], [IN, SEAT, 0.36], [OUT, SEAT, 0.03]] },
      { from: [[1630, 1374], [1752, 1353], [1778, 1422], [1672, 1458]], at: [[0.06, ARM, 0], [0.06, ARM, 0.39], [IN, SEAT, 0]] },
      { from: [[1668, 1456], [2050, 1503], [2050, 1620], [1668, 1562]], at: [[IN, SEAT, 0], [OUT, SEAT, 0], [IN, BASE, 0]], past: [0, 0, 0.03, 0.02] },
      { from: [[1604, 1372], [1672, 1382], [1672, 1562], [1604, 1551]], at: [[-0.02, ARM, 0], [IN, ARM, 0], [-0.02, BASE, 0]], past: [0.02, 0, 0.04, 0.2] },
      { colour: '#6d4429', at: [[W - 0.07, BASE, D - 0.1], [W - 0.07, BASE, D - 0.03], [W - 0.07, 0, D - 0.04], [W - 0.07, 0, D - 0.09]], ink: true },
      { from: [[2098, 1500], [2206, 1455], [2192, 1562], [2100, 1622]], at: [[W - 0.04, 0.46, 0], [W - 0.04, 0.46, D], [W - 0.04, BASE, 0]] },
      { from: [[2085, 1412], [2196, 1388], [2212, 1450], [2112, 1498]], at: [[OUT + 0.08, ARM, 0], [OUT + 0.08, ARM, D], [W - 0.025, 0.46, 0]], past: [0, 0, 0.06, 0.02] },
      { from: [[2048, 1414], [2138, 1426], [2138, 1634], [2048, 1618]], at: [[OUT - 0.01, ARM, 0], [W + 0.02, ARM, 0], [OUT - 0.01, BASE, 0]], past: [0, 0.02, 0.05, 0.2] },
    ],
  };
})();

export const SOLIDS: Record<string, Solid> = {
  vending: crate(0.74, 1.78, 0.66, 0.06, [232, 67, 542, 583], [[233, 98], [233, 529]], [[307, 69], [307, 557]], [[541, 92], [541, 537]], { colour: '#8d3b30' }),
  arcade: crate(0.66, 1.66, 0.7, 0.01, [1007, 67, 1305, 581], [[1008, 100], [1010, 524]], [[1088, 68], [1109, 578]], [[1258, 78], [1256, 548]], { colour: '#8f7d5e', at: 0.02, from: 0.02, to: 0.32 }, 0.02),
  fridge: crate(0.64, 1.3, 0.6, 0.04, [1755, 75, 2077, 582], [[1757, 106], [1757, 534]], [[1838, 76], [1838, 573]], [[2070, 86], [2070, 522]], { colour: '#8fb4b8', in: 0.05, at: 0.012 }),
  capsules: crate(0.58, 1.34, 0.46, 0.09, [260, 640, 520, 1147], [[262, 652], [262, 1080]], [[334, 641], [339, 1124]], [[515, 650], [516, 1091]], { colour: '#93382c', in: 0.03, at: 0.01 }, 0.07),
  sofa: SOFA,
};

/** The square of side 1 laid on four corners (top left, top right, bottom right, bottom left): the way from the one to the other. */
function onto([a, b, c, d]: Dot[]): (u: number, v: number) => Dot {
  const [dx1, dx2, sx] = [b[0] - c[0], d[0] - c[0], a[0] - b[0] + c[0] - d[0]];
  const [dy1, dy2, sy] = [b[1] - c[1], d[1] - c[1], a[1] - b[1] + c[1] - d[1]];
  const by = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / by;
  const h = (dx1 * sy - sx * dy1) / by;
  const [m, n, p, q] = [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1]];
  return (u, v) => {
    const w = g * u + h * v + 1;
    return [(m * u + n * v + a[0]) / w, (p * u + q * v + a[1]) / w];
  };
}
/** Three planes' worth of numbers: for a dot of the picture, how far along and down a side the eye meets it. */
function meets(eye: THREE.PerspectiveCamera, W: number, H: number, [tl, tr, bl]: THREE.Vector3[]): (x: number, y: number) => Dot {
  const from = eye.position;
  const u = tr.clone().sub(tl);
  const v = bl.clone().sub(tl);
  const o = tl.clone().sub(from);
  // The ray through a dot is o + a u + b v, times some distance: three numbers, each straight across the picture.
  const ray = (x: number, y: number) => new THREE.Vector3((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(eye).sub(from);
  const [r0, rx, ry] = [ray(0, 0), ray(W, 0), ray(0, H)];
  rx.sub(r0).divideScalar(W);
  ry.sub(r0).divideScalar(H);
  const [nu, nv, nw] = [v.clone().cross(o), o.clone().cross(u), u.clone().cross(v)];
  const f = (n: THREE.Vector3): [number, number, number] => [n.dot(r0), n.dot(rx), n.dot(ry)];
  const [a, b, w] = [f(nu), f(nv), f(nw)];
  return (x, y) => {
    const under = w[0] + w[1] * x + w[2] * y;
    return [(a[0] + a[1] * x + a[2] * y) / under, (b[0] + b[1] * x + b[2] * y) / under];
  };
}

/** Where a thing stands: the middle of its foot, the way it faces (0: toward the eye), and whether it is turned over, left to right. */
export interface Stand { at: THREE.Vector3; turn: number; over: boolean }
export const inRoom = (solid: Pick<Solid, 'wide' | 'deep'>, { at, turn, over }: Stand) => ([s, h, t]: Point): THREE.Vector3 => {
  const along = (over ? solid.wide - s : s) - solid.wide / 2;
  const out = solid.deep / 2 - t;
  return new THREE.Vector3(at.x + along * Math.cos(turn) + out * Math.sin(turn), at.y + h, at.z - along * Math.sin(turn) + out * Math.cos(turn));
};

/**
 * Paint a thing as the eye would see it, on a patch of the picture that begins at (x0, y0). `coarse` is how many dots of
 * the patch one dot of the drawing is brought down to at the least, so that it is no sharper than the room.
 */
export function paintSolid(g: CanvasRenderingContext2D, solid: Solid, stand: Stand, drawn: HTMLCanvasElement, eye: THREE.PerspectiveCamera, W: number, H: number, x0: number, y0: number, coarse: number, ink: string, pen: number): void {
  const { width: w, height: h } = g.canvas;
  const place = inRoom(solid, stand);
  const seen = (p: THREE.Vector3): Dot => {
    const q = p.clone().project(eye);
    return [(q.x * 0.5 + 0.5) * W - x0, (0.5 - q.y * 0.5) * H - y0];
  };
  const [bx, by, bx1, by1] = solid.box;
  const clean = smoothed(drawn);
  const long = (a: Dot, b: Dot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const side of solid.sides) {
    if ('colour' in side) {
      g.beginPath();
      for (const p of side.at) g.lineTo(...seen(place(p)));
      g.closePath();
      g.fillStyle = side.colour;
      g.strokeStyle = ink;
      g.lineWidth = pen;
      g.lineJoin = 'round';
      g.fill();
      if (side.ink) g.stroke();
      continue;
    }
    const [tl, tr, bl] = side.at.map(place);
    const br = tr.clone().add(bl).sub(tl);
    const [a, b, c, d] = [tl, tr, br, bl].map(seen);
    // The drawing brought down, on its own each way, to about as many dots as this side will have here.
    const scale = drawn.width / (bx1 - bx);
    const [q0, q1, q2, q3] = side.from;
    const rx = Math.min(1, ((long(a, b) + long(d, c)) / (long(q0, q1) + long(q3, q2)) / scale) * coarse);
    const ry = Math.min(1, ((long(a, d) + long(b, c)) / (long(q0, q3) + long(q1, q2)) / scale) * coarse);
    const small = squeezed(clean, clean.width * rx, clean.height * ry);
    const src = small.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, small.width, small.height).data;
    const dots = onto(side.from.map(([x, y]) => [((x - bx) / (bx1 - bx)) * small.width - 0.5, ((y - by) / (by1 - by)) * small.height - 0.5] as Dot));
    const hit = meets(eye, W, H, [tl, tr, bl]);
    const [pl, pr, pu, pd] = side.past ?? [0, 0, 0, 0];
    const ends = [[-pl, -pu], [1 + pr, -pu], [1 + pr, 1 + pd], [-pl, 1 + pd]].map(([u, v]) => seen(tl.clone().addScaledVector(tr.clone().sub(tl), u).addScaledVector(bl.clone().sub(tl), v)));
    const lx = Math.max(0, Math.floor(Math.min(...ends.map((e) => e[0]))) - 1);
    const hx = Math.min(w, Math.ceil(Math.max(...ends.map((e) => e[0]))) + 1);
    const ly = Math.max(0, Math.floor(Math.min(...ends.map((e) => e[1]))) - 1);
    const hy = Math.min(h, Math.ceil(Math.max(...ends.map((e) => e[1]))) + 1);
    if (hx <= lx || hy <= ly) continue;
    // (Half a dot over at each edge, so that no line of the wall shows between two sides.)
    const [eu, ev] = [0.6 / Math.max(1, long(a, b)), 0.6 / Math.max(1, long(a, d))];
    const made = g.createImageData(hx - lx, hy - ly);
    for (let y = ly; y < hy; y++) {
      for (let x = lx; x < hx; x++) {
        const [u, v] = hit(x + x0 + 0.5, y + y0 + 0.5);
        if (u < -pl - eu || u > 1 + pr + eu || v < -pu - ev || v > 1 + pd + ev) continue;
        const [sx, sy] = dots(u, v);
        const [ix, iy] = [Math.floor(sx), Math.floor(sy)];
        if (ix < -1 || iy < -1 || ix >= small.width || iy >= small.height) continue;
        const [fx, fy] = [sx - ix, sy - iy];
        let [r, gr, bl_, al] = [0, 0, 0, 0];
        for (let k = 0; k < 4; k++) {
          const [cx, cy] = [ix + (k & 1), iy + (k >> 1)];
          if (cx < 0 || cy < 0 || cx >= small.width || cy >= small.height) continue;
          const p = (cy * small.width + cx) * 4;
          const much = (k & 1 ? fx : 1 - fx) * (k >> 1 ? fy : 1 - fy) * src[p + 3];
          r += src[p] * much;
          gr += src[p + 1] * much;
          bl_ += src[p + 2] * much;
          al += much;
        }
        if (al < 1) continue;
        const to = ((y - ly) * (hx - lx) + x - lx) * 4;
        made.data[to] = r / al;
        made.data[to + 1] = gr / al;
        made.data[to + 2] = bl_ / al;
        made.data[to + 3] = al;
      }
    }
    const sheet = Object.assign(document.createElement('canvas'), { width: hx - lx, height: hy - ly });
    sheet.getContext('2d')!.putImageData(made, 0, 0);
    g.drawImage(sheet, lx, ly);
    if (!side.ink) continue;
    g.beginPath();
    for (const p of [a, b, c, d]) g.lineTo(...p);
    g.closePath();
    g.strokeStyle = ink;
    g.lineWidth = pen;
    g.lineJoin = 'round';
    g.stroke();
  }
}

/**
 * The drawing with its cut edge made even: a side that is drawn wider than it was would show every notch in it. The edge
 * moves in by about a dot, which takes the last of the white paper with it.
 */
const SMOOTH = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function smoothed(drawn: HTMLCanvasElement): HTMLCanvasElement {
  const had = SMOOTH.get(drawn);
  if (had) return had;
  const { width: w, height: h } = drawn;
  const pad = 4;
  const [W, H] = [w + pad * 2, h + pad * 2];
  const image = drawn.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h);
  let at = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) at[(y + pad) * W + x + pad] = image.data[(y * w + x) * 4 + 3] / 255;
  for (const [step, turns] of [[1, 3], [W, 3]]) {
    for (let k = 0; k < turns; k++) {
      const next = new Float32Array(W * H);
      for (let p = step * 2; p < W * H - step * 2; p++) next[p] = (at[p - step * 2] + at[p - step] + at[p] + at[p + step] + at[p + step * 2]) / 5;
      at = next;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = Math.min(1, Math.max(0, (at[(y + pad) * W + x + pad] - 0.52) / 0.2));
      const p = (y * w + x) * 4 + 3;
      image.data[p] = Math.min(image.data[p], v * 255);
    }
  }
  const made = Object.assign(document.createElement('canvas'), { width: w, height: h });
  made.getContext('2d')!.putImageData(image, 0, 0);
  SMOOTH.set(drawn, made);
  return made;
}

/** Brought down to this size, by halves first each way, so that no line is skipped. */
function squeezed(from: HTMLCanvasElement, wide: number, high: number): HTMLCanvasElement {
  let at = from;
  do {
    const next = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(Math.max(wide, at.width / 2))), height: Math.max(1, Math.round(Math.max(high, at.height / 2))) });
    const g = next.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(at, 0, 0, next.width, next.height);
    at = next;
  } while (at.width > Math.round(wide) || at.height > Math.round(high));
  return at;
}

/** The room a thing takes up where it stands, metres: what the plan is checked with (scripts/runs/garage_plan.js). */
export interface Volume { left: number; right: number; far: number; near: number; low: number; high: number }
export function volumeOf(size: { wide: number; high: number; deep: number }, middle: THREE.Vector3, turn: number): Volume {
  const across = Math.abs(Math.cos(turn)) * size.wide + Math.abs(Math.sin(turn)) * size.deep;
  const along = Math.abs(Math.sin(turn)) * size.wide + Math.abs(Math.cos(turn)) * size.deep;
  return { left: middle.x - across / 2, right: middle.x + across / 2, far: middle.z - along / 2, near: middle.z + along / 2, low: middle.y, high: middle.y + size.high };
}
