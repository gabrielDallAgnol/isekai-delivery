// npm run play -- "?valley&quality=low&only=none&blind" run=scripts/runs/valley_roads.js   Every road of the valley driven by the real car: 45 minutes of driving, in about five seconds when nothing is built. With the trees and houses it takes longer: &part=1/3 drives a third of the roads, and the parts can run at the same time (each with its own PLAY_PORT).
// For each road: seconds, average and top speed, the least speed once it was going, how far it was from the middle line at most (metres), and whatever went wrong, with where. Then every step in what is driven on that is higher than 12 cm (all roads, both ways, three lines side by side, whether on a bridge, at its end or not), the straights that take over 20 seconds, the bends that force the car under 30 km/h, and what the land hides from the lookouts.
// More switches: &road=The%20cloud%20road for one alone; &back drives each from its end to its start; &whole lets the page build at every frame and says how long each part's longest update took (slower).
// With &only=none it checks the roads alone. Without it the car also meets every tree and house: leave it out once the other parts are there.
const asks = new URLSearchParams(location.search);
const { drive, land, obstacles } = g;
const [part, of] = (asks.get('part') ?? '1/1').split('/').map(Number);
const DT = 1 / 60;
const kmh = (v) => Math.round(v * 3.6);
const at2 = (x, z) => `(${Math.round(x)}, ${Math.round(z)})`;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const SLOW = 30 / 3.6;

/** A road's own line, with how far along it each point is, how sharply it bends there, and how fast the car may be there. */
const plan = (road, back) => {
  const n = road.x.length;
  const pick = (from) => (back ? Array.from(from).reverse() : Array.from(from));
  const [x, y, z, on] = [road.x, road.y, road.z, road.on].map(pick);
  const s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
  const turn = (i) => {
    const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
    if (a === i || b === i) return 0;
    const was = Math.atan2(-(x[i] - x[a]), -(z[i] - z[a]));
    return wrap(Math.atan2(-(x[b] - x[i]), -(z[b] - z[i])) - was);
  };
  const turns = x.map((_, i) => turn(i));
  // (Over three points, for the points of an arc do not lie quite evenly.)
  const bend = turns.map((_, i) => {
    const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
    const long = (s[Math.min(n - 1, b + 1)] - s[Math.max(0, a - 1)]) / 2 || 1;
    let sum = 0;
    for (let k = a; k <= b; k++) sum += turns[k];
    return Math.abs(sum) / long;
  });
  // What the tyres hold with a good margin, and how fast street handling lets the nose turn (labDrive.ts).
  const free = bend.map((k) => Math.min(60, Math.sqrt(13 / Math.max(k, 1e-5)), 0.92 / Math.max(k, 1e-5)));
  const pace = free.slice();
  for (let i = n - 2; i >= 0; i--) pace[i] = Math.min(pace[i], Math.sqrt(pace[i + 1] ** 2 + 2 * 7 * (s[i + 1] - s[i])));
  return { x, y, z, on, s, bend, free, pace, long: s[n - 1], n };
};
const mix = (line, list, i, t) => list[i] + (list[Math.min(line.n - 1, i + 1)] - list[i]) * t;

/** How deep the water is at a place the car is at (0: none). */
const inRing = (ring, x, z) => {
  let inside = false;
  for (let i = 0, j = ring.x.length - 1; i < ring.x.length; j = i++) if (ring.z[i] > z !== ring.z[j] > z && x < ((ring.x[j] - ring.x[i]) * (z - ring.z[i])) / (ring.z[j] - ring.z[i]) + ring.x[i]) inside = !inside;
  return inside;
};
const water = (x, y, z) => {
  let level = -Infinity;
  if (x > 700) level = land.sea;
  const fromKeep = Math.hypot(x, z + 1080);
  if ((fromKeep > 104 && fromKeep < 134) || (fromKeep > 268 && fromKeep < 308)) level = land.moat;
  if (y < land.lake && x < -1500 && z < -850 && z > -1200 && inRing(land.lakeRing, x, z)) level = land.lake;
  for (const r of land.rivers)
    for (let i = 0; i + 1 < r.x.length; i++) {
      if (Math.abs(r.x[i] - x) > 60 || Math.abs(r.z[i] - z) > 60) continue;
      const [bx, bz] = [r.x[i + 1] - r.x[i], r.z[i + 1] - r.z[i]];
      const t = Math.max(0, Math.min(1, ((x - r.x[i]) * bx + (z - r.z[i]) * bz) / (bx * bx + bz * bz || 1)));
      if (Math.hypot(x - r.x[i] - bx * t, z - r.z[i] - bz * t) < r.width / 2) level = Math.max(level, r.level[i]);
    }
  return Math.max(0, level - y);
};

const whole = asks.has('whole');
const longest = {};
/** Have the page build what stands round the car, trees and all, since the car can run into it. */
const build = (once) => {
  if (!g.parts.length) return;
  if (!once) g.chase.snap(drive.x, drive.z, drive.heading);
  for (let k = 0; k < (once ? 1 : 400); k++) {
    g.step(0, false);
    if (once) for (const [name, ms] of Object.entries(g.work)) if (ms > (longest[name]?.ms ?? 0)) longest[name] = { ms: +ms.toFixed(1), at: at2(drive.x, drive.z) };
    if (!g.building) break;
  }
};
/** What the hands do for the front wheels to stand at this angle: the lock there is at this speed, as labDrive.ts reckons it in street handling. */
const hands = (angle, v) => {
  const holds = 20.6 / Math.max(1, v * v);
  const most = Math.min(holds, 1.05 / Math.max(1, Math.abs(v)));
  const lock = Math.min(0.56, Math.atan(2.55 * most) + 0.122 * (most / holds));
  return Math.max(-1, Math.min(1, -angle / lock));
};

/** What the car is up against: the nearest thing it can run into. */
const against = () => {
  let [least, what] = [12, 'nothing near'];
  for (const p of obstacles.nearPosts) {
    const far = Math.hypot(p.x - drive.x, p.z - drive.z) - p.radius;
    if (far < least) [least, what] = [far, `a post at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`];
  }
  for (const b of obstacles.nearBlocks) {
    const [dx, dz, c, s] = [drive.x - b.x, drive.z - b.z, Math.cos(b.angle), Math.sin(b.angle)];
    const far = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - b.halfW), Math.max(0, Math.abs(dx * s + dz * c) - b.halfD));
    if (far < least) [least, what] = [far, `a box at (${b.x.toFixed(1)}, ${b.z.toFixed(1)}), ${(b.halfW * 2).toFixed(1)} by ${(b.halfD * 2).toFixed(1)} m`];
  }
  return what;
};

const drives = (road) => {
  const line = plan(road, asks.has('back'));
  const wrong = [];
  const say = (what, x = drive.x, z = drive.z) => {
    // (The same trouble over and over in one place is one trouble.)
    if (!wrong.some((w) => w.what.split(' ')[0] === what.split(' ')[0] && Math.hypot(w.x - x, w.z - z) < 25)) wrong.push({ what, x, z });
  };
  const put = (i) => {
    const j = Math.min(line.n - 1, i + 1);
    drive.y = 1e5;
    obstacles.gather(line.x[i], line.z[i]);
    drive.place(line.x[i], line.z[i], Math.atan2(-(line.x[j] - line.x[i]), -(line.z[j] - line.z[i])));
    build(false);
  };
  put(0);
  let [i, t, seconds, top, off, strayed, stuck, builtAt, aside, least] = [0, 0, 0, 0, 0, 0, 0, 0, 0, Infinity];
  let away = null;
  const dull = [];
  let straight = null;
  const input = { steer: 0, throttle: 0, brake: 0, handbrake: 0, reset: false };
  const most = 60 + line.long / 4;
  while (i < line.n - 2 && seconds < most) {
    // Where it is along the line: the nearest place on the next few pieces.
    let near = Infinity;
    let [ni, nt] = [i, t];
    for (let k = i; k < Math.min(line.n - 1, i + 8); k++) {
      const [bx, bz] = [line.x[k + 1] - line.x[k], line.z[k + 1] - line.z[k]];
      const u = Math.max(0, Math.min(1, ((drive.x - line.x[k]) * bx + (drive.z - line.z[k]) * bz) / (bx * bx + bz * bz || 1)));
      const far = Math.hypot(drive.x - line.x[k] - bx * u, drive.z - line.z[k] - bz * u);
      if (far < near - 0.01) [near, ni, nt] = [far, k, u];
    }
    [i, t] = [ni, nt];
    const along = line.s[i] + (line.s[i + 1] - line.s[i]) * t;
    // It looks at a place some way on, further the faster it goes, and turns the wheels for the arc that leads there.
    const v = Math.max(0, drive.speed);
    const sight = Math.max(4.5, Math.min(22, 2.5 + v * 0.42));
    let k = i;
    while (k < line.n - 2 && line.s[k + 1] < along + sight) k++;
    const u = Math.max(0, Math.min(1.5, (along + sight - line.s[k]) / (line.s[k + 1] - line.s[k] || 1)));
    const [ax, az] = [line.x[k] + (line.x[k + 1] - line.x[k]) * u, line.z[k] + (line.z[k + 1] - line.z[k]) * u];
    const angle = wrap(Math.atan2(-(ax - drive.x), -(az - drive.z)) - drive.heading - drive.slip * 0.6);
    input.steer = hands(Math.atan((2.55 * 2 * Math.sin(angle)) / Math.max(3, Math.hypot(ax - drive.x, az - drive.z))), v);
    const pace = Math.min(mix(line, line.pace, i, t), line.pace[Math.min(line.n - 1, i + 1)] + 1);
    input.throttle = v < pace - 0.4 ? 1 : v < pace + 0.3 ? 0.35 : 0;
    input.brake = v > pace + 0.8 ? Math.min(1, (v - pace) / 4) : 0;
    const [y0, v0] = [drive.y, v];
    for (let half = 0; half < 2; half++) {
      obstacles.gather(drive.x, drive.z);
      drive.step(input, DT / 2);
    }
    seconds += DT;
    if (![drive.x, drive.y, drive.z, drive.speed, drive.heading].every(Number.isFinite)) {
      say('NaN', line.x[i], line.z[i]);
      break;
    }
    top = Math.max(top, drive.speed);
    if (seconds > 5) least = Math.min(least, drive.speed);
    aside = Math.max(aside, near);
    if (Math.abs(drive.y - y0) > 0.5) say(`jumped ${(drive.y - y0).toFixed(2)} m`);
    if (v0 - drive.speed > 2.5) say(`hit ${against()}, at ${kmh(v0)} km/h`);
    if (drive.y < mix(line, line.y, i, t) - 1.2 && near < road.width / 2) say(`fell ${(mix(line, line.y, i, t) - drive.y).toFixed(1)} m under the road`);
    if (near > road.width / 2 - 0.9) {
      off += DT;
      if (near > strayed) (strayed = near), (away = at2(drive.x, drive.z));
    }
    if (line.on[i] !== 2 && line.on[i + 1] !== 2) {
      const deep = seconds % 0.25 < DT ? water(drive.x, drive.y, drive.z) : 0;
      if (deep > 0.05) say(`water ${deep.toFixed(1)} m deep`);
    }
    const flat = line.bend[i] < 1 / 700 && drive.speed > drive.top * 0.95;
    if (flat) (straight ??= { from: at2(drive.x, drive.z), seconds: 0 }).seconds += DT;
    if (straight && (!flat || i >= line.n - 3)) {
      if (straight.seconds > 20) dull.push(`${road.name}: ${straight.seconds.toFixed(0)} s from ${straight.from} to ${at2(drive.x, drive.z)}`);
      straight = null;
    }
    stuck = drive.speed < 0.7 && seconds > 1.5 ? stuck + DT : 0;
    if (stuck > 2) {
      say('stopped, and was put 20 m further on');
      stuck = 0;
      put(Math.min(line.n - 3, i + 4));
    }
    if (whole) build(true);
    else if (Math.abs(along - builtAt) > 24) (builtAt = along), build(false);
  }
  if (seconds >= most) say('gave up');
  if (off > 0.05) say(`left the road by ${(strayed - road.width / 2 + 0.9).toFixed(1)} m, ${off.toFixed(1)} s in all, most at ${away}`);
  // The bends that cannot be taken at 30 km/h, however well the car is driven.
  const slow = [];
  for (let j = 0, was = -9; j < line.n; j++) {
    if (line.free[j] >= SLOW) continue;
    if (j - was > 4) slow.push({ x: line.x[j], z: line.z[j], v: line.free[j], r: 1 / line.bend[j] });
    const last = slow[slow.length - 1];
    if (line.free[j] < last.v) Object.assign(last, { x: line.x[j], z: line.z[j], v: line.free[j], r: 1 / line.bend[j] });
    was = j;
  }
  return { road, long: line.long, seconds, average: line.long / seconds, top, least, aside, wrong, dull, slow };
};

/** Every step higher than 12 cm in what is driven on, along this road: both ways, on its middle and near both edges. */
const steps = (road) => {
  const found = [];
  const EVERY = 0.25;
  for (const back of [false, true]) {
    const line = plan(road, back);
    for (const side of [0, -1, 1]) {
      let was = null;
      let [lastX, lastZ] = [0, 0];
      for (let i = 0; i + 1 < line.n; i++) {
        const long = line.s[i + 1] - line.s[i];
        if (long < 1e-6) continue;
        const [dx, dz] = [(line.x[i + 1] - line.x[i]) / long, (line.z[i + 1] - line.z[i]) / long];
        const aside = side * (road.width / 2 - 1);
        for (let d = 0; d < long; d += EVERY) {
          const [x, z] = [line.x[i] + dx * d - dz * aside, line.z[i] + dz * d + dx * aside];
          const y = land.ground(x, z, was ?? 1e5);
          // (Where the line bends, the outer edge's next look is further on than a quarter of a metre: only what is steeper than any road counts.)
          const gone = was === null ? 0 : Math.abs(y - was);
          if (gone > 0.12 && gone > 0.4 * Math.hypot(x - lastX, z - lastZ)) {
            const bridge = [-3, -2, -1, 0, 1, 2, 3, 4].some((k) => line.on[i + k] === 1);
            const same = found.find((f) => Math.hypot(f.x - x, f.z - z) < 14 && f.back === back);
            if (!same) found.push({ x, z, gone, back, side, bridge, from: was, to: y });
            else if (gone > same.gone) Object.assign(same, { x, z, gone, side, from: was, to: y });
          }
          was = y;
          [lastX, lastZ] = [x, z];
        }
      }
    }
  }
  return found.map((f) => `${road.name} ${at2(f.x, f.z)}: ${f.to > f.from ? 'up' : 'down'} ${f.gone.toFixed(2)} m, driven ${f.back ? 'back' : 'forth'}, ${['on its left edge', 'in the middle', 'on its right edge'][f.side + 1]}${f.bridge ? ', at the end of a bridge or on it' : ''}`);
};

// ---- Which roads: the longest are shared out first, so that the parts take about as long.
const one = asks.get('road');
const load = Array.from({ length: of }, () => 0);
const mine = [...land.roads]
  .map((road) => ({ road, long: plan(road, false).long }))
  .sort((a, b) => b.long - a.long)
  .filter(({ road, long }) => {
    if (one) return road.name === one;
    const k = load.indexOf(Math.min(...load));
    load[k] += long + 60;
    return k === part - 1;
  })
  .map(({ road }) => road);
const began = performance.now();
const done = mine.map(drives);
const high = mine.flatMap(steps);

/** What the land itself hides of what each lookout looks at, from a car on the road there: whatever is lower than this over the ground at that place. */
const lookouts = async () => {
  const { VIEWS } = await import('/src/map/valley.ts');
  return VIEWS.map((v) => {
    const at = land.roadAt(v.x, v.z);
    if (!at) return `${v.title}: no road`;
    const [x0, z0] = [at.road.x[at.i] + (at.road.x[at.i + 1] - at.road.x[at.i]) * at.t, at.road.z[at.i] + (at.road.z[at.i + 1] - at.road.z[at.i]) * at.t];
    const eye = land.height(x0, z0) + 2.4;
    const far = Math.hypot(v.to.x - x0, v.to.z - z0);
    const [dx, dz] = [(v.to.x - x0) / far, (v.to.z - z0) / far];
    let [steepest, by] = [-9, 0];
    for (let d = 6; d < far - 40; d += 4) {
      const up = (Math.max(land.height(x0 + dx * d, z0 + dz * d), land.sea) - eye) / d;
      if (up > steepest) [steepest, by] = [up, d];
    }
    const hidden = eye + steepest * far - Math.max(land.sea, land.height(v.to.x, v.to.z));
    return `${v.title}: ${hidden < 1 ? 'all of it is seen' : `the lowest ${hidden.toFixed(0)} m are hidden, by the ground ${by} m on at ${at2(x0 + dx * by, z0 + dz * by)}, ${(land.height(x0 + dx * by, z0 + dz * by) - eye + 2.4).toFixed(0)} m higher than the road`}`;
  });
};

const pad = (words, n) => String(words).slice(0, n).padEnd(n);
const row = (...cells) => cells.map((c, k) => pad(c, [28, 8, 6, 6, 6, 6, 7, 6][k] ?? 200)).join(' ').trimEnd();
const bends = done.flatMap((d) => d.slow.map((b) => `${d.road.name} ${at2(b.x, b.z)}: ${kmh(b.v)} km/h, ${b.r.toFixed(0)} m round`));
const sum = (of) => done.reduce((all, d) => all + of(d), 0);
return [
  `Part ${part} of ${of}: ${mine.length} roads, ${(sum((d) => d.long) / 1000).toFixed(1)} km, ${(sum((d) => d.seconds) / 60).toFixed(1)} minutes of driving, in ${((performance.now() - began) / 1000).toFixed(0)} s`,
  row('road', 'kind', 'm', 's', 'km/h', 'top', 'least', 'aside', 'wrong'),
  ...done.map((d) => row(d.road.name, d.road.kind, d.long.toFixed(0), d.seconds.toFixed(0), kmh(d.average), kmh(d.top), Number.isFinite(d.least) ? kmh(d.least) : '-', d.aside.toFixed(1), d.wrong.map((w) => `${w.what} ${at2(w.x, w.z)}`).join('; ') || 'nothing')),
  `Steps over 12 cm: ${high.length || 'none'}`,
  ...high,
  `Dull, over 20 s straight at top speed: ${done.flatMap((d) => d.dull).length || 'none'}`,
  ...done.flatMap((d) => d.dull),
  `Bends under 30 km/h: ${bends.length || 'none'}`,
  ...bends,
  'What the land hides of what each lookout looks at:',
  ...(await lookouts()),
  ...(whole ? [`Longest updates: ${JSON.stringify(longest)}`] : []),
].join('\n');
