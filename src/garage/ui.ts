import type { Art } from './art';
import type { Delivery } from './delivery';
import { DECOR, decorNamed, HEIGHTS, JOBS, METALS, MOST_SLIDES, PAINT_PRICE, PAINTS, PARTS, partNamed, SLOTS, WHEELS, yen, type DecorName, type Job, type PartName, type SlotName, type WheelName } from './goods';
import type { Free } from './home';
import { SPOT_NAMES, SPOTS, type SpotName } from './place';
import type { Save } from './save';

/**
 * The garage's page: words, buttons and papers laid over the picture. It holds no rules: it shows what it is given and
 * says what was pressed (`act`). Everything is reachable with one thumb on a phone held upright: papers come up from the
 * bottom edge, nothing to press is smaller than 44 pixels, and the picture stays in view above them. On a wide page
 * the papers stand at the right instead.
 */
export type Panel = 'jobs' | 'parts' | 'car' | 'room' | 'fit' | 'note' | null;
export interface Showing {
  panel: Panel;
  part: PartName | null;
  tab: 'paint' | 'wheels' | 'height';
  /** Being tried on and not yet paid for. */
  paint: string;
  wheel: WheelName;
  metal: string;
  spot: SpotName;
  /** The part being bolted on: which (null: back to the old one), how many are tight, and how far round the next is. */
  fit: { slot: SlotName; part: PartName | null; tight: number; turn: number } | null;
  /** A paper with words on it: the receipt at the town's gate, the pay when it comes home. */
  /** How the car is handled: easy, or drift (src/car/handling.ts). */
  easy: boolean;
  note: { title: string; rows: Array<[string, string]>; words: string; buttons: Array<[string, string]> } | null;
}

const CSS = `
.g { --paper:#efe3c8; --edge:#cdb98d; --ink:#231a16; --soft:#6d5a4a; --red:#c8412f; --steel:#3f5f63; font:15px/1.35 "Avenir Next","Hiragino Sans","Noto Sans",ui-sans-serif,system-ui,sans-serif; color:var(--ink); }
.g button { font:inherit; color:inherit; border:0; background:none; padding:0; margin:0; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; }
.g button:focus-visible { outline:3px solid #f2b13c; outline-offset:2px; }
.g button:disabled { cursor:default; }
.g .up { font-weight:800; letter-spacing:.07em; text-transform:uppercase; font-size:12px; }
.g .num { font-variant-numeric:tabular-nums; font-weight:750; }
#g-money { position:fixed; left:12px; top:calc(10px + env(safe-area-inset-top)); z-index:4; background:var(--paper); padding:7px 14px 7px 24px; border-radius:3px 6px 6px 3px; box-shadow:0 2px 0 rgba(0,0,0,.35); font-size:18px; transform:rotate(-1.2deg); }
#g-money::before { content:""; position:absolute; left:9px; top:50%; width:7px; height:7px; margin-top:-4px; border-radius:50%; background:#2b2220; }
#g-foot { position:fixed; left:0; right:0; bottom:0; z-index:4; padding:0 10px calc(12px + env(safe-area-inset-bottom)); display:flex; flex-direction:column; gap:9px; align-items:center; pointer-events:none; }
#g-foot > * { pointer-events:auto; }
#g-go { min-height:58px; width:min(100%,420px); background:var(--red)!important; color:#fff7e8!important; border-radius:10px; box-shadow:0 4px 0 #7e2417; font-size:19px!important; font-weight:800!important; }
#g-go small { display:block; font-weight:500; font-size:12.5px; opacity:.92; }
#g-go:active { transform:translateY(3px); box-shadow:0 1px 0 #7e2417; }
#g-tabs { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; width:min(100%,420px); }
#g-tabs button { min-height:50px; background:var(--paper); border-radius:8px; box-shadow:0 3px 0 rgba(0,0,0,.4); font-weight:750; }
#g-tabs button:active { transform:translateY(2px); }
#g-sheet { position:fixed; left:0; right:0; bottom:0; z-index:6; height:min(47vh,430px); background:var(--paper); border-top:5px solid var(--steel); box-shadow:0 -8px 24px rgba(0,0,0,.4); display:flex; flex-direction:column; }
#g-sheet header { display:flex; align-items:center; gap:10px; padding:6px 6px 6px 16px; border-bottom:1.5px dashed var(--edge); }
#g-sheet h2 { margin:0; flex:1; font-size:17px; font-weight:800; }
#g-sheet .shut { width:46px; height:44px; font-size:26px; line-height:1; color:var(--soft); }
#g-sheet .in { flex:1; overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:12px 16px calc(16px + env(safe-area-inset-bottom)); }
@media (min-aspect-ratio:1/1) {
  #g-sheet { left:auto; top:0; width:min(390px,46vw); height:auto; border-top:0; border-left:5px solid var(--steel); }
  #g-foot { flex-direction:row; justify-content:center; }
  #g-go { width:240px; } #g-tabs { width:380px; }
}
.g .main { display:block; width:100%; min-height:52px; margin-top:12px; border-radius:9px; background:var(--red); color:#fff7e8; font-weight:800; font-size:17px; box-shadow:0 3px 0 #7e2417; }
.g .in > .main { position:sticky; bottom:0; }
.g .main:disabled { background:#b9a88a; color:#54463a; box-shadow:none; }
.g .plain { display:block; width:100%; min-height:46px; margin-top:8px; border-radius:9px; border:2px solid var(--steel); color:var(--steel); font-weight:750; }
/* The computer. */
#g-sheet.crt { background:#0c1f18; border-color:#d9cfae; color:#9ff2bb; font-family:ui-monospace,Menlo,Consolas,monospace; background-image:repeating-linear-gradient(0deg,rgba(0,0,0,.2) 0 2px,transparent 2px 4px); }
.crt header { border-color:#2f6b4c!important; } .crt .shut { color:#9ff2bb!important; }
.crt .job { display:block; width:100%; text-align:left; border:1.5px solid #2f6b4c; padding:11px 12px; margin-bottom:10px; }
.crt .job.on { border-color:#9ff2bb; background:rgba(143,242,187,.1); }
.crt .job b { font-size:15.5px; } .crt .tag { background:#9ff2bb; color:#0c1f18; padding:1px 7px; font-weight:800; margin-right:8px; font-size:13px; }
.crt .job p { margin:6px 0 7px; color:#79c795; font-size:13px; line-height:1.4; }
.crt .pay { display:flex; justify-content:space-between; gap:10px; font-size:13px; }
.crt .foot { color:#79c795; font-size:12.5px; margin:2px 0 0; }
/* Parts. */
.g .rack { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
.g .thing { position:relative; min-height:96px; padding:6px 4px 7px; border-radius:7px; background:#e3d3ae; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:3px; font-size:12.5px; line-height:1.15; font-weight:650; text-align:center; }
.g .thing img { height:52px; max-width:86%; object-fit:contain; }
.g .thing em { font-style:normal; font-weight:750; font-size:12px; color:var(--soft); font-variant-numeric:tabular-nums; }
.g .thing.on { box-shadow:inset 0 0 0 3px var(--red); } .g .thing.on em { color:var(--red); }
.g .thing.far { opacity:.62; }
.g .part { display:grid; grid-template-columns:92px 1fr; gap:14px; align-items:center; } .g .part img { width:92px; height:92px; object-fit:contain; }
.g .part p { margin:0 0 7px; } .g .part b.g1 { color:#2f6a4c; } .g .part b.t1 { color:var(--red); }
.g .row { display:flex; gap:8px; overflow-x:auto; touch-action:pan-x; margin:0 -16px; padding:0 16px 4px; } .g .row .thing { flex:none; width:94px; }
.g .asis { width:44px; height:44px; margin-bottom:4px; border-radius:50%; border:9px solid #37343a; background:radial-gradient(circle,#8b9095 0 18%,#c9cdcf 20% 100%); box-sizing:border-box; }
/* Bolting on. */
.g .bolts { display:flex; gap:16px; align-items:center; justify-content:center; }
#g-hold { flex:none; width:190px; height:190px; border-radius:50%; touch-action:none; user-select:none; -webkit-user-select:none; }
#g-hold svg { width:100%; height:100%; display:block; pointer-events:none; }
.g .bolts div { max-width:170px; }
/* The car's looks. */
.g .seg { display:flex; gap:6px; margin-bottom:12px; } .g .seg button { flex:1; min-height:44px; border-radius:7px; background:#e3d3ae; font-weight:700; } .g .seg .on { background:var(--steel); color:#fff7e8; }
.g .paints { display:grid; grid-template-columns:repeat(6,1fr); gap:9px; } .g .paints button { aspect-ratio:1; min-height:44px; border-radius:50%; box-shadow:inset 0 0 0 2px rgba(35,26,22,.55), inset 9px 9px 0 -3px rgba(255,255,255,.22); position:relative; }
.g .paints .on { outline:3.5px solid var(--red); outline-offset:2.5px; } .g .paints .new::after { content:""; position:absolute; right:0; bottom:0; width:13px; height:13px; border-radius:50%; background:var(--paper); border:2px solid var(--ink); }
.g .line { display:flex; justify-content:space-between; gap:10px; margin:12px 0 0; align-items:baseline; }
.g .chips { display:flex; gap:7px; overflow-x:auto; touch-action:pan-x; margin:0 -16px 12px; padding:0 16px 3px; } .g .chips button { flex:none; min-height:44px; padding:0 13px; border-radius:22px; background:#e3d3ae; font-weight:700; font-size:13.5px; } .g .chips .on { background:var(--steel); color:#fff7e8; }
.g table { width:100%; border-collapse:collapse; } .g td { padding:7px 0; border-bottom:1.5px dashed var(--edge); } .g td:last-child { text-align:right; font-weight:750; font-variant-numeric:tabular-nums; } .g tr:last-child td { font-size:19px; font-weight:800; border-bottom:0; }
/* On the road. */
#g-road { position:fixed; left:10px; right:10px; top:calc(10px + env(safe-area-inset-top)); z-index:4; display:flex; align-items:flex-start; justify-content:space-between; gap:8px; pointer-events:none; }
#g-road .slip { background:var(--paper); border-radius:5px; padding:8px 12px 9px; box-shadow:0 2px 0 rgba(0,0,0,.35); min-width:172px; }
#g-road .meter { height:9px; background:#c9b78f; border-radius:3px; margin:5px 0 7px; overflow:hidden; } #g-road .meter i { display:block; height:100%; background:#2f6a4c; }
#g-road .marks { display:flex; gap:5px; align-items:center; } #g-road .marks i { width:11px; height:11px; transform:rotate(45deg); border:2px solid var(--ink); margin-right:3px; } #g-road .marks i.on { background:var(--red); border-color:var(--red); } #g-road .marks i.now { background:#f2b13c; }
#g-road .side { display:flex; flex-direction:column; gap:7px; pointer-events:auto; } #g-road .side button { min-height:44px; min-width:76px; padding:0 12px; border-radius:7px; background:rgba(28,22,24,.72); color:#fff7e8; font-weight:700; font-size:13.5px; }
#g-toast { position:fixed; left:50%; top:22%; transform:translateX(-50%); z-index:5; background:var(--ink); color:#fff2d8; font-weight:750; font-size:17px; padding:9px 18px; border-radius:5px; white-space:nowrap; max-width:92vw; overflow:hidden; text-overflow:ellipsis; pointer-events:none; }
#g-toast.good { background:var(--red); }
#g-hint { background:rgba(28,22,24,.78); color:#fff2d8; border-radius:6px; padding:7px 13px; font-size:14px; text-align:center; pointer-events:none!important; }
#g-black { position:fixed; inset:0; background:#000; z-index:3; pointer-events:none; display:none; }
body.at-home #pedals { display:none!important; }
`;

export class Ui {
  private root = document.createElement('div');
  private money = document.createElement('div');
  private foot = document.createElement('div');
  private sheet = document.createElement('div');
  private road = document.createElement('div');
  private toast = document.createElement('div');
  private black = document.createElement('div');
  private images = new Map<string, string>();
  private toastFor = 0;
  private roadSaid = '';
  private turned: SVGElement | null = null;

  constructor(
    private art: Art,
    private act: (what: string, with_: string) => void,
    hold: (down: boolean) => void
  ) {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.root.className = 'g';
    this.money.id = 'g-money';
    this.money.className = 'num';
    this.foot.id = 'g-foot';
    this.sheet.id = 'g-sheet';
    this.road.id = 'g-road';
    this.toast.id = 'g-toast';
    this.black.id = 'g-black';
    this.toast.setAttribute('role', 'status');
    this.toast.style.display = 'none';
    this.root.append(this.black, this.money, this.foot, this.sheet, this.road, this.toast);
    document.body.appendChild(this.root);
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (b && !(b as HTMLButtonElement).disabled) this.act(b.dataset.act!, b.dataset.with ?? '');
    });
    // Holding the spanner: down anywhere on the bolts, up anywhere at all.
    this.root.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('#g-hold')) (e.preventDefault(), hold(true));
    });
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const end of ['pointerup', 'pointercancel', 'blur']) addEventListener(end, () => hold(false));
    this.root.addEventListener('keydown', (e) => {
      if (['Space', 'Enter'].includes(e.code) && (e.target as HTMLElement).id === 'g-hold') (e.preventDefault(), hold(true));
    });
    addEventListener('keyup', (e) => ['Space', 'Enter'].includes(e.code) && hold(false));
  }

  private image(kind: 'parts' | 'wheels' | 'decor', name: string): string {
    const key = `${kind}/${name}`;
    let url = this.images.get(key);
    if (!url) {
      const from = (this.art[kind] as Map<string, HTMLCanvasElement>).get(name);
      if (!from) return '';
      const small = document.createElement('canvas');
      const scale = Math.min(1, 200 / Math.max(from.width, from.height));
      small.width = Math.max(1, Math.round(from.width * scale));
      small.height = Math.max(1, Math.round(from.height * scale));
      small.getContext('2d')!.drawImage(from, 0, 0, small.width, small.height);
      this.images.set(key, (url = small.toDataURL()));
    }
    return url;
  }

  /** What part of the page is left for the picture. */
  free(open: boolean): Free {
    const all = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (!open || this.sheet.style.display === 'none') return all;
    const at = this.sheet.getBoundingClientRect();
    return innerWidth >= innerHeight ? { ...all, right: at.left } : { ...all, top: 0, bottom: at.top };
  }

  veil(dark: number): void {
    this.black.style.display = dark > 0.002 ? 'block' : 'none';
    this.black.style.opacity = String(dark);
  }

  say(words: string, good = false, seconds = 1.8): void {
    this.toast.textContent = words;
    this.toast.className = good ? 'good' : '';
    this.toast.style.display = 'block';
    this.toastFor = seconds;
  }
  step(dt: number): void {
    if (this.toastFor > 0 && (this.toastFor -= dt) <= 0) this.toast.style.display = 'none';
  }

  /** Everything at home. `mode` says whether the car is standing, leaving, or away. */
  show(mode: 'home' | 'leaving' | 'road', save: Save, s: Showing, hint: string): void {
    const home = mode === 'home';
    this.money.style.display = mode === 'road' ? 'none' : 'block';
    this.money.textContent = yen(save.money);
    this.road.style.display = mode === 'road' && !s.panel ? 'flex' : 'none';
    const job = JOBS.find((j) => j.name === save.job);
    this.foot.style.display = s.panel ? 'none' : 'flex';
    if (home) {
      this.foot.innerHTML = `${hint ? `<div id="g-hint">${hint}</div>` : ''}<button id="g-go" data-act="out">Drive out<small>${job ? `${job.load}, to the town gate` : 'No load: just the road'}</small></button>
      <div id="g-tabs">${[['jobs', 'Jobs'], ['parts', 'Parts'], ['car', 'Car'], ['room', 'Room']].map(([k, t]) => `<button data-act="open" data-with="${k}">${t}</button>`).join('')}</div>`;
    } else this.foot.innerHTML = mode === 'leaving' ? `<div id="g-hint" style="position:fixed;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);white-space:nowrap">${hint}</div>` : '';
    if (mode === 'leaving') this.foot.insertAdjacentHTML('beforeend', `<button data-act="stay" class="up" style="position:fixed;right:12px;top:calc(10px + env(safe-area-inset-top));min-height:44px;padding:0 14px;border-radius:7px;background:rgba(28,22,24,.72);color:#fff7e8">Stay</button>`);

    const { sheet } = this;
    const kept = sheet.dataset.panel === s.panel ? (sheet.querySelector('.in')?.scrollTop ?? 0) : 0;
    const chipsAt = sheet.querySelector('.chips, .row')?.scrollLeft ?? 0;
    sheet.dataset.panel = s.panel ?? '';
    sheet.style.display = s.panel ? 'flex' : 'none';
    sheet.className = s.panel === 'jobs' ? 'crt' : '';
    if (!s.panel) return;
    const [title, body] = this.panel(save, s);
    sheet.innerHTML = `<header><h2>${title}</h2>${s.panel === 'note' ? '' : '<button class="shut" data-act="close" aria-label="Close">×</button>'}</header><div class="in">${body}</div>`;
    sheet.querySelector('.in')!.scrollTop = kept;
    const chips = sheet.querySelector('.chips, .row');
    if (chips) {
      chips.scrollLeft = chipsAt;
      const on = chips.querySelector<HTMLElement>('.on');
      if (on && (on.offsetLeft < chips.scrollLeft || on.offsetLeft + on.offsetWidth > chips.scrollLeft + chips.clientWidth)) chips.scrollLeft = on.offsetLeft - 16;
    }
    this.turned = sheet.querySelector('#g-hold svg');
    if (s.fit) this.turn(s.fit);
  }

  private pay(save: Save, act: string, with_: string, words: string, price: number): string {
    const short = price - save.money;
    return `<button class="main" data-act="${act}" data-with="${with_}" ${short > 0 ? 'disabled' : ''}>${short > 0 ? `${yen(price)}: you are ${yen(short)} short` : price ? `${words}, ${yen(price)}` : words}</button>`;
  }

  private panel(save: Save, s: Showing): [string, string] {
    if (s.panel === 'jobs')
      return [
        'JOB BOARD',
        `${JOBS.map((j: Job) => {
          const on = save.job === j.name;
          const times = save.done[j.name] ?? 0;
          return `<button class="job ${on ? 'on' : ''}" data-act="job" data-with="${j.name}" aria-pressed="${on}"><span class="tag">${j.tag}</span><b>${j.title}</b><p>${j.asks}</p><span class="pay"><span>${yen(j.pays)} if whole</span><span>+${yen(j.slide)} a clean slide</span></span><span class="pay" style="margin-top:5px"><span>${times ? `done ${times} time${times > 1 ? 's' : ''}` : '&nbsp;'}</span><span>${on ? 'LOADED &#9632;' : 'TAKE IT &gt;'}</span></span></button>`;
        }).join('')}<p class="foot">Nobody pays for speed. Up to ${MOST_SLIDES} slides count on one run.</p>`,
      ];
    if (s.panel === 'parts') {
      const part = partNamed(s.part);
      if (!part)
        return [
          'The rack',
          `<div class="rack">${PARTS.map((p) => {
            const on = save.fitted[p.slot] === p.name;
            const mine = save.parts.includes(p.name);
            return `<button class="thing ${on ? 'on' : ''}" data-act="part" data-with="${p.name}"><img src="${this.image('parts', p.name)}" alt="">${p.title}<em>${on ? 'On the car' : mine ? 'Yours' : yen(p.price)}</em></button>`;
          }).join('')}</div>
          <div class="seg" style="margin:14px 0 8px"><button class="${s.easy ? 'on' : ''}" data-act="handling" data-with="easy">Easy handling</button><button class="${s.easy ? '' : 'on'}" data-act="handling" data-with="drift">Drift handling</button></div>
          <p style="color:var(--soft);margin:0;font-size:13.5px">${s.easy ? 'The car holds its line. It slides for as long as the handbrake is held.' : 'Firm steering with the throttle down is enough to slide.'}</p>`,
        ];
      const on = save.fitted[part.slot] === part.name;
      const mine = save.parts.includes(part.name);
      const was = partNamed(save.fitted[part.slot]);
      return [
        part.title,
        `<div class="part"><img src="${this.image('parts', part.name)}" alt=""><div><p><b class="g1">Gives</b> ${part.gives}</p><p><b class="t1">Takes</b> ${part.takes}</p></div></div>
        ${on ? `<button class="main" data-act="fit" data-with="-${part.slot}">Take it off</button>` : mine ? `<button class="main" data-act="fit" data-with="${part.name}">Put it on</button>` : this.pay(save, 'buy', part.name, 'Buy it and put it on', part.price)}
        <button class="plain" data-act="part" data-with="">Back to the rack</button>
        <p style="color:var(--soft);margin:10px 0 0;font-size:13.5px">${on ? `Goes back to: ${SLOTS[part.slot].stock.toLowerCase()}.` : `Comes off: ${(was?.title ?? SLOTS[part.slot].stock).toLowerCase()}. ${was ? 'It is yours, and goes on the rack.' : ''}`}</p>`,
      ];
    }
    if (s.panel === 'fit' && s.fit) {
      const { slot, part } = s.fit;
      const n = SLOTS[slot].bolts;
      const nuts = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return `<g transform="translate(${100 + Math.sin(a) * 52} ${100 - Math.cos(a) * 52})"><circle r="21" fill="none" stroke="#231a16" stroke-opacity=".2" stroke-width="5"/><circle class="arc" r="21" fill="none" stroke="#c8412f" stroke-width="5" stroke-dasharray="0 132" transform="rotate(-90)"/><g class="nut"><path d="M0 -14 L12.1 -7 V7 L0 14 L-12.1 7 V-7 Z" fill="#c9ccc6" stroke="#231a16" stroke-width="2.6"/><circle r="5.4" fill="#6b716f" stroke="#231a16" stroke-width="2"/><path class="mark" d="M0 -13 V-6" stroke="#c8412f" stroke-width="3.4"/></g></g>`;
      }).join('');
      return [
        part ? partNamed(part)!.title : SLOTS[slot].stock,
        `<div class="bolts"><button id="g-hold" aria-label="Hold to tighten"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" fill="#8f9a9a" stroke="#231a16" stroke-width="4"/><circle cx="100" cy="100" r="84" fill="#aab2b0" stroke="#231a16" stroke-opacity=".35" stroke-width="2"/><circle cx="100" cy="100" r="17" fill="#6b7473" stroke="#231a16" stroke-width="3"/>${nuts}</svg></button><div><p style="margin:0 0 6px;font-weight:800;font-size:18px" id="g-turns"></p><p style="margin:0;color:var(--soft)">Press and hold until it bites, then let go for the next.</p></div></div>`,
      ];
    }
    if (s.panel === 'car') {
      const tabs = `<div class="seg">${(['paint', 'wheels', 'height'] as const).map((t) => `<button class="${s.tab === t ? 'on' : ''}" data-act="tab" data-with="${t}">${{ paint: 'Paint', wheels: 'Wheels', height: 'Height' }[t]}</button>`).join('')}</div>`;
      if (s.tab === 'paint') {
        const chosen = PAINTS.find((p) => p.name === s.paint)!;
        const mine = save.paints.includes(s.paint);
        return ['The car', `${tabs}<div class="paints">${PAINTS.map((p) => `<button class="${p.name === s.paint ? 'on' : ''} ${save.paints.includes(p.name) ? '' : 'new'}" style="background:#${p.hex.toString(16).padStart(6, '0')}" data-act="paint" data-with="${p.name}" aria-label="${p.title}"></button>`).join('')}</div><div class="line"><b>${chosen.title}</b><span>${mine ? (save.paint === s.paint ? 'On the car' : '') : 'Trying it on'}</span></div>${mine ? '' : this.pay(save, 'spray', '', 'Spray it', PAINT_PRICE)}`];
      }
      if (s.tab === 'wheels') {
        const chosen = WHEELS.find((w) => w.name === s.wheel)!;
        const mine = save.wheels.includes(s.wheel);
        const metals = s.wheel === 'own' ? '' : `<div class="paints" style="margin-top:12px">${METALS.map((m) => `<button class="${m.name === s.metal ? 'on' : ''}" style="background:${m.name === 'silver' ? '#b9bec2' : `#${m.hex.toString(16).padStart(6, '0')}`}" data-act="metal" data-with="${m.name}" aria-label="${m.title}"></button>`).join('')}</div>`;
        return ['The car', `${tabs}<div class="row">${WHEELS.map((w) => `<button class="thing ${w.name === s.wheel ? 'on' : ''}" data-act="wheel" data-with="${w.name}">${w.name === 'own' ? '<span class="asis"></span>' : `<img src="${this.image('wheels', w.name)}" alt="">`}${w.title}<em>${save.wheels.includes(w.name) ? (save.wheel === w.name ? 'On the car' : 'Yours') : yen(w.price)}</em></button>`).join('')}</div>${metals}${mine ? '' : this.pay(save, 'wheels', '', `Buy ${chosen.title.toLowerCase()}`, chosen.price)}`];
      }
      return ['The car', `${tabs}<div class="rack" style="grid-template-columns:repeat(2,1fr)">${HEIGHTS.map((h) => `<button class="thing ${h.name === save.height ? 'on' : ''}" style="min-height:60px;justify-content:center;font-size:15px" data-act="height" data-with="${h.name}">${h.title}</button>`).join('')}</div><p style="color:var(--soft);margin:12px 0 0">Free: it is a spanner and ten minutes. It is only looks, and changes nothing about how the car drives.</p>`];
    }
    if (s.panel === 'room') {
      const spot = SPOTS[s.spot];
      const here = save.hung[s.spot];
      const fits = DECOR.filter((d) => d.kind === spot.kind);
      return [
        'The room',
        `<div class="chips">${SPOT_NAMES.map((n) => `<button class="${n === s.spot ? 'on' : ''}" data-act="spot" data-with="${n}">${SPOTS[n].says}</button>`).join('')}</div>
        <div class="rack">${fits.map((d) => {
          const mine = save.decor.includes(d.name);
          const job = JOBS.find((j) => j.name === d.from);
          const elsewhere = SPOT_NAMES.some((n) => n !== s.spot && save.hung[n] === d.name);
          const short = !mine && !d.from && (d.price ?? 0) > save.money;
          return `<button class="thing ${here === d.name ? 'on' : ''} ${mine || (!d.from && !short) ? '' : 'far'}" data-act="decor" data-with="${d.name}" ${!mine && (d.from || short) ? 'disabled' : ''}><img src="${this.image('decor', d.name)}" alt="">${d.title}<em>${here === d.name ? 'Take it down' : mine ? (elsewhere ? 'Move it here' : 'Put it here') : d.from ? `A gift: ${job!.tag.toLowerCase()} job` : yen(d.price!)}</em></button>`;
        }).join('')}</div>`,
      ];
    }
    const note = s.note!;
    return [note.title, `${note.words ? `<p style="margin:0 0 8px">${note.words}</p>` : ''}${note.rows.length ? `<table>${note.rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>` : ''}${note.buttons.map(([act, words], i) => `<button class="${i ? 'plain' : 'main'}" data-act="${act}">${words}</button>`).join('')}`];
  }

  /** The nuts as they are now: called while one is being turned, without drawing the paper again. */
  turn(fit: NonNullable<Showing['fit']>): void {
    const n = SLOTS[fit.slot].bolts;
    // (Tightened across from one another, as it should be done.)
    const order = Array.from({ length: n }, (_, i) => (n % 2 ? (i * Math.ceil(n / 2)) % n : i % 2 ? ((i - 1) / 2 + n / 2) % n : i / 2));
    this.turned?.querySelectorAll('.arc').forEach((arc, i) => {
      const place = order.indexOf(i);
      const done = place < fit.tight ? 1 : place === fit.tight ? fit.turn : 0;
      arc.setAttribute('stroke-dasharray', `${done * 132} 132`);
      arc.setAttribute('stroke', done === 1 ? '#2f6a4c' : '#c8412f');
      const nut = arc.parentElement!.querySelector('.nut')!;
      nut.setAttribute('transform', `rotate(${done * 300}) scale(${place === fit.tight ? 1.12 : 1})`);
    });
    const left = this.sheet.querySelector('#g-turns');
    if (left) left.textContent = `${fit.tight} of ${n} tight`;
  }

  /** The slip of paper on the road. */
  roadSlip(d: Delivery, left: number, handed: boolean): void {
    const whole = Math.round(d.whole * 100);
    const now = d.sliding > 0.25;
    const said = [whole, d.slides, now, Math.round(left / 10), handed, d.job?.name].join();
    if (said === this.roadSaid) return;
    this.roadSaid = said;
    const slip = d.job && !handed ? `<div class="slip"><span class="up">Load</span> <span class="num" style="float:right">${whole}%</span><div class="meter"><i style="width:${whole}%;background:${whole > 60 ? '#2f6a4c' : whole > 30 ? '#c98a2b' : '#c8412f'}"></i></div><div class="marks">${Array.from({ length: MOST_SLIDES }, (_, i) => `<i class="${i < d.slides ? 'on' : i === d.slides && now ? 'now' : ''}"></i>`).join('')}<span class="num" style="margin-left:auto;font-size:13px">${Math.max(0, Math.round(left / 10) * 10)} m</span></div></div>` : `<div class="slip"><span class="up">${handed ? 'Load delivered' : 'No load'}</span><div style="font-size:13.5px;margin-top:2px">Home is up through the red gate.</div></div>`;
    this.road.innerHTML = `${slip}<div class="side"><button data-act="home">Go home</button><button data-act="unstick">Back on road</button></div>`;
  }
}

export const decorTitle = (name: DecorName): string => decorNamed(name)!.title;
