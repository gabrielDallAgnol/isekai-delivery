import * as THREE from 'three';

/**
 * The pointer at the screen's edge: a small tag with a name and a distance, and in it an arrow that turns toward
 * whatever it is for when that is out of sight: the door a load goes to, somebody hailing the car, or the red gate
 * and home. When the thing itself is on the page the tag sits under it and the arrow gives way to a plain mark.
 * (The arrow is long and thin on purpose: one as wide as it is long looks the same pointing three ways.)
 *
 * It keeps to a part of the page that is nobody's: under the papers at the top, over the pedals, and never at the
 * bottom's middle, which is where the car is. The page is touched only when what it shows has changed.
 */
export type PointerKind = 'door' | 'sender' | 'home';

const CSS = `
#g-point { position:fixed; left:0; top:0; z-index:4; pointer-events:none; display:none; will-change:transform; }
#g-point .tag { position:absolute; transform:translate(-50%,-50%); white-space:nowrap; background:rgba(28,22,24,.82); color:#fff7e8; font:700 13px/1 "Avenir Next","Hiragino Sans","Noto Sans",ui-sans-serif,system-ui,sans-serif; padding:7px 11px 7px 27px; border-radius:14px; box-shadow:0 2px 0 rgba(0,0,0,.35); font-variant-numeric:tabular-nums; }
#g-point .tag::before { content:""; position:absolute; left:10px; top:50%; width:9px; height:9px; margin-top:-5px; background:var(--mark); transform:rotate(45deg); border-radius:1px; }
#g-point.sender .tag::before { border-radius:50%; }
#g-point.home .tag::before { background:none; border:2.5px solid var(--mark); border-bottom:0; width:6px; height:7px; transform:none; margin-top:-5px; border-radius:0; }
#g-point.away .tag::before { display:none; }
#g-point .arrow { position:absolute; left:15px; top:50%; width:0; height:0; display:none; }
#g-point.away .arrow { display:block; }
#g-point .arrow::before { content:""; position:absolute; left:-8px; top:-5px; border:5px solid transparent; border-left:17px solid var(--mark); border-right:0; }
`;
const MARKS: Record<PointerKind, string> = { door: '#e9573c', sender: '#f2b13c', home: '#e9573c' };

export class Pointer {
  private el = document.createElement('div');
  private tag = document.createElement('div');
  private arrow = document.createElement('div');
  private words = document.createElement('span');
  /** Half the tag's width, measured when its words change. */
  private half = 70;
  private at = new THREE.Vector3();
  /** What it last showed, so that the page is touched only when that changes. */
  private last = { called: '', far: -1, kind: '', seen: false, x: -1, y: -1, turn: 99 };
  private shown = false;
  private measure = false;

  constructor(into: HTMLElement) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.el.id = 'g-point';
    this.tag.className = 'tag';
    this.arrow.className = 'arrow';
    this.tag.append(this.arrow, this.words);
    this.el.append(this.tag);
    into.appendChild(this.el);
  }

  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    this.el.style.display = 'none';
  }

  /** Point at a place in the world: called what, how far it is in metres, and what kind of thing it is. */
  show(eye: THREE.PerspectiveCamera, x: number, y: number, z: number, called: string, far: number, kind: PointerKind): void {
    const w = innerWidth;
    const h = innerHeight;
    const upright = h > w;
    // The part of the page that is free for it.
    // (On a page wider than it is tall the paper and the trouble marks fill the left down to the car's height, and the
    // buttons and the pedals the right: its part is the middle between them, from over the watch's words down.)
    const left = upright ? this.half + 8 : 222 + this.half;
    const right = upright ? w - this.half - 8 : Math.max(left, w - 220 - this.half);
    const top = upright ? 232 : 110;
    const bottom = upright ? h - 306 : h - 130;
    const at = this.at.set(x, y, z).project(eye);
    const behind = at.z > 1;
    let px = (at.x * 0.5 + 0.5) * w;
    let py = (-at.y * 0.5 + 0.5) * h;
    const seen = !behind && px > left && px < right && py > top - 60 && py < bottom;
    // (In sight and close by, nothing needs pointing at.)
    if (seen && far < 28) return this.hide();
    let turn = 0;
    if (seen) py = Math.max(top, Math.min(bottom, py + 30));
    else {
      // Out of sight: on the edge of the free part, in the direction it lies. What is behind the eye lies the other way about.
      const cx = w / 2;
      const cy = (top + bottom) / 2;
      let dx = px - cx;
      let dy = py - cy;
      if (behind) (dx = -dx), (dy = Math.abs(dy) + h);
      const long = Math.hypot(dx, dy) || 1;
      dx /= long;
      dy /= long;
      const reach = Math.min(dx > 0 ? (right - cx) / dx : dx < 0 ? (left - cx) / dx : Infinity, dy > 0 ? (bottom - cy) / dy : dy < 0 ? (top - cy) / dy : Infinity);
      px = cx + dx * reach;
      py = cy + dy * reach;
      // (Never at the middle of the bottom edge, where the car is: it goes to the corner on its own side.)
      if (py > bottom - 1) px = dx < 0 ? left : right;
      turn = Math.atan2(dy, dx);
    }
    const { last } = this;
    const metres = Math.round(far / 5) * 5;
    if (called !== last.called || metres !== last.far || kind !== last.kind || seen !== last.seen) {
      Object.assign(last, { called, far: metres, kind, seen });
      this.words.textContent = `${called}  ${metres} m`;
      this.el.className = seen ? kind : `${kind} away`;
      this.el.style.setProperty('--mark', MARKS[kind]);
      this.measure = true;
    }
    px = Math.round(px);
    py = Math.round(py);
    turn = Math.round(turn * 20) / 20;
    if (px !== last.x || py !== last.y) {
      last.x = px;
      last.y = py;
      this.el.style.transform = `translate(${px}px,${py}px)`;
    }
    // (What is remembered of the arrow is only ever what was last put on the page.)
    if (!seen && turn !== last.turn) {
      last.turn = turn;
      this.arrow.style.transform = `rotate(${turn}rad)`;
    }
    if (!this.shown) {
      this.shown = true;
      this.el.style.display = 'block';
    }
    // (New words are measured once they are on the page: a tag that is hidden has no width.)
    if (this.measure) {
      this.measure = false;
      this.half = this.tag.offsetWidth / 2 || this.half;
    }
  }
}
