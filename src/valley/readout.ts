import * as THREE from 'three';
import type { LabDrive } from '../car/labDrive';
import { DISTRICTS, districtAt, type DistrictName } from '../map/valley';
import type { ValleyPart } from './part';
import type { ValleyLand } from './valleyLand';

export interface ReadoutAsks {
  renderer: THREE.WebGLRenderer;
  land: ValleyLand;
  drive: LabDrive;
  parts: ValleyPart[];
  light: boolean;
  /** It is driven with thumbs: the panel begins folded, and takes no touch while the car moves. */
  thumbs: boolean;
}
export interface Readout {
  el: HTMLElement;
  /** Once a frame: how long since the last one, and how much of it was the page's own work, milliseconds. */
  frame(between: number, work: number): void;
  state(): Record<string, unknown>;
}

/**
 * What the valley costs on the machine it is running on: a small panel to be photographed or copied, since the only
 * phone that matters is the owner's and nobody else can look at it.
 *
 * It writes to the page four times a second at most, and only the lines that have changed. The numbers are also
 * gathered by district while the car is driven, one second at a time, so that one drive says where the valley is slow.
 * What does not say anything about the valley is left out of them: the first seconds, a page that was hidden, and the
 * moment after the car was put somewhere else, when everything round it is built at once.
 */

/** Milliseconds between two writings; between two countings of the memory; and how far back the slowest frame is looked for. */
const WRITES = 250;
const COUNTS = 5000;
const LATELY = 5000;
/** Left out of the numbers by place: at the start, and after a hidden page or a jump. */
const FIRST = 3000;
const AFTER = 1000;
/** The car has been put somewhere if it is this much further on than a frame ago, metres. */
const A_JUMP = 25;
const KEEPS = 512;

/** What one second after another came to in a place. */
interface Tally {
  seconds: number;
  frames: number;
  /** Frames in the worst whole second. */
  worst: number;
  /** The longest frame, milliseconds. */
  longest: number;
  /** The page's own milliseconds, all together. */
  work: number;
  triangles: number;
  calls: number;
  /** The picture's sharpness, times the seconds it was so. */
  sharp: number;
}
const nothing = (): Tally => ({ seconds: 0, frames: 0, worst: Infinity, longest: 0, work: 0, triangles: 0, calls: 0, sharp: 0 });

/** The bytes that shapes and pictures take on the graphics chip, near enough: found by going through the whole scene. */
function weigh(scene: THREE.Object3D, renderer: THREE.WebGLRenderer): { shapes: number; pictures: number } {
  const seen = new Set<unknown>();
  let shapes = 0;
  let pictures = 0;
  const list = (from: unknown) => {
    const those = (from as THREE.InterleavedBufferAttribute | null)?.isInterleavedBufferAttribute ? (from as THREE.InterleavedBufferAttribute).data : (from as THREE.BufferAttribute | null);
    if (!those || seen.has(those)) return;
    seen.add(those);
    shapes += those.array?.byteLength ?? 0;
  };
  const picture = (from: unknown) => {
    const t = from as THREE.Texture | null;
    if (!t?.isTexture || seen.has(t.source)) return;
    seen.add(t.source);
    // (The ground's pictures let go of their numbers and would make them again if they were asked for them: they say how many there are.)
    const image = t.image as { width?: number; height?: number; depth?: number; bytes?: number; data?: ArrayLike<number> & { byteLength?: number } } | null;
    const texels = (image?.width ?? 0) * (image?.height ?? 0) * (image?.depth ?? 1);
    pictures += (image?.bytes ?? image?.data?.byteLength ?? texels * 4) * (t.generateMipmaps || t.mipmaps?.length ? 4 / 3 : 1);
  };
  const material = (m: THREE.Material) => {
    if (seen.has(m)) return;
    seen.add(m);
    for (const value of Object.values(m)) picture(value);
    // (What the renderer kept for it holds the pictures its shader was given by hand, too.)
    const kept = (renderer.properties.get(m) as { uniforms?: Record<string, THREE.IUniform> }).uniforms ?? (m as THREE.ShaderMaterial).uniforms;
    for (const name in kept) picture(kept[name]?.value);
  };
  scene.traverse((o) => {
    const mesh = o as THREE.InstancedMesh;
    if (mesh.geometry && !seen.has(mesh.geometry)) {
      seen.add(mesh.geometry);
      list(mesh.geometry.index);
      for (const name in mesh.geometry.attributes) list(mesh.geometry.attributes[name]);
    }
    if (mesh.isInstancedMesh) list(mesh.instanceMatrix), list(mesh.instanceColor);
    if (mesh.material) Array.isArray(mesh.material) ? mesh.material.forEach(material) : material(mesh.material);
    const shadow = (o as THREE.DirectionalLight).isLight ? (o as THREE.DirectionalLight).shadow?.map : null;
    if (shadow) pictures += shadow.width * shadow.height * 4;
  });
  return { shapes, pictures };
}

const CSS = `
#v-read { position:fixed; left:max(8px, env(safe-area-inset-left)); top:calc(108px + env(safe-area-inset-top)); z-index:4; box-sizing:border-box; width:204px; color:#efe7d6; background:rgba(16,18,26,.66); border-radius:8px; font:12px/1.36 ui-sans-serif,system-ui,sans-serif; font-variant-numeric:tabular-nums; pointer-events:none; }
#v-read button { font:inherit; color:inherit; background:none; border:0; margin:0; cursor:pointer; pointer-events:auto; touch-action:manipulation; }
#v-read .head { display:flex; width:100%; min-height:44px; box-sizing:border-box; align-items:center; gap:6px; padding:5px 9px; text-align:left; }
#v-read .head b { font-size:19px; line-height:1.1; font-weight:800; color:#fff; } #v-read .head i { margin-left:auto; font-style:normal; opacity:.7; }
#v-read .rest { padding:0 9px 7px; } #v-read .rest div { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } #v-read .rest .road { color:#ffcf87; }
#v-read .copy { width:100%; min-height:44px; margin-top:5px; padding:7px 0; border-radius:6px; background:#2a2f3a; color:#fff; }
/* (Folded, it leaves the middle of the page to the line of the job under way: jobsCards.ts.) */
#v-read.folded { width:auto; max-width:164px; } #v-read.folded .rest { display:none; }
#v-read .head span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } #v-read.folded .head span { color:#ffcf87; }
/* (A thumb that comes down on it while driving is there to steer.) */
#v-read.driven button { pointer-events:none; }
#v-read textarea { pointer-events:auto; box-sizing:border-box; width:100%; height:74px; margin-top:5px; font:10px/1.25 ui-monospace,monospace; user-select:text; -webkit-user-select:text; }
/* (Held upright the page's buttons take four rows, with those behind More.) */
@media (max-width:520px) { #v-read { top:calc(212px + env(safe-area-inset-top)); } }
@media (max-height:400px) { #v-read { line-height:1.3; } }
`;

export function makeReadout({ renderer, land, drive, parts, light, thumbs }: ReadoutAsks): Readout {
  const style = document.createElement('style');
  style.textContent = CSS;
  const el = document.createElement('div');
  el.id = 'v-read';
  const head = document.createElement('button');
  head.className = 'head';
  head.setAttribute('aria-label', 'Frames a second: tap to fold away');
  head.innerHTML = '<b>-</b><span>frames a second</span><i></i>';
  const [rate, what, fold] = head.children as unknown as HTMLElement[];
  const rest = document.createElement('div');
  rest.className = 'rest';
  const lines = ['road', 'slow', 'page', 'drawn', 'bytes', 'size'].map((name) => {
    const line = document.createElement('div');
    line.className = name;
    rest.appendChild(line);
    return line;
  });
  const copy = document.createElement('button');
  copy.className = 'copy';
  copy.textContent = 'Copy my numbers';
  rest.appendChild(copy);
  el.append(style, head, rest);

  // ---- What is remembered of the frames: rings, so that nothing is made while driving.
  const betweens = new Float32Array(KEEPS);
  const works = new Float32Array(KEEPS);
  let at = 0;
  let kept = 0;
  const now = { fps: 0, slowest: 0, page: 0, pageMost: 0, road: '', triangles: 0, calls: 0 };
  // (Not counted in the first seconds, which are busy enough.)
  const memory = { shapes: 0, pictures: 0, at: 0 };
  let clock = 0;
  let written = -Infinity;
  let skip = FIRST;
  let folded = thumbs;
  const was = { x: drive.x, z: drive.z };
  let driven = 0;
  const places = new Map<DistrictName, Tally>();
  const whole = nothing();
  /** The second that is being gathered. */
  const second = { time: 0, frames: 0, work: 0, longest: 0 };
  /** Forget the last frames, and gather nothing for a moment. */
  const afresh = () => {
    kept = 0;
    second.time = second.frames = second.work = second.longest = 0;
    skip = Math.max(skip, AFTER);
  };
  let hidden = false;
  document.addEventListener('visibilitychange', () => (hidden = true));

  const measure = () => {
    let [time, frames, work] = [0, 0, 0];
    now.slowest = now.pageMost = 0;
    for (let back = 1, all = 0; back <= kept && all < LATELY; back++) {
      const k = (at - back + KEEPS) % KEEPS;
      all += betweens[k];
      if (time < 1000) (time += betweens[k]), frames++, (work += works[k]);
      now.slowest = Math.max(now.slowest, betweens[k]);
      now.pageMost = Math.max(now.pageMost, works[k]);
    }
    now.fps = time ? (frames * 1000) / time : 0;
    now.page = frames ? work / frames : 0;
    const road = land.roadAt(drive.x, drive.z);
    now.road = !road ? 'open country' : road.far <= road.road.width / 2 + 2 ? road.road.name : `beside ${road.road.name}`;
    now.triangles = renderer.info.render.triangles;
    now.calls = renderer.info.render.calls;
  };
  const count = () => {
    // (The parts are not told what scene they are in, but they are in one.)
    let top: THREE.Object3D | null = parts[0]?.object ?? null;
    while (top?.parent) top = top.parent;
    if (top) Object.assign(memory, weigh(top, renderer));
    memory.at = clock;
  };
  const said = lines.map(() => '');
  const write = (k: number, text: string) => {
    if (said[k] !== text) lines[k].textContent = said[k] = text;
  };
  const mb = (bytes: number) => (bytes / 1048576).toFixed(bytes < 1e7 ? 1 : 0);
  const canvas = renderer.domElement;
  const show = () => {
    const shown = now.fps.toFixed(0);
    if (rate.textContent !== shown) {
      rate.textContent = shown;
      rate.style.color = now.fps < 28 ? '#ff9a7a' : '#fff';
    }
    // (Folded away it is one line: how many, and where.)
    const says = folded ? now.road : 'frames a second';
    if (what.textContent !== says) what.textContent = says;
    if (folded) return;
    write(0, now.road);
    write(1, `slowest lately ${now.slowest.toFixed(0)} ms`);
    write(2, `page ${now.page.toFixed(1)} ms, most ${now.pageMost.toFixed(0)}`);
    write(3, `${(now.triangles / 1000).toFixed(0)}k triangles, ${now.calls} calls`);
    write(4, memory.shapes ? `shapes ${mb(memory.shapes)} MB, pictures ${mb(memory.pictures)} MB` : 'memory not counted yet');
    write(5, `${canvas.width} x ${canvas.height}, sharpness ${renderer.getPixelRatio().toFixed(2)}`);
  };

  /** One second more in the district the car is in. */
  const gather = () => {
    const name = districtAt(drive.x, drive.z).name;
    let tally = places.get(name);
    if (!tally) places.set(name, (tally = nothing()));
    const fps = (second.frames * 1000) / second.time;
    for (const t of [tally, whole]) {
      t.seconds += second.time / 1000;
      t.frames += second.frames;
      t.worst = Math.min(t.worst, fps);
      t.longest = Math.max(t.longest, second.longest);
      t.work += second.work;
      t.triangles = Math.max(t.triangles, renderer.info.render.triangles);
      t.calls = Math.max(t.calls, renderer.info.render.calls);
      t.sharp += (renderer.getPixelRatio() * second.time) / 1000;
    }
    second.time = second.frames = second.work = second.longest = 0;
  };

  const chip = (): string => {
    const gl = renderer.getContext();
    const more = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  };
  const told = (t: Tally) => ({ seconds: Math.round(t.seconds), average: +(t.frames / t.seconds).toFixed(1), worst: +t.worst.toFixed(1), longestFrame: Math.round(t.longest), page: +(t.work / t.frames).toFixed(1), triangles: t.triangles, calls: t.calls, sharpness: +(t.sharp / t.seconds).toFixed(2) });
  const state = () => {
    count();
    return {
      ...now,
      driven: Math.round(driven),
      megabytes: { shapes: +(memory.shapes / 1048576).toFixed(1), pictures: +(memory.pictures / 1048576).toFixed(1) },
      picture: { width: canvas.width, height: canvas.height, sharpness: +renderer.getPixelRatio().toFixed(2) },
      screen: { width: innerWidth, height: innerHeight, dots: devicePixelRatio },
      chip: chip(),
      settings: light ? 'phone' : 'computer',
      held: { shapes: renderer.info.memory.geometries, pictures: renderer.info.memory.textures },
      whole: whole.seconds ? told(whole) : null,
      places: Object.fromEntries([...places].map(([name, t]) => [name, told(t)])),
      parts: Object.fromEntries(parts.map((part) => [part.name, part.counts?.() ?? {}])),
    };
  };
  /** The numbers as words to be pasted into a message. */
  const words = (): string => {
    measure();
    const s = state();
    const row = (title: string, t: ReturnType<typeof told>) => `${title}: ${t.average} average, ${t.worst} worst second, longest frame ${t.longestFrame} ms, page ${t.page} ms, up to ${Math.round(t.triangles / 1000)}k triangles and ${t.calls} calls, sharpness ${t.sharpness} (${t.seconds} s)`;
    return [
      'The bare valley, my numbers (frames a second)',
      `Screen ${s.screen.width} x ${s.screen.height}, ${s.screen.dots} dots to a point; ${s.settings} settings; graphics: ${s.chip}`,
      `Now: ${s.fps.toFixed(0)} (${s.road}); picture ${s.picture.width} x ${s.picture.height}, sharpness ${s.picture.sharpness}`,
      `Memory: shapes ${s.megabytes.shapes} MB (${s.held.shapes}), pictures ${s.megabytes.pictures} MB (${s.held.pictures})`,
      `Driven ${(s.driven / 1000).toFixed(1)} km`,
      ...(s.whole ? [row('Everywhere', s.whole)] : ['Nothing gathered yet: drive a little first.']),
      ...DISTRICTS.filter((d) => places.has(d.name)).map((d) => row(`${d.title}, ${d.kind.toLowerCase()}`, told(places.get(d.name)!))),
    ].join('\n');
  };

  /** Where a page may not write to the clipboard, the words are put on the page to be copied by hand. */
  let box: HTMLTextAreaElement | null = null;
  const byHand = (text: string): boolean => {
    if (!box) {
      box = document.createElement('textarea');
      box.readOnly = true;
      rest.appendChild(box);
    }
    box.value = text;
    box.focus();
    box.select();
    let done = false;
    try {
      done = document.execCommand('copy');
    } catch {
      /* it stays there to be copied by hand */
    }
    if (done) box.remove(), (box = null);
    return done;
  };
  let saysAgain = 0;
  copy.onclick = async () => {
    const text = words();
    let done = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      done = byHand(text);
    }
    copy.textContent = done ? 'Copied: paste it in the chat' : 'Hold the text to copy it';
    clearTimeout(saysAgain);
    saysAgain = window.setTimeout(() => (copy.textContent = 'Copy my numbers'), 4000);
    copy.blur();
  };
  const turn = () => {
    el.classList.toggle('folded', folded);
    fold.textContent = folded ? '+' : '−';
    head.setAttribute('aria-expanded', String(!folded));
  };
  head.onclick = () => {
    folded = !folded;
    turn();
    show();
    head.blur();
  };
  turn();

  return {
    el,
    frame(between, work) {
      clock += between;
      const far = Math.hypot(drive.x - was.x, drive.z - was.z);
      was.x = drive.x;
      was.z = drive.z;
      // (This frame's time is that of the building, or of the page being away, and says nothing.)
      if (far > A_JUMP || hidden) return (hidden = false), afresh();
      driven += far;
      betweens[at] = between;
      works[at] = work;
      at = (at + 1) % KEEPS;
      kept = Math.min(KEEPS, kept + 1);
      if (skip > 0) skip -= between;
      else {
        second.time += between;
        second.frames++;
        second.work += work;
        second.longest = Math.max(second.longest, between);
        if (second.time >= 1000) gather();
      }
      if (clock - written < WRITES) return;
      written = clock;
      if (thumbs) el.classList.toggle('driven', Math.abs(drive.speed) > 5);
      measure();
      if (!folded && clock - memory.at > COUNTS) count();
      show();
    },
    state,
  };
}
