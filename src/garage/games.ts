/**
 * The two small games on the garage's computer, each played with one thumb on a canvas, and both this game's own:
 *
 *   Hairpins    the red car climbs a mountain road by itself. Hold, and she swings right; let go, and she swings left.
 *   Roof load   freight swings over the car on a crane. Tap, and it drops. How high can it be stacked before it goes?
 *
 * They know nothing of the garage. They are stepped by whoever shows them, say their score, and draw themselves.
 */
export type GameName = 'hairpins' | 'roof';
export interface Game {
  score: number;
  over: boolean;
  /** `held`: the thumb is down now; `struck`: it went down since the last step. */
  step(dt: number, held: boolean, struck: boolean): void;
  draw(g: CanvasRenderingContext2D, w: number, h: number): void;
}
export const GAMES: Record<GameName, { title: string; how: string; counts: string; target: number }> = {
  hairpins: { title: 'Hairpins', how: 'Hold to swing right. Let go to swing left. Stay on the road.', counts: 'bends', target: 25 },
  roof: { title: 'Roof load', how: 'Tap to let go of the freight. Keep the pile over the car.', counts: 'pieces', target: 12 },
};
export const newGame = (name: GameName): Game => (name === 'hairpins' ? new Hairpins() : new RoofLoad());

const INK = '#231a16';
const TAU = Math.PI * 2;
type G = CanvasRenderingContext2D;
/** A number from 0 to 1 that is always the same for the same n. */
const fixed = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function slab(g: G, x: number, y: number, w: number, h: number, r: number, fill: string, line = 2.4): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.stroke();
}

// ---- Hairpins --------------------------------------------------------------------------------------------------------
/** As far as she swings to either side, and how quickly. */
const SWING = 0.86;
const QUICK = 5.2;
class Hairpins implements Game {
  score = 0;
  over = false;
  private x = 0;
  private y = 0;
  private heading = -SWING;
  /** The way she is really going: a little behind the way she points, which is the slide. */
  private going = -SWING;
  private speed = 150;
  private fall = 0;
  private went = 0;
  /** The bends: the road runs straight from each to the next, first left, then right. Up is more y. */
  private bends: Array<{ x: number; y: number; lamp: boolean; got: boolean }> = [{ x: 60 * Math.tan(SWING), y: -60, lamp: false, got: true }];
  private rubber: Array<{ x: number; y: number; a: number }> = [];
  private seed = Math.floor(Math.random() * 10000);

  constructor() {
    this.build();
  }
  private get half(): number {
    return Math.max(24, 44 - this.score * 0.45);
  }
  private build(): void {
    while (this.bends.length < this.score + 14) {
      const n = this.bends.length;
      const from = this.bends[n - 1];
      const long = (n === 1 ? 190 : 95 + fixed(this.seed + n) * 120) * Math.max(0.72, 1 - n * 0.006);
      const way = n % 2 ? -1 : 1;
      this.bends.push({ x: from.x + way * Math.sin(SWING) * long, y: from.y + Math.cos(SWING) * long, lamp: n > 2 && fixed(this.seed * 3 + n) > 0.62, got: false });
    }
  }
  /** How far a place is from the middle of the road. */
  private off(x: number, y: number): number {
    let least = Infinity;
    for (let i = Math.max(1, this.score - 1); i < Math.min(this.bends.length, this.score + 4); i++) {
      const [a, b] = [this.bends[i - 1], this.bends[i]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
      least = Math.min(least, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    }
    return least;
  }
  /** What a good driver would do now: for checking that the road can be driven. */
  wants(): boolean {
    const next = this.bends[this.score + 1];
    const left = Math.hypot(next.x - this.x, next.y - this.y);
    const right = (this.score + 1) % 2 === 0;
    return left < this.speed * 0.17 ? !right : right;
  }
  step(dt: number, held: boolean): void {
    if (this.over) {
      this.fall = Math.min(1, this.fall + dt * 1.4);
      return;
    }
    this.went += dt;
    this.speed = Math.min(265, 150 + this.went * 2.3);
    this.heading += ((held ? SWING : -SWING) - this.heading) * (1 - Math.exp(-dt * QUICK * 2));
    this.going += (this.heading - this.going) * (1 - Math.exp(-dt * QUICK * 2.4));
    this.x += Math.sin(this.going) * this.speed * dt;
    this.y += Math.cos(this.going) * this.speed * dt;
    if (Math.abs(this.heading - this.going) > 0.12) {
      this.rubber.push({ x: this.x, y: this.y, a: this.heading });
      if (this.rubber.length > 220) this.rubber.shift();
    }
    const next = this.bends[this.score + 1];
    if (next.lamp && !next.got && Math.hypot(next.x - this.x, next.y - this.y) < 30) next.got = true;
    if (this.y > next.y - 4) {
      this.score++;
      this.build();
    }
    if (this.off(this.x, this.y) > this.half + 5) this.over = true;
  }
  draw(g: G, w: number, h: number): void {
    const s = Math.max(w / 620, h / 520, Math.min(w / 330, h / 430));
    const [cx, cy] = [w / 2 - this.x * s * 0.92, h * 0.72 + this.y * s];
    const [px, py] = [(x: number) => cx + x * s, (y: number) => cy - y * s];
    g.fillStyle = '#2d4a3c';
    g.fillRect(0, 0, w, h);
    // (Trees stand in a grid that is shaken about, and none on the road.)
    const grid = 46;
    const wide = w / s / 2 + 60;
    const mid = this.x * 0.92;
    for (let j = Math.ceil((this.y + (h * 0.72) / s) / grid) + 1; j > (this.y - (h * 0.28) / s) / grid - 2; j--) {
      for (let i = Math.floor((mid - wide) / grid); i <= (mid + wide) / grid; i++) {
        const n = i * 71 + j * 1013 + this.seed;
        if (fixed(n) < 0.34) continue;
        const [x, y] = [(i + fixed(n + 1)) * grid, (j + fixed(n + 2)) * grid];
        const far = this.offRoad(x, y);
        if (far < 58) continue;
        const r = (10 + fixed(n + 3) * 9) * s;
        g.fillStyle = 'rgba(16,24,22,.4)';
        g.beginPath();
        g.arc(px(x) + r * 0.35, py(y) + r * 0.4, r, 0, TAU);
        g.fill();
        g.fillStyle = ['#3f6b4d', '#355c48', '#4d7a4f'][Math.floor(fixed(n + 4) * 3)];
        g.strokeStyle = '#17251f';
        g.lineWidth = 1.6 * s;
        g.beginPath();
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * TAU + fixed(n);
          const at = r * (k % 2 ? 0.78 : 1);
          g[k ? 'lineTo' : 'moveTo'](px(x) + Math.cos(a) * at, py(y) + Math.sin(a) * at);
        }
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
    const from = Math.max(0, this.score - 4);
    const road = (width: number, colour: string, dash: number[] = []) => {
      g.strokeStyle = colour;
      g.lineWidth = width * s;
      g.lineJoin = 'round';
      g.lineCap = dash.length ? 'butt' : 'round';
      g.setLineDash(dash.map((d) => d * s));
      g.beginPath();
      for (let i = from; i < this.bends.length; i++) g[i === from ? 'moveTo' : 'lineTo'](px(this.bends[i].x), py(this.bends[i].y));
      g.stroke();
      g.setLineDash([]);
    };
    const half = this.half + 3;
    road(half * 2 + 20, 'rgba(14,20,18,.35)');
    road(half * 2 + 7, INK);
    road(half * 2 + 2, '#e9dcc0');
    road(half * 2 - 5, '#5d5a58');
    road(1.8, 'rgba(240,214,150,.75)', [11, 13]);
    g.strokeStyle = 'rgba(24,18,16,.5)';
    g.lineWidth = 3 * s;
    for (let i = 1; i < this.rubber.length; i++) {
      const [a, b] = [this.rubber[i - 1], this.rubber[i]];
      if (Math.hypot(a.x - b.x, a.y - b.y) > 14) continue;
      for (const side of [-6, 6]) {
        g.beginPath();
        g.moveTo(px(a.x + Math.cos(a.a) * side - Math.sin(a.a) * 9), py(a.y - Math.sin(a.a) * side - Math.cos(a.a) * 9));
        g.lineTo(px(b.x + Math.cos(b.a) * side - Math.sin(b.a) * 9), py(b.y - Math.sin(b.a) * side - Math.cos(b.a) * 9));
        g.stroke();
      }
    }
    for (let i = from; i < this.bends.length; i++) {
      const b = this.bends[i];
      if (!b.lamp || b.got) continue;
      const [x, y] = [px(b.x), py(b.y)];
      const glow = g.createRadialGradient(x, y, 0, x, y, 26 * s);
      glow.addColorStop(0, 'rgba(255,190,90,.75)');
      glow.addColorStop(1, 'rgba(255,190,90,0)');
      g.fillStyle = glow;
      g.fillRect(x - 26 * s, y - 26 * s, 52 * s, 52 * s);
      g.beginPath();
      g.arc(x, y, 7 * s, 0, TAU);
      g.fillStyle = '#f0b545';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 2 * s;
      g.stroke();
    }
    // She, from above: with her lamps on.
    g.save();
    g.translate(px(this.x), py(this.y));
    g.rotate(this.heading + this.fall * 5);
    const small = s * (1 - this.fall * 0.45);
    g.scale(small, small);
    if (!this.over) {
      const beam = g.createLinearGradient(0, -14, 0, -92);
      beam.addColorStop(0, 'rgba(255,240,190,.5)');
      beam.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(-8, -14);
      g.lineTo(-30, -92);
      g.lineTo(30, -92);
      g.lineTo(8, -14);
      g.fill();
    }
    g.fillStyle = 'rgba(16,12,10,.4)';
    g.fillRect(-8, -14, 22, 36);
    for (const [x, y] of [[-11.5, -12], [8.5, -12], [-11.5, 7], [8.5, 7]]) slab(g, x, y, 3, 8, 1, '#17130f', 0);
    slab(g, -10, -18, 20, 38, 6, '#d2432e', 2.2);
    slab(g, -7.5, -5, 15, 16, 3.5, '#211c1f', 0);
    slab(g, -6.5, -0.5, 13, 8, 2, '#e35a40', 0);
    g.fillStyle = '#fff3c9';
    g.fillRect(-8, -17, 4, 2.6);
    g.fillRect(4, -17, 4, 2.6);
    slab(g, -10, 16, 20, 3.4, 1, '#a52f1f', 1.4);
    g.restore();
  }
  private offRoad(x: number, y: number): number {
    let least = Infinity;
    for (let i = Math.max(1, this.score - 5); i < this.bends.length; i++) {
      const [a, b] = [this.bends[i - 1], this.bends[i]];
      if (y < a.y - 120 || y > b.y + 120) continue;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
      least = Math.min(least, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    }
    return least;
  }
}

// ---- Roof load -------------------------------------------------------------------------------------------------------
interface Piece { x: number; w: number; h: number; what: number }
/** The roof it all stands on: how wide, and how high over the ground. */
const ROOF = { w: 96, y: 74 };
const FREIGHT: Array<{ w: number; h: number }> = [{ w: 74, h: 34 }, { w: 60, h: 40 }, { w: 82, h: 28 }, { w: 66, h: 30 }];
class RoofLoad implements Game {
  score = 0;
  over = false;
  private pile: Piece[] = [];
  private t = Math.random() * 6;
  private hung: Piece | null = null;
  private falling: (Piece & { y: number; v: number }) | null = null;
  private lost: Array<Piece & { y: number; vx: number; vy: number; a: number; va: number }> = [];
  /** Two straps: what misses the pile altogether costs one. */
  private straps = 2;
  private eye = 0;
  private lean = 0;
  private square = 0;
  private wait = 0;

  constructor() {
    this.hang();
  }
  private hang(): void {
    const what = Math.floor(Math.random() * FREIGHT.length);
    const less = Math.max(0.66, 1 - this.score * 0.014);
    this.hung = { x: 0, what, w: FREIGHT[what].w * less, h: FREIGHT[what].h };
  }
  private get top(): number {
    return ROOF.y + this.pile.reduce((sum, p) => sum + p.h, 0);
  }
  private get swing(): number {
    return Math.sin(this.t * (1.5 + Math.min(1.5, this.score * 0.07))) * Math.min(118, 88 + this.score * 1.6);
  }
  /** Is it over the pile now? For checking that it can be played. */
  wants(): boolean {
    const under = this.pile[this.pile.length - 1];
    return !!this.hung && Math.abs(this.swing - (under?.x ?? 0) * 0.5) < 7;
  }
  step(dt: number, _held: boolean, struck: boolean): void {
    this.t += dt;
    this.eye += (Math.max(0, this.top - 190) - this.eye) * (1 - Math.exp(-dt * 4));
    this.square = Math.max(0, this.square - dt * 1.6);
    for (const p of this.lost) {
      p.vy -= 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.a += p.va * dt;
    }
    this.lost = this.lost.filter((p) => p.y > -240);
    if (this.over) return;
    if (this.falling) {
      const f = this.falling;
      f.v += 1100 * dt;
      f.y -= f.v * dt;
      if (f.y > this.top) return;
      this.land(f);
      this.falling = null;
      this.wait = 0.28;
    } else if (this.hung) {
      this.hung.x = this.swing;
      if (struck) {
        this.falling = { ...this.hung, y: this.top + 150, v: 0 };
        this.hung = null;
      }
    } else if ((this.wait -= dt) <= 0) this.hang();
  }
  private land(f: Piece): void {
    const under = this.pile[this.pile.length - 1] ?? { x: 0, w: ROOF.w, h: 0, what: 0 };
    const by = f.x - under.x;
    if (Math.abs(by) >= (f.w + under.w) / 2 - 3) {
      this.lost.push({ ...f, y: this.top - 20, vx: Math.sign(by) * 70, vy: -120, a: 0, va: Math.sign(by) * 5 });
      if (--this.straps < 0) this.over = true;
      return;
    }
    // (Near enough to square is square.)
    if (Math.abs(by) < 5) {
      f.x = under.x;
      this.square = 1;
    }
    this.pile.push({ x: f.x, w: f.w, h: f.h, what: f.what });
    this.score = this.pile.length;
    // From the top down: what stands on each piece must have its weight over that piece.
    let [mass, moment] = [0, 0];
    let worst = 0;
    for (let i = this.pile.length - 1; i >= 0; i--) {
      const p = this.pile[i];
      const m = p.w * p.h;
      mass += m;
      moment += m * p.x;
      const on = this.pile[i - 1] ?? { x: 0, w: ROOF.w };
      const [from, to] = [Math.max(p.x - p.w / 2, on.x - on.w / 2), Math.min(p.x + p.w / 2, on.x + on.w / 2)];
      const over = (moment / mass - (from + to) / 2) / ((to - from) / 2);
      if (Math.abs(over) > Math.abs(worst)) worst = over;
      if (Math.abs(over) <= 1) continue;
      for (const [k, q] of this.pile.splice(i).entries()) {
        const y = ROOF.y + this.pile.reduce((sum, r) => sum + r.h, 0) + k * 32;
        this.lost.push({ ...q, y, vx: Math.sign(over) * (50 + k * 34), vy: 40, a: 0, va: Math.sign(over) * (1.5 + k * 0.5) });
      }
      this.over = true;
      return;
    }
    this.lean = worst;
  }
  draw(g: G, w: number, h: number): void {
    const s = Math.min(w / 300, h / 330);
    const ground = h - 26 * s + this.eye * s;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#f0c98a');
    sky.addColorStop(1, '#f6e3bd');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d8593c';
    g.beginPath();
    g.arc(w * 0.76, ground - 212 * s - this.eye * 0.6 * s, 30 * s, 0, TAU);
    g.fill();
    for (const [n, colour, high] of [[1, '#c9a77a', 150], [2, '#9a9a76', 96]] as const) {
      g.fillStyle = colour;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w + 20; x += 20) g.lineTo(x, ground - this.eye * (0.25 * n) * s - (high * 0.6 + Math.sin(x / (90 * s) + n * 2) * high * 0.4) * s);
      g.lineTo(w, h);
      g.fill();
    }
    g.fillStyle = '#6d6a62';
    g.fillRect(0, ground, w, h);
    g.fillStyle = INK;
    g.fillRect(0, ground - 1.5 * s, w, 3 * s);
    g.save();
    g.translate(w / 2, ground);
    g.scale(s, s);
    g.lineJoin = 'round';
    this.car(g);
    // (The pile leans with how near it is to going.)
    const sway = this.lean * 0.05 * Math.sin(this.t * 3) * Math.min(1, this.pile.length / 5);
    let y = ROOF.y;
    this.pile.forEach((p, i) => {
      freight(g, p, p.x + sway * (i + 1) * 9, y, 0);
      y += p.h;
    });
    for (const p of this.lost) freight(g, p, p.x, p.y, p.a);
    if (this.falling) freight(g, this.falling, this.falling.x, this.falling.y, 0);
    const hook = this.top + 150;
    if (this.hung) {
      g.strokeStyle = INK;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(this.hung.x * 0.6, -(hook + 260));
      g.lineTo(this.hung.x, -(hook + this.hung.h + 20));
      g.moveTo(this.hung.x - this.hung.w * 0.36, -(hook + this.hung.h));
      g.lineTo(this.hung.x, -(hook + this.hung.h + 20));
      g.lineTo(this.hung.x + this.hung.w * 0.36, -(hook + this.hung.h));
      g.stroke();
      freight(g, this.hung, this.hung.x, hook, 0);
    }
    if (this.square > 0) {
      g.globalAlpha = Math.min(1, this.square * 2);
      g.strokeStyle = '#c8412f';
      g.lineWidth = 4;
      const p = this.pile[this.pile.length - 1];
      if (p) g.strokeRect(p.x - p.w / 2 - 7, -(this.top + 5), p.w + 14, p.h + 10);
      g.globalAlpha = 1;
    }
    g.restore();
    for (let i = 0; i < 2; i++) {
      g.globalAlpha = i < this.straps ? 1 : 0.25;
      slab(g, w - (30 + i * 24) * Math.min(1, s), 12, 16 * Math.min(1, s), 16 * Math.min(1, s), 4, '#e0a63a', 2);
    }
    g.globalAlpha = 1;
  }
  /** She, from the side. */
  private car(g: G): void {
    g.fillStyle = 'rgba(20,14,10,.35)';
    g.beginPath();
    g.ellipse(0, 1, 122, 6, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-118, -16);
    g.quadraticCurveTo(-122, -38, -104, -43);
    g.lineTo(-62, -48);
    g.quadraticCurveTo(-42, -72, -24, -73);
    g.lineTo(38, -73);
    g.quadraticCurveTo(66, -70, 84, -52);
    g.lineTo(112, -48);
    g.quadraticCurveTo(121, -44, 118, -16);
    g.closePath();
    g.fillStyle = '#d2432e';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.stroke();
    g.beginPath();
    g.moveTo(-50, -50);
    g.quadraticCurveTo(-36, -66, -22, -67);
    g.lineTo(36, -67);
    g.quadraticCurveTo(56, -65, 68, -52);
    g.closePath();
    g.fillStyle = '#211c1f';
    g.fill();
    g.fillStyle = '#d2432e';
    g.fillRect(10, -68, 5, 18);
    g.fillStyle = '#a52f1f';
    g.fillRect(-116, -24, 233, 6);
    slab(g, -117, -40, 14, 7, 2, '#fff3c9', 1.6);
    slab(g, 108, -43, 9, 8, 2, '#7c1f14', 1.6);
    for (const x of [-72, 74]) {
      g.beginPath();
      g.arc(x, -17, 18, 0, TAU);
      g.fillStyle = '#1b1614';
      g.fill();
      g.beginPath();
      g.arc(x, -17, 10.5, 0, TAU);
      g.fillStyle = '#c9ccc6';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(x, -17);
        g.lineTo(x + Math.cos((i / 5) * TAU - 0.3) * 10, -17 + Math.sin((i / 5) * TAU - 0.3) * 10);
        g.stroke();
      }
    }
  }
}
/** A crate, a bale of straw, a flat chest or a barrel on its side: its foot at y. */
function freight(g: G, p: Piece, x: number, y: number, turn: number): void {
  const { w, h } = p;
  g.save();
  g.translate(x, -(y + h / 2));
  g.rotate(turn);
  const [l, t] = [-w / 2, -h / 2];
  const line = (...at: Array<[number, number, number, number]>) => {
    g.lineWidth = 1.8;
    g.beginPath();
    for (const [a, b, c, d] of at) (g.moveTo(a, b), g.lineTo(c, d));
    g.stroke();
  };
  if (p.what === 0) {
    slab(g, l, t, w, h, 2, '#c08a4c');
    line([l, t + h / 3, -l, t + h / 3], [l, t + (h * 2) / 3, -l, t + (h * 2) / 3], [l + 9, t, l + 9, -t], [-l - 9, t, -l - 9, -t]);
  } else if (p.what === 1) {
    slab(g, l, t, w, h, 11, '#e0c06c');
    g.strokeStyle = INK;
    line([l + w * 0.28, t, l + w * 0.28, -t], [l + w * 0.72, t, l + w * 0.72, -t], [l + w * 0.4, t + h * 0.4, l + w * 0.6, t + h * 0.4], [l + w * 0.38, t + h * 0.65, l + w * 0.55, t + h * 0.65]);
  } else if (p.what === 2) {
    slab(g, l, t, w, h, 3, '#2f5d73');
    slab(g, -7, t + h * 0.3, 14, 11, 2, '#e0a63a', 1.8);
    g.strokeStyle = INK;
    line([l, t + h * 0.3, -l, t + h * 0.3]);
  } else {
    slab(g, l, t, w, h, 9, '#9a5b37');
    for (const at of [0.2, 0.74]) slab(g, l + w * at, t, w * 0.07, h, 0, '#4d4a47', 1.6);
  }
  g.restore();
}
