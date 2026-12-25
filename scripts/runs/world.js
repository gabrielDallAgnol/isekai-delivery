// The one world, end to end, on a phone held upright: home, a job from the computer, out of the door, down the pass,
// into the town to the right door, handed over; then an errand from somebody waving at their door, taken at the
// car's window and brought to the other door; then back up through the red gate, and paid. A step each time this is
// run, so that the whole page can be saved between (the page has no switch in its address: it opens the game):
//   npm run play -- "?world=town&fresh&quality=low&blind" size=390x844 $(for i in 01 02 03 04 05 06 07 08 09 10; do echo run=scripts/runs/world.js screen=world_$i; done)
// Pictures in scratch/shots/world_*.jpg. `&job=cloth` (or steep, night, ford, hot, rival) in the switches takes
// another job than the hot buns. The car is driven by a simple driver written here: it keeps to the middle of the
// road down from the pass, leaves it level with the place it is going to, and stops there. It checks the loop and
// says nothing of how the driving feels. It cannot turn a car round in a street, so where the way back is behind it
// the car is turned by hand where it stands, and this file says so when it does.
const JOB = new URLSearchParams(location.search).get('job') ?? 'hot';
const T = (window.__t ??= { frames: 0, mark: 0, paid: 0 });
const until = (so, seconds = 60) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (so()) return true;
    g.step(1 / 60, false);
    T.frames++;
  }
  return false;
};
/** The seconds gone by since this was last asked. */
const lap = () => {
  const took = (T.frames - T.mark) / 60;
  T.mark = T.frames;
  return +took.toFixed(1);
};
/** How far down the road from the red gate the place nearest to this one is. */
const alongOf = (x, z) => {
  let best = Infinity;
  let at = 0;
  for (let s = 0; s < 2400; s += 2) {
    const p = g.road.at(s);
    const far = Math.hypot(p.x - x, p.z - z);
    if (far < best) (best = far), (at = s);
  }
  return at;
};
/** Drive to a place: back to the road down from the pass if the car has left it, along that road until level with the place, then straight to it, and stop. */
const driver = (place, pace) => {
  const s = alongOf(place.x, place.z);
  return () => {
    const r = g.road;
    const d = r.drive;
    if (g.state().mode !== 'road') return { steer: 0, throttle: 0.6, brake: 0, handbrake: 0, reset: false };
    const far = Math.hypot(place.x - d.x, place.z - d.z);
    const gap = s - r.along;
    const mid = r.at(r.along);
    const away = Math.hypot(mid.x - d.x, mid.z - d.z);
    let aim = place;
    let most = Math.min(pace, Math.sqrt(Math.max(0, far - 0.6) * 4));
    if (Math.abs(gap) > 4 && away > 3.5) (aim = mid), (most = Math.min(pace, 5));
    else if (Math.abs(gap) > 4) (aim = r.at(Math.max(0, r.along + Math.sign(gap) * (6 + Math.abs(d.speed) * 0.6)))), (most = Math.min(pace, Math.sqrt(Math.max(0, Math.abs(gap) - 2) * 5) + 2.5));
    let off = Math.atan2(-(aim.x - d.x), -(aim.z - d.z)) - d.heading;
    off = Math.atan2(Math.sin(off), Math.cos(off));
    most *= 1 - Math.min(0.5, Math.abs(off));
    return { steer: Math.max(-1, Math.min(1, -off * 2.4)), throttle: d.speed < most ? 0.7 : 0, brake: far < 1.1 ? 1 : d.speed > most + 1 ? 0.6 : 0, handbrake: 0, reset: false };
  };
};
/** Turned by hand where it stands, to face this place (or the road back to it). */
const face = (place) => {
  const r = g.road;
  const d = r.drive;
  const s = alongOf(place.x, place.z);
  const mid = r.at(r.along);
  const aim = Math.abs(s - r.along) <= 4 ? place : Math.hypot(mid.x - d.x, mid.z - d.z) > 3.5 ? mid : r.at(Math.max(0, r.along + Math.sign(s - r.along) * 8));
  d.heading = Math.atan2(-(aim.x - d.x), -(aim.z - d.z));
  d.speed = 0;
};
/** A phone's pedals come up at the first thumb on the picture: one is put down and lifted, so that the pictures show the page as a phone has it. */
const thumb = () => {
  for (const type of ['pointerdown', 'pointerup']) g.renderer.domElement.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 77, clientX: innerWidth * 0.75, clientY: innerHeight * 0.4, bubbles: true }));
};
/** What one frame costs to draw, as it stands and with the kite and the senders' signs left out: draw calls and triangles. */
const cost = () => {
  const info = g.renderer.info;
  const one = () => (info.reset(), g.step(1 / 60, true), { calls: info.render.calls, triangles: info.render.triangles });
  info.autoReset = false;
  const withAll = one();
  const [kite, signs] = [g.road.kite.group, g.road.senders.group];
  const was = [kite.visible, signs.visible];
  kite.visible = signs.visible = false;
  const without = one();
  [kite.visible, signs.visible] = was;
  info.autoReset = true;
  return { withAll, without };
};
const settle = () => until(() => false, 1.6);
/** What the town is doing: who is out of doors, how uneasy they are, what has been broken, and who waves. */
const town = () => {
  const w = g.world?.state();
  if (!w) return null;
  return { out: `${w.people?.out} of ${w.people?.of}`, unrest: w.people?.unrest, trouble: w.trouble.total, marks: w.trouble.marks, broken: w.broken, waving: w.errands?.sending.map((e) => `${e.who} (${e.errand})`), waited: w.errands?.waiting?.doing ?? null, watch: w.watch ?? null };
};
/** The pointer as the page has it, and where the kite really is: so many degrees to the right of the way the eye looks (to the left, if less than nothing). */
const pointer = () => {
  const el = document.querySelector('#g-point');
  const r = g.road;
  const e = r.chase.camera.matrixWorld.elements;
  const k = r.kite.at;
  const bearing = Math.atan2(-e[8] * (k.z - e[14]) + e[10] * (k.x - e[12]), -e[8] * (k.x - e[12]) - e[10] * (k.z - e[14]));
  return { says: el?.textContent, away: el?.classList.contains('away'), at: el?.style.transform, arrow: el?.querySelector('.arrow')?.style.transform, kiteBearing: Math.round((bearing * 180) / Math.PI) };
};
const note = () => {
  const n = g.state().note;
  return n && { title: n.title, who: n.who, words: n.words, rows: n.rows };
};
const gateway = () => ({ x: g.road.gate.x + Math.sin(g.road.gate.heading) * 7, z: g.road.gate.z + Math.cos(g.road.gate.heading) * 7 });

const steps = [
  // 1. Home, as the page with no switch opens.
  () => (settle(), { title: document.title }),
  // 2. The computer's jobs, each with its kind and its one measure.
  async () => (await g.act('open', 'jobs'), settle(), { jobs: [...document.querySelectorAll('[data-job], .job')].length }),
  // 3. A job taken, the door up, out through it, and under the red gate.
  async () => {
    await g.act('job', JOB);
    await g.act('out');
    until(() => g.home.driving);
    g.pilot(() => ({ steer: 0, throttle: 0.6, brake: 0, handbrake: 0, reset: false }));
    until(() => g.state().mode === 'road');
    lap();
    thumb();
    until(() => false, 1.2);
    const r = g.road;
    return { job: JOB, kind: g.state().kind, door: g.state().place, metres: Math.round(r.length), kite: { x: +r.kite.at.x.toFixed(1), y: +r.kite.at.y.toFixed(1), z: +r.kite.at.z.toFixed(1) }, pointer: pointer() };
  },
  // 4. Down the pass.
  () => (g.pilot(driver(g.road.place, 15)), until(() => g.road.along > g.road.length * 0.45, 200), { along: Math.round(g.road.along), of: Math.round(g.road.length), seconds: +g.state().seconds }),
  // 5. Into the town: the kite over the door, from a way off.
  () => (until(() => g.road.along > g.road.length - 118 || g.state().panel === 'note', 200), { along: Math.round(g.road.along), seconds: +g.state().seconds, frame: cost(), pointer: pointer() }),
  // 6. At the door: handed over (or, for trouble, brought down).
  () => {
    const done = until(() => g.state().panel === 'note', 200);
    g.pilot(null);
    until(() => false, 0.6);
    const s = g.state();
    T.paid = s.save.owed?.pay ?? 0;
    return { done, took: lap(), measure: { whole: s.whole, slides: s.slides, seconds: s.seconds, other: s.other }, owed: s.save.owed, note: note() };
  },
  // 7. On, with nothing on the roof: to whoever waves nearest, and their card at the car's window.
  async () => {
    await g.act('drive');
    until(() => false, 0.5);
    const d = g.road.drive;
    const waving = g.world.state().errands.sending;
    if (!waving.length) return { waving: 0 };
    const who = waving.slice().sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0];
    face(who.stop);
    g.pilot(driver(who.stop, 9));
    const met = until(() => g.state().panel === 'note', 150);
    g.pilot(null);
    until(() => false, 0.4);
    return { met, turnedByHand: true, sender: who, took: lap(), car: { x: +d.x.toFixed(1), z: +d.z.toFixed(1) }, card: note() };
  },
  // 8. Taken: roped to the roof, a kite over the other door.
  async () => {
    await g.act('take');
    until(() => false, 0.8);
    const s = g.state();
    face(g.road.place);
    g.pilot(driver(g.road.place, 9));
    until(() => false, 1.5);
    return { job: s.job, kind: s.kind, door: s.place, turnedByHand: true, car: { x: +g.road.drive.x.toFixed(1), z: +g.road.drive.z.toFixed(1), heading: Math.round((g.road.drive.heading * 180) / Math.PI) }, pointer: pointer() };
  },
  // 9. To the other door: thanks, and paid on the spot.
  () => {
    const done = until(() => g.state().panel === 'note', 200);
    g.pilot(null);
    until(() => false, 0.6);
    const s = g.state();
    const paid = (s.save.owed?.pay ?? 0) - T.paid;
    return { done, took: lap(), paid, measure: { whole: s.whole, slides: s.slides, seconds: s.seconds }, note: note() };
  },
  // 10. Home: back up through the red gate, and what is in his pocket is counted out.
  async () => {
    await g.act('drive');
    const way = gateway();
    face(way);
    g.pilot(driver(way, 15));
    const back = until(() => g.state().mode === 'home', 300);
    g.pilot(null);
    until(() => g.state().panel === 'note', 8);
    settle();
    return { back, turnedByHand: true, took: lap(), money: g.state().save.money, note: note() };
  },
];
window.__at = (window.__at ?? -1) + 1;
const done = await steps[window.__at]?.();
const s = g.state();
return JSON.stringify({ step: window.__at + 1, ...done, mode: s.mode, panel: s.panel, money: s.save.money, pocket: s.save.owed?.pay ?? 0, town: town() });
