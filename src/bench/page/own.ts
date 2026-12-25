import { Input } from '../../input';
import { drive, lineOf, Outing, SKILLS, type SkillName, type Trace } from '../driver';
import { KMH } from '../pad';
import { fittedOf, type Build } from '../rig';
import type { Route } from '../roads';
import { colours, secs } from './look';
import { drawMap } from './map';

/**
 * Drive the road yourself, seen from above: the same car on the same road by the same clock as the bench's driver,
 * so what a person can do is measured against what he can. That is how the drivers' numbers can be set by real
 * people (driver.ts, SKILLS).
 */
export interface Own {
  seconds: number;
  hits: number;
  whole: number;
}
export function driveIt(build: Build, route: Route, key: 'a' | 'b', best: number | null, done: (own: Own) => void, closed: () => void): void {
  const box = document.createElement('div');
  box.className = 'own';
  box.innerHTML = `<canvas aria-label="The road from above, your car in the middle"></canvas>
  <div class="top"><div class="clock"><div class="big" data-t>0.0</div><div data-v>0 km/h</div><div class="small" data-s></div></div><div class="row"><button data-again>Again</button><button data-close>Close</button></div></div>
  <div class="end" hidden role="dialog" aria-label="Your time"><div data-card></div></div>`;
  document.body.append(box);
  const find = <T extends HTMLElement>(what: string) => box.querySelector<T>(`[data-${what}]`)!;
  const canvas = box.querySelector('canvas')!;
  const stop = new AbortController();
  const input = new Input(canvas, stop.signal);
  const burns = !!fittedOf(build).nitro;
  input.nitrous = burns;
  const ink = colours();
  const times = Object.fromEntries(SKILLS.map((s) => [s.name, drive(build, route, s.name).seconds])) as Record<SkillName, number>;
  const ghost = drive(build, route, 'steady', true).trace;
  const start = () => new Outing(build, route, lineOf(route, 0.2));
  let outing = start();
  let going = false;
  let over = false;
  let owed = 0;
  let turn = 0;
  let was = performance.now();
  let wants = 0;
  const again = () => {
    outing = start();
    going = over = false;
    owed = 0;
    turn = outing.rig.drive.heading;
    box.querySelector<HTMLElement>('.end')!.hidden = true;
    find('s').textContent = input.touching || matchMedia('(pointer: coarse)').matches ? 'Slide a thumb on the left to steer. The clock starts with GAS.' : `Arrows or WASD, Space for the handbrake, ${burns ? 'Shift for nitro, ' : ''}R to start again. The clock starts with the throttle.`;
  };
  const close = () => {
    stop.abort();
    cancelAnimationFrame(wants);
    box.remove();
    closed();
  };
  const finish = () => {
    over = true;
    const mine = outing.result();
    done({ seconds: mine.seconds, hits: mine.hits, whole: mine.whole });
    const near = SKILLS.reduce((a, b) => (Math.abs(times[b.name] - mine.seconds) < Math.abs(times[a.name] - mine.seconds) ? b : a));
    const slowest = Math.max(mine.seconds, ...Object.values(times));
    const rows = [...SKILLS.map((s) => ({ name: s.title, t: times[s.name], me: false })), { name: 'You', t: mine.seconds, me: true }].sort((a, b) => a.t - b.t);
    find('card').innerHTML = `<div><div class="big">${mine.seconds.toFixed(2)} s</div><p>Nearest to the ${near.title.toLowerCase()} driver.${best !== null && mine.seconds < best ? ` Your best here, by ${(best - mine.seconds).toFixed(2)} s.` : ''}</p></div>
    <div>${rows.map((r) => `<div class="bar"><span>${r.name}</span><span><u class="${r.me ? 'hot' : ''}" style="width:${(r.t / slowest) * 100}%"></u></span><span>${secs(r.t)} s</span></div>`).join('')}</div>
    <p class="small">${mine.hits ? `Touched something ${mine.hits === 1 ? 'once' : `${mine.hits} times`}. ` : 'Touched nothing. '}${route.job ? `The load is ${Math.round(mine.whole * 100)}% whole. ` : ''}Top speed ${Math.round(mine.fastest * KMH)} km/h.</p>
    <div class="row"><button class="main" data-more>Again</button><button data-back>Close</button></div>`;
    find('more').onclick = again;
    find('back').onclick = close;
    box.querySelector<HTMLElement>('.end')!.hidden = false;
    find('more').focus();
    if (best === null || mine.seconds < best) best = mine.seconds;
  };
  const frame = (now: number) => {
    wants = requestAnimationFrame(frame);
    const asked = input.read();
    if (asked.reset) return again();
    if (!going && !over && (asked.throttle || asked.brake)) going = true;
    owed = going && !over ? Math.min(0.1, owed + (now - was) / 1000) : 0;
    was = now;
    for (; owed >= 1 / 120 && !over; owed -= 1 / 120) if (!outing.step(asked)) finish();
    const { drive: car } = outing.rig;
    turn += Math.atan2(Math.sin(car.heading - turn), Math.cos(car.heading - turn)) * 0.12;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const me = { x: car.x, z: car.z, heading: car.heading, burning: car.burning } as Trace;
    const scale = Math.max(5, Math.min(w, h) / 66) * (1 - Math.min(0.35, car.speed / 130));
    // (On an upright phone the pedals have the foot of the picture, so the car is kept above them.)
    const up = h > w && document.getElementById('pedals') ? 0.48 : 0.68;
    drawMap(canvas, route, { scale, turn, x: car.x, z: car.z, up }, [
      { key: key === 'a' ? 'b' : 'a', now: ghost[Math.min(ghost.length - 1, Math.floor(outing.seconds * 60))], trail: [], ghost: true },
      { key, now: me, trail: outing.trace.slice(-240) },
    ], ink);
    find('t').textContent = outing.seconds.toFixed(1);
    find('v').textContent = `${Math.round(Math.abs(car.speed) * KMH)} km/h${burns ? `, ${Math.round(car.nitro * 100)}% nitro` : ''}`;
    if (going) find('s').textContent = 'The pale car is the steady driver.';
  };
  find('again').onclick = again;
  find('close').onclick = close;
  addEventListener('keydown', (e) => e.key === 'Escape' && close(), { signal: stop.signal });
  again();
  find('again').blur();
  wants = requestAnimationFrame(frame);
}
