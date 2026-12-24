// What the upgrades and the ECU do to the car: the same drive on flat, open ground with the same hands, once for each. Nothing is drawn. Four sets, which can run side by side:
//   npm run play -- "?garage&quality=low&blind&bench=stages" run=scripts/runs/garage_parts.js      (or bench=whole, bench=presets, bench=dials; add &handling=drift for the other handling)
// The table is in docs/garage.md.
const { LabDrive, fittedFrom, Turbo, KINDS, DIALS, PRESETS, setUp } = g.bench;
const asks = new URLSearchParams(location.search);
const DEG = 180 / Math.PI;
// In easy handling a slide lasts as long as the handbrake is held; in the drift handling a dab starts it.
const easy = asks.get('handling') !== 'drift';
const make = (part) => {
  const f = setUp(fittedFrom(part.stages), part.dials ?? {});
  const d = new LabDrive();
  d.easy = easy;
  d.tune = { ...f.tune };
  d.place(0, 0, 0);
  const turbo = new Turbo(f);
  let t = 0;
  const go = (seconds, steer, throttle, brake = 0, handbrake = 0, each) => {
    for (let i = 0; i < Math.round(seconds * 120); i++) {
      turbo.step(throttle, d.tune, 1 / 120);
      d.step({ steer, throttle, brake, handbrake, reset: false }, 1 / 120);
      t += 1 / 120;
      each?.(t);
    }
  };
  return { d, go, f, now: () => t };
};
const row = (part) => {
  const out = { set: part.says };
  // From rest: how far off the mark, and how far along.
  let a = make(part);
  let to15 = null;
  a.go(1, 0, 1, 0, 0);
  out.after1s = a.d.speed;
  a.go(9, 0, 1, 0, 0, (t) => (to15 ??= a.d.speed >= 15 ? t : null));
  out.to15 = to15;
  // Turning in: from 14 m/s with half steering and a light foot, how far the nose has come round in 0.6 s.
  a = make(part);
  a.go(6, 0, 1, 0, 0);
  while (a.d.speed > 14) a.go(1 / 120, 0, 0);
  const from = a.d.heading;
  a.go(0.6, 1, 0.3);
  out.turnIn = Math.abs(a.d.heading - from) * DEG;
  // A held slide: 14 m/s, full steering, throttle down, a dab of the handbrake to start it. Then the same with none.
  for (const dab of [true, false]) {
    a = make(part);
    a.go(6, 0, 1);
    while (a.d.speed > 14) a.go(1 / 120, 0, 0);
    let sum = 0, n = 0, peak = 0, out15 = null;
    const t0 = a.now();
    const see = (t) => {
      const s = Math.abs(a.d.slip) * DEG;
      peak = Math.max(peak, s);
      if (s > 15) out15 ??= t - t0;
    };
    a.go(dab ? 0.35 : 0, 1, 1, 0, 1, see);
    const keep = dab && easy ? 1 : 0;
    a.go(2.2, 1, 1, 0, keep, see);
    let h0 = a.d.heading, x0 = a.d.x, z0 = a.d.z, path = 0, px = x0, pz = z0;
    a.go(2.5, 1, 1, 0, keep, () => ((sum += Math.abs(a.d.slip) * DEG), n++, (path += Math.hypot(a.d.x - px, a.d.z - pz)), (px = a.d.x), (pz = a.d.z)));
    const key = dab ? 'slide' : 'power';
    out[key + 'Angle'] = sum / n;
    out[key + 'Out15'] = out15;
    if (dab) {
      out.slideSpeed = path / 2.5;
      out.slideRadius = path / Math.abs(a.d.heading - h0);
      // Let go of everything but the throttle: how long until it runs straight.
      const t1 = a.now();
      let straight = null;
      a.go(4, 0, 0.5, 0, 0, (t) => (straight ??= Math.abs(a.d.slip) * DEG < 5 ? t - t1 : null));
      out.gathered = straight;
    }
  }
  // The same slide held with half the steering: how deep it settles, as a careful hand would hold it.
  a = make(part);
  a.go(6, 0, 1);
  while (a.d.speed > 14) a.go(1 / 120, 0, 0);
  a.go(0.35, 0.6, 1, 0, 1);
  a.go(2, 0.6, 1, 0, easy ? 1 : 0);
  let half = 0;
  a.go(2, 0.6, 1, 0, easy ? 1 : 0, () => (half += Math.abs(a.d.slip) * DEG));
  out.halfAngle = half / 240;
  // On the move: from 10 to 18 m/s with the foot down all along.
  a = make(part);
  let from10 = null, to18 = null;
  a.go(25, 0, 1, 0, 0, (t) => ((from10 ??= a.d.speed >= 10 ? t : null), (to18 ??= a.d.speed >= 18 ? t : null)));
  out.from10to18 = to18 - from10;
  // Stopping from 15.
  a = make(part);
  a.go(7, 0, 1);
  while (a.d.speed > 15) a.go(1 / 120, 0, 0);
  const z = a.d.z;
  while (a.d.speed > 0.3) a.go(1 / 120, 0, 0, 1);
  out.stops = Math.abs(a.d.z - z);
  out.load = a.f.cargo;
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v]));
};
const all = (n) => Object.fromEntries(KINDS.map((k) => [k.name, n]));
const sets = {
  stages: [{ says: 'stock', stages: {} }, ...KINDS.map((k) => ({ says: `${k.name} 3`, stages: { [k.name]: 3 } }))],
  whole: [0, 1, 2, 3].map((n) => ({ says: `everything at ${n}`, stages: n ? all(n) : {} })),
  presets: [3, 0].flatMap((n) => PRESETS.map((p) => ({ says: `${p.name} on ${n}`, stages: n ? all(n) : {}, dials: p.dials }))),
  dials: DIALS.flatMap((d) => [d.from, d.to].filter(Boolean).map((v) => ({ says: `${d.name} ${v}`, stages: all(3), dials: { [d.name]: v } }))),
};
return sets[asks.get('bench') ?? 'whole'].map((set) => JSON.stringify(row(set)));
