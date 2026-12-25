import { CARS, carNamed, type CarName } from '../car/cars';
import type { Tune } from '../car/labDrive';
import { HEAT, kindNamed, KINDS, type KindName, type Stage } from '../garage/goods';
import { PRESETS } from '../garage/tuning';
import { drive, SKILLS, skillNamed, type Run, type SkillName, type Trace } from '../bench/driver';
import { KMH, measure, MEASURES, type Pad } from '../bench/pad';
import { earns, forgetRating, gain, handlingReport, jobsReport, marksFrom, MEANT_FOR, partsReport, priceAt, rate, SHAKE, type HandlingRow, type JobRow, type PartsReport, type Slowly } from '../bench/reports';
import { allAt, type Build } from '../bench/rig';
import { RATED, routeNamed, WORK, type Route } from '../bench/roads';
import { FEELS, type FeelTest } from '../bench/handling';
import { drawLines, valueAt } from '../bench/page/chart';
import { LOOK, note, plus, safe, secs, yen } from '../bench/page/look';
import { drawMap, whole, type View } from '../bench/page/map';
import { driveIt, type Own } from '../bench/page/own';

/**
 * The test bench's page (`?bench`, docs/bench.md). Four questions, a tab each: which of two cars is quicker and
 * where on the road (Drive), what each part is worth and what a change to it would do (Parts), whether the car does
 * what the hands asked (Handling), and how long a job takes and what its marks should be (Missions). Everything it shows is worked out here in the page, from the game's
 * own numbers, by src/bench/.
 */
interface Side {
  car: CarName;
  stages: Partial<Record<KindName, number>>;
  preset: string;
  easy: boolean;
}
type Key = 'a' | 'b';
interface State {
  a: Side;
  b: Side;
  road: string;
  driver: SkillName;
  kind: KindName;
  stage: number;
  job: string;
  /** Marks being tried, by job; and the parts' numbers being tried ('engine.2.push'), which live in this page and nowhere else. */
  marks: Record<string, number[]>;
  tries: Record<string, number>;
  own: Array<Own & { road: string; car: string }>;
}
const SAVE = 'isekai-bench';
const TABS = [['drive', 'Drive'], ['parts', 'Parts'], ['handling', 'Handling'], ['missions', 'Missions']] as const;
const WORDS: Record<keyof Tune | 'cargo' | 'idle' | 'full' | 'lag' | 'lasts' | 'shove' | 'reach' | 'price', string> = {
  front: 'Front grip', rear: 'Rear grip', push: 'Engine push', top: 'Top speed', coast: 'Engine braking', settles: 'How fast weight settles', hold: 'Depth of a slide', turnIn: 'How far it turns', quick: 'How fast it answers', brakes: 'Brakes', balance: 'Brake share, front', handbrake: 'Handbrake',
  cargo: 'Knock reaching the load', idle: 'Push before boost', full: 'Push on full boost', lag: 'Seconds to wake', lasts: 'Seconds a tank burns', shove: 'Push while it burns', reach: 'Top speed while it burns', price: 'Price, yen',
};

export function startBenchLab(): void {
  document.getElementById('loading')?.remove();
  document.head.append(Object.assign(document.createElement('style'), { textContent: LOOK }));
  document.title = 'Isekai Delivery test bench';
  const side = (stage: number): Side => ({ car: CARS[0].name, stages: allAt(stage), preset: 'workshop', easy: true });
  const s: State = { a: side(0), b: side(3), road: 'valley', driver: 'quick', kind: 'diff', stage: 0, job: 'hot', marks: {}, tries: {}, own: [] };
  try {
    const kept = JSON.parse(localStorage.getItem(SAVE) ?? '{}') as Partial<State>;
    for (const key of ['a', 'b'] as const) if (kept[key]) Object.assign(s[key], kept[key], { car: carNamed(kept[key]!.car).name });
    if (kept.road) s.road = routeNamed(kept.road).name;
    if (kept.driver) s.driver = skillNamed(kept.driver).name;
    if (kept.kind && kindNamed(kept.kind)) s.kind = kept.kind;
    if (kept.job && WORK.some((r) => r.name === kept.job)) s.job = kept.job;
    s.stage = Math.min(3, Math.max(0, Number(kept.stage) || 0));
    for (const key of ['marks', 'tries', 'own'] as const) if (kept[key]) Object.assign(s, { [key]: kept[key] });
  } catch { /* nothing kept, or it may not be read: begin with the first settings */ }
  const keep = () => {
    try {
      localStorage.setItem(SAVE, JSON.stringify(s));
    } catch { /* it works without */ }
  };

  // ---- The parts' numbers, as the game has them and as they are being tried.
  type Field = keyof typeof WORDS;
  const place = (part: Stage, field: Field): Record<string, number> => (field === 'cargo' || field === 'price' ? part : field === 'idle' || field === 'full' || field === 'lag' ? part.boost! : field === 'lasts' || field === 'shove' || field === 'reach' ? part.nitro! : part.tune) as unknown as Record<string, number>;
  const fieldsOf = (kind: KindName): Field[] => {
    const out = new Set<Field>();
    for (const part of kindNamed(kind)!.stages) {
      for (const key of Object.keys(part.tune)) out.add(key as Field);
      if (part.boost) for (const key of ['idle', 'full', 'lag'] as const) out.add(key);
      if (part.nitro) for (const key of ['lasts', 'shove', 'reach'] as const) out.add(key);
      if (part.cargo !== undefined) out.add('cargo');
    }
    return [...out, 'price'];
  };
  const theirs = new Map<string, number>();
  const nameOf = (kind: KindName, stage: number, field: Field) => `${kind}.${stage}.${field}`;
  for (const kind of KINDS) for (const field of fieldsOf(kind.name)) kind.stages.forEach((part, i) => theirs.set(nameOf(kind.name, i + 1, field), place(part, field)[field] ?? 1));
  const put = () => {
    for (const [name, was] of theirs) {
      const [kind, stage, field] = name.split('.') as [KindName, string, Field];
      place(kindNamed(kind)!.stages[Number(stage) - 1], field)[field] = s.tries[name] ?? was;
    }
    forgetRating();
  };
  for (const name of Object.keys(s.tries)) if (!theirs.has(name) || s.tries[name] === theirs.get(name)) delete s.tries[name];
  put();

  // ---- The page.
  const root = document.createElement('div');
  root.innerHTML = `<header class="band sea"><div><h1>Test bench</h1><nav aria-label="Views">${TABS.map(([name, title]) => `<a href="#${name}">${title}</a>`).join('')}</nav></div></header>
  <div class="band changed" hidden style="padding-block:8px"><div><span data-changed></span><span class="row"><button data-copy>Copy the changes</button><button data-undo>Put them all back</button></span></div></div>
  ${TABS.map(([name]) => `<main data-tab="${name}" hidden></main>`).join('')}`;
  document.body.append(root);
  const tabs = Object.fromEntries(TABS.map(([name]) => [name, root.querySelector<HTMLElement>(`[data-tab=${name}]`)!]));
  const buildOf = (it: Side): Build => ({ car: it.car, stages: it.stages, dials: PRESETS.find((p) => p.name === it.preset)?.dials ?? {}, easy: it.easy });
  const wearing = (it: Side): string => {
    const on = KINDS.map((k) => it.stages[k.name] ?? 0);
    const parts = on.every((v) => v === on[0]) ? (on[0] ? `every part at stage ${on[0]}` : 'as found') : `${on.filter(Boolean).length} of ${KINDS.length} parts changed`;
    return `${carNamed(it.car).title}, ${parts}${it.preset === 'workshop' ? '' : `, ${PRESETS.find((p) => p.name === it.preset)?.title}`}${it.easy ? '' : ', drift handling'}`;
  };
  const copied = (button: HTMLElement, text: string) => {
    const was = button.textContent;
    navigator.clipboard.writeText(text).then(() => 'Copied', () => 'Copying was refused').then((said) => {
      button.textContent = said;
      setTimeout(() => (button.textContent = was), 1500);
    });
  };
  /** Runs a report a little at a time, so the page goes on answering. A newer one of the same kind stops it. */
  const running = new Map<string, number>();
  const slowly = <T>(kind: string, work: Slowly<T>, each: (share: number) => void, then: (it: T) => void) => {
    const turn = (running.get(kind) ?? 0) + 1;
    running.set(kind, turn);
    const go = () => {
      if (running.get(kind) !== turn) return;
      const until = performance.now() + 40;
      for (;;) {
        const next = work.next();
        if (next.done) return then(next.value);
        if (performance.now() > until) return each(next.value), void setTimeout(go, 0);
      }
    };
    setTimeout(go, 20);
  };
  const waits = (text: string) => `<div class="stackd" style="padding-block:40px"><p>${text}</p><div class="progress" role="progressbar"><i style="width:0"></i></div></div>`;

  // ---- Drive.
  const routes = (list: Route[]) => list.map((r) => `<option value="${r.name}">${safe(r.title)}, ${Math.round(r.length)} m</option>`).join('');
  const sideHtml = (key: Key) => `<div class="side" data-side="${key}"><div class="row"><span class="key ${key}">${key.toUpperCase()}</span><h3>Car ${key.toUpperCase()}</h3></div>
    ${CARS.length > 1 ? `<label>Car<select id="car-${key}" data-set="car">${CARS.map((c) => `<option value="${c.name}">${c.title}</option>`).join('')}</select></label>` : ''}
    <div><small>All parts at</small><div class="seg wide" role="group" aria-label="All parts at">${['found', '1', '2', '3'].map((t, i) => `<button data-all="${i}">${t}</button>`).join('')}</div></div>
    <details><summary>Part by part</summary><div>${KINDS.map((k) => `<div class="part"><span>${k.title}</span><span class="seg" role="group" aria-label="${k.title}">${[0, 1, 2, 3].map((v) => `<button data-kind="${k.name}" data-to="${v}" title="${v ? safe(k.stages[v - 1].title) : safe(k.stock)}">${v}</button>`).join('')}</span></div>`).join('')}</div></details>
    <label>ECU<select id="ecu-${key}" data-set="preset">${PRESETS.map((p) => `<option value="${p.name}">${p.title}</option>`).join('')}</select></label>
    <label>Handling<select id="easy-${key}" data-set="easy"><option value="street">Street</option><option value="drift">Drift</option></select></label></div>`;
  tabs.drive.innerHTML = `<section class="band sea" style="padding-top:clamp(12px,1.6vw,20px)"><div class="gridd drive">
    <div class="stackd sides" style="align-content:start">${sideHtml('a')}${sideHtml('b')}</div>
    <div class="stackd">
      <div class="row" style="align-items:end"><label style="flex:2 1 220px">Road<select id="road"><optgroup label="The rated roads">${routes(RATED)}</optgroup><optgroup label="Jobs">${routes(WORK.filter((r) => !r.name.startsWith('errand:')))}</optgroup><optgroup label="Errands">${routes(WORK.filter((r) => r.name.startsWith('errand:')))}</optgroup></select></label>
      <label style="flex:1 1 130px">Driver<select id="driver">${SKILLS.map((k) => `<option value="${k.name}">${k.title}</option>`).join('')}</select></label></div>
      <h2 data-find aria-live="polite"></h2>
      <div class="map"><canvas id="map" role="img" aria-label="The road from above, with both cars on it"></canvas></div>
      <div class="row"><button class="main" id="play">Pause</button><button id="near" aria-pressed="false">Follow the cars</button><input type="range" id="scrub" min="0" max="1000" value="0" aria-label="Moment of the run" style="flex:1 1 160px"></div>
      <div class="live" id="live"></div>
    </div></div></section>
    <section class="band"><div class="stackd"><h3>Speed along the road, km/h</h3><svg id="speeds" aria-label="Speed of both cars along the road"></svg><h3 data-ahead></h3><svg id="gap" aria-label="Seconds between the cars along the road"></svg></div></section>
    <section class="band" style="padding-top:0"><div class="gridd" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
      <div class="stackd" style="align-content:start"><h3>On the test pad</h3><table id="pad"></table></div>
      <div class="stackd" style="align-content:start"><h3>Drive it yourself</h3><p>Same car, same road, same clock, seen from above. Your time is set beside the four drivers'. The careful, steady and quick drivers are guesses until real people have been timed.</p><div class="row"><button class="main" data-own="a">Drive car A</button><button class="main" data-own="b">Drive car B</button></div><div id="mine"></div></div>
    </div></section>`;
  const byId = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
  const runs: Record<Key, Run | null> = { a: null, b: null };
  const pads: Record<Key, Pad | null> = { a: null, b: null };
  let moment = 0;
  let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let near = false;
  let resting = 0;
  let putSpeeds: (at: number | null) => void = () => undefined;
  let away = false;
  const pointAt = (run: Run | null, t: number): Trace | null => (run?.trace.length ? run.trace[Math.min(run.trace.length - 1, Math.max(0, Math.round(t * 60)))] : null);
  const longest = () => Math.max(runs.a?.seconds ?? 0, runs.b?.seconds ?? 0, 0.1);
  let view: View | null = null;
  const paint = () => {
    const canvas = byId<HTMLCanvasElement>('map');
    if (!canvas || tabs.drive.hidden) return;
    const route = routeNamed(s.road);
    const now = { a: pointAt(runs.a, moment), b: pointAt(runs.b, moment) };
    if (near && now.a && now.b) {
      const reach = Math.max(70, Math.hypot(now.a.x - now.b.x, now.a.z - now.b.z) * 1.35 + 20);
      view = { scale: Math.min(canvas.clientWidth, canvas.clientHeight) / reach, turn: whole(route, canvas.clientWidth, canvas.clientHeight).turn, x: (now.a.x + now.b.x) / 2, z: (now.a.z + now.b.z) / 2 };
    } else view = whole(route, canvas.clientWidth, canvas.clientHeight);
    drawMap(canvas, route, view, (['b', 'a'] as const).map((key) => ({ key, now: now[key], trail: runs[key]?.trace ?? [] })));
    if (now.a) putSpeeds((now.a.far / (runs.a!.trace[runs.a!.trace.length - 1].far || 1)) * route.length);
    byId<HTMLInputElement>('scrub').value = `${(moment / longest()) * 1000}`;
    byId('live').innerHTML = `<span></span><b>km/h</b><b>Gear</b><b>Throttle</b><b class="less">Brake</b><b class="less">Cornering</b><b class="less">Nitro</b>${(['a', 'b'] as const).map((key) => {
      const p = now[key];
      if (!p) return '';
      const meter = (v: number) => `<span class="meter"><i style="width:${Math.round(v * 100)}%"></i></span>`;
      return `<span class="key ${key}">${key.toUpperCase()}</span><strong>${Math.round(p.speed * KMH)}</strong><span>${p.gear}</span>${meter(p.throttle)}<span class="less">${meter(p.brake)}</span><span class="less">${Math.abs(p.side).toFixed(2)} g</span><span class="less">${meter(p.nitro)}</span>`;
    }).join('')}`;
  };
  let was = performance.now();
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - was) / 1000);
    was = now;
    if (!playing || away || tabs.drive.hidden || !runs.a) return;
    // (It rests a moment at the end before it goes round again.)
    if (moment >= longest()) {
      resting += dt;
      if (resting < 1.5) return;
      resting = moment = 0;
    }
    moment = Math.min(longest(), moment + dt);
    paint();
  };
  requestAnimationFrame(frame);

  const charts = () => {
    if (!runs.a || !runs.b || tabs.drive.hidden) return;
    // (Both are laid along the road's own length: a car that cuts its bends has gone fewer metres.)
    const long = routeNamed(s.road).length;
    const along = (run: Run, of: (p: Trace) => number): Array<[number, number]> => {
      const far = run.trace[run.trace.length - 1]?.far || 1;
      return run.trace.filter((_, i) => i % 3 === 0 || i === run.trace.length - 1).map((p) => [(p.far / far) * long, of(p)]);
    };
    const [va, vb, ta, tb] = [along(runs.a, (p) => p.speed * KMH), along(runs.b, (p) => p.speed * KMH), along(runs.a, (p) => p.t), along(runs.b, (p) => p.t)];
    const gap: Array<[number, number]> = ta.map(([x, t]) => [x, t - valueAt(tb, x)]).filter(([, v]) => Number.isFinite(v)) as Array<[number, number]>;
    const metres = (v: number) => `${Math.round(v)} m`;
    const go = (at: number) => {
      playing = false;
      moment = Math.min(longest(), valueAt(ta, at) || 0);
      paint();
      said();
    };
    putSpeeds = drawLines(byId<SVGSVGElement>('speeds'), { across: metres, up: (v) => `${v}`, each: 20, least: [0, 60], tall: 230, lines: [{ colour: 'var(--a)', name: 'A', points: va }, { colour: 'var(--b)', name: 'B', points: vb }], says: (at) => `${metres(at)}<br>A ${Math.round(valueAt(va, at))} km/h<br>B ${Math.round(valueAt(vb, at))} km/h`, moved: go });
    drawLines(byId<SVGSVGElement>('gap'), { across: metres, up: (v) => plus(v), each: 0.5, least: [-0.5, 0.5], tall: 130, lines: [{ colour: 'var(--ink)', name: 'gap', points: gap }], says: (at) => {
      const v = valueAt(gap, at);
      return `${metres(at)}<br>${Math.abs(v) < 0.005 ? 'Level' : `${v > 0 ? 'B' : 'A'} ahead by ${Math.abs(v).toFixed(2)} s`}`;
    }, moved: go });
  };
  const said = () => void (byId('play').textContent = playing ? 'Pause' : 'Play');
  const mine = () => {
    const here = s.own.filter((o) => o.road === s.road).sort((a, b) => a.seconds - b.seconds);
    byId('mine').innerHTML = here.length ? `<table><tr><th>Your times on this road</th><th>s</th><th>Touched</th></tr>${here.slice(0, 5).map((o) => `<tr><td>${safe(o.car)}</td><td>${o.seconds.toFixed(2)}</td><td>${o.hits}</td></tr>`).join('')}</table><div class="row" style="margin-top:10px"><button data-times>Copy all my times</button><button data-forget>Forget them</button></div>` : '';
  };
  let soon = 0;
  const redrive = () => {
    keep();
    for (const key of ['a', 'b'] as const) {
      const box = tabs.drive.querySelector<HTMLElement>(`[data-side=${key}]`)!;
      const it = s[key];
      box.querySelectorAll<HTMLButtonElement>('[data-all]').forEach((b) => b.setAttribute('aria-pressed', `${KINDS.every((k) => (it.stages[k.name] ?? 0) === Number(b.dataset.all))}`));
      box.querySelectorAll<HTMLButtonElement>('[data-kind]').forEach((b) => b.setAttribute('aria-pressed', `${(it.stages[b.dataset.kind as KindName] ?? 0) === Number(b.dataset.to)}`));
      box.querySelectorAll<HTMLSelectElement>('[data-set]').forEach((el) => (el.value = el.dataset.set === 'easy' ? (it.easy ? 'street' : 'drift') : it[el.dataset.set as 'car' | 'preset']));
    }
    byId<HTMLSelectElement>('road').value = s.road;
    byId<HTMLSelectElement>('driver').value = s.driver;
    clearTimeout(soon);
    soon = window.setTimeout(() => {
      const route = routeNamed(s.road);
      for (const key of ['a', 'b'] as const) {
        runs[key] = drive(buildOf(s[key]), route, s.driver, true);
        pads[key] = measure(buildOf(s[key]));
      }
      const [a, b] = [runs.a!, runs.b!];
      const by = a.seconds - b.seconds;
      const find = tabs.drive.querySelector<HTMLElement>('[data-find]')!;
      const lost = (['a', 'b'] as const).filter((k) => !runs[k]!.done).map((k) => `Car ${k.toUpperCase()}`);
      find.innerHTML = lost.length ? `${lost.join(' and ')} never got there` : `${Math.abs(by) < 0.05 ? 'Nothing between them' : `Car ${by > 0 ? 'B' : 'A'} gets there ${Math.abs(by).toFixed(1)} s sooner`}: <span style="white-space:nowrap"><span class="key a">A</span> ${secs(a.seconds)} s</span>, <span style="white-space:nowrap"><span class="key b">B</span> ${secs(b.seconds)} s</span>`;
      tabs.drive.querySelector('[data-ahead]')!.textContent = 'How far ahead, seconds: above the line B leads, below it A';
      const rates = { a: rate(buildOf(s.a)).rating, b: rate(buildOf(s.b)).rating };
      const row = (title: string, unit: string, says: string, va: number, vb: number, digits: number, better: number) => {
        const d = Number(vb.toFixed(digits)) - Number(va.toFixed(digits));
        const wins = !better || !d || !Number.isFinite(d) ? '' : d * better > 0 ? 'b' : 'a';
        const cell = (v: number, k: string) => `<td${wins === k ? ' class="better"' : ''}>${Number.isFinite(v) ? v.toFixed(digits) : 'never'}</td>`;
        return `<tr data-note="${safe(says)}"><td>${title}${unit ? `, ${unit}` : ''}</td>${cell(va, 'a')}${cell(vb, 'b')}<td>${Number.isFinite(d) ? plus(d, digits) : ''}</td></tr>`;
      };
      byId('pad').innerHTML = `<tr><th>The better one in bold</th><th><span class="key a">A</span></th><th><span class="key b">B</span></th><th>B against A</th></tr>${row('Rating', '', `Round the three rated roads, against the coupe as found at 100. Under ${SHAKE} is noise.`, rates.a, rates.b, 1, 1)}${MEASURES.map((m) => row(m.title, m.unit, m.says, pads.a![m.name], pads.b![m.name], m.digits, m.better)).join('')}`;
      moment = playing ? 0 : longest() * 0.4;
      resting = 0;
      charts();
      paint();
      mine();
    }, 30);
  };
  tabs.drive.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!el) return;
    const key = el.closest<HTMLElement>('[data-side]')?.dataset.side as Key | undefined;
    if (key && el.dataset.all) s[key].stages = allAt(Number(el.dataset.all)), redrive();
    else if (key && el.dataset.kind) s[key].stages = { ...s[key].stages, [el.dataset.kind]: Number(el.dataset.to) }, redrive();
    else if (el.id === 'play') (playing = !playing), said();
    else if (el.id === 'near') (near = !near), el.setAttribute('aria-pressed', `${near}`), paint();
    else if (el.dataset.own) {
      const which = el.dataset.own as Key;
      const car = wearing(s[which]) + (Object.keys(s.tries).length ? ', tried numbers' : '');
      const times = () => s.own.filter((o) => o.road === s.road && o.car === car).map((o) => o.seconds);
      away = true;
      driveIt(buildOf(s[which]), routeNamed(s.road), which, times().length ? Math.min(...times()) : null, (own) => {
        s.own = [...s.own, { ...own, seconds: +own.seconds.toFixed(3), road: s.road, car }].slice(-200);
        keep();
        mine();
      }, () => ((away = false), el.focus()));
    } else if ('times' in el.dataset) copied(el, ['road\tcar\tseconds\ttouched', ...s.own.map((o) => `${o.road}\t${o.car}\t${o.seconds}\t${o.hits}`)].join('\n'));
    else if ('forget' in el.dataset) (s.own = []), keep(), mine();
  });
  tabs.drive.addEventListener('change', (e) => {
    const el = e.target as HTMLSelectElement;
    const key = el.closest<HTMLElement>('[data-side]')?.dataset.side as Key | undefined;
    if (key && el.dataset.set === 'easy') s[key].easy = el.value === 'street';
    else if (key && el.dataset.set) Object.assign(s[key], { [el.dataset.set]: el.value });
    else if (el.id === 'road') s.road = el.value;
    else if (el.id === 'driver') s.driver = el.value as SkillName;
    else return;
    redrive();
  });
  byId('scrub').addEventListener('input', (e) => {
    playing = false;
    moment = (Number((e.target as HTMLInputElement).value) / 1000) * longest();
    said();
    paint();
  });

  // ---- Parts.
  tabs.parts.innerHTML = `<section class="band sea" style="padding-top:clamp(16px,2vw,24px)"><div class="stackd" data-worth></div></section>
    <section class="band"><div class="stackd" data-try></div></section>
    <section class="band" style="padding-top:0"><div class="stackd" data-tests></div></section>
    <section class="band" style="padding-top:0"><div class="stackd"><h3>Every part on its own, on the car as found</h3><p class="small">Better at its job: how much its own test on the pad improves. Rating: what it adds to the car as found, and what the best car loses if this kind stays at this stage. Under ${SHAKE} is noise.</p><div class="scroll"><table data-all-parts></table></div></div></section>`;
  let parts: PartsReport | null = null;
  let before: PartsReport | null = null;
  const inTab = (tab: string, what: string) => tabs[tab].querySelector<HTMLElement>(`[data-${what}]`)!;
  const kindWords = (kind: KindName) => MEASURES.find((m) => m.name === MEANT_FOR[kind])!;
  const drawTry = () => {
    const kind = kindNamed(s.kind)!;
    const stages = [1, 2, 3];
    const rows = parts?.rows.filter((r) => r.kind.name === s.kind);
    const old = before?.rows.filter((r) => r.kind.name === s.kind);
    const touched = stages.some((v) => fieldsOf(s.kind).some((f) => nameOf(s.kind, v, f) in s.tries));
    const said = (of: 'better' | 'adds', digits: number, tail: string) => stages.map((v) => {
      if (!rows) return '<span>...</span>';
      const [now, then] = [plus(rows[v - 1][of], digits), old && touched ? plus(old[v - 1][of], digits) : ''];
      return `<span><strong>${now}${tail}</strong>${then && then !== now ? ` <span class="small">was ${then}${tail}</span>` : ''}</span>`;
    }).join('');
    inTab('parts', 'try').innerHTML = `<div class="row" style="justify-content:space-between"><h3>Change a part and see</h3><label style="flex:0 1 240px"><select id="kind" aria-label="Kind of part">${KINDS.map((k) => `<option value="${k.name}"${k.name === s.kind ? ' selected' : ''}>${k.title}</option>`).join('')}</select></label></div>
      <p class="small">The numbers multiply the car's own: 1.10 is a tenth more. They change here only. Copy them to put them in src/garage/goods.ts.</p>
      <div class="scroll"><div class="nums" style="min-width:420px"><span></span>${stages.map((v) => `<strong>${v}. ${safe(kind.stages[v - 1].title)}</strong>`).join('')}
      ${fieldsOf(s.kind).map((field) => `<span>${WORDS[field]}</span>${stages.map((v) => {
        const name = nameOf(s.kind, v, field);
        return `<input type="number" id="n-${name.replace(/\./g, '-')}" data-n="${name}" step="${field === 'price' ? 1000 : 0.01}" min="${field === 'price' ? 0 : 0.05}" max="${field === 'price' ? 999000 : 20}" value="${s.tries[name] ?? theirs.get(name)}" aria-label="${WORDS[field]}, stage ${v}"${name in s.tries ? ' style="border-color:var(--magenta);border-width:2px"' : ''}>`;
      }).join('')}`).join('')}
      <span>${kindWords(s.kind).title}</span>${said('better', 1, '%')}<span>Rating it adds</span>${said('adds', 1, '')}</div></div>`;
  };
  let testStage = 3;
  /** Each kind of part against each test on the pad: which part changes what. */
  const drawTests = () => {
    const at = KINDS.map((k) => parts!.rows.find((r) => r.kind === k && r.stage === testStage)!);
    inTab('parts', 'tests').innerHTML = `<div class="row" style="justify-content:space-between"><h3>What each part does to each test</h3><span class="seg" role="group" aria-label="Stage">${[1, 2, 3].map((v) => `<button data-test-stage="${v}" aria-pressed="${v === testStage}">Stage ${v}</button>`).join('')}</span></div>
      <p class="small">Per cent better than the car as found, with that one part on; a minus is worse. The deeper the blue, the more it does. Blank is under half a per cent.</p>
      <div class="scroll"><table style="min-width:820px"><tr><th>Test</th>${KINDS.map((k) => `<th>${k.title}</th>`).join('')}</tr>${MEASURES.map((m) => `<tr data-note="${safe(m.says)}"><td>${m.title}</td>${at.map((r) => {
        const by = gain(m.name, parts!.found.pad[m.name], r.pad[m.name]);
        return Math.abs(by) < 0.5 ? '<td class="cell"></td>' : `<td class="cell" style="background:color-mix(in oklab,var(--${by > 0 ? 'a' : 'b'}) ${Math.round(Math.min(45, 6 + Math.abs(by) * 1.3))}%,var(--land))">${plus(by, 0)}</td>`;
      }).join('')}</tr>`).join('')}</table></div>`;
  };
  const drawParts = () => {
    if (!parts) return;
    drawTests();
    const worth = KINDS.map((k) => ({ k, v: parts!.without[k.name] })).sort((a, b) => b.v - a.v);
    const [first, last] = [worth[0], worth[worth.length - 1]];
    const most = Math.max(0.1, first.v);
    inTab('parts', 'worth').innerHTML = `<h2>Most comes from the ${first.k.title.toLowerCase()}, least from the ${last.k.title.toLowerCase()}</h2>
      <p>What the best car's rating of ${parts.best.rating.toFixed(1)} loses when one kind of part goes back to the way it was found. The car as found is ${parts.found.rated.rating.toFixed(1)}.</p>
      <div>${worth.map(({ k, v }) => `<div class="bar" data-note="Stage 3 costs ${yen(k.stages[2].price)}. For: ${kindWords(k.name).title.toLowerCase()}."><span>${k.title}</span><span><u style="width:${(Math.max(0, v) / most) * 100}%"></u></span><span>${plus(-v)}</span></div>`).join('')}</div>`;
    inTab('parts', 'all-parts').innerHTML = `<tr><th>Part</th><th>Price</th><th>Better at its job</th><th>Rating it adds</th><th>Rating for ¥10,000</th><th>Best car loses</th><th style="text-align:start">Look at</th></tr>${parts.rows.map((r) => `<tr class="${r.kind.name === s.kind ? 'pick' : ''}" data-note="${safe(kindWords(r.kind.name).title)}"><td>${r.kind.title} ${r.stage}</td><td>${yen(r.part.price)}</td><td>${plus(r.better)}%</td><td>${plus(r.adds)}</td><td>${((r.adds / r.part.price) * 1e4).toFixed(2)}</td><td>${r.stage === 3 ? '' : plus(-r.short)}</td><td class="odd" style="text-align:start">${r.odd.map(safe).join('. ')}</td></tr>`).join('')}`;
    drawTry();
  };
  let partsOf = '';
  const triesNow = () => JSON.stringify(s.tries);
  const reparts = () => {
    if (partsOf === triesNow() && parts) return drawParts();
    if (!parts) inTab('parts', 'worth').innerHTML = waits('Driving every part round the rated roads.');
    else inTab('parts', 'worth').insertAdjacentHTML('afterbegin', '<div class="progress" role="progressbar"><i style="width:0"></i></div>');
    const mineIs = triesNow();
    const show = (share: number) => tabs.parts.querySelectorAll<HTMLElement>('.progress i').forEach((i) => (i.style.width = `${share * 100}%`));
    if (mineIs === '{}' && before) {
      // (Back to the game's own numbers: they are known already.)
      running.set('parts', (running.get('parts') ?? 0) + 1);
      [parts, partsOf] = [before, mineIs];
      return drawParts();
    }
    slowly('parts', partsReport(CARS[0].name), show, (it) => {
      if (mineIs === '{}') before = it;
      [parts, partsOf] = [it, mineIs];
      // (Whoever is typing a number goes on typing it.)
      const typing = document.activeElement?.id;
      drawParts();
      if (typing) document.getElementById(typing)?.focus();
    });
  };
  const changed = () => {
    put();
    keep();
    const names = Object.keys(s.tries);
    root.querySelector<HTMLElement>('.changed')!.hidden = !names.length;
    root.querySelector('[data-changed]')!.textContent = `Trying ${names.length} changed ${names.length === 1 ? 'number' : 'numbers'} on every tab. The game is not changed.`;
    parts && drawTry();
    show();
  };
  tabs.parts.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-test-stage]');
    if (el && parts) (testStage = Number(el.dataset.testStage)), drawTests(), inTab('parts', 'tests').querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
  });
  let typed = 0;
  tabs.parts.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.dataset.n) return;
    const v = Number(el.value);
    if (!el.value || !Number.isFinite(v) || v < Number(el.min) || v > Number(el.max)) return;
    if (v === theirs.get(el.dataset.n)) delete s.tries[el.dataset.n];
    else s.tries[el.dataset.n] = v;
    clearTimeout(typed);
    typed = window.setTimeout(() => {
      const id = el.id;
      changed();
      document.getElementById(id)?.focus();
    }, 700);
  });
  tabs.parts.addEventListener('change', (e) => {
    const el = e.target as HTMLSelectElement;
    if (el.id === 'kind') (s.kind = el.value as KindName), keep(), drawParts(), byId('kind').focus();
  });
  root.querySelector<HTMLElement>('[data-undo]')!.onclick = () => ((s.tries = {}), changed());
  root.querySelector<HTMLElement>('[data-copy]')!.onclick = (e) => copied(e.currentTarget as HTMLElement, Object.entries(s.tries).map(([name, v]) => {
    const [kind, stage, field] = name.split('.');
    return `${kindNamed(kind)!.title} ${stage} (${kindNamed(kind)!.stages[Number(stage) - 1].title}), ${field}: ${theirs.get(name)} -> ${v}`;
  }).join('\n'));

  // ---- Handling.
  tabs.handling.innerHTML = '<section class="band sea" style="padding-top:clamp(16px,2vw,24px)"><div class="stackd" data-answers></div></section><section class="band"><div class="stackd" data-feels></div></section>';
  let feels: HandlingRow[] | null = null;
  let feelsOf = '';
  /** How many per cent better a car is at one of these than the car as found; a matter of taste is neither. */
  const kinder = (f: FeelTest, was: number, is: number) => (!f.better || !was || !Number.isFinite(was + is) ? 0 : (is / was - 1) * 100 * f.better);
  const drawHandling = () => {
    if (!feels) return;
    const found = feels[0].feel;
    const weakest = [...feels].sort((a, b) => Math.min(a.feel.starts, a.feel.keeps) - Math.min(b.feel.starts, b.feel.keeps))[0];
    const low = Math.min(weakest.feel.starts, weakest.feel.keeps);
    inTab('handling', 'answers').innerHTML = `<h2>${low >= 90 ? 'It slides when asked, and keeps sliding, whatever is bolted on' : low >= 70 ? `Mostly it slides when asked. Weakest: ${safe(weakest.title.toLowerCase())}` : `It often does not slide when asked. Worst: ${safe(weakest.title.toLowerCase())}`}</h2>
      <p>The car as found, driven with keys: all of the steering or none of it.</p>
      <div>${FEELS.map((f) => `<div class="row" style="justify-content:space-between;gap:12px;padding-block:8px;border-bottom:1px solid var(--line, currentColor)"><span style="flex:1 1 240px">${f.title}<br><span class="small">${safe(f.says)}</span></span><strong class="num">${found[f.name].toFixed(f.digits)}${f.unit === '°' || f.unit === '%' || f.unit === '°/s' ? '' : ' '}${f.unit}</strong></div>`).join('')}</div>`;
    inTab('handling', 'feels').innerHTML = `<h3>What the parts and the ECU do to it</h3><p class="small">Blue is better than the car as found and the other colour is worse, by more than 3%. Plain is the same, or a matter of taste.</p>
      <div class="scroll"><table style="min-width:1120px"><tr><th>Car</th>${FEELS.map((f) => `<th>${f.title}, ${f.unit}</th>`).join('')}</tr>${feels.map((r) => `<tr><td>${safe(r.title)}</td>${FEELS.map((f) => {
        const by = kinder(f, found[f.name], r.feel[f.name]);
        return `<td class="cell"${Math.abs(by) < 3 ? '' : ` style="background:color-mix(in oklab,var(--${by > 0 ? 'a' : 'b'}) ${Math.round(Math.min(45, 6 + Math.abs(by)))}%,var(--land))"`}>${r.feel[f.name].toFixed(f.digits)}</td>`;
      }).join('')}</tr>`).join('')}</table></div>`;
  };
  const rehandling = () => {
    if (feels && feelsOf === triesNow()) return drawHandling();
    inTab('handling', 'answers').innerHTML = waits('Tapping, steering and letting go, in every car.');
    inTab('handling', 'feels').innerHTML = '';
    const mineIs = triesNow();
    slowly('handling', handlingReport(CARS[0].name), (share) => tabs.handling.querySelectorAll<HTMLElement>('.progress i').forEach((i) => (i.style.width = `${share * 100}%`)), (it) => {
      [feels, feelsOf] = [it, mineIs];
      drawHandling();
    });
  };

  // ---- Missions.
  tabs.missions.innerHTML = '<section class="band sea" style="padding-top:clamp(16px,2vw,24px)"><div class="stackd" data-clock></div></section><section class="band"><div class="stackd" data-jobs></div></section>';
  let jobs: JobRow[] | null = null;
  let jobsOf = '';
  const carWords = (stage: number) => (stage ? `with every part at stage ${stage}` : 'as found');
  const drawMissions = () => {
    if (!jobs) return;
    const timed = jobs.filter((r) => r.job.marks);
    const row = jobs.find((r) => r.route.name === s.job && r.job.marks) ?? timed[0];
    const now = row.job.marks!;
    const marks = s.marks[row.route.name] ?? [...now];
    const fair = marksFrom(row, s.stage);
    const most = Math.max(marks[2], now[2], row.times[0].careful) * 1.06;
    const x = (v: number) => `${(v / most) * 100}%`;
    const steady = earns(marks, row.times[s.stage].steady);
    const easy = steady === 0;
    const never = earns(marks, row.times[s.stage].best) > 0;
    inTab('missions', 'clock').innerHTML = `<h2>${easy ? 'Too easy: a steady driver already gets the top mark' : never ? 'Too hard: nobody can get the top mark' : 'A real test: a steady driver misses the top mark'}</h2>
      <div class="row" style="align-items:end"><label style="flex:2 1 220px">Job against the clock<select id="job">${timed.map((r) => `<option value="${r.route.name}"${r === row ? ' selected' : ''}>${safe(r.route.title)}, ${Math.round(r.route.length)} m</option>`).join('')}</select></label>
      <label style="flex:1 1 200px">Meant for the car<select id="stage">${[0, 1, 2, 3].map((v) => `<option value="${v}"${v === s.stage ? ' selected' : ''}>${carWords(v)}${v ? ` (${yen(priceAt(v))})` : ''}</option>`).join('')}</select></label></div>
      <div class="side"><div><strong>Seconds each driver takes, and the marks</strong></div>
        ${SKILLS.map((k) => {
          const t = row.times[s.stage][k.name];
          return `<div class="bar" data-note="${safe(k.says)}"><span>${k.title}</span><span style="position:relative;display:block"><u style="width:${x(t)}"></u>${marks.map((m) => `<i style="position:absolute;top:-9px;bottom:-9px;left:${x(m)};border-left:2px solid var(--magenta)"></i>`).join('')}</span><span>${secs(t)} s</span></div>`;
        }).join('')}
        <div class="bar small"><span></span><span style="position:relative;display:block;height:20px">${marks.map((m) => `<span style="position:absolute;left:${x(m)};transform:translateX(-50%)">${m}</span>`).join('')}</span><span></span></div></div>
      <div class="row" style="align-items:end">${marks.map((m, i) => `<label style="flex:1 1 120px">${HEAT[i].name}, s<input type="number" id="m-${i}" data-m="${i}" min="1" max="600" step="0.5" value="${m}"></label>`).join('')}</div>
      <div class="row"><button class="main" data-fair>Use fair marks: ${fair.join(' / ')} s</button><button data-now>Marks in the game: ${now.join(' / ')} s</button><button data-copy-marks>Copy these marks</button></div>
      <p class="small">Fair marks are 1.06, 1.2 and 1.5 times the best possible time, the shares Trackmania uses for gold, silver and bronze.</p>
      <div class="side"><h3>Who earns what with these marks</h3>
      <div class="scroll"><table style="min-width:560px"><tr><th>Car</th>${SKILLS.map((k) => `<th>${k.title}</th>`).join('')}</tr>${[0, 1, 2, 3].map((v) => `<tr class="${v === s.stage ? 'pick' : ''}"><td>${v ? `Stage ${v}` : 'As found'}</td>${SKILLS.map((k) => `<td data-note="${secs(row.times[v][k.name])} s">${HEAT[earns(marks, row.times[v][k.name])].name}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
    inTab('missions', 'jobs').innerHTML = `<h3>Every job and errand, seconds, in the car ${carWords(s.stage)}</h3><p class="small">In brackets, how whole the load arrives. The bench's roads are empty: in the game, people and carts can be in the way.</p>
      <div class="scroll"><table style="min-width:640px"><tr><th>Job</th><th>Metres</th>${SKILLS.map((k) => `<th>${k.title}</th>`).join('')}<th>Best car, best driver</th></tr>${jobs.map((r) => `<tr><td>${safe(r.route.title)}</td><td>${Math.round(r.route.length)}</td>${SKILLS.map((k) => `<td>${secs(r.times[s.stage][k.name])}${r.whole[s.stage][k.name] < 0.995 ? ` (${Math.round(r.whole[s.stage][k.name] * 100)}%)` : ''}</td>`).join('')}<td>${secs(r.times[3].best)}</td></tr>`).join('')}</table></div>`;
  };
  const remissions = () => {
    if (jobs && jobsOf === triesNow()) return drawMissions();
    inTab('missions', 'clock').innerHTML = waits('Driving every job with every driver in four cars.');
    inTab('missions', 'jobs').innerHTML = '';
    const mineIs = triesNow();
    slowly('jobs', jobsReport(CARS[0].name), (share) => tabs.missions.querySelectorAll<HTMLElement>('.progress i').forEach((i) => (i.style.width = `${share * 100}%`)), (it) => {
      jobs = it;
      jobsOf = mineIs;
      drawMissions();
    });
  };
  const rowNow = () => jobs!.find((r) => r.route.name === s.job && r.job.marks) ?? jobs!.find((r) => r.job.marks)!;
  tabs.missions.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'job') s.job = el.value;
    else if (el.id === 'stage') s.stage = Number(el.value);
    else if (el.dataset.m) {
      const row = rowNow();
      const marks = [...(s.marks[row.route.name] ?? row.job.marks!)];
      marks[Number(el.dataset.m)] = Math.max(1, Number(el.value) || marks[Number(el.dataset.m)]);
      s.marks[row.route.name] = marks.sort((a, b) => a - b);
    } else return;
    keep();
    drawMissions();
    document.getElementById(el.id)?.focus();
  });
  tabs.missions.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!el || !jobs) return;
    const row = rowNow();
    if ('fair' in el.dataset) s.marks[row.route.name] = [...marksFrom(row, s.stage)];
    else if ('now' in el.dataset) delete s.marks[row.route.name];
    else if ('copyMarks' in el.dataset) return copied(el, `${row.route.name}: marks: [${(s.marks[row.route.name] ?? row.job.marks!).join(', ')}]`);
    keep();
    drawMissions();
  });

  // ---- Which tab, and the small notes.
  const show = () => {
    const at = TABS.find(([name]) => `#${name}` === location.hash)?.[0] ?? 'drive';
    for (const [name] of TABS) tabs[name].hidden = name !== at;
    root.querySelectorAll('nav a').forEach((a) => (a.getAttribute('href') === `#${at}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    if (at === 'drive') redrive();
    else if (at === 'parts') reparts();
    else if (at === 'handling') rehandling();
    else remissions();
  };
  addEventListener('hashchange', show);
  root.addEventListener('pointerover', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-note]');
    if (el) note(el.dataset.note!.replace(/</g, '&lt;'), e.clientX, e.clientY);
    else if (!(e.target as Element).closest('svg')) note(null);
  });
  const sizes = new ResizeObserver(() => (charts(), paint()));
  sizes.observe(byId('map'));
  const themes = new MutationObserver(() => paint());
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
  changed();
}
