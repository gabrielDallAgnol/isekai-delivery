/** The bench's page: how it looks. Drawn like a survey map, since that is what its main picture is. */
export const LOOK = `
:root{color-scheme:light dark;--sea:light-dark(#bfe3ee,#0d1c24);--land:light-dark(#fbfbf2,#12262f);--field:light-dark(#eef0e0,#1a333e);--ink:light-dark(#13242e,#eaf2ee);--soft:light-dark(#4a5a62,#a5b7bc);--line:light-dark(#cfd3c2,#2c4854);--brown:light-dark(#a8551b,#d58f58);--magenta:light-dark(#d6127e,#ff6db4);--road:light-dark(#ffffff,#2f4c59);--a:light-dark(#257de0,#338ced);--b:light-dark(#f47230,#e76624)}
:root[data-theme=light]{color-scheme:light}
:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html,body{height:auto;min-height:100%}
body{margin:0;background:var(--land);color:var(--ink);font:16px/1.5 Overpass,ui-sans-serif,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(22px,3vw,30px);font-weight:800;line-height:1.1}
h2{font-size:clamp(24px,3.4vw,38px);font-weight:800;line-height:1.08;text-wrap:balance}
h3{font-size:18px;font-weight:800;line-height:1.2}
p{max-width:70ch}
small,.small{font-size:14px;color:var(--soft)}
.band{padding:clamp(18px,2.4vw,32px) max(4vw,16px)}
.band>*{max-width:1240px;margin-inline:auto}
.sea{background:var(--sea)}
header.band{padding-bottom:0}
header>div{display:flex;flex-wrap:wrap;gap:10px 28px;align-items:end;justify-content:space-between}
nav{display:flex;gap:4px}
nav a{padding:10px 16px;min-height:44px;color:var(--ink);text-decoration:none;font-weight:600;border-radius:8px 8px 0 0}
nav a[aria-current]{background:var(--land)}
button,select,input{font:inherit;color:inherit}
button,select,input[type=number]{min-height:44px;border:1px solid var(--line);border-radius:8px;background:var(--land);padding:6px 12px}
button{cursor:pointer;font-weight:600}
button:hover,select:hover{border-color:var(--ink)}
button[aria-pressed=true],button.main{background:var(--ink);color:var(--land);border-color:var(--ink)}
button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:3px solid var(--magenta);outline-offset:2px}
select{width:100%}
input[type=number]{width:100%;font-variant-numeric:tabular-nums}
input[type=range]{width:100%;height:32px;accent-color:var(--magenta)}
label{display:block;font-size:14px;color:var(--soft)}
label>*{display:block;margin-top:2px;font-size:16px;color:var(--ink)}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.stackd{display:grid;gap:14px}
.gridd{display:grid;gap:clamp(16px,2.4vw,32px)}
.key{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;color:#fff;font-weight:800;font-size:14px;line-height:1;padding-top:2px;flex:none}
.key.a{background:var(--a)}.key.b{background:var(--b);color:#13242e}
.big{font-size:clamp(34px,5vw,54px);font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
.drive{grid-template-columns:minmax(0,300px) minmax(0,1fr)}
.side{display:grid;gap:10px;padding:14px;border-radius:10px;background:var(--land)}
.side details>div{display:grid;gap:8px;margin-top:10px}
.part{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;font-size:15px}
.seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.seg button{border:0;border-radius:0;min-width:36px;min-height:36px;padding:2px 8px}
.seg.wide{display:grid;grid-auto-flow:column;grid-auto-columns:1fr}
.seg.wide button{min-height:44px}
summary{cursor:pointer;font-weight:600;min-height:32px;padding-top:4px}
.map{position:relative;border-radius:10px;overflow:hidden;background:var(--field);height:clamp(300px,54vh,560px)}
.map canvas{width:100%;height:100%;display:block}
.said{display:grid;grid-template-columns:1fr 1fr;gap:12px 28px}
.said div{display:grid;gap:2px}
.live{display:grid;grid-template-columns:auto repeat(6,minmax(0,1fr));gap:4px 12px;align-items:center;font-variant-numeric:tabular-nums}
.live b{font-size:14px;color:var(--soft);font-weight:400}
.meter{display:block;height:8px;border-radius:4px;background:var(--line);overflow:hidden;position:relative}
.meter i{position:absolute;inset:0 auto 0 0;background:var(--ink)}
svg{display:block;width:100%;overflow:visible}
svg text{fill:var(--soft);font-size:13px;font-family:inherit}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
th{font-weight:600;font-size:14px;color:var(--soft);text-align:end;vertical-align:bottom;padding:6px 10px}
td{text-align:end;padding:7px 10px;border-top:1px solid var(--line)}
th:first-child,td:first-child{text-align:start;padding-inline-start:0}
tr.pick td{background:var(--field)}
.bar{display:grid;grid-template-columns:minmax(88px,150px) minmax(0,1fr) 5.5em;gap:12px;align-items:center;min-height:32px;font-variant-numeric:tabular-nums}
.bar u{display:block;height:16px;background:var(--brown);border-radius:0 4px 4px 0;text-decoration:none;min-width:2px}
.bar u.hot{background:var(--magenta)}
.cell{border-inline-start:2px solid var(--land)}
.odd{color:var(--magenta);font-weight:600;font-size:14px}
.better{font-weight:800}
.progress{height:10px;border-radius:5px;background:var(--line);overflow:hidden}
.progress i{display:block;height:100%;background:var(--magenta)}
.strip{position:relative;height:150px;margin-top:8px}
.nums{display:grid;grid-template-columns:minmax(120px,1.2fr) repeat(3,minmax(76px,1fr));gap:8px;align-items:center;padding:5px}
.tip{position:fixed;z-index:30;pointer-events:none;background:var(--ink);color:var(--land);padding:6px 10px;border-radius:6px;font-size:14px;line-height:1.35;max-width:260px}
.note{background:var(--field);border-radius:10px;padding:12px 14px}
.changed{background:var(--magenta);color:light-dark(#fff,#13242e)}
.changed>div{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between}
.changed button{color:var(--ink)}
.own{position:fixed;inset:0;z-index:10;background:var(--field);touch-action:none;user-select:none;-webkit-user-select:none}
.own canvas{position:absolute;inset:0;width:100%;height:100%}
.own .top{position:absolute;left:12px;right:12px;top:12px;display:flex;justify-content:space-between;align-items:start;gap:12px;pointer-events:none}
.own .top>*{pointer-events:auto}
.own .row{flex:none;flex-wrap:nowrap}
.own .clock{background:var(--land);border-radius:10px;padding:8px 14px;font-variant-numeric:tabular-nums}
.own .end{position:absolute;inset:0;display:grid;place-items:center;padding:16px;background:light-dark(#13242e66,#0d1c2499);overflow:auto;z-index:25}
.own .end>div{background:var(--land);border-radius:12px;padding:22px;width:min(460px,100%);display:grid;gap:14px}
[hidden],.own:has(.end:not([hidden]))~#pedals{display:none!important}
@media(max-width:860px){.drive{grid-template-columns:minmax(0,1fr)}.drive>.sides{order:2}}
@media(max-width:600px){.bar{grid-template-columns:92px minmax(0,1fr) 3.6em;gap:8px;font-size:15px}td,th{padding-inline:6px;font-size:14px}nav a{padding-inline:12px}.live{grid-template-columns:auto repeat(3,minmax(0,1fr))}.live .less{display:none}.scroll td:first-child,.scroll th:first-child{position:sticky;left:0;background:var(--land);max-width:38vw}}
@media(prefers-reduced-motion:no-preference){button{transition:border-color .12s}}
`;

/** Words that came from data, safe inside markup. */
export const safe = (text: string): string => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const yen = (v: number): string => `¥${v.toLocaleString('en-GB')}`;
export const plus = (v: number, digits = 1): string => {
  const text = Math.abs(v).toFixed(digits);
  return Number(text) === 0 ? text : `${v > 0 ? '+' : '−'}${text}`;
};
export const secs = (v: number): string => (Number.isFinite(v) ? v.toFixed(1) : 'never');
/** A colour of the page, as a canvas wants it. */
export function colours(): Record<'field' | 'ink' | 'soft' | 'road' | 'line' | 'brown' | 'magenta' | 'a' | 'b' | 'land', string> {
  const probe = document.createElement('i');
  document.body.append(probe);
  const out = {} as ReturnType<typeof colours>;
  for (const name of ['field', 'ink', 'soft', 'road', 'line', 'brown', 'magenta', 'a', 'b', 'land'] as const) {
    probe.style.color = `var(--${name})`;
    out[name] = getComputedStyle(probe).color;
  }
  probe.remove();
  return out;
}
let tip: HTMLElement | null = null;
/** A small note by the pointer; nothing hides it. */
export function note(html: string | null, x = 0, y = 0): void {
  if (!html) return void (tip && (tip.hidden = true));
  if (!tip) document.body.append((tip = Object.assign(document.createElement('div'), { className: 'tip' })));
  tip.hidden = false;
  tip.innerHTML = html;
  const box = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(innerWidth - box.width - 8, x + 14))}px`;
  tip.style.top = `${y - box.height - 12 < 8 ? y + 18 : y - box.height - 12}px`;
}
