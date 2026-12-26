import * as THREE from 'three';
import { loadCar } from '../car/car';
import { chosenHandling, chosenSpins } from '../car/handling';
import { Input, isLight } from '../input';
import { developPicture } from '../look/daylight';
import { isSeason } from '../look/season';
import { watchPad } from '../pad';
import { Pace } from '../valley/pace';
import { openValley } from '../valley/valley';

/**
 * The whole valley, bare: `?valley`. Step 1 of docs/valley-plan.md.
 *
 * Every road of the map on the real shape of its land, with water, woods, plain rows of houses and stand-ins for the
 * sights: to find out whether the map is good to drive, and what it costs, before any of it is dressed. Nothing here
 * is in the game yet, and the game's own world (src/world/world.ts) knows nothing of it.
 *
 *   &quality=low|high   a phone's settings, or a desktop's
 *   &hour=evening       start in the evening (or in the night, &hour=night, morning, or passes for a time that goes on); &season=autumn
 *   &at=x,z,degrees     start there
 *   &pace=4             make it as it is made behind the garage, so many milliseconds a frame, and say the longest piece of work of each part
 *   &only=terrain,water build only these parts; &without=woods all but these
 */

/** What `&hour` may say. (Day unless it does; and it stays that, but for `passes`.) */
const HOURS = ['passes', 'day', 'evening', 'night', 'morning'] as const;

/** Say on the loading screen what is being made, and let it be painted before the page is busy again. */
async function saying(what: string): Promise<void> {
  const loading = document.getElementById('loading');
  if (loading) loading.textContent = `Loading: ${what}`;
  // (A page in the background is not painted at all, and must not wait for it.)
  await new Promise<void>((done) => {
    requestAnimationFrame(() => setTimeout(done));
    setTimeout(done, 120);
  });
}

/** The car's painted sheet is 2048 dots a side, two fifths of all the pictures a phone would hold, for a car 150 dots wide on its screen: there it is halved. */
function halved(car: THREE.Object3D, most: number): void {
  const done = new Set<THREE.Texture>();
  car.traverse((o) => {
    for (const m of [(o as THREE.Mesh).material ?? []].flat()) {
      const map = (m as THREE.MeshBasicMaterial).map;
      const from = map?.image as (CanvasImageSource & { width: number; height: number; close?(): void }) | undefined;
      if (!map || !from || done.has(map) || Math.max(from.width, from.height) <= most) continue;
      done.add(map);
      const by = most / Math.max(from.width, from.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(from.width * by);
      canvas.height = Math.round(from.height * by);
      const g = canvas.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(from, 0, 0, canvas.width, canvas.height);
      from.close?.();
      map.image = canvas;
      map.needsUpdate = true;
    }
  });
}

export async function startValleyLab(asks: URLSearchParams): Promise<void> {
  document.title = 'Isekai Delivery: the whole valley';
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#8a93a6;touch-action:none;user-select:none;-webkit-user-select:none';
  const light = isLight(asks);
  const base = import.meta.env.BASE_URL;

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: asks.has('keep') || navigator.webdriver || /Headless/.test(navigator.userAgent), powerPreference: 'high-performance' });
  developPicture(renderer);
  renderer.info.autoReset = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1.5 : 2));
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  document.body.appendChild(renderer.domElement);
  const input = new Input(renderer.domElement);
  watchPad();

  // (`&pace`: as it is made behind the garage.)
  const pace = new Pace(asks.has('pace'));
  const giving = () => pace.limited && (pace.give(Number(asks.get('pace')) || 4), requestAnimationFrame(giving));
  giving();
  const season = asks.get('season');
  const hour = HOURS.indexOf((asks.get('hour') ?? 'day') as (typeof HOURS)[number]);
  await saying('the car');
  const car = await loadCar(base, asks.get('car'));
  if (light) halved(car.group, 1024);
  const valley = await openValley({
    renderer, input, base, light, car, pace,
    easy: chosenHandling(asks),
    spins: chosenSpins(asks),
    season: isSeason(season) ? season : 'summer',
    time: { held: hour === 0 ? 'passes' : 'day', at: 0 },
    only: asks.get('only')?.split(','),
    without: asks.get('without')?.split(','),
    at: (asks.get('at') ?? '0,150,0').split(',').map(Number),
    say: saying,
  });
  if (hour > 0) valley.hour(hour - 1);
  valley.scene.add(car.group);
  car.road?.on();
  pace.hurry();

  let manual = false;
  let last = -1;
  const tick = (now: number) => {
    const between = last < 0 ? 16 : now - last;
    last = now;
    if (!manual) valley.tick(between);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  (window as unknown as Record<string, unknown>).__LAB__ = Object.assign(valley, {
    /** For `npm run play`: ready, step(seconds), and time only when stepped once `manual` is set. */
    ready: true,
    step: (dt = 1 / 60, draws = true) => valley.frame(dt, draws),
    renderer,
  });
  Object.defineProperty(valley, 'manual', { get: () => manual, set: (on: boolean) => (manual = on) });
}
