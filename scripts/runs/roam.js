// Free roam: "Drive out" with no job taken is the open valley. Out of the door with nothing on the roof, a little
// way down the pass, and home again with the button. A step each time this is run:
//   npm run play -- "?world=town&fresh&quality=low&blind" size=390x844 run=scripts/runs/roam.js screen=roam_01 run=scripts/runs/roam.js screen=roam_02 run=scripts/runs/roam.js screen=roam_03
const until = (so, seconds = 60) => {
  for (let i = 0; i < seconds * 60; i++) {
    if (so()) return true;
    g.step(1 / 60, false);
  }
  return false;
};
/** Straight on, at a walk: the first of the road down from the red gate is straight enough for that. */
const ahead = () => {
  const r = g.road;
  if (g.state().mode !== 'road') return { steer: 0, throttle: 0.6, brake: 0, handbrake: 0, reset: false };
  const d = r.drive;
  const to = r.at(r.along + 8 + d.speed * 0.6);
  let off = Math.atan2(-(to.x - d.x), -(to.z - d.z)) - d.heading;
  off = Math.atan2(Math.sin(off), Math.cos(off));
  return { steer: Math.max(-1, Math.min(1, -off * 2.4)), throttle: d.speed < 11 ? 0.7 : 0, brake: 0, handbrake: 0, reset: false };
};
const page = () => ({ pointer: document.querySelector('#g-point')?.textContent ?? '', paper: document.querySelector('.slip')?.textContent ?? '' });
const steps = [
  async () => {
    await g.act('out');
    until(() => g.home.driving);
    g.pilot(ahead);
    until(() => g.state().mode === 'road');
    // (A phone's pedals come up at the first thumb on the picture.)
    for (const type of ['pointerdown', 'pointerup']) g.renderer.domElement.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 77, clientX: innerWidth * 0.75, clientY: innerHeight * 0.4, bubbles: true }));
    until(() => false, 1.5);
    return page();
  },
  // (A barrel's worth of trouble is put on the count by hand, three times over, so that the picture shows the marks where a phone has them: nothing was broken.)
  () => (until(() => g.road.along > 215, 60), [0, 1, 2].forEach(() => g.world.trouble.add(6, g.road.drive.x, g.road.drive.z, 'the run file')), g.step(1 / 60, false), { ...page(), marks: +g.world.trouble.marks.toFixed(2), shown: document.querySelector('#trouble')?.style.opacity }),
  async () => (g.pilot(null), await g.act('home'), until(() => g.state().mode === 'home', 10), until(() => false, 2.5), {}),
];
window.__at = (window.__at ?? -1) + 1;
const done = await steps[window.__at]?.();
const s = g.state();
const w = g.world?.state();
return JSON.stringify({ step: window.__at + 1, ...done, mode: s.mode, job: s.job, along: s.along, panel: s.panel, people: w && `${w.people?.out} of ${w.people?.of}`, waving: w?.errands?.sending.map((e) => e.who) });
