import * as THREE from 'three';

/**
 * What a car's body measures, read off its model, so that anything bolted on can be made to fit it: this car or the
 * next. The body is looked at square on from six sides, on a grid of two centimetres, and how far away it was at each
 * point is kept. Everything is in the body's own metres: nose toward +z, left +x, up +y, the road at 0. The two sides
 * are taken together (a model is never quite the same on both), so a part made here is even.
 */
const CELL = 0.02;
const NONE = -99;

class Depth {
  readonly cols: number;
  readonly rows: number;
  readonly at: Float32Array;
  constructor(
    readonly u0: number,
    u1: number,
    readonly v0: number,
    v1: number
  ) {
    this.cols = Math.ceil((u1 - u0) / CELL) + 1;
    this.rows = Math.ceil((v1 - v0) / CELL) + 1;
    this.at = new Float32Array(this.cols * this.rows).fill(NONE);
  }
  /**
   * Lay a triangle on the grid, keeping the greatest `d` at each point: its three corners, each as (u, v, d). (In plain
   * numbers and with no lists: a car is some twenty-seven thousand triangles, laid on four grids, before the garage is seen.)
   */
  triangle(au: number, av: number, ad: number, bu: number, bv: number, bd: number, cu: number, cv: number, cd: number): void {
    const area = (bu - au) * (cv - av) - (cu - au) * (bv - av);
    if (Math.abs(area) < 1e-10) return;
    const { u0, v0, cols, at } = this;
    const i0 = Math.max(0, Math.floor((Math.min(au, bu, cu) - u0) / CELL));
    const i1 = Math.min(cols - 1, Math.ceil((Math.max(au, bu, cu) - u0) / CELL));
    const j0 = Math.max(0, Math.floor((Math.min(av, bv, cv) - v0) / CELL));
    const j1 = Math.min(this.rows - 1, Math.ceil((Math.max(av, bv, cv) - v0) / CELL));
    for (let j = j0; j <= j1; j++) {
      const v = v0 + j * CELL;
      for (let i = i0; i <= i1; i++) {
        const u = u0 + i * CELL;
        const wb = ((u - au) * (cv - av) - (cu - au) * (v - av)) / area;
        const wc = ((bu - au) * (v - av) - (u - au) * (bv - av)) / area;
        if (wb < -0.02 || wc < -0.02 || wb + wc > 1.02) continue;
        const d = ad + (bd - ad) * wb + (cd - ad) * wc;
        const k = j * cols + i;
        if (d > at[k]) at[k] = d;
      }
    }
  }
  /** The depth at a place, or null where nothing of the body is: the middle one of those round it, so a stray point does not count. */
  read(u: number, v: number, reach = 1): number | null {
    const i = Math.round((u - this.u0) / CELL);
    const j = Math.round((v - this.v0) / CELL);
    const near: number[] = [];
    for (let y = j - reach; y <= j + reach; y++) {
      for (let x = i - reach; x <= i + reach; x++) {
        if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) continue;
        const d = this.at[y * this.cols + x];
        if (d > NONE) near.push(d);
      }
    }
    if (near.length < 2) return null;
    near.sort((a, b) => a - b);
    return near[near.length >> 1];
  }
}

export interface Shape {
  /** The furthest forward and back the body reaches at a place seen from the front, or null beside it. */
  nose(x: number, y: number): number | null;
  tail(x: number, y: number): number | null;
  /** How far out its side is at a place seen from the side. */
  side(z: number, y: number): number | null;
  /** How high its top is at a place seen from above. */
  top(x: number, z: number): number | null;
  /** The body's outline in plan at a height, going out from (0, z) at an angle: 0 is to the left, a quarter turn up is forward. */
  edge(z: number, y: number, angle: number): { x: number; z: number };
  front: number;
  back: number;
  high: number;
  /** Half its width at the doors, and the height of its sills' lower edge. */
  half: number;
  sill: number;
  /** The lower edges of its two bumpers. */
  chin: number;
  hem: number;
  /** Where the windscreen meets the roof and the bonnet, and the rear window the roof and the tail: from the model's height along its middle. */
  roof: { from: number; to: number };
  bonnet: { from: number; to: number };
  deck: { from: number; to: number };
  /** The wheels: how far apart, how big, and how far out their middles are. */
  axles: { front: number; rear: number };
  wheel: { radius: number; half: number; x: number };
}

export function measure(body: THREE.Object3D, wheels: { x: number; y: number; z: number }[], radius: number, half: number, skip: (x: number, y: number, z: number) => boolean): Shape {
  const front = new Depth(0, 1.3, -0.1, 1.8);
  const rear = new Depth(0, 1.3, -0.1, 1.8);
  const side = new Depth(-2.8, 2.8, -0.1, 1.8);
  const above = new Depth(0, 1.3, -2.8, 2.8);
  body.updateWorldMatrix(true, true);
  const back = body.matrixWorld.clone().invert();
  const [p, q, r] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const toBody = new THREE.Matrix4();
  let high = 0;
  body.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.ink || mesh.userData.bolted || !mesh.visible) return;
    const at = mesh.geometry.getAttribute('position');
    const { index } = mesh.geometry;
    toBody.multiplyMatrices(back, mesh.matrixWorld);
    const count = index ? index.count : at.count;
    for (let i = 0; i < count; i += 3) {
      p.fromBufferAttribute(at, index ? index.getX(i) : i).applyMatrix4(toBody);
      q.fromBufferAttribute(at, index ? index.getX(i + 1) : i + 1).applyMatrix4(toBody);
      r.fromBufferAttribute(at, index ? index.getX(i + 2) : i + 2).applyMatrix4(toBody);
      const mx = (p.x + q.x + r.x) / 3;
      if (skip(mx, (p.y + q.y + r.y) / 3, (p.z + q.z + r.z) / 3)) continue;
      high = Math.max(high, p.y, q.y, r.y);
      const s = mx < 0 ? -1 : 1;
      front.triangle(p.x * s, p.y, p.z, q.x * s, q.y, q.z, r.x * s, r.y, r.z);
      rear.triangle(p.x * s, p.y, -p.z, q.x * s, q.y, -q.z, r.x * s, r.y, -r.z);
      side.triangle(p.z, p.y, p.x * s, q.z, q.y, q.x * s, r.z, r.y, r.x * s);
      above.triangle(p.x * s, p.z, p.y, q.x * s, q.z, q.y, r.x * s, r.z, r.y);
    }
  });
  const minus = (n: number | null) => (n === null ? null : -n);
  const shape = {
    nose: (x: number, y: number) => front.read(Math.abs(x), y),
    tail: (x: number, y: number) => minus(rear.read(Math.abs(x), y)),
    side: (z: number, y: number) => side.read(z, y),
    top: (x: number, z: number) => above.read(Math.abs(x), z),
  };
  /** The first height, going up, at which something is there and stays there. */
  const lowest = (there: (y: number) => boolean): number => {
    for (let y = 0; y < 0.7; y += 0.01) if (there(y) && there(y + 0.03) && there(y + 0.06)) return y;
    return 0.2;
  };
  const middle = (read: (y: number) => number | null, more: boolean): number => {
    let most = more ? -9 : 9;
    for (let y = 0.2; y < 0.75; y += 0.02) {
      const d = read(y);
      if (d !== null) most = more ? Math.max(most, d) : Math.min(most, d);
    }
    return most;
  };
  const noseMost = middle((y) => shape.nose(0.1, y), true);
  const tailMost = middle((y) => shape.tail(0.1, y), false);
  const zs = wheels.map((w) => w.z);
  const axles = { front: Math.max(...zs), rear: Math.min(...zs) };
  let wide = 0;
  for (let y = 0.3; y < 0.75; y += 0.02) for (let z = -0.5; z < 0.3; z += 0.1) wide = Math.max(wide, shape.side(z, y) ?? 0);
  const sill = lowest((y) => (shape.side(0, y) ?? 0) > wide * 0.86);
  // Along its middle: the roof is what is within a hand of the highest; the bonnet and the tail end where the glass starts up.
  const ridge = (z: number) => shape.top(0.05, z) ?? 0;
  let [roofTo, roofFrom] = [0, 0];
  for (let z = 0; z < 2 && ridge(z) > high - 0.09; z += 0.02) roofTo = z;
  for (let z = 0; z > -2 && ridge(z) > high - 0.09; z -= 0.02) roofFrom = z;
  const climbs = (from: number, way: 1 | -1): number => {
    // (Where the slope of the glass, coming down from the roof, lets go.)
    let z = from;
    while (Math.abs(z) < 2.1 && (ridge(z) - ridge(z + way * 0.12)) / 0.12 > 0.27) z += way * 0.02;
    return z;
  };
  const bonnetFrom = climbs(roofTo + 0.2, 1);
  const deckTo = climbs(roofFrom - 0.25, -1);
  return {
    ...shape,
    front: noseMost,
    back: tailMost,
    high,
    half: wide,
    sill,
    chin: lowest((y) => (shape.nose(0.1, y) ?? -9) > noseMost - 0.3),
    hem: lowest((y) => (shape.tail(0.1, y) ?? 9) < tailMost + 0.3),
    roof: { from: roofFrom, to: roofTo },
    bonnet: { from: bonnetFrom, to: noseMost - 0.12 },
    deck: { from: tailMost + 0.06, to: deckTo },
    axles,
    wheel: { radius, half, x: Math.max(...wheels.map((w) => Math.abs(w.x))) },
    edge(z, y, angle) {
      const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
      let last = 0.2;
      for (let far = 0.2; far < 3; far += 0.01) {
        const [x, at] = [dx * far, z + dz * far];
        const s = shape.side(at, y);
        const n = shape.nose(x, y);
        const t = shape.tail(x, y);
        if (s !== null && n !== null && t !== null && Math.abs(x) <= s && at <= n && at >= t) last = far;
      }
      return { x: dx * last, z: z + dz * last };
    },
  };
}
